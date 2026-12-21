// Texture a pixel del mondo aperto, dipinte dal codice con luce e ombra "dentro" i pixel:
// ogni sasso, filo d'erba e tegola ha il lato chiaro in alto a sinistra e quello scuro in basso
// a destra, così le superfici sembrano in rilievo pur restando pixel art.
import { makeTex, valueNoise } from './pixel';

// ───────────────────────── texture degli oggetti ─────────────────────────
// Quasi grigie: il colore lo dà ogni istanza. Valore medio vicino a 1, così i colori restano quelli.

/** Fogliame: foglie di 3 pixel accavallate, ognuna col lato in luce e la sua ombra sotto. */
export function leafTex() {
  const N = 32;
  return makeTex(N, N, (px, rnd) => {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px(x, y, 0.62 + rnd() * 0.05);
    for (let i = 0; i < 150; i++) {
      const cx = Math.floor(rnd() * N);
      const cy = Math.floor(rnd() * N);
      const k = 0.78 + rnd() * 0.18;
      px(cx, cy, k, 0.03);
      px(cx + 1, cy, k, 0.02);
      px(cx, cy + 1, k * 0.9);
      px(cx + 1, cy + 1, k * 0.8);
      px(cx + 2, cy + 1, 0.64);
      px(cx + 1, cy + 2, 0.56);
      px(cx, cy + 2, 0.6);
    }
  }, 31);
}

/** Aghi di abete: strisce a lisca di pesce. */
export function needleTex() {
  const N = 32;
  return makeTex(N, N, (px, rnd) => {
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const ch = (x + Math.abs((y % 8) - 4)) % 4;
        px(x, y, (ch === 0 ? 1.08 : ch === 3 ? 0.62 : 0.85) + (rnd() - 0.5) * 0.08);
      }
  }, 37);
}

/** Corteccia: solchi verticali e nodi. */
export function barkTex() {
  const N = 16;
  return makeTex(N, N * 2, (px, rnd) => {
    const n = valueNoise(rnd, 4);
    for (let y = 0; y < N * 2; y++)
      for (let x = 0; x < N; x++) {
        const groove = Math.abs(Math.sin((x + n(x / 4, y / 8) * 3) * 1.4));
        px(x, y, groove < 0.25 ? 0.55 : groove > 0.9 ? 1.1 : 0.85 + (rnd() - 0.5) * 0.08, 0.04);
      }
    px(5, 9, 0.4);
    px(6, 9, 0.45);
    px(5, 10, 0.5);
  }, 41);
}

/** Roccia: macchie, venature e spigoli chiari. */
export function rockTex() {
  const N = 32;
  return makeTex(N, N, (px, rnd) => {
    const n = valueNoise(rnd, 8);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        let v = 0.78 + n(x / 4, y / 4) * 0.25 + (rnd() - 0.5) * 0.1;
        const vein = Math.abs(Math.sin((x * 0.7 + y * 0.4 + n(x / 3, y / 3) * 10) * 0.6));
        if (vein < 0.05) v *= 0.6;
        else if (vein < 0.1) v *= 1.15;
        if (rnd() < 0.03) v *= 1.3;
        px(x, y, v);
      }
  }, 43);
}
