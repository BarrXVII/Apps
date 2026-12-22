// Crepe viste dall'alto: si aprono di scatto dal centro, ardono e si raffreddano. Ricetta delle crepe di
// lightning-strike e smite (Patch, MIT; Hugo Duprez, MIT), senza lo schiacciamento di profilo.
import { fit, clamp, ease, bolt, Rng, smooth, WHITE, hex } from "../../core/index.js";
const SOOT = hex("#17121a");
export const meta = {
  name: "Crepe", size: [180, 180], origin: [90, 90], duration: 1.3, loop: false,
  options: { palette: ["#2a1b78", "#4630c0", "#5a62f0", "#58a6ff", "#9ed8ff", "#e4f6ff", "#ffffff"], rami: 8, seed: 3, r: 84 },
};
export function create(o) {
  const C = fit(o.palette, 7), R = new Rng(o.seed), tree = [];
  const ramo = (x, y, a, L, d0, w) => {
    const pts = bolt(R, x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, { jag: 0.26, depth: 4 });
    tree.push({ pts, d0, L, w });
    if (w > 0.4) for (const f of [0.35, 0.62]) if (R.chance(0.8)) { const q = pts[Math.floor(pts.length * f)]; ramo(q[0], q[1], a + R.sign() * R.range(0.4, 0.9), L * R.range(0.3, 0.5), d0 + L * f, w * 0.5); }
  };
  for (let i = 0; i < o.rami; i++) ramo(0, 0, (i / o.rami) * Math.PI * 2 + R.range(-0.25, 0.25), o.r * R.range(0.62, 1), 0, 1);
  let t = 0;
  return {
    update(dt) { t += dt; },
    draw(p) {
      const run = o.r * 1.3 * ease.outCubic(clamp(t / 0.22)), end = 1 - smooth(0.75, 1.25, t);
      for (const strato of [0, 1]) for (const b of tree)
        for (let i = 0; i < b.pts.length - 1; i++) {
          const d = b.d0 + (b.L * i) / b.pts.length;
          if (d > run) break;
          const q = d / o.r, T = clamp(1.05 - t / 0.75 - q * 0.45), [x0, y0] = b.pts[i], [x1, y1] = b.pts[i + 1], g = b.w * (1 - q) * 3.2;
          if (strato === 0) for (let k = 0; k <= g + 1; k++) p.line(x0, y0 + k - g / 2, x1, y1 + k - g / 2, SOOT, end * (1.1 - q * 0.3));
          else if (T > 0.04) {
            const c = d > run - 8 ? WHITE : C[Math.min(6, Math.floor(T * 7.5))];
            for (let k = 0; k <= g * 0.5; k++) p.line(x0, y0 + k - g / 4, x1, y1 + k - g / 4, c, Math.min(1, T * 4));
            if (i % 3 === 0) p.glow(x0, y0, 5, C[4], 0.4 * T);
          }
        }
    },
  };
}
