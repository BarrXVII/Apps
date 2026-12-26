import { describe, expect, it } from 'vitest';
import { PIANTE, type IdPianta } from '../src/pianta';
import { CLASSI, IDCLASSI, Punteggio, generaSfida, premio, zainoDi, type Modo, type Sfidato } from '../src/sfida';
import { ZONE, dannoA, monta } from '../src/dati';
const mappe = Object.keys(PIANTE) as IdPianta[], modi: Modo[] = ['squadre', 'ffa'];
describe('partite', () => {
  it('ognuno ha il suo posto, la sua squadra e la sua arma, a ogni seme', () => {
    for (const m of mappe) for (const q of modi) for (let s = 1; s < 120; s++) {
      const M = generaSfida(q, m, 'assalto', 'svegli', s), P = PIANTE[m], c = M.cattivi as Sfidato[], posti = [M.sfida!.inizio, ...c.map((x) => x.posto)];
      expect(new Set(posti).size).toBe(posti.length); for (const i of posti) expect(P.posti[i]).toBeTruthy(); expect(new Set(c.map((x) => x.nome)).size).toBe(c.length);
      if (q === 'squadre') { expect(c.filter((x) => x.squadra === 0).length).toBe(P.partita.squadre - 1); expect(c.filter((x) => x.squadra === 1).length).toBe(P.partita.squadre); for (const x of c) expect(x.cappuccio).toBe(x.squadra !== 0); } else { expect(c.length).toBe(P.partita.ffa - 1); expect(new Set(c.map((x) => x.squadra)).size).toBe(c.length); }
      for (const x of c) expect(x.arma).toBe(CLASSI[x.classe].arma);
    }
  });
  it('a squadre si parte lontani dagli avversari', () => { for (const m of mappe) for (let s = 1; s < 60; s++) { const M = generaSfida('squadre', m, 'medico', 'calmi', s), P = PIANTE[m].posti, i = P[M.sfida!.inizio].p; for (const x of M.cattivi as Sfidato[]) if (x.squadra === 1) expect(Math.hypot(P[x.posto].p[0] - i[0], P[x.posto].p[1] - i[1]), `${m} ${s}`).toBeGreaterThan(4); } });
  it('il punteggio conta le eliminazioni e non quelle tra compagni', () => {
    const M = generaSfida('squadre', 'deposito', 'assalto', 'duri', 4), c = M.cattivi as Sfidato[], p = new Punteggio(M.sfida!, c), io = -1, amico = c.find((x) => x.squadra === 0)!.id, altro = c.find((x) => x.squadra === 1)!.id;
    p.segna(altro, io); p.segna(altro, amico); p.segna(io, altro); p.segna(amico, io); p.segna(amico, null); expect([p.noi, p.loro, p.io.prese, p.io.cadute]).toEqual([2, 1, 1, 1]); expect(p.esito).toBe('vinta'); expect(p.finita).toBe(false);
    for (let i = 0; i < 23; i++) p.segna(altro, io); expect(p.finita).toBe(true); expect(p.posto).toBe(1); expect(premio(p).tot).toBeGreaterThan(100);
  });
  it('ogni classe ha un kit suo e uccide in un tempo sensato', () => {
    const t = IDCLASSI.map((k) => { const D = monta(CLASSI[k].arma, CLASSI[k].pezzi), d = dannoA(D, 8) * ZONE.petto * (D.id === 'pompa' ? 1 : 1); void zainoDi(k); const pal = (D as { pallini?: number }).pallini ?? 1, n = Math.ceil(100 / (d * pal * (pal > 1 ? 0.7 : 1))); return { k, n, ttk: (n - 1) / D.cadenza }; });
    console.log(t.map((x) => `${x.k} ${x.n} colpi ${x.ttk.toFixed(2)}s`).join(' | ')); for (const x of t) expect(x.ttk, x.k).toBeLessThan(0.75); expect(t.find((x) => x.k === 'tiratore')!.n).toBe(1);
  });
});
