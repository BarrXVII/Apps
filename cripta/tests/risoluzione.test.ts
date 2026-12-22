import { describe, expect, it } from 'vitest';
import { Adatta } from '../src/render/adatta';

const STEPS = [1, 0.82, 0.68, 0.56];
/** Un telefono finto: i pixel costano `px` ms a piena risoluzione, il resto `fisso`; lo schermo va a 60. */
function telefono() {
  const a = new Adatta(STEPS.length);
  let ora = 0;
  const cambi: number[] = [];
  return {
    a,
    cambi,
    gioca(secondi: number, px: number, fisso: number, minimo = 16.7) {
      const fine = ora + secondi * 1000;
      while (ora < fine) {
        const ms = Math.max(minimo, fisso + px * STEPS[a.gradino] ** 2);
        ora += ms;
        if (a.passo(ms, ora)) cambi.push(a.gradino);
      }
      return a.gradino;
    },
  };
}

describe('risoluzione che si adatta', () => {
  it('un telefono che regge resta sempre a piena risoluzione', () => {
    const t = telefono();
    expect(t.gioca(120, 9, 4)).toBe(0);
    expect(t.cambi).toEqual([]);
  });

  it('se i pixel pesano troppo scende finché il gioco scorre, un gradino alla volta', () => {
    const t = telefono();
    expect(t.gioca(14, 28, 3)).toBe(2);
    expect(t.cambi).toEqual([1, 2]);
  });

  it('quando la scena si alleggerisce torna su fino in cima', () => {
    const t = telefono();
    t.gioca(25, 28, 3);
    expect(t.a.gradino).toBeGreaterThan(0);
    expect(t.gioca(90, 8, 3)).toBe(0);
  });

  it('se scendere non serve (lentezza altrove, 30 fps imposti) torna alla piena risoluzione', () => {
    const t = telefono();
    t.gioca(12, 1, 28);
    expect(t.a.gradino).toBe(0);
    const r = telefono();
    r.gioca(12, 5, 5, 33.3);
    expect(r.a.gradino).toBe(0);
    expect(r.cambi).toEqual([1, 0]);
  });

  it('al limite non fa avanti e indietro di continuo: riprova sempre più di rado', () => {
    const t = telefono();
    t.gioca(600, 28, 3);
    // in dieci minuti pochissimi tentativi, e quasi tutto il tempo al gradino giusto
    expect(t.cambi.length).toBeLessThan(16);
    const n = t.cambi.length;
    t.gioca(600, 28, 3);
    expect(t.cambi.length - n).toBeLessThan(10);
  });

  it('pause e caricamenti non contano', () => {
    const a = new Adatta(STEPS.length);
    for (let i = 0; i < 2000; i++) expect(a.passo(400, i * 400)).toBe(false);
    expect(a.gradino).toBe(0);
  });
});
