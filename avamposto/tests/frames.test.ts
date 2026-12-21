import { describe, it, expect } from 'vitest';
import { frameIndex, type CharSprites } from '../src/art/characters';

const spr = { side: [], down: [], up: [], flashSide: [], flashDown: [], flashUp: [], walkN: 12, idleN: 6, stride: 12, idleDur: 1 } as unknown as CharSprites;

describe('passo dei modelli', () => {
  it('avanza di un ciclo intero ogni "stride" pixel percorsi', () => {
    expect(frameIndex(spr, true, 0, 0, 0)).toBe(0);
    expect(frameIndex(spr, true, 6, 0, 0)).toBe(6);
    expect(frameIndex(spr, true, 12, 0, 0)).toBe(0);
    expect(frameIndex(spr, true, 13, 0, 0)).toBe(1);
  });
  it('i personaggi più grandi fanno passi più lunghi', () => {
    expect(frameIndex(spr, true, 12, 0, 0, 2)).toBe(6);
  });
  it('da fermo usa i fotogrammi di riposo', () => {
    for (let t = 0; t < 2; t += 0.1) {
      const f = frameIndex(spr, false, 0, t, 0);
      expect(f).toBeGreaterThanOrEqual(12);
      expect(f).toBeLessThan(18);
    }
  });
});
