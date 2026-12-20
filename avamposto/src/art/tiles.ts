// Trame del terreno, dei muri e dei tetti: pixel art desaturata, toni oliva, ocra e cemento.

import { Painter, shade, type Canvas } from './pix';
import { mulberry32 } from '../core/util';
import { G, Wl, WALL_H, type RoofStyle } from '../world/defs';

const VARIANTS = 4;
let ground: Canvas[][] = [];
let water: Canvas[] = [];

export function groundTile(g: number, v: number): Canvas {
  return ground[g]?.[v % VARIANTS] ?? ground[0][0];
}
export function waterTile(frame: number): Canvas {
  return water[frame % water.length];
}

function tile(seed: number, fn: (p: Painter, r: () => number) => void): Canvas {
  const p = new Painter(16, 16);
  fn(p, mulberry32(seed));
  return p.c;
}

const GRASS = ['#6b7a3c', '#74843f', '#5f6d34', '#7f8c46'];

function grass(p: Painter, r: () => number, dry = false) {
  const base = dry ? '#8d8445' : '#6b7a3c';
  p.fill(0, 0, 16, 16, base);
  p.speckle(0, 0, 16, 16, dry ? ['#9a9050', '#7e7639', '#a39a58'] : GRASS, 0.35, r);
  for (let i = 0; i < 4; i++) {
    const x = Math.floor(r() * 15), y = 2 + Math.floor(r() * 13);
    const c = dry ? '#b0a565' : '#8a9a4c';
    p.px(x, y, c); p.px(x, y - 1, c); p.px(x + 1, y - 2, shade(c, 0.15));
  }
  if (r() < 0.25) { const x = Math.floor(r() * 14), y = Math.floor(r() * 14); p.px(x, y, '#d9cf7a'); p.px(x + 1, y, '#e8dc8a'); }
}

export function buildTiles() {
  ground = [];
  const make = (g: number, fn: (p: Painter, r: () => number, v: number) => void) => {
    ground[g] = [];
    for (let v = 0; v < VARIANTS; v++) ground[g][v] = tile(g * 97 + v * 13 + 1, (p, r) => fn(p, r, v));
  };
  make(G.GRASS, (p, r) => grass(p, r));
  make(G.DRYGRASS, (p, r) => grass(p, r, true));
  make(G.DIRT, (p, r) => {
    p.fill(0, 0, 16, 16, '#7b6444');
    p.speckle(0, 0, 16, 16, ['#6c573a', '#8a7350', '#5e4b32'], 0.4, r);
    for (let i = 0; i < 3; i++) { const x = Math.floor(r() * 15), y = Math.floor(r() * 15); p.px(x, y, '#a08a66'); p.px(x + 1, y + 1, '#4f3f2a'); }
  });
  const asphalt = (p: Painter, r: () => number, v: number) => {
    p.fill(0, 0, 16, 16, '#4b4b50');
    p.speckle(0, 0, 16, 16, ['#55555b', '#424247', '#5d5d62'], 0.45, r);
    if (v === 2) { let x = Math.floor(r() * 6) + 3, y = 0; while (y < 16) { p.px(x, y, '#2f2f33'); y++; if (r() < 0.4) x += r() < 0.5 ? -1 : 1; } }
    if (v === 3) { p.fill(5, 6, 4, 3, '#3d3d42'); p.px(6, 7, '#2f2f33'); }
  };
  make(G.ROAD, asphalt);
  make(G.ROADLINE, (p, r, v) => { asphalt(p, r, v); p.fill(7, 2, 2, 7, '#c9a93c'); p.px(7, 8, '#a68a2e'); });
  make(G.SIDEWALK, (p, r) => {
    p.fill(0, 0, 16, 16, '#8b8981');
    p.speckle(0, 0, 16, 16, ['#96948b', '#807e76'], 0.3, r);
    p.fill(0, 0, 16, 1, '#6c6a63'); p.fill(0, 0, 1, 16, '#6c6a63');
    if (r() < 0.4) p.px(3 + Math.floor(r() * 10), 3 + Math.floor(r() * 10), '#5c5a54');
  });
  make(G.CONCRETE, (p, r) => {
    p.fill(0, 0, 16, 16, '#7a7871');
    p.speckle(0, 0, 16, 16, ['#83817a', '#6f6d66', '#8a887f'], 0.3, r);
    if (r() < 0.5) { p.fill(Math.floor(r() * 10), Math.floor(r() * 10), 4, 3, 'rgba(60,52,40,0.35)'); }
    p.fill(0, 15, 16, 1, '#67655f');
  });
  make(G.SAND, (p, r) => { p.fill(0, 0, 16, 16, '#b8a46e'); p.speckle(0, 0, 16, 16, ['#c4b17b', '#a8945f', '#cdbb88'], 0.35, r); });
  make(G.WOOD, (p, r) => {
    p.fill(0, 0, 16, 16, '#7d5634');
    for (let y = 0; y < 16; y += 4) { p.fill(0, y, 16, 1, '#5a3c22'); const s = Math.floor(r() * 16); p.px(s, y + 1, '#5a3c22'); p.px(s, y + 2, '#5a3c22'); }
    p.speckle(0, 0, 16, 16, ['#8a6240', '#6f4b2c'], 0.18, r);
  });
  make(G.TILES, (p, r, v) => {
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) p.fill(x * 8, y * 8, 8, 8, (x + y + v) % 2 ? '#a9a596' : '#c2bead');
    p.fill(0, 0, 16, 1, '#8c897c'); p.fill(0, 8, 16, 1, '#8c897c'); p.fill(0, 0, 1, 16, '#8c897c'); p.fill(8, 0, 1, 16, '#8c897c');
    if (r() < 0.3) p.px(Math.floor(r() * 16), Math.floor(r() * 16), '#6e6a5e');
  });
  make(G.CARPET, (p, r) => {
    p.fill(0, 0, 16, 16, '#6e3a3a');
    p.speckle(0, 0, 16, 16, ['#7a4444', '#633232'], 0.3, r);
    for (let i = 0; i < 16; i += 4) p.px(i + 1, i % 8 === 0 ? 2 : 10, '#a8724a');
  });
  make(G.METAL, (p, r) => {
    p.fill(0, 0, 16, 16, '#5d636b');
    for (let i = 0; i < 16; i += 4) for (let j = 0; j < 16; j += 4) { p.px(i + 1, j + 1, '#7b828b'); p.px(i + 2, j + 2, '#4a4f56'); }
    p.fill(0, 0, 16, 1, '#454a51'); p.fill(0, 0, 1, 16, '#454a51');
    if (r() < 0.3) p.fill(Math.floor(r() * 12), Math.floor(r() * 12), 3, 2, '#7a5236');
  });
  make(G.GRAVEL, (p, r) => { p.fill(0, 0, 16, 16, '#77736a'); p.speckle(0, 0, 16, 16, ['#8f8a80', '#5f5b53', '#a19c90', '#6a665e'], 0.6, r); });
  make(G.FIELD, (p, r) => {
    p.fill(0, 0, 16, 16, '#5e4632');
    for (let y = 1; y < 16; y += 4) { p.fill(0, y, 16, 2, '#4b3624'); p.speckle(0, y + 2, 16, 1, ['#6e563f'], 0.5, r); }
  });
  make(G.RUBBLE, (p, r) => {
    p.fill(0, 0, 16, 16, '#6f6b63');
    for (let i = 0; i < 7; i++) { const x = Math.floor(r() * 14), y = Math.floor(r() * 14); p.fill(x, y, 2 + Math.floor(r() * 2), 2, r() < 0.5 ? '#8b867c' : '#8a5a42'); p.px(x, y + 2, '#4d4a44'); }
  });
  // Acqua animata: increspature che scorrono
  water = [];
  for (let f = 0; f < 4; f++) {
    water.push(tile(500 + f, (p, r) => {
      p.fill(0, 0, 16, 16, '#3c5a63');
      p.speckle(0, 0, 16, 16, ['#42636d', '#365159'], 0.3, r);
      for (let i = 0; i < 3; i++) {
        const y = (i * 5 + f * 2) % 16, x = (i * 7 + f * 3) % 12;
        p.fill(x, y, 3, 1, '#6d98a0'); p.px(x + 3, y, '#557e87');
      }
    }));
  }
  ground[G.WATER] = water;
  buildWalls();
  buildRoofs();
}

// ---- Muri: faccia superiore e fronte ----
interface WallArt { top: string; topD: string; front: Canvas[]; }
const walls: Record<number, WallArt> = {};
export function wallArt(w: number): WallArt { return walls[w] ?? walls[Wl.BRICK]; }

function front(seed: number, h: number, fn: (p: Painter, r: () => number) => void): Canvas {
  const p = new Painter(16, h);
  fn(p, mulberry32(seed));
  return p.c;
}

function buildWalls() {
  const mk = (id: number, top: string, h: number, fn: (p: Painter, r: () => number, v: number) => void) => {
    walls[id] = { top, topD: shade(top, -0.3), front: [0, 1, 2].map((v) => front(id * 31 + v, h, (p, r) => fn(p, r, v))) };
  };
  const H = WALL_H;
  mk(Wl.BRICK, '#8a6a5a', H, (p, r) => {
    p.fill(0, 0, 16, H, '#8c4a36');
    for (let y = 0; y < H; y += 3) {
      p.fill(0, y, 16, 1, '#5e3226');
      const off = (y / 3) % 2 ? 4 : 0;
      for (let x = off; x < 16; x += 8) p.fill(x, y, 1, 3, '#5e3226');
    }
    p.speckle(0, 0, 16, H, ['#9c5842', '#7a3e2d'], 0.15, r);
    p.fill(0, H - 2, 16, 2, '#4a2a20');
  });
  mk(Wl.CONCRETE, '#8f8d86', H, (p, r) => {
    p.fill(0, 0, 16, H, '#7d7b74');
    p.fill(0, 0, 16, 1, '#a09e96');
    p.fill(15, 0, 1, H, '#5f5d57');
    p.speckle(0, 0, 16, H, ['#86847c', '#6e6c66'], 0.2, r);
    if (r() < 0.5) p.fill(Math.floor(r() * 10), 3 + Math.floor(r() * 6), 1, 4, '#55534d');
    p.fill(0, H - 2, 16, 2, '#4d4b46');
  });
  mk(Wl.WOODW, '#9a7a52', H, (p, r) => {
    p.fill(0, 0, 16, H, '#8a6440');
    for (let y = 0; y < H; y += 3) p.fill(0, y, 16, 1, '#5e4228');
    p.speckle(0, 0, 16, H, ['#9a7450', '#74522f'], 0.15, r);
    p.fill(0, H - 2, 16, 2, '#4a3420');
  });
  mk(Wl.PWOOD, '#a5844f', H, (p, r) => {
    p.fill(0, 0, 16, H, '#9b7244');
    for (let x = 0; x < 16; x += 4) { p.fill(x, 0, 1, H, '#6a4a2a'); }
    p.fill(0, 3, 16, 1, '#5a3e22'); p.fill(0, H - 5, 16, 1, '#5a3e22');
    p.px(2, 3, '#c0c4c8'); p.px(10, 3, '#c0c4c8'); p.px(6, H - 5, '#c0c4c8'); p.px(14, H - 5, '#c0c4c8');
    p.speckle(0, 0, 16, H, ['#ad8556', '#86602f'], 0.12, r);
    p.fill(0, H - 2, 16, 2, '#4a3420');
  });
  mk(Wl.PDOOR, '#a5844f', H, (p) => {
    p.fill(0, 0, 16, H, '#7d5a34');
    p.fill(2, 1, 12, H - 2, '#a07044');
    p.fill(2, 4, 12, 1, '#5a3e22'); p.fill(2, H - 5, 12, 1, '#5a3e22');
    p.fill(11, 6, 2, 2, '#d8c070');
    p.fill(0, H - 2, 16, 2, '#4a3420');
  });
  mk(Wl.PMETAL, '#8d939b', H, (p, r) => {
    p.fill(0, 0, 16, H, '#6b727a');
    for (let x = 0; x < 16; x += 3) p.fill(x, 0, 1, H, '#565c63');
    p.fill(0, 0, 16, 1, '#a3a9b0');
    p.px(1, 2, '#c8ccd0'); p.px(14, 2, '#c8ccd0'); p.px(1, H - 4, '#c8ccd0'); p.px(14, H - 4, '#c8ccd0');
    if (r() < 0.6) p.fill(3 + Math.floor(r() * 8), 4 + Math.floor(r() * 4), 3, 2, '#8a5a3a');
    p.fill(0, H - 2, 16, 2, '#3e4248');
  });
  mk(Wl.METALW, '#7f858c', H, (p, r) => {
    p.fill(0, 0, 16, H, '#626870');
    for (let x = 1; x < 16; x += 4) p.fill(x, 0, 2, H, '#737a82');
    p.speckle(0, 0, 16, H, ['#8a5a3a', '#55595f'], 0.1, r);
    p.fill(0, H - 2, 16, 2, '#3e4248');
  });
  mk(Wl.SCRAP, '#866a4a', H, (p, r) => {
    const cols = ['#8a5536', '#6d6f73', '#9a7a3a', '#5a6a5a'];
    for (let x = 0; x < 16; x += 4) { p.fill(x, Math.floor(r() * 2), 4, H, cols[Math.floor(r() * cols.length)]); p.fill(x, 0, 1, H, '#3a3028'); }
    p.speckle(0, 0, 16, H, ['#a86a3a', '#4a3a2a'], 0.15, r);
    p.fill(0, H - 2, 16, 2, '#3a2a20');
  });
  const windowFront = (p: Painter, base: string, frame: string) => {
    p.fill(0, 0, 16, H, base);
    p.fill(3, 2, 10, 7, frame);
    p.fill(4, 3, 8, 5, '#5f8ea0');
    p.px(5, 4, '#bfe4ee'); p.px(6, 4, '#bfe4ee'); p.px(5, 5, '#bfe4ee');
    p.fill(7, 3, 1, 5, frame);
    p.fill(2, 9, 12, 1, shade(frame, 0.2));
    p.fill(0, H - 2, 16, 2, shade(base, -0.4));
  };
  mk(Wl.WINDOW, '#8a6a5a', H, (p) => windowFront(p, '#8c4a36', '#d8d2c0'));
  mk(Wl.PWINDOW, '#a5844f', H, (p) => { windowFront(p, '#9b7244', '#5a3e22'); p.fill(4, 5, 8, 1, '#6a4a2a'); });
  mk(Wl.FENCE, '#9aa0a6', 10, (p) => {
    for (let y = 0; y < 10; y++) for (let x = 0; x < 16; x++) if ((x + y) % 3 === 0 || (x - y + 30) % 3 === 0) p.px(x, y, (x + y) % 2 ? '#8d939a' : '#b2b8be');
    p.fill(0, 0, 16, 1, '#c3c8cd'); p.fill(0, 0, 1, 10, '#6a7076'); p.fill(15, 0, 1, 10, '#6a7076');
  });
  const bags = (p: Painter, r: () => number, h: number) => {
    for (let y = 0; y < h; y += 4) {
      const off = (y / 4) % 2 ? 4 : 0;
      for (let x = -off; x < 16; x += 8) {
        p.fill(x + 1, y, 7, 4, '#b39e6e');
        p.fill(x + 1, y + 3, 7, 1, '#8a774e');
        p.px(x + 2, y + 1, '#cdb987');
      }
    }
    p.speckle(0, 0, 16, h, ['#9c8a5f'], 0.1, r);
  };
  mk(Wl.SANDBAG, '#b8a676', 8, (p, r) => bags(p, r, 8));
  mk(Wl.PSAND, '#b8a676', 8, (p, r) => bags(p, r, 8));
  mk(Wl.HEDGE, '#4f6a2e', 9, (p, r) => {
    p.fill(0, 0, 16, 9, '#4a6229');
    p.speckle(0, 0, 16, 9, ['#5a7533', '#3c5121', '#678040'], 0.5, r);
  });
  mk(Wl.ROCK, '#7c786f', H, (p, r) => {
    p.fill(0, 0, 16, H, '#6c685f');
    p.speckle(0, 0, 16, H, ['#7d786e', '#5a564f', '#8a857a'], 0.5, r);
    p.fill(0, H - 2, 16, 2, '#45423c');
  });
}

// ---- Tetti ----
const roofs: Record<string, Canvas[]> = {};
export function roofTile(style: RoofStyle, v: number): Canvas { return roofs[style][v % 2]; }

function buildRoofs() {
  const mk = (s: RoofStyle, fn: (p: Painter, r: () => number, v: number) => void) => {
    roofs[s] = [0, 1].map((v) => tile(900 + s.length * 7 + v, (p, r) => fn(p, r, v)));
  };
  const shingles = (base: string) => (p: Painter, r: () => number, v: number) => {
    p.fill(0, 0, 16, 16, base);
    for (let y = 0; y < 16; y += 4) {
      p.fill(0, y + 3, 16, 1, shade(base, -0.35));
      const off = (y / 4 + v) % 2 ? 4 : 0;
      for (let x = off; x < 16; x += 8) p.fill(x, y, 1, 4, shade(base, -0.25));
      p.fill(0, y, 16, 1, shade(base, 0.12));
    }
    p.speckle(0, 0, 16, 16, [shade(base, 0.1), shade(base, -0.15)], 0.1, r);
  };
  mk('red', shingles('#8e3d2e'));
  mk('slate', shingles('#4f5560'));
  mk('green', shingles('#4d6040'));
  mk('wood', shingles('#7a5a36'));
  mk('flat', (p, r, v) => {
    p.fill(0, 0, 16, 16, '#6e6c66');
    p.speckle(0, 0, 16, 16, ['#78766f', '#64625c', '#5a5852'], 0.35, r);
    if (v) { p.fill(4, 4, 6, 5, '#8d9196'); p.fill(5, 5, 4, 1, '#5d6166'); p.fill(5, 7, 4, 1, '#5d6166'); }
  });
  mk('metal', (p, r) => {
    p.fill(0, 0, 16, 16, '#76705f');
    for (let x = 0; x < 16; x += 4) { p.fill(x, 0, 2, 16, '#857f6c'); p.fill(x + 3, 0, 1, 16, '#5c5748'); }
    p.speckle(0, 0, 16, 16, ['#8f5a36', '#6a4a30'], 0.08, r);
  });
  mk('camo', (p, r) => {
    p.fill(0, 0, 16, 16, '#5b6340');
    for (let i = 0; i < 5; i++) p.blob(Math.floor(r() * 16), Math.floor(r() * 16), 2 + Math.floor(r() * 2), 2, i % 2 ? '#4a5034' : '#6f6f4a');
  });
  mk('scrap', (p, r) => {
    const cols = ['#7a4a30', '#62666b', '#8a7038', '#566052'];
    for (let y = 0; y < 16; y += 8) for (let x = 0; x < 16; x += 8) { p.fill(x, y, 8, 8, cols[Math.floor(r() * 4)]); p.fill(x, y, 8, 1, '#3a3028'); p.fill(x, y, 1, 8, '#3a3028'); }
    p.speckle(0, 0, 16, 16, ['#a86a3a'], 0.08, r);
  });
}

// ---------------- Bordi organici tra terreni naturali ----------------
// Strato di ogni terreno: chi ha lo strato più alto "sborda" su quello più basso con un bordo frastagliato.
export const GROUND_LAYER: Partial<Record<number, number>> = {
  [G.ROAD]: 0, [G.CONCRETE]: 0, [G.GRAVEL]: 1, [G.DIRT]: 2, [G.FIELD]: 2, [G.RUBBLE]: 3, [G.SAND]: 3, [G.DRYGRASS]: 4, [G.GRASS]: 5,
};
const fringeCache = new Map<number, Canvas>();
/** dir: 0 n, 1 e, 2 s, 3 o, 4 ne, 5 se, 6 so, 7 no */
export function fringeTile(g: number, v: number, dir: number): Canvas {
  const key = (g * 8 + dir) * 4 + (v % 4);
  const hit = fringeCache.get(key);
  if (hit) return hit;
  const src = groundTile(g, v);
  const p = new Painter(16, 16);
  const r = mulberry32(key * 7919 + 3);
  const mask = new Painter(16, 16);
  // profondità frastagliata lungo il lato (rumore morbido a 1D)
  const depth: number[] = [];
  let d = 3 + r() * 2;
  for (let i = 0; i < 16; i++) { d += (r() - 0.5) * 1.8; d = Math.max(1.5, Math.min(6, d)); depth.push(d); }
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    let inside = false;
    if (dir < 4) {
      const along = dir === 0 || dir === 2 ? x : y;
      const across = dir === 0 ? y : dir === 2 ? 15 - y : dir === 1 ? 15 - x : x;
      inside = across < depth[along] || (across < depth[along] + 2 && r() < 0.18);
    } else {
      const cx = dir === 4 || dir === 5 ? 15 : 0, cy = dir === 5 || dir === 6 ? 15 : 0;
      const dd = Math.hypot(x - cx, y - cy);
      inside = dd < depth[(x + y) % 16] + 0.5 || (dd < depth[(x + y) % 16] + 2 && r() < 0.15);
    }
    if (inside) mask.px(x, y, '#fff');
  }
  p.x.drawImage(mask.c, 0, 0);
  p.x.globalCompositeOperation = 'source-in';
  p.x.drawImage(src, 0, 0);
  p.x.globalCompositeOperation = 'source-over';
  fringeCache.set(key, p.c);
  return p.c;
}
