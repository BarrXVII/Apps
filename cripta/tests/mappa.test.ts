import { describe, expect, it } from 'vitest';
import { disponi, dueRighe, tocca, type VoceSegno } from '../src/ui/mappalayout';
import { VILLAGE, overworld } from '../src/game/overworld';
import { World, makeSlot } from '../src/game/combat';
import { findPath } from '../src/game/schedule';

describe('mappa: i nomi', () => {
  const bordo = { x: 0, y: 0, w: 600, h: 350 };
  const rnd = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const segni: VoceSegno[] = Array.from({ length: 90 }, (_, i) => ({ id: `s${i}`, x: 10 + rnd() * 580, y: 10 + rnd() * 330, r: 9, rango: i, w: 60 + rnd() * 50, h: 14 }));
  const zone = ['a', 'b'].map((id, i) => ({ id, x: 150 + i * 300, y: 170, forme: [{ w: 120, h: 40 }, { w: 70, h: 20 }, { w: 40, h: 14 }], dentro: (x: number) => (i ? x > 300 : x <= 300) }));
  const d = disponi(segni, zone, bordo, [{ x: 550, y: 250, w: 50, h: 100 }]);
  it('nessun nome copre un altro nome o un segno, e nessuno esce dal bordo', () => {
    const nomi = [...d.nomi.values(), ...d.zone.values()];
    expect(d.nomi.size).toBeGreaterThan(15);
    expect(d.zone.size).toBeGreaterThan(0);
    nomi.forEach((a, i) => {
      expect(a.x >= 0 && a.y >= 0 && a.x + a.w <= 600 && a.y + a.h <= 350).toBe(true);
      nomi.slice(i + 1).forEach((b) => expect(tocca(a, b)).toBe(false));
    });
    for (const n of d.nomi.values()) for (const s of segni) if (d.segni.has(s.id)) expect(tocca(n, { x: s.x - s.r, y: s.y - s.r, w: 18, h: 18 })).toBe(false);
  });
  it('fra due segni sovrapposti resta il più importante, col nome attaccato', () => {
    const q = disponi([{ id: 'boss', x: 100, y: 100, r: 9, rango: 1, w: 50, h: 14 }, { id: 'luogo', x: 104, y: 100, r: 9, rango: 5, w: 50, h: 14 }], [], bordo);
    expect([...q.segni]).toEqual(['boss']);
    expect(q.nomi.get('boss')!.x).toBe(112);
  });
  it('con "mostra tutto" nessun segno si nasconde', () => {
    expect(disponi(segni, zone, bordo, [], true).segni.size).toBe(segni.length);
  });
  it('i nomi lunghi delle zone vanno su due righe', () => {
    expect(dueRighe('Ghiacci di Brinamorta')).toEqual(['Ghiacci di', 'Brinamorta']);
    expect(dueRighe('Porto')).toEqual(['Porto']);
  });
});

describe('la fontana della piazza è piena', () => {
  const m = overworld();
  const w = new World(m, [makeSlot('bruno', 10, 'base')], 1);
  const f = { x: VILLAGE.x + 0.5, z: VILLAGE.y + 0.5 };
  it('non ci si passa attraverso, ma da vicino si usa', () => {
    expect(w.walkable(f.x, f.z)).toBe(false);
    expect(w.walkable(f.x + 0.9, f.z)).toBe(false);
    expect(w.walkable(f.x + 1.6, f.z)).toBe(true);
    const h = w.hero;
    h.x = f.x;
    h.z = f.z + 4;
    let min = 9;
    for (let i = 0; i < 180; i++) {
      w.input.mx = 0;
      w.input.mz = -1;
      w.step(1 / 60);
      min = Math.min(min, Math.hypot(h.x - f.x, h.z - f.z));
    }
    expect(min).toBeGreaterThan(1.1);
    h.x = f.x + 1.3;
    h.z = f.z;
    expect(w.nearProp()?.kind).toBe('fontana');
  });
  it('gli abitanti le girano attorno', () => {
    const p = findPath(m, VILLAGE.x, VILLAGE.y + 8, VILLAGE.x, VILLAGE.y - 8)!;
    expect(p).toBeTruthy();
    for (const q of p.pts) expect(Math.hypot(q.x - f.x, q.y - f.z)).toBeGreaterThan(1.1);
  });
});
