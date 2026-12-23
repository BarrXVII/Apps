// Una nota musicale che schizza fuori, dondola salendo e si spegne in scintille. Pezzo di Cripta, con gli strumenti
// di pixelfx (Copyright (c) 2026 Patch, Copyright (c) 2026 Hugo Duprez, MIT).
import { fit, clamp, ease, WHITE } from "../../core/index.js";
export const meta = {
  name: "Nota", size: [44, 84], origin: [22, 78], duration: 1.15, loop: false,
  options: { palette: ["#3a2408", "#7a4c0e", "#c4861a", "#f0b83a", "#ffe07a", "#fff6cc", "#ffffff"], tipo: 0, seed: 1 },
};
const FORME = [
  ["......#...", "......##..", "......###.", "......#.##", "......#..#", "......#..#", "......#...", "......#...", "..#####...", ".######...", "#######...", ".#####....", "..###....."],
  ["....#########", "....#########", "....#.......#", "....#.......#", "....#.......#", "....#.......#", "....#.......#", "..###.....###", ".####....####", "#####...#####", ".###.....###."],
];
export function draw(p, t, o) {
  const C = fit(o.palette, 7), F = FORME[o.tipo], D = meta.duration, u = t / D, s = o.tipo ? -1 : 1;
  const h = F.length, w = F[0].length, y = -10 - 46 * ease.outCubic(clamp(t / 0.9)), x = s * (4 * Math.sin(t * 5.5 + o.seed) + 7 * u);
  const esce = clamp(t / 0.1), via = clamp((u - 0.72) / 0.28), piega = Math.sin(t * 9 + o.seed) * 0.22 * (1 - u);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (F[j][i] !== "#") continue;
    // si apre dal basso, se ne va a grani
    if (h - j > esce * h + 1) continue;
    const g = ((i * 7 + j * 13 + i * j * 5) % 17) / 17;
    if (g < via) continue;
    const px = Math.round(x + (i - w / 2) + piega * (h - j) * 0.5), py = Math.round(y + j - h), lit = i + j < (w + h) * 0.36;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = F[j + b]?.[i + a]; if (c !== "#") p.dot(px + a, py + b, C[0], 1); }
    p.dot(px, py, t < 0.07 ? WHITE : lit ? C[5] : (h - j) < 4 ? C[3] : C[4], 1);
  }
  if (t < 0.12) p.glow(x, y - h / 2, 14, C[4], 0.7 * (1 - t / 0.12));
  // scintille: poche, a croce, dietro la nota
  for (let k = 0; k < 4; k++) {
    const a = t - 0.12 - k * 0.2; if (a < 0 || a > 0.3) continue;
    const q = Math.round(x + Math.sin(k * 3.1 + o.seed) * 9), r = Math.round(y + 3 + a * 26 + (k % 2) * 4), l = a < 0.15 ? 2 : 1;
    for (let e = -l; e <= l; e++) { p.dot(q + e, r, e ? C[4] : WHITE, 1); p.dot(q, r + e, e ? C[4] : WHITE, 1); }
  }
}
