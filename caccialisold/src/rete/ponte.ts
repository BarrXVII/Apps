/**
 * La via di riserva: quando due telefoni non riescono a parlarsi direttamente (4G, Wi-Fi di scuole e
 * uffici), i messaggi passano da un server pubblico MQTT. Si tenta con tutti e tre e si usa il primo
 * che risponde. Quel server può leggere quello che passa: per questo tutto viaggia cifrato, con una
 * chiave concordata tra i due (ECDH + AES-GCM) e buttata via alla fine.
 */
const POSTE = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
const TEMA = 'caccialisold-1/';

/** `?ponte=porta` usa un server di prova su questo computer; `?ponte=0` spegne la riserva */
function indirizzi(): string[] {
  const q = new URLSearchParams(location.search).get('ponte');
  if (q === null) return POSTE;
  return /^[1-9]\d{1,4}$/.test(q) ? [`ws://127.0.0.1:${q}`] : [];
}

/** quello che serve di un collegamento, che sia diretto o passi dal server */
export interface Filo {
  readonly open: boolean;
  send(m: unknown): void;
  close(): void;
  on(e: 'data', f: (d: unknown) => void): unknown;
  on(e: 'close' | 'error', f: () => void): unknown;
}

const enc = new TextEncoder(), dec = new TextDecoder();
const testo = (s: string) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
/** un pacchetto MQTT: tipo, lunghezza a gruppi di sette bit, contenuto */
export function pacchetto(tipo: number, testa: number[], corpo: Uint8Array = new Uint8Array()): Uint8Array<ArrayBuffer> {
  let n = testa.length + corpo.length; const l: number[] = [];
  do { const b = n & 127; n >>= 7; l.push(n ? b | 128 : b); } while (n);
  const p = new Uint8Array(1 + l.length + testa.length + corpo.length); p[0] = tipo; p.set(l, 1); p.set(testa, 1 + l.length); p.set(corpo, 1 + l.length + testa.length); return p;
}
/** legge i pacchetti interi in testa al flusso; restituisce i byte avanzati */
export function leggi(b: Uint8Array, su: (tipo: number, corpo: Uint8Array) => void): Uint8Array {
  for (;;) {
    let n = 0, i = 1, fine = false;
    for (; i < b.length && i <= 4; i++) { n |= (b[i] & 127) << (7 * (i - 1)); if (!(b[i] & 128)) { fine = true; i++; break; } }
    if (!fine || b.length < i + n) return b;
    su(b[0], b.subarray(i, i + n)); b = b.subarray(i + n);
  }
}

/** un server di messaggi: si riaggancia da solo finché serve */
class Posta {
  pronta = false; onPronta = () => {}; onMsg: (tema: string, b: Uint8Array) => void = () => {};
  private ws: WebSocket | null = null; private viva = true; private resto: Uint8Array = new Uint8Array(); private prove = 0; private nata = 0; private udito = 0; private ping = 0; private timer: ReturnType<typeof setInterval>;
  constructor(private url: string, private tema: string) { this.apri(); this.timer = setInterval(() => this.cura(), 1000); }
  private apri() {
    if (!this.viva) return; this.nata = this.udito = Date.now(); this.resto = new Uint8Array(); this.prove++; let w: WebSocket;
    try { w = new WebSocket(this.url, 'mqtt'); } catch { return; }
    this.ws = w; w.binaryType = 'arraybuffer';
    w.onopen = () => w.send(pacchetto(0x10, [...testo('MQTT'), 4, 2, 0, 40, ...testo('c' + casuale(18))]));
    w.onmessage = (e) => {
      if (this.ws !== w || !(e.data instanceof ArrayBuffer)) return; this.udito = Date.now(); const n = new Uint8Array(e.data), t = new Uint8Array(this.resto.length + n.length); t.set(this.resto); t.set(n, this.resto.length);
      this.resto = leggi(t, (tipo, c) => {
        if (tipo >> 4 === 2) { if (c[1] === 0) w.send(pacchetto(0x82, [0, 1, ...testo(this.tema), 0])); else w.close(); }
        else if (tipo >> 4 === 9) { if (c[2] === 128) return w.close(); this.pronta = true; this.prove = 0; this.onPronta(); }
        else if (tipo >> 4 === 3) { const l = (c[0] << 8) | c[1]; this.onMsg(dec.decode(c.subarray(2, 2 + l)), c.slice(2 + l + (tipo & 6 ? 2 : 0))); }
      });
    };
    w.onclose = w.onerror = () => { if (this.ws === w) { this.ws = null; this.pronta = false; } };
  }
  private cura() {
    const o = Date.now();
    if (!this.ws) { if (o - this.nata > Math.min(15000, 1500 * this.prove)) this.apri(); return; }
    if (!this.pronta) { if (o - this.nata > 12000) this.taglia(); return; }
    if (o - this.udito > 40000) return this.taglia();
    if (o - this.udito > 12000 && o - this.ping > 10000) { this.ping = o; this.manda(pacchetto(0xc0, [])); }
  }
  private taglia() { const w = this.ws; this.ws = null; this.pronta = false; try { w?.close(); } catch { /* già chiuso */ } }
  /** dopo una pausa del telefono il canale può essere morto senza dirlo: se ne apre uno nuovo */
  rinfresca() { if (Date.now() - this.udito > 15000 || !this.ws) { this.taglia(); this.apri(); } }
  private manda(p: Uint8Array<ArrayBuffer>) { if (this.ws?.readyState === 1) this.ws.send(p); }
  pubblica(tema: string, b: Uint8Array) { if (this.pronta) this.manda(pacchetto(0x30, testo(tema), b)); }
  get coda() { return this.ws?.bufferedAmount ?? 0; }
  chiudi() { this.viva = false; clearInterval(this.timer); this.taglia(); }
}

export const casuale = (n: number) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => 'abcdefghijklmnopqrstuvwxyz234567'[x & 31]).join('');
const b64 = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))), da64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const CURVA = { name: 'ECDH', namedCurve: 'P-256' };
const coppia = () => crypto.subtle.generateKey(CURVA, false, ['deriveKey']) as Promise<CryptoKeyPair>;
async function chiave(mia: CryptoKeyPair, sua: string) { return crypto.subtle.deriveKey({ name: 'ECDH', public: await crypto.subtle.importKey('raw', da64(sua), CURVA, false, []) }, mia.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }

/** primo byte dei messaggi: 0 = presentazione in chiaro, 1 = cifrato */
class FiloPonte implements Filo {
  open = true; private fd: ((d: unknown) => void)[] = []; private fc: (() => void)[] = []; private esce: Promise<unknown> = Promise.resolve(); private entra: Promise<unknown> = Promise.resolve();
  constructor(readonly posta: Posta, private verso: string, private k: CryptoKey, private via: () => void) {}
  send(m: unknown) {
    if (!this.open || !this.posta.pronta) return; const dati = enc.encode(JSON.stringify(m));
    // in fila: cifrare è asincrono, ma l'ordine dei messaggi deve restare
    this.esce = this.esce.then(async () => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.k, dati)), b = new Uint8Array(13 + c.length); b[0] = 1; b.set(iv, 1); b.set(c, 13); this.posta.pubblica(this.verso, b); }).catch(() => {});
  }
  riceve(b: Uint8Array) {
    this.entra = this.entra.then(async () => { const p = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(1, 13) }, this.k, b.slice(13))); if (this.open) { const m = JSON.parse(dec.decode(p)); for (const f of [...this.fd]) f(m); } }).catch(() => { /* non è per noi, o è rovinato */ });
  }
  on(e: 'data' | 'close' | 'error', f: (d: unknown) => void) { if (e === 'data') this.fd.push(f); else if (e === 'close') this.fc.push(f as () => void); }
  close() { if (!this.open) return; this.open = false; void this.esce.then(() => this.via()); for (const f of this.fc) f(); }
  get dataChannel() { return { bufferedAmount: this.posta.coda }; }
}
/** vero se questo filo passa dal server: più lento, si mandano meno messaggi */
export const passaDalPonte = (f: unknown) => f instanceof FiloPonte;

export interface Ponte { readonly pronto: boolean; rinfresca(): void; chiudi(): void }
const buono = (x: unknown): x is string => typeof x === 'string' && /^[a-z2-7]{16}$/.test(x);

/** chi ospita ascolta su tutti i server; `onFilo` riceve l'amico (`io` è la sua sigla) */
export function ascolta(codice: string, onFilo: (f: Filo, io: string) => void): Ponte {
  const url = indirizzi(), fili = new Map<string, { pub: string; f: FiloPonte }>(), mia = url.length ? coppia() : null; mia?.catch(() => {});
  const poste = url.map((u, n) => {
    const p = new Posta(u, `${TEMA}${codice}/o/+`);
    p.onMsg = async (tema, b) => {
      const io = tema.split('/').pop()!; if (!buono(io) || b.length < 14) return; const id = n + io, c = fili.get(id);
      if (b[0] === 1) return c?.f.riceve(b);
      try {
        const m = JSON.parse(dec.decode(b.subarray(1))) as { pub: string }, io2 = await mia!, verso = `${TEMA}${codice}/a/${io}`;
        if (typeof m.pub !== 'string' || m.pub.length > 200) return;
        if (fili.get(id)?.pub !== m.pub) { if (fili.size > 40) fili.clear(); const f = new FiloPonte(p, verso, await chiave(io2, m.pub), () => { if (fili.get(id)?.f === f) fili.delete(id); }); if (fili.get(id)?.pub !== m.pub) { fili.set(id, { pub: m.pub, f }); onFilo(f, io); } }
        p.pubblica(verso, new Uint8Array([0, ...enc.encode(JSON.stringify({ pub: b64(await crypto.subtle.exportKey('raw', io2.publicKey)) }))]));
      } catch { /* presentazione rovinata */ }
    };
    return p;
  });
  return { get pronto() { return poste.some((p) => p.pronta); }, rinfresca: () => poste.forEach((p) => p.rinfresca()), chiudi: () => setTimeout(() => poste.forEach((p) => p.chiudi()), 400) };
}

/** chi si unisce bussa finché non gli rispondono; tiene solo il server che ha risposto per primo */
export function bussa(codice: string, io: string, onFilo: (f: Filo) => void): Ponte {
  const url = indirizzi(); let preso = false, fine = false; const mia = url.length ? coppia() : null; mia?.catch(() => {});
  const poste = url.map((u) => {
    const p = new Posta(u, `${TEMA}${codice}/a/${io}`); let f: FiloPonte | null = null;
    p.onMsg = async (_t, b) => {
      if (b[0] === 1) return f?.riceve(b); if (preso || fine) return; preso = true;
      try { const m = JSON.parse(dec.decode(b.subarray(1))) as { pub: string }; f = new FiloPonte(p, `${TEMA}${codice}/o/${io}`, await chiave(await mia!, m.pub), () => {}); if (fine) return; poste.forEach((q) => q !== p && q.chiudi()); onFilo(f); } catch { preso = false; }
    };
    const toc = async () => { if (!p.pronta || preso || fine) return; try { p.pubblica(`${TEMA}${codice}/o/${io}`, new Uint8Array([0, ...enc.encode(JSON.stringify({ pub: b64(await crypto.subtle.exportKey('raw', (await mia!).publicKey)) }))])); } catch { /* senza cifratura niente ponte */ } };
    p.onPronta = () => void toc(); const g = setInterval(() => { if (preso || fine) clearInterval(g); else void toc(); }, 1500); return p;
  });
  return { get pronto() { return poste.some((p) => p.pronta); }, rinfresca: () => poste.forEach((p) => p.rinfresca()), chiudi: () => { fine = true; setTimeout(() => poste.forEach((p) => p.chiudi()), 400); } };
}
