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
  /** l'armatura non si vede addosso (gli effetti restano) */
  hideGear?: boolean;
  grimoire: string[];
  fame: number;
}

export const slotFromSpec = (s: SlotSpec): HeroSlot => makeSlot(s.id, s.level, s.skin, s.skill, { skill2: s.skill2, grimoire: s.grimoire, fame: s.fame, arma: s.arma, gear: (Array.isArray(s.gear) ? s.gear : []).slice(0, 5).map((g) => GEAR_BY_ID[g]), hideGear: s.hideGear === true });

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
  /** oggetti già usati qui attorno (incudini, pozzi, altari): così non si paga due volte */
  used?: number[];
}

export type Msg =
  | { t: 'ciao'; team: SlotSpec[]; name?: string }
  | { t: 'benvenuto'; name?: string }
  | { t: 'stato'; s: string }
  | { t: 'comandi'; i: Input }
  | { t: 'pausa'; on: boolean }
  | { t: 'usa'; id: string }
  /** chi si è unito ha viaggiato con una pietra: chi ospita sposta lì la sua squadra */
  | { t: 'viaggio'; x: number; z: number }
  | { t: 'squadra'; team: SlotSpec[] }
  | { t: 'pozioni'; n: number }
  | { t: 'ciao-ciao' }
  | { t: 'battito' }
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
    used: w.props.filter((q) => q.used && near(q.x, q.z)).map((q) => q.id),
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
  if (Array.isArray(s.used)) {
    const used = new Set(s.used);
    for (const q of w.props) if (Math.abs(q.x - w.hero.x) < 30 && Math.abs(q.z - w.hero.z) < 30) q.used = used.has(q.id);
  }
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
  /** il collegamento si è interrotto e si sta riprovando (true) o è tornato (false) */
  onWobble: (lost: boolean) => void;
  close(): void;
  readonly open: boolean;
  /** troppi dati in coda (rete lenta): conviene saltare uno stato del mondo */
  readonly busy: boolean;
}

/** quanto si aspetta un segno di vita prima di provare a ricollegarsi, e quanto si riprova */
const QUIET_MS = 6000;
const GIVE_UP_MS = 25000;

/**
 * Un collegamento che sopporta i cali di rete: un errore passeggero non chiude la partita, un
 * battito ogni secondo dice che l'altro c'è ancora e, se si perde, chi si è unito si ricollega da
 * solo allo stesso codice (chi ospita lo riaccoglie nella stessa partita).
 */
interface Wire extends Link {
  attach(conn: DataConnection): void;
  readonly dropped: boolean;
}

function wrap(peer: Peer, code: string, redial: (() => void) | null): Wire {
  let open = true;
  let conn: DataConnection | null = null;
  let lastSeen = Date.now();
  let droppedAt = 0;
  const end = () => {
    if (!open) return;
    open = false;
    clearInterval(beat);
    link.onClose();
    setTimeout(() => peer.destroy(), 200);
  };
  const drop = () => {
    if (!open || droppedAt) return;
    droppedAt = Date.now();
    link.onWobble(true);
    redial?.();
  };
  const beat = setInterval(() => {
    if (!open) return;
    const now = Date.now();
    if (conn?.open) {
      try {
        conn.send({ t: 'battito' });
      } catch {
        /* coda piena: il prossimo battito riproverà */
      }
    }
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
  const link: Wire = {
    code,
    send: (m) => {
      if (!open || !conn?.open) return;
      try {
        conn.send(m);
      } catch {
        /* rete momentaneamente piena: il prossimo stato del mondo sostituisce questo */
      }
    },
    onMsg: () => {},
    onClose: () => {},
    onWobble: () => {},
    close: () => {
      if (!open) return;
      open = false;
      clearInterval(beat);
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
      if (droppedAt) {
        droppedAt = 0;
        link.onWobble(false);
      }
      c.on('data', (d) => {
        if (conn !== c) return;
        lastSeen = Date.now();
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
