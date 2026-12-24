/**
 * Due dispositivi collegati direttamente (WebRTC, tramite PeerJS): chi crea la partita riceve un codice
 * di 4 lettere, l'altro lo scrive. Internet serve per trovarsi; poi i tasti viaggiano da un telefono all'altro.
 * Il collegamento regge i cali di rete: un battito al secondo e, se cade, si richiama da solo.
 */
import type { DataConnection, Peer } from 'peerjs';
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
  | { t: 'ciao-ciao' };
/** cambia quando cambiano le regole della lotta: due versioni diverse non possono giocare insieme */
export const VERSIONE = 5;
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

/** Server per trovarsi: quello pubblico di PeerJS, oppure ?peer=host:porta (prove in locale). */
export function peerOptions() {
  const o = new URLSearchParams(location.search).get('peer');
  if (!o) return { debug: 0 };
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
}

/**
 * Quanto si aspetta un segno di vita prima di provare a ricollegarsi, e quanto si riprova.
 * Un telefono sotto carico (un caricamento, un fotogramma lungo) o con la scheda in secondo piano
 * può restare zitto parecchi secondi senza che la rete sia caduta: il silenzio si conta solo
 * quando questa pagina era sveglia (vedi `awake`), e chi ospita tiene il posto all'amico a lungo.
 */
export const QUIET_MS = 7000;
export const GIVE_UP_MS = 45000;
/** un battito che arriva con più di questo ritardo vuol dire che eravamo fermi noi (non l'altro) */
const STALL_MS = 2500;

/** quello che serve a `wrap` del Peer di PeerJS (così si prova anche con un finto) */
type PeerLike = Pick<Peer, 'destroy' | 'reconnect' | 'disconnected' | 'destroyed'>;

/**
 * Un collegamento che sopporta i cali di rete: un errore passeggero non chiude la partita, un
 * battito ogni secondo dice che l'altro c'è ancora e, se si perde, chi si è unito si ricollega da
 * solo allo stesso codice (chi ospita lo riaccoglie nella stessa partita).
 */
interface Wire extends Link {
  attach(conn: DataConnection): void;
  readonly dropped: boolean;
}

export function wrap(peer: PeerLike, code: string, redial: (() => void) | null): Wire {
  let open = true;
  let conn: DataConnection | null = null;
  let lastSeen = Date.now();
  let lastTick = Date.now();
  let droppedAt = 0;
  const end = () => {
    if (!open) return;
    open = false;
    clearInterval(beat);
    unwatch();
    link.onClose();
    setTimeout(() => peer.destroy(), 200);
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
  const sendBeat = () => {
    if (!conn?.open) return;
    try {
      conn.send({ t: 'battito' });
    } catch {
      /* coda piena: il prossimo battito riproverà */
    }
  };
  /**
   * Questa pagina è stata ferma (fotogramma lungo, scheda in secondo piano, telefono in tasca):
   * i messaggi dell'altro aspettano in coda dietro di noi, quindi il silenzio non è colpa sua.
   */
  const awake = (now: number) => {
    if (now - lastTick > STALL_MS) lastSeen = Math.max(lastSeen, now - 1000);
    lastTick = now;
  };
  const beat = setInterval(() => {
    if (!open) return;
    const now = Date.now();
    awake(now);
    sendBeat();
    if (!droppedAt && now - lastSeen > QUIET_MS) drop();
    if (droppedAt) {
      if (now - droppedAt > GIVE_UP_MS) end();
      else if (redial && (now - droppedAt) % 4000 < 1000) redial();
    }
    // il server per trovarsi si è perso (telefono in tasca): ci si riaggancia per i ricollegamenti
    if (peer.disconnected && !peer.destroyed) {
      try {
        peer.reconnect();
      } catch {
        /* riprova al prossimo battito */
      }
    }
  }, 1000);
  // si torna in primo piano: un battito subito e, se eravamo caduti, si richiama senza aspettare
  const onVis = () => {
    if (typeof document === 'undefined' || document.hidden || !open) return;
    const now = Date.now();
    lastTick = now - STALL_MS - 1;
    awake(now);
    sendBeat();
    if (droppedAt) redial?.();
  };
  const hasDoc = typeof document !== 'undefined' && typeof document.addEventListener === 'function';
  if (hasDoc) document.addEventListener('visibilitychange', onVis);
  const unwatch = () => {
    if (hasDoc) document.removeEventListener('visibilitychange', onVis);
  };
  const link: Wire = {
    code,
    send: (m) => {
      if (!open || !conn?.open) return false;
      try {
        conn.send(m);
        return true;
      } catch {
        /* rete momentaneamente piena: i tasti si rimandano da soli */
        return false;
      }
    },
    onMsg: () => {},
    onClose: () => {},
    onWobble: () => {},
    close: () => {
      if (!open) return;
      open = false;
      clearInterval(beat);
      unwatch();
      try {
        conn?.send({ t: 'ciao-ciao' });
      } catch {
        /* già chiuso */
      }
      setTimeout(() => peer.destroy(), 200);
    },
    get open() {
      return open && !!conn?.open;
    },
    get busy() {
      const dc = (conn as unknown as { dataChannel?: RTCDataChannel } | null)?.dataChannel;
      return !!dc && dc.bufferedAmount > 192 * 1024;
    },
    get dropped() {
      return !!droppedAt;
    },
    attach(c: DataConnection) {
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
      back();
      c.on('data', (d) => {
        if (conn !== c) return;
        lastSeen = Date.now();
        // era solo un silenzio lungo (non una caduta): l'altro parla ancora su questo canale
        back();
        const m = d as Msg;
        if (m.t === 'battito') return;
        if (m.t === 'ciao-ciao') return end();
        link.onMsg(m);
      });
      // un errore o una chiusura non chiudono la partita: si prova a ricollegarsi
      c.on('close', () => conn === c && drop());
      c.on('error', () => conn === c && drop());
    },
  };
  return link;
}

/**
 * Crea una partita: restituisce il codice da dire all'altro giocatore e chiama `onJoin`
 * quando si collega. `cancel` chiude tutto.
 */
export async function hostGame(onJoin: (l: Link) => void, onError: (msg: string) => void): Promise<{ code: string; cancel: () => void }> {
  const { Peer } = await import('peerjs');
  const make = (): Promise<{ peer: Peer; code: string }> =>
    new Promise((res, rej) => {
      const code = Array.from({ length: 4 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('');
      const peer = new Peer(PREFIX + code, peerOptions());
      peer.on('open', () => res({ peer, code }));
      peer.on('error', (e) => rej(e));
    });
  let got: { peer: Peer; code: string } | null = null;
  for (let i = 0; i < 3 && !got; i++) {
    try {
      got = await make();
    } catch (e) {
      // codice già preso: se ne prova un altro; per gli altri errori ci si arrende
      if ((e as { type?: string }).type !== 'unavailable-id') {
        onError(netError(e));
        throw e;
      }
    }
  }
  if (!got) throw new Error('nessun codice libero');
  const { peer, code } = got;
  let link: Wire | null = null;
  let friend = '';
  peer.on('connection', (conn) => {
    // lo stesso amico che torna dopo un calo di rete riprende la sua partita
    if (link && conn.peer === friend) {
      conn.on('open', () => link?.attach(conn));
      return;
    }
    if (link) {
      conn.on('open', () => conn.close());
      return;
    }
    conn.on('open', () => {
      friend = conn.peer;
      link = wrap(peer, code, null);
      link.attach(conn);
      onJoin(link);
    });
  });
  peer.on('error', (e) => {
    if (!link) onError(netError(e));
  });
  return {
    code,
    cancel: () => {
      if (!link) peer.destroy();
    },
  };
}

/** Si collega alla partita di un amico col suo codice. */
export async function joinGame(code: string): Promise<Link> {
  const { Peer } = await import('peerjs');
  const clean = code.trim().toUpperCase();
  return new Promise((res, rej) => {
    const peer = new Peer(peerOptions());
    let link: Wire | null = null;
    let dialing = false;
    const dial = () => {
      if (dialing || peer.destroyed || peer.disconnected) return;
      dialing = true;
      const conn = peer.connect(PREFIX + clean, { reliable: true });
      const t = setTimeout(() => (dialing = false), 3500);
      conn.on('open', () => {
        clearTimeout(t);
        dialing = false;
        if (!link) {
          clearTimeout(timer);
          link = wrap(peer, clean, dial);
          link.attach(conn);
          res(link);
        } else link.attach(conn);
      });
      conn.on('error', () => {
        clearTimeout(t);
        dialing = false;
      });
    };
    const fail = (e: unknown) => {
      peer.destroy();
      rej(new Error(netError(e)));
    };
    const timer = setTimeout(() => !link && fail({ type: 'timeout' }), 15000);
    peer.on('error', (e) => {
      // dopo il primo collegamento gli errori del server (o "partita non trovata" mentre l'amico
      // si riaggancia) non chiudono niente: ci pensa il battito
      if (link) return;
      clearTimeout(timer);
      fail(e);
    });
    peer.on('open', () => {
      if (!link) dial();
    });
  });
}

function netError(e: unknown): string {
  const t = (e as { type?: string }).type;
  if (t === 'peer-unavailable') return 'Nessuna partita con questo codice. Controlla le lettere.';
  if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') return 'Non riesco a raggiungere il server per trovarvi. Controlla la connessione a internet.';
  if (t === 'browser-incompatible') return 'Questo browser non supporta il gioco in due.';
  if (t === 'timeout') return 'L’altro giocatore non risponde. Riprova.';
  return 'Collegamento non riuscito. Riprova.';
}
