import { expect, test } from 'vitest';
import { riconosci, type P } from './rune';

let s = 5;
const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647) - 0.5;
/** una mano vera: tratto spezzato con tremolio, stirato e un po' girato */
function mano(v: P[]): P[] {
  const sx = 130 + rnd() * 90, sy = 130 + rnd() * 90, g = rnd() * 0.35, out: P[] = [];
  for (let i = 1; i < v.length; i++)
    for (let k = 0; k < 9; k++) {
      const x = (v[i - 1][0] + ((v[i][0] - v[i - 1][0]) * k) / 9) * sx + rnd() * 9, y = (v[i - 1][1] + ((v[i][1] - v[i - 1][1]) * k) / 9) * sy + rnd() * 9;
      out.push([300 + x * Math.cos(g) - y * Math.sin(g), 100 + x * Math.sin(g) + y * Math.cos(g)]);
    }
  return out;
}
const cerchio = (da: number, giro: number): P[] => Array.from({ length: 13 }, (_, i) => [0.5 + 0.5 * Math.cos(da + (i / 12) * giro), 0.5 + 0.5 * Math.sin(da + (i / 12) * giro)]);

const quante = (f: () => P[], r: string) => Array.from({ length: 200 }, () => riconosci(mano(f()))).filter((x) => x === r).length / 200;
test('le tre rune, disegnate male in tanti modi', () => {
  expect(quante(() => cerchio(rnd() * 6, (rnd() > 0 ? 1 : -1) * (5.7 + rnd())), 'fuoco')).toBeGreaterThan(0.95);
  expect(quante(() => [[0, 0], [1, 0], [0, 1], [1, 1]], 'fulmine')).toBeGreaterThan(0.95);
  expect(quante(() => [[0.7, 0], [0, 0.6], [1, 0.45], [0.3, 1]], 'fulmine')).toBeGreaterThan(0.95);
  expect(quante(() => [[0, 0], [0.5, 1], [1, 0]], 'gelo')).toBeGreaterThan(0.95);
});
test('righe, tocchi e scarabocchi non fanno niente', () => {
  expect(riconosci([[0, 0], [1, 1], [2, 1], [2, 2], [3, 3]])).toBeNull();
  expect(riconosci(Array.from({ length: 20 }, (_, i): P => [i * 10, i]))).toBeNull();
  expect(riconosci(mano([[0, 0], [1, 1], [1, 0], [0, 1], [0, 0], [1, 1], [0.5, 0]]))).toBeNull();
});
