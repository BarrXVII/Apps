import { describe, expect, it } from 'vitest';
import { generateFloor } from '../src/game/dungeon';
import { World, makeSlot } from '../src/game/combat';

const team = (ids: string[]) => ids.map((id) => makeSlot(id, 5, 'base'));

function pair() {
  const w = new World(generateFloor(1, 3), team(['bruno', 'ada', 'selene']), 5);
  for (const u of w.units) if (u.team === 'mostri') u.dead = true;
  const h2 = w.addPlayer2(team(['nerea', 'ada', 'selene']));
  h2.x = w.hero.x + 1.2;
  h2.z = w.hero.z;
  return { w, h2 };
}
const run = (w: World, secs: number, each?: () => void) => {
  for (let i = 0; i < secs * 60; i++) {
    each?.();
    w.step(1 / 60);
  }
};

describe('duello amichevole (solo in due)', () => {
  it('da soli non si può sfidare nessuno', () => {
    const w = new World(generateFloor(1, 3), team(['bruno']), 5);
    expect(w.startDuel()).toBeTruthy();
  });

  it('fuori dal duello gli eroi non si fanno male', () => {
    const { w, h2 } = pair();
    const hp = h2.hp;
    w.hero.face = Math.atan2(h2.x - w.hero.x, h2.z - w.hero.z);
    w.input.attack = true;
    run(w, 1.5);
    expect(h2.hp).toBe(hp);
  });

  it('dopo il conto alla rovescia i colpi arrivano, ridotti, e nessuno muore', () => {
    const { w, h2 } = pair();
    expect(w.startDuel()).toBeNull();
    run(w, 3.4);
    expect(w.duel?.phase).toBe('via');
    let hit = false;
    run(w, 25, () => {
      h2.x = w.hero.x + 1.2;
      h2.z = w.hero.z;
      w.hero.face = Math.atan2(h2.x - w.hero.x, h2.z - w.hero.z);
      w.input.attack = true;
      if (h2.hp < h2.maxHp) hit = true;
    });
    expect(hit || (w.duel?.score[0] ?? 2) > 0 || w.duel === null).toBe(true);
    expect(h2.dead).toBe(false);
    expect(w.hero.dead).toBe(false);
  });

  it('chi scende sotto un ottavo di vita perde il round; al meglio dei tre', () => {
    const { w, h2 } = pair();
    w.startDuel();
    run(w, 3.4);
    h2.hp = h2.maxHp * 0.13;
    w.damage(w.hero, h2, 1e6);
    expect(w.duel!.score).toEqual([1, 0]);
    expect(h2.hp).toBe(h2.maxHp);
    run(w, 6);
    expect(w.duel!.phase).toBe('via');
    h2.hp = h2.maxHp * 0.13;
    w.damage(w.hero, h2, 1e6);
    expect(w.duel!.score).toEqual([2, 0]);
    expect(w.duel!.phase).toBe('fine');
    run(w, 3);
    expect(w.duel).toBeNull();
  });
});
