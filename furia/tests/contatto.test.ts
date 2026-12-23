import { expect, it } from 'vitest';
import { FIGHTERS } from '../src/game/fighters';
import { Fight, IN } from '../src/game/fight';
import { MOVES, type MoveId } from '../src/game/moves';

const lotta = (a: number, b: number) => {
  const F = new Fight({ chars: [FIGHTERS[a].id, FIGHTERS[b].id], arena: 'tempio', seed: 3, need: 1, time: 90, armi: false, trappole: false, mods: {}, training: true });
  F.s.phase = 'lotta'; F.s.f[0].x = -40; F.s.f[1].x = 40; for (const f of F.s.f) { f.st = 'idle'; f.en = 100; }
  for (let i = 0; i < 40; i++) F.step(0, 0); return F;
};
it('i corpi stanno separati ma ogni mossa da terra arriva a segno', () => {
  const corti: string[] = [];
  for (let a = 0; a < FIGHTERS.length; a++) for (const m of Object.keys(MOVES) as MoveId[]) {
    if (['airpunch', 'airkick', 'flyknee'].includes(m) || MOVES[m].limb === 'arma') continue;
    const F = lotta(a, (a + 3) % FIGHTERS.length), f = F.s.f[0]; expect(Math.abs(F.s.f[1].x - f.x)).toBeGreaterThan(80);
    Object.assign(f, { st: 'atk', mv: m, clip: MOVES[m].clip, t: 0, ct: 0, chain: 1 }); let ok = false;
    for (let i = 0; i < 40 && !ok; i++) ok = F.step(0, 0).some((e) => e.t === 'hit');
    if (!ok) corti.push(`${FIGHTERS[a].id} ${m}`);
  }
  expect(corti).toEqual([]);
});
it('pugno pugno pugno: la combo resta agganciata', () => {
  const corte: string[] = [];
  for (let a = 0; a < FIGHTERS.length; a++) {
    const F = lotta(a, (a + 5) % FIGHTERS.length); let n = 0; for (let i = 0; i < 110; i++) for (const e of F.step(i % 6 < 2 ? IN.P : 0, 0)) if (e.t === 'hit') n++;
    if (n < 3 || F.s.f[0].best < 3) corte.push(`${FIGHTERS[a].id} ${n}`);
  }
  expect(corte).toEqual([]);
});
