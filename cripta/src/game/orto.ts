// L'orto del villaggio: otto letti in cui si semina, si annaffia e si raccoglie. Solo regole, senza
// grafica. Il tempo è quello di gioco (`tempo`, come i bauli e le stagioni): le piante crescono anche
// mentre si è lontani, senza che nessuno le aggiorni (si calcola quando si guarda).
//
// In due l'orto è UNO: quello di chi ospita. Chi si è unito manda la sua richiesta, chi ospita decide
// e risponde. Perché niente si duplichi né si perda, nemmeno se cade la linea:
// - ogni richiesta ha un numero suo ed è scritta nel profilo di chi la fa (`sospesi`) PRIMA di partire;
//   il seme esce dal sacchetto in quel momento;
// - chi ospita la esegue una volta sola, salva insieme il letto cambiato e l'esito (`esiti`) e risponde;
//   se la stessa richiesta arriva di nuovo, rimanda lo stesso esito senza rifare niente;
// - chi l'ha fatta, all'esito, mette via il raccolto (o riprende il seme rifiutato) e cancella il
//   sospeso nello stesso salvataggio, poi dice "ricevuto" e chi ospita dimentica l'esito.
import { DAY_SECS, seasonAt, type SeasonId } from './calendar';
import { addItem, stashPut, type Stack } from './items';

export const LETTI = 8;

export interface Coltura {
  id: string;
  name: string;
  /** al plurale, per le scritte ("Carote pronte") */
  nome: string;
  /** cosa si raccoglie (oggetto della bisaccia) */
  item: string;
  /** quanti se ne raccolgono */
  min: number;
  max: number;
  /** secondi di gioco per maturare, a terra bagnata e in stagione */
  secs: number;
  /** stagioni in cui cresce più in fretta */
  stag: SeasonId[];
  /** prezzo di un seme da Ortensia */
  price: number;
  /** colore delle scritte */
  color: string;
}

const MIN = 60;
export const COLTURE: Coltura[] = [
  { id: 'erbe', name: 'Erbe aromatiche', nome: 'Erbe aromatiche', item: 'erbe', min: 2, max: 4, secs: 8 * MIN, stag: ['primavera', 'estate'], price: 3, color: '#a8e070' },
  { id: 'carota', name: 'Carota', nome: 'Carote', item: 'carota', min: 3, max: 4, secs: 11 * MIN, stag: ['primavera', 'autunno'], price: 4, color: '#ffa050' },
  { id: 'cipolla', name: 'Cipolla rossa', nome: 'Cipolle', item: 'cipolla', min: 3, max: 5, secs: 12 * MIN, stag: ['primavera', 'estate'], price: 3, color: '#e88ab8' },
  { id: 'grano', name: 'Grano', nome: 'Grano', item: 'farina', min: 2, max: 4, secs: 14 * MIN, stag: ['estate'], price: 5, color: '#ffe08a' },
  { id: 'fragole', name: 'Fragole', nome: 'Fragole', item: 'fragole', min: 3, max: 5, secs: 15 * MIN, stag: ['primavera'], price: 7, color: '#ff7a8a' },
  { id: 'pomodoro', name: 'Pomodoro', nome: 'Pomodori', item: 'pomodoro', min: 3, max: 5, secs: 16 * MIN, stag: ['estate'], price: 6, color: '#ff6a4a' },
  { id: 'cavolo', name: 'Cavolo nero', nome: 'Cavoli', item: 'cavolo', min: 2, max: 3, secs: 16 * MIN, stag: ['inverno', 'autunno'], price: 5, color: '#8ae0a8' },
  { id: 'zucca', name: 'Zucca', nome: 'Zucche', item: 'zucca', min: 1, max: 2, secs: 22 * MIN, stag: ['autunno'], price: 9, color: '#ffb04a' },
];
export const COLTURA_BY_ID: Record<string, Coltura> = Object.fromEntries(COLTURE.map((c) => [c.id, c]));

/** quanto dura un'annaffiata: poco più di un terzo di giornata */
export const BAGNATO_SECS = 7 * MIN;
/** quanto cresce a terra asciutta (si può dimenticarsene: rallenta e basta, non muore) */
export const K_SECCO = 0.35;
export const K_STAGIONE = 1.25;
export const K_FUORI = 0.75;
/** d'inverno, chi non è pianta d'inverno quasi dorme */
export const K_INVERNO = 0.45;
/** probabilità di ritrovare un seme nel raccolto */
export const SEME_INDIETRO = 0.35;

export interface Letto {
  /** cosa c'è seminato (assente: terra libera) */
  c?: string;
  /** secondi di crescita già fatti */
  g: number;
  /** fino a quando (in `tempo`) la terra resta bagnata */
  w: number;
  /** momento a cui sono aggiornati `g` */
  u: number;
}

export type OpKind = 'semina' | 'acqua' | 'raccolto';
export interface Op {
  /** numero unico della richiesta */
  id: string;
  k: OpKind;
  /** letto (0-7) */
  i: number;
  /** cosa si semina */
  c?: string;
  /** a quale orto è diretta (identità di chi ospita) */
  a: string;
}
export interface Esito {
  ok: boolean;
  why?: string;
  /** raccolto: coltura, quanti, semi ritrovati */
  c?: string;
  n?: number;
  seme?: number;
}

export interface OrtoState {
  /** identità di questo orto (per chi ci lavora da ospite) */
  id: string;
  letti: Letto[];
  /** sacchetto dei semi: coltura → quanti */
  semi: Record<string, number>;
  /** da ospite: richieste partite di cui non si conosce ancora l'esito */
  sospesi: Op[];
  /** da padrone: esiti non ancora ricevuti dall'altro */
  esiti: Record<string, Esito>;
}

export const nuovoLetto = (): Letto => ({ g: 0, w: 0, u: 0 });
export const newId = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1e9).toString(36)}`;

/** L'orto di un profilo (lo crea la prima volta, con un sacchetto di semi in regalo). */
export function orto(p: { orto?: OrtoState }): OrtoState {
  return (p.orto ??= { id: newId(), letti: Array.from({ length: LETTI }, nuovoLetto), semi: { erbe: 3, carota: 3, cipolla: 2 }, sospesi: [], esiti: {} });
}

// ───────────────────────── crescita ─────────────────────────

/** Quanto conta la stagione per una coltura. */
export function kStagione(c: Coltura, s: SeasonId): number {
  if (c.stag.includes(s)) return K_STAGIONE;
  return s === 'inverno' ? K_INVERNO : K_FUORI;
}

/** Crescita accumulata fra `l.u` e `now`: bagnato o asciutto, giorno per giorno secondo la stagione. */
export function crescita(l: Letto, now: number): number {
  const c = l.c ? COLTURA_BY_ID[l.c] : undefined;
  if (!c) return 0;
  let g = l.g;
  let t = l.u;
  while (t < now && g < c.secs) {
    // il prossimo momento in cui cambia qualcosa: fine del bagnato, mezzanotte (la stagione), adesso
    const midnight = (Math.floor(t / DAY_SECS + 0.3) + 1 - 0.3) * DAY_SECS;
    let e = Math.min(now, midnight > t + 1e-6 ? midnight : t + DAY_SECS);
    const wet = l.w > t + 1e-6;
    if (wet) e = Math.min(e, l.w);
    g += (e - t) * (wet ? 1 : K_SECCO) * kStagione(c, seasonAt((t + e) / 2));
    t = e;
  }
  return Math.min(c.secs, g);
}

/** Porta un letto al presente (prima di cambiarlo). */
function avanza(l: Letto, now: number) {
  l.g = crescita(l, now);
  l.u = Math.max(l.u, now);
}

/** Da 0 (appena seminato) a 1 (pronto). */
export function maturo(l: Letto, now: number): number {
  const c = l.c ? COLTURA_BY_ID[l.c] : undefined;
  return c ? Math.min(1, crescita(l, now) / c.secs) : 0;
}
export const pronto = (l: Letto, now: number) => !!l.c && maturo(l, now) >= 1;
export const bagnato = (l: Letto, now: number) => l.w > now;

/** Come si vede: 0 semi, 1 germogli, 2 piante, 3 pronte; -1 letto vuoto. */
export function stadio(l: Letto, now: number): -1 | 0 | 1 | 2 | 3 {
  if (!l.c || !COLTURA_BY_ID[l.c]) return -1;
  const k = maturo(l, now);
  return k >= 1 ? 3 : k >= 0.5 ? 2 : k >= 0.12 ? 1 : 0;
}

/** Secondi di gioco che mancano, se si continua ad annaffiare (0 = pronto). */
export function manca(l: Letto, now: number): number {
  const c = l.c ? COLTURA_BY_ID[l.c] : undefined;
  if (!c) return 0;
  return Math.max(0, (c.secs - crescita(l, now)) / kStagione(c, seasonAt(now)));
}

// ───────────────────────── azioni ─────────────────────────

/** Esegue una richiesta su un orto. Non tocca bisacce né semi: quello lo fa chi l'ha chiesta. */
export function esegui(o: OrtoState, op: Pick<Op, 'k' | 'i' | 'c'>, now: number, rnd: () => number): Esito {
  const l = o.letti[op.i];
  if (!l) return { ok: false, why: 'Questo letto non c’è' };
  if (op.k === 'semina') {
    if (!op.c || !COLTURA_BY_ID[op.c]) return { ok: false, why: 'Semi sconosciuti' };
    if (l.c) return { ok: false, why: 'Qui cresce già qualcosa' };
    l.c = op.c;
    l.g = 0;
    l.u = now;
    return { ok: true };
  }
  if (!l.c) return { ok: false, why: op.k === 'acqua' ? 'Prima ci vuole un seme' : 'Non c’è niente da raccogliere' };
  avanza(l, now);
  const c = COLTURA_BY_ID[l.c];
  if (op.k === 'acqua') {
    if (l.g >= c.secs) return { ok: false, why: 'È già pronto: raccoglilo!' };
    if (l.w > now + BAGNATO_SECS * 0.75) return { ok: false, why: 'La terra è ancora bella bagnata' };
    l.w = now + BAGNATO_SECS;
    return { ok: true };
  }
  if (l.g < c.secs) return { ok: false, why: 'Non è ancora maturo' };
  const n = c.min + Math.floor(rnd() * (c.max - c.min + 1));
  const seme = rnd() < SEME_INDIETRO ? 1 : 0;
  // la terra resta bagnata: si può riseminare subito
  o.letti[op.i] = { g: 0, w: l.w, u: now };
  return { ok: true, c: c.id, n, seme };
}

/** Pioggia sul villaggio: tutti i letti seminati restano bagnati. True se è cambiato qualcosa. */
export function piove(o: OrtoState, now: number): boolean {
  let ch = false;
  for (const l of o.letti) {
    if (!l.c || l.w > now + 90) continue;
    avanza(l, now);
    l.w = now + 180;
    ch = true;
  }
  return ch;
}

type Borse = { orto?: OrtoState; inv: Stack[]; stash: Stack[]; stat: Record<string, number>; coins: number };

export function semi(p: Borse, c: string): number {
  return orto(p).semi[c] ?? 0;
}
export const MAX_SEMI = 99;
/** Compra semi da Ortensia (cassetta accanto ai letti): paga e riceve in un colpo solo. */
export function compraSemi(p: Borse, c: string, n: number): string | null {
  const d = COLTURA_BY_ID[c];
  const o = orto(p);
  if (!d || n <= 0) return 'Semi sconosciuti';
  if ((o.semi[c] ?? 0) + n > MAX_SEMI) return 'Il sacchetto è pieno di questi semi';
  if (p.coins < d.price * n) return `Servono ${d.price * n} monete`;
  p.coins -= d.price * n;
  o.semi[c] = (o.semi[c] ?? 0) + n;
  return null;
}

/** Mette via un raccolto: nella bisaccia e, se è piena, nel forziere di casa. Non si perde niente. */
export function riponi(p: Borse, e: Esito): { item: string; n: number; casa: number } | null {
  const c = e.ok && e.c ? COLTURA_BY_ID[e.c] : undefined;
  if (!c || !e.n) return null;
  const n = Math.max(0, Math.min(20, Math.floor(e.n)));
  const got = addItem(p.inv, c.item, n);
  if (got < n) stashPut(p.stash, c.item, n - got);
  if (e.seme) orto(p).semi[c.id] = Math.min(MAX_SEMI, (orto(p).semi[c.id] ?? 0) + 1);
  p.stat.raccolti = (p.stat.raccolti ?? 0) + 1;
  return { item: c.item, n, casa: n - got };
}

/** Il padrone dell'orto (o chi gioca da solo) fa da sé: seme, letto e bisaccia nello stesso salvataggio. */
export function faiDaSe(p: Borse, op: Pick<Op, 'k' | 'i' | 'c'>, now: number, rnd: () => number): Esito & { dove?: { item: string; n: number; casa: number } } {
  const o = orto(p);
  if (op.k === 'semina' && !(o.semi[op.c ?? ''] > 0)) return { ok: false, why: 'Non hai questi semi' };
  const e = esegui(o, op, now, rnd);
  if (!e.ok) return e;
  if (op.k === 'semina') togliSeme(o, op.c!);
  if (op.k === 'raccolto') return { ...e, dove: riponi(p, e) ?? undefined };
  return e;
}
function togliSeme(o: OrtoState, c: string) {
  o.semi[c] -= 1;
  if (o.semi[c] <= 0) delete o.semi[c];
}

// ───────────────────────── in due ─────────────────────────

/** Chi si è unito prepara la richiesta: il seme esce dal sacchetto e il sospeso entra nel profilo. */
export function chiedi(p: Borse, a: string, op: Pick<Op, 'k' | 'i' | 'c'>): Op | string {
  const o = orto(p);
  if (o.sospesi.length >= 24) return 'Troppe richieste in sospeso: aspetta un attimo';
  if (o.sospesi.some((q) => q.a === a && q.i === op.i)) return 'Un attimo: stai già lavorando qui';
  if (op.k === 'semina') {
    if (!op.c || !(o.semi[op.c] > 0)) return 'Non hai questi semi';
    togliSeme(o, op.c);
  }
  const q: Op = { id: newId(), k: op.k, i: op.i, a, ...(op.c ? { c: op.c } : {}) };
  o.sospesi.push(q);
  return q;
}

/** Chi ospita: una richiesta arrivata dalla rete. La stessa richiesta due volte dà lo stesso esito. */
export function rispondi(o: OrtoState, op: Op, now: number, rnd: () => number): { e: Esito; nuovo: boolean } {
  const old = o.esiti[op.id];
  if (old) return { e: old, nuovo: false };
  const e = esegui(o, op, now, rnd);
  o.esiti[op.id] = e;
  // memoria corta: chi non si fa più vivo non riempie il salvataggio (le richieste restano poche)
  const k = Object.keys(o.esiti);
  if (k.length > 60) delete o.esiti[k[0]];
  return { e, nuovo: true };
}

/** Chi si è unito: è arrivato l'esito. Null se quella richiesta era già chiusa (messaggio doppio). */
export function chiudi(p: Borse, id: string, e: Esito): { op: Op; dove: ReturnType<typeof riponi> } | null {
  const o = orto(p);
  const k = o.sospesi.findIndex((q) => q.id === id);
  if (k < 0) return null;
  const [op] = o.sospesi.splice(k, 1);
  if (op.k === 'semina' && !e.ok && op.c) o.semi[op.c] = Math.min(MAX_SEMI, (o.semi[op.c] ?? 0) + 1);
  return { op, dove: op.k === 'raccolto' && e.ok ? riponi(p, e) : null };
}

/** Messaggi fra i due giocatori. */
export type OrtoMsg =
  /** chi ospita: ecco l'orto com'è adesso */
  | { k: 'letti'; id: string; l: Letto[] }
  /** chi si è unito: fai questo */
  | { k: 'fai'; op: Op }
  | { k: 'esito'; id: string; e: Esito }
  /** esito ricevuto e salvato: si può dimenticare */
  | { k: 'ricevuto'; id: string }
  /** chi si è unito vuole rivedere l'orto */
  | { k: 'mostra' };

// ───────────────────────── pulizia ─────────────────────────

const fin = (v: unknown): v is number => typeof v === 'number' && isFinite(v);
const str = (v: unknown, n = 40): v is string => typeof v === 'string' && v.length > 0 && v.length <= n;

export function cleanLetti(raw: unknown): Letto[] {
  const a = Array.isArray(raw) ? raw : [];
  return Array.from({ length: LETTI }, (_, i) => {
    const l = a[i] as Partial<Letto> | undefined;
    if (!l || typeof l !== 'object') return nuovoLetto();
    const out: Letto = { g: fin(l.g) ? Math.max(0, l.g) : 0, w: fin(l.w) ? Math.max(0, l.w) : 0, u: fin(l.u) ? Math.max(0, l.u) : 0 };
    if (str(l.c) && COLTURA_BY_ID[l.c]) out.c = l.c;
    return out;
  });
}
export function cleanEsito(raw: unknown): Esito | null {
  const e = raw as Partial<Esito> | null;
  if (!e || typeof e !== 'object' || typeof e.ok !== 'boolean') return null;
  const out: Esito = { ok: e.ok };
  if (str(e.why, 80)) out.why = e.why.replace(/[<>]/g, '');
  if (str(e.c) && COLTURA_BY_ID[e.c]) {
    out.c = e.c;
    out.n = fin(e.n) ? Math.max(0, Math.min(COLTURA_BY_ID[e.c].max, Math.floor(e.n))) : 0;
    out.seme = e.seme ? 1 : 0;
  }
  return out;
}
export function cleanOp(raw: unknown): Op | null {
  const q = raw as Partial<Op> | null;
  if (!q || typeof q !== 'object' || !str(q.id) || !str(q.a) || !fin(q.i) || q.i < 0 || q.i >= LETTI || q.i % 1) return null;
  if (q.k !== 'semina' && q.k !== 'acqua' && q.k !== 'raccolto') return null;
  if (q.k === 'semina' && !(str(q.c) && COLTURA_BY_ID[q.c])) return null;
  return { id: q.id, k: q.k, i: q.i, a: q.a, ...(q.k === 'semina' ? { c: q.c } : {}) };
}

/** L'orto letto dal salvataggio. Undefined se non c'era: nasce la prima volta che serve. */
export function cleanOrto(raw: unknown, tempo: number): OrtoState | undefined {
  const r = raw as Partial<OrtoState> | null | undefined;
  if (!r || typeof r !== 'object' || Array.isArray(r)) return undefined;
  const semi: Record<string, number> = {};
  for (const [k, v] of Object.entries(r.semi && typeof r.semi === 'object' ? r.semi : {})) if (COLTURA_BY_ID[k] && fin(v) && v >= 1) semi[k] = Math.min(MAX_SEMI, Math.floor(v));
  const esiti: Record<string, Esito> = {};
  for (const [k, v] of Object.entries(r.esiti && typeof r.esiti === 'object' ? r.esiti : {}).slice(-60)) {
    const e = cleanEsito(v);
    if (e && str(k)) esiti[k] = e;
  }
  const letti = cleanLetti(r.letti);
  // un tempo nel futuro (salvataggio di un'altra partita) bloccherebbe la crescita
  for (const l of letti) {
    l.u = Math.min(l.u, tempo);
    l.w = Math.min(l.w, tempo + BAGNATO_SECS);
  }
  return { id: str(r.id) ? r.id : newId(), letti, semi, sospesi: (Array.isArray(r.sospesi) ? r.sospesi : []).map(cleanOp).filter((x): x is Op => !!x).slice(-24), esiti };
}
