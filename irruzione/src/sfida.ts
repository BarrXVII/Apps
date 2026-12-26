/** Le partite a eliminazioni: modi, classi, regole e chi gioca. Solo dati e conti, niente grafica. */
import { PIANTE, type IdPianta, type Pianta } from './pianta';
import { dado, type Cattivo, type Missione } from './missione';
import { MONTAGGIO, type Attrezzo, type Giubbotto, type IdArma, type Montaggio, type Zaino } from './dati';
export type Modo = 'squadre' | 'ffa';
export const MODI: Record<Modo, { nome: string; breve: string; meta: number; durata: number }> = {
  squadre: { nome: 'Squadre', breve: 'La tua squadra contro la loro', meta: 25, durata: 360 },
  ffa: { nome: 'Tutti contro tutti', breve: 'Nessun amico. Vince chi ne prende di più', meta: 15, durata: 360 },
};
export type IdClasse = 'assalto' | 'incursore' | 'breccia' | 'tiratore' | 'medico';
export interface Classe { nome: string; nota: string; arma: IdArma; pezzi: Montaggio; giubbotto: Giubbotto; attrezzi: Record<Attrezzo, number>; /** moltiplicatori: passo, tempo di ricarica, tempo di cura, rumore dei passi */ vel: number; ric: number; cura: number; passi: number; /** per il computer: a che distanza vuole stare */ sta: number }
const attr = (stordente: number, cure: number, caricatori: number): Record<Attrezzo, number> => ({ stordente, cure, caricatori, carica: 0, cunei: 0 });
export const CLASSI: Record<IdClasse, Classe> = {
  assalto: { nome: 'Assalto', nota: 'Fucile automatico. Ricarica più in fretta degli altri.', arma: 'fucile', pezzi: { ...MONTAGGIO, ottica: 'rosso' }, giubbotto: 'leggero', attrezzi: attr(1, 1, 4), vel: 1, ric: 0.78, cura: 1, passi: 1, sta: 11 },
  incursore: { nome: 'Incursore', nota: 'Mitraglietta. Il più veloce, e quasi non lo senti.', arma: 'mitra', pezzi: { ...MONTAGGIO, ottica: 'rosso', sotto: 'laser' }, giubbotto: 'nessuno', attrezzi: attr(2, 1, 4), vel: 1.14, ric: 1, cura: 1, passi: 0.45, sta: 6 },
  breccia: { nome: 'Breccia', nota: 'Canna liscia e giubbotto pesante. Da vicino basta un colpo.', arma: 'pompa', pezzi: { ...MONTAGGIO }, giubbotto: 'pesante', attrezzi: attr(1, 1, 4), vel: 1.06, ric: 0.9, cura: 1, passi: 1.1, sta: 3.5 },
  tiratore: { nome: 'Tiratore', nota: 'Fucile di precisione. Un colpo al petto, uno a terra.', arma: 'cecchino', pezzi: { ...MONTAGGIO, sotto: 'niente' }, giubbotto: 'nessuno', attrezzi: attr(0, 1, 4), vel: 1.05, ric: 1, cura: 1, passi: 0.8, sta: 18 },
  medico: { nome: 'Medico', nota: 'Si cura in metà tempo e rimette in sesto i compagni.', arma: 'mitra', pezzi: { ...MONTAGGIO, ottica: 'rosso', bocca: 'silenziatore' }, giubbotto: 'leggero', attrezzi: attr(1, 4, 3), vel: 1.04, ric: 0.95, cura: 0.5, passi: 0.8, sta: 8 },
};
export const IDCLASSI = Object.keys(CLASSI) as IdClasse[];
export const zainoDi = (c: IdClasse): Zaino => { const q = CLASSI[c]; return { arma: q.arma, pezzi: { pistola: { ...MONTAGGIO }, mitra: { ...q.pezzi }, fucile: { ...q.pezzi }, pompa: { ...q.pezzi }, cecchino: { ...q.pezzi } }, giubbotto: q.giubbotto, attrezzi: { ...q.attrezzi } }; };
export type Mano = 'calmi' | 'svegli' | 'duri';
export const MANI: Record<Mano, { nome: string; mira: number; reagisce: number; punti: number }> = { calmi: { nome: 'Calmi', mira: 0.2, reagisce: 1.5, punti: 0.7 }, svegli: { nome: 'Svegli', mira: 0.5, reagisce: 1, punti: 1 }, duri: { nome: 'Duri', mira: 0.85, reagisce: 0.72, punti: 1.4 } };
export interface Sfida { modo: Modo; mappa: IdPianta; classe: IdClasse; mano: Mano; meta: number; durata: number; inizio: number }
export interface Sfidato extends Cattivo { squadra: number; classe: IdClasse }

const NOMI = ['Corvo', 'Lince', 'Volpe', 'Falco', 'Bora', 'Grillo', 'Tasso', 'Vespa', 'Orso', 'Biscia', 'Gufo', 'Lupo'];
/** I posti di partenza di una squadra: prima quelli dentro il suo campo, poi i più vicini. */
export function partenze(P: Pianta, lato: 0 | 1, r: () => number) { const [x0, z0, x1, z1] = P.partita.campi[lato]; return P.posti.map((q, i) => ({ i, d: Math.hypot(q.p[0] - Math.max(x0, Math.min(x1, q.p[0])), q.p[1] - Math.max(z0, Math.min(z1, q.p[1]))) + r() * 0.5 })).sort((a, b) => a.d - b.d).map((q) => q.i); }
export function generaSfida(modo: Modo, mappa: IdPianta, classe: IdClasse, mano: Mano, seme: number): Missione {
  const P = PIANTE[mappa], r = dado(seme * 17 + 3), n = modo === 'squadre' ? P.partita.squadre * 2 - 1 : P.partita.ffa - 1, nomi = NOMI.slice(), usati = new Set<number>(), lati = [partenze(P, 0, r), partenze(P, 1, r)], mio = (r() < 0.5 ? 0 : 1) as 0 | 1;
  const libero = (l: number[]) => { const i = l.find((k) => !usati.has(k))!; usati.add(i); return i; }, lontano = () => { const l = P.posti.map((q, i) => ({ i, d: Math.min(99, ...[...usati].map((k) => Math.hypot(P.posti[k].p[0] - q.p[0], P.posti[k].p[1] - q.p[1]))) + r() * 2 })).filter((q) => !usati.has(q.i)).sort((a, b) => b.d - a.d)[0].i; usati.add(l); return l; };
  const inizio = modo === 'squadre' ? libero(lati[mio]) : lontano(); const look = ['nathan', 'manuel', 'eric'] as const, M = MANI[mano], quote: IdClasse[] = ['assalto', 'incursore', 'breccia', 'medico', 'tiratore', 'assalto', 'incursore'], cattivi: Sfidato[] = [];
  for (let i = 0; i < n; i++) { const squadra = modo === 'ffa' ? i + 1 : i < P.partita.squadre - 1 ? 0 : 1, k = modo === 'ffa' ? i : squadra ? i - P.partita.squadre + 1 : i, cl = quote[(k + (squadra === 1 && modo === 'squadre' ? 0 : 1) + (r() < 0.3 ? 1 : 0)) % quote.length], C = CLASSI[cl];
    const tinta = modo === 'ffa' ? [0x9a9f8c, 0x7d7468, 0xa8a29a, 0x5c6650, 0x4a5058, 0x8c7a66][i % 6] : squadra ? 0xb8786a : 0x86a4d6;
    cattivi.push({ id: i, nome: nomi.splice(Math.floor(r() * nomi.length), 1)[0], posto: modo === 'ffa' ? lontano() : libero(lati[squadra ? 1 - mio : mio]), modello: look[i % 3], tinta, cappuccio: squadra !== 0, arma: C.arma, coraggio: 1, mira: M.mira + r() * 0.15, giubbotto: C.giubbotto !== 'nessuno', finto: false, ricercato: false, ronda: [], ondata: 0, tono: 0.55 + r() * 0.5, squadra, classe: cl }); }
  const porte: Missione['porte'] = {}; for (const m of P.muri) for (const b of m.buchi ?? []) if ((b.tipo === 'porta' || b.tipo === 'vetrata') && b.id) { const v = r(); porte[b.id] = v < 0.35 ? 'aperta' : v < 0.6 ? 'socchiusa' : 'chiusa'; }
  const spente = r() < 0.35 ? [P.lampade[Math.floor(r() * P.lampade.length)].id] : [], acc = P.lampade.filter((l) => !spente.includes(l.id));
  return { seme, tipo: 'sfida', livello: 1, cattivi, innocenti: [], spente, tremola: r() < 0.5 ? acc[Math.floor(r() * acc.length)].id : null, porte, bomba: -1, tempoBomba: 0, scarpe: 0, tavola: 0, inizio: null, durata: MODI[modo].durata, esca: 0, codice: 'A-100', taglio: 0, sfida: { modo, mappa, classe, mano, meta: MODI[modo].meta, durata: MODI[modo].durata, inizio } };
}
export interface Concorrente { id: number; nome: string; squadra: number; classe: IdClasse; prese: number; cadute: number; fila: number }
/** Il punteggio: chi ha preso chi, e quando la partita è decisa. */
export class Punteggio {
  l: Concorrente[]; constructor(readonly s: Sfida, altri: Sfidato[]) { this.l = [{ id: -1, nome: 'Tu', squadra: 0, classe: s.classe, prese: 0, cadute: 0, fila: 0 }, ...altri.map((c) => ({ id: c.id, nome: c.nome, squadra: c.squadra, classe: c.classe, prese: 0, cadute: 0, fila: 0 }))]; }
  chi(id: number) { return this.l.find((q) => q.id === id)!; } get io() { return this.l[0]; }
  segna(vittima: number, da: number | null) { const v = this.chi(vittima); v.cadute++; v.fila = 0; if (da != null && da !== vittima) { const k = this.chi(da); if (k.squadra !== v.squadra) { k.prese++; k.fila++; } } }
  squadra(n: number) { return this.l.filter((q) => q.squadra === n).reduce((s, q) => s + q.prese, 0); }
  /** Dal primo all'ultimo: contano le eliminazioni, poi chi è caduto meno. */
  get classifica() { return [...this.l].sort((a, b) => b.prese - a.prese || a.cadute - b.cadute || a.id - b.id); }
  get noi() { return this.s.modo === 'squadre' ? this.squadra(0) : this.io.prese; } get loro() { return this.s.modo === 'squadre' ? this.squadra(1) : Math.max(...this.l.slice(1).map((q) => q.prese)); }
  get finita() { return this.noi >= this.s.meta || this.loro >= this.s.meta; } get esito(): 'vinta' | 'persa' | 'pari' { return this.noi > this.loro ? 'vinta' : this.noi < this.loro ? 'persa' : 'pari'; }
  get posto() { return this.classifica.indexOf(this.io) + 1; }
}
export function premio(p: Punteggio) { const k = MANI[p.s.mano].punti, v: { testo: string; punti: number }[] = [], r = (testo: string, punti: number) => { if (punti > 0) v.push({ testo, punti: Math.round(punti * k) }); }; r(p.esito === 'vinta' ? 'Partita vinta' : p.esito === 'pari' ? 'Partita pari' : 'Partita finita', p.esito === 'vinta' ? 80 : p.esito === 'pari' ? 45 : 20); r(`Eliminati: ${p.io.prese}`, p.io.prese * 6); if (p.posto === 1) r('Il migliore della partita', 40); return { voci: v, tot: v.reduce((s, q) => s + q.punti, 0) }; }
