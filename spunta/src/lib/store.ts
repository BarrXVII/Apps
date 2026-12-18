// Stato dell'app in memoria, azioni e piccoli eventi per le celebrazioni.
import { useSyncExternalStore } from 'react';
import { addDays as addDaysISO, today, type ISODate } from './dates';
import { applyRecurring, crossedThresholds, LIMIT_NAME, LIMIT_PERIODS, limitStatus, periodRange, shiftAnchor, fmtMoney, pctWith } from './money';
import { CRAFT_COST, DIFFICULTY, levelOf, openCapsule, TROPHIES, type Pull } from './rewards';
import { joinState, pickBackend, Saver, type Backend } from './storage';
import { keepSnapshot } from './backup';
import { isDoneOn, isRecurring, tasksForDay } from './tasks';
import { ITEM_BY_ID } from './catalog';
import { streakOf, MILESTONES } from './habits';
import { applySubs } from './subs';
import { balanceOf, mergeInto, myCost, type MergeResult, type SyncPayload } from './couple';
import { WEAR_BY_ID } from './wear';
import { isFull, tripReward } from './trips';
import { MAINT_CATS, nextDue } from './maint';
import { DECOR_BY_ID } from './house';
import { BOND_CAP, bondLevel, FOODS, giftReady, newPet, petNow } from './pet';
import { cleanWord, drawPrize, runSeedsKept, runXp, scratchUnlocked, wordCap } from './fun';
import { emptyCouple, emptyState, uid, type Couple, type Capsule, type DayRec, type Goal, type Habit, type Sub, type WearSlot, type Trip, type PackItem, type TripCheck, type PantryItem, type Maint, type Jar, type Savings, type Wish, type Trade, type CollSummary, type Recurring, type LimitPeriod, MAIN_GOALS, type Settings, type ScratchPrize, type Walk, type State, type Task, type Tx } from './types';

let state: State = emptyState();
let backend: Backend | null = null;
let saver: Saver | null = null;
const listeners = new Set<() => void>();

/* ---------- eventi (toast, coriandoli) ---------- */
export type Fx =
  | { type: 'capsule'; capsule: Capsule; reason: string }
  | { type: 'xp'; xp: number; reason?: string }
  | { type: 'level'; level: number }
  | { type: 'toast'; text: string; emoji?: string };
const fxListeners = new Set<(e: Fx) => void>();
export const onFx = (fn: (e: Fx) => void) => {
  fxListeners.add(fn);
  return () => void fxListeners.delete(fn);
};
const emit = (e: Fx) => fxListeners.forEach((f) => f(e));
export const toast = (text: string, emoji?: string) => emit({ type: 'toast', text, emoji });

/* ---------- base ---------- */
let saveTimer: ReturnType<typeof setTimeout> | null = null;
function persist() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(flush, 250);
}
let lastSnap = 0;
/** Copia di sicurezza, al massimo una al minuto (o subito se l'app va in secondo piano). */
function snapshot(now = false) {
  if (!backend || (!now && Date.now() - lastSnap < 60_000)) return;
  lastSnap = Date.now();
  keepSnapshot(state).catch(() => {});
}
export function flush() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = null;
  snapshot();
  return saver?.save(state);
}

export function getState() {
  return state;
}

/** Applica una modifica a una copia dello stato. */
export function act<T>(fn: (s: State) => T): T {
  const next = structuredClone(state);
  const lvBefore = levelOf(next.core.xp).level;
  const out = fn(next);
  const lvAfter = levelOf(next.core.xp).level;
  state = next;
  listeners.forEach((l) => l());
  persist();
  if (lvAfter > lvBefore) {
    // Ogni livello regala una capsula d'argento.
    state = structuredClone(state);
    state.core.capsules.silver += lvAfter - lvBefore;
    listeners.forEach((l) => l());
    emit({ type: 'level', level: lvAfter });
  }
  return out;
}

export function useStore(): State {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    () => state
  );
}

/** Avvisa a ogni cambio di stato (per i motori fuori da React). */
export function subscribeStore(f: () => void) {
  listeners.add(f);
  return () => void listeners.delete(f);
}

export async function initStore() {
  backend = await pickBackend();
  const docs = await backend.load().catch(() => ({}));
  state = joinState(docs);
  saver = new Saver(backend, docs);
  if (applyRecurring(state) + applySubs(state) > 0) persist();
  listeners.forEach((l) => l());
  snapshot(true);
  if (typeof document !== 'undefined') {
    const away = () => {
      flush();
      snapshot(true);
    };
    document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && away());
    window.addEventListener('pagehide', away);
  }
  return backend.kind;
}

export const storageKind = () => backend?.kind ?? 'memory';

/** Solo per i test. */
export function __setState(s: State) {
  state = s;
}

/* ---------- giorno ---------- */
function day(s: State, d: ISODate): DayRec {
  return (s.days[d] ??= { water: 0 });
}

function giveCapsule(s: State, c: Capsule, reason: string) {
  s.core.capsules[c]++;
  emit({ type: 'capsule', capsule: c, reason });
}

function giveXp(s: State, xp: number, reason?: string) {
  s.core.xp = Math.max(0, s.core.xp + xp);
  // Ogni 10 punti esperienza, un seme per Pippo (e se i punti si tolgono, tornano indietro anche i semi).
  if (xp !== 0) {
    const p = (s.core.pet ??= newPet());
    const tot = p.xpFrac + xp;
    p.seeds = Math.max(0, p.seeds + Math.floor(tot / 10));
    p.xpFrac = ((tot % 10) + 10) % 10;
  }
  if (xp > 0) emit({ type: 'xp', xp, reason });
}

/** Bonus una volta al giorno. */
function bonusOnce(s: State, d: ISODate, key: string) {
  const list = (s.core.bonuses[d] ??= []);
  if (list.includes(key)) return false;
  list.push(key);
  // Tiene solo gli ultimi 60 giorni.
  const keys = Object.keys(s.core.bonuses).sort();
  for (const k of keys.slice(0, Math.max(0, keys.length - 60))) delete s.core.bonuses[k];
  return true;
}

export function addWater(ml: number, d: ISODate = today()) {
  if (ml <= 0) return;
  act((s) => {
    const rec = day(s, d);
    const before = rec.water;
    rec.water += Math.round(ml);
    rec.sips = [...(rec.sips ?? []), Math.round(ml)].slice(-20);
    s.core.lastSipAt = Date.now();
    giveXp(s, 2);
    const goal = s.core.settings.waterGoal;
    if (before < goal && rec.water >= goal && bonusOnce(s, d, 'water')) {
      giveXp(s, 20, 'Obiettivo acqua');
      giveCapsule(s, 'bronze', 'Obiettivo d’acqua raggiunto');
      const allGoals = s.core.goals.filter((x) => x.on).every((x) => (rec.goals?.[x.id] ?? 0) >= x.target);
      if (s.core.goals.some((x) => x.on) && allGoals && bonusOnce(s, d, 'all-goals')) giveCapsule(s, 'silver', 'Tutti gli obiettivi di oggi!');
    }
  });
}

export function undoWater(d: ISODate = today()) {
  act((s) => {
    const rec = day(s, d);
    const last = rec.sips?.pop() ?? Math.min(rec.water, s.core.settings.glassMl);
    rec.water = Math.max(0, rec.water - last);
  });
}

export function setMood(mood: number, note: string | undefined, d: ISODate = today()) {
  act((s) => {
    const rec = day(s, d);
    rec.mood = mood;
    rec.moodNote = note?.trim() || undefined;
    if (bonusOnce(s, d, 'mood')) giveXp(s, 10, 'Umore segnato');
  });
}

export function addMinutes(kind: 'focusMin' | 'breathMin', min: number, d: ISODate = today()) {
  if (min <= 0) return;
  act((s) => {
    const rec = day(s, d);
    rec[kind] = (rec[kind] ?? 0) + min;
    giveXp(s, Math.round(min), kind === 'focusMin' ? 'Focus' : 'Respiro');
    if (kind === 'focusMin' && rec.focusMin! >= 25 && bonusOnce(s, d, 'focus')) giveCapsule(s, 'bronze', '25 minuti di focus');
    if (kind === 'breathMin' && bonusOnce(s, d, 'breath')) giveCapsule(s, 'bronze', 'Pausa di respiro');
  });
}

/* ---------- obiettivi ---------- */
export const goalValue = (s: State, id: string, d: ISODate = today()) => s.days[d]?.goals?.[id] ?? 0;

function setGoalIn(s: State, id: string, value: number, d: ISODate) {
  const g = s.core.goals.find((x) => x.id === id);
  if (!g) return;
  const rec = day(s, d);
  const goals = (rec.goals ??= {});
  const before = goals[id] ?? 0;
  const v = Math.max(0, Math.round(value * 100) / 100);
  if (v === 0) delete goals[id];
  else goals[id] = v;
  if (v > before) giveXp(s, Math.min(10, Math.max(1, Math.round(((v - before) / g.target) * 20))));
  if (before < g.target && v >= g.target && bonusOnce(s, d, `goal-${id}`)) {
    giveXp(s, 20, `Obiettivo ${g.name.toLowerCase()}`);
    giveCapsule(s, 'bronze', `${g.emoji} ${g.name}: obiettivo raggiunto`);
    // Tutti gli obiettivi attivi (acqua compresa) raggiunti? Capsula d'argento.
    const allGoals = s.core.goals.filter((x) => x.on).every((x) => (rec.goals?.[x.id] ?? 0) >= x.target);
    if (allGoals && rec.water >= s.core.settings.waterGoal && bonusOnce(s, d, 'all-goals')) giveCapsule(s, 'silver', 'Tutti gli obiettivi di oggi!');
  }
}

export function addGoal(id: string, amount: number, d: ISODate = today()) {
  act((s) => setGoalIn(s, id, (s.days[d]?.goals?.[id] ?? 0) + amount, d));
}
export function setGoal(id: string, value: number, d: ISODate = today()) {
  act((s) => setGoalIn(s, id, value, d));
}
export function saveGoalDef(g: Omit<Goal, 'id'> & { id?: string }) {
  if (g.id && MAIN_GOALS.includes(g.id)) g = { ...g, on: true };
  act((s) => {
    const i = g.id ? s.core.goals.findIndex((x) => x.id === g.id) : -1;
    if (i >= 0) s.core.goals[i] = { ...s.core.goals[i], ...g } as Goal;
    else s.core.goals.push({ ...g, id: uid() } as Goal);
  });
}
export function deleteGoalDef(id: string) {
  act((s) => {
    s.core.goals = s.core.goals.filter((g) => g.id !== id || g.preset);
  });
}

export function setSleep(h: number, d: ISODate = today()) {
  act((s) => {
    day(s, d).sleepH = h;
    if (bonusOnce(s, d, 'sleep')) giveXp(s, 5);
  });
}

/* ---------- cose da fare ---------- */
export function saveTask(t: Partial<Task> & Pick<Task, 'title' | 'difficulty' | 'repeat' | 'emoji' | 'category'>): Task {
  let saved!: Task;
  act((s) => {
    const i = t.id ? s.tasks.findIndex((x) => x.id === t.id) : -1;
    if (i >= 0) s.tasks[i] = saved = { ...s.tasks[i], ...t } as Task;
    else s.tasks.push((saved = { createdAt: today(), doneDates: [], ...t, id: uid() } as Task));
  });
  return saved;
}

export function deleteTask(id: string) {
  act((s) => {
    s.tasks = s.tasks.filter((t) => t.id !== id);
  });
}

/** Spunta o toglie la spunta. Spuntare dà punti e una capsula in base alla difficoltà. */
export function toggleTask(id: string, d: ISODate = today()) {
  return act((s) => {
    const t = s.tasks.find((x) => x.id === id);
    if (!t) return false;
    const diff = DIFFICULTY[t.difficulty];
    const key = `${t.id}@${isRecurring(t) ? d : 'once'}`;
    if (isDoneOn(t, d)) {
      t.doneDates = isRecurring(t) ? t.doneDates.filter((x) => x !== d) : [];
      giveXp(s, -diff.xp);
      // Toglie la capsula, se non è già stata aperta.
      const c = s.core.taskRewards[key];
      if (c && s.core.capsules[c] > 0) s.core.capsules[c]--;
      delete s.core.taskRewards[key];
      return false;
    }
    t.doneDates = isRecurring(t) ? [...t.doneDates, d] : [d];
    giveXp(s, diff.xp, t.title);
    giveCapsule(s, diff.capsule, t.title);
    s.core.taskRewards[key] = diff.capsule;
    // Pulisce i riferimenti più vecchi.
    const keys = Object.keys(s.core.taskRewards);
    if (keys.length > 400) for (const k of keys.slice(0, keys.length - 400)) delete s.core.taskRewards[k];
    // Tutto fatto oggi (almeno 3)? Bonus.
    const list = tasksForDay(s.tasks, d);
    if (list.length >= 3 && list.every((x) => isDoneOn(x, d)) && bonusOnce(s, d, 'all-tasks')) {
      giveXp(s, 30, 'Giornata completa');
      giveCapsule(s, 'gold', 'Hai fatto tutto oggi!');
    }
    return true;
  });
}

/* ---------- soldi ---------- */
export function saveTx(t: Omit<Tx, 'id'> & { id?: string }) {
  const before = limitStatus(state.money, state.core.settings.limits);
  act((s) => {
    const i = t.id ? s.money.findIndex((x) => x.id === t.id) : -1;
    if (i >= 0) s.money[i] = { ...s.money[i], ...t } as Tx;
    else {
      s.money.push({ ...t, id: uid() });
      if (bonusOnce(s, t.date, 'money')) giveXp(s, 10, 'Conti in ordine');
    }
  });
  for (const c of crossedThresholds(before, limitStatus(state.money, state.core.settings.limits))) {
    const n = LIMIT_NAME[c.period];
    if (c.level === 100) toast(`Hai superato il limite ${n.adj} di ${fmtMoney(-c.info.left)}`, '🚨');
    else toast(`Sei ${pctWith(c.info.pct, 'a')} del limite ${n.adj}: restano ${fmtMoney(c.info.left)}`, '⚠️');
  }
}

/** Imposta i limiti di spesa; un limite nuovo o cambiato vale dai periodi che iniziano da oggi. */
export function setLimits(next: Record<LimitPeriod, number>) {
  act((s) => {
    const st = s.core.settings;
    for (const p of LIMIT_PERIODS) {
      if (next[p] === st.limits[p]) continue;
      if (next[p] > 0) st.limitsSince[p] = today();
      else delete st.limitsSince[p];
    }
    st.limits = { ...next };
  });
}

/** Premio per ogni settimana, mese o anno chiuso dentro il limite (con almeno una spesa). */
export function checkLimitRewards(day: ISODate = today()) {
  const win: Record<LimitPeriod, Capsule> = { week: 'bronze', month: 'silver', year: 'gold' };
  const todo = LIMIT_PERIODS.filter((p) => {
    const st = state.core.settings;
    if (!st.limits[p] || !st.limitsSince[p]) return false;
    const prev = periodRange(p, shiftAnchor(p, day, -1));
    return st.limitsSince[p]! <= prev.from && !(state.core.limitWins ?? []).includes(`${p}-${prev.from}`);
  });
  if (!todo.length) return;
  act((s) => {
    const st = s.core.settings;
    for (const p of todo) {
      const prev = periodRange(p, shiftAnchor(p, day, -1));
      const outs = s.money.filter((t) => t.kind === 'out' && t.date >= prev.from && t.date <= prev.to);
      const spent = outs.reduce((n, t) => n + t.amount, 0);
      s.core.limitWins = [...(s.core.limitWins ?? []), `${p}-${prev.from}`].slice(-40);
      if (outs.length && spent <= st.limits[p]) {
        giveCapsule(s, win[p], `Limite ${LIMIT_NAME[p].adj} rispettato`);
        giveXp(s, p === 'week' ? 30 : p === 'month' ? 80 : 300);
      }
    }
  });
}
export function deleteTx(id: string) {
  act((s) => {
    s.money = s.money.filter((t) => t.id !== id);
  });
}
export function saveRecurring(r: Omit<Recurring, 'id'> & { id?: string }) {
  act((s) => {
    const i = r.id ? s.recurring.findIndex((x) => x.id === r.id) : -1;
    if (i >= 0) s.recurring[i] = { ...s.recurring[i], ...r } as Recurring;
    else s.recurring.push({ ...r, id: uid() } as Recurring);
    applyRecurring(s);
  });
}
export function deleteRecurring(id: string) {
  act((s) => {
    s.recurring = s.recurring.filter((r) => r.id !== id);
  });
}

/* ---------- collezione ---------- */
export function openOne(c: Capsule): Pull | null {
  return act((s) => {
    if (s.core.capsules[c] <= 0) return null;
    s.core.capsules[c]--;
    s.core.opened++;
    const pull = openCapsule(s.core, c);
    const o = (s.core.owned[pull.item.id] ??= { count: 0, shiny: 0, first: today() });
    if (pull.shiny) o.shiny++;
    else o.count++;
    s.core.dust += pull.dust;
    s.core.xp += 3;
    return pull;
  });
}

export function craft(itemId: string, shiny = false) {
  return act((s) => {
    const it = ITEM_BY_ID.get(itemId);
    if (!it) return false;
    const cost = CRAFT_COST[it.rarity] * (shiny ? 3 : 1);
    if (s.core.dust < cost) return false;
    s.core.dust -= cost;
    const o = (s.core.owned[itemId] ??= { count: 0, shiny: 0, first: today() });
    if (shiny) o.shiny++;
    else o.count++;
    return true;
  });
}

export function claimTrophy(id: string) {
  act((s) => {
    const t = TROPHIES.find((x) => x.id === id);
    if (!t || s.core.trophies.includes(id)) return;
    const [v, max] = t.progress(s);
    if (v < max) return;
    s.core.trophies.push(id);
    giveCapsule(s, t.reward, `Trofeo: ${t.name}`);
    giveXp(s, 25);
  });
}

/* ---------- impostazioni ---------- */
export function updateSettings(p: Partial<Settings>) {
  act((s) => {
    s.core.settings = { ...s.core.settings, ...p };
  });
}
export function setName(name: string) {
  act((s) => {
    s.core.name = name.trim();
  });
}
export function finishOnboarding(name: string, p: Partial<Settings>) {
  act((s) => {
    s.core.name = name.trim();
    s.core.settings = { ...s.core.settings, ...p };
    s.core.onboarded = true;
  });
}

export function markReminded() {
  act((s) => {
    s.core.lastReminder = Date.now();
  });
}

export async function replaceState(next: State) {
  // Prima di sostituire tutto, una copia di quello che c'era (si può tornare indietro).
  await keepSnapshot(state).catch(() => {});
  state = next;
  listeners.forEach((l) => l());
  await flush();
}

/* ---------- salvadanai ---------- */
export const MAIN_JAR = 'main';
function jarOf(s: State, id: string = MAIN_JAR): Savings | undefined {
  return id === MAIN_JAR ? s.core.savings : (s.core.jars ?? []).find((j) => j.id === id);
}

/** Mette da parte (positivo) o riprende (negativo) dei soldi. */
export function moveSavings(amount: number, jarId: string = MAIN_JAR) {
  if (!amount) return;
  act((s) => {
    const sv = jarOf(s, jarId);
    if (!sv) return;
    const t = today();
    const next = Math.max(0, sv.balance + amount);
    if (next === sv.balance) return;
    sv.log = [...sv.log, { id: uid(), date: t, amount: next - sv.balance }].slice(-200);
    sv.balance = next;
    sv.since ??= t;
    if (amount > 0 && bonusOnce(s, t, 'save')) giveXp(s, 15, 'Hai messo da parte');
    if (sv.goal && !sv.goal.reached && sv.balance >= sv.goal.amount) {
      sv.goal.reached = true;
      giveCapsule(s, 'gold', `Obiettivo «${sv.goal.name}» raggiunto!`);
    }
  });
}

export function setSavingsGoal(goal: { name: string; amount: number } | null, jarId: string = MAIN_JAR) {
  act((s) => {
    const sv = jarOf(s, jarId);
    if (!sv) return;
    if (!goal) delete sv.goal;
    else sv.goal = { ...goal, reached: sv.goal?.reached && sv.goal.amount === goal.amount ? true : sv.balance >= goal.amount };
  });
}

export function saveJar(j: Partial<Jar> & Pick<Jar, 'name' | 'emoji' | 'colors'>): Jar {
  let saved!: Jar;
  act((s) => {
    const jars = (s.core.jars ??= []);
    const i = j.id ? jars.findIndex((x) => x.id === j.id) : -1;
    if (i >= 0) jars[i] = saved = { ...jars[i], ...j } as Jar;
    else jars.push((saved = { balance: 0, log: [], ...j, id: uid() } as Jar));
    if (saved.goal && saved.balance >= saved.goal.amount) saved.goal.reached = true;
  });
  return saved;
}

/** Elimina un salvadanaio: i soldi dentro tornano in quello principale. */
export function deleteJar(id: string) {
  act((s) => {
    const j = (s.core.jars ?? []).find((x) => x.id === id);
    if (!j) return;
    if (j.balance > 0) {
      const sv = s.core.savings;
      sv.log = [...sv.log, { id: uid(), date: today(), amount: j.balance }].slice(-200);
      sv.balance += j.balance;
      sv.since ??= today();
    }
    s.core.jars = s.core.jars!.filter((x) => x.id !== id);
  });
}

/** Tutti i soldi messi da parte. */
export const savedTotal = (s: State) => s.core.savings.balance + (s.core.jars ?? []).reduce((n, j) => n + j.balance, 0);

/* ---------- camminate ---------- */
export function addWalk(w: Walk, d: ISODate = today()) {
  act((s) => {
    const rec = day(s, d);
    rec.walks = [...(rec.walks ?? []), w].slice(-30);
    if (w.steps >= 500 && bonusOnce(s, d, 'walk')) giveXp(s, 15, 'Bella camminata!');
  });
}

/* ---------- abitudini ---------- */
export function saveHabit(h: Partial<Habit> & Pick<Habit, 'name' | 'emoji' | 'color' | 'days'>) {
  act((s) => {
    const i = h.id ? s.habits.findIndex((x) => x.id === h.id) : -1;
    if (i >= 0) s.habits[i] = { ...s.habits[i], ...h } as Habit;
    else s.habits.push({ done: [], best: 0, createdAt: today(), ...h, id: uid() } as Habit);
  });
}
export function deleteHabit(id: string) {
  act((s) => {
    s.habits = s.habits.filter((x) => x.id !== id);
  });
}
export function archiveHabit(id: string, archived = true) {
  act((s) => {
    const h = s.habits.find((x) => x.id === id);
    if (h) h.archived = archived;
  });
}

/** Segna (o toglie) un'abitudine; ai traguardi della serie arriva una capsula. */
export function toggleHabit(id: string, d: ISODate = today()) {
  act((s) => {
    const h = s.habits.find((x) => x.id === id);
    if (!h) return;
    if (h.done.includes(d)) {
      h.done = h.done.filter((x) => x !== d);
      return;
    }
    h.done = [...h.done, d].sort();
    if (d < h.createdAt) h.createdAt = d;
    if (bonusOnce(s, d, `habit:${id}`)) giveXp(s, 5);
    const { count, start } = streakOf(h, today() > d ? today() : d);
    h.best = Math.max(h.best, count);
    const wins = (s.core.habitWins ??= []);
    for (const m of MILESTONES) {
      if (m.days > count || !start) continue;
      const key = `${id}:${start}:${m.days}`;
      if (wins.includes(key)) continue;
      wins.push(key);
      giveCapsule(s, m.capsule, `${h.emoji} ${h.name}: ${m.days} giorni di fila!`);
      giveXp(s, m.xp);
    }
    if (wins.length > 400) s.core.habitWins = wins.slice(-400);
  });
}

/* ---------- abbonamenti ---------- */
export function saveSub(x: Omit<Sub, 'id'> & { id?: string }) {
  act((s) => {
    const i = x.id ? s.subs.findIndex((y) => y.id === x.id) : -1;
    if (i >= 0) s.subs[i] = { ...s.subs[i], ...x } as Sub;
    else {
      s.subs.push({ ...x, id: uid() } as Sub);
      if (bonusOnce(s, today(), 'sub')) giveXp(s, 10, 'Abbonamento sotto controllo');
    }
    applySubs(s);
  });
}
export function deleteSub(id: string) {
  act((s) => {
    s.subs = s.subs.filter((x) => x.id !== id);
  });
}
export function dismissSubAlert(id: string) {
  act((s) => {
    const x = s.subs.find((y) => y.id === id);
    if (x) s.core.subSeen = [...(s.core.subSeen ?? []), `${id}:${x.next}`].slice(-100);
  });
}

/** Controlli di ogni giorno: rinnovi degli abbonamenti e voci fisse del mese. */
export function dailyChecks() {
  const s0 = structuredClone(state);
  const n = applySubs(s0) + applyRecurring(s0);
  const moved = s0.subs.some((x, i) => x.next !== state.subs[i]?.next);
  if (n > 0 || moved) {
    act((s) => {
      applySubs(s);
      applyRecurring(s);
    });
  }
}

/* ---------- insieme: spese divise e lista ---------- */
/** Tiene allineate le mie uscite con la mia parte delle spese divise. */
function syncMine(s: State) {
  const c = s.couple;
  const ids = new Set(c.items.map((x) => x.id));
  // Spese cancellate: tolgo anche la mia uscita.
  const dropped = c.counted.filter((id) => !ids.has(id));
  if (dropped.length) {
    s.money = s.money.filter((t) => !t.splitId || !dropped.includes(t.splitId));
    c.counted = c.counted.filter((id) => ids.has(id));
  }
  if (!c.addMine) return;
  for (const x of c.items) {
    if (c.counted.includes(x.id)) continue;
    c.counted.push(x.id);
    const mine = myCost(c, x);
    if (mine > 0) s.money.push({ id: uid(), date: x.date, amount: mine, kind: 'out', category: x.category ?? 'altro', note: `👫 ${x.desc}`, splitId: x.id });
  }
}

/** Dà un nome all'altra persona (anche prima di collegare i telefoni). */
export function setPartnerName(name: string) {
  act((s) => {
    const c = s.couple;
    if (!c.partner) {
      c.partner = uid();
      c.partnerLocal = true;
    }
    c.names[c.partner] = name.trim();
  });
}

function ensurePartner(s: State) {
  const c = s.couple;
  if (!c.partner) {
    c.partner = uid();
    c.partnerLocal = true;
  }
  return c.partner;
}

export function addSplit(x: { desc: string; emoji: string; amount: number; paidBy: 'me' | 'partner'; share: number; category?: string; date?: ISODate; settle?: boolean }) {
  act((s) => {
    const c = s.couple;
    const partner = ensurePartner(s);
    c.items.unshift({ id: uid(), date: x.date ?? today(), desc: x.desc, emoji: x.emoji, amount: x.amount, paidBy: x.paidBy === 'me' ? c.me : partner, share: x.share, category: x.category, settle: x.settle, at: Date.now() });
    if (!x.settle && bonusOnce(s, today(), 'split')) giveXp(s, 10, 'Conti chiari, amicizia lunga');
    syncMine(s);
  });
}

export function deleteSplit(id: string) {
  act((s) => {
    s.couple.items = s.couple.items.filter((x) => x.id !== id);
    s.couple.gone[id] = Date.now();
    syncMine(s);
  });
}

/** Pareggia i conti: chi deve paga all'altro quello che manca. */
export function settleUp() {
  const b = balanceOf(state.couple);
  if (!b) return;
  addSplit({ desc: 'Conti pareggiati', emoji: '🤝', amount: Math.abs(b), paidBy: b > 0 ? 'partner' : 'me', share: 0, settle: true });
}

export function setAddMine(on: boolean) {
  act((s) => {
    s.couple.addMine = on;
    if (on) syncMine(s);
  });
}

export function addListItem(text: string, who?: 'me' | 'partner') {
  act((s) => {
    const c = s.couple;
    const id = who === 'me' ? c.me : who === 'partner' ? ensurePartner(s) : undefined;
    c.list.push({ id: uid(), text: text.trim(), who: id, done: false, at: Date.now() });
  });
}
export function toggleListItem(id: string) {
  act((s) => {
    const x = s.couple.list.find((y) => y.id === id);
    if (!x) return;
    x.done = !x.done;
    x.at = Date.now();
    if (x.done && bonusOnce(s, today(), `list:${id}`)) giveXp(s, 5);
  });
}
export function deleteListItem(id: string) {
  act((s) => {
    s.couple.list = s.couple.list.filter((x) => x.id !== id);
    s.couple.gone[id] = Date.now();
  });
}
export function clearDoneList() {
  act((s) => {
    for (const x of s.couple.list.filter((y) => y.done)) s.couple.gone[x.id] = Date.now();
    s.couple.list = s.couple.list.filter((y) => !y.done);
  });
}

export function markSent() {
  act((s) => {
    s.couple.lastSent = Date.now();
  });
}

/** Unisce un aggiornamento arrivato dall'altro telefono. */
export function receiveSync(p: SyncPayload): MergeResult {
  return act((s) => {
    const r = mergeInto(s.couple, p);
    if (r.ok) {
      syncMine(s);
      settleTrades(s);
      if (bonusOnce(s, today(), 'sync')) giveXp(s, 10, 'Telefoni allineati');
    }
    return r;
  });
}

/** Ricomincia da capo lo spazio "Insieme" (per collegarsi a un'altra persona). */
export function resetCouple() {
  act((s) => {
    s.money = s.money.filter((t) => !t.splitId);
    s.couple = emptyCouple();
  });
}

/* ---------- giochi in due ---------- */
export type Stake = { kind: 'fun' } | { kind: 'pay'; desc: string; amount: number; emoji: string } | { kind: 'chore'; text: string };

/** Fine di una partita in due: chi perde paga o fa la faccenda. */
export function finishDuo(loser: 'me' | 'partner' | null, stake: Stake, partnerName?: string) {
  if (partnerName?.trim() && partnerName.trim() !== (state.couple.partner ? state.couple.names[state.couple.partner] : '')) setPartnerName(partnerName);
  act((s) => {
    s.core.duoPlayed = (s.core.duoPlayed ?? 0) + 1;
    if (bonusOnce(s, today(), 'duo')) giveCapsule(s, 'bronze', 'Partita in due');
    giveXp(s, 10);
  });
  if (!loser || stake.kind === 'fun') return;
  if (stake.kind === 'pay' && stake.amount > 0) addSplit({ desc: stake.desc || 'Sfida persa', emoji: stake.emoji, amount: stake.amount, paidBy: loser, share: 100, category: 'svago' });
  if (stake.kind === 'chore' && stake.text.trim()) {
    addListItem(stake.text, loser);
    if (loser === 'me') saveTask({ title: stake.text.trim(), emoji: '🎲', difficulty: 'easy', category: 'casa', repeat: { kind: 'none' }, due: today() });
  }
}

/* ---------- Pippo ---------- */
export function buyWear(id: string) {
  return act((s) => {
    const w = WEAR_BY_ID.get(id);
    if (!w || w.unlock.kind !== 'dust' || s.core.wear.owned.includes(id) || s.core.dust < w.unlock.n) return false;
    s.core.dust -= w.unlock.n;
    s.core.wear.owned.push(id);
    s.core.wear.on[w.slot] = id;
    return true;
  });
}
export function wearOn(slot: WearSlot, id: string | null) {
  act((s) => {
    if (id) s.core.wear.on[slot] = id;
    else delete s.core.wear.on[slot];
  });
}

/* ---------- riepilogo ---------- */
export function markRecapSeen(weekFrom: ISODate) {
  act((s) => {
    if ((s.core.recapSeen ?? '') >= weekFrom) return;
    s.core.recapSeen = weekFrom;
    giveXp(s, 20, 'Riepilogo della settimana');
  });
}

/* ---------- tempo reale ---------- */
export function updateRoom(p: Partial<NonNullable<Couple['room']>>) {
  act((s) => {
    if (s.couple.room) s.couple.room = { ...s.couple.room, ...p };
  });
}
/** Prepara il canale in tempo reale (se non c'è) prima di mandare il codice di collegamento. */
export function ensureRoom(make: () => { topic: string; key: string }) {
  if (state.couple.room) return;
  act((s) => {
    s.couple.room ??= make();
  });
}
export function setLive(on: boolean) {
  act((s) => {
    s.couple.live = on;
  });
}

/* ---------- viaggi e valigia ---------- */
export function saveTrip(t: Partial<Trip> & Pick<Trip, 'dest'>): Trip {
  let saved!: Trip;
  act((s) => {
    const i = t.id ? s.trips.findIndex((x) => x.id === t.id) : -1;
    if (i >= 0) s.trips[i] = saved = { ...s.trips[i], ...t } as Trip;
    else s.trips.unshift((saved = { emoji: '🧳', kinds: [], transport: 'auto', items: [], checks: [], createdAt: today(), ...t, id: uid() } as Trip));
  });
  return saved;
}

export function deleteTrip(id: string) {
  act((s) => {
    s.trips = s.trips.filter((t) => t.id !== id);
  });
}

function trip(s: State, id: string) {
  return s.trips.find((t) => t.id === id);
}

/** Mette o toglie un oggetto dalla valigia. Restituisce true se così la valigia si è chiusa. */
export function togglePack(tripId: string, itemId: string): boolean {
  return act((s) => {
    const t = trip(s, tripId);
    const it = t?.items.find((x) => x.id === itemId);
    if (!t || !it) return false;
    it.packed = !it.packed;
    if (it.packed && !it.once) {
      it.once = true;
      giveXp(s, 2);
    }
    if (!isFull(t)) {
      delete t.closedAt;
      return false;
    }
    t.closedAt = today();
    if (!t.rewarded) {
      t.rewarded = true;
      giveXp(s, 30 + t.items.length, 'Valigia chiusa');
      giveCapsule(s, tripReward(t), `Valigia pronta per ${t.dest}!`);
    }
    return true;
  });
}

/** Tutto dentro o tutto fuori (per disfare la valigia al ritorno). */
export function unpackAll(tripId: string) {
  act((s) => {
    const t = trip(s, tripId);
    if (!t) return;
    t.items.forEach((i) => (i.packed = false));
    delete t.closedAt;
  });
}

export function addPackItem(tripId: string, x: Pick<PackItem, 'name' | 'emoji' | 'cat'> & { qty?: number }) {
  act((s) => {
    const t = trip(s, tripId);
    if (!t) return;
    t.items.push({ id: uid(), qty: 1, packed: false, ...x });
    delete t.closedAt;
  });
}

export function updatePackItem(tripId: string, itemId: string, p: Partial<PackItem>) {
  act((s) => {
    const it = trip(s, tripId)?.items.find((x) => x.id === itemId);
    if (it) Object.assign(it, p);
  });
}

export function deletePackItem(tripId: string, itemId: string) {
  act((s) => {
    const t = trip(s, tripId);
    if (!t) return;
    t.items = t.items.filter((x) => x.id !== itemId);
    if (isFull(t)) t.closedAt ??= today();
  });
}

export function toggleTripCheck(tripId: string, checkId: string) {
  act((s) => {
    const t = trip(s, tripId);
    const c = t?.checks.find((x) => x.id === checkId);
    if (!t || !c) return;
    c.done = !c.done;
    if (t.checks.length >= 3 && t.checks.every((x) => x.done) && bonusOnce(s, today(), `trip-checks-${t.id}`)) giveXp(s, 15, 'Casa pronta per partire');
  });
}

export function addTripCheck(tripId: string, text: string) {
  act((s) => {
    trip(s, tripId)?.checks.push({ id: uid(), text, done: false } as TripCheck);
  });
}

export function deleteTripCheck(tripId: string, checkId: string) {
  act((s) => {
    const t = trip(s, tripId);
    if (t) t.checks = t.checks.filter((x) => x.id !== checkId);
  });
}

/** Nuovo viaggio con la stessa lista (tutto da rimettere in valigia). */
export function reuseTrip(id: string): Trip | undefined {
  const t = state.trips.find((x) => x.id === id);
  if (!t) return undefined;
  return saveTrip({
    dest: t.dest,
    emoji: t.emoji,
    kinds: [...t.kinds],
    transport: t.transport,
    items: t.items.map((i) => ({ id: uid(), name: i.name, emoji: i.emoji, cat: i.cat, qty: i.qty, packed: false })),
    checks: t.checks.map((c) => ({ id: uid(), text: c.text, done: false })),
  });
}

/* ---------- scadenze in cucina ---------- */
export function saveFood(x: Partial<PantryItem> & Pick<PantryItem, 'name' | 'emoji' | 'place' | 'expires'>): PantryItem {
  let saved!: PantryItem;
  act((s) => {
    const i = x.id ? s.pantry.findIndex((y) => y.id === x.id) : -1;
    if (i >= 0) s.pantry[i] = saved = { ...s.pantry[i], ...x } as PantryItem;
    else {
      s.pantry.push((saved = { qty: 1, addedAt: today(), ...x, id: uid() } as PantryItem));
      giveXp(s, 3);
    }
  });
  return saved;
}

/** Usato (o bevuto): una confezione in meno. Prima della scadenza vale come "salvato dallo spreco". */
export function useFood(id: string) {
  act((s) => {
    const x = s.pantry.find((y) => y.id === id);
    if (!x) return;
    const food = (s.core.food ??= { used: 0, wasted: 0 });
    if (x.expires >= today()) {
      food.used++;
      giveXp(s, 5);
      if (food.used % 10 === 0) giveCapsule(s, 'silver', `${food.used} cibi salvati dallo spreco!`);
    }
    if (x.qty > 1) x.qty--;
    else s.pantry = s.pantry.filter((y) => y.id !== id);
  });
}

export function throwFood(id: string) {
  act((s) => {
    const x = s.pantry.find((y) => y.id === id);
    if (!x) return;
    (s.core.food ??= { used: 0, wasted: 0 }).wasted++;
    if (x.qty > 1) x.qty--;
    else s.pantry = s.pantry.filter((y) => y.id !== id);
  });
}

export function deleteFood(id: string) {
  act((s) => {
    s.pantry = s.pantry.filter((y) => y.id !== id);
  });
}

/* ---------- manutenzioni e scadenze ---------- */
export function saveMaint(m: Partial<Maint> & Pick<Maint, 'name' | 'emoji' | 'cat' | 'due' | 'remind'>): Maint {
  let saved!: Maint;
  act((s) => {
    const i = m.id ? s.maint.findIndex((x) => x.id === m.id) : -1;
    if (i >= 0) s.maint[i] = saved = { ...s.maint[i], ...m } as Maint;
    else s.maint.push((saved = { history: [], createdAt: today(), ...m, id: uid() } as Maint));
  });
  return saved;
}

export function deleteMaint(id: string) {
  act((s) => {
    s.maint = s.maint.filter((x) => x.id !== id);
  });
}

/** Fatta: va nello storico, la prossima scadenza si sposta da sola. Il costo (centesimi) diventa un'uscita. */
export function doneMaint(id: string, cost?: number) {
  act((s) => {
    const m = s.maint.find((x) => x.id === id);
    if (!m) return;
    const d = today();
    const early = d <= m.due;
    m.history.push({ date: d, cost });
    const next = nextDue(m, d);
    if (next) m.due = next;
    else m.done = true;
    if (cost && cost > 0) {
      s.money.push({ id: uid(), date: d, amount: cost, kind: 'out', category: MAINT_CATS.find((c) => c.id === m.cat)?.tx ?? 'altro', note: `${m.emoji} ${m.name}` });
      m.cost = cost;
    }
    giveXp(s, early ? 15 : 8, early ? 'In tempo!' : undefined);
    if (early) giveCapsule(s, 'bronze', `${m.name}: fatto in tempo`);
  });
}

/* ---------- lista dei desideri ---------- */
export function saveWish(w: Partial<Wish> & Pick<Wish, 'name' | 'emoji' | 'price'>): Wish {
  let saved!: Wish;
  act((s) => {
    const i = w.id ? s.wishes.findIndex((x) => x.id === w.id) : -1;
    if (i >= 0) s.wishes[i] = saved = { ...s.wishes[i], ...w } as Wish;
    else s.wishes.unshift((saved = { addedAt: today(), wait: 7, status: 'wait', ...w, id: uid() } as Wish));
  });
  return saved;
}

export function deleteWish(id: string) {
  act((s) => {
    s.wishes = s.wishes.filter((x) => x.id !== id);
  });
}

/** Comprato: diventa un'uscita. Se arrivava da un salvadanaio, i soldi escono da lì. Dopo l'attesa, un premio per la pazienza. */
export function buyWish(id: string) {
  act((s) => {
    const w = s.wishes.find((x) => x.id === id);
    if (!w) return;
    const d = today();
    const patient = wishReady(w, d);
    if (w.status === 'saving' && w.jarId) {
      const j = jarOf(s, w.jarId);
      if (j) {
        const take = Math.min(j.balance, w.price);
        j.log = [...j.log, { id: uid(), date: d, amount: -take }].slice(-200);
        j.balance -= take;
      }
    }
    s.money.push({ id: uid(), date: d, amount: w.price, kind: 'out', category: 'shopping', note: `${w.emoji} ${w.name}` });
    w.status = 'bought';
    w.decidedAt = d;
    if (patient) giveXp(s, 10, 'Hai aspettato prima di comprare');
  });
}

/** Ci rinuncio: il prezzo finisce nel salvadanaio scelto, con una capsula d'argento. */
export function skipWish(id: string, jarId: string = MAIN_JAR) {
  act((s) => {
    const w = s.wishes.find((x) => x.id === id);
    const j = jarOf(s, jarId);
    if (!w || !j) return;
    const d = today();
    j.log = [...j.log, { id: uid(), date: d, amount: w.price }].slice(-200);
    j.balance += w.price;
    j.since ??= d;
    w.status = 'skipped';
    w.jarId = jarId;
    w.decidedAt = d;
    giveXp(s, 20, 'Una spesa in meno');
    giveCapsule(s, 'silver', `Hai rinunciato a «${w.name}» e messo da parte i soldi`);
    if (j.goal && !j.goal.reached && j.balance >= j.goal.amount) {
      j.goal.reached = true;
      giveCapsule(s, 'gold', `Obiettivo «${j.goal.name}» raggiunto!`);
    }
  });
}

/** Risparmio per questo: nasce un salvadanaio con l'obiettivo del prezzo. */
export function saveForWish(id: string, jarId: string) {
  act((s) => {
    const w = s.wishes.find((x) => x.id === id);
    if (!w) return;
    w.status = 'saving';
    w.jarId = jarId;
  });
}

/** Passati i giorni di attesa? */
export const wishReady = (w: Pick<Wish, 'addedAt' | 'wait'>, d: ISODate = today()) => addDaysISO(w.addedAt, w.wait) <= d;

/* ---------- casetta di Pippo ---------- */
function house(s: State) {
  return (s.core.house ??= { owned: [], on: {}, shelf: [] });
}
/** Compra un arredo con la polvere di stelle. */
export function buyDecor(id: string): boolean {
  return act((s) => {
    const d = DECOR_BY_ID.get(id);
    const h = house(s);
    if (!d || d.unlock.kind !== 'dust' || h.owned.includes(id) || s.core.dust < d.unlock.n) return false;
    s.core.dust -= d.unlock.n;
    h.owned.push(id);
    giveXp(s, 5);
    return true;
  });
}
export function placeDecor(slot: string, id: string) {
  act((s) => {
    house(s).on[slot] = id;
  });
}
/** Mette un collezionabile (o niente) su un posto della mensola. */
export function placeOnShelf(i: number, itemId: string | null) {
  act((s) => {
    const sh = house(s).shelf;
    while (sh.length <= i) sh.push(null);
    sh[i] = itemId;
  });
}

/* ---------- scambi di doppioni ---------- */
/** Riassunto della mia collezione da mandare all'altro telefono. */
export function collSummary(s: State): CollSummary {
  const ids = Object.keys(s.core.owned).filter((k) => s.core.owned[k].count > 0);
  return { have: ids, extra: ids.filter((k) => s.core.owned[k].count >= 2), at: Date.now() };
}
const spare = (s: State, id: string) => (s.core.owned[id]?.count ?? 0) >= 2;
function takeItem(s: State, id: string) {
  const o = s.core.owned[id];
  if (!o) return;
  o.count -= 1;
  o.shiny = Math.min(o.shiny, o.count);
}
function giveItem(s: State, id: string) {
  if (!ITEM_BY_ID.has(id)) return;
  const o = (s.core.owned[id] ??= { count: 0, shiny: 0, first: today() });
  o.count += 1;
}
function tradeReward(s: State) {
  s.core.tradesDone = (s.core.tradesDone ?? 0) + 1;
  giveXp(s, 15, 'Scambio fatto');
  if (bonusOnce(s, today(), 'trade')) giveCapsule(s, 'bronze', 'Primo scambio di oggi');
}

/** Propone uno scambio (o un regalo, se `want` è vuoto). I miei doppioni restano da parte finché l'altra persona risponde. */
export function proposeTrade(give: string[], want: string[]): boolean {
  return act((s) => {
    const c = s.couple;
    if (!c.partner || (!give.length && !want.length) || !give.every((id) => spare(s, id))) return false;
    const t: Trade = { id: uid(), from: c.me, to: c.partner, give, want, status: 'open', at: Date.now() };
    for (const id of give) takeItem(s, id);
    c.trades = [t, ...(c.trades ?? [])];
    (c.tradeDone ??= {})[t.id] = 'out';
    return true;
  });
}

/** Risponde a una proposta ricevuta. Per accettare servono i doppioni richiesti. */
export function answerTrade(id: string, yes: boolean): 'ok' | 'missing' | 'gone' {
  return act((s) => {
    const c = s.couple;
    const t = c.trades?.find((x) => x.id === id);
    if (!t || t.to !== c.me || t.status !== 'open') return 'gone';
    if (yes && !t.want.every((w) => spare(s, w))) return 'missing';
    t.status = yes ? 'accepted' : 'declined';
    t.at = Date.now();
    (c.tradeDone ??= {})[t.id] = 'done';
    if (yes) {
      for (const w of t.want) takeItem(s, w);
      for (const g of t.give) giveItem(s, g);
      tradeReward(s);
    }
    return 'ok';
  });
}

/** Ritira una mia proposta ancora aperta: i doppioni tornano nella collezione. */
export function cancelTrade(id: string) {
  act((s) => {
    const t = s.couple.trades?.find((x) => x.id === id);
    if (!t || t.from !== s.couple.me || t.status !== 'open') return;
    t.status = 'cancelled';
    t.at = Date.now();
    settleTrades(s);
  });
}

/** Chiude le mie proposte a cui è arrivata una risposta. */
export function settleTrades(s: State) {
  const c = s.couple;
  const done = (c.tradeDone ??= {});
  for (const t of c.trades ?? []) {
    if (t.from !== c.me || t.status === 'open' || done[t.id] !== 'out') continue;
    done[t.id] = 'done';
    if (t.status === 'accepted') {
      for (const w of t.want) giveItem(s, w);
      tradeReward(s);
      emit({ type: 'toast', text: t.want.length ? 'Scambio accettato! I nuovi pezzi sono nella collezione' : 'Il tuo regalo è stato accettato 🎁', emoji: '🔄' });
    } else {
      for (const g of t.give) giveItem(s, g);
      if (t.status === 'declined') emit({ type: 'toast', text: 'Scambio rifiutato: i tuoi doppioni sono tornati nella collezione', emoji: '🔄' });
    }
  }
}

/* ---------- Pippo da accudire ---------- */
/** Porta i bisogni ad adesso e azzera i contatori del giorno. */
function pet(s: State) {
  const p = (s.core.pet ??= newPet());
  const now = Date.now();
  Object.assign(p, petNow(p, now));
  p.at = now;
  if (p.today.d !== today()) p.today = { d: today(), feed: 0, play: 0, bath: 0, cuddle: 0 };
  return p;
}
function addBond(s: State, kind: keyof typeof BOND_CAP, n: number) {
  const p = s.core.pet!;
  const k = kind as 'feed' | 'play' | 'bath' | 'cuddle';
  const take = Math.max(0, Math.min(n, BOND_CAP[k] - p.today[k]));
  if (!take) return;
  const before = bondLevel(p.bond);
  p.today[k] += take;
  p.bond += take;
  const after = bondLevel(p.bond);
  for (let lv = before + 1; lv <= after; lv++) {
    s.core.dust += 15;
    giveCapsule(s, lv % 5 === 0 ? 'gold' : 'bronze', `Amicizia con Pippo: livello ${lv}`);
  }
}
const clamp = (n: number) => Math.max(0, Math.min(100, n));

export function feedPet(foodId: string): boolean {
  return act((s) => {
    const f = FOODS.find((x) => x.id === foodId);
    const p = pet(s);
    if (!f || p.seeds < f.cost || p.food >= 98) return false;
    p.seeds -= f.cost;
    p.food = clamp(p.food + f.food);
    if (f.fun) p.fun = clamp(p.fun + f.fun);
    p.fed = (p.fed ?? 0) + 1;
    addBond(s, 'feed', 2);
    return true;
  });
}
/** Fine di una partita a palla: `caught` palline prese. */
export function playPet(caught: number) {
  act((s) => {
    const p = pet(s);
    p.fun = clamp(p.fun + caught * 7);
    p.food = clamp(p.food - 3);
    addBond(s, 'play', caught);
  });
}
export function bathPet() {
  act((s) => {
    const p = pet(s);
    p.clean = 100;
    p.fun = clamp(p.fun + 5);
    addBond(s, 'bath', 4);
  });
}
export function cuddlePet() {
  act((s) => {
    const p = pet(s);
    p.fun = clamp(p.fun + 2);
    addBond(s, 'cuddle', 1);
  });
}
/** Regalo del giorno quando Pippo sta bene. */
export function claimPetGift(): { dust: number; capsule: boolean } | null {
  return act((s) => {
    const p = pet(s);
    if (p.gift === today() || !giftReady(p)) return null;
    p.gift = today();
    const capsule = Math.random() < 0.35;
    const dust = 10 + Math.floor(Math.random() * 16);
    s.core.dust += dust;
    p.seeds += 3;
    if (capsule) giveCapsule(s, 'bronze', 'Regalo di Pippo');
    return { dust, capsule };
  });
}

/* ---------- parole di Pippo, Pippo Run, gratta e vinci ---------- */
/** Pippo impara una parola. Restituisce false se la sa già o non ha più posto. */
export function teachWord(word: string): boolean {
  return act((s) => {
    const w = cleanWord(word);
    const p = pet(s);
    const list = (p.words ??= []);
    if (!w || list.some((x) => x.toLowerCase() === w.toLowerCase()) || list.length >= wordCap(p)) return false;
    list.push(w);
    giveXp(s, 5);
    addBond(s, 'cuddle', 2);
    return true;
  });
}
export function forgetWord(word: string) {
  act((s) => {
    const p = pet(s);
    p.words = (p.words ?? []).filter((x) => x !== word);
  });
}
/** Fine di una partita a Pippo Run: punti esperienza, semi (con un tetto al giorno) e record. */
export function finishRun(score: number, seeds: number): { record: boolean; seeds: number; xp: number } {
  return act((s) => {
    const t = today();
    const run = (s.core.run ??= { best: 0, games: 0 });
    const kept = runSeedsKept(run, t, seeds);
    if (run.d !== t) { run.d = t; run.seeds = 0; }
    run.seeds = (run.seeds ?? 0) + kept;
    run.games++;
    pet(s).seeds += kept;
    const xp = runXp(score);
    if (xp) giveXp(s, xp);
    const record = score > run.best && run.best > 0;
    if (score > run.best) run.best = score;
    if (record) s.core.dust += 10;
    return { record, seeds: kept, xp };
  });
}
/** Il gratta e vinci di oggi (il premio si estrae una volta sola al giorno). */
export function scratchToday() {
  return act((s) => {
    const t = today();
    if (s.core.scratch?.d !== t) s.core.scratch = { d: t, prize: drawPrize(), done: false };
    return s.core.scratch;
  });
}
/** Riscuote il premio del gratta e vinci di oggi. */
export function claimScratch(): ScratchPrize | null {
  return act((s) => {
    const sc = s.core.scratch;
    const t = today();
    if (!sc || sc.d !== t || sc.done || !scratchUnlocked(s, t)) return null;
    sc.done = true;
    s.core.scratched = (s.core.scratched ?? 0) + 1;
    const pz = sc.prize;
    if (pz.kind === 'dust') s.core.dust += pz.n;
    else if (pz.kind === 'seeds') pet(s).seeds += pz.n;
    else giveCapsule(s, pz.c, 'Gratta e vinci');
    return pz;
  });
}
