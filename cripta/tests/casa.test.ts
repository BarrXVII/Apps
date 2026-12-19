import { describe, expect, it } from 'vitest';
import { generateHouse } from '../src/game/house';
import { World, makeSlot, newRunState } from '../src/game/combat';
import { walkable } from '../src/game/dungeon';

describe('casa del giocatore', () => {
  const d = generateHouse();
  const team = () => ['bruno', 'lia', 'nina'].map((id) => makeSlot(id, 3, 'base'));

  it('è spaziosa, chiusa dai muri e senza mostri', () => {
    expect(d.w * d.h).toBeGreaterThan(400);
    let free = 0;
    for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) if (walkable(d, x, y)) free++;
    expect(free).toBeGreaterThan(250);
    const w = new World(d, team(), 1, newRunState());
    expect(w.units.filter((u) => u.team === 'mostri')).toHaveLength(0);
    expect(walkable(d, d.start.x, d.start.y)).toBe(true);
  });

  it('dal punto di partenza si arriva al letto, al camino, alla cucina e alla porta', () => {
    const seen = new Set<number>([d.start.y * d.w + d.start.x]);
    const q = [[d.start.x, d.start.y]];
    while (q.length) {
      const [x, y] = q.shift()!;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (!walkable(d, nx, ny) || seen.has(ny * d.w + nx)) continue;
        seen.add(ny * d.w + nx);
        q.push([nx, ny]);
      }
    }
    for (const p of d.props) expect(seen.has(p.y * d.w + p.x), p.kind).toBe(true);
  });

  it('il letto rimette in piedi e cura tutta la squadra; la porta fa uscire', () => {
    const t = team();
    t[1].alive = false;
    t[1].hp = 0;
    t[2].hp = 5;
    const w = new World(d, t, 1, newRunState(), { active: 0 });
    w.hero.hp = 10;
    const bed = w.props.find((p) => p.kind === 'letto')!;
    w.useProp(bed);
    expect(w.hero.hp).toBe(w.hero.maxHp);
    expect(t.every((s) => s.alive && s.hp === s.stats.hp)).toBe(true);
    // il letto si può usare ancora
    expect(bed.used).toBe(false);
    w.events.length = 0;
    w.useProp(w.props.find((p) => p.kind === 'uscita')!);
    expect(w.events.some((e) => e.k === 'esci')).toBe(true);
  });
});
