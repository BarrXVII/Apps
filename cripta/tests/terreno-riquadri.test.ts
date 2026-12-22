import { describe, expect, it } from 'vitest';
import { mappaSuoli } from '../src/render/terreno';
import { G, generateOverworld, OW_H, OW_W } from '../src/game/overworld';

describe('mappa dei suoli per la scheda grafica', () => {
  const d = generateOverworld();
  const m = mappaSuoli(d);
  it('una casella, un suolo: quello del gioco', () => {
    expect(m.length).toBe(OW_W * OW_H * 4);
    let diversi = 0;
    for (let i = 0; i < d.w * d.h; i++) if ((m[i * 4 + 3] & 15) !== d.ground[i]) diversi++;
    expect(diversi).toBe(0);
  });
  it('la distanza dalla riva è zero a terra e cresce al largo', () => {
    let sbagliate = 0, largo = 0;
    for (let i = 0; i < d.w * d.h; i++) {
      const r = (m[i * 4 + 3] >> 4) & 7;
      if ((d.ground[i] === G.ACQUA) !== r > 0) sbagliate++;
      if (r === 4) largo++;
    }
    expect(sbagliate).toBe(0);
    expect(largo).toBeGreaterThan(0);
  });
  it('nessuna texture del terreno supera 2048 pixel per lato (il limite più basso dei telefoni è 4096)', () => {
    expect(Math.max(OW_W, OW_H) * 4).toBeLessThanOrEqual(2048);
  });
});
