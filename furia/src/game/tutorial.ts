import { IN, type Ev, type Fight } from './fight';

/** Una lezione alla volta: si va avanti solo dopo averla fatta davvero. */
interface Passo { t: string; tasti: [string, string]; d: string; n: number; conta: (ev: Ev[], F: Fight) => number; lui?: 'fermo' | 'para' | 'attacca'; dopo: string }
const colpito = (w: string[]) => (ev: Ev[], F: Fight) => ev.filter((e) => e.t === 'hit' && e.who === 1 && w.includes(F.s.f[0].mv)).length;
const PASSI: Passo[] = [
  { t: 'Muoviti', tasti: ['A e D', 'Leva'], d: 'Vai avanti e indietro. Due tocchi veloci avanti fanno uno scatto.', n: 60, conta: (_, F) => (Math.abs(F.s.f[0].vx) > 1 ? 1 : 0), dopo: 'Ci siamo!' },
  { t: 'Pugni', tasti: ['F', 'Pugno'], d: 'Avvicinati e premi di seguito: tre colpi fanno una combo.', n: 3, conta: (ev) => ev.filter((e) => e.t === 'hit' && e.who === 1).length, dopo: 'Bella combo!' },
  { t: 'Calci', tasti: ['G', 'Calcio'], d: 'Più lenti dei pugni, ma arrivano più lontano e fanno più male.', n: 2, conta: (ev, F) => colpito([...F.def(0).k, F.def(0).dk, F.def(0).rk, 'airkick'])(ev, F), dopo: 'Così!' },
  { t: 'Parata', tasti: ['R', 'Para'], d: 'Tieni premuto quando lui attacca. Se pari all’ultimo momento lo stordisci.', n: 3, conta: (ev) => ev.filter((e) => (e.t === 'block' || e.t === 'parry') && e.who === 0).length, lui: 'attacca', dopo: 'Non passa niente!' },
  { t: 'Presa', tasti: ['E', 'Presa'], d: 'Lui adesso para sempre. Avvicinati e afferralo: la presa non si può parare.', n: 1, conta: (ev) => ev.filter((e) => e.t === 'lancio' && e.who === 0).length, lui: 'para', dopo: 'Al volo!' },
  { t: 'Contromossa', tasti: ['F', 'Pugno'], d: 'Ora è lui che ti afferra. Appena ti prende, premi Pugno per liberarti.', n: 1, conta: (ev) => ev.filter((e) => e.t === 'libero' && e.who === 0).length, lui: 'fermo', dopo: 'Libero!' },
  { t: 'Magia', tasti: ['H', 'Magia'], d: 'Usa un po’ di energia, la barra sotto la vita. Con Giù ne fai un’altra.', n: 2, conta: (ev) => ev.filter((e) => e.t === 'cast' && e.n === 0 && e.who === 0).length, dopo: 'Che botta!' },
  { t: 'Aiuto', tasti: ['Q', 'Aiuto'], d: 'Entra un compagno, dà un colpo e se ne va. Poi si ricarica.', n: 1, conta: (ev) => ev.filter((e) => e.t === 'ent' && e.k === 'aiuto' && e.what === 'fine').length, dopo: 'Grazie, amico!' },
  { t: 'Suprema', tasti: ['T', 'Suprema'], d: 'Quando l’energia è piena, avvicinati e scatena la mossa più forte.', n: 1, conta: (ev) => ev.filter((e) => e.t === 'superend' && e.who === 0).length, dopo: 'Sai tutto!' },
];
export class Guida {
  i = 0; n = 0; private attesa = 0; private k = 0; finita = false;
  constructor(private tocco: boolean, private fine: () => void) {}
  get quanti() { return PASSI.length; }
  get riga() { const p = PASSI[this.i]; return { t: p.t, k: p.tasti[this.tocco ? 1 : 0], d: p.d, fatto: this.attesa > 0 ? p.dopo : '', q: Math.min(1, this.n / p.n), i: this.i }; }
  salta() { if (!this.attesa) { this.n = PASSI[this.i].n; this.attesa = 1; } }
  passo(ev: Ev[], F: Fight) {
    if (this.finita || F.s.phase !== 'lotta') return; const p = PASSI[this.i];
    if (this.attesa > 0) { if (F.scena) return; if (++this.attesa > 100) { this.attesa = 0; this.n = 0; if (++this.i >= PASSI.length) { this.i--; this.finita = true; this.fine(); } } return; }
    if (this.i < 8 && F.s.f[0].en > 90) F.s.f[0].en = 90; // la suprema arriva per ultima
    this.n += p.conta(ev, F); if (this.n >= p.n) this.attesa = 1;
  }
  /** cosa preme il manichino durante questa lezione */
  tasti(F: Fight): number {
    const p = PASSI[this.i], a = F.s.f[0], b = F.s.f[1], d = Math.abs(a.x - b.x), v = a.x < b.x ? IN.L : IN.R; this.k++; if (F.s.phase !== 'lotta' || this.attesa) return 0;
    if (p.lui === 'para') return IN.G;
    if (p.lui === 'attacca') return d > 105 ? v : this.k % 80 < 2 ? IN.P : 0;
    if (p.t === 'Contromossa') return d > 82 ? v : this.k % 110 < 2 ? IN.G | IN.P : 0;
    return 0;
  }
}
