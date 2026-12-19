import { describe, expect, it } from 'vitest';
import { generateOverworld } from '../src/game/overworld';
import { ENEMY_BY_ID } from '../src/game/enemies';
import { World, makeSlot, newRunState } from '../src/game/combat';

const d = generateOverworld();
const team = (ids: string[]) => ids.map((id) => makeSlot(id, 3, 'base'));

describe('due giocatori', () => {
  it('il secondo giocatore entra, si muove e attacca con la sua squadra', () => {
    const w = new World(d, team(['bruno', 'lia', 'nina']), 1, newRunState());
    w.units = w.units.filter((x) => x.team !== 'mostri');
    const h2 = w.addPlayer2(team(['tobia', 'selene', 'ada']));
    expect(h2.defId).toBe('tobia');
    expect(w.slotOf(h2).def.id).toBe('tobia');
    expect(w.slotOf(w.hero).def.id).toBe('bruno');
    const x0 = h2.x;
    w.p2!.input.mx = 1;
    for (let i = 0; i < 30; i++) w.step(1 / 60);
    expect(h2.x).toBeGreaterThan(x0 + 0.5);
    // il primo giocatore non si è mosso
    w.p2!.input.mx = 0;
    const f = w.spawnEnemy(ENEMY_BY_ID.lupo, h2.x + Math.sin(h2.face) * 1.1, h2.z + Math.cos(h2.face) * 1.1);
    f.awake = true;
    f.spd = 0;
    f.attackCd = 999;
    f.maxHp = f.hp = 99999;
    w.p2!.input.attack = true;
    for (let i = 0; i < 90; i++) w.step(1 / 60);
    expect(f.hp).toBeLessThan(99999);
    // l'abilità del secondo giocatore usa la sua carta
    w.p2!.input.attack = false;
    w.p2!.input.skill = true;
    const evs: { k: string; p2?: boolean }[] = [];
    for (let i = 0; i < 90; i++) {
      w.step(1 / 60);
      evs.push(...w.events);
      w.events.length = 0;
    }
    expect(w.p2!.team[0].skillCd).toBeGreaterThan(0);
    expect(w.team[0].skillCd).toBe(0);
    expect(evs.some((e) => e.k === 'abilita' && e.p2)).toBe(true);
    expect(evs.some((e) => e.k === 'abilita' && !e.p2)).toBe(false);
  });

  it('il secondo giocatore può cambiare eroe, cadere e tornare in piedi', () => {
    const w = new World(d, team(['bruno', 'lia', 'nina']), 1, newRunState());
    w.units = w.units.filter((x) => x.team !== 'mostri');
    w.addPlayer2(team(['tobia', 'selene', 'lia']));
    w.p2!.input.swap = 1;
    w.step(1 / 60);
    expect(w.p2!.hero.defId).toBe('selene');
    expect(w.hero.defId).toBe('bruno');
    // tutta la sua squadra cade: la partita continua e lui torna dopo qualche secondo
    for (let k = 0; k < 3; k++) {
      const h = w.p2!.hero;
      w.kill(h, null);
      w.step(1 / 60);
    }
    expect(w.state).toBe('gioco');
    expect(w.p2!.hero.dead).toBe(true);
    for (let i = 0; i < 60 * 9; i++) w.step(1 / 60);
    expect(w.p2!.hero.dead).toBe(false);
    expect(w.p2!.team.every((s) => s.alive)).toBe(true);
  });

  it('i mostri inseguono l’eroe più vicino', () => {
    const w = new World(d, team(['bruno']), 1, newRunState());
    w.units = w.units.filter((x) => x.team !== 'mostri');
    const h2 = w.addPlayer2(team(['tobia']));
    h2.x = w.hero.x + 8;
    const f = w.spawnEnemy(ENEMY_BY_ID.lupo, h2.x + 3, h2.z);
    f.awake = true;
    for (let i = 0; i < 60; i++) w.step(1 / 60);
    expect(Math.abs(f.x - h2.x)).toBeLessThan(3);
  });
});
