import { describe, expect, it } from 'vitest';
import { GUASTI, capisci } from '../src/meccanico';
import { ATTREZZI, ARREDI, COSE, DOTI, RICETTE, TRAPPOLE } from '../src/dati';
import { icona } from '../src/icone';
import { PROFONDO, FONDO, POZZO, SOGNO, pozzoDi, sassi, suoloAltrove } from '../src/altrove';
import { POZZI } from '../src/pozzi';
import { SEGRETI } from '../src/sogni';
import { acqua, pendenza, quota } from '../src/terreno';
import { grado, verso } from '../src/memoria';
import { ascolto } from '../src/voce';
import { rotola } from '../src/cantiere';
import { inSuperficie } from '../src/sotto';
describe('meccanico', () => {
  it('ha almeno quindici guasti diversi, ognuno con la sua figura', () => { expect(GUASTI.length).toBeGreaterThanOrEqual(15); expect(new Set(GUASTI.map((g) => g.id)).size).toBe(GUASTI.length); for (const g of GUASTI) expect(icona(g.ic), g.ic).toMatch(/d="M/); });
  it('capisce le parole di chi gioca', () => { expect(capisci('sono incastrato in un muro')[0]?.id ?? capisci('sono incastrato in un muro')).toMatch(/incastrato/); });
});
describe('novità', () => {
  it('ogni cosa nuova ha nome e figura', () => { for (const k of [...Object.keys(COSE), ...Object.keys(ATTREZZI), ...Object.keys(ARREDI), 'walkie', 'voltopallido', 'amuleto', 'microfono']) expect(icona(k), k).toMatch(/d="[Mm]/); expect(DOTI.length).toBeLessThan(31); expect(new Set(RICETTE.map((r) => r.id)).size).toBe(RICETTE.length); });
  it('pozzi e segreti stanno su terra asciutta e piana', () => { for (const p of [...POZZI, ...SEGRETI]) { expect(quota(p.x, p.z), p.nome).toBeGreaterThan(2.5); expect(acqua(p.x, p.z), p.nome).toBeNull(); expect(pendenza(p.x, p.z), p.nome).toBeLessThan(0.25); } expect(PROFONDO).toBeGreaterThan(10); });
  it('sotto il pozzo c’è il fondo e la mappa mostra la bocca', () => { for (let k = 0; k < 3; k++) { const q = POZZO(k); expect(pozzoDi(q.x + 3, q.z)).toBe(k); expect(quota(q.x, q.z)).toBe(FONDO); const s = inSuperficie(q); expect(s.x).toBeCloseTo(POZZI[k].x); } });
  it('i sassi del sogno si saltano e fuori c’è il vuoto', () => { for (let k = 0; k < 3; k++) { const l = sassi(k); for (let i = 1; i < l.length; i++) { const vuoto = Math.hypot(l[i][0] - l[i - 1][0], l[i][2] - l[i - 1][2]) - l[i][3] - l[i - 1][3]; expect(vuoto).toBeGreaterThan(0.8); expect(vuoto).toBeLessThan(2.2); expect(l[i][1] - l[i - 1][1]).toBeLessThan(0.6); } for (let i = 2; i < l.length; i++) for (let j = 0; j < i - 1; j++) expect(Math.hypot(l[i][0] - l[j][0], l[i][2] - l[j][2])).toBeGreaterThan(l[i][3] + l[j][3]); } expect(suoloAltrove(SOGNO.x + 20, SOGNO.z + 70)).toBe(-60); });
  it('il bosco passa da sano a ferito a spoglio', () => { expect([0, 8, 9, 17, 18, 40].map(grado)).toEqual([0, 0, 1, 1, 2, 2]); expect(verso(0, -1)).toBe('nord'); expect(verso(1, 0)).toBe('est'); });
  it('la voce: vicino la bocca, lontano la radio, in grotta niente', () => { const o = { x: 0, z: 0 }; expect(ascolto(3, false, o, o, 0).bocca).toBe(1); expect(ascolto(90, false, o, o, 0)).toMatchObject({ bocca: 0, radio: 0 }); expect(ascolto(90, true, o, o, 0).radio).toBe(1); expect(ascolto(90, true, o, { x: 760, z: 0 }, 0).radio).toBe(0); });
  it('i tronchi rotolano in avanti e si fermano', () => { let p = -1; for (let t = 0; t < 4; t += 0.1) { expect(rotola(t)).toBeGreaterThanOrEqual(p); p = rotola(t); } expect(p).toBeLessThan(15); for (const k in TRAPPOLE) expect(k in ARREDI).toBe(true); });
});
