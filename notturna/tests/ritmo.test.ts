import { describe, expect, it } from 'vitest'; import { Ritmo, type Resa } from '../src/ritmo';
/** Un dispositivo finto: costo a piena nitidezza per livello, in ms; schermo a hz. */
function gioca(costi: number[], q: number, sec: number, hz = 60, cpu = 3) { const r = new Ritmo({ q, scala: 1 }, q); let v: Resa = r.r, t = 0, cambi = 0, ultimo = 0; const tardi: number[] = []; while (t < sec) { const ms = cpu + costi[v.q] * v.scala ** 2, dt = Math.max(ms / 1000, 1 / hz); t += dt; if (t > sec - 10) tardi.push(dt); const n = r.passo(dt); if (n) { v = n; cambi++; ultimo = t; } } return { v, cambi, ultimo, fps: tardi.length / tardi.reduce((a, b) => a + b, 0) }; }
describe('ritmo', () => {
  it('chi ce la fa non cambia niente', () => { const g = gioca([3, 6, 10], 2, 120); expect(g.cambi).toBe(0); });
  it('chi arranca arriva a 60 in pochi secondi e non fa altalena', () => { const breve = gioca([5, 14, 26], 1, 14), g = gioca([5, 24, 40], 1, 240); expect(breve.fps).toBeGreaterThan(53); expect(g.fps).toBeGreaterThan(53); expect(g.cambi).toBeLessThan(14); });
  it('il risparmio energetico a 30 non rovina l’immagine', () => { const g = gioca([3, 6, 10], 1, 70, 30); expect(g.v).toEqual({ q: 1, scala: 1 }); });
});
