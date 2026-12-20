// Le Terre di Pietranera: una mappa aperta fissa (stesso seme, stessa mappa) con un villaggio,
// cinque regioni, sentieri, un fiume con i ponti, campi di mostri, tane dei boss e NPC.
// Solo dati: il combattimento usa `tiles` (FLOOR = si cammina), la grafica usa `ground` e `obj`.
import { CHEST_NAME } from './items';
import { Rng } from './rng';
import { FLOOR, WALL, bfs, type DungeonData, type PropSpot, type Theme } from './dungeon';
import type { HouseShop } from './shops';

/** ingrandimento rispetto alla seconda versione: 1,25 per lato nella terza, poi ancora 1,2 nella quinta */
const F = 1.25 * 1.2;
/** il mondo è 2,25 volte più grande per lato della prima versione (circa 5 volte l'area) */
const S = 1.5 * F;
const f = (v: number) => Math.round(v * F);
export const OW_W = 324;
/** la sesta mappa si allunga verso sud: dune, ghiacci e la selva delle spore */
export const OW_H = 348;
/** versione della mappa: se cambia, posizione salvata e forzieri aperti non valgono più */
export const MAP_VERSION = 9;
const SEED = 0x5eed_c41;

/** Terreno sotto i piedi. */
export const G = { ERBA: 0, SENTIERO: 1, ACQUA: 2, FANGO: 3, PIETRA: 4, CENERE: 5, PALUDE: 6, PONTE: 7, PIAZZA: 8, SABBIA: 9, NEVE: 10, GHIACCIO: 11, MUSCHIO: 12, TAVOLATO: 13 } as const;
/** Cosa c'è sopra la casella. I valori da DECOR in su sono decorazioni su cui si cammina. */
export const O = {
  NULLA: 0,
  QUERCIA: 1,
  ABETE: 2,
  SECCO: 3,
  ROCCIA: 4,
  LAPIDE: 5,
  ROVINA: 6,
  RECINTO: 7,
  CASA: 8,
  RUPE: 9,
  /** edificio esplorabile del mondo (casa abbandonata, chiesa, torre): lo disegna la sua lista */
  EDIFICIO: 10,
  CACTUS: 11,
  PINO_NEVE: 12,
  GHIACCIOLO: 13,
  FUNGO_GIGANTE: 14,
  /** banchi, scaffali ed espositori dentro le botteghe aperte: li disegna la casa */
  BANCO: 15,
  DECOR: 20,
  CESPUGLIO: 20,
  FIORI: 21,
  CANNE: 22,
  OSSA: 23,
  FUNGHI: 24,
  CUMULO: 25,
  SPORE: 26,
} as const;

export type RegionId = 'villaggio' | 'prati' | 'bosco' | 'palude' | 'cimitero' | 'cenere' | 'dune' | 'gelo' | 'selva';
export const REGION_IDS: RegionId[] = ['villaggio', 'prati', 'bosco', 'palude', 'cimitero', 'cenere', 'dune', 'gelo', 'selva'];

export interface RegionDef {
  id: RegionId;
  name: string;
  /** livello dei mostri della regione (scala vita e danni come i vecchi piani) */
  tier: number;
  enemies: string[];
  /** colori del terreno: erba e variante */
  grass: string;
  grass2: string;
  fog: string;
}

export const REGIONS: Record<RegionId, RegionDef> = {
  villaggio: { id: 'villaggio', name: 'Pietranera', tier: 1, enemies: [], grass: '#5d7a3c', grass2: '#56723a', fog: '#273024' },
  prati: { id: 'prati', name: 'Prati del Vespro', tier: 1, enemies: ['topo', 'topo', 'melma', 'lupo', 'cinghiale'], grass: '#62803e', grass2: '#5a773a', fog: '#273024' },
  bosco: { id: 'bosco', name: 'Bosco dei Sussurri', tier: 2, enemies: ['lupo', 'ragno', 'pipistrello', 'cinghiale', 'topo'], grass: '#3f5e2f', grass2: '#3a562c', fog: '#16201a' },
  palude: { id: 'palude', name: 'Palude Grigia', tier: 4, enemies: ['melma', 'annegato', 'rospo', 'sciamano', 'ragno'], grass: '#4f5a3a', grass2: '#485236', fog: '#1d2420' },
  cimitero: { id: 'cimitero', name: 'Cimitero dei Re', tier: 6, enemies: ['scheletro', 'arciere', 'fantasma', 'ghoul', 'ghoul'], grass: '#4a5040', grass2: '#43493b', fog: '#1a1a22' },
  cenere: { id: 'cenere', name: 'Picchi di Cenere', tier: 8, enemies: ['orco', 'diavoletto', 'golem-roccia', 'sciamano', 'diavoletto'], grass: '#5a4c44', grass2: '#52453e', fog: '#241814' },
  // le terre del sud, oltre i prati: si aprono dopo le Quattro Ombre
  dune: { id: 'dune', name: 'Dune di Sale', tier: 9, enemies: ['scorpione', 'mummia', 'scorpione', 'avvoltoio', 'mummia'], grass: '#c9a86a', grass2: '#c09e60', fog: '#3a2e1c' },
  gelo: { id: 'gelo', name: 'Ghiacci di Brinamorta', tier: 10, enemies: ['yeti', 'lupo-bianco', 'spirito-gelo', 'lupo-bianco', 'yeti'], grass: '#dde6ee', grass2: '#d2dde7', fog: '#2a3440' },
  selva: { id: 'selva', name: 'Selva delle Spore', tier: 12, enemies: ['fungo', 'falena', 'ragno-spore', 'fungo', 'falena'], grass: '#3b3352', grass2: '#362e4c', fog: '#1a1428' },
};

export interface Camp {
  id: number;
  x: number;
  y: number;
  region: RegionId;
  enemies: string[];
  tier: number;
  /** tana di un boss: un solo mostro, che non torna una volta sconfitto */
  boss?: string;
  /** il primo mostro del campo è un campione: più grosso, più forte, con un bottino migliore */
  elite?: boolean;
}

/** Altare con un'arma leggendaria piantata sopra. */
export interface WeaponAltar {
  arma: string;
  x: number;
  y: number;
}

export interface Npc {
  id: string;
  x: number;
  y: number;
  face: number;
}

export interface Landmark {
  id: string;
  name: string;
  x: number;
  y: number;
  region: RegionId;
}

export interface House {
  x: number;
  y: number;
  w: number;
  h: number;
  roof: string;
  wall: string;
  /** lato della porta: 0 sud, 1 est, 2 nord, 3 ovest */
  door: number;
  /** bottega con l'insegna, o la casa del giocatore */
  shop?: HouseShop;
  /** bottega aperta: si entra a piedi, il tetto si sbiadisce e dentro c'è il bancone */
  open?: boolean;
  /** banchi, scaffali ed espositori dentro una bottega aperta (caselle piene) */
  furn?: ShopFurn[];
  /** muri: a graticcio, di pietra o di assi */
  style?: 'graticcio' | 'pietra' | 'legno';
  /** case a due piani */
  floors?: number;
  /** orticello recintato davanti alla porta */
  garden?: boolean;
}

/** mobili della locanda: sedie e sgabelli non bloccano il passaggio (ci si siede sopra) */
export type LocandaFurn = 'camino' | 'tavola' | 'sedia' | 'sgabello' | 'letto' | 'botti' | 'bersaglio' | 'fornello' | 'paravento';
const SEATS = new Set<string>(['sedia', 'sgabello']);

/** Un mobile dentro una bottega aperta. */
export interface ShopFurn {
  kind: 'banco' | 'scaffale' | 'espositore' | 'tavolo' | LocandaFurn;
  x: number;
  y: number;
  w: number;
  h: number;
  /** sedie e sgabelli: da che parte guarda chi si siede */
  face?: number;
}

export type BuildingKind = 'rovina' | 'chiesa' | 'torre' | 'grotta';

/** Un edificio del mondo in cui si entra: dentro ci sono mostri e bauli, che tornano col tempo. */
export interface Building {
  id: number;
  kind: BuildingKind;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  /** casella davanti alla porta (a sud), dove sta l'oggetto "Entra" */
  door: { x: number; y: number };
  region: RegionId;
  tier: number;
  /** grotte: il boss che aspetta nella sala in fondo */
  boss?: string;
}

/** Oggetti da raccogliere per le missioni, compaiono solo a missione attiva. */
export interface QuestItemSpot {
  item: string;
  x: number;
  y: number;
}

export interface OverworldData extends DungeonData {
  ground: Uint8Array;
  obj: Uint8Array;
  region: Uint8Array;
  camps: Camp[];
  npcs: Npc[];
  landmarks: Landmark[];
  houses: House[];
  lamps: { x: number; y: number }[];
  items: QuestItemSpot[];
  altars: WeaponAltar[];
  buildings: Building[];
}

const OW_THEME: Theme = { id: 'mondo', name: 'Terre di Pietranera', floor: '#5d7a3c', floor2: '#56723a', wall: '#3a3f33', wallTop: '#7a7f6c', fog: '#273024', light: '#ffd9a0' };

// Punti fissi della mappa
export const VILLAGE = { x: 162, y: 185 };
const sc = (v: number) => Math.round(v * S);
const VILLAGE_R = 42;
/** Alberi e rocce: ingombrano più di una casella, quindi due di loro non stanno mai vicini. */
export const SOLID_NATURE = new Set<number>([O.QUERCIA, O.ABETE, O.SECCO, O.ROCCIA, O.CACTUS, O.PINO_NEVE, O.GHIACCIOLO, O.FUNGO_GIGANTE]);
export const LAIRS: Record<string, { x: number; y: number; region: RegionId }> = {
  'boss-ratto': { x: 46, y: 139, region: 'bosco' },
  'boss-ragno': { x: 283, y: 211, region: 'palude' },
  'boss-cavaliere': { x: 49, y: 37, region: 'cimitero' },
  'boss-golem': { x: 275, y: 34, region: 'cenere' },
  'boss-scorpione': { x: 168, y: 322, region: 'dune' },
  'boss-wyrm': { x: 46, y: 318, region: 'gelo' },
  'boss-spore': { x: 282, y: 320, region: 'selva' },
};

/** I boss delle grotte e la regione della loro grotta. */
export const CAVE_BOSSES: Record<string, RegionId> = { 'boss-troll': 'bosco', 'boss-cristallo': 'cenere', 'boss-verme': 'dune', 'boss-ares': 'cimitero' };

function idx(x: number, y: number) {
  return y * OW_W + x;
}
function inside(x: number, y: number, pad = 0) {
  return x >= pad && y >= pad && x < OW_W - pad && y < OW_H - pad;
}

/** Rumore a valori morbido, deterministico. */
function makeNoise(seed: number) {
  const hash = (x: number, y: number) => {
    let h = (x * 374761393 + y * 668265263 + seed * 2246822519) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  const smooth = (t: number) => t * t * (3 - 2 * t);
  return (x: number, y: number) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = smooth(x - x0);
    const fy = smooth(y - y0);
    const a = hash(x0, y0);
    const b = hash(x0 + 1, y0);
    const c = hash(x0, y0 + 1);
    const d = hash(x0 + 1, y0 + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}

/** A quale regione appartiene un punto (con bordi irregolari). */
function regionAt(x: number, y: number, n: (x: number, y: number) => number): RegionId {
  // coordinate riportate alla scala della prima mappa: le regioni restano dove erano, solo più larghe
  const ox = x / S;
  const oy = y / S;
  const wx = ox + (n(x / 13, y / 13) - 0.5) * 12;
  const wy = oy + (n(x / 13 + 40, y / 13 + 40) - 0.5) * 12;
  if (Math.hypot(x - VILLAGE.x, y - VILLAGE.y) < VILLAGE_R) return 'villaggio';
  // a sud dei prati: ghiacci a ovest, dune al centro, la selva delle spore a est
  if (wy > 117) {
    if (wx < 50) return 'gelo';
    if (wx > 97) return 'selva';
    return 'dune';
  }
  if (wy < 46) {
    if (wx < 60) return 'cimitero';
    if (wx > 86) return 'cenere';
    return wy < 30 ? (wx < 73 ? 'cimitero' : 'cenere') : 'prati';
  }
  if (wx < 50) return 'bosco';
  if (wx > 96) return 'palude';
  return 'prati';
}

let cached: OverworldData | null = null;

/** La mappa è sempre la stessa: la si genera una volta sola. */
export function overworld(): OverworldData {
  return (cached ??= generateOverworld());
}

export function generateOverworld(): OverworldData {
  const rng = new Rng(SEED);
  const noise = makeNoise(SEED);
  const N = OW_W * OW_H;
  const ground = new Uint8Array(N);
  const obj = new Uint8Array(N);
  const region = new Uint8Array(N);
  /** caselle da lasciare libere (sentieri, piazze, radure) */
  const keep = new Uint8Array(N);

  // 1. Regioni e terreno di base
  for (let y = 0; y < OW_H; y++)
    for (let x = 0; x < OW_W; x++) {
      const r = regionAt(x, y, noise);
      const i = idx(x, y);
      region[i] = REGION_IDS.indexOf(r);
      const nv = noise(x / 5, y / 5);
      ground[i] =
        r === 'dune' ? (nv > 0.8 ? G.PIETRA : G.SABBIA) : r === 'gelo' ? (nv > 0.76 ? G.GHIACCIO : G.NEVE) : r === 'selva' ? (nv > 0.74 ? G.FANGO : G.MUSCHIO) : r === 'palude' ? (nv > 0.62 ? G.FANGO : G.PALUDE) : r === 'cenere' ? (nv > 0.7 ? G.PIETRA : G.CENERE) : r === 'cimitero' ? (nv > 0.72 ? G.PIETRA : G.ERBA) : nv > 0.8 && r !== 'villaggio' ? G.FANGO : G.ERBA;
    }

  const setG = (x: number, y: number, g: number) => inside(x, y) && (ground[idx(x, y)] = g);
  const disk = (cx: number, cy: number, r: number, fn: (x: number, y: number, d: number) => void) => {
    for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
      for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d <= r && inside(x, y)) fn(x, y, d);
      }
  };

  // 2. Fiume: scende da nord, passa a est del villaggio e si getta nel lago della palude
  const river: { x: number; y: number }[] = [];
  for (let y = 0; y <= f(105); y++) river.push({ x: 145.5 * F + Math.sin(y / (15 * F)) * 7.5 * F + (noise(3, y / 9) - 0.5) * 4, y });
  for (let t = 1; t <= f(24); t++) river.push({ x: 145.5 * F + Math.sin(7) * 7.5 * F + t * 1.2, y: f(105) + t * 0.35 });
  for (const p of river) disk(p.x, p.y, 1.4, (x, y) => setG(x, y, G.ACQUA));
  // lago nero
  disk(f(180), f(114), 15, (x, y, d) => {
    if (d + (noise(x / 3, y / 3) - 0.5) * 4 < 13) setG(x, y, G.ACQUA);
  });
  // stagni sparsi nella palude
  for (let k = 0; k < 28; k++) {
    const cx = rng.int(f(153), f(207));
    const cy = rng.int(f(84), f(156));
    if (Math.hypot(cx - LAIRS['boss-ragno'].x, cy - LAIRS['boss-ragno'].y) < 8) continue;
    disk(cx, cy, rng.range(1.5, 3), (x, y) => setG(x, y, G.ACQUA));
  }
  // laghetto nei prati
  disk(f(84), f(146), 3.6, (x, y, d) => d + (noise(x, y) - 0.5) * 2 < 3.4 && setG(x, y, G.ACQUA));
  disk(f(40), f(128), 2.8, (x, y, d) => d + (noise(x, y) - 0.5) * 2 < 2.6 && setG(x, y, G.ACQUA));
  disk(f(176), f(40), 3.2, (x, y, d) => d + (noise(x, y) - 0.5) * 2 < 3 && setG(x, y, G.ACQUA));
  disk(f(30), f(70), 2.6, (x, y, d) => d + (noise(x, y) - 0.5) * 2 < 2.4 && setG(x, y, G.ACQUA));

  // 3. Sentieri: dal villaggio verso ogni regione e ogni tana; sull'acqua diventano ponti
  const paths: [number, number][][] = [
    [[72, 82], [60, 74], [46, 66], [32, 62], [20, 62]],
    [[72, 82], [86, 76], [100, 72], [112, 70], [116, 82], [126, 94]],
    [[72, 82], [72, 66], [72, 48], [70, 36], [56, 30], [40, 24], [22, 17]],
    [[72, 48], [86, 40], [100, 32], [112, 22], [122, 15]],
    [[72, 82], [72, 96], [66, 104]],
    [[46, 66], [44, 52], [44, 30]],
    [[100, 72], [104, 56], [104, 32]],
    // sentieri nuovi della mappa grande: un anello esterno che collega le regioni
    [[32, 62], [24, 90], [44, 104], [66, 104]],
    [[126, 94], [110, 104], [80, 106], [66, 104]],
    // strade della terza mappa: anelli esterni, scorciatoie fra le regioni e verso i luoghi
    [[20, 62], [14, 44], [16, 28], [22, 17]],
    [[122, 15], [134, 30], [134, 50], [128, 70], [126, 94]],
    [[56, 30], [70, 20], [88, 18], [100, 32]],
    [[72, 82], [90, 92], [106, 98], [118, 102], [126, 94]],
    [[60, 74], [56, 90], [66, 104]],
    [[86, 76], [92, 62], [104, 56]],
    [[110, 82], [120, 72], [128, 70]],
    // strade del sud: dal villaggio alle dune, ai ghiacci e alla selva, con un anello che le unisce
    [[72, 96], [72, 108], [74, 120], [76, 132], [75, 141]],
    [[44, 104], [38, 116], [30, 126], [24, 134], [21, 139]],
    [[118, 102], [120, 114], [122, 126], [124, 134], [125, 140]],
    [[30, 126], [52, 123], [74, 120]],
    [[74, 120], [98, 123], [122, 126]],
    [[76, 132], [88, 128]],
  ].map((path) => path.map(([x, y]) => [sc(x), sc(y)] as [number, number]));
  // percorsi stretti di terra battuta che si infilano nei boschi e fra le rovine
  const trails: [number, number][][] = [
    [[32, 62], [36, 50], [44, 52]],
    [[44, 52], [54, 46], [58, 56], [72, 66]],
    [[24, 90], [34, 80], [46, 66]],
    [[44, 30], [36, 36], [28, 44], [14, 44]],
    [[104, 32], [112, 40], [118, 52], [134, 50]],
    [[100, 72], [108, 86], [110, 82]],
    [[118, 102], [124, 108], [134, 104], [138, 92], [128, 70]],
    [[80, 106], [84, 100], [90, 92]],
    [[16, 28], [26, 32], [36, 26], [44, 30]],
    [[86, 40], [80, 30], [70, 20]],
    [[24, 134], [40, 140], [56, 137], [75, 141]],
    [[75, 141], [96, 139], [110, 137], [124, 134]],
    [[52, 123], [58, 112], [66, 104]],
    [[98, 123], [104, 112], [118, 102]],
  ].map((path) => path.map(([x, y]) => [sc(x), sc(y)] as [number, number]));
  const carvePath = (pts: [number, number][], width = 1.05) => {
    for (let s = 0; s < pts.length - 1; s++) {
      const [ax, ay] = pts[s];
      const [bx, by] = pts[s + 1];
      const len = Math.hypot(bx - ax, by - ay);
      const steps = Math.ceil(len * 2);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const wob = (noise(ax + t * 7, ay + t * 7) - 0.5) * 2.4 * Math.sin(Math.PI * t);
        const px = ax + (bx - ax) * t + (-(by - ay) / len) * wob;
        const py = ay + (by - ay) * t + ((bx - ax) / len) * wob;
        disk(px, py, width, (x, y) => {
          const i2 = idx(x, y);
          ground[i2] = ground[i2] === G.ACQUA || ground[i2] === G.PONTE ? G.PONTE : G.SENTIERO;
          keep[i2] = 1;
        });
      }
    }
  };
  paths.forEach((p) => carvePath(p));
  trails.forEach((p) => carvePath(p, 0.6));

  // 4. Villaggio di Pietranera: una piazza grande con la fontana, vie lastricate a croce,
  //    botteghe con l'insegna attorno alla piazza, la taverna, la casa del giocatore e le case
  const cx = VILLAGE.x;
  const cy = VILLAGE.y;
  const pave = (x: number, y: number) => {
    if (!inside(x, y) || ground[idx(x, y)] === G.ACQUA) return;
    ground[idx(x, y)] = G.PIAZZA;
    keep[idx(x, y)] = 1;
  };
  disk(cx, cy, 11, pave);
  // vie a croce che escono dalla piazza fino al recinto
  for (let t = -VILLAGE_R; t <= VILLAGE_R; t++)
    for (let w = -1; w <= 1; w++) {
      pave(cx + t, cy + w);
      pave(cx + w, cy + t);
    }
  const houses: House[] = [];
  // botteghe aperte (ci si entra a piedi): x, y, larghezza, profondità, lato della porta (0 sud, 2 nord)
  const openSpots: [number, number, number, number, 0 | 2, NonNullable<House['shop']>][] = [
    [-25, -21, 9, 7, 0, 'fabbro'],
    [16, -21, 9, 7, 0, 'erboristeria'],
    [-25, 14, 9, 7, 2, 'emporio'],
    [16, 14, 9, 7, 2, 'sarto'],
    // la locanda di Fabio e Antonella: l'edificio più grande del villaggio
    [3, -32, 19, 11, 0, 'taverna'],
    [28, -11, 9, 7, 0, 'maestro'],
    [-37, -11, 9, 7, 0, 'galleria'],
    [-37, 3, 9, 7, 2, 'falegname'],
    [3, 24, 15, 10, 2, 'municipio'],
  ];
  // case chiuse: la casa del giocatore e quelle degli abitanti, di forme e materiali diversi
  const homeSpots: [number, number, number, number, number, House['style'], number, boolean, House['shop']?][] = [
    // x, y, larghezza, profondità, porta, muri, piani, orto, bottega
    [-12, -32, 6, 4, 0, 'graticcio', 2, true, 'casa'],
    [-22, -30, 5, 4, 0, 'pietra', 1, false],
    [-33, -18, 4, 3, 0, 'legno', 1, true],
    [-13, -20, 5, 4, 0, 'graticcio', 1, false],
    [28, -20, 4, 3, 0, 'legno', 1, false],
    [5, -20, 5, 4, 0, 'graticcio', 1, true],
    [-14, 14, 5, 4, 2, 'pietra', 1, false],
    [-24, 26, 5, 4, 2, 'legno', 1, true],
    [-34, 14, 4, 3, 2, 'graticcio', 1, false],
    [-12, 26, 6, 4, 2, 'pietra', 2, false],
    [28, 4, 5, 4, 2, 'graticcio', 2, false],
    [28, 14, 4, 3, 2, 'legno', 1, true],
    [22, 25, 4, 3, 2, 'pietra', 1, false],
    [5, 14, 5, 4, 2, 'legno', 1, false],
  ];
  const roofs = ['#7a2e2a', '#3d5a3a', '#6b4a2a', '#5a3d6b', '#8a5a1a', '#2f4a6b', '#8a3a6a'];
  const walls = { graticcio: ['#a89878', '#9a8a6e'], pietra: ['#8a8478', '#7c776c'], legno: ['#7a5a3a', '#6a4c30'] };
  /** vialetto lastricato dalla porta alla via più vicina */
  const walkway = (sx: number, sy: number) => {
    let px = sx;
    let py = sy;
    for (let k = 0; k < 16 && ground[idx(px, py)] !== G.PIAZZA; k++) {
      if (ground[idx(px, py)] !== G.TAVOLATO && obj[idx(px, py)] !== O.CASA) pave(px, py);
      if (Math.abs(px - cx) > 1 && (Math.abs(py - cy) <= 1 || Math.abs(px - cx) < Math.abs(py - cy))) px += px > cx ? -1 : 1;
      else py += py > cy ? -1 : 1;
      if (obj[idx(px, py)] === O.CASA) break;
    }
  };
  /** angolo in alto a sinistra della locanda (per mettere al loro posto gente e oggetti) */
  let inn = { x: 0, y: 0 };
  openSpots.forEach(([ox, oy, w, h, door, shop], i) => {
    const x = cx + ox;
    const y = cy + oy;
    const furn: ShopFurn[] = [];
    const gap = x + Math.floor(w / 2) - 1;
    for (let yy = y; yy < y + h; yy++)
      for (let xx = x; xx < x + w; xx++) {
        const i2 = idx(xx, yy);
        const edge = xx === x || xx === x + w - 1 || yy === y || yy === y + h - 1;
        const doorRow = door === 0 ? yy === y + h - 1 : yy === y;
        ground[i2] = G.TAVOLATO;
        keep[i2] = 1;
        obj[i2] = edge && !(doorRow && xx >= gap && xx <= gap + 2) ? O.CASA : O.NULLA;
      }
    // il bancone a due caselle dal muro di fondo, il negoziante dietro, scaffali alle sue spalle
    const back = door === 0 ? y + 1 : y + h - 2;
    const counter = door === 0 ? y + 2 : y + h - 3;
    const big = shop === 'municipio' || shop === 'taverna';
    if (shop === 'taverna') {
      // locanda: bancone con gli sgabelli, botti, camino sul muro di fondo, l'angolo delle stanze
      // dietro un paravento, i fornelli della cucina, quattro tavoli con le sedie e il bersaglio delle freccette.
      // Il corridoio dalla porta al camino resta libero.
      inn = { x, y };
      const E = Math.PI / 2;
      const W = -Math.PI / 2;
      const N = Math.PI;
      furn.push({ kind: 'scaffale', x: x + 1, y: y + 1, w: 4, h: 1 });
      furn.push({ kind: 'banco', x: x + 2, y: y + 3, w: 5, h: 1 });
      furn.push({ kind: 'sgabello', x: x + 3, y: y + 4, w: 1, h: 1, face: N }, { kind: 'sgabello', x: x + 5, y: y + 4, w: 1, h: 1, face: N });
      furn.push({ kind: 'botti', x: x + 6, y: y + 1, w: 2, h: 1 });
      furn.push({ kind: 'camino', x: x + 9, y: y + 1, w: 3, h: 1 });
      furn.push({ kind: 'paravento', x: x + 13, y: y + 1, w: 1, h: 3 });
      furn.push({ kind: 'letto', x: x + 14, y: y + 1, w: 1, h: 2 }, { kind: 'letto', x: x + 16, y: y + 1, w: 1, h: 2 });
      furn.push({ kind: 'fornello', x: x + 1, y: y + 8, w: 1, h: 2 });
      for (const [tx, ty] of [[4, 6], [4, 8], [13, 6], [13, 8]]) {
        furn.push({ kind: 'tavola', x: x + tx, y: y + ty, w: 2, h: 1 });
        furn.push({ kind: 'sedia', x: x + tx - 1, y: y + ty, w: 1, h: 1, face: E }, { kind: 'sedia', x: x + tx + 2, y: y + ty, w: 1, h: 1, face: W });
      }
      furn.push({ kind: 'bersaglio', x: x + 17, y: y + 7, w: 1, h: 1 });
    } else if (big) {
      furn.push({ kind: 'banco', x: x + 5, y: counter, w: 5, h: 1 }, { kind: 'banco', x: x + 1, y: counter, w: 3, h: 1 });
      furn.push({ kind: 'scaffale', x: x + w - 4, y: back, w: 3, h: 1 });
      furn.push({ kind: 'tavolo', x: x + 6, y: y + 3, w: 3, h: 2 });
      furn.push({ kind: 'espositore', x: x + w - 2, y: y + 2, w: 1, h: 1 }, { kind: 'espositore', x: x + w - 2, y: y + 5, w: 1, h: 1 });
    } else {
      // il bancone lascia un passaggio a sinistra: dietro si può girare (e il negoziante ci arriva)
      furn.push({ kind: 'banco', x: x + 3, y: counter, w: w - 5, h: 1 });
      furn.push({ kind: 'scaffale', x: x + 1, y: back, w: 1, h: 1 }, { kind: 'scaffale', x: x + w - 3, y: back, w: 2, h: 1 });
      const mid = door === 0 ? y + 4 : y + 2;
      furn.push({ kind: 'espositore', x: x + 1, y: mid, w: 1, h: 1 }, { kind: 'espositore', x: x + w - 2, y: mid, w: 1, h: 1 });
    }
    for (const f of furn) if (!SEATS.has(f.kind)) for (let yy = f.y; yy < f.y + f.h; yy++) for (let xx = f.x; xx < f.x + f.w; xx++) obj[idx(xx, yy)] = O.BANCO;
    houses.push({ x, y, w, h, roof: roofs[i % roofs.length], wall: walls.graticcio[i % 2], door, shop, open: true, furn, style: big ? 'pietra' : 'graticcio', floors: big ? 2 : 1 });
    walkway(gap + 1, door === 0 ? y + h : y - 1);
  });
  homeSpots.forEach(([ox, oy, w, h, door, style, floors, garden, shop], i) => {
    const x = cx + ox;
    const y = cy + oy;
    houses.push({ x, y, w, h, roof: roofs[(i + 3) % roofs.length], wall: walls[style ?? 'graticcio'][i % 2], door, shop, style, floors, garden });
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) (obj[idx(xx, yy)] = O.CASA), (keep[idx(xx, yy)] = 0), (ground[idx(xx, yy)] = G.PIETRA);
    const [dx, dy] = door === 0 ? [Math.floor(w / 2), h] : door === 2 ? [Math.floor(w / 2), -1] : door === 1 ? [w, Math.floor(h / 2)] : [-1, Math.floor(h / 2)];
    walkway(x + dx, y + dy);
  });
  // recinto
  const fence: [number, number][] = [];
  for (let a = 0; a < Math.PI * 2; a += 0.015) {
    const x = Math.round(cx + Math.cos(a) * (VILLAGE_R - 0.5));
    const y = Math.round(cy + Math.sin(a) * (VILLAGE_R - 0.5));
    if (!inside(x, y) || keep[idx(x, y)] || ground[idx(x, y)] === G.ACQUA || obj[idx(x, y)] === O.CASA) continue;
    obj[idx(x, y)] = O.RECINTO;
    fence.push([x, y]);
  }
  // il cerchio disegnato a caselle fa "gradini" doppi: si tolgono le caselle di troppo finché il
  // recinto resta unito (anche in obliquo), così diventa una linea sola che segue la curva
  const isF = (x: number, y: number) => inside(x, y) && obj[idx(x, y)] === O.RECINTO;
  for (const [x, y] of fence) {
    const n: [number, number][] = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && isF(x + dx, y + dy)) n.push([x + dx, y + dy]);
    if (n.length < 2) continue;
    const seen = new Set([0]);
    const stack = [0];
    while (stack.length) {
      const i = stack.pop()!;
      n.forEach((q, j) => {
        if (!seen.has(j) && Math.abs(q[0] - n[i][0]) <= 1 && Math.abs(q[1] - n[i][1]) <= 1) seen.add(j), stack.push(j);
      });
    }
    // si toglie solo una casella "in mezzo" (due vicini che non si toccano fra loro), mai un capo
    const span = n.some((a) => n.some((b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) >= 2));
    if (span && seen.size === n.length) obj[idx(x, y)] = 0;
  }
  const lamps: { x: number; y: number }[] = [];
  for (let a = 0; a < 8; a++) lamps.push({ x: Math.round(cx + Math.cos(a * 0.785 + 0.39) * 12), y: Math.round(cy + Math.sin(a * 0.785 + 0.39) * 12) });
  // lungo le vie: un lampione ogni otto passi, alternato a destra e a sinistra
  for (let t = 16; t <= VILLAGE_R - 4; t += 8)
    for (const sg of [-1, 1]) {
      const side = (t / 8) % 2 ? 2 : -2;
      for (const [lx, ly] of [[sg * t, side], [side, sg * t]]) {
        const x = cx + lx;
        const y = cy + ly;
        if (obj[idx(x, y)] || ground[idx(x, y)] === G.TAVOLATO) continue;
        lamps.push({ x, y });
      }
    }

  // 5. Radure delle tane dei boss e dei luoghi notevoli
  const landmarks: Landmark[] = [
    { id: 'quercia-cava', name: 'Quercia Cava', x: 36, y: 50, region: 'bosco' },
    { id: 'torre', name: 'Torre in rovina', x: 44, y: 30, region: 'cimitero' },
    { id: 'lago-nero', name: 'Lago Nero', x: 110, y: 82, region: 'palude' },
    { id: 'cratere', name: 'Cratere fumante', x: 104, y: 30, region: 'cenere' },
    { id: 'ponte', name: 'Ponte del Guado', x: 98, y: 72, region: 'prati' },
    { id: 'oasi', name: 'Oasi di Sale', x: 90, y: 128, region: 'dune' },
    { id: 'lago-gelato', name: 'Lago Ghiacciato', x: 32, y: 124, region: 'gelo' },
    { id: 'fungo-antico', name: 'Il Fungo Antico', x: 112, y: 130, region: 'selva' },
  ].map((l) => ({ ...l, x: sc(l.x), y: sc(l.y) })) as Landmark[];
  for (const l of Object.values(LAIRS)) disk(l.x, l.y, 5.5, (x, y) => (keep[idx(x, y)] = 1));
  for (const l of landmarks) disk(l.x, l.y, 3, (x, y) => (keep[idx(x, y)] = 1));
  // rovine della torre: un anello di muri con un'apertura a sud
  const tw = landmarks.find((l) => l.id === 'torre')!;
  disk(tw.x, tw.y, 3.6, (x, y, d) => {
    if (d > 2.6 && !(y > tw.y && Math.abs(x - tw.x) < 1.5)) obj[idx(x, y)] = O.ROVINA;
    else ground[idx(x, y)] = G.PIETRA;
  });
  // arena del cavaliere: lastricato
  disk(LAIRS['boss-cavaliere'].x, LAIRS['boss-cavaliere'].y, 5, (x, y) => setG(x, y, G.PIETRA));
  disk(LAIRS['boss-golem'].x, LAIRS['boss-golem'].y, 5, (x, y) => setG(x, y, G.PIETRA));
  // arene del sud: sabbia battuta, un lago di ghiaccio, un cerchio di muschio luminoso
  disk(LAIRS['boss-scorpione'].x, LAIRS['boss-scorpione'].y, 5, (x, y) => setG(x, y, G.PIETRA));
  disk(LAIRS['boss-wyrm'].x, LAIRS['boss-wyrm'].y, 5.5, (x, y) => setG(x, y, G.GHIACCIO));
  disk(LAIRS['boss-spore'].x, LAIRS['boss-spore'].y, 5, (x, y) => setG(x, y, G.MUSCHIO));
  // luoghi del sud: l'oasi con la pozza d'acqua, il lago ghiacciato su cui si cammina
  {
    const oa = landmarks.find((l) => l.id === 'oasi')!;
    disk(oa.x + 4, oa.y - 1, 2.8, (x, y, d) => d + (noise(x, y) - 0.5) * 1.6 < 2.6 && setG(x, y, G.ACQUA));
    const lg = landmarks.find((l) => l.id === 'lago-gelato')!;
    disk(lg.x, lg.y - 6, 8, (x, y, d) => d + (noise(x / 3, y / 3) - 0.5) * 3 < 7 && setG(x, y, G.GHIACCIO));
  }

  // 6. Bordo del mondo: rupi e boschi fitti
  for (let y = 0; y < OW_H; y++)
    for (let x = 0; x < OW_W; x++) {
      const e = Math.min(x, y, OW_W - 1 - x, OW_H - 1 - y);
      if (e < 2 + noise(x / 4, y / 4) * 3) {
        const r = REGION_IDS[region[idx(x, y)]];
        obj[idx(x, y)] = r === 'bosco' ? O.ABETE : r === 'gelo' ? O.PINO_NEVE : r === 'selva' ? O.FUNGO_GIGANTE : r === 'prati' || r === 'villaggio' ? O.QUERCIA : O.RUPE;
        keep[idx(x, y)] = 0;
        if (ground[idx(x, y)] === G.ACQUA) ground[idx(x, y)] = G.FANGO;
      }
    }

  // 7. Alberi, rocce, lapidi e decorazioni secondo la regione
  for (let y = 0; y < OW_H; y++)
    for (let x = 0; x < OW_W; x++) {
      const i = idx(x, y);
      if (obj[i] || keep[i] || ground[i] === G.ACQUA || ground[i] === G.PONTE) continue;
      const r = REGION_IDS[region[i]];
      const dens = noise(x / 6 + 11, y / 6 + 7);
      const roll = rng.next();
      let o: number = O.NULLA;
      switch (r) {
        case 'villaggio':
          if (roll < 0.03) o = O.FIORI;
          else if (roll < 0.05) o = O.CESPUGLIO;
          break;
        case 'prati':
          if (roll < 0.03 + dens * 0.05) o = O.QUERCIA;
          else if (roll < 0.075) o = O.ROCCIA;
          else if (roll < 0.11) o = O.CESPUGLIO;
          else if (roll < 0.17) o = O.FIORI;
          break;
        case 'bosco':
          if (roll < 0.1 + dens * 0.2) o = rng.chance(0.55) ? O.QUERCIA : O.ABETE;
          else if (roll < 0.33) o = O.CESPUGLIO;
          else if (roll < 0.36) o = O.FUNGHI;
          else if (roll < 0.375) o = O.ROCCIA;
          break;
        case 'palude':
          if (roll < 0.05 + dens * 0.04) o = O.SECCO;
          else if (roll < 0.2) o = O.CANNE;
          else if (roll < 0.23) o = O.FUNGHI;
          break;
        case 'cimitero':
          if ((x % 3 === 0 && y % 3 === 1 && roll < 0.55 && dens > 0.35) || roll < 0.02) o = O.LAPIDE;
          else if (roll < 0.05 + dens * 0.03) o = O.SECCO;
          else if (roll < 0.09) o = O.OSSA;
          else if (dens > 0.75 && roll < 0.2) o = O.ROVINA;
          break;
        case 'cenere':
          if (roll < 0.05 + dens * 0.08) o = O.ROCCIA;
          else if (roll < 0.15) o = O.SECCO;
          else if (roll < 0.2) o = O.OSSA;
          break;
        case 'dune':
          if (roll < 0.02 + dens * 0.035) o = O.CACTUS;
          else if (roll < 0.075) o = O.ROCCIA;
          else if (roll < 0.1) o = O.OSSA;
          else if (dens > 0.8 && roll < 0.16) o = O.ROVINA;
          break;
        case 'gelo':
          if (ground[i] === G.GHIACCIO) {
            if (roll < 0.03) o = O.GHIACCIOLO;
            break;
          }
          if (roll < 0.05 + dens * 0.14) o = O.PINO_NEVE;
          else if (roll < 0.22) o = O.CUMULO;
          else if (roll < 0.245) o = O.GHIACCIOLO;
          else if (roll < 0.26) o = O.ROCCIA;
          break;
        case 'selva':
          if (roll < 0.06 + dens * 0.14) o = O.FUNGO_GIGANTE;
          else if (roll < 0.25) o = O.SPORE;
          else if (roll < 0.29) o = O.FUNGHI;
          else if (roll < 0.3) o = O.SECCO;
          break;
      }
      // ordine: alberi e rocce non si toccano mai (le chiome sono larghe più di una casella e si
      // compenetravano). Se accanto c'è già qualcosa di grosso, al suo posto cresce un cespuglio.
      if (SOLID_NATURE.has(o)) {
        let near = false;
        for (let oy = -1; oy <= 1 && !near; oy++)
          for (let ox = -1; ox <= 1 && !near; ox++) if ((ox || oy) && inside(x + ox, y + oy) && SOLID_NATURE.has(obj[idx(x + ox, y + oy)])) near = true;
        if (near) o = r === 'gelo' ? O.CUMULO : r === 'selva' ? O.SPORE : r === 'dune' || r === 'cenere' || r === 'cimitero' ? O.OSSA : r === 'palude' ? O.CANNE : rng.chance(0.5) ? O.CESPUGLIO : O.NULLA;
      }
      obj[i] = o;
    }

  // 8. Collisioni: ci si muove solo dove non c'è acqua né ostacoli
  const tiles = new Uint8Array(N);
  const rebuild = () => {
    for (let i = 0; i < N; i++) tiles[i] = ground[i] !== G.ACQUA && (obj[i] === O.NULLA || obj[i] >= O.DECOR) ? FLOOR : WALL;
  };
  rebuild();
  const start = { x: VILLAGE.x, y: VILLAGE.y + 3 };
  // tutto ciò che non si raggiunge dal villaggio diventa roccia: niente zone irraggiungibili
  const d0 = bfs({ w: OW_W, h: OW_H, tiles }, start.x, start.y);
  for (let i = 0; i < N; i++)
    // dietro i banconi delle botteghe non si arriva, ma resta pavimento
    if (tiles[i] === FLOOR && d0[i] < 0 && ground[i] !== G.TAVOLATO) {
      obj[i] = ground[i] === G.ACQUA ? obj[i] : O.ROCCIA;
      tiles[i] = WALL;
    }

  const free = (x: number, y: number) => inside(x, y, 1) && tiles[idx(x, y)] === FLOOR;
  /** il guardiano sta sul sentiero, a ovest del ponte */
  const guardSpot = () => {
    const pl = landmarks.find((l) => l.id === 'ponte')!;
    let best = { x: pl.x - 4, y: pl.y + 2 };
    let bd = Infinity;
    for (let y = pl.y - 8; y <= pl.y + 8; y++)
      for (let x = pl.x - 12; x <= pl.x; x++) {
        if (!inside(x, y, 1) || ground[idx(x, y)] !== G.SENTIERO || tiles[idx(x, y)] !== FLOOR) continue;
        const d = Math.hypot(x - (pl.x - 4), y - pl.y);
        if (d < bd) (bd = d), (best = { x, y });
      }
    return best;
  };
  const near = (x: number, y: number, list: { x: number; y: number }[], r: number) => list.some((p) => Math.hypot(p.x - x, p.y - y) < r);

  // 9. NPC: i negozianti davanti alla porta della loro bottega, la gente in giro per il villaggio,
  //    il guardiano del ponte e i mercanti erranti vicino ai luoghi notevoli delle regioni
  const doorOf = (shop: House['shop']) => {
    const hs = houses.find((x) => x.shop === shop)!;
    const mx = hs.x + Math.floor(hs.w / 2);
    return hs.door === 0 ? { x: mx + 1, y: hs.y + hs.h } : { x: mx + 1, y: hs.y - 1 };
  };
  /** dietro il bancone, al centro, guardando la porta */
  const behind = (shop: House['shop'], dx = 0) => {
    const hs = houses.find((x) => x.shop === shop)!;
    return { x: hs.x + Math.floor(hs.w / 2) + dx, y: hs.door === 0 ? hs.y + 1 : hs.y + hs.h - 2, face: hs.door === 0 ? 0 : Math.PI };
  };
  /** casella libera più vicina a un punto, cercando a cerchi */
  const freeNear = (px: number, py: number) => {
    for (let r = 0; r <= 10; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const x = px + dx;
          const y = py + dy;
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !free(x, y) || ground[idx(x, y)] === G.ACQUA) continue;
          return { x, y };
        }
    return { x: px, y: py };
  };
  const keeper = (id: string, shop: House['shop'], dx = 0) => ({ id, ...behind(shop, dx) });
  const lm = (id: string) => landmarks.find((l) => l.id === id)!;
  const npcs: Npc[] = [
    keeper('fabbro', 'fabbro'),
    keeper('mirta', 'erboristeria'),
    keeper('rocco', 'emporio'),
    keeper('ginevra', 'sarto'),
    // nella locanda: Fabio al bancone, Antonella vicino alle stanze
    { id: 'fabio', x: inn.x + 4, y: inn.y + 2, face: 0 },
    { id: 'antonella', x: inn.x + 15, y: inn.y + 4, face: -0.4 },
    keeper('corrado', 'maestro'),
    keeper('aurelio', 'galleria'),
    keeper('falegname', 'falegname'),
    keeper('sindaco', 'municipio', 0),
    keeper('archivista', 'municipio', -5),
    // il pescivendolo sta sulla riva dell'acqua più vicina alla piazza
    { id: 'pescivendolo', ...(() => {
      for (let r = 6; r <= 40; r++)
        for (let dy = -r; dy <= r; dy++)
          for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            const x = cx + dx;
            const y = cy + dy;
            if (inside(x, y, 2) && ground[idx(x, y)] === G.ACQUA) return freeNear(x, y + 2);
          }
      return freeNear(cx - 9, cy + 9);
    })(), face: 0 },
    { id: 'berta', ...freeNear(cx - 3, cy + 3), face: 0.6 },
    { id: 'maestra', ...freeNear(cx + 4, cy - 4), face: -0.8 },
    { id: 'capitano', ...freeNear(cx + 3, cy - 16), face: 0 },
    { id: 'becchino', ...freeNear(cx - 24, cy - 4), face: 1.5 },
    { id: 'cacciatrice', ...freeNear(cx + 20, cy + 4), face: -1.5 },
    { id: 'cartografo', ...freeNear(cx - 4, cy + 18), face: 0 },
    { id: 'bardo', ...freeNear(cx + 5, cy + 4), face: -0.6 },
    { id: 'ortensia', ...freeNear(cx - 18, cy + 24), face: 0.5 },
    { id: 'tito', ...freeNear(cx - 6, cy - 3), face: 1 },
    { id: 'cecilia', ...freeNear(cx + 8, cy + 9), face: 0.2 },
    { id: 'vedetta', ...freeNear(cx + 3, cy + 38), face: 0 },
    { id: 'guardiano', ...guardSpot(), face: -1.5 },
    { id: 'ramingo', ...freeNear(lm('quercia-cava').x + 4, lm('quercia-cava').y + 4), face: 0 },
    { id: 'melusina', ...freeNear(lm('lago-nero').x - 6, lm('lago-nero').y - 14), face: 0 },
    { id: 'collezionista', ...freeNear(lm('torre').x + 6, lm('torre').y + 3), face: 0 },
    { id: 'cinerino', ...freeNear(lm('cratere').x - 5, lm('cratere').y + 4), face: 0 },
    // un'esploratrice accampata all'oasi: conosce le terre del sud
    { id: 'esploratrice', ...freeNear(lm('oasi').x - 3, lm('oasi').y + 3), face: 0 },
  ];
  for (const n of npcs) {
    tiles[idx(n.x, n.y)] = FLOOR;
    obj[idx(n.x, n.y)] = O.NULLA;
  }

  // 10. Oggetti della mappa
  // oggetti della locanda: sedie e sgabelli dove sedersi, camino, botti, letti delle stanze, freccette
  const innFurn = houses.find((hs) => hs.shop === 'taverna')?.furn ?? [];
  const innProps: PropSpot[] = [
    ...innFurn.filter((f) => SEATS.has(f.kind)).map((f) => ({ x: f.x, y: f.y, kind: 'sedia' as const, face: f.face, name: f.kind === 'sgabello' ? 'Sgabello' : 'Sedia' })),
    { x: inn.x + 10, y: inn.y + 2, kind: 'camino' },
    { x: inn.x + 7, y: inn.y + 2, kind: 'botti' },
    { x: inn.x + 15, y: inn.y + 2, kind: 'stanza' },
    { x: inn.x + 16, y: inn.y + 7, kind: 'freccette' },
  ];
  const props: PropSpot[] = [
    ...innProps,
    { x: cx, y: cy, kind: 'fontana' },
    { x: cx - 5, y: cy - 5, kind: 'pozzo' },
    { x: cx - 7, y: cy - 5, kind: 'incudine' },
    { x: doorOf('casa').x - 1, y: doorOf('casa').y, kind: 'casa' },
    ...([
      { x: 78, y: 98, kind: 'terme' },
      { x: 30, y: 70, kind: 'altare', variant: 'forza' },
      { x: 58, y: 56, kind: 'altare', variant: 'vento' },
      { x: 112, y: 62, kind: 'altare', variant: 'pietra' },
      { x: 50, y: 22, kind: 'altare', variant: 'occhio' },
      { x: 96, y: 22, kind: 'altare', variant: 'furia' },
      { x: 116, y: 90, kind: 'calderone' },
      { x: 108, y: 26, kind: 'braciere' },
      { x: 44, y: 32, kind: 'tomo' },
      { x: 34, y: 34, kind: 'statua' },
      { x: 28, y: 22, kind: 'bara' },
      { x: 130, y: 36, kind: 'altare-sangue' },
    ] as PropSpot[]).map((p) => ({ ...p, x: sc(p.x), y: sc(p.y) })),
  ];
  // vasi sparsi
  for (let k = 0, tries = 0; k < 170 && tries < 8000; tries++) {
    const x = rng.int(4, OW_W - 5);
    const y = rng.int(4, OW_H - 5);
    if (!free(x, y) || near(x, y, props, 3) || near(x, y, npcs, 3)) continue;
    props.push({ x, y, kind: 'vaso' });
    k++;
  }
  for (const p of props) {
    tiles[idx(p.x, p.y)] = FLOOR;
    obj[idx(p.x, p.y)] = O.NULLA;
  }

  // 11. Campi di mostri, lontani dal villaggio e tra loro
  const camps: Camp[] = [];
  const want: Record<RegionId, number> = { villaggio: 0, prati: 30, bosco: 38, palude: 34, cimitero: 38, cenere: 38, dune: 30, gelo: 30, selva: 30 };
  for (const r of REGION_IDS) {
    const def = REGIONS[r];
    for (let k = 0, tries = 0; k < want[r] && tries < 12000; tries++) {
      const x = rng.int(4, OW_W - 5);
      const y = rng.int(4, OW_H - 5);
      if (REGION_IDS[region[idx(x, y)]] !== r || !free(x, y)) continue;
      if (Math.hypot(x - VILLAGE.x, y - VILLAGE.y) < VILLAGE_R + 8) continue;
      if (near(x, y, camps, 8.5) || near(x, y, Object.values(LAIRS), 9) || near(x, y, npcs, 8)) continue;
      const n = rng.int(2, r === 'prati' ? 3 : 4);
      const enemies: string[] = [];
      for (let e = 0; e < n; e++) enemies.push(rng.pick(def.enemies));
      // un campo su quattro fuori dai prati ha un campione
      const elite = r !== 'prati' && rng.chance(0.28);
      camps.push({ id: camps.length, x, y, region: r, enemies, tier: def.tier, elite });
      k++;
    }
  }
  for (const [boss, l] of Object.entries(LAIRS)) camps.push({ id: camps.length, x: l.x, y: l.y, region: l.region, enemies: [boss], tier: REGIONS[l.region].tier + 1, boss });

  // 12. Forzieri: un numero fisso per regione, perché ciascuno custodisce un'arma
  const chests: { x: number; y: number }[] = [];
  const perRegion: Partial<Record<RegionId, number>> = { prati: 4, bosco: 5, palude: 4, cimitero: 4, cenere: 4, dune: 3, gelo: 3, selva: 3 };
  for (const r of REGION_IDS) {
    for (let k = 0, tries = 0; k < (perRegion[r] ?? 0) && tries < 6000; tries++) {
      const x = rng.int(4, OW_W - 5);
      const y = rng.int(4, OW_H - 5);
      if (REGION_IDS[region[idx(x, y)]] !== r || !free(x, y)) continue;
      if (near(x, y, chests, tries < 3000 ? 21 : 10) || near(x, y, props, 2) || near(x, y, npcs, 4)) continue;
      chests.push({ x, y });
      k++;
    }
  }

  // 12b. Altari con le armi leggendarie, vicino a tre luoghi notevoli
  const altars: WeaponAltar[] = [];
  const altarAt: [string, string][] = [
    ['lama-alba', 'torre'],
    ['bastone-stelle', 'lago-nero'],
    ['arco-vespro', 'quercia-cava'],
  ];
  for (const [arma, lid] of altarAt) {
    // davanti al luogo, verso sud: la camera guarda da sud e niente lo copre
    const l = landmarks.find((m) => m.id === lid)!;
    const cx = l.x;
    const cy = l.y + 5;
    let best: { x: number; y: number } | null = null;
    for (let r = 0; r <= 8 && !best; r++)
      for (let dy = -r; dy <= r && !best; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const x = cx + dx;
          const y = cy + dy;
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !free(x, y) || ground[idx(x, y)] === G.ACQUA) continue;
          if (near(x, y, props, 1.5) || near(x, y, chests, 2)) continue;
          best = { x, y };
          break;
        }
    if (best) {
      altars.push({ arma, ...best });
      obj[idx(best.x, best.y)] = O.NULLA;
      // niente alberi o massi tra l'altare e la camera
      for (let dy = 1; dy <= 3; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const x = best.x + dx;
          const y = best.y + dy;
          const o = obj[idx(x, y)];
          if (!inside(x, y, 1) || ground[idx(x, y)] === G.ACQUA) continue;
          if (o === O.QUERCIA || o === O.ABETE || o === O.SECCO || o === O.ROCCIA || o >= O.DECOR) {
            obj[idx(x, y)] = O.NULLA;
            tiles[idx(x, y)] = FLOOR;
          }
        }
    }
  }

  // 12c. Edifici in cui si entra: case abbandonate, chiese e torri, sparsi nelle regioni.
  //      Hanno un generatore a parte, così il resto della mappa resta com'era.
  const brng = new Rng(SEED ^ 0x0b1d);
  const buildings: Building[] = [];
  const BSIZE: Record<BuildingKind, [number, number]> = { rovina: [5, 4], chiesa: [6, 8], torre: [4, 4], grotta: [5, 3] };
  const BNAMES: Record<BuildingKind, string[]> = {
    rovina: ['Casa abbandonata', 'Fattoria in rovina', 'Casale bruciato', 'Rifugio del boscaiolo', 'Mulino diroccato', 'Locanda sventrata'],
    chiesa: ['Cappella del Vespro', 'Chiesa sconsacrata', 'Santuario dei Re', 'Pieve dimenticata'],
    torre: ['Torre di guardia', 'Torre dello stregone', 'Faro della palude', 'Torre di cenere'],
    grotta: ['Grotta'],
  };
  const plan: [RegionId, BuildingKind][] = [
    ['prati', 'rovina'], ['prati', 'rovina'], ['prati', 'chiesa'],
    ['bosco', 'rovina'], ['bosco', 'rovina'], ['bosco', 'torre'],
    ['palude', 'rovina'], ['palude', 'torre'], ['palude', 'chiesa'],
    ['cimitero', 'chiesa'], ['cimitero', 'rovina'], ['cimitero', 'torre'],
    ['cenere', 'torre'], ['cenere', 'rovina'],
    ['dune', 'rovina'], ['dune', 'chiesa'],
    ['gelo', 'torre'], ['gelo', 'rovina'],
    ['selva', 'rovina'], ['selva', 'torre'],
    // grotte: un dedalo di caverne con un boss nella sala in fondo
    ['bosco', 'grotta'], ['cenere', 'grotta'], ['dune', 'grotta'], ['cimitero', 'grotta'],
  ];
  const CAVES: Partial<Record<RegionId, { name: string; boss: string }>> = {
    bosco: { name: 'Antro del Troll', boss: 'boss-troll' },
    cenere: { name: 'Miniera dei Cristalli', boss: 'boss-cristallo' },
    dune: { name: 'Tana del Grande Verme', boss: 'boss-verme' },
    cimitero: { name: 'Crematorio di Ares', boss: 'boss-ares' },
  };
  /** nel sud gli edifici hanno nomi del posto */
  const SOUTH_NAME: Partial<Record<RegionId, Partial<Record<BuildingKind, string>>>> = {
    dune: { rovina: 'Carovanserraglio sepolto', chiesa: 'Tempio delle Sabbie' },
    gelo: { torre: 'Torre di Brina', rovina: 'Baita dei cacciatori' },
    selva: { rovina: 'Capanna dell’eremita', torre: 'Torre avvolta di funghi' },
  };
  const used: Record<BuildingKind, number> = { rovina: 0, chiesa: 0, torre: 0, grotta: 0 };
  for (const [r, kind] of plan) {
    const [w, h] = BSIZE[kind];
    for (let tries = 0; tries < 9000; tries++) {
      const x = brng.int(6, OW_W - w - 7);
      const y = brng.int(6, OW_H - h - 9);
      const dx = x + Math.floor(w / 2);
      const dy = y + h;
      if (REGION_IDS[region[idx(dx, dy)]] !== r) continue;
      if (Math.hypot(dx - VILLAGE.x, dy - VILLAGE.y) < VILLAGE_R + 10) continue;
      let ok = true;
      // niente acqua, ponti, rupi o sentieri sotto l'edificio; gli alberi in mezzo si tolgono
      for (let yy = y - 1; yy <= y + h + 2 && ok; yy++)
        for (let xx = x - 1; xx <= x + w; xx++) {
          const i = idx(xx, yy);
          const o = obj[i];
          if (!inside(xx, yy, 2) || ground[i] === G.ACQUA || ground[i] === G.PONTE || o === O.RUPE || o === O.CASA || o === O.EDIFICIO || o === O.RECINTO) ok = false;
          else if (yy < y + h && xx >= x && xx < x + w && keep[i]) ok = false;
        }
      // niente vasi, NPC o forzieri murati dentro l'edificio
      if (ok && [...props, ...npcs, ...chests].some((p) => p.x >= x - 1 && p.x <= x + w && p.y >= y - 1 && p.y <= y + h + 2)) ok = false;
      if (!ok) continue;
      // la porta deve dare su una zona già raggiungibile dal villaggio
      let reach = false;
      for (let yy = y + h; yy <= y + h + 3 && !reach; yy++) for (let xx = x - 1; xx <= x + w; xx++) if (inside(xx, yy) && d0[idx(xx, yy)] >= 0 && tiles[idx(xx, yy)] === FLOOR) reach = true;
      if (!reach) continue;
      const c = { x: dx, y: dy };
      if (near(c.x, c.y, buildings.map((b) => b.door), 26) || near(c.x, c.y, Object.values(LAIRS), 12) || near(c.x, c.y, chests, 4) || near(c.x, c.y, props, 3) || near(c.x, c.y, npcs, 8) || near(c.x, c.y, altars, 6)) continue;
      const cave = kind === 'grotta' ? CAVES[r] : undefined;
      const b: Building = { id: buildings.length, kind, name: cave?.name ?? SOUTH_NAME[r]?.[kind] ?? BNAMES[kind][used[kind]++ % BNAMES[kind].length], x, y, w, h, door: c, region: r, tier: REGIONS[r].tier + (cave ? 1 : 0), boss: cave?.boss };
      buildings.push(b);
      for (let yy = y; yy < y + h; yy++)
        for (let xx = x; xx < x + w; xx++) {
          const i = idx(xx, yy);
          obj[i] = O.EDIFICIO;
          tiles[i] = WALL;
          ground[i] = G.PIETRA;
        }
      // un bordo libero attorno ai muri, e il sagrato: terra battuta davanti alla porta, senza alberi
      for (let yy = y - 1; yy <= y + h; yy++)
        for (const xx of [x - 1, x + w]) {
          const i = idx(xx, yy);
          if (obj[i] < O.DECOR && obj[i] !== O.NULLA) obj[i] = O.NULLA;
          tiles[i] = ground[i] === G.ACQUA ? WALL : FLOOR;
        }
      for (let xx = x - 1; xx <= x + w; xx++) {
        const i = idx(xx, y - 1);
        if (obj[i] < O.DECOR && obj[i] !== O.NULLA) obj[i] = O.NULLA;
        tiles[i] = FLOOR;
      }
      for (let yy = y + h; yy <= y + h + 2; yy++)
        for (let xx = x - 1; xx <= x + w; xx++) {
          const i = idx(xx, yy);
          if (obj[i] && obj[i] !== O.EDIFICIO) obj[i] = O.NULLA;
          tiles[i] = FLOOR;
          if (yy <= y + h + 1 && Math.abs(xx - dx) <= 1) ground[i] = G.SENTIERO;
        }
      props.push({ x: dx, y: dy, kind: 'ingresso', bld: b.id, name: b.name });
      break;
    }
  }
  // niente campi di mostri attaccati alla porta di un edificio: i mostri stanno dentro
  for (let i = camps.length - 1; i >= 0; i--) if (!camps[i].boss && near(camps[i].x, camps[i].y, buildings.map((b) => b.door), 5)) camps.splice(i, 1);
  camps.forEach((c, i) => (c.id = i));

  // 12d. Bauli da saccheggiare: molti vicino ai campi (sorvegliati), altri nascosti in giro.
  //      Si svuotano e dopo un po' si riempiono di nuovo.
  const chestN: Partial<Record<RegionId, number>> = { prati: 11, bosco: 13, palude: 11, cimitero: 12, cenere: 12, dune: 10, gelo: 10, selva: 10 };
  let wk = 0;
  for (const r of REGION_IDS) {
    const n = chestN[r] ?? 0;
    const regionCamps = camps.filter((c) => c.region === r && !c.boss);
    for (let k = 0, tries = 0; k < n && tries < 8000; tries++) {
      let x: number;
      let y: number;
      let rich = false;
      const camp = k % 5 < 3 && regionCamps.length ? regionCamps[brng.int(0, regionCamps.length - 1)] : null;
      if (camp) {
        const a = brng.range(0, Math.PI * 2);
        x = Math.round(camp.x + Math.cos(a) * 2.5);
        y = Math.round(camp.y + Math.sin(a) * 2.5);
        rich = !!camp.elite;
      } else {
        x = brng.int(4, OW_W - 5);
        y = brng.int(4, OW_H - 5);
      }
      if (!inside(x, y, 3) || REGION_IDS[region[idx(x, y)]] !== r || !free(x, y) || ground[idx(x, y)] === G.ACQUA || ground[idx(x, y)] === G.PONTE) continue;
      const loot = props.filter((p) => p.kind === 'scrigno');
      if (near(x, y, loot, camp ? 9 : 13) || near(x, y, props, 2) || near(x, y, chests, 3) || near(x, y, npcs, 4) || near(x, y, buildings.map((b) => b.door), 3)) continue;
      props.push({ x, y, kind: 'scrigno', key: `w${wk++}`, tier: REGIONS[r].tier, rich, name: rich ? 'Scrigno del campione' : CHEST_NAME[r] });
      obj[idx(x, y)] = O.NULLA;
      k++;
    }
  }

  // 13. Oggetti delle missioni: fiori lunari nella palude, ossa antiche nel cimitero
  const items: QuestItemSpot[] = [];
  const scatter = (item: string, r: RegionId, n: number) => {
    for (let k = 0, tries = 0; k < n && tries < 3000; tries++) {
      const x = rng.int(4, OW_W - 5);
      const y = rng.int(4, OW_H - 5);
      if (REGION_IDS[region[idx(x, y)]] !== r || !free(x, y) || near(x, y, items, 7)) continue;
      items.push({ item, x, y });
      k++;
    }
  };
  scatter('fiore-lunare', 'palude', 11);
  scatter('osso-antico', 'cimitero', 10);
  scatter('pietra-brace', 'cenere', 9);
  scatter('cristallo-brina', 'gelo', 9);
  scatter('spora-lucente', 'selva', 9);

  // 13. Aggiunte che non usano il generatore casuale (così mappa, bauli e salvataggi restano uguali):
  //     una pietra del viaggio per regione, la bacheca degli incarichi e il falegname al villaggio.
  const taken = () => [...props, ...npcs, ...chests, ...buildings.map((b) => b.door)];
  const spotNear = (px: number, py: number, clear: number) => {
    const busy = taken();
    for (let r = 0; r <= 24; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const x = Math.round(px) + dx;
          const y = Math.round(py) + dy;
          if (!free(x, y) || ground[idx(x, y)] === G.ACQUA || ground[idx(x, y)] === G.TAVOLATO || near(x, y, busy, clear)) continue;
          // tutt'intorno libero: ci si gira attorno
          let ok = true;
          for (let oy = -1; oy <= 1 && ok; oy++) for (let ox = -1; ox <= 1 && ok; ox++) if (!free(x + ox, y + oy)) ok = false;
          if (ok) return { x, y };
        }
    return null;
  };
  // centro di ogni regione, poi la casella di sentiero più vicina (le pietre stanno lungo le strade)
  const sums = REGION_IDS.map(() => ({ x: 0, y: 0, n: 0 }));
  for (let y = 0; y < OW_H; y += 2)
    for (let x = 0; x < OW_W; x += 2) {
      const sm = sums[region[idx(x, y)]];
      sm.x += x;
      sm.y += y;
      sm.n++;
    }
  REGION_IDS.forEach((rid, ri) => {
    const sm = sums[ri];
    if (!sm.n) return;
    let ax = sm.x / sm.n;
    let ay = sm.y / sm.n;
    if (rid === 'villaggio') (ax = cx + 6), (ay = cy + 4);
    let best: { x: number; y: number } | null = null;
    let bd = 1e9;
    for (let y = Math.max(2, Math.floor(ay - 30)); y < Math.min(OW_H - 2, ay + 30); y++)
      for (let x = Math.max(2, Math.floor(ax - 30)); x < Math.min(OW_W - 2, ax + 30); x++) {
        if (region[idx(x, y)] !== ri || ground[idx(x, y)] !== G.SENTIERO) continue;
        const dd = Math.hypot(x - ax, y - ay);
        if (dd < bd) (bd = dd), (best = { x, y });
      }
    const at = spotNear(best ? best.x + 1 : ax, best ? best.y + 1 : ay, 3);
    if (at) props.push({ x: at.x, y: at.y, kind: 'pietra', name: rid });
  });
  // dentro il municipio: la bacheca degli incarichi, il tavolo delle mappe e l'albo degli eroi
  {
    const mu = houses.find((h) => h.shop === 'municipio')!;
    props.push({ x: mu.x + 1, y: mu.y + 2, kind: 'bacheca' }, { x: mu.x + 7, y: mu.y + 5, kind: 'mappe', name: 'Tavolo delle mappe' }, { x: mu.x + 1, y: mu.y + 5, kind: 'albo', name: 'Albo degli eroi' });
  }

  // 15. Strade e sentieri sempre liberi: ogni oggetto che ci sta sopra (o la tocca) si sposta
  //     di lato, sulla casella libera più vicina accanto alla strada. Restano dove sono solo i pezzi
  //     della piazza (fontana, pozzo, incudine) e le porte di case ed edifici.
  {
    const ROAD = (x: number, y: number) => inside(x, y) && (ground[idx(x, y)] === G.SENTIERO || ground[idx(x, y)] === G.PONTE);
    const touchesRoad = (x: number, y: number) => ROAD(x, y) || ROAD(x + 1, y) || ROAD(x - 1, y) || ROAD(x, y + 1) || ROAD(x, y - 1);
    const stays = new Set(['fontana', 'pozzo', 'incudine', 'casa', 'ingresso', 'bacheca', 'mappe', 'albo']);
    const all: { x: number; y: number }[] = [...props, ...chests, ...npcs];
    const okSpot = (x: number, y: number, self: { x: number; y: number }) =>
      free(x, y) && !touchesRoad(x, y) && ground[idx(x, y)] !== G.ACQUA && ground[idx(x, y)] !== G.PIAZZA && ground[idx(x, y)] !== G.TAVOLATO && !all.some((o) => o !== self && Math.abs(o.x - x) <= 1 && Math.abs(o.y - y) <= 1);
    const moveOff = (it: { x: number; y: number }) => {
      for (let r = 1; r <= 8; r++)
        for (let dy = -r; dy <= r; dy++)
          for (let dx = -r; dx <= r; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
            const x = it.x + dx, y = it.y + dy;
            if (!okSpot(x, y, it)) continue;
            it.x = x;
            it.y = y;
            tiles[idx(x, y)] = FLOOR;
            obj[idx(x, y)] = O.NULLA;
            return;
          }
    };
    // alberi, rocce, recinti e cespugli rimasti sulla strada si tolgono (case ed edifici no)
    for (let i = 0; i < ground.length; i++)
      if ((ground[i] === G.SENTIERO || ground[i] === G.PONTE) && obj[i] !== O.NULLA && obj[i] !== O.CASA && obj[i] !== O.EDIFICIO) {
        obj[i] = O.NULLA;
        tiles[i] = FLOOR;
      }
    for (const p of props) if (!stays.has(p.kind) && touchesRoad(p.x, p.y)) moveOff(p);
    for (const c of chests) if (touchesRoad(c.x, c.y)) moveOff(c);
    // niente che si incastra: attorno a oggetti, forzieri e abitanti non crescono alberi né rocce
    // (le chiome sono larghe più di una casella), e gli alberi non entrano nei muri delle case
    const BIG = new Set<number>([O.QUERCIA, O.ABETE, O.SECCO, O.ROCCIA, O.RUPE, O.CACTUS, O.PINO_NEVE, O.GHIACCIOLO, O.FUNGO_GIGANTE, O.LAPIDE, O.ROVINA, O.RECINTO]);
    const clearAround = (cx0: number, cy0: number, r: number) => {
      for (let y = cy0 - r; y <= cy0 + r; y++)
        for (let x = cx0 - r; x <= cx0 + r; x++) {
          if (!inside(x, y)) continue;
          const i = idx(x, y);
          if (BIG.has(obj[i]) || obj[i] >= O.DECOR) {
            obj[i] = O.NULLA;
            if (ground[i] !== G.ACQUA) tiles[i] = FLOOR;
          }
        }
    };
    for (const p of props) clearAround(p.x, p.y, p.kind === 'fontana' || p.kind === 'pietra' || p.kind === 'bacheca' ? 2 : 1);
    for (const c of chests) clearAround(c.x, c.y, 1);
    for (const n of npcs) clearAround(n.x, n.y, 1);
    for (let y = 1; y < OW_H - 1; y++)
      for (let x = 1; x < OW_W - 1; x++) {
        const i = idx(x, y);
        if (obj[i] !== O.QUERCIA && obj[i] !== O.ABETE && obj[i] !== O.SECCO && obj[i] !== O.PINO_NEVE && obj[i] !== O.FUNGO_GIGANTE) continue;
        let wall = false;
        for (let oy = -1; oy <= 1 && !wall; oy++) for (let ox = -1; ox <= 1 && !wall; ox++) if (obj[idx(x + ox, y + oy)] === O.CASA || obj[idx(x + ox, y + oy)] === O.EDIFICIO) wall = true;
        if (wall) {
          obj[i] = O.NULLA;
          tiles[i] = FLOOR;
        }
      }
  }

  // --- talenti e compagni ---
  // Ottavia la Serraglista: aggiunta per ultima (non sposta niente di quello già messo), vicino alla piazza.
  // Per spostarla basta cambiare il punto di partenza qui sotto.
  {
    const taken = [...props, ...chests, ...npcs, ...buildings.map((b) => b.door)];
    let spot: { x: number; y: number } | null = null;
    for (let r = 0; r <= 12 && !spot; r++)
      for (let dy = -r; dy <= r && !spot; dy++)
        for (let dx = -r; dx <= r && !spot; dx++) {
          const x = cx - 7 + dx;
          const y = cy + 2 + dy;
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !free(x, y) || ground[idx(x, y)] === G.ACQUA || obj[idx(x, y)] !== O.NULLA || near(x, y, taken, 2)) continue;
          spot = { x, y };
        }
    const s = spot ?? freeNear(cx - 7, cy + 2);
    npcs.push({ id: 'serraglista', x: s.x, y: s.y, face: 0.5 });
    tiles[idx(s.x, s.y)] = FLOOR;
    obj[idx(s.x, s.y)] = O.NULLA;
  }

  const d: OverworldData = {
    floor: 1,
    w: OW_W,
    h: OW_H,
    tiles,
    rooms: [],
    start,
    stairs: { x: -100, y: -100 },
    torches: [],
    chests,
    props,
    spawns: [],
    boss: false,
    theme: OW_THEME,
    ground,
    obj,
    region,
    camps,
    npcs,
    landmarks,
    houses,
    lamps,
    items,
    altars,
    buildings,
  };
  return d;
}

export function isOverworld(d: DungeonData): d is OverworldData {
  return 'camps' in d;
}

export function regionOf(d: OverworldData, x: number, z: number): RegionId {
  const tx = Math.max(0, Math.min(OW_W - 1, Math.floor(x)));
  const ty = Math.max(0, Math.min(OW_H - 1, Math.floor(z)));
  return REGION_IDS[d.region[idx(tx, ty)]];
}
