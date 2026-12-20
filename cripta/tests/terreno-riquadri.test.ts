import { describe, expect, it } from 'vitest';
import { chunkRects, GROUND_CHUNK } from '../src/render/worldtex';
import { OW_W, OW_H } from '../src/game/overworld';

describe('terreno a riquadri (pavimento nero sui telefoni)', () => {
  it('i riquadri coprono tutta la mappa una volta sola', () => {
    const seen = new Uint8Array(OW_W * OW_H);
    for (const r of chunkRects(OW_W, OW_H))
      for (let y = r.ty; y < r.ty + r.th; y++) for (let x = r.tx; x < r.tx + r.tw; x++) seen[y * OW_W + x]++;
    expect(seen.every((v) => v === 1)).toBe(true);
  });
  it('nessun riquadro supera 2048 pixel per lato (il limite più basso dei telefoni è 4096)', () => {
    for (const r of chunkRects(OW_W, OW_H)) {
      expect(r.tw).toBeLessThanOrEqual(GROUND_CHUNK);
      expect(r.th).toBeLessThanOrEqual(GROUND_CHUNK);
    }
    expect(GROUND_CHUNK * 16).toBeLessThanOrEqual(2048);
  });
});
