// Monete, livelli, mazzo e preferenze restano sul telefono.
import { CARTE, EROI, ELENCO, LIVELLO_MAX, MAZZO_INIZIALE, prezzo, type IdCarta, type IdEroe } from './carte';
import type { Difficolta } from './ia';

export interface Dati {
  v: 1; monete: number; livelli: Record<IdCarta, number>; eroi: Record<IdEroe, number>; mazzo: IdCarta[]; eroe: IdEroe; difficolta: Difficolta;
  vinte: number; perse: number; pari: number; visto: number; musica: boolean; suoni: boolean; scosse: boolean; vibra: boolean; grafica: 'auto' | 'alta' | 'bassa';
}
const CHIAVE = 'duerive.v1';
export const nuovi = (): Dati => ({ v: 1, monete: 120, livelli: Object.fromEntries(ELENCO.map((i) => [i, 1])) as Dati['livelli'], eroi: { bruna: 1, vesper: 1 }, mazzo: [...MAZZO_INIZIALE], eroe: 'bruna', difficolta: 'facile', vinte: 0, perse: 0, pari: 0, visto: 0, musica: true, suoni: true, scosse: true, vibra: true, grafica: 'auto' });

/** rimette a posto un salvataggio vecchio o rovinato senza buttare quello che è buono */
export function sistema(x: unknown): Dati {
  const n = nuovi(); if (!x || typeof x !== 'object') return n;
  const d = x as Partial<Dati>, num = (v: unknown, a: number, b: number, def: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(b, Math.max(a, Math.floor(v))) : def), si = (v: unknown, def: boolean) => (typeof v === 'boolean' ? v : def);
  n.monete = num(d.monete, 0, 1e9, n.monete);
  for (const i of ELENCO) n.livelli[i] = num(d.livelli?.[i], 1, LIVELLO_MAX, 1);
  for (const e of Object.keys(EROI) as IdEroe[]) n.eroi[e] = num(d.eroi?.[e], 1, LIVELLO_MAX, 1);
  if (Array.isArray(d.mazzo) && d.mazzo.length === 8 && new Set(d.mazzo).size === 8 && d.mazzo.every((i) => i in CARTE)) n.mazzo = [...d.mazzo];
  if (d.eroe && d.eroe in EROI) n.eroe = d.eroe;
  if (d.difficolta && ['facile', 'medio', 'difficile'].includes(d.difficolta)) n.difficolta = d.difficolta;
  if (d.grafica && ['auto', 'alta', 'bassa'].includes(d.grafica)) n.grafica = d.grafica;
  n.vinte = num(d.vinte, 0, 1e9, 0); n.perse = num(d.perse, 0, 1e9, 0); n.pari = num(d.pari, 0, 1e9, 0); n.visto = num(d.visto, 0, 9, 0);
  n.musica = si(d.musica, true); n.suoni = si(d.suoni, true); n.scosse = si(d.scosse, true); n.vibra = si(d.vibra, true);
  return n;
}
export function carica(): Dati { try { return sistema(JSON.parse(localStorage.getItem(CHIAVE) ?? 'null')); } catch { return nuovi(); } }
export function salva(d: Dati) { try { localStorage.setItem(CHIAVE, JSON.stringify(d)); } catch { /* memoria piena o bloccata: si gioca lo stesso */ } }

export const costoSalita = (d: Dati, id: IdCarta | IdEroe) => id in EROI ? Math.round(prezzo(d.eroi[id as IdEroe]) * 1.6 / 5) * 5 : prezzo(d.livelli[id as IdCarta]);
export function sali(d: Dati, id: IdCarta | IdEroe): boolean {
  const e = id in EROI, liv = e ? d.eroi[id as IdEroe] : d.livelli[id as IdCarta], c = costoSalita(d, id);
  if (liv >= LIVELLO_MAX || d.monete < c) return false;
  d.monete -= c; if (e) d.eroi[id as IdEroe]++; else d.livelli[id as IdCarta]++;
  return true;
}
export const livelloMedio = (d: Dati) => Math.round(d.mazzo.reduce((a, i) => a + d.livelli[i], 0) / 8);
/** a che livello gioca il computer: il facile resta indietro, il difficile ti sta un passo avanti */
export function livelloNemico(d: Dati) { const m = livelloMedio(d); return d.difficolta === 'facile' ? Math.max(1, m - 1) : d.difficolta === 'medio' ? m : Math.min(LIVELLO_MAX + 2, m + 1); }
export function premio(dif: Difficolta, esito: -1 | 0 | 1, corone: number) { const b = { facile: 60, medio: 110, difficile: 180 }[dif]; return Math.round((esito > 0 ? b : esito === 0 ? b * 0.5 : b * 0.25) / 5) * 5 + corone * 10; }
