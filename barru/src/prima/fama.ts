// La gente si ricorda: ogni borgo tiene il conto di quello che hai fatto. Regole senza grafica.
import type { Profile } from '../game/save';

/** i borghi dove abita qualcuno che può cambiare idea su di te */
export const PAESI: string[] = ['tollo', 'mulini', 'cadelponte', 'valchiara', 'santacroce', 'borgobrace', 'fontescura', 'malanome', 'villaggio'];
export const fama = (p: Profile, paese: string) => p.fama?.[paese] ?? 0;
export function muta(p: Profile, paese: string, n: number): number {
  if (!PAESI.includes(paese)) return 0;
  const prima = fama(p, paese), dopo = Math.max(-100, Math.min(100, prima + n));
  (p.fama ??= {})[paese] = dopo;
  return dopo - prima;
}
export const chiuso = (p: Profile, paese: string) => fama(p, paese) <= -50;
/** quanto si paga: 1 = prezzo pieno */
export function prezzo(p: Profile, paese: string): number {
  const f = fama(p, paese);
  return f >= 80 ? 0.85 : f >= 50 ? 0.9 : f >= 20 ? 0.95 : f <= -20 ? 1.1 : 1;
}
export function grado(p: Profile, paese: string): { nome: string; nota: string } {
  const f = fama(p, paese);
  if (f >= 80) return { nome: 'Uno di casa', nota: 'Sconto del 15%' };
  if (f >= 50) return { nome: 'Amato', nota: 'Sconto del 10%' };
  if (f >= 20) return { nome: 'Benvoluto', nota: 'Sconto del 5%' };
  if (f > -20) return { nome: 'Conosciuto', nota: 'Prezzi normali' };
  if (f > -50) return { nome: 'Guardato male', nota: 'Prezzi più alti del 10%' };
  return { nome: 'Temuto', nota: 'Le botteghe ti chiudono la porta' };
}
const BUONI = ['Buongiorno, Barrù!', 'Guarda chi c’è! Vieni, vieni.', 'Per te c’è sempre posto.', 'Mio figlio dice che da grande vuole essere te.', 'Grazie ancora, sai?'];
const CATTIVI = ['…Dentro. Tutti dentro.', 'Non guardarlo.', 'Ha ancora il coraggio di passare di qui.', 'Chiudi la finestra, piano.', 'Tieni i bambini lontani.'];
/** Cosa ti dice chi incroci (null: niente, sei uno che passa). */
export function saluto(p: Profile, paese: string, n: number): string | null {
  const f = fama(p, paese);
  return f >= 20 ? BUONI[n % BUONI.length] : f <= -20 ? CATTIVI[n % CATTIVI.length] : null;
}
export const RIFIUTO = ['La serranda scende prima che tu apra bocca.', '«Siamo chiusi.» Il banco è pieno di roba.', '«Per te no. Non ancora.»'];
