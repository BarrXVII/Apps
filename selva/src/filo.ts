/** Il collegamento diretto fra i due giocatori: codice, battito, ricollegamento. */
import type { DataConnection, MediaConnection, Peer } from 'peerjs';
export type Busta = { t: string } & Record<string, unknown>;
const PREFISSO = 'selva-isola-', LETTERE = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
/** Per scoprire la strada diretta fra le due case, e tre ponti pubblici se le reti non la permettono. */
const PONTI = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }, { urls: ['turn:openrelay.metered.ca:443?transport=tcp', 'turns:openrelay.metered.ca:443?transport=tcp'], username: 'openrelayproject', credential: 'openrelayproject' }];
/** Server per trovarsi: quello pubblico di PeerJS, oppure ?peer=host:porta per le prove in locale. */
function server() { const o = new URLSearchParams(location.search).get('peer'); if (!o) return { debug: 0, config: { iceServers: PONTI } }; const [host, p] = o.split(':'); return { host, port: Number(p) || 9000, path: '/', secure: false, debug: 0 }; }
/** Dopo quanto silenzio si prova a ricollegarsi, e quanto si insiste. Il silenzio conta solo se questa pagina era sveglia. */
const SILENZIO = 10000, RESA = 150000, FERMO = 2500;
type Stato = 'su' | 'cade' | 'fine';
/** Una linea che regge i cali: se la rete torna, il gioco riprende da dove era. */
export class Linea {
  suBusta: (b: Busta) => void = () => {}; suStato: (s: Stato) => void = () => {}; private c: DataConnection | null = null; private visto = Date.now(); private giro = Date.now(); private caduta = 0; private viva = true; private batte = 0; private vis = () => { if (!document.hidden && this.viva) { this.sveglia(); this.manda({ t: 'battito' }); if (this.caduta) this.richiama?.(); } };
  /** per la voce */ peer: Peer | null = null; suChiamata: (m: MediaConnection) => void = () => {}; get lontano() { return this.c?.peer ?? ''; }
  constructor(private richiama: (() => void) | null) { this.batte = window.setInterval(() => this.battito(), 1000); document.addEventListener('visibilitychange', this.vis); }
  get aperta() { return this.viva && !!this.c?.open && !this.caduta; }
  get persa() { return !!this.caduta || !this.c?.open; }
  /** Troppi dati in coda: conviene saltare un giro. */
  get piena() { const d = (this.c as unknown as { dataChannel?: RTCDataChannel } | null)?.dataChannel; return !!d && d.bufferedAmount > 160 * 1024; }
  private sveglia() { const n = Date.now(); if (n - this.giro > FERMO) this.visto = Math.max(this.visto, n - 1000); this.giro = n; }
  private battito() { if (!this.viva) return; this.sveglia(); const n = Date.now(); if (this.c) this.manda({ t: 'battito' }); if (this.c && !this.caduta && n - this.visto > SILENZIO) this.cade(); if (this.caduta) { if (n - this.caduta > RESA) this.chiudi('fine'); else if ((n - this.caduta) % 4000 < 1000) this.richiama?.(); } }
  private cade() { if (!this.viva || this.caduta) return; this.caduta = Date.now(); this.suStato('cade'); this.richiama?.(); }
  manda(b: Busta) { if (!this.viva || !this.c?.open) return false; try { void this.c.send(JSON.stringify(b)); return true; } catch { return false; } }
  attacca(c: DataConnection) {
    const v = this.c, era = this.caduta || v; this.c = c; if (v && v !== c) try { v.close(); } catch { /* già andata */ } this.visto = Date.now(); this.caduta = 0; if (era) this.suStato('su');
    c.on('data', (d) => { if (this.c !== c || !this.viva) return; this.visto = Date.now(); if (this.caduta) { this.caduta = 0; this.suStato('su'); } let b: Busta; try { b = JSON.parse(String(d)) as Busta; } catch { return; } if (!b || typeof b.t !== 'string' || b.t === 'battito') return; if (b.t === 'saluti') { this.chiudi('fine'); return; } this.suBusta(b); });
    c.on('close', () => { if (this.c === c) this.cade(); }); c.on('error', () => { if (this.c === c) this.cade(); });
  }
  /** Con 'fine' avvisa chi la usa; senza, è chi la usa che se ne va. */
  chiudi(s?: Stato) { if (!this.viva) return; if (!s) this.manda({ t: 'saluti' }); this.viva = false; clearInterval(this.batte); document.removeEventListener('visibilitychange', this.vis); const c = this.c; setTimeout(() => { try { c?.close(); } catch { /* già chiusa */ } }, 250); if (s) this.suStato(s); }
}
const riaggancia = (p: Peer) => window.setInterval(() => { if (p.disconnected && !p.destroyed) try { p.reconnect(); } catch { /* al prossimo giro */ } }, 3000);
export interface Stanza { codice: string; chiudi(): void }
/** Apre la stanza. Resta aperta: se l'amico esce può rientrare con lo stesso codice. */
export async function ospita(preferito: string, entra: (l: Linea) => void): Promise<Stanza> {
  const { Peer } = await import('peerjs'); const caso = () => Array.from({ length: 5 }, () => LETTERE[Math.floor(Math.random() * LETTERE.length)]).join(''); let peer: Peer | null = null, codice = ''; let ultimo: unknown = null;
  for (const k of [pulito(preferito).length === 5 ? pulito(preferito) : caso(), caso(), caso()]) { try { peer = await new Promise<Peer>((si, no) => { const p = new Peer(PREFISSO + k, server()), t = setTimeout(() => { p.destroy(); no({ type: 'network' }); }, 12000); p.on('open', () => { clearTimeout(t); si(p); }); p.on('error', (e) => { clearTimeout(t); p.destroy(); no(e); }); }); codice = k; break; } catch (e) { ultimo = e; if ((e as { type?: string }).type !== 'unavailable-id') break; } }
  if (!peer) throw new Error(errore(ultimo)); let l: Linea | null = null, amico = ''; peer.on('error', () => {}); peer.on('call', (m) => { if (l && m.peer === amico) l.suChiamata(m); }); const r = riaggancia(peer);
  peer.on('connection', (c) => c.on('open', () => { if (l && (l.persa || c.peer === amico)) { amico = c.peer; l.attacca(c); return; } if (l) { void c.send(JSON.stringify({ t: 'pieno' })); setTimeout(() => c.close(), 500); return; } amico = c.peer; const n = new Linea(null); n.peer = peer; l = n; entra(n); const s = n.suStato; n.suStato = (q) => { if (q === 'fine') l = null; s(q); }; n.attacca(c); }));
  return { codice, chiudi() { clearInterval(r); l?.chiudi(); setTimeout(() => peer!.destroy(), 500); } };
}
/** Si collega alla stanza di un amico. */
export async function raggiungi(cod: string): Promise<Linea> {
  const { Peer } = await import('peerjs'), codice = pulito(cod); if (codice.length !== 5) throw new Error('Il codice ha 5 lettere'); return new Promise((si, no) => { const p = new Peer(server()); let l: Linea | null = null, chiama = false, r = 0, trovato = false; const fallito = (e: unknown) => { clearTimeout(t); clearInterval(r); p.destroy(); no(new Error(errore(e))); };
    const chiamata = () => { if (chiama || p.destroyed || p.disconnected) return; chiama = true; const c = p.connect(PREFISSO + codice, { reliable: true }), q = setTimeout(() => { trovato ||= !!c.peerConnection?.remoteDescription; chiama = false; }, l ? 4000 : trovato ? 11000 : 7000); c.on('open', () => { clearTimeout(q); chiama = false; if (l) { l.attacca(c); return; } clearTimeout(t); l = new Linea(chiamata); l.peer = p; const n = l, via = n.chiudi.bind(n); n.chiudi = (s) => { via(s); clearInterval(r); setTimeout(() => p.destroy(), 500); }; si(n); n.attacca(c); }); c.on('error', () => { clearTimeout(q); chiama = false; }); };
    const t = setTimeout(() => { if (!l) fallito({ type: trovato ? 'murata' : 'timeout' }); }, 24000); p.on('error', (e) => { if (!l) fallito(e); }); p.on('open', () => { if (!l) chiamata(); }); p.on('call', (m) => { if (l && m.peer === l.lontano) l.suChiamata(m); }); r = riaggancia(p); });
}
export const pulito = (s: string) => s.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
function errore(e: unknown) { const t = (e as { type?: string } | null)?.type; return t === 'peer-unavailable' ? 'Nessuna partita con questo codice. Controlla le lettere' : t === 'browser-incompatible' ? 'Questo browser non permette il gioco in due' : t === 'murata' ? 'Vi siete trovati, ma una delle due reti blocca il collegamento. Provate lo stesso Wi‑Fi, oppure uno dei due usa l’hotspot dell’altro' : t === 'timeout' ? 'L’altro giocatore non risponde. Riprova' : t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed' ? 'Non riesco a collegarmi. Controlla internet e riprova' : 'Collegamento non riuscito. Riprova'; }
