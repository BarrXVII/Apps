// La città sepolta sotto il villaggio (game/sotterranei.ts): muratura vera, non roccia. Quattro piani
// con materiali, luce e arredo propri: mattoni e acqua nella Cisterna, tufo e loculi nell'Ossario,
// lamiere e bronzo fuso nelle Fucine, pietra fine e oro alla Soglia. Si costruisce a passi, come le
// grotte (stessa cache, stesse luci cotte, stessi materiali: nessuno shader nuovo).
import * as THREE from 'three';
import type { HouseData } from '../game/house';
import { SOTTO, type Pezzo, type Stanza } from '../game/sotterranei';
import { materialeAcqua, materialeLiquido } from './acqua';
import { tempoFiamme } from './fiamma';
import { Forme, blocco, caso, condivisiMat, luceMat, masso, ramo, rullo, tornito, type Posa } from './forme';
import { RIQ, mappaLuci, telaPassi, toni, type LuceCotta, type VistaGrotta } from './grotta';
import { seeded, valueNoise } from './pixel';

interface Stile {
  /** parete: in ombra ai piedi, media, in luce */
  muro: [string, string, string];
  cima: string;
  pav: [string, string];
  /** macchia che sale dai piedi dei muri: muschio, cera, fuliggine, salnitro */
  macchia: string;
  macchiaK: number;
  pietra: string;
  pietraL: string;
  pietraO: string;
  metallo: string;
  trama: 'mattoni' | 'tufo' | 'lamiere' | 'conci';
  suolo: 'cotto' | 'lastre' | 'piastre' | 'mosaico';
  fuoco: string;
  luce: string;
  alta: number;
}
const S: Record<number, Stile> = {
  1: { muro: ['#3c3a30', '#8a6448', '#b88a64'], cima: '#5e4c3a', pav: ['#8a7a62', '#6a6a58'], macchia: '#3e6a40', macchiaK: 0.75, pietra: '#8c8878', pietraL: '#b4ae98', pietraO: '#56564c', metallo: '#b8743c', trama: 'mattoni', suolo: 'cotto', fuoco: '#ffb766', luce: '#ffac60', alta: 2.7 },
  2: { muro: ['#4a3c2c', '#a08a68', '#cdb890'], cima: '#6a5a44', pav: ['#8c7c62', '#a08e70'], macchia: '#d8c8a0', macchiaK: 0.25, pietra: '#a8987a', pietraL: '#d0c09c', pietraO: '#6a5a44', metallo: '#8a7040', trama: 'tufo', suolo: 'lastre', fuoco: '#ffd08a', luce: '#ffc478', alta: 2.8 },
  3: { muro: ['#241a16', '#7a5234', '#a87448'], cima: '#4a382c', pav: ['#5c524c', '#6e5844'], macchia: '#1a1412', macchiaK: 0.7, pietra: '#6a5c52', pietraL: '#8e7c6c', pietraO: '#3a302a', metallo: '#c08040', trama: 'lamiere', suolo: 'piastre', fuoco: '#ff9a3c', luce: '#ff9c50', alta: 2.8 },
  4: { muro: ['#262e38', '#66788a', '#9ab0c0'], cima: '#465462', pav: ['#7c8a98', '#5e6c7c'], macchia: '#b8d4dc', macchiaK: 0.2, pietra: '#66747f', pietraL: '#8b9aa6', pietraO: '#3c4854', metallo: '#d0a04a', trama: 'conci', suolo: 'mosaico', fuoco: '#a8ecff', luce: '#7cd4f4', alta: 3 },
};

// ───────────────────────── trame (256 px = 4 caselle) ─────────────────────────

const M = 256;
const trame = new Map<string, THREE.Texture>();
const mod = (a: number, b: number) => ((a % b) + b) % b;

function* trama(k: Stile['trama'] | Stile['suolo']): Generator<void, THREE.Texture> {
  const c0 = trame.get(k);
  if (c0) return c0;
  const r = seeded(311 + k.length * 13 + k.charCodeAt(1));
  const a = valueNoise(r, 32), b = valueNoise(r, 64), c = valueNoise(r, 8);
  const h = (x: number, y: number) => caso(x * 1.31 + 3, y * 2.17 + 9, 5);
  const grana = (x: number, y: number) => (b(x / 4, y / 4) - 0.5) * 0.13 + (toni(a(x / 8, y / 8), 4) - 0.5) * 0.1 + (h(x, y) < 0.05 ? -0.1 : 0);
  /** faccia di un concio: bordo in luce sopra e a sinistra, in ombra sotto e a destra, malta attorno */
  const faccia = (px: number, py: number, w: number, hh: number, t: number, g: number, malta = 1.5) => {
    if (px < malta || py < malta) return 0.36 + g * 0.5;
    let v = t + g;
    if (py < malta + 1.6) v += 0.13;
    else if (hh - py < 1.8) v -= 0.17;
    if (px < malta + 1.4) v += 0.06;
    else if (w - px < 1.4) v -= 0.1;
    return v;
  };
  let f: (x: number, y: number) => number;
  if (k === 'mattoni') {
    // corsi sottili alla romana; ogni sei, un doppio corso di pietra chiara
    f = (x, y) => {
      const m = mod(y, 64), g = grana(x, y);
      if (m >= 48) {
        const X = mod(x + (Math.floor(y / 64) % 2) * 20, M), w = 42.667;
        const id = h(Math.floor(X / w), Math.floor(y / 64) + 40);
        return faccia(mod(X, w), m - 48, w, 16, 0.86 + (id - 0.5) * 0.12, g);
      }
      const j = Math.floor(m / 8) + Math.floor(y / 64) * 6;
      const X = mod(x + (j % 2) * 10.667, M), w = 21.333;
      const id = h(Math.floor(X / w), j);
      const v = faccia(mod(X, w), mod(m, 8), w, 8, 0.66 + (id - 0.5) * 0.3, g, 1);
      return id > 0.95 && mod(X, w) > 1 && mod(m, 8) > 1 ? v * 0.55 : v;
    };
  } else if (k === 'tufo') {
    // blocchi grandi tagliati a mano: larghezze diverse, colpi di scalpello, angoli mangiati
    const righe = Array.from({ length: 8 }, () => {
      const t = [0];
      while (t[t.length - 1] < M - 70) t.push(t[t.length - 1] + 34 + Math.floor(r() * 34));
      return [...t, M];
    });
    f = (x, y) => {
      const j = Math.floor(y / 32), R = righe[j];
      const xx = mod(x + (c(3, y / 32) - 0.5) * 3, M);
      let i = 0;
      while (R[i + 1] <= xx) i++;
      const id = h(i + 7, j + 3), px = xx - R[i], py = mod(y, 32), w = R[i + 1] - R[i];
      const scalp = mod(x * (id > 0.5 ? 1 : -1) + y * 2, 9) < 1.2 && h(x >> 3, y >> 2) > 0.45 ? -0.07 : 0;
      const ang = Math.min(px, w - px) + Math.min(py, 32 - py);
      return ang < 3 + id * 6 ? 0.42 + grana(x, y) : faccia(px, py, w, 32, 0.74 + (id - 0.5) * 0.22, grana(x, y) + scalp);
    };
  } else if (k === 'lamiere') {
    // piastre ribattute, ognuna martellata a modo suo, con le colature di ossido
    f = (x, y) => {
      const j = Math.floor(y / 42.667), w = 64, X = mod(x + (j % 2) * 32, M), i = Math.floor(X / w);
      const px = mod(X, w), py = mod(y, 42.667), id = h(i + 2, j + 5);
      const g = grana(x, y) * 0.7;
      let v = faccia(px, py, w, 42.667, 0.66 + (id - 0.5) * 0.2, g, 2);
      const bx = Math.min(px, w - px), by = Math.min(py, 42.667 - py);
      const bull = (cx: number, cy: number) => {
        const q = Math.hypot(bx - cx, by - cy);
        if (q < 2.6) v = 0.98 - q * 0.08;
        else if (q < 4) v *= 0.6;
      };
      bull(7, 7);
      if (bx > 16) bull(7 + Math.round((bx - 7) / 12.5) * 12.5, 7);
      const mart = c(x / 24 + id * 9, y / 24);
      if (bx > 12 && by > 12) v += (toni(mart, 5) - 0.5) * 0.16;
      const col = a(x / 6, 1.5) - py / 60;
      if (col > 0.62 && py > 4) v *= 0.8;
      return v;
    };
  } else if (k === 'conci') {
    // pietra fine squadrata, con la greca dei Fondatori scolpita in una fascia
    f = (x, y) => {
      const m = mod(y, 128), g = grana(x, y) * 0.55;
      if (m >= 52 && m < 76) {
        const py = m - 52, px = mod(x, 32);
        if (py < 2 || py > 21) return 0.44 + g;
        if (py < 4 || py > 19) return 0.92 + g;
        const q = py - 4;
        const riga = (px < 3) || (q < 3 && px < 27) || (px >= 24 && px < 27 && q < 13) || (q >= 10 && q < 13 && px >= 9 && px < 27) || (px >= 9 && px < 12 && q >= 6 && q < 13);
        return riga ? 0.96 + g : 0.58 + g;
      }
      const yy = m < 52 ? m : m - 76, hh = 26, j = Math.floor(yy / hh) + (m < 52 ? 0 : 2) + Math.floor(y / 128) * 4;
      const w = 64, X = mod(x + (j % 2) * 32, M);
      const id = h(Math.floor(X / w), j);
      const px = mod(X, w), py = mod(yy, hh);
      let v = faccia(px, py, w, hh, 0.76 + (id - 0.5) * 0.12, g);
      // scarpa liscia tutt'attorno al concio, bugna appena in rilievo
      if (Math.min(px, w - px) > 6 && Math.min(py, hh - py) > 5) v += 0.05;
      return v;
    };
  } else if (k === 'cotto') {
    // mattoni in piano a stuoia: coppie che si alternano per il lungo e per il largo
    f = (x, y) => {
      const i = Math.floor(x / 32), j = Math.floor(y / 32), giro = (i + j) % 2;
      const px = mod(giro ? y : x, 32), py = mod(giro ? x : y, 16), n = Math.floor(mod(giro ? x : y, 32) / 16);
      const id = h(i * 2 + n, j * 3 + giro);
      const u = a(x / 16, y / 16);
      return faccia(px, py, 32, 16, 0.7 + (id - 0.5) * 0.26, grana(x, y)) * (u > 0.72 ? 0.84 : 1);
    };
  } else if (k === 'lastre') {
    // lastre tombali consumate dai passi: grandi, storte, alcune scritte
    const N = 6, P = Array.from({ length: N * N }, () => [r(), r(), r()]);
    f = (x, y) => {
      const X = (x / M) * N, Y = (y / M) * N, x0 = Math.floor(X), y0 = Math.floor(Y);
      let d1 = 9, d2 = 9, id = 0, oy = 0, ox = 0;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const q = P[mod(y0 + j, N) * N + mod(x0 + i, N)];
        const dx = x0 + i + 0.5 + (q[0] - 0.5) * 0.55 - X, dy = y0 + j + 0.5 + (q[1] - 0.5) * 0.55 - Y, d = Math.max(Math.abs(dx), Math.abs(dy)) * 0.75 + Math.hypot(dx, dy) * 0.25;
        if (d < d1) (d2 = d1), (d1 = d), (id = q[2]), (oy = dy), (ox = dx);
        else if (d < d2) d2 = d;
      }
      const e = d2 - d1, g = grana(x, y);
      if (e < 0.035) return 0.38 + g;
      let v = 0.72 + (id - 0.5) * 0.24 + g + (e < 0.09 ? (oy > 0 ? 0.1 : -0.1) : 0) + (0.5 - d1) * 0.1;
      // righe di lettere consumate
      if (id > 0.62 && Math.abs(ox) < 0.26 && Math.abs(oy) < 0.24 && mod(y, 6) < 2 && h(x >> 1, y / 6) > 0.35) v *= 0.8;
      return v;
    };
  } else if (k === 'piastre') {
    // ferro mandorlato e grate, annerito dalla fuliggine
    f = (x, y) => {
      const w = 64, i = Math.floor(x / w), j = Math.floor(y / w), id = h(i + 1, j + 2), px = mod(x, w), py = mod(y, w);
      let v = faccia(px, py, w, w, 0.62 + (id - 0.5) * 0.16, grana(x, y) * 0.8, 2);
      const bx = Math.min(px, w - px), by = Math.min(py, w - py);
      const q = Math.hypot(bx - 7, by - 7);
      if (q < 2.6) return 0.95 - q * 0.08;
      if (bx > 12 && by > 12) {
        if (id > 0.72) {
          // grata: sbarre in luce sul vuoto
          const s = mod(px, 8);
          v = s < 4 ? 0.74 + (s < 1 ? 0.16 : 0) - (s > 2.6 ? 0.14 : 0) + grana(x, y) * 0.5 : 0.2;
        } else {
          const u = mod(px + py, 12), t = mod(px - py, 12), giro = (Math.floor((px + py) / 12) + Math.floor((px - py + 120) / 12)) % 2;
          const e = giro ? Math.abs(u - 6) * 3 + Math.abs(t - 6) : Math.abs(u - 6) + Math.abs(t - 6) * 3;
          if (e < 5.5) v += 0.2 - e * 0.02;
          else if (e < 8) v -= 0.08;
        }
      }
      return v;
    };
  } else {
    // mosaico: tessere fitte, riquadri con la cornice e una stella a otto punte
    f = (x, y) => {
      const T = 8, i = Math.floor(x / T), j = Math.floor(y / T), px = mod(x, T), py = mod(y, T), id = h(i, j);
      const X = mod(x, 128) - 64, Y = mod(y, 128) - 64, q = Math.max(Math.abs(X), Math.abs(Y));
      const ang = Math.abs(mod(Math.atan2(Y, X) + Math.PI / 8, Math.PI / 4) - Math.PI / 8), rr = Math.hypot(X, Y) * (1 + ang * 1.3);
      let t = q > 56 ? 0.92 : q > 48 ? 0.46 : rr < 17 ? 0.96 : rr < 40 ? 0.56 : 0.76;
      t += (id - 0.5) * 0.16;
      if (px < 1 || py < 1) return t * 0.62;
      return t + (py < 2 ? 0.05 : py > 6 ? -0.06 : 0) + grana(x, y) * 0.7 - (id > 0.975 ? 0.35 : 0);
    };
  }
  const t = yield* telaPassi(M, M, 7, f);
  trame.set(k, t);
  return t;
}

/**
 * Il rosone della sala del Custode: una serratura larga venti caselle, a tessere. Cerchi, dodici
 * chiavi a raggiera, i denti dell'ingranaggio e la toppa al centro.
 */
function* rosone(): Generator<void, THREE.Texture> {
  const c0 = trame.get('rosone');
  if (c0) return c0;
  const N = 1024, k = document.createElement('canvas');
  k.width = k.height = N;
  const g = k.getContext('2d')!, im = g.createImageData(N, N);
  const T = 8, D = N / T;
  const col = { oro: [214, 170, 86], osc: [52, 66, 80], chi: [172, 190, 202], med: [104, 124, 142], blu: [62, 128, 158], ner: [24, 30, 38] } as const;
  const tinta = (i: number, j: number): readonly [number, number, number] => {
    // in caselle dal centro (15, 14.5)
    const x = ((i + 0.5) / D) * 20 - 10, y = ((j + 0.5) / D) * 20 - 10, q = Math.hypot(x, y), a = Math.atan2(y, x);
    const f = (((a / (Math.PI * 2)) * 12) % 1 + 1) % 1, d = Math.abs(f - 0.5) * ((Math.PI * 2) / 12) * q;
    // la toppa
    if (q < 2.3) {
      if (Math.hypot(x, y + 0.5) < 0.72 || (y > -0.5 && y < 1.5 && Math.abs(x) < 0.26 + (y + 0.5) * 0.17)) return col.ner;
      return q > 1.95 ? col.osc : col.oro;
    }
    if (q < 2.7) return col.ner;
    if (q < 3.1) return col.chi;
    // le dodici chiavi: canna, anello in fuori, due denti in dentro
    if (q < 7) {
      const an = Math.hypot(d, q - 6.15);
      if (an < 0.62 && an > 0.28) return col.oro;
      if (q < 5.6 && d < 0.13) return col.oro;
      const s = (f - 0.5) * q;
      if (s > 0 && d < 0.5 && ((q > 3.5 && q < 3.75) || (q > 4 && q < 4.25))) return col.oro;
      return Math.abs(q - 4.7) < 0.12 ? col.med : an <= 0.28 ? col.blu : col.osc;
    }
    if (q < 7.3) return col.chi;
    if (q < 8.6) {
      // corona dentata
      const t = (((a / (Math.PI * 2)) * 36) % 1 + 1) % 1;
      return q < 7.75 || (t > 0.24 && t < 0.76) ? col.med : col.osc;
    }
    if (q < 8.85) return col.oro;
    return (Math.floor((a / (Math.PI * 2)) * 72) + Math.floor(q * 1.6)) % 2 ? col.med : col.osc;
  };
  const r = valueNoise(seeded(909), 64);
  for (let y = 0; y < N; y++) {
    if (y % 8 === 7) yield;
    for (let x = 0; x < N; x++) {
      const i = x >> 3, j = y >> 3, px = x & 7, py = y & 7, id = caso(i * 1.7, j * 2.3, 4);
      const c = tinta(i, j);
      let v = 0.86 + (id - 0.5) * 0.24 + (r(x / 16, y / 16) - 0.5) * 0.2 + (py === 1 ? 0.08 : py === 7 ? -0.08 : 0);
      if (!px || !py) v *= 0.6;
      if (id > 0.985) v *= 0.45;
      const p = (y * N + x) * 4;
      im.data[p] = Math.min(255, c[0] * v);
      im.data[p + 1] = Math.min(255, c[1] * v);
      im.data[p + 2] = Math.min(255, c[2] * v);
      im.data[p + 3] = 255;
    }
  }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(k);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  t.userData.shared = true;
  trame.set('rosone', t);
  return t;
}

// ───────────────────────── costruzione ─────────────────────────

/** ruota dentata piena, col mozzo e i fori: di bronzo, sulla parete */
function dentata(r: number, n: number, sp: number) {
  const s = new THREE.Shape();
  for (let i = 0; i < n; i++)
    for (const [d, R] of [[-0.6, r * 0.87], [-0.34, r], [0.34, r], [0.6, r * 0.87]] as const) {
      const t = ((i + d * 0.5) / n) * Math.PI * 2;
      if (i || d > -0.6) s.lineTo(Math.cos(t) * R, Math.sin(t) * R);
      else s.moveTo(Math.cos(t) * R, Math.sin(t) * R);
    }
  s.closePath();
  const fori = r > 0.4 ? 6 : 5;
  for (let i = 0; i < fori; i++) {
    const t = (i / fori) * Math.PI * 2, h = new THREE.Path();
    h.absarc(Math.cos(t) * r * 0.52, Math.sin(t) * r * 0.52, r * 0.18, 0, Math.PI * 2, true);
    s.holes.push(h);
  }
  return new THREE.ExtrudeGeometry(s, { depth: sp, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1, curveSegments: 6 }).translate(0, 0, -sp / 2);
}

export function* sottoPassi(d: HouseData, group: THREE.Group, flameFn: (c: string) => THREE.Mesh): Generator<void, VistaGrotta> {
  const W = d.w, H = d.h, sd = d.sotto!, st = S[sd.piano], liv = SOTTO[sd.piano - 1].id;
  const r = seeded(4001 + (d.bld ?? 0) * 71);
  const vista: VistaGrotta = { fiamme: [], vivi: [] };
  const metti = <T extends THREE.Object3D>(o: T): T => (group.add(o), vista.vivi.push(o), o);
  const muro = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H || d.walls[y * W + x] === 1;
  const pezzoIn = (x: number, y: number) => sd.pezzi.find((p) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h);
  const scavato = (p?: Pezzo) => p?.k === 'vasca' || p?.k === 'canale';
  const rum = valueNoise(seeded(77 + (d.bld ?? 0)), 64);
  const nn = (x: number, z: number, q: number) => rum(x * q + 5.1, z * q + 2.7) - 0.5;
  const luci: LuceCotta[] = [];
  const forza = [0, 0.9, 0.66, 1.05, 0.72][sd.piano];
  const luce = (x: number, z: number, c: string, raggio: number, k: number) => luci.push({ x, z, c: new THREE.Color(c), r: raggio, k: k * forza });
  const F = new Forme(), B = new Forme(), L = new Forme(true);
  const P = { giu: 0.55, su: 1.2, grana: 0.1 };
  const pt = (g: THREE.BufferGeometry, x: number, y: number, z: number, c: string, o: Posa = {}) => F.pezzo(g, x, y, z, c, { f: 'pietra', p: P, ...o });
  /** metallo: si raccoglie a parte (materiale lucido comune) */
  const br = (g: THREE.BufferGeometry, x: number, y: number, z: number, c = st.metallo, o: Posa = {}) => B.pezzo(g, x, y, z, c, { p: { giu: 0.6, su: 1.25, grana: 0.06 }, ...o });

  // ── altezze: bassi davanti (in sezione), alti in fondo, un po' meno ai lati
  const BASSO = Math.fround(0.42);
  const alt = new Float32Array((W + 2) * (H + 2));
  const A = (x: number, y: number) => (x < -1 || y < -1 || x > W || y > H ? 0 : alt[(y + 1) * (W + 2) + x + 1]);
  for (let y = -1; y <= H; y++)
    for (let x = -1; x <= W; x++) {
      if (!muro(x, y)) continue;
      let davanti = false, vicino = false;
      for (let oy = 1; oy <= 3 && !davanti; oy++) for (let ox = -1; ox <= 1; ox++) if (!muro(x + ox, y - oy)) davanti = true;
      for (let oy = -2; oy <= 2 && !vicino; oy++) for (let ox = -2; ox <= 2; ox++) if (!muro(x + ox, y + oy)) vicino = true;
      const fondo = !muro(x, y + 1) || !muro(x - 1, y + 1) || !muro(x + 1, y + 1);
      const lato = !muro(x - 1, y) || !muro(x + 1, y) || !muro(x - 2, y) || !muro(x + 2, y);
      alt[(y + 1) * (W + 2) + x + 1] = !vicino && !davanti ? 0 : davanti ? BASSO : fondo ? st.alta : lato ? st.alta * 0.78 : st.alta * 0.9;
    }
  const alto = (x: number, y: number) => A(x, y) > 1;
  yield;

  // ── muri: facce verticali fra una quota e l'altra, cime scure con l'orlo chiaro
  const mappa = mappaLuci(W, H, luci, muro);
  type Balla = { p: number[]; n: number[]; c: number[]; u: number[]; l: number[] };
  const lati = new Map<number, Balla>(), cime = new Map<number, Balla>(), suoli = new Map<number, Balla>();
  const balla = (m: Map<number, Balla>, x: number, z: number) => {
    const k = Math.floor(z / RIQ) * 64 + Math.floor(x / RIQ);
    let b = m.get(k);
    if (!b) m.set(k, (b = { p: [], n: [], c: [], u: [], l: [] }));
    return b;
  };
  const [mO, mM, mL] = st.muro.map((c) => new THREE.Color(c)), macchia = new THREE.Color(st.macchia), cima = new THREE.Color(st.cima);
  const c = new THREE.Color();
  type Q = [number, number, number];
  /** un quadrato con colore e coordinate per vertice; ordine: basso-sx, basso-dx, alto-dx, alto-sx */
  const quad = (b: Balla, v: Q[], n: Q, uv: [number, number][], col: (p: Q) => THREE.Color, sp: [number, number] = [0, 0]) => {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const k = col(v[i]);
      b.p.push(...v[i]);
      b.n.push(...n);
      b.c.push(k.r, k.g, k.b);
      b.u.push(...uv[i]);
      b.l.push((v[i][0] + sp[0]) / W, (v[i][2] + sp[1]) / H);
    }
  };
  const parete = (p: Q, y0: number, h: number) => {
    const t = p[1] / 2.4;
    c.copy(mO).lerp(mM, Math.min(1, 0.25 + t * 2.4)).lerp(mL, Math.max(0, Math.min(1, t * 1.15 - 0.2)));
    const sale = 0.35 + nn(p[0] + p[2], p[1], 0.7) * 1.6;
    if (p[1] < sale + 0.3) c.lerp(macchia, st.macchiaK * Math.max(0, Math.min(1, (sale + 0.3 - p[1]) * 1.8)));
    // ombra ai piedi e sotto la cimasa, bagnato sotto il livello del pavimento
    let m = 1.12 * (0.6 + 0.4 * Math.min(1, Math.max(0, p[1] - y0) / 0.4)) * (h - p[1] < 0.3 ? 0.8 : 1) * (0.94 + nn(p[0], p[2] + p[1], 1.3) * 0.3);
    if (p[1] < 0) m *= 0.5;
    return c.multiplyScalar(m);
  };
  for (let y = 0; y < H; y++) {
    if (y % 4 === 3) yield;
    for (let x = 0; x < W; x++) {
      const pz = pezzoIn(x, y);
      const h = A(x, y);
      if (!muro(x, y) && !scavato(pz)) {
        // sponde di vasche e canali
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, -1]] as const) {
          if (!scavato(pezzoIn(x + dx, y + dz))) continue;
          const v: [number, number][] = dz ? [[x + 1, y], [x, y]] : dx > 0 ? [[x + 1, y + 1], [x + 1, y]] : [[x, y], [x, y + 1]];
          if (dz < 0) v.reverse(), v.reverse();
          const b = balla(lati, x, y);
          quad(b, [[v[0][0], -0.55, v[0][1]], [v[1][0], -0.55, v[1][1]], [v[1][0], 0, v[1][1]], [v[0][0], 0, v[0][1]]], [dx, 0, dz], [[(v[0][0] + v[0][1]) / 4, 0], [(v[1][0] + v[1][1]) / 4, 0], [(v[1][0] + v[1][1]) / 4, 0.14], [(v[0][0] + v[0][1]) / 4, 0.14]], (p) => parete(p, -0.55, 0));
        }
        if (scavato(pezzoIn(x, y + 1))) void 0;
        continue;
      }
      if (scavato(pz)) {
        // la sponda in fondo alla vasca guarda chi gioca
        if (!scavato(pezzoIn(x, y - 1))) quad(balla(lati, x, y), [[x, -0.55, y], [x + 1, -0.55, y], [x + 1, 0, y], [x, 0, y]], [0, 0, 1], [[x / 4, 0], [(x + 1) / 4, 0], [(x + 1) / 4, 0.14], [x / 4, 0.14]], (p) => parete(p, -0.55, 0));
        continue;
      }
      if (h <= 0) continue;
      // facce: sud (verso chi guarda), est, ovest; quelle a nord non si vedono mai
      for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0]] as const) {
        const q = A(x + dx, y + dz);
        if (q >= h - 0.01) continue;
        const n = Math.max(1, Math.round((h - q) / 0.7));
        for (let k = 0; k < n; k++)
          for (let s = 0; s < 2; s++) {
            const a = s / 2, b = (s + 1) / 2, y0 = q + ((h - q) * k) / n, y1 = q + ((h - q) * (k + 1)) / n;
            const at = (t: number): [number, number] => (dz ? [x + t, y + 1] : dx > 0 ? [x + 1, y + 1 - t] : [x, y + t]);
            const [ax, az] = at(a), [bx, bz] = at(b);
            // la trama corre lungo la parete senza salti da una casella all'altra
            const ua = (dz ? ax : dx > 0 ? -az : az) / 4, ub = (dz ? bx : dx > 0 ? -bz : bz) / 4;
            quad(balla(lati, x, y), [[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [dx, 0, dz], [[ua, y0 / 4], [ub, y0 / 4], [ub, y1 / 4], [ua, y1 / 4]], (p) => parete(p, q, h), [dx * 0.18, dz * 0.18]);
          }
      }
      // cima
      quad(balla(cime, x, y), [[x, h, y + 1], [x + 1, h, y + 1], [x + 1, h, y], [x, h, y]], [0, 1, 0], [[x / 4, -(y + 1) / 4], [(x + 1) / 4, -(y + 1) / 4], [(x + 1) / 4, -y / 4], [x / 4, -y / 4]], (p) => {
        // più lontano dal pavimento, più buio
        let q = 9;
        for (let oy = -3; oy <= 3; oy++) for (let ox = -3; ox <= 3; ox++) if (!muro(x + ox, y + oy)) q = Math.min(q, Math.hypot(Math.max(x + ox - p[0], 0, p[0] - x - ox - 1), Math.max(y + oy - p[2], 0, p[2] - y - oy - 1)));
        return c.copy(cima).multiplyScalar(0.9 * Math.max(0, 1 - q / 2.9) * (0.9 + nn(p[0], p[2], 0.9) * 0.4));
      });
    }
  }
  yield;
  // ── pavimento: ombra contro i muri, consumato in mezzo, macchie
  const [p0, p1] = st.pav.map((k) => new THREE.Color(k));
  const vicinoMuro = (px: number, pz: number) => {
    let q = 9;
    const X = Math.floor(px), Z = Math.floor(pz);
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (muro(X + ox, Z + oy) || (pezzoIn(X + ox, Z + oy) && !scavato(pezzoIn(X + ox, Z + oy)))) q = Math.min(q, Math.hypot(Math.max(X + ox - px, 0, px - X - ox - 1), Math.max(Z + oy - pz, 0, pz - Z - oy - 1)));
    return q;
  };
  const boss = sd.stanze.find((s) => s.ruolo === 'boss');
  const inRosone = (x: number, y: number) => !!boss && x >= 5 && x < 25 && y >= 4 && y < 24;
  const rosoni = new Map<number, Balla>();
  const suoloC = (p: Q) => {
    const w = vicinoMuro(p[0], p[2]);
    c.copy(p0).lerp(p1, Math.max(0, Math.min(1, 0.5 + nn(p[0], p[2], 0.25) * 2.4)));
    // sul rosone del Custode il colore sta nel disegno
    if (inRosone(Math.floor(Math.min(p[0], 24.9)), Math.floor(p[2] - 0.01))) c.set('#b4bcc4');
    const s = nn(p[0], p[2], 0.8);
    if (st.macchiaK > 0.5 && s > 0.12) c.lerp(macchia, (s - 0.12) * 1.6 * Math.max(0, 1 - w * 0.7));
    return c.multiplyScalar(1.34 * (0.4 + 0.6 * Math.min(1, w / 0.55)) * (0.94 + nn(p[0], p[2], 1.4) * 0.26) * (p[1] < -0.2 ? 0.45 : 1));
  };
  for (let y = 0; y < H; y++) {
    if (y % 4 === 3) yield;
    for (let x = 0; x < W; x++) {
      if (muro(x, y)) continue;
      const fy = scavato(pezzoIn(x, y)) ? -0.55 : 0;
      const ros = inRosone(x, y), b = balla(ros ? rosoni : suoli, x, y);
      const U = (X: number, Z: number): [number, number] => (ros ? [(X - 5) / 20, 1 - (Z - 4.5) / 20] : [X / 4, -Z / 4]);
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 2; i++) {
          const X = x + i / 2, Z = y + j / 2, e = 0.5;
          quad(b, [[X, fy, Z + e], [X + e, fy, Z + e], [X + e, fy, Z], [X, fy, Z]], [0, 1, 0], [U(X, Z + e), U(X + e, Z + e), U(X + e, Z), U(X, Z)], suoloC);
        }
    }
  }
  const tm = yield* trama(st.trama), ts = yield* trama(st.suolo);
  const tr = boss ? yield* rosone() : ts;
  for (const [m, tex, ombra] of [[lati, tm, true], [cime, ts, false], [suoli, ts, false], [rosoni, tr, false]] as const) {
    if (!m.size) continue;
    const mt = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true, lightMap: mappa.tex, lightMapIntensity: 5 });
    for (const b of m.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(b.n, (v) => Math.round(v * 127)), 3, true));
      g.setAttribute('color', new THREE.BufferAttribute(Uint16Array.from(b.c, (v) => Math.max(0, Math.min(65535, Math.round(v * 65535)))), 3, true));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
      g.setAttribute('uv1', new THREE.Float32BufferAttribute(b.l, 2));
      g.computeBoundingSphere();
      const o = new THREE.Mesh(g, mt);
      o.castShadow = ombra;
      o.receiveShadow = true;
      metti(o);
      yield;
    }
  }

  // ───────────────────────── arredo ─────────────────────────

  const lontano = (x: number, z: number, q: number) => d.props.every((p) => Math.hypot(p.x + 0.5 - x, p.y + 0.5 - z) > q);
  const fiamma = (x: number, y: number, z: number, s: number, col = st.fuoco) => {
    const fl = flameFn(col);
    fl.position.set(x, y, z);
    group.add(fl);
    vista.fiamme.push({ flame: fl, x, z, s });
  };
  /** fiammella di candela: solo luce, niente mesh a parte */
  const candela = (x: number, y: number, z: number, h: number) => {
    F.pezzo(tornito([[0, 0], [0.045, 0], [0.04, h * 0.3], [0.034, h * 0.92], [0.02, h], [0, h * 0.96]], 7), x, y, z, '#efe2c2', { p: { giu: 0.8, su: 1.15, grana: 0.04 }, ombra: false });
    L.pezzo(tornito([[0, 0], [0.02, 0.03], [0.012, 0.075], [0, 0.12]], 6), x, y + h, z, '#ffcf7a', { k: 1.1 });
    L.pezzo(tornito([[0, 0], [0.009, 0.018], [0, 0.05]], 5), x, y + h + 0.012, z + 0.014, '#fff6d8', { k: 1.2 });
  };
  const teschio = (x: number, y: number, z: number, ry: number, k = 1, col = '#dccfae') => {
    F.pezzo(masso(5, 0.115 * k, 0.11 * k, 0.125 * k, 16), x, y + 0.1 * k, z, col, { ry, p: P, ombra: false });
    F.pezzo(blocco(0.12 * k, 0.07 * k, 0.09 * k, 0.02 * k), x + Math.sin(ry) * 0.055 * k, y + 0.035 * k, z + Math.cos(ry) * 0.055 * k, col, { ry, k: 0.9, p: P, ombra: false });
    for (const s of [-1, 1]) F.pezzo(new THREE.OctahedronGeometry(0.031 * k, 0), x + Math.sin(ry) * 0.105 * k + Math.cos(ry) * s * 0.045 * k, y + 0.1 * k, z + Math.cos(ry) * 0.105 * k - Math.sin(ry) * s * 0.045 * k, '#17100c', { ombra: false });
  };
  const torcia = (x: number, z: number, y = 1.5) => {
    // braccio di ferro che esce dal muro, coppa e fuoco
    br(ramo([[0, -0.18, -0.12], [0, -0.16, 0.06], [0, 0, 0.17]], [0.03, 0.026, 0.03], 6), x, y, z, '#4a423a');
    br(tornito([[0, 0], [0.05, 0], [0.1, 0.08], [0.115, 0.15], [0.08, 0.15], [0, 0.1]], 9), x, y, z + 0.17, st.metallo);
    br(tornito([[0.112, 0.12], [0.128, 0.12], [0.128, 0.155], [0.105, 0.155]], 9), x, y, z + 0.17, st.pietraL);
    fiamma(x, y + 0.24, z + 0.17, 1);
    luce(x, z + 0.5, st.luce, 5.4, 3);
  };

  // lesene, zoccolo e cimasa corrono lungo le pareti di fondo; fra una lesena e l'altra, un quadro del piano
  const tratti: { x0: number; x1: number; y: number }[] = [];
  for (let y = 0; y < H - 1; y++)
    for (let x = 0; x < W; x++) {
      if (!(muro(x, y) && alto(x, y) && !muro(x, y + 1))) continue;
      const x0 = x;
      while (x + 1 < W && muro(x + 1, y) && alto(x + 1, y) && !muro(x + 1, y + 1)) x++;
      tratti.push({ x0, x1: x + 1, y });
    }
  const hB = st.alta;
  const lesena = (x: number, z: number) => {
    pt(blocco(0.46, 0.28, 0.26, 0.03), x, 0.14, z + 0.09, st.pietraO);
    pt(blocco(0.36, 0.1, 0.2, 0.03), x, 0.33, z + 0.07, st.pietraL);
    if (liv === 'fucine') {
      br(blocco(0.26, hB - 0.86, 0.13, 0.02), x, 0.38 + (hB - 0.86) / 2, z + 0.055, '#6a4c34');
      for (let k = 0; k < 7; k++) for (const s of [-1, 1]) br(rullo(0.022, 0.022, 0.03, 6), x + s * 0.09, 0.52 + k * 0.27, z + 0.125, st.pietraL, { rx: Math.PI / 2, ombra: false });
    } else pt(blocco(0.28, hB - 0.86, 0.14, 0.025), x, 0.38 + (hB - 0.86) / 2, z + 0.05, st.pietra);
    pt(blocco(0.38, 0.12, 0.22, 0.03), x, hB - 0.42, z + 0.07, st.pietraL);
    pt(blocco(0.5, 0.2, 0.3, 0.035), x, hB - 0.26, z + 0.1, st.pietra);
  };
  /** arco cieco: conci a ventaglio e il vano buio */
  const arco = (x: number, z: number, w: number, h: number, fondo: string, cc = st.pietraL) => {
    const R = w / 2, n = 9;
    F.pezzo(new THREE.ShapeGeometry(sagomaArco(R - 0.03, h - R), 8), x, 0.02, z + 0.012, fondo, { p: { giu: 0.45, su: 1, grana: 0.12 }, ombra: false });
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) pt(blocco(0.17, (h - R) / 3 - 0.012, 0.16, 0.02), x + s * (R + 0.06), ((k + 0.5) * (h - R)) / 3, z + 0.07, k % 2 ? cc : st.pietra);
    for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * Math.PI; pt(blocco(0.18, (Math.PI * (R + 0.06)) / n - 0.014, i === 4 ? 0.22 : 0.16, 0.02), x + Math.cos(t) * (R + 0.06), h - R + Math.sin(t) * (R + 0.06), z + (i === 4 ? 0.1 : 0.07), i % 2 ? st.pietra : cc, { rz: t }); }
  };
  const giranti: { m: THREE.Mesh; v: number }[] = [];
  const quadri: Record<string, ((x: number, z: number) => void)[]> = {
    cisterna: [
      // bocca d'acqua: mascherone di bronzo, velo che cade nella conca e trabocca
      (x, z) => {
        arco(x, z, 1.5, 2.1, '#1c2a28');
        br(tornito([[0, 0], [0.3, 0], [0.33, 0.05], [0.2, 0.1], [0, 0.12]], 14), x, 1.42, z + 0.03, st.metallo, { rx: Math.PI / 2 });
        br(masso(9, 0.19, 0.2, 0.13, 17), x, 1.44, z + 0.13, '#c8864a');
        for (const s of [-1, 1]) (br(masso(12 + s, 0.07, 0.05, 0.05, 10), x + s * 0.08, 1.52, z + 0.21, '#e0a060'), br(ramo([[0, 0, 0], [s * 0.12, 0.07, 0], [s * 0.13, 0.17, 0.02]], [0.045, 0.035, 0.008], 6), x + s * 0.12, 1.52, z + 0.1, '#d89a58'));
        const v = metti(new THREE.Mesh(new THREE.PlaneGeometry(0.3, 1.15, 1, 1), materialeLiquido('cascata', '#8ae0dc', 0.3, 0.92)));
        v.position.set(x, 0.86, z + 0.27);
        pt(tornito([[0, 0.02], [0.42, 0], [0.5, 0.1], [0.56, 0.32], [0.5, 0.34], [0.42, 0.26], [0, 0.24]], 14, 1.15, 0.72), x, 0, z + 0.3, st.pietra);
        const q = metti(new THREE.Mesh(new THREE.CircleGeometry(0.47, 22).scale(1.15, 0.72, 1), materialeLiquido('conca', '#5cc8c0', 0.5)));
        q.rotation.x = -Math.PI / 2;
        q.position.set(x, 0.29, z + 0.3);
        luce(x, z + 0.8, '#4ad0c0', 3.4, 1.7);
      },
      // tubi di rame con le flange, il volante e la condensa verde
      (x, z) => {
        for (const [y, s, e] of [[1.75, 0.085, 0], [1.32, 0.06, 1], [0.72, 0.1, 0]] as const) {
          br(rullo(s, s, 1.9, 9), x, y, z + 0.16, e ? '#a8643a' : st.metallo, { rz: Math.PI / 2 });
          for (const u of [-0.8, 0, 0.8]) br(rullo(s * 1.4, s * 1.4, 0.07, 10), x + u, y, z + 0.16, '#d08a4c', { rz: Math.PI / 2 });
        }
        br(ramo([[-0.35, 1.75, 0.16], [-0.35, 1.2, 0.16], [-0.35, 0.72, 0.16]], [0.05, 0.05, 0.05], 8), x, 0, z, '#8a5432');
        br(new THREE.TorusGeometry(0.17, 0.028, 6, 14), x + 0.4, 1.32, z + 0.3, '#5a8a78');
        for (let k = 0; k < 3; k++) br(blocco(0.3, 0.032, 0.03, 0.008), x + 0.4, 1.32, z + 0.3, '#4e7a6a', { rz: (k * Math.PI) / 3 });
        br(rullo(0.04, 0.04, 0.14, 7), x + 0.4, 1.32, z + 0.24, '#8a5432', { rx: Math.PI / 2 });
        for (let k = 0; k < 5; k++) F.pezzo(tornito([[0, -0.2 - r() * 0.25], [0.02, -0.12], [0.03, 0], [0, 0.02]], 5), x - 0.7 + k * 0.33, 1.68, z + 0.17, '#5a9a80', { ombra: false });
      },
      // arco murato con la griglia e l'erba d'acqua che pende
      (x, z) => {
        arco(x, z, 1.5, 1.95, '#0c1413');
        for (let k = 0; k < 6; k++) br(rullo(0.024, 0.024, k % 5 ? 1.75 : 1.45, 6), x - 0.55 + k * 0.22, k % 5 ? 0.88 : 0.73, z + 0.06, '#5a4a3a');
        for (const y of [0.45, 1.1]) br(blocco(1.36, 0.05, 0.04, 0.01), x, y, z + 0.075, '#6a5642');
        for (let k = 0; k < 9; k++) { const u = -0.75 + k * 0.19, l = 0.25 + r() * 0.5; F.pezzo(tornito([[0, -l], [0.026, -l * 0.6], [0.04, -0.03], [0, 0.03]], 4), x + u, 1.98 - Math.abs(u) * 0.35, z + 0.16, k % 2 ? '#4a7a44' : '#35603a', { p: { giu: 0.6, su: 1.25 }, ombra: false }); }
      },
    ],
    ossario: [
      // loculi: tre file di nicchie, ognuna coi suoi resti, e una candela ogni tanto
      (x, z) => {
        const w = 0.52, h = 0.52;
        for (let j = 0; j < 3; j++)
          for (let i = 0; i < 3; i++) {
            const X = x + (i - 1) * (w + 0.1), Y = 0.42 + j * (h + 0.1);
            F.pezzo(new THREE.ShapeGeometry(sagomaArco(w / 2, h - w / 2), 6), X, Y, z + 0.012, '#241a12', { p: { giu: 0.5, su: 1, grana: 0.1 }, ombra: false });
            pt(blocco(w + 0.1, 0.06, 0.2, 0.015), X, Y - 0.02, z + 0.09, st.pietraL, { ombra: false });
            const v = r();
            if (v < 0.62) {
              teschio(X, Y + 0.02, z + 0.12, (r() - 0.5) * 0.9, 1.15, ['#e4d8b8', '#cfc09a', '#d8caa6'][(i + j) % 3]);
              if (v < 0.3) for (const s of [-1, 1]) F.pezzo(ramo([[-0.15, 0, 0], [0, 0.01, 0], [0.15, 0, 0]], [0.028, 0.018, 0.028], 5), X, Y + 0.03, z + 0.17, '#cfc09a', { rz: s * 0.25, ombra: false });
            } else if (v < 0.8) {
              candela(X, Y + 0.01, z + 0.11, 0.16 + r() * 0.1);
              luce(X, z + 0.5, st.luce, 2.6, 1.1);
            } else F.pezzo(tornito([[0, 0], [0.09, 0], [0.07, 0.03], [0.13, 0.15], [0.11, 0.24], [0.06, 0.28], [0.08, 0.32], [0, 0.3]], 9), X, Y + 0.01, z + 0.11, i % 2 ? '#8a5a40' : '#6a6458', { p: P, ombra: false });
          }
        for (const s of [-1.5, -0.5, 0.5, 1.5]) pt(blocco(0.09, 1.86, 0.13, 0.02), x + s * (w + 0.1), 1.3, z + 0.05, st.pietra, { ombra: false });
        pt(blocco(3 * (w + 0.1) + 0.2, 0.1, 0.2, 0.025), x, 2.26, z + 0.08, st.pietraL);
      },
      // lapide dei Fondatori fra due candelabri di cera
      (x, z) => {
        pt(blocco(1.15, 1.5, 0.12, 0.03), x, 1.1, z + 0.06, st.pietraL);
        pt(blocco(0.95, 1.28, 0.05, 0.02), x, 1.1, z + 0.13, st.pietra);
        for (let k = 0; k < 6; k++) { let u = -0.36; while (u < 0.3) { const l = 0.07 + r() * 0.13; F.pezzo(blocco(l, 0.055, 0.014, 0.004), x + u + l / 2, 1.42 - k * 0.13, z + 0.16, '#4a3c2a', { ombra: false }); u += l + 0.035; } }
        br(tornito([[0, 0], [0.16, 0], [0.18, 0.025], [0.05, 0.04], [0, 0.05]], 14), x, 1.62, z + 0.16, st.metallo, { rx: Math.PI / 2 });
        pt(blocco(1.5, 0.32, 0.5, 0.04), x, 0.16, z + 0.26, st.pietraO);
        for (let k = 0; k < 7; k++) candela(x - 0.6 + k * 0.2, 0.32, z + 0.28 + (k % 2) * 0.1, 0.1 + r() * 0.16);
        luce(x, z + 0.8, st.luce, 4.4, 2.4);
      },
      // parete di femori impilati con una croce di teschi
      (x, z) => {
        for (let j = 0; j < 9; j++)
          for (let i = 0; i < 9; i++) {
            const X = x - 0.76 + i * 0.19 + (j % 2) * 0.05, Y = 0.36 + j * 0.2;
            if (Math.abs(i - 4) <= 0.5 ? j > 1 : j === 6 && Math.abs(i - 4) < 3) continue;
            F.pezzo(masso(i + j * 9, 0.092, 0.088, 0.1, 11), X, Y, z + 0.07, ['#d8caa4', '#c4b48c', '#b8a67e'][(i * 2 + j) % 3], { p: P, ombra: false });
          }
        for (const [u, v] of [[0, 2], [0, 3], [0, 4], [0, 5], [0, 6], [0, 7], [-1, 6], [1, 6], [-2, 6], [2, 6]] as const) teschio(x + u * 0.23, 0.28 + v * 0.2, z + 0.1, 0, 0.95, '#ece0c0');
        pt(blocco(1.95, 0.16, 0.24, 0.03), x, 0.2, z + 0.1, st.pietraL);
        pt(blocco(1.95, 0.12, 0.24, 0.03), x, 2.16, z + 0.1, st.pietraL);
      },
    ],
    fucine: [
      // treno d'ingranaggi che gira davvero
      (x, z) => {
        for (const [dx, y, R, n, v, cc] of [[-0.42, 1.42, 0.62, 18, 0.35, '#c88a48'], [0.5, 1.82, 0.36, 11, -0.6, '#a86c38'], [0.48, 0.95, 0.44, 13, -0.5, '#d8a058']] as const) {
          const f = new Forme();
          f.pezzo(dentata(R, n, 0.08), 0, 0, 0, cc, { p: { giu: 0.7, su: 1.2, grana: 0.05 } });
          f.pezzo(tornito([[0, -0.03], [R * 0.24, -0.03], [R * 0.2, 0.1], [0, 0.13]], 9), 0, 0, 0, '#6a4630', { rx: Math.PI / 2 });
          for (let k = 0; k < 6; k++) f.pezzo(rullo(0.02, 0.02, 0.03, 6), Math.cos(k * 1.047) * R * 0.76, Math.sin(k * 1.047) * R * 0.76, 0.06, '#f0c888', { rx: Math.PI / 2 });
          const m = f.mesh(condivisiMat().metallo)!;
          m.position.set(x + dx, y, z + 0.16 + (dx > 0 ? 0.012 : 0));
          m.receiveShadow = true;
          m.castShadow = false;
          metti(m);
          giranti.push({ m, v });
          br(rullo(0.05, 0.05, 0.2, 7), x + dx, y, z + 0.06, '#5a4030', { rx: Math.PI / 2 });
        }
        pt(blocco(2, 0.3, 0.3, 0.03), x, 0.15, z + 0.14, st.pietraO);
      },
      // bocca della fornace: arco di mattoni refrattari, brace dentro, colata nel canaletto
      (x, z) => {
        arco(x, z, 1.45, 1.6, '#2a0e06', '#9a6a4a');
        const v = metti(new THREE.Mesh(new THREE.ShapeGeometry(sagomaArco(0.6, 0.68), 10), materialeLiquido('brace', '#ff5a1a', 1)));
        v.position.set(x, 0.1, z + 0.035);
        for (let k = 0; k < 5; k++) br(rullo(0.028, 0.028, 1.1, 6), x - 0.48 + k * 0.24, 0.62, z + 0.12, '#4a3426');
        br(blocco(1.5, 0.08, 0.07, 0.015), x, 1.02, z + 0.12, '#6a4c34');
        pt(blocco(1.5, 0.22, 0.42, 0.04), x, 0.11, z + 0.22, st.pietraO);
        br(ramo([[0, 1.7, 0.05], [0, 2.2, 0.12], [0, hB + 0.2, 0.02]], [0.24, 0.17, 0.15], 9), x, 0, z, '#7a5638');
        luce(x, z + 0.9, '#ff6a22', 5.6, 4.2);
      },
      // crogioli appesi alle catene e attrezzi
      (x, z) => {
        br(blocco(1.9, 0.12, 0.14, 0.02), x, 2.1, z + 0.14, '#6a4c34');
        for (const [u, l] of [[-0.6, 0.55], [0.55, 0.85]] as const) {
          for (let k = 0; k * 0.09 < l; k++) br(new THREE.TorusGeometry(0.04, 0.012, 4, 8), x + u, 2.02 - k * 0.09, z + 0.22, '#5a4a3c', { ry: k % 2 ? Math.PI / 2 : 0, ombra: false });
          br(tornito([[0, 0], [0.13, 0], [0.19, 0.12], [0.2, 0.3], [0.23, 0.33], [0.17, 0.33], [0, 0.26]], 11), x + u, 2.02 - l - 0.34, z + 0.22, '#8a5a34');
          L.pezzo(rullo(0.15, 0.15, 0.02, 11), x + u, 2.02 - l - 0.05, z + 0.22, '#ff9a3a', { k: 1 });
          luce(x + u, z + 0.5, '#ff8a3a', 2.8, 1.5);
        }
        for (const [u, t] of [[-0.05, 0.05], [0.12, -0.08], [0.28, 0.03]] as const) {
          br(ramo([[0, 0, 0], [0, 0.55, 0.01], [0, 1.15, 0]], [0.02, 0.022, 0.018], 6), x + u, 0.32, z + 0.14, '#5e4630', { rz: t });
          br(blocco(0.17, 0.11, 0.1, 0.02), x + u - t * 1.2, 1.5, z + 0.15, '#8a8078', { rz: t });
        }
      },
    ],
    soglia: [
      // bassorilievo: un Fondatore con la chiave, senza volto
      (x, z) => {
        arco(x, z, 1.35, 2.25, '#2c3844');
        F.pezzo(tornito([[0, 0], [0.34, 0], [0.3, 0.2], [0.25, 0.8], [0.29, 1.05], [0.2, 1.2], [0.08, 1.26], [0, 1.26]], 12, 1, 0.55), x, 0.24, z + 0.1, st.pietra, { f: 'pietra', p: P });
        F.pezzo(masso(3, 0.14, 0.17, 0.13, 18), x, 1.66, z + 0.14, st.pietraL, { p: P });
        F.pezzo(ramo([[-0.23, 1.32, 0.12], [-0.25, 1.0, 0.24], [-0.02, 0.98, 0.3]], [0.09, 0.075, 0.05], 7), x, 0, z, st.pietra, { p: P });
        F.pezzo(ramo([[0.23, 1.32, 0.12], [0.25, 1.05, 0.24], [0.02, 1.08, 0.3]], [0.09, 0.075, 0.05], 7), x, 0, z, st.pietra, { p: P });
        br(ramo([[0, 1.32, 0.33], [0, 0.95, 0.34], [0, 0.5, 0.33]], [0.026, 0.024, 0.026], 7), x, 0, z);
        br(new THREE.TorusGeometry(0.085, 0.024, 6, 12), x, 1.4, z + 0.33);
        for (const y of [0.55, 0.65]) br(blocco(0.12, 0.05, 0.035, 0.01), x + 0.07, y, z + 0.33);
        pt(blocco(1.15, 0.26, 0.36, 0.04), x, 0.13, z + 0.16, st.pietraO);
        luce(x, z + 0.7, st.luce, 3.6, 1.6);
      },
    ],
  };
  // al quarto piano, dietro il Custode, la porta tonda che nessuno ha più aperto
  const porta = (x: number, z: number) => {
    const R = 1.6, y = 1.55;
    pt(tornito([[0, 0], [R + 0.42, 0], [R + 0.42, 0.12], [R + 0.3, 0.2], [R, 0.2], [R - 0.02, 0.06], [0, 0.06]], 32), x, y, z, st.pietra, { rx: Math.PI / 2 });
    br(tornito([[0, 0.05], [R - 0.05, 0.05], [R - 0.08, 0.16], [R - 0.3, 0.2], [R - 0.36, 0.14], [0.9, 0.14], [0.86, 0.22], [0.62, 0.24], [0.56, 0.16], [0, 0.16]], 32), x, y, z, '#a8743c', { rx: Math.PI / 2 });
    for (let k = 0; k < 12; k++) { const t = (k / 12) * Math.PI * 2; br(rullo(0.07, 0.07, 0.1, 8), x + Math.cos(t) * (R - 0.18), y + Math.sin(t) * (R - 0.18), z + 0.2, '#f0c878', { rx: Math.PI / 2 }); }
    for (let k = 0; k < 6; k++) { const t = (k / 6) * Math.PI * 2 + 0.26; br(blocco(0.36, 0.13, 0.08, 0.02), x + Math.cos(t) * 1.08, y + Math.sin(t) * 1.08, z + 0.19, '#d8a858', { rz: t }); }
    const f = new Forme();
    f.pezzo(dentata(0.52, 16, 0.07), 0, 0, 0, '#c89048', { p: { giu: 0.7, su: 1.2 } });
    const m = f.mesh(condivisiMat().metallo)!;
    m.position.set(x, y, z + 0.27);
    m.castShadow = false;
    metti(m);
    giranti.push({ m, v: 0.12 });
    L.pezzo(rullo(0.13, 0.13, 0.03, 12), x, y + 0.05, z + 0.33, '#9fe8ff', { rx: Math.PI / 2 });
    L.pezzo(blocco(0.09, 0.24, 0.03, 0.01), x, y - 0.14, z + 0.33, '#9fe8ff');
    luce(x, z + 1.4, '#7ce0ff', 6.5, 4);
  };

  const buco = d.props.find((p) => p.kind === 'discesa');
  for (const t of tratti) {
    yield;
    const z = t.y + 1, w = t.x1 - t.x0;
    pt(blocco(w, 0.2, 0.12, 0.03), t.x0 + w / 2, 0.1, z + 0.03, st.pietraO);
    pt(blocco(w + 0.02, 0.16, 0.24, 0.035), t.x0 + w / 2, hB - 0.08, z + 0.02, st.pietraL);
    if (w < 3) {
      if (w === 2 && lontano(t.x0 + 1, z + 0.5, 1.2)) torcia(t.x0 + 1, z);
      continue;
    }
    if (boss && z < 6 && w >= 4 && Math.abs(t.x0 + w / 2 - 15) < 1.5) {
      porta(15, z);
      continue;
    }
    // campate larghe circa due caselle e mezza, lesene sui confini, torce alternate
    const n = Math.max(1, Math.round((w - 0.4) / 2.5)), p = (w - 0.4) / n;
    for (let i = 0; i <= n; i++) {
      const X = t.x0 + 0.2 + i * p;
      if (buco && Math.abs(X - buco.x - 0.5) < 1.2 && Math.abs(z - buco.y) < 1.5) continue;
      lesena(X, z);
      if ((n < 2 ? i === 0 : i % 2 === 1) && lontano(X, z + 0.6, 0.9)) torcia(X, z + 0.12, 1.62);
    }
    const elenco = quadri[liv];
    let k = Math.floor(r() * elenco.length);
    for (let i = 0; i < n; i++) {
      const X = t.x0 + 0.2 + (i + 0.5) * p;
      if (p < 2 || (buco && Math.abs(X - buco.x - 0.5) < 1.9 && Math.abs(z - buco.y) < 1.5) || !lontano(X, z + 0.5, 1.1)) continue;
      elenco[k++ % elenco.length](X, z);
    }
  }
  yield;

  // muri bassi davanti: cresta di conci smossi, così il taglio non è una riga dritta
  for (let y = 1; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!muro(x, y) || A(x, y) !== BASSO || muro(x, y - 1)) continue;
      for (let k = 0; k < 2; k++) if (r() < 0.86) pt(blocco(0.485, 0.09 + r() * 0.07, 0.36 + r() * 0.05, 0.03), x + 0.25 + k * 0.5, BASSO + 0.03, y + 0.2, (x + k) % 3 ? st.pietraO : st.pietra, { ry: (r() - 0.5) * 0.07, rz: (r() - 0.5) * 0.05, k: 0.72, ombra: false });
    }
  yield;

  // ── il pezzo forte di ogni stanza
  for (const p of sd.pezzi) {
    const cx = p.x + p.w / 2, cz = p.y + p.h / 2;
    if (p.k === 'vasca' || p.k === 'canale') {
      // bordo di pietra a conci, più chiaro sull'orlo
      const orlo = (x: number, z: number, w: number, q: number) => pt(blocco(w, 0.16, q, 0.03), x, 0.05, z, r() < 0.4 ? st.pietraL : st.pietra, { ry: (r() - 0.5) * 0.03 });
      for (let x = 0; x < p.w; x++) (orlo(p.x + x + 0.5, p.y - 0.02, 0.98, 0.3), orlo(p.x + x + 0.5, p.y + p.h + 0.02, 0.98, 0.3));
      for (let y = 0; y < p.h; y++) (orlo(p.x - 0.02, p.y + y + 0.5, 0.3, 0.98), orlo(p.x + p.w + 0.02, p.y + y + 0.5, 0.3, 0.98));
      for (const X of [p.x, p.x + p.w]) for (const Z of [p.y, p.y + p.h]) pt(blocco(0.4, 0.26, 0.4, 0.05), X, 0.09, Z, st.pietraL);
      if (p.k === 'vasca') {
        const g = new THREE.PlaneGeometry(p.w - 0.02, p.h - 0.02, p.w * 3, p.h * 3).rotateX(-Math.PI / 2);
        g.deleteAttribute('normal'); // come le pozze delle grotte: stesso programma già pronto
        const q = g.getAttribute('position'), uv = g.getAttribute('uv');
        for (let i = 0; i < q.count; i++) uv.setXY(i, 0.22 + 0.55 * Math.min(1, Math.min(p.w / 2 - Math.abs(q.getX(i)), p.h / 2 - Math.abs(q.getZ(i)))), 13.7);
        const m = metti(new THREE.Mesh(g, materialeAcqua('#1c5a58', '#8af0e0', mappa.tex, W, H, 0.4)));
        m.position.set(cx, -0.13, cz);
        m.renderOrder = 1;
        luce(cx, cz, '#38b8a8', Math.max(p.w, p.h) * 0.9 + 1, 1.3);
        // ninfee e pietre affioranti
        for (let k = 0; k < p.w * p.h * 0.5; k++) {
          const X = p.x + 0.45 + r() * (p.w - 0.9), Z = p.y + 0.45 + r() * (p.h - 0.9), R = 0.12 + r() * 0.12;
          F.pezzo(tornito([[0, 0], [R, 0.005], [R * 1.04, 0.02], [0, 0.018]], 9), X, -0.12, Z, k % 2 ? '#4e8a48' : '#6aa050', { ry: k, ombra: false });
          if (k % 3 === 0) for (let i = 0; i < 6; i++) F.pezzo(tornito([[0, 0], [0.025, 0.04], [0, 0.1]], 5), X + Math.cos(i) * 0.02, -0.1, Z + Math.sin(i) * 0.02, '#f0e8f0', { rx: Math.sin(i * 1.05) * 0.8, rz: Math.cos(i * 1.05) * 0.8, ombra: false });
        }
      } else {
        const m = metti(new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.h), materialeLiquido('lava', '#ff8a24', 9)));
        m.rotation.x = -Math.PI / 2;
        m.position.set(cx, -0.1, cz);
        for (let x = 0; x < p.w; x += 2) luce(p.x + x + 1, cz, '#ff7a2a', 3.6, 2.6);
        for (const X of [p.x + 0.12, p.x + p.w - 0.12]) br(blocco(0.12, 0.42, p.h + 0.3, 0.03), X, 0.14, cz, '#6a4c34');
      }
    } else if (p.k === 'colonna') {
      const h = boss ? 2.5 : 1.95;
      pt(blocco(0.98, 0.2, 0.98, 0.05), cx, 0.1, cz, st.pietraO);
      if (liv === 'fucine') {
        br(tornito([[0, 0], [0.4, 0], [0.4, 0.12], [0.3, 0.18], [0.3, h - 0.36], [0.36, h - 0.3], [0.36, h - 0.2], [0, h - 0.2]], 14), cx, 0.2, cz, '#8a5a36');
        for (const y of [0.62, 1.1, 1.56]) br(tornito([[0.3, 0], [0.335, 0], [0.335, 0.09], [0.3, 0.09]], 14), cx, y, cz, '#d09850');
      } else {
        // fusto scanalato: sedici facce alternate
        const n = 16, g = tornito([[0, 0], [0.36, 0], [0.4, 0.06], [0.33, 0.14], [0.3, 0.2], [0.27, h - 0.34], [0.31, h - 0.28], [0.4, h - 0.16], [0, h - 0.16]], n);
        pt(g, cx, 0.2, cz, st.pietra);
        for (let k = 0; k < 8; k++) { const t = (k / 8) * Math.PI * 2; pt(ramo([[0, 0.42, 0], [0, h - 0.18, 0]], [0.042, 0.036], 5), cx + Math.cos(t) * 0.275, 0, cz + Math.sin(t) * 0.275, st.pietraL, { ombra: false }); }
        if (liv === 'soglia') for (const y of [0.52, h - 0.3]) br(tornito([[0.27, 0], [0.325, 0], [0.325, 0.08], [0.27, 0.08]], 16), cx, y, cz);
      }
      // rotta in cima: mai abbastanza alta da coprire chi combatte dietro
      pt(blocco(0.9, 0.17, 0.9, 0.05), cx, h + 0.1, cz, st.pietraL);
      for (let k = 0; k < 4; k++) pt(blocco(0.24 + r() * 0.2, 0.1 + r() * 0.16, 0.24 + r() * 0.18, 0.04), cx - 0.24 + (k % 2) * 0.46, h + 0.22, cz - 0.22 + (k >> 1) * 0.42, st.pietra, { ry: r() });
      if (liv === 'cisterna') for (let k = 0; k < 5; k++) { const t = k * 1.3; F.pezzo(ramo([[Math.cos(t) * 0.42, h + 0.1, Math.sin(t) * 0.42], [Math.cos(t + 0.3) * 0.38, h * 0.65, Math.sin(t + 0.3) * 0.38], [Math.cos(t + 0.1) * 0.34, h * (0.2 + r() * 0.3), Math.sin(t + 0.1) * 0.34]], [0.035, 0.026, 0.008], 4), cx, 0, cz, k % 2 ? '#4a7a44' : '#5e8c4e', { ombra: false }); }
      if (liv === 'ossario') (candela(cx + 0.36, 0.2, cz + 0.4, 0.2), candela(cx + 0.24, 0.2, cz + 0.43, 0.13), luce(cx + 0.3, cz + 0.8, st.luce, 2.8, 1.4));
      if (liv === 'soglia') luce(cx, cz + 0.8, st.luce, 3.2, 1.4);
    } else if (p.k === 'sarcofago') {
      pt(blocco(1.96, 0.16, 0.98, 0.05), cx, 0.08, cz, st.pietraO);
      pt(blocco(1.76, 0.5, 0.78, 0.04), cx, 0.4, cz, st.pietra);
      for (let k = 0; k < 4; k++) pt(blocco(0.09, 0.42, 0.06, 0.015), cx - 0.72 + k * 0.48, 0.38, cz + 0.4, st.pietraL, { ombra: false });
      const storta = (r() - 0.5) * 0.18;
      pt(blocco(1.9, 0.13, 0.92, 0.045), cx, 0.71, cz, st.pietraL, { ry: storta });
      // il giacente: testa, mani giunte, pieghe della veste
      pt(masso(4, 0.14, 0.11, 0.13, 15), cx - 0.66, 0.84, cz, st.pietraL, { ry: storta });
      pt(tornito([[0, 0], [0.16, 0.03], [0.2, 0.3], [0.17, 0.8], [0.13, 1.2], [0, 1.24]], 9, 1, 0.55).rotateZ(-Math.PI / 2), cx - 0.55, 0.82, cz, st.pietra, { ry: storta });
      pt(ramo([[-0.3, 0.92, 0.16], [-0.12, 0.98, 0.02], [-0.3, 0.92, -0.16]], [0.05, 0.045, 0.05], 6), cx, 0, cz, st.pietraL, { ombra: false });
      candela(cx + 0.82, 0.77, cz + 0.28, 0.16);
      candela(cx + 0.72, 0.77, cz + 0.34, 0.1);
      luce(cx + 0.8, cz + 0.6, st.luce, 3, 1.5);
    } else if (p.k === 'pila') {
      // catasta d'ossa a cupola, coi teschi in giro
      F.pezzo(tornito([[0, 0], [0.98, 0], [0.9, 0.2], [0.62, 0.52], [0.3, 0.76], [0, 0.84]], 14), cx, 0, cz, '#8c7a58', { p: P });
      for (let k = 0; k < 46; k++) {
        const t = k * 2.4, y = 0.05 + (k / 46) * 0.76, q = 0.98 * Math.sqrt(1 - y / 0.88);
        if (k % 3 === 0) teschio(cx + Math.cos(t) * q, y - 0.04, cz + Math.sin(t) * q * 0.96, Math.PI / 2 - t, 1.05, k % 2 ? '#e4d8b8' : '#cfc09a');
        else F.pezzo(ramo([[-0.2, 0, 0], [-0.1, 0.01, 0], [0.1, 0.01, 0], [0.2, 0, 0]], [0.036, 0.021, 0.021, 0.036], 6), cx + Math.cos(t) * q, y, cz + Math.sin(t) * q * 0.96, k % 2 ? '#d8caa4' : '#c0b088', { ry: t * 1.7, rz: (k % 5) * 0.2 - 0.4, p: P, ombra: false });
      }
      candela(cx, 0.86, cz, 0.24);
      candela(cx + 0.12, 0.8, cz + 0.06, 0.14);
      luce(cx, cz + 0.4, st.luce, 4, 2.2);
    } else if (p.k === 'crogiolo') {
      const R = Math.min(p.w, p.h) / 2 - 0.04, h = 0.92;
      pt(blocco(p.w - 0.06, 0.18, p.h - 0.06, 0.05), cx, 0.09, cz, st.pietraO);
      br(tornito([[0, 0], [R * 0.7, 0], [R * 0.86, 0.14], [R * 0.95, 0.5], [R, 0.72], [R * 1.02, 0.8], [R * 0.86, 0.8], [R * 0.82, 0.68], [0, 0.66]], 22), cx, 0.14, cz, '#7a5236');
      for (const y of [0.34, 0.66]) br(tornito([[R * 0.93, 0], [R * 1.03, 0], [R * 1.03, 0.09], [R * 0.93, 0.09]], 22), cx, y, cz, '#c88c48');
      for (let k = 0; k < 14; k++) { const t = (k / 14) * Math.PI * 2; br(rullo(0.04, 0.04, 0.06, 6), cx + Math.cos(t) * R * 1.03, 0.705, cz + Math.sin(t) * R * 1.03, '#f0c888', { rz: Math.PI / 2, ry: -t, ord: 'YXZ', ombra: false }); }
      const m = metti(new THREE.Mesh(new THREE.CircleGeometry(R * 0.85, 26), materialeLiquido('lava', '#ff8a24', R * 0.85)));
      m.rotation.x = -Math.PI / 2;
      m.position.set(cx, h - 0.08, cz);
      luce(cx, cz, '#ff8a2e', 6.4, 4.4);
      // beccuccio e braccio della gru
      br(ramo([[R * 0.8, 0.84, 0], [R * 1.12, 0.86, 0], [R * 1.2, 0.72, 0]], [0.12, 0.1, 0.06], 7), cx, 0, cz, '#c88c48');
    } else if (p.k === 'statua') {
      if (liv === 'fucine') {
        // un automa mai finito, spento sul suo piedistallo
        pt(blocco(0.94, 0.26, 0.94, 0.05), cx, 0.13, cz, st.pietraO);
        for (const s of [-1, 1]) (br(ramo([[s * 0.13, 0.26, 0], [s * 0.14, 0.7, 0]], [0.1, 0.08], 8), cx, 0, cz, '#6e5a48'), br(ramo([[s * 0.32, 1.28, 0], [s * 0.4, 0.98, 0.04], [s * 0.37, 0.7, 0.12]], [0.12, 0.08, 0.1], 8), cx, 0, cz, '#7e6650'));
        br(tornito([[0, 0], [0.18, 0], [0.31, 0.2], [0.33, 0.44], [0.24, 0.66], [0, 0.72]], 12), cx, 0.66, cz, '#86705a');
        br(tornito([[0, 0], [0.14, 0], [0.17, 0.12], [0.13, 0.26], [0, 0.31]], 11), cx, 1.38, cz + 0.03, '#94806a');
        br(blocco(0.2, 0.05, 0.03, 0.01), cx, 1.52, cz + 0.185, '#1a1410');
        br(new THREE.TorusGeometry(0.12, 0.022, 5, 12), cx, 1.0, cz + 0.31, '#a89078');
      } else {
        // Fondatore di pietra col mantello e la lampada
        pt(blocco(0.94, 0.34, 0.94, 0.05), cx, 0.17, cz, st.pietraO);
        pt(blocco(0.78, 0.1, 0.78, 0.03), cx, 0.38, cz, st.pietraL);
        pt(tornito([[0, 0], [0.32, 0], [0.27, 0.25], [0.21, 0.72], [0.27, 0.95], [0.2, 1.1], [0.08, 1.16], [0, 1.16]], 12, 1, 0.8), cx, 0.42, cz, st.pietra);
        pt(masso(6, 0.13, 0.155, 0.13, 18), cx, 1.7, cz + 0.02, st.pietraL);
        pt(tornito([[0.1, 0], [0.18, 0.02], [0.17, 0.16], [0.09, 0.27], [0, 0.29]], 10), cx, 1.62, cz - 0.03, st.pietra);
        for (const s of [-1, 1]) pt(ramo([[s * 0.24, 1.42, 0], [s * 0.28, 1.16, 0.1], [s * 0.05, 1.1, 0.26]], [0.09, 0.07, 0.055], 7), cx, 0, cz, st.pietra);
        br(tornito([[0, 0], [0.09, 0], [0.12, 0.06], [0.09, 0.08], [0, 0.05]], 9), cx, 1.1, cz + 0.28);
        fiamma(cx, 1.24, cz + 0.28, 0.6);
        luce(cx, cz + 0.6, st.luce, 3.8, 2);
      }
    } else if (p.k === 'incudine') {
      F.pezzo(tornito([[0, 0], [0.34, 0], [0.31, 0.4], [0, 0.42]], 11), cx - 0.3, 0, cz, '#5a4030', { f: 'legno', p: P });
      br(blocco(0.34, 0.12, 0.26, 0.03), cx - 0.3, 0.47, cz, '#5a5452');
      br(blocco(0.62, 0.15, 0.3, 0.03), cx - 0.26, 0.62, cz, '#7e7874');
      br(ramo([[0.02, 0.63, 0], [0.24, 0.65, 0], [0.4, 0.69, 0]], [0.09, 0.06, 0.01], 8), cx, 0, cz, '#8a8480');
      L.pezzo(blocco(0.34, 0.03, 0.05, 0.01), cx - 0.32, 0.71, cz, '#ff8a3a', { k: 1 });
      F.pezzo(tornito([[0, 0], [0.24, 0], [0.28, 0.36], [0.25, 0.38], [0, 0.3]], 11), cx + 0.62, 0, cz, '#6a4a34', { f: 'legno', p: P });
      luce(cx - 0.3, cz, '#ff8a3a', 2.8, 1.6);
    }
  }
  yield;

  // ── roba lungo i muri: detriti del piano, mai davanti a porte e bauli
  const lungo: { x: number; z: number; dx: number; dz: number }[] = [];
  for (const s of sd.stanze) lungo.push(...bordi(s));
  function bordi(s: Stanza) {
    const out: typeof lungo = [];
    for (let y = s.y; y < s.y + s.h; y++) for (let x = s.x; x < s.x + s.w; x++) {
      if (muro(x, y) || pezzoIn(x, y)) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, -1]] as const) if (muro(x - dx, y - dz)) out.push({ x: x + 0.5 - dx * 0.24, z: y + 0.5 - dz * 0.24, dx, dz });
    }
    return out;
  }
  const presi: { x: number; z: number }[] = [];
  for (let k = 0; k < lungo.length && presi.length < 34; k++) {
    const b = lungo[Math.floor(r() * lungo.length)];
    if (!lontano(b.x, b.z, 1.3) || presi.some((q) => Math.hypot(q.x - b.x, q.z - b.z) < 1.3)) continue;
    presi.push(b);
    if (k % 8 === 7) yield;
    const v = r();
    if (v < 0.34) {
      // conci caduti
      for (let i = 0; i < 4; i++) pt(blocco(0.16 + r() * 0.14, 0.12 + r() * 0.08, 0.14 + r() * 0.12, 0.03), b.x + (r() - 0.5) * 0.5, 0.05 + (i === 3 ? 0.12 : 0), b.z + (r() - 0.5) * 0.4, i % 2 ? st.pietra : st.pietraO, { ry: r() * 3, rz: (r() - 0.5) * 0.3 });
    } else if (liv === 'cisterna') {
      if (v < 0.7) {
        // anfore, una rovesciata
        for (let i = 0; i < 3; i++) F.pezzo(tornito([[0, 0], [0.05, 0], [0.15, 0.16], [0.16, 0.3], [0.09, 0.42], [0.05, 0.48], [0.055, 0.56], [0.08, 0.58], [0, 0.56]], 10), b.x + (i - 1) * 0.27 * Math.abs(b.dz || 0.7), i === 2 ? 0.14 : 0, b.z + (i - 1) * 0.27 * Math.abs(b.dx), ['#b0683c', '#8c5434', '#c8865a'][i], { rx: i === 2 ? 1.4 : 0, ry: r() * 6, p: P });
      } else for (let i = 0; i < 7; i++) { const a = i * 2.4, h = 0.3 + r() * 0.4; F.pezzo(ramo([[0, 0, 0], [Math.cos(a) * 0.06, h * 0.6, Math.sin(a) * 0.06], [Math.cos(a) * 0.2, h, Math.sin(a) * 0.2]], [0.03, 0.024, 0.005], 4), b.x + Math.cos(a) * 0.1, 0, b.z + Math.sin(a) * 0.1, i % 2 ? '#5a8c4c' : '#3e6e44', { p: { giu: 0.5, su: 1.3 }, ombra: false }); }
    } else if (liv === 'ossario') {
      if (v < 0.68) for (let i = 0; i < 4; i++) teschio(b.x + ((i % 3) - 1) * 0.24 * (b.dz ? 1 : 0.3), i === 3 ? 0.18 : 0, b.z + ((i % 3) - 1) * 0.24 * (b.dx ? 1 : 0.3), Math.atan2(b.dx, b.dz || 0.01) + (r() - 0.5), 1.15);
      else {
        for (let i = 0; i < 6; i++) candela(b.x + Math.cos(i * 2.4) * 0.06 * i ** 0.7, 0, b.z + Math.sin(i * 2.4) * 0.06 * i ** 0.7, 0.1 + r() * 0.24);
        luce(b.x, b.z, st.luce, 3.4, 1.9);
      }
    } else if (liv === 'fucine') {
      if (v < 0.6) {
        // carbone e ghisa in pani
        for (let i = 0; i < 11; i++) F.pezzo(masso(i + k, 0.1 + r() * 0.07, 0.08 + r() * 0.05, 0.1 + r() * 0.05, 9), b.x + Math.cos(i * 2.4) * 0.09 * i ** 0.6, 0.03 + (i < 4 ? 0.14 : 0), b.z + Math.sin(i * 2.4) * 0.08 * i ** 0.6, i % 3 ? '#2c2624' : '#3c3230', { p: { giu: 0.6, su: 1.5 } });
      } else if (v < 0.82) for (let j = 0; j < 3; j++) for (let i = 0; i < 3 - j; i++) br(blocco(0.36, 0.11, 0.15, 0.03), b.x + (b.dz ? (i - 1 + j / 2) * 0.17 : 0), 0.06 + j * 0.115, b.z + (b.dx ? (i - 1 + j / 2) * 0.17 : 0), i % 2 ? '#c88c48' : '#a8703a', { ry: b.dz ? Math.PI / 2 : 0 });
      else (br(dentata(0.3, 11, 0.07), b.x, 0.3, b.z, '#9a6a3c', { ry: Math.atan2(b.dx, b.dz || 0.01), rx: -0.25, ord: 'YXZ' }), br(dentata(0.19, 9, 0.06), b.x + b.dx * 0.24 + 0.1, 0.05, b.z + b.dz * 0.24 + 0.1, '#c88c48', { rx: Math.PI / 2 }));
    } else if (v < 0.7) {
      // urne votive e lampade
      F.pezzo(tornito([[0, 0], [0.13, 0], [0.09, 0.05], [0.19, 0.24], [0.16, 0.4], [0.08, 0.46], [0.12, 0.52], [0, 0.5]], 12), b.x, 0, b.z, st.pietraL, { p: P });
      br(tornito([[0.17, 0], [0.198, 0.01], [0.192, 0.07], [0.17, 0.07]], 12), b.x, 0.2, b.z);
    } else {
      br(tornito([[0, 0], [0.2, 0], [0.17, 0.05], [0.05, 0.1], [0.04, 0.8], [0.07, 0.86], [0.19, 0.96], [0.21, 1.03], [0.15, 1.03], [0, 0.98]], 11), b.x, 0, b.z);
      fiamma(b.x, 1.14, b.z, 0.95);
      luce(b.x + b.dx * 0.3, b.z + b.dz * 0.3, st.luce, 5, 2.8);
    }
  }
  // polvere di luce dove si combatte il boss e sulla soglia
  if (boss) for (const [x, y] of [[8, 12], [22, 12], [8, 17], [22, 17]]) luce(x, y, st.luce, 4, 0.9);

  yield;
  for (const m of F.riquadri(condivisiMat().solido, RIQ)) (metti(m), yield);
  for (const m of B.riquadri(condivisiMat().metallo, RIQ)) (metti(m), yield);
  const lm = L.mesh(luceMat());
  if (lm) metti(lm);
  for (const { m, v } of giranti) {
    // gira da sola quando si disegna: niente da aggiornare da fuori
    const fase = m.position.x;
    m.onBeforeRender = () => {
      m.rotation.z = fase + tempoFiamme.value * v;
      m.updateMatrix();
      m.matrixWorld.multiplyMatrices(m.parent!.matrixWorld, m.matrix);
    };
  }
  yield* mappa.cuoci();
  return vista;
}

/** Arco a tutto sesto con la base a y = 0: raggio R, piedritti alti h. */
function sagomaArco(R: number, h: number) {
  const s = new THREE.Shape();
  s.moveTo(-R, 0);
  s.lineTo(R, 0);
  s.lineTo(R, h);
  s.absarc(0, h, R, 0, Math.PI, false);
  s.closePath();
  return s;
}
