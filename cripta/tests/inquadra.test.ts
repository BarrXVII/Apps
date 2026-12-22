// La camera negli scontri coi boss: da qualunque parte stia, il boss si vede dalla testa ai piedi sotto
// la sua barra, e l'eroe resta lontano dai comandi.
import { describe, expect, it } from 'vitest';
import { LARGO_MAX, fuori, inquadra, proietta } from '../src/render/inquadra';

const schermi = [[844, 390], [740, 360], [1280, 720], [932, 430]];
const FOV = 48;
describe('inquadratura dei boss', () => {
  it('boss alti fino a 5 e a distanza di combattimento: sempre interi, su ogni schermo', () => {
    for (const [W, H] of schermi)
      for (const alto of [1.6, 2.6, 3.6, 5])
        for (let a = 0; a < 16; a++)
          for (const d of [2, 4, 5.5]) {
            const t = Math.tan((FOV * Math.PI) / 360), A = W / H, D = Math.min(24, Math.max(11.5, 8.6 / (2 * t * A)));
            const dx = Math.sin((a / 8) * Math.PI) * d, dz = Math.cos((a / 8) * Math.PI) * d;
            const q = inquadra(dx, dz, alto, 1.9, D, t, A);
            expect(fuori(q, dx, dz, alto, 1.9, D, t, A), `${W}×${H} alto ${alto} a ${d}, angolo ${a}`).toBeLessThan(0.05);
            expect(q.k).toBeLessThanOrEqual(LARGO_MAX + 0.01);
          }
  });
  it('più è lontano in alto, più sta sopra: la proiezione torna col senso comune', () => {
    expect(proietta(0, 0.5, 0, 12, 0.36, 2)).toEqual([0, 0]);
    expect(proietta(0, 0, -4, 12, 0.36, 2)[1]).toBeGreaterThan(0.4);
    expect(proietta(3, 0, 0, 12, 0.36, 2)[0]).toBeGreaterThan(0.3);
  });
});
