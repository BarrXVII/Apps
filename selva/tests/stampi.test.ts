import { expect, it } from 'vitest';
import { Base, MINIMO, chiave } from '../src/base';
import { DISEGNI } from '../src/stampi';
for (const [k, d] of Object.entries(DISEGNI)) it(`si può costruire: ${k}`, () => {
  const b = new Base(0, 0, 0, 0); let r = [...d.v]; const C = new Set(d.v.map((v) => chiave({ t: v[0], i: v[1], j: v[2], l: v[3], d: v[4] }))); expect(C.size).toBe(d.v.length);
  for (let n = 0; n < 40 && r.length; n++) r = r.filter((v) => !b.metti(v[0], v[1], v[2], v[3], v[4], v[5], v[6], v[7]));
  expect(r.map((v) => v.slice(0, 5).join())).toEqual([]); expect(b.pezzi.size).toBe(d.v.length); for (const p of b.pezzi.values()) expect(p.s).toBeGreaterThanOrEqual(MINIMO);
  const c = Base.da(JSON.parse(JSON.stringify(b.json()))); expect(c.pezzi.size).toBe(b.pezzi.size); expect([...c.pezzi.values()].map((p) => p.fin ?? 0)).toEqual([...b.pezzi.values()].map((p) => p.fin ?? 0));
  for (const a of d.a) { const i = Math.floor(a[1] / 3), j = Math.floor(a[3] / 3), l = Math.round(a[2] / 3); if (a[0] !== 'fosso') expect(b.pezzi.has(`p${i},${j},${l}`), a[0]).toBe(true); }
});
it('ponte levatoio abbassato: si cammina fuori, alzato blocca', () => { const b = new Base(0, 0, 0, 0); b.metti('fondamenta', 0, 0, 0); const p = b.metti('levatoio', 0, 0, 0, 0, 0)!; expect(b.suolo(1.5, -2, 0.3)).toBeLessThan(-100); p.aperta = true; expect(b.suolo(1.5, -2, 0.3)).toBeGreaterThan(-0.4); const q = { x: 1.5, z: 0 }; expect(b.urta(q, 0, 1.7, 0.3)).toBeNull(); p.aperta = false; expect(b.urta(q, 0, 1.7, 0.3)).toBe(p); });
it('muro curvo: ferma chi lo attraversa e lascia libero il centro', () => { const b = new Base(0, 0, 0, 0); b.metti('fondamenta', 0, 0, 0); const p = b.metti('curvo', 0, 0, 0, 0, 0)!; expect(b.urta({ x: 2.1, z: 2.1 }, 0, 1.7, 0.3)).toBe(p); expect(b.urta({ x: 1, z: 1 }, 0, 1.7, 0.3)).toBeNull(); });
