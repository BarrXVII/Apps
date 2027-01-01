// Partita in due. Sui due telefoni gira la stessa identica partita: si spediscono solo i comandi, mai le posizioni.
import type { Busta, Linea } from './filo';
import type { IdCarta } from './carte';
import { Partita, type Campo, type Corpo, type Evento, type Falco, type Lato, type Onda, type Proiettile, type Schieramento } from './sim';

/** va alzata ogni volta che cambiano regole o numeri: due versioni diverse non possono giocare insieme */
export const VERSIONE = 2;
/** passi per turno, e fra quanti turni vale un comando: un quinto di secondo, il tempo che il messaggio arrivi */
const TURNO = 3, ANTICIPO = 2, CONTROLLO = 15, MEMORIA = 400;
export type Comando = { f: 'carta'; id: IdCarta; x: number; z: number } | { f: 'vai'; x: number; z: number } | { f: 'prendi'; chi: number } | { f: 'suprema' };
export interface Via { seme: number; campo: Campo; a: Schieramento; b: Schieramento }

export class Duello {
  readonly vera: Partita; readonly vista: Partita; private specchio?: Specchio;
  /** comandi di ogni turno, per lato */ private code: [Map<number, Comando[]>, Map<number, Comando[]>] = [new Map(), new Map()];
  private miei: Comando[] = []; private passi = 0; private impronte = new Map<number, number>(); private foto?: { k: number; s: string };
  /** secondi passati ad aspettare l'altro */ attesa = 0; riparati = 0;
  constructor(private linea: Linea, readonly io: Lato, private via: Via) {
    this.vera = this.nuova(); if (io) { this.specchio = new Specchio(this.vera); this.vista = this.specchio as unknown as Partita; } else this.vista = this.vera;
  }
  private nuova() { return new Partita(this.via.a, this.via.b, this.via.seme, this.via.campo); }
  get turno() { return Math.floor(this.passi / TURNO); }
  /** di quanti turni l'altro è già avanti: serve a recuperare dopo un rallentamento */
  get ritardo() { const l = this.code[this.io ? 0 : 1]; let n = 0; while (l.has(this.turno + n) && n < 40) n++; return n; }
  ordina(c: Comando) { const s = this.io ? -1 : 1, t = (v: number) => Math.round(v * 100) / 100; this.miei.push('x' in c ? { ...c, x: t(c.x * s), z: t(c.z * s) } : c); }
  private manda(k: number, h?: number) { this.linea.manda({ t: 'turno', k, c: this.code[this.io].get(k), ...(h === undefined ? {} : { h }) }); }
  /** dopo un calo di rete si rispedisce tutto quello che l'altro può non avere */
  ripeti() { for (const k of this.code[this.io].keys()) if (k > this.turno - 80) this.manda(k); }
  ricevi(b: Busta) {
    if (b.t === 'turno' && typeof b.k === 'number' && Array.isArray(b.c)) {
      const l = this.code[this.io ? 0 : 1]; if (!l.has(b.k)) l.set(b.k, (b.c as Comando[]).slice(0, 8));
      // chi ospita controlla che le due partite siano uguali; se no, manda la sua
      if (this.io === 0 && typeof b.h === 'number') { const q = b.k - ANTICIPO, mia = this.impronte.get(q); if (mia !== undefined && mia !== b.h) this.foto = { k: -1, s: '' }; }
    } else if (b.t === 'foto' && this.io === 1 && typeof b.k === 'number' && typeof b.s === 'string') this.riprendi(b.k, b.s);
  }
  private riprendi(k: number, s: string) {
    if (k > this.turno) { this.foto = { k, s }; return; }
    const fino = this.passi; this.vera.riprendi(s); this.passi = k * TURNO; while (this.passi < fino && this.applica()) { this.vera.passo(); this.passi++; } this.vera.eventi = []; this.riparati++; this.specchio?.aggiorna();
  }
  /** mette in campo i comandi del turno; falso se manca ancora qualcosa */
  private applica() {
    if (this.passi % TURNO) return true; const k = this.turno; if (k >= ANTICIPO && !(this.code[0].has(k) && this.code[1].has(k))) return false;
    for (const l of [0, 1] as Lato[]) for (const c of this.code[l].get(k) ?? []) {
      if (c.f === 'carta') this.vera.gioca(l, c.id, c.x, c.z); else if (c.f === 'vai') this.vera.comanda(l, c.x, c.z, true); else if (c.f === 'prendi') this.vera.attacca(l, c.chi); else if (c.f === 'suprema') this.vera.suprema(l);
    }
    return true;
  }
  private spedito = -1;
  /** avanza di un passo; falso se bisogna aspettare l'altro */
  passo(): boolean {
    const k = this.turno;
    if (this.passi % TURNO === 0 && this.spedito < k) {
      this.spedito = k; let h: number | undefined;
      if (this.io === 1 && this.foto && this.foto.k === k) { this.vera.riprendi(this.foto.s); this.foto = undefined; this.riparati++; }
      if (k % CONTROLLO === 0) { h = this.vera.impronta(); this.impronte.set(k, h); this.impronte.delete(k - CONTROLLO * 12); }
      if (this.io === 0 && this.foto) { this.foto = undefined; this.riparati++; this.linea.manda({ t: 'foto', k, s: this.vera.fotografa() }); }
      this.code[this.io].set(k + ANTICIPO, this.miei.splice(0, 8)); this.manda(k + ANTICIPO, this.io ? h : undefined); for (const c of this.code) c.delete(k - MEMORIA);
    }
    if (!this.applica()) return false;
    this.vera.passo(); this.passi++; this.specchio?.aggiorna(); return true;
  }
}

/** La stessa partita girata di mezzo giro: chi è ospite si vede in basso e azzurro come tutti. Si legge soltanto. */
class Specchio {
  corpi: Corpo[] = []; proiettili: Proiettile[] = []; falchi: Falco[] = []; onde: Onda[] = []; eventi: Evento[] = [];
  private gemelli = new Map<object, object>(); private perId = new Map<number, Corpo>();
  constructor(private v: Partita) { this.aggiorna(); }
  get t() { return this.v.t; } get fase() { return this.v.fase; } get doppia() { return this.v.doppia; } get campo() { return this.v.campo; } get marea() { return this.v.marea; }
  get esito() { return (this.v.esito ? -this.v.esito : this.v.esito) as Partita['esito']; }
  get ponti() { return [this.v.ponti[2], this.v.ponti[1], this.v.ponti[0]]; } get mani() { return [this.v.mani[1], this.v.mani[0]]; }
  chiuso(i: number) { return this.v.chiuso(2 - i); }
  corpo(id: number) { return this.perId.get(id); } eroe(l: Lato) { return this.perId.get(this.v.mani[l ? 0 : 1].eroeId); }
  valido(l: Lato, id: IdCarta, x: number, z: number) { return this.v.valido(l ? 0 : 1, id, -x, -z); }
  strada(c: Corpo, x: number, z: number) { const o = this.v.corpo(c.id); return o ? this.v.strada(o, -x, -z).map((p) => ({ x: -p.x, z: -p.z })) : []; }
  private gira<T extends object>(o: T): T {
    const g = (this.gemelli.get(o) ?? {}) as Record<string, unknown>; this.gemelli.set(o, g); Object.assign(g, o);
    for (const k of ['x', 'z', 'px', 'pz', 'tx', 'tz', 'dx', 'dz', 'riva', 'corsia']) if (typeof g[k] === 'number') g[k] = -(g[k] as number); if ('lato' in g) g.lato = g.lato ? 0 : 1;
    if (g.ordine) { const q = g.ordine as { x: number; z: number }; g.ordine = { ...q, x: -q.x, z: -q.z }; } return g as T;
  }
  aggiorna() {
    const v = this.v; this.corpi = v.corpi.map((c) => this.gira(c)); this.proiettili = v.proiettili.map((c) => this.gira(c)); this.falchi = v.falchi.map((c) => this.gira(c)); this.onde = v.onde.map((c) => this.gira(c));
    this.perId = new Map(this.corpi.map((c) => [c.id, c]));
    for (const e of v.eventi) { const g = { ...e } as Record<string, unknown>; for (const k of ['x', 'z', 'dx', 'dz', 'esito']) if (typeof g[k] === 'number') g[k] = -(g[k] as number); if ('lato' in g) g.lato = g.lato ? 0 : 1; if (typeof g.ponte === 'number') g.ponte = 2 - g.ponte; if (e.t === 'morto') g.c = this.gira(e.c); this.eventi.push(g as unknown as Evento); } v.eventi = [];
    if (this.gemelli.size > 400) { const vivi = new Set<object>([...v.corpi, ...v.proiettili, ...v.falchi, ...v.onde]); for (const k of this.gemelli.keys()) if (!vivi.has(k)) this.gemelli.delete(k); }
  }
}
