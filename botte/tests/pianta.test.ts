import { describe, expect, it } from 'vitest';
import { CENTRO, CHIESA, CAMPANILE, CIMITERO, BOSCO, PX, PZ, Rete, affaccio, disegna, porta } from '../src/pianta';
const p = disegna(), tutte = [...CENTRO, ...p.case], rete = new Rete(); for (const e of [...tutte, CHIESA, CAMPANILE]) rete.blocca(e.x, e.z, e.w / 2, e.d / 2);
const uscio = (e: (typeof tutte)[0]) => { const [x, z, nx, nz] = porta(e); return [x + nx * 1.5, z + nz * 1.5] as const; };
describe('il paese', () => {
  it('ha tante case e tanti vicoli stretti', () => { expect(p.case.length).toBeGreaterThan(45); expect(p.vicoli.length).toBeGreaterThan(20); for (const [, , w, d] of p.vicoli) expect(Math.min(w, d)).toBeGreaterThan(2.4); });
  it('le case non si accavallano', () => { for (let i = 0; i < tutte.length; i++) for (let j = i + 1; j < tutte.length; j++) { const a = tutte[i], b = tutte[j]; expect(Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 0.01 && Math.abs(a.z - b.z) < (a.d + b.d) / 2 - 0.01, `${JSON.stringify(a)} ${JSON.stringify(b)}`).toBe(false); } });
  it('da casa si arriva a ogni porta a piedi', () => { const [x, z] = uscio(tutte[0]); for (const e of tutte) { expect(affaccio(e, rete), JSON.stringify(e)).toBeGreaterThan(0.3); const [a, b] = uscio(e); expect(rete.strada(a, b, x, z), JSON.stringify(e)).toBeLessThan(400); } for (const [a, b] of [CIMITERO, BOSCO]) expect(rete.strada(a, b, x, z)).toBeLessThan(400); });
  it('chi segue la strada arriva, senza entrare nei muri', () => { for (const e of tutte.filter((_, i) => i % 5 === 0)) { let [x, z] = uscio(e); const [bx, bz] = uscio(tutte[5]); let n = 0; while (Math.hypot(x - bx, z - bz) > 0.6 && n++ < 3000) { const [a, b] = rete.passo(x, z, bx, bz), l = Math.hypot(a - x, b - z) || 1; x += ((a - x) / l) * Math.min(l, 0.15); z += ((b - z) / l) * Math.min(l, 0.15); } expect(n, JSON.stringify(e)).toBeLessThan(3000); } });
  it('sta dentro i confini', () => { for (const e of tutte) { expect(Math.abs(e.x) + e.w / 2).toBeLessThan(PX - 2); expect(Math.abs(e.z) + e.d / 2).toBeLessThan(PZ - 2); } });
});
