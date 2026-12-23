import { describe, expect, it } from 'vitest';
import { ARMI, ARMA_BY_ID } from '../src/game/weapons';
import { GEAR, GEAR_BY_ID } from '../src/game/gear';
import { MATS, matCount } from '../src/game/materials';
import { upgradeCost } from '../src/game/forge';
import { ITEM_BY_ID, countItem } from '../src/game/items';
import { newProfile, loadProfile, saveProfile } from '../src/game/save';
import { talk } from '../src/game/quests';
import { merceDi } from '../src/game/mercanti';
import { buyBack, buybackList, cleanVenduti, gearPrice, matPrice, sellGear, sellMat, sellWeapon, venduto, weaponPrice, wearer } from '../src/game/vendita';

const hero = (x = {}) => ({ level: 1, copies: 0, skin: 'base', skins: ['base'], ...x }) as never;

describe('vendere a Gualtiero', () => {
  it('ogni cosa ha un prezzo, sempre ben sotto a quanto costa (anche con lo sconto)', () => {
    const p = newProfile();
    for (const a of ARMI) {
      expect(weaponPrice(p, a.id), a.id).toBeGreaterThan(0);
      if ('price' in a.from) expect(weaponPrice(p, a.id), a.id).toBeLessThan(a.from.price * 0.6);
    }
    for (const g of GEAR) expect(gearPrice(g.id), g.id).toBeGreaterThan(0);
    for (const m of MATS) expect(matPrice(m.id), m.id).toBeGreaterThan(0);
    for (const o of ['av-forgia', 'av-accessori'].flatMap((s) => merceDi(s as never, p, { potions: 0 } as never))) {
      const [k, id] = o.id.split(':');
      if (k === 'mat') expect(matPrice(id), id).toBeLessThan(o.price * 0.6);
      if (k === 'gear') expect(gearPrice(id), id).toBeLessThan(o.price * 0.6);
    }
    expect(ARMI.some((a) => GEAR_BY_ID[a.id])).toBe(false);
  });

  it('forgiare e rivendere non rende mai', () => {
    for (const a of ARMI) {
      let spent = 0;
      for (let lv = 1; lv <= 5; lv++) {
        spent += upgradeCost(a, lv).coins;
        const gain = weaponPrice({ forgia: { [a.id]: { lv, gems: [] } } }, a.id) - weaponPrice({}, a.id);
        expect(gain).toBeLessThan(spent * 0.6);
      }
    }
  });

  it('un’arma venduta sparisce da chi la usa, le gemme tornano, e si ricompra com’era', () => {
    const p = newProfile();
    const id = ARMI[0].id;
    p.armi = [id];
    p.heroes = { bruno: hero({ arma: id }) };
    p.forgia = { [id]: { lv: 2, el: 'fuoco', gems: ['rubino'] } };
    const c = p.coins;
    expect(wearer(p, id)).toBe('bruno');
    const got = sellWeapon(p, id);
    expect(p.coins).toBe(c + got);
    expect(p.armi).toEqual([]);
    expect(p.heroes.bruno.arma).toBeUndefined();
    expect(p.forgia).toBeUndefined();
    expect(matCount(p, 'rubino')).toBe(1);
    expect(venduto(p, id)).toBe(true);
    expect(sellWeapon(p, id)).toBe(0);
    expect(buyBack(p, id)).toBeNull();
    expect(p.coins).toBe(c);
    expect(p.forgia![id]).toEqual({ lv: 2, el: 'fuoco', gems: [''] });
    expect(buyBack(p, id)).not.toBeNull();
  });

  it('un’armatura si vende da addosso, bisaccia o forziere e torna una volta sola', () => {
    const [a, b, c] = GEAR.map((g) => g.id);
    const p = newProfile();
    p.gear = [a, b, c];
    p.heroes = { bruno: hero({ [GEAR_BY_ID[a].slot]: a }) };
    p.inv = [{ id: b, n: 1 }];
    p.stash = [{ id: c, n: 1 }];
    for (const id of [a, b, c]) expect(sellGear(p, id)).toBe(gearPrice(id));
    expect([p.gear, p.inv, p.stash]).toEqual([[], [], []]);
    expect(wearer(p, a)).toBeNull();
    expect(buybackList(p)).toEqual([c, b, a]);
    p.coins = 0;
    expect(buyBack(p, a)).toBe('Monete insufficienti');
    p.coins = 9999;
    expect(buyBack(p, a)).toBeNull();
    expect(countItem(p.inv, a)).toBe(1);
    expect(ITEM_BY_ID[a]).toBeTruthy();
  });

  it('i materiali si vendono a pezzi, mai più di quelli che hai', () => {
    const p = newProfile();
    p.mat = { quarzo: 12 };
    const c = p.coins;
    expect(sellMat(p, 'quarzo', 10)).toBe(10 * matPrice('quarzo'));
    expect(sellMat(p, 'quarzo', 99)).toBe(2 * matPrice('quarzo'));
    expect(sellMat(p, 'quarzo', 1)).toBe(0);
    expect(sellMat(p, 'rubino', -3)).toBe(0);
    expect(p.coins).toBe(c + 12 * matPrice('quarzo'));
  });

  it('il venduto resta nel salvataggio e i dati storti si scartano', () => {
    const p = newProfile();
    const id = ARMI[1].id;
    p.armi = [id];
    sellWeapon(p, id);
    let raw = '';
    saveProfile(p, { setItem: (_: string, v: string) => (raw = v) } as never);
    const q = loadProfile({ getItem: () => raw } as never);
    expect(q.venduti).toEqual(p.venduti);
    expect(q.armi).toEqual([]);
    expect(cleanVenduti({ boh: { n: 1 }, [id]: { n: 5 } }, [id], [])).toBeUndefined();
    expect(cleanVenduti({ [id]: { n: -5 } }, [], [])![id].n).toBe(weaponPrice({}, id));
    expect(cleanVenduti({ [id]: null }, [], [])).toBeUndefined();
    expect(ARMA_BY_ID[id]).toBeTruthy();
  });

  it('Gualtiero lo propone quando ci parli', () => {
    expect(talk(newProfile(), 'fabbro').choices.some((c) => c.kind === 'vendi')).toBe(true);
  });
});
