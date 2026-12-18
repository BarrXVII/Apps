// Pippo da accudire: fame, gioco e pulizia che calano col tempo, semi guadagnati usando l'app, amicizia che cresce.
import type { Pet } from './types';

export type Need = 'food' | 'fun' | 'clean';
export const NEEDS: { id: Need; label: string; emoji: string; low: string }[] = [
  { id: 'food', label: 'Pancia', emoji: '🌾', low: 'Ho fame!' },
  { id: 'fun', label: 'Gioco', emoji: '🎾', low: 'Mi annoio…' },
  { id: 'clean', label: 'Pulizia', emoji: '🛁', low: 'Mi serve un bagnetto!' },
];
/** Quanto cala ogni bisogno in un'ora (di notte la metà). */
const DECAY: Record<Need, number> = { food: 4, fun: 3, clean: 2 };

export interface Food { id: string; name: string; emoji: string; cost: number; food: number; fun?: number }
export const FOODS: Food[] = [
  { id: 'seeds', name: 'Semi', emoji: '🌾', cost: 1, food: 15 },
  { id: 'apple', name: 'Mela', emoji: '🍎', cost: 2, food: 25 },
  { id: 'broccoli', name: 'Broccolo', emoji: '🥦', cost: 2, food: 30 },
  { id: 'corn', name: 'Pannocchia', emoji: '🌽', cost: 3, food: 40, fun: 5 },
  { id: 'millet', name: 'Spiga di miglio', emoji: '🌿', cost: 4, food: 45, fun: 15 },
  { id: 'cookie', name: 'Biscottino', emoji: '🍪', cost: 6, food: 35, fun: 35 },
];

/** Punti amicizia per livello. */
export const BOND_STEP = 40;
export const bondLevel = (points: number) => Math.floor(points / BOND_STEP) + 1;
export const bondInLevel = (points: number) => points % BOND_STEP;
/** Punti amicizia massimi al giorno per azione (così non si "farma"). */
export const BOND_CAP: Record<'feed' | 'play' | 'bath' | 'cuddle', number> = { feed: 12, play: 12, bath: 8, cuddle: 5 };

export const newPet = (now = Date.now()): Pet => ({ food: 80, fun: 80, clean: 90, at: now, seeds: 10, xpFrac: 0, bond: 0, today: { d: '', feed: 0, play: 0, bath: 0, cuddle: 0 } });

/** Ore "di giorno" e "di notte" tra due istanti (di notte, dalle 23 alle 7, Pippo dorme e cala la metà). */
function weightedHours(from: number, to: number): number {
  if (to <= from) return 0;
  let h = 0;
  const step = 15 * 60_000;
  for (let t = from; t < to; t += step) {
    const dt = Math.min(step, to - t) / 3600_000;
    const hr = new Date(t).getHours();
    h += hr >= 23 || hr < 7 ? dt / 2 : dt;
  }
  return h;
}

/** I bisogni adesso, contando quanto è passato dall'ultima volta. */
export function petNow(p: Pet, now = Date.now()): Record<Need, number> {
  const h = weightedHours(p.at, Math.min(now, p.at + 7 * 24 * 3600_000));
  const v = (k: Need) => Math.max(0, Math.min(100, p[k] - DECAY[k] * h));
  return { food: v('food'), fun: v('fun'), clean: v('clean') };
}

export type PetMood = 'happy' | 'ok' | 'sad';
export function petMood(v: Record<Need, number>): PetMood {
  const min = Math.min(v.food, v.fun, v.clean);
  const avg = (v.food + v.fun + v.clean) / 3;
  if (min < 25) return 'sad';
  return avg >= 65 ? 'happy' : 'ok';
}
/** Il bisogno più urgente, se è sotto il 35%. */
export function petNeed(v: Record<Need, number>): Need | null {
  const n = NEEDS.map((x) => x.id).sort((a, b) => v[a] - v[b])[0];
  return v[n] < 35 ? n : null;
}
export const isAsleep = (d = new Date()) => d.getHours() >= 23 || d.getHours() < 7;
/** Il regalo del giorno si può ritirare se tutti i bisogni sono almeno al 60%. */
export const giftReady = (v: Record<Need, number>) => v.food >= 60 && v.fun >= 60 && v.clean >= 60;
