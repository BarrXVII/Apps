// La casetta di Pippo: pareti, pavimento, mobili e una mensola con i tuoi collezionabili.
import type { State } from './types';
import { bestStreak, type Unlock } from './wear';
import { levelOf } from './rewards';
import { bondLevel } from './pet';

export type DecorSlot = 'wall' | 'floor' | 'left' | 'right' | 'rug' | 'art' | 'ceiling' | 'perch';
export interface Decor {
  id: string;
  slot: DecorSlot;
  name: string;
  /** Emoji per i mobili; per pareti e pavimenti i colori. */
  emoji?: string;
  bg?: string;
  unlock: Unlock;
}

export const DECOR_SLOTS: { id: DecorSlot; label: string }[] = [
  { id: 'wall', label: 'Pareti' },
  { id: 'floor', label: 'Pavimento' },
  { id: 'perch', label: 'Posto di Pippo' },
  { id: 'left', label: 'Mobile' },
  { id: 'right', label: 'Angolo' },
  { id: 'art', label: 'Parete' },
  { id: 'ceiling', label: 'Soffitto' },
  { id: 'rug', label: 'Tappeto' },
];

export const DECOR: Decor[] = [
  // Pareti
  { id: 'w-cream', slot: 'wall', name: 'Crema', bg: 'linear-gradient(180deg,#fff4e6,#ffe8cc)', unlock: { kind: 'free' } },
  { id: 'w-mint', slot: 'wall', name: 'Menta', bg: 'linear-gradient(180deg,#e6fcf5,#c3fae8)', unlock: { kind: 'free' } },
  { id: 'w-sky', slot: 'wall', name: 'Cielo', bg: 'linear-gradient(180deg,#e7f5ff,#a5d8ff)', unlock: { kind: 'level', n: 2 } },
  { id: 'w-pink', slot: 'wall', name: 'Rosa', bg: 'linear-gradient(180deg,#fff0f6,#fcc2d7)', unlock: { kind: 'level', n: 3 } },
  { id: 'w-stripes', slot: 'wall', name: 'Righe', bg: 'repeating-linear-gradient(90deg,#fff9db 0 18px,#ffec99 18px 36px)', unlock: { kind: 'dust', n: 60 } },
  { id: 'w-dots', slot: 'wall', name: 'Pois', bg: 'radial-gradient(#d0bfff 3px, transparent 4px) 0 0/22px 22px, linear-gradient(#f3f0ff,#e5dbff)', unlock: { kind: 'dust', n: 80 } },
  { id: 'w-night', slot: 'wall', name: 'Notte stellata', bg: 'radial-gradient(#fff 1px, transparent 2px) 0 0/28px 28px, linear-gradient(180deg,#1b1446,#3b2d8f)', unlock: { kind: 'dust', n: 200 } },
  { id: 'w-jungle', slot: 'wall', name: 'Giungla', bg: 'linear-gradient(180deg,#d3f9d8,#8ce99a)', unlock: { kind: 'trip', n: 1 } },
  // Pavimenti
  { id: 'f-wood', slot: 'floor', name: 'Parquet', bg: 'repeating-linear-gradient(90deg,#d9a066 0 40px,#c98a4f 40px 42px)', unlock: { kind: 'free' } },
  { id: 'f-dark', slot: 'floor', name: 'Legno scuro', bg: 'repeating-linear-gradient(90deg,#8d5524 0 40px,#6f4518 40px 42px)', unlock: { kind: 'level', n: 4 } },
  { id: 'f-tiles', slot: 'floor', name: 'Piastrelle', bg: 'conic-gradient(#f1f3f5 25%,#ced4da 0 50%,#f1f3f5 0 75%,#ced4da 0) 0 0/28px 28px', unlock: { kind: 'dust', n: 60 } },
  { id: 'f-grass', slot: 'floor', name: 'Prato', bg: 'linear-gradient(180deg,#69db7c,#2f9e44)', unlock: { kind: 'food', n: 5 } },
  { id: 'f-sand', slot: 'floor', name: 'Sabbia', bg: 'linear-gradient(180deg,#ffe8a3,#f2c46d)', unlock: { kind: 'trip', n: 2 } },
  // Posto di Pippo
  { id: 'p-perch', slot: 'perch', name: 'Trespolo', emoji: '🪵', unlock: { kind: 'free' } },
  { id: 'p-swing', slot: 'perch', name: 'Altalena', emoji: '🎠', unlock: { kind: 'level', n: 3 } },
  { id: 'p-nest', slot: 'perch', name: 'Nido', emoji: '🪺', unlock: { kind: 'streak', n: 7 } },
  { id: 'p-cloud', slot: 'perch', name: 'Nuvoletta', emoji: '☁️', unlock: { kind: 'dust', n: 250 } },
  // Mobile a sinistra
  { id: 'l-sofa', slot: 'left', name: 'Divano', emoji: '🛋️', unlock: { kind: 'free' } },
  { id: 'l-bed', slot: 'left', name: 'Letto', emoji: '🛏️', unlock: { kind: 'level', n: 2 } },
  { id: 'l-books', slot: 'left', name: 'Libreria', emoji: '📚', unlock: { kind: 'level', n: 5 } },
  { id: 'l-piano', slot: 'left', name: 'Pianoforte', emoji: '🎹', unlock: { kind: 'dust', n: 180 } },
  { id: 'l-tv', slot: 'left', name: 'Tv', emoji: '📺', unlock: { kind: 'duo', n: 3 } },
  { id: 'l-tent', slot: 'left', name: 'Tenda', emoji: '⛺', unlock: { kind: 'trip', n: 1 } },
  // Angolo a destra
  { id: 'r-plant', slot: 'right', name: 'Pianta', emoji: '🪴', unlock: { kind: 'free' } },
  { id: 'r-lamp', slot: 'right', name: 'Lampada', emoji: '🪔', unlock: { kind: 'level', n: 2 } },
  { id: 'r-cactus', slot: 'right', name: 'Cactus', emoji: '🌵', unlock: { kind: 'food', n: 3 } },
  { id: 'r-fish', slot: 'right', name: 'Acquario', emoji: '🐠', unlock: { kind: 'dust', n: 120 } },
  { id: 'r-guitar', slot: 'right', name: 'Chitarra', emoji: '🎸', unlock: { kind: 'level', n: 6 } },
  { id: 'r-tree', slot: 'right', name: 'Albero di Natale', emoji: '🎄', unlock: { kind: 'level', n: 4 } },
  { id: 'r-suitcase', slot: 'right', name: 'Valigia', emoji: '🧳', unlock: { kind: 'trip', n: 1 } },
  // Parete
  { id: 'a-window', slot: 'art', name: 'Finestra', emoji: '🪟', unlock: { kind: 'free' } },
  { id: 'a-frame', slot: 'art', name: 'Quadro', emoji: '🖼️', unlock: { kind: 'level', n: 3 } },
  { id: 'a-clock', slot: 'art', name: 'Orologio', emoji: '🕰️', unlock: { kind: 'dust', n: 50 } },
  { id: 'a-map', slot: 'art', name: 'Mappa del mondo', emoji: '🗺️', unlock: { kind: 'trip', n: 2 } },
  { id: 'a-trophy', slot: 'art', name: 'Coppa', emoji: '🏆', unlock: { kind: 'streak', n: 21 } },
  // Soffitto
  { id: 'c-bulb', slot: 'ceiling', name: 'Lampadina', emoji: '💡', unlock: { kind: 'free' } },
  { id: 'c-lights', slot: 'ceiling', name: 'Lucine', emoji: '✨', unlock: { kind: 'level', n: 5 } },
  { id: 'c-disco', slot: 'ceiling', name: 'Palla da discoteca', emoji: '🪩', unlock: { kind: 'dust', n: 220 } },
  { id: 'c-balloons', slot: 'ceiling', name: 'Palloncini', emoji: '🎈', unlock: { kind: 'duo', n: 1 } },
  // Sbloccati con l'amicizia di Pippo
  { id: 'r-toys', slot: 'right', name: 'Orsetto', emoji: '🧸', unlock: { kind: 'bond', n: 2 } },
  { id: 'l-bath', slot: 'left', name: 'Vasca da bagno', emoji: '🛁', unlock: { kind: 'bond', n: 3 } },
  { id: 'a-heart', slot: 'art', name: 'Cuore', emoji: '💝', unlock: { kind: 'bond', n: 5 } },
  { id: 'p-heart', slot: 'perch', name: 'Cuscino a cuore', emoji: '💖', unlock: { kind: 'bond', n: 8 } },
  { id: 'c-rainbow', slot: 'ceiling', name: 'Arcobaleno', emoji: '🌈', unlock: { kind: 'bond', n: 10 } },
  // Tappeto
  { id: 'g-round', slot: 'rug', name: 'Tappeto tondo', bg: 'radial-gradient(circle,#ffa8a8 0 30%,#ff8787 30% 55%,#fa5252 55%)', unlock: { kind: 'free' } },
  { id: 'g-blue', slot: 'rug', name: 'Tappeto blu', bg: 'repeating-radial-gradient(circle,#74c0fc 0 8px,#4dabf7 8px 16px)', unlock: { kind: 'level', n: 4 } },
  { id: 'g-rainbow', slot: 'rug', name: 'Arcobaleno', bg: 'linear-gradient(90deg,#ff6b6b,#ffd43b,#69db7c,#4dabf7,#9775fa)', unlock: { kind: 'dust', n: 150 } },
];
export const DECOR_BY_ID = new Map(DECOR.map((d) => [d.id, d]));
export const DEFAULT_HOUSE: Record<DecorSlot, string> = { wall: 'w-cream', floor: 'f-wood', perch: 'p-perch', left: 'l-sofa', right: 'r-plant', art: 'a-window', ceiling: 'c-bulb', rug: 'g-round' };
export const SHELF_SIZE = 6;

export function hasDecor(s: State, d: Decor): boolean {
  const u = d.unlock;
  switch (u.kind) {
    case 'free': return true;
    case 'level': return levelOf(s.core.xp).level >= u.n;
    case 'streak': return bestStreak(s) >= u.n;
    case 'duo': return (s.core.duoPlayed ?? 0) >= u.n;
    case 'trip': return s.trips.filter((t) => t.rewarded).length >= u.n;
    case 'food': return (s.core.food?.used ?? 0) >= u.n;
    case 'bond': return bondLevel(s.core.pet?.bond ?? 0) >= u.n;
    case 'dust': return (s.core.house?.owned ?? []).includes(d.id);
  }
}

/** Mobili scelti, con i predefiniti al posto di quelli mancanti. */
export const houseOf = (s: State) => ({ ...DEFAULT_HOUSE, ...(s.core.house?.on ?? {}) });

export function decorProgress(s: State, d: Decor): [number, number] {
  const u = d.unlock;
  switch (u.kind) {
    case 'free': return [1, 1];
    case 'level': return [levelOf(s.core.xp).level, u.n];
    case 'streak': return [bestStreak(s), u.n];
    case 'duo': return [s.core.duoPlayed ?? 0, u.n];
    case 'trip': return [s.trips.filter((t) => t.rewarded).length, u.n];
    case 'food': return [s.core.food?.used ?? 0, u.n];
    case 'bond': return [bondLevel(s.core.pet?.bond ?? 0), u.n];
    case 'dust': return [s.core.dust, u.n];
  }
}
