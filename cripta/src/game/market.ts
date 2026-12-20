// Il mercatino della piazza: metti in vendita gli oggetti della bisaccia, passano i compratori e
// si tratta sul prezzo. Solo regole e numeri: la finestra è in `ui/market.ts`.
import { Rng } from './rng';
import { ITEM_BY_ID, addItem, countItem, removeItem, type Stack } from './items';

export interface StallSlot {
  id: string;
  n: number;
  /** prezzo chiesto per un pezzo */
  price: number;
}

export interface MarketState {
  banco: StallSlot[];
  venduti: number;
  incasso: number;
  /** momento (secondi di gioco, `profile.tempo`) dell'ultima occhiata al banco */
  visto?: number;
}

export const STALL_SLOTS = 6;
/** il prezzo chiesto va dalla metà a tre volte il valore */
export const PRICE_MIN = 0.5;
export const PRICE_MAX = 3;

export function newMarket(): MarketState {
  return { banco: [], venduti: 0, incasso: 0 };
}

/** Si vendono pozioni, cibi e bevande (i pesci crudi li compra il pescivendolo, l'equipaggiamento resta tuo). */
export function sellable(id: string): boolean {
  const it = ITEM_BY_ID[id];
  return !!it && !it.raw && !it.gear && it.kind !== 'equip';
}

/** Quanto vale davvero un oggetto al mercatino (un po' meno del prezzo in bottega). */
export function marketValue(id: string): number {
  const it = ITEM_BY_ID[id];
  if (!it) return 0;
  return Math.max(2, Math.round(it.price * (0.75 + it.rarity * 0.05)));
}

/** Pulisce il mercatino letto dal salvataggio (oggetti spariti, numeri strani). */
export function cleanMarket(m: unknown): MarketState | undefined {
  if (!m || typeof m !== 'object') return undefined;
  const o = m as Partial<MarketState>;
  const num = (v: unknown) => (typeof v === 'number' && isFinite(v) && v >= 0 ? Math.floor(v) : 0);
  const banco = Array.isArray(o.banco)
    ? o.banco
        .filter((s): s is StallSlot => !!s && typeof s.id === 'string' && sellable(s.id) && typeof s.n === 'number' && s.n >= 1 && typeof s.price === 'number' && isFinite(s.price) && s.price >= 1)
        .slice(0, STALL_SLOTS)
        .map((s) => ({ id: s.id, n: Math.floor(s.n), price: Math.round(s.price) }))
    : [];
  const out: MarketState = { banco, venduti: num(o.venduti), incasso: num(o.incasso) };
  if (typeof o.visto === 'number' && isFinite(o.visto)) out.visto = o.visto;
  return out;
}

/** Mette sul banco n pezzi dalla bisaccia. Restituisce il motivo se non si può. */
export function putOnStall(m: MarketState, inv: Stack[], id: string, n: number, price: number): string | null {
  if (!sellable(id)) return 'Questo non si vende al mercatino';
  if (n < 1 || countItem(inv, id) < n) return 'Non ne hai abbastanza';
  const slot = m.banco.find((s) => s.id === id);
  if (!slot && m.banco.length >= STALL_SLOTS) return 'Il banco è pieno';
  removeItem(inv, id, n);
  const p = clampPrice(id, price);
  if (slot) {
    slot.n += n;
    slot.price = p;
  } else m.banco.push({ id, n, price: p });
  return null;
}

export function clampPrice(id: string, price: number): number {
  const v = marketValue(id);
  return Math.max(1, Math.round(Math.min(v * PRICE_MAX, Math.max(v * PRICE_MIN, price))));
}

/** Riprende dal banco tutto quello che entra nella bisaccia; restituisce quanti pezzi ha ripreso. */
export function takeBack(m: MarketState, inv: Stack[], idx: number): number {
  const s = m.banco[idx];
  if (!s) return 0;
  const got = addItem(inv, s.id, s.n);
  s.n -= got;
  if (s.n <= 0) m.banco.splice(idx, 1);
  return got;
}

/** Vende un pezzo del banco a quel prezzo: restituisce le monete incassate. */
export function sellOne(m: MarketState, idx: number, price: number): number {
  const s = m.banco[idx];
  if (!s || s.n < 1) return 0;
  const p = Math.max(1, Math.round(price));
  s.n--;
  if (s.n <= 0) m.banco.splice(idx, 1);
  m.venduti++;
  m.incasso += p;
  return p;
}

// ───────────────────────── compratori ─────────────────────────

export type Temper = 'tirchio' | 'onesto' | 'ricco' | 'collezionista' | 'affamato';

export interface Buyer {
  name: string;
  temper: Temper;
  /** casella del banco che gli interessa */
  slot: number;
  id: string;
  /** il massimo che è disposto a spendere (segreto) */
  max: number;
  /** l'ultima offerta fatta */
  offer: number;
  /** pazienza: a ogni rilancio cala, a zero se ne va */
  patience: number;
  color: string;
}

const NAMES = ['Gertrude', 'Osvaldo', 'Pina la lavandaia', 'Fra’ Cipriano', 'Teodolinda', 'Mastro Ugo', 'Romilda', 'Baldovino', 'Ines', 'Il piccolo Nando', 'Donna Clotilde', 'Sigismondo', 'Agnese', 'Bertoldo', 'Ermelinda', 'Il cavaliere errante'];

export const TEMPER: Record<Temper, { label: string; lo: number; hi: number; patience: number; color: string; hello: string[] }> = {
  tirchio: { label: 'Tirchio', lo: 0.75, hi: 1.0, patience: 1, color: '#9fb0c4', hello: ['Troppo caro! Facciamo così…', 'Con questi prezzi vi arrestano, sapete?'] },
  onesto: { label: 'Onesto', lo: 0.95, hi: 1.25, patience: 2, color: '#a8f0b0', hello: ['Bella roba. Ti offro un prezzo giusto.', 'Mi serve proprio. Che ne dici di…'] },
  ricco: { label: 'Ricco', lo: 1.2, hi: 1.7, patience: 2, color: '#ffd166', hello: ['Lo prendo. Non ho tempo da perdere.', 'Ah, delizioso. Il prezzo non è un problema… quasi.'] },
  collezionista: { label: 'Collezionista', lo: 1.1, hi: 2.1, patience: 3, color: '#c77dff', hello: ['Un pezzo così non si trova tutti i giorni!', 'Lo cercavo da mesi. Trattiamo.'] },
  affamato: { label: 'Affamato', lo: 1.05, hi: 1.45, patience: 1, color: '#ff9a5c', hello: ['Ho una fame che non ci vedo! Quanto vuoi?', 'Dammelo subito, ti prego!'] },
};

/** Il prossimo compratore: sceglie qualcosa dal banco e decide quanto è disposto a spendere. */
export function newBuyer(m: MarketState, rng: Rng): Buyer | null {
  if (!m.banco.length) return null;
  const slot = rng.int(0, m.banco.length - 1);
  const s = m.banco[slot];
  const it = ITEM_BY_ID[s.id];
  const tempers: Temper[] = ['tirchio', 'onesto', 'onesto', 'ricco'];
  if (it.rarity >= 2) tempers.push('collezionista', 'collezionista');
  if (it.kind === 'cibo' || it.kind === 'bevanda') tempers.push('affamato');
  const temper = rng.pick(tempers);
  const T = TEMPER[temper];
  const v = marketValue(s.id);
  const max = Math.max(1, Math.round(v * rng.range(T.lo, T.hi)));
  // la prima offerta: se il prezzo chiesto è già sotto il suo massimo, a volte lo prende al volo
  const offer = Math.max(1, Math.min(s.price, Math.round(max * rng.range(0.7, 0.88))));
  return { name: rng.pick(NAMES), temper, slot, id: s.id, max, offer, patience: T.patience, color: T.color };
}

/** Prende subito al prezzo chiesto? (se è onesto rispetto al suo massimo) */
export function acceptsAsking(b: Buyer, ask: number, rng: Rng): boolean {
  if (ask > b.max) return false;
  return rng.next() < 0.35 + 0.6 * (1 - ask / b.max);
}

export type HaggleReply = { kind: 'accetta'; price: number } | { kind: 'controfferta'; price: number } | { kind: 'se-ne-va' };

/**
 * Rilanci: proponi un prezzo. Se è entro il suo massimo di solito accetta; se è troppo alto alza la
 * sua offerta verso il massimo e perde pazienza; c'è sempre una piccola probabilità che se ne vada.
 */
export function haggle(b: Buyer, ask: number, rng: Rng): HaggleReply {
  ask = Math.max(1, Math.round(ask));
  if (ask <= b.offer) return { kind: 'accetta', price: ask };
  const greed = ask / b.max;
  const walk = 0.08 + Math.max(0, greed - 1) * 0.6 + (b.patience <= 0 ? 0.5 : 0);
  if (rng.next() < walk) return { kind: 'se-ne-va' };
  if (ask <= b.max && rng.next() < 0.55 + 0.45 * (1 - greed)) return { kind: 'accetta', price: ask };
  b.patience--;
  if (b.patience < 0) return { kind: 'se-ne-va' };
  const next = Math.min(b.max, Math.max(b.offer + 1, Math.round(b.offer + (Math.min(ask, b.max) - b.offer) * rng.range(0.4, 0.75))));
  b.offer = next;
  return { kind: 'controfferta', price: next };
}

/** Rilancio proposto dal pulsante: a metà fra la sua offerta e il prezzo chiesto (almeno +1). */
export function raiseStep(offer: number, ask: number): number {
  return Math.max(offer + 1, Math.round((offer + ask) / 2));
}

/**
 * Mentre eri via qualcuno ha comprato: ogni 3 minuti di gioco passati un pezzo può essere venduto,
 * solo se il prezzo è onesto (fino a 1,3 volte il valore), al prezzo chiesto. Restituisce le monete.
 */
export function awaySales(m: MarketState, now: number, rng: Rng): { coins: number; sold: { id: string; price: number }[] } {
  const sold: { id: string; price: number }[] = [];
  let coins = 0;
  const since = m.visto === undefined ? 0 : Math.max(0, now - m.visto);
  m.visto = now;
  let tries = Math.min(12, Math.floor(since / 180));
  while (tries-- > 0 && m.banco.length) {
    const idx = rng.int(0, m.banco.length - 1);
    const s = m.banco[idx];
    const ratio = s.price / marketValue(s.id);
    if (ratio > 1.3 || rng.next() > 0.75 - ratio * 0.3) continue;
    const id = s.id;
    const p = sellOne(m, idx, s.price);
    coins += p;
    sold.push({ id, price: p });
  }
  return { coins, sold };
}
