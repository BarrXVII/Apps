import { expect, it } from 'vitest';
import { costoSalita, livelloNemico, nuovi, premio, sali, sistema } from '../src/salva';
it('un salvataggio rovinato non blocca il gioco', () => {
  for (const x of [null, 3, 'ciao', {}, { mazzo: ['x'], monete: NaN, livelli: { golem: 99 }, eroe: 'boh' }]) { const d = sistema(x); expect(d.mazzo.length).toBe(8); expect(d.monete).toBeGreaterThanOrEqual(0); expect(d.livelli.golem).toBeLessThanOrEqual(10); }
  const d = nuovi(); d.monete = 777; d.livelli.golem = 4; expect(sistema(JSON.parse(JSON.stringify(d)))).toEqual(d);
});
it('si sale di livello solo con abbastanza monete, fino al massimo', () => {
  const d = nuovi(); d.monete = costoSalita(d, 'golem'); expect(sali(d, 'golem')).toBe(true); expect(d.monete).toBe(0); expect(d.livelli.golem).toBe(2); expect(sali(d, 'golem')).toBe(false);
  d.monete = 1e6; for (let i = 0; i < 20; i++) sali(d, 'bruna'); expect(d.eroi.bruna).toBe(10);
});
it('più rischi, più guadagni', () => { expect(premio('difficile', 1, 3)).toBeGreaterThan(premio('facile', 1, 3)); expect(premio('facile', -1, 0)).toBeGreaterThan(0); const d = nuovi(); d.difficolta = 'facile'; expect(livelloNemico(d)).toBe(1); });
