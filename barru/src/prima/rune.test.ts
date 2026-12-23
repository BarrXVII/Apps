import { expect, it } from 'vitest';
import { FORMA, riconosci, type P, type Segno } from './rune';
/** una mano vera: punti fitti, tremolio, misura e proporzioni diverse */
function mano(f: P[], seme: number, w: number, h: number, tremito: number): P[] {
  let s = seme;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 2 * tremito;
  const out: P[] = [];
  for (let i = 1; i < f.length; i++)
    for (let k = 0; k < 8; k++) out.push([300 + (f[i - 1][0] + ((f[i][0] - f[i - 1][0]) * k) / 8) * w + r(), 100 + (f[i - 1][1] + ((f[i][1] - f[i - 1][1]) * k) / 8) * h + r()]);
  out.push([300 + f[f.length - 1][0] * w, 100 + f[f.length - 1][1] * h]);
  return out;
}
it('riconosce ogni segno storto, piccolo, schiacciato e disegnato al contrario', () => {
  let giusti = 0, tot = 0;
  for (const s of Object.keys(FORMA) as Segno[]) {
    if (s === 'linea') continue;
    for (let i = 1; i <= 40; i++) {
      const p = mano(FORMA[s], i * 97, 70 + (i % 5) * 30, 70 + (i % 7) * 20, 3);
      tot++;
      if (riconosci(i % 2 ? p : p.reverse()) === s) giusti++;
    }
  }
  expect(giusti / tot).toBeGreaterThan(0.97);
});
it('una strisciata è un colpo, uno scarabocchio e un tocco no', () => {
  expect(riconosci([[0, 0], [30, 4], [70, 8], [120, 10]])).toBe('linea');
  expect(riconosci([[0, 0], [3, 2]])).toBeNull();
  expect(riconosci(mano([[0, 0], [1, 1], [1, 0], [0, 1], [0, 0], [1, 1], [0.5, 0]], 5, 100, 100, 0))).toBeNull();
});
