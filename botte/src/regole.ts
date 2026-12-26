/** Regole del paese vivo: quanto ti cercano, quanto cresci, che lavori fai. Solo numeri, niente grafica. */
import type { IdTipo } from './arcade';
import type { IdArma, Paesano } from './mondo';

// ---------- difficoltà ----------
export type Difficolta = 'facile' | 'normale' | 'bastardo';
/** `danno`: quanto male fanno a te. `vita`: quanto reggono loro. */
export const DIFFICOLTA: Record<Difficolta, { nome: string; danno: number; vita: number }> = { facile: { nome: 'Facile', danno: 0.65, vita: 0.8 }, normale: { nome: 'Normale', danno: 1, vita: 1 }, bastardo: { nome: 'Bastardo', danno: 1.55, vita: 1.4 } };
const GIRO: Difficolta[] = ['facile', 'normale', 'bastardo'];
export const dopoDifficolta = (d: Difficolta) => GIRO[(GIRO.indexOf(d) + 1) % GIRO.length];

// ---------- quello che impari ----------
export type Stat = 'forza' | 'resistenza' | 'velocita';
export const STAT: Record<Stat, { nome: string; testo: string; come: string }> = {
  forza: { nome: 'Forza', testo: 'meni più forte', come: 'Cresce coi pugni e in palestra' },
  resistenza: { nome: 'Resistenza', testo: 'reggi di più', come: 'Cresce prendendole' },
  velocita: { nome: 'Velocità', testo: 'corri e colpisci prima', come: 'Cresce correndo, coi calci e ballando' },
};
export const LIV_MAX = 10;
/** Punti in tutto che servono per arrivare al livello `n`. */
export const serve = (n: number) => 12 * n * (n + 2);
export function livello(p: number) { let n = 0; while (n < LIV_MAX && p >= serve(n + 1)) n++; return n; }
/** Da 0 a 1: quanto manca al prossimo. */
export const avanzamento = (p: number) => { const n = livello(p); return n >= LIV_MAX ? 1 : (p - serve(n)) / (serve(n + 1) - serve(n)); };
export const molt = { danno: (l: number) => 1 + l * 0.045, subito: (l: number) => 1 - l * 0.035, vita: (l: number) => l * 4, passo: (l: number) => 1 + l * 0.022, colpi: (l: number) => 1 + l * 0.018 };
export type IdMossa = 'CCP' | 'PPCC' | 'PPPPC' | 'pesante' | 'duro' | 'sete' | 'doppio';
export const IMPARA: { id: IdMossa; stat: Stat; liv: number; nome: string; testo: string }[] = [
  { id: 'CCP', stat: 'forza', liv: 2, nome: 'Tritacarne', testo: 'Calcio, calcio, pugno' },
  { id: 'pesante', stat: 'forza', liv: 4, nome: 'Mano pesante', testo: 'Il cazzotto carico si prepara prima' },
  { id: 'PPPPC', stat: 'forza', liv: 6, nome: 'Demolizione', testo: 'Quattro pugni e un calcio' },
  { id: 'duro', stat: 'resistenza', liv: 3, nome: 'Duro a morire', testo: 'Una volta al giorno ti rialzi' },
  { id: 'sete', stat: 'resistenza', liv: 5, nome: 'Sete di rissa', testo: 'Chi stendi ti ridà vita' },
  { id: 'PPCC', stat: 'velocita', liv: 2, nome: 'Ghigliottina', testo: 'Pugno, pugno, calcio, calcio' },
  { id: 'doppio', stat: 'velocita', liv: 4, nome: 'Doppio salto', testo: 'Salta ancora mentre sei in aria' },
];
export const impara = (c: Record<Stat, number>) => IMPARA.filter((m) => livello(c[m.stat]) >= m.liv).map((m) => m.id);
export const FIATO = 3; // allenamenti al giorno

// ---------- ricercato ----------
export const REATI = { menato: 0.45, steso: 0.7, mozzato: 0.45, sparo: 0.4, investito: 0.6, legge: 0.5 };
export const stelle = (r: number) => Math.min(5, Math.floor(r + 1e-6));
export const multa = (r: number) => [0, 30, 60, 110, 170, 250][stelle(r)];
/** Quante guardie arrivano per volta. */
export const guardie = (r: number) => [0, 1, 2, 2, 3, 4][stelle(r)];
/** Se non combini niente si dimenticano: una stella ogni minuto e mezzo, la metà se stai ancora menando. */
export const sbollisce = (r: number, dt: number, rissa: boolean) => Math.max(0, r - dt / (rissa ? 260 : 90));

// ---------- la tua banda ----------
export const BANDA_MAX = 2, GIRO_PREZZO = 8;
/** Quante bevute ci vogliono per farselo amico. Chi scappa sempre non viene, e la legge nemmeno. */
export const bevute = (p: Paesano) => (p.car === 'legge' || p.car === 'fifone' || p.banco ? Infinity : p.car === 'rissoso' ? 3 : 2);

// ---------- capibanda ----------
export const PER_CAPO = 12;
export interface Capo { tipo: IdTipo; arma: IdArma; grido: string }
export const CAPI: Capo[] = [
  { tipo: 'toto', arma: 'chiave', grido: 'Chi ha toccato i miei ragazzi?' },
  { tipo: 'assunta', arma: 'mattarello', grido: 'Ti spiano come la pasta!' },
  { tipo: 'divino', arma: 'statuetta', grido: 'Inchinati, pezzente!' },
];

// ---------- lavori ----------
export const PORTA_ONDE = [2, 3, 5], PORTA_PAGA = 90;
export interface Sfida { id: string; nome: string; tipo: IdTipo; dur: number; quota: number; testo: string }
export const SFIDE: Sfida[] = [
  { id: 'katia', nome: 'La Furia', tipo: 'motociclista', dur: 1, quota: 1.6, testo: 'Veloce e cattiva' },
  { id: 'brando', nome: 'Il Frigo', tipo: 'buttafuori', dur: 1.15, quota: 2.1, testo: 'Grosso, lento, fa malissimo' },
  { id: 'chef', nome: 'Il Macellaio', tipo: 'chef', dur: 1.1, quota: 3.2, testo: 'Nessuno l\u2019ha mai steso' },
];
export const PUNTATE = [20, 50, 100];
/** Quanto è facile che paghi solo a parole. */
export const paura = (p: Paesano, forza: number) => Math.min(0.95, (p.car === 'fifone' ? 0.85 : p.car === 'normale' ? 0.45 : 0.1) + forza * 0.03);
export const FETTA = 0.4;
