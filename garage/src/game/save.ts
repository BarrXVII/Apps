// Salvataggio sul dispositivo (localStorage): la partita in corso e i finali sbloccati.
import type { EndingId, GameState } from './types';

const SAVE_KEY = 'garage-partita-v1';
const META_KEY = 'garage-meta-v1';

export interface Meta {
  endings: Partial<Record<EndingId, number>>;
  games: number;
  bestValuation: number;
}

const emptyMeta = (): Meta => ({ endings: {}, games: 0, bestValuation: 0 });

function read<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function loadGame(): GameState | null {
  const g = read<GameState>(SAVE_KEY);
  return g && g.v === 1 && g.stage !== 'ended' ? g : null;
}

export const saveGame = (g: GameState) => write(SAVE_KEY, g);

export function clearGame() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* */
  }
}

export const loadMeta = (): Meta => ({ ...emptyMeta(), ...(read<Meta>(META_KEY) ?? {}) });

export function recordEnding(g: GameState, valuation: number): Meta {
  const m = loadMeta();
  if (g.ending) m.endings[g.ending] = (m.endings[g.ending] ?? 0) + 1;
  m.games++;
  m.bestValuation = Math.max(m.bestValuation, valuation);
  write(META_KEY, m);
  return m;
}

export function storageWorks() {
  try {
    localStorage.setItem('garage-test', '1');
    localStorage.removeItem('garage-test');
    return true;
  } catch {
    return false;
  }
}
