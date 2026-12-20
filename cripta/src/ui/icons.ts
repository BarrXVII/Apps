// Icone in pixel art degli oggetti della bisaccia, disegnate su una griglia 16×16 con luce in alto a
// sinistra e ombra in basso a destra (lo stesso rilievo del resto del gioco). Una per oggetto, in cache.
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

const DRAW: Record<string, (px: Px) => void> = {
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
};

/** L'icona di un oggetto come immagine (data URL), disegnata una volta sola. */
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
  (DRAW[id] ?? ((p: Px) => bottle(p, ITEM_BY_ID[id]?.boost?.color ?? '#cccccc', false)))(px);
  const url = cv.toDataURL();
  cache.set(id, url);
  return url;
}
