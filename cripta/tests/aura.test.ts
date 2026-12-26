import { describe, expect, it } from 'vitest';
import { VILLAGE, VILLAGE_R, generateOverworld, regionOf } from '../src/game/overworld';
import { ENEMY_BY_ID, WANDERERS } from '../src/game/enemies';
import { World, makeSlot, newRunState } from '../src/game/combat';
import { AURA, auraAt, auraRoute, auraSpecial, resetAura } from '../src/game/aura';
import { BARRU, VILLAGE_KEEP, barruAt, routeAt, type BarruCtx } from '../src/game/barru';
import { ERRANTI } from '../src/game/erranti';
import { tileAt, FLOOR } from '../src/game/dungeon';
import { bossGear } from '../src/game/gear';
import { BOSS_INTROS } from '../src/game/story';
import { AVAMPOSTI, distanza } from '../src/game/avamposti';

const d = generateOverworld();

describe('Avrà Aura: il giro', () => {
  const r = auraRoute(d);
  it('sul prato a sud, vicino al villaggio ma fuori, continuo e su terra libera', () => {
    expect(r.len).toBeGreaterThan(50);
    for (const [x, z] of r.pts) expect(regionOf(d, x, z)).toBe('prati');
    for (let i = 0; i < r.pts.length; i++) {
      const [x, z] = r.pts[i];
      if (i) expect(Math.hypot(x - r.pts[i - 1][0], z - r.pts[i - 1][1])).toBeLessThan(4.5);
      expect(tileAt(d, Math.floor(x), Math.floor(z))).toBe(FLOOR);
      for (const a of AVAMPOSTI) expect(distanza(a, x, z)).toBeGreaterThan(3);
    }
    for (let s = 0; s < r.len; s += 0.7) {
      const p = routeAt(r, s);
      expect(Math.hypot(p.x - VILLAGE.x - 0.5, p.z - VILLAGE.y - 0.5)).toBeGreaterThan(VILLAGE_KEEP);
      expect(p.z).toBeGreaterThan(VILLAGE.y);
      expect(Math.hypot(p.x - VILLAGE.x, p.z - VILLAGE.y)).toBeLessThan(VILLAGE_R + 50);
    }
  });
  it('non è il giro di Barrù: quasi sempre stanno lontani', () => {
    let vicini = 0, n = 0;
    for (let t = 0; t < 4000; t += 10, n++) {
      const a = auraAt(d, t), b = barruAt(d, t);
      if (Math.hypot(a.x - b.x, a.z - b.z) < 25) vicini++;
    }
    expect(vicini / n).toBeLessThan(0.15);
  });
});

describe('Avrà Aura: nel mondo', () => {
  function mondo(t = 500) {
    const w = new World(d, [makeSlot('bruno', 30, 'base')], 7, newRunState());
    w.units = w.units.filter((u) => u.team !== 'mostri');
    w.roamClock = () => t;
    w.erranteBack = () => true;
    return w;
  }
  it('è un boss errante completo: presentazione e felpa sua', () => {
    expect(WANDERERS.map((b) => b.id)).toContain(AURA);
    expect(ENEMY_BY_ID[AURA].name).toMatch(/^Avrà Aura,/);
    expect(BOSS_INTROS[AURA]).toBeTruthy();
    expect(bossGear(AURA)?.slot).toBe('armatura');
    expect(ERRANTI).toHaveLength(2);
  });
  it('compaiono tutti e due, e battere uno non toglie l’altro', () => {
    const w = mondo();
    w.step(1.1);
    const vivi = () => w.units.filter((u) => !u.dead && (u.defId === AURA || u.defId === BARRU)).map((u) => u.defId).sort();
    expect(vivi()).toEqual([AURA, BARRU]);
    w.erranteBack = (id) => id === BARRU;
    w.kill(w.units.find((u) => u.defId === AURA)!, null);
    expect(w.events.some((e) => e.k === 'gigante' && e.what === 'caduta' && e.chi === AURA)).toBe(true);
    w.step(1.1);
    expect(vivi()).toEqual([BARRU]);
  });
  it('chi esce dal villaggio a sud lo vede comparire', () => {
    const w = mondo(0);
    let t = 0;
    w.roamClock = () => t;
    w.hero.x = VILLAGE.x;
    w.hero.z = VILLAGE.y + VILLAGE_R + 2;
    for (; t < 260 && !w.units.some((u) => u.defId === AURA); t += 1.1) w.step(1.1);
    expect(w.units.some((u) => u.defId === AURA)).toBe(true);
  });
  it('se Barrù sta già combattendo lì vicino, non si sveglia', () => {
    const w = mondo();
    w.step(1.1);
    const a = w.units.find((u) => u.defId === AURA)!, b = w.units.find((u) => u.defId === BARRU)!;
    w.hero.x = a.x + 6;
    w.hero.z = a.z;
    w.hero.hp = w.hero.maxHp = 1e7;
    b.x = a.x + 15;
    b.z = a.z;
    b.awake = true;
    w.step(0.05);
    expect(a.awake).toBe(false);
    b.dead = true;
    w.step(0.05);
    expect(a.awake).toBe(true);
  });
});

describe('Avrà Aura: i colpi', () => {
  it('ogni colpo è avvisato almeno 0,8 s prima, e il pallone tocca terra dove e quando fa male', () => {
    resetAura();
    for (const k of [0.9, 0.5, 0.2])
      for (const move of [0, 0, 1, 0, 1]) {
        const zone: { kind: string; x: number; z: number; delay?: number; dmg?: number }[] = [];
        let pts: [number, number, number][] = [];
        const c: BarruCtx = {
          atk: 60, move, enraged: true, t: { x: 4, z: 0 },
          u: { id: 78, x: 0, z: 0, hp: 1000 * k, maxHp: 1000, dirX: 1, dirZ: 0, face: 0, state: 'idle', stateT: 0 },
          rng: { range: (a, b) => (a + b) / 2, next: () => 0.3 },
          zone: (z) => zone.push(z), palla: (p) => (pts = p),
          ring: () => {}, minion: () => {}, aimAt: () => {}, text: () => {}, shake: () => {}, fx: () => {}, later: () => {},
        };
        auraSpecial(c);
        expect(zone.length).toBeGreaterThan(0);
        for (const z of zone) if (z.dmg) expect(z.delay ?? 0).toBeGreaterThanOrEqual(0.8);
        for (const [x, z, t] of pts) expect(zone.some((q) => q.x === x && q.z === z && q.delay === t && q.dmg)).toBe(true);
        for (let i = 1; i < pts.length; i++) expect(pts[i][2]).toBeGreaterThan(pts[i - 1][2]);
      }
  });
});
