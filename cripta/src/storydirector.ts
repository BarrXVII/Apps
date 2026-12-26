// Il regista della storia: collega i dati puri (story, bonds, banter, storyquests) al gioco vero.
// main.ts gli passa un'interfaccia piccola (StoryHost) e lo chiama in pochi punti: quando si parla
// con qualcuno, quando si consegna una missione, quando cade un boss e una volta per fotogramma.
import { venduto } from './game/vendita';
import type { Profile } from './game/save';
import { today, saveProfile } from './game/save';
import { World } from './game/combat';
import { ENEMY_BY_ID } from './game/enemies';
import type { OverworldData } from './game/overworld';
import { regionOf } from './game/overworld';
import { NPCS, QUEST_BY_ID, onVisit, type Choice, type QuestDef, type Talk } from './game/quests';
import {
  BIVIO_BY_ID,
  BOSS_INTROS,
  CLUES,
  CLUE_BY_ID,
  CREDITS,
  CRYPT_ID,
  ENDINGS,
  ENDING_BY_ID,
  FINAL_BOSS,
  SECRET,
  SPOTS,
  addClue,
  choose,
  clueAvailable,
  done,
  endingsOpen,
  fountainText,
  hasSecret,
  pendingBivio,
  reachEnding,
  sealStrength,
  story,
  villageStage,
  visionAt,
  type BivioDef,
  type StoryNet,
} from './game/story';
import { LEGEND_CHAPTERS, PERSONAL_LINES } from './game/storyquests';
import { spotPos } from './game/storymap';
import {
  GIFT_REPLY,
  PERKS,
  QUEST_POINTS,
  addBond,
  alliesReady,
  claimGift,
  dailyTalk,
  discountOf,
  giveGift,
  hearts,
  pendingGifts,
  TASTES,
} from './game/bonds';
import { BANTER_GAP, BANTER_IDLE, pickBanter, type BanterTrigger } from './game/banter';
import { ITEM_BY_ID, removeItem, addItem } from './game/items';
import { heroById } from './game/heroes';
import { markNewSkin } from './game/skins';
import { SHOPS, type ShopId } from './game/shops';
import type { GameView } from './render/view';
import { StoryLayer } from './render/storylayer';
import { portrait } from './render/portraits';
import { itemIcon } from './ui/icons';
import { banterBubble, choiceDialog, endingOverlay, giftDialog, hideBanter, readDialog, storyJournal, visionOverlay } from './ui/story';
import { entrataOverlay, type EntrataVista } from './ui/entrata';
import { ARRIVO, COPIONI, FINE, RUGGITO, SECONDI } from './render/entrate';
import { play } from './audio';

export interface StoryHost {
  profile: Profile;
  map: OverworldData;
  view: GameView;
  ui: HTMLElement;
  world(): World | null;
  /** in casa o in un edificio */
  inside(): boolean;
  /** dentro la Cripta */
  inCrypt(): boolean;
  isBusy(): boolean;
  setModal(on: boolean): void;
  toast(text: string, secs?: number, color?: string): void;
  flash(text: string, cls?: string): void;
  save(): void;
  refreshMarks(): void;
  questNews(list: QuestDef[]): void;
  grantGear(id: string): void;
  addPotions(n: number): void;
  enterCrypt(): void;
  coop(): { role: 'host' | 'guest'; send(d: StoryNet): void } | null;
}

type Bubble = { who: number; text: string };

export class StoryDirector {
  /** scena in corso (visione o ingresso di un boss): il mondo si ferma ma la camera si muove */
  cine = false;
  private layer = new StoryLayer();
  private near: { id: string; name: string; action: string } | null = null;
  private spotT = 0;
  private banterT = 30;
  private idleT = 0;
  private lastRegion = '';
  private wasNight = false;
  private recent: string[] = [];
  private queue: Bubble[] = [];
  private queueT = 0;
  /** una battuta è ancora in vista: la prossima aspetta */
  private parla = false;
  private choiceOpen: { bivio: string; vote(label: string): void; close(): void } | null = null;
  private guestVote: { bivio: string; opt: string } | null = null;
  private allyT = 0;
  /** bivi rimandati ("ci penso"): non interrompono più la chiacchierata, restano fra le scelte */
  private later = new Set<string>();

  constructor(private host: StoryHost) {
    host.view.scene.add(this.layer.group);
    World.durataEntrata = this.durata;
  }

  private get p(): Profile {
    return this.host.profile;
  }
  private h = (npc: string) => hearts(this.p, npc);

  // ───────────────────────── il villaggio e i segni nel mondo ─────────────────────────

  /** Aggiorna gli oggetti del villaggio (tende, stendardi, crepe…) per il punto della storia. */
  refreshVillage() {
    this.layer.setVillage(this.host.map, villageStage(this.p));
  }

  /** Luoghi della storia attivi adesso: indizi da trovare, missioni che li chiedono, la Cripta aperta. */
  activeSpots(): string[] {
    const p = this.p;
    const out = new Set<string>();
    for (const c of CLUES) if (c.spot && clueAvailable(p, c, this.h)) out.add(c.spot);
    for (const [id, st] of Object.entries(p.quests)) {
      const q = QUEST_BY_ID[id];
      if (!q || st.s !== 'attiva' || q.objective.kind !== 'esplora') continue;
      for (const pl of q.objective.places) if (!st.seen?.includes(pl) && SPOTS.some((s) => s.id === pl)) out.add(pl);
    }
    if (this.cryptOpen()) out.add('fontana');
    return [...out];
  }

  /** La scala della Cripta è aperta: missione accettata e Re non ancora sconfitto. */
  cryptOpen(): boolean {
    return !!this.p.quests.cripta && !this.p.bosses.includes(FINAL_BOSS);
  }

  /** Nome e azione del luogo vicino, per il pulsante "usa" dell'HUD. */
  nearSpot() {
    return this.near;
  }

  // ───────────────────────── ogni fotogramma ─────────────────────────

  /** Restituisce true se ha usato il tasto "usa" (il resto del giro di main va saltato). */
  tick(dt: number): boolean {
    const w = this.host.world();
    this.layer.update(performance.now() / 1000);
    const inside = this.host.inside();
    this.layer.group.visible = !!w && !inside;
    if (!w) return false;
    this.queueTick(dt);
    if (this.host.coop()?.role === 'guest') return false;
    this.allyCheck(w, dt);
    if (inside) {
      this.near = null;
      return false;
    }
    // ogni tanto: quali segni mostrare (costa poco, ma non serve a ogni fotogramma)
    this.spotT -= dt;
    if (this.spotT <= 0) {
      this.spotT = 0.5;
      const list = this.activeSpots()
        .map((id) => ({ id, pos: spotPos(this.host.map, id), color: SPOTS.find((s) => s.id === id)!.color }))
        .filter((s) => s.pos)
        .map((s) => ({ id: s.id, x: s.pos!.x, z: s.pos!.z, color: s.color }));
      this.layer.setSpots(list);
      this.spots = list;
      this.banterTick(w, 0.5);
    }
    const hero = w.hero;
    this.near = null;
    if (hero.dead) return false;
    // un abitante vicino ha la precedenza (si parla prima)
    if (this.host.map.npcs.some((n) => Math.hypot(n.x + 0.5 - hero.x, n.y + 0.5 - hero.z) < 2.2)) return false;
    let best: (typeof this.spots)[number] | null = null;
    let bd = 1.7;
    for (const s of this.spots) {
      const d = Math.hypot(s.x - hero.x, s.z - hero.z);
      if (d < bd) ((bd = d), (best = s));
    }
    if (!best) return false;
    const def = SPOTS.find((s) => s.id === best!.id)!;
    const crypt = best.id === 'fontana' && this.cryptOpen();
    this.near = { id: best.id, name: crypt ? 'Cripta di Pietranera' : def.name, action: crypt ? 'Scendi nella Cripta' : def.action };
    if (w.input.use && !this.host.isBusy()) {
      w.input.use = false;
      this.useSpot(best.id);
      return true;
    }
    return false;
  }
  private spots: { id: string; x: number; z: number; color: string }[] = [];

  /** Si tocca un luogo della storia: missione, indizio, visione, oppure la discesa nella Cripta. */
  useSpot(id: string) {
    const p = this.p;
    if (id === 'fontana' && this.cryptOpen()) {
      play('portale');
      this.host.enterCrypt();
      return;
    }
    const news = onVisit(p, id);
    const clue = CLUES.find((c) => c.spot === id && clueAvailable(p, c, this.h));
    const vision = visionAt(p, id);
    const after = () => {
      if (clue) this.showClue(clue.id);
      else if (id === 'fontana') this.read('Fontana del Giuramento', 'rovina', fountainText(p));
      this.host.questNews(news);
      this.refreshVillage();
      this.host.save();
    };
    if (vision) this.playVision(vision.id, after);
    else after();
  }

  // ───────────────────────── visioni e indizi ─────────────────────────

  playVision(id: string, then?: () => void) {
    const v = visionAt(this.p, id) ?? null;
    const def = v ?? null;
    if (!def) return then?.();
    story(this.p).visioni.push(def.id);
    saveProfile(this.p);
    const co = this.host.coop();
    if (co?.role === 'host') co.send({ k: 'visione', id });
    this.showVision(def.title, def.lines, then);
  }

  private showVision(title: string, lines: string[], then?: () => void) {
    hideBanter();
    this.host.setModal(true);
    this.cine = true;
    const w = this.host.world();
    if (w) this.host.view.cine = { x: w.hero.x, z: w.hero.z - 0.5, zoom: 0.72 };
    visionOverlay(this.host.ui, { title, lines }, (k) => this.host.view.setSepia(k), () => {
      this.cine = false;
      this.host.view.cine = null;
      this.host.setModal(false);
      then?.();
    });
  }

  private read(title: string, kind: string, text: string, foot?: string, then?: () => void) {
    this.host.setModal(true);
    readDialog(this.host.ui, { title, kind, text, foot }, () => {
      this.host.setModal(false);
      then?.();
    });
  }

  showClue(id: string) {
    const c = CLUE_BY_ID[id];
    const fresh = addClue(this.p, id);
    const n = story(this.p).indizi.length;
    const kinds: Record<string, string> = { lettera: 'Lettera', libro: 'Libro', rovina: 'Rovina', frammento: 'Frammento', segreto: 'Confidenza' };
    saveProfile(this.p);
    this.read(c.title, kinds[c.kind], c.text, fresh ? `Indizio ${n} di ${CLUES.length} · scritto nel diario dei segreti` : undefined, () => {
      if (fresh && hasSecret(this.p)) {
        play('campana');
        this.read(SECRET.title, 'Il segreto di Pietranera', SECRET.text, 'Hai scoperto tutti gli indizi: si è aperta una strada nuova per il finale.');
      }
      this.host.refreshMarks();
    });
  }

  // ───────────────────────── scene d'ingresso dei boss ─────────────────────────

  /** quanto dura l'entrata di un boss: intera la prima volta, poi breve */
  private durata = (defId: string) => (!BOSS_INTROS[defId] ? 0 : story(this.p).intro.includes(defId) ? SECONDI.dopo : SECONDI.prima);

  /**
   * Un boss si è svegliato: la sua entrata (render/entrate.ts muove il mondo, ui/entrata.ts la
   * scritta e la barra). Chi gioca da solo ferma il mondo; in due ognuno la vede sul suo schermo,
   * al riparo, e la chiude quando vuole senza fermare l'altro.
   */
  entrata(e: { id: number; x: number; z: number; secs: number }) {
    const w = this.host.world();
    const b = w?.units.find((u) => u.id === e.id && !u.dead);
    if (!w || !b) return;
    const info = BOSS_INTROS[b.defId];
    const qui = Math.hypot(w.hero.x - e.x, w.hero.z - e.z) < 24;
    if (!info || !qui || this.host.isBusy() || this.cine) {
      // niente scena (menu aperto, troppo lontano): il boss non aspetta nessuno
      if (!this.host.coop()) b.entra = 0;
      return;
    }
    const s = story(this.p);
    if (!s.intro.includes(b.defId)) s.intro.push(b.defId);
    hideBanter();
    this.host.setModal(true);
    this.cine = true;
    const view = this.host.view;
    const E = view.entrate;
    const barru = b.defId === 'boss-barru' || b.defId === 'boss-aura';
    let vista: EntrataVista | null = null;
    const fine = () => {
      if (!this.cine) return;
      this.salta = null;
      this.cine = false;
      E.finisci();
      view.cine = null;
      vista?.chiudi();
      if (!this.host.coop()) b.entra = 0;
      this.host.setModal(false);
    };
    this.salta = fine;
    const alto = view.altezza(b);
    view.cine = { x: b.x, z: b.z - alto * 0.4, zoom: 1, svelta: 5 };
    vista = entrataOverlay(
      this.host.ui,
      { ...info, barra: ENEMY_BY_ID[b.defId].name, rank: b.rank },
      { copione: COPIONI[b.defId], calm: view.calm, arrivo: ARRIVO, ruggito: RUGGITO, fine: FINE },
      fine,
    );
    E.inizia({
      id: b.id, def: b.defId, x: b.x, z: b.z, secs: e.secs, calm: view.calm, alto, r: b.r, scala: b.scale || 1,
      su: (T) => {
        vista?.passo(T);
        // col ruggito l'inquadratura scende un poco: il volto resta alto, sopra il nome
        if (view.cine && T > 2.1) view.cine.z = b.z - alto * 0.3;
        // il boss è sparito (l'altro è uscito, la partita è cambiata) o il copione è finito
        if (T >= FINE || b.dead || this.host.world() !== w) fine();
      },
    });
    if (barru) play('vento');
  }

  /** chiude la scena in corso (serve alle prove e a chi esce a metà) */
  salta: (() => void) | null = null;

  // ───────────────────────── battute fra eroi ─────────────────────────

  private banterTick(w: World, dt: number) {
    if (this.host.isBusy() || this.cine) return;
    this.banterT -= dt;
    const hero = w.hero;
    const fighting = w.units.some((u) => u.team === 'mostri' && !u.dead && u.awake && Math.hypot(u.x - hero.x, u.z - hero.z) < 9);
    if (fighting) {
      this.idleT = 0;
      return;
    }
    this.idleT = hero.moving ? 0 : this.idleT + dt;
    const reg = regionOf(this.host.map, hero.x, hero.z);
    let trig: BanterTrigger | null = null;
    if (reg !== this.lastRegion) {
      const first = this.lastRegion === '';
      this.lastRegion = reg;
      if (!first && this.banterT < BANTER_GAP - 20) trig = reg === 'villaggio' ? 'villaggio' : 'regione';
    }
    const night = (this.host.view as unknown as { dayPhase: number }).dayPhase !== undefined && isNightPhase((this.host.view as unknown as { dayPhase: number }).dayPhase);
    if (!trig && night && !this.wasNight && this.banterT < BANTER_GAP - 20) trig = 'notte';
    this.wasNight = night;
    if (!trig && this.idleT > BANTER_IDLE && this.banterT <= 0) trig = 'fermo';
    if (!trig && this.banterT <= -BANTER_GAP) trig = reg === 'villaggio' ? 'villaggio' : 'regione';
    if (trig) this.banter(w, trig, reg);
  }

  /** Fa parlare la squadra (anche per i test nel browser). */
  banter(w: World, trigger: BanterTrigger, region = regionOf(this.host.map, w.hero.x, w.hero.z), boss?: string) {
    const team = w.team.map((s) => ({ id: s.def.id, name: s.def.name, role: s.def.role, rarity: s.def.rarity }));
    const lines = pickBanter(team, { trigger, region, boss }, Math.random, this.recent);
    if (!lines.length) return;
    this.banterT = BANTER_GAP;
    this.idleT = 0;
    for (const l of lines) {
      this.recent.push(l.text);
      if (this.recent.length > 24) this.recent.shift();
    }
    this.queue.push(...lines);
    if (this.queueT <= 0) this.queueT = 0.01;
  }

  private queueTick(dt: number) {
    if (this.queueT <= 0 || this.parla) return;
    this.queueT -= dt;
    if (this.queueT > 0 || this.cine || this.host.isBusy()) {
      if (this.queueT <= 0) this.queueT = 0.3;
      return;
    }
    const w = this.host.world();
    const l = this.queue.shift();
    if (!w || !l) return;
    const slot = w.team[l.who];
    if (!slot) return;
    const secs = Math.max(3, Math.min(5.5, 1.6 + l.text.length / 20));
    const RC: Record<string, string> = { comune: '#c8d4e4', rara: '#6ec0ff', epica: '#cf8cff', leggendaria: '#ffcc55' };
    banterBubble(slot.def.name, portrait(slot.def.id, slot.skin), l.text, RC[slot.def.rarity] ?? '#fff', secs, () => {
      this.parla = false;
      this.queueT = this.queue.length ? 0.3 : 0;
    });
    this.parla = true;
  }

  // ───────────────────────── amici che accorrono ─────────────────────────

  private allyCheck(w: World, dt: number) {
    this.allyT -= dt;
    if (this.allyT > 0) return;
    this.allyT = 1;
    const hero = w.hero;
    if (hero.dead || hero.hp > hero.maxHp * 0.35) return;
    const danger = w.units.some((u) => u.team === 'mostri' && !u.dead && u.awake && Math.hypot(u.x - hero.x, u.z - hero.z) < 7);
    if (!danger) return;
    const day = today();
    const ready = alliesReady(this.p, day);
    if (!ready.length) return;
    const npc = ready[Math.floor(Math.random() * ready.length)];
    const ally = PERKS[npc].ally!;
    story(this.p).aiuti[npc] = day;
    w.callAlly(ally.summon, ally.n);
    this.host.flash(ally.text, 'ult');
    play('campana');
    saveProfile(this.p);
  }

  // ───────────────────────── conversazioni ─────────────────────────

  /**
   * Prima di aprire il dialogo normale: se l'abitante ha un bivio in sospeso (e niente da
   * consegnare), si apre la scelta. Restituisce true se ha preso lui la conversazione.
   */
  interceptTalk(npc: string, t: Talk): boolean {
    if (this.host.coop()?.role === 'guest') return false;
    if (t.choices.some((c) => c.kind === 'consegna')) return false;
    const b = pendingBivio(this.p, npc);
    if (!b || this.later.has(b.id)) return false;
    this.openBivio(b);
    return true;
  }

  /** Aggiunge al dialogo cuori, regali, confidenze e doni dell'amicizia. Conta la chiacchierata del giorno. */
  decorate(npc: string, t: Talk): Talk {
    const p = this.p;
    if (!NPCS[npc]) return t;
    const up = dailyTalk(p, npc, today());
    if (up > 0) this.host.toast(`Amicizia con ${NPCS[npc].name}: ${hearts(p, npc)} ♥`, 2.6, '#ff8aa0');
    const extra: Choice[] = [];
    const bv = this.host.coop()?.role === 'guest' ? null : pendingBivio(p, npc);
    if (bv) extra.push({ kind: 'storia', id: `bivio:${bv.id}`, label: `⚖ ${bv.title}` });
    // un dono alla volta (il più vecchio): le scelte del dialogo restano poche
    for (const g of pendingGifts(p, npc).slice(0, 1)) extra.push({ kind: 'storia', id: `dono:${g.level}`, label: g.level === 5 ? '♥ Ricevi il suo dono più caro' : '♥ Ricevi un dono' });
    const clue = CLUES.find((c) => c.bond?.npc === npc && clueAvailable(p, c, this.h));
    if (clue) extra.push({ kind: 'storia', id: `indizio:${clue.id}`, label: '♥ «Posso confidarti una cosa?»' });
    else if (PERKS[npc]?.secret && hearts(p, npc) >= 2) extra.push({ kind: 'storia', id: 'confidenza', label: 'Chiedi una confidenza' });
    extra.push({ kind: 'storia', id: 'regalo', label: 'Fai un regalo' });
    if (!extra.length) return { ...t, hearts: hearts(p, npc) };
    // le scelte della storia vanno prima di "chiudi" (che resta sempre l'ultima)
    const bye = t.choices.filter((c) => c.kind === 'chiudi');
    const rest = t.choices.filter((c) => c.kind !== 'chiudi');
    return { ...t, hearts: hearts(p, npc), choices: [...rest, ...extra, ...bye] };
  }

  /** Una scelta "storia" del dialogo. */
  choice(npc: string, id: string) {
    const p = this.p;
    const name = NPCS[npc]?.name ?? '';
    if (id === 'regalo') return this.openGift(npc);
    if (id.startsWith('bivio:')) return BIVIO_BY_ID[id.slice(6)] && this.openBivio(BIVIO_BY_ID[id.slice(6)]);
    if (id === 'confidenza') return this.read(`${name} si confida`, `Amicizia ${hearts(p, npc)} ♥`, PERKS[npc]?.secret ?? '');
    if (id.startsWith('indizio:')) return this.showClue(id.slice(8));
    if (id.startsWith('dono:')) {
      const level = Number(id.slice(5)) as 4 | 5;
      const g = pendingGifts(p, npc).find((x) => x.level === level);
      if (!g) return;
      claimGift(p, npc, level);
      if (g.coins) p.coins += g.coins;
      if (g.potions) this.host.addPotions(g.potions);
      if (g.item) addItem(p.inv, g.item, 3);
      saveProfile(p);
      this.read(`Il dono di ${name}`, level === 5 ? 'Amicizia ♥♥♥♥♥' : 'Amicizia ♥♥♥♥', g.text, g.coins ? `+${g.coins} monete` : g.potions ? `+${g.potions} pozioni` : g.item ? `+3 ${ITEM_BY_ID[g.item]?.name ?? g.item}` : undefined, () => {
        if (g.gear) this.host.grantGear(g.gear);
        this.host.refreshMarks();
      });
    }
  }

  private openGift(npc: string) {
    const p = this.p;
    const t = TASTES[npc];
    const items = p.inv
      .filter((s) => ITEM_BY_ID[s.id] && ITEM_BY_ID[s.id].kind !== 'equip')
      .map((s) => ({ id: s.id, name: ITEM_BY_ID[s.id].name, n: s.n, icon: itemIcon(s.id), liked: !!t?.ama.includes(s.id) && hearts(p, npc) >= 2 }));
    this.host.setModal(true);
    giftDialog(this.host.ui, NPCS[npc].name, items, (id) => {
      this.host.setModal(false);
      if (!id) return;
      const r = giveGift(p, npc, id, today());
      if (!r.ok) return this.host.toast(r.why);
      removeItem(p.inv, id, 1);
      const lines = GIFT_REPLY[r.taste];
      const say = lines[Math.floor(Math.random() * lines.length)];
      this.host.toast(`${NPCS[npc].name}: «${say}»`, 4, r.taste === 'gradito' ? '#ff8aa0' : undefined);
      if (r.gained > 0) {
        this.host.flash(`Amicizia con ${NPCS[npc].name}: ${hearts(p, npc)} ♥`, 'ult');
        play('campana');
      }
      saveProfile(p);
      this.host.refreshMarks();
    });
  }

  /** "!" sopra la testa anche per bivi, doni e confidenze dell'amicizia. */
  mark(npc: string): '!' | '' {
    const p = this.p;
    if (this.host.coop()?.role !== 'guest' && pendingBivio(p, npc)) return '!';
    if (pendingGifts(p, npc).length) return '!';
    if (CLUES.some((c) => c.bond?.npc === npc && clueAvailable(p, c, this.h))) return '!';
    return '';
  }

  // ───────────────────────── bivi morali (col voto in due) ─────────────────────────

  private openBivio(b: BivioDef) {
    const npc = NPCS[b.npc];
    const co = this.host.coop();
    this.host.setModal(true);
    this.guestVote = null;
    const dlg = choiceDialog(
      this.host.ui,
      {
        speaker: npc?.name ?? '',
        role: npc?.title ?? '',
        title: b.title,
        text: b.text,
        hearts: npc ? hearts(this.p, b.npc) : undefined,
        options: b.options.map((o) => ({ id: o.id, label: o.label })),
        later: true,
        note: co ? 'In due: il tuo compagno sta votando. Se non siete d’accordo, decidi tu.' : undefined,
      },
      (opt) => {
        this.choiceOpen = null;
        this.host.setModal(false);
        if (co?.role === 'host') co.send({ k: 'chiudi-scelta', bivio: b.id });
        if (!opt) {
          this.later.add(b.id);
          return;
        }
        this.resolve(b.id, opt);
      },
    );
    this.choiceOpen = { bivio: b.id, ...dlg };
    if (co?.role === 'host') co.send({ k: 'scelta', bivio: b.id, speaker: npc?.name ?? '', title: b.title, text: b.text, options: b.options.map((o) => ({ id: o.id, label: o.label })) });
  }

  private resolve(bivio: string, opt: string) {
    const p = this.p;
    const b = BIVIO_BY_ID[bivio];
    const vote = this.guestVote?.bivio === bivio ? this.guestVote.opt : null;
    const o = choose(p, bivio, opt);
    if (!o) return;
    for (const [npc, n] of Object.entries(o.fx.bonds ?? {})) addBond(p, npc, n);
    if (o.fx.potions) this.host.addPotions(o.fx.potions);
    saveProfile(p);
    const co = this.host.coop();
    const agree = vote === null ? '' : vote === opt ? ' (il compagno era d’accordo)' : ' (il compagno avrebbe scelto diversamente: hai deciso tu)';
    if (co?.role === 'host') co.send({ k: 'esito', text: `${b.title}: «${o.label}»${agree}` });
    this.read(b.title, 'La tua scelta', o.reply, o.fx.coins ? `${o.fx.coins > 0 ? '+' : ''}${o.fx.coins} monete${agree}` : agree.trim() || undefined, () => {
      if (o.fx.gear) this.host.grantGear(o.fx.gear);
      if (o.fx.clue) this.host.toast('Nuovo indizio nel diario dei segreti', 3, '#7dffcf');
      this.refreshVillage();
      this.host.refreshMarks();
      this.host.save();
    });
  }

  // ───────────────────────── missioni, boss, finale ─────────────────────────

  /** Dopo una consegna: amicizia con chi l'ha data, premi dei capitoli leggendari. */
  afterTurnIn(q: QuestDef) {
    const p = this.p;
    const personal = Object.values(PERSONAL_LINES).some((l) => l.includes(q.id));
    const up = addBond(p, q.giver, QUEST_POINTS + (personal ? 6 : 0));
    if (up > 0) setTimeout(() => this.host.toast(`Amicizia con ${NPCS[q.giver]?.name}: ${hearts(p, q.giver)} ♥`, 3, '#ff8aa0'), 900);
    for (const [hero, ch] of Object.entries(LEGEND_CHAPTERS)) {
      if (ch.quests[ch.quests.length - 1] !== q.id) continue;
      const own = p.heroes[hero];
      const def = heroById(hero);
      const skin = own && ch.skins.find((s) => !own.skins.includes(s));
      if (own && skin) {
        own.skins.push(skin);
        markNewSkin(p, hero, skin);
        const sk = def.skins.find((s) => s.id === skin);
        setTimeout(() => this.host.flash(`Capitolo di ${def.name} completato: nuova skin «${sk?.name ?? skin}»!`, 'ult'), 1200);
      } else if (!p.gear.includes(ch.gear) && !venduto(p, ch.gear)) setTimeout(() => this.host.grantGear(ch.gear), 1200);
      else p.coins += 500;
    }
    if (q.id === 'sigillo' || q.id === 'cripta') this.refreshVillage();
    saveProfile(p);
  }

  /** Un boss è caduto: frammenti d'indizio, il sigillo che si incrina, una battuta della squadra. */
  onBossKilled(defId: string) {
    const p = this.p;
    const w = this.host.world();
    const clue = CLUES.find((c) => c.boss === defId && !story(p).indizi.includes(c.id));
    const chain = sealStrength(p);
    setTimeout(() => {
      if (defId === FINAL_BOSS) return this.endingChoice();
      if (clue) this.showClue(clue.id);
      else if (['boss-ratto', 'boss-ragno', 'boss-cavaliere', 'boss-golem', 'boss-scorpione', 'boss-wyrm', 'boss-spore'].includes(defId))
        this.host.toast(chain > 0 ? `Lontano, a Pietranera, la fontana si incrina. Catene rimaste: ${chain}` : 'A Pietranera, la fontana si spacca. Il sigillo è spezzato.', 4.5, '#7dffcf');
      if (w) setTimeout(() => this.banter(w, 'boss', undefined, defId), 2500);
      this.refreshVillage();
    }, 2600);
  }

  /** Dopo Vigilio: la scelta del finale fra quelli possibili. */
  endingChoice() {
    const p = this.p;
    if (story(p).finale) return;
    const open = endingsOpen(p, this.h);
    const locked = ENDINGS.filter((e) => !open.includes(e));
    const co = this.host.coop();
    this.host.setModal(true);
    this.guestVote = null;
    const dlg = choiceDialog(
      this.host.ui,
      {
        speaker: 'Vigilio',
        role: 'il Re Senza Sepolcro, in ginocchio',
        title: 'La fine della storia',
        text: '«Non puoi uccidermi», sussurra il re senza volto. «Nessuno può. Allora, eroe? Cosa farai di me?»',
        options: open.map((e) => ({ id: e.id, label: e.label })),
        note: locked.length ? `Altri finali chiusi: ${locked.map((e) => `${e.title} (${e.need})`).join(' · ')}` : undefined,
      },
      (id) => {
        this.choiceOpen = null;
        this.host.setModal(false);
        if (co?.role === 'host') co.send({ k: 'chiudi-scelta', bivio: 'finale' });
        if (id) this.finish(id);
      },
    );
    this.choiceOpen = { bivio: 'finale', ...dlg };
    if (co?.role === 'host') co.send({ k: 'scelta', bivio: 'finale', speaker: 'Vigilio', title: 'La fine della storia', text: 'Cosa farete del Re Senza Sepolcro?', options: open.map((e) => ({ id: e.id, label: e.label })) });
  }

  private finish(id: string) {
    const p = this.p;
    if (!reachEnding(p, id, this.h)) return;
    saveProfile(p);
    const co = this.host.coop();
    if (co?.role === 'host') co.send({ k: 'finale', id });
    this.showEnding(id);
  }

  private showEnding(id: string) {
    const e = ENDING_BY_ID[id];
    hideBanter();
    this.host.setModal(true);
    endingOverlay(this.host.ui, e, CREDITS, () => {
      this.host.setModal(false);
      this.refreshVillage();
      this.host.refreshMarks();
      this.host.flash('Il mondo resta aperto: a Pietranera c’è ancora tanto da fare', 'ult');
      this.host.save();
    });
  }

  // ───────────────────────── botteghe ─────────────────────────

  /** Sconto dell'amicizia: restituisce una parte del prezzo (testo da mostrare, o null). */
  onBuy(shop: ShopId, price: number): string | null {
    const npc = Object.values(NPCS).find((n) => n.shop === shop)?.id;
    if (!npc || price <= 0) return null;
    const d = discountOf(this.p, npc);
    if (!d) return null;
    const back = Math.max(1, Math.round(price * d));
    this.p.coins += back;
    return `${NPCS[npc].name} ti fa lo sconto da amico: ti rende ${back} monete`;
  }

  // ───────────────────────── diario dei segreti ─────────────────────────

  openJournal(after?: () => void) {
    const p = this.p;
    const s = story(p);
    const where = (c: (typeof CLUES)[number]) =>
      c.boss ? 'Cade da una delle Ombre' : c.bond ? `Serve l’amicizia di ${NPCS[c.bond.npc]?.name} (${c.bond.level} ♥)` : c.after && !done(p, c.after) ? 'Più avanti nella storia' : `Cerca: ${SPOTS.find((x) => x.id === c.spot)?.name ?? '???'}`;
    const kinds: Record<string, string> = { lettera: 'Lettera', libro: 'Libro', rovina: 'Rovina', frammento: 'Frammento', segreto: 'Confidenza' };
    const bonds = Object.keys(s.legami)
      .filter((k) => NPCS[k])
      .sort((a, b) => (s.legami[b]?.p ?? 0) - (s.legami[a]?.p ?? 0))
      .map((k) => {
        const n = hearts(p, k);
        const per = PERKS[k];
        const next = !per ? 'Ti saluta sempre volentieri.' : n < 2 && per.secret ? 'A 2 ♥ ti farà una confidenza.' : n < 3 && per.discount ? `A 3 ♥: sconto del ${Math.round(per.discount * 100)}% nella sua bottega.` : n < 4 && per.gift ? 'A 4 ♥ ti farà un dono.' : n < 5 && (per.unique || per.ally) ? `A 5 ♥: ${per.unique ? 'un oggetto unico' : ''}${per.unique && per.ally ? ' e ' : ''}${per.ally ? 'accorrerà in battaglia quando sei in pericolo' : ''}.` : 'Amicizia al massimo.';
        return { name: NPCS[k].name, title: NPCS[k].title, hearts: n, perk: next };
      });
    const choices = Object.entries(s.scelte).map(([id, opt]) => {
      const b = BIVIO_BY_ID[id];
      const o = b.options.find((x) => x.id === opt)!;
      return { title: b.title, text: `«${o.label}» — ${o.reply}` };
    });
    this.host.setModal(true);
    storyJournal(
      this.host.ui,
      {
        seal: sealStrength(p),
        fountain: fountainText(p),
        clues: CLUES.map((c) => ({ title: c.title, kind: kinds[c.kind], text: s.indizi.includes(c.id) ? c.text : null, where: where(c) })),
        secret: hasSecret(p) ? SECRET : null,
        bonds,
        choices,
        ending: s.finale ? `${ENDING_BY_ID[s.finale].title}. ${ENDING_BY_ID[s.finale].epilogue[0]}` : null,
      },
      () => {
        this.host.setModal(false);
        after?.();
      },
    );
  }

  // ───────────────────────── gioco in due ─────────────────────────

  /** Messaggio della storia arrivato dall'altro giocatore. */
  onNet(d: StoryNet) {
    const co = this.host.coop();
    if (!co) return;
    if (co.role === 'guest') {
      if (d.k === 'visione') {
        const v = visionAt(this.p, d.id) ?? null;
        const def = v ?? { title: 'Visione', lines: [] };
        if (def.lines.length) this.showVision(def.title, def.lines);
      } else if (d.k === 'scelta') {
        // il compagno vota: chi ospita decide se non siete d'accordo
        this.choiceOpen?.close();
        const dlg = choiceDialog(
          this.host.ui,
          { speaker: d.speaker, role: 'Scelta di chi ospita', title: d.title, text: d.text, options: d.options, note: 'Vota: la decisione finale spetta a chi ospita la partita.' },
          (opt) => {
            this.choiceOpen = null;
            if (opt) {
              co.send({ k: 'voto', bivio: d.bivio, opt });
              this.host.toast('Voto inviato: decide chi ospita', 3);
            }
          },
        );
        this.choiceOpen = { bivio: d.bivio, ...dlg };
      } else if (d.k === 'chiudi-scelta') {
        if (this.choiceOpen?.bivio === d.bivio) this.choiceOpen.close();
        this.choiceOpen = null;
      } else if (d.k === 'esito') this.host.toast(d.text, 5, '#ffd23f');
      else if (d.k === 'finale' && ENDING_BY_ID[d.id]) this.showEnding(d.id);
    } else if (d.k === 'voto') {
      this.guestVote = { bivio: d.bivio, opt: d.opt };
      const b = BIVIO_BY_ID[d.bivio];
      const label = b?.options.find((o) => o.id === d.opt)?.label ?? ENDING_BY_ID[d.opt]?.label ?? d.opt;
      if (this.choiceOpen?.bivio === d.bivio) this.choiceOpen.vote(`Il compagno vota: «${label}»`);
    }
  }

  /** Per i test nel browser. */
  debug() {
    return {
      spots: () => this.activeSpots(),
      vision: (id: string) => {
        const v = visionAt(this.p, id);
        if (v) this.playVision(id);
      },
      bivio: (id: string) => BIVIO_BY_ID[id] && this.openBivio(BIVIO_BY_ID[id]),
      ending: () => this.endingChoice(),
      banter: (t: BanterTrigger = 'fermo') => {
        const w = this.host.world();
        if (w) this.banter(w, t);
      },
      journal: () => this.openJournal(),
      crypt: CRYPT_ID,
      village: () => villageStage(this.p),
    };
  }
}

function isNightPhase(ph: number): boolean {
  // la fase va da 0 a 1 nel giorno: notte fra le 21 e le 5 circa
  const h = (((ph % 1) + 1) % 1) * 24;
  return h > 21 || h < 5;
}

export { SHOPS };
