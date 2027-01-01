import { describe, expect, it } from 'vitest';
import { Amico } from '../src/amico';
/* L'altro giocatore non va a strappi quando le notizie arrivano in ritardo. */
describe('l’altro giocatore', () => {
  it('corre liscio anche se le notizie arrivano a singhiozzo, e si ferma dove deve', () => {
    const a = Object.assign(Object.create(Amico.prototype), { io: { x: 0, y: 0, z: 0, g: 0, v: 0, vx: 0, vz: 0 }, m: { x: 0, y: 0, z: 0, g: 0 }, nuovo: true, gf: 0, da: 0, passi: 0, nascosto: 0, scritto: '|NaN', et: { position: { set() {} } }, corpo: { vesti() {}, passo() {}, poni() {}, g: {} }, G: { io: { x: 0, z: 0 }, comp: {}, con() {}, au: {} }, scrivi() {} }) as Amico;
    const posta: { t: number; f: number[] }[] = [], V: number[] = [], rit = [0, 0.05, 0.01, 0.07, 0.02]; let x = 0, inv = 1, n = 0, p = 0, v = 11; for (let t = 0; t < 4; t += 1 / 51) { if (t > 3) v = 0; x += v / 51; if ((inv += 1 / 51) >= 0.1) { inv = 0; posta.push({ t: t + 0.05 + rit[n++ % 5], f: [x, 0, 0, 0, 0, v, v, 0, 1, -1, 0, 0, 0, 100, 0] }); } while (posta.length && posta[0].t <= t) a.ricevi(posta.shift()!.f); a.passo(1 / 51); if (t > 1 && t < 3) V.push((a.io.x - p) * 51); p = a.io.x; }
    expect(Math.min(...V)).toBeGreaterThan(11 * 0.6); expect(Math.max(...V)).toBeLessThan(11 * 1.4); expect(a.io.x).toBeCloseTo(x, 1);
  });
});
