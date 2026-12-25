/** Il rumore di uno sparo, costruito campione per campione come succede davvero: schiocco secco, onda della vampata, soffio dei gas, botta bassa, rimbalzi sui muri e coda che si spegne. */
import type { IdFerro } from './ferri';
/** T: durata dell'onda (ms); corpo: quanto dura il soffio; basso: Hz della botta; coda: secondi; forza: quanto satura; luce: quanto è acuto. */
export const CANNA: Record<IdFerro, { T: number; corpo: number; basso: number; coda: number; forza: number; luce: number }> = {
  pistola: { T: 0.75, corpo: 0.026, basso: 118, coda: 0.42, forza: 3.2, luce: 1 }, revolver: { T: 1.15, corpo: 0.04, basso: 88, coda: 0.7, forza: 4.4, luce: 0.9 }, mitraglietta: { T: 0.6, corpo: 0.019, basso: 135, coda: 0.26, forza: 2.8, luce: 1.1 }, canne: { T: 2, corpo: 0.06, basso: 62, coda: 0.95, forza: 5, luce: 0.62 }, pompa: { T: 1.75, corpo: 0.052, basso: 68, coda: 0.85, forza: 4.7, luce: 0.7 }, assalto: { T: 0.85, corpo: 0.03, basso: 100, coda: 0.5, forza: 4.2, luce: 1.25 }, carabina: { T: 1.3, corpo: 0.045, basso: 74, coda: 1.25, forza: 5, luce: 1.15 },
};
export function ondaSparo(id: IdFerro, sr: number, caso = Math.random): Float32Array<ArrayBuffer> {
  const c = CANNA[id], n = Math.floor(sr * (c.coda + 0.35)), secco = new Float32Array(Math.floor(sr * 0.32)), r = () => caso() * 2 - 1, k = 0.94 + caso() * 0.12;
  let b1 = 0, b2 = 0, a1 = 0;
  for (let i = 0; i < secco.length; i++) { const t = i / sr, ms = t * 1000, T = c.T * k;
    const onda = (1 - ms / T) * Math.exp(-ms / T) * 1.5; // vampata: sale di colpo, va sotto zero e rientra
    const w = r(), alto = w - a1; a1 = w; const schiocco = alto * Math.exp(-ms / (0.9 * c.luce + 0.35)) * 1.25 * c.luce;
    const f = 420 + 6800 * c.luce * Math.exp(-t / (c.corpo * 0.55)), g = 1 - Math.exp((-6.283 * f) / sr); b1 += (r() - b1) * g; b2 += (b1 - b2) * g; const soffio = b2 * Math.exp(-t / c.corpo) * 2.3;
    const botta = Math.sin(6.283 * c.basso * k * (t + 0.012 * (1 - Math.exp(-t / 0.018)))) * Math.exp(-t / (c.corpo * 1.9)) * 0.75;
    secco[i] = Math.tanh((onda + schiocco + soffio + botta) * c.forza * 0.62); }
  const o = new Float32Array(n); for (let i = 0; i < secco.length && i < n; i++) o[i] = secco[i];
  // rimbalzi: ognuno più tardi, più debole e più sordo
  for (let j = 0, d = 0.006 + caso() * 0.004; j < 9; j++, d *= 1.42 + caso() * 0.25) { const s = Math.floor(d * sr), g = 0.3 * Math.pow(0.72, j) * (caso() < 0.5 ? -1 : 1), p = Math.max(0.05, 0.6 - j * 0.07); let q = 0; for (let i = 0; i < secco.length && i + s < n; i++) { q += (secco[i] - q) * p; o[i + s] += q * g; } }
  // coda: l'aria che continua a rotolare
  let l1 = 0, l2 = 0, h = 0; for (let i = 0; i < n; i++) { const t = i / sr, f = 190 + 2300 * Math.exp(-t / (c.coda * 0.22)), g = 1 - Math.exp((-6.283 * f) / sr); l1 += (r() - l1) * g; l2 += (l1 - l2) * g; h += (l2 - h) * 0.004; const su = 1 - Math.exp(-t / 0.012); o[i] += (l2 - h) * su * Math.exp((-t / c.coda) * 4.4) * 0.85 * (0.75 + 0.25 * Math.sin(t * 37 + Math.sin(t * 13))); }
  // il primo istante resta sempre il più forte
  for (let i = 0; i < n; i++) o[i] *= 0.42 + 0.58 * Math.exp(-i / sr / 0.012);
  let m = 0; for (const x of o) m = Math.max(m, Math.abs(x)); const fine = Math.floor(sr * 0.05); for (let i = 0; i < n; i++) o[i] = (o[i] / m) * 0.98 * Math.min(1, (n - i) / fine); return o;
}
