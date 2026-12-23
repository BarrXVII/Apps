// Pavimenti, muri, tappeti e coperte degli interni, dipinti a pixel fitti (32 per casella): assi di
// legno a misura d'uomo, lastre di pietra, conci, intonaco. Tutte si ripetono senza giunture.
import * as THREE from 'three';
import { seeded, valueNoise } from './pixel';

type Rgb = [number, number, number];
const rgb = (c: string): Rgb => {
  const n = parseInt(c.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};

/** Una tela di pixel colorati che si ripete; `fine()` ne fa una texture. */
class Tela {
  readonly v: Float32Array;
  constructor(readonly w: number, readonly h: number) {
    this.v = new Float32Array(w * h * 3);
  }
  at(x: number, y: number) {
    return ((((Math.floor(y) % this.h) + this.h) % this.h) * this.w + (((Math.floor(x) % this.w) + this.w) % this.w)) * 3;
  }
  px(x: number, y: number, c: Rgb, k = 1) {
    const p = this.at(x, y);
    // le ombre virano al freddo, le luci al caldo
    const w = (k - 1) * 0.1;
    this.v[p] = c[0] * k * (1 + w);
    this.v[p + 1] = c[1] * k;
    this.v[p + 2] = c[2] * k * (1 - w);
  }
  per(x: number, y: number, k: number) {
    const p = this.at(x, y);
    for (let i = 0; i < 3; i++) this.v[p + i] *= k;
  }
  mesci(x: number, y: number, c: Rgb, t: number) {
    const p = this.at(x, y);
    for (let i = 0; i < 3; i++) this.v[p + i] += (c[i] - this.v[p + i]) * t;
  }
  crepa(x: number, y: number, a: number, n: number, r: () => number, k = 0.6) {
    for (let i = 0; i < n; i++) {
      this.per(x, y, k);
      this.per(x, y + 1, 1.08);
      a += (r() - 0.5) * 1.1;
      x += Math.cos(a);
      y += Math.sin(a);
      if (r() < 0.06 && n - i > 6) this.crepa(x, y, a + (r() < 0.5 ? 0.9 : -0.9), Math.floor((n - i) / 2), r, k);
    }
  }
  fine(rx = 1, ry = 1): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = this.w;
    c.height = this.h;
    const g = c.getContext('2d')!;
    const im = g.createImageData(this.w, this.h);
    for (let i = 0; i < this.w * this.h; i++) {
      for (let k = 0; k < 3; k++) im.data[i * 4 + k] = Math.max(0, Math.min(255, this.v[i * 3 + k]));
      im.data[i * 4 + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.anisotropy = 4;
    t.repeat.set(rx, ry);
    return t;
  }
}

/** Assi strette e lunghe, sfalsate, ognuna con la sua venatura, i nodi, i chiodi e il passo consumato. */
export function assi(W: number, H: number, cols = ['#7e5836', '#6f4b2d', '#8a6440', '#76512f', '#836039']): THREE.CanvasTexture {
  const M = 256;
  const t = new Tela(M, M), r = seeded(17);
  const n = valueNoise(r, 32), f = valueNoise(r, 64), l = valueNoise(r, 8);
  const RIGHE = 24;
  for (let q = 0; q < RIGHE; q++) {
    const y0 = Math.round((q * M) / RIGHE), h = Math.round(((q + 1) * M) / RIGHE) - y0;
    const inizio = -Math.floor(r() * 60);
    let x = inizio;
    while (x < inizio + M) {
      let w = 62 + Math.floor(r() * 60);
      if (inizio + M - x - w < 44) w = inizio + M - x;
      const c = rgb(cols[Math.floor(r() * cols.length)]), v = 0.92 + r() * 0.16, s = r() * 50, nodo = r() < 0.45 ? 12 + r() * (w - 24) : -99;
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const dn = Math.hypot((i - nodo) / 2.4, j - h * 0.5);
          const vena = Math.sin(j * 1.25 + n((x + i) / 8 + s, q * 3) * 5 + (dn < 5 ? (5 - dn) * 0.8 : 0));
          let z = v * (1 + (vena > 0.6 ? -0.085 : vena < -0.65 ? 0.05 : 0) + (f((x + i) / 4, (y0 + j) / 4) - 0.5) * 0.07) * (0.94 + l((x + i) / 32, (y0 + j) / 32) * 0.13);
          if (dn < 1.4) z *= 0.62;
          if (j === 0 || i === 0) z = 0.36;
          else if (j === 1) z *= 1.13;
          else if (j === h - 1) z *= 0.78;
          if ((i === 3 || i === w - 3) && (j === 3 || j === h - 3)) z *= 0.48;
          t.px(x + i, y0 + j, c, z);
        }
      x += w;
    }
  }
  return t.fine(W / 8, H / 8);
}

/** Lastre: a corsi regolari (chiese) o irregolari a incastro (torri), smussate, scheggiate, col muschio. */
export function lastre(base: string, irregolari = false): THREE.CanvasTexture {
  const M = 256;
  const t = new Tela(M, M), r = seeded(irregolari ? 43 : 29);
  const n = valueNoise(r, 32), f = valueNoise(r, 64), l = valueNoise(r, 8);
  const c = rgb(base), fuga: Rgb = [c[0] * 0.3, c[1] * 0.3, c[2] * 0.32], muschio = rgb('#4e6a36');
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) t.px(x, y, fuga, 0.85 + f(x / 4, y / 4) * 0.3);
  const lastra = (x0: number, y0: number, w: number, h: number) => {
    const v = 0.86 + r() * 0.24, tinta: Rgb = [c[0] * (0.97 + r() * 0.07), c[1] * (0.98 + r() * 0.04), c[2] * (0.96 + r() * 0.07)];
    const sch = [r(), r(), r(), r()].map((q) => (q < 0.35 ? 2 + q * 8 : 1));
    for (let j = 1; j < h; j++)
      for (let i = 1; i < w; i++) {
        // angoli smussati, qualcuno scheggiato
        const a = Math.min(i + j - 1 - sch[0], w - i + j - 1 - sch[1], i + h - j - 1 - sch[2], w - i + h - j - 1 - sch[3]);
        if (a < 0) continue;
        const X = x0 + i, Y = y0 + j;
        let z = v * (0.94 + Math.round(n(X / 8, Y / 8) * 5) * 0.024 + (f(X / 4, Y / 4) - 0.5) * 0.1);
        // passi di secoli: il centro è liscio e un po' più chiaro
        z *= 0.97 + 0.07 * Math.min(1, Math.min(i, w - i, j, h - j) / 8);
        if (j === 1 || i === 1 || a === 0) z *= 1.14;
        else if (j === h - 1 || i === w - 1) z *= 0.78;
        if (f(X / 4 + 9, Y / 4 + 5) > 0.88) z *= 0.86;
        t.px(X, Y, tinta, z);
      }
  };
  if (irregolari) {
    // griglia di moduli da 16 riempita con lastre di misure diverse
    const G = M / 16, preso = new Uint8Array(G * G);
    for (let y = 0; y < G; y++)
      for (let x = 0; x < G; x++) {
        if (preso[y * G + x]) continue;
        let w = 1 + Math.floor(r() * 2.6), h = 1 + Math.floor(r() * 1.9);
        const libera = (a: number, b: number) => {
          for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) if (x + i >= G || y + j >= G || preso[(y + j) * G + x + i]) return false;
          return true;
        };
        while (!libera(w, h)) if (w > 1) w--; else h--;
        for (let j = 0; j < h; j++) preso.fill(1, (y + j) * G + x, (y + j) * G + x + w);
        lastra(x * 16, y * 16, w * 16, h * 16);
      }
  } else
    for (let q = 0; q < 11; q++) {
      const y0 = Math.round((q * M) / 11), h = Math.round(((q + 1) * M) / 11) - y0, inizio = -Math.floor(r() * 20);
      let x = inizio;
      while (x < inizio + M) {
        let w = 24 + Math.floor(r() * 18);
        if (inizio + M - x - w < 20) w = inizio + M - x;
        lastra(x, y0, w, h);
        x += w;
      }
    }
  for (let i = 0; i < 15; i++) t.crepa(r() * M, r() * M, r() * 6.3, 9 + r() * 18, r, 0.66);
  // muschio solo nelle fughe e solo in certe zone
  for (let y = 0; y < M; y++)
    for (let x = 0; x < M; x++) {
      const z = l(x / 32 + 3, y / 32);
      if (z > 0.6 && t.v[t.at(x, y)] < c[0] * 0.42) t.mesci(x, y, muschio, 0.75);
      else if (z > 0.66 && n(x / 8, y / 8) > 0.66) t.mesci(x, y, muschio, 0.4);
    }
  return t.fine();
}

/** Muro di conci squadrati, a corsi di altezza diversa, col bordo in luce e la malta incassata (4 caselle). */
export function conci(base: string): THREE.CanvasTexture {
  const M = 128;
  const t = new Tela(M, M), r = seeded(57);
  const n = valueNoise(r, 16), f = valueNoise(r, 32), l = valueNoise(r, 4);
  const c = rgb(base), malta: Rgb = [c[0] * 0.42, c[1] * 0.42, c[2] * 0.44];
  for (let y = 0; y < M; y++) for (let x = 0; x < M; x++) t.px(x, y, malta, 0.85 + f(x / 4, y / 4) * 0.3);
  const righe = [0, 13, 25, 39, 51, 63, 77, 90, 102, 115, 128];
  for (let q = 0; q + 1 < righe.length; q++) {
    const y0 = righe[q], h = righe[q + 1] - y0, inizio = -Math.floor(r() * 16);
    let x = inizio;
    while (x < inizio + M) {
      let w = 16 + Math.floor(r() * 16);
      if (inizio + M - x - w < 14) w = inizio + M - x;
      const v = 0.84 + r() * 0.26, sporge = r() < 0.2;
      for (let j = 1; j < h; j++)
        for (let i = 1; i < w; i++) {
          if ((i === 1 || i === w - 1) && (j === 1 || j === h - 1)) continue;
          let z = v * (0.95 + Math.round(n((x + i) / 8, (y0 + j) / 8) * 4) * 0.03 + (f((x + i) / 4, (y0 + j) / 4) - 0.5) * 0.12);
          // sulla tela la riga 0 è in alto: luce sopra, ombra sotto
          if (j === 1) z *= sporge ? 1.28 : 1.16;
          else if (j === h - 1) z *= sporge ? 0.58 : 0.74;
          else if (i === 1) z *= 1.07;
          else if (i === w - 1) z *= 0.86;
          t.px(x + i, y0 + j, c, z * (0.95 + l((x + i) / 32, (y0 + j) / 32) * 0.1));
        }
      x += w;
    }
  }
  for (let i = 0; i < 6; i++) t.crepa(r() * M, r() * M, r() * 6.3, 8 + r() * 12, r, 0.68);
  return t.fine();
}

/** Intonaco a calce steso a mano; `rovinato`: scrostato, coi mattoni a vista, crepe e muffa (4 caselle). */
export function intonaco(rovinato = false): THREE.CanvasTexture {
  const M = 128;
  const t = new Tela(M, M), r = seeded(rovinato ? 71 : 61);
  const a = valueNoise(r, 8), n = valueNoise(r, 16), f = valueNoise(r, 32);
  const c = rgb(rovinato ? '#a8987a' : '#d8c8a8'), matt = rgb('#8a4c34'), malta = rgb('#6a5a4a'), muffa = rgb('#5a6040');
  for (let y = 0; y < M; y++)
    for (let x = 0; x < M; x++) {
      const spat = Math.round(n(x / 8, (y + x * 0.0) / 8) * 5) / 5;
      let k = 0.94 + spat * 0.08 + (f(x / 4, y / 4) - 0.5) * 0.05;
      const alt = (X: number, Y: number) => a(X / 16, Y / 16) * 0.7 + n(X / 8 + 5, Y / 8) * 0.3;
      if (rovinato) {
        const z = alt(x, y);
        if (z > 0.6) {
          // l'intonaco è caduto: mattoni a corsi, con lo spessore del bordo che fa ombra
          const q = Math.floor(y / 6.4), j = y - q * 6.4, i = (x + (q % 2) * 8) % 16;
          const id = Math.floor((x + (q % 2) * 8) / 16) + q * 7;
          if (j < 1 || i < 1) t.px(x, y, malta, 0.8);
          else t.px(x, y, matt, (0.8 + ((id * 37) % 11) / 32) * (j < 2 ? 1.12 : j > 5.3 ? 0.8 : 1) * (0.92 + f(x / 4, y / 4) * 0.16));
          if (alt(x - 1, y - 2) <= 0.6) t.per(x, y, 0.55);
          continue;
        }
        if (alt(x + 1, y + 2) > 0.6) k *= 1.14;
        t.px(x, y, c, k);
        if (y > 84) t.mesci(x, y, muffa, Math.max(0, Math.min(0.55, (y - 84) / 60 + (n(x / 8, y / 8) - 0.5) * 0.9)));
      } else t.px(x, y, c, k);
    }
  for (let i = 0; i < (rovinato ? 14 : 4); i++) t.crepa(r() * M, r() * M, r() * 6.3, 10 + r() * 16, r, rovinato ? 0.62 : 0.84);
  return t.fine();
}

/** Muratura del camino e dei forni: sassi squadrati a mano. */
export function muratura(): THREE.CanvasTexture {
  const t = conci('#827a72');
  t.userData.pietra = '#7a746e';
  return t;
}

/** Tappeto tessuto (w×h caselle): bordo doppio, greca, medaglioni a rombo e trama fitta. */
export function tappeto(color: string, w: number, h: number): THREE.CanvasTexture {
  const P = 28, W = Math.max(24, Math.round(w * P)), H = Math.max(16, Math.round(h * P));
  const t = new Tela(W, H);
  const c = rgb(color), b = new THREE.Color(color);
  const di = (q: THREE.Color): Rgb => rgb('#' + q.getHexString());
  const scuro = di(b.clone().multiplyScalar(0.5)), oro = di(b.clone().lerp(new THREE.Color('#f0d090'), 0.62)), chiaro = di(b.clone().lerp(new THREE.Color('#f4e4c4'), 0.82)), mezzo = di(b.clone().lerp(new THREE.Color('#1c2a44'), 0.35));
  const lato = Math.min(W, H), B = Math.max(5, Math.round(lato * 0.17));
  const lungoX = W >= H, L = lungoX ? W : H, C = lungoX ? H : W;
  const passo = Math.max(14, C - 2 * B), nMed = Math.max(1, Math.round((L - 2 * B) / (passo * 1.15)));
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const e = Math.min(x, y, W - 1 - x, H - 1 - y);
      let q = c, k = 1;
      if (e < 1) q = scuro;
      else if (e < 2) q = oro;
      else if (e < B - 2) {
        // greca: dentelli a scala che girano tutt'attorno
        const s = Math.min(x, W - 1 - x) < Math.min(y, H - 1 - y) ? y : x;
        const m = s % 8, dd = e - 2, alt = B - 4;
        q = mezzo;
        if (Math.abs(m - 4) + Math.abs(dd - alt / 2) * 1.6 < 2.6) q = oro;
        else if (m === 0) q = scuro;
      } else if (e < B - 1) q = oro;
      else if (e < B) q = scuro;
      else {
        const u = (lungoX ? x : y) - B, v = (lungoX ? y : x) - C / 2 + 0.5;
        const lu = (L - 2 * B) / nMed, m = (u % lu) - lu / 2 + 0.5;
        const d = Math.abs(m) / (lu * 0.46) + Math.abs(v) / (passo * 0.46);
        if (d < 0.18) q = chiaro;
        else if (d < 0.42) q = scuro;
        else if (d < 0.52) q = oro;
        else if (d < 0.86) q = (Math.floor(Math.abs(m)) + Math.floor(Math.abs(v))) % 6 === 0 ? oro : mezzo;
        else if (d < 0.97) q = chiaro;
        else if ((Math.floor(m) + 64) % 7 === 3 && (Math.floor(v) + 63) % 7 === 3) q = oro;
      }
      // la trama: nodi alternati, qualche filo più consumato
      k = (x + y) % 2 ? 0.93 : 1.03;
      if (y % 3 === 0) k *= 0.97;
      t.px(x, y, q, k);
    }
  const f = t.fine();
  f.wrapS = f.wrapT = THREE.ClampToEdgeWrapping;
  return f;
}

/** Coperta di pezze cucite: scampoli a righe, a quadri, a pois e in tinta, con le cuciture. */
export function trapunta(): THREE.CanvasTexture {
  const W = 64, H = 96, Q = 16;
  const t = new Tela(W, H), r = seeded(5);
  const cols = ['#a83a3a', '#d0ac58', '#3a6a9a', '#e4d8bc', '#6a8a3a', '#8a3a6a', '#4a7a78'].map(rgb);
  for (let y = 0; y < H / Q; y++)
    for (let x = 0; x < W / Q; x++) {
      const a = cols[Math.floor(r() * cols.length)], b = cols[Math.floor(r() * cols.length)], tipo = Math.floor(r() * 4);
      for (let j = 0; j < Q; j++)
        for (let i = 0; i < Q; i++) {
          let c = a;
          if (tipo === 1 && i % 5 < 2) c = b;
          if (tipo === 2 && (i % 6 < 3) !== (j % 6 < 3)) c = b;
          if (tipo === 3 && (i % 5 === 2 || i % 5 === 3) && (j % 5 === 2 || j % 5 === 3)) c = b;
          // ogni pezza è gonfia di piume: chiara in mezzo, scura verso la cucitura
          const e = Math.min(i, j, Q - 1 - i, Q - 1 - j);
          let k = 0.82 + Math.min(1, e / 5) * 0.24;
          if (e === 0) k = 0.55;
          else if (e === 1 && (i + j) % 3 === 0) (c = cols[3]), (k = 0.95);
          t.px(x * Q + i, y * Q + j, c, k * ((i + j) % 2 ? 0.98 : 1.02));
        }
    }
  return t.fine();
}
