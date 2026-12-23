import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { World, makeSlot, newRunState } from '../src/game/combat';
import { generateOverworld } from '../src/game/overworld';
import { ENEMY_BY_ID } from '../src/game/enemies';
import { BOSS_INTROS } from '../src/game/story';
import { COPIONI, FINE, SECONDI } from '../src/render/entrate';

const d = generateOverworld();

function mondo() {
  const w = new World(d, [makeSlot('bruno', 20, 'base')], 7, newRunState());
  w.units = w.units.filter((u) => u.team !== 'mostri');
  w.hero.x = 219.5;
  w.hero.z = 322.5;
  const b = w.spawnAt('boss-troll', 221.5, 322.5, 5);
  b.camp = -1;
  b.homeX = b.x;
  b.homeZ = b.z;
  b.awake = false;
  w.events.length = 0;
  return { w, b };
}

describe('le entrate in scena dei boss', () => {
  beforeEach(() => (World.durataEntrata = () => SECONDI.prima));
  afterEach(() => (World.durataEntrata = null));

  it('ogni boss ha il suo copione, e ce ne sono di tanti tipi', () => {
    const ids = Object.values(ENEMY_BY_ID).filter((e) => e.boss).map((e) => e.id);
    for (const id of ids) {
      expect(COPIONI[id], id).toBeTruthy();
      expect(BOSS_INTROS[id], id).toBeTruthy();
    }
    expect(new Set(ids.map((id) => COPIONI[id].mossa)).size).toBeGreaterThanOrEqual(10);
    expect(SECONDI.dopo).toBeLessThan(FINE * 0.6);
  });

  it('svegliandosi manda una sola entrata, sta fermo e non fa danni finché dura', () => {
    const { w, b } = mondo();
    w.wake(b);
    expect(w.events.filter((e) => e.k === 'entrata')).toHaveLength(1);
    const { x, z } = b;
    const hp = w.hero.hp;
    for (let i = 0; i < 60 * (SECONDI.prima - 0.1); i++) w.step(1 / 60);
    expect(b.x).toBe(x);
    expect(b.z).toBe(z);
    expect(w.hero.hp).toBeGreaterThanOrEqual(hp);
    for (let i = 0; i < 12; i++) w.step(1 / 60);
    expect(b.entra).toBe(0);
    // si addormenta e si risveglia: niente seconda scena
    w.events.length = 0;
    b.awake = false;
    w.wake(b);
    expect(w.events.some((e) => e.k === 'entrata')).toBe(false);
  });

  it('appena parte, nemmeno gli altri mostri feriscono gli eroi', () => {
    const { w, b } = mondo();
    const altro = w.spawnAt('topo', 220.5, 322.5, 5);
    w.wake(b);
    expect(w.damage(altro, w.hero, 50)).toBe(0);
  });

  it('chi salta la scena e colpisce il boss la chiude; finché tutti guardano niente lo tocca', () => {
    const { w, b } = mondo();
    w.wake(b);
    for (let i = 0; i < 60; i++) w.step(1 / 60);
    w.sheltered.add(w.team);
    const hp = b.hp;
    expect(w.damage(w.hero, b, 100)).toBe(0);
    expect(b.hp).toBe(hp);
    expect(b.entra).toBeGreaterThan(0);
    w.sheltered.delete(w.team);
    expect(w.damage(w.hero, b, 100)).toBeGreaterThan(0);
    expect(b.entra).toBe(0);
  });

  it('senza chi racconta la storia i boss si svegliano come sempre', () => {
    World.durataEntrata = null;
    const { w, b } = mondo();
    w.wake(b);
    expect(b.entra ?? 0).toBe(0);
    expect(w.events.some((e) => e.k === 'suono' && e.s === 'boss')).toBe(true);
  });
});
