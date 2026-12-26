import { describe, expect, it } from 'vitest';
import { DECORI, GENERI, forma } from '../src/decoro';
import { LUOGHI, LAGO, acqua } from '../src/terreno';
describe('decori', () => {
  it('riempiono l’isola con ogni genere di cosa, senza invadere i luoghi', () => { const n: Record<string, number> = {}; for (const d of DECORI) n[d.t] = (n[d.t] ?? 0) + 1; console.log(DECORI.length, JSON.stringify(n)); expect(DECORI.length).toBeGreaterThan(3000); for (const k of Object.keys(GENERI)) expect(n[k], k).toBeGreaterThan(2); for (const d of DECORI) for (const l of LUOGHI) expect(Math.hypot(d.x - l.x, d.z - l.z)).toBeGreaterThan(l.r); });
  it('le ninfee galleggiano, le cose che fermano stanno all’asciutto', () => { for (const d of DECORI) { if (d.t === 'ninfee') expect(d.y).toBe(LAGO.y); if (GENERI[d.t].r) expect(acqua(d.x, d.z)).toBeNull(); } });
  it('ogni forma è leggera e intera', () => { for (const k of Object.keys(GENERI)) { const p = forma(k).geo().attributes.position; expect(p.count / 3, k).toBeLessThan(1900); for (const v of p.array as Float32Array) expect(Number.isFinite(v), k).toBe(true); } });
});
