// Accessori di Pippo: si sbloccano con i livelli, con le serie delle abitudini o con la polvere di stelle.
import { levelOf } from './rewards';
import { bondLevel } from './pet';
import type { State, WearSlot } from './types';

export type Unlock = { kind: 'free' } | { kind: 'level'; n: number } | { kind: 'streak'; n: number } | { kind: 'dust'; n: number } | { kind: 'duo'; n: number } | { kind: 'trip'; n: number } | { kind: 'food'; n: number } | { kind: 'bond'; n: number };

export interface WearItem {
  id: string;
  slot: WearSlot;
  name: string;
  emoji: string;
  unlock: Unlock;
}

export const SLOT_NAME: Record<WearSlot, string> = { head: 'Testa', eyes: 'Occhi', neck: 'Collo' };

export const WEAR: WearItem[] = [
  { id: 'cap', slot: 'head', name: 'Cappellino', emoji: '🧢', unlock: { kind: 'free' } },
  { id: 'party', slot: 'head', name: 'Cappello da festa', emoji: '🥳', unlock: { kind: 'level', n: 2 } },
  { id: 'beanie', slot: 'head', name: 'Berretto col pompon', emoji: '🧶', unlock: { kind: 'level', n: 4 } },
  { id: 'flower', slot: 'head', name: 'Fiore', emoji: '🌼', unlock: { kind: 'streak', n: 7 } },
  { id: 'chef', slot: 'head', name: 'Cappello da chef', emoji: '👨‍🍳', unlock: { kind: 'dust', n: 120 } },
  { id: 'wizard', slot: 'head', name: 'Cappello da mago', emoji: '🧙', unlock: { kind: 'dust', n: 250 } },
  { id: 'headphones', slot: 'head', name: 'Cuffie', emoji: '🎧', unlock: { kind: 'level', n: 6 } },
  { id: 'cowboy', slot: 'head', name: 'Cappello da cowboy', emoji: '🤠', unlock: { kind: 'duo', n: 10 } },
  { id: 'crown', slot: 'head', name: 'Corona', emoji: '👑', unlock: { kind: 'streak', n: 30 } },
  { id: 'sun', slot: 'eyes', name: 'Occhiali da sole', emoji: '🕶️', unlock: { kind: 'level', n: 3 } },
  { id: 'round', slot: 'eyes', name: 'Occhiali tondi', emoji: '👓', unlock: { kind: 'dust', n: 80 } },
  { id: 'star', slot: 'eyes', name: 'Occhiali a stella', emoji: '🤩', unlock: { kind: 'streak', n: 14 } },
  { id: 'monocle', slot: 'eyes', name: 'Monocolo', emoji: '🧐', unlock: { kind: 'level', n: 10 } },
  { id: 'bow', slot: 'neck', name: 'Papillon', emoji: '🎀', unlock: { kind: 'free' } },
  { id: 'scarf', slot: 'neck', name: 'Sciarpa', emoji: '🧣', unlock: { kind: 'level', n: 5 } },
  { id: 'bandana', slot: 'neck', name: 'Bandana', emoji: '🟥', unlock: { kind: 'duo', n: 3 } },
  { id: 'medal', slot: 'neck', name: 'Medaglia', emoji: '🏅', unlock: { kind: 'streak', n: 21 } },
  { id: 'chain', slot: 'neck', name: 'Collana d’oro', emoji: '📿', unlock: { kind: 'dust', n: 400 } },
  // Nuovi
  { id: 'santa', slot: 'head', name: 'Cappello di Natale', emoji: '🎅', unlock: { kind: 'level', n: 3 } },
  { id: 'straw', slot: 'head', name: 'Cappello di paglia', emoji: '👒', unlock: { kind: 'trip', n: 1 } },
  { id: 'tophat', slot: 'head', name: 'Cilindro', emoji: '🎩', unlock: { kind: 'dust', n: 150 } },
  { id: 'pirate', slot: 'head', name: 'Cappello da pirata', emoji: '🏴‍☠️', unlock: { kind: 'level', n: 8 } },
  { id: 'viking', slot: 'head', name: 'Elmo vichingo', emoji: '⚔️', unlock: { kind: 'trip', n: 3 } },
  { id: 'grad', slot: 'head', name: 'Tocco di laurea', emoji: '🎓', unlock: { kind: 'level', n: 12 } },
  { id: 'halo', slot: 'head', name: 'Aureola', emoji: '😇', unlock: { kind: 'food', n: 20 } },
  { id: 'tiara', slot: 'head', name: 'Coroncina di brillanti', emoji: '💎', unlock: { kind: 'dust', n: 300 } },
  { id: 'bunny', slot: 'head', name: 'Orecchie da coniglio', emoji: '🐰', unlock: { kind: 'streak', n: 50 } },
  { id: 'heart', slot: 'eyes', name: 'Occhiali a cuore', emoji: '😍', unlock: { kind: 'duo', n: 5 } },
  { id: 'ski', slot: 'eyes', name: 'Maschera da sci', emoji: '🎿', unlock: { kind: 'trip', n: 2 } },
  { id: 'nerd', slot: 'eyes', name: 'Occhiali da nerd', emoji: '🤓', unlock: { kind: 'level', n: 7 } },
  { id: 'vr', slot: 'eyes', name: 'Visore VR', emoji: '🥽', unlock: { kind: 'dust', n: 350 } },
  { id: 'bib', slot: 'neck', name: 'Bavaglino', emoji: '🍼', unlock: { kind: 'food', n: 5 } },
  { id: 'bell', slot: 'neck', name: 'Campanellino', emoji: '🔔', unlock: { kind: 'free' } },
  { id: 'tie', slot: 'neck', name: 'Cravatta', emoji: '👔', unlock: { kind: 'level', n: 9 } },
  { id: 'lei', slot: 'neck', name: 'Collana di fiori', emoji: '🌺', unlock: { kind: 'trip', n: 1 } },
  { id: 'pearls', slot: 'neck', name: 'Perle', emoji: '🦪', unlock: { kind: 'dust', n: 200 } },
  { id: 'fan', slot: 'neck', name: 'Sciarpa a righe', emoji: '🏟️', unlock: { kind: 'food', n: 10 } },
  { id: 'cape', slot: 'neck', name: 'Mantello da supereroe', emoji: '🦸', unlock: { kind: 'level', n: 15 } },
];
export const WEAR_BY_ID = new Map(WEAR.map((w) => [w.id, w]));

export const bestStreak = (s: State) => s.habits.reduce((n, h) => Math.max(n, h.best), 0);

export function unlockLabel(u: Unlock): string {
  switch (u.kind) {
    case 'free': return 'Regalo di benvenuto';
    case 'level': return `Livello ${u.n}`;
    case 'streak': return `Serie di ${u.n} giorni in un’abitudine`;
    case 'dust': return `${u.n} ✨ polvere di stelle`;
    case 'duo': return `${u.n} partite in due`;
    case 'trip': return u.n === 1 ? 'Chiudi una valigia' : `Chiudi ${u.n} valigie`;
    case 'food': return `Salva ${u.n} cibi dallo spreco`;
    case 'bond': return `Amicizia con Pippo: livello ${u.n}`;
  }
}

/** Già sbloccato (o comprato). */
export function hasWear(s: State, w: WearItem): boolean {
  const u = w.unlock;
  switch (u.kind) {
    case 'free': return true;
    case 'level': return levelOf(s.core.xp).level >= u.n;
    case 'streak': return bestStreak(s) >= u.n;
    case 'duo': return (s.core.duoPlayed ?? 0) >= u.n;
    case 'trip': return s.trips.filter((t) => t.rewarded).length >= u.n;
    case 'food': return (s.core.food?.used ?? 0) >= u.n;
    case 'bond': return bondLevel(s.core.pet?.bond ?? 0) >= u.n;
    case 'dust': return s.core.wear.owned.includes(w.id);
  }
}

/** Avanzamento verso lo sblocco: [fatto, serve]. */
export function wearProgress(s: State, w: WearItem): [number, number] {
  const u = w.unlock;
  switch (u.kind) {
    case 'free': return [1, 1];
    case 'level': return [levelOf(s.core.xp).level, u.n];
    case 'streak': return [bestStreak(s), u.n];
    case 'duo': return [s.core.duoPlayed ?? 0, u.n];
    case 'trip': return [s.trips.filter((t) => t.rewarded).length, u.n];
    case 'food': return [s.core.food?.used ?? 0, u.n];
    case 'bond': return [bondLevel(s.core.pet?.bond ?? 0), u.n];
    case 'dust': return [Math.min(s.core.dust, u.n), u.n];
  }
}
