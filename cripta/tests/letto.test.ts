import { describe, expect, it } from 'vitest';
import { DAY_SECS, clockPhase, dayIndex, tempoAlle } from '../src/game/calendar';
import { World, makeSlot, newRunState } from '../src/game/combat';
import { furnishedHouse } from '../src/game/furniture';

describe('il letto e la sveglia', () => {
  it('porta sempre alla prossima volta che è quell’ora, in ogni stagione', () => {
    for (let t = 0; t < DAY_SECS * 9; t += 97)
      for (const ora of [7, 12, 20, 0]) {
        const q = tempoAlle(t, ora);
        expect(q).toBeGreaterThan(t);
        expect(q - t).toBeLessThan(DAY_SECS * 1.2);
        const d = Math.abs(clockPhase(q) * 24 - ora);
        expect(Math.min(d, 24 - d), `${t} → ${ora}`).toBeLessThan(0.05);
      }
  });
  it('a mezzanotte comincia il giorno dopo', () => {
    expect(dayIndex(tempoAlle(0, 0) + 0.001)).toBe(1);
  });
  it('a casa chiede la sveglia, altrove cura subito', () => {
    const w = new World(furnishedHouse([]), [makeSlot('bruno', 10, 'base')], 1, newRunState(), { active: 0 });
    const bed = w.props.find((p) => p.kind === 'letto')!;
    w.hero.hp = 10;
    w.chiediOra = true;
    w.useProp(bed);
    expect(w.hero.hp).toBe(10);
    expect(w.events.some((e) => e.k === 'mobile' && e.what === 'letto')).toBe(true);
    w.chiediOra = false;
    w.useProp(bed);
    expect(w.hero.hp).toBe(w.hero.maxHp);
  });
});
