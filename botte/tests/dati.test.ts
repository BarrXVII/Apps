import { expect, test } from 'vitest';
import { CAZZOTTO, NOTTI, NEMICI, PUGNO, dannoLancio, dannoPugno, dannoSubito, nottata, treVizi } from '../src/dati';

test('le cinque notti sono in ordine e ogni ospite esiste', () => {
  expect(NOTTI.map((n) => n.ondate[0][0])).toEqual(['fantasma', 'ladro', 'bigfoot', 'alieno', 'diavolo']);
  for (const n of NOTTI) for (const o of n.ondate) for (const s of o) expect(NEMICI[s].vita).toBeGreaterThan(0);
});
test('dopo la quinta notte arrivano ospiti a caso, mai più di quattro insieme e mai nessuno', () => {
  for (const c of [0, 0.3, 0.6, 0.999]) for (let n = 5; n < 30; n++) for (const o of nottata(n, () => c).ondate) {
    expect(o.length).toBeGreaterThan(0); expect(o.length).toBeLessThanOrEqual(4);
  }
});
test('il cazzotto carico conta molto più del pugno e le sostanze si sommano', () => {
  const b = { carico: false, whisky: false, funghi: false, vizi: [] };
  expect(dannoPugno(b)).toBe(PUGNO);
  expect(dannoPugno({ ...b, carico: true })).toBe(CAZZOTTO);
  expect(dannoPugno({ ...b, whisky: true, vizi: ['nocche'] })).toBeCloseTo(PUGNO * 1.8);
});
test('parare toglie quasi tutto il danno, e i mobili pesanti fanno più male', () => {
  expect(dannoSubito(20, { canna: false, parata: true, vizi: [] })).toBeCloseTo(4);
  expect(dannoLancio(20, 12, [])).toBeGreaterThan(dannoLancio(2, 12, []));
  expect(dannoLancio(500, 50, [])).toBe(70);
});
test('si sceglie sempre fra tre vizi diversi', () => {
  for (let i = 0; i < 50; i++) expect(new Set(treVizi().map((v) => v.id)).size).toBe(3);
});
