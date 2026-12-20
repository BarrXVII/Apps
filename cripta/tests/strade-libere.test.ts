import { describe, expect, it } from 'vitest';
import { G, O, generateOverworld } from '../src/game/overworld';

describe('strade libere', () => {
  const d = generateOverworld();
  const road = (x: number, y: number) => x >= 0 && y >= 0 && x < d.w && y < d.h && (d.ground[y * d.w + x] === G.SENTIERO || d.ground[y * d.w + x] === G.PONTE);
  const touches = (x: number, y: number) => road(x, y) || road(x + 1, y) || road(x - 1, y) || road(x, y + 1) || road(x, y - 1);
  it('nessun oggetto sopra o a ridosso di strade e sentieri (tranne porte e piazza)', () => {
    const bad = d.props.filter((p) => !['fontana', 'pozzo', 'incudine', 'casa', 'ingresso'].includes(p.kind) && touches(p.x, p.y)).map((p) => `${p.kind}@${p.x},${p.y}`);
    const badChests = d.chests.filter((c) => touches(c.x, c.y));
    expect(bad).toEqual([]);
    expect(badChests).toEqual([]);
  });
  it('le pietre del viaggio ci sono ancora, una per regione', () => {
    expect(d.props.filter((p) => p.kind === 'pietra').length).toBeGreaterThanOrEqual(8);
  });
  it('sulle strade non ci sono ostacoli', () => {
    let blocked = 0;
    for (let i = 0; i < d.w * d.h; i++) if ((d.ground[i] === G.SENTIERO || d.ground[i] === G.PONTE) && d.obj[i] !== O.NULLA && d.obj[i] !== O.CASA && d.obj[i] !== O.EDIFICIO) blocked++;
    expect(blocked).toBe(0);
  });
});
