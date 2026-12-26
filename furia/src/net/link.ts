/**
 * Due dispositivi collegati direttamente (WebRTC, tramite PeerJS): chi crea la partita riceve un codice
 * di 4 lettere, l'altro lo scrive. Internet serve per trovarsi; poi i tasti viaggiano da un telefono all'altro.
 * Se la rete non permette il collegamento diretto si passa dal ponte (vedi ponte.ts).
 * Il collegamento regge i cali di rete: un battito al secondo e, se cade, si richiama da solo.
 */
import type { DataConnection, Peer } from 'peerjs';
import { ascolta, bussa, casuale, passaDalPonte, type Filo, type Ponte } from './ponte';
import type { ArenaId } from '../game/arenas';
import type { Chi } from '../game/fighters';
import type { BossId } from '../game/boss';
import type { Mods } from '../game/fight';
import type { NetMsg } from './rollback';

export interface Regole { arena: ArenaId; need: number; time: number; armi: boolean; trappole: boolean; mods: Mods; f: Formato; boss: BossId }
/** uno contro uno (con un aiuto), squadre di due, tutti e due contro un gigante */
export type Formato = '1' | '2' | 'g';
export type Msg =
  | NetMsg
  /** versione del gioco e scelta attuale; `p` = pronto */
  | { t: 'io'; v: number; ch: Chi; due: Chi | null; p: boolean; id: string; nome: string }
  | { t: 'reg'; r: Regole }
  /** chi ospita dà il via: i due partono dagli stessi dati */
  | { t: 'via'; n: number; seed: number; squadre: [Chi[], Chi[]]; aiuti: [Chi | null, Chi | null]; r: Regole }
  /** faccina o frase veloce durante la lotta */
  | { t: 're'; n: number }
  | { t: 'inviato'; n: number }
  /** lotta finita: si torna alla sala */
  | { t: 'sala' }
  | { t: 'battito' }
  /** la partita ha già due giocatori */
  | { t: 'pieno' }
  | { t: 'ciao-ciao' };
/** cambia quando cambiano le regole della lotta: due versioni diverse non possono giocare insieme */
export const VERSIONE = 5;
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

/** Server per trovarsi: quello pubblico di PeerJS, oppure ?peer=host:porta (prove in locale). */
export function peerOptions() {
  const o = new URLSearchParams(location.search).get('peer');
  // i ripetitori predefiniti di PeerJS non esistono più: solo server per scoprire il proprio indirizzo
  const config = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' }] };
  if (!o) return { debug: 0, config };
  const [host, port] = o.split(':');
  return { host, port: Number(port) || 9000, path: '/', secure: false, debug: 0 };
}

const PREFIX = 'furia-lotta-';


export interface Link {
  code: string;
  /** false se non è partito (rete piena o chiusa) */
  send(m: Msg): boolean;
  onMsg: (m: Msg) => void;
  onClose: () => void;
  /** il collegamento si è interrotto e si sta riprovando (true) o è tornato (false) */
  onWobble: (lost: boolean) => void;
  close(): void;
  readonly open: boolean;
  /** troppi dati in coda (rete lenta): conviene saltare un messaggio */
  readonly busy: boolean;
  /** si passa dal server di riserva: meglio mandare meno messaggi */
  readonly lento: boolean;
}

/**
 * Quanto si aspetta un segno di vita prima di provare a ricollegarsi, e quanto si riprova.
 * Un telefono sotto carico (un caricamento, un fotogramma lungo) o con la scheda in secondo piano
 * può restare zitto parecchi secondi senza che la rete sia caduta: il silenzio si conta solo
 * quando questa pagina era sveglia (vedi `awake`), e chi ospita tiene il posto all'amico a lungo.
 */
export const QUIET_MS = 7000;
export const GIVE_UP_MS = 90000;
/** un battito che arriva con più di questo ritardo vuol dire che eravamo fermi noi (non l'altro) */
const STALL_MS = 2500;
/** quanto si dà al collegamento diretto prima di accettare anche il ponte */
const DIRETTO_MS = 4000;
/** oltre questo tempo una chiamata diretta senza risposta si rifà da capo */
const CHIAMATA_MS = 9000;

const visibile = (f: () => void) => {
  const g = () => { if (!document.hidden) f(); };
  document.addEventListener('visibilitychange', g); addEventListener('online', g);
  return () => { document.removeEventListener('visibilitychange', g); removeEventListener('online', g); };
};

/**
 * Il posto sul server per trovarsi, tenuto vivo: se il telefono va in tasca (o si esce per mandare
 * il codice) il server ci dimentica, e bisogna ripresentarsi con lo stesso nome.
 */
class Centralino {
  peer: Peer | null = null; onPeer: (p: Peer) => void = () => {}; onErrore: (tipo: string) => void = () => {}; onAperto = () => {};
  private viva = true; private ultimo = 0; private entrato = false; private nascosta = 0; private stacca: () => void; private timer: ReturnType<typeof setInterval>; private readonly token = casuale(12);
  constructor(private P: typeof Peer, private id: string) {
    this.timer = setInterval(() => this.cura(), 1000);
    const nas = () => { if (document.hidden) this.nascosta = Date.now(); }; document.addEventListener('visibilitychange', nas);
    // dopo una pausa il canale può sembrare vivo ed essere morto: si rifà, i fili già aperti restano
    const v = visibile(() => { if (this.nascosta && Date.now() - this.nascosta > 4000 && this.peer?.open) try { this.peer.disconnect(); } catch { /* era già giù */ } this.nascosta = 0; this.ultimo = 0; this.cura(); });
    this.stacca = () => { v(); document.removeEventListener('visibilitychange', nas); };
  }
  avvia() { this.cura(); }
  get aperto() { return !!this.peer?.open && !this.peer.disconnected; }
  private cura() {
    const o = Date.now(); if (!this.viva || this.aperto || o - this.ultimo < 3000) return;
    const p = this.peer;
    if (p && !p.destroyed && !p.disconnected && o - this.ultimo < 10000) return; // si sta ancora collegando
    this.ultimo = o;
    if (p && !p.destroyed && p.disconnected) { try { p.reconnect(); return; } catch { /* se ne fa uno nuovo */ } }
    // un Peer che è già stato dentro può avere una lotta in corso: non si butta, si richiama
    if (p && !p.destroyed && this.entrato) { try { p.disconnect(); this.ultimo = o - 3000; } catch { /* riprova dopo */ } return; }
    try { p?.destroy(); } catch { /* già andato */ }
    const n = new this.P(this.id, { ...peerOptions(), token: this.token }); this.peer = n; this.entrato = false;
    n.on('open', () => { if (this.peer !== n) return; this.entrato = true; this.onAperto(); }); n.on('error', (e) => this.peer === n && this.onErrore((e as { type?: string }).type ?? '')); this.onPeer(n);
  }
  chiudi() { this.viva = false; clearInterval(this.timer); this.stacca(); const p = this.peer; setTimeout(() => p?.destroy(), 300); }
}

/**
 * Un collegamento che sopporta i cali di rete: un errore passeggero non chiude la partita, un
 * battito ogni secondo dice che l'altro c'è ancora e, se si perde, chi si è unito si ricollega da
 * solo allo stesso codice (chi ospita lo riaccoglie nella stessa partita).
 */
export interface Wire extends Link {
  attach(conn: Filo, primo?: unknown): void;
  readonly dropped: boolean;
}

export function wrap(chiudiRete: () => void, code: string, redial: (() => void) | null): Wire {
  let open = true;
  let conn: Filo | null = null;
  let lastSeen = Date.now();
  let lastTick = Date.now();
  let droppedAt = 0;
  const end = () => {
    if (!open) return;
    open = false;
    clearInterval(beat);
    unwatch();
    link.onClose();
    chiudiRete();
  };
  const drop = () => {
    if (!open || droppedAt) return;
    droppedAt = Date.now();
    link.onWobble(true);
    redial?.();
  };
  /** l'altro si è fatto sentire dopo un calo: il collegamento è di nuovo buono */
  const back = () => {
    if (!droppedAt) return;
    droppedAt = 0;
    link.onWobble(false);
  };
  const manda = (m: Msg) => {
    if (!conn?.open) return false;
    try {
      conn.send(m);
      return true;
    } catch {
      return false; // coda piena: i tasti e i battiti si rimandano da soli
    }
  };
  /**
   * Questa pagina è stata ferma (fotogramma lungo, scheda in secondo piano, telefono in tasca):
   * i messaggi dell'altro aspettano in coda dietro di noi, quindi il silenzio non è colpa sua.
   */
  const awake = (now: number) => {
    if (now - lastTick > STALL_MS) { lastSeen = Math.max(lastSeen, now - 1000); if (droppedAt) droppedAt = Math.max(droppedAt, now - 1000); }
    lastTick = now;
  };
  const beat = setInterval(() => {
    if (!open) return;
    const now = Date.now();
    awake(now);
    manda({ t: 'battito' });
    if (!droppedAt && now - lastSeen > QUIET_MS) drop();
    if (droppedAt) {
      if (now - droppedAt > GIVE_UP_MS) end();
      else redial?.();
    }
  }, 1000);
  // si torna in primo piano: un battito subito e, se eravamo caduti, si richiama senza aspettare
  const unwatch = visibile(() => {
    if (!open) return;
    awake(Date.now());
    manda({ t: 'battito' });
    if (droppedAt) redial?.();
  });
  const riceve = (m: Msg) => {
    lastSeen = Date.now();
    // era solo un silenzio lungo (non una caduta): l'altro parla ancora su questo canale
    back();
    if (!m || m.t === 'battito') return;
    if (m.t === 'ciao-ciao') return end();
    if (su) su(m); else attesa.push(m);
  };
  // quello che arriva prima che il gioco sia in ascolto non si perde
  let su: ((m: Msg) => void) | null = null; const attesa: Msg[] = [];
  const link: Wire = {
    code,
    send: (m) => open && manda(m),
    get onMsg() { return su ?? (() => {}); },
    set onMsg(f) { su = f; for (const m of attesa.splice(0)) f(m); },
    onClose: () => {},
    onWobble: () => {},
    close: () => {
      if (!open) return;
      open = false;
      clearInterval(beat);
      unwatch();
      manda({ t: 'ciao-ciao' });
      chiudiRete();
    },
    get open() {
      return open && !!conn?.open;
    },
    get busy() {
      const dc = (conn as unknown as { dataChannel?: RTCDataChannel } | null)?.dataChannel;
      return !!dc && dc.bufferedAmount > (passaDalPonte(conn) ? 24 : 192) * 1024;
    },
    get lento() {
      return passaDalPonte(conn);
    },
    get dropped() {
      return !!droppedAt;
    },
    attach(c, primo) {
      const old = conn;
      conn = c;
      if (old && old !== c) {
        try {
          old.close();
        } catch {
          /* era già andato */
        }
      }
      lastSeen = Date.now();
      c.on('data', (d) => conn === c && open && riceve(d as Msg));
      // un errore o una chiusura non chiudono la partita: si prova a ricollegarsi
      c.on('close', () => conn === c && drop());
      c.on('error', () => conn === c && drop());
      back();
      // il primo messaggio dice a chi ospita quale delle due strade si è scelta
      manda({ t: 'battito' });
      if (primo) riceve(primo as Msg);
    },
  };
  return link;
}

/**
 * Crea una partita: restituisce il codice da dire all'altro giocatore e chiama `onJoin`
 * quando si collega. `cancel` chiude tutto.
 */
export async function hostGame(onJoin: (l: Link) => void): Promise<{ code: string; cancel: () => void }> {
  const { Peer } = await import('peerjs');
  for (let giro = 0; giro < 4; giro++) {
    const code = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
    let link: Wire | null = null, friend = '';
    /** due strade verso lo stesso amico: vale quella su cui arriva il suo primo messaggio */
    const arriva = (c: Filo, io: string) => {
      let visto = false;
      c.on('data', (d) => {
        if (visto) return; visto = true;
        if (link && io !== friend) { try { c.send({ t: 'pieno' }); } catch { /* pazienza */ } setTimeout(() => c.close(), 800); return; }
        if (link) return link.attach(c, d);
        friend = io;
        const l = (link = wrap(chiudi, code, null)); l.attach(c, d);
        onJoin(l);
      });
    };
    const cen = new Centralino(Peer, PREFIX + code), ponte: Ponte = ascolta(code, arriva);
    const chiudi = () => { cen.chiudi(); ponte.chiudi(); togli(); }, togli = visibile(() => ponte.rinfresca());
    cen.onPeer = (p) => p.on('connection', (c) => arriva(c as unknown as Filo, String((c as DataConnection).metadata?.io ?? c.peer)));
    const esito = await new Promise<'ok' | 'preso' | 'giu'>((res) => {
      const t0 = Date.now(), g = setInterval(() => { const giu = Date.now() - t0; if (cen.aperto || (ponte.pronto && giu > 3500)) fine('ok'); else if (giu > 15000) fine('giu'); }, 150);
      const fine = (e: 'ok' | 'preso' | 'giu') => { clearInterval(g); res(e); };
      cen.onErrore = (t) => t === 'unavailable-id' && fine('preso'); cen.avvia();
    });
    cen.onErrore = () => {};
    if (esito === 'ok') return { code, cancel: () => { if (!link) chiudi(); } };
    chiudi();
    if (esito === 'giu') break;
  }
  throw new Error('Non riesco a raggiungere il server per trovarvi. Controlla la connessione a internet e riprova.');
}

export type Ricerca = 'cerco' | 'assente' | 'offline';
/** Si collega alla partita di un amico col suo codice. Continua a cercarla finché non si annulla. */
export function joinGame(code: string, stato: (s: Ricerca) => void): { link: Promise<Link>; cancel: () => void } {
  const clean = code.trim().toUpperCase(), io = casuale(16);
  let link: Wire | null = null, cen: Centralino | null = null, ponte: Ponte | null = null, viva = true, chiama: DataConnection | null = null, dal = 0, t0 = Date.now(), assente = false, mai = false, riserva: Filo | null = null, ok: (l: Link) => void = () => {}, ko: (e: Error) => void = () => {};
  const chiudi = () => { viva = false; clearInterval(g); togli(); try { if (!link) chiama?.close(); } catch { /* mai aperta */ } cen?.chiudi(); ponte?.chiudi(); };
  const scelto = (c: Filo) => {
    if (!viva) return;
    if (link && !link.dropped) { c.close(); return; }
    riserva = null;
    if (!passaDalPonte(c)) { ponte?.chiudi(); ponte = null; }
    if (link) return link.attach(c);
    const l = (link = wrap(chiudi, clean, () => { if (!t0) t0 = Date.now(); giro(); }));
    c.on('data', (d) => { if ((d as Msg)?.t === 'pieno') { l.onClose = () => {}; l.close(); ko(new Error('In questa partita ci sono già due giocatori.')); } else ok(l); });
    l.attach(c); t0 = 0;
  };
  /** un passo della ricerca: vale per il primo collegamento e per ogni ritorno dopo un calo */
  const giro = () => {
    if (!viva || (link && !link.dropped)) { t0 = link && !link.dropped ? 0 : t0; return; }
    const o = Date.now(); t0 ||= o;
    if (cen?.aperto && (!chiama || o - dal > (assente ? 2000 : CHIAMATA_MS))) {
      try { chiama?.close(); } catch { /* mai aperta */ }
      assente = false; dal = o; const c = cen.peer!.connect(PREFIX + clean, { reliable: true, metadata: { io } }); chiama = c;
      c?.on('open', () => { if (chiama === c) scelto(c as unknown as Filo); else c.close(); });
      c?.on('error', () => { if (chiama === c) assente = true; });
    }
    if (!ponte) ponte = bussa(clean, io, (f) => { riserva = f; f.on('close', () => { if (riserva === f) riserva = null; }); });
    if (riserva && o - t0 > DIRETTO_MS) { const r = riserva; scelto(r); return; }
    if (!link && o - t0 > 7000) stato(cen?.aperto || ponte.pronto ? (mai || o - t0 > 12000 ? 'assente' : 'cerco') : 'offline');
  };
  const g = setInterval(giro, 400), togli = visibile(() => { ponte?.rinfresca(); giro(); });
  const promessa = new Promise<Link>((res, rej) => { ok = res; ko = rej; });
  void import('peerjs').then(({ Peer }) => {
    if (!viva) return; const c = new Centralino(Peer, PREFIX + 'a-' + io); cen = c;
    c.onErrore = (t) => { if (t === 'peer-unavailable') assente = mai = true; };
    c.onAperto = giro; c.avvia();
  }).catch(() => { /* resta il ponte */ });
  giro();
  return { link: promessa, cancel: () => { if (!link) chiudi(); else link.close(); } };
}
