import { describe, expect, it } from 'vitest';
import { Fluido, PASSO, pulisci } from '../src/game/ritmo';

/** Quanti passi del mondo tocca fare a ogni fotogramma. */
function passi(durate: number[], sistema: (dt: number) => number) {
  let acc = 0;
  return durate.map((d) => {
    acc += sistema(d);
    let n = 0;
    while (acc >= PASSO - 1e-6) (acc -= PASSO), n++;
    return n;
  });
}

describe('ritmo del gioco', () => {
  it('con gli orari arrotondati del telefono fa sempre un passo per fotogramma', () => {
    const durate = Array.from({ length: 600 }, (_, i) => (i % 3 === 0 ? 0.016 : 0.017) + (i % 7 === 0 ? 0.001 : i % 7 === 3 ? -0.001 : 0));
    expect(new Set(passi(durate, (d) => d)).size).toBeGreaterThan(1);
    expect(new Set(passi(durate, pulisci))).toEqual(new Set([1]));
  });

  it('a 30 fotogrammi fa sempre due passi, e le durate strane restano com’erano', () => {
    expect(new Set(passi(Array(200).fill(0.033), pulisci))).toEqual(new Set([2]));
    expect(pulisci(0.024)).toBe(0.024);
    expect(pulisci(0.008)).toBe(0.008);
  });

  it('a 45 fotogrammi ciò che si vede avanza in modo regolare', () => {
    const m = { x: 0, z: 0 };
    const f = new Fluido();
    let acc = 0;
    const visti: number[] = [];
    for (let i = 0; i < 90; i++) {
      acc += pulisci(1 / 45);
      while (acc >= PASSO - 1e-6) {
        if (acc < PASSO * 2 - 1e-6) f.segna([m]);
        m.x += 0.1;
        acc -= PASSO;
      }
      const vera = m.x;
      f.mostra(acc / PASSO);
      visti.push(m.x);
      f.rimetti();
      expect(m.x).toBe(vera);
    }
    const passo = visti.slice(5).map((x, i) => x - visti[i + 4]);
    expect(Math.max(...passo) - Math.min(...passo)).toBeLessThan(1e-3);
  });

  it('un viaggio non si attraversa', () => {
    const m = { x: 0, z: 0 };
    const f = new Fluido();
    f.segna([m]);
    m.x = 80;
    f.mostra(0.5);
    expect(m.x).toBe(80);
    f.rimetti();
  });
});
