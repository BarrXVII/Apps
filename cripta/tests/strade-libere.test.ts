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

describe('niente incastri', () => {
  const d = generateOverworld();
  const TREE = new Set<number>([O.QUERCIA, O.ABETE, O.SECCO, O.ROCCIA, O.RUPE, O.CACTUS, O.PINO_NEVE, O.GHIACCIOLO, O.FUNGO_GIGANTE]);
  const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < d.w && y < d.h ? d.obj[y * d.w + x] : O.NULLA);
  it('attorno a oggetti e forzieri non ci sono alberi o rocce', () => {
    const bad: string[] = [];
    for (const p of [...d.props, ...d.chests.map((c) => ({ ...c, kind: 'forziere' }))])
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (TREE.has(at(p.x + ox, p.y + oy))) bad.push(`${p.kind}@${p.x},${p.y}`);
    expect(bad).toEqual([]);
  });
  it('le pietre del viaggio hanno due caselle libere tutt’intorno', () => {
    for (const p of d.props.filter((q) => q.kind === 'pietra'))
      for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) expect(TREE.has(at(p.x + ox, p.y + oy))).toBe(false);
  });
  it('nessun albero tocca il muro di una casa', () => {
    let n = 0;
    for (let y = 1; y < d.h - 1; y++)
      for (let x = 1; x < d.w - 1; x++) {
        if (![O.QUERCIA, O.ABETE, O.SECCO, O.PINO_NEVE, O.FUNGO_GIGANTE].includes(at(x, y) as never)) continue;
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (at(x + ox, y + oy) === O.CASA || at(x + ox, y + oy) === O.EDIFICIO) n++;
      }
    expect(n).toBe(0);
  });
});
