/** Gli incarichi dei due villaggi: si accettano parlando, valgono per tutti e due i giocatori, e fanno salire la stima. */
import { BARATTI, BESTIARIO, COSE, type Cosa, type Genere } from './dati';
import { LUOGHI, RELITTO } from './terreno';
import type { Gioco } from './gioco';
export type Tribu = 'lago' | 'ocra';
export interface Incarico { t: string; nota: string; porta?: Partial<Record<Cosa, number>>; caccia?: [Genere, number]; vai?: { x: number; z: number; r: number }; dona: Partial<Record<Cosa, number>> }
const L = (id: string) => { const l = LUOGHI.find((q) => q.id === id)!; return { x: l.x, z: l.z, r: l.r + 6 }; };
export const INCARICHI: Record<Tribu, Incarico[]> = {
  lago: [{ t: 'Pesce per il fuoco', nota: 'Porta 4 pesci: si pescano con la canna', porta: { pesce: 4 }, dona: { ambra: 5, corda: 3 } }, { t: 'Coperte per l’inverno', nota: 'Porta 5 pelli', porta: { pelle: 5 }, dona: { ambra: 8, benda: 2 } }, { t: 'Il fratello disperso', nota: 'Cerca tracce al Borgo dei pescatori', vai: L('borgo'), dona: { ambra: 6, pesce: 3, nastro: 2 } }, { t: 'Cinghiali nell’orto', nota: 'Caccia 2 cinghiali', caccia: ['cinghiale', 2], dona: { ambra: 7, patata: 6, zucca: 2 } }, { t: 'La nave affondata', nota: 'Nuota fino al relitto, a sud: l’albero spunta dall’acqua', vai: { ...RELITTO, r: 12 }, dona: { ambra: 10, cristallo: 1 } }, { t: 'Medicine', nota: 'Porta 8 erbe curative', porta: { erba: 8 }, dona: { ambra: 5, benda: 4 } }],
  ocra: [{ t: 'Pietre per il muro', nota: 'Porta 30 pietre', porta: { pietra: 30 }, dona: { freccia: 14, osso: 3 } }, { t: 'I Pallidi sono vicini', nota: 'Ferma 4 Pallidi', caccia: ['pallido', 4], dona: { ambra: 8, zanna: 3 } }, { t: 'Zanne per gli anziani', nota: 'Porta 5 zanne', porta: { zanna: 5 }, dona: { ambra: 9, corda: 4 } }, { t: 'Guarda dentro la tana', nota: 'Arriva alla Tana dei Pallidi, a nord-ovest', vai: L('tana'), dona: { freccia: 16, ambra: 6 } }, { t: 'Festa di caccia', nota: 'Porta 6 carni arrosto', porta: { arrosto: 6 }, dona: { ambra: 8, pelle: 4 } }, { t: 'Il capo col teschio', nota: 'Ferma il Capo dei Pallidi, nella sua tana', caccia: ['capo', 1], dona: { ambra: 14, zanna: 6, chiodi: 20 } }] };
export const STIMA_MAX = 5;
/** conti: `stima_t`, `fatti_t` quanti portati a termine, `ora_t` 1+indice di quello in corso, `base_t` prede all'inizio, `visto_t` 1 se il posto è stato raggiunto. */
export class Incarichi {
  constructor(private G: Gioco) {}
  stima(t: Tribu) { return this.G.conti[`stima_${t}`] ?? 0; }
  inCorso(t: Tribu): Incarico | null { const k = this.G.conti[`ora_${t}`] ?? 0; return k ? INCARICHI[t][k - 1] ?? null : null; }
  /** Il prossimo da proporre: in pace niente incarichi di guerra. */
  prossimo(t: Tribu): Incarico { const l = INCARICHI[t], n = this.G.conti[`fatti_${t}`] ?? 0; for (let i = 0; i < l.length; i++) { const q = l[(n + i) % l.length]; if (!(this.G.pacifica && q.caccia && BESTIARIO[q.caccia[0]].gruppo === 'Nemici')) return q; } return l[0]; }
  private uccisi(g: Genere) { return this.G.visti.get(g)?.u ?? 0; }
  /** A che punto è: [fatto, quanti ne servono]. */
  punto(t: Tribu): [number, number] { const q = this.inCorso(t), G = this.G; if (!q) return [0, 1]; if (q.caccia) return [Math.min(q.caccia[1], Math.max(0, this.uccisi(q.caccia[0]) - (G.conti[`base_${t}`] ?? 0))), q.caccia[1]]; if (q.vai) return [G.conti[`visto_${t}`] ? 1 : 0, 1]; const k = Object.keys(q.porta!)[0] as Cosa; return [Math.min(G.n(k), q.porta![k]!), q.porta![k]!]; }
  accetta(t: Tribu) { const G = this.G, q = this.prossimo(t); if (this.inCorso(t)) return ''; G.conti[`base_${t}`] = q.caccia ? this.uccisi(q.caccia[0]) : 0; G.conti[`visto_${t}`] = 0; G.conti[`ora_${t}`] = INCARICHI[t].indexOf(q) + 1; G.tutti(() => G.ui.nota(`Nuovo incarico: ${q.t}`, 'bene')); G.au.suona('nota', null, { vol: 0.5 }); return 'Accettato'; }
  consegna(t: Tribu): string { const G = this.G, q = this.inCorso(t); if (!q) return ''; const [a, b] = this.punto(t); if (a < b) return 'Non hai ancora finito'; if (q.porta) G.paga(q.porta); for (const k in q.dona) G.da(k as Cosa, q.dona[k as Cosa]!, true); G.conti[`ora_${t}`] = 0; G.conti[`fatti_${t}`] = (G.conti[`fatti_${t}`] ?? 0) + 1; const s = this.stima(t); if (s < STIMA_MAX) G.conti[`stima_${t}`] = s + 1; G.au.suona('arpa'); G.tutti(() => G.ui.titolo('Incarico finito', s < STIMA_MAX ? `La stima ${t === 'lago' ? 'della Gente del Lago' : 'dell’Ocra'} sale a ${s + 1}` : 'Ti rispettano tutti')); if (t === 'ocra' && s + 1 === 3) setTimeout(() => G.ui.nota('L’Ocra ora veglia di notte: agli assalti verranno in meno', 'bene'), 3500); return 'Grazie. Ecco la ricompensa'; }
  private t = 0;
  passo(dt: number) { if ((this.t += dt) < 0.5) return; this.t = 0; const G = this.G; for (const t of ['lago', 'ocra'] as const) { const q = this.inCorso(t); if (!q) continue; if (q.vai && !G.conti[`visto_${t}`] && Math.hypot(G.io.x - q.vai.x, G.io.z - q.vai.z) < q.vai.r) { G.conti[`visto_${t}`] = 1; G.tutti(() => G.ui.nota(`${q.t}: torna al villaggio a raccontarlo`, 'bene')); G.au.suona('nota'); } if (q.caccia) { const [a, b] = this.punto(t), k = `${t}${G.conti[`fatti_${t}`] ?? 0}`; if (a >= b && !G.detto.has(k)) { G.detto.add(k); G.ui.nota(`${q.t}: finito, torna al villaggio`, 'bene'); } } } }
  /** Gli scambi di quel villaggio, compresi quelli ancora chiusi. */
  scambi(t: Tribu) { return BARATTI.map((b, i) => ({ b, i, chiuso: (b.stima ?? 0) > this.stima(t) ? b.stima! : 0 })).filter((q) => (q.b.chi ?? 'lago') === t); }
}
export const dono = (d: Partial<Record<Cosa, number>>) => (Object.keys(d) as Cosa[]).map((c) => `${d[c]} ${COSE[c].nome.toLowerCase()}`).join(', ');
