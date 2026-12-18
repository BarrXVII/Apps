import { it } from 'vitest';
import { botRun } from './engine.test';
it.skipIf(!process.env.SIM)('simulazione bilanciamento', () => {
  const teams: [string[], number][] = [
    [['bruno', 'lia', 'nina'], 1], [['bruno', 'lia', 'nina'], 3],
    [['ferro', 'selene', 'ada'], 1], [['kaito', 'vesper', 'fiamma'], 1], [['corvo', 'astra', 'ignazio'], 1],
  ];
  for (const [t, st] of teams) {
    const res = [];
    for (let s = 0; s < 8; s++) res.push(botRun(t, st, 25, s * 31 + 5));
    process.stderr.write([t.join('+'), st + '★', 'piani:', res.map((r) => r.reached).join(','), 'monete medie', Math.round(res.reduce((a, r) => a + r.coins, 0) / res.length)].join(' ') + '\n');
  }
}, 600000);
