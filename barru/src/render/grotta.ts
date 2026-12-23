// Le grotte: roccia continua a strati attorno alle gallerie (un solo rilievo, non massi in fila),
// pavimento irregolare di terra e pietra con crepe e pozze, stalattiti e stalagmiti, cristalli e
// funghi che illuminano davvero (la loro luce è cotta in una mappa), buio che inghiotte il resto.
// Ogni grotta ha il suo carattere: lo dice uno `StileGrotta`, che i sotterranei possono riusare.
// I muri e i passaggi del gioco non cambiano: la roccia nasce sempre dentro le caselle di muro.
import * as THREE from 'three';
import type { HouseData } from '../game/house';
import { blocco, caso, condivisiMat, cristallo, Forme, luceMat, masso, ramo, rullo, tornito } from './forme';
import { glowTex } from './fxtex';
import { seeded, valueNoise } from './pixel';
import { materialeAcqua } from './acqua';
import { sottoPassi } from './sotterranei';

export type Trama = 'spaccata' | 'strati' | 'colonne' | 'ghiaccio' | 'terra' | 'arenaria' | 'porosa' | 'colata';

export interface StileGrotta {
  /** roccia: in luce, media, in ombra, e la fascia di colore che la attraversa */
  roccia: [string, string, string, string];
  /** ciò che si posa sulle sporgenze: muschio, neve, sabbia, cenere */
  cima: string;
  cimaK: number;
  /** pavimento: terra e pietra */
  terra: string;
  pietra: string;
  /** colore dell'acqua e quante pozze (0-1); null = niente acqua */
  acqua: { fondo: string; cielo: string; quanta: number } | null;
  /** luci: colori dei cristalli e dei funghi */
  cristalli: string[];
  quantiCristalli: number;
  funghi: string[];
  quantiFunghi: number;
  /** cosa la rende diversa dalle altre */
  segni: ('muschio' | 'radici' | 'ossa' | 'miniera' | 'costole' | 'lava' | 'ghiaccio' | 'canne' | 'raggi' | 'funghi-giganti' | 'urne' | 'sabbia')[];
  /** la trama della roccia */
  trama: Trama;
  /** altezza delle pareti in fondo */
  alta: number;
}

export const STILI: Record<string, StileGrotta> = {
  troll: { roccia: ['#8a917c', '#626a5a', '#363c34', '#7c7458'], cima: '#3e6a2c', cimaK: 0.95, terra: '#7a6a50', pietra: '#8a8a7a', acqua: { fondo: '#16302e', cielo: '#7fc8b0', quanta: 0.4 }, cristalli: ['#7dffb0'], quantiCristalli: 0.25, funghi: ['#6ae0a0', '#9ad84a'], quantiFunghi: 1, segni: ['muschio', 'radici', 'ossa'], trama: 'spaccata', alta: 2.7 },
  miniera: { roccia: ['#8c86a4', '#605a78', '#322e44', '#7a5a8a'], cima: '#a49cc0', cimaK: 0.25, terra: '#645a70', pietra: '#847e98', acqua: { fondo: '#1a2240', cielo: '#8ab8ff', quanta: 0.15 }, cristalli: ['#7fd6ff', '#c77dff', '#ff8ae0'], quantiCristalli: 1.6, funghi: ['#8a9aff'], quantiFunghi: 0.15, segni: ['miniera'], trama: 'strati', alta: 2.8 },
  verme: { roccia: ['#d8b880', '#a8804e', '#5c4026', '#c08a4a'], cima: '#7e5228', cimaK: 0.9, terra: '#c8a268', pietra: '#b08c5c', acqua: null, cristalli: ['#ffb04a', '#ffd86a'], quantiCristalli: 0.5, funghi: ['#ffc07a'], quantiFunghi: 0.2, segni: ['sabbia', 'costole', 'ossa'], trama: 'arenaria', alta: 2.5 },
  ares: { roccia: ['#6e6266', '#443a40', '#1e1a20', '#6a2c24'], cima: '#8a7e7c', cimaK: 0.35, terra: '#5a4c4c', pietra: '#6e6266', acqua: null, cristalli: ['#ff6a3a'], quantiCristalli: 0.3, funghi: ['#ff7a4a'], quantiFunghi: 0, segni: ['lava', 'urne', 'ossa'], trama: 'colonne', alta: 2.9 },
  vespro: { roccia: ['#a08c70', '#74624c', '#3e3226', '#8a6a44'], cima: '#4c7a2c', cimaK: 1, terra: '#8c7050', pietra: '#9c8a70', acqua: { fondo: '#1c3440', cielo: '#a8d8f0', quanta: 0.25 }, cristalli: ['#ffd88a'], quantiCristalli: 0.2, funghi: ['#ffc86a', '#ff9a7a'], quantiFunghi: 0.7, segni: ['raggi', 'radici', 'muschio'], trama: 'terra', alta: 2.5 },
  allagata: { roccia: ['#7c9490', '#506864', '#26383a', '#5a6a4a'], cima: '#4a7450', cimaK: 0.7, terra: '#5a6454', pietra: '#74827c', acqua: { fondo: '#0e3a44', cielo: '#6adce0', quanta: 1.5 }, cristalli: ['#5affd8'], quantiCristalli: 0.35, funghi: ['#4adcd0', '#7affc0'], quantiFunghi: 0.8, segni: ['canne', 'muschio'], trama: 'colata', alta: 2.5 },
  brina: { roccia: ['#cfe4f4', '#8cb0cc', '#466a8c', '#a8d4f0'], cima: '#dcecf8', cimaK: 1, terra: '#6c8ca8', pietra: '#84a6be', acqua: { fondo: '#5a9cc4', cielo: '#e0f4ff', quanta: 0.45 }, cristalli: ['#9fe8ff', '#c8f4ff'], quantiCristalli: 0.9, funghi: ['#a8e0ff'], quantiFunghi: 0, segni: ['ghiaccio'], trama: 'ghiaccio', alta: 2.7 },
  // la tana di Vigilio sotto la fontana: pietra nera e violetta, cristalli d'anima e le urne dei suoi morti
  cripta: { roccia: ['#7c7890', '#4c485e', '#22202c', '#3e6a64'], cima: '#5a5670', cimaK: 0.4, terra: '#565064', pietra: '#6e687e', acqua: { fondo: '#0e3430', cielo: '#7dffcf', quanta: 0.35 }, cristalli: ['#7dffcf', '#8a7aff'], quantiCristalli: 0.9, funghi: ['#7dffcf'], quantiFunghi: 0.25, segni: ['urne', 'ossa'], trama: 'spaccata', alta: 3 },
  spore: { roccia: ['#8a74a8', '#5c4a7c', '#2c2244', '#4a7a78'], cima: '#7a4aa0', cimaK: 0.8, terra: '#5c4e74', pietra: '#766890', acqua: { fondo: '#2a1c4a', cielo: '#c08aff', quanta: 0.3 }, cristalli: ['#c88aff'], quantiCristalli: 0.2, funghi: ['#7dffb0', '#d88aff', '#7ad0ff'], quantiFunghi: 1.4, segni: ['funghi-giganti', 'muschio'], trama: 'porosa', alta: 2.6 },
};

/** Lo stile di una grotta dal suo nome (per le grotte nuove si passa lo stile a mano). */
export function stileDi(nome = ''): StileGrotta {
  const k = /^Cripta/.test(nome) ? 'cripta' : /Troll/.test(nome) ? 'troll' : /Cristalli/.test(nome) ? 'miniera' : /Verme/.test(nome) ? 'verme' : /Ares/.test(nome) ? 'ares' : /Vespro/.test(nome) ? 'vespro' : /Allagata/.test(nome) ? 'allagata' : /Brina/.test(nome) ? 'brina' : /Spore/.test(nome) ? 'spore' : 'troll';
  return STILI[k];
}

// ───────────────────────── texture ─────────────────────────

function tela(w: number, h: number, seed: number, f: (x: number, y: number) => number, warm = 0.03): THREE.CanvasTexture {
  return finisci(telaPassi(w, h, seed, f, warm));
}
/** porta in fondo un lavoro a passi */
function finisci<T>(g: Generator<void, T>): T {
  for (;;) {
    const q = g.next();
    if (q.done) return q.value;
  }
}
export function* telaPassi(w: number, h: number, seed: number, f: (x: number, y: number) => number, warm = 0.03): Generator<void, THREE.CanvasTexture> {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const im = g.createImageData(w, h);
  void seed;
  for (let y = 0; y < h; y++) {
    if (y % 8 === 7) yield;
    for (let x = 0; x < w; x++) {
      const v = Math.max(0, Math.min(1, f(x, y)));
      const i = (y * w + x) * 4;
      im.data[i] = Math.min(255, v * 255 * (1 + warm));
      im.data[i + 1] = v * 255;
      im.data[i + 2] = v * 255 * (1 - warm);
      im.data[i + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  t.userData.shared = true;
  return t;
}

/** gradini di luce: la roccia si legge a pennellate di pochi toni, non come rumore */
export const toni = (v: number, n: number) => Math.round(v * n) / n;

const hashPx = (x: number, y: number) => caso(x * 1.37 + 11, y * 2.11 + 5, 3);

/** crepe che camminano, si biforcano e si assottigliano; ogni tratto ha il labbro in luce sotto */
const crepe = (px: Float32Array, M: number, quante: number, lung: number, r: () => number) => {
  const at = (x: number, y: number) => (((y % M) + M) % M) * M + (((x % M) + M) % M);
  const via = (x: number, y: number, a: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const X = Math.round(x), Y = Math.round(y);
      px[at(X, Y)] *= 0.5;
      if (i < n * 0.5) px[at(X + 1, Y)] *= 0.62;
      px[at(X, Y + 1)] *= 1.13;
      a += (r() - 0.5) * 1.1;
      x += Math.cos(a);
      y += Math.sin(a);
      if (r() < 0.05 && n - i > 6) via(x, y, a + (r() < 0.5 ? 0.9 : -0.9), (n - i) * 0.5);
    }
  };
  for (let i = 0; i < quante; i++) via(r() * M, r() * M, r() * 6.28, lung * (0.5 + r()));
};
/** sassi e ciottoli: ognuno col lato in luce e la sua ombra */
const sassi = (px: Float32Array, M: number, quanti: number, grossi: number, r: () => number) => {
  for (let i = 0; i < quanti; i++) {
    const cx = Math.floor(r() * M), cy = Math.floor(r() * M);
    const gr = r() < grossi;
    const rx = gr ? 3 + r() * 4 : 1 + r() * 1.6, ry = rx * (0.65 + r() * 0.25);
    const t = 0.7 + r() * 0.24;
    for (let dy = -Math.ceil(ry) - 2; dy <= ry + 2; dy++)
      for (let dx = -Math.ceil(rx) - 2; dx <= rx + 2; dx++) {
        const p = (((cy + dy) % M + M) % M) * M + (((cx + dx) % M + M) % M);
        const e = (dx / rx) ** 2 + (dy / ry) ** 2;
        const o = ((dx - 1) / rx) ** 2 + ((dy - 1.4) / ry) ** 2;
        if (e <= 1) px[p] = t * (1.02 - ((dx / rx) * 0.16 + (dy / ry) * 0.24)) + (dx < 0 && dy < 0 && e > 0.45 ? 0.08 : 0);
        else if (o <= 1.15) px[p] *= 0.7;
      }
  }
};

/** Le pareti: 8 caselle prima di ripetersi, ognuna con la sua roccia. Si dipinge solo quella che serve. */
const pareti = new Map<Trama, THREE.Texture>();
function* parete(k: Trama): Generator<void, THREE.Texture> {
  const c0 = pareti.get(k);
  if (c0) return c0;
  const M = 256;
  const r = seeded(91 + k.length * 7 + k.charCodeAt(0));
  const a = valueNoise(r, 32), b = valueNoise(r, 64), c = valueNoise(r, 8), e = valueNoise(r, 16);
  /** celle di Voronoi stirate (sx, sy = quante celle per lato): distanza dal bordo e numero della cella */
  const celle = (sx: number, sy: number, storto: number) => {
    const P = Array.from({ length: sx * sy }, () => [r(), r(), r()]);
    return (x: number, y: number): [number, number, number, number] => {
      const X = (x / M) * sx, Y = (y / M) * sy, x0 = Math.floor(X), y0 = Math.floor(Y);
      let d1 = 9, d2 = 9, id = 0, ox = 0, oy = 0;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const q = P[((((y0 + j) % sy) + sy) % sy) * sx + ((((x0 + i) % sx) + sx) % sx)];
          const dx = x0 + i + 0.5 + (q[0] - 0.5) * storto - X, dy = y0 + j + 0.5 + (q[1] - 0.5) * storto - Y;
          const d = Math.hypot(dx, dy);
          if (d < d1) (d2 = d1), (d1 = d), (id = q[2]), (ox = dx), (oy = dy);
          else if (d < d2) d2 = d;
        }
      return [d2 - d1, id, ox, oy];
    };
  };
  let f: (x: number, y: number) => number;
  const grana = (x: number, y: number) => (b(x / 4, y / 4) - 0.5) * 0.12 + toni(a(x / 8, y / 8), 4) * 0.12;
  if (k === 'spaccata') {
    // blocchi spigolosi: ogni faccia ha la sua luce, spigolo chiaro in alto e fenditura sotto
    const g = celle(11, 13, 1), p = celle(27, 31, 1);
    f = (x, y) => {
      const wx = x + (e(x / 16, y / 16) - 0.5) * 14, wy = y + (e(x / 16 + 7, y / 16) - 0.5) * 14;
      const [d, id, ox, oy] = g(wx, wy), [d2, id2] = p(wx, wy);
      let v = 0.56 + id * 0.24 + (ox * 0.16 + oy * -0.24) + grana(x, y) + (id2 - 0.5) * 0.09;
      if (d < 0.07) v *= oy > 0 ? 0.5 : 0.62;
      else if (d < 0.15 && oy < 0) v += 0.13;
      else if (d2 < 0.08 && id > 0.45) v *= 0.8;
      return v;
    };
  } else if (k === 'colonne') {
    // basalto: prismi verticali affiancati, tagliati a quote diverse
    const W = [0, 19, 33, 52, 70, 84, 103, 119, 138, 152, 171, 189, 204, 223, 238, 256];
    const T = W.map(() => [Math.floor(r() * 80), 38 + Math.floor(r() * 40), r()]);
    f = (x, y) => {
      const xx = (((x + (e(3, y / 16) - 0.5) * 3) % M) + M) % M;
      let i = 0;
      while (W[i + 1] <= xx) i++;
      const w = W[i + 1] - W[i], u = (xx - W[i]) / w, [o, pas, t] = T[i];
      // tre facce per prisma: in luce, di fronte, in ombra
      let v = (u < 0.28 ? 0.84 : u < 0.72 ? 0.68 : 0.5) * (0.85 + t * 0.25) + grana(x, y) * 0.8 - 0.05;
      if (xx - W[i] < 1) v *= 0.42;
      const m = (((y + o + (u - 0.5) * 5) % pas) + pas) % pas;
      if (m < 1.2) v *= 0.5;
      else if (m < 2.6) v += 0.12;
      if (hashPx(x, y >> 2) < 0.02) v *= 0.8;
      return v;
    };
  } else if (k === 'ghiaccio') {
    // ghiaccio liscio: piani larghi e lucidi, venature bianche in profondità, colature
    const g = celle(5, 4, 1);
    f = (x, y) => {
      const wx = x + (c(x / 32, y / 32) - 0.5) * 50, wy = y + (c(x / 32 + 3, y / 32) - 0.5) * 50;
      const [d, id, ox, oy] = g(wx, wy);
      let v = 0.66 + toni(id * 0.5 + (ox - oy) * 0.4 + 0.3, 5) * 0.2 + (e(x / 6, y / 40) - 0.5) * 0.12;
      if (d < 0.022) v = 0.97;
      else if (d < 0.06) v += 0.07;
      const riga = e(x / 16 + y / 90, y / 64);
      if (riga > 0.71 && riga < 0.735) v += 0.14;
      return v;
    };
  } else if (k === 'terra') {
    // terra compatta: zolle morbide, sassi incastrati e radici sottili che scendono
    const px = new Float32Array(M * M);
    for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) px[y * M + x] = 0.6 + toni(e(x / 16, y / 16) * 0.6 + a(x / 8, y / 8) * 0.4, 6) * 0.24 + (b(x / 4, y / 4) - 0.5) * 0.14 + (hashPx(x, y) < 0.06 ? -0.13 : hashPx(x, y + 1) < 0.06 ? 0.07 : 0);
    sassi(px, M, 90, 0.5, r);
    for (let i = 0; i < 26; i++) {
      let x = r() * M, y = r() * M;
      const n = 30 + r() * 70, w0 = 1 + r() * 2;
      let d = (r() - 0.5) * 0.6;
      for (let q = 0; q < n; q++) {
        d = d * 0.96 + (r() - 0.5) * 0.35;
        x += d;
        y -= 1;
        const w = Math.max(1, Math.round(w0 * (1 - q / n)));
        for (let u = -1; u <= w; u++) {
          const p = (((Math.floor(y) % M) + M) % M) * M + (((Math.floor(x + u) % M) + M) % M);
          px[p] = u < 0 ? px[p] * 0.6 : u === 0 ? 0.92 : u === w ? px[p] * 0.55 : 0.74;
        }
      }
    }
    f = (x, y) => px[y * M + x];
  } else if (k === 'arenaria') {
    // arenaria levigata dal vento: fasce sottili e morbide che si incrociano, qualche nicchia
    const g = celle(6, 7, 1);
    f = (x, y) => {
      const [d, id] = g(x + (c(x / 32, y / 32) - 0.5) * 40, y * 1);
      // ogni lente di sabbia ha la sua pendenza
      const t = y + (c(x / 32, y / 64) - 0.5) * 34 + x * (id > 0.6 ? 0.25 : id > 0.3 ? 0 : -0.25) * 0;
      const s = Math.sin(t * 0.42 + id * 9) * 0.5 + Math.sin(t * 0.17 + id * 5) * 0.5;
      let v = 0.72 + toni(s, 4) * 0.12 + (b(x / 4, y / 4) - 0.5) * 0.09 + (id - 0.5) * 0.12;
      if (d < 0.05) v *= 0.8;
      const n = a(x / 8, y / 12);
      if (n > 0.8) v *= 0.68;
      else if (n > 0.76) v *= 0.85;
      return v;
    };
  } else if (k === 'porosa') {
    // roccia spugnosa: conche rotonde di ogni misura, orlo chiaro
    const g = celle(15, 15, 0.9), p = celle(37, 37, 1);
    f = (x, y) => {
      const wx = x + (e(x / 16, y / 16) - 0.5) * 12, wy = y + (e(x / 16 + 7, y / 16) - 0.5) * 12;
      const [d, id, , oy] = g(wx, wy), [d2, id2] = p(wx, wy);
      let v = 0.68 + grana(x, y);
      if (id > 0.42) v = d > 0.42 ? 0.4 + (oy < 0 ? 0.12 : 0) : d > 0.3 ? (oy < 0 ? 0.56 : 0.86) : v;
      else if (d2 > 0.5 && id2 > 0.5) v *= 0.6;
      return v;
    };
  } else if (k === 'colata') {
    // roccia bagnata: colate di calcare a pieghe morbide, che gocciolano
    f = (x, y) => {
      const u = x + (e(x / 16, y / 32) - 0.5) * 16;
      const p = Math.sin(u * 0.29 + (c(x / 32, 2) - 0.5) * 9), q = Math.sin(u * 0.71 + a(x / 8, y / 32) * 3);
      let v = 0.66 + toni(p * 0.62 + q * 0.38, 5) * 0.2 + (b(x / 4, y / 8) - 0.5) * 0.1;
      const g = (((y + a(x / 8, 1) * 40 + p * 6) % 64) + 64) % 64;
      if (g < 2) v *= 0.55;
      else if (g < 5) v += 0.13;
      return v;
    };
  } else {
    // strati spezzati da faglie: a ogni faglia gli strati saltano di quota
    const pass = [0, 9, 15, 27, 34, 47, 56, 64, 77, 83, 97, 106, 118, 128, 141, 146, 160, 171, 176, 190, 203, 211, 222, 235, 241, 256];
    const g = celle(5, 3, 1);
    f = (x, y) => {
      const [d, id] = g(x, y + (c(x / 32, y / 32) - 0.5) * 60);
      const yy = y + (e(x / 16, 3) - 0.5) * 22 + (a(x / 8, 9) - 0.5) * 5 + Math.floor(id * 5) * 21;
      const m = ((yy % M) + M) % M;
      let i = 0;
      while (pass[i + 1] <= m) i++;
      const px = m - pass[i];
      let v = 0.6 + (((i * 37) % 11) / 11) * 0.18 + grana(x, y) - (px / (pass[i + 1] - pass[i])) * 0.1;
      if (px < 1) v += 0.15;
      else if (pass[i + 1] - m <= 1.2) v *= 0.64;
      if (d < 0.03) v *= 0.5;
      else if (d < 0.05) v += 0.08;
      return v;
    };
  }
  const t = yield* telaPassi(M, M, 91, f);
  pareti.set(k, t);
  return t;
}

let cache: { piano: THREE.Texture; suolo: THREE.Texture } | null = null;
function texture() {
  if (cache) return cache;
  const N = 128;
  const r = seeded(91);
  const a = valueNoise(r, 16), b = valueNoise(r, 32);
  const pp = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) pp[y * N + x] = 0.68 + toni(a(x / 8, y / 8), 5) * 0.2 + (b(x / 4, y / 4) - 0.5) * 0.12 + (hashPx(x, y) < 0.05 ? 0.08 : hashPx(x, y + 1) < 0.05 ? -0.12 : 0);
  crepe(pp, N, 3, 11, r);
  sassi(pp, N, 26, 0.1, r);
  const piano = tela(N, N, 92, (x, y) => pp[y * N + x]);
  // pavimento: 8 caselle prima di ripetersi
  const M = 256;
  const r2 = seeded(177);
  const s1 = valueNoise(r2, 8), s2 = valueNoise(r2, 32), s3 = valueNoise(r2, 64);
  const px = new Float32Array(M * M);
  for (let y = 0; y < M; y++)
    for (let x = 0; x < M; x++) {
      const terra = s1(x / 32, y / 32) * 0.65 + s2(x / 8, y / 8) * 0.35;
      let v = 0.66 + toni(s2(x / 8, y / 8), 5) * 0.18 + (s3(x / 4, y / 4) - 0.5) * 0.12;
      // lastre di pietra affioranti: più chiare, col bordo netto
      if (terra > 0.6) v += 0.1;
      else if (terra > 0.585) v *= 0.7;
      px[y * M + x] = v;
    }
  crepe(px, M, 20, 34, r2);
  sassi(px, M, 430, 0.12, r2);
  const suolo = tela(M, M, 177, (x, y) => px[y * M + x]);
  return (cache = { piano, suolo });
}

// ───────────────────────── costruzione ─────────────────────────

export interface VistaGrotta {
  /** torce e fuochi da far tremolare */
  fiamme: { flame: THREE.Mesh; x: number; z: number; s: number }[];
  /** cose che la rifinitura comune non deve toccare */
  vivi: THREE.Object3D[];
}

const liscia = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** lato dei riquadri in cui si divide la grotta: fuori dallo schermo non si disegnano */
export const RIQ = 12;

/** Costruisce la grotta della pianta `d` dentro `group`, tutta in una volta. */
export function costruisciGrotta(d: HouseData, group: THREE.Group, flameFn: (c: string) => THREE.Mesh, st?: StileGrotta): VistaGrotta {
  return finisci(grottaPassi(d, group, flameFn, st));
}

/**
 * La stessa cosa a passi di pochi millisecondi: chi chiama va avanti un po' per fotogramma mentre
 * l'eroe si avvicina all'ingresso, così entrare non ferma il gioco.
 */
export function* grottaPassi(d: HouseData, group: THREE.Group, flameFn: (c: string) => THREE.Mesh, st: StileGrotta = stileDi(d.name)): Generator<void, VistaGrotta> {
  const W = d.w, H = d.h;
  const r = seeded(977 + (d.bld ?? 0) * 131);
  const vista: VistaGrotta = { fiamme: [], vivi: [] };
  const metti = (o: THREE.Object3D) => {
    group.add(o);
    vista.vivi.push(o);
    return o;
  };
  const muro = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H || d.walls[y * W + x] === 1;
  const vicino = (x: number, y: number) => {
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (!muro(x + ox, y + oy)) return true;
    return false;
  };
  /** colonna sola in mezzo a una caverna: diventa un gruppo di stalagmiti */
  const sola = (x: number, y: number): boolean => muro(x, y) && !muro(x - 1, y) && !muro(x + 1, y) && !muro(x, y - 1) && !muro(x, y + 1);
  /** muro che diventa rilievo (le colonne sole sono stalagmiti a parte) */
  const pieno = (x: number, y: number) => muro(x, y) && !sola(x, y);
  const rumore = valueNoise(seeded(31 + (d.bld ?? 0)), 64);
  const nn = (x: number, z: number, q: number) => rumore(x * q + 7.3, z * q + 3.1) - 0.5;

  // ── altezza della roccia per casella: bassa davanti (non copre mai l'eroe), alta in fondo e ai lati
  const alt = new Float32Array((W + 2) * (H + 2));
  const alti: { x: number; y: number }[] = [];
  for (let y = -1; y <= H; y++)
    for (let x = -1; x <= W; x++) {
      let h: number;
      if (!pieno(x, y)) h = 0.3;
      else {
        let front = false;
        for (let oy = 1; oy <= 3 && !front; oy++) for (let ox = -1; ox <= 1; ox++) if (!muro(x + ox, y - oy)) front = true;
        const side = !front && (!muro(x - 1, y) || !muro(x + 1, y));
        h = front ? 0.42 + nn(x, y, 0.6) * 0.3 : side ? st.alta * 0.68 + nn(x, y, 0.5) * 0.8 : st.alta + nn(x, y, 0.4) * 1.2;
        if (!front && !muro(x, y + 1)) alti.push({ x, y });
      }
      alt[(y + 1) * (W + 2) + x + 1] = h;
    }
  const altezza = (px: number, pz: number) => {
    const fx = Math.max(0, Math.min(W + 0.999, px + 0.5)), fz = Math.max(0, Math.min(H + 0.999, pz + 0.5));
    const x0 = Math.floor(fx), z0 = Math.floor(fz);
    const tx = fx - x0, tz = fz - z0;
    const A = (i: number, j: number) => alt[Math.min(H + 1, j) * (W + 2) + Math.min(W + 1, i)];
    return (A(x0, z0) * (1 - tx) + A(x0 + 1, z0) * tx) * (1 - tz) + (A(x0, z0 + 1) * (1 - tx) + A(x0 + 1, z0 + 1) * tx) * tz;
  };

  // ── distanza dal pavimento (dentro la roccia) e dalla roccia (sul pavimento), punto per punto
  // bastano le caselle di confine, e si cercano una volta sola per casella di partenza
  const orli: [number, number][][] = [[], []];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const k = pieno(x, y);
      if (pieno(x - 1, y) !== k || pieno(x + 1, y) !== k || pieno(x, y - 1) !== k || pieno(x, y + 1) !== k || pieno(x - 1, y - 1) !== k || pieno(x + 1, y - 1) !== k || pieno(x - 1, y + 1) !== k || pieno(x + 1, y + 1) !== k) orli[k ? 1 : 0].push([x, y]);
    }
  const vicine = new Map<number, [number, number][]>();
  const dist = (px: number, pz: number, versoMuro: boolean, max = 3) => {
    const x0 = Math.floor(px), z0 = Math.floor(pz);
    if (pieno(x0, z0) === versoMuro) return 0;
    const key = ((z0 + 1) * (W + 2) + x0 + 1) * 2 + (versoMuro ? 1 : 0);
    let l = vicine.get(key);
    if (!l) {
      l = orli[versoMuro ? 1 : 0].filter(([x, y]) => Math.abs(x - x0) <= 5 && Math.abs(y - z0) <= 5).sort((a, b) => Math.hypot(a[0] - x0, a[1] - z0) - Math.hypot(b[0] - x0, b[1] - z0));
      // le più lontane della prima di oltre una diagonale non possono vincere
      const m = l.length ? Math.hypot(l[0][0] - x0, l[0][1] - z0) + 2.9 : 0;
      l = l.filter(([x, y]) => Math.hypot(x - x0, y - z0) <= m);
      vicine.set(key, l);
    }
    let m = max * max;
    for (const [x, y] of l) {
      const dx = Math.max(x - px, 0, px - x - 1), dz = Math.max(y - pz, 0, pz - y - 1);
      const q = dx * dx + dz * dz;
      if (q < m) m = q;
    }
    return Math.sqrt(m);
  };

  /** quanto si è dentro la roccia, con gli spigoli smussati: mai oltre il bordo vero del muro */
  const dentro = (px: number, pz: number, q: number) => {
    // lontano dal bordo lo smusso non conta più
    if (q > 1.2) return q;
    let s = 0, p = 0;
    for (let b = -2; b <= 2; b++)
      for (let a = -2; a <= 2; a++) {
        const w = Math.exp(-(a * a + b * b) * 0.4);
        p += w;
        if (pieno(Math.floor(px + a * 0.68), Math.floor(pz + b * 0.68))) s += w;
      }
    return Math.min(q, Math.max((s / p - 0.45) * 2, q * 0.8 - 0.08));
  };

  // ── pozze: macchie irregolari sul pavimento, lontane dalla porta
  const pozze: { x: number; z: number; r: number; f: number }[] = [];
  if (st.acqua)
    for (let y = 2; y < H - 5; y++)
      for (let x = 2; x < W - 2; x++) {
        if (muro(x, y) || r() > 0.055 * st.acqua.quanta) continue;
        if (pozze.length > 40) continue;
        const R = 0.6 + r() * (st.acqua.quanta > 1 ? 1.5 : 0.8);
        if (pozze.some((p) => Math.hypot(p.x - x, p.z - y) < (p.r + R) * 1.2)) continue;
        pozze.push({ x: x + 0.5, z: y + 0.5, r: R, f: r() * 60 });
      }
  /** raggio della riva a un certo angolo: ogni pozza ha la sua sagoma, più o meno allungata */
  const riva = (p: { r: number; f: number }, a: number) => p.r * (1 + (0.1 + (p.f % 1) * 0.22) * Math.cos((a - p.f) * 2) + 0.12 * Math.sin(a * 3 + p.f * 1.7) + 0.07 * Math.sin(a * 5 - p.f) + 0.04 * Math.sin(a * 9 + p.f * 3));
  /** >0 dentro una pozza (1 al centro) */
  const inPozza = (px: number, pz: number) => {
    let m = 0;
    for (const p of pozze) {
      const dx = px - p.x, dz = pz - p.z;
      if (Math.abs(dx) > 3 || Math.abs(dz) > 3) continue;
      const a = Math.atan2(dz, dx);
      m = Math.max(m, 1 - Math.hypot(dx, dz * 1.15) / riva(p, a));
    }
    return m;
  };

  // ── luci cotte: chi le accende sono cristalli, funghi, lava, torce, raggi
  const luci: { x: number; z: number; c: THREE.Color; r: number; k: number }[] = [];
  const luce = (x: number, z: number, c: string, raggio: number, k: number) => luci.push({ x, z, c: new THREE.Color(c), r: raggio, k });

  let luciTex: THREE.Texture | null = null;
  let superficie = (_x: number, _z: number) => 0;
  const T = texture();
  const F = new Forme();
  const L = new Forme(true);
  const accesi = new Map<string, Forme>();
  /** pezzi che brillano di luce propria, un materiale per colore */
  const acceso = (c: string) => {
    let f = accesi.get(c);
    if (!f) accesi.set(c, (f = new Forme()));
    return f;
  };
  const aloni: { x: number; y: number; z: number; c: THREE.Color; s: number }[] = [];
  const [cL, cM, cO, cF] = st.roccia.map((c) => new THREE.Color(c));
  const cima = new THREE.Color(st.cima);

  // ── la roccia: un rilievo a terrazze con il passo di un quarto di casella
  {
    const N = 4, S = 1 / N;
    const nx = W * N + 1, nz = H * N + 1;
    // caselle abbastanza vicine al pavimento da vedersi: il resto è buio e non si costruisce
    const serve = new Uint8Array(W * H);
    for (const [x, y] of orli[0]) for (let b = Math.max(0, y - 5); b <= Math.min(H - 1, y + 5); b++) serve.fill(1, b * W + Math.max(0, x - 5), b * W + Math.min(W, x + 6));
    const X = new Float32Array(nx * nz), Y = new Float32Array(nx * nz), Z = new Float32Array(nx * nz), D = new Float32Array(nx * nz).fill(9);
    for (let j = 0; j < nz; j++) {
      if (j % 3 === 2) yield;
      for (let i = 0; i < nx; i++) {
        const p = j * nx + i;
        const x = i * S, z = j * S;
        const tx = Math.min(W - 1, Math.floor(x)), tz = Math.min(H - 1, Math.floor(z));
        X[p] = x;
        Z[p] = z;
        if (!serve[tz * W + tx]) continue;
        const q = dist(x, z, false, 4.6);
        D[p] = q;
        if (q <= 0.001) {
          Y[p] = -0.12;
          continue;
        }
        const h = altezza(x, z);
        // la parete parte a filo del muro o poco più dentro, mai sul pavimento
        const e = dentro(x, z, q) - Math.max(0, nn(x, z, 1.1) * 0.4);
        if (e <= 0) {
          Y[p] = -0.12;
          continue;
        }
        const g = h > 1 ? 0.24 * liscia(0, 0.1, e) + 0.2 * liscia(0.14, 0.24, e + nn(x, z, 1.1) * 0.1) + 0.24 * liscia(0.3, 0.42, e + nn(x, z, 0.8) * 0.16) + 0.2 * liscia(0.5, 0.66, e + nn(z, x, 0.9) * 0.2) + 0.12 * liscia(0.8, 1.2, e) : liscia(0, 0.22, e) * 0.72 + liscia(0.3, 0.6, e) * 0.28;
        Y[p] = h * g + nn(x, z, 1.4) * 0.22 * Math.min(1, q * 1.6) * Math.min(1, h) + nn(x, z, 3.1) * 0.1 * Math.min(1, q * 3);
        if (q > 0.12) {
          X[p] += nn(x + 9, z, 2.3) * 0.16;
          Z[p] += nn(x, z + 9, 2.3) * 0.16;
        }
      }
    }
    type Balla = { p: number[]; n: number[]; c: number[]; u: number[]; l: number[] };
    const ripide = new Map<number, Balla>(), piane = new Map<number, Balla>();
    const balla = (m: Map<number, Balla>, x: number, z: number) => {
      const k = Math.floor(z / RIQ) * 64 + Math.floor(x / RIQ);
      let b = m.get(k);
      if (!b) m.set(k, (b = { p: [], n: [], c: [], u: [], l: [] }));
      return b;
    };
    superficie = (x, z) => Y[Math.max(0, Math.min(nz - 1, Math.round(z * N))) * nx + Math.max(0, Math.min(nx - 1, Math.round(x * N)))];
    // normali dolci, mescolate a quelle delle facce: la parete è una, ma resta scolpita
    const dolci = new Float32Array(nx * nz * 3);
    for (let j = 1; j + 1 < nz; j++)
      for (let i = 1; i + 1 < nx; i++) {
        const p = j * nx + i;
        const gx = (Y[p + 1] - Y[p - 1]) / (2 * S), gz = (Y[p + nx] - Y[p - nx]) / (2 * S), l = Math.hypot(gx, 1, gz);
        dolci[p * 3] = -gx / l;
        dolci[p * 3 + 1] = 1 / l;
        dolci[p * 3 + 2] = -gz / l;
      }
    const c = new THREE.Color();
    const tri = (a: number, b: number, q: number) => {
      const ux = X[b] - X[a], uy = Y[b] - Y[a], uz = Z[b] - Z[a], vx = X[q] - X[a], vy = Y[q] - Y[a], vz = Z[q] - Z[a];
      let mx = uy * vz - uz * vy, my = uz * vx - ux * vz, mz = ux * vy - uy * vx;
      const l = Math.hypot(mx, my, mz) || 1;
      mx /= l;
      my /= l;
      mz /= l;
      const ripida = my < 0.72;
      const B = balla(ripida ? ripide : piane, (X[a] + X[b] + X[q]) / 3, (Z[a] + Z[b] + Z[q]) / 3);
      const dm = (D[a] + D[b] + D[q]) / 3;
      const buio = 1 - liscia(1.5, 4, dm);
      // coordinate: sulle pareti la u corre lungo la faccia e la v è la quota (gli strati sono in piano)
      const lungoX = Math.abs(mz) >= Math.abs(mx);
      for (const k of [a, b, q]) {
        B.p.push(X[k], Y[k], Z[k]);
        const ax = mx * 0.45 + dolci[k * 3] * 0.55, ay = my * 0.45 + dolci[k * 3 + 1] * 0.55, az = mz * 0.45 + dolci[k * 3 + 2] * 0.55, al = Math.hypot(ax, ay, az) || 1;
        B.n.push(ax / al, ay / al, az / al);
        if (ripida) B.u.push((lungoX ? X[k] + Z[k] * 0.3 : Z[k] - X[k] * 0.3 + 3.7) / 8, (Y[k] * 1.15 + nn(X[k], Z[k], 0.3) * 1.5 + nn(X[k], Z[k], 0.9) * 0.5) / 8);
        else B.u.push(X[k] / 4, Z[k] / 4);
        B.l.push(X[k] / W, Z[k] / H);
        // strati di colore, scuro ai piedi, chiaro in cresta; sulle sporgenze muschio, neve o sabbia
        const y = Y[k], h = Math.max(0.3, altezza(X[k], Z[k]));
        const t = Math.max(0, Math.min(1, y / Math.min(2.4, h * 1.1)));
        c.copy(cO).lerp(cM, liscia(0, 0.35, t)).lerp(cL, liscia(0.3, 1, t) * 0.85);
        const fascia = Math.sin(y * 5.2 + nn(X[k], Z[k], 0.35) * 5);
        if (fascia > 0.72) c.lerp(cF, 0.55);
        else if (fascia < -0.6) c.multiplyScalar(0.82);
        if (my > 0.6) c.lerp(cima, st.cimaK * liscia(0.6, 0.92, my) * liscia(-0.12, 0.16, nn(X[k], Z[k], 0.75) + 0.05) * liscia(0.1, 0.28, y));
        // la cima si stacca dal pavimento: più scura, con l'orlo in luce e il piede nell'ombra
        const sopra = liscia(0.72, 0.95, my) * liscia(0.12, 0.3, y);
        const m = (0.42 + 0.72 * liscia(-0.02, 0.4, y)) * (1 - 0.42 * sopra * liscia(0.25, 0.6, dm)) * buio * (0.93 + caso(a, b, q) * 0.14);
        B.c.push(c.r * m, c.g * m, c.b * m);
      }
    };
    yield;
    for (let j = 0; j + 1 < nz; j++) {
      if (j % 4 === 3) yield;
      for (let i = 0; i + 1 < nx; i++) {
        const a = j * nx + i, b = a + 1, e = a + nx, f = e + 1;
        const m = Math.min(D[a], D[b], D[e], D[f]);
        if (Math.max(D[a], D[b], D[e], D[f]) <= 0.001 || m > 4.05 || Math.max(D[a], D[b], D[e], D[f]) > 5) continue;
        if ((i + j) % 2) {
          tri(a, e, b);
          tri(b, e, f);
        } else {
          tri(a, e, f);
          tri(a, f, b);
        }
      }
    }
    const mappa = mappaLuci(W, H, luci, muro);
    luciTex = mappa.tex;
    const trama = yield* parete(st.trama);
    const lucida = st.segni.includes('ghiaccio');
    const opaco = (map: THREE.Texture): THREE.Material => (lucida ? new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.45, lightMap: mappa.tex, lightMapIntensity: 5 }) : new THREE.MeshLambertMaterial({ map, vertexColors: true, lightMap: mappa.tex, lightMapIntensity: 5 }));
    for (const [M, tex] of [[ripide, trama], [piane, T.piano]] as const) {
      const mt = opaco(tex);
      for (const B of M.values()) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
        g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(B.n, (v) => Math.round(v * 127)), 3, true));
        g.setAttribute('color', new THREE.BufferAttribute(Uint16Array.from(B.c, (v) => Math.min(65535, Math.round(v * 65535))), 3, true));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(B.u, 2));
        g.setAttribute('uv1', new THREE.Float32BufferAttribute(B.l, 2));
        g.computeBoundingSphere();
        const m = new THREE.Mesh(g, mt);
        m.castShadow = M === ripide;
        m.receiveShadow = true;
        metti(m);
        yield;
      }
    }

    // ── il pavimento: rilievo leggero, terra e pietra a chiazze, più scuro contro la roccia
    const P: number[] = [], C: number[] = [], U: number[] = [], U1: number[] = [];
    const indici = new Map<number, number[]>();
    const Q = 3, SQ = 1 / Q, fx = W * Q + 1;
    const id = new Int32Array(fx * (H * Q + 1)).fill(-1);
    const terra = new THREE.Color(st.terra), pietra = new THREE.Color(st.pietra), fondo = new THREE.Color(st.acqua?.fondo ?? '#000000');
    const vert = (i: number, j: number) => {
      const k = j * fx + i;
      if (id[k] >= 0) return id[k];
      const x = i * SQ, z = j * SQ;
      const w = dist(x, z, true, 1.4);
      const po = inPozza(x, z);
      const macchia = nn(x, z, 0.22) + nn(x, z, 0.6) * 0.5;
      c.copy(terra).lerp(pietra, liscia(-0.1, 0.18, macchia)).multiplyScalar(1.42 * (0.34 + 0.72 * liscia(0.02, 0.38, w) + 0.06 * liscia(0.3, 1.2, w)) * (0.96 + nn(x, z, 1.3) * 0.36));
      if (po > -0.25) c.multiplyScalar(0.62 + 0.38 * liscia(0.02, -0.25, po)); // riva bagnata
      if (po > 0.02) c.lerp(fondo, liscia(0.02, 0.3, po) * 0.9);
      const y = Math.min(0.03, nn(x, z, 0.9) * 0.08 + nn(x, z, 2.2) * 0.035 - 0.012) - liscia(-0.12, 0.1, po) * 0.2;
      P.push(x, y, z);
      C.push(c.r, c.g, c.b);
      U.push(x / 8, z / 8);
      U1.push(x / W, z / H);
      return (id[k] = P.length / 3 - 1);
    };
    for (let y = 0; y < H; y++) {
      if (y % 3 === 2) yield;
      for (let x = 0; x < W; x++) {
        if (!vicino(x, y)) continue;
        const k = Math.floor(y / RIQ) * 64 + Math.floor(x / RIQ);
        let I = indici.get(k);
        if (!I) indici.set(k, (I = []));
        for (let j = 0; j < Q; j++)
          for (let i = 0; i < Q; i++) {
            const a = vert(x * Q + i, y * Q + j), b = vert(x * Q + i + 1, y * Q + j), e = vert(x * Q + i, y * Q + j + 1), f = vert(x * Q + i + 1, y * Q + j + 1);
            I.push(a, e, b, b, e, f);
          }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setAttribute('uv1', new THREE.Float32BufferAttribute(U1, 2));
    g.setIndex([...indici.values()].flat());
    g.computeVertexNormals();
    yield;
    // i riquadri usano gli stessi vertici: cambia solo quali triangoli disegnano
    const mp = opaco(T.suolo);
    for (const [k, I] of indici) {
      const q = new THREE.BufferGeometry();
      for (const n of Object.keys(g.attributes)) q.setAttribute(n, g.getAttribute(n));
      q.setIndex(I);
      q.boundingSphere = new THREE.Sphere(new THREE.Vector3(((k % 64) + 0.5) * RIQ, 0, (Math.floor(k / 64) + 0.5) * RIQ), RIQ * 0.75);
      const m = new THREE.Mesh(q, mp);
      m.receiveShadow = true;
      metti(m);
    }

    yield* decora();
    yield* mappa.cuoci();
  }

  // ── acqua delle pozze: la stessa superficie viva dei laghi
  if (st.acqua && pozze.length) {
    const P: number[] = [], U: number[] = [];
    // un disco d'acqua e, attorno, la sponda bagnata: `uv.x` scende sotto zero fuori dalla riva
    for (const p of pozze) {
      const n = 32;
      const v = (k: number, q: number) => {
        const a = (k / n) * Math.PI * 2, R = riva(p, a) * q;
        return [p.x + Math.cos(a) * R, q > 1 ? 0.034 : -0.03 + Math.max(0, q - 0.8) * 0.3, p.z + (Math.sin(a) * R) / 1.15];
      };
      const Q = [0, 0.5, 0.8, 1, 1.4];
      for (let i = 0; i < n; i++)
        for (let k = 0; k < 4; k++) {
          const [a, b] = [Q[k], Q[k + 1]];
          P.push(...v(i, a), ...v(i + 1, b), ...v(i, b));
          U.push(1 - a, p.f, 1 - b, p.f, 1 - b, p.f);
          if (!k) continue;
          P.push(...v(i, a), ...v(i + 1, a), ...v(i + 1, b));
          U.push(1 - a, p.f, 1 - a, p.f, 1 - b, p.f);
        }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, materialeAcqua(st.acqua.fondo, st.acqua.cielo, luciTex, W, H));
    m.renderOrder = 1;
    metti(m);
  }

  // ── si fondono i pezzi: roccia e legno, luci, uno per colore di ciò che brilla
  yield;
  for (const m of F.riquadri(condivisiMat().solido, RIQ)) {
    metti(m);
    yield;
  }
  const lm = L.mesh(luceMat());
  if (lm) metti(lm);
  for (const [c, f] of accesi) {
    const m = f.mesh(new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, emissive: c, emissiveIntensity: 0.28, roughness: 0.3 }));
    if (m) {
      m.castShadow = false;
      metti(m);
    }
  }
  if (aloni.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(aloni.flatMap((a) => [a.x, a.y, a.z]), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(aloni.flatMap((a) => [a.c.r * a.s, a.c.g * a.s, a.c.b * a.s]), 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex(), size: 1.5, vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    metti(pts);
  }
  return vista;

  // ───────────────────────── arredo ─────────────────────────

  function* decora(): Generator<void, void> {
    const P = { giu: 0.55, su: 1.2, grana: 0.1 };
    const roccia = st.roccia[1], rocciaL = st.roccia[0], rocciaO = st.roccia[2];
    const ha = (s: StileGrotta['segni'][number]) => st.segni.includes(s);
    /** bordi del pavimento: punto a filo della roccia e direzione verso l'aperto */
    const bordi: { x: number; z: number; dx: number; dz: number; alto: boolean }[] = [];
    for (let y = 1; y < H - 3; y++)
      for (let x = 1; x < W - 1; x++) {
        if (muro(x, y)) continue;
        for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1]] as const) if (muro(x - dx, y - dz) && !sola(x - dx, y - dz)) bordi.push({ x: x + 0.5 - dx * 0.42, z: y + 0.5 - dz * 0.42, dx, dz, alto: altezza(x + 0.5 - dx, y + 0.5 - dz) > 1.2 });
      }
    const libero = (b: { x: number; z: number }, m: number, miei: { x: number; z: number }[]) => !presi.some((p) => Math.hypot(p.x - b.x, p.z - b.z) < 0.85) && !miei.some((p) => Math.hypot(p.x - b.x, p.z - b.z) < m) && d.props.every((p) => Math.hypot(p.x + 0.5 - b.x, p.y + 0.5 - b.z) > 1.3) && inPozza(b.x, b.z) <= 0;
    const presi: { x: number; z: number }[] = [];
    const pesca = (quanti: number, f: (b: (typeof bordi)[number], i: number) => void, ok: (b: (typeof bordi)[number]) => boolean = () => true, m = 1.6) => {
      let n = 0;
      const miei: { x: number; z: number }[] = [];
      for (let t = 0; t < quanti * 40 && n < quanti; t++) {
        const b = bordi[Math.floor(r() * bordi.length)];
        if (!b || !ok(b) || !libero(b, m, miei)) continue;
        presi.push(b);
        miei.push(b);
        f(b, n++);
      }
    };
    const stalagmite = (x: number, z: number, h: number, R: number, inc = 0) => {
      const p: [number, number][] = [[R * 1.25, -0.08], [R * 0.95, h * 0.1], [R * 0.72, h * 0.32], [R * 0.52, h * 0.38], [R * 0.4, h * 0.66], [R * 0.24, h * 0.72], [0, h]];
      F.pezzo(tornito(p, 8), x, 0, z, roccia, { f: 'pietra', rx: inc, rz: inc * 0.7, ry: h * 7, p: { ...P, giu: 0.6, base: rocciaO, baseK: 0.35 } });
    };

    // colonne sole: gruppo di stalagmiti alte
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        if (!sola(x, y)) continue;
        const cx = x + 0.5, cz = y + 0.5;
        stalagmite(cx, cz, 1.65, 0.36);
        for (let k = 0; k < 4; k++) stalagmite(cx + Math.cos(k * 1.6 + x) * 0.34, cz + Math.sin(k * 1.6 + x) * 0.32, 0.45 + (k % 3) * 0.32, 0.17, 0.08);
      }
    // sulle pareti alte: cornicioni con le stalattiti, e sotto le stalagmiti che le aspettano
    for (const p of alti) {
      const v = r();
      if (v > 0.3) continue;
      const h = altezza(p.x + 0.5, p.y + 0.4);
      if (h < 1.3) continue;
      const x = p.x + 0.5 + (r() - 0.5) * 0.4, y = h * (0.62 + r() * 0.16);
      let z = p.y + 1;
      while (z > p.y - 0.5 && superficie(x, z) < y) z -= 0.05;
      z += 0.12;
      for (let k = 0; k < 3; k++) F.pezzo(masso(p.x * 7 + p.y + k, 0.42 - k * 0.07, 0.2 - k * 0.03, 0.34, 15), x + (k - 1) * 0.34, y + (k % 2) * 0.06, z - 0.06, k === 1 ? rocciaL : roccia, { f: 'pietra', k: 0.72, p: { giu: 0.45, su: 1.1, grana: 0.1 } });
      const n = 2 + Math.floor(r() * 4);
      for (let k = 0; k < n; k++) {
        const l = 0.3 + r() * 0.75, R = 0.07 + r() * 0.07;
        const c = ha('ghiaccio') ? '#cfeeff' : roccia;
        F.pezzo(tornito([[0, -l], [R * 0.3, -l * 0.7], [R * 0.55, -l * 0.35], [R, 0], [0, 0.06]], 7), x + (k - (n - 1) / 2) * 0.24 + (r() - 0.5) * 0.08, y - 0.08, z + 0.12 + (k % 2) * 0.1, c, { f: 'pietra', p: { giu: 1.15, su: 0.7, grana: 0.08 } });
      }
      if (v < 0.14) {
        stalagmite(x, p.y + 1.04, 0.35 + r() * 0.4, 0.15);
        stalagmite(x + 0.26, p.y + 1.0, 0.22 + r() * 0.2, 0.1);
      }
    }
    // torce dei minatori dove non c'è già molta luce
    if (!ha('miniera') && !ha('lava'))
      pesca(8, (b) => {
        F.pezzo(ramo([[0, 0, 0], [0.03, 0.65, 0], [0, 1.18, 0]], [0.07, 0.05, 0.045], 6), b.x, 0, b.z, '#6a4a2c', { f: 'legno', p: P });
        F.pezzo(tornito([[0, 0], [0.05, 0], [0.09, 0.09], [0.1, 0.16], [0.06, 0.16], [0, 0.1]], 8), b.x, 1.12, b.z, '#4a443e', { p: { su: 1.3 } });
        for (let k = 0; k < 4; k++) F.pezzo(masso(k + 40, 0.12, 0.08, 0.11, 11), b.x + Math.cos(k * 1.6) * 0.13, 0.03, b.z + Math.sin(k * 1.6) * 0.13, roccia, { f: 'pietra', p: P });
        const fl = flameFn('#ffb766');
        fl.position.set(b.x, 1.36, b.z);
        group.add(fl);
        vista.fiamme.push({ flame: fl, x: b.x, z: b.z, s: 0.95 });
        luce(b.x + b.dx * 0.3, b.z + b.dz * 0.3, '#ffa858', 4.8, 2.8);
      }, undefined, 6.5);
    // cristalli: grappoli grandi piantati nella parete, che accendono la roccia attorno
    yield;
    pesca(Math.round(13 * st.quantiCristalli), (b, i) => {
      const c = st.cristalli[i % st.cristalli.length];
      const f = acceso(c);
      const chiaro = '#' + new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.45).getHexString();
      const scuro = '#' + new THREE.Color(c).multiplyScalar(0.55).getHexString();
      const g = b.alto ? 1 : 0.6;
      const n = 6 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++) {
        const a = k * 2.4 + i, q = k ? 0.1 + r() * 0.22 : 0;
        const h = (k ? 0.35 + r() * 0.6 : 1.15 + r() * 0.35) * g;
        const x = b.x - b.dx * 0.16 + Math.cos(a) * q, z = b.z - b.dz * 0.16 + Math.sin(a) * q;
        f.pezzo(cristallo((k ? 0.07 + r() * 0.05 : 0.15) * g, h, k + i), x, -0.06, z, k % 3 ? c : chiaro, { k: 0.7, rx: Math.sin(a) * (0.25 + q) + b.dz * 0.2, rz: -Math.cos(a) * (0.25 + q) - b.dx * 0.2, p: { giu: 0.35, su: 1.25, bordo: 1.4, grana: 0.2, base: scuro, baseK: 0.5 } });
      }
      for (let k = 0; k < 3; k++) F.pezzo(masso(i * 3 + k, 0.2, 0.11, 0.17, 12), b.x + Math.cos(k * 2.1 + i) * 0.27, 0, b.z + Math.sin(k * 2.1 + i) * 0.24, roccia, { f: 'pietra', p: P });
      luce(b.x, b.z, c, 4.6 * (0.6 + g * 0.4), 3.4 * g);
      aloni.push({ x: b.x, y: 0.5 * g, z: b.z, c: new THREE.Color(c), s: 1 });
    }, undefined, 3.2);
    // funghi luminosi a famiglie, di tutte le taglie
    yield;
    pesca(Math.round(15 * st.quantiFunghi), (b, i) => {
      const c = st.funghi[i % st.funghi.length];
      const f = acceso(c);
      const n = 4 + Math.floor(r() * 5);
      for (let k = 0; k < n; k++) {
        const s = k ? 0.35 + r() * 0.6 : 1.15 + r() * 0.35;
        const a = k * 2.4, q = k ? 0.12 + r() * 0.28 : 0;
        const x = b.x + Math.cos(a) * q + b.dx * 0.05, z = b.z + Math.sin(a) * q + b.dz * 0.05;
        const inc = (r() - 0.5) * 0.4;
        F.pezzo(ramo([[0, 0, 0], [inc * 0.05, 0.12 * s, 0], [inc * 0.12, 0.24 * s, 0]], [0.04 * s, 0.026 * s, 0.024 * s], 6), x, 0, z, '#e8dccc', { p: { giu: 0.6, su: 1.1 } });
        f.pezzo(tornito([[0.03 * s, -0.02 * s], [0.13 * s, -0.045 * s], [0.16 * s, -0.015 * s], [0.13 * s, 0.06 * s], [0.07 * s, 0.115 * s], [0, 0.13 * s]], 10), x + inc * 0.12, 0.24 * s, z, c, { k: 0.62, rz: -inc, p: { giu: 0.4, su: 1.15, grana: 0.08 } });
        for (let w = 0; w < 4; w++) L.pezzo(new THREE.OctahedronGeometry(0.014 * s, 0), x + inc * 0.12 + Math.cos(w * 1.7) * 0.085 * s, 0.24 * s + 0.095 * s, z + Math.sin(w * 1.7) * 0.085 * s, '#ffffff', {});
      }
      luce(b.x, b.z, c, 3.2, 1.9);
      aloni.push({ x: b.x, y: 0.28, z: b.z, c: new THREE.Color(c), s: 0.6 });
    }, undefined, 2.4);

    yield;
    if (ha('muschio'))
      pesca(16, (b) => {
        // tendine di muschio che pendono dalle sporgenze
        const h = altezza(b.x - b.dx * 0.6, b.z - b.dz * 0.6) * 0.62;
        for (let k = 0; k < 6; k++) {
          const l = 0.3 + r() * 0.55, u = (k - 2.5) * 0.12;
          F.pezzo(tornito([[0, -l], [0.03, -l * 0.6], [0.045, -0.05], [0, 0.02]], 4), b.x + b.dz * u + b.dx * 0.03, h, b.z + b.dx * u + b.dz * 0.03, k % 2 ? st.cima : '#' + new THREE.Color(st.cima).multiplyScalar(0.7).getHexString(), { p: { giu: 0.7, su: 1.2 } });
        }
      }, (b) => b.alto, 1.8);
    yield;
    if (ha('radici'))
      pesca(9, (b, i) => {
        // radici che scendono lungo la parete e si allargano a terra
        const h = altezza(b.x - b.dx * 0.7, b.z - b.dz * 0.7) * 0.85;
        for (let k = 0; k < 3; k++) {
          const u = (k - 1) * 0.28 + (r() - 0.5) * 0.1, s = 0.06 + r() * 0.05;
          const X = (o: number, t: number): [number, number, number] => [-b.dx * o + b.dz * (u + t), 0, -b.dz * o + b.dx * (u + t)];
          const q = (o: number, y: number, t: number): [number, number, number] => { const v = X(o, t); return [v[0], y, v[2]]; };
          F.pezzo(ramo([q(0.5, h, 0), q(0.08, h * 0.62, 0.1), q(-0.02, h * 0.28, -0.06), q(-0.16, 0.03, 0.12), q(-0.42 - r() * 0.3, -0.02, 0.2)], [s, s * 1.1, s * 0.9, s * 0.7, 0.012], 6), b.x, 0, b.z, i % 2 ? '#6e5236' : '#5a432c', { f: 'legno', p: { giu: 0.6, su: 1.15 } });
        }
      }, (b) => b.alto && b.dz >= 0, 3);
    yield;
    if (ha('ossa'))
      pesca(7, (b) => {
        F.pezzo(masso(5, 0.14, 0.13, 0.15, 18), b.x, 0.13, b.z, '#d8ccb0', { ry: r() * 6, p: P });
        F.pezzo(blocco(0.13, 0.07, 0.09, 0.02), b.x + b.dx * 0.08, 0.05, b.z + b.dz * 0.08, '#c8bc9e', { p: P });
        for (const s of [-1, 1]) F.pezzo(new THREE.OctahedronGeometry(0.033, 0), b.x + b.dz * s * 0.05 + b.dx * 0.12, 0.14, b.z + b.dx * s * 0.05 + b.dz * 0.12, '#17120e');
        for (let k = 0; k < 3; k++) {
          const a = r() * 6;
          F.pezzo(ramo([[-0.17, 0, 0], [0, 0.015, 0], [0.17, 0, 0]], [0.028, 0.02, 0.028], 6), b.x + Math.cos(k * 2.1) * 0.28, 0.03, b.z + Math.sin(k * 2.1) * 0.24, '#d0c4a6', { ry: a, p: P });
        }
      }, undefined, 3);
    yield;
    if (ha('miniera')) {
      // armature di legno contro le pareti, lanterne, un carrello pieno di cristalli e i binari
      pesca(7, (b) => {
        const h = 1.75;
        const ry = Math.atan2(b.dx, b.dz);
        const at = (u: number): [number, number] => [b.x + b.dz * u, b.z - b.dx * u];
        for (const u of [-0.75, 0.75]) {
          const [x, z] = at(u);
          F.pezzo(ramo([[0, 0, 0], [0.02, h * 0.5, 0], [0, h, 0]], [0.1, 0.085, 0.08], 7), x, 0, z, '#7a5634', { f: 'legno', p: P });
          F.pezzo(masso(Math.floor(x * 5), 0.17, 0.1, 0.15, 11), x, 0.02, z, roccia, { f: 'pietra', p: P });
          F.asse(0.5, 0.1, 0.1, x - (b.dz * u) * 0.24, h - 0.24, z + b.dx * u * 0.24, '#5e4026', { ry, rz: u > 0 ? -0.8 : 0.8, ord: 'YXZ' });
        }
        F.pezzo(ramo([[-0.98, 0, 0], [0, 0.03, 0], [0.98, -0.01, 0]], [0.1, 0.11, 0.1], 7), b.x, h + 0.05, b.z, '#6b4a2c', { f: 'legno', ry, p: P });
        const [lx, lz] = at(0);
        const fl = flameFn('#ffb766');
        fl.position.set(lx + b.dx * 0.06, h - 0.36, lz + b.dz * 0.06);
        group.add(fl);
        vista.fiamme.push({ flame: fl, x: lx, z: lz, s: 0.62 });
        F.pezzo(rullo(0.01, 0.01, 0.22, 4), lx + b.dx * 0.06, h - 0.1, lz + b.dz * 0.06, '#2a2622');
        F.pezzo(tornito([[0, 0], [0.12, 0], [0.04, 0.08], [0, 0.1]], 6), lx + b.dx * 0.06, h - 0.22, lz + b.dz * 0.06, '#4a4450');
        F.pezzo(rullo(0.1, 0.1, 0.03, 6), lx + b.dx * 0.06, h - 0.5, lz + b.dz * 0.06, '#4a4450');
        for (let k = 0; k < 4; k++) F.pezzo(blocco(0.018, 0.27, 0.018, 0), lx + b.dx * 0.06 + (k % 2 ? 0.075 : -0.075), h - 0.36, lz + b.dz * 0.06 + (k > 1 ? 0.075 : -0.075), '#4a4450');
        luce(lx + b.dx * 0.4, lz + b.dz * 0.4, '#ffb060', 4.4, 2.6);
      }, (b) => b.alto, 5);
      pesca(4, (b, i) => {
        // carrello: cassone di lamiera rivettata su quattro ruote, colmo di minerale
        const x = b.x + b.dx * 0.35, z = b.z + b.dz * 0.35, ry = b.dx ? 0 : Math.PI / 2;
        const pz = (g: THREE.BufferGeometry, ox: number, y: number, oz: number, c: string, o = {}) => {
          const s = Math.sin(ry), k = Math.cos(ry);
          F.pezzo(g, x + ox * k + oz * s, y, z - ox * s + oz * k, c, { ry, p: P, ...o });
        };
        pz(blocco(0.5, 0.36, 0.74, 0.03), 0, 0.42, 0, '#5c5866');
        pz(blocco(0.58, 0.06, 0.82, 0.02), 0, 0.6, 0, '#7e7a8a');
        for (const oz of [-0.26, 0.26]) pz(blocco(0.54, 0.38, 0.05, 0.015), 0, 0.42, oz, '#7e7a8a');
        for (const ox of [-0.24, 0.24]) for (const oz of [-0.25, 0.25]) pz(rullo(0.12, 0.12, 0.06, 9).rotateZ(Math.PI / 2), ox, 0.13, oz, '#3a3842');
        for (const ox of [-0.24, 0.24]) pz(blocco(0.045, 0.03, 1.9, 0), ox, 0.02, 0, '#8a8694');
        for (let k = 0; k < 5; k++) pz(blocco(0.72, 0.025, 0.1, 0), 0, 0.008, -0.8 + k * 0.4, '#5e4026');
        const c = st.cristalli[i % st.cristalli.length];
        for (let k = 0; k < 6; k++) acceso(c).pezzo(cristallo(0.06, 0.26 + (k % 3) * 0.08, k), x + Math.cos(k * 1.05) * 0.14, 0.54, z + Math.sin(k * 1.05) * 0.18, c, { rx: Math.sin(k) * 0.6, rz: Math.cos(k) * 0.6, p: { giu: 0.6, su: 1.3 } });
        luce(x, z, c, 2.6, 1.8);
      }, (b) => !b.dz || b.dz > 0, 6);
    }
    yield;
    if (ha('costole')) {
      // la carcassa del verme antico: archi di costole che escono dalla parete e una vertebra
      pesca(6, (b, i) => {
        for (let k = 0; k < 4; k++) {
          const u = (k - 1.5) * 0.42, h = 1.55 - Math.abs(k - 1.5) * 0.22;
          const x = b.x + b.dz * u, z = b.z + b.dx * u;
          F.pezzo(ramo([[-b.dx * 0.3, 0.15, -b.dz * 0.3], [-b.dx * 0.12, h * 0.75, -b.dz * 0.12], [b.dx * 0.22, h, b.dz * 0.22], [b.dx * 0.55, h * 0.72, b.dz * 0.55], [b.dx * 0.62, h * 0.42, b.dz * 0.62]], [0.11, 0.1, 0.085, 0.06, 0.012], 7), x, 0, z, i % 2 ? '#e8dab8' : '#dccca4', { p: { giu: 0.6, su: 1.15 } });
        }
        F.pezzo(masso(i + 2, 0.24, 0.17, 0.2, 15), b.x + b.dx * 0.1, 0.06, b.z + b.dz * 0.1, '#dccca4', { p: P });
      }, (b) => b.alto, 5);
    }
    yield;
    if (ha('sabbia'))
      pesca(20, (b) => {
const q = 0.55 + r() * 0.5;
        F.pezzo(tornito([[q, -0.05], [q * 0.8, 0.03], [q * 0.45, 0.13], [q * 0.16, 0.19], [0, 0.2]], 14), b.x - b.dx * 0.1, 0, b.z - b.dz * 0.1, st.terra, { p: { giu: 0.95, su: 1.15, grana: 0.04 } });
      }, undefined, 1.8);
    yield;
    if (ha('lava')) {
      // fenditure sottili di lava nella parete e lungo i bordi: luce, non pericolo
      pesca(16, (b, i) => {
        const pts: [number, number, number][] = [];
        const alto = b.alto ? altezza(b.x - b.dx * 0.5, b.z - b.dz * 0.5) * 0.6 : 0.2;
        for (let k = 0; k < 6; k++) {
          const t = k / 5, u = (r() - 0.5) * 0.3 + (t - 0.5) * 0.3;
          pts.push([-b.dx * 0.3 * t + b.dz * u + b.dx * 0.05, alto * t + 0.03, -b.dz * 0.3 * t + b.dx * u + b.dz * 0.05]);
        }
        L.pezzo(ramo(pts, [0.02, 0.05, 0.035, 0.05, 0.03, 0.01], 4), b.x, 0, b.z, i % 2 ? '#ff7a1a' : '#ff5a10', { k: 1.2 });
        L.pezzo(ramo(pts.map(([x, y, z]) => [x + b.dx * 0.02, y, z + b.dz * 0.02]), [0.008, 0.024, 0.016, 0.024, 0.014, 0.004], 4), b.x, 0.015, b.z, '#ffd86a', { k: 1.3 });
        luce(b.x, b.z, '#ff5a1a', 3.8, 3);
        aloni.push({ x: b.x, y: 0.3, z: b.z, c: new THREE.Color('#ff6a2a'), s: 0.7 });
      }, (b) => b.alto, 2.2);
      // bracieri funebri con il fuoco vero
      pesca(9, (b) => {
        const x = b.x + b.dx * 0.12, z = b.z + b.dz * 0.12;
        F.pezzo(tornito([[0, 0], [0.24, 0], [0.22, 0.08], [0.09, 0.16], [0.07, 0.42], [0.13, 0.5], [0.3, 0.62], [0.34, 0.74], [0.27, 0.74], [0, 0.66]], 10), x, 0, z, '#4a424a', { p: { su: 1.4 } });
        const fl = flameFn('#ff9a3c');
        fl.position.set(x, 0.86, z);
        group.add(fl);
        vista.fiamme.push({ flame: fl, x, z, s: 1.4 });
        luce(x, z, '#ff8a3a', 4.6, 3);
      }, undefined, 6);
    }
    yield;
    if (ha('urne'))
      pesca(12, (b, i) => {
        for (let k = 0; k < 3; k++) {
          const s = 0.8 + r() * 0.5;
          const g = tornito([[0, 0], [0.1 * s, 0], [0.08 * s, 0.04 * s], [0.16 * s, 0.2 * s], [0.14 * s, 0.31 * s], [0.07 * s, 0.37 * s], [0.1 * s, 0.42 * s], [0, 0.4 * s]], 9);
          F.pezzo(g, b.x + b.dz * (k - 1) * 0.36, k === 2 && i % 3 === 0 ? 0.13 : 0, b.z + b.dx * (k - 1) * 0.36, ['#6a4a42', '#4c464e', '#7a6a5a'][k], { rz: k === 2 && i % 3 === 0 ? 1.45 : 0, ry: r() * 6, p: { giu: 0.6, su: 1.25 } });
        }
      }, undefined, 2.6);
    yield;
    if (ha('ghiaccio'))
      pesca(18, (b, i) => {
        // colate di ghiaccio sulla parete e lame che escono da terra
        const h = b.alto ? altezza(b.x - b.dx * 0.6, b.z - b.dz * 0.6) * 0.8 : 0.4;
        for (let k = 0; k < 5; k++) {
          const u = (k - 2) * 0.17, l = h * (0.5 + r() * 0.5);
          F.pezzo(tornito([[0.02, 0], [0.09, l * 0.2], [0.07, l * 0.7], [0.11, l], [0, l + 0.06]], 6), b.x + b.dz * u - b.dx * 0.06, h - l, b.z + b.dx * u - b.dz * 0.06, k % 2 ? '#d4f0ff' : '#a8d8f4', { p: { giu: 0.75, su: 1.2 } });
        }
        if (i % 3 === 0) luce(b.x, b.z, '#8adcff', 3.4, 1.4);
      }, undefined, 2);
    yield;
    if (ha('canne'))
      pesca(16, (b) => {
        for (let k = 0; k < 5; k++) {
          const h = 0.5 + r() * 0.5, a = k * 2.4;
          F.pezzo(ramo([[0, 0, 0], [Math.cos(a) * 0.04, h * 0.6, Math.sin(a) * 0.04], [Math.cos(a) * 0.16, h, Math.sin(a) * 0.16]], [0.018, 0.014, 0.004], 4), b.x + Math.cos(a) * 0.12, 0, b.z + Math.sin(a) * 0.12, k % 2 ? '#6a9a62' : '#4e7e58', { p: { giu: 0.5, su: 1.3 } });
        }
      }, undefined, 2);
    yield;
    if (ha('funghi-giganti'))
      pesca(9, (b, i) => {
        const c = st.funghi[i % st.funghi.length];
        const h = b.alto ? 1.1 + r() * 0.6 : 0.55, R = h * 0.48;
        const x = b.x - b.dx * 0.12, z = b.z - b.dz * 0.12;
        F.pezzo(ramo([[0, -0.05, 0], [b.dx * 0.06, h * 0.45, b.dz * 0.06], [b.dx * 0.2, h, b.dz * 0.2]], [R * 0.34, R * 0.2, R * 0.17], 8), x, 0, z, '#d8c8dc', { p: { giu: 0.5, su: 1.1 } });
        const g = tornito([[R * 0.18, -R * 0.12], [R * 0.75, -R * 0.26], [R, -R * 0.2], [R * 0.92, R * 0.08], [R * 0.6, R * 0.38], [R * 0.25, R * 0.52], [0, R * 0.55]], 14);
        F.pezzo(g, x + b.dx * 0.2, h, z + b.dz * 0.2, i % 2 ? '#8a4ab8' : '#4a7ab8', { rx: b.dz * 0.18, rz: -b.dx * 0.18, p: { giu: 0.5, su: 1.3, grana: 0.05 } });
        for (let k = 0; k < 7; k++) {
          const a = k * 2.4, q = R * (0.25 + (k % 3) * 0.22);
          acceso(c).pezzo(tornito([[R * 0.1, 0], [R * 0.07, R * 0.05], [0, R * 0.06]], 7), x + b.dx * 0.2 + Math.cos(a) * q, h + R * (0.5 - (q / R) ** 2 * 0.55), z + b.dz * 0.2 + Math.sin(a) * q, c, { p: { giu: 0.9, su: 1.2 } });
        }
        luce(x + b.dx * 0.4, z + b.dz * 0.4, c, 4.2, 2.4);
        aloni.push({ x: x + b.dx * 0.2, y: h, z: z + b.dz * 0.2, c: new THREE.Color(c), s: 0.8 });
      }, undefined, 3.4);
    yield;
    if (ha('raggi'))
      pesca(6, (b, i) => {
        // buchi nella volta: un raggio di sole che cade, con l'erba e i fiori dove arriva
        const x = b.x + b.dx * 0.9, z = b.z + b.dz * 0.9;
        if (muro(Math.floor(x), Math.floor(z))) return;
        for (const [w, h, o] of [[2.5, 6.4, 0.3], [1.1, 5.6, 0.34]] as const) {
          const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: glowTex(), color: '#ffdf9a', transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }));
          m.position.set(x + 0.45, 1.9, z - 0.1);
          m.rotation.set(-0.35, 0, -0.2);
          metti(m);
        }
        luce(x, z, '#ffe2a8', 3.4, 4.5);
        for (let k = 0; k < 16; k++) {
          const a = k * 2.4, q = 0.12 + r() * 0.62;
          const px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q * 0.85;
          for (let w = 0; w < 3; w++) F.pezzo(ramo([[0, 0, 0], [Math.cos(w * 2.1 + k) * 0.05, 0.12 + r() * 0.08, Math.sin(w * 2.1 + k) * 0.05]], [0.022, 0.003], 3), px, -0.01, pz, k % 2 ? '#7aa844' : '#5e8c38', { p: { giu: 0.6, su: 1.3 } });
          if (k % 4 === i % 4) F.pezzo(new THREE.OctahedronGeometry(0.045, 0), px, 0.17, pz, ['#f0d050', '#e88aa0', '#e8e4dc', '#a88ae0'][k % 4], { p: { giu: 0.9, su: 1.2 } });
        }
      }, undefined, 5);
    // sassi e detriti lungo i bordi
    yield;
    pesca(34, (b) => {
      for (let k = 0; k < 3; k++) F.pezzo(masso(Math.floor(b.x * 9 + k * 5), 0.09 + r() * 0.13, 0.07 + r() * 0.07, 0.09 + r() * 0.1, 11), b.x + (r() - 0.5) * 0.55, 0.02, b.z + (r() - 0.5) * 0.5, k ? rocciaO : roccia, { f: 'pietra', ry: k, k: 0.85, p: P });
    }, undefined, 1.1);
  }
}


/** Una luce cotta nella mappa: chi la accende sono torce, cristalli, funghi, lava, liquidi. */
export interface LuceCotta {
  x: number;
  z: number;
  c: THREE.Color;
  r: number;
  k: number;
}

/** La mappa delle luci di un interno, vista dall'alto (canale uv1 = posizione / misure). */
export function mappaLuci(W: number, H: number, luci: LuceCotta[], muro: (x: number, y: number) => boolean) {
  const Q = 4;
  const w = W * Q, h = H * Q;
  const data = new Uint8Array(w * h * 4);
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.channel = 1;
  // la mappa vista dall'alto: la riga 0 è il fondo della grotta (z = 0)
  const cuoci = function* (): Generator<void, void> {
    const acc = new Float32Array(w * h * 3);
    for (const l of luci) {
      const R = l.r;
      yield;
      for (let j = Math.max(0, Math.floor((l.z - R) * Q)); j < Math.min(h, (l.z + R) * Q); j++)
        for (let i = Math.max(0, Math.floor((l.x - R) * Q)); i < Math.min(w, (l.x + R) * Q); i++) {
          const x = (i + 0.5) / Q, z = (j + 0.5) / Q;
          const dx = x - l.x, dz = z - l.z, q = Math.hypot(dx, dz);
          if (q > R) continue;
          // la roccia fa da schermo: la luce entra al massimo di una casella nella parete
          let dentro = 0;
          const n = Math.ceil(q * 2);
          for (let k = 1; k <= n; k++) if (muro(Math.floor(l.x + (dx * k) / n), Math.floor(l.z + (dz * k) / n))) dentro += q / n;
          const f = (1 - q / R) ** 2 * l.k * Math.max(0, 1 - Math.max(0, dentro - 0.6) * 0.8);
          const p = (j * w + i) * 3;
          acc[p] += l.c.r * f;
          acc[p + 1] += l.c.g * f;
          acc[p + 2] += l.c.b * f;
        }
    }
    for (let p = 0; p < w * h; p++) for (let k = 0; k < 3; k++) data[p * 4 + k] = Math.min(255, (acc[p * 3 + k] / 4) * 255);
    tex.needsUpdate = true;
  };
  // un byte vale al massimo 4: lo riporta l'intensità del materiale
  return { tex, cuoci };
}

/** Un esemplare minuscolo per ogni materiale delle grotte: i programmi si preparano in anticipo. */
export function campioniGrotta(): THREE.Object3D[] {
  const g = new THREE.PlaneGeometry(1, 1);
  const n = g.getAttribute('position').count;
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  g.setAttribute('uv1', g.getAttribute('uv'));
  const T = texture();
  const luci = new THREE.DataTexture(new Uint8Array(4), 1, 1);
  luci.channel = 1;
  luci.needsUpdate = true;
  const ms: THREE.Material[] = [
    new THREE.MeshStandardMaterial({ map: T.suolo, vertexColors: true, lightMap: luci }),
    new THREE.MeshLambertMaterial({ map: T.suolo, vertexColors: true, lightMap: luci }),
    new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#ffffff' }),
    new THREE.MeshStandardMaterial({ map: T.suolo }),
  ];
  const out: THREE.Object3D[] = ms.map((m) => {
    m.userData.steady = true;
    const o = new THREE.Mesh(g, m);
    o.receiveShadow = m.type !== 'MeshStandardMaterial' || !!(m as THREE.MeshStandardMaterial).vertexColors;
    return o;
  });
  const q = new THREE.BufferGeometry().setAttribute('position', g.getAttribute('position')).setAttribute('uv', g.getAttribute('uv'));
  out.push(new THREE.Mesh(q, materialeAcqua('#000000', '#ffffff', luci, 1, 1)), new THREE.Points(q, new THREE.PointsMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
  out.push(new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
  return out;
}

// ───────────────────────── grotte preparate in anticipo ─────────────────────────

interface Pronta {
  chiave: string;
  group: THREE.Group;
  passi: Generator<void, VistaGrotta>;
  vista: VistaGrotta | null;
}
/** al più due grotte tenute da parte: quella dove si sta per entrare e l'ultima visitata */
const pronte: Pronta[] = [];
const chiaveDi = (d: HouseData) => `${d.bld ?? ''}:${d.name ?? ''}`;

function butta(p: Pronta) {
  p.group.removeFromParent();
  p.group.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.geometry) return;
    if (!m.geometry.userData.shared) m.geometry.dispose();
    for (const mm of Array.isArray(m.material) ? m.material : [m.material]) {
      if (mm.userData.shared) continue;
      (mm as THREE.MeshStandardMaterial).lightMap?.dispose();
      mm.dispose();
    }
  });
}

function trova(d: HouseData, flameFn: (c: string) => THREE.Mesh): Pronta {
  const chiave = chiaveDi(d);
  const i = pronte.findIndex((p) => p.chiave === chiave);
  let p = i >= 0 ? pronte.splice(i, 1)[0] : null;
  if (!p) {
    const group = new THREE.Group();
    p = { chiave, group, passi: d.sotto ? sottoPassi(d, group, flameFn) : grottaPassi(d, group, flameFn), vista: null };
  }
  pronte.unshift(p);
  while (pronte.length > 2) butta(pronte.pop()!);
  return p;
}

/** Manda avanti per `ms` la grotta `d`; vero quando è finita. Da chiamare avvicinandosi all'ingresso. */
export function preparaGrotta(d: HouseData, flameFn: (c: string) => THREE.Mesh, ms = 2.5): boolean {
  const p = trova(d, flameFn);
  const t = performance.now();
  while (!p.vista && performance.now() - t < ms) {
    const q = p.passi.next();
    if (q.done) p.vista = q.value;
  }
  return !!p.vista;
}

/** La grotta `d`, pronta o da finire adesso. Chi esce la stacca soltanto: resta buona per il rientro. */
export function prendiGrotta(d: HouseData, flameFn: (c: string) => THREE.Mesh): { group: THREE.Group; vista: VistaGrotta } {
  preparaGrotta(d, flameFn, Infinity);
  const p = pronte[0];
  p.group.userData.grotta = true;
  return { group: p.group, vista: p.vista! };
}
