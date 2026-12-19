// Punti, livelli, capsule e collezionabili.
import { bondLevel } from './pet';
import { ITEMS, RARITIES, SETS, type Item } from './catalog';
import type { Capsule, Core, Difficulty, Rarity, State } from './types';

export const DIFFICULTY: Record<Difficulty, { label: string; xp: number; capsule: Capsule; color: string }> = {
  easy: { label: 'Facile', xp: 10, capsule: 'bronze', color: 'var(--d-easy)' },
  medium: { label: 'Media', xp: 25, capsule: 'silver', color: 'var(--d-medium)' },
  hard: { label: 'Difficile', xp: 50, capsule: 'gold', color: 'var(--d-hard)' },
  epic: { label: 'Epica', xp: 100, capsule: 'diamond', color: 'var(--d-epic)' },
};

export const CAPSULES: Capsule[] = ['bronze', 'silver', 'gold', 'diamond'];
export const CAPSULE_INFO: Record<Capsule, { label: string; emoji: string; colors: [string, string] }> = {
  bronze: { label: 'Bronzo', emoji: '🥉', colors: ['#f4a261', '#b5651d'] },
  silver: { label: 'Argento', emoji: '🥈', colors: ['#e9eef5', '#8d99ae'] },
  gold: { label: 'Oro', emoji: '🥇', colors: ['#ffe066', '#f4a100'] },
  diamond: { label: 'Diamante', emoji: '💎', colors: ['#a0f0ff', '#7b5cff'] },
};

/** Probabilità (in %) di ogni rarità per tipo di capsula. Più è difficile, più è rara. */
export const ODDS: Record<Capsule, Record<Rarity, number>> = {
  bronze: { common: 70, uncommon: 25, rare: 5, epic: 0, legendary: 0 },
  silver: { common: 40, uncommon: 40, rare: 17, epic: 3, legendary: 0 },
  gold: { common: 15, uncommon: 35, rare: 35, epic: 13, legendary: 2 },
  diamond: { common: 0, uncommon: 10, rare: 40, epic: 35, legendary: 15 },
};

export const SHINY_CHANCE = 1 / 20;
/** Polvere di stelle ottenuta da un doppione e costo per creare un pezzo mancante. */
export const DUST: Record<Rarity, number> = { common: 5, uncommon: 10, rare: 25, epic: 60, legendary: 150 };
export const CRAFT_COST: Record<Rarity, number> = { common: 20, uncommon: 50, rare: 120, epic: 300, legendary: 800 };

export function rollRarity(c: Capsule, r = Math.random()): Rarity {
  let acc = 0;
  for (const rar of RARITIES) {
    acc += ODDS[c][rar] / 100;
    if (r < acc) return rar;
  }
  return RARITIES.filter((x) => ODDS[c][x] > 0).at(-1)!;
}

export interface Pull {
  item: Item;
  shiny: boolean;
  duplicate: boolean;
  dust: number;
}

/**
 * Apre una capsula. I pezzi mancanti hanno più probabilità di uscire (×3),
 * così la collezione avanza anche quando è quasi completa.
 */
export function openCapsule(core: Core, c: Capsule, rnd: () => number = Math.random): Pull {
  const rarity = rollRarity(c, rnd());
  const pool = ITEMS.filter((i) => i.rarity === rarity);
  const weights = pool.map((i) => (core.owned[i.id] ? 1 : 3));
  const total = weights.reduce((a, b) => a + b, 0);
  let x = rnd() * total;
  let item = pool[pool.length - 1];
  for (let k = 0; k < pool.length; k++) {
    x -= weights[k];
    if (x < 0) {
      item = pool[k];
      break;
    }
  }
  const shiny = rnd() < SHINY_CHANCE;
  const had = core.owned[item.id];
  const duplicate = shiny ? (had?.shiny ?? 0) > 0 : (had?.count ?? 0) > 0;
  return { item, shiny, duplicate, dust: duplicate ? DUST[rarity] * (shiny ? 2 : 1) : 0 };
}

/** Livello dagli XP: ogni livello costa un po' più del precedente. */
export function levelOf(xp: number) {
  let level = 1;
  let need = 100;
  let rest = Math.max(0, xp);
  while (rest >= need) {
    rest -= need;
    level++;
    need = Math.round(100 + (level - 1) * 40);
  }
  return { level, into: rest, need, pct: rest / need };
}

const LEVEL_TITLES = ['Principiante', 'Apprendista', 'Costante', 'Organizzato', 'Inarrestabile', 'Maestro', 'Leggenda'];
export const levelTitle = (level: number) => LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, Math.floor((level - 1) / 4))];

export function setProgress(core: Core, setId: string) {
  const items = ITEMS.filter((i) => i.set === setId);
  const have = items.filter((i) => core.owned[i.id]).length;
  const shiny = items.filter((i) => (core.owned[i.id]?.shiny ?? 0) > 0).length;
  return { have, shiny, total: items.length, complete: have === items.length };
}

export function collectionProgress(core: Core) {
  const have = ITEMS.filter((i) => core.owned[i.id]).length;
  const shiny = ITEMS.filter((i) => (core.owned[i.id]?.shiny ?? 0) > 0).length;
  return { have, shiny, total: ITEMS.length };
}

/** Temi sbloccati completando le serie. */
export function unlockedThemes(core: Core): Set<string> {
  return new Set(SETS.filter((s) => s.reward.theme && setProgress(core, s.id).complete).map((s) => s.reward.theme!));
}

/* ---------------- Trofei ---------------- */
export interface Trophy {
  id: string;
  emoji: string;
  name: string;
  desc: string;
  reward: Capsule;
  progress: (s: State) => [number, number];
}

const bestHabit = (s: State) => s.habits.reduce((n, h) => Math.max(n, h.best), 0);
const doneCount = (s: State) => s.tasks.reduce((n, t) => n + t.doneDates.length, 0);
const waterGoalDays = (s: State) => Object.values(s.days).filter((d) => d.water >= s.core.settings.waterGoal).length;

const goalDays = (s: State, id: string) => {
  const g = s.core.goals.find((x) => x.id === id);
  return g ? Object.values(s.days).filter((d) => (d.goals?.[id] ?? 0) >= g.target).length : 0;
};
const allGoalHits = (s: State) => s.core.goals.reduce((n, g) => n + Object.values(s.days).filter((d) => (d.goals?.[g.id] ?? 0) >= g.target).length, 0);

export const TROPHIES: Trophy[] = [
  { id: 'first-task', emoji: '✅', name: 'Primo passo', desc: 'Spunta la prima cosa da fare', reward: 'silver', progress: (s) => [doneCount(s), 1] },
  { id: 'tasks-25', emoji: '📋', name: 'Ingranaggio', desc: 'Completa 25 cose da fare', reward: 'gold', progress: (s) => [doneCount(s), 25] },
  { id: 'tasks-100', emoji: '🏗️', name: 'Macchina da guerra', desc: 'Completa 100 cose da fare', reward: 'diamond', progress: (s) => [doneCount(s), 100] },
  { id: 'tasks-500', emoji: '🗻', name: 'Montagna scalata', desc: 'Completa 500 cose da fare', reward: 'diamond', progress: (s) => [doneCount(s), 500] },
  { id: 'epic-1', emoji: '🐲', name: 'Impresa epica', desc: 'Completa una cosa da fare epica', reward: 'gold', progress: (s) => [s.tasks.filter((t) => t.difficulty === 'epic').reduce((n, t) => n + t.doneDates.length, 0), 1] },
  { id: 'water-1', emoji: '💧', name: 'Idratato', desc: 'Raggiungi l’obiettivo d’acqua', reward: 'bronze', progress: (s) => [waterGoalDays(s), 1] },
  { id: 'water-7', emoji: '🌊', name: 'Fonte', desc: 'Obiettivo d’acqua per 7 giorni', reward: 'silver', progress: (s) => [waterGoalDays(s), 7] },
  { id: 'water-30', emoji: '🐳', name: 'Oceano', desc: 'Obiettivo d’acqua per 30 giorni', reward: 'gold', progress: (s) => [waterGoalDays(s), 30] },
  { id: 'mood-7', emoji: '🙂', name: 'Diario del cuore', desc: 'Segna l’umore 7 volte', reward: 'silver', progress: (s) => [Object.values(s.days).filter((d) => d.mood).length, 7] },
  { id: 'mood-30', emoji: '💖', name: 'Conosci te stesso', desc: 'Segna l’umore 30 volte', reward: 'gold', progress: (s) => [Object.values(s.days).filter((d) => d.mood).length, 30] },
  { id: 'money-1', emoji: '🐷', name: 'Primo gettone', desc: 'Segna un’entrata o un’uscita', reward: 'bronze', progress: (s) => [s.money.length, 1] },
  { id: 'money-50', emoji: '📒', name: 'Contabile', desc: 'Segna 50 movimenti', reward: 'gold', progress: (s) => [s.money.length, 50] },
  { id: 'focus-60', emoji: '🌱', name: 'Concentrato', desc: '60 minuti di focus in totale', reward: 'silver', progress: (s) => [Object.values(s.days).reduce((n, d) => n + (d.focusMin ?? 0), 0), 60] },
  { id: 'focus-600', emoji: '🌳', name: 'Foresta di focus', desc: '10 ore di focus in totale', reward: 'diamond', progress: (s) => [Object.values(s.days).reduce((n, d) => n + (d.focusMin ?? 0), 0), 600] },
  { id: 'breath-10', emoji: '🌬️', name: 'Respiro lungo', desc: '10 minuti di respirazione', reward: 'silver', progress: (s) => [Object.values(s.days).reduce((n, d) => n + (d.breathMin ?? 0), 0), 10] },
  { id: 'open-10', emoji: '🎰', name: 'Collezionista', desc: 'Apri 10 capsule', reward: 'silver', progress: (s) => [s.core.opened, 10] },
  { id: 'open-100', emoji: '🎁', name: 'Mani d’oro', desc: 'Apri 100 capsule', reward: 'diamond', progress: (s) => [s.core.opened, 100] },
  { id: 'items-50', emoji: '🗃️', name: 'Mezzo museo', desc: 'Trova 50 pezzi diversi', reward: 'gold', progress: (s) => [collectionProgress(s.core).have, 50] },
  { id: 'items-all', emoji: '🏛️', name: 'Museo completo', desc: `Trova tutti i ${ITEMS.length} pezzi`, reward: 'diamond', progress: (s) => [collectionProgress(s.core).have, ITEMS.length] },
  { id: 'steps-1', emoji: '👟', name: 'Primi passi', desc: 'Raggiungi l’obiettivo dei passi', reward: 'bronze', progress: (s) => [goalDays(s, 'steps'), 1] },
  { id: 'steps-30', emoji: '🥾', name: 'Camminatore', desc: 'Obiettivo dei passi per 30 giorni', reward: 'diamond', progress: (s) => [goalDays(s, 'steps'), 30] },
  { id: 'fruit-7', emoji: '🥕', name: 'Cinque al giorno', desc: 'Obiettivo di frutta e verdura per 7 giorni', reward: 'silver', progress: (s) => [goalDays(s, 'fruit'), 7] },
  { id: 'goals-20', emoji: '🎯', name: 'Centro!', desc: 'Raggiungi 20 obiettivi in totale', reward: 'gold', progress: (s) => [allGoalHits(s), 20] },
  { id: 'goals-100', emoji: '🏹', name: 'Infallibile', desc: 'Raggiungi 100 obiettivi in totale', reward: 'diamond', progress: (s) => [allGoalHits(s), 100] },
  { id: 'items-150', emoji: '🏺', name: 'Grande museo', desc: 'Trova 150 pezzi diversi', reward: 'diamond', progress: (s) => [collectionProgress(s.core).have, 150] },
  { id: 'shiny-1', emoji: '✨', name: 'Luccichio', desc: 'Trova un pezzo brillante', reward: 'gold', progress: (s) => [collectionProgress(s.core).shiny, 1] },
  { id: 'set-1', emoji: '📚', name: 'Serie completa', desc: 'Completa una serie', reward: 'diamond', progress: (s) => [SETS.filter((x) => setProgress(s.core, x.id).complete).length, 1] },
  { id: 'habit-7', emoji: '🔥', name: 'In fiamme', desc: 'Una serie di 7 giorni in un’abitudine', reward: 'silver', progress: (s) => [bestHabit(s), 7] },
  { id: 'habit-30', emoji: '☄️', name: 'Abitudine d’acciaio', desc: 'Una serie di 30 giorni in un’abitudine', reward: 'gold', progress: (s) => [bestHabit(s), 30] },
  { id: 'habit-100', emoji: '🌋', name: 'Cento di fila', desc: 'Una serie di 100 giorni in un’abitudine', reward: 'diamond', progress: (s) => [bestHabit(s), 100] },
  { id: 'subs-3', emoji: '📺', name: 'Niente sorprese', desc: 'Segna 3 abbonamenti', reward: 'bronze', progress: (s) => [s.subs.length, 3] },
  { id: 'split-10', emoji: '👫', name: 'Conti chiari', desc: 'Dividi 10 spese', reward: 'silver', progress: (s) => [s.couple.items.filter((x) => !x.settle).length, 10] },
  { id: 'duo-10', emoji: '🎮', name: 'Coppia di giocatori', desc: 'Gioca 10 partite in due', reward: 'gold', progress: (s) => [s.core.duoPlayed ?? 0, 10] },
  { id: 'trip-1', emoji: '🧳', name: 'Pronti a partire', desc: 'Chiudi una valigia con tutto dentro', reward: 'silver', progress: (s) => [s.trips.filter((t) => t.rewarded).length, 1] },
  { id: 'trip-5', emoji: '🌍', name: 'Giramondo', desc: 'Chiudi 5 valigie', reward: 'gold', progress: (s) => [s.trips.filter((t) => t.rewarded).length, 5] },
  { id: 'food-10', emoji: '🥫', name: 'Zero sprechi', desc: 'Usa 10 cibi prima che scadano', reward: 'silver', progress: (s) => [s.core.food?.used ?? 0, 10] },
  { id: 'food-50', emoji: '🌍', name: 'Amico del pianeta', desc: 'Usa 50 cibi prima che scadano', reward: 'gold', progress: (s) => [s.core.food?.used ?? 0, 50] },
  { id: 'maint-5', emoji: '🔧', name: 'Tutto in regola', desc: 'Fai 5 manutenzioni o rinnovi', reward: 'silver', progress: (s) => [s.maint.reduce((n, m) => n + m.history.length, 0), 5] },
  { id: 'pet-5', emoji: '🦜', name: 'Amici per la piuma', desc: 'Arriva al livello 5 di amicizia con Pippo', reward: 'silver', progress: (s) => [bondLevel(s.core.pet?.bond ?? 0), 5] },
  { id: 'pet-10', emoji: '💞', name: 'Migliori amici', desc: 'Arriva al livello 10 di amicizia con Pippo', reward: 'gold', progress: (s) => [bondLevel(s.core.pet?.bond ?? 0), 10] },
  { id: 'words-5', emoji: '🗣️', name: 'Chiacchierone', desc: 'Insegna 5 parole a Pippo', reward: 'silver', progress: (s) => [s.core.pet?.words?.length ?? 0, 5] },
  { id: 'run-300', emoji: '🏃', name: 'Pippo il velocista', desc: 'Fai 300 punti a Pippo Run', reward: 'gold', progress: (s) => [Math.min(300, s.core.run?.best ?? 0), 300] },
  { id: 'scratch-7', emoji: '🎟️', name: 'Fortunello', desc: 'Gratta 7 gratta e vinci', reward: 'silver', progress: (s) => [s.core.scratched ?? 0, 7] },
  { id: 'trade-3', emoji: '🔄', name: 'Scambista', desc: 'Concludi 3 scambi di doppioni in coppia', reward: 'silver', progress: (s) => [s.core.tradesDone ?? 0, 3] },
  { id: 'level-10', emoji: '🚀', name: 'Livello 10', desc: 'Arriva al livello 10', reward: 'diamond', progress: (s) => [levelOf(s.core.xp).level, 10] },
];
