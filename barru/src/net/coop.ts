/**
 * Gioco in due, da due telefoni o computer.
 *
 * Chi crea la partita la "ospita": il suo mondo è quello vero, fa muovere tutti e salva i progressi.
 * L'altro giocatore si collega con un codice di 4 lettere, manda i suoi comandi e riceve lo stato
 * del mondo 20 volte al secondo, che disegna con lo stesso motore grafico (posizioni ammorbidite).
 * Il collegamento è diretto fra i due dispositivi (WebRTC, tramite PeerJS): serve internet solo
 * per trovarsi all'inizio.
 */
import { carView, type CarView } from '../game/caravan';
import { GEAR_BY_ID } from '../game/gear';
import type { DataConnection, Peer } from 'peerjs';
import { INSIEME, makeSlot, type GameEvent, type HeroSlot, type Input, type Pickup, type Projectile, type Unit, type World, type Zone } from '../game/combat';
import { heroById, skinOf } from '../game/heroes';
import { armaFromKey } from '../game/forge';
import type { Needs } from '../game/items';
import type { PetSpec } from '../game/pets';
import type { StoryNet } from '../game/story';
import type { TradeMsg } from '../game/scambi';
import type { PaeseMsg } from '../paese';

/** Come ricostruire una carta dall'altra parte. */
export interface SlotSpec {
  id: string;
  level: number;
  skin: string;
  skill?: string;
  skill2?: string;
  arma?: string;
  /** armature e accessori indossati */
  gear?: string[];
  /** l'armatura non si vede addosso (gli effetti restano) */
  hideGear?: boolean;
  grimoire: string[];
  fame: number;
  // --- talenti e compagni ---
  talents?: string[];
}

export const slotFromSpec = (s: SlotSpec): HeroSlot => makeSlot(s.id, s.level, s.skin, s.skill, { skill2: s.skill2, grimoire: s.grimoire, fame: s.fame, arma: s.arma, gear: (Array.isArray(s.gear) ? s.gear : []).slice(0, 5).map((g) => GEAR_BY_ID[g]), hideGear: s.hideGear === true, talents: Array.isArray(s.talents) ? s.talents.filter((x) => typeof x === 'string').slice(0, 12) : undefined });

/** Stato del mondo che l'ospite manda all'altro giocatore. */
export interface Snapshot {
  /**
   * Gli eroi e i mostri qui attorno. Un'unità mai vista (o dopo un azzeramento) arriva intera; poi
   * arrivano solo i campi cambiati (`del`: campi spariti). Così lo stato pesa pochissimo.
   */
  units: UnitRec[];
  /** unità rimaste uguali dall'ultimo invio (solo l'id) */
  keep?: number[];
  projectiles: Projectile[];
  zones: Zone[];
  pickups: Pickup[];
  /** la squadra del secondo giocatore: vita, ricariche e suprema */
  team: { hp: number; alive: boolean; skillCd: number; skillCd2: number; ult: number }[];
  active: number;
  hero: number;
  /** le sue pozioni e le sue benedizioni (non quelle di chi ospita) */
  potions: number;
  bless?: string[];
  /** monete del secondo giocatore dall'ultimo invio */
  coins: number;
  events: (GameEvent & { p2?: boolean })[];
  respawn: number;
  /** fiato e potenziamenti della squadra del secondo giocatore */
  needs?: { hunger: number; thirst: number; sta: number; exhausted: boolean; sprinting: boolean; boosts: Needs['boosts'] };
  /** ora del giorno e meteo di chi ospita: i due giocatori vedono lo stesso cielo */
  sky?: { tempo: number; weather: string };
  /** oggetti già usati qui attorno (incudini, pozzi, altari): così non si paga due volte */
  used?: number[];
  /** dove si trova il secondo giocatore: mondo aperto, un edificio o una casa (vedi `locOf`) */
  loc?: string;
  /** stato intero (tutte le unità complete): chi lo riceve può buttare quello che aveva */
  key?: boolean;
  /** la carovana in viaggio, se è vicina */
  car?: CarView;
  /** le barche lasciate a riva (barca.ts): quella di chi ospita, quella di chi si è unito */
  orm?: World['ormeggi'];
}

type Look = { id: string; skin: string; arma?: string; gear?: string[] };
/** un'unità nello stato: intera (con `kind`) oppure solo i campi cambiati */
export type UnitRec = Partial<Unit> & { id: number; look?: Look; del?: string[] };

/** Dove sta il secondo giocatore: "o" mondo aperto, "b<id>" edificio ("e" se coi mostri), "hg"/"hh" casa sua o dell'ospite. */
export type Loc = string;

export type Msg =
  | { t: 'ciao'; team: SlotSpec[]; name?: string; pet?: PetSpec | null; zaino?: { potions: number; hunger: number; thirst: number } }
  /** chi si è unito è stato curato (Mirta, la locanda) */
  | { t: 'cura' }
  /** chi si è unito entra nella Torre: da solo da un piano, o (0) dove sta salendo chi ospita */
  | { t: 'sali'; floor: number }
  | { t: 'benvenuto'; name?: string }
  /** lobby: chi ospita è ancora nel menu; dice chi è e con che eroe */
  | { t: 'lobby'; name: string; team: SlotSpec[] }
  /** chi ospita ha avviato il mondo: si carica insieme */
  | { t: 'parte' }
  | { t: 'stato'; s: string }
  | { t: 'comandi'; i: Input; mira?: boolean }
  | { t: 'pausa'; on: boolean }
  /** una magia dell'albero o una combinazione, disegnata da chi si è unito */
  | { t: 'arte'; tecnica: string; name: string; forza: number }
  | { t: 'usa'; id: string }
  /** chi si è unito ha viaggiato con una pietra: chi ospita sposta lì la sua squadra */
  | { t: 'viaggio'; x: number; z: number }
  | { t: 'squadra'; team: SlotSpec[]; pet?: PetSpec | null }
  | { t: 'pozioni'; n: number }
  | { t: 'ciao-ciao' }
  | { t: 'battito' }
  /** chi si è unito vuole entrare in casa sua (con la sua disposizione dei mobili) o uscirne */
  | { t: 'casa'; posti: Record<string, string> }
  | { t: 'esci' }
  /** chi si è unito scende in un piano dei sotterranei; `pieno`: gli manca ancora il sigillo, i mostri ci devono essere */
  | { t: 'sotto'; bld: number; pieno: boolean }
  /** chi ospita porta il secondo giocatore in una casa (di chi è) o in un edificio, o di nuovo fuori */
  | { t: 'dentro'; posti: Record<string, string>; owner: 'host' | 'guest'; bld?: number; enemies?: boolean }
  | { t: 'fuori' }
  /** chi si è unito ha perso il filo (stato incompleto o luogo sbagliato): chi ospita rimanda tutto */
  | { t: 'rifai' }
  | { t: 'avviso'; text: string }
  /** chi ospita porta l'amico nella Torre dell'Infinito (o al piano dopo) */
  | { t: 'torre'; floor: number; seed: number; su?: boolean }
  /** chi si è unito sfida chi ospita a duello */
  | { t: 'duello' }
  /** storia: visioni, bivi morali (chi si è unito vota), finale */
  | { t: 'storia'; d: StoryNet }
  /** scambi fra i due giocatori (game/scambi.ts) */
  | { t: 'scambio'; d: TradeMsg }
  /** l'orto condiviso e i ricercati delle taglie (src/paese.ts) */
  | { t: 'paese'; d: PaeseMsg };

const INF = 1e9;
/** campi che restano solo da chi ospita (riferimenti, insiemi, definizioni intere) */
const DROP = new Set(['pteam', 'hit', 'u', 'mods']);
/** numeri arrotondati, niente Set né definizioni intere: lo stato pesa poco */
function replacer(key: string, v: unknown) {
  if (DROP.has(key)) return undefined;
  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v * 1000) / 1000 : INF;
  return v;
}
const fixInf = (n: number) => (n >= INF ? Infinity : n);
const q3 = (v: number) => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : INF);

/** contatori dell'intelligenza dei mostri: all'altro giocatore non servono (arrivano solo interi) */
const QUIET = new Set(['aiT', 'aiT2', 'eliteT', 'wokeAt', 'stateT', 'blockT', 'comboT', 'attackCd', 'homeX', 'homeZ', 'dirX', 'dirZ', 'returning', 'camp', 'hitCount', 'parryCd']);
/** tempi che l'altro giocatore fa avanzare da solo: si mandano solo quando ripartono da capo */
const CLOCKS = new Set(['atkAnim', 'castAnim']);

/** come si confronta un campo con l'ultimo mandato (stringa per gli oggetti, numero arrotondato) */
function sig(k: string, v: unknown): unknown {
  if (typeof v === 'number') return q3(v);
  if (v === null || typeof v !== 'object') return v;
  // i potenziamenti scendono di continuo: basta il secondo intero; la carica avanza da sola dall'altra parte
  if (k === 'buffs') return JSON.stringify((v as { t: number }[]).map((b) => ({ ...b, t: Math.ceil(Math.min(b.t, INF)) })), replacer);
  if (k === 'cast') return JSON.stringify({ ...(v as object), t: 0 }, replacer);
  return JSON.stringify(v, replacer);
}

/**
 * Chi ospita prepara lo stato per il secondo giocatore: solo quello che gli sta attorno e, delle
 * unità già mandate, solo i campi cambiati. Ogni tanto (o dopo `reset`) manda tutto intero.
 */
export class SnapPacker {
  private sent = new Map<number, Map<string, unknown>>();
  /** ultimo valore visto dei tempi che l'altro fa avanzare da solo */
  private clock = new Map<number, { atkAnim: number; castAnim: number }>();
  private keyT = 0;
  /** il prossimo stato sarà intero (cambio di mondo, ricollegamento, richiesta dell'altro) */
  reset() {
    this.sent.clear();
    this.clock.clear();
  }

  pack(w: World, events: GameEvent[], coins: number, sky?: Snapshot['sky'], hideHost = false, loc?: Loc, now = performance.now() / 1000): string | null {
    const p = w.p2;
    if (!p) return null;
    const me = p.hero;
    const R = 30;
    const near = (x: number, z: number) => Math.abs(x - me.x) < R && Math.abs(z - me.z) < R;
    // un intero ogni 8 secondi: se qualcosa si fosse perso per strada, si rimette a posto da solo
    const key = this.sent.size === 0 || now - this.keyT > 8;
    if (key) {
      this.keyT = now;
      this.reset();
    }
    const seen = new Set<number>();
    const units: UnitRec[] = [];
    const keep: number[] = [];
    for (const u of w.units) {
      if (!(u.kind === 'eroe' || near(u.x, u.z)) || (hideHost && u.pteam === w.team)) continue;
      seen.add(u.id);
      let look: Look | undefined;
      if (u.kind === 'eroe') {
        const s = w.slotOf(u);
        look = { id: s.def.id, skin: s.skin, arma: s.arma?.key ?? s.arma?.id, gear: s.gear?.map((g) => g.id) };
      }
      const prev = this.sent.get(u.id);
      const raw = u as unknown as Record<string, unknown>;
      if (!prev) {
        // mai vista: intera
        const rec = new Map<string, unknown>();
        for (const k of Object.keys(raw)) if (!DROP.has(k) && raw[k] !== undefined) rec.set(k, sig(k, raw[k]));
        if (look) rec.set('look', sig('look', look));
        this.sent.set(u.id, rec);
        this.clock.set(u.id, { atkAnim: u.atkAnim, castAnim: u.castAnim });
        units.push(look ? { ...u, look } : u);
        continue;
      }
      const d: UnitRec = { id: u.id };
      const out = d as unknown as Record<string, unknown>;
      let n = 0;
      const clk = this.clock.get(u.id)!;
      for (const k of Object.keys(raw)) {
        if (DROP.has(k) || QUIET.has(k)) continue;
        const v = raw[k];
        if (v === undefined) continue;
        if (CLOCKS.has(k)) {
          // l'altro lo fa avanzare da solo: si manda solo quando riparte da capo (un nuovo colpo)
          const last = clk[k as 'atkAnim'];
          clk[k as 'atkAnim'] = v as number;
          if ((v as number) < last - 1e-4) {
            out[k] = v;
            n++;
          }
          continue;
        }
        const sv = sig(k, v);
        if (prev.get(k) !== sv) {
          prev.set(k, sv);
          out[k] = v;
          n++;
        }
      }
      // campi spariti (es. "seduto")
      for (const k of prev.keys()) {
        if (k !== 'look' && raw[k] === undefined && !QUIET.has(k)) {
          (d.del ??= []).push(k);
          prev.delete(k);
          n++;
        }
      }
      if (look) {
        const sl = sig('look', look);
        if (prev.get('look') !== sl) {
          prev.set('look', sl);
          d.look = look;
          n++;
        }
      }
      if (n) units.push(d);
      else keep.push(u.id);
    }
    // chi è uscito dalla zona: se torna, arriva di nuovo intero
    for (const id of this.sent.keys()) if (!seen.has(id)) (this.sent.delete(id), this.clock.delete(id));
    const snap: Snapshot = {
      units,
      keep: keep.length ? keep : undefined,
      projectiles: w.projectiles.filter((q) => near(q.x, q.z)),
      zones: w.zones.filter((z) => near(z.x, z.z)),
      pickups: w.pickups.filter((q) => near(q.x, q.z)),
      team: p.team.map((s) => ({ hp: s.hp, alive: s.alive, skillCd: s.skillCd, skillCd2: s.skillCd2, ult: s.ult })),
      active: p.active,
      hero: me.id,
      potions: p.run.potions,
      bless: p.run.blessings.length ? p.run.blessings : undefined,
      coins,
      events: packEvents(events, near),
      respawn: w.p2Respawn,
      sky,
      used: w.props.filter((q) => q.used && near(q.x, q.z)).map((q) => q.id),
      needs: (() => {
        const n = w.needsOf(p.team);
        return { hunger: Math.round(n.hunger * 10) / 10, thirst: Math.round(n.thirst * 10) / 10, sta: n.sta, exhausted: n.exhausted, sprinting: n.sprinting, boosts: n.boosts };
      })(),
      loc,
      key: key || undefined,
      // la carovana in viaggio, se è dalle parti dell'amico (caravan.ts)
      car: w.car && Math.abs(w.car.x - me.x) < 48 && Math.abs(w.car.z - me.z) < 48 ? carView(w.car) : undefined,
      orm: w.ormeggi[0] || w.ormeggi[1] ? w.ormeggi : undefined,
    };
    return JSON.stringify(snap, replacer);
  }
}

const PER_TUTTI = new Set(['gigante', 'carovana']);
const DI_UNO = new Set(['abilita', 'caduto', 'scambio', 'casa', 'esci', 'forziere', 'arma', 'raccolto', 'riposo', 'mobile', 'scrigno', 'edificio', 'fame', 'consumo', 'stanco']);

/**
 * I due giocatori sono lontani nello stesso mondo: a ognuno solo quello che succede dalle sue parti
 * (niente scosse, suoni, uccisioni e scritte dell'altro). Gli eventi senza posto (suoni, scosse)
 * seguono chi li ha fatti o l'evento più vicino nella lista.
 */
export function eventiMiei(events: GameEvent[], io: { x: number; z: number }, altro: { x: number; z: number }, sonoP2: boolean): GameEvent[] {
  if (Math.hypot(io.x - altro.x, io.z - altro.z) <= INSIEME) return events;
  const dove = (e: GameEvent): { x: number; z: number } | null => {
    const q = e as { x?: number; z?: number; pts?: [number, number][] };
    if (typeof q.x === 'number' && typeof q.z === 'number') return { x: q.x, z: q.z };
    return q.pts?.length ? { x: q.pts[0][0], z: q.pts[0][1] } : null;
  };
  const qui = (p: { x: number; z: number }) => Math.hypot(p.x - io.x, p.z - io.z) <= INSIEME && Math.hypot(p.x - io.x, p.z - io.z) <= Math.hypot(p.x - altro.x, p.z - altro.z);
  return events.filter((e, i) => {
    if (PER_TUTTI.has(e.k) || DI_UNO.has(e.k)) return true;
    const p = dove(e);
    if (p) return qui(p);
    if ((e as { p2?: boolean }).p2) return sonoP2;
    for (let k = 1; k <= 3; k++)
      for (const o of [events[i - k], events[i + k]]) {
        const q = o && !(o as { p2?: boolean }).p2 ? dove(o) : null;
        if (q) return qui(q);
      }
    return !sonoP2;
  });
}

/** eventi vicini, senza doppioni (stesso suono nello stesso invio) e al massimo 60 per invio */
function packEvents(events: GameEvent[], near: (x: number, z: number) => boolean): GameEvent[] {
  const out: GameEvent[] = [];
  const sounds = new Set<string>();
  for (const e of events) {
    // i passi e il richiamo del gigante si sentono da lontano: arrivano sempre
    if (e.k !== 'gigante' && 'x' in e && 'z' in e && !near((e as { x: number }).x, (e as { z: number }).z)) continue;
    if (e.k === 'suono') {
      if (sounds.has(e.s)) continue;
      sounds.add(e.s);
    }
    out.push(e);
  }
  // in una mischia enorme si tengono gli ultimi (i più recenti), suoni compresi
  return out.length > 60 ? out.slice(out.length - 60) : out;
}

/** Stato intero, senza memoria (per i test e per chi vuole solo una fotografia). */
export function packSnapshot(w: World, events: GameEvent[], coins: number, sky?: Snapshot['sky'], hideHost = false): string | null {
  return new SnapPacker().pack(w, events, coins, sky, hideHost);
}

type Smooth = Unit & { _tx?: number; _tz?: number; _tf?: number; look?: Look; del?: string[] };

/** Esito dell'applicazione: lo stato e se mancava qualcosa (allora serve uno stato intero). */
export interface Applied {
  s: Snapshot;
  missing: boolean;
}

/**
 * Il secondo giocatore applica lo stato ricevuto al suo mondo "specchio": stessi oggetti per gli
 * stessi id (così le animazioni continuano), posizioni che poi `smoothMirror` raggiunge piano.
 */
export function applySnapshot(w: World, raw: string): Snapshot {
  return applySnap(w, raw).s;
}

export function applySnap(w: World, raw: string | Snapshot): Applied {
  const s = typeof raw === 'string' ? (JSON.parse(raw) as Snapshot) : raw;
  let missing = false;
  // la carovana: si disegna dove la mette chi ospita (solo nel mondo aperto)
  if (w.open) w.car = s.car ?? null;
  if (w.open) w.ormeggi = s.orm ?? [null, null];
  if (Array.isArray(s.used)) {
    const used = new Set(s.used);
    for (const q of w.props) {
      // i bauli sono di ognuno: chi si è unito tiene aperti/chiusi i suoi, non quelli di chi ospita
      if (q.kind === 'scrigno' && q.key) continue;
      if (Math.abs(q.x - w.hero.x) < 30 && Math.abs(q.z - w.hero.z) < 30) q.used = used.has(q.id);
    }
  }
  const old = new Map(w.units.map((u) => [u.id, u as Smooth]));
  const units: Unit[] = [];
  if (Array.isArray(s.keep))
    for (const id of s.keep) {
      const u = old.get(id);
      if (u) units.push(u);
      else missing = true;
    }
  for (const nu of s.units as Smooth[]) {
    let u = old.get(nu.id);
    const full = nu.kind !== undefined;
    if (!u && !full) {
      // solo i cambiamenti di un'unità che qui non c'è: si chiede uno stato intero
      missing = true;
      continue;
    }
    if (nu.life !== undefined) nu.life = fixInf(nu.life);
    if (Array.isArray(nu.buffs)) for (const b of nu.buffs) b.t = fixInf(b.t);
    if (nu.dash) nu.dash.hit = new Set();
    const del = nu.del;
    delete nu.del;
    if (u) {
      const { x, z, face } = u;
      Object.assign(u, nu);
      u.x = x;
      u.z = z;
      u.face = face;
      if (del) for (const k of del) delete (u as unknown as Record<string, unknown>)[k];
      // uno stato intero dice tutto: un campo che non c'è più (cavalcatura, "seduto") è sparito davvero
      if (full) for (const k of Object.keys(u)) if (!(k in nu) && !DROP.has(k) && k[0] !== '_') delete (u as unknown as Record<string, unknown>)[k];
    } else u = nu;
    if (nu.x !== undefined) u._tx = nu.x;
    if (nu.z !== undefined) u._tz = nu.z;
    if (nu.face !== undefined) u._tf = nu.face;
    if (u._tx === undefined) u._tx = u.x;
    if (u._tz === undefined) u._tz = u.z;
    if (u.id === s.hero) u.pteam = w.team;
    else if (nu.look) {
      // un eroe dell'altro giocatore: basta una carta finta per disegnarlo con la sua skin e la sua arma
      const def = heroById(nu.look.id);
      const slot = { def, skin: skinOf(def, nu.look.skin) ? nu.look.skin : 'base', arma: armaFromKey(nu.look.arma), gear: (nu.look.gear ?? []).map((id) => GEAR_BY_ID[id]).filter(Boolean) } as unknown as HeroSlot;
      const arr: HeroSlot[] = [];
      arr[u.slot] = slot;
      u.pteam = arr;
    } else if (full) {
      // stesso id di un oggetto di prima (altro mondo): niente carta rimasta appiccicata
      delete (u as Partial<Unit>).pteam;
    }
    delete u.look;
    units.push(u);
  }
  w.units = units;
  const mine = units.find((u) => u.id === s.hero);
  if (mine) w.hero = mine;
  s.team.forEach((t, i) => {
    const slot = w.team[i];
    if (slot) Object.assign(slot, t);
  });
  w.active = s.active;
  for (const q of s.projectiles) q.hit = new Set();
  w.projectiles = s.projectiles;
  w.zones = s.zones;
  w.pickups = s.pickups;
  w.run.potions = s.potions;
  w.run.blessings = s.bless ?? [];
  if (s.needs) Object.assign(w.needs, s.needs);
  return { s, missing };
}

/** Fra uno stato e l'altro le posizioni scivolano verso quelle vere; i proiettili avanzano da soli. */
export function smoothMirror(w: World, dt: number) {
  const k = 1 - Math.exp(-dt * 16);
  for (const u of w.units as Smooth[]) {
    if (u._tx === undefined || u._tz === undefined) continue;
    const dx = u._tx - u.x;
    const dz = u._tz - u.z;
    if (dx * dx + dz * dz > 9) {
      u.x = u._tx;
      u.z = u._tz;
    } else {
      u.x += dx * k;
      u.z += dz * k;
    }
    if (u._tf !== undefined) {
      let df = u._tf - u.face;
      while (df > Math.PI) df -= Math.PI * 2;
      while (df < -Math.PI) df += Math.PI * 2;
      u.face += df * Math.min(1, k * 1.5);
    }
    // le animazioni corrono anche fra un invio e l'altro
    u.atkAnim += dt;
    u.castAnim += dt;
    if (u.cast) u.cast.t = Math.min(u.cast.max, u.cast.t + dt);
  }
  for (const q of w.projectiles) {
    q.x += q.vx * dt;
    q.z += q.vz * dt;
  }
}

/** Server per trovarsi: quello pubblico di PeerJS, oppure ?peer=host:porta (prove in locale). */
export function peerOptions() {
  const o = new URLSearchParams(location.search).get('peer');
  if (!o) return { debug: 0 };
  const [host, port] = o.split(':');
  return { host, port: Number(port) || 9000, path: '/', secure: false, debug: 0 };
}

const PREFIX = 'barru-pietranera-';
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

export interface Link {
  code: string;
  /** false se non è partito (rete piena o chiusa) */
  send(m: Msg): boolean;
  onMsg: (m: Msg) => void;
  onClose: () => void;
  /** il collegamento si è interrotto e si sta riprovando (true) o è tornato (false) */
  onWobble: (lost: boolean) => void;
  close(): void;
  readonly open: boolean;
  /** troppi dati in coda (rete lenta): conviene saltare uno stato del mondo */
  readonly busy: boolean;
}

/**
 * Quanto si aspetta un segno di vita prima di provare a ricollegarsi, e quanto si riprova.
 * Un telefono sotto carico (un caricamento, un fotogramma lungo) o con la scheda in secondo piano
 * può restare zitto parecchi secondi senza che la rete sia caduta: il silenzio si conta solo
 * quando questa pagina era sveglia (vedi `awake`), e chi ospita tiene il posto all'amico a lungo.
 */
export const QUIET_MS = 10000;
export const GIVE_UP_MS = 150000;
/** un battito che arriva con più di questo ritardo vuol dire che eravamo fermi noi (non l'altro) */
const STALL_MS = 2500;

/** quello che serve a `wrap` del Peer di PeerJS (così si prova anche con un finto) */
type PeerLike = Pick<Peer, 'destroy' | 'reconnect' | 'disconnected' | 'destroyed'>;

/**
 * Un collegamento che sopporta i cali di rete: un errore passeggero non chiude la partita, un
 * battito ogni secondo dice che l'altro c'è ancora e, se si perde, chi si è unito si ricollega da
 * solo allo stesso codice (chi ospita lo riaccoglie nella stessa partita).
 */
interface Wire extends Link {
  attach(conn: DataConnection): void;
  readonly dropped: boolean;
}

export function wrap(peer: PeerLike, code: string, redial: (() => void) | null): Wire {
  let open = true;
  let conn: DataConnection | null = null;
  let lastSeen = Date.now();
  let lastTick = Date.now();
  let droppedAt = 0;
  const end = () => {
    if (!open) return;
    open = false;
    clearInterval(beat);
    unwatch();
    link.onClose();
    setTimeout(() => peer.destroy(), 200);
  };
  const drop = () => {
    if (!open || droppedAt) return;
    droppedAt = Date.now();
    link.onWobble(true);
    redial?.();
  };
  /** l'altro si è fatto sentire dopo un calo: il collegamento è di nuovo buono */
  const back = () => {
    if (!droppedAt) return;
    droppedAt = 0;
    link.onWobble(false);
  };
  const sendBeat = () => {
    if (!conn?.open) return;
    try {
      conn.send({ t: 'battito' });
    } catch {
      /* coda piena: il prossimo battito riproverà */
    }
  };
  /**
   * Questa pagina è stata ferma (fotogramma lungo, scheda in secondo piano, telefono in tasca):
   * i messaggi dell'altro aspettano in coda dietro di noi, quindi il silenzio non è colpa sua.
   */
  const awake = (now: number) => {
    if (now - lastTick > STALL_MS) lastSeen = Math.max(lastSeen, now - 1000);
    lastTick = now;
  };
  const beat = setInterval(() => {
    if (!open) return;
    const now = Date.now();
    awake(now);
    sendBeat();
    if (!droppedAt && now - lastSeen > QUIET_MS) drop();
    if (droppedAt) {
      if (now - droppedAt > GIVE_UP_MS) end();
      else if (redial && (now - droppedAt) % 4000 < 1000) redial();
    }
    // il server per trovarsi si è perso (telefono in tasca): ci si riaggancia per i ricollegamenti
    if (peer.disconnected && !peer.destroyed) {
      try {
        peer.reconnect();
      } catch {
        /* riprova al prossimo battito */
      }
    }
  }, 1000);
  // si torna in primo piano: un battito subito e, se eravamo caduti, si richiama senza aspettare
  const onVis = () => {
    if (typeof document === 'undefined' || document.hidden || !open) return;
    const now = Date.now();
    lastTick = now - STALL_MS - 1;
    awake(now);
    sendBeat();
    if (droppedAt) redial?.();
  };
  const hasDoc = typeof document !== 'undefined' && typeof document.addEventListener === 'function';
  if (hasDoc) document.addEventListener('visibilitychange', onVis);
  const unwatch = () => {
    if (hasDoc) document.removeEventListener('visibilitychange', onVis);
  };
  const link: Wire = {
    code,
    send: (m) => {
      if (!open || !conn?.open) return false;
      try {
        conn.send(m);
        return true;
      } catch {
        /* rete momentaneamente piena: il prossimo stato del mondo sostituisce questo */
        return false;
      }
    },
    onMsg: () => {},
    onClose: () => {},
    onWobble: () => {},
    close: () => {
      if (!open) return;
      open = false;
      clearInterval(beat);
      unwatch();
      try {
        conn?.send({ t: 'ciao-ciao' });
      } catch {
        /* già chiuso */
      }
      setTimeout(() => peer.destroy(), 200);
    },
    get open() {
      return open && !!conn?.open;
    },
    get busy() {
      const dc = (conn as unknown as { dataChannel?: RTCDataChannel } | null)?.dataChannel;
      return !!dc && dc.bufferedAmount > 192 * 1024;
    },
    get dropped() {
      return !!droppedAt;
    },
    attach(c: DataConnection) {
      const old = conn;
      conn = c;
      if (old && old !== c) {
        try {
          old.close();
        } catch {
          /* era già andato */
        }
      }
      lastSeen = Date.now();
      back();
      c.on('data', (d) => {
        if (conn !== c) return;
        lastSeen = Date.now();
        // era solo un silenzio lungo (non una caduta): l'altro parla ancora su questo canale
        back();
        const m = d as Msg;
        if (m.t === 'battito') return;
        if (m.t === 'ciao-ciao') return end();
        link.onMsg(m);
      });
      // un errore o una chiusura non chiudono la partita: si prova a ricollegarsi
      c.on('close', () => conn === c && drop());
      c.on('error', () => conn === c && drop());
    },
  };
  return link;
}

/**
 * Crea una partita: restituisce il codice da dire all'altro giocatore e chiama `onJoin`
 * quando si collega. `cancel` chiude tutto.
 */
export async function hostGame(onJoin: (l: Link) => void, onError: (msg: string) => void): Promise<{ code: string; cancel: () => void }> {
  const { Peer } = await import('peerjs');
  const make = (): Promise<{ peer: Peer; code: string }> =>
    new Promise((res, rej) => {
      const code = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
      const peer = new Peer(PREFIX + code, peerOptions());
      peer.on('open', () => res({ peer, code }));
      peer.on('error', (e) => rej(e));
    });
  let got: { peer: Peer; code: string } | null = null;
  for (let i = 0; i < 3 && !got; i++) {
    try {
      got = await make();
    } catch (e) {
      // codice già preso: se ne prova un altro; per gli altri errori ci si arrende
      if ((e as { type?: string }).type !== 'unavailable-id') {
        onError(netError(e));
        throw e;
      }
    }
  }
  if (!got) throw new Error('nessun codice libero');
  const { peer, code } = got;
  let link: Wire | null = null;
  let friend = '';
  peer.on('connection', (conn) => {
    // lo stesso amico che torna dopo un calo di rete riprende la sua partita
    if (link && (link.dropped || !link.open || conn.peer === friend)) {
      conn.on('open', () => link?.attach(conn));
      return;
    }
    if (link) {
      conn.on('open', () => conn.close());
      return;
    }
    conn.on('open', () => {
      friend = conn.peer;
      link = wrap(peer, code, null);
      link.attach(conn);
      onJoin(link);
    });
  });
  peer.on('error', (e) => {
    if (!link) onError(netError(e));
  });
  return {
    code,
    cancel: () => {
      if (!link) peer.destroy();
    },
  };
}

/** Si collega alla partita di un amico col suo codice. */
export async function joinGame(code: string): Promise<Link> {
  const { Peer } = await import('peerjs');
  const clean = code.trim().toUpperCase();
  return new Promise((res, rej) => {
    const peer = new Peer(peerOptions());
    let link: Wire | null = null;
    let dialing = false;
    const dial = () => {
      if (dialing || peer.destroyed || peer.disconnected) return;
      dialing = true;
      const conn = peer.connect(PREFIX + clean, { reliable: true });
      const t = setTimeout(() => (dialing = false), 3500);
      conn.on('open', () => {
        clearTimeout(t);
        dialing = false;
        if (!link) {
          clearTimeout(timer);
          link = wrap(peer, clean, dial);
          link.attach(conn);
          res(link);
        } else link.attach(conn);
      });
      conn.on('error', () => {
        clearTimeout(t);
        dialing = false;
      });
    };
    const fail = (e: unknown) => {
      peer.destroy();
      rej(new Error(netError(e)));
    };
    const timer = setTimeout(() => !link && fail({ type: 'timeout' }), 15000);
    peer.on('error', (e) => {
      // dopo il primo collegamento gli errori del server (o "partita non trovata" mentre l'amico
      // si riaggancia) non chiudono niente: ci pensa il battito
      if (link) return;
      clearTimeout(timer);
      fail(e);
    });
    peer.on('open', () => {
      if (!link) dial();
    });
  });
}

function netError(e: unknown): string {
  const t = (e as { type?: string }).type;
  if (t === 'peer-unavailable') return 'Nessuna partita con questo codice. Controlla le lettere.';
  if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') return 'Non riesco a raggiungere il server per trovarvi. Controlla la connessione a internet.';
  if (t === 'browser-incompatible') return 'Questo browser non supporta il gioco in due.';
  if (t === 'timeout') return 'L’altro giocatore non risponde. Riprova.';
  return 'Collegamento non riuscito. Riprova.';
}
