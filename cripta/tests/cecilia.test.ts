import { describe, expect, it } from 'vitest';
import { ERRANDS, ERRAND_PAUSE, NPCS, accept, nextErrand, npcMark, onKill, onVisit, talk, turnIn, type QuestProfile } from '../src/game/quests';
import { generateOverworld } from '../src/game/overworld';

const fresh = (fame = 1): QuestProfile => ({ xp: 0, fame, points: 0, coins: 0, grimoire: [], quests: {}, freePacks: [] });

describe('Cecilia e le sue commissioni', () => {
  it('sta nel villaggio con il suo aspetto', () => {
    const d = generateOverworld();
    expect(d.npcs.some((n) => n.id === 'cecilia')).toBe(true);
    expect(NPCS.cecilia.look.hat).toBe('parka');
    expect(NPCS.cecilia.look.hair?.hair).toBe('boccoli');
  });

  it('dà sempre una commissione, ma solo dopo una pausa dall’ultima', () => {
    const p = fresh();
    let now = 1_000_000;
    for (let round = 0; round < 6; round++) {
      const q = nextErrand(p, 'cecilia', now)!;
      expect(q, `giro ${round}`).toBeTruthy();
      expect(talk(p, 'cecilia', 0, now).choices[0].kind).toBe('accetta');
      expect(accept(p, q.id)).toBe(true);
      // mentre ce n'è una aperta non ne offre altre
      expect(nextErrand(p, 'cecilia', now)).toBeNull();
      const o = q.objective;
      if (o.kind === 'uccidi') for (let i = 0; i < o.count; i++) onKill(p, o.enemies[0], o.region ?? 'prati');
      if (o.kind === 'esplora') for (const pl of o.places) onVisit(p, pl);
      expect(npcMark(p, 'cecilia')).toBe('?');
      const coins = p.coins;
      expect(turnIn(p, q.id, now)).toBeTruthy();
      expect(p.coins).toBe(coins + q.reward.coins);
      // subito dopo: niente "!", e dice quando ripassare
      expect(nextErrand(p, 'cecilia', now + 1000)).toBeNull();
      expect(talk(p, 'cecilia', 0, now + 1000).text).toMatch(/Ripassa/);
      now += ERRAND_PAUSE + 1;
      expect(nextErrand(p, 'cecilia', now)).toBeTruthy();
    }
  });

  it('le commissioni cambiano a giro e crescono con la fama', () => {
    const low = fresh(1);
    const ids = new Set<string>();
    for (let n = 0; n < 6; n++) ids.add(nextErrand({ ...low, errands: { n, next: 0 } }, 'cecilia', 1)!.id);
    expect(ids.size).toBeGreaterThan(1);
    for (const id of ids) expect(ERRANDS.find((q) => q.id === id)!.level).toBeLessThanOrEqual(2);
    const high = fresh(12);
    const all = new Set<string>();
    for (let n = 0; n < ERRANDS.length; n++) all.add(nextErrand({ ...high, errands: { n, next: 0 } }, 'cecilia', 1)!.id);
    expect(all.size).toBe(ERRANDS.length);
  });
});
