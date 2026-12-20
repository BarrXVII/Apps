import { describe, expect, it } from 'vitest';
import { overworld, LAIRS, VILLAGE, regionOf } from '../src/game/overworld';
import { World, makeSlot, newRunState } from '../src/game/combat';
import { ENEMY_BY_ID } from '../src/game/enemies';

const d = overworld();

describe('i mostri non inseguono nel villaggio', () => {
  for (const boss of Object.keys(LAIRS)) {
    it(`${boss} non lascia la sua arena e torna alla tana`, () => {
      const w = new World(d, [makeSlot('bruno', 10, 'base')], 1, newRunState());
      const b = w.units.find((u) => u.defId === boss)!;
      expect(b).toBeTruthy();
      const home = { x: b.homeX, z: b.homeZ };
      // l'eroe sveglia il boss e scappa verso il villaggio, sempre un passo avanti
      w.hero.maxHp = w.hero.hp = 1e9;
      w.hero.x = b.x + 3;
      w.hero.z = b.z;
      const vx = VILLAGE.x + 0.5;
      const vz = VILLAGE.y + 0.5;
      let maxFromHome = 0;
      for (let i = 0; i < 60 * 40; i++) {
        const dx = vx - w.hero.x;
        const dz = vz - w.hero.z;
        const l = Math.hypot(dx, dz);
        if (l > 1 && i > 30) {
          // corre verso il villaggio restando a 3 caselle dal boss finché lui lo segue
          w.hero.x += (dx / l) * 0.09;
          w.hero.z += (dz / l) * 0.09;
        }
        w.step(1 / 60);
        maxFromHome = Math.max(maxFromHome, Math.hypot(b.x - home.x, b.z - home.z));
        expect(regionOf(d, b.x, b.z), `${boss} nel villaggio`).not.toBe('villaggio');
      }
      expect(maxFromHome).toBeLessThan(14);
      // alla fine è tornato a casa
      expect(Math.hypot(b.x - home.x, b.z - home.z)).toBeLessThan(2);
    }, 20000); // mappa più grande: più mostri da simulare
  }

  it('un mostro che insegue si ferma quando entri nel villaggio', () => {
    const w = new World(d, [makeSlot('bruno', 10, 'base')], 1, newRunState());
    w.units = w.units.filter((u) => u.team !== 'mostri');
    w.hero.maxHp = w.hero.hp = 1e9;
    w.hero.x = VILLAGE.x + 0.5;
    w.hero.z = VILLAGE.y + 0.5;
    // un lupo appena fuori dal recinto, sveglio
    let x = w.hero.x;
    while (regionOf(d, x, w.hero.z) === 'villaggio') x += 1;
    const m = w.spawnEnemy(ENEMY_BY_ID.lupo, x + 2, w.hero.z);
    m.awake = true;
    for (let i = 0; i < 60 * 10; i++) {
      w.step(1 / 60);
      expect(regionOf(d, m.x, m.z)).not.toBe('villaggio');
    }
  });
});
