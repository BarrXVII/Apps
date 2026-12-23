// Il mondo da esplorare, lato gioco: panchine e punti panoramici (ci si siede e la camera mostra il
// paesaggio), luoghi segreti (si scoprono entrandoci), caccia al tesoro (mappe strappate e scavo) e
// duelli nell'arena del villaggio. main.ts lo chiama con pochi agganci; le regole stanno in
// game/mondo.ts e game/treasure.ts, la grafica in render/digfx.ts e ui/mondo.ts.
import type { World, Unit } from './game/combat';
import type { OverworldData } from './game/overworld';
import type { Profile } from './game/save';
import type { Bought } from './game/shops';
import { DUELS } from './game/shops';
import { ITEM_BY_ID } from './game/items';
import { GEAR_BY_ID } from './game/gear';
import { ARMA_BY_ID } from './game/weapons';
import { PANORAMA_COINS, SECRET_REWARDS, benchUnder, discoverPanorama, discoverSecret, secretAt, secretOpen } from './game/mondo';
import { chestMapChance, digSpotAt, drawMap, finishDig, treasureHint, treasureSketch, treasureSpots, type TreasureSpot } from './game/treasure';
import type { GameView } from './render/view';
import type { Rig } from './render/models';
import { DigFx, buildShovel, digPose } from './render/digfx';
import { setMoonGlow } from './render/mondo';
import { onTerrace } from './game/vedetta';
import { playWorld, setMusicDuck } from './audio';
import { secretDialog, tornMapDialog } from './ui/mondo';

export interface MondoHost {
  map: OverworldData;
  profile: Profile;
  view: GameView;
  ui: HTMLElement;
  world(): World | null;
  /** una finestra aperta, la pausa o dentro una casa: niente scoperte né dialoghi */
  busy(): boolean;
  setModal(on: boolean): void;
  guest(): boolean;
  night(): boolean;
  weather(): string;
  toast(text: string, secs?: number, color?: string): void;
  flash(text: string, cls?: string): void;
  play(s: string): void;
  save(): void;
  grantWeapon(id: string): void;
  grantGear(id: string): void;
  addItem(id: string, n: number): number;
  addCoins(n: number): void;
  freezeInput(): void;
}

/** durata di un colpo di pala e numero di colpi */
const THRUST = 0.62;
const THRUSTS = 4;

type Dig = { spot: TreasureSpot; t: number; hits: number; risen: boolean; opened: boolean; done: boolean; face: number };

export class Mondo {
  private fx: DigFx;
  private dig: Dig | null = null;
  private shovel: THREE_Object | null = null;
  private seatedT = -1;
  private seatKey = '';
  /** dialoghi da mostrare appena non c'è nessuna finestra aperta */
  private queue: (() => void)[] = [];
  private checkT = 0;
  private hinted = new Set<string>();
  private duel: { id: string; foes: number[]; t: number } | null = null;

  constructor(private host: MondoHost) {
    this.fx = new DigFx(host.view.scene);
    host.view.poseHook = (u, rig, dt) => this.pose(u, rig, dt);
  }

  // ───────────────────────── a ogni fotogramma ─────────────────────────

  /** Da chiamare a ogni fotogramma del mondo aperto (anche se `busy`, per le animazioni). */
  tick(dt: number) {
    const w = this.host.world();
    this.fx.update(dt);
    if (!w || w.d !== this.host.map) {
      this.sitEnd();
      return;
    }
    setMoonGlow(secretOpen('cerchio', this.host.night(), this.host.weather()));
    if (this.dig) this.digTick(w, dt);
    this.sitTick(w, dt);
    // seduti o mentre si scava il segnalino della missione non copre la scena
    if (this.dig || this.seatedT >= 0) this.host.view.questGoal = null;
    this.duelTick(w, dt);
    if (this.host.busy()) return;
    const q = this.queue.shift();
    if (q) {
      q();
      return;
    }
    this.checkT += dt;
    if (this.checkT < 0.2) return;
    this.checkT = 0;
    this.discover(w);
  }

  /** Scoperte camminando: luoghi segreti; un cenno quando si è vicini a un punto panoramico. */
  private discover(w: World) {
    const h = w.hero;
    if (h.dead) return;
    const p = this.host.profile;
    const s = secretAt(p, h.x, h.z, this.host.map);
    if (s) {
      if (!secretOpen(s.kind, this.host.night(), this.host.weather())) {
        if (!this.hinted.has(s.id)) {
          this.hinted.add(s.id);
          this.host.toast('Le pietre ritte sono spente. Forse si svegliano di notte, o sotto la pioggia…', 4, '#b8c8ff');
        }
        return;
      }
      const r = discoverSecret(p, s.id);
      if (r) this.secretFound(w, s.name, s.id);
      return;
    }
    // la Torre di Guardia: passandoci accanto, un cenno alle panchine panoramiche lassù
    const tw = this.host.map.watchtower;
    if (tw && !this.hinted.has('torre-vedetta') && !onTerrace(this.host.map, h.x, h.z) && Math.hypot(tw.foot.x + 0.5 - h.x, tw.foot.y + 0.5 - h.z) < 3.5) {
      const left = this.host.map.panoramas.filter((v) => v.id.startsWith('torre-vedetta') && !p.panorami?.includes(v.id)).length;
      this.hinted.add('torre-vedetta');
      if (left) this.host.toast(`${tw.name}: sali la scala, in cima ci sono due panchine panoramiche`, 3.5, '#ffe7a8');
    }
    for (const v of this.host.map.panoramas) {
      if (p.panorami?.includes(v.id) || this.hinted.has(v.id)) continue;
      // quelle in cima alla torre si annunciano solo a chi è salito
      if (onTerrace(this.host.map, v.x + 0.5, v.y + 0.5) !== onTerrace(this.host.map, h.x, h.z)) continue;
      if (Math.hypot(v.x + 0.5 - h.x, v.y + 0.5 - h.z) < 4) {
        this.hinted.add(v.id);
        this.host.toast(`${v.name}: siediti sulla panchina e guarda il paesaggio`, 3.5, '#ffe7a8');
      }
    }
  }

  private secretFound(w: World, name: string, id: string) {
    const r = SECRET_REWARDS[id];
    const h = w.hero;
    playWorld('segreto');
    w.events.push({ k: 'boom', x: h.x, z: h.z, r: 2.6, color: '#9fe7ff' });
    w.events.push({ k: 'scuoti', amount: 0.25 });
    const gifts: string[] = [`${r.coins} monete`];
    this.host.addCoins(r.coins);
    for (const it of r.items ?? []) {
      const n = this.host.addItem(it.id, it.n);
      if (n) gifts.push(`${ITEM_BY_ID[it.id]?.name ?? it.id}${n > 1 ? ` ×${n}` : ''}`);
    }
    if (r.arma && ARMA_BY_ID[r.arma]) gifts.push(ARMA_BY_ID[r.arma].name);
    if (r.gear && GEAR_BY_ID[r.gear]) gifts.push(GEAR_BY_ID[r.gear].name);
    this.host.save();
    this.host.setModal(true);
    this.host.freezeInput();
    secretDialog(this.host.ui, name, r.lore, gifts, () => {
      this.host.setModal(false);
      // armi e armature arrivano con le loro finestre, dopo
      if (r.arma) this.host.grantWeapon(r.arma);
      if (r.gear) this.host.grantGear(r.gear);
    });
  }

  // ───────────────────────── panchine ─────────────────────────

  private sitTick(w: World, dt: number) {
    const h = w.hero;
    const bench = h.sit ? benchUnder(h.x, h.z, this.host.map) : null;
    if (!bench) {
      this.sitEnd();
      return;
    }
    const key = bench.key ?? `${bench.x},${bench.y}`;
    if (this.seatedT < 0 || this.seatKey !== key) {
      this.seatedT = 0;
      this.seatKey = key;
      document.body.classList.add('mondo-panorama');
      // si guarda nella direzione della panchina (verso il paesaggio)
      this.host.view.panoDir = bench.face ?? h.face;
    }
    this.seatedT += dt;
    this.host.view.panorama = 1;
    setMusicDuck(0.35);
    // punto panoramico: dopo un attimo seduti si scopre e si segna sulla mappa
    if (bench.key?.startsWith('pan:') && this.seatedT > 1.5 && !this.host.busy()) {
      const id = bench.key.slice(4);
      const pv = this.host.map.panoramas.find((v) => v.id === id);
      if (pv && discoverPanorama(this.host.profile, id)) {
        this.host.addCoins(PANORAMA_COINS);
        this.host.save();
        playWorld('panorama');
        this.host.flash(`◉ ${pv.name}`, 'ult');
        this.host.toast(`Punto panoramico scoperto (+${PANORAMA_COINS} monete): ora è segnato sulla mappa`, 3.5, '#ffe7a8');
      }
    }
  }

  private sitEnd() {
    if (this.seatedT < 0) return;
    this.seatedT = -1;
    this.seatKey = '';
    this.host.view.panorama = 0;
    document.body.classList.remove('mondo-panorama');
    setMusicDuck(1);
  }

  // ───────────────────────── caccia al tesoro ─────────────────────────

  /** Azione per il pulsante "usa" (quando non c'è niente di meglio vicino). */
  act(): { label: string; name: string; kind: string } | null {
    const w = this.host.world();
    if (!w || this.dig || w.hero.dead || w.d !== this.host.map) return null;
    const s = digSpotAt(this.host.profile, w.hero.x, w.hero.z, this.host.map);
    return s ? { label: 'Scava', name: 'Croce della mappa', kind: 'scava' } : null;
  }

  /** "Usa" premuto senza oggetti né persone vicine: si scava, se c'è da scavare. */
  use(): boolean {
    const w = this.host.world();
    if (!w || this.dig || !this.act()) return false;
    const spot = digSpotAt(this.host.profile, w.hero.x, w.hero.z, this.host.map)!;
    const h = w.hero;
    // si scava verso la camera, un po' di tre quarti: si vedono la pala, la terra e lo scrigno
    const face = spot.x + 0.5 >= h.x ? 0.55 : -0.55;
    h.face = face;
    this.dig = { spot, t: 0, hits: 0, risen: false, opened: false, done: false, face };
    const hx = h.x + Math.sin(face) * 0.85;
    const hz = h.z + Math.cos(face) * 0.85;
    this.fx.start(hx, hz, -face + Math.PI);
    return true;
  }

  get digging() {
    return !!this.dig;
  }

  private digTick(w: World, dt: number) {
    const d = this.dig!;
    const h = w.hero;
    // mentre si scava non ci si muove (ci si può solo difendere: un mostro interrompe lo scavo)
    w.input.mx = w.input.mz = 0;
    w.input.use = false;
    h.face = d.face;
    h.moving = false;
    if (h.dead || h.hitFlash > 0.05) {
      this.host.toast('Scavo interrotto!', 2, '#ff8a80');
      this.fx.end();
      this.dig = null;
      return;
    }
    d.t += dt;
    const dirtT = 0.35 + d.hits * THRUST + THRUST * 0.6;
    if (d.hits < THRUSTS && d.t >= dirtT) {
      d.hits++;
      this.fx.impact(d.hits);
      playWorld('pala');
      w.events.push({ k: 'scuoti', amount: 0.12 + d.hits * 0.03 });
    }
    const end = 0.35 + THRUSTS * THRUST;
    if (!d.risen && d.t >= end + 0.15) {
      d.risen = true;
      this.fx.rise();
      playWorld('scrigno');
      w.events.push({ k: 'scuoti', amount: 0.35 });
    }
    if (!d.opened && d.t >= end + 1.7) {
      d.opened = true;
      this.fx.open();
      this.host.play('forziere');
      this.reward(w, d.spot);
    }
    if (d.t >= end + 3.6) {
      this.fx.end();
      this.dig = null;
    }
  }

  private reward(w: World, spot: TreasureSpot) {
    const loot = finishDig(this.host.profile, spot);
    const h = w.hero;
    this.host.addCoins(loot.coins);
    const got: string[] = [`${loot.coins} monete`];
    for (const it of loot.items) {
      const n = this.host.addItem(it.id, it.n);
      if (n) got.push(`${ITEM_BY_ID[it.id]?.name ?? it.id}${n > 1 ? ` ×${n}` : ''}`);
    }
    w.events.push({ k: 'testo', x: h.x, z: h.z, text: `+${loot.coins}`, color: '#ffd23f' });
    w.events.push({ k: 'boom', x: h.x + Math.sin(h.face) * 0.85, z: h.z + Math.cos(h.face) * 0.85, r: 1.8, color: '#ffd23f' });
    this.host.flash('Tesoro trovato!', 'ult');
    this.host.toast(got.join(' · '), 4, '#ffe7a8');
    this.host.save();
    if (loot.gear) {
      const g = loot.gear;
      setTimeout(() => this.host.grantGear(g.id), 1200);
    }
  }

  /** Posa dell'eroe che scava (pala in mano) e che si inginocchia davanti allo scrigno. */
  private pose(u: Unit, rig: Rig, dt: number) {
    void dt;
    const w = this.host.world();
    if (!w || u.id !== w.hero.id) return;
    const d = this.dig;
    if (!d && !this.shovel) return;
    if (!this.shovel && rig.armR) {
      this.shovel = buildShovel();
      this.shovel.position.set(0, -0.42, 0.06);
      this.shovel.rotation.x = -0.25;
    }
    if (this.shovel && rig.armR && this.shovel.parent !== rig.armR) rig.armR.add(this.shovel);
    if (!d) {
      if (this.shovel) this.shovel.visible = false;
      return;
    }
    const end = 0.35 + THRUSTS * THRUST;
    const digging = d.t < end + 0.1;
    const ph = d.t < 0.35 ? 0.3 * (d.t / 0.35) : ((d.t - 0.35) % THRUST) / THRUST;
    const kneel = d.t > end + 0.3 ? Math.min(1, (d.t - end - 0.3) / 0.5) * (d.t > end + 3.1 ? Math.max(0, 1 - (d.t - end - 3.1) / 0.5) : 1) : 0;
    digPose(rig, ph, digging, kneel, this.shovel);
  }

  // ───────────────────────── mappe ─────────────────────────

  /** Un baule appena aperto per la prima volta: a volte dentro c'è una mappa strappata. */
  chestOpened(rich: boolean) {
    if (Math.random() >= chestMapChance(rich)) return;
    const s = drawMap(this.host.profile, Math.random, this.host.map);
    if (!s) return;
    this.host.save();
    this.queue.push(() => {
      this.host.play('carta');
      this.showMaps(s.i, 'Una mappa strappata!');
    });
  }

  /** Dopo un acquisto in bottega: mappa del cartografo o duello nell'arena. */
  bought(r: Bought) {
    if (r.mappa !== undefined) {
      const i = r.mappa;
      // la bottega è ancora aperta: la mappa si mostra sopra
      this.showMaps(i, 'Mappa del tesoro', true);
    }
    if (r.duello) this.startDuel(r.duello);
  }

  /** Le mappe in mano, sfogliabili (la prima mostrata è `first`). */
  showMaps(first?: number, title = 'Mappe del tesoro', overShop = false) {
    const p = this.host.profile;
    const spots = treasureSpots(this.host.map);
    const maps = (p.tesori?.mappe ?? []).map((i) => spots[i]).filter(Boolean).map((s) => ({ idx: s.i, sketch: treasureSketch(s, this.host.map), hint: treasureHint(s, this.host.map) }));
    if (!maps.length) {
      this.host.toast('Non hai mappe del tesoro: il cartografo del villaggio ne vende, e a volte si trovano nei bauli');
      return;
    }
    if (!overShop) {
      this.host.setModal(true);
      this.host.freezeInput();
    }
    tornMapDialog(this.host.ui, maps, first ?? maps[0].idx, title, () => {
      if (!overShop) this.host.setModal(false);
    });
  }

  /** Segni per la mappa del mondo: punti panoramici e segreti scoperti, zone dei tesori, la Torre. */
  mapMarks(): { x: number; z: number; r: number; color: string; glyph: string; label?: string; labelColor?: string; ring?: number }[] {
    const p = this.host.profile;
    const d = this.host.map;
    const out: ReturnType<Mondo['mapMarks']> = [];
    if (d.tower) out.push({ x: d.tower.door.x + 0.5, z: d.tower.y + 0.5, r: 8, color: '#e8c25a', glyph: '▲', label: 'Torre dell’Infinito', labelColor: '#ffe7a8' });
    for (const v of d.panoramas) if (p.panorami?.includes(v.id)) out.push({ x: v.x + 0.5, z: v.y + 0.5, r: 6, color: '#ffe7a8', glyph: '◉', label: v.name, labelColor: '#ffe7a8' });
    for (const s of d.secrets) if (p.segreti?.includes(s.id)) out.push({ x: s.x + 0.5, z: s.y + 0.5, r: 6, color: '#9fe7ff', glyph: '◇', label: s.name, labelColor: '#bff0ff' });
    const spots = treasureSpots(d);
    for (const i of p.tesori?.mappe ?? []) {
      const s = spots[i];
      if (!s) continue;
      // solo la zona, non il punto: il resto lo dice la mappa strappata
      const ox = ((i * 7) % 9) - 4;
      const oz = ((i * 5) % 9) - 4;
      out.push({ x: s.x + 0.5 + ox, z: s.y + 0.5 + oz, r: 5, color: '#ff6a5a', glyph: '×', ring: 10 });
    }
    return out;
  }

  // ───────────────────────── duelli ─────────────────────────

  private startDuel(id: string) {
    const w = this.host.world();
    const du = DUELS.find((x) => x.id === id);
    if (!w || !du) return;
    if (this.host.guest()) {
      // in due i mostri li muove chi ospita: il duello lo compra lui
      this.host.addCoins(du.price);
      this.host.toast('In due il duello lo avvia chi ospita la partita: monete restituite', 3.5);
      return;
    }
    const a = this.host.map.arena;
    const foes: number[] = [];
    du.foes.forEach((f, i) => {
      const ang = (i / du.foes.length) * Math.PI * 2;
      const u = w.spawnAt(f, a.x + 0.5 + Math.cos(ang) * 2.5, a.y + 0.5 + Math.sin(ang) * 2.5, du.tier);
      u.arena = true;
      u.awake = true;
      u.coins = 0;
      foes.push(u.id);
    });
    this.duel = { id, foes, t: 0 };
    w.events.push({ k: 'boom', x: a.x + 0.5, z: a.y + 0.5, r: 3, color: '#ffb84a' });
  }

  /** duello in corso nell'arena (per la bottega: uno alla volta) */
  get dueling() {
    return !!this.duel;
  }

  private duelTick(w: World, dt: number) {
    const du = this.duel;
    if (!du) return;
    du.t += dt;
    const def = DUELS.find((x) => x.id === du.id)!;
    const alive = w.units.filter((u) => du.foes.includes(u.id) && !u.dead);
    const a = this.host.map.arena;
    const h = w.hero;
    const out = Math.hypot(h.x - a.x - 0.5, h.z - a.y - 0.5) > a.r + 6;
    if (!alive.length) {
      this.duel = null;
      this.host.addCoins(def.prize);
      this.host.flash(`${def.name}: vittoria!`, 'ult');
      this.host.toast(`La folla esulta! Ettore ti consegna ${def.prize} monete`, 4, '#ffe7a8');
      this.host.play('vittoria');
      this.host.save();
      return;
    }
    if (h.dead || out || du.t > 240) {
      // fuga o sconfitta: gli avversari tornano nelle gabbie
      for (const u of alive) {
        u.dead = true;
        u.hp = 0;
      }
      w.units = w.units.filter((u) => !du.foes.includes(u.id));
      this.duel = null;
      this.host.toast(h.dead ? 'Il duello è perso' : 'Hai lasciato l’arena: duello annullato', 3, '#ff8a80');
    }
  }
}

type THREE_Object = import('three').Object3D;
