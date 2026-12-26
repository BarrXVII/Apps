import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import * as T from 'three';
import { Corpo, type Osso } from '../src/corpo';
import { dado } from '../src/missione';
import { Mondo } from '../src/mondo';
/** Uno scheletro minimo, senza modello: bastano le ossa della caduta. */
function omino() {
  const c = new Corpo(), pos: Record<string, [number, number, number]> = { hip: [0, 0.98, 0], spine_01: [0, 1.08, 0], spine_02: [0, 1.2, 0], spine_03: [0, 1.34, 0], neck: [0, 1.5, 0], head: [0, 1.6, 0] };
  for (const [l, s] of [['l', 1], ['r', -1]] as const) Object.assign(pos, { [`upperarm_${l}`]: [0.18 * s, 1.44, 0], [`lowerarm_${l}`]: [0.2 * s, 1.18, 0.04], [`hand_${l}`]: [0.2 * s, 1.0, 0.2], [`upperleg_${l}`]: [0.1 * s, 0.93, 0], [`lowerleg_${l}`]: [0.11 * s, 0.5, 0.03], [`foot_${l}`]: [0.12 * s, 0.09, 0] });
  const padre: Record<string, string> = { spine_01: 'hip', spine_02: 'spine_01', spine_03: 'spine_02', neck: 'spine_03', head: 'neck' }; for (const l of ['l', 'r']) Object.assign(padre, { [`upperarm_${l}`]: 'spine_03', [`lowerarm_${l}`]: `upperarm_${l}`, [`hand_${l}`]: `lowerarm_${l}`, [`upperleg_${l}`]: 'hip', [`lowerleg_${l}`]: `upperleg_${l}`, [`foot_${l}`]: `lowerleg_${l}` });
  for (const [n, p] of Object.entries(pos)) { const b = new T.Bone(); b.name = n; (c.ossa as Record<string, T.Bone>)[n] = b; const g = padre[n]; if (g) { const q = pos[g]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); (c.ossa as Record<string, T.Bone>)[g].add(b); } else { b.position.set(...p); c.radice.add(b); } } return c;
}
/** Angolo di un'articolazione, in gradi: 180 è dritta. */
const piega = (c: Corpo, a: number, b: number, d: number) => c.p[a].clone().sub(c.p[b]).angleTo(c.p[d].clone().sub(c.p[b])) * 57.3;
describe('caduta', () => {
  const vero = Math.random; beforeAll(() => { Math.random = dado(7); }); afterAll(() => { Math.random = vero; }); // sempre le stesse cadute
  const pav = () => new Mondo([]);
  for (const osso of ['spine_02', 'head', 'hip', 'upperleg_l'] as Osso[]) it(`colpito a ${osso}: cade, non rimbalza e si ferma`, () => {
    for (let k = 0; k < 90; k++) { const c = omino(), a = k * 0.37, d = new T.Vector3(Math.cos(a) * 1.5, 0.35, Math.sin(a) * 1.5); c.cade(d, osso, new T.Vector3(Math.sin(k) * 1.2, 0, 0)); let testaGiu = 0, piediSu = 0, t = 0, male = 0; for (; t < 9; t += 1 / 60) { c.fisica(1 / 60, pav()); if (c.p[4].y < 0.35) testaGiu ||= t; if (testaGiu && t > testaGiu + 0.25) piediSu = Math.max(piediSu, c.p[11].y, c.p[12].y); if (t > 1) male = Math.max(male, c.incastro); if (c.fermo > 1.2) break; }
      for (const q of c.p) expect(Number.isFinite(q.x + q.y + q.z)).toBe(true); expect(testaGiu).toBeGreaterThan(0.25); expect(testaGiu).toBeLessThan(2.2); expect(piediSu).toBeLessThan(1.1); expect(c.p[4].y).toBeLessThan(0.45); expect(t).toBeLessThan(9); expect(male).toBeLessThan(0.08); expect(c.incastro).toBeLessThan(0.02); expect(piega(c, 2, 5, 7)).toBeGreaterThan(20); expect(piega(c, 3, 6, 8)).toBeGreaterThan(20); expect(piega(c, 0, 9, 11)).toBeGreaterThan(25); expect(piega(c, 1, 10, 12)).toBeGreaterThan(25); expect(Math.hypot(c.p[0].x, c.p[0].z)).toBeLessThan(2.3); }
  });
});
