import { expect, it } from 'vitest';
import { NOMI, onda } from '../src/suoni';
it('ogni suono è intero, udibile, senza scoppi in coda e con una forza ragionevole', () => {
  const o: string[] = []; for (const n of NOMI) {
    const b = onda(n), sr = 44100; let pk = 0, dc = 0; for (const x of b) { expect(Number.isFinite(x), n).toBe(true); pk = Math.max(pk, Math.abs(x)); dc += x; } const W = 2205; let mx = 0; for (let i = 0; i + W <= b.length; i += W) { let s = 0; for (let j = 0; j < W; j++) s += b[i + j] ** 2; mx = Math.max(mx, Math.sqrt(s / W)); }
    let z = 0; for (let i = 1; i < b.length; i++) if (b[i] * b[i - 1] < 0) z++; o.push(`${n.padEnd(10)} ${(b.length / sr).toFixed(2)}s forza ${(20 * Math.log10(mx || 1e-9)).toFixed(1)}dB zc ${Math.round((z / b.length) * sr / 2)}Hz dc ${(dc / b.length).toFixed(3)} coda ${Math.abs(b[b.length - 1]).toFixed(3)}`);
    expect(pk, n).toBeGreaterThan(0.5); expect(pk, n).toBeLessThan(0.91); expect(Math.abs(b[b.length - 1]), n).toBeLessThan(0.02); expect(20 * Math.log10(mx), n).toBeGreaterThan(-28); expect(Math.abs(dc / b.length), n).toBeLessThan(0.06);
  } if (process.env.VEDI) console.log(o.join('\n'));
});
