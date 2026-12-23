import { describe, expect, it } from 'vitest';
import { Ai } from '../src/game/ai';
import { Fight, type Ev, type Opts } from '../src/game/fight';
import { Rollback, same, type NetMsg } from '../src/net/rollback';
import { rng } from '../src/core/util';

const opts: Opts = { chars: ['nyx', 'toro'], arena: 'vuoto', seed: 99, need: 2, time: 75, armi: true, trappole: true, mods: {} };

/** due telefoni e una rete con ritardo, sbalzi e messaggi persi */
function play(lag: number, jitter: number, loss: number, ticks: number, drift = 0, breakAt = -1) {
  const r = rng(lag * 100 + jitter + 1), q: { at: number; to: 0 | 1; m: NetMsg }[] = [];
  let now = 0;
  const F = [new Fight(opts), new Fight(opts)];
  const R = F.map((f, i) => new Rollback(f, i as 0 | 1, (m) => { if (r() >= loss) q.push({ at: now + lag + r() * jitter, to: (1 - i) as 0 | 1, m: JSON.parse(JSON.stringify(m)) }); }));
  const ai = [new Ai(0, 0.8, 5), new Ai(1, 0.8, 6)];
  const evs: Ev[][] = [[], []];
  for (; now < ticks; now++) {
    for (let k = q.length - 1; k >= 0; k--) if (q[k].at <= now) { R[q[k].to].receive(q[k].m); q.splice(k, 1); }
    for (const i of [0, 1] as const) {
      if (drift && i === 1 && now % drift === 0) continue;
      if (now === breakAt && i === 1) F[1].s.f[0].hp -= 200;
      const e = R[i].advance(ai[i].think(F[i]));
      if (e) evs[i].push(...e);
    }
  }
  // rete ferma: si scambiano tutto e si pareggiano i fotogrammi
  for (let k = 0; k < 400; k++) {
    now++;
    q.sort((a, b) => a.at - b.at);
    while (q.length) { const m = q.shift()!; R[m.to].receive(m.m); }
    for (const i of [0, 1] as const) { if (R[i].frame < ticks + 60) R[i].advance(0); else { R[i].flush(); } }
  }
  q.length = 0;
  return { F, R, evs };
}

describe('online', () => {
  for (const [lag, jit, loss] of [[1, 0, 0], [4, 3, 0], [8, 6, 0.1], [12, 10, 0.2]])
    it(`ritardo ${lag}, sbalzi ${jit}, persi ${loss * 100}%: i due vedono la stessa partita`, () => {
      const { F, R } = play(lag, jit, loss, 2600);
      expect(R[0].frame).toBeGreaterThan(1500);
      expect(R[1].fixes).toBe(0);
      // si confrontano sullo stesso fotogramma certo
      const s = [R[0], R[1]].map((r) => (r as unknown as { saves: Map<number, unknown> }).saves);
      const g = Math.min(...R.map((r) => (r as unknown as { got: number }).got), R[0].frame - 1, R[1].frame - 1);
      expect(same(s[0].get(g), s[1].get(g))).toBe(true);
      expect(F[0].s.n).toBeGreaterThan(0);
    });
  it('un telefono più lento non rompe niente', () => {
    const { R } = play(5, 3, 0.05, 2000, 9);
    expect(R[1].fixes).toBe(0);
    expect(Math.abs(R[0].frame - R[1].frame)).toBeLessThan(40);
  });
  it('se le due partite divergono, chi si è unito si riallinea', () => {
    const { R } = play(3, 1, 0, 1500, 0, 700);
    expect(R[1].fixes).toBeGreaterThan(0);
    const s = R.map((r) => (r as unknown as { saves: Map<number, unknown> }).saves), g = Math.min(R[0].frame, R[1].frame) - 20;
    expect(same(s[0].get(g), s[1].get(g))).toBe(true);
  });
  it('gli effetti non si ripetono dopo una correzione', () => {
    const { evs } = play(8, 6, 0.1, 2400);
    const ko = evs.map((l) => l.filter((e) => e.t === 'ko').length);
    expect(ko[0]).toBe(ko[1]);
  });
});
