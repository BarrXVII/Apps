import { describe, expect, it } from 'vitest';
import { choose, closeMonth, continueAfterResult, fundraiseStatus, hire, newGame, nextMonth, togglePlan } from './engine';
import { mrr, monthlyCosts, runway, valuation } from './core';
import { EVENTS } from './events';
import type { ActionId, EndingId, GameState, Role, SectorId } from './types';

declare const process: { env: Record<string, string | undefined> };

type Bot = (s: GameState) => GameState;

/** Un giocatore "sensato": bilancia crescita, sicurezza, morale e raccolte. */
const sensible: Bot = (g) => {
  let s = g;
  const want: ActionId[] = [];
  if (fundraiseStatus(s).ok && (runway(s) < 18 || s.cash < monthlyCosts(s) * 12)) want.push('investitori');
  if (s.morale < 40) want.push('pausa');
  if (s.safety < 45) want.push('sicurezza');
  if (s.quality < 75 && s.cash > 300_000) want.push('addestra');
  if (s.hype < 30 && s.cash > 150_000) want.push('marketing');
  want.push('prodotto', 'addestra');
  for (const a of [...new Set(want)].slice(0, 2)) s = togglePlan(s, a);
  // Assume quando ha cassa
  const roles: Role[] = ['ricerca', 'crescita', 'ingegneria', 'sicurezza'];
  let i = s.month;
  while (runway(s) > 15 && s.hiredThisMonth < 3 && s.cash > 500_000) s = hire(s, roles[i++ % 4]);
  return s;
};

const reckless: Bot = (g) => {
  let s = togglePlan(togglePlan(g, 'marketing'), 'prodotto');
  if (fundraiseStatus(s).ok) s = togglePlan(togglePlan(s, 'marketing'), 'investitori');
  return s;
};

const passive: Bot = (g) => g;

function play(bot: Bot, sector: SectorId, seed: number, pickChoice: (s: GameState) => number) {
  let s = newGame('Test', sector, 'ricercatrice', seed);
  for (let guard = 0; guard < 2000 && s.stage !== 'ended'; guard++) {
    if (s.stage === 'plan') s = closeMonth(bot(s));
    else if (s.stage === 'event') s = choose(s, pickChoice(s));
    else if (s.stage === 'result') s = continueAfterResult(s);
    else if (s.stage === 'report') s = nextMonth(s);
  }
  return s;
}

const SECTORS: SectorId[] = ['tutor', 'clinica', 'agenti', 'studio'];

describe('motore', () => {
  it('ogni partita finisce, senza numeri impossibili', () => {
    for (const sector of SECTORS)
      for (let seed = 1; seed <= 30; seed++)
        for (const bot of [sensible, reckless, passive]) {
          const s = play(bot, sector, seed, (g) => (g.current === 'acquisizione' ? 1 : seed % 2));
          expect(s.stage).toBe('ended');
          expect(s.ending).not.toBeNull();
          for (const v of [s.cash, s.users, s.quality, s.equity, valuation(s), mrr(s), monthlyCosts(s)]) expect(Number.isFinite(v)).toBe(true);
          expect(s.equity).toBeGreaterThan(0);
          expect(s.equity).toBeLessThanOrEqual(1);
        }
  });

  it('la stessa partita con lo stesso seme dà lo stesso risultato', () => {
    const a = play(sensible, 'tutor', 42, () => 0);
    const b = play(sensible, 'tutor', 42, () => 0);
    expect(a.month).toBe(b.month);
    expect(a.ending).toBe(b.ending);
    expect(a.users).toBe(b.users);
  });

  it('chi non fa nulla non vince', () => {
    for (const sector of SECTORS)
      for (let seed = 1; seed <= 20; seed++) {
        const s = play(passive, sector, seed, () => seed % 2);
        expect(['grattacielo', 'acquisita', 'solida']).not.toContain(s.ending);
      }
  });

  it('tutti gli eventi programmati esistono', () => {
    const ids = new Set(EVENTS.map((e) => e.id));
    expect(ids.size).toBe(EVENTS.length);
    for (const e of EVENTS) expect(e.choices.length).toBeGreaterThanOrEqual(2);
  });

  it.runIf(process.env.SIM)('bilanciamento (solo con SIM=1)', () => {
    for (const [botName, bot] of [['sensato', sensible], ['spericolato', reckless]] as const)
      for (const sector of SECTORS) {
        const tally: Partial<Record<EndingId, number>> = {};
        let months = 0;
        const N = 300;
        for (let seed = 1; seed <= N; seed++) {
          const s = play(bot, sector, seed * 7919, (g) => (g.current === 'acquisizione' ? 1 : g.current === 'ponte' ? 0 : Math.floor(((seed * 31 + g.month) % 7) / 4)));
          tally[s.ending!] = (tally[s.ending!] ?? 0) + 1;
          months += s.month;
        }
        console.log(botName, sector, 'mesi medi', Math.round(months / N), JSON.stringify(tally));
      }
  }, 120_000);
});
