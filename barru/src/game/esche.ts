// Esche e attrezzi da pesca: li vende Nando al porto. Stanno in un sacchetto a parte (`profile.esche`),
// non nella bisaccia. A ogni lancio si usa da sola l'esca migliore che si ha.
import { ITEM_BY_ID } from './items';

export interface EscaDef {
  id: string;
  name: string;
  desc: string;
  price: number;
  /** quanto si aspetta prima che abbocchi (0,5 = metà) */
  attesa: number;
  /** zona verde più larga */
  zona: number;
  /** richiama il pesce più raro fra due */
  raro?: boolean;
}

/** dalla migliore alla più semplice: si usano in quest'ordine */
export const ESCHE: EscaDef[] = [
  { id: 'esca-lucciola', name: 'Esca lucciola', desc: 'Brilla sott’acqua: si aspetta meno e abboccano più spesso i pesci rari. Una per lancio.', price: 24, attesa: 0.6, zona: 1.1, raro: true },
  { id: 'esca-verme', name: 'Vermi di molo', desc: 'Il pesce abbocca in metà tempo e tira un po’ meno. Uno per lancio.', price: 7, attesa: 0.5, zona: 1.12 },
];
export const ESCA_BY_ID: Record<string, EscaDef> = Object.fromEntries(ESCHE.map((e) => [e.id, e]));
export const LENZA = { id: 'lenza-seta', name: 'Lenza di seta di mare', desc: 'Per sempre: la zona verde è più larga a ogni lancio, con o senza esca.', price: 520, zona: 1.15 } as const;
export const MAX_ESCHE = 99;

export interface ConEsche {
  esche?: Record<string, number>;
  lenza?: boolean;
}

export const quanteEsche = (p: ConEsche, id: string) => p.esche?.[id] ?? 0;

/** Si lancia la lenza: consuma un'esca (la migliore) e dice cosa cambia. */
export function usaEsca(p: ConEsche): { esca?: EscaDef; attesa: number; zona: number; raro: boolean } {
  const esca = ESCHE.find((e) => quanteEsche(p, e.id) > 0);
  if (esca) p.esche![esca.id]--;
  return { esca, attesa: esca?.attesa ?? 1, zona: (esca?.zona ?? 1) * (p.lenza ? LENZA.zona : 1), raro: !!esca?.raro };
}

/** Il più raro fra due pesci (con l'esca lucciola si tira due volte). */
export const piuRaro = (a: string, b: string) => ((ITEM_BY_ID[b]?.rarity ?? 0) > (ITEM_BY_ID[a]?.rarity ?? 0) ? b : a);

/** Salvataggi vecchi o rovinati: solo esche vere, in numeri sensati. */
export function cleanEsche(raw: unknown): Record<string, number> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const out: Record<string, number> = {};
  for (const e of ESCHE) {
    const n = (raw as Record<string, unknown>)[e.id];
    if (typeof n === 'number' && isFinite(n) && n >= 1) out[e.id] = Math.min(MAX_ESCHE, Math.floor(n));
  }
  return Object.keys(out).length ? out : undefined;
}
