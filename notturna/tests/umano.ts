/** Un giocatore qualunque col telefono: frecce tutte o niente, riflessi lenti, mira approssimativa. Serve a misurare quanto il gioco è guidabile. */
import { DT } from '../src/dati'; import { FERMO, type Auto, type Comando } from '../src/fisica'; import type { Gara } from '../src/gara'; import { posto, punto } from '../src/pista';
export function umano(seme = 7, ritardo = 0.2, passo = 0.12) {
  let r = seme, t = 0; const caso = () => ((r = (r * 16807) % 2147483647) / 2147483647), coda: { t: number; c: Comando }[] = []; let ora: Comando = { ...FERMO, gas: 1 }, storta = 0;
  return (a: Auto): Comando => {
    t += DT; if (Math.floor(t / passo) !== Math.floor((t - DT) / passo)) {
      storta += (caso() - 0.5) * 1.2 - storta * 0.1; const v = a.vel, q = posto(a.s + 10 + v * 0.5, storta), e0 = Math.atan2(q.x - a.x, q.z - a.z) - a.dir, e = Math.atan2(Math.sin(e0), Math.cos(e0)); let k = 0, kf = 0; for (let l = 0; l < 14 + v * 0.55; l += 5) k = Math.max(k, Math.abs(punto(a.s + l).k)); kf = punto(a.s + 4 + v * 0.25).k;
      const vm = Math.sqrt(a.scheda.tenuta * 1.35 / Math.max(k, 0.001)), curva = Math.abs(kf) > 0.017 && v > 20; coda.push({ t: t + ritardo * (0.8 + caso() * 0.5), c: { gas: 1, freno: v > vm + 3 ? 1 : 0, sterzo: Math.abs(e) > (curva ? 0.03 : 0.06) ? Math.sign(e) : 0, deriva: curva && Math.sign(e) === Math.sign(kf), turbo: a.turbo > 0.6 && k < 0.004 } }); }
    while (coda.length && coda[0].t <= t) ora = coda.shift()!.c; return ora.freno ? { ...ora, gas: 0 } : ora; };
}
/** Una gara intera: urti contro i muretti e contro gli altri, secondi a contatto col bordo, tempo e posto. */
export function gioca(g: Gara, seme = 7, ritardo = 0.2) {
  const m = umano(seme, ritardo); let muri = 0, strofina = 0, auto = 0, prima = 0; for (let i = 0; i < 120 * 400 && !g.finita; i++) { g.passa(DT, g.t > 0 ? m(g.io.auto) : FERMO); const b = g.io.auto.botto; for (const f of g.fatti.splice(0)) if (f.che === 'botto') auto++; if (Math.abs(g.io.auto.d) > g.bordo - 0.05) { if (b > prima + 0.08) muri++; strofina += DT; } prima = b; }
  return { muri, strofina: +strofina.toFixed(1), auto, tempo: +g.io.tempo.toFixed(1), posto: g.esito || g.io.posto, punti: Math.round(g.punti), cattura: +g.cattura.toFixed(2) };
}
