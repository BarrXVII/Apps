// Oggetti di scena in pixel art: veicoli, alberi, mobili, casse, strutture del villaggio.

import { Painter, shade, type Canvas } from './pix';
import { mulberry32 } from '../core/util';

export interface PropSprite { c: Canvas; ox: number; oy: number; }

const OUT = '#1b1520';
const cache = new Map<string, PropSprite>();

/** Sprite di un oggetto. (ox, oy) è lo scarto in pixel dall'angolo in alto a sinistra dell'ingombro. */
export function propSprite(kind: string, w: number, h: number, v = 0, state = 0): PropSprite {
  const key = `${kind}|${w}|${h}|${v}|${state}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const s = draw(kind, w, h, v, state);
  cache.set(key, s);
  return s;
}

function mk(w: number, h: number, ox: number, oy: number, fn: (p: Painter, r: () => number) => void, seed = 1, outline = true): PropSprite {
  const p = new Painter(w, h);
  fn(p, mulberry32(seed));
  if (outline) { p.soften(0.12); p.selout(OUT, 0.4); }
  return { c: p.c, ox, oy };
}

const CAR_COLS = ['#8a3a30', '#3f5a7a', '#c9b37a', '#5b6b4a', '#d8d4c8', '#6a4a7a', '#b8692e'];

function rustSpots(p: Painter, x: number, y: number, w: number, h: number, n: number, r: () => number) {
  // macchie di ruggine a grappolo, non rumore sparso
  for (let i = 0; i < n; i++) {
    const cx = x + 2 + Math.floor(r() * (w - 4)), cy = y + 1 + Math.floor(r() * (h - 2));
    p.px(cx, cy, '#7a4a2a'); p.px(cx + 1, cy, '#8a5a32'); if (r() < 0.6) p.px(cx, cy + 1, '#5a3a22'); if (r() < 0.4) p.px(cx - 1, cy, '#9a6a3a');
  }
}

/** Auto vista dall'alto in 3/4: tetto, parabrezza, cofano e la fiancata verso la telecamera. */
function carBody(p: Painter, x: number, y: number, len: number, wid: number, col: string, r: () => number, rust = 0.3, burnt = false) {
  const side = 7; // altezza della fiancata visibile
  const top = wid - side;
  const d = shade(col, -0.28), dd = shade(col, -0.45), l = shade(col, 0.18), ll = shade(col, 0.32);
  const glass = burnt ? '#141214' : '#3e5a66', glassL = burnt ? '#2a2224' : '#6f97a6', glassH = '#c8e6ee';
  // ombra di contatto
  p.fill(x + 2, y + wid, len - 4, 2, '#00000055');
  // carrozzeria superiore (angoli smussati)
  p.fill(x + 2, y, len - 4, top, col);
  p.fill(x, y + 2, len, top - 2, col);
  p.fill(x + 1, y + 1, len - 2, 1, col);
  p.fill(x + 3, y, len - 6, 1, ll);
  p.fill(x + 1, y + 2, 1, top - 3, l);
  // cofano (davanti a destra) con linee e nervature
  const hood = x + len - Math.floor(len * 0.26);
  p.fill(hood + 2, y + 3, len - (hood - x) - 5, 1, l);
  p.fill(hood + 2, y + top - 3, len - (hood - x) - 5, 1, d);
  // abitacolo: parabrezza, tetto, lunotto
  const cab0 = x + Math.floor(len * 0.26), cab1 = hood;
  p.fill(cab1 - 4, y + 2, 4, top - 3, glass);           // parabrezza
  p.fill(cab1 - 4, y + 2, 1, top - 3, glassL);
  p.px(cab1 - 3, y + 3, glassH); p.px(cab1 - 2, y + 4, glassH);
  p.fill(cab0 + 3, y + 2, cab1 - cab0 - 7, top - 3, l);  // tetto
  p.fill(cab0 + 3, y + 2, cab1 - cab0 - 7, 1, ll);
  p.fill(cab0, y + 2, 3, top - 3, glass);               // lunotto
  p.px(cab0, y + 3, glassL);
  // bagagliaio
  p.fill(x + 2, y + 3, cab0 - x - 3, 1, l);
  // fiancata in ombra
  p.fill(x, y + top, len, side - 2, d);
  p.fill(x + 1, y + wid - 2, len - 2, 1, dd);
  p.fill(x, y + top, len, 1, shade(col, -0.12));
  // finestrini laterali
  p.fill(cab0 + 1, y + top + 1, cab1 - cab0 - 2, 2, glass);
  p.fill(cab0 + 1, y + top + 1, cab1 - cab0 - 2, 1, glassL);
  const mid = Math.floor((cab0 + cab1) / 2);
  p.fill(mid, y + top + 1, 1, side - 3, dd);             // montante
  p.px(mid - 4, y + top + 4, ll); p.px(mid + 3, y + top + 4, ll); // maniglie
  // ruote nei passaruota
  for (const wx of [x + 6, x + len - 10]) {
    p.fill(wx - 1, y + wid - 4, 6, 2, dd);
    p.fill(wx, y + wid - 3, 4, 4, '#18181c');
    p.fill(wx + 1, y + wid - 2, 2, 2, burnt ? '#3a3230' : '#8d939b');
    p.px(wx + 1, y + wid - 2, burnt ? '#2a2420' : '#c8d0d8');
  }
  // fari e fanali
  p.fill(x + len - 1, y + 3, 1, 3, burnt ? '#2a2424' : '#f6eec0'); p.fill(x + len - 1, y + top - 4, 1, 3, burnt ? '#2a2424' : '#f6eec0');
  p.fill(x + len - 2, y + top + 1, 2, 2, burnt ? '#2a2424' : '#e8c060');
  p.fill(x, y + 3, 1, 3, burnt ? '#2a2424' : '#c0392b'); p.fill(x, y + top - 4, 1, 3, burnt ? '#2a2424' : '#c0392b');
  p.fill(x, y + top + 1, 1, 2, '#9a2a1e');
  // paraurti
  p.fill(x + len - 1, y + top, 1, side - 2, '#5d636b'); p.fill(x, y + top, 1, side - 2, '#5d636b');
  if (rust > 0) rustSpots(p, x, y, len, wid - 2, Math.round(rust * 10), r);
  if (burnt) {
    // bruciature: chiazze di fuliggine e lamiera annerita
    for (let i = 0; i < 14; i++) { const cx = x + 2 + r() * (len - 4), cy = y + 1 + r() * (wid - 4); p.blob(cx, cy, 1 + r() * 3, 1 + r() * 2, r() < 0.5 ? '#1e1a1a' : '#2a2422'); }
    for (let i = 0; i < 8; i++) p.px(x + 2 + r() * (len - 4), y + 1 + r() * (wid - 4), '#6a3a1e');
  }
}

function draw(kind: string, w: number, h: number, v: number, state: number): PropSprite {
  const W = w * 16, H = h * 16;
  switch (kind) {
    case 'tree': {
      return mk(40, 48, (W - 40) / 2, H - 46, (p, r) => {
        p.fill(17, 30, 6, 14, '#5a3e26'); p.fill(17, 30, 2, 14, '#43301e'); p.fill(15, 42, 10, 2, '#4a3420');
        const cols = v % 2 ? ['#55682f', '#62783a', '#47592a', '#738a44'] : ['#4d6a33', '#5c7a3c', '#405a2a', '#6f8c48'];
        const blobs: [number, number, number][] = [[20, 18, 14], [11, 22, 9], [29, 22, 9], [20, 10, 10], [14, 14, 8], [27, 13, 8]];
        for (const [x, y, rad] of blobs) p.blob(x, y, rad, rad - 2, cols[0]);
        for (let i = 0; i < 70; i++) { const a = r() * Math.PI * 2, d = r() * 13; p.px(20 + Math.cos(a) * d, 17 + Math.sin(a) * d * 0.8, cols[1 + Math.floor(r() * 3)]); }
        for (let i = 0; i < 16; i++) p.px(12 + r() * 16, 6 + r() * 10, shade(cols[3], 0.2));
        if (v === 2) for (let i = 0; i < 6; i++) p.px(10 + r() * 20, 10 + r() * 16, '#b8643a');
      }, 11 + v);
    }
    case 'pine': {
      return mk(30, 50, (W - 30) / 2, H - 48, (p, r) => {
        p.fill(13, 38, 4, 8, '#5a3e26');
        for (let i = 0; i < 5; i++) { const y = 6 + i * 7, half = 4 + i * 2.4; p.blob(15, y + 3, half, 4, i % 2 ? '#3d5a34' : '#46663b'); }
        for (let i = 0; i < 40; i++) p.px(6 + r() * 18, 6 + r() * 34, r() < 0.5 ? '#557a48' : '#2f4a2a');
      }, 21 + v);
    }
    case 'deadtree': {
      return mk(32, 44, (W - 32) / 2, H - 42, (p) => {
        p.fill(14, 14, 4, 28, '#4a3a2c');
        p.fill(8, 12, 7, 2, '#4a3a2c'); p.fill(6, 6, 2, 7, '#4a3a2c');
        p.fill(18, 18, 8, 2, '#4a3a2c'); p.fill(24, 10, 2, 9, '#4a3a2c');
        p.fill(15, 4, 2, 10, '#4a3a2c'); p.fill(12, 40, 8, 2, '#3a2c20');
      }, 5);
    }
    case 'bush':
      return mk(20, 16, (W - 20) / 2, H - 15, (p, r) => {
        p.blob(10, 9, 9, 6, '#4f6a30');
        for (let i = 0; i < 30; i++) p.px(2 + r() * 16, 4 + r() * 10, r() < 0.5 ? '#62803c' : '#3e5626');
        if (v % 2) for (let i = 0; i < 4; i++) p.px(4 + r() * 12, 5 + r() * 8, '#b83a3a');
      }, 31 + v);
    case 'rock':
      return mk(W, H, 0, 0, (p, r) => {
        p.blob(W / 2, H / 2 + 1, W / 2 - 1, H / 2 - 2, '#7d786e');
        p.blob(W / 2 - 2, H / 2 - 1, W / 2 - 4, H / 2 - 4, '#918b80');
        p.speckle(2, 2, W - 4, H - 4, ['#6a665e'], 0.1, r);
      }, 41 + v);
    case 'car': case 'policecar': case 'wreck': case 'ambulance': {
      const len = W - 2, wid = H - 4;
      return mk(W, H + 4, 0, -4, (p, r) => {
        const col = kind === 'policecar' ? '#e8e6e0' : kind === 'ambulance' ? '#efece2' : kind === 'wreck' ? '#4a3e38' : CAR_COLS[v % CAR_COLS.length];
        carBody(p, 1, 4, len, wid, col, r, kind === 'wreck' ? 0.8 : 0.35, kind === 'wreck');
        const top = wid - 7;
        if (kind === 'policecar') {
          p.fill(2, 4 + top, len - 2, 2, '#24324a');
          const m = Math.floor(len / 2);
          p.fill(m - 3, 5, 3, 3, '#e03030'); p.fill(m, 5, 3, 3, '#3060e0'); p.px(m - 2, 5, '#ff9a9a'); p.px(m + 1, 5, '#9ab8ff');
        }
        if (kind === 'ambulance') {
          // furgone: cassone alto, croce rossa sul tetto, banda sulla fiancata
          p.fill(3, 5, Math.floor(len * 0.62), top - 2, '#f6f2e8');
          p.fill(3, 5, Math.floor(len * 0.62), 1, '#ffffff');
          const cx = 3 + Math.floor(len * 0.31);
          p.fill(cx - 1, 7, 3, top - 6, '#c83a2a'); p.fill(cx - 4, 4 + Math.floor(top / 2), 9, 3, '#c83a2a');
          p.fill(1, 4 + top + 3, len, 1, '#c83a2a');
          p.fill(len - 12, 5, 3, 2, '#e03030'); p.fill(len - 9, 5, 3, 2, '#3060e0');
          if (state) { p.fill(4, 4 + top + 1, 9, 5, '#1b1520'); p.fill(5, 4 + top + 2, 7, 3, '#3a2a2a'); p.px(7, 4 + top + 3, '#7a1e1e'); }
        }
      }, 51 + v);
    }
    case 'bus': {
      return mk(W, H + 4, 0, -4, (p, r) => {
        const len = W - 2, wid = H - 4, col = '#d9a52a';
        p.fill(4, wid + 2, 6, 3, '#1e1e22'); p.fill(len - 12, wid + 2, 6, 3, '#1e1e22');
        p.fill(1, 4, len, wid, col);
        p.fill(1, wid, len, 4, shade(col, -0.3));
        p.fill(1, 4, len, 1, shade(col, 0.25));
        for (let x = 6; x < len - 8; x += 7) { p.fill(x, wid - 1, 5, 3, '#4d6b77'); p.px(x + 1, wid - 1, '#a8cbd6'); }
        p.fill(len - 6, 6, 4, wid - 8, '#4d6b77');
        p.fill(1, wid - 3, len, 1, '#1e1e22');
        p.speckle(1, 4, len, wid, ['#a07a22', '#7a5a1a'], 0.06, r);
        // tetto con lamiere (come un fortino)
        if (v === 1) { for (let x = 4; x < len - 4; x += 9) p.fill(x, 5, 7, 3, '#6a6d72'); }
      }, 61 + v);
    }
    case 'truck': {
      return mk(W, H + 6, 0, -6, (p, r) => {
        const len = W - 2, wid = H - 4;
        p.fill(4, wid + 4, 5, 3, '#1e1e22'); p.fill(len - 10, wid + 4, 5, 3, '#1e1e22'); p.fill(len - 18, wid + 4, 5, 3, '#1e1e22');
        p.fill(1, 6, len - 12, wid, '#5a6340'); // telone
        for (let x = 4; x < len - 12; x += 6) p.fill(x, 6, 1, wid, '#4a5234');
        p.fill(1, wid + 2, len - 12, 4, '#3f462c');
        p.fill(len - 11, 9, 11, wid - 3, '#68704a'); p.fill(len - 5, 10, 3, wid - 6, '#4d6b77');
        p.fill(len - 11, wid + 2, 11, 4, '#4a5234');
        p.speckle(1, 6, len, wid, ['#4a5234'], 0.1, r);
      }, 71);
    }
    case 'barrel': case 'toxic':
      return mk(12, 16, (W - 12) / 2, H - 15, (p, r) => {
        const c = kind === 'toxic' ? '#c9a42a' : ['#7a3a2a', '#3f5a6a', '#5a6a3a'][v % 3];
        p.fill(1, 3, 10, 12, c); p.fill(1, 3, 3, 12, shade(c, -0.3)); p.fill(8, 3, 2, 12, shade(c, 0.2));
        p.blob(6, 3, 5, 2, shade(c, 0.1)); p.blob(6, 3, 3, 1, shade(c, -0.35));
        p.fill(1, 7, 10, 1, shade(c, -0.4)); p.fill(1, 11, 10, 1, shade(c, -0.4));
        if (kind === 'toxic') { p.fill(4, 8, 4, 3, '#1b1520'); p.px(5, 9, '#c9a42a'); p.fill(3, 1, 5, 2, '#7ae03a'); }
        p.speckle(1, 3, 10, 12, ['#5a3a22'], 0.08, r);
      }, 81 + v);
    case 'crate': case 'crate_aurora': case 'ammo':
      return mk(W, H + 4, 0, -4, (p, r) => {
        const c = kind === 'crate_aurora' ? '#d8dde2' : kind === 'ammo' ? '#4f5a36' : '#5f6a3c';
        const top = shade(c, 0.15);
        p.fill(1, 1, W - 2, H - 4, top);
        p.fill(1, H - 3, W - 2, 6, shade(c, -0.2));
        p.fill(1, 1, W - 2, 1, shade(c, 0.35));
        p.fill(3, 3, W - 6, 1, shade(c, -0.1)); p.fill(3, H - 7, W - 6, 1, shade(c, -0.1));
        if (kind === 'crate_aurora') { p.blob(W / 2, H / 2 - 1, 3, 3, '#3ec0e0'); p.blob(W / 2, H / 2 - 1, 1, 1, '#e8fbff'); p.fill(2, H - 2, W - 4, 1, '#3ec0e0'); }
        else if (kind === 'ammo') { p.fill(4, H - 2, 6, 2, '#d8c070'); p.fill(W / 2 - 1, 3, 2, H - 8, '#3a4228'); }
        else { p.fill(4, H - 2, 3, 2, '#d8d0b0'); p.fill(8, H - 2, 3, 2, '#d8d0b0'); p.speckle(1, 1, W - 2, H - 2, ['#4a5430'], 0.06, r); }
      }, 91 + v);
    case 'woodcrate': case 'junk':
      if (kind === 'junk') return mk(W + 4, H + 4, -2, -4, (p, r) => {
        const cols = ['#7a4a30', '#62666b', '#8a7038', '#566052', '#9a9a8a', '#3a3a3e'];
        for (let i = 0; i < 26; i++) { const x = 2 + r() * (W - 4), y = 4 + r() * (H - 4); p.fill(x, y, 2 + r() * 5, 2 + r() * 3, cols[Math.floor(r() * cols.length)]); }
        p.fill(W / 2 - 3, H / 2, 7, 3, '#2a2a2e'); p.blob(W / 2 - 4, H - 2, 3, 2, '#1e1e22');
      }, 101 + v);
      return mk(W, H + 3, 0, -3, (p, r) => {
        p.fill(1, 1, W - 2, H - 3, '#9b7244'); p.fill(1, H - 2, W - 2, 4, '#7a5432');
        p.fill(1, 1, W - 2, 1, '#b88a56'); p.fill(1, 1, 1, H - 2, '#6a4a2a'); p.fill(W - 2, 1, 1, H - 2, '#6a4a2a');
        p.fill(2, 2, W - 4, 1, '#6a4a2a'); for (let i = 3; i < W - 3; i += 4) p.fill(i, 3, 1, H - 6, '#86603a');
        p.speckle(1, 1, W - 2, H - 2, ['#6a4a2a'], 0.05, r);
      }, 111 + v);
    case 'tires':
      return mk(W, H, 0, 0, (p) => {
        for (const [x, y] of [[5, 9], [11, 9], [8, 5]] as const) { p.blob(x, y, 4, 3, '#26262a'); p.blob(x, y, 2, 1, '#4a4a50'); }
      }, 121);
    case 'dumpster':
      return mk(W, H + 6, 0, -6, (p) => {
        p.fill(1, 2, W - 2, H - 2, '#3e5a44'); p.fill(1, H - 1, W - 2, 6, '#2e4433');
        p.fill(1, 2, W - 2, 2, '#4d6d54'); p.fill(3, H + 1, 4, 2, '#d8c070');
      }, 131);
    case 'trash':
      return mk(W, H, 0, 0, (p, r) => {
        for (let i = 0; i < 3; i++) p.blob(4 + i * 4 + r() * 2, 9 + r() * 3, 4, 3, i % 2 ? '#2a2a2e' : '#3a3a3e');
        p.px(5, 6, '#5a5a62'); p.px(10, 8, '#5a5a62');
      }, 141 + v);
    case 'bed': case 'bunk':
      return mk(W, H + 3, 0, -3, (p) => {
        const sheet = kind === 'bunk' ? '#5a6340' : ['#8a3a3a', '#3f5a7a', '#6a6a3a'][v % 3];
        p.fill(1, 2, W - 2, H - 3, '#6a4a2a');
        p.fill(2, 3, W - 4, H - 6, sheet);
        p.fill(2, 3, W - 4, 4, '#e6e0d0');
        p.fill(2, H - 3, W - 4, 2, shade(sheet, -0.3));
        p.fill(1, H - 1, W - 2, 4, '#4a3420');
      }, 151 + v);
    case 'shelf': case 'shelf_food': case 'medcab':
      return mk(W, H + 12, 0, -12, (p, r) => {
        const body = kind === 'medcab' ? '#d8d8d0' : '#6e6a62';
        p.fill(1, 1, W - 2, H + 10, shade(body, -0.25));
        p.fill(1, 1, W - 2, 3, shade(body, 0.1));
        for (let y = 5; y < H + 10; y += 5) {
          p.fill(2, y, W - 4, 1, shade(body, 0.1));
          for (let x = 3; x < W - 3; x += 3) if (r() < 0.75) p.fill(x, y - 3, 2, 3, ['#c03a2a', '#d8b040', '#3a7ac0', '#5a9a3a', '#e6e0d0'][Math.floor(r() * 5)]);
        }
        if (kind === 'medcab') { p.fill(W / 2 - 1, 2, 2, 1, '#c22'); }
      }, 161 + v);
    case 'fridge':
      return mk(W, H + 12, 0, -12, (p) => {
        p.fill(1, 1, W - 2, H + 10, '#d6d4cc'); p.fill(1, 1, 3, H + 10, '#aeaca4');
        p.fill(1, 9, W - 2, 1, '#8e8c84'); p.fill(W - 4, 4, 1, 3, '#6e6c64'); p.fill(W - 4, 12, 1, 5, '#6e6c64');
      }, 171);
    case 'locker':
      return mk(W, H + 12, 0, -12, (p) => {
        for (let x = 1; x < W - 1; x += 6) { p.fill(x, 1, 5, H + 10, '#5a6a7a'); p.fill(x, 1, 1, H + 10, '#43505c'); p.fill(x + 1, 3, 3, 1, '#2e3640'); p.fill(x + 1, 5, 3, 1, '#2e3640'); p.px(x + 3, 10, '#c8ccd0'); }
      }, 181);
    case 'cabinet': case 'desk': case 'table': case 'counter': case 'stove':
      return mk(W, H + 4, 0, -4, (p, r) => {
        const top = kind === 'counter' ? '#8a6440' : kind === 'stove' ? '#cfcac0' : kind === 'desk' ? '#6a4a30' : '#7d5634';
        p.fill(1, 1, W - 2, H - 3, top);
        p.fill(1, 1, W - 2, 1, shade(top, 0.25));
        p.fill(1, H - 2, W - 2, 5, shade(top, -0.3));
        if (kind === 'stove') { p.blob(5, 6, 2, 2, '#2a2a2e'); p.blob(W - 6, 6, 2, 2, '#2a2a2e'); }
        if (kind === 'desk') { p.fill(3, 3, 6, 4, '#e6e0d0'); p.fill(W - 9, 2, 6, 5, '#2a2e36'); p.fill(W - 8, 3, 4, 3, '#3a6a8a'); }
        if (kind === 'table') { p.fill(3, 4, 3, 3, '#d8d0c0'); if (r() < 0.6) p.fill(W - 7, 3, 3, 4, '#3a7ac0'); }
        if (kind === 'counter') { p.fill(3, 3, 4, 2, '#d8c070'); p.fill(W - 8, 2, 5, 4, '#5a5a62'); p.fill(W - 7, 3, 3, 1, '#7ae03a'); }
        if (kind === 'cabinet') { p.fill(3, H - 1, 2, 1, '#d8c070'); p.fill(W - 5, H - 1, 2, 1, '#d8c070'); }
      }, 191 + v);
    case 'sofa':
      return mk(W, H + 4, 0, -4, (p) => {
        const c = ['#6a3a4a', '#3a5a5a', '#7a6a4a'][v % 3];
        p.fill(1, 1, W - 2, 5, shade(c, -0.15)); p.fill(1, 5, W - 2, H - 5, c); p.fill(1, 1, 3, H, shade(c, -0.25)); p.fill(W - 4, 1, 3, H, shade(c, -0.25));
        p.fill(1, H, W - 2, 4, shade(c, -0.4));
      }, 201 + v);
    case 'machine':
      return mk(W, H + 14, 0, -14, (p, r) => {
        p.fill(1, 1, W - 2, H + 12, '#5a5f55'); p.fill(1, 1, W - 2, 4, '#6f7468');
        p.fill(3, 7, W - 6, 6, '#3a3f38'); p.blob(W / 2, 10, 3, 2, '#2a2a2e');
        p.fill(3, H + 6, W - 6, 2, '#c9a42a'); for (let x = 3; x < W - 3; x += 4) p.fill(x, H + 6, 2, 2, '#1e1e22');
        p.speckle(1, 1, W - 2, H + 12, ['#8a5a3a', '#4a4f46'], 0.08, r);
        p.fill(W - 6, 3, 2, 2, '#e03a2a');
      }, 211 + v);
    case 'container':
      return mk(W, H + 12, 0, -12, (p, r) => {
        const c = ['#8a3a2a', '#2f5a7a', '#5a7a3a', '#b8742e'][v % 4];
        p.fill(1, 1, W - 2, H + 10, c);
        for (let x = 3; x < W - 2; x += 3) p.fill(x, 12, 1, H - 2, shade(c, -0.25));
        p.fill(1, 1, W - 2, 10, shade(c, 0.12));
        p.fill(1, 11, W - 2, 1, shade(c, -0.4));
        p.speckle(1, 1, W - 2, H + 10, ['#6a4a30'], 0.05, r);
      }, 221 + v);
    case 'stairs':
      return mk(W, H, 0, 0, (p) => {
        p.fill(0, 0, W, H, '#3a3028');
        for (let y = 0; y < H; y += 3) { p.fill(1, y, W - 2, 2, '#8a7458'); p.fill(1, y + 2, W - 2, 1, '#4a3a2a'); }
        p.fill(0, 0, 1, H, '#2a2018'); p.fill(W - 1, 0, 1, H, '#2a2018');
        if (state === 1) { p.fill(W / 2 - 1, 3, 2, 6, '#e8e0a0'); p.fill(W / 2 - 3, 4, 6, 1, '#e8e0a0'); p.fill(W / 2 - 2, 3, 4, 1, '#e8e0a0'); }
        else { p.fill(W / 2 - 1, 4, 2, 6, '#a0c8e8'); p.fill(W / 2 - 3, 8, 6, 1, '#a0c8e8'); p.fill(W / 2 - 2, 9, 4, 1, '#a0c8e8'); }
      }, 231, false);
    case 'falo': // il Falò, cuore dell'avamposto (le fiamme sono particelle)
      return mk(W + 8, H + 6, -4, -4, (p, r) => {
        p.blob((W + 8) / 2, H / 2 + 6, W / 2 + 2, H / 2 - 1, '#5a5148');
        for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; p.blob((W + 8) / 2 + Math.cos(a) * (W / 2), H / 2 + 6 + Math.sin(a) * (H / 2 - 3), 2, 2, i % 2 ? '#8a857a' : '#6f6b62'); }
        p.fill((W + 8) / 2 - 7, H / 2 + 3, 14, 3, '#5a3a22'); p.fill((W + 8) / 2 - 3, H / 2 + 1, 3, 8, '#4a3020');
        if (state) p.speckle((W + 8) / 2 - 5, H / 2 + 2, 10, 6, ['#ff9a2a', '#e0502a', '#ffd25a'], 0.3, r);
        else p.speckle((W + 8) / 2 - 5, H / 2 + 2, 10, 6, ['#3a3a3a', '#555'], 0.3, r);
      }, 241);
    case 'brazier':
      return mk(12, 16, (W - 12) / 2, H - 15, (p) => {
        p.fill(2, 4, 8, 7, '#4a4a50'); p.fill(2, 4, 8, 1, '#6a6a72'); p.fill(3, 11, 1, 4, '#3a3a3e'); p.fill(8, 11, 1, 4, '#3a3a3e');
        p.fill(3, 5, 6, 2, '#e0602a');
      }, 251);
    case 'workbench':
      return mk(W, H + 6, 0, -6, (p) => {
        p.fill(1, 3, W - 2, H - 4, '#8a6440'); p.fill(1, 3, W - 2, 1, '#b08a5a');
        p.fill(1, H - 1, W - 2, 6, '#5a3e24');
        p.fill(4, 4, 6, 2, '#8d939b'); p.fill(12, 5, 2, 5, '#c23a2a'); p.fill(W - 9, 4, 5, 3, '#5a5f66'); p.px(W - 7, 4, '#d8c070');
        p.fill(2, 1, 2, 3, '#8d939b');
      }, 261);
    case 'chest':
      return mk(W, H + 3, 0, -3, (p) => {
        p.fill(1, 3, W - 2, H - 4, '#7a5432'); p.fill(1, 3, W - 2, 4, '#9b7244'); p.fill(1, 7, W - 2, 1, '#4a3420');
        p.fill(1, H - 1, W - 2, 3, '#5a3e24'); p.fill(W / 2 - 1, 6, 2, 3, '#d8c070');
        p.fill(2, 3, 1, H - 2, '#5a5f66'); p.fill(W - 3, 3, 1, H - 2, '#5a5f66');
      }, 271);
    case 'planter': case 'crops':
      return mk(W, H + 4, 0, -4, (p, r) => {
        if (kind === 'planter') { p.fill(1, 3, W - 2, H - 2, '#7a5432'); p.fill(1, H, W - 2, 3, '#5a3e24'); }
        p.fill(2, 4, W - 4, H - 4, '#4b3624');
        for (let i = 0; i < 6 + w * 4; i++) { const x = 3 + r() * (W - 6), y = 3 + r() * (H - 6); p.fill(x, y, 1, 3, '#5a8a3a'); p.px(x - 1, y, '#7aa04a'); p.px(x + 1, y + 1, '#7aa04a'); if (r() < 0.25) p.px(x, y - 1, state ? '#e0602a' : '#d8c040'); }
      }, 281 + v);
    case 'turret':
      return mk(18, 22, (W - 18) / 2, H - 20, (p) => {
        p.fill(3, 14, 12, 6, '#4a4f56'); p.fill(4, 12, 10, 3, '#5d636b');
        p.fill(5, 6, 8, 7, '#6b727a'); p.fill(5, 6, 8, 1, '#8d939b');
        p.fill(12, 8, 6, 2, '#2a2b30'); p.px(8, 8, '#e03a2a');
        p.fill(2, 19, 2, 2, '#3a3e44'); p.fill(14, 19, 2, 2, '#3a3e44');
      }, 291);
    case 'spikes':
      return mk(W, H, 0, 0, (p) => {
        for (let i = 0; i < 4; i++) { const x = 2 + i * 4; p.fill(x, 9, 2, 5, '#7a5432'); p.px(x, 7, '#cfc8b8'); p.px(x + 1, 8, '#a8a090'); p.fill(x - 1, 12, 4, 1, '#5a3e24'); }
      }, 301);
    case 'generator':
      return mk(W, H + 6, 0, -6, (p) => {
        p.fill(1, 3, W - 2, H - 2, '#b8742e'); p.fill(1, 3, W - 2, 2, '#d8944a'); p.fill(3, 6, 6, 5, '#3a3a3e'); p.fill(W - 6, 6, 3, 3, '#2a2a2e'); p.fill(1, H + 1, W - 2, 3, '#7a4a20');
      }, 311);
    case 'tent':
      return mk(W, H + 8, 0, -8, (p, r) => {
        const c = v % 2 ? '#5a6340' : '#6a5a3e';
        for (let y = 0; y < H + 4; y++) { const half = Math.min(W / 2 - 1, 2 + y * 0.9); p.fill(W / 2 - half, y + 2, half * 2, 1, y % 5 === 0 ? shade(c, -0.2) : c); }
        p.fill(W / 2 - 3, H - 2, 6, 8, '#2a2620'); p.fill(W / 2, 2, 1, H + 2, shade(c, -0.35));
        p.speckle(1, 2, W - 2, H, [shade(c, 0.1)], 0.05, r);
      }, 321 + v);
    case 'barrier':
      return mk(W, H + 4, 0, -4, (p) => {
        p.fill(1, 3, W - 2, H - 3, '#9a978e'); p.fill(1, 3, W - 2, 2, '#b5b2a8'); p.fill(1, H, W - 2, 4, '#77746c');
        for (let x = 2; x < W - 2; x += 6) p.fill(x, 6, 3, 3, '#c94a2a');
      }, 331);
    case 'lamppost':
      return mk(10, 40, (W - 10) / 2, H - 38, (p) => {
        p.fill(4, 6, 2, 32, '#3e4248'); p.fill(4, 3, 6, 2, '#3e4248'); p.fill(7, 5, 3, 2, state ? '#ffe9a0' : '#8d939b'); p.fill(2, 36, 6, 2, '#2e3236');
      }, 341);
    case 'hydrant':
      return mk(10, 14, (W - 10) / 2, H - 13, (p) => { p.fill(3, 3, 4, 10, '#c03a2a'); p.fill(2, 6, 6, 2, '#a02a1a'); p.fill(3, 2, 4, 2, '#e05a3a'); }, 351);
    case 'corpse':
      return mk(W, H, 0, 0, (p, r) => {
        p.blob(8, 10, 7, 4, '#5a1414'); p.blob(10, 9, 5, 3, '#7a1a1a');
        p.fill(3, 8, 9, 3, ['#4a5a3a', '#5a4a3a', '#3a4a5a'][v % 3]); p.blob(13, 9, 3, 2, '#c8a080'); p.fill(1, 9, 3, 1, '#2a2620');
        p.speckle(0, 4, 16, 10, ['#8a1a1a'], 0.06, r);
      }, 361 + v, false);
    case 'radio':
      return mk(W, H + 4, 0, -4, (p) => {
        p.fill(1, 3, W - 2, H - 3, '#6a4a30'); p.fill(1, H, W - 2, 4, '#4a3420');
        p.fill(3, 1, 10, 7, '#3a3e36'); p.fill(4, 2, 4, 3, '#2a2e26'); p.fill(9, 2, 3, 1, '#d8c070'); p.px(10, 4, '#7ae03a'); p.fill(12, -3, 1, 5, '#8d939b');
      }, 371);
    case 'repeater': // ripetitore del "Canto": antenna con dischi pulsanti
      return mk(22, 46, (W - 22) / 2, H - 44, (p) => {
        p.fill(9, 8, 4, 34, '#4a4f56'); for (let y = 10; y < 40; y += 5) { p.fill(7, y, 8, 1, '#5d636b'); }
        p.fill(4, 38, 14, 6, '#3a3e44'); p.fill(5, 39, 4, 2, state ? '#3a3a3a' : '#3ef0c0');
        p.blob(11, 6, 6, 3, '#6b727a'); p.blob(11, 6, 3, 1, state ? '#3a3a3a' : '#3ef0c0');
        p.fill(10, 0, 2, 4, '#8d939b');
      }, 381);
    case 'eco_core':
      return mk(W, H + 16, 0, -16, (p) => {
        p.fill(2, 10, W - 4, H + 4, '#2a2e36'); p.fill(2, 10, W - 4, 2, '#4a505a');
        p.blob(W / 2, 14, 7, 7, '#1a1e24'); p.blob(W / 2, 14, 5, 5, state ? '#5a2a2a' : '#3ef0c0'); p.blob(W / 2, 14, 2, 2, '#eafffa');
        for (let x = 4; x < W - 4; x += 4) p.fill(x, H + 8, 2, 4, '#3ef0c0');
      }, 391);
    case 'blastdoor':
      return mk(W, H + 12, 0, -12, (p) => {
        p.fill(0, 0, W, H + 12, '#4a4f56');
        if (!state) { p.fill(2, 2, W - 4, H + 8, '#6b727a'); for (let y = 4; y < H + 8; y += 4) p.fill(2, y, W - 4, 1, '#c9a42a'); p.fill(W / 2 - 3, H / 2 + 2, 6, 4, '#2a2e36'); p.px(W / 2, H / 2 + 3, '#e03a2a'); }
        else p.fill(2, 2, W - 4, H + 8, '#15171c');
      }, 401 + state);
    case 'papers':
      return mk(W, H, 0, 0, (p) => {
        p.fill(3, 5, 7, 6, '#e8e2cc'); p.fill(6, 3, 7, 6, '#f2ecd8'); for (let y = 4; y < 9; y += 2) p.fill(7, y, 5, 1, '#8a8478'); p.px(11, 4, '#c22');
      }, 411, false);
    case 'well':
      return mk(W, H + 12, 0, -12, (p) => {
        p.blob(W / 2, H / 2 + 6, W / 2 - 2, H / 2 - 3, '#7d786e'); p.blob(W / 2, H / 2 + 5, W / 2 - 5, H / 2 - 6, '#1e2a30');
        p.fill(3, 0, 2, H / 2 + 6, '#5a3e24'); p.fill(W - 5, 0, 2, H / 2 + 6, '#5a3e24'); p.fill(2, 0, W - 4, 3, '#7a5432');
        p.fill(W / 2, 3, 1, 6, '#c8b890'); p.fill(W / 2 - 2, 8, 4, 3, '#6a5a3a');
      }, 421);
    case 'flag':
      return mk(18, 40, (W - 18) / 2, H - 38, (p) => {
        p.fill(3, 2, 2, 36, '#5a5048'); p.fill(5, 3, 12, 8, '#8a2a2a'); p.fill(5, 3, 12, 1, '#a83a3a');
        p.fill(9, 5, 4, 4, '#e8dcb0'); p.px(10, 6, '#1b1520'); p.px(12, 6, '#1b1520'); p.fill(10, 8, 2, 1, '#1b1520');
        p.fill(1, 37, 6, 2, '#3a3028');
      }, 431);
    case 'antenna':
      return mk(24, 64, (W - 24) / 2, H - 62, (p) => {
        for (let y = 4; y < 60; y++) { const half = 1 + (y / 60) * 8; p.px(12 - half, y, '#6a7078'); p.px(12 + half, y, '#6a7078'); if (y % 6 === 0) p.fill(12 - half, y, half * 2, 1, '#5a6068'); }
        p.fill(11, 0, 2, 6, '#8d939b'); p.fill(10, 0, 4, 2, state ? '#ff4a3a' : '#a02a1a');
        p.fill(3, 58, 18, 4, '#3a3e44');
      }, 441 + state);
    case 'sign':
      return mk(W, 24, 0, H - 22, (p) => { p.fill(W / 2 - 1, 8, 2, 14, '#5a3e24'); p.fill(1, 1, W - 2, 8, '#d8d0b0'); p.fill(1, 1, W - 2, 1, '#f0e8c8'); for (let x = 3; x < W - 3; x += 3) p.fill(x, 4, 2, 2, '#3a3028'); }, 451);
    case 'board': // bacheca dei contratti
      return mk(W, H + 14, 0, -14, (p, r) => {
        p.fill(2, 10, 2, H + 4, '#5a3e24'); p.fill(W - 4, 10, 2, H + 4, '#5a3e24');
        p.fill(1, 1, W - 2, 12, '#7a5432'); p.fill(2, 2, W - 4, 10, '#a08a6a');
        for (let i = 0; i < 4; i++) { const x = 3 + r() * (W - 10), y = 3 + r() * 5; p.fill(x, y, 5, 4, '#f0e8d0'); p.px(x + 2, y, '#c22'); }
      }, 461);
  }
  return mk(W, H, 0, 0, (p) => p.fill(1, 1, W - 2, H - 2, '#ff00ff'));
}

/** Ombra morbida a puntini sotto personaggi e oggetti. */
const shadowCache = new Map<number, Canvas>();
export function shadowSprite(wpx: number): Canvas {
  const hit = shadowCache.get(wpx);
  if (hit) return hit;
  const h = Math.max(3, Math.round(wpx * 0.36));
  const p = new Painter(wpx, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < wpx; x++) {
      const dx = (x + 0.5 - wpx / 2) / (wpx / 2), dy = (y + 0.5 - h / 2) / (h / 2);
      const d = dx * dx + dy * dy;
      if (d < 1) p.px(x, y, d < 0.45 ? 'rgba(15,10,20,0.42)' : 'rgba(15,10,20,0.22)');
    }
  shadowCache.set(wpx, p.c);
  return p.c;
}
