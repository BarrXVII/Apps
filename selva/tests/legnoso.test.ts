import { expect, it } from 'vitest';
import { onda } from '../src/suoni';
/** Quanta energia sta sopra f, e quanti colpetti secchi al secondo si sentono. */
const alti = (b: Float32Array, f: number, sr = 44100) => { const a = 1 - Math.exp((-2 * Math.PI * f) / sr); let x = 0, y = 0, t = 0, h = 0; for (const v of b) { x += (v - x) * a; y += (x - y) * a; t += v * v; h += (v - y) ** 2; } return h / t; };
it('l’albero che cade è cupo e continuo, non una pioggia di legnetti', () => {
  for (const [n, m] of [['crepa', 0.2], ['geme', 0.25], ['cade', 0.55], ['tonfo', 0.12], ['crollo', 0.2]] as const) { const q = alti(onda(n), 1200); if (process.env.VEDI) console.log(n, q.toFixed(3)); expect(q, n).toBeLessThan(m); }
});
it('si sente anche dall’altoparlante di un telefono: buona parte del suono sta fra 200 e 1200 Hz', () => {
  for (const [n, m] of [['crepa', 0.2], ['geme', 0.45], ['cade', 0.25], ['crollo', 0.15]] as const) { const o = onda(n), q = alti(o, 200) - alti(o, 1200); if (process.env.VEDI) console.log(n, q.toFixed(3)); expect(q, n).toBeGreaterThan(m); }
});
