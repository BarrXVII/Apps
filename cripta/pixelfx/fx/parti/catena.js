// Una catena che esce di scatto dal terreno, si tende di lato in alto, trema e ricade maglia per maglia. Pezzo di Cripta, con
// gli strumenti di pixelfx (Copyright (c) 2026 Patch, Copyright (c) 2026 Hugo Duprez, MIT). Va dall'ancora verso destra.
import { fit, clamp, ease, WHITE } from "../../core/index.js";
export const meta = {
  name: "Catena", size: [84, 60], origin: [8, 52], duration: 1.5, loop: false,
  options: { palette: ["#2a1c08", "#6a470e", "#b07a18", "#e8b030", "#ffe07a", "#fff6cc", "#ffffff"], seed: 1 },
};
export function draw(p, t, o) {
  const C = fit(o.palette, 7), L = 66, H = 26, n = 13;
  const esce = ease.outCubic(clamp(t / 0.16)), tesa = clamp((t - 0.12) / 0.08), cade = clamp((t - 1.0) / 0.32);
  const trema = t > 0.16 && t < 1 ? Math.sin(t * 60) * 1.4 * (t < 0.4 ? 1 : 0.45) : 0;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1); if (u > esce) break;
    const via = clamp((t - 1.12 - u * 0.2) / 0.16); if (via >= 1) continue;
    const pancia = (1 - tesa) * 12 * Math.sin(Math.PI * u) + trema * Math.sin(Math.PI * u);
    const x = u * L, y = Math.min(0, -(H * u + 2) - pancia + ease.inQuad(cade) * 34 * u), pi = i % 2, chiaro = t < 0.2 && u > esce - 0.2;
    // maglie alternate: di faccia (anello) e di taglio (barretta)
    const v = (a, b, c) => p.dot(Math.round(x + a), Math.round(y + b), chiaro ? WHITE : c, 1 - via);
    if (pi) { for (let a = -3; a <= 3; a++) { v(a, -1, C[0]); v(a, 2, C[0]); v(a, 0, a < 0 ? C[5] : C[4]); v(a, 1, C[2]); } }
    else {
      for (let a = -3; a <= 3; a++) { v(a, -4, C[0]); v(a, 4, C[0]); }
      for (let a = -2; a <= 2; a++) { v(a, -3, C[5]); v(a, 3, C[2]); v(a, -2, C[3]); v(a, 2, C[1]); }
      for (let b = -2; b <= 2; b++) { v(-4, b, C[0]); v(4, b, C[0]); v(-3, b, C[4]); v(3, b, C[2]); v(-2, b, C[3]); v(2, b, C[1]); }
    }
  }
  // zolle e scintille dal buco
  for (let k = 0; k < 7; k++) { const a = t - k * 0.01; if (a < 0 || a > 0.45) continue; const dx = (k - 3) * 22 * a, y = -(60 + k * 9) * a + 210 * a * a; if (y < 1) p.dot(Math.round(dx), Math.round(y), k % 3 ? C[1] : C[4], 1), p.dot(Math.round(dx) + 1, Math.round(y), C[0], 1); }
  if (t > 0.13 && t < 0.24) p.glow(L * esce, -H, 12, C[4], 0.8);
}
