// Scambi fra i due giocatori: regole e protocollo, niente grafica (la finestra è ui/scambi.ts, gli
// agganci al gioco in src/scambio.ts).
//
// ── Perché non si perde e non si duplica niente ──
// I due profili stanno su due telefoni diversi, e uno dei due può sparire in qualsiasi momento.
// Lo scambio si chiude in due tempi, con tutto scritto nel salvataggio PRIMA di dirlo all'altro:
//
//   1. entrambi confermano la STESSA versione delle due offerte (ogni modifica annulla le conferme);
//   2. chi ospita (il "coordinatore") manda `prepara`: niente è ancora cambiato;
//   3. chi si è unito controlla, toglie dalla bisaccia ciò che dà e lo mette in `scambi.sospesi`
//      (un pacco sigillato nel suo salvataggio), salva e risponde `pronto`;
//   4. chi ospita, con UN solo salvataggio, dà la sua parte, prende l'altra e segna lo scambio in
//      `scambi.fatti`: da qui lo scambio è avvenuto. Risponde `fatto`;
//   5. chi si è unito apre il pacco: prende la sua parte, con un solo salvataggio.
//
// Se cade tutto prima del 4 chi ospita non sa niente di quello scambio: risponde `annullato` e il
// pacco torna indietro. Se cade dopo il 4, lo trova in `fatti` e risponde `fatto`. Nel mezzo il
// pacco resta al sicuro nel salvataggio e si risolve da solo appena i due si ricollegano: non lo si
// può riaprire da soli, perché da soli non si può sapere se l'altro ha già ricevuto la sua parte.
import { GEAR_BY_ID, SLOTS } from './gear';
import { FISH_DEF, reconcileBag } from './fish';
import { INV_SLOTS, ITEM_BY_ID, addItem, countItem, removeItem, roomFor, stashPut, type Stack } from './items';
import { MAT_CAP, addMat, isMat, matCount, takeMats } from './materials';
import type { Profile } from './save';

/** Quello che uno mette sul banco. */
export interface Offer {
  coins: number;
  /** una pila per tipo, al massimo MAX_PILE */
  items: Stack[];
  /** peso dei pesci offerti (i più piccoli della cesta), così non cambiano peso passando di mano */
  kg?: Record<string, number[]>;
}

/** Un pacco sigillato: tolto dalla bisaccia, in attesa di sapere da chi ospitava se lo scambio è avvenuto. */
export interface Sospeso {
  id: string;
  /** identità di chi ospitava: solo lui sa com'è andata */
  con: string;
  nome: string;
  dai: Offer;
  prendi: Offer;
}

export interface ScambiState {
  /** identità di questo salvataggio (a caso, non dice niente del giocatore) */
  io: string;
  sospesi?: Sospeso[];
  /** scambi chiusi da qui come coordinatore: `ok` quando l'altro ha confermato di aver ricevuto */
  fatti?: { id: string; ok?: true }[];
  /** cose ricevute che non sono entrate da nessuna parte (sacca piena, pezzo già posseduto) */
  resto?: Stack[];
}

export const MAX_PILE = 6;
export const MAX_COINS = 9_999_999;
/** dopo una modifica dell'altro bisogna guardare: il tasto Conferma si riaccende dopo un attimo */
export const LOOK_MS = 1300;
export const INVITE_MS = 30000;
export const PREP_MS = 12000;
const ASK_MS = 2000;
/** scambi già ricevuti dall'altro che si ricordano comunque (i non ricevuti non si buttano mai) */
const KEEP_OK = 100;
const MAX_FATTI = 600;
const MAX_SOSPESI = 20;

export const emptyOffer = (): Offer => ({ coins: 0, items: [] });
export const isEmpty = (o: Offer) => o.coins <= 0 && !o.items.length;
const copyOffer = (o: Offer): Offer => JSON.parse(JSON.stringify(o)) as Offer;

export function newId(): string {
  const a = new Uint32Array(3);
  globalThis.crypto.getRandomValues(a);
  return [...a].map((v) => v.toString(36).padStart(7, '0')).join('');
}

/** Si scambiano oggetti della bisaccia, armature e materiali. Le pozioni rosse sono già in comune. */
export const tradable = (id: string) => !!ITEM_BY_ID[id] && id !== 'pozione';
const perOffer = (id: string) => (GEAR_BY_ID[id] ? 1 : isMat(id) ? MAT_CAP : INV_SLOTS * (ITEM_BY_ID[id]?.stack ?? 1));

export function have(p: Profile, id: string): number {
  return isMat(id) ? matCount(p, id) : countItem(p.inv, id);
}

/**
 * Un'offerta arrivata dalla rete: o è fatta bene o si rifiuta tutta (null). Interi, tipi conosciuti,
 * una pila per tipo, quantità possibili, pesi da pesce vero.
 */
export function readOffer(raw: unknown): Offer | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.coins !== 'number' || !Number.isInteger(r.coins) || r.coins < 0 || r.coins > MAX_COINS) return null;
  if (!Array.isArray(r.items) || r.items.length > MAX_PILE) return null;
  const items: Stack[] = [];
  for (const s of r.items as unknown[]) {
    const { id, n } = (s ?? {}) as Partial<Stack>;
    if (typeof id !== 'string' || !Object.hasOwn(ITEM_BY_ID, id) || !tradable(id)) return null;
    if (typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > perOffer(id)) return null;
    if (items.some((x) => x.id === id)) return null;
    items.push({ id, n });
  }
  const out: Offer = { coins: r.coins, items };
  if (r.kg !== undefined) {
    if (!r.kg || typeof r.kg !== 'object' || Array.isArray(r.kg)) return null;
    const kg: Record<string, number[]> = {};
    for (const [id, l] of Object.entries(r.kg as Record<string, unknown>)) {
      const f = Object.hasOwn(FISH_DEF, id) ? FISH_DEF[id] : undefined;
      const s = items.find((x) => x.id === id);
      if (!f || !s || !Array.isArray(l) || l.length > s.n) return null;
      if (!l.every((k) => typeof k === 'number' && Number.isFinite(k) && k >= f.min && k <= f.max)) return null;
      kg[id] = [...(l as number[])].sort((a, b) => a - b);
    }
    if (Object.keys(kg).length) out.kg = kg;
  }
  return out;
}

/** Forma unica di un'offerta: due offerte sono la stessa se e solo se hanno la stessa forma. */
export function canon(o: Offer): string {
  const by = <T>(a: [string, T], b: [string, T]) => (a[0] < b[0] ? -1 : 1);
  return JSON.stringify([o.coins, o.items.map((s): [string, number] => [s.id, s.n]).sort(by), Object.entries(o.kg ?? {}).sort(by)]);
}

/** I pesi dei pesci che si danno: i più piccoli della cesta (i grossi restano a chi li ha presi). */
export function weigh(p: Profile, o: Offer): Offer {
  const kg: Record<string, number[]> = {};
  if (o.items.some((s) => FISH_DEF[s.id])) {
    const bag = reconcileBag(p.cesta ?? [], p.inv);
    for (const s of o.items) if (FISH_DEF[s.id]) kg[s.id] = bag.filter((c) => c.id === s.id).map((c) => Math.max(FISH_DEF[c.id].min, Math.min(FISH_DEF[c.id].max, c.kg))).sort((a, b) => a - b).slice(0, s.n);
  }
  const out: Offer = { coins: o.coins, items: o.items.map((s) => ({ ...s })) };
  if (Object.keys(kg).length) out.kg = kg;
  return out;
}

/** Cosa manca per dare questa offerta (null: c'è tutto). */
export function missing(p: Profile, o: Offer): string | null {
  if (p.coins < o.coins) return 'Non hai più tutte quelle monete';
  for (const s of o.items) if (have(p, s.id) < s.n) return `Non hai più ${ITEM_BY_ID[s.id].name} ×${s.n}`;
  return null;
}

const ownsGear = (p: Profile, id: string) => countItem(p.inv, id) > 0 || p.stash.some((s) => s.id === id) || Object.values(p.heroes).some((h) => SLOTS.some((k) => h[k] === id));

/** Perché ciò che si riceve non entra (contando il posto che si libera dando). null: entra tutto. */
export function blocked(p: Profile, dai: Offer, prendi: Offer): string | null {
  const inv = p.inv.map((s) => ({ ...s }));
  for (const s of dai.items) if (!isMat(s.id)) removeItem(inv, s.id, Math.min(s.n, countItem(inv, s.id)));
  for (const s of prendi.items) {
    const name = ITEM_BY_ID[s.id].name;
    if (isMat(s.id)) {
      const given = dai.items.find((x) => x.id === s.id)?.n ?? 0;
      if (matCount(p, s.id) - given + s.n > MAT_CAP) return `La sacca dei materiali è piena di ${name}`;
    } else if (GEAR_BY_ID[s.id] && ownsGear(p, s.id)) return `Hai già ${name}: di ogni pezzo se ne tiene uno`;
    else if (roomFor(inv, s.id) < s.n) return 'La bisaccia è piena: libera qualche casella';
    else addItem(inv, s.id, s.n);
  }
  if (p.coins - dai.coins + prendi.coins > Number.MAX_SAFE_INTEGER) return 'Il borsello è pieno';
  return null;
}

function take(p: Profile, o: Offer) {
  p.coins -= o.coins;
  if (o.kg) {
    const bag = reconcileBag(p.cesta ?? [], p.inv);
    for (const [id, l] of Object.entries(o.kg))
      for (const kg of l) {
        const i = bag.findIndex((c) => c.id === id && c.kg === kg);
        if (i >= 0) bag.splice(i, 1);
      }
    p.cesta = bag;
  }
  for (const s of o.items) {
    if (isMat(s.id)) takeMats(p, { [s.id]: s.n });
    else removeItem(p.inv, s.id, s.n);
    // un'armatura ceduta non è più tua: la si può ritrovare
    if (GEAR_BY_ID[s.id]) p.gear = p.gear.filter((g) => g !== s.id);
  }
}

/** Dà gli oggetti: bisaccia o sacca, poi il forziere di casa; ciò che ancora non entra resta da ritirare. */
function put(p: Profile, items: readonly Stack[]): Stack[] {
  const left: Stack[] = [];
  for (const s of items) {
    if (isMat(s.id)) {
      const k = addMat(p, s.id, s.n);
      if (k < s.n) left.push({ id: s.id, n: s.n - k });
    } else if (GEAR_BY_ID[s.id]) {
      if (ownsGear(p, s.id)) left.push({ ...s });
      else {
        if (!addItem(p.inv, s.id, 1)) stashPut(p.stash, s.id, 1);
        if (!p.gear.includes(s.id)) p.gear.push(s.id);
      }
    } else {
      const k = addItem(p.inv, s.id, s.n);
      if (k < s.n) stashPut(p.stash, s.id, s.n - k);
    }
  }
  return left;
}

function give(p: Profile, o: Offer) {
  p.coins += o.coins;
  const bag = o.kg ? reconcileBag(p.cesta ?? [], p.inv) : null;
  const left = put(p, o.items);
  if (bag && o.kg) p.cesta = [...bag, ...Object.entries(o.kg).flatMap(([id, l]) => l.map((kg) => ({ id, kg })))];
  if (left.length) {
    const r = (scambi(p).resto ??= []);
    for (const s of left) {
      const x = r.find((y) => y.id === s.id);
      if (x) x.n += s.n;
      else r.push(s);
    }
  }
}

/** Riprova a consegnare ciò che non entrava; true se qualcosa è entrato. */
export function ritira(p: Profile): boolean {
  const r = p.scambi?.resto;
  if (!r?.length) return false;
  const left = put(p, r);
  const moved = r.reduce((a, s) => a + s.n, 0) !== left.reduce((a, s) => a + s.n, 0);
  if (left.length) p.scambi!.resto = left;
  else delete p.scambi!.resto;
  return moved;
}

export function scambi(p: Profile): ScambiState {
  return (p.scambi ??= { io: newId() });
}

type Shot = Pick<Profile, 'coins' | 'inv' | 'stash' | 'mat' | 'gear' | 'cesta' | 'scambi'>;
const KEYS = ['coins', 'inv', 'stash', 'mat', 'gear', 'cesta', 'scambi'] as const;
const shot = (p: Profile): string => JSON.stringify(Object.fromEntries(KEYS.map((k) => [k, p[k]])));
function restore(p: Profile, s: string) {
  const o = JSON.parse(s) as Shot;
  for (const k of KEYS) {
    if (o[k] === undefined) delete (p as Partial<Shot>)[k];
    else (p as unknown as Record<string, unknown>)[k] = o[k];
  }
}
/** Cambia il profilo e lo salva in un colpo solo: se il salvataggio non riesce non è successo niente. */
function atomic(p: Profile, save: () => boolean, change: () => void): boolean {
  const s = shot(p);
  try {
    change();
    if (save()) return true;
  } catch {
    /* si rimette tutto com'era */
  }
  restore(p, s);
  return false;
}

/** Pulizia al caricamento. I pacchi in sospeso valgono oggetti veri: si buttano solo se illeggibili. */
export function cleanScambi(raw: unknown): ScambiState | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const r = raw as Record<string, unknown>;
  const str = (v: unknown, max = 60): v is string => typeof v === 'string' && v.length > 0 && v.length <= max;
  const out: ScambiState = { io: str(r.io) ? r.io : newId() };
  const sospesi: Sospeso[] = [];
  if (Array.isArray(r.sospesi))
    for (const s of r.sospesi as Partial<Sospeso>[]) {
      const dai = readOffer(s?.dai);
      const prendi = readOffer(s?.prendi);
      if (!s || !str(s.id) || !str(s.con) || !dai || !prendi || sospesi.some((x) => x.id === s.id)) continue;
      sospesi.push({ id: s.id, con: s.con, nome: typeof s.nome === 'string' ? s.nome.replace(/[<>]/g, '').slice(0, 12) : '', dai, prendi });
    }
  if (sospesi.length) out.sospesi = sospesi;
  if (Array.isArray(r.fatti)) {
    const f = (r.fatti as { id?: unknown; ok?: unknown }[]).filter((x) => x && str(x.id)).map((x) => (x.ok === true ? { id: x.id as string, ok: true as const } : { id: x.id as string }));
    if (f.length) out.fatti = f;
  }
  if (Array.isArray(r.resto)) {
    const l = (r.resto as Partial<Stack>[]).filter((s) => s && str(s.id) && tradable(s.id!) && Number.isInteger(s.n) && s.n! > 0).map((s) => ({ id: s.id!, n: s.n! }));
    if (l.length) out.resto = l;
  }
  return out;
}

// ───────────────────────── il banco: inviti, offerte, conferme e chiusura ─────────────────────────

export type TradeMsg =
  /** chi sono; `ask`: mi sono (ri)collegato, presentati anche tu e chiudi il banco di prima */
  | { k: 'io'; io: string; ask?: true }
  | { k: 'apri'; sid: string }
  | { k: 'si'; sid: string }
  | { k: 'no'; sid: string; why?: 'no' | 'occupato' }
  | { k: 'chiudi'; sid: string }
  | { k: 'offerta'; sid: string; v: number; o: Offer }
  /** confermo la mia versione `mio` in cambio della tua versione `tuo` */
  | { k: 'conferma'; sid: string; mio: number; tuo: number }
  | { k: 'ripensa'; sid: string }
  | { k: 'prepara'; sid: string; id: string; con: string; mio: number; tuo: number; dai: Offer; prendi: Offer }
  | { k: 'pronto'; id: string }
  | { k: 'fatto'; id: string }
  | { k: 'annullato'; id: string }
  | { k: 'chiedi'; id: string; con: string }
  | { k: 'ricevuto'; id: string };

/**
 * chiuso · invito (ho chiesto) · invitato (mi hanno chiesto) · aperto (si compongono le offerte) ·
 * chiusura (tutti e due hanno confermato: non si tocca più niente finché non si sa l'esito)
 */
export type Phase = 'chiuso' | 'invito' | 'invitato' | 'aperto' | 'chiusura';

export interface BancoHost {
  p: Profile;
  /** scrive il profilo; false se non è riuscito */
  save(): boolean;
  /** false se il messaggio non è partito */
  send(m: TradeMsg): boolean;
  /** chi ospita coordina la chiusura */
  coord(): boolean;
  peerName(): string;
  /** mette nel profilo le monete ancora in giro nel mondo */
  flush(): void;
  /** si può rispondere a un invito adesso? (sennò: occupato) */
  free(): boolean;
  /** qualcosa è cambiato: la finestra si ridisegna */
  changed(): void;
  /** lo scambio è andato a buon fine */
  done(dai: Offer, prendi: Offer, nome: string): void;
  /** una notizia da dire al giocatore */
  say(text: string, bad?: boolean): void;
  now(): number;
}

export class Banco {
  phase: Phase = 'chiuso';
  mine: Offer = emptyOffer();
  theirs: Offer = emptyOffer();
  okMine = false;
  okTheirs = false;
  /** momento dell'ultima modifica dell'altro (per dare il tempo di guardarla) */
  theirsAt = -1e9;
  private sid = '';
  private mineV = 0;
  private theirsV = 0;
  private peerIo = '';
  /** solo chi ospita: lo scambio proposto e non ancora deciso */
  private tx: { id: string; dai: Offer; prendi: Offer; at: number } | null = null;
  private at = 0;
  private askAt = -1e9;
  private restAt = 0;
  private hush = -1e9;

  constructor(private h: BancoHost) {}

  get sospesi(): readonly Sospeso[] {
    return this.h.p.scambi?.sospesi ?? [];
  }

  // ── collegamento ──

  /** Collegati (o ricollegati): ci si presenta e si chiude ciò che era rimasto in sospeso. */
  connected() {
    const had = !!this.h.p.scambi;
    const io = scambi(this.h.p).io;
    if (!had) this.h.save();
    this.askAt = -1e9;
    this.h.send({ k: 'io', io, ask: true });
  }

  /** La rete è caduta (o l'altro è uscito): il banco si chiude, niente è andato perso. */
  lost() {
    this.peerIo = '';
    this.drop();
  }

  private drop() {
    const was = this.phase;
    const waiting = !this.h.coord() && was === 'chiusura' && this.sospesi.length > 0;
    this.tx = null;
    this.reset();
    if (was === 'chiuso') return;
    this.h.say(waiting ? 'Collegamento caduto durante lo scambio: il tuo pacco è al sicuro e si sistema appena vi ricollegate' : 'Scambio annullato: il collegamento è caduto. Non hai perso niente', true);
    this.h.changed();
  }

  private reset() {
    this.phase = 'chiuso';
    this.sid = '';
    this.mine = emptyOffer();
    this.theirs = emptyOffer();
    this.mineV = this.theirsV = 0;
    this.okMine = this.okTheirs = false;
    this.theirsAt = -1e9;
  }

  private open(sid: string) {
    this.reset();
    this.sid = sid;
    this.phase = 'aperto';
    this.h.flush();
    this.h.changed();
  }

  // ── inviti ──

  invite(): boolean {
    if (this.phase !== 'chiuso') return false;
    this.sid = newId();
    if (!this.h.send({ k: 'apri', sid: this.sid })) {
      this.sid = '';
      this.h.say('La rete è instabile: riprova fra un attimo', true);
      return false;
    }
    this.phase = 'invito';
    this.at = this.h.now();
    this.h.changed();
    return true;
  }

  accept() {
    if (this.phase !== 'invitato') return;
    const sid = this.sid;
    if (this.h.send({ k: 'si', sid })) this.open(sid);
    else this.close();
  }

  refuse() {
    if (this.phase !== 'invitato') return;
    this.h.send({ k: 'no', sid: this.sid, why: 'no' });
    this.hush = this.h.now() + 8000;
    this.reset();
    this.h.changed();
  }

  /** Chiude il banco. Durante la chiusura dello scambio non si può: l'esito arriva da solo. */
  close(): boolean {
    if (this.phase === 'chiusura') return false;
    if (this.phase === 'chiuso') return true;
    this.h.send({ k: 'chiudi', sid: this.sid });
    this.reset();
    this.h.changed();
    return true;
  }

  // ── offerte ──

  /** Cambia la mia offerta: quello che non ho si taglia. Annulla le conferme di tutti e due. */
  set(id: string | 'monete', n: number): string | null {
    if (this.phase !== 'aperto') return 'Adesso non si può cambiare';
    const p = this.h.p;
    n = Math.max(0, Math.floor(Number.isFinite(n) ? n : 0));
    const next = copyOffer(this.mine);
    if (id === 'monete') next.coins = Math.min(n, Math.max(0, Math.floor(p.coins)), MAX_COINS);
    else {
      if (!tradable(id)) return 'Questo non si scambia';
      n = Math.min(n, have(p, id), perOffer(id));
      const i = next.items.findIndex((s) => s.id === id);
      if (i >= 0) {
        if (n) next.items[i].n = n;
        else next.items.splice(i, 1);
      } else if (n) {
        if (next.items.length >= MAX_PILE) return `Al massimo ${MAX_PILE} tipi di oggetti per volta`;
        next.items.push({ id, n });
      }
    }
    const o = weigh(p, next);
    if (canon(o) === canon(this.mine)) return null;
    this.mine = o;
    this.mineV++;
    this.okMine = this.okTheirs = false;
    if (!this.h.send({ k: 'offerta', sid: this.sid, v: this.mineV, o })) this.drop();
    else this.h.changed();
    return null;
  }

  amount(id: string | 'monete'): number {
    return id === 'monete' ? this.mine.coins : (this.mine.items.find((s) => s.id === id)?.n ?? 0);
  }

  /** Perché non si può confermare adesso (null: si può). */
  why(): string | null {
    if (this.phase !== 'aperto') return 'Un attimo…';
    if (isEmpty(this.mine) && isEmpty(this.theirs)) return 'Mettete qualcosa sul banco';
    return missing(this.h.p, this.mine) ?? blocked(this.h.p, this.mine, this.theirs) ?? (this.sospesi.length >= MAX_SOSPESI || (this.h.p.scambi?.fatti?.length ?? 0) >= MAX_FATTI ? 'Troppi scambi in sospeso: ricollegatevi con chi li aspetta' : null);
  }

  /** L'offerta dell'altro è appena cambiata: prima la si guarda. */
  looking(): boolean {
    return this.h.now() - this.theirsAt < LOOK_MS;
  }

  confirm(): string | null {
    if (this.okMine) return null;
    if (this.looking()) return 'L’offerta è appena cambiata: guardala bene';
    this.h.flush();
    const why = this.why();
    if (why) return why;
    this.okMine = true;
    if (!this.h.send({ k: 'conferma', sid: this.sid, mio: this.mineV, tuo: this.theirsV })) {
      this.drop();
      return null;
    }
    this.h.changed();
    this.maybeStart();
    return null;
  }

  rethink() {
    if (this.phase !== 'aperto' || !this.okMine) return;
    this.okMine = false;
    this.h.send({ k: 'ripensa', sid: this.sid });
    this.h.changed();
  }

  // ── chiusura ──

  /** Chi ospita, con le due conferme in mano, propone la chiusura. Qui non cambia ancora niente. */
  private maybeStart() {
    if (!this.h.coord() || this.phase !== 'aperto' || !this.okMine || !this.okTheirs) return;
    this.h.flush();
    const why = this.why();
    if (why) return this.undo(why);
    const tx = { id: newId(), dai: copyOffer(this.mine), prendi: copyOffer(this.theirs), at: this.h.now() };
    this.tx = tx;
    this.phase = 'chiusura';
    if (!this.h.send({ k: 'prepara', sid: this.sid, id: tx.id, con: scambi(this.h.p).io, mio: this.mineV, tuo: this.theirsV, dai: tx.dai, prendi: tx.prendi })) return this.drop();
    this.h.changed();
  }

  /** Si torna a comporre le offerte: le conferme cadono. */
  private undo(why: string) {
    this.tx = null;
    // il banco dell'altro non c'è più (si è ricollegato nel mezzo): si chiude anche il nostro
    if (!this.sid) this.reset();
    else this.phase = 'aperto';
    this.okMine = this.okTheirs = false;
    this.h.say(why, true);
    this.h.changed();
  }

  private finish(dai: Offer, prendi: Offer, nome: string) {
    this.reset();
    // prima la notizia (la finestra ha ancora le due offerte davanti e le fa volare), poi si ridisegna
    this.h.done(dai, prendi, nome);
    this.h.changed();
  }

  private onPrepare(m: Extract<TradeMsg, { k: 'prepara' }>) {
    if (typeof m.id !== 'string' || !m.id || m.id.length > 60) return;
    const no = (why: string) => {
      this.h.send({ k: 'annullato', id: m.id });
      if (this.phase === 'aperto') this.undo(why);
    };
    const p = this.h.p;
    const dai = readOffer(m.dai);
    const prendi = readOffer(m.prendi);
    if (p.scambi?.sospesi?.some((s) => s.id === m.id)) return;
    // deve essere esattamente lo scambio che ho confermato, con chi credo di avere davanti
    if (this.h.coord() || this.phase !== 'aperto' || m.sid !== this.sid || !this.okMine || !this.peerIo || m.con !== this.peerIo) return no('Scambio annullato: riprova');
    if (m.mio !== this.theirsV || m.tuo !== this.mineV || !dai || !prendi || canon(dai) !== canon(this.theirs) || canon(prendi) !== canon(this.mine)) return no('L’offerta è cambiata: guardala e conferma di nuovo');
    this.h.flush();
    const why = this.why();
    if (why) return no(why);
    const pacco: Sospeso = { id: m.id, con: this.peerIo, nome: this.h.peerName(), dai: copyOffer(this.mine), prendi: copyOffer(this.theirs) };
    const ok = atomic(p, this.h.save, () => {
      take(p, pacco.dai);
      (scambi(p).sospesi ??= []).push(pacco);
    });
    if (!ok) return no('Non riesco a salvare: scambio annullato, non hai perso niente');
    this.phase = 'chiusura';
    this.askAt = this.h.now();
    this.h.send({ k: 'pronto', id: m.id });
    this.h.changed();
  }

  private onReady(id: string) {
    const p = this.h.p;
    const tx = this.tx;
    if (!tx || tx.id !== id) return this.answer(id, true);
    this.h.flush();
    const fail = (why: string) => {
      this.h.send({ k: 'annullato', id });
      this.undo(why);
    };
    const why = missing(p, tx.dai) ?? blocked(p, tx.dai, tx.prendi);
    if (why) return fail(why);
    // QUI lo scambio avviene (o no): una sola scrittura del salvataggio
    const ok = atomic(p, this.h.save, () => {
      take(p, tx.dai);
      give(p, tx.prendi);
      const f = (scambi(p).fatti ??= []);
      f.push({ id });
      const old = f.filter((x) => x.ok);
      if (old.length > KEEP_OK) f.splice(f.indexOf(old[0]), 1);
    });
    if (!ok) return fail('Non riesco a salvare: scambio annullato, non hai perso niente');
    this.tx = null;
    this.h.send({ k: 'fatto', id });
    this.finish(tx.dai, tx.prendi, this.h.peerName());
  }

  /** Com'è andato uno scambio: lo so solo se l'ho coordinato io (`mine`) o se è fra quelli fatti. */
  private answer(id: string, mine: boolean) {
    if (this.h.p.scambi?.fatti?.some((x) => x.id === id)) this.h.send({ k: 'fatto', id });
    else if (mine) {
      if (this.tx?.id === id) {
        // l'altro chiede dopo aver perso il filo: quello scambio non si farà più
        this.h.send({ k: 'annullato', id });
        this.undo('Scambio annullato: riprova');
      } else this.h.send({ k: 'annullato', id });
    }
  }

  private onOutcome(id: string, ok: boolean) {
    const p = this.h.p;
    const s = p.scambi?.sospesi?.find((x) => x.id === id);
    if (!s) {
      // chi ospita: l'altro ha rifiutato di preparare
      if (!ok && this.tx?.id === id) this.undo(`${this.h.peerName()} non può chiudere questo scambio: ricontrollate le offerte`);
      return;
    }
    // l'esito lo dice solo chi coordinava quello scambio
    if (s.con !== this.peerIo) return;
    const live = this.phase === 'chiusura';
    const open = () => {
      p.scambi!.sospesi = p.scambi!.sospesi!.filter((x) => x.id !== id);
      if (!p.scambi!.sospesi.length) delete p.scambi!.sospesi;
      give(p, ok ? s.prendi : s.dai);
    };
    // non si riesce a salvare: il pacco resta chiuso e si richiede fra poco
    if (!atomic(p, this.h.save, open)) return;
    if (ok) this.h.send({ k: 'ricevuto', id });
    if (ok) {
      if (live) this.finish(s.dai, s.prendi, s.nome);
      else {
        this.h.done(s.dai, s.prendi, s.nome);
        this.h.changed();
      }
    } else if (live) this.undo('Scambio non riuscito: le tue cose sono tornate nella bisaccia');
    else {
      this.h.say(`Lo scambio in sospeso con ${s.nome || 'l’amico'} non si è fatto: le tue cose sono tornate da te`);
      this.h.changed();
    }
  }

  // ── messaggi ──

  on(raw: unknown) {
    if (!raw || typeof raw !== 'object') return;
    const m = raw as TradeMsg;
    const here = 'sid' in m && typeof m.sid === 'string' && m.sid !== '' && m.sid === this.sid;
    // parla di un banco che qui non c'è più: glielo si dice, sennò aspetterebbe per niente
    if (!here && (m.k === 'offerta' || m.k === 'conferma') && typeof m.sid === 'string') {
      this.h.send({ k: 'chiudi', sid: m.sid.slice(0, 60) });
      return;
    }
    switch (m.k) {
      case 'io': {
        if (typeof m.io !== 'string' || !m.io || m.io.length > 60) return;
        const s = scambi(this.h.p);
        // due copie dello stesso salvataggio: chi si è unito prende un'identità nuova
        if (m.io === s.io && !this.h.coord()) {
          s.io = newId();
          this.h.save();
          this.h.send({ k: 'io', io: s.io });
        }
        this.peerIo = m.io;
        this.askAt = -1e9;
        if (m.ask) {
          this.h.send({ k: 'io', io: s.io });
          // l'altro ha ricominciato da capo: il banco vecchio non vale più. Un pacco già sigillato
          // invece aspetta il suo esito
          if (this.phase === 'chiusura' && !this.h.coord()) this.sid = '';
          else this.drop();
        }
        return;
      }
      case 'apri': {
        if (typeof m.sid !== 'string' || !m.sid || m.sid.length > 60) return;
        // ci siamo invitati insieme: vale il banco di chi ospita
        if (this.phase === 'invito') {
          const sid = this.h.coord() ? this.sid : m.sid;
          this.h.send({ k: 'si', sid });
          return this.open(sid);
        }
        if (this.phase !== 'chiuso' || !this.h.free() || this.h.now() < this.hush) {
          this.h.send({ k: 'no', sid: m.sid, why: this.h.now() < this.hush ? 'no' : 'occupato' });
          return;
        }
        this.sid = m.sid;
        this.phase = 'invitato';
        this.at = this.h.now();
        return this.h.changed();
      }
      case 'si':
        if (here && this.phase === 'invito') this.open(this.sid);
        return;
      case 'no':
        if (!here || this.phase !== 'invito') return;
        this.reset();
        this.h.say(m.why === 'occupato' ? `${this.h.peerName()} ha una finestra aperta: riprova fra poco` : `${this.h.peerName()} non vuole scambiare adesso`);
        return this.h.changed();
      case 'chiudi':
        if (!here || this.phase === 'chiusura') return;
        if (this.phase === 'aperto') this.h.say(`${this.h.peerName()} ha chiuso lo scambio. Non hai perso niente`);
        this.reset();
        return this.h.changed();
      case 'offerta': {
        if (!here || this.phase !== 'aperto') return;
        const o = readOffer(m.o);
        // versione vecchia o offerta scritta male: non si accetta niente a metà
        if (!o || !Number.isInteger(m.v) || m.v <= this.theirsV) {
          if (!o) {
            this.h.say('L’offerta dell’altro non è leggibile: scambio chiuso', true);
            this.close();
          }
          return;
        }
        this.theirs = o;
        this.theirsV = m.v;
        this.theirsAt = this.h.now();
        this.okMine = this.okTheirs = false;
        return this.h.changed();
      }
      case 'conferma':
        // vale solo per le due versioni che ho davanti: una conferma partita prima di una modifica cade
        if (!here || this.phase !== 'aperto' || m.mio !== this.theirsV || m.tuo !== this.mineV) return;
        this.okTheirs = true;
        this.h.changed();
        return this.maybeStart();
      case 'ripensa':
        if (!here || this.phase !== 'aperto') return;
        this.okTheirs = false;
        return this.h.changed();
      case 'prepara':
        return this.onPrepare(m);
      case 'pronto':
        return typeof m.id === 'string' ? this.onReady(m.id) : undefined;
      case 'fatto':
      case 'annullato':
        return typeof m.id === 'string' ? this.onOutcome(m.id, m.k === 'fatto') : undefined;
      case 'chiedi':
        return typeof m.id === 'string' ? this.answer(m.id, m.con === this.h.p.scambi?.io) : undefined;
      case 'ricevuto': {
        const f = this.h.p.scambi?.fatti?.find((x) => x.id === m.id);
        if (f && !f.ok) {
          f.ok = true;
          this.h.save();
        }
      }
    }
  }

  /** Da chiamare di continuo: scadenze, pacchi in sospeso da chiarire, cose da ritirare. */
  tick() {
    const now = this.h.now();
    if (this.phase === 'invito' && now - this.at > INVITE_MS) {
      this.h.say(`${this.h.peerName()} non risponde`);
      this.close();
    } else if (this.phase === 'invitato' && now - this.at > INVITE_MS + 3000) {
      this.reset();
      this.h.changed();
    }
    if (this.tx && now - this.tx.at > PREP_MS) {
      this.h.send({ k: 'annullato', id: this.tx.id });
      this.undo(`${this.h.peerName()} non ha risposto in tempo: non è cambiato niente, riprova`);
    }
    if (this.peerIo && now - this.askAt > ASK_MS) {
      this.askAt = now;
      for (const s of this.sospesi) if (s.con === this.peerIo) this.h.send({ k: 'chiedi', id: s.id, con: s.con });
    }
    if (now - this.restAt > 2000) {
      this.restAt = now;
      if (this.h.p.scambi?.resto && ritira(this.h.p)) this.h.save();
    }
  }
}
