/** La gara: griglia, conto alla rovescia, rivali, classifica. Nessuna grafica qui dentro. */
import { AUTO, DT, GIRI, RIVALI, type Scheda } from './dati';
import { Auto, FERMO, urto, type Comando } from './fisica';
import { Aiuto } from './aiuto'; import { METEO } from './meteo'; import { LIMITE, PIENA, PISTA, fra, posto, punto } from './pista';
export interface Pilota { nome: string; auto: Auto; colore: string; bravura: number; tu: boolean; tempo: number; giri: number[]; inizio: number; linea: number; fase: number; posto: number }
export type Fatto = { che: 'giro' | 'fine' | 'botto' | 'via' | 'conta' | 'sorpasso' | 'sorpassato' | 'scatto' | 'record' | 'rimesso'; n?: number; chi?: Pilota };
const stringi = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
export class Gara {
  piloti: Pilota[] = []; io: Pilota; t = -4.2; resto = 0; fatti: Fatto[] = []; /** Tempo finale, o stimato per chi sta ancora correndo. */ arrivo(p: Pilota) { return p.tempo || Math.max(this.t, this.t * this.nGiri * PISTA.lunga / Math.max(1, p.auto.avanti)); } /** Quanto la strada è stretta rispetto al viale. */ stretta = LIMITE / PIENA; /** Fin dove arriva il centro di un'auto. */ readonly bordo = LIMITE - 0.95; finita = false; gasPresto = 0; migliore = Infinity; /** Aiuto alla guida per chi gioca. */ aiuto: Aiuto | null = null; private annunciato = 0; private ultimoBotto = -9; private daQuando = 0; private fermi = new Map<Pilota, number>(); ordine: Pilota[] = [];
  constructor(scheda: Scheda, colore: string, readonly livello = 1, readonly nGiri = GIRI) {
    const nuovo = (nome: string, s: Scheda, c: string, b: number, tu: boolean, i: number): Pilota => { const auto = new Auto(s, i), q = posto(-9 - i * 8.5, (i % 2 ? -3 : 3) * this.stretta); auto.metti(q.x, q.z, q.g); return { nome, auto, colore: c, bravura: b, tu, tempo: 0, giri: [], inizio: 0, linea: (i % 2 ? -3 : 3) * this.stretta, fase: i * 1.7, posto: i + 1 }; };
    RIVALI.forEach((r, i) => this.piloti.push(nuovo(r.nome, AUTO.find((a) => a.id === r.auto)!, r.colore, r.bravura * [0.85, 0.93, 1.01][livello] * (LIMITE < PIENA && livello < 2 ? 0.965 : 1), false, i))); this.io = nuovo('Tu', scheda, colore, 1, true, this.piloti.length); this.piloti.push(this.io); this.classifica(true);
  }
  passa(dt: number, c: Comando) { this.resto = Math.min(this.resto + dt, 0.1); while (this.resto >= DT) { this.resto -= DT; this.uno(c, DT); } }
  private uno(c: Comando, dt: number) {
    const prima = this.t; this.t += dt; METEO.forte = 0.34 + 0.66 * stringi(this.io.auto.avanti / (this.nGiri * PISTA.lunga), 0, 1); // leggera al via, diluvio all'ultimo giro
    for (const n of [3, 2, 1]) if (prima < -n && this.t >= -n) this.fatti.push({ che: 'conta', n });
    if (this.t < 0) { this.gasPresto = c.gas > 0.5 ? this.gasPresto + dt : 0; return; }
    if (prima < 0) { this.fatti.push({ che: 'via' }); if (this.gasPresto > 0.05 && this.gasPresto < 1) { this.io.auto.premio = 1.6; this.fatti.push({ che: 'scatto' }); } } // gas dato nell'ultimo secondo: partenza a razzo
    for (const p of this.piloti) { const a = p.auto; this.vicini(p); a.fantasma = Math.max(0, a.fantasma - dt); this.sblocca(p, dt); a.passo(p.tu && !p.tempo ? (this.aiuto ? this.aiuto.passo(a, c, dt) : c) : p.tu ? this.guida(p, dt, 0.7) : this.guida(p, dt, 1), dt); }
    for (let i = 0; i < this.piloti.length; i++) for (let j = i + 1; j < this.piloti.length; j++) { const a = this.piloti[i], b = this.piloti[j]; if (a.auto.fantasma || b.auto.fantasma) continue; const f = urto(a.auto, b.auto); if (f > 2.5 && (a.tu || b.tu) && this.t > this.ultimoBotto + 0.4 && (this.ultimoBotto = this.t)) this.fatti.push({ che: 'botto', n: f }); if (f) { a.auto.bordo(); b.auto.bordo(); a.auto.segna(); b.auto.segna(); } }
    for (const p of this.piloti) { const fatti = p.auto.giri; if (!p.tempo && fatti > p.giri.length) { const t = this.t - p.inizio; p.giri.push(t); p.inizio = this.t; if (p.tu) { if (t < this.migliore) this.migliore = t; } if (fatti >= this.nGiri) { p.tempo = this.t; if (p.tu) { this.classifica(); this.finita = true; this.fatti.push({ che: 'fine', n: p.posto }); } } else if (p.tu) this.fatti.push({ che: 'giro', n: fatti + 1 }); } }
    this.classifica();
  }
  private classifica(zitta = false) { const ora = this.io.posto; this.ordine = [...this.piloti].sort((a, b) => (a.tempo && b.tempo ? a.tempo - b.tempo : a.tempo ? -1 : b.tempo ? 1 : b.auto.avanti - a.auto.avanti)); this.ordine.forEach((p, i) => (p.posto = i + 1)); if (zitta) { this.annunciato = this.io.posto; return; } if (this.io.posto !== ora) this.daQuando = this.t; if (this.t > 3 && !this.io.tempo && this.io.posto !== this.annunciato && this.t - this.daQuando > 0.8) { this.fatti.push({ che: this.io.posto < this.annunciato ? 'sorpasso' : 'sorpassato', n: this.io.posto }); this.annunciato = this.io.posto; } } // si annuncia solo un posto tenuto per un po'
  /** Girati al contrario o piantati contro un muretto: dopo un attimo si torna in mezzo alla strada. */
  private sblocca(p: Pilota, dt: number) { const a = p.auto, q = punto(a.s), storto = Math.sin(a.g) * q.tx + Math.cos(a.g) * q.tz < -0.2, t = this.t > 3 && !p.tempo && (storto || a.vel < 2.5) ? (this.fermi.get(p) ?? 0) + dt : 0; this.fermi.set(p, t); if (t > 1.8) this.rimetti(p); }
  rimetti(p = this.io) { const a = p.auto, q = posto(a.s, 0), giri = a.giri; a.metti(q.x, q.z, q.g); a.giri = giri; a.vel = 14; a.verso = 0; a.sterzo = 0; a.fantasma = 2; this.fermi.set(p, 0); if (p.tu) this.fatti.push({ che: 'rimesso' }); }
  /** La scia: dietro a un'auto, vicini e in fila, si va di più e il turbo si carica. */
  private vicini(p: Pilota) { const a = p.auto; let s = 0; for (const q of this.piloti) if (q !== p) { const l = fra(q.auto.s, a.s), w = Math.abs(q.auto.d - a.d); if (l > 3 && l < 26 && w < 1.8 && a.vel > 35) s = Math.max(s, 1 - (l - 3) / 30); } a.scia += (s - a.scia) * 0.03; if (a.scia > 0.2) a.turbo = Math.min(1, a.turbo + DT * 0.07 * a.scia); }
  /** Chi guida da solo: guarda avanti, frena per la curva più stretta, si sposta se ha qualcuno davanti. */
  guida(p: Pilota, dt: number, foga: number): Comando {
    const a = p.auto, v = a.vel; let freno = 0, gas = 1; const A = a.scheda; p.fase += dt * 0.35;
    // dove stare: dentro la curva che arriva, fuori prima
    const k1 = punto(a.s + 18 + v * 0.45).k, k2 = punto(a.s + 40 + v * 1.5).k; const W = this.stretta; let meta = (stringi(k1 * 340, -4.6, 4.6) - stringi(k2 * 130, -3, 3) * (Math.abs(k1) < 0.004 ? 1 : 0) + Math.sin(p.fase) * 0.7) * W;
    for (const q of this.piloti) if (q !== p) { const l = fra(q.auto.s, a.s); if (l > 0 && l < 8 + (v - q.auto.vel) * 1.2 && v > q.auto.vel - 2 && Math.abs(q.auto.d - a.d) < 2.6) meta = q.auto.d + (q.auto.d > 0 ? -3.4 : 3.4) * Math.max(W, 0.75); else if (Math.abs(l) < 5 && Math.abs(q.auto.d - a.d) < 3) meta += Math.sign(a.d - q.auto.d) * 1.2; }
    p.linea += stringi(stringi(meta, -5.4 * W, 5.4 * W) - p.linea, -5 * dt, 5 * dt);
    let vm = 999; for (let l = 0; l < 90; l += 6) { const k = Math.abs(punto(a.s + l).k); if (k > 0.002) vm = Math.min(vm, Math.sqrt((A.tenuta * (k > 0.018 ? 1.36 : 1.14) * foga * p.bravura ** 2) / k + 2 * 22 * Math.max(0, l - 4))); }
    if (v > vm + 1) { gas = 0; freno = Math.min(1, (v - vm) / 6); }
    if (foga === 1) for (const q of this.piloti) if (q !== p && !q.auto.fantasma) { const l = fra(q.auto.s, a.s); if (l > 2 && l < 5.2 + Math.max(0, v - q.auto.vel) * 0.35 && Math.abs(q.auto.d - a.d) < 2 && v > q.auto.vel - 0.5) { gas = 0; freno = Math.max(freno, Math.min(0.6, (v - q.auto.vel) * 0.12)); } } // niente tamponamenti: prima si rallenta, poi si passa di lato
    const q = posto(a.s + 9 + v * 0.36, p.linea), m = Math.atan2(q.x - a.x, q.z - a.z) - a.dir, e = Math.atan2(Math.sin(m), Math.cos(m)), kk = punto(a.s + 6 + v * 0.2).k, serve = (e * 2.6 * v) / A.tenuta; const stretta = v > 21 && Math.abs(kk) > (a.verso ? 0.012 : 0.017) && foga === 1;
    const io = this.io.auto.avanti - a.avanti; a.fattore = p.tu ? 0.7 : p.bravura * (1 + stringi(io / 520, [-0.16, -0.13, -0.04][this.livello], [0.02, 0.04, 0.05][this.livello]) * (this.io.tempo ? 0 : 1)); // chi è lontano aspetta o rincorre, appena
    return { gas, freno, sterzo: stringi(a.verso ? a.verso * stringi((Math.abs(kk) * v * v / (A.tenuta * 1.42) * 0.55 - 0.34) / 0.3, -1, 1) + e * 4.5 : stretta ? Math.sign(kk) * Math.max(0.3, Math.abs(serve)) : serve, -1, 1), deriva: stretta, turbo: !stretta && !p.tu && a.turbo > (a.spinge ? 0.02 : 0.55) && Math.abs(k2) < 0.004 && Math.abs(kk) < 0.004 };
  }
}
export { FERMO };
