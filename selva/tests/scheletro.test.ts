import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { due, orienta, presa } from '../src/scheletro';
const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
describe('scheletro', () => {
  it('le ossa non si allungano mai e la punta arriva dove può', () => {
    for (let i = 0; i < 300; i++) { const a = v(0, 1.4, 0), b = v(Math.sin(i) * 0.9, 1.4 + Math.cos(i * 1.7) * 0.9, Math.sin(i * 2.3) * 0.9), r = due(a, b, 0.3, 0.27, v(0.3, -0.3, 1)); expect(r.m.distanceTo(a)).toBeCloseTo(0.3, 4); expect(r.f.distanceTo(r.m)).toBeCloseTo(0.27, 4); const d = a.distanceTo(b); if (d < 0.56 && d > 0.06) expect(r.f.distanceTo(b)).toBeLessThan(1e-4); }
  });
  it('il polso non si stacca né si torce: la mano guarda sempre verso il gomito', () => {
    for (let i = 0; i < 300; i++) { const q = new T.Quaternion(), h = v(Math.sin(i), Math.cos(i * 1.3), Math.sin(i * 0.7)).normalize(), w = v(Math.cos(i * 2.1), -0.4, 0.8).normalize(); presa(q, h, w); expect(v(0, 0, 1).applyQuaternion(q).dot(w)).toBeGreaterThan(-0.01); expect(Math.abs(q.length() - 1)).toBeLessThan(1e-4); }
    const q = orienta(new T.Quaternion(), v(0, 0, -1), v(0, 1, 0)); expect(v(0, -1, 0).applyQuaternion(q).z).toBeCloseTo(-1, 4);
  });
});
