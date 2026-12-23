// Caccia al tesoro: mappe strappate (dal cartografo o trovate nei bauli) che indicano un punto del
// mondo. Lì si scava e salta fuori uno scrigno. Solo dati e regole, niente grafica: i posti sono
// sempre gli stessi (seme fisso), il disegno della mappa nasce dal terreno vero.
import { FLOOR } from './dungeon';
import { rollGear, type GearDef } from './gear';
import { ITEMS, type Stack } from './items';
import { G, O, REGIONS, REGION_IDS, VILLAGE, VILLAGE_R, overworld, type OverworldData, type RegionId } from './overworld';
import { Rng } from './rng';
import type { Profile } from './save';

export interface TreasureSpot {
  /** indice nella lista dei posti (è quello salvato nel profilo) */
  i: number;
  x: number;
  y: number;
  region: RegionId;
  tier: number;
}

/** mappe da seguire nello stesso momento */
export const MAX_MAPS = 3;
/** a quante caselle dal punto giusto si può scavare */
export const DIG_RANGE = 1.6;
/** posti per regione */
const PER_REGION = 4;

let cache: { d: OverworldData; list: TreasureSpot[] } | null = null;

/** I posti dei tesori: sempre gli stessi per la stessa mappa (anche in due, da entrambe le parti). */
export function treasureSpots(d: OverworldData = overworld()): TreasureSpot[] {
  // i posti restano quelli di sempre: si cercano sulla terraferma di prima del mare
  d = d.mare?.terra ?? d;
  if (cache?.d === d) return cache.list;
  const rng = new Rng(0x7e5_0be5);
  const list: TreasureSpot[] = [];
  const W = d.w;
  const at = (x: number, y: number) => y * W + x;
  const road = (g: number) => g === G.SENTIERO || g === G.PONTE || g === G.PIAZZA || g === G.TAVOLATO;
  const busy = [...d.props, ...d.chests, ...d.npcs, ...d.buildings.map((b) => b.door), ...d.secrets, ...d.panoramas];
  const ok = (x: number, y: number) => {
    if (x < 6 || y < 6 || x >= W - 6 || y >= d.h - 6) return false;
    for (let oy = -1; oy <= 1; oy++)
      for (let ox = -1; ox <= 1; ox++) {
        const i = at(x + ox, y + oy);
        if (d.tiles[i] !== FLOOR || d.ground[i] === G.ACQUA || road(d.ground[i]) || (d.obj[i] && d.obj[i] < O.DECOR)) return false;
      }
    for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) if (road(d.ground[at(x + ox, y + oy)])) return false;
    if (Math.hypot(x - VILLAGE.x, y - VILLAGE.y) < VILLAGE_R + 8) return false;
    if (busy.some((p) => Math.abs(p.x - x) < 4 && Math.abs(p.y - y) < 4)) return false;
    return !list.some((s) => Math.hypot(s.x - x, s.y - y) < 22);
  };
  for (const r of REGION_IDS) {
    if (r === 'villaggio') continue;
    const ri = REGION_IDS.indexOf(r);
    for (let k = 0, tries = 0; k < PER_REGION && tries < 8000; tries++) {
      const x = rng.int(6, W - 7);
      const y = rng.int(6, d.h - 7);
      if (d.region[at(x, y)] !== ri || !ok(x, y)) continue;
      list.push({ i: list.length, x, y, region: r, tier: REGIONS[r].tier });
      k++;
    }
  }
  cache = { d, list };
  return list;
}

/** Stato della caccia nel profilo (lo crea se manca). */
export function huntState(p: Profile): NonNullable<Profile['tesori']> {
  return (p.tesori ??= { mappe: [], scavati: [], comprate: 0 });
}

/** Prezzo della prossima mappa dal cartografo: sale un po' a ogni acquisto. */
export function mapPrice(p: Profile): number {
  return Math.min(600, 120 + 60 * (p.tesori?.comprate ?? 0));
}

/** Perché non si può avere un'altra mappa, oppure null. */
export function mapBlocked(p: Profile, d?: OverworldData): string | null {
  const st = p.tesori;
  if ((st?.mappe.length ?? 0) >= MAX_MAPS) return `hai già ${MAX_MAPS} mappe da seguire`;
  if (!freeSpots(p, d).length) return 'hai trovato tutti i tesori';
  return null;
}

function freeSpots(p: Profile, d?: OverworldData): TreasureSpot[] {
  const st = p.tesori;
  return treasureSpots(d).filter((s) => !st?.mappe.includes(s.i) && !st?.scavati.includes(s.i));
}

/**
 * Una mappa nuova: un posto non ancora scavato né già in mano, di preferenza in una zona adatta
 * alla fama della compagnia. Restituisce il posto, oppure null se non ce n'è.
 */
export function drawMap(p: Profile, rnd: () => number = Math.random, d?: OverworldData): TreasureSpot | null {
  if (mapBlocked(p, d)) return null;
  const all = freeSpots(p, d);
  const fit = all.filter((s) => s.tier <= p.fame + 2);
  const pool = fit.length ? fit : all;
  const s = pool[Math.floor(rnd() * pool.length) % pool.length];
  huntState(p).mappe.push(s.i);
  return s;
}

/** La mappa in mano il cui punto è qui vicino (si può scavare), oppure null. */
export function digSpotAt(p: Profile, x: number, z: number, d?: OverworldData): TreasureSpot | null {
  const st = p.tesori;
  if (!st?.mappe.length) return null;
  const list = treasureSpots(d);
  for (const i of st.mappe) {
    const s = list[i];
    if (s && Math.hypot(s.x + 0.5 - x, s.y + 0.5 - z) <= DIG_RANGE) return s;
  }
  return null;
}

export interface TreasureLoot {
  coins: number;
  items: Stack[];
  gear: GearDef | null;
}

/** Cosa c'è nello scrigno sepolto: monete, un paio di oggetti e spesso un pezzo d'armatura. */
export function treasureLoot(spot: TreasureSpot, owned: readonly string[], rnd: () => number): TreasureLoot {
  const t = spot.tier;
  const coins = Math.round((70 + t * 38) * (0.8 + rnd() * 0.5));
  const pool = ITEMS.filter((i) => !i.raw && !i.cooked && !i.gear && !i.festa && !i.locale && !i.orto && i.id !== 'pozione');
  const items: Stack[] = [];
  const n = 1 + (rnd() < 0.5 ? 1 : 0);
  for (let k = 0; k < n; k++) {
    // nei tesori le cose rare escono più spesso che nei bauli
    const w = pool.map((i) => [3, 3 + t * 0.2, 1.4 + t * 0.2, 0.3 + t * 0.08][i.rarity]);
    let r = rnd() * w.reduce((a, b) => a + b, 0);
    let pick = pool[pool.length - 1];
    for (let j = 0; j < pool.length; j++) {
      r -= w[j];
      if (r < 0) {
        pick = pool[j];
        break;
      }
    }
    const s = items.find((x) => x.id === pick.id);
    if (s) s.n++;
    else items.push({ id: pick.id, n: 1 });
  }
  return { coins, items, gear: rollGear(t + 1, owned, rnd, true) };
}

/** Lo scrigno è uscito: la mappa si consuma e il posto resta scavato per sempre. */
export function finishDig(p: Profile, spot: TreasureSpot, rnd: () => number = Math.random): TreasureLoot {
  const st = huntState(p);
  st.mappe = st.mappe.filter((i) => i !== spot.i);
  if (!st.scavati.includes(spot.i)) st.scavati.push(spot.i);
  return treasureLoot(spot, p.gear, rnd);
}

/** Probabilità che un baule contenga una mappa strappata. */
export function chestMapChance(rich: boolean): number {
  return rich ? 0.3 : 0.07;
}

const DIRS = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ovest', 'ovest', 'nord-ovest'];

/** Direzione a parole da (ax, ay) verso (bx, by): il nord è in alto (y che cala). */
export function dirWord(ax: number, ay: number, bx: number, by: number): string {
  const a = Math.atan2(bx - ax, -(by - ay));
  return DIRS[(Math.round(a / (Math.PI / 4)) + 8) % 8];
}

/** L'indizio scritto sulla mappa: regione e un punto di riferimento vicino, con direzione e passi. */
export function treasureHint(spot: TreasureSpot, d: OverworldData = overworld()): string {
  const refs: { name: string; x: number; y: number }[] = [
    ...d.landmarks.map((l) => ({ name: l.name, x: l.x, y: l.y })),
    ...d.buildings.map((b) => ({ name: b.kind === 'grotta' ? b.name : `${b.name}`, x: b.door.x, y: b.door.y })),
    ...d.props.filter((p) => p.kind === 'pietra').map((p) => ({ name: 'la pietra del viaggio', x: p.x, y: p.y })),
  ];
  let best = refs[0];
  let bd = Infinity;
  for (const r of refs) {
    const dd = Math.hypot(r.x - spot.x, r.y - spot.y);
    if (dd < bd) (bd = dd), (best = r);
  }
  const reg = REGIONS[spot.region].name;
  const steps = Math.max(5, Math.round(bd / 5) * 5);
  return `${reg}: circa ${steps} passi a ${dirWord(best.x, best.y, spot.x, spot.y)} di ${best.name}. Scava dove c'è la croce.`;
}

/** Cosa c'è in una casella del disegno della mappa. */
export const SK = { TERRA: 0, STRADA: 1, ACQUA: 2, ALBERO: 3, ROCCIA: 4, EDIFICIO: 5, RECINTO: 6 } as const;

export interface Sketch {
  /** lato del riquadro in caselle */
  size: number;
  cells: Uint8Array;
  /** dove sta la croce nel riquadro */
  cx: number;
  cy: number;
  region: RegionId;
}

/**
 * Il disegno della mappa strappata: un riquadro del terreno vero attorno al tesoro, con la croce un
 * po' fuori dal centro (sempre la stessa per lo stesso posto).
 */
export function treasureSketch(spot: TreasureSpot, d: OverworldData = overworld(), size = 25): Sketch {
  const rng = new Rng(0x5c37 + spot.i * 977);
  const off = () => rng.int(-4, 4);
  const half = Math.floor(size / 2);
  const x0 = spot.x - half + off();
  const y0 = spot.y - half + off();
  const cells = new Uint8Array(size * size);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const wx = x0 + x;
      const wy = y0 + y;
      if (wx < 0 || wy < 0 || wx >= d.w || wy >= d.h) {
        cells[y * size + x] = SK.ROCCIA;
        continue;
      }
      const i = wy * d.w + wx;
      const g = d.ground[i];
      const o = d.obj[i];
      let c: number = SK.TERRA;
      if (g === G.ACQUA) c = SK.ACQUA;
      else if (g === G.SENTIERO || g === G.PONTE || g === G.PIAZZA) c = SK.STRADA;
      if (o === O.QUERCIA || o === O.ABETE || o === O.SECCO || o === O.PINO_NEVE || o === O.FUNGO_GIGANTE || o === O.CACTUS) c = SK.ALBERO;
      else if (o === O.ROCCIA || o === O.RUPE || o === O.MENHIR || o === O.LAPIDE || o === O.ROVINA || o === O.GHIACCIOLO) c = SK.ROCCIA;
      else if (o === O.CASA || o === O.EDIFICIO || o === O.BANCO) c = SK.EDIFICIO;
      else if (o === O.RECINTO) c = SK.RECINTO;
      cells[y * size + x] = c;
    }
  return { size, cells, cx: spot.x - x0, cy: spot.y - y0, region: spot.region };
}

/** Ripulisce lo stato della caccia letto da un salvataggio (campi mancanti o sbagliati). */
export function cleanHunt(v: unknown): Profile['tesori'] {
  if (!v || typeof v !== 'object') return undefined;
  const o = v as Record<string, unknown>;
  const nums = (a: unknown) => (Array.isArray(a) ? [...new Set(a.filter((x): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < 1000))] : []);
  return { mappe: nums(o.mappe).slice(0, MAX_MAPS), scavati: nums(o.scavati), comprate: typeof o.comprate === 'number' && isFinite(o.comprate) ? Math.max(0, Math.floor(o.comprate)) : 0 };
}
