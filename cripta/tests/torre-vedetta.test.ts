import { describe, expect, it } from 'vitest';
import { overworld, G, O, OW_W, VILLAGE, VILLAGE_R } from '../src/game/overworld';
import { bfs, FLOOR } from '../src/game/dungeon';
import { World, makeSlot, newRunState } from '../src/game/combat';
import { CLIMB_SECS, VEDETTA_H, VEDETTA_SIDE, climbPath, onTerrace, onTower, pathLengths, propHeight, unitHeight } from '../src/game/vedetta';
import { benchUnder, discoverPanorama, worldCounts } from '../src/game/mondo';
import { newProfile } from '../src/game/save';

const d = overworld();
const t = d.watchtower;
// la mappa intera è più larga della terraferma: a est c'è il mare
const at = (x: number, y: number) => y * overworld().w + x;
const ROADS = new Set<number>([G.SENTIERO, G.PONTE, G.PIAZZA, G.TAVOLATO, G.ACQUA]);
const PAN = ['torre-vedetta-villaggio', 'torre-vedetta-prati'];

describe('Torre di Guardia del villaggio', () => {
  it('sta dentro il villaggio, su un prato: niente vie lastricate, sentieri o case sotto o accanto', () => {
    expect(t).toBeTruthy();
    const c = { x: t.x0 + VEDETTA_SIDE / 2, y: t.y0 + VEDETTA_SIDE / 2 };
    expect(Math.hypot(c.x - VILLAGE.x, c.y - VILLAGE.y)).toBeLessThan(VILLAGE_R - 6);
    const bad: string[] = [];
    // la pianta, la colonna della scala e un giro attorno
    for (let y = t.y0 - 1; y <= t.y0 + VEDETTA_SIDE + 1; y++)
      for (let x = t.stairX - 1; x <= t.x0 + VEDETTA_SIDE; x++) {
        const i = at(x, y);
        if (d.ground[i] === G.SENTIERO || d.ground[i] === G.PONTE || d.ground[i] === G.PIAZZA || d.ground[i] === G.ACQUA) bad.push(`strada ${x},${y}`);
        if (d.obj[i] === O.CASA || d.obj[i] === O.RECINTO) bad.push(`casa/recinto ${x},${y}`);
      }
    // niente abitanti, bauli o oggetti (a parte i suoi) sulla torre o addosso
    for (const o of [...d.npcs, ...d.chests, ...d.props.filter((p) => p.kind !== 'scala' && p.kind !== 'botola' && !p.key?.startsWith('pan:torre-vedetta'))])
      if (o.x >= t.stairX - 1 && o.x <= t.x0 + VEDETTA_SIDE && o.y >= t.y0 - 1 && o.y <= t.y0 + VEDETTA_SIDE + 1) bad.push(`occupato ${o.x},${o.y}`);
    expect(bad).toEqual([]);
  });

  it('da terra non si entra: anello di muri e scala sono pieni, la terrazza è chiusa; la scala si raggiunge a piedi', () => {
    const dist = bfs(d, VILLAGE.x, VILLAGE.y + 2);
    expect(dist[at(t.foot.x, t.foot.y)]).toBeGreaterThanOrEqual(0);
    expect(ROADS.has(d.ground[at(t.foot.x, t.foot.y)])).toBe(false);
    for (let y = t.y0; y < t.y0 + VEDETTA_SIDE; y++)
      for (let x = t.x0; x < t.x0 + VEDETTA_SIDE; x++) {
        const deck = onTerrace(d, x + 0.5, y + 0.5);
        expect(d.tiles[at(x, y)] === FLOOR, `${x},${y}`).toBe(deck);
        expect(dist[at(x, y)], `${x},${y}`).toBe(-1);
      }
    for (let y = t.y0 + 1; y < t.y0 + VEDETTA_SIDE; y++) expect(d.tiles[at(t.stairX, y)]).not.toBe(FLOOR);
    // tutta la terrazza è un pezzo unico: dall'arrivo della scala si va dappertutto
    const top = bfs(d, t.top.x, t.top.y);
    let n = 0;
    for (let i = 0; i < top.length; i++) if (top[i] >= 0) n++;
    expect(n).toBe((VEDETTA_SIDE - 2) ** 2);
  });

  it('due panchine panoramiche in cima, che guardano da parti diverse, con nomi propri', () => {
    for (const id of PAN) {
      const v = d.panoramas.find((p) => p.id === id)!;
      expect(v, id).toBeTruthy();
      expect(v.name.startsWith('Torre di Guardia')).toBe(true);
      expect(onTerrace(d, v.x + 0.5, v.y + 0.5)).toBe(true);
      const b = d.props.find((p) => p.key === `pan:${id}`)!;
      expect(b.kind).toBe('sedia');
      expect(b.name).toBe('Panchina panoramica');
      expect(b.x).toBe(v.x);
      expect(b.y).toBe(v.y);
      expect(propHeight(d, b.x + 0.5, b.y + 0.5)).toBe(VEDETTA_H);
    }
    const [a, b] = PAN.map((id) => d.panoramas.find((p) => p.id === id)!);
    const da = Math.abs(Math.atan2(Math.sin(a.face - b.face), Math.cos(a.face - b.face)));
    expect(da).toBeGreaterThan(2);
    // contano nel diario come gli altri
    const p = newProfile();
    const before = worldCounts(p, d);
    expect(discoverPanorama(p, PAN[0])).toBe(true);
    expect(discoverPanorama(p, PAN[0])).toBe(false);
    expect(worldCounts(p, d).panorami).toBe(before.panorami + 1);
  });

  it('si sale, ci si siede sulle panchine e si scende (la salita dura un attimo e intanto si resta fermi)', () => {
    const w = new World(d, [makeSlot('bruno', 5, 'base')], 1, newRunState());
    const h = w.hero;
    h.x = t.foot.x + 0.5;
    h.z = t.foot.y + 0.8;
    const scala = w.nearProp()!;
    expect(scala.kind).toBe('scala');
    expect(w.propLabel(scala)).toBe('Sali sulla torre');
    w.useProp(scala);
    expect(onTerrace(d, h.x, h.z)).toBe(true);
    expect(unitHeight(d, h.x, h.z)).toBe(VEDETTA_H);
    expect(h.climb).toBeCloseTo(CLIMB_SECS);
    // durante la salita non si cammina
    const x0 = h.x;
    w.input.mx = 1;
    for (let i = 0; i < 30; i++) w.step(1 / 60);
    expect(h.x).toBe(x0);
    for (let i = 0; i < CLIMB_SECS * 60; i++) w.step(1 / 60);
    // poi si cammina sulla terrazza, ma non oltre i merli
    for (let i = 0; i < 240; i++) w.step(1 / 60);
    w.input.mx = 0;
    expect(h.x).toBeGreaterThan(x0);
    expect(onTerrace(d, h.x, h.z)).toBe(true);
    // da lassù si vede il varco per scendere; seduti si guarda il paesaggio
    for (const id of PAN) {
      const b = w.props.find((p) => p.key === `pan:${id}`)!;
      h.x = b.x + 0.3;
      h.z = b.z;
      const near = w.nearProp()!;
      expect(near.key).toBe(`pan:${id}`);
      w.useProp(near);
      expect(h.sit).toBe(true);
      expect(benchUnder(h.x, h.z, d)?.key).toBe(`pan:${id}`);
      w.input.mz = 1;
      w.step(1 / 60);
      w.input.mz = 0;
      expect(h.sit).toBeFalsy();
    }
    h.x = t.top.x + 0.5;
    h.z = t.top.y + 0.5;
    const giu = w.nearProp()!;
    expect(giu.kind).toBe('botola');
    expect(w.propLabel(giu)).toBe('Scendi la scala');
    w.useProp(giu);
    expect(onTerrace(d, h.x, h.z)).toBe(false);
    expect(Math.floor(h.x)).toBe(t.foot.x);
    expect(Math.floor(h.z)).toBe(t.foot.y);
  });

  it('da terra non si usano le cose della terrazza (né il varco né le panchine)', () => {
    const w = new World(d, [makeSlot('bruno', 5, 'base')], 1, newRunState());
    const h = w.hero;
    // nell'angolo fuori, a nord-ovest, il varco della scala è a un passo ma sta lassù
    h.x = t.x0 - 0.3;
    h.z = t.y0 + 0.7;
    expect(w.nearProp()?.kind).not.toBe('botola');
    for (const id of PAN) {
      const b = w.props.find((p) => p.key === `pan:${id}`)!;
      expect(onTower(d, b.x, b.z)).toBe(true);
    }
  });

  it('il percorso della salita parte da terra e arriva in quota passando per la scala', () => {
    const p = climbPath(t, { x: t.foot.x + 0.5, z: t.foot.y + 0.5 }, { x: t.top.x + 0.5, z: t.top.y + 0.5 }, true);
    expect(p[0][1]).toBe(0);
    expect(p[p.length - 1][1]).toBe(VEDETTA_H);
    // i gradini restano lungo il muro ovest
    expect(p[1][0]).toBe(t.stairX + 0.5);
    expect(p[2][0]).toBe(t.stairX + 0.5);
    const L = pathLengths(p);
    expect(L[L.length - 1]).toBeGreaterThan(VEDETTA_H);
    const down = climbPath(t, { x: t.top.x + 0.5, z: t.top.y + 0.5 }, { x: t.foot.x + 0.5, z: t.foot.y + 0.5 }, false);
    expect(down[0][1]).toBe(VEDETTA_H);
    expect(down[down.length - 1][1]).toBe(0);
  });
});
