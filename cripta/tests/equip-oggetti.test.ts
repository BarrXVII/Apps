import { describe, expect, it } from 'vitest';
import { GEAR, GEAR_BY_ID, SLOTS } from '../src/game/gear';
import { INV_SLOTS, ITEM_BY_ID, addItem, countItem, rollLoot, stashPut } from '../src/game/items';
import { equipPiece, loadProfile, newProfile, type Profile } from '../src/game/save';
import { makeSlot } from '../src/game/combat';
import { Rng } from '../src/game/rng';

const hero = (p: Profile, id: string) => (p.heroes[id] = { level: 1, copies: 0, skins: ['base'], skin: 'base' });
/** dove sta un pezzo: quante volte compare fra bisaccia, forziere ed eroi */
const places = (p: Profile, id: string) =>
  countItem(p.inv, id) + p.stash.filter((s) => s.id === id).reduce((a, s) => a + s.n, 0) + Object.values(p.heroes).filter((o) => SLOTS.some((k) => o[k] === id)).length;

describe('armature come oggetti della bisaccia', () => {
  it('ogni posto ha almeno cinque pezzi, e ogni pezzo è un oggetto da una casella', () => {
    for (const s of SLOTS) expect(GEAR.filter((g) => g.slot === s).length).toBeGreaterThanOrEqual(5);
    for (const g of GEAR) {
      const it = ITEM_BY_ID[g.id];
      expect(it?.kind).toBe('equip');
      expect(it.stack).toBe(1);
    }
  });

  it('i bauli non lasciano pezzi a caso fra le cibarie', () => {
    const rng = new Rng(7);
    for (let i = 0; i < 400; i++) for (const s of rollLoot(1 + (i % 12), () => rng.next(), i % 3 === 0).items) expect(ITEM_BY_ID[s.id].gear).toBeUndefined();
  });

  it('indossare e togliere: il pezzo sta sempre in un posto solo e le statistiche tornano identiche', () => {
    const p = newProfile();
    hero(p, 'lia');
    p.team = ['lia'];
    // tre pezzi per posto: quelli in più finiscono nel forziere
    const pieces = SLOTS.flatMap((k) => GEAR.filter((g) => g.slot === k).slice(0, 3));
    for (const g of pieces) {
      p.gear.push(g.id);
      if (!addItem(p.inv, g.id, 1)) stashPut(p.stash, g.id, 1);
    }
    const before = makeSlot('lia', 1, 'base', undefined, { gear: [] }).stats;
    for (const g of pieces) {
      const n = p.inv.length;
      expect(equipPiece(p, 'lia', g.slot, g.id)).toBeNull();
      expect(p.heroes.lia[g.slot]).toBe(g.id);
      expect(places(p, g.id)).toBe(1);
      expect(p.inv.length).toBeLessThanOrEqual(Math.max(n, INV_SLOTS));
    }
    for (const s of SLOTS) expect(equipPiece(p, 'lia', s, null)).toBeNull();
    for (const g of pieces) expect(places(p, g.id)).toBe(1);

    const after = makeSlot('lia', 1, 'base', undefined, { gear: SLOTS.map((k) => GEAR_BY_ID[p.heroes.lia[k] ?? '']) }).stats;
    expect(after).toEqual(before);
  });

  it('togliere con la bisaccia piena non perde il pezzo', () => {
    const p = newProfile();
    hero(p, 'lia');
    p.team = ['lia'];
    const g = GEAR.find((x) => x.slot === 'elmo')!;
    p.gear.push(g.id);
    addItem(p.inv, g.id, 1);
    expect(equipPiece(p, 'lia', 'elmo', g.id)).toBeNull();
    while (p.inv.length < INV_SLOTS) addItem(p.inv, 'mela', 10);
    expect(equipPiece(p, 'lia', 'elmo', null)).toMatch(/piena/);
    expect(p.heroes.lia.elmo).toBe(g.id);
    expect(places(p, g.id)).toBe(1);
  });

  it('un pezzo dato a un altro eroe passa da lui senza doppioni', () => {
    const p = newProfile();
    hero(p, 'lia');
    hero(p, 'bruno');
    const g = GEAR.find((x) => x.slot === 'anello')!;
    p.gear.push(g.id);
    addItem(p.inv, g.id, 1);
    equipPiece(p, 'lia', 'anello', g.id);
    expect(equipPiece(p, 'bruno', 'anello', g.id)).toBeNull();
    expect(p.heroes.lia.anello).toBeUndefined();
    expect(p.heroes.bruno.anello).toBe(g.id);
    expect(places(p, g.id)).toBe(1);
  });

  it('un salvataggio vecchio: i pezzi non indossati entrano nella bisaccia, i doppioni spariscono', () => {
    const old = newProfile() as Profile & { gearInv?: boolean };
    delete old.gearInv;
    old.heroes = { lia: { level: 1, copies: 0, skins: ['base'], skin: 'base', elmo: 'elmo-ferro', anello: 'anello-rame' }, bruno: { level: 1, copies: 0, skins: ['base'], skin: 'base', elmo: 'elmo-ferro' } };
    old.team = ['lia', 'bruno'];
    old.gear = ['elmo-ferro', 'anello-rame', 'giubba-cuoio', 'anello-vita'];
    old.inv = [];
    const p = loadProfile({ getItem: () => JSON.stringify(old) });
    for (const id of old.gear) expect(places(p, id)).toBe(1);
    expect(countItem(p.inv, 'giubba-cuoio')).toBe(1);
    expect(countItem(p.inv, 'anello-vita')).toBe(1);
    expect(countItem(p.inv, 'elmo-ferro')).toBe(0);
    expect(p.gearInv).toBe(true);
    // ricaricare non rimette i pezzi una seconda volta
    const again = loadProfile({ getItem: () => JSON.stringify(p) });
    for (const id of old.gear) expect(places(again, id)).toBe(1);
  });
});
