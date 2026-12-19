import { describe, expect, it } from 'vitest';
import { generateOverworld } from '../src/game/overworld';
import { ENEMY_BY_ID } from '../src/game/enemies';
import { World, makeSlot, newRunState } from '../src/game/combat';

const d = generateOverworld();

describe('carica dei colpi', () => {
  it('mentre carica l’eroe non prende danni né stati, poi torna colpibile', () => {
    const w = new World(d, [makeSlot('bruno', 5, 'base', undefined, { skill: 'incudine' })], 1, newRunState());
    w.units = w.units.filter((x) => x.team !== 'mostri');
    const h = w.hero;
    const f = w.spawnEnemy(ENEMY_BY_ID.lupo, h.x, h.z + 1.5);
    f.awake = true;
    w.input.skill = true;
    let charged = false;
    for (let i = 0; i < 30 && !charged; i++) {
      w.step(1 / 60);
      charged = !!h.cast;
    }
    expect(charged).toBe(true);
    const hp = h.hp;
    const evs: string[] = [];
    while (h.cast) {
      expect(w.damage(f, h, 500)).toBe(0);
      w.step(1 / 60);
      evs.push(...w.events.map((e) => e.k));
      w.events.length = 0;
    }
    expect(h.hp).toBe(hp);
    expect(h.stun).toBe(0);
    expect(evs).toContain('immune');
    // finita la carica si torna colpibili
    expect(w.damage(f, h, 500)).toBeGreaterThan(0);
  });
});
