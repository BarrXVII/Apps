// Un ciuffo di lame di ghiaccio: spunta bianco, luccica, avvampa e va in frantumi. Il gioco ne pianta tanti sul
// terreno. Ricetta di ice/ice-spikes (Patch, MIT; dal ghiaccio di Hugo Duprez, MIT).
import { Particles, Bits, P, B, Rng, fit, sparkle, clamp, ease, TAU, WHITE } from "../../core/index.js";
import { Panes, blade, splitPoly } from "../ice/_lib.js";
const FLASH = 0.62, SHATTER = 0.69;
export const meta = {
  name: "Ghiaccio", size: [92, 92], origin: [40, 78], duration: 1.45, loop: false,
  options: { palette: ["#151a3d", "#212f6b", "#2c58aa", "#3a8bd8", "#62c8f4", "#a6ecff", "#dcfbff", "#ffffff"], h: 46, lean: 0.26, seed: 1 },
};
export function create(o) {
  const C = fit(o.palette, 8), R = new Rng(o.seed), ground = () => 0;
  const ps = new Particles({ rng: R, ground, haze: C[5] }), bits = new Bits({ ground }), panes = new Panes({ ground });
  const H = o.h, W = clamp(H * 0.36, 6, 16);
  const blades = [
    { dx: W * 0.5, h: H * R.range(0.55, 0.7), w: W * 0.7, lean: H * (o.lean + 0.22), dim: 1, dl: 0.03, jag: 0.45 },
    { dx: -W * 0.55, h: H * R.range(0.45, 0.6), w: W * 0.65, lean: -H * R.range(0.12, 0.3), dim: 1, dl: 0.05, jag: -1 },
    { dx: 0, h: H, w: W, lean: H * o.lean, dim: 0, dl: 0, jag: R.range(0.35, 0.58) },
    { dx: -W * 0.3, h: H * 0.32, w: W * 0.5, lean: -H * 0.05, dim: 0, dl: 0.06, jag: -1 },
    { dx: W * 0.7, h: H * 0.26, w: W * 0.45, lean: H * 0.16, dim: 0, dl: 0.07, jag: -1 },
  ];
  let t = 0, su = false, rotto = false;
  const g = (b) => ease.outBack(clamp((t - b.dl) / 0.09), 2.2);
  const schegge = (n, y, v) => { for (let i = 0; i < n; i++) bits.add({ kind: B.SHARD, x: R.range(-5, 5), y: -R.range(1, y), vx: R.range(-v, v), vy: -R.range(60, 190), g: 0.8, drag: 0.6, bounce: 0.3, life: R.range(0.35, 0.7), a: R.range(0, TAU), va: R.range(-18, 18), s: R.range(1.2, 3), c: C[R.int(4, 7)] }); };
  return {
    update(dt) {
      t += dt;
      if (!su) { su = true; schegge(7, 3, 90); for (let i = 0; i < 3; i++) ps.spawn(P.VAPOUR, R.range(-6, 6), -1, R.range(-26, 26), -R.range(2, 10), R.range(0.3, 0.5), C[6], R.range(2, 3.4)); }
      if (!rotto && t >= SHATTER) {
        rotto = true;
        for (const b of blades) {
          const ax = b.lean, ay = -b.h, L = Math.hypot(ax, ay), nx = -ay / L, ny = ax / L, hw = b.w / 2, ang = Math.atan2(ay, ax) + Math.PI / 2;
          let parts = [[[b.dx - nx * hw, -ny * hw], [b.dx + ax, ay], [b.dx + nx * hw, ny * hw]]];
          if (b.h > 9) parts = parts.flatMap((q) => splitPoly(q, b.dx + ax * 0.4, ay * 0.4, ang));
          if (b.h > 22) parts = parts.flatMap((q) => (q.some(([, y]) => y < ay * 0.5) ? splitPoly(q, b.dx + ax * 0.72, ay * 0.72, ang) : [q]));
          for (const q of parts) {
            let mx = 0, my = 0;
            for (const [x, y] of q) (mx += x / q.length), (my += y / q.length);
            panes.add({ pts: q.map(([x, y]) => [x - mx, y - my]), x: mx, y: my, vx: R.range(-55, 55), vy: -R.range(30, 110), a: 0, va: R.range(-8, 8), f: R.range(-0.7, 0.7), vf: R.range(-6, 6), lit: b.dim ? 0.45 : 0.75, g: 0.9, drag: 0.6, bounce: 0.3, solid: true, ridge: Math.atan2(ay, ax), brittle: 9, crumble: 9, life: R.range(0.45, 0.72) });
          }
        }
        schegge(9, H * 0.8, 80);
        for (let i = 0; i < 3; i++) ps.spawn(P.FLAKE, R.range(-6, 6), -R.range(4, H), R.range(-30, 30), -R.range(20, 60), R.range(0.3, 0.6), WHITE, R.range(0.6, 1.5));
      }
      ps.update(dt); bits.update(dt); panes.update(dt);
    },
    draw(p) {
      if (t < SHATTER) {
        const bianco = t >= FLASH, gl = (t - 0.28) / 0.2;
        for (const b of blades) { const k = g(b); if (k > 0) blade(p, b.dx, 0, b.dx + b.lean * k, -b.h * k, b.w, C, { white: bianco || t - b.dl < 0.035, jag: b.jag, dim: b.dim, glint: gl >= 0 && gl <= 1 ? gl : -1 }); }
        const pop = clamp(1 - t / 0.16);
        p.glow(H * 0.1, -H * 0.4, H * 0.6 + 8, C[4], 0.12 + 0.4 * pop + (bianco ? 0.4 : 0));
        if (bianco) sparkle(p, H * o.lean, -H, 7, C[6], C[4], 0.4);
      }
      panes.draw(p, C); bits.draw(p); ps.draw(p);
    },
  };
}
