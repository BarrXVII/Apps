import { describe, expect, it } from 'vitest';
import { generateOverworld } from '../src/game/overworld';
import { ENEMY_BY_ID } from '../src/game/enemies';
import { World, makeSlot, newRunState } from '../src/game/combat';
import { furnishedHouse } from '../src/game/furniture';
import { addItem, cleanStash, countItem, stashDeposit, stashTake, INV_SLOTS, type Stack } from '../src/game/items';

const d = generateOverworld();
const team = (ids: string[]) => ids.map((id) => makeSlot(id, 3, 'base'));

describe('forziere senza fondo', () => {
  it('deposita pile intere senza limiti e riprende solo quello che entra', () => {
    const stash: Stack[] = [];
    const inv: Stack[] = [];
    addItem(inv, 'pane', 5);
    addItem(inv, 'mela', 2);
    expect(stashDeposit(stash, inv, 'pane')).toBe(5);
    expect(countItem(inv, 'pane')).toBe(0);
    // ben oltre lo spazio della bisaccia: il forziere tiene tutto in una pila
    for (let i = 0; i < 40; i++) {
      addItem(inv, 'pane', 10);
      stashDeposit(stash, inv, 'pane');
    }
    expect(stash.find((s) => s.id === 'pane')!.n).toBe(405);
    expect(stash.filter((s) => s.id === 'pane').length).toBe(1);
    // riprendere: si ferma quando la bisaccia è piena, il resto resta nel forziere
    const got = stashTake(stash, inv, 'pane');
    expect(got).toBeGreaterThan(0);
    expect(got + stash.find((s) => s.id === 'pane')!.n).toBe(405);
    expect(inv.length).toBeLessThanOrEqual(INV_SLOTS);
    // dal salvataggio: oggetti sconosciuti via, pile unite
    expect(cleanStash([{ id: 'pane', n: 3 }, { id: 'pane', n: 4 }, { id: 'boh', n: 2 }, { id: 'pozione', n: 1 }])).toEqual([{ id: 'pane', n: 7 }]);
  });

  it('in casa c’è il forziere, raggiungibile davanti al mobile', () => {
    const h = furnishedHouse({});
    const p = h.props.find((x) => x.kind === 'forziere')!;
    expect(p).toBeTruthy();
    expect(h.tiles[p.y * h.w + p.x]).toBe(1);
    expect(h.furniture.some((f) => f.tag === 'forziere')).toBe(true);
  });
});

describe('in due: menu e casa', () => {
  it('chi è in un menu non prende danni, il mondo va avanti', () => {
    const w = new World(d, team(['bruno', 'lia', 'nina']), 1, newRunState());
    w.units = w.units.filter((x) => x.team !== 'mostri');
    const h2 = w.addPlayer2(team(['tobia', 'selene', 'ada']));
    const f = w.spawnEnemy(ENEMY_BY_ID.lupo, h2.x + 0.8, h2.z);
    f.awake = true;
    w.sheltered.add(w.p2!.team);
    const hp = h2.hp;
    expect(w.damage(f, h2, 50)).toBe(0);
    expect(h2.hp).toBe(hp);
    // il primo giocatore invece sì (qualche colpo: alcuni eroi parano il primo)
    const hp1 = w.hero.hp;
    for (let i = 0; i < 3; i++) w.damage(f, w.hero, 50);
    expect(w.hero.hp).toBeLessThan(hp1);
    w.sheltered.delete(w.p2!.team);
    for (let i = 0; i < 3; i++) w.damage(f, h2, 50);
    expect(h2.hp).toBeLessThan(hp);
  });

  it('il secondo giocatore usa la porta e il forziere di casa, non gli altari', () => {
    const home = furnishedHouse({});
    const w = new World(home, team(['bruno', 'lia', 'nina']), 1, newRunState(), { safe: true });
    w.addPlayer2(team(['tobia', 'selene', 'ada']));
    const p = w.props.find((x) => x.kind === 'forziere')!;
    const h2 = w.p2!.hero;
    h2.x = p.x;
    h2.z = p.z + 0.3;
    w.events.length = 0;
    w.p2!.input.use = true;
    w.step(1 / 60);
    const ev = w.events.find((e) => e.k === 'mobile') as { k: string; what: string; p2?: boolean } | undefined;
    expect(ev?.what).toBe('forziere');
    expect(ev?.p2).toBe(true);
  });

  it('entrare in casa insieme conserva la vita dell’amico', () => {
    const out = new World(d, team(['bruno', 'lia', 'nina']), 1, newRunState());
    out.units = out.units.filter((x) => x.team !== 'mostri');
    out.addPlayer2(team(['tobia', 'selene', 'ada']));
    out.p2!.hero.hp = 77;
    out.step(1 / 60);
    const home = new World(furnishedHouse({}), out.team, 2, out.run, { safe: true });
    const p2 = out.p2!;
    home.addPlayer2(p2.team, p2.active, true);
    expect(home.p2!.hero.hp).toBe(77);
    expect(home.p2!.hero.defId).toBe('tobia');
  });
});
