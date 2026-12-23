// Una pozza vista dall'alto: bordo irregolare, liquido pieno (mai trasparente), bolle che gonfiano e scoppiano, riflessi che
// girano piano. Pezzo di Cripta, con gli strumenti di pixelfx (Copyright (c) 2026 Patch, Copyright (c) 2026 Hugo Duprez, MIT).
import { fit, cycle, TAU, WHITE } from "../../core/index.js";
export const meta = {
  name: "Pozza", size: [72, 72], origin: [36, 36], duration: 2, loop: true,
  options: { palette: ["#0d1a0c", "#173a14", "#265e18", "#3f8a1e", "#6cb82a", "#a8e04a", "#e0ff8a"], seed: 3 },
};
export function draw(p, t, o) {
  const C = fit(o.palette, 7), ph = (t / 2) * TAU, R = 30;
  const bordo = (a) => R * (0.8 + 0.08 * Math.sin(a * 2 + 0.4) + 0.075 * Math.sin(a * 3 + 2) + 0.05 * Math.sin(a * 7 + 1 + 0.4 * Math.sin(ph)));
  p.shade(-35, -35, 35, 35, (x, y, out) => {
    const d = Math.hypot(x, y), b = bordo(Math.atan2(y, x));
    if (d > b) return;
    const k = b - d;
    if (k < 1.6) { out.c = C[0]; return; }
    if (k < 3.4) { out.c = y > 0 ? C[5] : C[3]; return; }
    const w = Math.sin(x * 0.27 + 2 * Math.sin(y * 0.19 + ph)) + Math.sin(y * 0.33 - x * 0.12 - ph);
    out.c = w > 1.45 ? C[4] : w > 0.6 ? C[3] : w > -0.7 ? C[2] : C[1];
  });
  cycle(t, 2, 9, o.seed, (g) => g.range(0.5, 0.9), (age, life, r) => {
    const a = r.range(0, TAU), q = Math.sqrt(r.next()) * 20, x = Math.round(Math.cos(a) * q), y = Math.round(Math.sin(a) * q), u = age / life;
    if (u < 0.75) {
      const s = 1 + (u / 0.75) * r.range(1.5, 4);
      p.shade(x - 6, y - 6, x + 6, y + 6, (X, Y, out) => { const d = Math.hypot(X - x, Y - y); if (d < s) out.c = d > s - 1.2 ? C[1] : X < x && Y < y ? C[6] : C[4]; });
    } else for (let i = 0; i < 6; i++) { const g = (i / 6) * TAU, d = 3 + (u - 0.75) * 22; p.dot(Math.round(x + Math.cos(g) * d), Math.round(y + Math.sin(g) * d), i % 2 ? C[6] : WHITE, 1); }
  });
}
