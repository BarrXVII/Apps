import { describe, expect, it } from 'vitest';
import { ATTO_DUE, SECONDARIE_DUE } from './atto2';
import { COMBO, seguiti, trovaCombo } from './combo';
import { fama, muta, prezzo } from './fama';
import { consumo, DURATA, notteDiNebbia, TIENE } from './notti.regole';
import { PRINCIPALI, SECONDARIE } from './storia';
import { aggiungi, caseTollo, crolla, rifatte, RITORNI, SERVE, sistemaTollo } from './tollo';
import { overworld } from '../game/overworld';
import { FORMA } from './rune';
import type { Profile } from '../game/save';

const prof = (o: object = {}) => ({ quests: {}, stat: {}, ...o }) as unknown as Profile;

describe('segni combinati', () => {
  it('ogni coppia è diversa, e i segni esistono', () => {
    expect(new Set(COMBO.map((c) => `${c.a}+${c.b}`)).size).toBe(COMBO.length);
    for (const c of COMBO) expect(FORMA[c.a] && FORMA[c.b], c.id).toBeTruthy();
  });
  it('conta l’ordine', () => {
    expect(trovaCombo('cerchio', 'vu')?.id).toBe('stella');
    expect(trovaCombo('vu', 'cerchio')?.id).toBe('catena');
    expect(trovaCombo(null, 'vu')).toBeNull();
    expect(seguiti('vu').length).toBe(2);
  });
});
describe('secondo atto', () => {
  it('le missioni si aprono tutte, una dopo l’altra', () => {
    const tutte = [...PRINCIPALI, ...SECONDARIE], fatte = new Set<string>();
    for (let g = 0; g < tutte.length; g++) for (const q of tutte) if (q.requires.every((r) => fatte.has(r))) fatte.add(q.id);
    expect(tutte.filter((q) => !fatte.has(q.id)).map((q) => q.id)).toEqual([]);
    for (const q of [...ATTO_DUE, ...SECONDARIE_DUE]) expect(tutte.includes(q), q.id).toBe(true);
  });
  it('le notti di nebbia finiscono solo se la Voce va via', () => {
    const p = prof({ quests: { 'pietra-canta': { s: 'fatta', n: 0 } } });
    expect([1, 2, 3].filter((g) => notteDiNebbia(p, g)).length).toBe(1);
    expect([1, 2, 3].some((g) => notteDiNebbia(prof({ ...p, scelta: 'libera' }), g))).toBe(false);
    expect(notteDiNebbia(prof(), 1)).toBe(false);
  });
  it('tre fuochi si possono tenere: ravvivarli serve, ma basta il tempo', () => {
    expect(consumo(TIENE, 0)).toBeCloseTo(1);
    expect(consumo(1, 9)).toBe(consumo(1, 4));
    expect(DURATA / TIENE).toBeGreaterThan(1);
  });
  it('la fama resta tra i limiti e muove i prezzi', () => {
    const p = prof();
    for (let i = 0; i < 40; i++) muta(p, 'tollo', 30);
    const alta = fama(p, 'tollo');
    expect(alta).toBeLessThanOrEqual(100);
    expect(prezzo(p, 'tollo')).toBeLessThan(1);
    for (let i = 0; i < 40; i++) muta(p, 'tollo', -30);
    expect(fama(p, 'tollo')).toBeGreaterThanOrEqual(-100);
    expect(prezzo(p, 'tollo')).toBeGreaterThan(1);
  });
});
describe('Tollo', () => {
  const d = overworld();
  it('cinque case cadono e si rifanno, e la mappa torna com’era', () => {
    const p = prof(), prima = [...d.obj];
    expect(caseTollo(d).length).toBe(RITORNI.length);
    expect(sistemaTollo(d, p)).toBe(false);
    crolla(p);
    expect(sistemaTollo(d, p)).toBe(true);
    expect(caseTollo(d).every((h) => h.stato === 'rotta')).toBe(true);
    expect(caseTollo(d).length).toBe(RITORNI.length);
    for (let i = 0; i < RITORNI.length; i++) {
      for (let n = 0; n < SERVE; n++) aggiungi(p, i, 'legna');
      expect(aggiungi(p, i, 'legna')).toBe('no');
      for (let n = 1; n < SERVE; n++) aggiungi(p, i, 'pietre');
      expect(aggiungi(p, i, 'pietre')).toBe('fatta');
    }
    expect(rifatte(p)).toBe(RITORNI.length);
    expect(sistemaTollo(d, p)).toBe(true);
    expect(caseTollo(d).some((h) => h.stato === 'rotta')).toBe(false);
    expect([...d.obj].filter((v, i) => v !== prima[i]).length).toBe(0);
  });
});
