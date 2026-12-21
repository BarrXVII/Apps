import { describe, expect, it } from 'vitest';
import { allFloorReachable, FLOOR } from '../src/game/dungeon';
import { cleanTowerRecord, floorReward, guardianDown, isGuardianFloor, logClimb, newTowerRecord, reachFloor, startFloors, towerFloor, towerGuardian, towerTheme } from '../src/game/tower';
import { loadProfile } from '../src/game/save';

describe('Torre dell’Infinito', () => {
  it('i piani si generano, si attraversano e hanno i colori della torre', () => {
    for (const f of [1, 2, 4, 6, 9, 13, 21, 37]) {
      const d = towerFloor(f, 12345);
      expect(allFloorReachable(d, d.start.x, d.start.y), `piano ${f}`).toBe(true);
      expect(d.theme.id.startsWith('torre-')).toBe(true);
      // i barili stanno su caselle libere e non chiudono passaggi
      for (const p of d.props.filter((p) => p.kind === 'barile')) expect(d.tiles[p.y * d.w + p.x]).toBe(FLOOR);
    }
  });

  it('ogni cinque piani c’è un custode, ogni dieci cambia volto', () => {
    expect(isGuardianFloor(5)).toBe(true);
    expect(isGuardianFloor(6)).toBe(false);
    const d = towerFloor(10, 9);
    expect(d.boss).toBe(true);
    expect(d.spawns.every((s) => s.enemyId === towerGuardian(10).id)).toBe(true);
    expect(towerTheme(1).id).not.toBe(towerTheme(11).id);
    expect(towerGuardian(5).id).not.toBe(towerGuardian(10).id);
  });

  it('salendo si guadagna di più', () => {
    expect(floorReward(10)).toBeGreaterThan(floorReward(9));
    expect(floorReward(6)).toBeGreaterThan(floorReward(1));
  });

  it('record, ripartenze e classifica', () => {
    const r = newTowerRecord();
    expect(startFloors(r)).toEqual([1]);
    expect(reachFloor(r, 3)).toBe(true);
    expect(reachFloor(r, 2)).toBe(false);
    guardianDown(r, 5);
    guardianDown(r, 10);
    guardianDown(r, 7);
    expect(r.checkpoint).toBe(10);
    expect(startFloors(r)).toEqual([1, 6, 11]);
    for (const f of [4, 12, 9, 30, 2, 18]) logClimb(r, f, ['bruno'], '2026-12-20');
    expect(r.log.map((e) => e.floor)).toEqual([30, 18, 12, 9, 4]);
  });

  it('un salvataggio vecchio senza torre si carica, uno rotto si ripulisce', () => {
    const store = { getItem: () => JSON.stringify({ coins: 99, heroes: {}, team: [] }) };
    const p = loadProfile(store);
    expect(p.coins).toBe(99);
    expect(p.torre).toBeUndefined();
    const bad = cleanTowerRecord({ best: -4, checkpoint: 'x', log: [{ floor: 3, date: '2026-01-01', team: ['a', 7] }, null] });
    expect(bad.best).toBe(0);
    expect(bad.checkpoint).toBe(0);
    expect(bad.log).toEqual([{ floor: 3, date: '2026-01-01', team: ['a'] }]);
  });
});
