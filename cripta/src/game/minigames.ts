// I giochi della Locanda del Focolare: freccette 301, dadi, carte da taverna, braccio di ferro e
// gara di bevute. Solo regole e numeri (niente grafica): la finestra in `ui/minigames.ts` li disegna.
import { Rng } from './rng';
import { HEROES, categoryOf, heroById, levelMul, type Category, type Rarity } from './heroes';

// ───────────────────────── avversari e scommesse ─────────────────────────

export type GameId = 'freccette' | 'dadi' | 'carte' | 'braccio' | 'bevute';

export interface GameInfo {
  id: GameId;
  name: string;
  desc: string;
  icon: string;
  /** contatore nel profilo (`stat`) delle vittorie a questo gioco */
  stat: string;
}

export const GAMES: GameInfo[] = [
  { id: 'freccette', name: 'Freccette 301', desc: 'Da 301 a zero: l’ultima freccetta deve finire in un doppio o nel centro.', icon: '🎯', stat: 'vinteFreccette' },
  { id: 'dadi', name: 'Dadi del bugiardo', desc: 'Cinque dadi, due rilanci: tieni i migliori e fai la mano più alta.', icon: '🎲', stat: 'vinteDadi' },
  { id: 'carte', name: 'Carte da taverna', desc: 'Sfida a cinque mani con le carte dei tuoi eroi: chi vince tre mani porta a casa la posta.', icon: '🂠', stat: 'vinteCarte' },
  { id: 'braccio', name: 'Braccio di ferro', desc: 'Tocca a raffica e colpisci quando la runa si accende: spingi il braccio dell’avversario giù.', icon: '💪', stat: 'vinteBraccio' },
  { id: 'bevute', name: 'Gara di bevute', desc: 'Tieni il boccale dritto mentre la stanza gira: chi ne beve di più vince.', icon: '🍺', stat: 'vinteBevute' },
];
export const GAME_BY_ID = Object.fromEntries(GAMES.map((g) => [g.id, g])) as Record<GameId, GameInfo>;

export interface Rival {
  id: string;
  name: string;
  title: string;
  /** bravura da 0 (pasticcione) a 1 (campione) */
  skill: number;
  color: string;
  /** frasi: quando sfida, quando vince, quando perde */
  hello: string;
  win: string;
  lose: string;
}

export const RIVALS: Rival[] = [
  { id: 'fabio', name: 'Fabio', title: 'l’oste', skill: 0.45, color: '#3f7fd0', hello: 'Una partita? Se perdi, la prossima birra la paghi doppia.', win: 'Eh, la casa vince sempre. Quasi.', lose: 'Mi hai battuto a casa mia! Pippo, non guardare.' },
  { id: 'gualtiero', name: 'Gualtiero', title: 'il barcaiolo', skill: 0.3, color: '#7fa86a', hello: 'Ho le mani ancora bagnate di lago, ma ci sto.', win: 'Ah! Il fiume mi ha portato fortuna.', lose: 'Bah, colpa della corrente.' },
  { id: 'brunilde', name: 'Brunilde', title: 'la mercenaria', skill: 0.7, color: '#c0392b', hello: 'Ho piegato orchi più grossi di te. Siediti.', win: 'Torna quando avrai un po’ di pelo sul petto.', lose: 'Hm. Sei meglio di quel che sembri.' },
  { id: 'tobia', name: 'Zio Tobia', title: 'il vecchio giocatore', skill: 0.85, color: '#c9a227', hello: 'Sessant’anni a questo tavolo, ragazzo. Mettiti comodo.', win: 'L’esperienza, ragazzo. Non si compra.', lose: 'Ohoh! Finalmente qualcuno che sa giocare!' },
];
export const RIVAL_BY_ID = Object.fromEntries(RIVALS.map((r) => [r.id, r])) as Record<string, Rival>;

export const BETS = [10, 25, 50, 100, 250] as const;

/** Le poste che ci si può permettere (zero monete: si gioca per l'onore, posta 0). */
export function betsFor(coins: number): number[] {
  const ok = BETS.filter((b) => b <= coins);
  return ok.length ? [...ok] : [0];
}

export type Outcome = 'vinto' | 'perso' | 'pari';

/**
 * Quanto torna nella borsa alla fine (la posta si mette sul tavolo all'inizio):
 * vinto il doppio (più un premio per gli avversari bravi), pari la posta, perso niente.
 */
export function payout(bet: number, out: Outcome, rival?: Rival): number {
  if (out === 'pari') return bet;
  if (out === 'perso') return 0;
  const bonus = rival ? Math.round(bet * Math.max(0, rival.skill - 0.5) * 0.6) : 0;
  return bet * 2 + bonus;
}

// ───────────────────────── freccette 301 ─────────────────────────

/** I numeri del bersaglio, in senso orario partendo dall'alto. */
export const SECTORS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
/** Raggi degli anelli, con 1 = bordo esterno della zona che vale punti. */
export const RING = { bullIn: 0.045, bullOut: 0.1, tripleIn: 0.55, tripleOut: 0.63, doubleIn: 0.92, doubleOut: 1 };

export interface DartHit {
  pts: number;
  /** 0 fuori, 1 singolo, 2 doppio, 3 triplo; il centro pieno conta come doppio */
  mult: 0 | 1 | 2 | 3;
  sector: number;
  label: string;
  bull?: boolean;
}

/** Punto (x a destra, y in basso, raggio del bersaglio = 1) → punti. */
export function scoreAt(x: number, y: number): DartHit {
  const r = Math.hypot(x, y);
  if (r > RING.doubleOut) return { pts: 0, mult: 0, sector: 0, label: 'Fuori!' };
  if (r <= RING.bullIn) return { pts: 50, mult: 2, sector: 25, label: 'CENTRO!', bull: true };
  if (r <= RING.bullOut) return { pts: 25, mult: 1, sector: 25, label: 'Anello del centro', bull: true };
  // angolo da mezzogiorno in senso orario
  const ang = (Math.atan2(x, -y) + Math.PI * 2) % (Math.PI * 2);
  const idx = Math.floor((ang + Math.PI / 20) / (Math.PI / 10)) % 20;
  const sector = SECTORS[idx];
  if (r >= RING.doubleIn) return { pts: sector * 2, mult: 2, sector, label: `Doppio ${sector}` };
  if (r >= RING.tripleIn && r <= RING.tripleOut) return { pts: sector * 3, mult: 3, sector, label: `Triplo ${sector}` };
  return { pts: sector, mult: 1, sector, label: `${sector}` };
}

/** Il centro della zona da mirare (settore e anello; settore 25 = centro). */
export function targetPoint(sector: number, mult: 1 | 2 | 3): { x: number; y: number } {
  if (sector === 25) return { x: 0, y: 0 };
  const idx = SECTORS.indexOf(sector);
  const ang = idx * (Math.PI / 10);
  const r = mult === 2 ? (RING.doubleIn + RING.doubleOut) / 2 : mult === 3 ? (RING.tripleIn + RING.tripleOut) / 2 : (RING.bullOut + RING.tripleIn) / 2 + 0.06;
  return { x: Math.sin(ang) * r, y: -Math.cos(ang) * r };
}

export interface DartsState {
  rem: [number, number];
  /** chi tira: 0 il giocatore, 1 l'avversario */
  turn: 0 | 1;
  /** freccette già tirate nel turno */
  darts: DartHit[];
  /** punteggio a inizio turno: se si sballa si torna lì */
  start: number;
  round: number;
  winner: 0 | 1 | null;
  /** fine per troppi turni: vince chi è più vicino a zero */
  pari?: boolean;
}

export const DARTS_START = 301;
export const DARTS_MAX_ROUNDS = 12;

export function newDarts(): DartsState {
  return { rem: [DARTS_START, DARTS_START], turn: 0, darts: [], start: DARTS_START, round: 1, winner: null };
}

export type ThrowResult = 'ok' | 'sballato' | 'chiuso' | 'fine-turno';

/**
 * Applica una freccetta. Si chiude solo arrivando esattamente a zero con un doppio (o il centro
 * pieno); sotto zero, a uno, o a zero senza doppio si "sballa" e il turno riparte dal punteggio iniziale.
 */
export function dartThrow(s: DartsState, hit: DartHit): ThrowResult {
  if (s.winner !== null) return 'chiuso';
  const who = s.turn;
  s.darts.push(hit);
  const left = s.rem[who] - hit.pts;
  if (left === 0 && hit.mult === 2) {
    s.rem[who] = 0;
    s.winner = who;
    return 'chiuso';
  }
  if (left < 0 || left === 1 || left === 0) {
    s.rem[who] = s.start;
    return 'sballato';
  }
  s.rem[who] = left;
  return s.darts.length >= 3 ? 'fine-turno' : 'ok';
}

/** Passa la mano all'altro (dopo tre freccette o uno sballo). */
export function nextTurn(s: DartsState) {
  if (s.winner !== null) return;
  if (s.turn === 1) s.round++;
  s.turn = s.turn === 0 ? 1 : 0;
  s.darts = [];
  s.start = s.rem[s.turn];
  if (s.round > DARTS_MAX_ROUNDS && s.turn === 0) {
    // troppi giri: vince chi ha meno punti da fare
    if (s.rem[0] === s.rem[1]) s.pari = true;
    s.winner = s.rem[0] < s.rem[1] ? 0 : s.rem[1] < s.rem[0] ? 1 : 0;
  }
}

export function dartsOutcome(s: DartsState): Outcome | null {
  if (s.winner === null) return null;
  if (s.pari) return 'pari';
  return s.winner === 0 ? 'vinto' : 'perso';
}

/** Dove mira chi sa giocare: triplo 20 finché si può, poi prepara un doppio e chiude. */
export function dartPlan(rem: number): { sector: number; mult: 1 | 2 | 3 } {
  if (rem === 50) return { sector: 25, mult: 2 };
  if (rem <= 40 && rem % 2 === 0) return { sector: rem / 2, mult: 2 };
  if (rem <= 40) return { sector: 1, mult: 1 }; // dispari: un singolo 1 lascia un numero pari
  if (rem <= 60) {
    // un singolo che lascia 32, 40 o un altro doppio comodo
    for (const leave of [32, 40, 24, 16, 36, 20]) {
      const s = rem - leave;
      if (s >= 1 && s <= 20) return { sector: s, mult: 1 };
    }
  }
  if (rem <= 100 && rem - 60 <= 40 && (rem - 60) % 2 === 0) return { sector: 20, mult: 3 };
  return rem > 100 ? { sector: 20, mult: 3 } : { sector: 19, mult: 3 };
}

/** Errore di mira di chi tira: più bravo = più vicino al bersaglio. */
export function dartSpread(skill: number): number {
  return 0.2 - skill * 0.14;
}

/** Il tiro dell'avversario: mira secondo il piano e sbaglia un po' a caso. */
export function npcDart(rem: number, skill: number, rng: Rng): { aim: { x: number; y: number }; at: { x: number; y: number }; hit: DartHit } {
  const plan = dartPlan(rem);
  const aim = targetPoint(plan.sector, plan.mult);
  const sp = dartSpread(skill);
  // gaussiana (Box-Muller)
  const g = () => Math.sqrt(-2 * Math.log(Math.max(1e-6, rng.next()))) * Math.cos(2 * Math.PI * rng.next());
  const at = { x: aim.x + g() * sp, y: aim.y + g() * sp };
  return { aim, at, hit: scoreAt(at.x, at.y) };
}

/** Oscillazione del mirino: ondeggia come un respiro, più forte con le mani che tremano. */
export function sway(t: number, amp: number): { x: number; y: number } {
  return {
    x: amp * (Math.sin(t * 1.9) * 0.7 + Math.sin(t * 3.7 + 1.3) * 0.3),
    y: amp * (Math.cos(t * 1.4 + 0.4) * 0.65 + Math.sin(t * 4.3) * 0.35),
  };
}

// ───────────────────────── dadi ─────────────────────────

export interface DiceHand {
  rank: number;
  name: string;
  /** per gli spareggi: valori più importanti prima */
  key: number[];
}

export const HAND_NAMES = ['Niente', 'Coppia', 'Doppia coppia', 'Tris', 'Scala', 'Full', 'Poker', 'Cinque uguali'];

export function rankDice(dice: readonly number[]): DiceHand {
  const cnt = [0, 0, 0, 0, 0, 0, 0];
  for (const d of dice) cnt[d]++;
  // gruppi ordinati per quantità e poi per valore
  const groups = [1, 2, 3, 4, 5, 6].filter((v) => cnt[v] > 0).sort((a, b) => cnt[b] - cnt[a] || b - a);
  const shape = groups.map((v) => cnt[v]);
  const key = groups;
  const sorted = [...dice].sort((a, b) => a - b).join('');
  let rank = 0;
  if (shape[0] === 5) rank = 7;
  else if (shape[0] === 4) rank = 6;
  else if (shape[0] === 3 && shape[1] === 2) rank = 5;
  else if (sorted === '12345' || sorted === '23456') rank = 4;
  else if (shape[0] === 3) rank = 3;
  else if (shape[0] === 2 && shape[1] === 2) rank = 2;
  else if (shape[0] === 2) rank = 1;
  return { rank, name: rank === 4 ? (sorted === '23456' ? 'Scala massima' : 'Scala minima') : HAND_NAMES[rank], key };
}

/** >0 se vince a, <0 se vince b, 0 pari. */
export function compareDice(a: DiceHand, b: DiceHand): number {
  if (a.rank !== b.rank) return a.rank - b.rank;
  for (let i = 0; i < Math.max(a.key.length, b.key.length); i++) {
    const d = (a.key[i] ?? 0) - (b.key[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

export function rollDice(dice: number[], hold: readonly boolean[], rng: Rng): number[] {
  return dice.map((d, i) => (hold[i] ? d : rng.int(1, 6)));
}

/** Quali dadi tiene l'avversario: i gruppi, o quattro in scala, o il dado più alto. */
export function npcHold(dice: readonly number[], skill = 0.5): boolean[] {
  const h = rankDice(dice);
  if (h.rank === 7 || h.rank === 5 || h.rank === 4) return dice.map(() => true);
  const cnt = [0, 0, 0, 0, 0, 0, 0];
  for (const d of dice) cnt[d]++;
  if (h.rank >= 1) return dice.map((d) => cnt[d] >= 2);
  // niente: chi sa giocare cerca la scala, gli altri tengono il dado più alto
  if (skill >= 0.5) {
    for (const run of [[2, 3, 4, 5], [1, 2, 3, 4], [3, 4, 5, 6]]) {
      if (run.every((v) => cnt[v] > 0)) {
        const used = new Set<number>();
        return dice.map((d) => (run.includes(d) && !used.has(d) ? (used.add(d), true) : false));
      }
    }
  }
  const hi = Math.max(...dice);
  let kept = false;
  return dice.map((d) => (d === hi && !kept ? (kept = true) : false));
}

export const DICE_ROLLS = 3;
/** mani da vincere (al meglio di tre) */
export const DICE_TO_WIN = 2;

// ───────────────────────── carte da taverna ─────────────────────────

export interface DuelCard {
  hero: string;
  name: string;
  rarity: Rarity;
  cat: Category;
  level: number;
  atk: number;
  def: number;
}

const RARITY_BONUS: Record<Rarity, number> = { comune: 0, rara: 1, epica: 2, leggendaria: 3 };

/** Attacco e difesa della carta: dalle statistiche dell'eroe, dal livello e dalla rarità. */
export function duelCard(heroId: string, level = 1): DuelCard {
  const d = heroById(heroId);
  const rb = RARITY_BONUS[d.rarity];
  return {
    hero: d.id,
    name: d.name,
    rarity: d.rarity,
    cat: categoryOf(d),
    level,
    atk: Math.round((d.stats.atk * levelMul(level)) / 4) + rb,
    def: Math.round((d.stats.def * (1 + 0.05 * (level - 1))) / 4) + rb,
  };
}

/** Ogni categoria è forte contro la successiva del giro (e debole con la precedente). */
export const CAT_BEATS: Record<Category, Category> = { assalto: 'tiratore', tiratore: 'mago', mago: 'tank', tank: 'supporto', supporto: 'assalto' };
export const CAT_BONUS = 3;

/** Forza della carta a contro b: attacco meno metà della difesa nemica, più il vantaggio di categoria. */
export function cardPower(a: DuelCard, b: DuelCard): number {
  return a.atk - Math.floor(b.def / 2) + (CAT_BEATS[a.cat] === b.cat ? CAT_BONUS : 0);
}

/** 1 vince a, -1 vince b, 0 pari. */
export function duelRound(a: DuelCard, b: DuelCard): 1 | -1 | 0 {
  const pa = cardPower(a, b);
  const pb = cardPower(b, a);
  return pa > pb ? 1 : pb > pa ? -1 : 0;
}

export const DUEL_HAND = 5;
export const DUEL_TO_WIN = 3;

/** La mano del giocatore: le sue carte, cinque a caso fra le possedute (servono almeno 3 eroi). */
export function playerHand(heroes: Record<string, { level: number }>, rng: Rng): DuelCard[] {
  const ids = Object.keys(heroes).filter((id) => HEROES.some((h) => h.id === id));
  if (ids.length < 3) return [];
  rng.shuffle(ids);
  const out: DuelCard[] = [];
  for (let i = 0; i < DUEL_HAND; i++) {
    const id = ids[i % ids.length];
    out.push(duelCard(id, heroes[id].level));
  }
  return out;
}

/** Il mazzo dell'avversario: eroi a caso, del livello medio del giocatore (più o meno, secondo la bravura). */
export function rivalHand(avgLevel: number, skill: number, rng: Rng): DuelCard[] {
  const pool = [...HEROES];
  rng.shuffle(pool);
  const lv = Math.max(1, Math.min(10, Math.round(avgLevel + (skill - 0.5) * 2)));
  // i più bravi hanno carte più rare
  const pick = pool
    .map((h) => ({ h, w: rng.next() + RARITY_BONUS[h.rarity] * skill * 0.35 }))
    .sort((a, b) => b.w - a.w)
    .slice(0, DUEL_HAND);
  return pick.map((p) => duelCard(p.h.id, lv));
}

/** Che carta gioca l'avversario: i bravi la scelgono guardando le carte rimaste del giocatore. */
export function npcPickCard(hand: readonly DuelCard[], foe: readonly DuelCard[], skill: number, rng: Rng): number {
  if (hand.length === 1 || !foe.length || rng.next() > skill) return rng.int(0, hand.length - 1);
  let best = 0;
  let bestScore = -Infinity;
  hand.forEach((c, i) => {
    const score = foe.reduce((a, f) => a + duelRound(c, f), 0) + rng.next() * 0.5;
    if (score > bestScore) (bestScore = score), (best = i);
  });
  return best;
}

/** Premio raro dopo una vittoria a carte: una busta (più facile con poste alte). */
export function duelPrize(bet: number, rng: Rng): 'argento' | 'bronzo' | null {
  const p = 0.06 + Math.min(0.14, bet / 1500);
  const r = rng.next();
  if (r < p * 0.35) return 'argento';
  if (r < p) return 'bronzo';
  return null;
}

// ───────────────────────── braccio di ferro ─────────────────────────

export interface ArmState {
  /** posizione delle braccia: +1 vinci, −1 perdi */
  m: number;
  t: number;
  /** forza della raffica di tocchi (cala da sola) */
  push: number;
  /** finestra del "colpo di reni": quando la runa è accesa un tocco vale molto di più */
  rune: number;
  nextRune: number;
  done: Outcome | null;
}

export const ARM_TIME = 25;

export function newArm(): ArmState {
  return { m: 0, t: 0, push: 0, rune: 0, nextRune: 2.2, done: null };
}

/** Un tocco: dentro la runa accesa è un colpo di reni. Restituisce true se era nel momento giusto. */
export function armTap(s: ArmState): boolean {
  if (s.done) return false;
  if (s.rune > 0) {
    s.m += 0.16;
    s.rune = 0;
    return true;
  }
  s.push = Math.min(2.4, s.push + 0.32);
  return false;
}

/** Forza dell'avversario: costante, con strappi improvvisi; i più bravi spingono di più. */
export function armRivalForce(t: number, skill: number): number {
  const surge = Math.max(0, Math.sin(t * 0.9 + 1)) ** 6 * 0.5;
  return (0.32 + skill * 0.3) * (0.8 + 0.2 * Math.sin(t * 2.3)) + surge * (0.4 + skill * 0.4);
}

export function armStep(s: ArmState, dt: number, skill: number): void {
  if (s.done) return;
  s.t += dt;
  s.push *= Math.exp(-dt * 2.2);
  s.m += (s.push * 0.3 - armRivalForce(s.t, skill) * 0.3) * dt;
  if (s.rune > 0) s.rune = Math.max(0, s.rune - dt);
  s.nextRune -= dt;
  if (s.nextRune <= 0) {
    s.rune = 0.55 - skill * 0.2;
    s.nextRune = 2.2 + ((s.t * 7.31) % 1.6);
  }
  if (s.m >= 1) (s.m = 1), (s.done = 'vinto');
  else if (s.m <= -1) (s.m = -1), (s.done = 'perso');
  else if (s.t >= ARM_TIME) s.done = s.m > 0.05 ? 'vinto' : s.m < -0.05 ? 'perso' : 'pari';
}

// ───────────────────────── gara di bevute ─────────────────────────

export interface DrinkState {
  /** boccale (1…) */
  round: number;
  /** inclinazione del boccale: oltre ±1 si rovescia */
  x: number;
  v: number;
  /** quanto è già bevuto del boccale (0…1) */
  sip: number;
  t: number;
  /** boccali finiti */
  mugs: number;
  spilled: boolean;
}

export const DRINK_MAX = 6;
export const SIP_ZONE = 0.38;

export function newDrink(): DrinkState {
  return { round: 1, x: 0, v: 0, sip: 0, t: 0, mugs: 0, spilled: false };
}

/** La stanza che gira: una spinta che cambia piano piano e cresce a ogni boccale. */
export function drinkSway(t: number, round: number, seed = 0): number {
  const a = 0.55 + round * 0.38;
  return a * (Math.sin(t * (0.9 + round * 0.12) + seed) * 0.6 + Math.sin(t * 2.3 + seed * 2.1) * 0.3 + Math.sin(t * 0.37 + seed * 0.7) * 0.4);
}

/**
 * Un passo della gara: `input` da −1 a 1 è la mano che corregge. Si beve solo col boccale vicino al
 * centro; finito un boccale si passa al successivo. Restituisce 'boccale' a ogni boccale finito.
 */
export function drinkStep(s: DrinkState, dt: number, input: number, seed = 0): 'boccale' | 'rovesciato' | null {
  if (s.spilled || s.mugs >= DRINK_MAX) return null;
  s.t += dt;
  const force = drinkSway(s.t, s.round, seed) + Math.max(-1, Math.min(1, input)) * (2.2 + s.round * 0.25) - s.x * 0.6;
  s.v += force * dt;
  s.v *= Math.exp(-dt * 1.8);
  s.x += s.v * dt;
  if (Math.abs(s.x) >= 1) {
    s.x = Math.sign(s.x);
    s.spilled = true;
    return 'rovesciato';
  }
  if (Math.abs(s.x) < SIP_ZONE) s.sip += dt / (4 + s.round * 0.4);
  if (s.sip >= 1) {
    s.mugs++;
    s.round++;
    s.sip = 0;
    s.v *= 0.5;
    return 'boccale';
  }
  return null;
}

/** Quanti boccali regge l'avversario (deciso all'inizio della gara). */
export function rivalMugs(skill: number, rng: Rng): number {
  let n = 0;
  while (n < DRINK_MAX && rng.next() > 0.1 + n * 0.12 - skill * 0.18) n++;
  return n;
}

export function drinkOutcome(mine: number, rival: number): Outcome {
  return mine > rival ? 'vinto' : mine < rival ? 'perso' : 'pari';
}
