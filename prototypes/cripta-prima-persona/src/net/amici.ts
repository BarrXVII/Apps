// Amici: ogni giocatore ha un codice di 4 cifre. Chi ha il gioco aperto è raggiungibile a quel codice;
// i telefoni degli amici si collegano fra loro e si dicono chi c'è, cosa fa e chi invita chi.
// Non c'è un server nostro: tutto quello che arriva dall'altro va controllato.
import type { DataConnection, Peer } from 'peerjs';
import { peerOptions } from './coop';

export type Dove = 'menu' | 'mondo' | 'indue';
export interface Presenza {
  nome: string;
  eroe: string;
  skin: string;
  fama: number;
  dove: Dove;
  luogo: string;
}
export interface Amico {
  codice: string;
  nome: string;
  /** segreto in comune, creato con la richiesta: dimostra che chi risponde a quel codice è proprio l'amico */
  chiave: string;
  /** richiesta mandata e non ancora accettata */
  attesa?: boolean;
  eroe?: string;
  skin?: string;
  fama?: number;
  /** ultima volta online (ms) */
  visto?: number;
}
export interface Richiesta {
  codice: string;
  nome: string;
  chiave: string;
  eroe: string;
  skin: string;
  fama: number;
}
export interface Rubrica {
  codice: string;
  lista: Amico[];
  richieste: Richiesta[];
  bloccati: { codice: string; nome: string }[];
  /** non disturbare: si risulta offline */
  nascosto: boolean;
  /** il codice è già stato nostro almeno una volta: non si cambia alla prima difficoltà */
  sicuro?: boolean;
}

type Msg =
  | { t: 'ciao'; n: string }
  | { t: 'prova'; h: string }
  | { t: 'richiesta'; chiave: string; p: Presenza }
  | { t: 'stato'; p: Presenza }
  | { t: 'rifiuto' | 'via' | 'chiedi' | 'no' | 'annulla' | 'occupato' | 'battito' }
  | { t: 'invito'; partita: string; subito: boolean };

export type Evento =
  | { k: 'online' | 'accettata' | 'rifiutata' | 'richiesta' | 'chiede' | 'declinato' | 'annullato' | 'impegnato'; codice: string; nome: string }
  | { k: 'invito'; codice: string; nome: string; partita: string; subito: boolean };

export type Rete = 'spento' | 'collego' | 'pronto' | 'occupato' | 'senza-rete';

export const MAX_AMICI = 30;
const MAX_RICHIESTE = 12;
const PREFISSO = 'cripta-amico-';
const CHIAVE_LS = 'cripta-prima-amici-v1';
export const codiceValido = (c: unknown): c is string => typeof c === 'string' && /^\d{4}$/.test(c);

const testo = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, max) : '');
const segreto = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
const segretoValido = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f]{32}$/.test(v);
export const codiceNuovo = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 10000).padStart(4, '0');

export function pulisciPresenza(v: unknown): Presenza {
  const p = (v && typeof v === 'object' ? v : {}) as Partial<Presenza>;
  return {
    nome: testo(p.nome, 12) || 'Senza nome',
    eroe: testo(p.eroe, 24),
    skin: testo(p.skin, 24),
    fama: typeof p.fama === 'number' && isFinite(p.fama) ? Math.max(1, Math.min(999, Math.floor(p.fama))) : 1,
    dove: p.dove === 'mondo' || p.dove === 'indue' ? p.dove : 'menu',
    luogo: testo(p.luogo, 32),
  };
}

export function pulisciRubrica(v: unknown): Rubrica {
  const r = (v && typeof v === 'object' ? v : {}) as Partial<Rubrica>;
  const lista: Amico[] = [];
  for (const a of Array.isArray(r.lista) ? r.lista : [])
    if (a && codiceValido(a.codice) && segretoValido(a.chiave) && !lista.some((b) => b.codice === a.codice) && lista.length < MAX_AMICI)
      lista.push({ codice: a.codice, nome: testo(a.nome, 12), chiave: a.chiave, attesa: a.attesa === true || undefined, eroe: testo(a.eroe, 24), skin: testo(a.skin, 24), fama: Number(a.fama) || 1, visto: Number(a.visto) || undefined });
  const richieste: Richiesta[] = [];
  for (const q of Array.isArray(r.richieste) ? r.richieste : [])
    if (q && codiceValido(q.codice) && segretoValido(q.chiave) && richieste.length < MAX_RICHIESTE) richieste.push({ codice: q.codice, chiave: q.chiave, nome: testo(q.nome, 12), eroe: testo(q.eroe, 24), skin: testo(q.skin, 24), fama: Number(q.fama) || 1 });
  return {
    codice: codiceValido(r.codice) ? r.codice : '',
    lista,
    richieste,
    bloccati: (Array.isArray(r.bloccati) ? r.bloccati : []).filter((b) => b && codiceValido(b.codice)).map((b) => ({ codice: b.codice, nome: testo(b.nome, 12) })),
    nascosto: r.nascosto === true,
    sicuro: r.sicuro === true,
  };
}

export function caricaRubrica(): Rubrica {
  try {
    return pulisciRubrica(JSON.parse(localStorage.getItem(CHIAVE_LS) ?? '{}'));
  } catch {
    return pulisciRubrica({});
  }
}
function salvaRubrica(r: Rubrica) {
  try {
    localStorage.setItem(CHIAVE_LS, JSON.stringify(r));
  } catch {
    /* spazio pieno: la rubrica vale fino alla chiusura del gioco */
  }
}

async function impronta(chiave: string, n: string, chi: string) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${chiave}|${n}|${chi}`));
  return Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, '0')).join('');
}

interface Filo {
  conn: DataConnection;
  codice: string;
  /** il numero a caso che l'altro deve firmare */
  mio: string;
  suo: string;
  /** l'altro ha dimostrato di avere il segreto in comune */
  fidato: boolean;
  visto: number;
  p?: Presenza;
  /** messaggi ricevuti nell'ultimo secondo: chi esagera viene staccato */
  conto: number;
  /** l'ho chiamato io (e non lui me) */
  mia: boolean;
  /** stato arrivato prima della prova: vale appena la prova è giusta */
  grezzo?: unknown;
  /** i messaggi si leggono uno alla volta, nell'ordine in cui arrivano */
  coda: Promise<void>;
}

export interface Ganci {
  presenza(): Presenza;
  evento(e: Evento): void;
  /** qualcosa è cambiato: ridisegna */
  cambia(): void;
  /** solo per le prove */
  creaPeer?(id: string): Promise<Peer>;
  salva?(r: Rubrica): void;
}

export class Amici {
  rete: Rete = 'spento';
  private peer: Peer | null = null;
  private fili = new Map<string, Filo>();
  private giro: ReturnType<typeof setInterval> | null = null;
  private ultimoStato = '';
  private secondi = 0;
  private riprova = 0;
  private falliti = 0;
  private avvio = 0;

  constructor(
    readonly r: Rubrica,
    private g: Ganci,
  ) {}

  private salva() {
    (this.g.salva ?? salvaRubrica)(this.r);
    this.g.cambia();
  }

  online(codice: string): Presenza | null {
    const f = this.fili.get(codice);
    return f?.fidato && f.conn.open ? (f.p ?? null) : null;
  }

  /** Si accende: crea il codice la prima volta e avvisa gli amici che ci sei. */
  accendi() {
    if (!this.r.codice) {
      this.r.codice = codiceNuovo();
      this.salva();
    }
    if (this.r.nascosto || this.giro) return;
    this.giro = setInterval(() => this.batti(), 1000);
    void this.collega();
  }

  spegni() {
    if (this.giro) clearInterval(this.giro);
    this.giro = null;
    this.avvio++;
    for (const f of this.fili.values()) f.conn.close();
    this.fili.clear();
    this.peer?.destroy();
    this.peer = null;
    this.rete = 'spento';
    this.g.cambia();
  }

  nascondi(si: boolean) {
    this.r.nascosto = si;
    if (si) this.spegni();
    else this.accendi();
    this.salva();
  }

  private stato(s: Rete) {
    if (this.rete === s) return;
    this.rete = s;
    this.g.cambia();
  }

  private async collega() {
    const mio = ++this.avvio;
    this.stato('collego');
    let peer: Peer;
    try {
      const id = PREFISSO + this.r.codice;
      if (this.g.creaPeer) peer = await this.g.creaPeer(id);
      else {
        const { Peer } = await import('peerjs');
        peer = new Peer(id, peerOptions());
      }
    } catch {
      if (mio === this.avvio) this.fallito('senza-rete');
      return;
    }
    if (mio !== this.avvio) return peer.destroy();
    this.peer = peer;
    peer.on('open', () => {
      if (this.peer !== peer) return;
      this.falliti = 0;
      if (!this.r.sicuro) {
        this.r.sicuro = true;
        this.salva();
      }
      this.stato('pronto');
      this.cerca();
    });
    peer.on('connection', (c) => {
      const codice = c.peer.startsWith(PREFISSO) ? c.peer.slice(PREFISSO.length) : '';
      if (!codiceValido(codice) || this.r.bloccati.some((b) => b.codice === codice) || this.fili.size > 60) {
        c.on('open', () => c.close());
        return;
      }
      this.aggancia(c, codice, false);
    });
    peer.on('error', (e) => {
      if (this.peer !== peer) return;
      const t = (e as { type?: string }).type;
      if (t === 'peer-unavailable') return; // quell'amico non è online
      if (t === 'unavailable-id') {
        peer.destroy();
        this.peer = null;
        // codice appena inventato ma già di un altro: se ne prende subito uno libero.
        // Se invece era già nostro, di solito è la pagina di prima che il server non ha ancora
        // dimenticato: si aspetta, e si cambia solo se dura e nessun amico lo conosce.
        if (!this.r.sicuro || (!this.r.lista.length && this.falliti >= 5)) {
          this.r.codice = codiceNuovo();
          this.r.sicuro = false;
          this.salva();
          if (this.falliti < 5) {
            this.falliti++;
            return void this.collega();
          }
        }
        return this.fallito('occupato');
      }
      if (!peer.open && !peer.disconnected) return;
      if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') {
        peer.destroy();
        this.peer = null;
        this.fallito('senza-rete');
      }
    });
  }

  private fallito(s: Rete) {
    this.falliti++;
    this.riprova = Math.min(60, 4 * 2 ** Math.min(4, this.falliti - 1));
    this.stato(s);
  }

  /** Bussa agli amici che non risultano collegati. */
  cerca() {
    if (this.rete !== 'pronto' || !this.peer || this.peer.disconnected) return;
    for (const a of this.r.lista) if (!this.fili.get(a.codice)?.conn.open) this.bussa(a.codice);
  }

  private bussa(codice: string) {
    if (!this.peer || this.rete !== 'pronto') return;
    const c = this.peer.connect(PREFISSO + codice, { reliable: true });
    if (!c) return;
    this.aggancia(c, codice, true);
    // chi non è online non risponde: si chiude, altrimenti i tentativi si accumulano
    setTimeout(() => !c.open && c.close(), 12000);
  }

  private aggancia(c: DataConnection, codice: string, mia: boolean) {
    const f: Filo = { conn: c, codice, mio: segreto(), suo: '', fidato: false, visto: Date.now(), conto: 0, mia, coda: Promise.resolve() };
    const pronto = () => {
      const prima = this.fili.get(codice);
      if (prima && prima.conn !== c && prima.conn.open) {
        // ci siamo chiamati a vicenda nello stesso momento: tutti e due tengono la chiamata del codice più piccolo
        const tengo = this.r.codice < codice ? mia : !mia;
        if (prima.mia !== mia && !tengo && Date.now() - prima.visto < 5000) return c.close();
        f.p = prima.p;
        prima.conn.close();
      }
      this.fili.set(codice, f);
      this.manda(f, { t: 'ciao', n: f.mio });
    };
    c.on('open', pronto);
    c.on('data', (d) => {
      if (++f.conto > 40) return c.close();
      f.visto = Date.now();
      f.coda = f.coda.then(() => this.ricevi(f, d as Msg)).catch(() => {});
    });
    const chiuso = () => {
      if (this.fili.get(codice) !== f) return;
      this.fili.delete(codice);
      const a = this.amico(codice);
      if (a && f.fidato) {
        a.visto = Date.now();
        this.salva();
      } else this.g.cambia();
    };
    c.on('close', chiuso);
    c.on('error', chiuso);
  }

  private amico(codice: string) {
    return this.r.lista.find((a) => a.codice === codice);
  }

  private manda(f: Filo | undefined, m: Msg): boolean {
    if (!f?.conn.open) return false;
    try {
      f.conn.send(m);
      return true;
    } catch {
      return false;
    }
  }

  private async firma(f: Filo) {
    const a = this.amico(f.codice);
    if (!a || !f.suo) return;
    const h = await impronta(a.chiave, f.suo, this.r.codice);
    this.manda(f, { t: 'prova', h });
    if (a.attesa) this.manda(f, { t: 'richiesta', chiave: a.chiave, p: this.g.presenza() });
  }

  private async ricevi(f: Filo, m: Msg) {
    if (!m || typeof m !== 'object') return;
    const a = this.amico(f.codice);
    if (m.t === 'ciao') {
      f.suo = testo(m.n, 64);
      return this.firma(f);
    }
    if (m.t === 'prova') {
      if (!a || typeof m.h !== 'string') return;
      const giusta = await impronta(a.chiave, f.mio, f.codice);
      if (m.h !== giusta || f.fidato) return;
      f.fidato = true;
      if (a.attesa) {
        // ha il nostro segreto: vuol dire che ha accettato
        a.attesa = undefined;
        this.salva();
        this.g.evento({ k: 'accettata', codice: a.codice, nome: a.nome || a.codice });
      }
      this.manda(f, { t: 'stato', p: this.g.presenza() });
      if (f.grezzo) this.nuovoStato(f, a, f.grezzo);
      return;
    }
    if (m.t === 'richiesta') return this.arrivaRichiesta(f, m, a);
    if (m.t === 'rifiuto') {
      if (!a?.attesa) return;
      this.r.lista = this.r.lista.filter((x) => x !== a);
      this.salva();
      return this.g.evento({ k: 'rifiutata', codice: a.codice, nome: a.nome || a.codice });
    }
    if (m.t === 'stato' && !f.fidato) {
      f.grezzo = m.p;
      return;
    }
    // da qui in poi si ascoltano solo gli amici veri
    if (!f.fidato || !a) return;
    const nome = a.nome || a.codice;
    if (m.t === 'stato') this.nuovoStato(f, a, m.p);
    else if (m.t === 'via') {
      this.r.lista = this.r.lista.filter((x) => x !== a);
      f.conn.close();
      this.salva();
    } else if (m.t === 'chiedi') this.g.evento({ k: 'chiede', codice: a.codice, nome });
    else if (m.t === 'invito' && typeof m.partita === 'string' && /^[A-Z]{4}$/.test(m.partita)) this.g.evento({ k: 'invito', codice: a.codice, nome, partita: m.partita, subito: m.subito === true });
    else if (m.t === 'no') this.g.evento({ k: 'declinato', codice: a.codice, nome });
    else if (m.t === 'annulla') this.g.evento({ k: 'annullato', codice: a.codice, nome });
    else if (m.t === 'occupato') this.g.evento({ k: 'impegnato', codice: a.codice, nome });
  }

  private nuovoStato(f: Filo, a: Amico, v: unknown) {
    const prima = f.p;
    const p = (f.p = pulisciPresenza(v));
    f.grezzo = undefined;
    // tornato dopo un attimo di rete ballerina: non si annuncia di nuovo
    const daPoco = !!a.visto && Date.now() - a.visto < 60000;
    Object.assign(a, { nome: p.nome, eroe: p.eroe, skin: p.skin, fama: p.fama, visto: Date.now() });
    this.salva();
    if (!prima && !daPoco) this.g.evento({ k: 'online', codice: a.codice, nome: p.nome });
  }

  private async arrivaRichiesta(f: Filo, m: { chiave: string; p: Presenza }, a: Amico | undefined) {
    if (!segretoValido(m.chiave)) return;
    const p = pulisciPresenza(m.p);
    if (a) {
      // ci siamo cercati a vicenda: è un sì da tutte e due le parti, col segreto più piccolo dei due
      if (!a.attesa) return;
      a.chiave = a.chiave < m.chiave ? a.chiave : m.chiave;
      a.nome = p.nome;
      this.salva();
      return this.firma(f);
    }
    const gia = this.r.richieste.find((q) => q.codice === f.codice);
    if (!gia && this.r.richieste.length >= MAX_RICHIESTE) return;
    this.r.richieste = [...this.r.richieste.filter((q) => q !== gia), { codice: f.codice, chiave: m.chiave, nome: p.nome, eroe: p.eroe, skin: p.skin, fama: p.fama }];
    this.salva();
    if (!gia) this.g.evento({ k: 'richiesta', codice: f.codice, nome: p.nome });
  }

  // ───────── quello che fa il giocatore ─────────

  /** Manda una richiesta di amicizia. Restituisce cosa non va, oppure null. */
  aggiungi(codice: string): string | null {
    if (!codiceValido(codice)) return 'Il codice è di 4 cifre.';
    if (codice === this.r.codice) return 'Questo è il tuo codice: dallo a un amico.';
    const a = this.amico(codice);
    if (a) return a.attesa ? 'Hai già mandato la richiesta: aspetta la risposta.' : `${a.nome || 'Questo giocatore'} è già tuo amico.`;
    if (this.r.lista.length >= MAX_AMICI) return `Hai già ${MAX_AMICI} amici: togline uno.`;
    if (this.r.richieste.some((q) => q.codice === codice)) {
      this.accetta(codice);
      return null;
    }
    this.r.bloccati = this.r.bloccati.filter((b) => b.codice !== codice);
    this.r.lista.push({ codice, nome: '', chiave: segreto(), attesa: true });
    this.salva();
    const f = this.fili.get(codice);
    if (f?.conn.open) void this.firma(f);
    else this.bussa(codice);
    return null;
  }

  accetta(codice: string) {
    const q = this.r.richieste.find((x) => x.codice === codice);
    if (!q || this.r.lista.length >= MAX_AMICI) return;
    this.r.richieste = this.r.richieste.filter((x) => x !== q);
    this.r.lista = [...this.r.lista.filter((x) => x.codice !== codice), { codice, nome: q.nome, chiave: q.chiave, eroe: q.eroe, skin: q.skin, fama: q.fama }];
    this.salva();
    // si richiama da capo: così ci si riconosce tutti e due col segreto nuovo
    const f = this.fili.get(codice);
    if (f?.conn.open) {
      void this.firma(f);
      this.manda(f, { t: 'ciao', n: f.mio });
    } else this.bussa(codice);
  }

  rifiuta(codice: string) {
    this.r.richieste = this.r.richieste.filter((x) => x.codice !== codice);
    this.manda(this.fili.get(codice), { t: 'rifiuto' });
    this.salva();
  }

  rimuovi(codice: string) {
    const f = this.fili.get(codice);
    this.manda(f, { t: 'via' });
    this.r.lista = this.r.lista.filter((x) => x.codice !== codice);
    if (f) setTimeout(() => f.conn.close(), 300);
    this.salva();
  }

  blocca(codice: string) {
    const nome = this.amico(codice)?.nome || this.r.richieste.find((q) => q.codice === codice)?.nome || codice;
    this.r.richieste = this.r.richieste.filter((x) => x.codice !== codice);
    if (!this.r.bloccati.some((b) => b.codice === codice)) this.r.bloccati.push({ codice, nome });
    this.rimuovi(codice);
  }

  sblocca(codice: string) {
    this.r.bloccati = this.r.bloccati.filter((b) => b.codice !== codice);
    this.salva();
  }

  invita(codice: string, partita: string, subito = false) {
    return this.manda(this.fili.get(codice), { t: 'invito', partita, subito });
  }
  di(codice: string, t: 'chiedi' | 'no' | 'annulla' | 'occupato') {
    return this.manda(this.fili.get(codice), { t });
  }

  /** Una volta al secondo: novità agli amici, segni di vita, ricollegamenti. */
  private batti() {
    this.secondi++;
    for (const f of this.fili.values()) f.conto = 0;
    if (!this.peer) {
      if (this.riprova > 0 && --this.riprova <= 0) void this.collega();
      return;
    }
    if (this.peer.disconnected && !this.peer.destroyed && this.secondi % 5 === 0) {
      try {
        this.peer.reconnect();
      } catch {
        /* si riprova fra poco */
      }
    }
    if (this.secondi % 2 === 0) {
      const p = this.g.presenza();
      const s = JSON.stringify(p);
      if (s !== this.ultimoStato) {
        this.ultimoStato = s;
        for (const f of this.fili.values()) if (f.fidato) this.manda(f, { t: 'stato', p });
      }
    }
    if (this.secondi % 10 === 0) {
      for (const f of [...this.fili.values()]) {
        this.manda(f, { t: 'battito' });
        if (Date.now() - f.visto > 45000) f.conn.close();
      }
    }
    // chi si collega bussa a tutti: questo giro serve solo se una bussata si è persa
    if (this.secondi % 120 === 0) this.cerca();
  }
}
