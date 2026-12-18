// Funzioni di base condivise da motore ed eventi.
import { HQ, SECTORS } from './data';
import type { GameState, Metrics, Role, Stat } from './types';

/** Numero casuale 0–1 riproducibile (mulberry32); lo stato del generatore è nella partita. */
export function rand(s: GameState): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const chance = (s: GameState, p: number) => rand(s) < p;
export const between = (s: GameState, a: number, b: number) => a + (b - a) * rand(s);
export function pick<T>(s: GameState, list: T[]): T {
  return list[Math.floor(rand(s) * list.length)];
}

export const clamp = (v: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, v));

export function addStat(s: GameState, stat: Stat, delta: number) {
  s[stat] = clamp(s[stat] + delta);
}

export function addUsersPct(s: GameState, pct: number) {
  s.users = Math.max(0, Math.round(s.users * (1 + pct / 100)));
}

export const teamSize = (s: GameState) => Object.values(s.team).reduce((a, b) => a + b, 0);

export function removeOne(s: GameState, prefer?: Role): Role | null {
  const order: Role[] = prefer ? [prefer, 'crescita', 'ingegneria', 'sicurezza', 'ricerca'] : ['crescita', 'ingegneria', 'sicurezza', 'ricerca'];
  for (const r of order) {
    if (s.team[r] > 0) {
      s.team[r]--;
      return r;
    }
  }
  return null;
}

export const price = (s: GameState) => SECTORS[s.sector].price * s.priceMod * (s.flags.open ? 0.85 : 1);

export function mrr(s: GameState) {
  return Math.round(s.users * SECTORS[s.sector].conversion * price(s));
}

export function monthlyCosts(s: GameState) {
  const size = teamSize(s);
  const salaries = size * SALARY_FOR(s);
  const servers = s.users * SECTORS[s.sector].serveCost * (1 - s.green * 0.0025);
  const office = 2_500 + size * 600 + (s.flags.office ? 6_000 : 0) - (s.flags.remote ? size * 400 : 0);
  return Math.round(salaries + servers + office);
}

const SALARY_FOR = (s: GameState) => 7_000 * (s.flags.raises ? 1.15 : 1);

/** Valutazione dell'azienda: multiplo dei ricavi, con un minimo legato agli utenti e all'ultimo round. */
export function fundamentals(s: GameState) {
  const arr = mrr(s) * 12;
  const bubble = s.flags.bubbleUntil && s.flags.bubbleUntil >= s.month ? 0.6 : 1;
  const multiple = Math.max(3, 4 + s.quality * 0.13 + s.hype * 0.12 + (s.reputation - 50) * 0.1) * bubble;
  const perUser = (SECTORS[s.sector].price * SECTORS[s.sector].conversion * 12) * 2.5;
  const base = Math.max(arr * multiple, s.users * perUser * (0.5 + s.quality / 100));
  return Math.max(500_000, Math.round(base));
}

export function valuation(s: GameState) {
  const since = Math.max(0, s.month - s.lastRoundMonth);
  const anchor = s.anchor * Math.pow(0.95, since);
  return Math.round(Math.max(fundamentals(s), anchor));
}

export function metrics(s: GameState): Metrics {
  return {
    cash: Math.round(s.cash),
    users: Math.round(s.users),
    mrr: mrr(s),
    valuation: valuation(s),
    equity: s.equity,
    quality: Math.round(s.quality),
    safety: Math.round(s.safety),
    reputation: Math.round(s.reputation),
    morale: Math.round(s.morale),
    hype: Math.round(s.hype),
    green: Math.round(s.green),
    team: teamSize(s),
  };
}

/** Indice della sede attuale in base alla valutazione. */
export function hqIndex(v: number) {
  let i = 0;
  while (i + 1 < HQ.length && v >= HQ[i + 1].min) i++;
  return i;
}

/** Mesi di autonomia con i costi e ricavi attuali; Infinity se in utile. */
export function runway(s: GameState) {
  const burn = monthlyCosts(s) - mrr(s);
  if (burn <= 0) return Infinity;
  return Math.max(0, s.cash / burn);
}

/** Programma un evento fra `min` e `max` mesi. */
export function schedule(s: GameState, id: string, min: number, max = min) {
  s.queue.push({ id, month: s.month + Math.round(between(s, min, max)) });
}

export function setFlag(s: GameState, name: string, value = 1) {
  s.flags[name] = value;
}
