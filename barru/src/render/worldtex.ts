// Texture a pixel del mondo aperto, dipinte dal codice con luce e ombra "dentro" i pixel:
// ogni sasso, filo d'erba e tegola ha il lato chiaro in alto a sinistra e quello scuro in basso
// a destra, così le superfici sembrano in rilievo pur restando pixel art.
import { makeTex, valueNoise } from './pixel';

// ───────────────────────── texture degli oggetti ─────────────────────────
// Quasi grigie: il colore lo dà ogni istanza. Valore medio vicino a 1, così i colori restano quelli.

/** Fogliame: foglioline a mandorla accavallate, ognuna con la nervatura, il lato in luce e la sua ombra. */
export function leafTex() {
  const N = 96;
  return makeTex(N, N, (px, rnd) => {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px(x, y, 0.56 + rnd() * 0.05);
    for (let i = 0; i < 620; i++) {
      const cx = rnd() * N, cy = (i / 620) * N + rnd() * 9, a = rnd() * 6.28, l = 3 + rnd() * 1.8, w = l * 0.52, k = 0.74 + rnd() * 0.2;
      const c = Math.cos(a), s = Math.sin(a);
      for (let y = -5; y <= 5; y++)
        for (let x = -5; x <= 5; x++) {
          const u = (x * c + y * s) / l, v = (-x * s + y * c) / w;
          const e = Math.abs(v) + u * u;
          if (e <= 1) px(Math.floor(cx + x), Math.floor(cy + y), k * (Math.abs(v) < 0.22 ? 0.9 : v * c + u * s < 0 ? 1.12 : 0.92), 0.02);
          else if (e <= 1.7 && y > 0) px(Math.floor(cx + x), Math.floor(cy + y), 0.5 + rnd() * 0.05);
        }
    }
  }, 31);
}

/** Aghi di abete: rametti a lisca di pesce, fitti e irregolari. */
export function needleTex() {
  const N = 96;
  return makeTex(N, N, (px, rnd) => {
    const n = valueNoise(rnd, 12);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const xx = x + (n(x / 8, y / 8) - 0.5) * 3;
        const r = ((xx % 12) + 12) % 12, ch = (((y * 1 + Math.abs(r - 6) * 1.1) % 4) + 4) % 4;
        const v = Math.abs(r - 6) < 0.6 ? 0.52 : ch < 1 ? 1.06 : ch < 2 ? 0.86 : ch < 3 ? 0.7 : 0.56;
        px(x, y, v * (0.9 + n(x / 8 + 5, y / 8) * 0.2) + (rnd() - 0.5) * 0.06);
      }
  }, 37);
}

/** Corteccia: solchi verticali che si uniscono, scaglie e nodi. */
export function barkTex() {
  const W = 32, H = 64;
  return makeTex(W, H, (px, rnd) => {
    const n = valueNoise(rnd, 8), f = valueNoise(rnd, 16);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const g = Math.abs(Math.sin((x + n(x / 4, y / 8) * 6) * 0.78));
        const taglio = f(x / 2, y / 4) > 0.74 ? 0.82 : 1;
        px(x, y, (g < 0.2 ? 0.52 : g < 0.34 ? 0.7 : g > 0.93 ? 1.08 : 0.86 + (rnd() - 0.5) * 0.08) * taglio, 0.04);
      }
    for (const [a, b] of [[10, 18], [23, 47]]) for (let j = -3; j <= 3; j++) for (let i = -2; i <= 2; i++) {
      const e = (i / 2.3) ** 2 + (j / 3.3) ** 2;
      if (e <= 1) px(a + i, b + j, e < 0.3 ? 0.36 : e < 0.6 ? 0.52 : 0.98, 0.05);
    }
  }, 41);
}

/** Roccia: piani di luce diversa, grana fine, crepe sottili e qualche buttero. */
export function rockTex() {
  const N = 96;
  return makeTex(N, N, (px, rnd) => {
    const n = valueNoise(rnd, 6), m = valueNoise(rnd, 12), f = valueNoise(rnd, 24);
    const v = new Float32Array(N * N);
    const per = (x: number, y: number, k: number) => (v[(((Math.floor(y) % N) + N) % N) * N + (((Math.floor(x) % N) + N) % N)] *= k);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) v[y * N + x] = 0.8 + Math.round((n(x / 16, y / 16) * 0.6 + m(x / 8, y / 8) * 0.4) * 6) * 0.036 + (f(x / 4, y / 4) - 0.5) * 0.13 + (rnd() - 0.5) * 0.04;
    for (let i = 0; i < 60; i++) {
      const x = rnd() * N, y = rnd() * N;
      per(x, y, 0.76);
      if (rnd() < 0.4) per(x + 1, y, 0.8);
      per(x, y + 1, 1.12);
    }
    for (let i = 0; i < 7; i++) {
      let x = rnd() * N, y = rnd() * N, a = rnd() * 6.3;
      for (let q = 8 + rnd() * 22; q > 0; q--) {
        per(x, y, 0.62);
        per(x, y + 1, 1.12);
        a += (rnd() - 0.5) * 1;
        x += Math.cos(a);
        y += Math.sin(a);
      }
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px(x, y, v[y * N + x]);
  }, 43);
}
