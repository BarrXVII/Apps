// Cosa dice Pippo: curiosità, attualità, cose da fare, limiti di spesa, acqua e obiettivi.
import { fromISO, MONTHS, today } from './dates';
import { expiringSoon, expiryLabel } from './pantry';
import { dueLabel, maintDue } from './maint';
import { countdown, packedCount, tripsSoon } from './trips';
import { FACT_CATS, FACTS } from './facts';
import type { FeedItem } from './feed';
import { fmtMoney, LIMIT_NAME, limitStatus, pctWith } from './money';
import { isDoneOn, tasksForDay } from './tasks';
import { isDone, isPlanned, nextMilestone, streakOf } from './habits';
import { inDaysLabel, subsDue } from './subs';
import { balanceOf, partnerName } from './couple';
import type { State } from './types';
import { isAsleep, NEEDS, petNeed, petNow } from './pet';
import { parrot } from './fun';

export type PippoKind = 'hello' | 'fact' | 'trend' | 'news' | 'onthisday' | 'tasks' | 'cheer' | 'limit' | 'water' | 'goal' | 'savings' | 'habit' | 'sub' | 'together' | 'food' | 'maint' | 'trip' | 'pet' | 'word';

export interface PippoMsg {
  id: string;
  kind: PippoKind;
  label: string;
  text: string;
  /** Pulsante per andare dove serve. */
  action?: { label: string; tab?: 'tasks' | 'money' | 'today'; view?: string; game?: 'water' | 'steps' | 'fruit' | 'balloon' | 'piggy' | 'pantry' | 'maint' | 'suitcase' | 'house'; arg?: string };
  link?: string;
  mood: 'happy' | 'worried' | 'curious';
}

const pick = <T,>(a: T[], r = Math.random) => a[Math.floor(r() * a.length)];
const quote = (s: string) => `«${s}»`;

export const HELLO: PippoMsg = {
  id: 'hello',
  kind: 'hello',
  label: '🦜 Piacere!',
  text: 'Ciao! Sono Pippo, la calopsite di Spunta. Ogni tanto ti racconto una curiosità sul mondo e ti ricordo le cose da fare e i limiti di spesa. Toccami quando vuoi!',
  mood: 'happy',
};

function curiosity(feed: FeedItem[], seen: Set<string>, r: () => number): PippoMsg {
  const fresh = feed.filter((x) => !seen.has(x.id));
  if (fresh.length && r() < 0.6) {
    const x = pick(fresh, r);
    if (x.kind === 'trend')
      return { id: x.id, kind: 'trend', label: '📈 Di cosa si parla · Wikipedia', text: `In questi giorni in tanti leggono di ${quote(x.title!)}. ${x.text}`, link: x.url, mood: 'curious' };
    if (x.kind === 'news') return { id: x.id, kind: 'news', label: '🗞️ Notizie · Wikipedia', text: x.text, mood: 'curious' };
    const d = fromISO(today());
    return { id: x.id, kind: 'onthisday', label: '📅 Accadde oggi', text: `Il ${d.getDate()} ${MONTHS[d.getMonth()].toLowerCase()} del ${x.title}: ${x.text}`, mood: 'curious' };
  }
  let pool = FACTS.filter((f) => !seen.has(f.id));
  if (!pool.length) pool = FACTS;
  const f = pick(pool, r);
  const c = FACT_CATS[f.cat];
  const pre = f.cat === 'calopsiti' ? '' : pick(['Lo sapevi? ', 'Senti questa: ', 'Curiosità! ', ''], r);
  return { id: f.id, kind: 'fact', label: `${c.emoji} ${c.label}`, text: pre + f.text, mood: 'curious' };
}

/** Sceglie il prossimo messaggio. `only` forza le curiosità (pulsante "Un'altra"). */
export function compose(s: State, feed: FeedItem[], seen: Set<string>, last?: PippoKind, only?: 'curiosity', r: () => number = Math.random, now = new Date()): PippoMsg {
  const t = today();
  const hour = now.getHours();
  const opts: { w: number; make: () => PippoMsg; kind: PippoKind }[] = [];
  const add = (kind: PippoKind, w: number, make: () => PippoMsg) => {
    if (w > 0 && (kind !== last || kind === 'fact')) opts.push({ kind, w, make });
  };

  add('fact', 4, () => curiosity(feed, seen, r));

  if (!only) {
    // Cose da fare
    const list = tasksForDay(s.tasks, t);
    const left = list.filter((x) => !isDoneOn(x, t));
    if (left.length && hour >= 8) {
      add('tasks', hour >= 18 ? 4 : 3, () => {
        const names = left.slice(0, 2).map((x) => quote(x.title));
        const text = left.length === 1
          ? pick([`Ti manca ancora una cosa per oggi: ${names[0]}. Ce la fai! 💪`, `Psst… ${names[0]} ti aspetta ancora. Dopo ti meriti una capsula!`], r)
          : `Oggi ti mancano ancora ${left.length} cose: ${names.join(' e ')}${left.length > 2 ? ' e altre' : ''}. Una alla volta!`;
        return { id: `tasks-${t}-${left.length}`, kind: 'tasks', label: '✅ Cose da fare', text, action: { label: 'Vai alle cose da fare', tab: 'tasks' }, mood: 'worried' };
      });
    } else if (list.length >= 2) {
      add('cheer', 1, () => ({ id: `cheer-${t}`, kind: 'cheer', label: '🎉 Grande!', text: pick(['Hai fatto tutto quello che avevi in programma oggi. Fiuuu-fiu, sei un mito!', 'Lista di oggi completata! Io festeggio con un balletto sul trespolo.'], r), mood: 'happy' }));
    }

    // Limiti di spesa
    for (const x of limitStatus(s.money, s.core.settings.limits, t)) {
      const n = LIMIT_NAME[x.period];
      const base = { kind: 'limit' as const, label: `💶 Limite ${n.adj}`, action: { label: 'Vai ai soldi', tab: 'money' as const } };
      if (x.pct >= 100)
        add('limit', 5, () => ({ ...base, id: `limit-${x.period}-over`, text: `Ahia! Hai superato il limite ${n.adj} di ${fmtMoney(-x.left)}. Fino a ${n.end} proviamo a spendere solo il necessario?`, mood: 'worried' }));
      else if (x.pct >= 70)
        add('limit', 3, () => ({ ...base, id: `limit-${x.period}-warn`, text: `Occhio al portafoglio: hai già speso ${pctWith(x.pct)} del limite ${n.adj}. Restano ${fmtMoney(x.left)}${x.daysLeft > 1 ? `, circa ${fmtMoney(x.perDay)} al giorno` : ''}.`, mood: 'worried' }));
      else
        add('limit', 1, () => ({ ...base, id: `limit-${x.period}-ok`, text: `Il limite ${n.adj} va alla grande: ${fmtMoney(x.spent)} su ${fmtMoney(x.limit)}. Restano ${fmtMoney(x.left)}. Continua così!`, mood: 'happy' }));
    }

    // Salvadanaio
    const sv = s.core.savings;
    if (sv.goal && sv.balance < sv.goal.amount) {
      const pct = Math.round((sv.balance / sv.goal.amount) * 100);
      add('savings', 1, () => ({ id: `savings-${t}`, kind: 'savings', label: '🐷 Salvadanaio', text: `Per ${quote(sv.goal!.name)} hai messo da parte ${fmtMoney(sv.balance)}: sei ${pctWith(pct, 'a')}. Mancano ${fmtMoney(sv.goal!.amount - sv.balance)}. Ogni monetina conta!`, action: { label: 'Apri il salvadanaio', game: 'piggy' }, mood: 'happy' }));
    }

    // Cibi che scadono
    // Pippo da accudire
    const need = s.core.pet && !isAsleep(now) ? petNeed(petNow(s.core.pet, now.getTime())) : null;
    if (need) {
      const n = NEEDS.find((x) => x.id === need)!;
      const lines = {
        food: ['Ho un buco nello stomaco… mi dai qualche seme? 🌾', 'Cip… ho fame! Mi porti una mela?', 'Il mio pancino brontola. Pappa?'],
        fun: ['Giochiamo a palla? Mi annoio tantissimo!', 'Uffa, nessuno gioca con me… 🎾', 'Lanciami la pallina, dai!'],
        clean: ['Ho le piume tutte arruffate… un bagnetto?', 'Mi sento un po’ sporchino. Mi lavi?', 'Splash splash? Mi serve proprio un bagnetto!'],
      }[need];
      add('pet', 5, () => ({ id: `pet-${need}-${t}-${hour}`, kind: 'pet', label: `${n.emoji} ${n.low}`, text: pick(lines, r), action: { label: 'Vai da Pippo', game: 'house' }, mood: 'worried' }));
    }

    // Le parole che gli hai insegnato: ogni tanto le ripete.
    const words = s.core.pet?.words ?? [];
    if (words.length)
      add('word', 2, () => ({ id: `word-${t}-${hour}`, kind: 'word', label: '🗣️ Pippo ha imparato', text: parrot(pick(words, r), r), action: { label: 'Insegnagli altro', game: 'house' }, mood: 'happy' }));

    const food = expiringSoon(s.pantry, t, 1);
    if (food.length)
      add('food', 4, () => {
        const f = food[0];
        const more = food.length > 1 ? ` (e altre ${food.length - 1} cose)` : '';
        return { id: `food-${f.id}-${t}`, kind: 'food', label: '🥫 In cucina', text: `${f.emoji} ${quote(f.name)}: ${expiryLabel(f).toLowerCase()}${more}. Mangialo presto, o buttalo se è andato!`, action: { label: 'Apri le scadenze', game: 'pantry' }, mood: 'worried' };
      });

    // Manutenzioni e documenti
    const mt = maintDue(s.maint, t);
    if (mt.length)
      add('maint', 3, () => ({ id: `maint-${mt[0].id}-${t}`, kind: 'maint', label: '🔧 Scadenze', text: `${mt[0].emoji} ${quote(mt[0].name)}: ${dueLabel(mt[0]).toLowerCase()}. Meglio non dimenticarlo!`, action: { label: 'Apri le scadenze', game: 'maint' }, mood: 'worried' }));

    // Viaggio in arrivo con la valigia ancora aperta
    const trip = tripsSoon(s.trips, t, 3)[0];
    if (trip)
      add('trip', 3, () => ({ id: `trip-${trip.id}-${t}`, kind: 'trip', label: '🧳 Valigia', text: `${trip.emoji} ${trip.dest}: ${countdown(trip, t).toLowerCase()} e in valigia ci sono ${packedCount(trip)} cose su ${trip.items.length}. Finiamo di prepararla?`, action: { label: 'Apri la valigia', game: 'suitcase' }, mood: 'curious' }));

    // Acqua: quanta ne servirebbe a quest'ora (dalle 8 alle 21).
    const st = s.core.settings;
    const water = s.days[t]?.water ?? 0;
    const expected = st.waterGoal * Math.min(1, Math.max(0, (hour - 8) / 13));
    if (water < st.waterGoal && water + st.glassMl <= expected)
      add('water', 2, () => ({ id: `water-${t}`, kind: 'water', label: '💧 Acqua', text: `Glu glu! Oggi sei a ${(water / 1000).toLocaleString('it-IT')} L su ${(st.waterGoal / 1000).toLocaleString('it-IT')} L. Un bicchiere d'acqua?`, action: { label: 'Bevo!', game: 'water' }, mood: 'worried' }));

    // Obiettivi del giorno (dal pomeriggio)
    const behind = s.core.goals.filter((g) => g.on && (s.days[t]?.goals?.[g.id] ?? 0) < g.target);
    if (behind.length && hour >= 15)
      add('goal', 1, () => {
        const g = pick(behind, r);
        const v = s.days[t]?.goals?.[g.id] ?? 0;
        const game = g.id === 'steps' ? 'steps' : g.id === 'fruit' ? 'fruit' : 'balloon';
        return { id: `goal-${g.id}-${t}`, kind: 'goal', label: `${g.emoji} ${g.name}`, text: `Come va con ${g.name.toLowerCase()}? Sei a ${v.toLocaleString('it-IT')} su ${g.target.toLocaleString('it-IT')} ${g.unit}.`, action: { label: 'Segna', game, arg: g.id }, mood: 'curious' };
      });
  }

  if (!only) {
    // Abitudini ancora da spuntare (dal pomeriggio), con la serie in gioco.
    const open = s.habits.filter((h) => !h.archived && isPlanned(h, t) && !isDone(h, t));
    if (open.length && hour >= 14)
      add('habit', hour >= 19 ? 4 : 2, () => {
        const h = [...open].sort((a, b) => streakOf(b, t).count - streakOf(a, t).count)[0];
        const n = streakOf(h, t).count;
        const nx = nextMilestone(n);
        const text = n >= 2
          ? `${h.emoji} ${quote(h.name)}: sei a ${n} giorni di fila! Non spezzare la serie proprio oggi${nx && nx.days - n <= 3 ? `: mancano solo ${nx.days - n} giorni al prossimo premio` : ''}. 🔥`
          : `Oggi c’è ancora ${h.emoji} ${quote(h.name)}. Inizia una bella serie: a 3 giorni di fila c’è una capsula!`;
        return { id: `habit-${h.id}-${t}`, kind: 'habit', label: '🔥 Abitudini', text, action: { label: 'Vai alle abitudini', tab: 'tasks', view: 'habits' }, mood: n >= 2 ? 'worried' : 'curious' };
      });
    // Abbonamenti in scadenza.
    const due = subsDue(s, t);
    if (due.length)
      add('sub', 3, () => {
        const { sub, inDays } = due[0];
        return { id: `sub-${sub.id}-${sub.next}`, kind: 'sub', label: '📺 Abbonamenti', text: `${sub.emoji} ${sub.name} si rinnova ${inDaysLabel(inDays)}: ${fmtMoney(sub.amount)}. Lo usi ancora? Se no, è il momento di disdirlo!`, action: { label: 'Vai ai soldi', tab: 'money' }, mood: 'curious' };
      });
    // Conti in sospeso con l'altra persona.
    const b = balanceOf(s.couple);
    if (Math.abs(b) >= 500)
      add('together', 1, () => ({
        id: `together-${t}-${b}`,
        kind: 'together',
        label: '👫 Insieme',
        text: b > 0 ? `${partnerName(s.couple)} ti deve ancora ${fmtMoney(b)}. Lo dico piano piano… 🤫` : `Devi ancora ${fmtMoney(-b)} a ${partnerName(s.couple)}. Pareggiamo i conti?`,
        action: { label: 'Vai ai soldi', tab: 'money' },
        mood: 'curious',
      }));
  }

  const total = opts.reduce((n, o) => n + o.w, 0);
  let x = r() * total;
  for (const o of opts) if ((x -= o.w) < 0) return o.make();
  return opts[0].make();
}
