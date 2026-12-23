import type { V } from '../core/util';
/** Catena di punti: sciarpe, capelli, falde, mantelli. Vive in coordinate di mondo. */
export class Chain {
  p: { x: number; y: number; ox: number; oy: number }[] = [];
  private live = false;
  constructor(public n: number, public len: number, public grav = 0.35, public drag = 0.9, public stiff = 0) {
    for (let i = 0; i < n; i++) this.p.push({ x: 0, y: 0, ox: 0, oy: 0 });
  }
  /** a: attacco nel mondo; rest: direzione in cui tende a stare */
  step(a: V, rest: V, wind: number, floor: number) {
    const p = this.p;
    if (!this.live || Math.hypot(p[0].x - a.x, p[0].y - a.y) > 160) {
      p.forEach((q, i) => { q.x = q.ox = a.x + rest.x * i * this.len; q.y = q.oy = a.y + rest.y * i * this.len; });
      this.live = true;
    }
    p[0].x = a.x; p[0].y = a.y;
    for (let i = 1; i < p.length; i++) {
      const q = p[i], v = Math.hypot(q.x - q.ox, q.y - q.oy), f = this.drag * (v > 9 ? 9 / v : 1), vx = (q.x - q.ox) * f, vy = (q.y - q.oy) * f; // uno scatto della posa non deve frustare la stoffa
      q.ox = q.x; q.oy = q.y;
      const k = i / p.length;
      q.x += vx + wind * k + rest.x * this.stiff; q.y += vy + this.grav + rest.y * this.stiff;
    }
    for (let it = 0; it < 3; it++) for (let i = 1; i < p.length; i++) {
      const A = p[i - 1], B = p[i], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 0.01, f = (d - this.len) / d;
      if (i === 1) { B.x -= dx * f; B.y -= dy * f; } else { A.x += dx * f * 0.4; A.y += dy * f * 0.4; B.x -= dx * f * 0.6; B.y -= dy * f * 0.6; }
      if (B.y > floor) B.y = floor;
    }
  }
  reset() { this.live = false; }
}
