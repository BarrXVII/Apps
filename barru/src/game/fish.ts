// I pesci: quanto pesano, quanto valgono e quanto è difficile tirarli su.
// Ogni pesce preso ha un peso suo, deciso prima del minigioco: più è pesante più è raro
// (il peso esce raramente vicino al massimo), più la zona verde della barra è stretta e
// più il pescivendolo lo paga.
import { ITEM_BY_ID, countItem, type Stack } from './items';

export interface FishDef {
  id: string;
  /** peso minimo e massimo in kg */
  min: number;
  max: number;
  /** dove si trova (per il catalogo) */
  where: string;
  /** colori del modello 3D: dorso, ventre, pinne; disegno sulla pelle */
  body: string;
  belly: string;
  fin: string;
  pattern: 'strisce' | 'macchie' | 'scaglie' | 'luce' | 'oro';
  /** forma: allungato (anguilla, luccio), tondo (carpa), normale */
  shape: 'lungo' | 'tondo' | 'normale';
}

export const FISH: FishDef[] = [
  // comuni
  { id: 'carpa', min: 0.8, max: 9, where: 'Stagni del villaggio e dei prati', body: '#8a7a3a', belly: '#e8d8a0', fin: '#a85a30', pattern: 'scaglie', shape: 'tondo' },
  { id: 'trota', min: 0.3, max: 4, where: 'Fiumi dei prati, del bosco e dei ghiacci', body: '#6a8a6a', belly: '#f0e0d0', fin: '#c87a6a', pattern: 'macchie', shape: 'normale' },
  { id: 'persico', min: 0.2, max: 2.5, where: 'Stagni del villaggio e dei prati', body: '#7a9a3a', belly: '#f0e8b0', fin: '#e06a30', pattern: 'strisce', shape: 'normale' },
  { id: 'pesce-gatto', min: 1, max: 15, where: 'Acque scure della palude', body: '#4a4a3a', belly: '#b8b098', fin: '#3a3a2a', pattern: 'macchie', shape: 'lungo' },
  // rari
  { id: 'luccio', min: 2, max: 22, where: 'Bosco, prati e Picchi di Cenere', body: '#5a7a4a', belly: '#e8e0b8', fin: '#9a6a3a', pattern: 'macchie', shape: 'lungo' },
  { id: 'anguilla', min: 0.5, max: 6, where: 'Palude, cimitero e Picchi di Cenere', body: '#3a4a3a', belly: '#8a9a7a', fin: '#2a3a2a', pattern: 'scaglie', shape: 'lungo' },
  { id: 'pesce-oasi', min: 0.4, max: 5, where: 'Oasi delle Dune di Sale', body: '#d8b878', belly: '#fff0d0', fin: '#e8a050', pattern: 'strisce', shape: 'normale' },
  { id: 'pesce-brace', min: 1, max: 8, where: 'Pozze calde dei Picchi di Cenere', body: '#8a2a1a', belly: '#ffb060', fin: '#ff6a2a', pattern: 'luce', shape: 'normale' },
  // epici
  { id: 'salmone-brina', min: 3, max: 25, where: 'Sotto il ghiaccio di Brinamorta', body: '#8aa8c8', belly: '#f8e0d8', fin: '#d88a8a', pattern: 'macchie', shape: 'normale' },
  { id: 'pesce-lanterna', min: 0.3, max: 3, where: 'Pozze della Selva delle Spore', body: '#2a3a5a', belly: '#6ae8c8', fin: '#4ac8a8', pattern: 'luce', shape: 'tondo' },
  { id: 'storione', min: 10, max: 120, where: 'Acque profonde del bosco e dei prati', body: '#6a6a7a', belly: '#d8d8e0', fin: '#4a4a5a', pattern: 'scaglie', shape: 'lungo' },
  { id: 'pesce-spettro', min: 2, max: 18, where: 'Stagni del Cimitero dei Re', body: '#a8b8d8', belly: '#e8f0ff', fin: '#c8d8ff', pattern: 'luce', shape: 'normale' },
  // del mare: si pescano solo dalla barca, al largo
  { id: 'sgombro', min: 0.3, max: 3, where: 'Mare delle Nebbie, al largo', body: '#3a6a8a', belly: '#e8eef0', fin: '#2a4a5a', pattern: 'strisce', shape: 'normale' },
  { id: 'dentice', min: 1, max: 12, where: 'Mare delle Nebbie, al largo', body: '#d87a6a', belly: '#f8e0d0', fin: '#b84a4a', pattern: 'scaglie', shape: 'tondo' },
  { id: 'pesce-vela', min: 15, max: 90, where: 'Banchi al largo, sotto i gabbiani', body: '#2a4a9a', belly: '#d8e4f0', fin: '#5a3ac8', pattern: 'macchie', shape: 'lungo' },
  // leggendari
  { id: 're-abissi', min: 40, max: 320, where: 'Banchi al largo del Mare delle Nebbie, quasi mai', body: '#123a4a', belly: '#7af0dc', fin: '#2ad0c0', pattern: 'luce', shape: 'lungo' },
  { id: 'carpa-dorata', min: 2, max: 20, where: 'Ovunque, rarissima', body: '#e8b830', belly: '#fff0a0', fin: '#ff9a20', pattern: 'oro', shape: 'tondo' },
  { id: 'luccio-antico', min: 15, max: 60, where: 'Palude e bosco, nelle notti senza luna', body: '#3a5a3a', belly: '#c8c098', fin: '#7a4a2a', pattern: 'macchie', shape: 'lungo' },
  { id: 'pesce-drago', min: 20, max: 200, where: 'Ghiacci e Picchi di Cenere, quasi mai', body: '#5a1a2a', belly: '#ffcf6a', fin: '#c83a5a', pattern: 'oro', shape: 'lungo' },
];
export const FISH_DEF: Record<string, FishDef> = Object.fromEntries(FISH.map((f) => [f.id, f]));

/** Un pesce nella cesta: specie e peso. */
export interface Catch {
  id: string;
  kg: number;
}

/** Peso casuale: vicino al minimo è comune, vicino al massimo rarissimo. `rnd` in [0,1). */
export function rollWeight(id: string, rnd: () => number): number {
  const f = FISH_DEF[id];
  if (!f) return 1;
  const k = Math.pow(rnd(), 2.6);
  const kg = f.min + (f.max - f.min) * k;
  return Math.round(kg * 100) / 100;
}

/** Quanto è grosso per la sua specie: 0 il più piccolo, 1 il più grande. */
export function sizeK(id: string, kg: number): number {
  const f = FISH_DEF[id];
  if (!f) return 0;
  return Math.max(0, Math.min(1, (kg - f.min) / Math.max(0.01, f.max - f.min)));
}

export function sizeLabel(id: string, kg: number): string {
  const k = sizeK(id, kg);
  return k > 0.95 ? 'Da record!' : k > 0.8 ? 'Enorme' : k > 0.55 ? 'Grande' : k > 0.25 ? 'Medio' : 'Piccolo';
}

/** Zona verde del minigioco (0-1): più stretta per i pesci rari e per quelli pesanti. */
export function fishWindow(id: string, kg?: number): number {
  const base = [0.26, 0.19, 0.14, 0.09][ITEM_BY_ID[id]?.rarity ?? 0];
  const k = kg === undefined ? 0 : sizeK(id, kg);
  return Math.max(0.05, base * (1 - 0.45 * k));
}

/** Quanto lo paga il pescivendolo: il prezzo della specie, molto di più se è grosso. */
export function fishValue(id: string, kg: number): number {
  const price = ITEM_BY_ID[id]?.price ?? 10;
  return Math.max(1, Math.round(price * (0.6 + 2.4 * Math.pow(sizeK(id, kg), 1.4))));
}

export const fmtKg = (kg: number) => (kg >= 10 ? kg.toFixed(1) : kg.toFixed(2)).replace('.', ',') + ' kg';

/**
 * La cesta tiene il peso di ogni pesce; la bisaccia solo quanti ce ne sono. Se qualcuno è stato
 * cucinato, mangiato o messo nel forziere, la cesta si rimette in pari: restano i più pesanti
 * (si cucinano prima i piccoli), e un pesce senza peso conosciuto vale come il più piccolo.
 */
export function reconcileBag(bag: Catch[], inv: Stack[]): Catch[] {
  const out: Catch[] = [];
  for (const f of FISH) {
    const have = countItem(inv, f.id);
    if (have <= 0) continue;
    const mine = bag.filter((c) => c.id === f.id && Number.isFinite(c.kg)).sort((a, b) => b.kg - a.kg).slice(0, have);
    while (mine.length < have) mine.push({ id: f.id, kg: f.min });
    out.push(...mine);
  }
  return out;
}

export const FISH_RARITY = ['Comune', 'Raro', 'Epico', 'Leggendario'];
