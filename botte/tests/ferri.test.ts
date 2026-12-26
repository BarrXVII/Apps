import { describe, expect, it } from 'vitest';
import { FERRI, ID_FERRI, allunga, battiti, consuma, dannoSparo, fondina, litri, polso, portataGetto, possedute, pressione, puoRicaricare, raggioPozza, ricarica, trova, velocitaGetto } from '../src/ferri';

describe('armi da fuoco', () => {
  it('si scaricano e si ricaricano senza creare colpi', () => {
    const f = fondina(); let n = 0; while (consuma(f, 'pistola')) n++; expect(n).toBe(12); expect(puoRicaricare(f, 'pistola')).toBe(true);
    expect(ricarica(f, 'pistola')).toBe(12); expect(f.riserva.pistola).toBe(12); consuma(f, 'pistola'); expect(ricarica(f, 'pistola')).toBe(1); expect(ricarica(f, 'pistola')).toBe(0); expect(f.riserva.pistola).toBe(11);
  });
  it('con pochi colpi in tasca ne mette solo quelli', () => { const f = fondina(); f.dentro.pistola = 0; f.riserva.pistola = 5; ricarica(f, 'pistola'); expect(f.dentro.pistola).toBe(5); expect(f.riserva.pistola).toBe(0); });
  it('trovarne una seconda dà colpi, non una seconda pistola', () => { const f = fondina(); trova(f, 'revolver'); trova(f, 'revolver'); expect(possedute(f)).toEqual(['pistola', 'revolver']); expect(f.riserva.revolver).toBe(6); });
  it('chi non ce l\u2019ha non spara e non ricarica', () => { const f = fondina(); expect(consuma(f, 'canne')).toBe(false); expect(puoRicaricare(f, 'canne')).toBe(false); });
  it('in testa fa più male e le canne mozze calano con la distanza', () => { for (const i of ID_FERRI) expect(dannoSparo(i, 1, true)).toBeGreaterThan(dannoSparo(i, 1, false) * 2); expect(dannoSparo('canne', 8, false)).toBeLessThan(FERRI.canne.danno * 0.5); expect(dannoSparo('pistola', 8, false)).toBe(FERRI.pistola.danno); });
});
describe('circolazione', () => {
  it('il getto va a qualche metro al secondo, come da un\u2019arteria', () => { const v = velocitaGetto(1); expect(v).toBeGreaterThan(3); expect(v).toBeLessThan(5.5); expect(velocitaGetto(0)).toBe(0); });
  it('un adulto ha circa cinque litri e un buco lo svuota in decine di secondi', () => { expect(litri(72)).toBeCloseTo(5, 0); const s = (litri(72) * 0.45) / (portataGetto(0.7, FERRI.pistola.foro)); expect(s).toBeGreaterThan(8); expect(s).toBeLessThan(60); });
  it('la pressione cala col sangue perso e il battito accelera', () => { expect(pressione(1, 0.13)).toBeGreaterThan(pressione(0.6, 0.13)); expect(pressione(0.2, 0.13)).toBe(0); expect(battiti(0.7)).toBeGreaterThan(battiti(1)); expect(battiti(0.25)).toBeLessThan(battiti(0.6)); });
  it('ogni battito ha una punta sola', () => { let m = 0, a = 0; for (let i = 0; i < 100; i++) { const p = polso(i / 100); if (p > m) { m = p; a = i; } } expect(a).toBeGreaterThan(8); expect(a).toBeLessThan(18); });
  it('pozze e macchie crescono in modo sensato', () => { expect(raggioPozza(1)).toBeGreaterThan(raggioPozza(0.25) * 1.9); expect(raggioPozza(1)).toBeLessThan(0.6); expect(allunga(-3, 3)).toBe(1); expect(allunga(-1, 3)).toBeGreaterThan(2.5); });
});
