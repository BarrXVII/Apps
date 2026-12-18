// Accessori di Pippo: si sbloccano con i livelli, con le serie delle abitudini o con la polvere di stelle.
import { levelOf } from './rewards';
import type { State, WearSlot } from './types';

export type Unlock = { kind: 'free' } | { kind: 'level'; n: number } | { kind: 'streak'; n: number } | { kind: 'dust'; n: number } | { kind: 'duo'; n: number };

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
    case 'dust': return [Math.min(s.core.dust, u.n), u.n];
  }
}
