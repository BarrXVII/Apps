// Spese divise e lista condivisa tra due telefoni. Senza server: ogni telefono manda all'altro
// un "codice di aggiornamento" (per messaggio) e i due elenchi si uniscono, vince la modifica più recente.
import type { CollSummary, Couple, ListItem, Room, SplitItem, Trade } from './types';

export const SPLIT_EMOJIS = ['🛒', '🍕', '🍣', '☕', '🎬', '⛽', '🏠', '💡', '🎁', '✈️', '🍻', '🚕', '🛍️', '🐾', '💊', '🎟️'];

export const SHARE_OPTIONS: { share: number; label: string; hint: string }[] = [
  { share: 50, label: 'A metà', hint: 'ognuno paga la sua parte' },
  { share: 0, label: 'Tutto per l’altro', hint: 'l’altro ti deve tutto' },
  { share: 100, label: 'Offerto', hint: 'nessuno deve niente' },
];

/** Quanto deve l'altro a chi ha pagato. */
export const owedOf = (x: SplitItem) => Math.round((x.amount * (100 - x.share)) / 100);

/** Quanto mi è costata davvero una spesa (la mia parte). */
export function myCost(c: Couple, x: SplitItem): number {
  if (x.settle) return 0;
  const payerPart = Math.round((x.amount * x.share) / 100);
  return x.paidBy === c.me ? payerPart : x.amount - payerPart;
}

/** Saldo dal mio punto di vista: positivo = l'altro mi deve, negativo = devo io. */
export function balanceOf(c: Couple): number {
  let b = 0;
  for (const x of c.items) b += x.paidBy === c.me ? owedOf(x) : -owedOf(x);
  return b;
}

export const nameOf = (c: Couple, id: string | undefined, me = 'Tu') => (!id ? '' : id === c.me ? me : c.names[id] || 'L’altra persona');
export const partnerName = (c: Couple) => (c.partner && c.names[c.partner]) || 'L’altra persona';

/* ---------- sincronizzazione ---------- */
export interface SyncPayload {
  v: 1;
  from: { id: string; name: string };
  /** Nome che chi manda ha dato all'altra persona. */
  to?: { id?: string; name?: string };
  items: SplitItem[];
  list: ListItem[];
  gone: Record<string, number>;
  at: number;
  /** Solo nel codice di collegamento: il canale in tempo reale. */
  room?: Pick<Room, 'topic' | 'key'>;
  trades?: Trade[];
  /** La collezione di chi manda (per proporre scambi). */
  coll?: CollSummary;
}

export function payloadOf(c: Couple, myName: string, coll?: CollSummary): SyncPayload {
  return { v: 1, from: { id: c.me, name: myName }, to: { id: c.partner, name: c.partner ? c.names[c.partner] : undefined }, items: c.items, list: c.list, gone: c.gone, at: Date.now(), room: c.room ? { topic: c.room.topic, key: c.room.key } : undefined, trades: c.trades ?? [], coll };
}

/** Unisce gli scambi: uno chiuso non torna aperto e uno accettato resta accettato. */
const rank = (t: Trade) => (t.status === 'accepted' ? 2 : t.status === 'open' ? 0 : 1);
export function uniteTrades(a: Trade[], b: Trade[]): Trade[] {
  const m = new Map<string, Trade>();
  for (const t of [...a, ...b]) {
    const o = m.get(t.id);
    if (!o) m.set(t.id, t);
    else if (rank(t) > rank(o) || (rank(t) === rank(o) && t.at > o.at)) m.set(t.id, t);
  }
  return [...m.values()].sort((x, y) => y.at - x.at);
}

function unite<T extends { id: string; at: number }>(a: T[], b: T[], gone: Record<string, number>): T[] {
  const m = new Map<string, T>();
  for (const x of [...a, ...b]) {
    const old = m.get(x.id);
    if (!old || x.at > old.at) m.set(x.id, x);
  }
  return [...m.values()].filter((x) => !(gone[x.id] && gone[x.id] >= x.at));
}

export type MergeResult = { ok: true; added: number; partnerNew: boolean } | { ok: false; error: 'self' | 'other' };

/** Unisce l'aggiornamento ricevuto. Al primo codice, chi lo manda diventa l'altra persona. */
export function mergeInto(c: Couple, p: SyncPayload): MergeResult {
  if (p.from.id === c.me) return { ok: false, error: 'self' };
  if (c.partner && c.partner !== p.from.id && !c.partnerLocal) return { ok: false, error: 'other' };
  const partnerNew = !c.partner || !!c.partnerLocal;
  // L'altra persona aveva solo un nome scelto qui: le sue spese passano al suo vero id.
  if (c.partner && c.partnerLocal && c.partner !== p.from.id) {
    const old = c.partner;
    for (const x of c.items) if (x.paidBy === old) x.paidBy = p.from.id;
    for (const x of c.list) if (x.who === old) x.who = p.from.id;
    delete c.names[old];
  }
  // Se chi manda mi conosceva con un id provvisorio, le sue spese "mie" tornano a me.
  const alias = p.to?.id && p.to.id !== c.me ? p.to.id : null;
  const fix = <T extends SplitItem | ListItem>(x: T): T => {
    if (!alias) return x;
    const y = { ...x };
    if ('paidBy' in y && y.paidBy === alias) (y as SplitItem).paidBy = c.me;
    if ('who' in y && y.who === alias) (y as ListItem).who = c.me;
    return y;
  };
  const fixT = (t: Trade): Trade => (alias ? { ...t, from: t.from === alias ? c.me : t.from, to: t.to === alias ? c.me : t.to } : t);
  p = { ...p, items: (p.items ?? []).map(fix), list: (p.list ?? []).map(fix), trades: (p.trades ?? []).map(fixT) };
  if (c.partner && c.partnerLocal && c.partner !== p.from.id) {
    const old = c.partner;
    c.trades = (c.trades ?? []).map((t) => ({ ...t, from: t.from === old ? p.from.id : t.from, to: t.to === old ? p.from.id : t.to }));
  }
  c.partner = p.from.id;
  c.partnerLocal = false;
  // Canale in tempo reale: se non ne ho uno prendo il suo; se ne abbiamo due diversi,
  // entrambi tengono quello con il nome "più piccolo", così finiamo sullo stesso.
  if (p.room?.topic && p.room.key && (!c.room || (c.room.topic !== p.room.topic && p.room.topic < c.room.topic))) {
    c.room = { topic: p.room.topic, key: p.room.key };
  }
  if (p.from.name) c.names[p.from.id] = p.from.name;
  const before = new Set([...c.items.map((x) => x.id), ...c.list.map((x) => x.id)]);
  const gone = { ...c.gone };
  for (const [k, v] of Object.entries(p.gone ?? {})) gone[k] = Math.max(gone[k] ?? 0, v);
  c.gone = gone;
  c.items = unite(c.items, p.items ?? [], gone).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.at - a.at));
  c.list = unite(c.list, p.list ?? [], gone);
  const oldTrades = new Map((c.trades ?? []).map((t) => [t.id, t.status]));
  c.trades = uniteTrades(c.trades ?? [], p.trades ?? []);
  if (p.coll && (!c.partnerColl || p.coll.at >= c.partnerColl.at)) c.partnerColl = p.coll;
  c.lastGot = Date.now();
  const added = [...c.items, ...c.list].filter((x) => !before.has(x.id)).length + c.trades.filter((t) => oldTrades.get(t.id) !== t.status).length;
  return { ok: true, added, partnerNew };
}

const PREFIX = 'SPUNTA1:';
const toB64 = (u: Uint8Array) => {
  let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
};
const fromB64 = (s: string) => {
  const b = atob(s.replaceAll('-', '+').replaceAll('_', '/') + '==='.slice((s.length + 3) % 4));
  return Uint8Array.from(b, (ch) => ch.charCodeAt(0));
};

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = new Response(new Blob([data as BlobPart]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}

/** Trasforma l'aggiornamento in un codice di testo da mandare per messaggio. */
export async function encodeSync(p: SyncPayload): Promise<string> {
  const raw = new TextEncoder().encode(JSON.stringify(p));
  if (typeof CompressionStream !== 'undefined') return PREFIX + 'z' + toB64(await pipe(raw, new CompressionStream('deflate-raw')));
  return PREFIX + 'j' + toB64(raw);
}

/** Trova il codice dentro un testo incollato (anche con il messaggio intorno) e lo legge. */
export async function decodeSync(text: string): Promise<SyncPayload | null> {
  const m = text.match(/SPUNTA1:([zj])([A-Za-z0-9_-]+)/);
  if (!m) return null;
  try {
    let bytes = fromB64(m[2]);
    if (m[1] === 'z') {
      if (typeof DecompressionStream === 'undefined') return null;
      bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    }
    const p = JSON.parse(new TextDecoder().decode(bytes)) as SyncPayload;
    if (p?.v !== 1 || !p.from?.id || !Array.isArray(p.items) || !Array.isArray(p.list)) return null;
    return p;
  } catch {
    return null;
  }
}
