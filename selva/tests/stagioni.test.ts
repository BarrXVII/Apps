import { afterEach, describe, expect, it } from 'vitest';
import { neve, stagione } from '../src/dati';
import { ISOLOTTO, LAGO, acqua, clima, fondale, inLago, quota } from '../src/terreno';
afterEach(() => { clima.gelo = false; });
describe('stagioni', () => {
  it('l’inverno arriva il settimo giorno, porta la neve e poi passa', () => { expect([1, 6, 7, 10, 11, 13, 14, 16, 17, 23].map(stagione)).toEqual(['autunno', 'autunno', 'inverno', 'inverno', 'primavera', 'primavera', 'estate', 'estate', 'autunno', 'inverno']); expect(neve(1, 12)).toBe(0); expect(neve(6, 23)).toBe(0); expect(neve(8, 12)).toBe(1); expect(neve(10, 3)).toBe(1); expect(neve(11, 20)).toBe(0); });
  it('col gelo si cammina sul lago ma sotto l’acqua c’è ancora', () => { const x = LAGO.x - 12, z = LAGO.z + 4; expect(acqua(x, z)?.dolce).toBe(true); expect(quota(x, z)).toBeLessThan(LAGO.y - 1.3); clima.gelo = true; expect(quota(x, z)).toBe(LAGO.y); expect(acqua(x, z)).toBeNull(); expect(inLago(x, z)).toBe(false); expect(fondale(x, z)!.f).toBeLessThan(LAGO.y - 1.3); });
  it('l’isolotto è asciutto e circondato dall’acqua', () => { const { x, z } = ISOLOTTO; expect(acqua(x, z)).toBeNull(); expect(quota(x, z)).toBeGreaterThan(LAGO.y + 1); let tutt = true; for (let i = 0; i < 24; i++) { let m = 0; for (let r = 8; r < 16; r++) { const w = fondale(x + Math.cos(i * 0.262) * r, z + Math.sin(i * 0.262) * r); if (w) m = Math.max(m, w.y - w.f); } if (m < 0.9) tutt = false; } expect(tutt).toBe(true); });
});
