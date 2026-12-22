// La carovana in viaggio: un mercante col suo carro tirato da un bue gira per le strade fra le
// pietre del viaggio delle regioni. Fa sosta a ogni pietra, poi riparte. Se qualcuno la scorta,
// lungo la strada (mai nel villaggio) i mostri della zona le tendono un'imboscata; chi la porta
// salva alla sosta successiva viene pagato e può comprare le merci rare del carro. In due giocatori
// la scorta è di ciascuno: paga e merce arrivano a chi c'era (il bottino è personale).
//
// Il carro lo muove solo chi ospita (World.step → caravanStep); l'amico lo riceve nello stato
// (coop.ts, campo `car`) e lo disegna (render/carovana.ts).
import { FLOOR, tileAt } from './dungeon';
import { G, REGIONS, VILLAGE, VILLAGE_R, regionOf, type OverworldData, type RegionId } from './overworld';
import { VEDETTA_SIDE } from './vedetta';
import { dijkstra } from './barru';
import { piuVicino } from './avamposti';
import type { World } from './combat';

/** caselle al secondo sul carro (l'eroe ne fa circa 4: lo si scorta camminando) */
export const CAR_SPEED = 1.35;
/** secondi di sosta a ogni pietra */
export const CAR_STOP = 45;
/** entro questa distanza dal carro lo stai scortando */
export const ESCORT_R = 9;
/** l'imboscata solo lontano dal villaggio */
const AMBUSH_KEEP = VILLAGE_R + 10;
/** quanto sta lontana dalla pietra la sosta (il carro col bue è lungo più di tre caselle) */
export const STONE_GAP = 4;
/** robustezza del carro */
export const CAR_HP = 100;

/** Quello che serve per disegnarlo (e che arriva all'amico): niente di più. */
export interface CarView {
  x: number;
  z: number;
  face: number;
  /** 0..1 */
  hp: number;
  st: 'sosta' | 'viaggio' | 'assalto';
  /** strada fatta in tutto (per far girare le ruote) */
  moved: number;
  /** la prossima sosta (regione) */
  to: RegionId;
}

export interface CarState extends CarView {
  leg: number;
  /** strada fatta lungo questa tappa */
  s: number;
  wait: number;
  hpAbs: number;
  /** chi l'ha scortata in questa tappa: 1 chi ospita, 2 l'amico */
  guard: number;
  /** a chi è già stato detto che la sta scortando */
  told: number;
  /** imboscate fatte in questa tappa */
  amb: number;
  foes: number[];
  /** secondi senza nessuno vicino durante l'assalto */
  alone: number;
}

export interface CarRoute {
  /** le soste: regione e casella sulla strada accanto alla pietra */
  stops: { region: RegionId; x: number; z: number }[];
  /** per ogni tappa (dalla sosta i alla i+1) i punti e le lunghezze */
  legs: { pts: [number, number][]; cum: number[]; len: number }[];
}

let cache: { d: OverworldData; r: CarRoute } | null = null;

/** Le tappe della carovana: dalla pietra di una regione alla successiva, sempre per strada. */
export function caravanRoute(d: OverworldData): CarRoute {
  // il giro resta quello di sempre: si calcola sulla terraferma di prima del mare
  const intera = d;
  d = d.mare?.terra ?? d;
  if (cache && cache.d === d) return cache.r;
  const W = d.w;
  const H = d.h;
  const N = W * H;
  const ok = new Uint8Array(N);
  const cost = new Float32Array(N);
  const wt = d.watchtower;
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      if (tileAt(d, x, y) !== FLOOR) continue;
      // la Torre di Guardia (pianta e scala) non si tocca
      if (wt && x >= wt.x0 - 2 && x < wt.x0 + VEDETTA_SIDE + 1 && y >= wt.y0 - 1 && y < wt.y0 + VEDETTA_SIDE + 1) continue;
      const g = d.ground[i];
      const road = g === G.SENTIERO || g === G.PONTE;
      ok[i] = 1;
      // per strada costa poco; fuori strada (solo se non c'è altro modo) moltissimo
      cost[i] = road ? 1 : 14;
      // dentro il villaggio ci passa solo se deve (le vie sono strette e piene di gente)
      if (Math.hypot(x - VILLAGE.x, y - VILLAGE.y) < VILLAGE_R - 4) cost[i] += 6;
    }
  // le soste sono alle pietre delle regioni, dentro il loro avamposto
  const stones = (intera.avamposti ? intera : d).props.filter((p) => p.kind === 'pietra' && p.name && p.name !== 'villaggio' && p.name in REGIONS);
  const stops: CarRoute['stops'] = [];
  for (const p of stones) {
    // una casella di strada vicina alla pietra, ma abbastanza in là che bue e carro non la tocchino
    let best = -1;
    let bd = 1e9;
    for (let y = p.y - 8; y <= p.y + 8; y++)
      for (let x = p.x - 8; x <= p.x + 8; x++) {
        if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) continue;
        const i = y * W + x;
        if (!ok[i] || cost[i] > 1) continue;
        const dd = Math.hypot(x - p.x, y - p.y);
        if (dd >= STONE_GAP && dd < bd) (bd = dd), (best = i);
      }
    if (best < 0) continue;
    stops.push({ region: p.name as RegionId, x: (best % W) + 0.5, z: Math.floor(best / W) + 0.5 });
  }
  // in giro attorno al villaggio, come le lancette
  stops.sort((a, b) => Math.atan2(a.z - VILLAGE.y, a.x - VILLAGE.x) - Math.atan2(b.z - VILLAGE.y, b.x - VILLAGE.x));
  const dist = new Float32Array(N);
  const prev = new Int32Array(N);
  const legs: CarRoute['legs'] = [];
  const keep: CarRoute['stops'] = [];
  for (let k = 0; k < stops.length; k++) {
    const a = stops[k];
    const b = stops[(k + 1) % stops.length];
    const path = dijkstra(W, H, ok, cost, Math.floor(a.z) * W + Math.floor(a.x), Math.floor(b.z) * W + Math.floor(b.x), dist, prev);
    if (!path || path.length < 2) continue;
    // un punto ogni due caselle: il carro fa curve morbide
    const pts: [number, number][] = [];
    for (let i = 0; i < path.length; i += 2) pts.push([(path[i] % W) + 0.5, Math.floor(path[i] / W) + 0.5]);
    const last = path[path.length - 1];
    if (pts[pts.length - 1][0] !== (last % W) + 0.5 || pts[pts.length - 1][1] !== Math.floor(last / W) + 0.5) pts.push([(last % W) + 0.5, Math.floor(last / W) + 0.5]);
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    legs.push({ pts, cum, len: cum[cum.length - 1] });
    keep.push(a);
  }
  const r: CarRoute = { stops: keep, legs };
  cache = { d, r };
  return r;
}

/** Un punto lungo una tappa. */
export function legAt(leg: CarRoute['legs'][number], s: number): { x: number; z: number; face: number } {
  const t0 = Math.max(0, Math.min(leg.len, s));
  let lo = 0;
  let hi = leg.pts.length - 2;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    if (leg.cum[m] <= t0) lo = m;
    else hi = m - 1;
  }
  const a = leg.pts[lo];
  const b = leg.pts[lo + 1] ?? a;
  const seg = leg.cum[lo + 1] - leg.cum[lo] || 1;
  const t = Math.min(1, (t0 - leg.cum[lo]) / seg);
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, face: Math.atan2(b[0] - a[0], b[1] - a[1]) };
}

/** La carovana appena creato il mondo: ferma a una pietra (quale dipende dall'ora del mondo). */
export function newCaravan(d: OverworldData, tempo: number): CarState | null {
  const r = caravanRoute(d);
  if (!r.legs.length) return null;
  const leg = Math.floor(tempo / 400) % r.legs.length;
  const p = legAt(r.legs[leg], 0);
  return { x: p.x, z: p.z, face: p.face, hp: 1, hpAbs: CAR_HP, st: 'sosta', moved: 0, to: r.stops[(leg + 1) % r.stops.length].region, leg, s: 0, wait: 12 + (tempo % 20), guard: 0, told: 0, amb: 0, foes: [], alone: 0 };
}

/** Cosa paga il mercante a chi l'ha scortato (più nelle regioni pericolose, meno se il carro è rotto). */
export function caravanPay(region: RegionId, hp: number, ambushes: number): number {
  const tier = REGIONS[region]?.tier ?? 1;
  return Math.round((45 + tier * 22 + ambushes * (20 + tier * 6)) * (0.45 + 0.55 * Math.max(0, Math.min(1, hp))));
}

const dist = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz);

/** Un passo della carovana (solo chi ospita). */
export function caravanStep(w: World, c: CarState, dt: number) {
  const r = caravanRoute(w.d as OverworldData);
  if (!r.legs.length) return;
  const leg = r.legs[c.leg % r.legs.length];
  const heroes = [w.hero, w.p2?.hero];
  const near = (k: 0 | 1, rad: number) => {
    const h = heroes[k];
    return !!h && !h.dead && dist(h.x, h.z, c.x, c.z) < rad;
  };
  if (c.st === 'sosta') {
    c.wait -= dt;
    c.hpAbs = Math.min(CAR_HP, c.hpAbs + dt * 4);
    c.hp = c.hpAbs / CAR_HP;
    if (c.wait > 0) return;
    c.st = 'viaggio';
    c.s = 0;
    c.amb = 0;
    c.guard = 0;
    c.told = 0;
    c.to = r.stops[(c.leg + 1) % r.stops.length].region;
    if (near(0, 16) || near(1, 16)) w.events.push({ k: 'carovana', what: 'partenza', x: c.x, z: c.z, to: c.to });
    return;
  }
  // chi è vicino la sta scortando (in due: ognuno per sé)
  for (const k of [0, 1] as const)
    if (near(k, ESCORT_R)) {
      const bit = k ? 2 : 1;
      c.guard |= bit;
      if (!(c.told & bit)) {
        c.told |= bit;
        w.events.push({ k: 'carovana', what: 'scorta', x: c.x, z: c.z, to: c.to, p2: k === 1 || undefined });
      }
    }
  if (c.st === 'assalto') {
    c.foes = c.foes.filter((id) => w.units.some((u) => u.id === id && !u.dead));
    // i mostri attaccati al carro lo rompono un po' alla volta
    let biting = 0;
    for (const id of c.foes) {
      const u = w.units.find((x) => x.id === id);
      if (u && dist(u.x, u.z, c.x, c.z) < 2.6 + u.r) biting++;
    }
    if (biting) {
      c.hpAbs = Math.max(0, c.hpAbs - biting * 3.2 * dt);
      c.hp = c.hpAbs / CAR_HP;
    }
    const someone = near(0, 30) || near(1, 30);
    c.alone = someone ? 0 : c.alone + dt;
    if (!c.foes.length || c.alone > 20) {
      // via libera: si riparte (se nessuno è rimasto, i mostri se ne vanno da soli)
      if (c.foes.length) for (const u of w.units) if (c.foes.includes(u.id)) u.dead = true;
      c.foes = [];
      c.st = 'viaggio';
      if (!c.alone) w.events.push({ k: 'carovana', what: 'salvi', x: c.x, z: c.z, to: c.to });
      c.alone = 0;
    }
    return;
  }
  // in viaggio
  const step = CAR_SPEED * dt;
  c.s = Math.min(leg.len, c.s + step);
  c.moved += step;
  const p = legAt(leg, c.s);
  c.x = p.x;
  c.z = p.z;
  // il carro gira piano verso la strada (niente scatti alle curve)
  let df = p.face - c.face;
  df = Math.atan2(Math.sin(df), Math.cos(df));
  c.face += df * Math.min(1, dt * 2.5);
  // l'imboscata: solo se qualcuno scorta, lontano dal villaggio, a un terzo e a due terzi della tappa
  const marks = [0.33, 0.68];
  const region = regionOf(w.d as OverworldData, c.x, c.z);
  if (c.guard && c.amb < marks.length && c.s > leg.len * marks[c.amb] && region !== 'villaggio' && dist(c.x, c.z, VILLAGE.x, VILLAGE.y) > AMBUSH_KEEP && (!(w.d as OverworldData).avamposti || piuVicino(c.x, c.z).d > 13)) {
    const pool = [...new Set(REGIONS[region].enemies)];
    if (pool.length) {
      const both = c.guard === 3 ? 1 : 0;
      const n = 3 + c.amb + both;
      const tier = REGIONS[region].tier;
      // arrivano dal lato opposto a chi scorta, da 6-7 caselle
      const hx = (w.hero.x + (w.p2?.hero.x ?? w.hero.x)) / 2;
      const hz = (w.hero.z + (w.p2?.hero.z ?? w.hero.z)) / 2;
      const base = Math.atan2(c.z - hz, c.x - hx);
      for (let i = 0; i < n; i++) {
        const a = base + (i - (n - 1) / 2) * 0.55;
        const u = w.spawnAt(pool[i % pool.length], c.x + Math.cos(a) * 6.5, c.z + Math.sin(a) * 6.5, tier);
        w.wake(u);
        c.foes.push(u.id);
      }
      c.st = 'assalto';
      c.alone = 0;
      w.events.push({ k: 'carovana', what: 'assalto', x: c.x, z: c.z, to: c.to });
    }
    c.amb++;
    return;
  }
  if (c.s >= leg.len) {
    // arrivati alla sosta: chi l'ha scortata ed è qui viene pagato (ognuno per sé)
    for (const k of [0, 1] as const) {
      const bit = k ? 2 : 1;
      if (c.guard & bit && near(k, 14)) w.events.push({ k: 'carovana', what: 'paga', x: c.x, z: c.z, to: c.to, coins: caravanPay(c.to, c.hp, c.amb), hp: c.hp, p2: k === 1 || undefined });
    }
    c.st = 'sosta';
    c.wait = CAR_STOP;
    c.leg = (c.leg + 1) % r.legs.length;
    c.guard = 0;
  }
}

/** Lo stato da mandare all'amico (solo quello che si disegna). */
export function carView(c: CarState | CarView | null): CarView | undefined {
  if (!c) return undefined;
  return { x: +c.x.toFixed(2), z: +c.z.toFixed(2), face: +c.face.toFixed(2), hp: +c.hp.toFixed(2), st: c.st, moved: +c.moved.toFixed(1), to: c.to };
}
