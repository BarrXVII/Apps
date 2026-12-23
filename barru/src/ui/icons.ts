// Icone in pixel art degli oggetti della bisaccia, disegnate su una griglia 16×16 con luce in alto a
// sinistra e ombra in basso a destra (lo stesso rilievo del resto del gioco). Una per oggetto, in cache.
import { GINGILLI } from '../prima/gingilli';
import { ITEM_BY_ID } from '../game/items';

type Px = (x: number, y: number, c: string) => void;

const cache = new Map<string, string>();

/** Schiarisce o scurisce un colore esadecimale (f>0 verso il bianco, f<0 verso il nero). */
function shade(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)));
  return `#${ch.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/** Riempie una forma data da righe [y, x0, x1] con luce a sinistra, ombra a destra e contorno scuro. */
function blob(px: Px, rows: [number, number, number][], base: string) {
  const hi = shade(base, 0.35);
  const lo = shade(base, -0.35);
  const ink = shade(base, -0.7);
  const set = new Set(rows.flatMap(([y, a, b]) => Array.from({ length: b - a + 1 }, (_, i) => `${a + i},${y}`)));
  for (const [y, a, b] of rows)
    for (let x = a; x <= b; x++) {
      const edge = !set.has(`${x - 1},${y}`) || !set.has(`${x + 1},${y}`) || !set.has(`${x},${y - 1}`) || !set.has(`${x},${y + 1}`);
      if (edge) px(x, y, ink);
      else px(x, y, x - a < 2 || !set.has(`${x},${y - 2}`) ? hi : b - x < 2 || !set.has(`${x},${y + 2}`) ? lo : base);
    }
}

function bottle(px: Px, liquid: string, wide: boolean, stopper = '#8a5a2c') {
  // collo e tappo
  blob(px, [[1, 6, 9], [2, 6, 9]], stopper);
  blob(px, [[3, 6, 9], [4, 6, 9]], '#cfe6ee');
  const body: [number, number, number][] = wide
    ? [[5, 4, 11], [6, 3, 12], [7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 2, 13], [11, 2, 13], [12, 3, 12], [13, 4, 11], [14, 5, 10]]
    : [[5, 5, 10], [6, 4, 11], [7, 4, 11], [8, 4, 11], [9, 4, 11], [10, 4, 11], [11, 4, 11], [12, 4, 11], [13, 4, 11], [14, 5, 10]];
  blob(px, body, liquid);
  // riflesso sul vetro
  px(wide ? 4 : 5, 7, '#ffffff');
  px(wide ? 4 : 5, 8, '#ffffffaa');
  // bolle
  px(9, 10, shade(liquid, 0.6));
  px(8, 12, shade(liquid, 0.5));
}

function mug(px: Px, drink: string, wood = '#8a5a2c', foam = false) {
  blob(px, [[4, 3, 11], [5, 3, 11], [6, 3, 11], [7, 3, 11], [8, 3, 11], [9, 3, 11], [10, 3, 11], [11, 3, 11], [12, 3, 11], [13, 4, 10]], wood);
  // manico
  blob(px, [[6, 12, 14], [7, 13, 14], [8, 13, 14], [9, 13, 14], [10, 12, 14]], shade(wood, -0.1));
  // cerchi di ferro
  for (let x = 4; x <= 10; x++) {
    px(x, 6, '#5a5a66');
    px(x, 11, '#5a5a66');
  }
  // bevanda in cima
  for (let x = 4; x <= 10; x++) px(x, 4, foam ? '#fff6e0' : drink);
  if (foam) for (const x of [4, 6, 9]) px(x, 3, '#fff6e0');
}

function flask(px: Px, drink: string) {
  // borraccia di cuoio con tappo
  blob(px, [[1, 7, 8], [2, 7, 8]], '#5a3a1c');
  blob(px, [[3, 4, 11], [4, 3, 12], [5, 2, 13], [6, 2, 13], [7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 2, 13], [11, 3, 12], [12, 4, 11], [13, 5, 10]], '#9a6a3a');
  blob(px, [[6, 5, 10], [7, 4, 11], [8, 4, 11], [9, 5, 10]], drink);
  for (let x = 3; x <= 12; x++) px(x, 4, '#5a3a1c');
}

/** Un pesce crudo di profilo: corpo, coda, pinna, occhio e qualche scaglia lucida. */
function fish(px: Px, body: string, fin: string, spots?: string, glow?: string) {
  blob(px, [[5, 5, 9], [6, 3, 11], [7, 2, 12], [8, 2, 12], [9, 3, 11], [10, 5, 9]], body);
  blob(px, [[5, 13, 15], [6, 12, 14], [7, 12, 13], [8, 12, 13], [9, 12, 14], [10, 13, 15]], fin);
  blob(px, [[3, 6, 8], [4, 5, 9]], fin);
  blob(px, [[11, 7, 8], [12, 7, 8]], fin);
  px(4, 7, '#ffffff');
  px(4, 8, '#101018');
  for (const x of [6, 8, 10]) px(x, 9, shade(body, -0.25));
  if (spots) for (const [x, y] of [[6, 7], [9, 6], [10, 8], [7, 8]]) px(x, y, spots);
  if (glow) {
    px(3, 5, glow);
    px(2, 4, glow);
    px(1, 3, shade(glow, 0.5));
  }
}

/** Un piatto di coccio con sopra la pietanza e il vapore. */
function plate(px: Px, food: string, garnish: string) {
  blob(px, [[10, 1, 14], [11, 1, 14], [12, 2, 13], [13, 4, 11]], '#d8c8a8');
  blob(px, [[6, 4, 11], [7, 3, 12], [8, 3, 12], [9, 4, 11]], food);
  for (const [x, y] of [[5, 7], [8, 6], [10, 8]]) px(x, y, garnish);
  for (const [x, y] of [[5, 4], [6, 3], [9, 4], [10, 2], [8, 1]]) px(x, y, '#ffffffaa');
}

const DRAW: Record<string, (px: Px) => void> = {
  // ── gingilli ──
  bottone: (px) => { blob(px, [[4, 5, 10], [5, 4, 11], [6, 3, 12], [7, 3, 12], [8, 3, 12], [9, 3, 12], [10, 4, 11], [11, 5, 10]], '#4a78b0'); for (const [x, y] of [[6, 7], [9, 7], [6, 9], [9, 9]]) px(x, y, '#101828'); },
  cucchiaio: (px) => { blob(px, [[2, 9, 12], [3, 8, 13], [4, 8, 13], [5, 8, 12], [6, 8, 10]], '#c8d0d8'); for (const [x, y] of [[8, 7], [7, 8], [7, 9], [6, 10], [5, 11], [5, 12], [6, 13], [7, 13]]) px(x, y, '#8a949e'), px(x - 1, y, '#e8eef2'); },
  dado: (px) => { blob(px, [[3, 3, 12], [4, 3, 12], [5, 3, 12], [6, 3, 12], [7, 3, 12], [8, 3, 12], [9, 3, 12], [10, 3, 12], [11, 3, 12], [12, 3, 12]], '#efe6d0'); for (const x of [5, 10]) for (const y of [5, 10]) px(x, y, '#2a1a14'); },
  ditale: (px) => { blob(px, [[3, 6, 9], [4, 5, 10], [5, 5, 10], [6, 4, 11], [7, 4, 11], [8, 4, 11], [9, 4, 11], [10, 3, 12], [11, 3, 12]], '#b8c0c8'); for (const [x, y] of [[6, 6], [8, 6], [7, 8], [9, 8], [6, 9]]) px(x, y, '#5a646e'); },
  dente: (px) => blob(px, [[3, 4, 11], [4, 3, 12], [5, 3, 12], [6, 3, 12], [7, 4, 11], [8, 4, 11], [9, 4, 6], [10, 4, 6], [11, 5, 6], [9, 9, 11], [10, 9, 11], [11, 9, 10]], '#f6f0e0'),
  nastro: (px) => { blob(px, [[4, 2, 5], [5, 2, 6], [6, 2, 7], [7, 2, 6], [8, 2, 5]], '#c8323a'); blob(px, [[4, 10, 13], [5, 9, 13], [6, 8, 13], [7, 9, 13], [8, 10, 13]], '#c8323a'); blob(px, [[8, 6, 9], [9, 5, 10], [10, 4, 7], [11, 4, 6], [12, 3, 5]], '#a8222c'); for (let i = 0; i < 4; i++) px(9 + i, 10 + i, '#a8222c'), px(10 + i, 10 + i, '#7a1420'); },
  pipa: (px) => { blob(px, [[6, 10, 14], [7, 10, 14], [8, 10, 14], [9, 9, 14], [10, 8, 13], [11, 9, 12]], '#ece4d0'); for (let i = 0; i < 8; i++) px(1 + i, 6 + (i >> 1), '#c8bca0'), px(1 + i, 7 + (i >> 1), '#8a7e66'); px(12, 5, '#c8c8c8'); px(13, 3, '#d8d8d8'); },
  occhiali: (px) => { for (const c of [4, 11]) for (let a = 0; a < 16; a++) px(Math.round(c + Math.cos(a * 0.4) * 2.6), Math.round(8 + Math.sin(a * 0.4) * 2.6), '#c89a3a'); px(7, 7, '#c89a3a'); px(8, 7, '#c89a3a'); px(1, 6, '#8a6420'); px(14, 6, '#8a6420'); },
  carillon: (px) => { blob(px, [[7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 2, 13], [11, 2, 13], [12, 2, 13]], '#8a4a2a'); for (let x = 4; x < 12; x += 2) px(x, 9, '#ffd166'); blob(px, [[2, 7, 8], [3, 6, 9], [4, 6, 9], [5, 7, 8], [6, 5, 10]], '#f0b8c8'); },
  soldatino: (px) => { blob(px, [[1, 6, 9], [2, 6, 9], [3, 6, 9]], '#2a2a34'); blob(px, [[4, 6, 9], [5, 6, 9]], '#e8b48a'); blob(px, [[6, 4, 11], [7, 4, 11], [8, 5, 10], [9, 5, 10]], '#c8323a'); blob(px, [[10, 6, 9], [11, 6, 9], [12, 6, 9], [13, 5, 10]], '#3a4a7a'); },
  medaglione: (px) => { for (let i = 0; i < 5; i++) px(3 + i, 1 + i, '#c89a3a'), px(12 - i, 1 + i, '#c89a3a'); blob(px, [[6, 5, 10], [7, 4, 11], [8, 4, 11], [9, 4, 11], [10, 4, 11], [11, 5, 10], [12, 6, 9]], '#e8b83a'); for (const x of [6, 9]) px(x, 9, '#e8c4a0'), px(x, 8, '#5a3420'); },
  orologio: (px) => { px(7, 1, '#c89a3a'); px(8, 1, '#c89a3a'); blob(px, [[2, 6, 9], [3, 4, 11], [4, 3, 12], [5, 2, 13], [6, 2, 13], [7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 3, 12], [11, 4, 11], [12, 6, 9]], '#d8a83a'); blob(px, [[4, 5, 10], [5, 4, 11], [6, 4, 11], [7, 4, 11], [8, 4, 11], [9, 5, 10]], '#f4ecd8'); for (const [x, y] of [[7, 7], [7, 6], [7, 5], [8, 7], [9, 8]]) px(x, y, '#1a1210'); },
  'corona-latta': (px) => blob(px, [[3, 2, 2], [3, 7, 8], [3, 13, 13], [4, 2, 3], [4, 7, 8], [4, 12, 13], [5, 2, 4], [5, 6, 9], [5, 11, 13], [6, 2, 13], [7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 2, 13], [11, 2, 13]], '#c8c4a8'),
  uovo: (px) => { blob(px, [[2, 6, 9], [3, 5, 10], [4, 5, 10], [5, 4, 11], [6, 4, 11], [7, 3, 12], [8, 3, 12], [9, 3, 12], [10, 3, 12], [11, 4, 11], [12, 5, 10]], '#3a7ab8'); for (let x = 4; x < 12; x++) px(x, x % 2 ? 7 : 8, '#ffd166'); },
  anello: (px) => { for (let a = 0; a < 32; a++) for (const r of [3.6, 4.4]) px(Math.round(7.5 + Math.cos(a / 5) * r), Math.round(9.5 + Math.sin(a / 5) * r), r > 4 ? '#e8b83a' : '#a87a20'); blob(px, [[2, 6, 9], [3, 5, 10], [4, 6, 9]], '#cfefff'); },
  bustina: (px) => { blob(px, [[3, 4, 11], [4, 4, 11], [5, 3, 12], [6, 3, 12], [7, 3, 12], [8, 3, 12], [9, 3, 12], [10, 3, 12], [11, 3, 12], [12, 4, 11]], '#cfe4f0'); blob(px, [[7, 4, 11], [8, 4, 11], [9, 4, 11], [10, 4, 11], [11, 4, 11]], '#fbf8f0'); for (let x = 4; x < 12; x++) px(x, 3, '#d8483a'); },
  piuma: (px) => { blob(px, [[2, 10, 13], [3, 9, 13], [4, 8, 13], [5, 7, 12], [6, 6, 11], [7, 5, 10], [8, 5, 9], [9, 4, 7]], '#ff6fae'); for (let i = 0; i < 10; i++) px(11 - i, 4 + i, '#c83a7a'); },

  trota: (px) => fish(px, '#8aa86a', '#6a7a4a', '#d84a4a'),
  carpa: (px) => fish(px, '#c8a04a', '#a8783a'),
  luccio: (px) => fish(px, '#5a7a4a', '#3a5a2a', '#c8d88a'),
  anguilla: (px) => {
    blob(px, [[6, 1, 4], [7, 2, 8], [8, 6, 11], [9, 10, 14], [10, 13, 15]], '#3a4a2a');
    px(2, 6, '#ffd166');
  },
  'pesce-oasi': (px) => fish(px, '#e8c88a', '#c8a060', '#ffffff'),
  'salmone-brina': (px) => fish(px, '#e88a7a', '#9fd6ff', '#ffffff'),
  'pesce-lanterna': (px) => fish(px, '#3a5a6a', '#2a3a4a', '#d6ff7a', '#d6ff7a'),
  'carpa-dorata': (px) => fish(px, '#ffd23f', '#ff9a3c', '#fff6c0'),
  'trota-brace': (px) => plate(px, '#b8783a', '#5caf4a'),
  spiedini: (px) => {
    plate(px, '#c8904a', '#e8384f');
    for (let x = 2; x <= 13; x++) px(x, 7, '#8a5a2c');
  },
  'zuppa-pesce': (px) => {
    blob(px, [[6, 1, 14], [7, 1, 14], [8, 2, 13], [9, 2, 13], [10, 3, 12], [11, 4, 11], [12, 5, 10]], '#8a5a3a');
    for (let x = 3; x <= 12; x++) px(x, 6, x % 3 === 0 ? '#ffd166' : '#e8784a');
    for (const [x, y] of [[5, 4], [6, 3], [9, 4], [10, 2], [8, 1]]) px(x, y, '#ffffffaa');
  },
  'anguilla-fumo': (px) => plate(px, '#5a3a2a', '#c8a060'),
  'luccio-erbe': (px) => plate(px, '#8aa86a', '#4caf50'),
  'tajine-oasi': (px) => plate(px, '#e8a04a', '#ff6b2c'),
  'salmone-latte': (px) => plate(px, '#f2c0a8', '#ffffff'),
  'lanterna-fritta': (px) => plate(px, '#c8a04a', '#d6ff7a'),
  'piatto-reale': (px) => {
    plate(px, '#ffd23f', '#e8384f');
    px(7, 5, '#ffffff');
  },
  pozione: (px) => bottle(px, '#e8384f', false),
  'pozione-grande': (px) => bottle(px, '#c41e3a', true),
  'pozione-forza': (px) => bottle(px, '#ff6b2c', false, '#3a2a2a'),
  'pozione-pietra': (px) => bottle(px, '#8a9ab0', false, '#4a4a55'),
  'pozione-vento': (px) => bottle(px, '#7fd6ff', false, '#e8f6ff'),
  'pozione-furia': (px) => bottle(px, '#ffb347', true, '#8a1a1a'),
  'pozione-fiato': (px) => bottle(px, '#5ce88a', false),
  'elisir-fenice': (px) => {
    bottle(px, '#ffd23f', true, '#c41e3a');
    px(7, 9, '#ffffff');
    px(8, 8, '#fff6c0');
    px(9, 9, '#ff8a3c');
  },
  mela: (px) => {
    blob(px, [[1, 8, 8], [2, 8, 8]], '#5a3a1c');
    blob(px, [[2, 9, 11], [3, 10, 12]], '#4caf50');
    blob(px, [[4, 4, 7], [4, 9, 12], [5, 3, 13], [6, 2, 13], [7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 2, 13], [11, 3, 12], [12, 3, 12], [13, 4, 11], [14, 6, 9]], '#d62e3a');
  },
  pane: (px) => {
    blob(px, [[4, 5, 10], [5, 3, 12], [6, 2, 13], [7, 1, 14], [8, 1, 14], [9, 1, 14], [10, 1, 14], [11, 2, 13], [12, 3, 12]], '#b8783a');
    for (const x of [4, 7, 10]) {
      px(x, 6, '#e8c08a');
      px(x + 1, 7, '#e8c08a');
    }
  },
  funghi: (px) => {
    blob(px, [[3, 4, 9], [4, 2, 11], [5, 1, 12], [6, 1, 12], [7, 2, 11]], '#b0402a');
    blob(px, [[8, 5, 8], [9, 5, 8], [10, 5, 8], [11, 4, 9], [12, 4, 9]], '#e8dcc0');
    blob(px, [[7, 10, 13], [8, 9, 14], [9, 10, 13]], '#8a5a2c');
    blob(px, [[10, 11, 12], [11, 11, 12], [12, 11, 12], [13, 10, 13]], '#e8dcc0');
    px(4, 5, '#fff2d0');
    px(8, 5, '#fff2d0');
  },
  formaggio: (px) => {
    blob(px, [[4, 9, 12], [5, 6, 13], [6, 4, 13], [7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 2, 13], [11, 2, 13], [12, 2, 13]], '#f2c84a');
    for (const [x, y] of [[5, 9], [9, 8], [11, 11], [6, 11]]) px(x, y, '#b8862a');
  },
  pesce: (px) => {
    blob(px, [[5, 4, 9], [6, 2, 11], [7, 1, 12], [8, 1, 12], [9, 2, 11], [10, 4, 9]], '#c08a5a');
    blob(px, [[5, 13, 14], [6, 12, 14], [7, 12, 13], [8, 12, 13], [9, 12, 14], [10, 13, 14]], '#8a5a3a');
    px(3, 7, '#1a1a1a');
    for (const x of [5, 7, 9]) px(x, 8, '#8a5a3a');
  },
  torta: (px) => {
    blob(px, [[4, 3, 12], [5, 2, 13], [6, 2, 13]], '#ffd23f');
    blob(px, [[7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 2, 13], [11, 2, 13], [12, 3, 12]], '#c88a4a');
    for (const x of [3, 6, 9, 12]) px(x, 7, '#ffd23f');
    px(7, 3, '#e8384f');
    px(8, 2, '#4caf50');
  },
  carne: (px) => {
    blob(px, [[3, 5, 10], [4, 3, 12], [5, 2, 12], [6, 2, 12], [7, 2, 12], [8, 3, 11], [9, 4, 10]], '#a8462a');
    blob(px, [[9, 10, 11], [10, 11, 12], [11, 12, 13], [12, 12, 14], [13, 13, 14]], '#f2ead8');
    px(5, 5, '#ff8a5c');
    px(8, 6, '#ff8a5c');
  },
  stufato: (px) => {
    blob(px, [[6, 1, 14], [7, 1, 14], [8, 2, 13], [9, 2, 13], [10, 3, 12], [11, 4, 11], [12, 5, 10]], '#6a6a76');
    for (let x = 3; x <= 12; x++) px(x, 6, x % 3 === 0 ? '#e8a04a' : '#a8462a');
    px(5, 6, '#5caf4a');
    // vapore
    for (const [x, y] of [[5, 4], [6, 3], [9, 4], [10, 2], [8, 1]]) px(x, y, '#ffffffaa');
  },
  acqua: (px) => flask(px, '#7fd6ff'),
  latte: (px) => mug(px, '#fff6e0', '#d8d0c0'),
  sidro: (px) => mug(px, '#e8a04a', '#8a5a2c', true),
  tisana: (px) => mug(px, '#5ce88a', '#c8b89a'),
  vino: (px) => bottle(px, '#7a1a3a', false, '#3a2a1a'),
  idromele: (px) => mug(px, '#f2c84a', '#6a4428', true),
  infuso: (px) => flask(px, '#c77dff'),
  // ── ingredienti e piatti nuovi della cucina ──
  uova: (px) => {
    blob(px, [[4, 4, 6], [5, 3, 7], [6, 3, 7], [7, 3, 7], [8, 4, 6]], '#f2e6cc');
    blob(px, [[6, 8, 11], [7, 7, 12], [8, 7, 12], [9, 7, 12], [10, 7, 12], [11, 8, 11]], '#e8c89a');
    blob(px, [[10, 2, 5], [11, 2, 6], [12, 2, 6], [13, 3, 5]], '#f8f0e0');
  },
  farina: (px) => {
    blob(px, [[2, 6, 9], [3, 5, 10], [4, 6, 9]], '#c8a878');
    blob(px, [[5, 4, 11], [6, 3, 12], [7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 2, 13], [11, 2, 13], [12, 3, 12], [13, 4, 11]], '#e8dcc0');
    for (const x of [6, 7, 8, 9]) px(x, 9, '#b8a070');
  },
  erbe: (px) => {
    blob(px, [[2, 7, 8], [3, 6, 9], [4, 5, 10], [5, 4, 11], [6, 4, 11], [7, 5, 10], [8, 6, 9]], '#4caf50');
    blob(px, [[9, 7, 8], [10, 7, 8], [11, 7, 8], [12, 7, 8], [13, 6, 9]], '#6a8a3a');
    for (const [x, y] of [[5, 5], [9, 4], [7, 3]]) px(x, y, '#a8f070');
    px(6, 9, '#c8a060');
    px(9, 9, '#c8a060');
  },
  cipolla: (px) => {
    blob(px, [[1, 7, 8], [2, 7, 8], [3, 6, 9]], '#6a8a3a');
    blob(px, [[4, 5, 10], [5, 3, 12], [6, 2, 13], [7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 3, 12], [11, 4, 11], [12, 6, 9]], '#a83a6a');
    for (let y = 5; y <= 10; y++) px(7, y, '#d87aa0');
  },
  miele: (px) => {
    blob(px, [[2, 4, 11], [3, 4, 11]], '#c84a3a');
    blob(px, [[4, 3, 12], [5, 2, 13], [6, 2, 13], [7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 2, 13], [11, 2, 13], [12, 3, 12]], '#e89a2a');
    blob(px, [[7, 5, 10], [8, 5, 10], [9, 5, 10]], '#f2e6cc');
  },
  spezie: (px) => {
    blob(px, [[3, 3, 12], [4, 2, 13], [5, 2, 13]], '#8a5a2c');
    blob(px, [[6, 3, 12], [7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 3, 12], [11, 4, 11]], '#5a3a6a');
    for (const [x, y] of [[4, 4], [7, 3], [10, 4], [6, 5], [11, 5]]) px(x, y, ['#e84a2a', '#ffd23f', '#c86a2a'][(x + y) % 3]);
  },
  // ── dall'orto ──
  carota: (px) => {
    blob(px, [[1, 5, 6], [1, 9, 11], [2, 5, 7], [2, 9, 10], [3, 6, 9], [4, 6, 9]], '#5caf4a');
    blob(px, [[5, 5, 10], [6, 4, 11], [7, 4, 11], [8, 5, 11], [9, 5, 10], [10, 6, 10], [11, 6, 9], [12, 7, 9], [13, 7, 8], [14, 7, 7]], '#f08a2e');
    for (const [x, y] of [[8, 7], [9, 7], [6, 9], [7, 9], [8, 11]]) px(x, y, '#b85a18');
  },
  pomodoro: (px) => {
    blob(px, [[4, 4, 11], [5, 3, 12], [6, 2, 13], [7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 2, 13], [11, 3, 12], [12, 4, 11], [13, 6, 9]], '#e0402e');
    for (const [x, y] of [[7, 2], [8, 2], [7, 3], [8, 3], [5, 4], [6, 4], [7, 4], [8, 4], [9, 4], [10, 4], [6, 5], [9, 5]]) px(x, y, '#4a9a3a');
    px(4, 7, '#ffb8a0');
    px(5, 6, '#ffb8a0');
  },
  fragole: (px) => {
    blob(px, [[4, 2, 8], [5, 1, 9], [6, 1, 9], [7, 2, 8], [8, 3, 7], [9, 4, 6], [10, 5, 5]], '#e0303a');
    blob(px, [[7, 8, 13], [8, 7, 14], [9, 7, 14], [10, 8, 13], [11, 9, 12], [12, 10, 11], [13, 10, 10]], '#d02434');
    for (const [x, y] of [[3, 5], [6, 5], [5, 7], [9, 9], [12, 9], [11, 11], [10, 10]]) px(x, y, '#ffe08a');
    for (const [x, y] of [[3, 3], [4, 3], [5, 3], [6, 3], [7, 3], [5, 2], [9, 6], [10, 6], [11, 6], [12, 6], [11, 5]]) px(x, y, '#4a9a3a');
  },
  cavolo: (px) => {
    blob(px, [[2, 6, 9], [3, 4, 11], [4, 3, 12], [5, 2, 13], [6, 1, 14], [7, 1, 14], [8, 1, 14], [9, 1, 14], [10, 2, 13], [11, 3, 12], [12, 4, 11], [13, 6, 9]], '#3f8a5c');
    blob(px, [[5, 6, 10], [6, 5, 11], [7, 5, 11], [8, 5, 11], [9, 6, 10], [10, 7, 9]], '#8ad0a0');
    for (const [x, y] of [[3, 6], [4, 7], [12, 6], [11, 5], [3, 10], [12, 10], [7, 3], [8, 4], [8, 12], [8, 11]]) px(x, y, '#b8ecc8');
  },
  zucca: (px) => {
    blob(px, [[1, 8, 9], [2, 7, 8], [3, 7, 8]], '#5a8a3a');
    blob(px, [[4, 4, 11], [5, 2, 13], [6, 1, 14], [7, 1, 14], [8, 1, 14], [9, 1, 14], [10, 1, 14], [11, 2, 13], [12, 3, 12], [13, 5, 10]], '#f0902a');
    for (let y = 5; y <= 12; y++) for (const x of [4, 7, 8, 11]) px(x, y, x === 7 ? '#ffc070' : '#b85e14');
  },
  'insalata-orto': (px) => plate(px, '#6ac84a', '#e0402e'),
  minestrone: (px) => {
    blob(px, [[6, 1, 14], [7, 1, 14], [8, 2, 13], [9, 2, 13], [10, 3, 12], [11, 4, 11], [12, 5, 10]], '#7a4a2e');
    for (let x = 3; x <= 12; x++) px(x, 6, ['#e0a040', '#5caf4a', '#f08a2e'][x % 3]);
    for (const [x, y] of [[5, 4], [6, 3], [9, 4], [10, 2]]) px(x, y, '#ffffffaa');
  },
  'pasta-pomodoro': (px) => {
    plate(px, '#f2d88a', '#e0402e');
    for (const [x, y] of [[6, 6], [7, 6], [8, 6], [7, 5]]) px(x, y, '#d8301e');
    px(8, 5, '#5caf4a');
  },
  'vellutata-zucca': (px) => {
    blob(px, [[6, 1, 14], [7, 1, 14], [8, 2, 13], [9, 2, 13], [10, 3, 12], [11, 4, 11], [12, 5, 10]], '#8a5a3a');
    for (let x = 3; x <= 12; x++) px(x, 6, x > 5 && x < 9 ? '#fff0d0' : '#f29a30');
    for (const [x, y] of [[6, 4], [7, 3], [9, 4]]) px(x, y, '#ffffffaa');
  },
  'crostata-fragole': (px) => {
    plate(px, '#e0a860', '#e0303a');
    for (const [x, y] of [[5, 7], [7, 6], [9, 7], [10, 6]]) px(x, y, '#e0303a');
  },
  frittata: (px) => plate(px, '#f2c84a', '#4caf50'),
  focaccia: (px) => plate(px, '#d8a85a', '#5caf4a'),
  frittelle: (px) => plate(px, '#e89a2a', '#fff2c0'),
  'zuppa-cipolle': (px) => plate(px, '#a87a4a', '#d87aa0'),
  'arrosto-spezie': (px) => plate(px, '#a8462a', '#ffd23f'),
  'pesce-glassato': (px) => plate(px, '#e8a84a', '#9fe7ff'),
  crostata: (px) => plate(px, '#c88a4a', '#d62e3a'),
  polenta: (px) => plate(px, '#f2d04a', '#8a5a2c'),
  'brodo-erbe': (px) => mug(px, '#a8c86a', '#8a6a4a'),
  'vin-brule': (px) => mug(px, '#9a2a4a', '#6a4428', true),
  spezzatino: (px) => plate(px, '#7a2a1a', '#e8a04a'),
  'storione-erbe': (px) => plate(px, '#9aa8b0', '#4caf50'),
  'brace-piccante': (px) => plate(px, '#d8582a', '#ffd23f'),
  'persico-fritto': (px) => plate(px, '#e8c070', '#5caf4a'),
  'drago-fiammeggiante': (px) => {
    plate(px, '#d8302a', '#ffd23f');
    for (const [x, y] of [[4, 4], [7, 2], [11, 3], [9, 5]]) px(x, y, '#ff9a3c');
  },
};

// cose delle feste e piatti di stagione
function pumpkin(px: Px, face: boolean) {
  blob(px, [[2, 7, 8], [3, 7, 8]], '#4a6a2a');
  blob(px, [[4, 4, 11], [5, 2, 13], [6, 1, 14], [7, 1, 14], [8, 1, 14], [9, 1, 14], [10, 1, 14], [11, 2, 13], [12, 3, 12], [13, 5, 10]], '#e8781a');
  for (const x of [4, 7, 8, 11]) for (let y = 5; y <= 12; y++) if (y % 3) px(x, y, '#c05a10');
  if (face) {
    for (const [x, y] of [[4, 7], [5, 7], [10, 7], [11, 7], [7, 9]]) px(x, y, '#ffe27a');
    blob(px, [[11, 4, 11]], '#ffe27a');
  }
}
Object.assign(DRAW, {
  'frittelle-fiori': (px: Px) => plate(px, '#e8c06a', '#ffb8d8'),
  'sciroppo-sambuco': (px: Px) => bottle(px, '#f0e8b0', false, '#6a8a4a'),
  'ghirlanda-fiori': (px: Px) => {
    for (let a = 0; a < 14; a++) {
      const x = Math.round(7.5 + Math.cos((a / 14) * Math.PI * 2) * 5.5);
      const y = Math.round(7.5 + Math.sin((a / 14) * Math.PI * 2) * 5.5);
      px(x, y, a % 2 ? '#4caf50' : ['#ff9ad0', '#ffe27a', '#ffffff', '#c77dff'][(a >> 1) % 4]);
    }
  },
  'lanterna-carta': (px: Px) => {
    blob(px, [[2, 7, 8]], '#3a2a1a');
    blob(px, [[3, 5, 10], [4, 4, 11], [5, 3, 12], [6, 3, 12], [7, 3, 12], [8, 3, 12], [9, 3, 12], [10, 4, 11], [11, 5, 10]], '#ff9a3a');
    blob(px, [[5, 6, 9], [6, 5, 10], [7, 5, 10], [8, 6, 9]], '#ffe27a');
    blob(px, [[12, 6, 9], [13, 7, 8]], '#c0302a');
  },
  'gelato-more': (px: Px) => {
    blob(px, [[3, 5, 10], [4, 4, 11], [5, 4, 11], [6, 5, 10]], '#8a3aa8');
    blob(px, [[7, 4, 11], [8, 5, 10], [9, 5, 10], [10, 6, 9], [11, 6, 9], [12, 7, 8], [13, 7, 8]], '#d8a050');
    px(6, 3, '#c77dff');
  },
  limonata: (px: Px) => mug(px, '#fff07a', '#d8e8f0'),
  caldarroste: (px: Px) => plate(px, '#6a3a1a', '#e8c08a'),
  'torta-zucca': (px: Px) => plate(px, '#e8781a', '#fff0d0'),
  'sidro-nuovo': (px: Px) => mug(px, '#d8b04a', '#8a5a2c', true),
  'dolcetti-ossa': (px: Px) => {
    for (const [y, x0, x1] of [[5, 3, 12], [10, 3, 12]] as const) {
      blob(px, [[y, x0 + 1, x1 - 1]], '#f4ecd8');
      for (const x of [x0, x1]) blob(px, [[y - 1, x, x], [y + 1, x, x]], '#f4ecd8');
    }
  },
  'zucca-intagliata': (px: Px) => pumpkin(px, true),
  'cioccolata-calda': (px: Px) => mug(px, '#6a3a1a', '#e8e0d0'),
  'pan-speziato': (px: Px) => {
    // stellina di pan speziato con la glassa
    blob(px, [[1, 7, 8], [2, 7, 8], [3, 6, 9], [4, 6, 9], [5, 1, 14], [6, 2, 13], [7, 3, 12], [8, 4, 11], [9, 3, 12], [10, 3, 12], [11, 2, 13], [12, 2, 5], [13, 2, 4]], '#9a5a2a');
    blob(px, [[12, 10, 13], [13, 11, 13]], '#9a5a2a');
    for (const [x, y] of [[7, 3], [8, 5], [5, 6], [10, 6], [7, 8], [8, 8], [5, 10], [10, 10], [4, 11], [11, 11]]) px(x, y, '#fff4e0');
    for (const [x, y] of [[7, 6], [6, 9], [9, 9]]) px(x, y, '#e0443a');
  },
  'frittata-asparagi': (px: Px) => plate(px, '#f2d04a', '#4caf50'),
  anguria: (px: Px) => {
    blob(px, [[6, 2, 13], [7, 2, 13], [8, 3, 12], [9, 4, 11], [10, 5, 10], [11, 6, 9]], '#e8384f');
    blob(px, [[5, 1, 14]], '#4caf50');
    for (const [x, y] of [[5, 7], [8, 8], [10, 7], [7, 10]]) px(x, y, '#101018');
  },
  'zuppa-castagne': (px: Px) => plate(px, '#a8683a', '#6a3a1a'),
  'vin-brule-festa': (px: Px) => mug(px, '#8a1a3a', '#c8b89a'),
});

// materiali della forgia: pepite nel sasso, grappoli di cristalli, scaglie, cuori, fiale d'essenza, gemme
function oreRock(px: Px, ore: string) {
  blob(px, [[5, 5, 10], [6, 3, 12], [7, 2, 13], [8, 2, 14], [9, 1, 14], [10, 1, 14], [11, 2, 13], [12, 3, 12], [13, 5, 10]], '#7a746a');
  for (const [x, y] of [[5, 7], [6, 7], [9, 8], [10, 8], [10, 9], [4, 10], [12, 10], [7, 11], [8, 11]]) px(x, y, ore);
  for (const [x, y] of [[5, 6], [9, 7], [4, 9]]) px(x, y, shade(ore, 0.6));
}
function crystals(px: Px, c: string) {
  blob(px, [[12, 2, 13], [13, 3, 12], [14, 4, 11]], '#6a6470');
  blob(px, [[2, 7, 8], [3, 6, 9], [4, 6, 9], [5, 6, 9], [6, 6, 9], [7, 6, 9], [8, 6, 9], [9, 6, 9], [10, 6, 9], [11, 6, 9]], c);
  blob(px, [[5, 3, 4], [6, 2, 5], [7, 2, 5], [8, 2, 5], [9, 2, 5], [10, 2, 5], [11, 3, 5]], shade(c, -0.15));
  blob(px, [[6, 11, 12], [7, 10, 13], [8, 10, 13], [9, 10, 13], [10, 10, 13], [11, 10, 12]], shade(c, -0.25));
  px(7, 4, '#ffffff');
  px(7, 5, '#ffffff');
}
function gemIcon(px: Px, c: string) {
  blob(px, [[3, 5, 10], [4, 4, 11], [5, 3, 12], [6, 2, 13], [7, 3, 12], [8, 4, 11], [9, 5, 10], [10, 6, 9], [11, 7, 8]], c);
  for (let x = 4; x <= 11; x++) px(x, 6, shade(c, 0.35));
  px(5, 4, '#ffffff');
  px(6, 4, '#ffffff');
  px(5, 5, '#ffffffaa');
}
Object.assign(DRAW, {
  'ferro-grezzo': (px: Px) => oreRock(px, '#c9875a'),
  'argento-lunare': (px: Px) => oreRock(px, '#e8f0ff'),
  'ferro-nero': (px: Px) => oreRock(px, '#ff7a3a'),
  quarzo: (px: Px) => crystals(px, '#d8f0ff'),
  'cristallo-runico': (px: Px) => crystals(px, '#b98cff'),
  'scaglia-antica': (px: Px) => {
    blob(px, [[2, 6, 9], [3, 4, 11], [4, 3, 12], [5, 3, 12], [6, 2, 13], [7, 2, 13], [8, 3, 12], [9, 3, 12], [10, 4, 11], [11, 5, 10], [12, 6, 9], [13, 7, 8]], '#c9a227');
    for (let y = 4; y <= 11; y++) px(7 + (y % 2), y, '#6a4a1a');
    for (const [x, y] of [[5, 5], [10, 6], [6, 9]]) px(x, y, '#fff1a8');
  },
  'cuore-titano': (px: Px) => {
    blob(px, [[3, 3, 6], [3, 9, 12], [4, 2, 7], [4, 8, 13], [5, 2, 13], [6, 2, 13], [7, 2, 13], [8, 3, 12], [9, 4, 11], [10, 5, 10], [11, 6, 9], [12, 7, 8]], '#d0303a');
    for (const [x, y] of [[5, 6], [6, 7], [9, 6], [8, 8], [10, 7]]) px(x, y, '#ffd166');
    px(4, 5, '#ffb0a0');
  },
  'essenza-fuoco': (px: Px) => bottle(px, '#ff6a1a', true, '#5a3020'),
  'essenza-gelo': (px: Px) => bottle(px, '#7cd0ff', true, '#e8fbff'),
  'essenza-fulmine': (px: Px) => bottle(px, '#ffe14a', true, '#3a4a6a'),
  'essenza-veleno': (px: Px) => bottle(px, '#7dff5a', true, '#4a2a5a'),
  rubino: (px: Px) => gemIcon(px, '#e0303a'),
  zaffiro: (px: Px) => gemIcon(px, '#3a6ae0'),
  smeraldo: (px: Px) => gemIcon(px, '#2ab45a'),
  topazio: (px: Px) => gemIcon(px, '#ffb02e'),
  ametista: (px: Px) => gemIcon(px, '#a05ae0'),
});

/** Icona di un'arma per gli elenchi (spada, arco o bastone) nei suoi colori. */
export function weaponIcon(cls: 'mischia' | 'freccia' | 'dardo', glow = '#d8e2ff', trim = '#8a6a3a'): string {
  const key = `arma:${cls}:${glow}:${trim}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 16;
  const g = cv.getContext('2d')!;
  const px: Px = (x, y, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, 1, 1);
  };
  if (cls === 'mischia') {
    // lama in diagonale, guardia e impugnatura
    for (let i = 0; i < 9; i++) {
      px(5 + i, 10 - i, shade(glow, 0.25));
      px(6 + i, 10 - i, glow);
      px(6 + i, 11 - i, shade(glow, -0.45));
    }
    for (const [x, y] of [[3, 9], [4, 10], [5, 11], [6, 12], [7, 13]]) px(x, y, trim);
    for (const [x, y] of [[4, 12], [3, 13], [2, 14]]) px(x, y, '#5a3a22');
    px(1, 15, shade(trim, 0.3));
  } else if (cls === 'freccia') {
    // arco teso con la freccia
    for (let y = 1; y <= 14; y++) {
      const x = Math.round(4 + Math.sin(((y - 1) / 13) * Math.PI) * 6);
      px(x, y, trim);
      px(x + 1, y, shade(trim, -0.3));
    }
    for (let y = 1; y <= 14; y++) px(4, y, '#e8e0d0');
    for (let x = 2; x <= 13; x++) px(x, 8, '#8a6a3a');
    px(14, 8, glow);
    px(13, 7, glow);
    px(13, 9, glow);
  } else {
    // bastone con la gemma in cima
    for (let i = 0; i < 11; i++) {
      px(3 + i, 14 - i, '#6a4a2a');
      px(4 + i, 14 - i, '#3a2a1a');
    }
    blob(px, [[1, 11, 13], [2, 10, 14], [3, 10, 14], [4, 11, 13]], glow);
    px(11, 2, '#ffffff');
  }
  const url = cv.toDataURL();
  cache.set(key, url);
  return url;
}

// pesci e arnesi che non avevano ancora la loro icona (si vedevano come una boccetta grigia)
Object.assign(DRAW, {
  'pesce-gatto': (px: Px) => {
    fish(px, '#6a6050', '#4a4234', '#8a8068');
    for (const [x, y] of [[1, 9], [0, 10], [2, 10], [1, 11]]) px(x, y, '#3a3428');
  },
  sgombro: (px: Px) => {
    fish(px, '#4a7a9a', '#2a4a5a', '#dfeaf0');
    for (const x of [5, 7, 9]) px(x, 6, '#1c3444');
  },
  dentice: (px: Px) => fish(px, '#e08a78', '#b84a4a', '#f8e0d0'),
  'pesce-vela': (px: Px) => {
    fish(px, '#2f52a8', '#5a3ac8', '#d8e4f0');
    for (const [x, y] of [[4, 3], [5, 2], [6, 1], [7, 1], [8, 2], [9, 3], [5, 3], [6, 2], [7, 2], [8, 3]]) px(x, y, '#7a5ae8');
    for (const [x, y] of [[1, 8], [0, 8]]) px(x, y, '#1c2c5a');
  },
  're-abissi': (px: Px) => {
    fish(px, '#14465a', '#2ad0c0', '#9affea', '#7af0dc');
    for (const [x, y] of [[5, 2], [8, 1], [11, 3]]) px(x, y, '#9affea');
  },
  'pesce-brace': (px: Px) => fish(px, '#a83a1a', '#ff8a2a', '#ffd23f', '#ffb04a'),
  'pesce-spettro': (px: Px) => fish(px, '#9ac8d8', '#c8f0ff', '#ffffff', '#8affd0'),
  'luccio-antico': (px: Px) => {
    fish(px, '#3a5a3a', '#7a4a2a', '#c8c098');
    for (const [x, y] of [[2, 9], [3, 10], [1, 8]]) px(x, y, '#f4ecd8');
  },
  'pesce-drago': (px: Px) => {
    fish(px, '#8a1a32', '#c83a5a', '#ffcf6a', '#ffcf6a');
    for (const [x, y] of [[5, 2], [7, 1], [9, 2]]) px(x, y, '#ffcf6a');
  },
  bomba: (px: Px) => {
    blob(px, [[5, 6, 9], [6, 4, 11], [7, 3, 12], [8, 3, 12], [9, 3, 12], [10, 3, 12], [11, 3, 12], [12, 4, 11], [13, 5, 10]], '#3a3a48');
    blob(px, [[3, 7, 9], [4, 7, 9]], '#6a6a78');
    for (const [x, y, c] of [[10, 2, '#c8a870'], [11, 1, '#c8a870'], [12, 1, '#ffd23f'], [13, 0, '#ff8a3c'], [13, 2, '#ff8a3c']] as const) px(x, y, c);
    px(5, 7, '#ffffffaa');
  },
  olio: (px: Px) => {
    flask(px, '#ff8a2a');
    for (const [x, y] of [[7, 7], [8, 6], [8, 8]]) px(x, y, '#ffe27a');
  },
  fumogeno: (px: Px) => {
    blob(px, [[7, 5, 10], [8, 4, 11], [9, 3, 12], [10, 3, 12], [11, 3, 12], [12, 3, 12], [13, 4, 11]], '#9a8a70');
    blob(px, [[5, 6, 9], [6, 6, 9]], '#c8b89a');
    for (let x = 5; x <= 10; x++) px(x, 7, '#8a3a2a');
    for (const [x, y] of [[7, 3], [9, 2], [6, 1], [10, 4]]) px(x, y, '#c8c8d0');
  },
  tagliola: (px: Px) => {
    blob(px, [[10, 1, 14], [11, 1, 14], [12, 3, 12]], '#8a8f98');
    for (const x of [2, 5, 8, 11, 13]) blob(px, [[8, x, x], [9, x, x]], '#c8ccd6');
    blob(px, [[7, 1, 2], [6, 2, 3], [5, 3, 4]], '#8a8f98');
    blob(px, [[7, 13, 14], [6, 12, 13], [5, 11, 12]], '#8a8f98');
  },
});

/** L'icona di un oggetto come immagine (data URL), disegnata una volta sola. */
// ── specialità, esche e attrezzi degli avamposti ──
const cartoccio = (px: Px, c: string, roba: string[]) => {
  blob(px, [[7, 3, 12], [8, 3, 12], [9, 4, 11], [10, 4, 11], [11, 5, 10], [12, 5, 10], [13, 6, 9], [14, 7, 8]], c);
  // un mucchietto dorato che trabocca: ogni pezzo ha il suo filo di luce
  roba.forEach((q, i) => {
    const x = 3 + i * 2, y = 4 + (i % 2);
    for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++) px(x + u, y + v, v === 0 ? shade(q, 0.3) : v === 2 ? shade(q, -0.25) : q);
  });
};
const collare = (px: Px, c: string) => {
  for (let y = 1; y < 13; y++) for (let x = 1; x < 15; x++) {
    const d = Math.hypot((x - 7.5) / 6.4, (y - 6.3) / 5.2);
    if (d < 1.02 && d > 0.62) px(x, y, d > 0.9 ? shade(c, -0.4) : y > 7 ? shade(c, 0.3) : c);
  }
  for (const [y, a, b] of [[10, 6, 9], [11, 6, 9], [12, 6, 9], [13, 7, 8]]) for (let x = a; x <= b; x++) px(x, y, y > 11 ? '#c8961e' : '#ffd95a');
};
Object.assign(DRAW, {
  'focaccia-spighe': (px: Px) => { plate(px, '#e0a94e', '#fff0b0'); for (let i = 0; i < 4; i++) px(5 + i * 2, 7, '#fff0b0'); },
  'castagne-tronco': (px: Px) => { blob(px, [[8, 2, 13], [9, 2, 13], [10, 2, 13], [11, 2, 13], [12, 3, 12], [13, 3, 12]], '#6e4a2c'); for (const [x, y] of [[4, 5], [8, 4], [10, 6], [6, 7]]) blob(px, [[y, x, x + 2], [y + 1, x, x + 2]], '#8a3a22'); px(5, 9, '#ff9a3a'); px(9, 9, '#ff9a3a'); },
  'infuso-giunco': (px: Px) => { mug(px, '#9fbf4a', '#d8ccb0'); px(6, 2, '#7ac04a'); px(7, 1, '#7ac04a'); px(8, 2, '#9fe07a'); },
  'pane-veglia': (px: Px) => { blob(px, [[4, 5, 10], [5, 3, 12], [6, 2, 13], [7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 3, 12], [11, 4, 11], [12, 6, 9]], '#c89a5a'); for (let i = 4; i < 12; i++) { px(i, 8, '#f8ecd0'); px(7, i, '#f8ecd0'); } },
  'peperone-brace': (px: Px) => { blob(px, [[4, 4, 11], [5, 3, 12], [6, 3, 12], [7, 3, 12], [8, 3, 12], [9, 4, 11], [10, 4, 11], [11, 5, 10], [12, 6, 9]], '#e0382a'); blob(px, [[1, 8, 9], [2, 7, 8], [3, 6, 9]], '#5a8a3a'); for (const [x, y] of [[6, 5], [7, 4], [9, 5], [8, 6]]) px(x, y, '#ffb03a'); },
  'datteri-oasi': (px: Px) => { for (const [x, y] of [[3, 6], [8, 5], [5, 10], [10, 9]]) blob(px, [[y - 1, x + 1, x + 2], [y, x, x + 3], [y + 1, x, x + 3], [y + 2, x + 1, x + 2]], '#8a4422'); for (let i = 0; i < 5; i++) px(7 + (i % 2), 1 + i, '#6a9a4a'); },
  'zuppa-focolare': (px: Px) => { plate(px, '#d8843a', '#ffe27a'); px(5, 3, '#e8f0f8'); px(6, 2, '#e8f0f8'); px(9, 3, '#e8f0f8'); px(10, 2, '#e8f0f8'); px(9, 7, '#8ab04a'); },
  'spiedo-viola': (px: Px) => { for (let i = 0; i < 14; i++) px(1 + i, 14 - i, '#e8d8b0'); for (const q of [3, 6, 9]) blob(px, [[13 - q - 1, q, q + 2], [13 - q, q - 1, q + 3], [14 - q, q, q + 2]], q === 6 ? '#c88ae0' : '#8a4ab0'); },
  'fritto-molo': (px: Px) => { cartoccio(px, '#f0e4c8', ['#e0a03c', '#c87a2a', '#e8b04a', '#d8902e']); blob(px, [[2, 9, 12], [3, 9, 12]], '#f8e050'); },
  'zuppa-radici': (px: Px) => { plate(px, '#b8783a', '#e8883a'); px(6, 7, '#e8dcc0'); px(9, 8, '#a04a6a'); px(6, 3, '#e8f0f8'); px(9, 3, '#e8f0f8'); },
  'te-guado': (px: Px) => { mug(px, '#a8c860', '#7ab8ac'); px(6, 2, '#e8fff8'); px(8, 1, '#e8fff8'); px(7, 11, '#d8e8e4'); },
  'frittelle-ceppo': (px: Px) => { blob(px, [[10, 1, 14], [11, 1, 14], [12, 2, 13], [13, 2, 13]], '#8a5a34'); for (const [x, y] of [[2, 7], [8, 7], [5, 4]]) blob(px, [[y, x + 1, x + 4], [y + 1, x, x + 5], [y + 2, x + 1, x + 4]], '#d8963c'); px(7, 4, '#ffd75a'); px(8, 6, '#ffd75a'); },
  biada: (px: Px) => { blob(px, [[4, 5, 10], [5, 4, 11], [6, 3, 12], [7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 2, 13], [11, 2, 13], [12, 3, 12], [13, 4, 11]], '#b8925a'); for (let i = 0; i < 5; i++) { px(5 + i, 3 - (i % 2), '#f0d070'); px(5 + i, 4 - (i % 2), '#d8b04a'); } px(7, 9, '#7a5a2a'); px(8, 9, '#7a5a2a'); },
  'esca-verme': (px: Px) => { for (const [x, y] of [[3, 10], [4, 9], [5, 8], [6, 8], [7, 9], [8, 10], [9, 10], [10, 9], [11, 8], [11, 7], [10, 6]]) { px(x, y, '#e08a7a'); px(x, y + 1, '#b8584a'); } px(10, 5, '#e08a7a'); },
  'esca-lucciola': (px: Px) => { blob(px, [[7, 5, 10], [8, 4, 11], [9, 4, 11], [10, 5, 10], [11, 6, 9]], '#d8ff6a'); blob(px, [[4, 6, 9], [5, 5, 10], [6, 5, 10]], '#4a3a2a'); for (const [x, y] of [[2, 4], [3, 5], [12, 5], [13, 4]]) px(x, y, '#cfe8f0'); for (const [x, y] of [[2, 10], [13, 11], [7, 14]]) px(x, y, '#f4ffc0'); },
  'lenza-seta': (px: Px) => { blob(px, [[3, 2, 13], [4, 3, 12]], '#8a5a34'); blob(px, [[5, 4, 11], [6, 4, 11], [7, 4, 11], [8, 4, 11], [9, 4, 11], [10, 4, 11]], '#7fe0d8'); blob(px, [[11, 3, 12], [12, 2, 13]], '#8a5a34'); for (let i = 0; i < 4; i++) px(12, 6 + i, '#c8fff8'); px(13, 10, '#c8fff8'); },
  'collare': (px: Px) => collare(px, '#7a4a22'),
  'collare-borchie': (px: Px) => collare(px, '#4a4044'),
  'bandana-rossa': (px: Px) => collare(px, '#c0242c'),
  'bandana-blu': (px: Px) => collare(px, '#26407a'),
  mappa: (px: Px) => { blob(px, [[3, 2, 13], [4, 2, 13], [5, 2, 13], [6, 2, 13], [7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 2, 13], [11, 2, 13], [12, 2, 13]], '#e0cc98'); for (let i = 0; i < 3; i++) { px(9 + i, 5 + i, '#c82a22'); px(11 - i, 5 + i, '#c82a22'); } for (const [x, y] of [[4, 10], [5, 9], [6, 9], [7, 8]]) px(x, y, '#7a5a34'); },
  bocconcino: (px: Px) => {
    for (let i = 0; i < 7; i++) for (const q of [0, 1, 2]) px(5 + i + (q === 2 ? 1 : 0), 10 - i + (q === 1 ? 1 : 0), q === 1 ? '#b89a68' : '#f4e6c4');
    for (const [x, y] of [[2, 9], [4, 12], [10, 2], [12, 4]]) for (let v = 0; v < 3; v++) for (let u = 0; u < 3; u++) if ((u + v) % 4 || u === v) px(x + u, y + v, v === 2 ? '#c8aa78' : '#fff2d4');
  },
});

export function itemIcon(id: string): string {
  const hit = cache.get(id);
  if (hit) return hit;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 16;
  const g = cv.getContext('2d')!;
  const px: Px = (x, y, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, 1, 1);
  };
  const gear = ITEM_BY_ID[id]?.gear;
  if (gear) return gearIcon(gear.slot, gear.color, gear.trim, id);
  (DRAW[id] ?? DRAW[GINGILLI.find((q) => q.id === id)?.px ?? ''] ?? ((p: Px) => bottle(p, ITEM_BY_ID[id]?.boost?.color ?? '#cccccc', false)))(px);
  const url = cv.toDataURL();
  cache.set(id, url);
  return url;
}

/** Icona di un pezzo d'equipaggiamento (elmo, armatura, guanti, stivali, anello) nei suoi colori. */
export function gearIcon(slot: 'elmo' | 'armatura' | 'guanti' | 'stivali' | 'anello', color: string, trim: string, id?: string): string {
  const key = `gear:${id === 'berretto-nebbie' ? id : slot}:${color}:${trim}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 16;
  const g = cv.getContext('2d')!;
  const px: Px = (x, y, c) => {
    g.fillStyle = c;
    g.fillRect(x, y, 1, 1);
  };
  if (id === 'berretto-nebbie') {
    // il berretto di Barrù di tre quarti: davanti nero con la toppa, dietro in rete crema, visiera con le cuciture
    const col: Record<string, string> = { o: '#0c0c12', n: '#3c3e4e', l: '#6e7188', c: trim, d: shade(trim, -0.28), w: '#fffaf0', k: '#1c1c26' };
    [
      '................',
      '......oooo......',
      '....oocllnoo....',
      '...ocdcllnnno...',
      '..ocdcdlnnnnno..',
      '..odcdclccccno..',
      '.ocdcdclckkwcno.',
      '.odcdcdckwwkcno.',
      '.ocdcdclccccnno.',
      '.okkkkkknnnnnnoo',
      '..oooookllllllno',
      '.......ownwnwnwo',
      '........onnnnnno',
      '.........oooooo.',
    ].forEach((r, y) => [...r].forEach((q, x) => col[q] && px(x, y + 1, col[q])));
  } else if (slot === 'elmo') {
    blob(px, [[2, 5, 10], [3, 3, 12], [4, 2, 13], [5, 2, 13], [6, 2, 13], [7, 2, 13], [8, 2, 13], [9, 2, 13], [10, 3, 12], [11, 3, 12], [12, 3, 5], [12, 10, 12], [13, 3, 5], [13, 10, 12]], color);
    for (let x = 4; x <= 11; x++) px(x, 8, '#101018');
    px(7, 9, '#101018');
    px(8, 9, '#101018');
    for (let y = 1; y <= 7; y++) px(7 + (y % 2), y, trim);
    blob(px, [[0, 7, 8], [1, 7, 8]], trim);
  } else if (slot === 'armatura') {
    blob(px, [[2, 2, 5], [2, 10, 13], [3, 1, 14], [4, 1, 14], [5, 2, 13], [6, 3, 12], [7, 3, 12], [8, 3, 12], [9, 3, 12], [10, 3, 12], [11, 3, 12], [12, 4, 11], [13, 4, 11]], color);
    for (let y = 4; y <= 12; y++) px(7, y, trim), px(8, y, trim);
    for (const x of [4, 11]) px(x, 3, trim);
    for (let x = 4; x <= 11; x++) px(x, 9, shade(color, -0.35));
  } else if (slot === 'guanti') {
    // guanto aperto: quattro dita, pollice, polsino col bordo
    blob(px, [[2, 4, 5], [2, 7, 8], [2, 10, 11], [3, 4, 5], [3, 7, 8], [3, 10, 11], [4, 3, 12], [5, 3, 12], [6, 2, 12], [7, 1, 12], [8, 1, 12], [9, 2, 12], [10, 3, 12], [11, 4, 11]], color);
    blob(px, [[12, 4, 11], [13, 4, 11]], trim);
    for (const x of [6, 9]) px(x, 4, shade(color, -0.45));
    for (let x = 5; x <= 10; x++) px(x, 7, shade(color, 0.3));
  } else if (slot === 'stivali') {
    // stivale di profilo: gambale, collo col risvolto, piede con la suola
    blob(px, [[1, 4, 9], [2, 4, 9]], trim);
    blob(px, [[3, 4, 9], [4, 4, 9], [5, 4, 9], [6, 4, 9], [7, 4, 9], [8, 4, 10], [9, 4, 12], [10, 3, 13], [11, 3, 13]], color);
    for (let x = 3; x <= 13; x++) px(x, 12, '#2a1e18');
    for (let x = 3; x <= 13; x++) px(x, 13, '#1a1210');
    px(5, 9, trim);
    px(6, 9, trim);
  } else {
    // anello con la gemma
    blob(px, [[6, 4, 11], [7, 3, 12], [8, 3, 5], [8, 10, 12], [9, 3, 5], [9, 10, 12], [10, 3, 5], [10, 10, 12], [11, 3, 12], [12, 4, 11]], color);
    blob(px, [[2, 6, 9], [3, 5, 10], [4, 5, 10], [5, 6, 9]], trim);
    px(6, 3, '#ffffff');
  }
  const url = cv.toDataURL();
  cache.set(key, url);
  return url;
}
