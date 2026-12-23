// Orari degli abitanti di Pietranera: di giorno al lavoro (bottega, posto di guardia, angolo della
// piazza), la sera alla locanda, la notte a casa a dormire. Il becchino e il capitano sono nottambuli.
// Nei giorni di festa tutti si radunano in piazza.
// Tutto è una funzione del tempo di gioco: chi ospita e chi si unisce vedono gli stessi abitanti negli
// stessi posti senza mandarsi niente. Si cammina sulle caselle libere (percorso BFS) con le curve
// arrotondate, a passo d'uomo.
import { bfs, walkable } from './dungeon';
import { caselleGente, type House, type Npc, type OverworldData } from './overworld';
import { DAY_SECS, clockPhase, dayIndex, festaOfDay, seasonAt } from './calendar';

export type Activity = 'lavoro' | 'locanda' | 'casa' | 'festa' | 'passeggio' | 'assente';

/** Tipi di giornata. */
export type DayKind = 'normale' | 'gufo' | 'guardia' | 'bardo' | 'ospite' | 'bambino' | 'fisso' | 'festaiolo';

/** Orario di un tipo di giornata: [ora d'inizio, attività], in ordine (la prima parte da 0). */
type Plan = [number, Activity][];

const DAYS: Record<DayKind, { normal: Plan; festa: Plan }> = {
  normale: {
    normal: [[0, 'casa'], [6.5, 'lavoro'], [18.5, 'locanda'], [22.5, 'casa']],
    festa: [[0, 'casa'], [6.5, 'lavoro'], [12, 'festa'], [23.5, 'casa']],
  },
  // il becchino scava di notte e dorme di giorno
  gufo: {
    normal: [[0, 'lavoro'], [9, 'casa'], [16, 'locanda'], [19, 'lavoro']],
    festa: [[0, 'lavoro'], [9, 'casa'], [13, 'festa'], [23.5, 'lavoro']],
  },
  // il capitano fa la ronda anche di notte: passa solo un'oretta alla locanda
  guardia: {
    normal: [[0, 'lavoro'], [20, 'locanda'], [23, 'lavoro']],
    festa: [[0, 'lavoro'], [14, 'festa'], [23.5, 'lavoro']],
  },
  // il bardo suona alla locanda fino a tardi
  bardo: {
    normal: [[0, 'locanda'], [1, 'casa'], [9.5, 'lavoro'], [17, 'locanda']],
    festa: [[0, 'locanda'], [1, 'casa'], [9.5, 'festa'], [23.8, 'locanda']],
  },
  // Cecilia è di passaggio: dorme alla locanda e la sera chiacchiera accanto al camino
  ospite: {
    normal: [[0, 'locanda'], [7, 'lavoro'], [19, 'locanda']],
    festa: [[0, 'locanda'], [7, 'lavoro'], [11, 'festa'], [23.5, 'locanda']],
  },
  // i bambini vanno a letto presto
  bambino: {
    normal: [[0, 'casa'], [7.5, 'lavoro'], [18, 'locanda'], [20.5, 'casa']],
    festa: [[0, 'casa'], [7.5, 'lavoro'], [9.5, 'festa'], [22, 'casa']],
  },
  fisso: { normal: [[0, 'lavoro']], festa: [[0, 'lavoro']] },
  // la festaiola arriva solo nei giorni di festa
  festaiolo: { normal: [[0, 'assente']], festa: [[0, 'assente'], [7, 'festa']] },
};

/** Chi fa una giornata diversa dagli altri. */
const KIND_OF: Record<string, DayKind> = {
  becchino: 'gufo',
  capitano: 'guardia',
  bardo: 'bardo',
  cecilia: 'ospite',
  tito: 'bambino',
  // la locanda non chiude mai; vedetta e guardiano non lasciano il posto
  fabio: 'fisso',
  antonella: 'fisso',
  vedetta: 'fisso',
  // le bestie mangiano a ogni ora: Ulderico non lascia la stalla
  stalliere: 'fisso',
  guardiano: 'fisso',
  nerina: 'fisso',
};

/** Dove sta Gelsomina col suo banco, dal centro della piazza (in caselle). */
export const BANCO = { x: 3, y: 6 };
/** Id della venditrice che arriva in piazza nei giorni di festa. */
export const FESTAIOLO = 'festaiolo';

/** Quanto lontano dalla piazza vive ancora "in paese" un abitante (in caselle). */
const VILLAGE_R = 48;
/** Passo: caselle al secondo. */
export const WALK_SPEED = 1.5;

export interface Spot {
  x: number;
  y: number;
  face: number;
  /** seduto su una sedia della locanda */
  sit?: boolean;
}

export interface NpcPlan {
  id: string;
  kind: DayKind;
  /** ritardo personale sugli orari (ore): non si muovono tutti nello stesso istante */
  shift: number;
  work: Spot;
  inn: Spot;
  home: Spot;
  square: Spot;
}

export interface NpcPlace {
  id: string;
  /** posizione nel mondo (centro della casella = intero + 0,5) */
  x: number;
  z: number;
  face: number;
  moving: boolean;
  /** dorme in casa: non si vede, ma si può bussare alla porta */
  asleep: boolean;
  /** non c'è proprio (la festaiola fuori dai giorni di festa) */
  away: boolean;
  sit: boolean;
  act: Activity;
}

/**
 * La sera non vanno tutti alla locanda, se no non ci si entra: ogni sera ci va circa un quarto
 * degli abitanti (sempre gli stessi nella stessa sera, diversi da una sera all'altra). Degli altri,
 * qualcuno fa due passi in piazza e il resto se ne sta a casa.
 */
export const INN_SHARE = 0.25;
const STROLL_SHARE = 0.3;
/** d'inverno ci si scalda alla locanda, d'estate si sta in piazza fino a tardi */
const SERATE = { primavera: [INN_SHARE, STROLL_SHARE], estate: [0.2, 0.65], autunno: [INN_SHARE, STROLL_SHARE], inverno: [0.36, 0.06] } as const;
/** Numero 0-1 ben mescolato da un abitante, un giorno e un sale (finalizzatore di murmur3). */
function roll(id: string, day: number, salt: number): number {
  let h = (Math.floor(hashId(id) * 4294967296) ^ Math.imul(day + 1, 0x9e3779b1) ^ Math.imul(salt, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function eveningOf(id: string, day: number): Activity {
  const [inn, stroll] = SERATE[seasonAt(day * DAY_SECS)];
  if (roll(id, day, 1) < inn) return 'locanda';
  return roll(id, day, 2) < stroll ? 'passeggio' : 'casa';
}
/** Il programma di una giornata per un abitante: la sera si sceglie fra locanda, piazza e casa. */
function planOf(id: string, kind: DayKind, festa: boolean, day: number): Plan {
  const plan = festa ? DAYS[kind].festa : DAYS[kind].normal;
  if (festa || (kind !== 'normale' && kind !== 'bambino')) return plan;
  const eve = eveningOf(id, day);
  return eve === 'locanda' ? plan : plan.map(([h, a]) => [h, a === 'locanda' ? eve : a] as [number, Activity]);
}

/** Ora del giorno (0-24) di un'attività. */
export function activityAt(kind: DayKind, festa: boolean, hour: number): Activity {
  const plan = festa ? DAYS[kind].festa : DAYS[kind].normal;
  let a = plan[0][1];
  for (const [h, act] of plan) if (hour >= h) a = act;
  return a;
}

function hashId(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
}

/** Casella libera più vicina (a cerchi), dentro un raggio. */
function freeNear(d: OverworldData, x: number, y: number, r = 6, taken?: Set<number>): { x: number; y: number } | null {
  for (let k = 0; k <= r; k++)
    for (let dy = -k; dy <= k; dy++)
      for (let dx = -k; dx <= k; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== k) continue;
        const xx = x + dx;
        const yy = y + dy;
        if (!walkable(d, xx, yy) || taken?.has(yy * d.w + xx)) continue;
        return { x: xx, y: yy };
      }
  return null;
}

const inHouse = (h: House, x: number, y: number) => x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h;

/**
 * Prepara gli orari: dove lavora ognuno (il suo posto di sempre), la sua casa (fra le case chiuse
 * del villaggio, la più vicina al lavoro, due per casa), il suo posto alla locanda e in piazza.
 * `npcs` sono le posizioni di sempre, prese PRIMA di spostare chiunque.
 */
export function buildPlans(d: OverworldData, npcs: Npc[], center: { x: number; y: number }): Record<string, NpcPlan> {
  const plans: Record<string, NpcPlan> = {};
  const inn = d.houses.find((h) => h.shop === 'taverna' && h.open);
  const homes = d.houses.filter((h) => !h.open && !h.shop);
  const homeDoor = homes.map((h) => {
    const mx = h.x + Math.floor(h.w / 2);
    const door = h.door === 0 ? { x: mx, y: h.y + h.h } : h.door === 2 ? { x: mx, y: h.y - 1 } : h.door === 1 ? { x: h.x + h.w, y: h.y + Math.floor(h.h / 2) } : { x: h.x - 1, y: h.y + Math.floor(h.h / 2) };
    const t = freeNear(d, door.x, door.y, 3) ?? door;
    return { x: t.x, y: t.y, face: h.door === 0 ? Math.PI : h.door === 2 ? 0 : h.door === 1 ? -Math.PI / 2 : Math.PI / 2 };
  });
  const homeUse = homes.map(() => 0);
  const locals = npcs.filter((n) => Math.hypot(n.x - center.x, n.y - center.y) < VILLAGE_R || n.id === FESTAIOLO);
  // posti alla locanda: prima gli sgabelli e metà delle sedie (le altre restano libere per chi gioca),
  // poi in piedi fra i tavoli e vicino al camino
  const innSpots: Spot[] = [];
  if (inn) {
    const taken = new Set<number>(npcs.filter((n) => inHouse(inn, n.x, n.y)).map((n) => n.y * d.w + n.x));
    const seats = (inn.furn ?? []).filter((f) => f.kind === 'sedia' || f.kind === 'sgabello');
    seats.forEach((f, i) => {
      if (f.kind === 'sedia' && i % 2) return;
      innSpots.push({ x: f.x, y: f.y, face: f.face ?? 0, sit: true });
      taken.add(f.y * d.w + f.x);
    });
    for (const f of seats) taken.add(f.y * d.w + f.x);
    const cx = inn.x + inn.w / 2;
    const cy = inn.y + inn.h / 2;
    const gap = inn.x + Math.floor(inn.w / 2) - 1;
    for (let k = 0; k < 400 && innSpots.length < 30; k++) {
      const x = inn.x + 1 + ((k * 7) % (inn.w - 2));
      const y = inn.y + 1 + ((k * 3 + Math.floor(k / (inn.w - 2))) % (inn.h - 2));
      if (!walkable(d, x, y) || taken.has(y * d.w + x)) continue;
      // il corridoio dalla porta resta libero
      if (x >= gap - 1 && x <= gap + 3 && y >= inn.y + inn.h - 3) continue;
      if (innSpots.some((s) => Math.hypot(s.x - x, s.y - y) < 1.9)) continue;
      innSpots.push({ x, y, face: Math.atan2(cx - x - 0.5, cy - y - 0.5) });
      taken.add(y * d.w + x);
    }
  }
  // posti in piazza per la festa: un cerchio intorno alla fontana
  const sqTaken = new Set<number>();
  const squareSpot = (i: number, n: number, r: number): Spot => {
    const a = (i / n) * Math.PI * 2 + 0.3;
    const p = freeNear(d, Math.round(center.x + Math.cos(a) * r), Math.round(center.y + Math.sin(a) * r), 4, sqTaken) ?? { x: center.x, y: center.y + r };
    sqTaken.add(p.y * d.w + p.x);
    return { x: p.x, y: p.y, face: Math.atan2(center.x - p.x, center.y - p.y) };
  };
  // la festaiola ha il suo banco a sud della fontana, lontano dalla pietra del viaggio; attorno al
  // bancone (vedi render/addobbi.ts) nessuno si mette in mezzo
  const vs = freeNear(d, center.x + BANCO.x, center.y + BANCO.y, 4) ?? { x: center.x, y: center.y + 4 };
  const vendorSpot: Spot = { x: vs.x, y: vs.y, face: 0 };
  for (let dy = -2; dy <= 4; dy++) for (let dx = -3; dx <= 3; dx++) sqTaken.add((vs.y + dy) * d.w + vs.x + dx);
  let innI = 0;
  let sqI = 0;
  const nLocal = locals.length;
  for (const n of locals) {
    const kind: DayKind = n.id === FESTAIOLO ? 'festaiolo' : KIND_OF[n.id] ?? 'normale';
    const work: Spot = n.id === FESTAIOLO ? vendorSpot : { x: n.x, y: n.y, face: n.face };
    let home: Spot = work;
    if (kind !== 'fisso' && kind !== 'festaiolo' && kind !== 'ospite' && homes.length) {
      let best = -1;
      let bd = Infinity;
      const cap = Math.max(2, Math.ceil(nLocal / homes.length));
      homes.forEach((h, i) => {
        if (homeUse[i] >= cap) return;
        const dd = Math.hypot(h.x + h.w / 2 - n.x, h.y + h.h / 2 - n.y);
        if (dd < bd) ((bd = dd), (best = i));
      });
      if (best >= 0) {
        homeUse[best]++;
        home = homeDoor[best];
      }
    }
    const inSp = kind === 'fisso' || kind === 'festaiolo' ? work : innSpots.length ? innSpots[innI++ % innSpots.length] : work;
    const square = kind === 'festaiolo' ? vendorSpot : kind === 'fisso' ? work : squareSpot(sqI++, Math.max(10, nLocal), 6 + (sqI % 2) * 1.5);
    plans[n.id] = { id: n.id, kind, shift: kind === 'fisso' ? 0 : (hashId(n.id) - 0.5) * 1.1, work, inn: inSp, home: kind === 'ospite' ? inSp : home, square };
  }
  return plans;
}

export function spotOf(p: NpcPlan, a: Activity): Spot {
  return a === 'lavoro' ? p.work : a === 'locanda' ? p.inn : a === 'casa' ? p.home : a === 'festa' || a === 'passeggio' ? p.square : p.work;
}

/** Un percorso a caselle, arrotondato, con le lunghezze progressive. */
export interface Path {
  pts: { x: number; y: number }[];
  len: number[];
  total: number;
}

/** Percorso a piedi da una casella all'altra (null se non si arriva). */
export function findPath(d: OverworldData, sx: number, sy: number, tx: number, ty: number, buf?: { dist: Int32Array; q: Int32Array }): Path | null {
  if (sx === tx && sy === ty) return null;
  let dist = bfs({ w: d.w, h: d.h, tiles: caselleGente(d) }, tx, ty, 260, buf);
  // chi parte o arriva proprio accanto alla fontana usa le caselle normali
  if (dist[sy * d.w + sx] < 0) dist = bfs(d, tx, ty, 260, buf);
  if (dist[sy * d.w + sx] < 0) return null;
  const cells: { x: number; y: number }[] = [{ x: sx + 0.5, y: sy + 0.5 }];
  let x = sx;
  let y = sy;
  let guard = 0;
  let dir = -1;
  while ((x !== tx || y !== ty) && guard++ < 2000) {
    const cur = dist[y * d.w + x];
    // si preferisce andare dritti (meno zig-zag)
    const opts: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let pick = -1;
    for (let k = 0; k < 4; k++) {
      const [dx, dy] = opts[k];
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= d.w || ny >= d.h) continue;
      if (dist[ny * d.w + nx] !== cur - 1) continue;
      if (pick < 0 || k === dir) pick = k;
    }
    if (pick < 0) return null;
    dir = pick;
    x += opts[pick][0];
    y += opts[pick][1];
    cells.push({ x: x + 0.5, y: y + 0.5 });
  }
  // angoli arrotondati (Chaikin): si cammina in curva, non a scatti di 90 gradi
  let pts = cells;
  for (let it = 0; it < 2 && pts.length > 2; it++) {
    const out = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      out.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 }, { x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
    }
    out.push(pts[pts.length - 1]);
    pts = out;
  }
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  return { pts, len, total: len[len.length - 1] };
}

/** Punto e direzione a una certa distanza lungo il percorso. */
export function along(p: Path, s: number): { x: number; y: number; face: number } {
  const t = Math.max(0, Math.min(p.total, s));
  let i = 1;
  while (i < p.len.length - 1 && p.len[i] < t) i++;
  const a = p.pts[i - 1];
  const b = p.pts[i];
  const seg = p.len[i] - p.len[i - 1] || 1;
  const k = (t - p.len[i - 1]) / seg;
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, face: Math.atan2(b.x - a.x, b.y - a.y) };
}

/**
 * Gli orari del villaggio: dato il tempo di gioco, dov'è ognuno e cosa fa.
 * I percorsi si calcolano una volta e si tengono da parte.
 */
export class VillageSchedule {
  plans: Record<string, NpcPlan>;
  private paths = new Map<string, Path | null>();
  private buf: { dist: Int32Array; q: Int32Array };

  constructor(
    private d: OverworldData,
    npcs: Npc[],
    center: { x: number; y: number },
    /** giorno → c'è festa? (di base il calendario) */
    private festaDay: (day: number) => boolean = (day) => !!festaOfDay(day),
  ) {
    this.plans = buildPlans(d, npcs, center);
    this.buf = { dist: new Int32Array(d.w * d.h), q: new Int32Array(d.w * d.h) };
  }

  /** Cosa fa un abitante (e da quando) a un momento assoluto `T` in giorni d'orologio. */
  private segment(p: NpcPlan, T: number): { act: Activity; prev: Activity; start: number } {
    const Ts = T - p.shift / 24;
    const day = Math.floor(Ts);
    const hour = (Ts - day) * 24;
    const plan = planOf(p.id, p.kind, this.festaDay(day), day);
    let idx = 0;
    for (let i = 0; i < plan.length; i++) if (hour >= plan[i][0]) idx = i;
    const act = plan[idx][1];
    // l'attività di prima: quella precedente oggi, o l'ultima di ieri
    let prev: Activity;
    let start = day + plan[idx][0] / 24 + p.shift / 24;
    if (idx > 0) prev = plan[idx - 1][1];
    else {
      const y = planOf(p.id, p.kind, this.festaDay(day - 1), day - 1);
      prev = y[y.length - 1][1];
      // la mezzanotte non è un cambio vero se si continua a fare la stessa cosa
      if (prev === act) {
        const yStart = day - 1 + y[y.length - 1][0] / 24 + p.shift / 24;
        const yPrev = y.length > 1 ? y[y.length - 2][1] : act;
        return { act, prev: yPrev, start: yStart };
      }
    }
    return { act, prev, start };
  }

  private pathFor(a: Spot, b: Spot): Path | null {
    const key = `${a.x},${a.y}>${b.x},${b.y}`;
    if (!this.paths.has(key)) this.paths.set(key, findPath(this.d, a.x, a.y, b.x, b.y, this.buf));
    return this.paths.get(key)!;
  }

  /** Dov'è un abitante adesso. */
  placeOf(id: string, tempo: number): NpcPlace | null {
    const p = this.plans[id];
    if (!p) return null;
    const T = dayIndex(tempo) + clockPhase(tempo);
    const { act, prev, start } = this.segment(p, T);
    const to = spotOf(p, act);
    const base = { id, act, moving: false, asleep: false, away: act === 'assente', sit: false };
    if (act === 'assente') return { ...base, x: -99, z: -99, face: 0 };
    const from = spotOf(p, prev);
    const done = (): NpcPlace => ({ ...base, x: to.x + 0.5, z: to.y + 0.5, face: to.face, asleep: act === 'casa' && p.home !== p.work && p.home !== p.inn, sit: !!to.sit });
    if (prev === 'assente' || (from.x === to.x && from.y === to.y)) return done();
    const path = this.pathFor(from, to);
    if (!path) return done();
    // i secondi veri da quando è partito (l'orologio della stagione si allunga un po', ma va bene così)
    const walked = Math.max(0, (T - start) * DAY_SECS) * WALK_SPEED;
    if (walked >= path.total) return done();
    const pt = along(path, walked);
    return { ...base, x: pt.x, z: pt.y, face: pt.face, moving: true };
  }

  /** Tutti gli abitanti con un orario. */
  places(tempo: number): NpcPlace[] {
    const out: NpcPlace[] = [];
    for (const id of Object.keys(this.plans)) {
      const pl = this.placeOf(id, tempo);
      if (pl) out.push(pl);
    }
    return out;
  }

  /** Il negoziante è al suo posto di lavoro (la bottega è aperta). */
  atWork(id: string, tempo: number): boolean {
    const p = this.plans[id];
    if (!p) return true;
    const pl = this.placeOf(id, tempo);
    return !!pl && pl.act === 'lavoro' && !pl.moving;
  }
}
