import { describe, expect, it } from 'vitest';
import { G, O, VILLAGE, VILLAGE_R, generateOverworld } from '../src/game/overworld';
import { FLOOR } from '../src/game/dungeon';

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

describe('strade perfette (settima mappa)', () => {
  const d = generateOverworld();
  const at = (x: number, y: number) => y * d.w + x;
  const road = (x: number, y: number) => d.ground[at(x, y)] === G.SENTIERO || d.ground[at(x, y)] === G.PONTE;
  it('ogni casella di strada e di ponte si percorre (niente muri, alberi o recinti)', () => {
    const bad: string[] = [];
    for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) if (road(x, y) && d.tiles[at(x, y)] !== FLOOR && d.obj[at(x, y)] !== O.CASA && d.obj[at(x, y)] !== O.EDIFICIO) bad.push(`${x},${y}`);
    expect(bad).toEqual([]);
  });
  it('nessun edificio, casa o torre sopra una strada o un ponte', () => {
    let n = 0;
    for (let i = 0; i < d.w * d.h; i++) if ((d.ground[i] === G.SENTIERO || d.ground[i] === G.PONTE) && (d.obj[i] === O.CASA || d.obj[i] === O.EDIFICIO)) n++;
    expect(n).toBe(0);
  });
  it('nessun abitante è fermo sopra una strada o un ponte', () => {
    expect(d.npcs.filter((n) => road(n.x, n.y)).map((n) => n.id)).toEqual([]);
  });
  it('le vie lastricate del villaggio sono libere: solo la fontana, il pozzo e l’incudine in piazza', () => {
    const bad: string[] = [];
    for (let t = -VILLAGE_R; t <= VILLAGE_R; t++)
      for (let w = -1; w <= 1; w++)
        for (const [x, y] of [[VILLAGE.x + t, VILLAGE.y + w], [VILLAGE.x + w, VILLAGE.y + t]]) {
          const r = Math.hypot(x - VILLAGE.x, y - VILLAGE.y);
          if (r > VILLAGE_R - 1 || r <= 12.5 || d.ground[at(x, y)] !== G.PIAZZA) continue;
          if (d.tiles[at(x, y)] !== FLOOR) bad.push(`muro@${x},${y}`);
          const p = d.props.find((q) => q.x === x && q.y === y && !['fontana', 'pozzo', 'incudine'].includes(q.kind));
          if (p) bad.push(`${p.kind}@${x},${y}`);
        }
    expect(bad).toEqual([]);
  });
  it('banchi e scaffali stanno solo dentro le botteghe o sulle bancarelle del mercato', () => {
    const stall = new Set(d.stalls.flatMap((s) => Array.from({ length: s.w }, (_, k) => at(s.x + k, s.y))));
    const bad: string[] = [];
    for (let i = 0; i < d.w * d.h; i++) if (d.obj[i] === O.BANCO && d.ground[i] !== G.TAVOLATO && !stall.has(i)) bad.push(`${i % d.w},${Math.floor(i / d.w)}`);
    expect(bad).toEqual([]);
  });
  it('ogni porta del villaggio dà su una via lastricata che arriva in piazza', () => {
    // si cammina solo su lastricato, sentieri, ponti e pavimenti delle botteghe
    const paved = (i: number) => d.tiles[i] === FLOOR && [G.PIAZZA, G.SENTIERO, G.PONTE, G.TAVOLATO].includes(d.ground[i] as never);
    const seen = new Uint8Array(d.w * d.h);
    const q = [at(VILLAGE.x, VILLAGE.y + 2)];
    seen[q[0]] = 1;
    for (let h = 0; h < q.length; h++) {
      const i = q[h];
      const x = i % d.w;
      const y = (i - x) / d.w;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const j = at(x + dx, y + dy);
        if (!seen[j] && paved(j)) (seen[j] = 1), q.push(j);
      }
    }
    const bad: string[] = [];
    for (const hs of d.houses) {
      const mx = hs.x + Math.floor(hs.w / 2);
      const door = hs.door === 0 ? [mx, hs.y + hs.h] : hs.door === 2 ? [mx, hs.y - 1] : hs.door === 1 ? [hs.x + hs.w, hs.y + Math.floor(hs.h / 2)] : [hs.x - 1, hs.y + Math.floor(hs.h / 2)];
      // le botteghe aperte hanno un varco di tre caselle: ne basta una che arrivi in piazza
      const cand = hs.open ? [-1, 0, 1].map((k) => [door[0] + k, door[1]]) : [door];
      if (!cand.some(([x, y]) => seen[at(x, y)])) bad.push(`${hs.shop ?? 'casa'}@${hs.x},${hs.y}`);
    }
    expect(bad).toEqual([]);
    // anche la Torre dell'Infinito: la sua strada parte dal mercato
    expect(seen[at(d.tower.door.x, d.tower.door.y)] || seen[at(d.tower.door.x, d.tower.door.y + 1)]).toBeTruthy();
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
