// Il motore: un mese = scegli le azioni → eventi → conti di fine mese → report.
// Tutte le funzioni ricevono uno stato e ne restituiscono uno nuovo (lo stato vecchio non cambia).
import {
  ACTIONS_PER_MONTH,
  FOUNDERS,
  HIRE_COST,
  INVESTORS,
  MAX_HIRES_PER_MONTH,
  MAX_MONTHS,
  NEWS,
  ROUND_MIN,
  ROUND_NAMES,
  SECTORS,
  GOAL,
  HQ,
} from './data';
import {
  addStat,
  between,
  chance,
  clamp,
  fundamentals,
  hqIndex,
  metrics,
  monthlyCosts,
  mrr,
  pick,
  rand,
  removeOne,
  runway,
  teamSize,
  valuation,
} from './core';
import { EVENT_MAP, EVENTS, choiceLabel, eventText } from './events';
import type { ActionId, FounderId, GameState, Role, SectorId } from './types';

const clone = (s: GameState): GameState => JSON.parse(JSON.stringify(s));

export function newGame(name: string, sector: SectorId, founder: FounderId, seed = Date.now()): GameState {
  const s: GameState = {
    v: 1,
    rng: seed | 0,
    name: name.trim() || 'Startup senza nome',
    sector,
    founder,
    month: 1,
    stage: 'plan',
    cash: 250_000,
    users: 150,
    quality: 22,
    safety: 35,
    reputation: founder === 'idealista' ? 62 : 50,
    morale: 75,
    hype: 15,
    green: 10,
    team: { ricerca: 1, ingegneria: 1, crescita: 0, sicurezza: 0 },
    hiredThisMonth: 0,
    equity: 0.9,
    round: 0,
    lastRoundMonth: -99,
    anchor: 0,
    totalRaised: 0,
    priceMod: 1,
    plan: [],
    pending: [],
    current: null,
    offer: null,
    economicsDone: false,
    monthStart: null as never,
    result: null,
    report: null,
    notes: [],
    flags: {},
    seen: [],
    queue: [{ id: 'benvenuto', month: 1 }],
    history: [],
    ending: null,
  };
  s.monthStart = metrics(s);
  s.history.push(point(s));
  return s;
}

const point = (s: GameState) => ({ month: s.month, cash: Math.round(s.cash), users: Math.round(s.users), mrr: mrr(s), valuation: valuation(s) });

/* ---------------- Pianificazione ---------------- */

export function togglePlan(prev: GameState, a: ActionId): GameState {
  const s = clone(prev);
  if (s.plan.includes(a)) s.plan = s.plan.filter((x) => x !== a);
  else if (s.plan.length < ACTIONS_PER_MONTH) s.plan.push(a);
  return s;
}

export function canHire(s: GameState) {
  return s.hiredThisMonth < MAX_HIRES_PER_MONTH && s.cash >= HIRE_COST;
}

export function hire(prev: GameState, role: Role): GameState {
  if (!canHire(prev)) return prev;
  const s = clone(prev);
  s.team[role]++;
  s.hiredThisMonth++;
  s.cash -= HIRE_COST;
  return s;
}

export function fire(prev: GameState, role: Role): GameState {
  if (prev.team[role] <= 0 || teamSize(prev) <= 1) return prev;
  const s = clone(prev);
  s.team[role]--;
  addStat(s, 'morale', -6);
  return s;
}

export function trainCost(s: GameState) {
  let c = 20_000 + s.quality * s.quality * 25;
  if (s.flags.gpuDeal && s.flags.gpuDeal >= s.month) c *= 0.7;
  if (s.flags.gpuExpensive && s.flags.gpuExpensive >= s.month) c *= 1.6;
  return Math.round(c);
}

export function actionCost(s: GameState, a: ActionId): number {
  switch (a) {
    case 'addestra':
      return trainCost(s);
    case 'prodotto':
      return 8_000;
    case 'marketing':
      return 25_000;
    case 'sicurezza':
      return 10_000;
    case 'pausa':
      return 1_500 * teamSize(s);
    case 'verde':
      return 40_000;
    case 'investitori':
      return 0;
  }
}

/** Se ora un investitore farebbe un'offerta, e perché no. */
export function fundraiseStatus(s: GameState): { ok: boolean; why: string } {
  if (s.month - s.lastRoundMonth < 4) return { ok: false, why: 'Hai appena chiuso un round: aspetta qualche mese.' };
  const need = ROUND_MIN[Math.min(s.round, ROUND_MIN.length - 1)];
  if (fundamentals(s) < need) return { ok: false, why: `Per il ${ROUND_NAMES[s.round] ?? 'round'} gli investitori vogliono una valutazione di almeno ${fmtShort(need)}.` };
  return { ok: true, why: `Pronto per il ${ROUND_NAMES[s.round] ?? 'prossimo round'}.` };
}

const fmtShort = (n: number) => (n >= 1e6 ? `${Math.round(n / 1e6)} mln €` : `${Math.round(n / 1000)}k €`);

function applyAction(s: GameState, a: ActionId) {
  s.cash -= actionCost(s, a);
  const ricercatrice = s.founder === 'ricercatrice' ? 1.3 : 1;
  const venditore = s.founder === 'venditore' ? 1.3 : 1;
  switch (a) {
    case 'addestra':
      addStat(s, 'quality', (6 + 2 * s.team.ricerca) * (1 - s.quality / 112) * ricercatrice);
      if (s.green < 30) addStat(s, 'reputation', -1);
      break;
    case 'prodotto':
      addStat(s, 'quality', (2 + s.team.ingegneria) * (1 - s.quality / 112));
      addStat(s, 'hype', 5);
      s.users += Math.round(SECTORS[s.sector].baseGrowth * 0.35 * (0.5 + s.quality / 100));
      break;
    case 'marketing':
      addStat(s, 'hype', 16 * venditore);
      break;
    case 'sicurezza':
      addStat(s, 'safety', (9 + 3 * s.team.sicurezza) * (1 - s.safety / 115));
      break;
    case 'pausa':
      addStat(s, 'morale', 18);
      addStat(s, 'hype', -2);
      break;
    case 'verde':
      addStat(s, 'green', 22);
      addStat(s, 'reputation', 4);
      break;
    case 'investitori': {
      const st = fundraiseStatus(s);
      if (!st.ok) {
        s.notes.push(`💼 Nessuna offerta. ${st.why}`);
        break;
      }
      const pre = fundamentals(s) * between(s, 0.9, 1.2) * (s.founder === 'venditore' ? 1.15 : 1);
      const dil = between(s, 0.14, 0.22);
      s.offer = { round: s.round, preMoney: Math.round(pre), amount: Math.round((pre * dil) / (1 - dil)), investor: pick(s, INVESTORS) };
      break;
    }
  }
}

/* ---------------- Eventi del mese ---------------- */

function eligible(s: GameState, pool: 'random' | 'incident') {
  return EVENTS.filter(
    (e) => e.pool === pool && (e.repeat || !s.seen.includes(e.id)) && (!e.when || e.when(s)) && s.queue.every((q) => q.id !== e.id)
  );
}

function weighted<T extends { weight?: number }>(s: GameState, list: T[]): T | null {
  if (!list.length) return null;
  const total = list.reduce((a, e) => a + (e.weight ?? 1), 0);
  let r = rand(s) * total;
  for (const e of list) {
    r -= e.weight ?? 1;
    if (r <= 0) return e;
  }
  return list[list.length - 1];
}

function pickEvents(s: GameState): string[] {
  const out: string[] = [];
  if (s.offer) out.push('offerta');
  const due = s.queue.filter((q) => q.month <= s.month);
  for (const q of due.slice(0, 2)) out.push(q.id);
  s.queue = s.queue.filter((q) => !due.slice(0, 2).includes(q));

  // Incidenti: più utenti e meno sicurezza = più probabili.
  const scale = s.users / (s.users + 40_000);
  const p = scale * ((100 - s.safety) / 100) * 0.55 * SECTORS[s.sector].risk;
  if (out.length < 3 && chance(s, p)) {
    const e = weighted(s, eligible(s, 'incident'));
    if (e) out.push(e.id);
  }
  if (out.length < 2 && chance(s, s.month === 1 ? 0 : 0.85)) {
    const e = weighted(s, eligible(s, 'random'));
    if (e) out.push(e.id);
  }
  return out;
}

export function closeMonth(prev: GameState): GameState {
  if (prev.stage !== 'plan') return prev;
  const s = clone(prev);
  s.notes = [];
  for (const a of s.plan) applyAction(s, a);
  s.pending = pickEvents(s);
  return advance(s);
}

/** Va avanti: prossimo evento, poi i conti, poi il report o il finale. */
function advance(s: GameState): GameState {
  if (s.ending) return finish(s);
  if (s.pending.length) {
    s.current = s.pending.shift()!;
    s.stage = 'event';
    return s;
  }
  s.current = null;
  if (!s.economicsDone) {
    runEconomics(s);
    s.economicsDone = true;
    if (s.cash < 0 && !s.flags.ponte) {
      s.flags.ponte = s.month;
      s.current = 'ponte';
      s.stage = 'event';
      return s;
    }
  }
  return checkEnd(s);
}

export function choose(prev: GameState, index: number): GameState {
  if (prev.stage !== 'event' || !prev.current) return prev;
  const s = clone(prev);
  const e = EVENT_MAP[s.current!];
  const c = e.choices[index];
  const before = metrics(s);
  const label = choiceLabel(c, s);
  const text = c.run(s);
  if (!s.seen.includes(e.id)) s.seen.push(e.id);
  s.result = { eventId: e.id, title: e.title, choice: label, text, before, after: metrics(s) };
  s.stage = 'result';
  return s;
}

export function continueAfterResult(prev: GameState): GameState {
  if (prev.stage !== 'result') return prev;
  const s = clone(prev);
  s.result = null;
  return advance(s);
}

/* ---------------- Conti di fine mese ---------------- */

function runEconomics(s: GameState) {
  const sec = SECTORS[s.sector];
  const revenue = mrr(s);
  const costs = monthlyCosts(s);
  s.cash += revenue - costs;

  // Utenti
  const headroom = Math.max(0, 1 - s.users / sec.market);
  const acquisition =
    sec.baseGrowth * (0.2 + s.quality / 70) * (0.3 + s.hype / 45) * (1 + s.team.crescita * 0.3) * (0.4 + s.reputation / 90) * headroom;
  const viral = s.users * 0.045 * (s.quality / 70) * (s.reputation / 60) * headroom;
  const churnRate = clamp(0.025 + (55 - s.quality) * 0.0012 + (50 - s.reputation) * 0.0009 - s.team.ingegneria * 0.002, 0.01, 0.25);
  const lost = Math.round(s.users * churnRate);
  const gained = Math.round(acquisition + viral);
  s.users = Math.max(0, s.users + gained - lost);

  // Il team lavora anche da solo
  addStat(s, 'quality', 2.2 * Math.sqrt(s.team.ricerca) * (1 - s.quality / 105));
  addStat(s, 'safety', 3 * Math.sqrt(s.team.sicurezza) * (1 - s.safety / 105));
  // La concorrenza avanza: restare fermi significa peggiorare
  addStat(s, 'quality', -(0.6 + s.month * 0.025));
  addStat(s, 'safety', -Math.log10(s.users + 10) * 0.35);
  s.hype = clamp(s.hype * 0.86);
  addStat(s, 'reputation', (50 - s.reputation) * 0.03 + (s.green - 30) * 0.02);

  // Morale
  let m = -1.5;
  if (s.flags.crunch) m -= 1;
  if (runway(s) < 3) m -= 4;
  if (teamSize(s) > 12 && !s.plan.includes('pausa')) m -= 1;
  if (s.founder === 'idealista') m += 0.8;
  addStat(s, 'morale', m);
  if (s.morale < 25 && teamSize(s) > 0 && chance(s, 0.5)) {
    const r = removeOne(s);
    if (r) s.notes.push('🚪 Una persona del team si è dimessa: il morale è troppo basso.');
  }

  // Notizie
  const news = [pick(s, NEWS)];
  if (s.offer) {
    news.push('💼 L’offerta degli investitori è scaduta.');
    s.offer = null;
  }

  // Trasloco: la sede segue il massimo raggiunto, non si torna indietro.
  const hq = hqIndex(valuation(s));
  if (hq > (s.flags.hq ?? 0) && hq < HQ.length - 1) {
    s.flags.hq = hq;
    s.notes.push(`${HQ[hq].emoji} ${HQ[hq].move}`);
  }

  s.report = {
    month: s.month,
    revenue,
    costs,
    newUsers: gained,
    lostUsers: lost,
    before: s.monthStart,
    after: metrics(s),
    news,
    notes: s.notes,
  };
  s.history.push(point(s));
}

function checkEnd(s: GameState): GameState {
  if (s.ending) return finish(s);
  if (s.cash < 0) s.ending = 'fallimento';
  else if (s.reputation <= 0) s.ending = 'scandalo';
  else if (s.morale <= 0 || teamSize(s) === 0) s.ending = 'fuga';
  else if (s.safety <= 3 && s.users > 20_000) s.ending = 'autorita';
  else if (valuation(s) >= GOAL) s.ending = 'grattacielo';
  else if (s.month >= MAX_MONTHS) s.ending = mrr(s) > monthlyCosts(s) ? 'solida' : 'zombie';
  if (s.ending) return finish(s);
  s.stage = 'report';
  return s;
}

function finish(s: GameState): GameState {
  s.stage = 'ended';
  s.current = null;
  s.pending = [];
  if (!s.report || s.report.month !== s.month) s.history.push(point(s));
  return s;
}

export function nextMonth(prev: GameState): GameState {
  if (prev.stage !== 'report') return prev;
  const s = clone(prev);
  s.month++;
  s.plan = [];
  s.hiredThisMonth = 0;
  s.economicsDone = false;
  s.report = null;
  s.notes = [];
  s.monthStart = metrics(s);
  s.stage = 'plan';
  return s;
}

/* ---------------- Utilità per l'interfaccia ---------------- */

export function currentEvent(s: GameState) {
  if (!s.current) return null;
  const e = EVENT_MAP[s.current];
  return { event: e, text: eventText(e, s), choices: e.choices.map((c) => choiceLabel(c, s)) };
}

export function founderLabel(id: FounderId) {
  return FOUNDERS[id].name;
}
