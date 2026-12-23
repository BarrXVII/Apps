// Il Mare delle Nebbie: l'acqua a est delle Terre di Pietranera, con il pontile di Nerina, le secche
// e le isole. La terraferma resta quella di sempre: `conMare` la prende già fatta, ci apre un varco
// nella scogliera della palude (sentiero, spiaggia e pontile) e le aggiunge il mare a destra. Le
// coordinate della terra non cambiano, e quello che si calcola a parte dalla mappa (tesori, vene,
// giro di Barrù, strade della carovana) continua a guardare `mare.terra`, la mappa di prima.
//
// Il profilo delle coste è un campo di distanze (`riva`): positivo sulla terra, negativo nell'acqua,
// in caselle. Lo usano la barca (urti), il disegno (fondale, trasparenza, schiuma) e la mappa.
// Solo dati e regole, niente grafica.
import { Rng } from './rng';
import { FLOOR, WALL } from './dungeon';
import { G, O, REGION_IDS, type OverworldData } from './overworld';

// misure della terraferma (OW_W e OW_H): scritte qui perché overworld.ts importa questo file
const OW_W = 421;
const OW_H = 452;
/** larghezza della mappa col mare */
export const MARE_W = 576;
/** dove finisce la terraferma */
export const RIVA_X = OW_W;
/** quota media dell'acqua: la terra sta a 0 */
export const ACQUA_Y = -0.2;

export type IsolaId = 'faro' | 'galeone' | 'atollo' | 'senzanome';

export interface Isola {
  id: IsolaId;
  name: string;
  /** centro */
  x: number;
  y: number;
  /** raggio che la contiene tutta */
  r: number;
  tier: number;
  /** da che parte si approda (angolo, 0 = est, PI/2 = sud) */
  lato: number;
  /** dove si ormeggia: la barca e la casella di terra col palo della campana */
  ormeggio: { bx: number; bz: number; x: number; y: number; face: number };
}

export interface Molo {
  /** caselle del pontile (estremi compresi) */
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  /** dove sta la barca, accanto al pontile */
  bx: number;
  bz: number;
  face: number;
  /** capanno di Nerina (caselle piene) */
  capanno: { x: number; y: number; w: number; h: number };
  nerina: { x: number; y: number };
}

export interface Scoglio {
  x: number;
  z: number;
  r: number;
}

/** Posti delle isole con cui si fa qualcosa (casella accanto a cui ci si mette). */
export interface Posto {
  id: string;
  isola: IsolaId;
  x: number;
  z: number;
}

export interface Mare {
  /** la mappa di prima, identica */
  terra: OverworldData;
  /** la terraferma col varco nella scogliera (per dipingere il terreno) */
  costa: OverworldData;
  isole: Isola[];
  molo: Molo;
  scogli: Scoglio[];
  posti: Posto[];
  palme: { x: number; z: number; h: number; k: number }[];
  /** profilo delle coste agli angoli delle caselle, da x = X0 */
  riva: Float32Array;
}

const X0 = RIVA_X - 5;
const RW = MARE_W - X0 + 1;
const RH = OW_H + 1;

function rumore(seed: number) {
  const hash = (x: number, y: number) => {
    let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 2246822519)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const sm = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const x0 = Math.floor(x), y0 = Math.floor(y);
    const fx = sm(x - x0), fy = sm(y - y0);
    const a = hash(x0, y0), b = hash(x0 + 1, y0), c = hash(x0, y0 + 1), d = hash(x0 + 1, y0 + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}
const n1 = rumore(0x3a7e);

/** unione morbida di due coste (le punte vicine si raccordano invece di fare uno spigolo) */
const unione = (a: number, b: number, k = 2) => {
  const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (a - b)) / k));
  return b + (a - b) * h + k * h * (1 - h);
};

export const MOLO_Y = 270;

/** la sabbia della cala che sale sulla terraferma: positivo dove c'è */
export function spiaggia(x: number, z: number): number {
  return ((x - (RIVA_X - 5)) * 1.1 + 3 - Math.abs(z - MOLO_Y - 0.5) * 0.55) * 0.5 + (n1(x / 2, z / 2) - 0.5);
}

/** la costa della terraferma: scogli irregolari e, davanti al pontile, una cala di sabbia */
function costaS(x: number, z: number): number {
  const cala = Math.exp(-(((z - MOLO_Y) / 9) ** 2));
  const c = RIVA_X + 2.4 + (n1(z / 7, 3) * 0.7 + n1(z / 2.6, 9) * 0.3) * 4.6;
  const s = c * (1 - cala) + (RIVA_X + 3.1 + n1(z / 3, 5) * 0.8) * cala - x;
  return s;
}

type Forma = (dx: number, dy: number) => number;
const mosso = (dx: number, dy: number, seed: number, k: number) => (n1(dx / 4.2 + seed * 13, dy / 4.2 - seed * 7) - 0.5) * k + (n1(dx / 1.7 + seed * 5, dy / 1.7) - 0.5) * k * 0.35;
const FORME: Record<IsolaId, Forma> = {
  // un promontorio alto con una lingua di sabbia a ovest
  faro: (dx, dy) => unione(9.6 - Math.hypot(dx * 0.96, dy * 1.08), 4 - Math.hypot((dx + 9.5) * 0.7, (dy - 4.5) * 1.1), 3) + mosso(dx, dy, 1, 3.2),
  // una mezzaluna di sabbia: il galeone è incagliato nella curva
  galeone: (dx, dy) => Math.min(13.4 - Math.hypot(dx * 0.9, dy), Math.hypot(dx * 0.82, dy + 9.5) - 8.8) + mosso(dx, dy, 2, 2.4),
  // un anello con il varco a sud-ovest e lo scoglio del santuario in mezzo alla laguna
  atollo: (dx, dy) => {
    const r = Math.hypot(dx, dy * 1.05);
    const a = Math.atan2(dy, dx);
    let g = Math.abs(a - 2.35);
    g = Math.min(g, Math.PI * 2 - g);
    const anello = Math.min(3.1 - Math.abs(r - 12), (g - 0.3) * 11);
    return unione(anello + mosso(dx, dy, 3, 1.6), 3.7 - Math.hypot(dx, dy) + mosso(dx, dy, 4, 0.7), 0.6);
  },
  // l'isola che nessuna carta segna: larga, con due insenature
  senzanome: (dx, dy) => unione(10.4 - Math.hypot(dx, dy * 1.12), 5.4 - Math.hypot(dx - 7, dy + 6.5), 3) + mosso(dx, dy, 6, 3.8),
};

/** solo i dati fissi: l'ormeggio si calcola dalla forma */
const ISOLE: Omit<Isola, 'ormeggio'>[] = [
  { id: 'faro', name: 'Scoglio del Faro', x: 463, y: 243, r: 15, tier: 5, lato: 2.75 },
  { id: 'galeone', name: 'Secca del Galeone', x: 507, y: 326, r: 16, tier: 7, lato: 3.0 },
  { id: 'atollo', name: 'Atollo delle Conche', x: 538, y: 226, r: 17, tier: 9, lato: 1.2 },
  { id: 'senzanome', name: 'Isola Senza Nome', x: 545, y: 345, r: 17, tier: 11, lato: 3.4 },
];
export const ISOLA_NAME: Record<IsolaId, string> = Object.fromEntries(ISOLE.map((i) => [i.id, i.name])) as Record<IsolaId, string>;
export const ISOLA_IDS = ISOLE.map((i) => i.id);

function formaS(x: number, z: number): number {
  let s = costaS(x, z);
  for (const i of ISOLE) {
    const dx = x - i.x, dy = z - i.y;
    if (dx * dx + dy * dy > 34 * 34) continue;
    s = Math.max(s, FORME[i.id](dx, dy));
  }
  return s;
}

/** quanto si è dentro la terra (positivo) o al largo (negativo), in caselle */
export function rivaAt(m: Mare, x: number, z: number): number {
  const fx = Math.max(0, Math.min(RW - 1.001, x - X0));
  const fz = Math.max(0, Math.min(RH - 1.001, z));
  if (x < X0) return 5;
  const ix = Math.floor(fx), iz = Math.floor(fz);
  const tx = fx - ix, tz = fz - iz;
  const i = iz * RW + ix;
  const R = m.riva;
  return (R[i] * (1 - tx) + R[i + 1] * tx) * (1 - tz) + (R[i + RW] * (1 - tx) + R[i + RW + 1] * tx) * tz;
}

/** quota del terreno: 0 sulla terra, poi la spiaggia scende sott'acqua e il fondale sprofonda */
export function quotaFondo(s: number): number {
  if (s >= 0.45) return 0;
  const d = 0.45 - s;
  return -2.6 * (1 - Math.exp(-d / 5)) - 0.12 * Math.min(1, d);
}

// ───────────────────────── onde ─────────────────────────

/** Le onde del mare: [direzione x, direzione z, frequenza, velocità, altezza]. Le stesse nello shader. */
export const ONDE: [number, number, number, number, number][] = [
  [0.82, 0.57, 0.42, 0.95, 0.105],
  [-0.38, 0.92, 0.66, 1.25, 0.07],
  [0.96, -0.28, 1.15, 1.8, 0.034],
  [0.3, 0.95, 1.9, 2.5, 0.016],
];
/** quanto sono alte le onde: piatte a riva, piene al largo */
export const forzaOnde = (s: number) => {
  const k = Math.max(0, Math.min(1, (-s - 0.2) / 7));
  return 0.22 + 0.78 * k * k * (3 - 2 * k);
};
/** altezza dell'acqua in un punto (senza la quota media) */
export function onda(x: number, z: number, t: number, forza: number): number {
  let y = 0;
  for (const [dx, dz, f, v, a] of ONDE) y += Math.sin((x * dx + z * dz) * f + t * v) * a;
  return y * forza;
}

// ───────────────────────── confini ─────────────────────────

/** Fin dove si naviga: oltre 1 la nebbia rimanda indietro. */
export function largo(x: number, z: number): number {
  return ((x - 496) / 75) ** 4 + ((z - 283) / 110) ** 4;
}
/** il banco di nebbia che nasconde l'Isola Senza Nome finché il faro è spento */
export const BANCO = { x: 545, z: 345, r: 25 };

// ───────────────────────── costruzione ─────────────────────────

const copia = (d: OverworldData): OverworldData => ({ ...d, tiles: d.tiles.slice(), ground: d.ground.slice(), obj: d.obj.slice(), region: d.region.slice() });

/** La mappa intera: terraferma, costa, mare e isole. */
export function conMare(terra: OverworldData): OverworldData {
  // 1. il varco nella scogliera: un sentiero che si stacca dalla pista della palude, la spiaggia
  const costa = copia(terra);
  {
    const at = (x: number, y: number) => y * costa.w + x;
    const busy = [...costa.props, ...costa.npcs, ...costa.chests, ...costa.items, ...costa.buildings.map((b) => b.door)];
    // parte dalla casella di pista più vicina alla riga del pontile
    let sx = 404, sy = MOLO_Y;
    let bd = 1e9;
    for (let y = MOLO_Y - 8; y <= MOLO_Y + 8; y++)
      for (let x = 398; x < 410; x++) {
        const dd = Math.abs(y - MOLO_Y) * 1.4 + (410 - x) * 0.2;
        if (costa.ground[at(x, y)] === G.SENTIERO && dd < bd) ((bd = dd), (sx = x), (sy = y));
      }
    const libera = (x: number, y: number, g: number) => {
      const i = at(x, y);
      if (costa.ground[i] === G.SENTIERO && g !== G.SENTIERO) return;
      costa.ground[i] = g;
      costa.obj[i] = O.NULLA;
      costa.tiles[i] = FLOOR;
    };
    for (let x = sx; x < RIVA_X; x++) {
      const t = (x - sx) / (RIVA_X - 1 - sx);
      const yy = sy + (MOLO_Y + 0.5 - sy) * t * t * (3 - 2 * t) + Math.sin(x * 0.55) * 0.5 * Math.sin(Math.PI * t);
      for (let y = Math.floor(yy) - 1; y <= Math.floor(yy) + 2; y++) {
        const inPath = Math.abs(y + 0.5 - yy) < 1.05;
        if (busy.some((b) => b.x === x && b.y === y)) continue;
        if (inPath && x < RIVA_X - 5) libera(x, y, G.SENTIERO);
        else if (costa.obj[at(x, y)] && costa.obj[at(x, y)] < O.DECOR) libera(x, y, costa.ground[at(x, y)]);
      }
    }
    // (il suolo sotto resta quello di prima: la sabbia la stende render/mare.ts con `spiaggia`)
    for (let y = MOLO_Y - 9; y <= MOLO_Y + 9; y++) for (let x = RIVA_X - 8; x < RIVA_X; x++) if (spiaggia(x + 0.5, y + 0.5) > 0) libera(x, y, costa.ground[at(x, y)]);
  }

  // 2. la mappa larga
  const W = MARE_W, H = OW_H;
  const allarga = (a: Uint8Array, v: number) => {
    const b = new Uint8Array(W * H).fill(v);
    for (let y = 0; y < H; y++) b.set(a.subarray(y * OW_W, (y + 1) * OW_W), y * W);
    return b;
  };
  const mareR = REGION_IDS.indexOf('mare');
  const d: OverworldData = {
    ...costa,
    w: W,
    tiles: allarga(costa.tiles, WALL),
    ground: allarga(costa.ground, G.MARE),
    obj: allarga(costa.obj, O.NULLA),
    region: allarga(costa.region, mareR),
    props: [...costa.props],
    npcs: [...costa.npcs],
    camps: [...costa.camps],
    lamps: [...costa.lamps],
  };
  const riva = new Float32Array(RW * RH);
  for (let z = 0; z < RH; z++) for (let x = 0; x < RW; x++) riva[z * RW + x] = formaS(x + X0, z);
  const mare: Mare = { terra, costa, isole: [], molo: null as unknown as Molo, scogli: [], posti: [], palme: [], riva };
  d.mare = mare;
  const at = (x: number, y: number) => y * W + x;
  const rng = new Rng(0x15_014e);

  // 3. terra e sabbia
  for (let y = 0; y < H; y++)
    for (let x = RIVA_X; x < W; x++) {
      const s = rivaAt(mare, x + 0.5, y + 0.5);
      if (s <= 0.5) continue;
      const i = at(x, y);
      if (x < RIVA_X + 12 && !ISOLE.some((q) => Math.hypot(q.x - x, q.y - y) < q.r + 4)) {
        // la costa della terraferma: scogliera, tranne la cala del pontile
        const cala = Math.abs(y - MOLO_Y) <= 7;
        d.ground[i] = Math.abs(y - MOLO_Y) <= 12 ? G.SABBIA : G.PIETRA;
        if (cala) d.tiles[i] = FLOOR;
        else if (rng.chance(0.42)) d.obj[i] = O.ROCCIA;
        continue;
      }
      d.ground[i] = s < 2.4 + (n1(x / 3, y / 3) - 0.5) * 1.6 ? G.SABBIA : G.ERBA;
      d.tiles[i] = FLOOR;
    }

  // 4. il pontile di Nerina: due caselle di larghezza, con la barca ormeggiata a sud
  const molo: Molo = {
    x0: RIVA_X,
    x1: RIVA_X + 10,
    y0: MOLO_Y,
    y1: MOLO_Y + 1,
    bx: RIVA_X + 8.6,
    bz: MOLO_Y + 3.15,
    face: Math.PI / 2,
    capanno: { x: RIVA_X - 11, y: MOLO_Y - 6, w: 4, h: 3 },
    nerina: { x: RIVA_X - 4, y: MOLO_Y - 2 },
  };
  mare.molo = molo;
  for (let y = molo.y0; y <= molo.y1; y++) for (let x = molo.x0; x <= molo.x1; x++) d.tiles[at(x, y)] = FLOOR;
  const c = molo.capanno;
  for (let y = c.y - 1; y <= c.y + c.h; y++)
    for (let x = c.x - 1; x <= c.x + c.w; x++) {
      const i = at(x, y);
      d.obj[i] = O.NULLA;
      d.tiles[i] = FLOOR;
      costa.obj[y * costa.w + x] = O.NULLA;
      if (x >= c.x && x < c.x + c.w && y >= c.y && y < c.y + c.h) {
        d.obj[i] = O.EDIFICIO;
        d.tiles[i] = WALL;
      }
    }
  d.npcs.push({ id: 'nerina', x: molo.nerina.x, y: molo.nerina.y, face: 0 });

  // 5. scogli affioranti fra le isole: si vedono dalla schiuma, vanno aggirati
  const lontano = (x: number, z: number, r: number) => rivaAt(mare, x, z) < -r;
  for (let k = 0, t = 0; k < 24 && t < 900; t++) {
    const x = rng.range(436, 566), z = rng.range(186, 384), r = rng.range(0.55, 1.35);
    if (largo(x, z) > 0.8 || !lontano(x, z, 5) || Math.hypot(x - molo.bx, z - molo.bz) < 13) continue;
    if (mare.scogli.some((q) => Math.hypot(q.x - x, q.z - z) < 9)) continue;
    mare.scogli.push({ x, z, r });
    k++;
  }

  // 6. gli ormeggi: si va dal centro verso il lato d'approdo finché l'acqua è abbastanza alta
  for (const q of ISOLE) {
    const ux = Math.cos(q.lato), uz = Math.sin(q.lato);
    let dd = q.id === 'atollo' ? 9.5 : 3;
    while (rivaAt(mare, q.x + ux * dd, q.y + uz * dd) > -1.3 && dd < 26) dd += 0.1;
    const bx = q.x + ux * dd, bz = q.y + uz * dd;
    let best = { x: 0, y: 0 }, bd = 1e9;
    for (let y = Math.floor(bz) - 4; y <= bz + 4; y++)
      for (let x = Math.floor(bx) - 4; x <= bx + 4; x++) {
        if (d.tiles[at(x, y)] !== FLOOR || rivaAt(mare, x + 0.5, y + 0.5) < 0.55) continue;
        const e = Math.hypot(x + 0.5 - bx, y + 0.5 - bz);
        if (e < bd) ((bd = e), (best = { x, y }));
      }
    mare.isole.push({ ...q, ormeggio: { bx, bz, x: best.x, y: best.y, face: Math.atan2(uz, -ux) } });
  }

  // 7. ogni isola col suo carattere
  arreda(d, mare, rng);
  return d;
}

/** mette mostri, bauli, piante e posti notevoli sulle isole */
function arreda(d: OverworldData, m: Mare, rng: Rng) {
  const W = d.w;
  const at = (x: number, y: number) => y * W + x;
  const I = (id: IsolaId) => m.isole.find((i) => i.id === id)!;
  const taken: { x: number; y: number; r: number }[] = m.isole.map((i) => ({ x: i.ormeggio.x, y: i.ormeggio.y, r: 2.2 }));
  const pieno = (x: number, y: number, o: number) => {
    d.obj[at(x, y)] = o;
    d.tiles[at(x, y)] = WALL;
  };
  const posto = (id: string, isola: IsolaId, x: number, z: number, r = 2.2) => {
    m.posti.push({ id, isola, x, z });
    taken.push({ x, y: z, r });
  };
  const campo = (isola: IsolaId, x: number, y: number, enemies: string[], elite = false) => {
    d.camps.push({ id: d.camps.length, x, y, region: 'mare', enemies, tier: I(isola).tier, elite });
    taken.push({ x, y, r: 1.6 });
  };
  const baule = (isola: IsolaId, k: string, x: number, y: number, name: string, rich = false) => {
    d.props.push({ x, y, kind: 'scrigno', key: `isola:${isola}:${k}`, tier: I(isola).tier, name, rich });
    taken.push({ x, y, r: 1.6 });
  };
  const suolo = (x: number, y: number) => d.tiles[at(x, y)] === FLOOR && d.ground[at(x, y)] !== G.MARE;

  // ── Scoglio del Faro: il faro spento in cima, la casa del guardiano, la spiaggetta a ovest ──
  {
    const q = I('faro');
    const fx = q.x + 1, fy = q.y - 4;
    for (let y = fy - 1; y <= fy + 1; y++) for (let x = fx - 1; x <= fx + 1; x++) pieno(x, y, O.EDIFICIO);
    posto('faro', 'faro', fx + 0.5, fy + 2.5, 3.2);
    taken.push({ x: fx, y: fy, r: 3 });
    for (let y = q.y - 1; y <= q.y + 1; y++) for (let x = q.x - 7; x <= q.x - 4; x++) pieno(x, y, O.EDIFICIO);
    posto('diario-teodoro', 'faro', q.x - 5 + 0.5, q.y + 2.6, 2.4);
    taken.push({ x: q.x - 5, y: q.y, r: 3.4 });
    campo('faro', q.x + 5, q.y + 1, ['granchio', 'granchio']);
    campo('faro', q.x - 1, q.y + 6, ['granchio', 'annegato', 'granchio']);
    baule('faro', 'a', q.x + 6, q.y - 4, 'Cassa del guardiano');
    baule('faro', 'b', q.x - 8, q.y - 3, 'Cassa portata dal mare');
    for (const [x, y] of [[4, -6], [5, -6], [-1, -7], [6, -2], [7, -2], [-3, -6]]) if (suolo(q.x + x, q.y + y)) pieno(q.x + x, q.y + y, O.RUPE);
  }
  // ── Secca del Galeone: il relitto spezzato nella curva della mezzaluna, il suo equipaggio di ossa ──
  {
    const q = I('galeone');
    for (let y = q.y + 3; y <= q.y + 6; y++) for (let x = q.x - 8; x <= q.x - 1; x++) pieno(x, y, O.EDIFICIO);
    for (let y = q.y + 2; y <= q.y + 6; y++) for (let x = q.x + 3; x <= q.x + 7; x++) pieno(x, y, O.EDIFICIO);
    taken.push({ x: q.x - 4, y: q.y + 4, r: 5.4 }, { x: q.x + 5, y: q.y + 4, r: 4 });
    posto('cabina', 'galeone', q.x + 5.5, q.y + 7.7, 2.2);
    campo('galeone', q.x + 1, q.y + 8, ['scheletro', 'scheletro', 'arciere'], true);
    campo('galeone', q.x - 10, q.y - 1, ['scheletro', 'annegato', 'arciere']);
    campo('galeone', q.x + 10, q.y - 2, ['granchio', 'granchio', 'annegato']);
    baule('galeone', 'a', q.x - 12, q.y - 5, 'Baule del nostromo');
    baule('galeone', 'b', q.x + 11, q.y + 3, 'Forziere della ciurma', true);
  }
  // ── Atollo delle Conche: tre grandi conchiglie sull'anello, il santuario nella laguna ──
  {
    const q = I('atollo');
    const giro = (a: number, r = 12) => ({ x: Math.round(q.x + Math.cos(a) * r), y: Math.round(q.y + (Math.sin(a) * r) / 1.05) });
    for (const [id, a] of [['conca-madre', -0.5], ['conca-bimbo', -2.2], ['conca-gigante', 1.0]] as const) {
      const p = giro(a);
      pieno(p.x, p.y, O.MENHIR_MARE);
      posto(id, 'atollo', p.x + 0.5, p.y + 1.6, 2.4);
    }
    pieno(q.x, q.y - 1, O.MENHIR_MARE);
    posto('santuario-maree', 'atollo', q.x + 0.5, q.y + 0.7, 3);
    const c1 = giro(0.25), c2 = giro(-1.35), c3 = giro(-2.85);
    campo('atollo', c1.x, c1.y, ['granchio', 'granchio', 'rospo']);
    campo('atollo', c2.x, c2.y, ['granchio', 'granchio', 'granchio'], true);
    campo('atollo', c3.x, c3.y, ['annegato', 'granchio']);
    const b1 = giro(-0.95, 12.6), b2 = giro(3.05, 12);
    baule('atollo', 'a', b1.x, b1.y, 'Ostrica gigante', true);
    baule('atollo', 'b', b2.x, b2.y, 'Cassa portata dal mare');
  }
  // ── Isola Senza Nome: muschio che brilla, le pietre del cerchio, la tomba del guardiano ──
  {
    const q = I('senzanome');
    for (let y = q.y - q.r; y <= q.y + q.r; y++)
      for (let x = q.x - q.r; x <= q.x + q.r; x++) if (d.ground[at(x, y)] === G.ERBA) d.ground[at(x, y)] = G.MUSCHIO;
    posto('tomba', 'senzanome', q.x + 0.5, q.y - 0.3, 3.4);
    pieno(q.x, q.y - 2, O.MENHIR_MARE);
    for (let k = 0; k < 7; k++) {
      const a = 0.45 + (k / 7) * Math.PI * 2;
      const x = Math.round(q.x + Math.cos(a) * 4.6), y = Math.round(q.y - 1 + Math.sin(a) * 4.2);
      if (suolo(x, y)) pieno(x, y, O.MENHIR_MARE);
      taken.push({ x, y, r: 1.2 });
    }
    campo('senzanome', q.x - 6, q.y - 1, ['fantasma', 'fantasma', 'granchio']);
    campo('senzanome', q.x + 7, q.y + 2, ['granchio', 'granchio', 'granchio'], true);
    campo('senzanome', q.x + 6, q.y - 8, ['fantasma', 'spirito-gelo', 'fantasma']);
    baule('senzanome', 'a', q.x + 9, q.y - 7, 'Forziere senza nome', true);
    baule('senzanome', 'b', q.x - 4, q.y + 7, 'Forziere senza nome');
  }

  // ── vegetazione: solo dove resta spazio per passare ──
  const libero = (x: number, y: number, r: number) => {
    if (!suolo(x, y) || d.obj[at(x, y)]) return false;
    return !taken.some((t) => Math.hypot(t.x - x, t.y - y) < t.r + r);
  };
  for (const q of m.isole)
    for (let y = q.y - q.r; y <= q.y + q.r; y++)
      for (let x = q.x - q.r; x <= q.x + q.r; x++) {
        const roll = rng.next();
        if (!libero(x, y, 0.4)) continue;
        const s = rivaAt(m, x + 0.5, y + 0.5);
        const g = d.ground[at(x, y)];
        const attorno = (r: number) => {
          for (let oy = -r; oy <= r; oy++) for (let ox = -r; ox <= r; ox++) if ((ox || oy) && (d.tiles[at(x + ox, y + oy)] !== FLOOR || m.palme.some((p) => Math.floor(p.x) === x + ox && Math.floor(p.z) === y + oy))) return true;
          return false;
        };
        if (q.id === 'senzanome') {
          if (g === G.MUSCHIO && roll < 0.1 && !attorno(1)) pieno(x, y, O.FUNGO_GIGANTE);
          else if (g === G.MUSCHIO && roll < 0.36) d.obj[at(x, y)] = roll < 0.24 ? O.SPORE : O.FIORI;
          else if (g === G.SABBIA && roll < 0.05 && !attorno(1)) pieno(x, y, O.ROCCIA);
          continue;
        }
        const palma = q.id === 'atollo' ? 0.13 : q.id === 'galeone' ? 0.05 : 0.035;
        if (s > 1.4 && roll < palma && libero(x, y, 1) && !attorno(1)) {
          pieno(x, y, O.MENHIR_MARE);
          m.palme.push({ x: x + 0.5, z: y + 0.5, h: 0.85 + rng.next() * 0.35, k: rng.next() * 6.28 });
        } else if (roll < palma + 0.045 && !attorno(1)) pieno(x, y, O.ROCCIA);
        else if (g === G.ERBA && roll < 0.42) d.obj[at(x, y)] = roll < 0.2 ? O.CESPUGLIO : roll < 0.3 ? O.FIORI : O.CANNE;
        else if (g === G.SABBIA && q.id === 'galeone' && roll > 0.95) d.obj[at(x, y)] = O.OSSA;
      }
}

/** Quale isola è questa (con un po' d'acqua attorno), oppure null. */
export function isolaAt(m: Mare, x: number, z: number, pad = 3): Isola | null {
  for (const i of m.isole) if (Math.hypot(i.x - x, i.y - z) < i.r + pad) return i;
  return null;
}
