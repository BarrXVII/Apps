import type { ArenaId } from './arenas';
import type { Elem } from './fighters';

/** I giganti: alti quanto lo schermo, si fermano solo colpendo la mano a terra e poi la testa quando crollano. */
export type BossId = 'colosso' | 'regina' | 'divoratore';
export type Attacco = 'pugno' | 'doppio' | 'spazza' | 'raggio' | 'pioggia';
export interface BossDef { id: BossId; name: string; title: string; elem: Elem; hp: number; dmg: number; arena: ArenaId; attacchi: Attacco[]; bio: string }
export const BOSS: BossDef[] = [
  { id: 'colosso', name: 'Colosso', title: 'La Montagna che Cammina', elem: 'pietra', hp: 3000, dmg: 0.8, arena: 'giungla', attacchi: ['pugno', 'spazza', 'pugno', 'pioggia'], bio: 'Dormiva sotto le rovine. Qualcuno l’ha svegliato.' },
  { id: 'regina', name: 'Idra', title: 'Regina degli Abissi', elem: 'acqua', hp: 3500, dmg: 0.9, arena: 'ghiaccio', attacchi: ['spazza', 'raggio', 'pugno', 'pioggia', 'doppio'], bio: 'Il lago non è mai stato vuoto.' },
  { id: 'divoratore', name: 'Divoratore', title: 'Fame Senza Fondo', elem: 'vuoto', hp: 4100, dmg: 1, arena: 'vuoto', attacchi: ['raggio', 'doppio', 'spazza', 'pioggia', 'pugno', 'raggio'], bio: 'Azrak lo teneva chiuso. Adesso capisci perché.' },
];
/** dove sta il gigante e fin dove possono arrivare i lottatori */
export const BX = 430, BMAX = 262;
export type BossSt = 'attesa' | Attacco | 'crollo' | 'ko';
/** h: mano che colpisce; o: l'altra; k: testa */
export interface BossS { st: BossSt; t: number; hx: number; hy: number; ox: number; oy: number; kx: number; ky: number; tx: number; eq: number; n: number; bis: number; hits: number }
export const TEMPI = { pugno: { giu: 64, su: 128, fine: 148 }, spazza: { via: 54, stop: 96, fine: 118 }, raggio: { via: 66, stop: 112, fine: 136 }, pioggia: { via: 46, fine: 104 }, crollo: { giu: 26, fine: 210 } };
