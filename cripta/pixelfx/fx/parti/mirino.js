// Il segno a terra che chiama il fulmine, visto dall'alto: tratti che girano, tacche, cuore che si scalda, poi il
// lampo lo brucia. Dal sigillo di lightning/lightning-strike (Patch, MIT).
import { fit, clamp, smooth, TAU, WHITE } from "../../core/index.js";
export const meta = {
  name: "Mirino", size: [84, 84], origin: [42, 42], duration: 1.1, loop: false,
  options: { palette: ["#120a33", "#2a1b78", "#4630c0", "#5a62f0", "#58a6ff", "#9ed8ff", "#e4f6ff", "#ffffff"], colpo: 0.7, seed: 1 },
};
export function draw(p, t, o) {
  const C = fit(o.palette, 8), RX = 32, S = o.colpo, k = clamp(t / S) ** 1.5, spin = t * 1.6, b = t - S;
  const a0 = b < 0.05 ? 1 : 1 - (b - 0.05) / 0.3, hot = b >= 0 && b < 0.07, rev = clamp(t / 0.2) * TAU;
  if (a0 <= 0) return;
  const m = (c) => (hot ? WHITE : c);
  const arco = (r, da, a, c, w = 1) => { for (let q = da; q < a; q += 0.6 / r) for (let j = 0; j < w; j++) p.dot(Math.cos(q) * (r - j), Math.sin(q) * (r - j), c, a0); };
  for (let i = 0; i < 12; i++) { const q = (i / 12) * TAU; if (q <= rev) arco(RX, q + spin, q + spin + 0.32, m(k > 0.7 ? C[6] : C[4]), 2); }
  for (let j = 0; j < 4; j++) { const q = -spin * 0.6 + (j * TAU) / 4, c = Math.cos(q), s = Math.sin(q); p.beam(c * (RX - 9), s * (RX - 9), c * (RX + 6), s * (RX + 6), 2, m(C[6]), a0); }
  for (let j = 0; j < 3; j++) { const q = spin * 1.4 + (j * TAU) / 3; arco(16, q, q + 1.3, m(C[5]), 2); const x = Math.cos(q) * 16, y = Math.sin(q) * 16; p.line(0, 0, x, y, m(C[3]), a0); }
  if (b < 0) { const r = 3 + 3 * k; p.circle(0, 0, r, C[5]); p.circle(0, 0, r * 0.6, WHITE); p.glow(0, 0, 14 + 14 * k, C[5], 0.25 + 0.5 * k); }
}
