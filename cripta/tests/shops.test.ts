import { describe, expect, it } from 'vitest';
import { generateOverworld, overworld } from '../src/game/overworld';
import { ENEMY_BY_ID } from '../src/game/enemies';
import { World, makeSlot, newRunState } from '../src/game/combat';
import { newProfile } from '../src/game/save';
import { MERCHANTS, SHOPS, buy, stock, type ShopId } from '../src/game/shops';
import { TECHNIQUES } from '../src/game/heroes';

const d = generateOverworld();

describe('negozi e mercanti', () => {
  it('ogni bottega ha un negoziante nel villaggio e ogni mercante è nella sua zona', () => {
    for (const id of Object.keys(SHOPS) as ShopId[]) {
      expect(d.npcs.some((n) => n.id === SHOPS[id].keeper) || (id.startsWith('av-') && overworld().npcs.some((n) => n.id === SHOPS[id].keeper)) || MERCHANTS.some((m) => m.shop === id), id).toBe(true);
      const p = newProfile();
      p.heroes.bruno = { level: 1, copies: 0, skins: ['base'], skin: 'base' } as never;
      expect(stock(id, p, { potions: 0, hero: 'bruno' }).length, id).toBeGreaterThan(0);
    }
    for (const m of MERCHANTS) {
      expect(TECHNIQUES[m.tech], m.tech).toBeTruthy();
      expect(d.npcs.some((n) => n.id === SHOPS[m.shop].keeper), m.shop).toBe(true);
    }
  });

  it('comprare toglie monete, dà la merce e non si compra due volte', () => {
    const p = newProfile();
    p.coins = 5000;
    const m = MERCHANTS[0];
    const r = buy(m.shop, m.tech, p, { potions: 0 });
    expect(typeof r).toBe('object');
    expect(p.grimoire).toContain(m.tech);
    expect(p.coins).toBe(5000 - m.price);
    expect(buy(m.shop, m.tech, p, { potions: 0 })).toBe('Ce l’hai già');
    p.coins = 0;
    expect(buy('erboristeria', 'pozione', p, { potions: 0 })).toBe('Monete insufficienti');
  });

  it('la pergamena costa sempre di più', () => {
    const p = newProfile();
    p.coins = 99999;
    const price = () => stock('emporio', p, { potions: 0 }).find((o) => o.id === 'pergamena')!.price;
    const a = price();
    buy('emporio', 'pergamena', p, { potions: 0 });
    expect(price()).toBeGreaterThan(a);
    expect(p.points).toBe(newProfile().points + 1);
  });
});

describe('attacco base ad area', () => {
  it('il colpo di Bruno ferisce anche i nemici vicini al bersaglio, una volta sola', () => {
    const w = new World(d, [makeSlot('bruno', 1, 'base')], 1, newRunState());
    w.units = w.units.filter((u) => u.team !== 'mostri');
    const h = w.hero;
    h.face = 0;
    const foes = [
      [1.2, 0],
      [1.9, 0.9],
      [2.0, -0.9],
    ].map(([dx, dz]) => {
      const u = w.spawnEnemy(ENEMY_BY_ID.lupo, h.x + dx, h.z + dz);
      u.awake = true;
      u.spd = 0;
      u.maxHp = u.hp = 99999;
      u.attackCd = 999;
      return u;
    });
    const far = w.spawnEnemy(ENEMY_BY_ID.lupo, h.x - 8, h.z);
    far.maxHp = far.hp = 99999;
    far.spd = 0;
    w.input.attackTap = true;
    const evs: string[] = [];
    for (let i = 0; i < 40; i++) {
      w.step(1 / 60);
      evs.push(...w.events.map((e) => e.k));
      w.events.length = 0;
    }
    for (const f of foes) expect(f.hp).toBeLessThan(99999);
    expect(far.hp).toBe(99999);
    expect(evs).toContain('urto');
  });
});

import { UNIQUES, uniquesOf } from '../src/game/uniques';
import { HEROES, skillOptions, heroById } from '../src/game/heroes';

describe('tecniche uniche', () => {
  it('ogni eroe ne ha due, e le usa solo lui', () => {
    for (const hd of HEROES) expect(uniquesOf(hd.id).length, hd.id).toBe(2);
    const all = UNIQUES.map((u) => u.id);
    for (const hd of HEROES) {
      const ids = skillOptions(hd, all).map((o) => o.ability.id);
      for (const u of UNIQUES) expect(ids.includes(u.id), `${hd.id} ${u.id}`).toBe(u.hero === hd.id);
    }
  });

  it('ognuna si carica, parte e colpisce (o protegge, o evoca)', () => {
    for (const u of UNIQUES) {
      const w = new World(d, [makeSlot(u.hero, 5, 'base', undefined, { skill2: u.id, grimoire: [u.id] })], 1, newRunState());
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
      expect(w.team[0].skillCd2, u.id).toBeGreaterThan(0);
      const hurt = foes.some((f) => f.hp < 99999 || f.dead);
      const helped = w.units.some((x) => x.kind === 'evocato') || h.shield > 0 || h.buffs.length > 0;
      expect(hurt || helped, `${u.id} (${heroById(u.hero).name})`).toBe(true);
    }
  });

  it('la Scuola d’armi mostra le tecniche dell’eroe in campo e le mette sul secondo tasto', () => {
    const p = newProfile();
    p.coins = 99999;
    p.fame = 10;
    p.heroes.tobia = { level: 1, copies: 0, skins: ['base'], skin: 'base' } as never;
    p.heroes.lia = { level: 1, copies: 0, skins: ['base'], skin: 'base' } as never;
    const techs = (hero: string) => stock('maestro', p, { potions: 0, hero }).map((o) => o.id).filter((id) => id !== 'allenamento');
    const a = techs('tobia');
    const b = techs('lia');
    expect(a).toEqual(uniquesOf('tobia').map((u) => u.id));
    expect(b).toEqual(uniquesOf('lia').map((u) => u.id));
    const r = buy('maestro', a[0], p, { potions: 0, hero: 'tobia' });
    expect(typeof r).toBe('object');
    expect(p.heroes.tobia.skill2).toBe(a[0]);
    expect(d.npcs.some((n) => n.id === 'corrado')).toBe(true);
  });
});
