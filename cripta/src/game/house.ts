// L'interno della casa del giocatore: una stanza grande in cui si cammina, con la camera da letto,
// il soggiorno col camino e la cucina. È una piccola mappa a sé: si entra dalla porta al villaggio
// e si esce dalla porta in basso. Niente mostri.
import type { SottoData } from './sotterranei';
import { FLOOR, WALL, type DungeonData, type PropSpot } from './dungeon';
import { POSTI_SALA, SALA_W, SALA_X, targheProps, type SalaData } from './sala';

/** la casa vera e propria (camera, soggiorno, cucina): i posti dei mobili stanno tutti qui */
export const HOME_W = 26;
/** con la sala dei trofei a est */
export const HOUSE_W = SALA_X + SALA_W + 1;
export const HOUSE_H = 19;

export type FurnKind =
  | 'letto'
  | 'comodino'
  | 'armadio'
  | 'baule'
  | 'camino'
  | 'poltrona'
  | 'libreria'
  | 'bancone'
  | 'stufa'
  | 'credenza'
  | 'tavolo'
  | 'botti'
  | 'pianta'
  // edifici del mondo
  | 'panca'
  | 'altare'
  | 'candelabro'
  | 'colonna'
  | 'casse'
  | 'scala'
  | 'rastrelliera'
  | 'letto-rotto'
  | 'tavolo-rotto'
  | 'macerie'
  | 'braciere'
  | 'organo'
  | 'sarcofago'
  // mobili del falegname
  | 'trofeo'
  | 'manichino'
  | 'acquario'
  | 'statua';

/** Un mobile: occupa un rettangolo di caselle (pieno, non ci si passa) e guarda verso `face` (0 = sud). */
export interface Furn {
  kind: FurnKind;
  x: number;
  y: number;
  w: number;
  h: number;
  face?: number;
  /** colore del dettaglio (trofei) */
  color?: string;
  /** mobile comprato dal falegname */
  tag?: string;
}

/** Decorazioni su cui si cammina: tappeti, sedie, finestre sui muri. */
export interface Deco {
  kind: 'tappeto' | 'sedia' | 'finestra' | 'lanterna' | 'erbe' | 'quadro' | 'vetrata' | 'stendardo' | 'ragnatela' | 'ossa' | 'candele';
  x: number;
  y: number;
  w?: number;
  h?: number;
  color?: string;
  face?: number;
}

/** Che interno è: la casa del giocatore o un edificio del mondo. */
export type InteriorStyle = 'casa' | 'rovina' | 'chiesa' | 'torre' | 'grotta' | 'sotterraneo';

export interface HouseData extends DungeonData {
  house: true;
  style?: InteriorStyle;
  /** edifici del mondo: nome e indice nella mappa */
  name?: string;
  bld?: number;
  /** caselle di muro vero (i mobili sono pieni ma non sono muri) */
  walls: Uint8Array;
  furniture: Furn[];
  decor: Deco[];
  door: { x: number; y: number };
  /** la sala dei trofei: cosa è esposto (assente: piedistalli vuoti) */
  sala?: SalaData;
  /** un piano dei sotterranei: stanze e cose da disegnare */
  sotto?: SottoData;
}

export function isHouse(d: DungeonData): d is HouseData {
  return (d as HouseData).house === true;
}

let cached: HouseData | null = null;

export function generateHouse(): HouseData {
  if (cached) return cached;
  const W = HOUSE_W;
  const H = HOUSE_H;
  const tiles = new Uint8Array(W * H).fill(FLOOR);
  const walls = new Uint8Array(W * H);
  const wall = (x: number, y: number) => {
    tiles[y * W + x] = WALL;
    walls[y * W + x] = 1;
  };
  for (let x = 0; x < W; x++) wall(x, 0), wall(x, H - 1);
  for (let y = 0; y < H; y++) wall(0, y), wall(W - 1, y);
  // camera da letto in alto a sinistra: muro a destra e in basso, con due passaggi
  for (let y = 1; y <= 8; y++) if (y !== 5 && y !== 6) wall(9, y);
  for (let x = 1; x <= 9; x++) if (x !== 4 && x !== 5) wall(x, 8);
  // la vecchia parete est divide la cucina dalla sala dei trofei: un arco largo due caselle
  for (let y = 1; y < H - 1; y++) if (y !== 13 && y !== 14) wall(HOME_W - 1, y);
  // porta d'ingresso in basso, al centro
  const door = { x: 12, y: H - 1 };
  tiles[door.y * W + door.x] = FLOOR;
  tiles[door.y * W + door.x + 1] = FLOOR;
  walls[door.y * W + door.x] = 0;
  walls[door.y * W + door.x + 1] = 0;

  const furniture: Furn[] = [
    // camera da letto
    { kind: 'letto', x: 1, y: 1, w: 2, h: 3 },
    { kind: 'comodino', x: 3, y: 1, w: 1, h: 1 },
    { kind: 'armadio', x: 6, y: 1, w: 2, h: 1 },
    { kind: 'baule', x: 1, y: 5, w: 2, h: 1, face: Math.PI / 2 },
    // soggiorno: camino sul muro di fondo, due poltrone, la libreria
    { kind: 'camino', x: 12, y: 1, w: 3, h: 1 },
    { kind: 'poltrona', x: 11, y: 4, w: 1, h: 1, face: Math.PI * 0.8 },
    { kind: 'poltrona', x: 15, y: 4, w: 1, h: 1, face: -Math.PI * 0.8 },
    { kind: 'libreria', x: 1, y: 11, w: 1, h: 3 },
    // cucina in alto a destra
    { kind: 'bancone', x: 17, y: 1, w: 5, h: 1 },
    { kind: 'stufa', x: 22, y: 1, w: 2, h: 1 },
    { kind: 'credenza', x: 24, y: 2, w: 1, h: 3, face: -Math.PI / 2 },
    { kind: 'tavolo', x: 18, y: 8, w: 3, h: 2 },
    { kind: 'botti', x: 23, y: 15, w: 2, h: 2 },
    { kind: 'pianta', x: 10, y: 16, w: 1, h: 1 },
    { kind: 'pianta', x: 15, y: 16, w: 1, h: 1 },
    { kind: 'pianta', x: 8, y: 9, w: 1, h: 1 },
    // scrittoio col diario dei salvataggi, in camera
    { kind: 'comodino', x: 7, y: 6, w: 1, h: 1 },
    // il forziere senza fondo, contro la parete sinistra con il davanti verso la stanza
    { kind: 'baule', x: 1, y: 9, w: 1, h: 2, face: Math.PI / 2, tag: 'forziere' },
    // sala dei trofei: quattro bracieri lungo i lati, così la luce non copre i cimeli
    { kind: 'braciere', x: SALA_X, y: 5, w: 1, h: 1 },
    { kind: 'braciere', x: SALA_X + SALA_W - 1, y: 5, w: 1, h: 1 },
    { kind: 'braciere', x: SALA_X, y: 9, w: 1, h: 1 },
    { kind: 'braciere', x: SALA_X + SALA_W - 1, y: 9, w: 1, h: 1 },
  ];
  for (const p of POSTI_SALA) for (let y = p.y; y < p.y + p.h; y++) for (let x = p.x; x < p.x + p.w; x++) tiles[y * W + x] = WALL;
  for (const f of furniture) for (let y = f.y; y < f.y + f.h; y++) for (let x = f.x; x < f.x + f.w; x++) tiles[y * W + x] = WALL;

  const decor: Deco[] = [
    { kind: 'tappeto', x: 3, y: 3, w: 4, h: 3, color: '#7a2e3a' },
    { kind: 'tappeto', x: 10, y: 3, w: 7, h: 4, color: '#2e4a7a' },
    { kind: 'tappeto', x: 11, y: 14, w: 4, h: 3, color: '#6a5a2a' },
    { kind: 'sedia', x: 17, y: 8.5, face: Math.PI / 2 },
    { kind: 'sedia', x: 21, y: 8.5, face: -Math.PI / 2 },
    { kind: 'sedia', x: 19, y: 10, face: Math.PI },
    { kind: 'sedia', x: 18.5, y: 7, face: 0 },
    { kind: 'finestra', x: 4.5, y: 0 },
    { kind: 'finestra', x: 19.5, y: 0 },
    { kind: 'finestra', x: 0, y: 15, face: Math.PI / 2 },
    // sala dei trofei: la guida rossa fino a Barrù, un tappeto all'arco, luce dalla parete est
    { kind: 'tappeto', x: SALA_X + 6, y: 2.4, w: 3, h: 10.2, color: '#7a2430' },
    { kind: 'tappeto', x: SALA_X + 0.4, y: 12.4, w: 6.2, h: 3.2, color: '#2e4a5a' },
    { kind: 'finestra', x: W - 1, y: 7, face: -Math.PI / 2 },
    { kind: 'finestra', x: W - 1, y: 12, face: -Math.PI / 2 },
    { kind: 'lanterna', x: 13.5, y: 9.5 },
    { kind: 'lanterna', x: 19.5, y: 4.5 },
    { kind: 'lanterna', x: 4.5, y: 4.5 },
    { kind: 'erbe', x: 18.5, y: 0.5 },
    { kind: 'quadro', x: 10.5, y: 0 },
    { kind: 'quadro', x: 0, y: 3, face: Math.PI / 2 },
  ];

  // gli oggetti che si usano stanno davanti al loro mobile, dove arriva l'eroe
  const props: PropSpot[] = [
    { x: 3, y: 2, kind: 'letto' },
    { x: 13, y: 2, kind: 'camino' },
    { x: 19, y: 2, kind: 'cucina' },
    { x: 6, y: 2, kind: 'armadio' },
    { x: 3, y: 5, kind: 'baule' },
    { x: 2, y: 12, kind: 'libreria' },
    { x: 20, y: 11, kind: 'mappe' },
    { x: 6, y: 6, kind: 'diario' },
    { x: 22, y: 16, kind: 'botti' },
    { x: 2, y: 10, kind: 'forziere' },
    { x: 12, y: 17, kind: 'uscita' },
    ...targheProps(),
  ];

  cached = {
    house: true,
    floor: 1,
    w: W,
    h: H,
    tiles,
    walls,
    rooms: [{ x: 1, y: 1, w: W - 2, h: H - 2 }],
    start: { x: 12, y: 15 },
    // nessuna scala: fuori dalla mappa
    stairs: { x: -50, y: -50 },
    torches: [],
    chests: [],
    props,
    spawns: [],
    boss: false,
    theme: { id: 'casa', name: 'Casa tua', floor: '#7a5434', floor2: '#6e4b2e', wall: '#d8c8a8', wallTop: '#5a3a24', fog: '#120c08', light: '#ffc078' },
    furniture,
    decor,
    door,
  };
  return cached;
}
