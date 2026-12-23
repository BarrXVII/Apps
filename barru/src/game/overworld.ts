// Le Terre di Pietranera: una mappa aperta fissa (stesso seme, stessa mappa) con un villaggio,
// cinque regioni, sentieri, un fiume con i ponti, campi di mostri, tane dei boss e NPC.
// Solo dati: il combattimento usa `tiles` (FLOOR = si cammina), la grafica usa `ground` e `obj`.
import { CHEST_NAME } from './items';
import { Rng } from './rng';
import { FLOOR, WALL, bfs, type DungeonData, type PropSpot, type Theme } from './dungeon';
import type { HouseShop } from './shops';
import { VEDETTA_SIDE, type Watchtower } from './vedetta';
import type { Mare } from './mare';
import type { AvampostoPosto } from './avamposti';
import { TANE, VC, valle, type Stato } from './valle';
import { STALLIERE, placeStable, type Stable } from './stalla';

/** settima mappa: ancora 1,3 per lato (più spazio in ogni regione, villaggio più grande) */
const K = 1.3;
/** ingrandimento rispetto alla seconda versione: 1,25 per lato nella terza, 1,2 nella quinta, 1,3 nella settima */
const F = 1.25 * 1.2 * K;
/** il mondo è 2,25 volte più grande per lato della prima versione (circa 5 volte l'area) */
const S = 1.5 * F;
const f = (v: number) => Math.round(v * F);
export const OW_W = 421;
/** la sesta mappa si allunga verso sud: dune, ghiacci e la selva delle spore */
export const OW_H = 452;
/** versione della mappa: se cambia, posizione salvata e forzieri aperti non valgono più */
export const MAP_VERSION = 22;
const SEED = 0x5eed_c41;

/** Terreno sotto i piedi. */
export const G = { ERBA: 0, SENTIERO: 1, ACQUA: 2, FANGO: 3, PIETRA: 4, CENERE: 5, PALUDE: 6, PONTE: 7, PIAZZA: 8, SABBIA: 9, NEVE: 10, GHIACCIO: 11, MUSCHIO: 12, TAVOLATO: 13, /** mare aperto e fondale (mare.ts) */ MARE: 14 } as const;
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
  /** pietre ritte del cerchio lunare (le disegna il posto segreto) */
  MENHIR: 16,
  /** pietre, conchiglie e palme delle isole: blocca il passo, la disegna render/isole.ts */
  MENHIR_MARE: 17,
  /** cinta, tende e tutto ciò che sta in piedi negli avamposti: li disegna render/avamposti.ts */
  AVAMPOSTO: 18,
  DECOR: 20,
  CESPUGLIO: 20,
  FIORI: 21,
  CANNE: 22,
  OSSA: 23,
  FUNGHI: 24,
  CUMULO: 25,
  SPORE: 26,
} as const;

export type RegionId = 'villaggio' | 'prati' | 'bosco' | 'palude' | 'cimitero' | 'cenere' | 'dune' | 'gelo' | 'selva' | 'mare' | 'valchiara' | 'santacroce' | 'borgobrace' | 'cadelponte' | 'mulini' | 'fontescura' | 'tollo' | 'malanome';
export const REGION_IDS: RegionId[] = ['villaggio', 'prati', 'bosco', 'palude', 'cimitero', 'cenere', 'dune', 'gelo', 'selva', 'mare', 'valchiara', 'santacroce', 'borgobrace', 'cadelponte', 'mulini', 'fontescura', 'tollo', 'malanome'];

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
  bosco: { id: 'bosco', name: 'Boschi di mezzo', tier: 2, enemies: ['lupo', 'ragno', 'pipistrello', 'cinghiale', 'lupo'], grass: '#3f5e2f', grass2: '#3a562c', fog: '#16201a' },
  palude: { id: 'palude', name: 'Palude Grigia', tier: 4, enemies: ['melma', 'annegato', 'rospo', 'sciamano', 'ragno'], grass: '#4f5a3a', grass2: '#485236', fog: '#1d2420' },
  cimitero: { id: 'cimitero', name: 'Cimitero dei Re', tier: 6, enemies: ['scheletro', 'arciere', 'fantasma', 'ghoul', 'ghoul'], grass: '#4a5040', grass2: '#43493b', fog: '#1a1a22' },
  cenere: { id: 'cenere', name: 'Picchi di Cenere', tier: 8, enemies: ['orco', 'diavoletto', 'golem-roccia', 'sciamano', 'diavoletto'], grass: '#5a4c44', grass2: '#52453e', fog: '#241814' },
  // le terre del sud, oltre i prati: si aprono dopo le Quattro Ombre
  dune: { id: 'dune', name: 'Dune di Sale', tier: 9, enemies: ['scorpione', 'mummia', 'scorpione', 'avvoltoio', 'mummia'], grass: '#c9a86a', grass2: '#c09e60', fog: '#3a2e1c' },
  gelo: { id: 'gelo', name: 'Ghiacci di Brinamorta', tier: 10, enemies: ['yeti', 'lupo-bianco', 'spirito-gelo', 'lupo-bianco', 'yeti'], grass: '#dde6ee', grass2: '#d2dde7', fog: '#2a3440' },
  selva: { id: 'selva', name: 'Selva delle Spore', tier: 12, enemies: ['fungo', 'falena', 'ragno-spore', 'fungo', 'falena'], grass: '#3b3352', grass2: '#362e4c', fog: '#1a1428' },
  // il mare a est e le sue isole (mare.ts): ogni isola ha il suo livello
  mare: { id: 'mare', name: 'Mare delle Nebbie', tier: 7, enemies: ['granchio'], grass: '#7c9448', grass2: '#728a42', fog: '#2c4a58' },
  // i sei borghi della valle (valle.ts)
  valchiara: { id: 'valchiara', name: 'Valchiara', tier: 1, enemies: ['topo', 'topo', 'topo', 'melma'], grass: '#7d8038', grass2: '#737634', fog: '#2c2a1c' },
  santacroce: { id: 'santacroce', name: 'Santa Croce', tier: 3, enemies: ['scheletro', 'scheletro', 'arciere', 'ghoul'], grass: '#56604a', grass2: '#4e5844', fog: '#20262c' },
  borgobrace: { id: 'borgobrace', name: 'Borgobrace', tier: 5, enemies: ['diavoletto', 'orco', 'diavoletto', 'ghoul'], grass: '#5a4c44', grass2: '#52453e', fog: '#2c1c18' },
  cadelponte: { id: 'cadelponte', name: 'Ca’ del Ponte', tier: 2, enemies: ['lupo', 'cinghiale', 'topo'], grass: '#5f7a40', grass2: '#58723c', fog: '#24302a' },
  tollo: { id: 'tollo', name: 'Tollo', tier: 1, enemies: [], grass: '#6b8a3e', grass2: '#638039', fog: '#2a3224' },
  mulini: { id: 'mulini', name: 'I Mulini', tier: 1, enemies: ['topo'], grass: '#768a40', grass2: '#6d803c', fog: '#2a3024' },
  malanome: { id: 'malanome', name: 'Malanome', tier: 7, enemies: ['fantasma'], grass: '#5a6458', grass2: '#525c52', fog: '#39424a' },
  fontescura: { id: 'fontescura', name: 'Fontescura', tier: 6, enemies: ['fantasma', 'ghoul', 'fantasma', 'scheletro'], grass: '#46564a', grass2: '#405046', fog: '#28323a' },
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
  /** dopo la Notte: vuota (chiusa e buia), rotta (senza tetto, ci si entra) o bruciata */
  stato?: Stato;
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

/** Bancarella della piazza del mercato: caselle piene (il banco), il mercante sta dietro. */
export interface Stall {
  kind: 'ambulante' | 'mercatino' | 'dispensa' | 'frutta';
  x: number;
  y: number;
  w: number;
  h: number;
  /** colore del tendone */
  color: string;
}

/** Punto panoramico: una panchina con la vista (si siede e la camera mostra il paesaggio). */
export interface Panorama {
  id: string;
  name: string;
  x: number;
  y: number;
  /** dove guarda chi si siede (come le sedie) */
  face: number;
  region: RegionId;
}

export type SecretKind = 'cascata' | 'cantina' | 'radura' | 'santuario' | 'eremita' | 'cerchio' | 'miraggio';

/** Posto segreto: si scopre entrandoci a piedi. */
export interface SecretSpot {
  id: string;
  kind: SecretKind;
  name: string;
  /** casella del cuore del posto (dove si scopre) */
  x: number;
  y: number;
  region: RegionId;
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
  // --- settima mappa ---
  /** la Torre dell'Infinito, appena fuori dal villaggio a nord-est: centro, angolo, misure e casella davanti alla porta */
  tower?: { x: number; y: number; x0: number; y0: number; w: number; h: number; door: { x: number; y: number } };
  /** bancarelle della piazza del mercato */
  stalls: Stall[];
  /** piazza del mercato (caselle, estremi compresi) */
  market: { x0: number; y0: number; x1: number; y1: number };
  /** arena dei duelli amichevoli: centro e raggio del recinto */
  arena: { x: number; y: number; r: number };
  panoramas: Panorama[];
  secrets: SecretSpot[];
  /** la Torre di Guardia del villaggio, con la terrazza e le due panchine panoramiche in cima */
  watchtower: Watchtower;
  /** il mare e le isole (solo nella mappa intera, quella di `overworld()`) */
  mare?: Mare;
  /** gli avamposti alleati (solo nella mappa intera) */
  avamposti?: AvampostoPosto[];
  /** la stalla delle cavalcature, col cortile e lo stalliere */
  stalla: Stable;
  /** l'orto condiviso accanto alla piazza: recinto, letti da coltivare e cancelletto (vedi orto.ts) */
  orto: OrtoSpot;
  /** il pozzo dei Fondatori, da cui si scende nei sotterranei */
  pozzo?: { x: number; y: number };
}

/** L'orto del villaggio: angolo e misure del recinto (compreso), letti 2×1 e varco a sud. */
export interface OrtoSpot {
  x0: number;
  y0: number;
  w: number;
  h: number;
  /** angolo in alto a sinistra di ogni letto (2 caselle × 1, piene: ci si gira attorno) */
  letti: { x: number; y: number }[];
  /** le due caselle del cancelletto */
  varco: { x: number; y: number };
}
export const ORTO_W = 13;
export const ORTO_H = 8;

const OW_THEME: Theme = { id: 'mondo', name: 'Terre di Pietranera', floor: '#5d7a3c', floor2: '#56723a', wall: '#3a3f33', wallTop: '#7a7f6c', fog: '#273024', light: '#ffd9a0' };

// Punti fissi della mappa
/** dov'è il villaggio nella mappa vecchia, da cui lo si ritaglia */
const VG0 = { x: 211, y: 240 };
export const VILLAGE = VC;
const sc = (v: number) => Math.round(v * S);
export const VILLAGE_R = 56;

/** Oggetti tondi e pieni del mondo aperto (raggio): ci si gira intorno, non ci si passa attraverso. */
export const TONDI: Partial<Record<PropSpot['kind'], number>> = { fontana: 0.86, pozzo: 0.55, incudine: 0.4 };

const tilesGente = new WeakMap<OverworldData, Uint8Array>();
/** Le caselle come le vede chi passeggia: attorno alla fontana si gira largo, senza sfiorare la vasca. */
export function caselleGente(d: OverworldData): Uint8Array {
  let t = tilesGente.get(d);
  if (!t) {
    t = Uint8Array.from(d.tiles);
    for (const p of d.props) {
      const r = TONDI[p.kind];
      if (!r) continue;
      const q = r > 0.7 ? 1 : 0;
      for (let y = p.y - q; y <= p.y + q; y++) for (let x = p.x - q; x <= p.x + q; x++) t[y * d.w + x] = WALL;
    }
    tilesGente.set(d, t);
  }
  return t;
}
/** Alberi e rocce: ingombrano più di una casella, quindi due di loro non stanno mai vicini. */
export const SOLID_NATURE = new Set<number>([O.QUERCIA, O.ABETE, O.SECCO, O.ROCCIA, O.CACTUS, O.PINO_NEVE, O.GHIACCIOLO, O.FUNGO_GIGANTE]);
const LAIRS0: Record<string, { x: number; y: number; region: RegionId }> = {
  'boss-ratto': { x: 60, y: 181, region: 'bosco' },
  'boss-ragno': { x: 368, y: 274, region: 'palude' },
  'boss-cavaliere': { x: 64, y: 48, region: 'cimitero' },
  'boss-golem': { x: 358, y: 44, region: 'cenere' },
  'boss-scorpione': { x: 218, y: 419, region: 'dune' },
  'boss-wyrm': { x: 60, y: 413, region: 'gelo' },
  'boss-spore': { x: 367, y: 416, region: 'selva' },
};

/** Le tane dei tre boss della valle (valle.ts). */
export const LAIRS = TANE;
/** nella valle non ci sono boss nelle grotte */
export const CAVE_BOSSES: Record<string, RegionId> = {};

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
  if (Math.hypot(x - VG0.x, y - VG0.y) < VILLAGE_R) return 'villaggio';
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
  return (cached ??= valle(generateOverworld(), VG0));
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
  disk(f(180), f(114), 19, (x, y, d) => {
    if (d + (noise(x / 3, y / 3) - 0.5) * 4 < 17) setG(x, y, G.ACQUA);
  });
  // stagni sparsi nella palude
  for (let k = 0; k < 46; k++) {
    const cx = rng.int(f(153), f(207));
    const cy = rng.int(f(84), f(156));
    if (Math.hypot(cx - LAIRS0['boss-ragno'].x, cy - LAIRS0['boss-ragno'].y) < 8) continue;
    disk(cx, cy, rng.range(1.5, 3), (x, y) => setG(x, y, G.ACQUA));
  }
  // laghetto nei prati
  disk(f(84), f(146), 4.4, (x, y, d) => d + (noise(x, y) - 0.5) * 2 < 4.2 && setG(x, y, G.ACQUA));
  disk(f(40), f(128), 3.4, (x, y, d) => d + (noise(x, y) - 0.5) * 2 < 3.2 && setG(x, y, G.ACQUA));
  disk(f(176), f(40), 3.8, (x, y, d) => d + (noise(x, y) - 0.5) * 2 < 3.6 && setG(x, y, G.ACQUA));
  disk(f(30), f(70), 3.2, (x, y, d) => d + (noise(x, y) - 0.5) * 2 < 3 && setG(x, y, G.ACQUA));
  // stagni nuovi della settima mappa: nei prati a ovest, nel bosco, ai piedi dei picchi
  disk(f(50), f(150), 3.6, (x, y, d) => d + (noise(x / 2, y / 2) - 0.5) * 2 < 3.4 && setG(x, y, G.ACQUA));
  disk(f(122), f(60), 3, (x, y, d) => d + (noise(x / 2, y / 2) - 0.5) * 2 < 2.8 && setG(x, y, G.ACQUA));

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
  const cx = VG0.x;
  const cy = VG0.y;
  const pave = (x: number, y: number) => {
    if (!inside(x, y) || ground[idx(x, y)] === G.ACQUA) return;
    ground[idx(x, y)] = G.PIAZZA;
    keep[idx(x, y)] = 1;
  };
  disk(cx, cy, 12, pave);
  // vie a croce che escono dalla piazza fino al recinto
  for (let t = -VILLAGE_R; t <= VILLAGE_R; t++)
    for (let w = -1; w <= 1; w++) {
      pave(cx + t, cy + w);
      pave(cx + w, cy + t);
    }
  // dentro il recinto i sentieri di terra non tagliano più fra le case: restano le vie lastricate e
  // un anello lastricato lungo il recinto, dove ogni strada che arriva da fuori trova la sua porta
  const RING0 = VILLAGE_R - 3;
  disk(cx, cy, VILLAGE_R - 1.6, (x, y, dd) => {
    const i = idx(x, y);
    if (dd < RING0 && ground[i] === G.SENTIERO) {
      ground[i] = G.ERBA;
      keep[i] = 0;
    } else if (dd >= RING0) pave(x, y);
  });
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
    // settima mappa: il Serraglio (animali) a nord-est e la bottega di Fosco il cartografo a sud
    [38, -24, 9, 7, 0, 'serraglio'],
    [8, 38, 9, 7, 2, 'cartografo'],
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
    // il villaggio cresciuto: case nuove in un anello più largo, dentro il recinto
    [-30, -44, 5, 4, 0, 'pietra', 1, true],
    [-21, -47, 6, 4, 0, 'graticcio', 2, false],
    [-10, -49, 5, 4, 0, 'legno', 1, true],
    [-40, -33, 5, 4, 0, 'graticcio', 1, false],
    [-47, -23, 5, 4, 0, 'legno', 1, true],
    [-50, 12, 4, 3, 2, 'pietra', 1, false],
    [-46, 22, 5, 4, 2, 'graticcio', 2, true],
    [-38, 30, 4, 3, 2, 'legno', 1, false],
    [-30, 37, 5, 4, 2, 'pietra', 2, false],
    [-20, 41, 6, 4, 2, 'graticcio', 1, true],
    [-9, 45, 5, 4, 2, 'legno', 1, false],
    [22, 41, 5, 4, 2, 'graticcio', 1, true],
    [30, 32, 4, 3, 2, 'pietra', 1, false],
    [30, -35, 5, 4, 0, 'legno', 2, false],
  ];
  const roofs = ['#7a2e2a', '#3d5a3a', '#6b4a2a', '#5a3d6b', '#8a5a1a', '#2f4a6b', '#8a3a6a'];
  const walls = { graticcio: ['#a89878', '#9a8a6e'], pietra: ['#8a8478', '#7c776c'], legno: ['#7a5a3a', '#6a4c30'] };
  /**
   * vialetto lastricato dalla porta alla via più vicina: il percorso più corto (a croce) fra le
   * caselle libere, fino alla prima casella lastricata. Così ogni porta dà su una strada.
   */
  const walkway = (sx: number, sy: number) => {
    if (!inside(sx, sy)) return;
    const prev = new Map<number, number>();
    const start = idx(sx, sy);
    prev.set(start, -1);
    const q = [start];
    let goal = -1;
    for (let h = 0; h < q.length && goal < 0; h++) {
      const i = q[h];
      const x = i % OW_W;
      const y = (i - x) / OW_W;
      for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (!inside(nx, ny, 1) || Math.hypot(nx - cx, ny - cy) > VILLAGE_R + 18) continue;
        const j = idx(nx, ny);
        if (prev.has(j)) continue;
        const o = obj[j];
        if (ground[j] === G.ACQUA || ground[j] === G.TAVOLATO || (o && o < O.DECOR)) continue;
        prev.set(j, i);
        if (ground[j] === G.PIAZZA || (ground[j] === G.SENTIERO && Math.hypot(nx - cx, ny - cy) > VILLAGE_R)) {
          goal = j;
          break;
        }
        q.push(j);
      }
    }
    if (ground[start] === G.PIAZZA) return;
    for (let i = goal >= 0 ? prev.get(goal)! : -1; i >= 0; i = prev.get(i)!) {
      const x = i % OW_W;
      pave(x, (i - x) / OW_W);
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
  // 4b. Il villaggio della settima mappa: la piazza del mercato con le bancarelle a nord-est,
  //     l'arena dei duelli (un recinto tondo) a est e la Torre dell'Infinito appena fuori, a nord-est.
  const stalls: Stall[] = [];
  const market = { x0: cx + 2, y0: cy - 47, x1: cx + 24, y1: cy - 38 };
  for (let y = market.y0; y <= market.y1; y++) for (let x = market.x0; x <= market.x1; x++) pave(x, y);
  (
    [
      ['ambulante', '#c9502a'],
      ['mercatino', '#3a7a5a'],
      ['dispensa', '#c9a227'],
      ['frutta', '#7a3a6a'],
    ] as const
  ).forEach(([kind, color], k) => {
    const x = market.x0 + 4 + k * 5;
    const y = market.y0 + 1;
    stalls.push({ kind, x, y, w: 2, h: 1, color });
    for (let xx = x; xx < x + 2; xx++) obj[idx(xx, y)] = O.BANCO;
  });
  const arena = { x: cx + 42, y: cy + 18, r: 6.4 };
  disk(arena.x, arena.y, arena.r + 0.6, (x, y, d) => {
    const i = idx(x, y);
    keep[i] = 1;
    obj[i] = O.NULLA;
    if (d < arena.r - 0.5) ground[i] = G.SABBIA;
    // il recinto con l'entrata a nord, verso la via dell'est
    else if (!(y < arena.y && Math.abs(x - arena.x) <= 1)) obj[i] = O.RECINTO;
  });
  walkway(arena.x, Math.round(arena.y - arena.r - 1));
  // la Torre dell'Infinito: pianta 7×7, porta a sud, sagrato lastricato con la scalinata
  const tw7 = 7;
  const tower = { x: cx + 48, y: cy - 59, x0: cx + 45, y0: cy - 62, w: tw7, h: tw7, door: { x: cx + 48, y: cy - 55 } };
  for (let y = tower.y0 - 2; y <= tower.door.y + 4; y++)
    for (let x = tower.x0 - 3; x <= tower.x0 + tw7 + 2; x++) {
      const i = idx(x, y);
      obj[i] = O.NULLA;
      keep[i] = 1;
      ground[i] = G.PIETRA;
    }
  for (let y = tower.y0; y < tower.y0 + tw7; y++)
    for (let x = tower.x0; x < tower.x0 + tw7; x++) {
      const i = idx(x, y);
      obj[i] = O.EDIFICIO;
      keep[i] = 0;
    }
  // la strada della torre: dal mercato verso est, su fino alla porta, poi giù fino alla strada dei prati
  carvePath([[market.x1, cy - 42], [tower.door.x, cy - 42], [tower.door.x, tower.door.y + 1]]);
  carvePath([[tower.door.x, cy - 42], [cx + 62, cy - 25]]);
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
    // luoghi nuovi della settima mappa
    { id: 'cascata', name: 'Cascata dei Sussurri', x: 16, y: 96, region: 'bosco' },
    { id: 'menhir', name: 'Cerchio dei Menhir', x: 84, y: 58, region: 'prati' },
    { id: 'colle-vento', name: 'Colle del Vento', x: 62, y: 112, region: 'prati' },
    { id: 'relitto', name: 'Relitto di Sale', x: 58, y: 134, region: 'dune' },
    { id: 'gigante', name: 'Gigante di Ghiaccio', x: 42, y: 132, region: 'gelo' },
    { id: 'rupe-re', name: 'Rupe dei Re', x: 56, y: 40, region: 'cimitero' },
  ].map((l) => ({ ...l, x: sc(l.x), y: sc(l.y) })) as Landmark[];
  for (const l of Object.values(LAIRS0)) disk(l.x, l.y, 5.5, (x, y) => (keep[idx(x, y)] = 1));
  for (const l of landmarks) disk(l.x, l.y, 3, (x, y) => (keep[idx(x, y)] = 1));
  // monumenti dei luoghi nuovi: pietre ritte, relitto, gigante, statue dei re, mulino. Le caselle
  // MENHIR bloccano il passo; l'aspetto lo decide chi disegna (render/mondo.ts). Mai sulle strade.
  {
    const solid = (x: number, y: number) => {
      const g = ground[idx(x, y)];
      if (g === G.SENTIERO || g === G.PONTE || g === G.PIAZZA || g === G.ACQUA) return;
      obj[idx(x, y)] = O.MENHIR;
      keep[idx(x, y)] = 1;
    };
    const L = (id: string) => landmarks.find((l) => l.id === id)!;
    const mh = L('menhir');
    for (let k = 0; k < 7; k++) solid(Math.round(mh.x + Math.cos((k / 7) * Math.PI * 2 + 0.3) * 3.4), Math.round(mh.y + Math.sin((k / 7) * Math.PI * 2 + 0.3) * 3.4));
    const rl = L('relitto');
    for (let x = rl.x - 3; x <= rl.x + 3; x++) for (let y = rl.y - 2; y <= rl.y - 1; y++) solid(x, y);
    const gi = L('gigante');
    for (let x = gi.x - 1; x <= gi.x + 1; x++) for (let y = gi.y - 2; y <= gi.y - 1; y++) solid(x, y);
    const rr = L('rupe-re');
    for (const dx of [-3, 0, 3]) solid(rr.x + dx, rr.y - (dx ? 1 : 2));
    const cv = L('colle-vento');
    for (let x = cv.x; x <= cv.x + 1; x++) for (let y = cv.y - 2; y <= cv.y - 1; y++) solid(x, y);
  }
  // rovine della torre: un anello di muri con un'apertura a sud
  const tw = landmarks.find((l) => l.id === 'torre')!;
  disk(tw.x, tw.y, 3.6, (x, y, d) => {
    if (d > 2.6 && !(y > tw.y && Math.abs(x - tw.x) < 1.5)) obj[idx(x, y)] = O.ROVINA;
    else ground[idx(x, y)] = G.PIETRA;
  });
  // arena del cavaliere: lastricato
  disk(LAIRS0['boss-cavaliere'].x, LAIRS0['boss-cavaliere'].y, 5, (x, y) => setG(x, y, G.PIETRA));
  disk(LAIRS0['boss-golem'].x, LAIRS0['boss-golem'].y, 5, (x, y) => setG(x, y, G.PIETRA));
  // arene del sud: sabbia battuta, un lago di ghiaccio, un cerchio di muschio luminoso
  disk(LAIRS0['boss-scorpione'].x, LAIRS0['boss-scorpione'].y, 5, (x, y) => setG(x, y, G.PIETRA));
  disk(LAIRS0['boss-wyrm'].x, LAIRS0['boss-wyrm'].y, 5.5, (x, y) => setG(x, y, G.GHIACCIO));
  disk(LAIRS0['boss-spore'].x, LAIRS0['boss-spore'].y, 5, (x, y) => setG(x, y, G.MUSCHIO));
  // luoghi del sud: l'oasi con la pozza d'acqua, il lago ghiacciato su cui si cammina
  {
    const oa = landmarks.find((l) => l.id === 'oasi')!;
    disk(oa.x + 4, oa.y - 1, 2.8, (x, y, d) => d + (noise(x, y) - 0.5) * 1.6 < 2.6 && setG(x, y, G.ACQUA));
    const lg = landmarks.find((l) => l.id === 'lago-gelato')!;
    disk(lg.x, lg.y - 6, 8, (x, y, d) => d + (noise(x / 3, y / 3) - 0.5) * 3 < 7 && setG(x, y, G.GHIACCIO));
  }

  // 5b. Posti segreti: si scoprono entrandoci. Una grotta dietro la cascata, una cantina sotto una
  //     casa diroccata, una radura chiusa da rocce, un santuario sommerso, la capanna dell'eremita,
  //     un cerchio di pietre che si apre solo di notte o con la pioggia e una pozza tra le dune.
  const secrets: SecretSpot[] = [];
  {
    const setT = (x: number, y: number, g: number | null, o: number | null, k: 0 | 1) => {
      if (!inside(x, y, 3)) return;
      const i = idx(x, y);
      if (g !== null) ground[i] = g;
      if (o !== null) obj[i] = o;
      keep[i] = k;
    };
    const clear = (ax: number, ay: number, r: number) => disk(ax, ay, r, (x, y) => {
      const i = idx(x, y);
      if (!obj[i] && ground[i] !== G.ACQUA) keep[i] = 1;
    });
    const lmk = (id: string) => landmarks.find((l) => l.id === id)!;
    const ring = (ax: number, ay: number, r0: number, r1: number, gap: (x: number, y: number) => boolean) =>
      disk(ax, ay, r1, (x, y, dd) => {
        if (dd >= r0 && !gap(x, y)) setT(x, y, null, O.RUPE, 0);
      });
    const add = (id: string, kind: SecretKind, name: string, x: number, y: number) => secrets.push({ id, kind, name, x, y, region: regionAt(x, y, noise) });
    /** il posto più vicino al punto voluto dove il segreto non tocca strade, acqua, tane e luoghi notevoli */
    const findSpot = (px: number, py: number, r: number) => {
      const want = regionAt(px, py, noise);
      const bad = (ax: number, ay: number) => {
        if (!inside(ax, ay, r + 6) || regionAt(ax, ay, noise) !== want) return true;
        if (Object.values(LAIRS0).some((l) => Math.hypot(l.x - ax, l.y - ay) < r + 9)) return true;
        if (landmarks.some((l) => l.id !== 'cascata' && Math.hypot(l.x - ax, l.y - ay) < r + 6)) return true;
        if (secrets.some((q) => Math.hypot(q.x - ax, q.y - ay) < r + 16)) return true;
        let hit = false;
        disk(ax, ay, r + 2, (x, y) => {
          const g = ground[idx(x, y)];
          if (g === G.SENTIERO || g === G.PONTE || g === G.PIAZZA || g === G.ACQUA || g === G.TAVOLATO || obj[idx(x, y)] === O.CASA || obj[idx(x, y)] === O.EDIFICIO) hit = true;
        });
        return hit;
      };
      for (let rr = 0; rr <= 40; rr++)
        for (let dy = -rr; dy <= rr; dy++)
          for (let dx = -rr; dx <= rr; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== rr) continue;
            if (!bad(px + dx, py + dy)) return { x: px + dx, y: py + dy };
          }
      return { x: px, y: py };
    };
    // la cascata: una parete di roccia, la vasca davanti e la grotta nascosta dietro l'acqua
    {
      const L = lmk('cascata');
      const at = findSpot(L.x, L.y, 8);
      L.x = at.x;
      L.y = at.y + 3;
      const { x: lx, y: ly } = L;
      clear(lx, ly + 2, 7);
      for (let y = ly - 7; y <= ly - 2; y++) for (let x = lx - 5; x <= lx + 5; x++) setT(x, y, G.PIETRA, O.RUPE, 0);
      for (let y = ly - 5; y <= ly - 4; y++) for (let x = lx - 1; x <= lx + 1; x++) setT(x, y, G.PIETRA, O.NULLA, 1);
      setT(lx, ly - 3, G.PIETRA, O.NULLA, 1);
      setT(lx, ly - 2, G.PIETRA, O.NULLA, 1);
      for (let y = ly - 1; y <= ly + 1; y++) for (let x = lx - 3; x <= lx + 3; x++) setT(x, y, x === lx ? G.PIETRA : G.ACQUA, O.NULLA, 1);
      add('grotta-cascata', 'cascata', 'Grotta dietro la cascata', lx, ly - 4);
    }
    // la cantina: i muri di una casa crollata nei prati, con la botola in mezzo
    {
      const { x: ax, y: ay } = findSpot(sc(90), sc(98), 6);
      clear(ax, ay, 6);
      for (let y = ay - 2; y <= ay + 2; y++)
        for (let x = ax - 3; x <= ax + 3; x++) {
          const edge = Math.abs(x - ax) === 3 || Math.abs(y - ay) === 2;
          setT(x, y, G.PIETRA, edge && !(y === ay + 2 && x === ax) ? O.ROVINA : O.NULLA, 1);
        }
      add('cantina', 'cantina', 'Cantina del contrabbandiere', ax, ay);
    }
    // la radura nascosta: un anello di rocce muschiose con una sola fessura a sud
    {
      const { x: ax, y: ay } = findSpot(sc(12), sc(72), 9);
      clear(ax, ay, 9);
      disk(ax, ay, 4.4, (x, y) => setT(x, y, G.ERBA, (x + y) % 3 === 0 && (x !== ax || y < ay) ? O.FIORI : O.NULLA, 1));
      ring(ax, ay, 4.5, 6.4, (x, y) => x === ax && y > ay);
      for (let y = ay + 4; y <= ay + 10; y++) setT(ax, y, null, O.NULLA, 1);
      add('radura', 'radura', 'Radura nascosta', ax, ay);
    }
    // il santuario sommerso: un'isola in uno stagno, si arriva sulle pietre affioranti
    {
      const { x: ax, y: ay } = findSpot(sc(106), sc(112), 8);
      clear(ax, ay, 8);
      disk(ax, ay, 5, (x, y, dd) => setT(x, y, dd < 1.8 ? G.PIETRA : G.ACQUA, O.NULLA, 1));
      for (let y = ay + 1; y <= ay + 6; y++) setT(ax, y, G.PIETRA, O.NULLA, 1);
      add('santuario', 'santuario', 'Santuario sommerso', ax, ay);
    }
    // la capanna dell'eremita: su un pianoro chiuso dalle rocce dei picchi
    {
      const { x: ax, y: ay } = findSpot(sc(92), sc(8) + 4, 8);
      clear(ax, ay, 8);
      disk(ax, ay, 4.9, (x, y) => setT(x, y, G.CENERE, O.NULLA, 1));
      ring(ax, ay, 5, 6.5, (x, y) => x === ax && y > ay);
      for (let y = ay - 3; y <= ay - 2; y++) for (let x = ax - 1; x <= ax + 1; x++) setT(x, y, G.PIETRA, O.CASA, 0);
      for (let y = ay + 5; y <= ay + 10; y++) setT(ax, y, null, O.NULLA, 1);
      add('eremita', 'eremita', 'Capanna dell’eremita', ax, ay);
    }
    // il cerchio lunare: otto pietre ritte nella selva; si apre solo di notte o sotto la pioggia
    {
      const { x: ax, y: ay } = findSpot(sc(136), sc(124), 7);
      clear(ax, ay, 7);
      disk(ax, ay, 4.6, (x, y) => setT(x, y, G.MUSCHIO, O.NULLA, 1));
      for (let k = 0; k < 8; k++) setT(Math.round(ax + Math.cos((k / 8) * Math.PI * 2) * 3.6), Math.round(ay + Math.sin((k / 8) * Math.PI * 2) * 3.6), null, O.MENHIR, 0);
      add('cerchio-lunare', 'cerchio', 'Cerchio lunare', ax, ay);
    }
    // la pozza del miraggio: tra le rocce delle dune, con l'entrata a est
    {
      const { x: ax, y: ay } = findSpot(sc(84), sc(150) - 4, 8);
      clear(ax, ay, 8);
      disk(ax, ay, 3.9, (x, y) => setT(x, y, G.SABBIA, O.NULLA, 1));
      disk(ax, ay - 1.5, 1.5, (x, y) => setT(x, y, G.ACQUA, O.NULLA, 1));
      ring(ax, ay, 4, 5.5, (x, y) => y === ay && x > ax);
      for (let x = ax + 4; x <= ax + 10; x++) setT(x, ay, null, O.NULLA, 1);
      add('pozza-miraggio', 'miraggio', 'Pozza del miraggio', ax, ay + 1);
    }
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
  const start = { x: VG0.x, y: VG0.y + 3 };
  // tutto ciò che non si raggiunge dal villaggio diventa roccia: niente zone irraggiungibili
  const d0 = bfs({ w: OW_W, h: OW_H, tiles }, start.x, start.y);
  for (let i = 0; i < N; i++)
    // dietro i banconi delle botteghe non si arriva, ma resta pavimento
    if (tiles[i] === FLOOR && d0[i] < 0 && ground[i] !== G.TAVOLATO) {
      obj[i] = ground[i] === G.ACQUA ? obj[i] : O.ROCCIA;
      tiles[i] = WALL;
    }

  const free = (x: number, y: number) => inside(x, y, 1) && tiles[idx(x, y)] === FLOOR;
  /** il guardiano sta a bordo del sentiero, a ovest del ponte */
  const guardSpot = () => {
    const pl = landmarks.find((l) => l.id === 'ponte')!;
    let best = { x: pl.x - 4, y: pl.y + 2 };
    let bd = Infinity;
    for (let y = pl.y - 8; y <= pl.y + 8; y++)
      for (let x = pl.x - 12; x <= pl.x; x++) {
        // accanto al sentiero, non sopra: la strada resta libera
        const g0 = ground[idx(x, y)];
        if (!inside(x, y, 1) || g0 === G.SENTIERO || g0 === G.PONTE || g0 === G.ACQUA || tiles[idx(x, y)] !== FLOOR) continue;
        if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ax, ay]) => ground[idx(x + ax, y + ay)] === G.SENTIERO)) continue;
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
    keeper('cartografo', 'cartografo'),
    // settima mappa: i mercanti della piazza del mercato dietro le loro bancarelle, la custode del
    // Serraglio e il maestro d'arena all'entrata del recinto
    { id: 'ambulante', x: stalls[0].x, y: stalls[0].y - 1, face: 0 },
    { id: 'mercante', x: stalls[1].x + 1, y: stalls[1].y - 1, face: 0 },
    { id: 'cuoca', x: stalls[2].x, y: stalls[2].y - 1, face: 0 },
    keeper('serraglista', 'serraglio'),
    { id: 'arena', ...freeNear(arena.x - 3, Math.round(arena.y - arena.r - 2)), face: 0 },
    { id: 'bardo', ...freeNear(cx + 5, cy + 4), face: -0.6 },
    { id: 'ortensia', ...freeNear(cx - 18, cy + 24), face: 0.5 },
    { id: 'tito', ...freeNear(cx - 6, cy - 3), face: 1 },
    { id: 'cecilia', ...freeNear(cx + 8, cy + 9), face: 0.2 },
    { id: 'vedetta', ...freeNear(cx + 3, cy + VILLAGE_R - 4), face: 0 },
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
  // panchine del villaggio (attorno alla piazza, al mercato, all'arena) e dei punti panoramici
  const look = (x: number, y: number, tx: number, ty: number) => Math.atan2(tx - x, ty - y);
  const benchOk = (x: number, y: number) => {
    if (!free(x, y) || ground[idx(x, y)] === G.ACQUA || ground[idx(x, y)] === G.TAVOLATO) return false;
    for (let oy = -1; oy <= 1; oy++)
      for (let ox = -1; ox <= 1; ox++) {
        if (!free(x + ox, y + oy)) return false;
        const g = ground[idx(x + ox, y + oy)];
        if ((ox === 0 || oy === 0) && (g === G.SENTIERO || g === G.PONTE)) return false;
      }
    return !near(x, y, props, 2.2) && !near(x, y, npcs, 2.2);
  };
  const benchNear = (px: number, py: number, maxR = 10) => {
    for (let r = 0; r <= maxR; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && benchOk(px + dx, py + dy)) return { x: px + dx, y: py + dy };
    return null;
  };
  for (const [bx, by, tx, ty] of [
    [cx - 9, cy + 7, cx, cy],
    [cx + 9, cy - 7, cx, cy],
    [cx - 9, cy - 7, cx, cy],
    [cx + 10, cy + 4, cx, cy],
    [market.x0 + 7, market.y1, market.x0 + 7, market.y0],
    [market.x0 + 15, market.y1, market.x0 + 15, market.y0],
    [arena.x - 9, arena.y - 2, arena.x, arena.y],
    [arena.x - 9, arena.y + 3, arena.x, arena.y],
  ] as const) {
    const at = benchNear(bx, by, 3);
    if (at) props.push({ x: at.x, y: at.y, kind: 'sedia', name: 'Panchina', face: look(at.x, at.y, tx, ty) });
  }
  const panoramas: Panorama[] = [];
  {
    const L = (id: string) => landmarks.find((l) => l.id === id)!;
    const oa = L('oasi');
    const lg = L('lago-gelato');
    const cs = L('cascata');
    const views: [string, string, number, number, number, number][] = [
      ['lago-nero', 'Riva del Lago Nero', L('lago-nero').x, L('lago-nero').y, f(180), f(114)],
      ['colle-vento', 'Colle del Vento', L('colle-vento').x, L('colle-vento').y, L('colle-vento').x, L('colle-vento').y + 30],
      ['cascata', 'Vasca della cascata', cs.x + 3, cs.y + 4, cs.x, cs.y - 3],
      ['rupe-re', 'Rupe dei Re', L('rupe-re').x, L('rupe-re').y, L('rupe-re').x - 30, L('rupe-re').y - 20],
      ['cratere', 'Orlo del Cratere', L('cratere').x, L('cratere').y + 5, L('cratere').x, L('cratere').y],
      ['oasi', 'Palme dell’Oasi', oa.x, oa.y + 2, oa.x + 4, oa.y - 1],
      ['lago-gelato', 'Sponda del Lago Ghiacciato', lg.x, lg.y + 3, lg.x, lg.y - 6],
      ['fungo-antico', 'Ombra del Fungo Antico', L('fungo-antico').x, L('fungo-antico').y + 5, L('fungo-antico').x, L('fungo-antico').y],
      ['guado', 'Ponte del Guado', L('ponte').x - 5, L('ponte').y + 3, L('ponte').x, L('ponte').y],
      ['bastioni', 'Spalti della Torre', tower.door.x - 6, tower.door.y + 3, cx, cy],
      ['menhir', 'Cerchio dei Menhir', L('menhir').x, L('menhir').y + 5, L('menhir').x, L('menhir').y],
    ];
    for (const [id, name, ax, ay, tx, ty] of views) {
      const at = benchNear(ax, ay, 12);
      if (!at) continue;
      const face = look(at.x, at.y, tx, ty);
      panoramas.push({ id, name, x: at.x, y: at.y, face, region: REGION_IDS[region[idx(at.x, at.y)]] });
      props.push({ x: at.x, y: at.y, kind: 'sedia', name: 'Panchina panoramica', face, key: `pan:${id}` });
    }
  }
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
  const want: Partial<Record<RegionId, number>> = { villaggio: 0, prati: 42, bosco: 54, palude: 48, cimitero: 54, cenere: 54, dune: 43, gelo: 43, selva: 43, mare: 0 };
  for (const r of REGION_IDS) {
    const def = REGIONS[r];
    for (let k = 0, tries = 0; k < (want[r] ?? 0) && tries < 16000; tries++) {
      const x = rng.int(4, OW_W - 5);
      const y = rng.int(4, OW_H - 5);
      if (REGION_IDS[region[idx(x, y)]] !== r || !free(x, y)) continue;
      if (Math.hypot(x - VG0.x, y - VG0.y) < VILLAGE_R + 8) continue;
      if (near(x, y, camps, 8.5) || near(x, y, Object.values(LAIRS0), 9) || near(x, y, npcs, 8)) continue;
      const n = rng.int(2, r === 'prati' ? 3 : 4);
      const enemies: string[] = [];
      for (let e = 0; e < n; e++) enemies.push(rng.pick(def.enemies));
      // un campo su quattro fuori dai prati ha un campione
      const elite = r !== 'prati' && rng.chance(0.28);
      camps.push({ id: camps.length, x, y, region: r, enemies, tier: def.tier, elite });
      k++;
    }
  }
  for (const [boss, l] of Object.entries(LAIRS0)) camps.push({ id: camps.length, x: l.x, y: l.y, region: l.region, enemies: [boss], tier: REGIONS[l.region].tier + 1, boss });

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
    rovina: ['Casa abbandonata', 'Fattoria in rovina', 'Casale bruciato', 'Rifugio del boscaiolo', 'Mulino diroccato', 'Locanda sventrata', 'Granaio crollato', 'Cascina dei corvi'],
    chiesa: ['Cappella del Vespro', 'Chiesa sconsacrata', 'Santuario dei Re', 'Pieve dimenticata', 'Oratorio dei pellegrini', 'Abbazia in rovina', 'Eremo del silenzio'],
    torre: ['Torre di guardia', 'Torre dello stregone', 'Faro della palude', 'Torre di cenere', 'Torre del corvo', 'Torre spezzata'],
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
    // settima mappa: più rovine, torri e chiese, e grotte senza boss da esplorare
    ['prati', 'torre'], ['bosco', 'chiesa'], ['palude', 'rovina'], ['cimitero', 'rovina'], ['cenere', 'chiesa'],
    ['dune', 'torre'], ['gelo', 'chiesa'], ['selva', 'chiesa'], ['prati', 'rovina'],
    ['prati', 'grotta'], ['palude', 'grotta'], ['gelo', 'grotta'], ['selva', 'grotta'],
  ];
  const CAVES: Partial<Record<RegionId, { name: string; boss: string }>> = {
    bosco: { name: 'Antro del Troll', boss: 'boss-troll' },
    cenere: { name: 'Miniera dei Cristalli', boss: 'boss-cristallo' },
    dune: { name: 'Tana del Grande Verme', boss: 'boss-verme' },
    cimitero: { name: 'Crematorio di Ares', boss: 'boss-ares' },
  };
  /** grotte senza boss: un dedalo di caverne con i mostri della regione e i loro tesori */
  const OPEN_CAVES: Partial<Record<RegionId, string>> = { prati: 'Caverna del Vespro', palude: 'Grotta Allagata', gelo: 'Caverna di Brina', selva: 'Antro delle Spore' };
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
      if (Math.hypot(dx - VG0.x, dy - VG0.y) < VILLAGE_R + 10) continue;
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
      if (ok && [...props, ...npcs, ...chests, ...camps].some((p) => p.x >= x - 1 && p.x <= x + w && p.y >= y - 1 && p.y <= y + h + 2)) ok = false;
      if (!ok) continue;
      // la porta deve dare su una zona già raggiungibile dal villaggio
      let reach = false;
      for (let yy = y + h; yy <= y + h + 3 && !reach; yy++) for (let xx = x - 1; xx <= x + w; xx++) if (inside(xx, yy) && d0[idx(xx, yy)] >= 0 && tiles[idx(xx, yy)] === FLOOR) reach = true;
      if (!reach) continue;
      const c = { x: dx, y: dy };
      if (near(c.x, c.y, buildings.map((b) => b.door), 30) || near(c.x, c.y, secrets, 12) || near(c.x, c.y, landmarks, 7) || near(c.x, c.y, Object.values(LAIRS0), 12) || near(c.x, c.y, chests, 4) || near(c.x, c.y, props, 3) || near(c.x, c.y, npcs, 8) || near(c.x, c.y, altars, 6)) continue;
      const cave = kind === 'grotta' ? CAVES[r] : undefined;
      const openCave = kind === 'grotta' && !cave ? OPEN_CAVES[r] : undefined;
      const southName = SOUTH_NAME[r]?.[kind];
      const b: Building = { id: buildings.length, kind, name: cave?.name ?? openCave ?? (southName && !buildings.some((o) => o.name === southName) ? southName : undefined) ?? BNAMES[kind][used[kind]++ % BNAMES[kind].length], x, y, w, h, door: c, region: r, tier: REGIONS[r].tier + (cave ? 1 : 0), boss: cave?.boss };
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
  const chestN: Partial<Record<RegionId, number>> = { prati: 15, bosco: 18, palude: 15, cimitero: 17, cenere: 17, dune: 14, gelo: 14, selva: 14 };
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
    /** vie lastricate del villaggio (fuori dalla piazza della fontana): anche lì niente oggetti in mezzo */
    const street = (x: number, y: number) => ground[idx(x, y)] === G.PIAZZA && Math.hypot(x - cx, y - cy) > 12.5 && (Math.abs(x - cx) <= 1 || Math.abs(y - cy) <= 1 || Math.hypot(x - cx, y - cy) >= RING0 - 0.5);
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
    for (const p of props) if (!stays.has(p.kind) && (touchesRoad(p.x, p.y) || street(p.x, p.y))) moveOff(p);
    for (const c of chests) if (touchesRoad(c.x, c.y)) moveOff(c);
    // nessun abitante fermo in mezzo alla strada: un passo di lato, sul bordo
    for (const n of npcs) {
      if (!ROAD(n.x, n.y)) continue;
      let done = false;
      for (let r = 1; r <= 6 && !done; r++)
        for (let dy = -r; dy <= r && !done; dy++)
          for (let dx = -r; dx <= r && !done; dx++) {
            const x = n.x + dx, y = n.y + dy;
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !free(x, y) || ROAD(x, y) || ground[idx(x, y)] === G.ACQUA) continue;
            if (all.some((o) => o !== n && o.x === x && o.y === y)) continue;
            n.x = x;
            n.y = y;
            obj[idx(x, y)] = O.NULLA;
            done = true;
          }
    }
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

  // 16. La Torre di Guardia: nel villaggio, a nord-ovest della piazza, su un prato libero (mai su
  //     vie lastricate, sentieri o addosso alle case). Non usa il generatore casuale. La pianta è
  //     un anello di muri attorno a una terrazza 5×5 (da terra non ci si entra), con la scala
  //     esterna lungo il lato ovest: chi sale sta sulla terrazza, disegnato in quota (game/vedetta.ts).
  const watchtower = ((): Watchtower => {
    const S7 = VEDETTA_SIDE;
    const busy = [...props, ...npcs, ...chests, ...lamps, ...buildings.map((b) => b.door)];
    const ok = (x0: number, y0: number) => {
      if (Math.hypot(x0 + 3 - cx, y0 + 4 - cy) > VILLAGE_R - 8) return false;
      for (let y = y0 - 2; y <= y0 + S7 + 2; y++)
        for (let x = x0 - 3; x <= x0 + S7 + 1; x++) {
          if (!inside(x, y, 2)) return false;
          const i = idx(x, y);
          if (obj[i] === O.CASA || obj[i] === O.EDIFICIO || obj[i] === O.RECINTO || ground[i] === G.TAVOLATO) return false;
          // la pianta, la scala e un giro di erba attorno: tutto calpestabile e libero da oggetti
          if (x < x0 - 2 || x > x0 + S7 || y < y0 - 1 || y > y0 + S7 + 1) continue;
          const g = ground[i];
          if (tiles[i] !== FLOOR || (obj[i] && obj[i] < O.DECOR)) return false;
          if (g === G.PIAZZA || g === G.SENTIERO || g === G.PONTE || g === G.ACQUA) return false;
          if (busy.some((b) => b.x === x && b.y === y)) return false;
        }
      return true;
    };
    // vicino alla casa del giocatore, fra la via del nord e il recinto
    const want = { x: cx - 11, y: cy - 42 };
    let at = want;
    search: for (let r = 0; r <= 30; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          if (ok(want.x + dx, want.y + dy)) {
            at = { x: want.x + dx, y: want.y + dy };
            break search;
          }
        }
    const { x: x0, y: y0 } = at;
    // erba pulita attorno (niente fiori o cespugli che entrano nei muri)
    for (let y = y0 - 1; y <= y0 + S7 + 1; y++)
      for (let x = x0 - 2; x <= x0 + S7; x++) if (obj[idx(x, y)] >= O.DECOR) obj[idx(x, y)] = O.NULLA;
    for (let y = y0; y < y0 + S7; y++)
      for (let x = x0; x < x0 + S7; x++) {
        const i = idx(x, y);
        const ring = x === x0 || y === y0 || x === x0 + S7 - 1 || y === y0 + S7 - 1;
        ground[i] = G.PIETRA;
        keep[i] = 1;
        obj[i] = ring ? O.EDIFICIO : O.NULLA;
        tiles[i] = ring ? WALL : FLOOR;
      }
    // la scala esterna: un muro di pietra coi gradini sopra, lungo il lato ovest
    for (let y = y0 + 1; y < y0 + S7; y++) {
      const i = idx(x0 - 1, y);
      ground[i] = G.PIETRA;
      obj[i] = O.EDIFICIO;
      tiles[i] = WALL;
    }
    // il selciato ai piedi della scala
    for (let y = y0 + S7; y <= y0 + S7 + 1; y++) for (let x = x0 - 2; x <= x0; x++) ground[idx(x, y)] = G.PIETRA;
    const t: Watchtower = { name: 'Torre di Guardia', x0, y0, stairX: x0 - 1, foot: { x: x0 - 1, y: y0 + S7 }, top: { x: x0 + 1, y: y0 + 1 }, hatch: { x: x0, y: y0 + 1 } };
    tiles[idx(t.foot.x, t.foot.y)] = FLOOR;
    props.push({ x: t.foot.x, y: t.foot.y, kind: 'scala', name: t.name });
    props.push({ x: t.hatch.x, y: t.hatch.y, kind: 'botola', name: t.name });
    // le due panchine panoramiche in cima: una guarda il villaggio e la piazza, l'altra i prati del nord
    const look = (x: number, y: number, tx: number, ty: number) => Math.atan2(tx - x, ty - y);
    const views: [string, string, number, number, number][] = [
      ['torre-vedetta-villaggio', 'Torre di Guardia — Belvedere sul villaggio', x0 + 3, y0 + S7 - 2, look(x0 + 3, y0 + S7 - 2, cx, cy)],
      ['torre-vedetta-prati', 'Torre di Guardia — Vedetta sui prati del nord', x0 + 3, y0 + 1, Math.PI],
    ];
    for (const [id, name, x, y, face] of views) {
      panoramas.push({ id, name, x, y, face, region: 'villaggio' });
      props.push({ x, y, kind: 'sedia', name: 'Panchina panoramica', face, key: `pan:${id}` });
    }
    return t;
  })();

  // 17. La stalla (game/stalla.ts): su un prato libero fra la locanda e il Serraglio
  const stalla = (() => {
    const busy = [...props, ...npcs, ...chests, ...lamps];
    const s = placeStable({ x: cx + 26, y: cy - 30 }, {
      libera: (x, y) => {
        const i = idx(x, y);
        return inside(x, y, 2) && Math.hypot(x - cx, y - cy) < VILLAGE_R - 6 && tiles[i] === FLOOR && (!obj[i] || obj[i] >= O.DECOR) && ground[i] === G.ERBA && !busy.some((b) => b.x === x && b.y === y);
      },
      prato: (x, y) => {
        obj[idx(x, y)] = O.NULLA;
      },
      terra: (x, y) => {
        ground[idx(x, y)] = G.FANGO;
      },
      muro: (x, y) => {
        obj[idx(x, y)] = O.EDIFICIO;
        tiles[idx(x, y)] = WALL;
      },
      vialetto: (x, y) => {
        for (let k = 0; k < 14 && ground[idx(x, y + k)] !== G.PIAZZA; k++) {
          const i = idx(x, y + k);
          if (tiles[i] !== FLOOR || ground[i] === G.ACQUA) break;
          obj[i] = O.NULLA;
          ground[i] = G.PIAZZA;
        }
      },
    });
    npcs.push({ id: STALLIERE, x: s.npc.x, y: s.npc.y, face: 0 });
    return s;
  })();
  // 18. L'orto condiviso, su un prato libero a sud della piazza, vicino a Ortensia, e la bacheca della piazza (le
  //     stesse carte di quella del municipio). Niente numeri a caso: il resto della mappa non cambia.
  const { orto, board } = (() => {
    const busy = () => [...props, ...npcs, ...chests, ...lamps, ...buildings.map((b) => b.door)];
    /** rettangolo di prato: niente strade, piazze, acqua, case, recinti o oggetti */
    const lawn = (x0: number, y0: number, w: number, h: number) => {
      const b = busy();
      for (let y = y0; y < y0 + h; y++)
        for (let x = x0; x < x0 + w; x++) {
          const i = idx(x, y);
          const g = ground[i];
          if (!inside(x, y, 2) || tiles[i] !== FLOOR || (obj[i] && obj[i] < O.DECOR)) return false;
          if (g === G.PIAZZA || g === G.SENTIERO || g === G.PONTE || g === G.ACQUA || g === G.TAVOLATO || g === G.PIETRA) return false;
        }
      return !b.some((q) => q.x >= x0 && q.x < x0 + w && q.y >= y0 && q.y < y0 + h);
    };
    const find = (wx: number, wy: number, w: number, h: number) => {
      for (let r = 0; r <= 30; r++)
        for (let dy = -r; dy <= r; dy++)
          for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && lawn(wx + dx, wy + dy, w, h)) return { x: wx + dx, y: wy + dy };
      return { x: wx, y: wy };
    };
    // un giro di erba libera attorno al recinto
    const a = find(cx - 17, cy + 30, ORTO_W + 2, ORTO_H + 2);
    const x0 = a.x + 1;
    const y0 = a.y + 1;
    const varco = { x: x0 + 6, y: y0 + ORTO_H - 1 };
    const letti: { x: number; y: number }[] = [];
    for (const dy of [2, 5]) for (const dx of [1, 4, 7, 10]) letti.push({ x: x0 + dx, y: y0 + dy });
    for (let y = y0 - 1; y <= y0 + ORTO_H; y++)
      for (let x = x0 - 1; x <= x0 + ORTO_W; x++) {
        const i = idx(x, y);
        obj[i] = O.NULLA;
        const ring = (x === x0 || y === y0 || x === x0 + ORTO_W - 1 || y === y0 + ORTO_H - 1) && x >= x0 && y >= y0 && x < x0 + ORTO_W && y < y0 + ORTO_H;
        if (!ring || (y === varco.y && (x === varco.x || x === varco.x + 1))) continue;
        obj[i] = O.RECINTO;
        tiles[i] = WALL;
      }
    // i letti e i due angoli con la botte dell'acqua e lo spaventapasseri: pieni, li disegna render/orto.ts
    for (const l of letti) for (const dx of [0, 1]) (obj[idx(l.x + dx, l.y)] = O.EDIFICIO), (tiles[idx(l.x + dx, l.y)] = WALL);
    for (const x of [x0 + 1, x0 + ORTO_W - 2]) (obj[idx(x, y0 + 1)] = O.EDIFICIO), (tiles[idx(x, y0 + 1)] = WALL);
    // la bacheca guarda la piazza, su un pezzo di prato libero accanto alla via
    const b = find(cx + 4, cy - 13, 5, 3);
    for (let y = b.y; y < b.y + 3; y++) for (let x = b.x; x < b.x + 5; x++) obj[idx(x, y)] = O.NULLA;
    return { orto: { x0, y0, w: ORTO_W, h: ORTO_H, letti, varco } satisfies OrtoSpot, board: { x: b.x + 2, y: b.y + 1 } };
  })();
  props.push({ x: board.x, y: board.y, kind: 'bacheca', name: 'Bacheca della piazza' });
  // 19. Il pozzo dei Fondatori, su un prato a ovest della piazza: di lì si scende nei sotterranei (sotterranei.ts)
  const pozzo = (() => {
    const busy = [...props, ...npcs, ...chests, ...lamps, ...buildings.map((b) => b.door)];
    const buono = (x0: number, y0: number) => {
      if (Math.hypot(x0 - cx, y0 - cy) > VILLAGE_R - 6) return false;
      for (let y = y0 - 3; y <= y0 + 4; y++)
        for (let x = x0 - 3; x <= x0 + 3; x++) {
          const i = idx(x, y);
          const g = ground[i];
          if (!inside(x, y, 2) || tiles[i] !== FLOOR || (obj[i] && obj[i] < O.DECOR)) return false;
          if (g === G.PIAZZA || g === G.SENTIERO || g === G.PONTE || g === G.ACQUA || g === G.TAVOLATO || g === G.PIETRA || g === G.FANGO) return false;
          if (busy.some((q) => Math.abs(q.x - x) < 1 && Math.abs(q.y - y) < 1)) return false;
        }
      return true;
    };
    const want = { x: cx - 14, y: cy - 8 };
    for (let r = 0; r <= 34; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !buono(want.x + dx, want.y + dy)) continue;
          const p = { x: want.x + dx, y: want.y + dy };
          for (let y = p.y - 2; y <= p.y + 3; y++) for (let x = p.x - 2; x <= p.x + 2; x++) obj[idx(x, y)] = O.NULLA;
          for (let y = p.y - 1; y <= p.y + 1; y++) for (let x = p.x - 1; x <= p.x + 1; x++) (obj[idx(x, y)] = O.EDIFICIO), (tiles[idx(x, y)] = WALL);
          return p;
        }
    return undefined;
  })();
  if (pozzo) props.push({ x: pozzo.x, y: pozzo.y + 2, kind: 'fondatori', name: 'Pozzo dei Fondatori' });

  // le panchine panoramiche spostate dalle strade portano con sé il loro punto
  for (const pv of panoramas) {
    const b = props.find((p) => p.key === `pan:${pv.id}`);
    if (b) (pv.x = b.x), (pv.y = b.y);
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
    tower,
    stalls,
    market,
    arena,
    panoramas,
    secrets,
    watchtower,
    stalla,
    orto,
    pozzo,
  };
  return d;
}

export function isOverworld(d: DungeonData): d is OverworldData {
  return 'camps' in d;
}

export function regionOf(d: OverworldData, x: number, z: number): RegionId {
  const tx = Math.max(0, Math.min(d.w - 1, Math.floor(x)));
  const ty = Math.max(0, Math.min(d.h - 1, Math.floor(z)));
  return REGION_IDS[d.region[ty * d.w + tx]];
}
