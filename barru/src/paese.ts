// La vita del paese, lato gioco: l'orto condiviso (game/orto.ts, render/orto.ts, ui/orto.ts) e la
// bacheca con commissioni e taglie (game/bacheca.ts, ui/bacheca.ts). main.ts lo chiama con pochi
// agganci, come forgia.ts e scambio.ts. In due l'orto è quello di chi ospita: chi si è unito manda
// richieste numerate e aspetta l'esito; i ricercati compaiono per le taglie di tutti e due.
import * as THREE from 'three';
import type { GameEvent, Unit, World } from './game/combat';
import type { OverworldData } from './game/overworld';
import type { Profile } from './game/save';
import { cleanRicercati, covo, ensureBacheca, presaTaglia, ricercati, type Ricercato, type Taglia } from './game/bacheca';
import { seasonAt } from './game/calendar';
import {
  COLTURA_BY_ID,
  bagnato,
  chiedi,
  chiudi,
  cleanEsito,
  cleanLetti,
  cleanOp,
  compraSemi,
  faiDaSe,
  kStagione,
  K_STAGIONE,
  manca,
  maturo,
  orto,
  piove,
  pronto,
  rispondi,
  stadio,
  type Letto,
  type OpKind,
  type OrtoMsg,
} from './game/orto';
import type { GameView } from './render/view';
import type { Rig } from './render/models';
import { buildAnnaffiatoio } from './render/orto';
import { playOrto } from './audio';
import { ortoDialog } from './ui/orto';

export type PaeseMsg =
  | OrtoMsg
  | { k: 'taglie'; l: Ricercato[] }
  /** un ricercato dell'amico è caduto (anche lontano da lui, dove gli eventi non arrivano) */
  | { k: 'presa'; id: string };

export interface PaeseHost {
  map: OverworldData;
  profile: Profile;
  view: GameView;
  ui: HTMLElement;
  world(): World | null;
  /** il mondo aperto, anche mentre si è in casa */
  open(): World | null;
  /** tempo del mondo in cui si gioca (in due: quello di chi ospita) */
  now(): number;
  today(): string;
  busy(): boolean;
  setModal(on: boolean): void;
  freezeInput(): void;
  guest(): boolean;
  linked(): boolean;
  send(d: PaeseMsg): boolean;
  /** piove sul villaggio */
  rain(): boolean;
  /** monete del borsello di gioco dentro il profilo, e salva */
  save(): void;
  /** salva; false se non c'è riuscito */
  store(): boolean;
  /** monete proprie spese o guadagnate: non vanno contate come raccolte per tutti e due */
  own(delta: number): void;
  toast(text: string, secs?: number, color?: string): void;
  flash(text: string, cls?: string): void;
  /** gli incarichi del giorno esistono già (le commissioni evitano i doppioni) */
  ensureDaily(): void;
  play(s: 'campana'): void;
}

const REACH = 0.95;
/** quanto dura ogni gesto e quando fa effetto */
const GESTO: Record<OpKind, { t: number; at: number }> = { semina: { t: 1.05, at: 0.6 }, acqua: { t: 1.7, at: 1.1 }, raccolto: { t: 1.0, at: 0.55 } };

type Lavoro = { k: OpKind; i: number; c?: string; t: number; fatto: boolean; face: number; gocce: number };

export const minuti = (s: number) => (s < 60 ? 'un attimo' : `${Math.ceil(s / 60)} min`);

export class Paese {
  private lavoro: Lavoro | null = null;
  /** da ospite: l'orto dell'amico, com'è adesso */
  private altro: { id: string; letti: Letto[] } | null = null;
  /** da padrone: i ricercati dell'amico */
  private suoi: Ricercato[] = [];
  private syncT = 9;
  private mandaT = 0;
  private riprovaT = 0;
  private lentoT = 9;
  private sporco = true;
  private can: THREE.Group | null = null;
  private rosa = new THREE.Vector3();
  private hinted = false;
  /** da ospite: chi ospita non sa ancora quali ricercati cerco */
  private taglieDaDire = true;
  private rnd = Math.random;

  constructor(private host: PaeseHost) {
    const before = host.view.poseHook;
    host.view.poseHook = (u, rig, dt) => {
      before?.(u, rig, dt);
      this.posa(u, rig);
    };
  }

  // ───────────────────────── orto ─────────────────────────

  /** I letti che si vedono: i propri, o quelli di chi ospita. Null se non sono ancora arrivati. */
  get letti(): Letto[] | null {
    if (!this.host.guest()) return orto(this.host.profile).letti;
    return this.altro?.letti ?? null;
  }

  private vicino(): number {
    const w = this.host.world();
    if (!w || w.hero.dead || w.d !== this.host.map) return -1;
    const o = this.host.map.orto;
    const h = w.hero;
    if (h.x < o.x0 - 1 || h.x > o.x0 + o.w + 1 || h.z < o.y0 - 1 || h.z > o.y0 + o.h + 1) return -1;
    let best = -1;
    let bd = REACH;
    o.letti.forEach((l, i) => {
      const dx = Math.max(l.x - h.x, 0, h.x - l.x - 2), dz = Math.max(l.y - h.z, 0, h.z - l.y - 1);
      // fra due letti vince quello di fronte a cui si sta
      const d = Math.hypot(dx, dz) + Math.abs(l.x + 1 - h.x) * 0.05;
      if (d < bd) (bd = d), (best = i);
    });
    return best;
  }

  /** Il pulsante "usa" vicino a un letto. */
  act(): { label: string; name: string; kind: string } | null {
    const letti = this.letti;
    if (!letti || this.lavoro) return null;
    const i = this.vicino();
    if (i < 0) return null;
    const l = letti[i];
    const now = this.host.now();
    const c = l.c ? COLTURA_BY_ID[l.c] : undefined;
    if (!c) return { label: 'Semina', name: 'Letto dell’orto', kind: 'orto' };
    if (pronto(l, now)) return { label: 'Raccogli', name: c.nome, kind: 'orto' };
    if (!bagnato(l, now)) return { label: 'Annaffia', name: `${c.nome} · ${Math.floor(maturo(l, now) * 100)}%`, kind: 'orto' };
    return { label: 'Guarda', name: `${c.nome} · ${Math.floor(maturo(l, now) * 100)}%`, kind: 'orto' };
  }

  use(): boolean {
    const w = this.host.world();
    const a = this.act();
    if (!w || !a) return false;
    const i = this.vicino();
    const l = this.letti![i];
    const now = this.host.now();
    if (a.label === 'Semina') this.scegli(i);
    else if (a.label === 'Raccogli') this.inizia('raccolto', i);
    else if (a.label === 'Annaffia') this.inizia('acqua', i);
    else {
      const c = COLTURA_BY_ID[l.c!];
      const k = kStagione(c, seasonAt(now));
// sopra il letto, breve: un avviso lungo sui telefoni piccoli non trova posto
      const o = this.host.map.orto.letti[i];
      w.events.push({ k: 'testo', x: o.x + 1, z: o.y + 0.2, text: `Fra ${minuti(manca(l, now))}${k >= K_STAGIONE ? '' : ' · fuori stagione'}`, color: c.color });
    }
    return true;
  }

  private inizia(k: OpKind, i: number, c?: string) {
    const w = this.host.world();
    if (!w) return;
    const l = this.host.map.orto.letti[i];
    const h = w.hero;
    // si guarda il punto del letto più vicino
    const tx = Math.max(l.x + 0.3, Math.min(l.x + 1.7, h.x)), tz = l.y + 0.5;
    this.lavoro = { k, i, ...(c ? { c } : {}), t: 0, fatto: false, face: Math.atan2(tx - h.x, tz - h.z), gocce: 0 };
  }

  private lavora(w: World, dt: number) {
    const L = this.lavoro!;
    const h = w.hero;
    w.input.mx = w.input.mz = 0;
    w.input.use = false;
    h.face = L.face;
    h.moving = false;
    if (h.dead || h.hitFlash > 0.05) {
      this.lavoro = null;
      return;
    }
    L.t += dt;
    const g = GESTO[L.k];
    if (L.k === 'acqua' && L.t > 0.35 && L.t < 1.4) {
      // il getto esce dalla rosa dell'annaffiatoio
      L.gocce += dt * 105;
      const orto = this.host.view.orto;
      const da = this.can?.parent ? this.can.localToWorld(this.rosa.set(0, 0.02, 0.4)) : this.rosa.set(h.x + Math.sin(h.face) * 0.7, 0.86, h.z + Math.cos(h.face) * 0.7);
      while (L.gocce >= 1) {
        L.gocce--;
        orto?.getto(da.x + (Math.random() - 0.5) * 0.08, da.y, da.z + (Math.random() - 0.5) * 0.08, L.i);
      }
      if (Math.random() < dt * 9) playOrto('acqua');
    }
    if (!L.fatto && L.t >= g.at) {
      L.fatto = true;
      this.esegui(w, L);
    }
    if (L.t >= g.t) this.lavoro = null;
  }

  private esegui(w: World, L: Lavoro) {
    const p = this.host.profile;
    const now = this.host.now();
    if (this.host.guest()) {
      const a = this.altro;
      if (!a || !this.host.linked()) return this.host.toast('L’amico è lontano: riprova fra un attimo', 2.5, '#ffb37a');
      const q = chiedi(p, a.id, L);
      if (typeof q === 'string') return this.host.toast(q, 2.5, '#ffb37a');
      // prima si salva la richiesta (col seme già uscito dal sacchetto), poi parte
      if (!this.host.store()) {
        chiudi(p, q.id, { ok: false });
        return this.host.toast('Memoria del telefono piena: non posso', 3, '#ff8a80');
      }
      this.host.send({ k: 'fai', op: q });
      this.riprovaT = 0;
      if (L.k !== 'raccolto') playOrto(L.k === 'semina' ? 'semi' : 'acqua');
      return;
    }
    const e = faiDaSe(p, L, now, this.rnd);
    if (!e.ok) return this.host.toast(e.why ?? 'Non si può', 2.5, '#ffb37a');
    this.host.save();
    this.sporco = true;
    this.syncT = 9;
    this.dopo(w, L.k, L.i, e.dove ?? null, e.seme ?? 0);
  }

  /** La scritta e il suono di un gesto riuscito. */
  private dopo(w: World, k: OpKind, i: number, dove: { item: string; n: number; casa: number } | null, seme: number) {
    if (k === 'semina') return playOrto('semi');
    if (k !== 'raccolto' || !dove) return;
    const l = this.host.map.orto.letti[i];
    playOrto('raccolto');
    const c = Object.values(COLTURA_BY_ID).find((x) => x.item === dove.item);
    const nome = dove.item === 'farina' ? 'Farina' : (c?.nome ?? dove.item);
    w.events.push({ k: 'testo', x: l.x + 1, z: l.y + 0.3, text: `+${dove.n} ${nome}${seme ? ' · +1 seme' : ''}`, color: c?.color ?? '#a8e070' });
    if (dove.casa) this.host.toast(`Bisaccia piena: ${dove.casa} nel forziere di casa`, 3.5, '#ffe7a8');
  }

  /** La finestra dei semi, davanti a un letto libero. */
  private scegli(i: number) {
    const p = this.host.profile;
    this.host.save();
    this.host.setModal(true);
    this.host.freezeInput();
    let scelto: string | null = null;
    ortoDialog(this.host.ui, p, {
      stagione: seasonAt(this.host.now()),
      buy: (c, n) => {
        const before = p.coins;
        const err = compraSemi(p, c, n);
        if (!err) {
          this.host.own(p.coins - before);
          this.host.save();
        }
        return err;
      },
      plant: (c) => (scelto = c),
      onClose: () => {
        this.host.setModal(false);
        // il letto può essere stato preso dall'amico mentre si sceglieva
        if (!scelto) return;
        if (this.letti?.[i]?.c) this.host.toast('Il tuo amico ha già seminato qui!', 2.5, '#ffb37a');
        else this.inizia('semina', i, scelto);
      },
    });
  }

  // ───────────────────────── a ogni fotogramma ─────────────────────────

  tick(dt: number) {
    const w = this.host.world();
    const p = this.host.profile;
    const guest = this.host.guest();
    if (!guest && this.altro) this.altro = null;
    const here = !!w && w.d === this.host.map;
    if (this.lavoro) {
      if (here && !this.host.busy()) this.lavora(w!, dt);
      else this.lavoro = null;
    }
    const L = this.host.view.orto;
    if (L && here) {
      const o = this.host.map.orto;
      const near = Math.abs(w!.hero.x - o.x0 - o.w / 2) < 30 && Math.abs(w!.hero.z - o.y0 - o.h / 2) < 26;
      L.tick(dt, near);
      this.syncT += dt;
      if (near && this.syncT > 0.4) {
        this.syncT = 0;
        const letti = this.letti;
        const now = this.host.now();
        if (letti) letti.forEach((l, i) => L.set(i, { c: l.c, s: stadio(l, now), wet: bagnato(l, now) }));
        // avvicinandosi, prima che compaia il pulsante di un letto
        if (!this.hinted && !(p.stat.raccolti ?? 0) && this.vicino() < 0 && Math.hypot(w!.hero.x - o.varco.x - 1, w!.hero.z - o.varco.y) < 7) {
          this.hinted = true;
          this.host.toast('L’orto del villaggio: semina e annaffia', 3.5, '#a8e070');
        }
      }
    }
    // cose lente: pioggia, giorno nuovo alla bacheca, ricercati nel mondo
    this.lentoT += dt;
    if (this.lentoT > 1) {
      this.lentoT = 0;
      if (!guest && this.host.rain() && piove(orto(p), this.host.now())) this.sporco = true;
      if (w) {
        const day = p.bacheca?.day;
        this.host.ensureDaily();
        const b = ensureBacheca(p, this.host.today());
        if (b.day !== day) this.taglieCambiate();
        const ow = this.host.open();
        if (ow && !guest) {
          const miei = ricercati(b);
          ow.wanted = this.suoi.length && this.host.linked() ? [...miei, ...this.suoi.filter((r) => !miei.some((m) => m.id === r.id))] : miei;
        }
      }
    }
    if (!this.host.linked()) return;
    if (!guest) {
      this.mandaT += dt;
      if (this.sporco || this.mandaT > 9) {
        this.sporco = false;
        this.mandaT = 0;
        const o = orto(p);
        this.host.send({ k: 'letti', id: o.id, l: o.letti });
      }
    } else {
      // appena il collegamento regge (e a ogni taglia chiusa): chi cerco
      if (this.taglieDaDire && this.host.send({ k: 'taglie', l: ricercati(p.bacheca) })) this.taglieDaDire = false;
      // richieste senza risposta: si rimandano uguali (chi ospita non le rifà due volte)
      this.riprovaT += dt;
      if (this.riprovaT > 3) {
        this.riprovaT = 0;
        if (!this.altro) this.host.send({ k: 'mostra' });
        else for (const op of orto(p).sospesi) if (op.a === this.altro.id) this.host.send({ k: 'fai', op });
      }
    }
  }

  // ───────────────────────── in due ─────────────────────────

  connected() {
    this.sporco = true;
    this.mandaT = 0;
    this.riprovaT = 9;
    this.altro = null;
    this.suoi = [];
    if (this.host.guest()) {
      this.host.send({ k: 'mostra' });
      this.taglieCambiate();
    }
  }
  lost() {
    this.altro = null;
    this.suoi = [];
    this.lavoro = null;
  }

  on(raw: unknown) {
    const m = raw as PaeseMsg | null;
    if (!m || typeof m !== 'object') return;
    const p = this.host.profile;
    const guest = this.host.guest();
    if (m.k === 'letti' && guest) {
      if (typeof m.id !== 'string' || m.id.length > 40) return;
      this.altro = { id: m.id, letti: cleanLetti(m.l) };
      this.syncT = 9;
    } else if (m.k === 'mostra' && !guest) this.sporco = true;
    else if (m.k === 'taglie' && !guest) this.suoi = cleanRicercati(m.l);
    else if (m.k === 'presa' && guest) this.presa(presaTaglia(p.bacheca, { defId: '', wanted: String(m.id) }));
    else if (m.k === 'fai' && !guest) {
      const op = cleanOp(m.op);
      const o = orto(p);
      if (!op || op.a !== o.id) return;
      const before = JSON.stringify([o.letti, o.esiti]);
      const { e, nuovo } = rispondi(o, op, this.host.now(), this.rnd);
      // letto ed esito nello stesso salvataggio, e solo dopo la risposta
      if (nuovo && !this.host.store()) {
        [o.letti, o.esiti] = JSON.parse(before);
        return;
      }
      this.host.send({ k: 'esito', id: op.id, e });
      if (nuovo && e.ok) {
        this.sporco = true;
        this.syncT = 9;
      }
    } else if (m.k === 'esito' && guest) {
      const e = cleanEsito(m.e);
      if (!e || typeof m.id !== 'string') return;
      const r = chiudi(p, m.id, e);
      if (r) {
        this.host.store();
        const w = this.host.world();
        if (!e.ok) this.host.toast(e.why ?? 'Non si può', 2.5, '#ffb37a');
        else if (w && w.d === this.host.map && r.op.k === 'raccolto') this.dopo(w, 'raccolto', r.op.i, r.dove, e.seme ?? 0);
      }
      this.host.send({ k: 'ricevuto', id: m.id });
    } else if (m.k === 'ricevuto' && !guest) {
      const o = orto(p);
      if (typeof m.id === 'string' && o.esiti[m.id]) delete o.esiti[m.id];
    }
  }

  // ───────────────────────── taglie ─────────────────────────

  /** Le proprie taglie sono cambiate: chi ospita deve sapere chi far comparire. */
  taglieCambiate() {
    this.taglieDaDire = true;
    this.lentoT = 9;
  }

  onKill(e: Extract<GameEvent, { k: 'uccisione' }>) {
    if (e.wanted && this.suoi.some((r) => r.id === e.wanted)) {
      this.suoi = this.suoi.filter((r) => r.id !== e.wanted);
      this.host.send({ k: 'presa', id: e.wanted });
    }
    this.presa(presaTaglia(this.host.profile.bacheca, e));
  }

  private presa(t: Taglia | null) {
    if (!t) return;
    this.host.flash(`Taglia compiuta: ${t.name.split(',')[0]}! Riscuoti alla bacheca`, 'ult');
    this.host.play('campana');
    this.host.save();
    this.taglieCambiate();
  }

  /** I covi da segnare sulla mappa (dopo aver letto la bacheca di oggi). */
  covi(): { x: number; y: number; t: Taglia }[] {
    const b = this.host.profile.bacheca;
    if (!b?.letta) return [];
    const out: { x: number; y: number; t: Taglia }[] = [];
    for (const t of b.tag) {
      if (t.presa || t.kind !== 'campione') continue;
      const c = covo(this.host.map, t);
      if (c) out.push({ x: c.x + 0.5, y: c.y + 0.5, t });
    }
    return out;
  }

  // ───────────────────────── posa ─────────────────────────

  private posa(u: Unit, rig: Rig) {
    const w = this.host.world();
    if (!w || u.id !== w.hero.id) return;
    const L = this.lavoro;
    if (this.can) this.can.visible = L?.k === 'acqua' && this.can.parent === rig.armL;
    if (!L) return;
    const g = GESTO[L.k];
    const s = (x: number) => x * x * (3 - 2 * x);
    const env = s(Math.min(1, L.t / 0.28)) * s(Math.min(1, Math.max(0, (g.t - L.t) / 0.26)));
    if (L.k === 'acqua') {
      if (!this.can) this.can = buildAnnaffiatoio();
      // nella sinistra: la destra tiene l'arma, che resta indietro
      if (this.can.parent !== rig.armL && rig.armL) rig.armL.add(this.can);
      this.can.visible = true;
      // prima un passo indietro (l'acqua pesa), poi si versa ondeggiando piano
      const pre = Math.max(0, 1 - Math.abs(L.t - 0.14) / 0.14) * 0.25;
      const v = L.t > 0.3 ? Math.sin((L.t - 0.3) * 5.2) * 0.09 : 0;
      if (rig.armL) {
        rig.armL.rotation.x = -1.2 * env + pre;
        rig.armL.rotation.z = -0.1 + v;
      }
      if (rig.armR) rig.armR.rotation.x = 0.5 * env;
      this.can.rotation.x = 0.55 * env;
      rig.body.rotation.x = 0.16 * env - pre * 0.4;
      rig.body.rotation.z = v * 0.35;
      return;
    }
    // semina e raccolto: ci si china in ginocchio, le mani lavorano la terra
    const m = Math.sin(L.t * 13) * 0.22 * env;
    if (rig.legL) rig.legL.rotation.x = -1.3 * env;
    if (rig.legR) rig.legR.rotation.x = 0.85 * env;
    rig.body.position.y -= 0.2 * env;
    rig.body.rotation.x = 0.42 * env;
    if (rig.armR) rig.armR.rotation.x = -1.0 * env + m;
    if (rig.armL) rig.armL.rotation.x = -0.9 * env - m;
  }
}

