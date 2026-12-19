import { describe, expect, it } from 'vitest';
import { QUESTS, SURPRISED, accept, settleDone, talk, turnIn, type QuestProfile } from '../src/game/quests';

const prof = (): QuestProfile => ({ xp: 0, fame: 1, points: 0, coins: 0, grimoire: [], quests: {}, freePacks: [], bosses: [] });

describe('missioni già fatte prima di accettarle', () => {
  const q = QUESTS.find((x) => x.objective.kind === 'boss' && x.objective.enemy === 'boss-ratto')!;
  const before = (p: QuestProfile) => {
    for (const r of q.requires) p.quests[r] = { s: 'fatta', n: 0 };
  };

  it('il boss già sconfitto completa la missione appena accettata, con una frase sorpresa', () => {
    const p = prof();
    before(p);
    p.bosses = ['boss-ratto'];
    expect(accept(p, q.id)).toBe(true);
    expect(p.quests[q.id].s).toBe('pronta');
    const t = talk(p, q.giver);
    expect(t.choices[0].kind).toBe('consegna');
    expect(SURPRISED.some((s) => t.text.startsWith(s))).toBe(true);
    expect(turnIn(p, q.id)).not.toBeNull();
    expect(p.quests[q.id].s).toBe('fatta');
  });

  it('un salvataggio rimasto bloccato si sblocca', () => {
    const p = prof();
    before(p);
    accept(p, q.id);
    expect(p.quests[q.id].s).toBe('attiva');
    p.bosses = ['boss-ratto'];
    expect(settleDone(p).map((x) => x.id)).toEqual([q.id]);
    expect(p.quests[q.id].s).toBe('pronta');
  });

  it('se il boss è ancora vivo la missione resta da fare', () => {
    const p = prof();
    before(p);
    accept(p, q.id);
    expect(p.quests[q.id].s).toBe('attiva');
    expect(talk(p, q.giver).text).not.toMatch(/già/);
  });
});
