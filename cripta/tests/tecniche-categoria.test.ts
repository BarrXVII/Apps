import { describe, expect, it } from 'vitest';
import { generateOverworld } from '../src/game/overworld';
import { ENEMY_BY_ID } from '../src/game/enemies';
import { World, makeSlot, newRunState } from '../src/game/combat';
import { CATEGORIES, HEROES, TECH_CAT, canUseTechnique, categoryOf } from '../src/game/heroes';
import { GRIMOIRE_COST } from '../src/game/quests';
import { CAT_TECHS } from '../src/game/uniques';

const d = generateOverworld();

describe('tecniche di categoria del Grimorio', () => {
  it('almeno 5 nuove tecniche per ogni categoria, tutte nel Grimorio', () => {
    for (const c of CATEGORIES) expect(CAT_TECHS.filter((u) => u.cat === c.id).length, c.id).toBeGreaterThanOrEqual(5);
    for (const u of CAT_TECHS) {
      expect(GRIMOIRE_COST[u.id], u.id).toBeGreaterThan(0);
      expect(TECH_CAT[u.id], u.id).toBe(u.cat);
    }
  });

  it('solo gli eroi della categoria giusta possono usarle', () => {
    for (const u of CAT_TECHS) for (const h of HEROES) expect(canUseTechnique(h, u.id), `${h.id} ${u.id}`).toBe(categoryOf(h) === u.cat);
  });

  it('ogni tecnica di categoria si carica, parte e fa effetto', () => {
    for (const u of CAT_TECHS) {
      const hd = HEROES.find((h) => categoryOf(h) === u.cat)!;
      const w = new World(d, [makeSlot(hd.id, 5, 'base', undefined, { skill2: u.id, grimoire: [u.id] })], 1, newRunState());
      expect(w.team[0].skill2?.id, u.id).toBe(u.id);
      w.units = w.units.filter((x) => x.team !== 'mostri');
      const h = w.hero;
      h.face = 0;
      const foes = [
        [0, 1.6],
        [0.8, 2.6],
        [-0.8, 3.2],
      ].map(([dx, dz]) => {
        const f = w.spawnEnemy(ENEMY_BY_ID.lupo, h.x + dx, h.z + dz);
        f.awake = true;
        f.spd = 0;
        f.maxHp = f.hp = 99999;
        f.attackCd = 999;
        return f;
      });
      w.input.skill2 = true;
      const evs: string[] = [];
      for (let i = 0; i < 240; i++) {
        w.step(1 / 60);
        evs.push(...w.events.map((e) => e.k));
        w.events.length = 0;
      }
      expect(evs, u.id).toContain('unico');
      const hurt = foes.some((f) => f.hp < 99999 || f.dead);
      const helped = w.units.some((x) => x.kind === 'evocato') || h.shield > 0 || h.buffs.length > 0;
      expect(hurt || helped, u.id).toBe(true);
    }
  });
});
