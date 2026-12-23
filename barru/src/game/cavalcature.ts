// Le cavalcature: chi sono, come si ottengono e come si guidano. Regole e movimento stanno qui; il
// disegno in render/cavalcature.ts (modelli) e render/cavalli.ts (andature e chi sta in sella).
//
// Sull'eroe (Unit) c'è un solo campo, `mount`: quale bestia e a che punto si è. In due viaggia nello
// stato come tutti gli altri campi, quindi ognuno vede la cavalcatura dell'altro. I tempi e la
// velocità restano da chi fa girare il mondo.
import type { GameEvent, HeroSlot, Input, Unit } from './combat';
import type { Needs } from './items';
import type { Profile } from './save';
import { isOverworld, regionOf, G, type OverworldData } from './overworld';
import type { DungeonData } from './dungeon';

export type MountId = 'destriero' | 'lupo' | 'cinghiale' | 'cervo' | 'ares';

/** in arrivo (fischio, corsa, balzo in groppa) → in sella → smonta, oppure viene disarcionato */
export type MountStage = 'sale' | 'sella' | 'scende' | 'sbalza';
export interface MountState {
  id: MountId;
  st: MountStage;
}

export interface MountDef {
  id: MountId;
  name: string;
  /** nome di battesimo, quello che si legge sul cartello della stalla */
  nick: string;
  desc: string;
  /** cosa la rende diversa dalle altre */
  dote: string;
  price: number;
  fame: number;
  /** velocità di galoppo (caselle al secondo) */
  vel: number;
  /** accelerazione e frenata (caselle al secondo quadrato) */
  acc: number;
  frena: number;
  /** quanto gira in fretta (radianti al secondo) */
  giro: number;
  /** quanta vita in un colpo solo (frazione) serve per buttare giù chi cavalca */
  tenuta: number;
  color: string;
  /** boss diversi da sconfiggere: non si compra, si guadagna */
  boss?: number;
}

export const MOUNTS: MountDef[] = [
  { id: 'destriero', name: 'Destriero', nick: 'Fulmine', desc: 'Baio dalla criniera nera, cresciuto a fieno e strade maestre. Il primo cavallo di ogni avventuriero.', dote: 'Sulle strade e sui sentieri galoppa ancora più veloce.', price: 900, fame: 1, vel: 8.6, acc: 9, frena: 13, giro: 3.9, tenuta: 0.14, color: '#e6b64c' },
  { id: 'lupo', name: 'Lupo gigante', nick: 'Brina', desc: 'Capobranco dei boschi del nord. Si lascia sellare solo da chi non ha paura di guardarlo negli occhi.', dote: 'Passo felpato: i mostri si svegliano solo da molto vicino. Gira in un fazzoletto.', price: 1600, fame: 4, vel: 9, acc: 13, frena: 18, giro: 5.4, tenuta: 0.13, color: '#9fc0e0' },
  { id: 'cinghiale', name: 'Cinghiale da sella', nick: 'Macigno', desc: 'Duecento chili di setole e testardaggine, con due zanne lunghe come pugnali.', dote: 'Al galoppo travolge i mostri che trova davanti, e buttarti giù è dura.', price: 1300, fame: 3, vel: 8, acc: 7.5, frena: 11, giro: 3.5, tenuta: 0.26, color: '#d98a4a' },
  { id: 'cervo', name: 'Cervo della luna', nick: 'Chiaraluna', desc: 'Si dice che nasca quando la luna tocca il bosco. Sceglie da solo chi portare, e sceglie i coraggiosi.', dote: 'Il più veloce di tutti. In sella la vita torna piano.', price: 0, fame: 0, vel: 10, acc: 10.5, frena: 15, giro: 4.4, tenuta: 0.12, color: '#9beeff', boss: 4 },
  { id: 'ares', name: 'Ares', nick: 'Ares', desc: 'Il tuo gatto. Adesso però ci sali sopra.', dote: 'Dove passa lascia faville azzurre.', price: 0, fame: 0, vel: 9.4, acc: 18, frena: 24, giro: 5.4, tenuta: 0.4, color: '#7fb8ff', boss: 99 },
];
export const MOUNT_BY_ID = Object.fromEntries(MOUNTS.map((m) => [m.id, m])) as Record<MountId, MountDef>;

/** quanto dura ogni passaggio (secondi): il disegno usa gli stessi tempi */
export const SALE_SECS = 1.2;
/** momento in cui la bestia è arrivata e comincia il balzo in groppa */
export const BALZO_AT = 0.72;
export const SCENDE_SECS = 0.42;
export const SBALZA_SECS = 0.62;
/** dopo una caduta (o un colpo preso) non si rimonta subito */
const PAURA_SECS = 3;
/** in quanto tempo i colpi piccoli si sommano */
const SOMMA_SECS = 2.5;
const FELPATO = 0.45;

// ───────────────────────── salvataggio ─────────────────────────

export interface Stalla {
  /** cavalcature possedute */
  mie: MountId[];
  /** quella che arriva al fischio */
  usa?: MountId;
}

/** Ripulisce la stalla di un salvataggio: solo bestie che esistono, una volta sola ciascuna. */
export function cleanStalla(raw: unknown): Stalla | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as { mie?: unknown; usa?: unknown };
  const mie = Array.isArray(r.mie) ? [...new Set(r.mie.filter((x): x is MountId => typeof x === 'string' && Object.hasOwn(MOUNT_BY_ID, x)))] : [];
  if (!mie.length) return undefined;
  const usa = mie.includes(r.usa as MountId) ? (r.usa as MountId) : mie[0];
  return { mie, usa };
}

/** La cavalcatura scelta (null: non se ne ha nessuna). */
export function mountInUse(p: Pick<Profile, 'stalla'>): MountId | null {
  const s = p.stalla;
  if (!s?.mie.length) return null;
  return s.usa && s.mie.includes(s.usa) ? s.usa : s.mie[0];
}

/** Boss diversi già sconfitti: valgono anche le vittorie dei salvataggi vecchi. */
export function bossWins(p: Pick<Profile, 'bosses' | 'bossRanks'>): number {
  return new Set([...(p.bosses ?? []), ...Object.entries(p.bossRanks ?? {}).filter(([, r]) => r.v > 0).map(([id]) => id)]).size;
}

/** Perché non la si può prendere adesso (null = si può). */
export function mountLock(p: Pick<Profile, 'bosses' | 'bossRanks' | 'coins' | 'fame' | 'stalla'>, id: MountId): string | null {
  const m = MOUNT_BY_ID[id];
  if (p.stalla?.mie.includes(id)) return 'È già tua';
  if (m.boss) {
    const n = bossWins(p);
    return n >= m.boss ? null : `Sconfiggi ${m.boss} boss diversi (${n}/${m.boss})`;
  }
  if (p.fame < m.fame) return `Serve fama ${m.fame}`;
  if (p.coins < m.price) return `Servono ${m.price} monete`;
  return null;
}

/** Prende una cavalcatura (pagandola, o in dono se si è guadagnata) e la sceglie. */
export function takeMount(p: Profile, id: MountId): string | null {
  const why = mountLock(p, id);
  if (why) return why;
  p.coins -= MOUNT_BY_ID[id].price;
  p.stalla = { mie: [...(p.stalla?.mie ?? []), id], usa: id };
  return null;
}

export function chooseMount(p: Profile, id: MountId): boolean {
  if (!p.stalla?.mie.includes(id)) return false;
  p.stalla.usa = id;
  return true;
}

// ───────────────────────── dove si può cavalcare ─────────────────────────

/** Dentro una bottega o la locanda: ci si entra a piedi. `m` = margine attorno ai muri. */
export function underRoof(d: DungeonData, x: number, z: number, m = 0): boolean {
  if (!isOverworld(d)) return true;
  for (const h of d.houses) if (h.open && x > h.x - m && x < h.x + h.w + m && z > h.y - m && z < h.y + h.h + m) return true;
  return false;
}

function onRoad(d: OverworldData, x: number, z: number): boolean {
  const g = d.ground[Math.floor(z) * d.w + Math.floor(x)];
  return g === G.SENTIERO || g === G.PIAZZA || g === G.PONTE;
}

// ───────────────────────── in sella ─────────────────────────

/** Quello che serve del mondo (World di combat.ts): il movimento e i danni restano suoi. */
export interface RideWorld {
  d: DungeonData;
  open: boolean;
  time: number;
  units: Unit[];
  events: GameEvent[];
  input: Input;
  duel?: unknown;
  needs: Needs;
  seat: unknown;
  aim: { x: number; z: number };
  standUp(): void;
  move(u: Unit, dx: number, dz: number): boolean;
  tickNeeds(dt: number, sprint: boolean): boolean;
  heal(u: Unit, n: number, show?: boolean): void;
  damage(src: Unit | null, tgt: Unit, base: number, o?: { canCrit?: boolean; poise?: number }): number;
  push(src: { x: number; z: number }, u: Unit, amount: number): void;
  buffSum(u: Unit, key: 'spd' | 'gal'): number;
  solidAt(x: number, z: number): boolean;
  team: HeroSlot[];
}

interface Ride {
  t: number;
  v: number;
  /** colpi presi di recente (e fino a quando si sommano, in tempo del mondo) */
  sum: number;
  sumT: number;
  /** momento (tempo del mondo) da cui si può rimontare */
  paura: number;
  /** cosa si voleva fare quando si è saltati giù: si fa appena i piedi toccano terra */
  poi: { attack?: boolean; skill?: boolean; skill2?: boolean; ult?: boolean } | null;
  /** lato da cui si scende */
  lx: number;
  lz: number;
  /** mostri appena travolti: id → quando */
  travolti: Map<number, number>;
  detto: number;
}
const RIDES = new WeakMap<Unit, Ride>();
function ride(u: Unit): Ride {
  let r = RIDES.get(u);
  if (!r) RIDES.set(u, (r = { t: 0, v: 0, sum: 0, sumT: 0, paura: 0, poi: null, lx: 1, lz: 0, travolti: new Map(), detto: 0 }));
  return r;
}

export const riding = (u: Unit) => u.mount?.st === 'sella';
/** velocità attuale in sella (0 se a piedi) */
export const rideSpeed = (u: Unit) => (riding(u) ? (RIDES.get(u)?.v ?? 0) : 0);
/** i mostri si accorgono di chi cavalca il lupo solo da vicino */
export const wakeMul = (u: Unit) => (u.mount?.id === 'lupo' && u.mount.st === 'sella' ? FELPATO : 1);

/** L'eroe è un altro modello (cambio in campo, armatura nuova): resta in sella. */
export function carryMount(from: Unit | undefined, to: Unit) {
  if (!from?.mount || (from.mount.st !== 'sella' && from.mount.st !== 'sale')) return;
  to.mount = { ...from.mount };
  const r = RIDES.get(from);
  if (r) RIDES.set(to, { ...r, poi: null });
}

/** Perché adesso non si può montare (null = si può). */
export function rideBlock(w: Pick<RideWorld, 'd' | 'open' | 'duel' | 'time'>, h: Unit): string | null {
  if (h.dead) return 'L’eroe è a terra';
  if (h.nave) return 'In barca non si cavalca';
  if (!w.open || underRoof(w.d, h.x, h.z)) return 'Al chiuso si va a piedi';
  if (w.duel) return 'In duello si combatte a piedi';
  if ((h.climb ?? 0) > 0) return 'Prima finisci la scala';
  if ((RIDES.get(h)?.paura ?? 0) > w.time) return 'Troppo pericolo: aspetta un attimo';
  if (h.stun > 0 || h.freeze > 0 || h.cast || h.leap || h.dash || h.roll || h.channel) return 'Adesso no';
  return null;
}

/** Comincia a scendere (con calma o perché serve combattere). */
function scendi(w: RideWorld, h: Unit, r: Ride, poi: Ride['poi'] = null) {
  h.mount = { id: h.mount!.id, st: 'scende' };
  r.t = 0;
  r.poi = poi;
  // si salta giù dal lato libero, di preferenza a sinistra come si fa coi cavalli
  const c = Math.cos(h.face);
  const s = Math.sin(h.face);
  const libero = (k: number) => !w.solidAt(h.x + c * k * 0.95, h.z - s * k * 0.95);
  const k = libero(1) ? 1 : libero(-1) ? -1 : 0;
  r.lx = c * k;
  r.lz = -s * k;
}

/** Un colpo preso: i colpi forti (o tanti piccoli di fila) buttano giù di sella. */
export function rideHit(w: { events: GameEvent[]; time: number }, h: Unit, dmg: number, src: { x: number; z: number } | null) {
  const r = ride(h);
  r.paura = Math.max(r.paura, w.time + PAURA_SECS * 0.5);
  if (!h.mount) return;
  if (h.mount.st === 'sale') {
    // colpito mentre fischia: la bestia si spaventa e non arriva
    delete h.mount;
    r.paura = w.time + PAURA_SECS;
    return;
  }
  if (h.mount.st !== 'sella') return;
  r.sum = (r.sumT > w.time ? r.sum : 0) + dmg / h.maxHp;
  r.sumT = w.time + SOMMA_SECS;
  const soglia = MOUNT_BY_ID[h.mount.id].tenuta;
  if (dmg / h.maxHp < soglia && r.sum < soglia * 1.9) return;
  h.mount = { id: h.mount.id, st: 'sbalza' };
  r.t = 0;
  r.poi = null;
  r.sum = 0;
  r.paura = w.time + PAURA_SECS;
  const dx = src ? h.x - src.x : -Math.sin(h.face);
  const dz = src ? h.z - src.z : -Math.cos(h.face);
  const l = Math.hypot(dx, dz) || 1;
  r.lx = dx / l;
  r.lz = dz / l;
  // in volo un attimo di grazia: non si prende un secondo colpo mentre si cade
  h.ifr = Math.max(h.ifr ?? 0, SBALZA_SECS);
  w.events.push({ k: 'testo', x: h.x, z: h.z, text: 'Disarcionato!', color: '#ffb347' });
  w.events.push({ k: 'scuoti', amount: 0.3 });
  w.events.push({ k: 'suono', s: 'tonfo' });
}

/**
 * Prima dei comandi (abilità, suprema…): in sella non si combatte. Il tasto fa saltare giù e il colpo
 * parte appena si tocca terra, così nessuna pressione va persa.
 */
export function rideInput(w: RideWorld, h: Unit) {
  const m = h.mount;
  if (!m) return;
  const i = w.input;
  const r = ride(h);
  const vuole = i.attackTap || i.skill || i.skill2 || i.ult || i.dodge || !!i.block || (i.attack && m.st === 'sella');
  if (m.st === 'sale') {
    if (vuole) delete h.mount;
    return;
  }
  if (vuole) {
    const poi = { attack: i.attackTap || i.attack, skill: i.skill, skill2: i.skill2, ult: i.ult };
    if (m.st === 'sella') scendi(w, h, r, poi);
    else if (m.st === 'scende') r.poi = { attack: r.poi?.attack || poi.attack, skill: r.poi?.skill || poi.skill, skill2: r.poi?.skill2 || poi.skill2, ult: r.poi?.ult || poi.ult };
  }
  i.attackTap = i.skill = i.skill2 = i.ult = i.dodge = false;
}

/** Un passo di chi cavalca (o sta salendo o scendendo). true: il resto del turno dell'eroe si salta. */
export function rideStep(w: RideWorld, h: Unit, dt: number): boolean {
  const r = ride(h);
  const ask = w.input.sella;
  w.input.sella = undefined;
  if (!h.mount) {
    if (!ask || !Object.hasOwn(MOUNT_BY_ID, ask)) return false;
    const why = rideBlock(w, h);
    if (why) {
      if (w.time - r.detto > 0.8) {
        r.detto = w.time;
        w.events.push({ k: 'testo', x: h.x, z: h.z, text: why, color: '#c8d0d8' });
      }
      return false;
    }
    if (w.seat) w.standUp();
    h.guard = 0;
    h.mount = { id: ask as MountId, st: 'sale' };
    r.t = 0;
    r.v = 0;
    r.sum = 0;
    r.poi = null;
    w.events.push({ k: 'suono', s: 'fischio' });
  }
  const m = h.mount;
  const def = MOUNT_BY_ID[m.id];
  h.guard = 0;
  h.parryT = 0;
  h.attackCd -= dt;
  r.t += dt;
  if (m.st === 'sale') {
    h.moving = false;
    w.tickNeeds(dt, false);
    if (ask && r.t > 0.1) {
      delete h.mount;
      return true;
    }
    if (h.stun > 0 || h.freeze > 0) {
      delete h.mount;
      return false;
    }
    if (r.t >= SALE_SECS) {
      h.mount = { id: m.id, st: 'sella' };
      r.t = 0;
    }
    return true;
  }
  if (m.st === 'scende' || m.st === 'sbalza') {
    const T = m.st === 'scende' ? SCENDE_SECS : SBALZA_SECS;
    const D = m.st === 'scende' ? 0.95 : 1.7;
    // rallenta arrivando a terra: s(k) = 2k - k²
    const k0 = Math.min(1, (r.t - dt) / T);
    const k1 = Math.min(1, r.t / T);
    const ds = (2 * k1 - k1 * k1 - (2 * k0 - k0 * k0)) * D;
    w.move(h, r.lx * ds, r.lz * ds);
    h.moving = false;
    w.tickNeeds(dt, false);
    if (k1 >= 1) {
      const poi = r.poi;
      delete h.mount;
      r.v = 0;
      r.poi = null;
      w.events.push({ k: 'atterraggio', x: h.x, z: h.z, r: m.st === 'scende' ? 0.4 : 1.1 });
      if (poi) {
        w.input.attackTap ||= !!poi.attack;
        w.input.skill ||= !!poi.skill;
        w.input.skill2 ||= !!poi.skill2;
        w.input.ult ||= !!poi.ult;
      }
    }
    return true;
  }
  // ── in sella ──
  if (ask || w.duel) {
    scendi(w, h, r);
    return true;
  }
  const fermo = h.stun > 0 || h.freeze > 0;
  const mx = fermo ? 0 : w.input.mx;
  const mz = fermo ? 0 : w.input.mz;
  const ml = Math.min(1, Math.hypot(mx, mz));
  let vmax = def.vel * (1 + w.buffSum(h, 'spd') * 0.5 + w.buffSum(h, 'gal')) * (h.slow > 0 ? 1 - h.slowAmt : 1);
  if (m.id === 'destriero' && isOverworld(w.d) && onRoad(w.d, h.x, h.z)) vmax *= 1.12;
  let vt = 0;
  if (ml > 0.1) {
    let da = Math.atan2(mx, mz) - h.face;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    // al passo gira stretto, al galoppo fa la curva larga
    const om = def.giro * (1.7 - 0.7 * Math.min(1, r.v / def.vel));
    h.face += Math.max(-om * dt, Math.min(om * dt, da));
    if (h.face > Math.PI) h.face -= Math.PI * 2;
    else if (h.face < -Math.PI) h.face += Math.PI * 2;
    const a = Math.abs(da);
    // per tornare indietro prima frena; col joystick a metà si va al passo o al trotto
    vt = vmax * (ml > 0.92 ? 1 : ml * 0.72) * (a > 2.1 ? 0.12 : 1 - 0.5 * (a / 2.1));
  }
  if (r.v < vt) r.v = Math.min(vt, r.v + def.acc * (0.4 + 0.6 * Math.min(1, r.v / 2.5)) * dt);
  else r.v = Math.max(vt, r.v - (fermo ? 30 : def.frena) * dt);
  const fx = Math.sin(h.face);
  const fz = Math.cos(h.face);
  h.moving = r.v > 0.3;
  if (r.v > 0.02) {
    const x0 = h.x;
    const z0 = h.z;
    w.move(h, fx * r.v * dt, fz * r.v * dt);
    // contro un muro o un albero la corsa si spegne, senza rimbalzi
    const real = Math.hypot(h.x - x0, h.z - z0) / dt;
    if (real < r.v * 0.8) r.v = Math.max(real, r.v - 40 * dt);
    w.aim = { x: fx, z: fz };
  }
  // in sella non ci si stanca: il fiato torna come camminando
  w.tickNeeds(dt, false);
  if (m.id === 'cervo') w.heal(h, h.maxHp * 0.008 * dt, false);
  if (m.id === 'cinghiale' && r.v > def.vel * 0.7) travolgi(w, h, r, fx, fz);
  // sulla soglia di una bottega (o della locanda) si smonta da soli: la bestia aspetta fuori
  if (underRoof(w.d, h.x, h.z)) {
    scendi(w, h, r);
    // si scende tenendo la direzione: dentro la porta, non contro lo stipite
    r.lx = fx * 0.6;
    r.lz = fz * 0.6;
  }
  return true;
}

function travolgi(w: RideWorld, h: Unit, r: Ride, fx: number, fz: number) {
  for (const u of w.units) {
    if (u.dead || u.team !== 'mostri') continue;
    const dx = u.x - h.x;
    const dz = u.z - h.z;
    const d = Math.hypot(dx, dz);
    if (d > 1.15 + u.r || dx * fx + dz * fz < 0) continue;
    if (w.time - (r.travolti.get(u.id) ?? -9) < 1.2) continue;
    r.travolti.set(u.id, w.time);
    if (r.travolti.size > 24) r.travolti.clear();
    w.damage(h, u, h.atk * 0.9, { canCrit: false, poise: 30 });
    if (!u.dead) w.push({ x: h.x - fx * 0.5, z: h.z - fz * 0.5 }, u, u.boss ? 0.2 : 1.5);
    w.events.push({ k: 'atterraggio', x: u.x, z: u.z, r: 0.9 });
    w.events.push({ k: 'suono', s: 'tonfo' });
    // chi è grosso ferma la carica
    if (u.boss) r.v *= 0.3;
  }
}

/** Regione di sola terraferma per il cartello e i suggerimenti: il villaggio. */
export const inPaese = (d: OverworldData, x: number, z: number) => regionOf(d, x, z) === 'villaggio';
