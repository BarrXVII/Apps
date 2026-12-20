import { describe, expect, it } from 'vitest';
import { CHUNK, GPX } from '../src/render/worldtex';
import { OW_W, OW_H } from '../src/game/overworld';

describe('terreno a pezzi (pavimento nero sui telefoni)', () => {
  it('i pezzi coprono tutta la mappa una volta sola', () => {
    const seen = new Uint8Array(OW_W * OW_H);
    for (let y0 = 0; y0 < OW_H; y0 += CHUNK)
      for (let x0 = 0; x0 < OW_W; x0 += CHUNK)
        for (let y = y0; y < Math.min(OW_H, y0 + CHUNK); y++) for (let x = x0; x < Math.min(OW_W, x0 + CHUNK); x++) seen[y * OW_W + x]++;
    expect(seen.every((v) => v === 1)).toBe(true);
  });
  it('nessuna texture del terreno supera 2048 pixel per lato (il limite più basso dei telefoni è 4096)', () => {
    expect(CHUNK * GPX).toBeLessThanOrEqual(2048);
  });
});
