import { describe, expect, it } from 'vitest';
import { generateOverworld, OW_W, OW_H, G, O, REGION_IDS, LAIRS, VILLAGE, SOLID_NATURE } from '../src/game/overworld';
import { bfs, FLOOR } from '../src/game/dungeon';

const d = generateOverworld();
const dist0 = bfs(d, d.start.x, d.start.y);
// la terrazza della Torre di Guardia si raggiunge dalla scala esterna (si sale col pulsante "usa")
const deck = bfs(d, d.watchtower.top.x, d.watchtower.top.y);
const dist = dist0.map((v, i) => (v >= 0 ? v : dist0[d.watchtower.foot.y * OW_W + d.watchtower.foot.x] >= 0 && deck[i] >= 0 ? 1 : -1));
const reach = (x: number, y: number) => dist[y * OW_W + x] >= 0;

describe('mondo aperto', () => {
  it('è sempre la stessa mappa', () => {
    const b = generateOverworld();
    expect(Buffer.from(b.tiles).equals(Buffer.from(d.tiles))).toBe(true);
    expect(b.camps).toEqual(d.camps);
  });

  it('ogni casella su cui si cammina si raggiunge dal villaggio', () => {
    for (let i = 0; i < d.tiles.length; i++) if (d.tiles[i] === FLOOR) expect(dist[i], `casella ${i % OW_W},${Math.floor(i / OW_W)}`).toBeGreaterThanOrEqual(0);
  });

  it('NPC, campi, tane, oggetti, forzieri e oggetti delle missioni sono raggiungibili', () => {
    for (const n of d.npcs) expect(reach(n.x, n.y), n.id).toBe(true);
    for (const c of d.camps) expect(reach(c.x, c.y), `campo ${c.id}`).toBe(true);
    for (const [id, l] of Object.entries(LAIRS)) expect(reach(l.x, l.y), id).toBe(true);
    // il varco della scala sta nei merli: ci si arriva dalla casella della terrazza accanto
    for (const p of d.props) expect(reach(p.x, p.y) || (p.kind === 'botola' && reach(d.watchtower.top.x, d.watchtower.top.y)), p.kind).toBe(true);
    for (const c of d.chests) expect(reach(c.x, c.y)).toBe(true);
    for (const it of d.items) expect(reach(it.x, it.y), it.item).toBe(true);
    for (const l of d.landmarks) expect(reach(l.x, l.y), l.id).toBe(true);
  });

  it('alberi ordinati: due alberi non si toccano mai, nemmeno in diagonale (fuori dal bosco di confine)', () => {
    const trees = new Set([...SOLID_NATURE].filter((o) => o !== O.ROCCIA));
    const bad: string[] = [];
    for (let y = 8; y < OW_H - 8; y++)
      for (let x = 8; x < OW_W - 8; x++) {
        const o = d.obj[y * OW_W + x];
        if (!trees.has(o)) continue;
        for (const [ox, oy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) if (trees.has(d.obj[(y + oy) * OW_W + x + ox])) bad.push(`${x},${y}`);
      }
    expect(bad).toEqual([]);
  });

  it('ha tutte le regioni, abbastanza campi e un fiume con i ponti', () => {
    // (il mare e le isole si aggiungono dopo: tests/mare.test.ts)
    const regions = new Set(Array.from(d.region).map((r) => REGION_IDS[r]));
    expect(regions.size).toBe(REGION_IDS.length - 1);
    expect(d.camps.filter((c) => !c.boss).length).toBeGreaterThanOrEqual(35);
    expect(d.camps.filter((c) => c.boss).length).toBe(Object.keys(LAIRS).length);
    expect(d.ground.filter((g) => g === G.PONTE).length).toBeGreaterThan(4);
    expect(d.ground.filter((g) => g === G.ACQUA).length).toBeGreaterThan(200);
    // nessun campo dentro il villaggio
    for (const c of d.camps) expect(Math.hypot(c.x - VILLAGE.x, c.y - VILLAGE.y)).toBeGreaterThan(18);
  });

  it('stampa la mappa con MAP=1', () => {
    if (!process.env.MAP) return;
    const ch: string[] = [];
    for (let y = 0; y < OW_H; y++) {
      let row = '';
      for (let x = 0; x < OW_W; x++) {
        const i = y * OW_W + x;
        const o = d.obj[i];
        const g = d.ground[i];
        let c = '.';
        if (g === G.SENTIERO) c = ':';
        if (g === G.PIAZZA) c = '_';
        if (g === G.PONTE) c = '=';
        if (g === G.ACQUA) c = '~';
        if (o === O.QUERCIA || o === O.ABETE) c = 'T';
        if (o === O.SECCO) c = 't';
        if (o === O.ROCCIA || o === O.RUPE) c = '#';
        if (o === O.LAPIDE) c = '+';
        if (o === O.ROVINA) c = 'H';
        if (o === O.RECINTO) c = '|';
        if (o === O.CASA) c = 'C';
        if (d.npcs.some((n) => n.x === x && n.y === y)) c = '@';
        if (d.camps.some((k) => k.x === x && k.y === y)) c = d.camps.find((k) => k.x === x && k.y === y)!.boss ? 'B' : 'M';
        row += c;
      }
      ch.push(row);
    }
    console.log(ch.join('\n'));
  });
});
