import { describe, expect, it } from 'vitest';
import { generateOverworld } from '../src/game/overworld';
import { ENEMY_BY_ID } from '../src/game/enemies';
import { World, makeSlot, newRunState } from '../src/game/combat';
import { HEROES, RARITIES, categoryOf, heroById } from '../src/game/heroes';
import { HERO_KITS, TECH_DEF_BY_ID, uniquesOf } from '../src/game/uniques';
import { SHOPS } from '../src/game/shops';
import { NPCS } from '../src/game/quests';

const d = generateOverworld();
const NEW = ['nerea', 'brando', 'cassio', 'dagna', 'sirio', 'zaira', 'thalassa', 'elios'];

function arena(id: string) {
  const w = new World(d, [makeSlot(id, 5, 'base')], 1, newRunState());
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
  const run = (frames: number) => {
    const evs: string[] = [];
    for (let i = 0; i < frames; i++) {
      w.step(1 / 60);
      evs.push(...w.events.map((e) => e.k));
      w.events.length = 0;
    }
    return evs;
  };
  return { w, h, foes, run };
}

describe('nuovi eroi', () => {
  it('due eroi nuovi per ogni rarità, nomi tutti diversi', () => {
    for (const r of RARITIES) expect(NEW.filter((id) => heroById(id).rarity === r).length, r).toBe(2);
    const names = HEROES.map((h) => h.name);
    expect(new Set(names).size).toBe(names.length);
    const npc = new Set(Object.values(NPCS).map((n) => n.name));
    for (const id of NEW) expect(npc.has(heroById(id).name), id).toBe(false);
  });

  it('abilità, suprema e colpo finale tutti loro, più due tecniche alla Scuola d’armi', () => {
    for (const id of NEW) {
      const def = heroById(id);
      for (const k of [def.skill.id, def.ultimate.id, def.finisher!]) {
        expect(TECH_DEF_BY_ID[k], `${id} ${k}`).toBeTruthy();
        expect(TECH_DEF_BY_ID[k].hero, `${id} ${k}`).toBe(id);
      }
      expect(uniquesOf(id).length, id).toBe(2);
      expect(categoryOf(def)).toBeTruthy();
    }
    expect(new Set(HERO_KITS.map((k) => k.id)).size).toBe(HERO_KITS.length);
  });

  it('l’abilità e la suprema si caricano, partono e fanno effetto', () => {
    for (const id of NEW) {
      for (const which of ['skill', 'ult'] as const) {
        const { w, h, foes, run } = arena(id);
        if (which === 'ult') w.team[0].ult = 999;
        w.input[which] = true;
        const evs = run(240);
        expect(evs, `${id} ${which}`).toContain('unico');
        const hurt = foes.some((f) => f.hp < 99999);
        const helped = h.shield > 0 || h.buffs.length > 0;
        expect(hurt || helped, `${id} ${which}`).toBe(true);
      }
    }
  });

  it('il terzo colpo della combo usa il colpo finale dell’eroe', () => {
    for (const id of NEW) {
      const { w, foes, run } = arena(id);
      const evs: { k: string; id?: string }[] = [];
      for (let i = 0; i < 300; i++) {
        w.input.attack = true;
        w.step(1 / 60);
        evs.push(...(w.events as { k: string; id?: string }[]));
        w.events.length = 0;
      }
      run(60);
      expect(
        evs.some((e) => e.k === 'unico' && e.id === heroById(id).finisher),
        id,
      ).toBe(true);
      expect(foes.some((f) => f.hp < 99999), id).toBe(true);
    }
  });

  it('la Galleria dei Ritratti è una bottega con il suo ritrattista', () => {
    expect(SHOPS.galleria.keeper).toBe('aurelio');
    expect(NPCS.aurelio.shop).toBe('galleria');
    expect(d.houses.some((h) => h.shop === 'galleria')).toBe(true);
    expect(d.npcs.some((n) => n.id === 'aurelio')).toBe(true);
  });
});
