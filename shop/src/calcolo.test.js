import { describe, it, expect } from 'vitest';
import { oreRisparmiateAlMese, valoreTempo, euro, MODELLI, componiPrompt } from './calcolo.js';
import { ATTIVITA, OFFERTE } from './config.js';

describe('calcolatore', () => {
  it('somma le ore risparmiate al mese', () => {
    const att = [{ id: 'a', risparmio: 0.5 }, { id: 'b', risparmio: 0.25 }];
    expect(oreRisparmiateAlMese({ a: 2, b: 4 }, att)).toBe(8.7); // 2 ore/sett × 4,33
  });
  it('ignora valori vuoti o negativi', () => {
    expect(oreRisparmiateAlMese({ email: -3, social: 'x' }, ATTIVITA)).toBe(0);
  });
  it('valuta il tempo in euro', () => {
    expect(valoreTempo(10, 20)).toBe(200);
    expect(valoreTempo(10, 0)).toBe(0);
  });
  it('formatta gli euro in italiano', () => {
    expect(euro(24).replace(/\s/g, ' ')).toBe('24 €');
    expect(euro(9.9).replace(/\s/g, ' ')).toBe('9,90 €');
  });
});

describe('generatore di prompt', () => {
  it('usa gli esempi quando i campi sono vuoti', () => {
    for (const m of MODELLI) {
      const p = componiPrompt(m, {});
      for (const [, , esempio] of m.campi) expect(p).toContain(esempio);
    }
  });
  it('usa i valori scritti dall’utente', () => {
    expect(componiPrompt(MODELLI[0], { chi: 'idraulico' })).toContain('idraulico');
  });
});

describe('configurazione', () => {
  it('ha una sola offerta consigliata e prezzi validi', () => {
    expect(OFFERTE.filter((o) => o.consigliata)).toHaveLength(1);
    for (const o of OFFERTE) expect(o.prezzo).toBeGreaterThan(0);
  });
  it('i checkout, se presenti, sono link https', () => {
    for (const o of OFFERTE) if (o.checkout) expect(o.checkout).toMatch(/^https:\/\//);
  });
});
