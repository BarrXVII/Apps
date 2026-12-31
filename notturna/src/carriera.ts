/** La carriera: eventi, premi, auto da comprare e pezzi da montare. Nessuna grafica. */
import { AUTO, type Scheda } from './dati'; import type { Modo } from './modi';
export interface Evento { id: string; nome: string; modo: Modo; luogo: string; /** Percorso pronto della mappa. */ pronto?: number; contrario?: boolean; giri: number; livello: number; premio: number; /** Duello: nome del rivale. */ capo?: string }
export const TAPPE: { nome: string; eventi: Evento[] }[] = [
  { nome: 'Strade nuove', eventi: [
    { id: 'a1', nome: 'Prima pioggia', modo: 'gara', luogo: 'citta', giri: 2, livello: 0, premio: 1500 },
    { id: 'a2', nome: 'Di traverso', modo: 'derapate', luogo: 'citta', giri: 1, livello: 0, premio: 1500 },
    { id: 'a3', nome: 'Ultimo fuori', modo: 'eliminazione', luogo: 'citta', giri: 1, livello: 0, premio: 2000 },
    { id: 'a4', nome: 'Duello con Ruggine', modo: 'gara', luogo: 'citta', giri: 2, livello: 0.6, premio: 4000, capo: 'Ruggine' } ] },
  { nome: 'Tollo di notte', eventi: [
    { id: 'b1', nome: 'Giro del centro', modo: 'gara', luogo: 'tollo', pronto: 0, giri: 3, livello: 0.4, premio: 3000 },
    { id: 'b2', nome: 'Sirene in campagna', modo: 'fuga', luogo: 'tollo', pronto: 3, giri: 1, livello: 0.3, premio: 3500 },
    { id: 'b3', nome: 'Curve degli Olmi', modo: 'derapate', luogo: 'tollo', pronto: 2, giri: 2, livello: 1, premio: 3500 },
    { id: 'b4', nome: 'Duello con La Vipera', modo: 'gara', luogo: 'tollo', pronto: 1, giri: 3, livello: 0.9, premio: 7000, capo: 'La Vipera' } ] },
  { nome: 'I re della notte', eventi: [
    { id: 'c1', nome: 'Campagna al contrario', modo: 'gara', luogo: 'tollo', pronto: 3, contrario: true, giri: 2, livello: 0.9, premio: 5000 },
    { id: 'c2', nome: 'Resta l’ultimo', modo: 'eliminazione', luogo: 'tollo', pronto: 0, giri: 1, livello: 1.4, premio: 5500 },
    { id: 'c3', nome: 'Città blindata', modo: 'fuga', luogo: 'citta', giri: 1, livello: 0.3, premio: 6000 },
    { id: 'c4', nome: 'Duello con Nerone', modo: 'gara', luogo: 'citta', giri: 3, livello: 1.85, premio: 15000, capo: 'Nerone' } ] },
];
export const EVENTI = TAPPE.flatMap((t) => t.eventi);
export const PREZZI: Record<string, number> = { goblin: 0, saba: 6000, azura: 9000, tokii: 12000 };
export const PEZZI = [{ id: 'motore', nome: 'Motore' }, { id: 'gomme', nome: 'Gomme' }, { id: 'nos', nome: 'NOS' }] as const, COSTI = [1200, 2600, 4800];
export type Pezzo = (typeof PEZZI)[number]['id']; export type Montati = Partial<Record<Pezzo, number>>;
export interface Carriera { soldi: number; auto: string; mie: string[]; pezzi: Record<string, Montati>; /** Miglior posto in ogni evento. */ fatti: Record<string, number> }
export const inizio = (): Carriera => ({ soldi: 1000, auto: 'goblin', mie: ['goblin'], pezzi: {}, fatti: {} });
/** L'auto con quello che ci è montato sopra. */
export function montata(id: string, m: Montati = {}): Scheda { const a = AUTO.find((x) => x.id === id) ?? AUTO[0], e = m.motore ?? 0, g = m.gomme ?? 0, n = m.nos ?? 0; return { ...a, vmax: a.vmax * (1 + 0.017 * e), spinta: a.spinta * (1 + 0.05 * e), tenuta: a.tenuta * (1 + 0.04 * g), nos: 1 + 0.17 * n }; }
/** Superato: podio, medaglia o fuga riuscita; i duelli si devono vincere. */
export const superato = (e: Evento, posto?: number) => !!posto && posto <= (e.capo || e.modo === 'fuga' ? 1 : 3);
export const aperto = (c: Carriera, e: Evento) => { const i = EVENTI.indexOf(e); return i <= 0 || superato(EVENTI[i - 1], c.fatti[EVENTI[i - 1].id]); };
export const prossimo = (c: Carriera) => EVENTI.find((e) => aperto(c, e) && !superato(e, c.fatti[e.id])) ?? null;
/** Segna il risultato e paga: rifare un evento già superato rende meno. */
export function incassa(c: Carriera, e: Evento, posto: number) { const gia = superato(e, c.fatti[e.id]), ok = superato(e, posto), parte = ok ? [1, 0.6, 0.4][posto - 1] ?? 0.4 : 0.12, s = Math.round(e.premio * parte * (gia ? 0.4 : 1) / 50) * 50; c.soldi += s; c.fatti[e.id] = Math.min(c.fatti[e.id] ?? 99, posto); return s; }
export function compra(c: Carriera, id: string) { const p = PREZZI[id]; if (p === undefined || c.mie.includes(id) || c.soldi < p) return false; c.soldi -= p; c.mie.push(id); c.auto = id; return true; }
export function monta(c: Carriera, id: string, k: Pezzo) { const m = (c.pezzi[id] ??= {}), l = m[k] ?? 0; if (l >= COSTI.length || !c.mie.includes(id) || c.soldi < COSTI[l]) return false; c.soldi -= COSTI[l]; m[k] = l + 1; return true; }
