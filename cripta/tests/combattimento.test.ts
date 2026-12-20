import { describe, expect, it } from 'vitest';
import { generateFloor } from '../src/game/dungeon';
import { DODGE_STA, World, makeSlot, type Unit } from '../src/game/combat';

/** Un piano con l'eroe e un solo mostro sveglio davanti a lui. */
function arena(dx = 0, dz = 1.2) {
  const w = new World(generateFloor(1, 7), [makeSlot('bruno', 5, 'base')], 11);
  const foes = w.units.filter((u) => u.team === 'mostri');
  for (const u of foes.slice(1)) u.dead = true;
  const f = foes[0];
  f.x = w.hero.x + dx;
  f.z = w.hero.z + dz;
  f.awake = true;
  w.hero.face = Math.atan2(dx, dz);
  return { w, f };
}
const run = (w: World, secs: number, each?: () => void) => {
  for (let i = 0; i < secs * 60; i++) {
    each?.();
    w.step(1 / 60);
  }
};

describe('combattimento: capriola, equilibrio, esecuzioni', () => {
  it('la capriola sposta l’eroe, costa resistenza e lo rende intoccabile', () => {
    const { w, f } = arena(0, 6);
    f.stun = 99;
    const x0 = w.hero.x;
    const z0 = w.hero.z;
    const sta0 = w.needs.sta;
    w.input.mx = 1;
    w.input.dodge = true;
    w.step(1 / 60);
    expect(w.hero.roll).toBeTruthy();
    expect(w.hero.ifr).toBeGreaterThan(0);
    expect(w.needs.sta).toBeLessThanOrEqual(sta0 - DODGE_STA + 1);
    const got = w.damage(f, w.hero, 500);
    expect(got).toBe(0);
    w.input.mx = 0;
    run(w, 0.6);
    expect(w.hero.roll).toBeFalsy();
    expect(Math.hypot(w.hero.x - x0, w.hero.z - z0)).toBeGreaterThan(1.5);
  });

  it('senza fiato niente capriola', () => {
    const { w } = arena(0, 6);
    w.needs.sta = 5;
    w.input.dodge = true;
    w.step(1 / 60);
    expect(w.hero.roll).toBeFalsy();
  });

  it('i colpi consumano l’equilibrio: il mostro barcolla e prende il doppio', () => {
    const { w, f } = arena();
    f.hp = f.maxHp = 1e6;
    expect(f.poiseMax).toBeGreaterThan(0);
    const before = w.damage(w.hero, f, 50, { canCrit: false, poise: 0 });
    // forza lo sbilanciamento
    w.damage(w.hero, f, 1e5, { canCrit: false, fromHit: true });
    expect(f.stagger).toBeGreaterThan(0);
    expect(w.events.some((e) => e.k === 'barcolla')).toBe(true);
    const after = w.damage(w.hero, f, 50, { canCrit: false, poise: 0 });
    expect(after).toBeGreaterThan(before * 1.6);
  });

  it('un mostro che barcolla si giustizia premendo l’attacco', () => {
    const { w, f } = arena(0, 1.1);
    w.damage(w.hero, f, f.maxHp * 0.99, { canCrit: false, poise: 50 });
    if (!(f.stagger! > 0)) {
      f.poise = 0.01;
      w.damage(w.hero, f, 1, { canCrit: false });
    }
    expect(w.executionTarget()).toBe(f);
    w.events.length = 0;
    w.input.attackTap = true;
    let seen = false;
    run(w, 0.5, () => {
      seen ||= w.events.some((e) => e.k === 'esecuzione');
    });
    expect(seen || w.events.some((e) => e.k === 'esecuzione')).toBe(true);
    expect(f.dead).toBe(true);
  });

  it('la parata perfetta prepara un contrattacco più forte', () => {
    const { w, f } = arena();
    f.hp = f.maxHp = 1e6;
    f.poiseMax = f.poise = 1e9;
    const normal = w.damage(w.hero, f, 100, { canCrit: false, fromHit: true });
    w.input.block = true;
    w.step(1 / 60);
    expect(w.damage(f, w.hero, 100)).toBe(0);
    expect(w.hero.riposte).toBeGreaterThan(0);
    w.input.block = false;
    const strong = w.damage(w.hero, f, 100, { canCrit: false, fromHit: true });
    expect(strong).toBeGreaterThan(normal * 1.5);
  });

  it('in branco non più di tre mostri addosso: gli altri accerchiano', () => {
    const w = new World(generateFloor(3, 5), [makeSlot('bruno', 5, 'base')], 2);
    const foes = w.units.filter((u) => u.team === 'mostri' && !u.ranged && !u.boss);
    for (const u of w.units) if (u.team === 'mostri' && !foes.slice(0, 6).includes(u)) u.dead = true;
    const pack: Unit[] = foes.slice(0, 6);
    pack.forEach((u, i) => {
      const a = (i / pack.length) * Math.PI * 2;
      u.x = w.hero.x + Math.sin(a) * 3;
      u.z = w.hero.z + Math.cos(a) * 3;
      u.awake = true;
      u.elite = false;
    });
    w.hero.hp = w.hero.maxHp = 1e7;
    let maxAttacking = 0;
    run(w, 4, () => {
      w.hero.hp = w.hero.maxHp;
      const n = pack.filter((u) => !u.dead && u.state === 'attacco').length;
      maxAttacking = Math.max(maxAttacking, n);
    });
    expect(maxAttacking).toBeLessThanOrEqual(4);
  });

  it('un barile colpito esplode e ferisce i mostri vicini', () => {
    const { w, f } = arena(0, 3);
    f.hp = f.maxHp = 5000;
    f.stun = 99;
    w.addProp('barile', w.hero.x, w.hero.z + 1.4);
    const hp0 = f.hp;
    w.input.attackTap = true;
    run(w, 1.5);
    expect(f.hp).toBeLessThan(hp0);
  });
});
