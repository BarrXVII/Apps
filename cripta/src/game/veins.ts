// Vene di minerale e di cristallo nel mondo aperto: stanno lungo i confini fra le regioni,
// a ridosso di rocce e rupi, mai su strade e sentieri né in mezzo agli altri oggetti.
// Si picconano con "Usa" e tornano piene dopo un po' (tempo di gioco). Solo dati e regole.
import { FLOOR } from './dungeon';
import { G, O, REGIONS, REGION_IDS, SOLID_NATURE, VILLAGE, VILLAGE_R, overworld, type OverworldData, type RegionId } from './overworld';
import { REGION_ESSENCE, GEM_IDS, addMats, type MatHolder } from './materials';
import { Rng } from './rng';
import { treasureSpots } from './treasure';

export type VeinKind = 'ferro-grezzo' | 'argento-lunare' | 'ferro-nero' | 'quarzo' | 'cristallo-runico';

export interface Vein {
  /** indice nella lista: è quello salvato nel profilo */
  i: number;
  x: number;
  y: number;
  region: RegionId;
  tier: number;
  kind: VeinKind;
  /** spostamento dentro la casella verso la roccia vicina (così sembra uscire dalla parete) */
  ox: number;
  oz: number;
  /** rotazione del gruppo di pietre */
  rot: number;
}

/** secondi di gioco prima che una vena picconata torni piena */
export const VEIN_RESPAWN = 600;
export const VEINS_PER_REGION = 6;
/** da quanto vicino si piccona */
export const VEIN_REACH = 1.5;

let cache: { d: OverworldData; list: Vein[] } | null = null;

/** Le vene: sempre le stesse per la stessa mappa (anche in due, da entrambe le parti). */
export function veinSpots(d: OverworldData = overworld()): Vein[] {
  // le vene restano quelle di sempre: si cercano sulla terraferma di prima del mare
  d = d.mare?.terra ?? d;
  if (cache?.d === d) return cache.list;
  const rng = new Rng(0x5e1_7a11);
  const W = d.w;
  const at = (x: number, y: number) => y * W + x;
  const road = (g: number) => g === G.SENTIERO || g === G.PONTE || g === G.PIAZZA || g === G.TAVOLATO;
  const blocked = (x: number, y: number) => d.tiles[at(x, y)] !== FLOOR || SOLID_NATURE.has(d.obj[at(x, y)]) || d.obj[at(x, y)] === O.RUPE;
  const busy = [...d.props, ...d.chests, ...d.npcs, ...d.buildings.map((b) => b.door), ...d.secrets, ...d.panoramas, ...d.altars, ...d.items, ...d.landmarks, ...d.camps, ...treasureSpots(d)];
  const list: Vein[] = [];
  const ok = (x: number, y: number) => {
    if (x < 6 || y < 6 || x >= W - 6 || y >= d.h - 6) return false;
    const i = at(x, y);
    if (d.tiles[i] !== FLOOR || d.obj[i] !== O.NULLA || d.ground[i] === G.ACQUA || road(d.ground[i])) return false;
    // niente strade nel giro di tre caselle: la vena non sta mai sul passaggio
    for (let oy = -3; oy <= 3; oy++) for (let ox = -3; ox <= 3; ox++) if (road(d.ground[at(x + ox, y + oy)]) || d.ground[at(x + ox, y + oy)] === G.ACQUA) return false;
    if (Math.hypot(x - VILLAGE.x, y - VILLAGE.y) < VILLAGE_R + 6) return false;
    if (busy.some((p) => Math.abs(p.x - x) < 4 && Math.abs(p.y - y) < 4)) return false;
    return !list.some((v) => Math.hypot(v.x - x, v.y - y) < 16);
  };
  // vicino al confine: nel giro di sei caselle comincia un'altra regione
  const nearBorder = (x: number, y: number, ri: number) => {
    for (let oy = -6; oy <= 6; oy += 2) for (let ox = -6; ox <= 6; ox += 2) {
      const xx = x + ox, yy = y + oy;
      if (xx < 0 || yy < 0 || xx >= W || yy >= d.h) continue;
      if (d.region[at(xx, yy)] !== ri) return true;
    }
    return false;
  };
  for (const r of REGION_IDS) {
    if (r === 'villaggio') continue;
    const ri = REGION_IDS.indexOf(r);
    const tier = REGIONS[r].tier;
    const mineral: VeinKind = tier >= 8 ? 'ferro-nero' : tier >= 4 ? 'argento-lunare' : 'ferro-grezzo';
    const crystal: VeinKind = tier >= 8 ? 'cristallo-runico' : 'quarzo';
    for (let k = 0, tries = 0; k < VEINS_PER_REGION && tries < 30000; tries++) {
      const x = rng.int(6, W - 7);
      const y = rng.int(6, d.h - 7);
      if (d.region[at(x, y)] !== ri || !ok(x, y)) continue;
      // prima i posti a ridosso di una roccia o di un albero sul confine; poi, se mancano, anche gli altri
      let wx = 0, wy = 0;
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if ((ox || oy) && blocked(x + ox, y + oy)) ((wx += ox), (wy += oy));
      const hug = wx !== 0 || wy !== 0;
      if (tries < 24000 && (!hug || !nearBorder(x, y, ri))) continue;
      const l = Math.hypot(wx, wy) || 1;
      list.push({ i: list.length, x, y, region: r, tier, kind: k % 3 === 2 ? crystal : mineral, ox: hug ? (wx / l) * 0.18 : 0, oz: hug ? (wy / l) * 0.18 : 0, rot: rng.next() * Math.PI * 2 });
      k++;
    }
  }
  cache = { d, list };
  return list;
}

export interface VeinHolder extends MatHolder {
  tempo: number;
  vene?: Record<string, number>;
}

/** La vena è piena (si può picconare)? */
export function veinReady(p: VeinHolder, v: Vein): boolean {
  const t = p.vene?.[v.i];
  return t === undefined || p.tempo - t >= VEIN_RESPAWN;
}

/** La vena pronta più vicina entro `VEIN_REACH`, se c'è. */
export function veinAt(p: VeinHolder, x: number, z: number, d?: OverworldData): Vein | null {
  let best: Vein | null = null;
  let bd = VEIN_REACH;
  for (const v of veinSpots(d)) {
    const dd = Math.hypot(v.x + 0.5 + v.ox - x, v.y + 0.5 + v.oz - z);
    if (dd < bd && veinReady(p, v)) ((bd = dd), (best = v));
  }
  return best;
}

/** Cosa dà una vena: il suo minerale o cristallo, a volte l'essenza della regione o una gemma. */
export function veinYield(v: Vein, rnd: () => number): { id: string; n: number }[] {
  const out: { id: string; n: number }[] = [];
  const crystal = v.kind === 'quarzo' || v.kind === 'cristallo-runico';
  out.push({ id: v.kind, n: crystal ? 1 + Math.floor(rnd() * 2) : 2 + Math.floor(rnd() * 2) });
  const ess = REGION_ESSENCE[v.region];
  if (ess && rnd() < 0.2) out.push({ id: ess, n: 1 });
  if (rnd() < (crystal ? 0.12 : 0.05)) out.push({ id: GEM_IDS[Math.floor(rnd() * GEM_IDS.length)], n: 1 });
  return out;
}

/**
 * Picconata finita: la vena si svuota e i pezzi vanno nella sacca. Se la vena non è pronta
 * non succede niente (null). Restituisce quello che è entrato davvero.
 */
export function mineVein(p: VeinHolder, v: Vein, rnd: () => number): { id: string; n: number }[] | null {
  if (!veinReady(p, v)) return null;
  const got = addMats(p, veinYield(v, rnd));
  (p.vene ??= {})[v.i] = p.tempo;
  return got;
}
