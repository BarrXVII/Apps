// "Oggi in 10 secondi": il riassunto della giornata che compare alla prima apertura del giorno.
import { fromISO, MONTHS, type ISODate } from './dates';
import { isDoneOn, tasksForDay } from './tasks';
import { isDone, isPlanned } from './habits';
import { expiringSoon } from './pantry';
import { maintDue } from './maint';
import { inDaysLabel, subsDue } from './subs';
import { countdown, tripsSoon } from './trips';
import { fmtMoney, LIMIT_NAME, limitStatus } from './money';
import { isAsleep, NEEDS, petNeed, petNow } from './pet';
import { scratchUnlocked } from './fun';
import type { State } from './types';

export interface BriefLine {
  id: string;
  emoji: string;
  text: string;
  /** Dove porta toccandola. */
  go?: { tab?: 'tasks' | 'money'; view?: string; game?: 'pantry' | 'maint' | 'suitcase' | 'house' | 'scratch' };
  warn?: boolean;
}

const DAYS = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const list = (a: string[]) => (a.length <= 1 ? a.join('') : `${a.slice(0, -1).join(', ')} e ${a[a.length - 1]}`);

export function greeting(name: string, d: ISODate, hour: number) {
  const hi = hour < 5 ? 'Buonanotte' : hour < 13 ? 'Buongiorno' : hour < 18 ? 'Buon pomeriggio' : 'Buonasera';
  const x = fromISO(d);
  return { hi: name ? `${hi}, ${name}!` : `${hi}!`, date: `${DAYS[x.getDay()]} ${x.getDate()} ${MONTHS[x.getMonth()].toLowerCase()}` };
}

export function briefLines(s: State, t: ISODate, now = new Date()): BriefLine[] {
  const out: BriefLine[] = [];
  const todo = tasksForDay(s.tasks, t).filter((x) => !isDoneOn(x, t));
  const late = todo.filter((x) => x.due && x.due < t).length;
  if (todo.length) {
    const names = todo.slice(0, 3).map((x) => `«${x.title}»`);
    out.push({ id: 'tasks', emoji: '✅', text: `${todo.length === 1 ? '1 cosa da fare' : `${todo.length} cose da fare`}: ${list(names)}${todo.length > 3 ? ' e altre' : ''}${late ? ` (${late} in ritardo)` : ''}.`, go: { tab: 'tasks' }, warn: late > 0 });
  } else out.push({ id: 'tasks', emoji: '🌴', text: 'Niente in programma oggi: giornata libera!' });

  const habits = s.habits.filter((h) => !h.archived && isPlanned(h, t) && !isDone(h, t));
  if (habits.length) out.push({ id: 'habits', emoji: '🔥', text: `Abitudini di oggi: ${list(habits.slice(0, 3).map((h) => `${h.emoji} ${h.name}`))}${habits.length > 3 ? ' e altre' : ''}.`, go: { tab: 'tasks', view: 'habits' } });

  const food = expiringSoon(s.pantry, t, 1);
  if (food.length) out.push({ id: 'food', emoji: '🥫', text: `In cucina scade presto: ${list(food.slice(0, 3).map((f) => `${f.emoji} ${f.name}`))}${food.length > 3 ? ' e altro' : ''}.`, go: { game: 'pantry' }, warn: true });

  const mt = maintDue(s.maint, t);
  if (mt.length) out.push({ id: 'maint', emoji: '🔧', text: `Scadenze vicine: ${list(mt.slice(0, 2).map((m) => `${m.emoji} ${m.name}`))}.`, go: { game: 'maint' }, warn: true });

  const subs = subsDue(s, t);
  if (subs.length) out.push({ id: 'subs', emoji: '📺', text: `${subs[0].sub.emoji} ${subs[0].sub.name} si rinnova ${inDaysLabel(subs[0].inDays)} (${fmtMoney(subs[0].sub.amount)})${subs.length > 1 ? ` e altri ${subs.length - 1}` : ''}.`, go: { tab: 'money' } });

  const trip = tripsSoon(s.trips, t, 7)[0];
  if (trip) out.push({ id: 'trip', emoji: '🧳', text: `${trip.emoji} ${trip.dest}: ${countdown(trip, t).toLowerCase()}.`, go: { game: 'suitcase' } });

  const lim = limitStatus(s.money, s.core.settings.limits, t)[0];
  if (lim) out.push({ id: 'limit', emoji: '💶', text: lim.pct >= 100 ? `Limite ${LIMIT_NAME[lim.period].adj} superato di ${fmtMoney(-lim.left)}: oggi spendiamo poco?` : `Limite ${LIMIT_NAME[lim.period].adj}: restano ${fmtMoney(lim.left)}${lim.daysLeft > 1 ? `, circa ${fmtMoney(lim.perDay)} al giorno` : ''}.`, go: { tab: 'money' }, warn: lim.pct >= 70 });

  const goals = [`💧 ${(s.core.settings.waterGoal / 1000).toLocaleString('it-IT')} L d’acqua`, ...s.core.goals.filter((g) => g.on).slice(0, 2).map((g) => `${g.emoji} ${g.target.toLocaleString('it-IT')} ${g.unit}`)];
  out.push({ id: 'goals', emoji: '🎯', text: `Obiettivi: ${list(goals)}.` });

  const need = s.core.pet && !isAsleep(now) ? petNeed(petNow(s.core.pet, now.getTime())) : null;
  if (need) out.push({ id: 'pet', emoji: '🦜', text: `Pippo dice: «${NEEDS.find((n) => n.id === need)!.low}»`, go: { game: 'house' } });

  const sc = s.core.scratch;
  if (!(sc?.d === t && sc.done)) out.push({ id: 'scratch', emoji: '🎟️', text: scratchUnlocked(s, t) ? 'Il gratta e vinci di oggi è pronto!' : 'Fai una cosa da fare e sblocchi il gratta e vinci di oggi.', go: { game: 'scratch' } });
  return out;
}
