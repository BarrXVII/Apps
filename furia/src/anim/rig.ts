import { DEG, clamp, type V } from '../core/util';
import type { Pose } from './poses';

/** Proporzioni di un personaggio, in pixel di mondo. */
export interface Build { leg: number; torso: number; arm: number; bulk: number; sho: number; head: number }

/** Articolazioni nello spazio del personaggio: x in avanti, y in giù, origine tra i piedi. */
export interface Joints {
  hip: V; waist: V; chest: V; neck: V; head: V; headA: number;
  shN: V; elN: V; haN: V; shF: V; elF: V; haF: V;
  hiN: V; knN: V; anN: V; hiF: V; knF: V; anF: V;
  ftN: number; ftF: number; back: boolean; wp: number;
  /** il busto mostra la schiena; la testa si vede da dietro */
  dorso: boolean; nuca: boolean;
}

function ik(a: V, b: V, l1: number, l2: number, side: number): [V, V] {
  let dx = b.x - a.x, dy = b.y - a.y;
  let d = Math.hypot(dx, dy) || 0.001;
  const m = clamp(d, Math.abs(l1 - l2) + 2, (l1 + l2) * 0.998);
  dx /= d; dy /= d; d = m;
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - k * k)) * side;
  return [{ x: a.x + dx * k - dy * h, y: a.y + dy * k + dx * h }, { x: a.x + dx * d, y: a.y + dy * d }];
}

const dirv = (deg: number): V => ({ x: Math.sin(deg * DEG), y: Math.cos(deg * DEG) });

export function solve(p: Pose, b: Build): Joints {
  const L = b.leg, hip = { x: p.hx * L, y: -p.hy * L };
  const c = Math.cos(p.yaw * DEG);
  const up = (deg: number): V => ({ x: Math.sin(deg * DEG), y: -Math.cos(deg * DEG) });
  const u1 = up(p.lean - p.bend * 0.6), u2 = up(p.lean + p.bend * 0.8);
  const waist = { x: hip.x + u1.x * b.torso * 0.42, y: hip.y + u1.y * b.torso * 0.42 };
  const chest = { x: waist.x + u2.x * b.torso * 0.58, y: waist.y + u2.y * b.torso * 0.58 };
  const ha = p.lean * 0.45 + p.bend * 0.5 + p.head, uh = up(ha);
  const neck = { x: chest.x + u2.x * 7 + uh.x * 3, y: chest.y + u2.y * 7 + uh.y * 3 };
  const head = { x: neck.x + uh.x * b.head * 0.95 + Math.cos(ha * DEG) * 3, y: neck.y + uh.y * b.head * 0.95 + Math.sin(ha * DEG) * 3 };
  // larghezza delle spalle: ruotando il busto si aprono o si chiudono
  const sg = Math.sin(p.yaw * DEG), fr = p.tw * c - sg * 0.9, w = b.sho * fr, px = -u2.y, py = u2.x;
  const drop = b.torso * 0.13;
  const sx = chest.x - u2.x * drop, sy = chest.y - u2.y * drop;
  const shN = { x: sx - px * w, y: sy - py * w + 2 }, shF = { x: sx + px * w, y: sy + py * w - 3 };
  const arm = (s: V, a: number, r: number): [V, V] => {
    const d = dirv(a), l = b.arm * clamp(r, 0.16, 1);
    return ik(s, { x: s.x + d.x * l, y: s.y + d.y * l }, b.arm * 0.48, b.arm * 0.52, 1);
  };
  const [elN, haN] = arm(shN, p.aN, p.rN), [elF, haF] = arm(shF, p.aF, p.rF);
  const hw = b.sho * 0.34 * fr;
  const hiN = { x: hip.x - hw, y: hip.y + 3 }, hiF = { x: hip.x + hw, y: hip.y };
  const [knN, anN] = ik(hiN, { x: p.nx * L, y: -p.ny * L - 7 }, L * 0.5, L * 0.5, -1);
  const [knF, anF] = ik(hiF, { x: p.fx * L, y: -p.fy * L - 7 }, L * 0.5, L * 0.5, -1);
  const j: Joints = {
    hip, waist, chest, neck, head, headA: ha * DEG, shN, elN, haN, shF, elF, haF, hiN, knN, anN, hiF, knF, anF,
    ftN: -p.tN * DEG, ftF: -p.tF * DEG, back: c < -0.1, wp: p.wp, dorso: fr < -0.62, nuca: sg > 0.62,
  };
  if (p.rot) {
    const s = Math.sin(p.rot * DEG), k = Math.cos(p.rot * DEG), o = { ...hip };
    for (const v of [waist, chest, neck, head, shN, elN, haN, shF, elF, haF, hiN, knN, anN, hiF, knF, anF]) {
      const x = v.x - o.x, y = v.y - o.y;
      v.x = o.x + x * k - y * s; v.y = o.y + x * s + y * k;
    }
    j.headA += p.rot * DEG; j.ftN += p.rot * DEG; j.ftF += p.rot * DEG; j.wp -= p.rot;
  }
  return j;
}

export const PTS = ['hip', 'waist', 'chest', 'neck', 'head', 'shN', 'elN', 'haN', 'shF', 'elF', 'haF', 'hiN', 'knN', 'anN', 'hiF', 'knF', 'anF'] as const;

/** Corpo inerte a punti e bastoni, per il KO. Lavora in coordinate di mondo. */
export class Ragdoll {
  p: Record<string, V & { px: number; py: number }> = {};
  links: [string, string, number, number][] = [];
  constructor(j: Joints, x: number, y: number, public dir: number, vx: number, vy: number, spin: number) {
    for (const k of PTS) {
      const wx = x + j[k].x * dir, wy = y + j[k].y, r = (wy - y) + 80;
      this.p[k] = { x: wx, y: wy, px: wx - vx + r * spin * dir, py: wy - vy + (wx - x) * spin * 0.4 };
    }
    const L = (a: string, b: string, s = 1) => {
      const A = this.p[a], B = this.p[b];
      this.links.push([a, b, Math.hypot(A.x - B.x, A.y - B.y), s]);
    };
    for (const [a, b] of ['hip waist', 'waist chest', 'chest neck', 'neck head', 'shN elN', 'elN haN', 'shF elF', 'elF haF', 'hiN knN', 'knN anN', 'hiF knF', 'knF anF', 'hip hiN', 'hip hiF', 'chest shN', 'chest shF', 'waist shN', 'waist shF', 'waist hiN', 'waist hiF'].map((s) => s.split(' '))) L(a, b);
    // rigidità della schiena e del collo
    L('hip', 'chest', 0.5); L('waist', 'neck', 0.5); L('chest', 'head', 0.6); L('hip', 'neck', 0.3);
  }
  step(floor: (x: number, y: number) => number, minX: number, maxX: number, g = 0.62) {
    for (const k in this.p) {
      const q = this.p[k], vx = (q.x - q.px) * 0.992, vy = (q.y - q.py) * 0.992;
      q.px = q.x; q.py = q.y; q.x += vx; q.y += vy + g;
    }
    // le ginocchia e i gomiti non si piegano al contrario
    const bend = (a: string, m: string, b: string, s: number) => {
      const A = this.p[a], M = this.p[m], B = this.p[b];
      const cr = ((M.x - A.x) * (B.y - A.y) - (M.y - A.y) * (B.x - A.x)) * this.dir * s;
      if (cr < 0) {
        const l = Math.hypot(B.x - A.x, B.y - A.y) || 1, f = clamp(cr / l, -6, 0) * 0.5 * this.dir * s;
        const nx = (B.y - A.y) / l, ny = -(B.x - A.x) / l;
        M.x -= nx * f; M.y -= ny * f;
      }
    };
    bend('hiN', 'knN', 'anN', 1); bend('hiF', 'knF', 'anF', 1); bend('shN', 'elN', 'haN', -1); bend('shF', 'elF', 'haF', -1);
    for (let i = 0; i < 6; i++) {
      for (const [a, b, l, s] of this.links) {
        const A = this.p[a], B = this.p[b], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 0.01;
        const f = ((d - l) / d) * 0.5 * s;
        A.x += dx * f; A.y += dy * f; B.x -= dx * f; B.y -= dy * f;
      }
      for (const k in this.p) {
        const q = this.p[k], r = k === 'head' ? 13 : k === 'hip' || k === 'chest' || k === 'waist' ? 13 : 6, fl = floor(q.x, q.py) - r;
        if (q.y > fl) { q.y = fl; q.px = q.x - (q.x - q.px) * 0.72; if (q.py < fl - 3 && i === 5) q.py = q.y + (q.y - q.py) * 0.25; }
        if (q.x < minX) q.x = minX;
        if (q.x > maxX) q.x = maxX;
      }
    }
  }
  joints(ox: number, oy: number): Joints {
    const o = { back: false, wp: 0, dorso: false, nuca: false } as unknown as Joints;
    for (const k of PTS) o[k] = { x: (this.p[k].x - ox) * this.dir, y: this.p[k].y - oy };
    o.headA = Math.atan2(o.head.x - o.neck.x, -(o.head.y - o.neck.y));
    const ft = (k: V, a: V) => Math.atan2(a.y - k.y, a.x - k.x) - Math.PI / 2;
    o.ftN = ft(o.knN, o.anN) * 0.9; o.ftF = ft(o.knF, o.anF) * 0.9;
    return o;
  }
  get speed() { let s = 0; for (const k in this.p) s += Math.hypot(this.p[k].x - this.p[k].px, this.p[k].y - this.p[k].py); return s / PTS.length; }
}
