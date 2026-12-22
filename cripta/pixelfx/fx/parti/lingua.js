// Una lingua di fuoco sola: nasce, divampa, si consuma. Il gioco ne dispone tante sul terreno (anelli, scie, muri).
// Ricetta di fire/_lib.js (Hugo Duprez, MIT) e di fire-ring (Patch, MIT).
import { fit, clamp, ease, noise, PAL } from "../../core/index.js";
import { hotFirst, flameTongue, BACK_LAYERS } from "../fire/_lib.js";
const BRACE = [[1, 1, 7], [0.7, 0.8, 6], [0.4, 0.55, 5]];
const VIVE = [[1, 1, 6], [0.78, 0.88, 4], [0.56, 0.68, 3], [0.36, 0.46, 1], [0.16, 0.22, 0]];
export const meta = {
  name: "Lingua", size: [30, 44], origin: [15, 40], duration: 1, loop: false,
  options: { palette: ["#4a1712", "#8a1f17", "#c9281f", "#f2561d", "#ff8a2a", "#ffc23d", "#ffe26b", "#fff3a6", "#ffffff"], h: 24, w: 4.2, seed: 1 },
};
export function draw(p, t, o) {
  if (t >= 0.98) return;
  const H = hotFirst(fit(o.palette, 9)), n = o.seed * 971;
  const N = (rate, s = 0, off = 0) => noise(t * rate * 1.6 + off, s);
  const rise = ease.outBack(clamp(t / 0.09), 2), fade = 1 - Math.pow(Math.max(0, (t - 0.12) / 0.88), 1.25);
  const h = o.h * rise * fade * (0.8 + 0.3 * noise(t * 6, n)), L = t < 0.4 ? VIVE : t < 0.7 ? BACK_LAYERS : BRACE;
  const side = o.w * 0.9;
  for (const [dx, k] of [[-side, 0.55], [side, 0.62], [0, 1]]) flameTongue(p, dx * (0.6 + 0.4 * fade), 0, h * k, o.w * k * (0.6 + 0.4 * fade), N(2.4, n + dx) * 3, N, n + Math.round(dx * 7), H, L, 0.6, 1.4);
  p.glow(0, -h * 0.35, 8 + h * 0.4, H[4], 0.4 * fade);
}
