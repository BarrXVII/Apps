import { describe, expect, it } from 'vitest';
import { canMove, isSolved, newSnake, shuffleTiles, slide, slideTile, solvedTiles, stepSnake } from './games';

const seq = (vals: number[]) => {
  let i = 0;
  return () => vals[i++ % vals.length];
};

describe('Unisci i fiori', () => {
  it('unisce le coppie una volta sola per mossa', () => {
    const b = [1, 1, 1, 1, 2, 0, 2, 0, 0, 0, 0, 0, 3, 3, 0, 3];
    const r = slide(b, 'left');
    expect(r.board.slice(0, 4)).toEqual([2, 2, 0, 0]);
    expect(r.board.slice(4, 8)).toEqual([3, 0, 0, 0]);
    expect(r.board.slice(12, 16)).toEqual([4, 3, 0, 0]);
    expect(r.gained).toBe(4 + 4 + 8 + 16);
    expect(r.moved).toBe(true);
  });
  it('riconosce quando non ci sono più mosse', () => {
    expect(canMove([1, 2, 1, 2, 2, 1, 2, 1, 1, 2, 1, 2, 2, 1, 2, 1])).toBe(false);
    expect(canMove([1, 1, 3, 4, 5, 6, 7, 8, 1, 2, 3, 4, 5, 6, 7, 8])).toBe(true);
  });
  it('la luna piena (livello massimo) non si unisce oltre', () => {
    const r = slide([11, 11, 0, 0, ...Array(12).fill(0)], 'left');
    expect(r.moved).toBe(false);
  });
});

describe('Puzzle scorrevole', () => {
  it('mescola sempre in una posizione risolvibile e non già risolta', () => {
    for (const n of [3, 4, 5]) {
      const t = shuffleTiles(n);
      expect(isSolved(t)).toBe(false);
      expect([...t].sort((a, b) => a - b)).toEqual([...solvedTiles(n)].sort((a, b) => a - b));
      // parità: per griglie dispari le inversioni devono essere pari
      const flat = t.filter(Boolean);
      let inv = 0;
      for (let i = 0; i < flat.length; i++) for (let j = i + 1; j < flat.length; j++) if (flat[i] > flat[j]) inv++;
      const blankRowFromBottom = n - Math.floor(t.indexOf(0) / n);
      if (n % 2) expect(inv % 2).toBe(0);
      else expect((inv + blankRowFromBottom) % 2).toBe(1);
    }
  });
  it('fa scorrere più pezzi della stessa riga', () => {
    const t = [1, 2, 3, 4, 5, 6, 0, 7, 8];
    expect(slideTile(t, 8, 3)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 0]);
    expect(slideTile(t, 4, 3)).toBeNull();
  });
});

describe('Serpente di stelle', () => {
  it('cresce mangiando e muore contro il bordo', () => {
    let s = newSnake(6, 5, seq([0]));
    s = { ...s, food: { x: 5, y: s.body[0].y } };
    s = stepSnake(s, 'right', seq([0]));
    expect(s.eaten).toBe(1);
    expect(s.body.length).toBe(4);
    s = stepSnake(s, 'right', seq([0]));
    expect(s.alive).toBe(false);
  });
  it('ignora la direzione opposta', () => {
    const s = stepSnake(newSnake(), 'left');
    expect(s.dir).toBe('right');
    expect(s.alive).toBe(true);
  });
});

import { SCENES, hitArea, hits } from './differences';
describe('Trova le differenze', () => {
  it('ogni differenza si può toccare dove si vede', () => {
    for (const s of SCENES) {
      expect(s.changes.length).toBeGreaterThanOrEqual(5);
      for (const c of s.changes) {
        const el = s.els.find((e) => e.id === c.el)!;
        expect(el).toBeTruthy();
        const a = hitArea(el);
        expect(hits(el, a.x, a.y)).toBe(true);
        expect(a.x).toBeGreaterThanOrEqual(0);
        expect(a.x).toBeLessThanOrEqual(300);
        expect(a.y).toBeGreaterThanOrEqual(0);
        expect(a.y).toBeLessThanOrEqual(220);
      }
    }
  });
});
