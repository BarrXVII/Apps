// Segni combinati: due di fila, prima che il primo si spenga, fanno una magia nuova. Solo regole.
import type { Segno } from './rune';

export interface Combo { id: string; a: Segno; b: Segno; tecnica: string; name: string; color: string; forza: number; indizio: string; desc: string }
export const COMBO: Combo[] = [
  { id: 'stella', a: 'cerchio', b: 'vu', tecnica: 'nova', name: 'Stella caduta', color: '#ffd76a', forza: 1.5, indizio: 'Quello che è tondo, poi quello che cade.', desc: 'Uno scoppio di luce tutto attorno.' },
  { id: 'catena', a: 'vu', b: 'cerchio', tecnica: 'catena', name: 'Fulmine in tondo', color: '#8fd8ff', forza: 1.5, indizio: 'Prima cade, poi gira.', desc: 'Un fulmine che salta da un nemico all’altro.' },
  { id: 'scudo-lava', a: 'triangolo', b: 'enne', tecnica: 'corona-lame', name: 'Scudo di lava', color: '#ff7a3a', forza: 1.7, indizio: 'Riparati, poi cammina sul fuoco.', desc: 'Lame di fuoco che ti girano intorno.' },
  { id: 'grandine', a: 'vu', b: 'vu', tecnica: 'grandine', name: 'Due volte giù', color: '#bfe8ff', forza: 1.5, indizio: 'La stessa cosa, due volte, verso il basso.', desc: 'Una grandinata sul nemico agganciato.' },
  { id: 'cielo', a: 'tetto', b: 'emme', tecnica: 'meteora', name: 'Il tetto crolla', color: '#ff9a4a', forza: 1.9, indizio: 'Una montagna, poi due.', desc: 'Una meteora enorme.' },
  { id: 'sete', a: 'cappio', b: 'spirale', tecnica: 'sanguisuga', name: 'Sete', color: '#d25a7a', forza: 1.6, indizio: 'Stringi, poi bevi girando.', desc: 'Ruba la vita a chi colpisce.' },
  { id: 'balzo', a: 'enne', b: 'tetto', tecnica: 'balzo', name: 'Oltre il muro', color: '#ffb35a', forza: 1.7, indizio: 'Corri a zig zag, poi salta la montagna.', desc: 'Un salto che spacca la terra.' },
  { id: 'palude', a: 'spirale', b: 'triangolo', tecnica: 'miasma', name: 'Nebbia mia', color: '#a8d8a0', forza: 1.8, indizio: 'Gira, gira, e poi chiudi la porta.', desc: 'Una nebbia che stavolta morde gli altri.' },
];
/** per quanti secondi il primo segno resta nell'aria */
export const FINESTRA = 7;
export const RIPOSO = 16;
export const trovaCombo = (a: Segno | null, b: Segno) => COMBO.find((c) => c.a === a && c.b === b) ?? null;
/** i segni che, dopo `a`, fanno qualcosa di nuovo */
export const seguiti = (a: Segno | null) => COMBO.filter((c) => c.a === a);
