// Pippo che impara le parole, Pippo Run e il gratta e vinci del giorno: le regole, senza interfaccia.
import { bondLevel } from './pet';
import type { ISODate } from './dates';
import type { Pet, ScratchPrize, State } from './types';

/* ---------- parole ---------- */
/** Quante parole può ricordare: 3 al livello 1 di amicizia, poi una in più per livello (al massimo 30). */
export const wordCap = (p?: Pet) => Math.min(30, 2 + bondLevel(p?.bond ?? 0));
/** Volte che va ripetuta una parola prima che la impari. */
export const WORD_REPS = 3;
export const WORD_MAX = 24;
/** Pulisce una parola: spazi in più via, al massimo 24 caratteri. */
export const cleanWord = (w: string) => w.replace(/\s+/g, ' ').trim().slice(0, WORD_MAX);
/** Come la dice Pippo mentre la sta imparando: un pezzo alla volta. */
export function tryWord(w: string, rep: number) {
  if (rep >= WORD_REPS) return `${w}!`;
  const n = Math.max(1, Math.ceil((w.length * rep) / WORD_REPS));
  return `${w.slice(0, n)}…`;
}
/** Una frase con una parola imparata, come la ripete un pappagallo. */
export function parrot(w: string, r: () => number = Math.random) {
  const forms = [`«${w}!» «${w}!» 🦜`, `${w}… ${w}! Fiu-fiuuu! 🎶`, `Cip! «${w}»! Hai visto? Me lo ricordo! 🦜`, `«${w}» «${w}» «${w}»! 😄`, `Fiuuu… «${w}»! 🎵`];
  return forms[Math.floor(r() * forms.length)];
}

/* ---------- Pippo Run ---------- */
/** Semi di Pippo Run che si possono tenere al giorno. */
export const RUN_SEEDS_DAY = 15;
/** Punti esperienza per una partita: 1 ogni 20 punti, al massimo 15. */
export const runXp = (score: number) => Math.min(15, Math.floor(score / 20));
/** Semi da tenere oggi, dentro il limite del giorno. */
export function runSeedsKept(run: State['core']['run'], d: ISODate, got: number) {
  const used = run?.d === d ? run.seeds ?? 0 : 0;
  return Math.max(0, Math.min(got, RUN_SEEDS_DAY - used));
}

/* ---------- gratta e vinci ---------- */
/** Il gratta e vinci si sblocca dopo aver fatto almeno una cosa oggi (cosa da fare o abitudine). */
export function scratchUnlocked(s: State, d: ISODate) {
  return s.tasks.some((t) => t.doneDates.includes(d)) || s.habits.some((h) => h.done.includes(d));
}
/** Estrae il premio: tanta polvere o semi, a volte una capsula (raramente d'oro o diamante). */
export function drawPrize(r: () => number = Math.random): ScratchPrize {
  const x = r();
  if (x < 0.005) return { kind: 'capsule', c: 'diamond' };
  if (x < 0.03) return { kind: 'capsule', c: 'gold' };
  if (x < 0.1) return { kind: 'capsule', c: 'silver' };
  if (x < 0.25) return { kind: 'capsule', c: 'bronze' };
  if (x < 0.5) return { kind: 'seeds', n: 5 + Math.floor(r() * 6) };
  return { kind: 'dust', n: 5 + Math.floor(r() * 26) };
}
export const CAP_NAME = { bronze: 'di bronzo', silver: 'd’argento', gold: 'd’oro', diamond: 'di diamante' } as const;
export const CAP_EMOJI = { bronze: '🥉', silver: '🥈', gold: '🥇', diamond: '💎' } as const;
export function prizeLabel(p: ScratchPrize) {
  return p.kind === 'dust' ? `${p.n} ✨ polvere di stelle` : p.kind === 'seeds' ? `${p.n} 🌾 semi per Pippo` : `una capsula ${CAP_NAME[p.c]}`;
}
export const prizeEmoji = (p: ScratchPrize) => (p.kind === 'dust' ? '✨' : p.kind === 'seeds' ? '🌾' : CAP_EMOJI[p.c]);
