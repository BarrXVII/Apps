/**
 * Il collegamento fra i telefoni: PeerJS (diretto) e, se la rete non lo permette, il ponte cifrato.
 * È lo stesso impianto di Furia, esteso a più amici. Qui non ci sono regole del gioco: solo fili.
 */
import type { DataConnection, Peer } from 'peerjs';
import { ascolta, bussa, casuale, passaDalPonte, type Filo, type Ponte } from './ponte';
const PREFISSO = 'caccialisold-', LETTERE = 'ABCDEFGHJKLMNPQRSTUVWXYZ', DIRETTO = 4000, CHIAMATA = 9000;
export const pulito = (s: string) => s.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5);
/** server per trovarsi: quello pubblico di PeerJS, oppure ?peer=host:porta nelle prove */
function opzioni() { const o = new URLSearchParams(location.search).get('peer'); if (!o) return { debug: 0, config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }, { urls: 'stun:stun.cloudflare.com:3478' }] } }; const [host, p] = o.split(':'); return { host, port: Number(p) || 9000, path: '/', secure: false, debug: 0 }; }
const visibile = (f: () => void) => { const g = () => { if (!document.hidden) f(); }; document.addEventListener('visibilitychange', g); addEventListener('online', g); return () => { document.removeEventListener('visibilitychange', g); removeEventListener('online', g); }; };

/** Il nostro posto sul server per trovarsi: se il telefono va in tasca il server ci dimentica, e ci si ripresenta. */
class Centralino {
  peer: Peer | null = null; suPeer: (p: Peer) => void = () => {}; suErrore: (t: string) => void = () => {}; suAperto = () => {}; private viva = true; private ultimo = 0; private entrato = false; private nascosta = 0; private timer: number; private stacca: () => void;
  constructor(private P: typeof Peer, private id: string, private gettone: string) {
    this.timer = window.setInterval(() => this.cura(), 1000); const nas = () => { if (document.hidden) this.nascosta = Date.now(); }; document.addEventListener('visibilitychange', nas);
    const v = visibile(() => { if (this.nascosta && Date.now() - this.nascosta > 4000 && this.peer?.open) try { this.peer.disconnect(); } catch { /* era già giù */ } this.nascosta = 0; this.ultimo = 0; this.cura(); }); this.stacca = () => { v(); document.removeEventListener('visibilitychange', nas); };
  }
  avvia() { this.cura(); }
  get aperto() { return !!this.peer?.open && !this.peer.disconnected; }
  private cura() {
    const o = Date.now(); if (!this.viva || this.aperto || o - this.ultimo < 3000) return; const p = this.peer; if (p && !p.destroyed && !p.disconnected && o - this.ultimo < 10000) return; this.ultimo = o;
    if (p && !p.destroyed && p.disconnected) { try { p.reconnect(); return; } catch { /* se ne fa uno nuovo */ } } if (p && !p.destroyed && this.entrato) { try { p.disconnect(); this.ultimo = o - 3000; } catch { /* riprova dopo */ } return; }
    try { p?.destroy(); } catch { /* già andato */ } const n = new this.P(this.id, { ...opzioni(), token: this.gettone }); this.peer = n; this.entrato = false; n.on('open', () => { if (this.peer !== n) return; this.entrato = true; this.suAperto(); }); n.on('error', (e) => { if (this.peer === n) this.suErrore((e as { type?: string }).type ?? ''); }); this.suPeer(n);
  }
  chiudi() { this.viva = false; clearInterval(this.timer); this.stacca(); const p = this.peer; setTimeout(() => p?.destroy(), 300); }
}
export interface Porta { codice: string; gettone: string; chiudi(): void }
/** Apre la stanza. Con codice e gettone di prima la riapre uguale: chi ospita può ricaricare la pagina e ritrovare gli amici. */
export async function apri(prima: { codice: string; gettone: string } | null, entra: (f: Filo) => void): Promise<Porta> {
  const { Peer } = await import('peerjs');
  for (let giro = 0; giro < 5; giro++) {
    const codice = prima?.codice ?? Array.from({ length: 5 }, () => LETTERE[Math.floor(Math.random() * LETTERE.length)]).join(''), gettone = prima?.gettone ?? casuale(16), cen = new Centralino(Peer, PREFISSO + codice, gettone), ponte: Ponte = ascolta(codice, (f) => entra(f)), togli = visibile(() => ponte.rinfresca()), chiudi = () => { cen.chiudi(); ponte.chiudi(); togli(); };
    cen.suPeer = (p) => p.on('connection', (c) => entra(c as unknown as Filo));
    // riaprendo la stessa stanza non si aspetta: il server può tenere occupato il nome ancora per un po', ma si insiste da soli
    if (prima) { cen.avvia(); return { codice, gettone, chiudi }; }
    const esito = await new Promise<'ok' | 'preso' | 'giu'>((ok) => { const t0 = Date.now(), fine = (e: 'ok' | 'preso' | 'giu') => { clearInterval(g); ok(e); }, g = window.setInterval(() => { const d = Date.now() - t0; if (cen.aperto || (ponte.pronto && d > 3500)) fine('ok'); else if (d > 15000) fine('giu'); }, 150); cen.suErrore = (t) => { if (t === 'unavailable-id') fine('preso'); }; cen.avvia(); });
    cen.suErrore = () => {}; if (esito === 'ok') return { codice, gettone, chiudi }; chiudi(); if (esito === 'giu') break;
  }
  throw new Error('Non riesco a raggiungere il server. Controlla internet e riprova.');
}
export type Ricerca = 'cerco' | 'assente' | 'offline';
/** Cerca la stanza e continua finché non si chiude: vale per il primo ingresso e per ogni rientro. */
export function cerca(codice: string, trovato: (f: Filo) => void, stato: (s: Ricerca) => void): { serve(): void; chiudi(): void } {
  const io = casuale(16); let cen: Centralino | null = null, ponte: Ponte | null = null, viva = true, cerco = true, chiama: DataConnection | null = null, dal = 0, t0 = Date.now(), assente = false, mai = false, riserva: Filo | null = null;
  const scelto = (c: Filo) => { if (!viva || !cerco) { c.close(); return; } cerco = false; riserva = null; if (!passaDalPonte(c)) { ponte?.chiudi(); ponte = null; } trovato(c); };
  const giro = () => {
    if (!viva || !cerco) return; const o = Date.now();
    if (cen?.aperto && (!chiama || o - dal > (assente ? 2000 : CHIAMATA))) { try { chiama?.close(); } catch { /* mai aperta */ } assente = false; dal = o; const c = cen.peer!.connect(PREFISSO + codice, { reliable: true }); chiama = c; c?.on('open', () => { if (chiama === c) scelto(c as unknown as Filo); else c.close(); }); c?.on('error', () => { if (chiama === c) assente = true; }); }
    if (!ponte) ponte = bussa(codice, io, (f) => { riserva = f; f.on('close', () => { if (riserva === f) riserva = null; }); }); if (riserva && o - t0 > DIRETTO) { scelto(riserva); return; } if (o - t0 > 7000) stato(cen?.aperto || ponte.pronto ? (mai || o - t0 > 12000 ? 'assente' : 'cerco') : 'offline');
  };
  const g = window.setInterval(giro, 400), togli = visibile(() => { ponte?.rinfresca(); giro(); });
  void import('peerjs').then(({ Peer }) => { if (!viva) return; const c = new Centralino(Peer, PREFISSO + 'a-' + io, casuale(12)); cen = c; c.suErrore = (t) => { if (t === 'peer-unavailable') assente = mai = true; }; c.suAperto = giro; c.avvia(); }).catch(() => { /* resta il ponte */ });
  return { serve() { if (cerco) return; cerco = true; t0 = Date.now(); mai = false; chiama = null; ponte?.chiudi(); ponte = null; giro(); }, chiudi() { viva = false; clearInterval(g); togli(); cen?.chiudi(); ponte?.chiudi(); } };
}
