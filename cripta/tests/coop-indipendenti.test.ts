import { describe, expect, it } from 'vitest';
import { overworld } from '../src/game/overworld';
import { ENEMY_BY_ID } from '../src/game/enemies';
import { World, makeSlot, newRunState, type GameEvent } from '../src/game/combat';
import { towerFloor } from '../src/game/tower';
import { eventiMiei } from '../src/net/coop';

const d = overworld();
const team = (ids: string[]) => ids.map((id) => makeSlot(id, 3, 'base'));
const due = () => {
  const w = new World(d, team(['bruno', 'lia']), 1, newRunState());
  w.units = w.units.filter((x) => x.team !== 'mostri');
  w.addPlayer2(team(['tobia', 'selene']));
  return w;
};
const passi = (w: World, n: number) => {
  for (let i = 0; i < n; i++) w.step(1 / 60);
};
const lontano = (w: World) => w.teleportP2(w.hero.x + 60, w.hero.z);

describe('in due, ognuno per conto suo', () => {
  it('viaggia solo chi usa la pietra', () => {
    const w = due();
    const { x, z } = w.hero;
    lontano(w);
    expect(Math.hypot(w.p2!.hero.x - x, w.p2!.hero.z - z)).toBeGreaterThan(40);
    expect([w.hero.x, w.hero.z]).toEqual([x, z]);
    const g = { x: w.p2!.hero.x, z: w.p2!.hero.z };
    w.rejoin(0, x + 10, z, 0);
    expect({ x: w.p2!.hero.x, z: w.p2!.hero.z }).toEqual(g);
  });

  it('se la squadra di chi ospita cade e si risveglia, l’amico resta dov’è con la sua vita', () => {
    const w = due();
    lontano(w);
    const h = w.p2!.hero;
    h.hp = 50;
    const { x, z } = h;
    w.restoreTeam(d.start.x + 0.5, d.start.y + 0.5);
    expect([w.p2!.hero.x, w.p2!.hero.z, w.p2!.hero.hp]).toEqual([x, z, 50]);
  });

  it('l’amico caduto lontano si rialza in un luogo sicuro, non accanto a chi ospita', () => {
    const w = due();
    w.hero.x = d.avamposti![0].def.x + 40.5;
    const p = d.avamposti!.find((a) => a.def.id === 'cenere') ?? d.avamposti![3];
    w.teleportP2(p.def.x + 25, p.def.y);
    for (let k = 0; k < 2; k++) {
      w.kill(w.p2!.hero, null);
      w.step(1 / 60);
    }
    passi(w, 60 * 9);
    const h = w.p2!.hero;
    expect(h.dead).toBe(false);
    expect(w.sicura(h.x, h.z)).toBe(true);
    expect(Math.hypot(h.x - w.hero.x, h.z - w.hero.z)).toBeGreaterThan(20);
  });

  it('pozioni e monete sono di ognuno: vicini si dividono le monete, lontani no', () => {
    const w = due();
    w.run.potions = 1;
    w.p2!.run.potions = 3;
    w.p2!.hero.hp = 1;
    w.p2!.input.potion = true;
    w.step(1 / 60);
    expect([w.run.potions, w.p2!.run.potions]).toEqual([1, 2]);
    const moneta = (x: number, z: number) => w.pickups.push({ id: 9e6 + w.pickups.length, kind: 'moneta', x, z, value: 5, t: 1, open: false });
    w.pickups = [];
    moneta(w.p2!.hero.x, w.p2!.hero.z);
    passi(w, 30);
    expect([w.coins, w.p2!.coins]).toEqual([5, 5]);
    lontano(w);
    moneta(w.p2!.hero.x, w.p2!.hero.z);
    passi(w, 30);
    expect([w.coins, w.p2!.coins]).toEqual([5, 10]);
  });

  it('cambiando mondo l’amico tiene pozioni, monete e fame', () => {
    const w = due();
    const t = w.p2!.team;
    w.p2!.run.potions = 3;
    w.p2!.coins = 7;
    w.needsOf(t).hunger = 40;
    w.removePlayer2(true);
    const w2 = new World(towerFloor(1, 5), w.team, 2, w.run);
    w2.addPlayer2(t, 0, true);
    expect([w2.p2!.run.potions, w2.p2!.coins, Math.round(w2.needsOf(t).hunger)]).toEqual([3, 7, 40]);
  });

  it('da solo nella Torre, le scale le prende l’amico e non l’eroe nascosto', () => {
    const w = new World(towerFloor(1, 5), team(['bruno']), 1, newRunState());
    w.units = w.units.filter((x) => x.team !== 'mostri');
    w.hostVia = true;
    w.sheltered.add(w.team);
    w.addPlayer2(team(['tobia']), 0, true);
    w.stairsOpen = true;
    const s = w.d.stairs;
    w.hero.x = s.x + 0.5;
    w.hero.z = s.y + 0.5;
    w.step(1 / 60);
    expect(w.state).toBe('gioco');
    w.hero.x = w.d.start.x + 0.5;
    w.hero.z = w.d.start.y + 0.5;
    w.p2!.hero.x = s.x + 0.5;
    w.p2!.hero.z = s.y + 0.5;
    w.step(1 / 60);
    expect(w.state).toBe('scale');
  });

  it('l’uccisione dell’amico è segnata come sua', () => {
    const w = due();
    const e = w.spawnEnemy(ENEMY_BY_ID.lupo, w.p2!.hero.x + 1, w.p2!.hero.z);
    w.events.length = 0;
    w.kill(e, w.p2!.hero);
    const u = w.events.find((x) => x.k === 'uccisione') as GameEvent & { p2?: boolean };
    expect(u.p2).toBe(true);
    expect(w.flipped).toBe(false);
  });

  it('lontani, a ognuno arrivano solo i suoi effetti', () => {
    const io = { x: 0, z: 0 };
    const altro = { x: 100, z: 0 };
    const ev = [
      { k: 'scuoti', amount: 1, p2: true },
      { k: 'uccisione', defId: 'lupo', x: 101, z: 0 },
      { k: 'suono', s: 'morte-mostro' },
      { k: 'uccisione', defId: 'ratto', x: 1, z: 0 },
      { k: 'casa', p2: true },
    ] as unknown as GameEvent[];
    const nomi = (l: GameEvent[]) => l.filter((e) => e.k === 'uccisione').map((e) => (e as { defId: string }).defId);
    const a = eventiMiei(ev, io, altro, false);
    expect(nomi(a)).toEqual(['ratto']);
    expect(a.some((e) => e.k === 'scuoti')).toBe(false);
    expect(a.some((e) => e.k === 'casa')).toBe(true);
    const b = eventiMiei(ev, altro, io, true);
    expect(nomi(b)).toEqual(['lupo']);
    expect(b.some((e) => e.k === 'scuoti')).toBe(true);
    expect(eventiMiei(ev, io, { x: 5, z: 0 }, false)).toBe(ev);
  });
});
