/**
 * Gioco in due, da due telefoni o computer.
 *
 * Chi crea la partita la "ospita": il suo mondo è quello vero, fa muovere tutti e salva i progressi.
 * L'altro giocatore si collega con un codice di 4 lettere, manda i suoi comandi e riceve lo stato
 * del mondo 20 volte al secondo, che disegna con lo stesso motore grafico (posizioni ammorbidite).
 * Il collegamento è diretto fra i due dispositivi (WebRTC, tramite PeerJS): serve internet solo
 * per trovarsi all'inizio.
 */
import { GEAR_BY_ID } from '../game/gear';
import type { DataConnection, Peer } from 'peerjs';
import { makeSlot, type GameEvent, type HeroSlot, type Input, type Pickup, type Projectile, type Unit, type World, type Zone } from '../game/combat';
import { heroById, skinOf } from '../game/heroes';
import { ARMA_BY_ID } from '../game/weapons';
import type { Needs } from '../game/items';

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
  grimoire: string[];
  fame: number;
}

export const slotFromSpec = (s: SlotSpec): HeroSlot => makeSlot(s.id, s.level, s.skin, s.skill, { skill2: s.skill2, grimoire: s.grimoire, fame: s.fame, arma: s.arma, gear: (Array.isArray(s.gear) ? s.gear : []).slice(0, 5).map((g) => GEAR_BY_ID[g]) });

/** Stato del mondo che l'ospite manda all'altro giocatore. */
export interface Snapshot {
  units: (Unit & { look?: { id: string; skin: string; arma?: string; gear?: string[] } })[];
  projectiles: Projectile[];
  zones: Zone[];
  pickups: Pickup[];
  /** la squadra del secondo giocatore: vita, ricariche e suprema */
  team: { hp: number; alive: boolean; skillCd: number; skillCd2: number; ult: number }[];
  active: number;
  hero: number;
  potions: number;
  /** monete raccolte dall'ultimo invio (finiscono anche nel borsello del secondo giocatore) */
  coins: number;
  events: (GameEvent & { p2?: boolean })[];
  respawn: number;
  /** fiato e potenziamenti della squadra del secondo giocatore */
  needs?: { sta: number; exhausted: boolean; sprinting: boolean; boosts: Needs['boosts'] };
  /** ora del giorno e meteo di chi ospita: i due giocatori vedono lo stesso cielo */
  sky?: { tempo: number; weather: string };
}

export type Msg =
  | { t: 'ciao'; team: SlotSpec[]; name?: string }
  | { t: 'benvenuto'; name?: string }
  | { t: 'stato'; s: string }
  | { t: 'comandi'; i: Input }
  | { t: 'pausa'; on: boolean }
  | { t: 'usa'; id: string }
  | { t: 'squadra'; team: SlotSpec[] }
  | { t: 'pozioni'; n: number }
  | { t: 'ciao-ciao' }
  /** chi si è unito vuole entrare in casa sua (con la sua disposizione dei mobili) o uscirne */
  | { t: 'casa'; posti: Record<string, string> }
  | { t: 'esci' }
  /** chi ospita porta tutti e due in una casa (di chi è) o di nuovo fuori */
  | { t: 'dentro'; posti: Record<string, string>; owner: 'host' | 'guest'; bld?: number; enemies?: boolean }
  | { t: 'fuori' }
  | { t: 'avviso'; text: string };

const INF = 1e9;
/** numeri arrotondati, niente Set né definizioni intere: lo stato pesa poco */
function replacer(key: string, v: unknown) {
  if (key === 'pteam' || key === 'hit' || key === 'u' || key === 'mods') return undefined;
  if (typeof v === 'number') return Number.isFinite(v) ? Math.round(v * 1000) / 1000 : INF;
  return v;
}
const fixInf = (n: number) => (n >= INF ? Infinity : n);

/** L'ospite prepara lo stato per il secondo giocatore: solo quello che gli sta attorno. */
export function packSnapshot(w: World, events: GameEvent[], coins: number, sky?: Snapshot['sky'], hideHost = false): string | null {
  const p = w.p2;
  if (!p) return null;
  const me = p.hero;
  const R = 30;
  const near = (x: number, z: number) => Math.abs(x - me.x) < R && Math.abs(z - me.z) < R;
  const units = w.units
    .filter((u) => (u.kind === 'eroe' || near(u.x, u.z)) && !(hideHost && u.pteam === w.team))
    .map((u) => {
      if (u.kind !== 'eroe') return u;
      const s = w.slotOf(u);
      return { ...u, look: { id: s.def.id, skin: s.skin, arma: s.arma?.id, gear: s.gear?.map((g) => g.id) } };
    });
  const snap: Snapshot = {
    units,
    projectiles: w.projectiles.filter((q) => near(q.x, q.z)),
    zones: w.zones.filter((z) => near(z.x, z.z)),
    pickups: w.pickups.filter((q) => near(q.x, q.z)),
    team: p.team.map((s) => ({ hp: s.hp, alive: s.alive, skillCd: s.skillCd, skillCd2: s.skillCd2, ult: s.ult })),
    active: p.active,
    hero: me.id,
    potions: w.run.potions,
    coins,
    events: events.filter((e) => !('x' in e) || near((e as { x: number }).x, (e as { z: number }).z)),
    respawn: w.p2Respawn,
    sky,
    needs: (() => {
      const n = w.needsOf(p.team);
      return { sta: n.sta, exhausted: n.exhausted, sprinting: n.sprinting, boosts: n.boosts };
    })(),
  };
  return JSON.stringify(snap, replacer);
}

type Smooth = Unit & { _tx?: number; _tz?: number; _tf?: number; look?: { id: string; skin: string; arma?: string; gear?: string[] } };

/**
 * Il secondo giocatore applica lo stato ricevuto al suo mondo "specchio": stessi oggetti per gli
 * stessi id (così le animazioni continuano), posizioni che poi `smoothMirror` raggiunge piano.
 */
export function applySnapshot(w: World, raw: string): Snapshot {
  const s = JSON.parse(raw) as Snapshot;
  const old = new Map(w.units.map((u) => [u.id, u as Smooth]));
  const units: Unit[] = [];
  for (const nu of s.units as Smooth[]) {
    nu.life = fixInf(nu.life);
    for (const b of nu.buffs) b.t = fixInf(b.t);
    if (nu.dash) nu.dash.hit = new Set();
    let u = old.get(nu.id);
    if (u) {
      const { x, z, face } = u;
      Object.assign(u, nu);
      u.x = x;
      u.z = z;
      u.face = face;
    } else u = nu;
    u._tx = nu.x;
    u._tz = nu.z;
    u._tf = nu.face;
    if (u.id === s.hero) u.pteam = w.team;
    else if (nu.look) {
      // un eroe dell'altro giocatore: basta una carta finta per disegnarlo con la sua skin e la sua arma
      const def = heroById(nu.look.id);
      const slot = { def, skin: skinOf(def, nu.look.skin) ? nu.look.skin : 'base', arma: nu.look.arma ? ARMA_BY_ID[nu.look.arma] : undefined, gear: (nu.look.gear ?? []).map((id) => GEAR_BY_ID[id]).filter(Boolean) } as unknown as HeroSlot;
      const arr: HeroSlot[] = [];
      arr[nu.slot] = slot;
      u.pteam = arr;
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
  if (s.needs) Object.assign(w.needs, s.needs);
  return s;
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
function peerOptions() {
  const o = new URLSearchParams(location.search).get('peer');
  if (!o) return { debug: 0 };
  const [host, port] = o.split(':');
  return { host, port: Number(port) || 9000, path: '/', secure: false, debug: 0 };
}

const PREFIX = 'cripta-pietranera-';
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

export interface Link {
  code: string;
  send(m: Msg): void;
  onMsg: (m: Msg) => void;
  onClose: () => void;
  close(): void;
  readonly open: boolean;
}

function wrap(peer: Peer, conn: DataConnection, code: string): Link {
  let open = true;
  const link: Link = {
    code,
    send: (m) => {
      if (open && conn.open) conn.send(m);
    },
    onMsg: () => {},
    onClose: () => {},
    close: () => {
      if (!open) return;
      open = false;
      try {
        conn.send({ t: 'ciao-ciao' });
      } catch {
        /* già chiuso */
      }
      setTimeout(() => peer.destroy(), 200);
    },
    get open() {
      return open && conn.open;
    },
  };
  conn.on('data', (d) => {
    const m = d as Msg;
    if (m.t === 'ciao-ciao') {
      if (open) (open = false), link.onClose();
      peer.destroy();
      return;
    }
    link.onMsg(m);
  });
  const lost = () => {
    if (!open) return;
    open = false;
    link.onClose();
    peer.destroy();
  };
  conn.on('close', lost);
  conn.on('error', lost);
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
  let joined = false;
  peer.on('connection', (conn) => {
    if (joined) {
      conn.on('open', () => conn.close());
      return;
    }
    joined = true;
    conn.on('open', () => onJoin(wrap(peer, conn, code)));
  });
  peer.on('error', (e) => {
    if (!joined) onError(netError(e));
  });
  return {
    code,
    cancel: () => {
      if (!joined) peer.destroy();
    },
  };
}

/** Si collega alla partita di un amico col suo codice. */
export async function joinGame(code: string): Promise<Link> {
  const { Peer } = await import('peerjs');
  const clean = code.trim().toUpperCase();
  return new Promise((res, rej) => {
    const peer = new Peer(peerOptions());
    const fail = (e: unknown) => {
      peer.destroy();
      rej(new Error(netError(e)));
    };
    const timer = setTimeout(() => fail({ type: 'timeout' }), 15000);
    peer.on('error', (e) => {
      clearTimeout(timer);
      fail(e);
    });
    peer.on('open', () => {
      const conn = peer.connect(PREFIX + clean, { reliable: true });
      conn.on('open', () => {
        clearTimeout(timer);
        res(wrap(peer, conn, clean));
      });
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
