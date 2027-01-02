/**
 * La stanza: chi ospita ha la partita vera, gli altri mandano mosse e ricevono eventi e stato.
 * Non sa niente di internet: lavora su "fili" qualunque, così si prova nei test.
 */
import { PEDINE, type PedinaId } from '../dati';
import { applica, chiTocca, nuova, pubblico, type Evento, type Lunghezza, type Mossa, type Stato } from '../regole';
import type { Filo } from './ponte';
export const PROTOCOLLO = 1, SILENZIO = 9000;
/** un posto al tavolo. `chi`: io = chi ospita, amico = un altro telefono, cpu = computer */
export interface Sedia { nome: string; ped: PedinaId; chi: 'io' | 'amico' | 'cpu'; gettone: string; qui: boolean; sostituito: boolean }
export type SediaVista = Omit<Sedia, 'gettone'>;
export interface Sala { sedie: SediaVista[]; lung: Lunghezza; tuo: number; iniziata: boolean }
export type DaOste = { t: 'sala'; sala: Sala } | { t: 'tutto'; s: Stato; sala: Sala } | { t: 'stato'; s: Stato; ev: Evento[] } | { t: 'no'; perche: string } | { t: 'frase'; g: number; i: number } | { t: 'pieno' } | { t: 'versione' } | { t: 'chiusa' } | { t: 'battito' };
export type DaOspite = { t: 'ciao'; v: number; gettone: string; nome: string; ped: PedinaId } | { t: 'mossa'; n: number; m: Mossa } | { t: 'ped'; ped: PedinaId } | { t: 'frase'; i: number } | { t: 'esco' } | { t: 'battito' };
export const nomePulito = (s: unknown) => String(s ?? '').replace(/[<>&"'`\u0000-\u001f]/g, '’').replace(/\s+/g, ' ').trim().slice(0, 12) || 'Amico';
const libera = (s: Sedia[], p: PedinaId): PedinaId => s.every((x) => x.ped !== p) ? p : PEDINE.find((q) => s.every((x) => x.ped !== q.id))!.id;
const manda = (f: Filo | undefined, m: DaOste | DaOspite) => { try { if (f?.open) f.send(m); } catch { /* il battito se ne accorgerà */ } };

export class Oste {
  s: Stato | null = null; private fili = new Map<string, Filo>(); private visto = new Map<string, number>(); private timer: ReturnType<typeof setInterval>;
  suSala = () => {}; suStato: (s: Stato, ev: Evento[]) => void = () => {}; suFrase: (g: number, i: number) => void = () => {}; salva = () => {};
  constructor(public sedie: Sedia[], public lung: Lunghezza = 'breve', s: Stato | null = null, private ora: () => number = Date.now) { this.s = s; for (const x of sedie) if (x.chi === 'amico') x.qui = false; this.timer = setInterval(() => this.battito(), 2000); }
  sala(i: number): Sala { return { sedie: this.sedie.map(({ gettone: _, ...x }) => x), lung: this.lung, tuo: i, iniziata: !!this.s }; }
  private tutti(f: (i: number) => DaOste) { this.sedie.forEach((x, i) => { if (x.chi === 'amico') manda(this.fili.get(x.gettone), f(i)); }); }
  private cambiata() { this.tutti((i) => ({ t: 'sala', sala: this.sala(i) })); this.salva(); this.suSala(); }
  /** un telefono si affaccia: finché non si presenta non ha nessun diritto */
  arriva(f: Filo) {
    let io = ''; f.on('data', (d) => { const m = d as DaOspite; if (!m || typeof m.t !== 'string') return;
      if (m.t === 'ciao') { if (io) return; if (m.v !== PROTOCOLLO) return manda(f, { t: 'versione' }); if (typeof m.gettone !== 'string' || m.gettone.length < 12 || m.gettone.length > 40) return; let i = this.sedie.findIndex((x) => x.chi === 'amico' && x.gettone === m.gettone); if (i < 0) { if (this.s || this.sedie.length >= 4) return manda(f, { t: 'pieno' }); this.sedie.push({ nome: this.unico(nomePulito(m.nome)), ped: libera(this.sedie, PEDINE.some((p) => p.id === m.ped) ? m.ped : 'pecora'), chi: 'amico', gettone: m.gettone, qui: true, sostituito: false }); i = this.sedie.length - 1; }
        io = m.gettone; const v = this.fili.get(io); this.fili.set(io, f); if (v && v !== f) try { v.close(); } catch { /* già chiuso */ } this.visto.set(io, this.ora()); this.sedie[i].qui = true; this.sedie[i].sostituito = false; if (this.s) manda(f, { t: 'tutto', s: pubblico(this.s), sala: this.sala(i) }); this.cambiata(); return; }
      if (!io || this.fili.get(io) !== f) return; this.visto.set(io, this.ora()); const i = this.sedie.findIndex((x) => x.gettone === io); if (i < 0) return; if (!this.sedie[i].qui) { this.sedie[i].qui = true; this.sedie[i].sostituito = false; this.cambiata(); }
      if (m.t === 'mossa') { const q = this.s && m.n === this.s.n ? this.muovi(i, m.m) : 'vecchia'; if (q) { manda(f, { t: 'no', perche: q === 'vecchia' ? '' : q }); if (q === 'vecchia' && this.s) manda(f, { t: 'tutto', s: pubblico(this.s), sala: this.sala(i) }); } }
      else if (m.t === 'ped' && !this.s && PEDINE.some((p) => p.id === m.ped) && this.sedie.every((x) => x.ped !== m.ped)) { this.sedie[i].ped = m.ped; this.cambiata(); } else if (m.t === 'frase' && Number.isInteger(m.i)) this.frase(i, m.i); else if (m.t === 'esco') this.esce(i);
    });
    const giu = () => { if (io && this.fili.get(io) === f) { this.fili.delete(io); this.assente(io); } }; f.on('close', giu); f.on('error', giu);
  }
  private unico(n: string) { let q = n, k = 2; while (this.sedie.some((x) => x.nome === q)) q = n.slice(0, 10) + ' ' + k++; return q; }
  private assente(g: string) { const x = this.sedie.find((y) => y.gettone === g); if (x?.qui) { x.qui = false; this.cambiata(); } }
  private ultimo = 0;
  battito() { const o = this.ora(), fermo = this.ultimo && o - this.ultimo > 5000; this.ultimo = o; for (const [g, f] of this.fili) { manda(f, { t: 'battito' }); if (fermo) this.visto.set(g, o); else if (o - (this.visto.get(g) ?? o) > SILENZIO) this.assente(g); } }
  private esce(i: number) { const x = this.sedie[i], f = this.fili.get(x.gettone); this.fili.delete(x.gettone); if (!this.s) this.sedie.splice(i, 1); else { x.qui = false; x.sostituito = true; } setTimeout(() => f?.close(), 200); this.cambiata(); }
  aggiungi(nome: string) { if (this.s || this.sedie.length >= 4) return; this.sedie.push({ nome: this.unico(nome), ped: libera(this.sedie, 'orso'), chi: 'cpu', gettone: '', qui: true, sostituito: false }); this.cambiata(); }
  togli(i: number) { const x = this.sedie[i]; if (this.s || !x || x.chi === 'io') return; manda(this.fili.get(x.gettone), { t: 'chiusa' }); this.fili.delete(x.gettone); this.sedie.splice(i, 1); this.cambiata(); }
  pedina(i: number, p: PedinaId) { if (!this.s && this.sedie.every((x) => x.ped !== p)) { this.sedie[i].ped = p; this.cambiata(); } }
  durata(l: Lunghezza) { if (!this.s) { this.lung = l; this.cambiata(); } }
  /** il computer gioca al posto di chi manca, finché non torna */
  sostituisci(i: number, si: boolean) { const x = this.sedie[i]; if (x?.chi === 'amico' && !x.qui) { x.sostituito = si; this.cambiata(); } }
  avvia(seme: number) { if (this.sedie.length < 2) return; this.s = nuova(this.sedie.map((x) => ({ nome: x.nome, ped: x.ped, cpu: x.chi === 'cpu' })), this.lung, seme); this.tutti((i) => ({ t: 'tutto', s: pubblico(this.s!), sala: this.sala(i) })); this.cambiata(); this.suStato(this.s, []); }
  /** vero se adesso tocca al computer (o a chi è sostituito) */
  get tocaCpu() { const g = this.s ? chiTocca(this.s) : -1; return g >= 0 && (this.sedie[g].chi === 'cpu' || this.sedie[g].sostituito); }
  /** applica una mossa controllandola con le regole; restituisce il motivo se è vietata */
  muovi(g: number, m: Mossa): string | null { if (!this.s) return 'La partita non è iniziata'; try { const r = applica(this.s, g, m); this.s = r.s; this.salva(); this.tutti(() => ({ t: 'stato', s: pubblico(r.s), ev: r.ev })); this.suStato(r.s, r.ev); return null; } catch (e) { return e instanceof Error && e.constructor.name !== 'TypeError' ? e.message : 'Mossa non valida'; } }
  frase(g: number, i: number) { this.tutti(() => ({ t: 'frase', g, i })); this.suFrase(g, i); }
  chiudi() { clearInterval(this.timer); this.tutti(() => ({ t: 'chiusa' })); const f = [...this.fili.values()]; setTimeout(() => f.forEach((x) => x.close()), 250); this.fili.clear(); }
  /** lascia la pagina senza chiudere la stanza: gli amici aspettano */
  sospendi() { clearInterval(this.timer); for (const f of this.fili.values()) f.close(); this.fili.clear(); }
}

export class Ospite {
  private f: Filo | null = null; private visto = 0; private timer: ReturnType<typeof setInterval>; private ultimo = 0; sala: Sala | null = null; s: Stato | null = null; collegato = false;
  suSala = () => {}; suStato: (s: Stato, ev: Evento[] | null) => void = () => {}; suFrase: (g: number, i: number) => void = () => {}; suFine: (perche: 'pieno' | 'versione' | 'chiusa') => void = () => {}; suNo: (p: string) => void = () => {}; suLinea: (su: boolean) => void = () => {}; serve: () => void = () => {};
  constructor(private gettone: string, private nome: string, private ped: PedinaId, private ora: () => number = Date.now) { this.timer = setInterval(() => this.battito(), 2000); }
  /** un filo nuovo: il primo o quello del rientro. Ci si ripresenta con lo stesso gettone */
  attacca(f: Filo) {
    const v = this.f; this.f = f; if (v && v !== f) try { v.close(); } catch { /* già chiuso */ } this.visto = this.ora();
    f.on('data', (d) => { if (this.f !== f) return; this.visto = this.ora(); const m = d as DaOste; if (!m || typeof m.t !== 'string') return; if (m.t === 'sala' || m.t === 'tutto') { this.sala = m.sala; if (!this.collegato) { this.collegato = true; this.suLinea(true); } if (m.t === 'tutto') { this.s = m.s; this.suStato(m.s, null); } this.suSala(); } else if (m.t === 'stato') { const salto = !this.s || m.s.n !== this.s.n + 1; this.s = m.s; this.suStato(m.s, salto ? null : m.ev); } else if (m.t === 'no') this.suNo(m.perche); else if (m.t === 'frase') this.suFrase(m.g, m.i); else if (m.t === 'pieno' || m.t === 'versione' || m.t === 'chiusa') { this.chiudi(false); this.suFine(m.t); } });
    const giu = () => { if (this.f === f) this.cade(); }; f.on('close', giu); f.on('error', giu); manda(f, { t: 'ciao', v: PROTOCOLLO, gettone: this.gettone, nome: this.nome, ped: this.ped });
  }
  private cade() { const f = this.f; this.f = null; try { f?.close(); } catch { /* già chiuso */ } if (this.collegato) { this.collegato = false; this.suLinea(false); } this.serve(); }
  battito() { const o = this.ora(), fermo = this.ultimo && o - this.ultimo > 5000; this.ultimo = o; if (!this.f) return; manda(this.f, { t: 'battito' }); if (fermo) this.visto = Math.max(this.visto, o - 5000); if (o - this.visto > SILENZIO) this.cade(); }
  muovi(m: Mossa) { if (!this.s || !this.f?.open) return false; manda(this.f, { t: 'mossa', n: this.s.n, m }); return true; }
  manda(m: DaOspite) { manda(this.f ?? undefined, m); }
  chiudi(saluta = true) { if (saluta) manda(this.f ?? undefined, { t: 'esco' }); clearInterval(this.timer); const f = this.f; this.f = null; this.serve = () => {}; setTimeout(() => f?.close(), 300); }
}
