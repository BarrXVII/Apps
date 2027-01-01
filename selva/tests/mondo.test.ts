import { describe, expect, it } from 'vitest';
import { mattina, CIBO_MAX, POSTI } from '../src/allevamento';
import { evento, verso } from '../src/eventi';
import { etti, pesa } from '../src/trofei';
import { abito, COLORI, PARTI_A, PERSONE, scelta } from '../src/aspetto';
import { FOGLI } from '../src/storia';
import { ARREDI, ATTREZZI, COSE, DOTI, RICETTE, type Cosa } from '../src/dati';
import { icona } from '../src/icone';
import { formaArredo } from '../src/cantiere';
describe('allevamento', () => {
  it('chi mangia produce, chi resta a digiuno no', () => { const a = { t: 'pollaio' as const, tronchi: 2, acqua: 2, cose: {} as Partial<Record<Cosa, number>> }; mattina(a, 3); expect(a.acqua).toBe(1); expect(a.cose.uovo).toBeGreaterThan(0); const u = a.cose.uovo; mattina(a, 4); mattina(a, 5); mattina(a, 6); expect(a.acqua).toBe(0); expect(a.cose.uovo).toBe(u! * 2); });
  it('non si riempie all’infinito', () => { const a = { t: 'ovile' as const, tronchi: POSTI, acqua: CIBO_MAX, cose: {} as Partial<Record<Cosa, number>> }; for (let g = 1; g < 60; g++) { a.acqua = CIBO_MAX; mattina(a, g); } expect(a.tronchi).toBe(POSTI); for (const c of Object.keys(a.cose) as Cosa[]) expect(a.cose[c]!).toBeLessThanOrEqual(12); });
});
describe('eventi', () => {
  it('tre ogni cinque giorni, sempre gli stessi per tutti e due', () => { expect(evento(1)).toBeNull(); for (let b = 0; b < 8; b++) { const l = [0, 1, 2, 3, 4].map((i) => evento(2 + b * 5 + i)); expect(l.filter(Boolean).length).toBe(3); expect(new Set(l.filter(Boolean).map((e) => e!.t)).size).toBe(3); expect(l).toEqual([0, 1, 2, 3, 4].map((i) => evento(2 + b * 5 + i))); } });
  it('le direzioni tornano', () => { expect(verso(0, -1)).toBe('a nord'); expect(verso(1, 0)).toBe('a est'); expect(verso(0, 1)).toBe('a sud'); expect(verso(-1, 0)).toBe('a ovest'); });
});
describe('trofei e aspetto', () => {
  it('i pesci grandi pesano di più', () => { expect(pesa(3, 0)).toBeGreaterThan(pesa(2, 1)); expect(pesa(2, 0)).toBeGreaterThan(pesa(1, 1)); expect(etti(37)).toBe('3,7 kg'); });
  it('accetta solo aspetti veri', () => { for (const p of PERSONE) { expect(scelta(p.a), p.n).toEqual(p.a); expect(abito(p.a).giacca).toBe(COLORI.giacca[p.a[0]]); } for (const v of [null, 'x', [], [1, 2], Array(PARTI_A.length).fill(99), Array(PARTI_A.length).fill(-1), Array(PARTI_A.length).fill(0.5)]) expect(scelta(v)).toBeNull(); });
});
it('i quattro segni del tempio sono tutti nei fogli, una volta sola', () => { const s = FOGLI.filter((f) => f.segno).map((f) => f.segno); expect(s.length).toBe(4); expect(new Set(s).size).toBe(4); expect(new Set(FOGLI.map((f) => f.id)).size).toBe(FOGLI.length); });
it('ogni cosa nuova ha la sua figura e la sua forma', () => { const x = icona('questa-non-c-e'); for (const k of [...Object.keys(COSE), ...Object.keys(ATTREZZI), ...Object.keys(ARREDI), ...DOTI, ...RICETTE.map((r) => r.id), 'storia', 'aspetto']) expect(icona(k) !== x, k).toBe(true); for (const t of ['pollaio', 'ovile', 'testa', 'pescemuro'] as const) expect(formaArredo(t).attributes.position.count, t).toBeGreaterThan(200); });
