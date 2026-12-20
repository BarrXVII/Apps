import { describe, expect, it } from 'vitest';
import { HEROES } from '../src/game/heroes';
import { basicProfile, HERO_BASIC } from '../src/game/basicatk';
import { generateFloor } from '../src/game/dungeon';
import { World, makeSlot, type GameEvent } from '../src/game/combat';

/** Un eroe da solo davanti a dei bersagli immobili e indistruttibili: tiene premuto l'attacco. */
function duel(id: string, foes: [number, number][], seconds: number, onEvent?: (e: GameEvent, w: World) => void) {
  const w = new World(generateFloor(1, 3), [makeSlot(id, 1, 'base')], 4);
  const pool = w.units.filter((u) => u.team === 'mostri');
  for (const u of pool.slice(foes.length)) u.dead = true;
  const targets = foes.map(([dx, dz], i) => {
    const f = pool[i];
    f.x = w.hero.x + dx;
    f.z = w.hero.z + dz;
    f.hp = f.maxHp = 1e7;
    f.awake = true;
    return { f, x: f.x, z: f.z };
  });
  w.hero.face = Math.atan2(foes[0][0], foes[0][1]);
  w.input.attack = true;
  for (let i = 0; i < seconds * 60; i++) {
    for (const t of targets) {
      t.f.stun = 1;
      t.f.x = t.x;
      t.f.z = t.z;
    }
    w.step(1 / 60);
    for (const e of w.events) onEvent?.(e, w);
    w.events.length = 0;
  }
  return { w, targets };
}

describe('attacco base di ogni eroe', () => {
  it('ogni eroe ha un profilo suo e nessuno ha lo stesso colpo di un altro della sua classe', () => {
    const seen = new Map<string, string>();
    for (const h of HEROES) {
      expect(HERO_BASIC[h.id], h.id).toBeTruthy();
      const p = basicProfile(h.id, h.attack);
      if (h.attack === 'mischia') expect(p.swing, h.id).toBeTruthy();
      else expect(p.shot, h.id).toBeTruthy();
      const sig = JSON.stringify([h.attack, p.swing, p.shot?.look, p.style, p.shot?.n, p.shot?.homing, p.shot?.bounce, p.hits, p.cleave, p.burn, p.bleed, p.stun2, p.heal, p.wave?.look]);
      expect(seen.get(sig), `${h.id} uguale a ${seen.get(sig)}`).toBeUndefined();
      seen.set(sig, h.id);
    }
  });

  it('Vex colpisce due volte per attacco', () => {
    let hits = 0;
    duel('grigio', [[0, 1]], 0.4, (e) => {
      if (e.k === 'danno' && e.team === 'mostri') hits++;
    });
    expect(hits).toBe(2);
  });

  it("l'ingranaggio di Malachia rimbalza su un secondo nemico", () => {
    const { targets } = duel('pip', [[0, 3], [3, 3]], 1.2);
    expect(targets[1].f.hp).toBeLessThan(targets[1].f.maxHp);
  });

  it('le anime di Re Morvane inseguono un nemico fuori linea', () => {
    // il bersaglio è di lato: le anime partono a ventaglio e piegano verso di lui
    const { targets } = duel('corvo', [[2.2, 3]], 1.5);
    expect(targets[0].f.hp).toBeLessThan(targets[0].f.maxHp);
  });

  it('Ignavar e Bruno lasciano il fuoco, Vesper il sangue, Thalassa rallenta', () => {
    for (const [id, check] of [
      ['ignazio', (f: { burn: number }) => f.burn > 0],
      ['bruno', (f: { burn: number }) => f.burn > 0],
      ['vesper', (f: { bleed: number }) => f.bleed > 0],
      ['thalassa', (f: { slow: number }) => f.slow > 0],
    ] as const) {
      const { targets } = duel(id, [[0, 1]], 0.3);
      expect(check(targets[0].f as never), id).toBe(true);
    }
  });

  it('ogni attacco base lascia la firma del suo eroe sul bersaglio', () => {
    for (const h of HEROES) {
      const styles = new Set<string>();
      duel(h.id, [[0, h.attack === 'mischia' ? 1 : 3]], 1.2, (e) => {
        if (e.k === 'tocco') styles.add(e.style);
      });
      expect(styles.has(basicProfile(h.id, h.attack).style), h.id).toBe(true);
    }
  });
});
