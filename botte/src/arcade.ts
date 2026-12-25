/** Regole dell'arcade: locali, clienti, ondate e punti. Niente grafica qui dentro. */
import type { Mossa } from './dati';

export type Luogo = 'pub' | 'ristorante' | 'cinema';
export type IdTipo =
  | 'cliente' | 'ubriaco' | 'motociclista' | 'barista' | 'buttafuori' | 'elegante' | 'turista' | 'cameriere' | 'cuoco' | 'spettatore' | 'cinefilo' | 'maschera'
  | 'capobanda' | 'chef' | 'divo'
  | 'toto' | 'assunta' | 'divino'
  | 'maresciallo' | 'vicino' | 'suocera' | 'clown' | 'babbo' | 'bambola';
/** `da`: prima ondata in cui può entrare. `forza`: quanto pesa nel conto dell'ondata. */
export interface Tipo { nome: string; vita: number; danno: number; passo: number; massa: number; portata: number; mosse: [Mossa, number][]; volo: number; punti: number; da: number; forza: number; barcolla?: boolean; capo?: boolean; /** cosa tira con la mossa `lancia` */ tira?: string }
export const TIPI: Record<IdTipo, Tipo> = {
  cliente: { nome: 'Cliente', vita: 46, danno: 6, passo: 2.3, massa: 72, portata: 1.55, mosse: [], volo: 10.5, punti: 100, da: 1, forza: 1 },
  ubriaco: { nome: 'Ubriacone', vita: 58, danno: 7, passo: 1.7, massa: 82, portata: 1.7, mosse: [], volo: 10, punti: 110, da: 1, forza: 1, barcolla: true },
  elegante: { nome: 'Elegantone', vita: 44, danno: 6, passo: 2.4, massa: 74, portata: 1.55, mosse: [], volo: 11, punti: 100, da: 1, forza: 1 },
  turista: { nome: 'Turista', vita: 52, danno: 6, passo: 2.1, massa: 86, portata: 1.55, mosse: [['telecinesi', 11]], volo: 9.5, punti: 120, da: 2, forza: 1.2 },
  spettatore: { nome: 'Spettatore', vita: 46, danno: 6, passo: 2.3, massa: 70, portata: 1.55, mosse: [], volo: 10.5, punti: 100, da: 1, forza: 1 },
  cinefilo: { nome: 'Cinefilo', vita: 40, danno: 7, passo: 2.7, massa: 62, portata: 1.55, mosse: [], volo: 12, punti: 110, da: 1, forza: 1 },
  cameriere: { nome: 'Cameriere', vita: 48, danno: 6, passo: 2.9, massa: 66, portata: 1.55, mosse: [['telecinesi', 8]], volo: 11.5, punti: 130, da: 1, forza: 1.2 },
  barista: { nome: 'Barista', vita: 62, danno: 8, passo: 2.3, massa: 78, portata: 1.7, mosse: [['telecinesi', 8]], volo: 10.5, punti: 140, da: 2, forza: 1.4 },
  maschera: { nome: 'Maschera', vita: 60, danno: 8, passo: 2.6, massa: 72, portata: 1.75, mosse: [['carica', 12]], volo: 11, punti: 140, da: 2, forza: 1.4 },
  cuoco: { nome: 'Cuoco', vita: 88, danno: 11, passo: 2, massa: 96, portata: 1.8, mosse: [['carica', 13]], volo: 9.5, punti: 180, da: 3, forza: 2 },
  motociclista: { nome: 'Motociclista', vita: 92, danno: 10, passo: 2.2, massa: 98, portata: 1.75, mosse: [['carica', 10]], volo: 9.5, punti: 180, da: 3, forza: 2 },
  buttafuori: { nome: 'Buttafuori', vita: 150, danno: 13, passo: 1.9, massa: 118, portata: 1.9, mosse: [['carica', 9]], volo: 8.5, punti: 300, da: 4, forza: 3 },
  capobanda: { nome: 'Capobanda', vita: 330, danno: 15, passo: 2.1, massa: 135, portata: 2, mosse: [['schianto', 10], ['carica', 8], ['telecinesi', 11]], volo: 8.5, punti: 1000, da: 5, forza: 5, capo: true },
  chef: { nome: 'Lo Chef', vita: 310, danno: 16, passo: 2.2, massa: 128, portata: 2, mosse: [['telecinesi', 6], ['carica', 9], ['schianto', 13]], volo: 8.5, punti: 1000, da: 5, forza: 5, capo: true },
  divo: { nome: 'Il Divo', vita: 290, danno: 14, passo: 2.7, massa: 100, portata: 1.9, mosse: [['carica', 6], ['schianto', 10]], volo: 9.5, punti: 1000, da: 5, forza: 5, capo: true },
  maresciallo: { nome: 'Maresciallo', vita: 170, danno: 12, passo: 2.7, massa: 95, portata: 1.8, mosse: [['carica', 9]], volo: 9, punti: 400, da: 99, forza: 3 },
  // capibanda del paese
  toto: { nome: 'Totò Chiave Inglese', vita: 300, danno: 15, passo: 2.3, massa: 132, portata: 2.1, mosse: [['vortice', 7], ['schianto', 11], ['carica', 9]], volo: 8.5, punti: 1200, da: 99, forza: 5, capo: true },
  assunta: { nome: 'Donna Assunta', vita: 290, danno: 14, passo: 2.5, massa: 105, portata: 1.95, mosse: [['carica', 6], ['lancia', 5], ['vortice', 8]], volo: 9, punti: 1200, da: 99, forza: 5, capo: true, tira: 'piatto' },
  divino: { nome: 'Il Commendatore', vita: 280, danno: 16, passo: 2.8, massa: 98, portata: 2, mosse: [['vortice', 5], ['telecinesi', 8], ['carica', 10]], volo: 9.5, punti: 1200, da: 99, forza: 5, capo: true },
  // ospiti delle tre
  vicino: { nome: 'I vicini', vita: 105, danno: 8, passo: 2.3, massa: 78, portata: 1.65, mosse: [['lancia', 9]], volo: 10, punti: 200, da: 99, forza: 2, tira: 'ciabatta' },
  suocera: { nome: 'La suocera', vita: 420, danno: 13, passo: 2.2, massa: 88, portata: 1.8, mosse: [['lancia', 2.6], ['carica', 9]], volo: 9, punti: 900, da: 99, forza: 5, capo: true, tira: 'piatto' },
  clown: { nome: 'Il clown', vita: 430, danno: 12, passo: 2.9, massa: 74, portata: 1.75, mosse: [['lancia', 4], ['carica', 7], ['schianto', 12]], volo: 11.5, punti: 900, da: 99, forza: 5, capo: true, tira: 'torta' },
  babbo: { nome: 'Babbo Natale', vita: 600, danno: 15, passo: 1.9, massa: 140, portata: 2, mosse: [['lancia', 4.5], ['schianto', 9], ['carica', 10]], volo: 8, punti: 900, da: 99, forza: 5, capo: true, barcolla: true, tira: 'regalo' },
  bambola: { nome: 'La bambola', vita: 330, danno: 10, passo: 3.1, massa: 34, portata: 1.35, mosse: [['svanisci', 6], ['telecinesi', 7]], volo: 13.5, punti: 900, da: 99, forza: 5 },
};

export interface DatiLuogo { id: Luogo; nome: string; sotto: string; gente: IdTipo[]; capo: IdTipo }
export const LUOGHI: DatiLuogo[] = [
  { id: 'pub', nome: 'Pub', sotto: 'Hai rovesciato la birra a quello sbagliato.', gente: ['ubriaco', 'ubriaco', 'cliente', 'barista', 'motociclista', 'buttafuori'], capo: 'capobanda' },
  { id: 'ristorante', nome: 'Ristorante', sotto: 'Hai chiesto l\u2019ananas sulla pizza.', gente: ['elegante', 'cliente', 'cameriere', 'turista', 'cuoco', 'buttafuori'], capo: 'chef' },
  { id: 'cinema', nome: 'Cinema', sotto: 'Ti ha squillato il telefono sul finale.', gente: ['spettatore', 'spettatore', 'cinefilo', 'cliente', 'maschera', 'buttafuori'], capo: 'divo' },
];
export const luogo = (id: Luogo) => LUOGHI.find((l) => l.id === id)!;

/** Chi arriva nell'ondata `n` (si conta da 1): sempre di più, e ogni cinque un capo. */
export function ondataArcade(n: number, l: DatiLuogo, caso: () => number = Math.random): IdTipo[] {
  const fila: IdTipo[] = []; let soldi = 1.6 + n * 1.25;
  if (n % 5 === 0) { fila.push(l.capo); soldi -= 3; }
  const ok = l.gente.filter((t) => TIPI[t].da <= n);
  while (soldi > 0.4 && fila.length < 16) {
    const possibili = ok.filter((t) => TIPI[t].forza <= Math.max(1.2, soldi)); const da = possibili.length ? possibili : ok;
    const t = da[Math.floor(caso() * da.length) % da.length]; fila.push(t); soldi -= TIPI[t].forza;
  }
  return fila;
}
/** Quanti in piedi insieme: gli altri aspettano fuori dalla porta. */
export const insieme = (n: number) => (n < 3 ? 3 : n < 7 ? 4 : 5);
export const tosti = (n: number) => 1 + (n - 1) * 0.055;
/** Ogni tre stesi di fila il moltiplicatore sale di uno, fino a cinque. */
export const volte = (serie: number) => Math.min(5, 1 + Math.floor(serie / 3));
/** Dopo l'ondata 3, 6, 9... si sceglie un vizio. */
export const premio = (n: number) => n % 3 === 0;
