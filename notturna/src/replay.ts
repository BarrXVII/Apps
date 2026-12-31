/** Il replay: registra la gara a 24 scatti al secondo, sceglie i momenti migliori e li monta come un film. Nessuna grafica. */
import { Auto } from './fisica'; import type { Gara } from './gara'; import { sotto } from './pista';
const HZ = 24, MAX = HZ * 420, CAMPI = ['x', 'z', 'g', 'dir', 'vel', 'salto', 'giraV', 'acc', 'slitta', 'sterzo', 'verso', 'freno', 'spinge', 'botto', 'bottoLato', 's'] as const, N = CAMPI.length, ANGOLI = new Set(['g', 'dir']), SCATTI = new Set(['verso', 'freno', 'bottoLato', 's']);
export type Piano = 'ciglio' | 'gru' | 'ruota' | 'muso' | 'drone';
export interface Scena { da: number; al: number; /** Il momento clou: qui si rallenta. */ clou: number; lento: boolean; piani: Piano[]; che: string }
export class Nastro {
  private f: Float32Array[] = []; private t0 = -1; momenti: { t: number; peso: number; che: string }[] = [];
  segna(che: string, peso: number, t: number) { if (t > 1.5) this.momenti.push({ che, peso, t }); }
  passo(g: Gara) { const n = Math.floor((g.t + 1) * HZ); if (g.t < -1 || n <= this.t0 || this.f.length >= MAX) return; this.t0 = n; const b = new Float32Array(g.piloti.length * (N + 1)); g.piloti.forEach((p, i) => { const o = i * (N + 1); CAMPI.forEach((c, k) => (b[o + k] = Number(p.auto[c]))); b[o + N] = p.fuori ? 0 : 1; }); while (this.f.length < n) this.f.push(b); this.f.push(b); }
  get dura() { return (this.f.length - 1) / HZ - 1; }
  /** Rimette tutte le auto dov'erano al secondo t. Dice chi c'era ancora. */
  a(t: number, auto: Auto[]): boolean[] { const q = Math.max(0, Math.min(this.f.length - 1.001, (t + 1) * HZ)), i = Math.floor(q), k = q - i, A = this.f[i], B = this.f[i + 1] ?? A; return auto.map((a, j) => { const o = j * (N + 1), salta = Math.hypot(B[o] - A[o], B[o + 1] - A[o + 1]) > 7; CAMPI.forEach((c, n) => { const x = A[o + n], y = B[o + n]; let v = x; if (!SCATTI.has(c) && !salta) v = ANGOLI.has(c) ? x + Math.atan2(Math.sin(y - x), Math.cos(y - x)) * k : x + (y - x) * k; (a as unknown as Record<string, number | boolean>)[c] = c === 'freno' ? v > 0.5 : v; }); return A[o + N] > 0.5; }); }
  /** Partenza, i momenti più belli senza sovrapporsi, arrivo. */
  monta(): Scena[] {
    const fine = this.dura, l: Scena[] = [], libero = (da: number, al: number) => l.every((s) => al < s.da - 0.3 || da > s.al + 0.3), metti = (da: number, al: number, clou: number, lento: boolean, piani: Piano[], che: string) => { da = Math.max(-0.8, da); al = Math.min(fine, al); if (al - da > 1.2 && libero(da, al)) l.push({ da, al, clou, lento, piani, che }); };
    metti(-0.6, 3.2, 0, false, ['muso', 'ciglio'], 'via'); metti(fine - 3.6, fine, fine - 0.5, true, ['drone', 'ciglio'], 'fine'); const P: Record<string, Piano[][]> = { sorpasso: [['ciglio', 'muso'], ['gru', 'ruota']], serie: [['ruota', 'ciglio'], ['drone', 'gru']], botto: [['ciglio', 'gru']], nos: [['muso', 'ciglio'], ['drone', 'ruota']], eliminato: [['gru', 'muso']] }, conta: Record<string, number> = {};
    for (const m of [...this.momenti].sort((a, b) => b.peso - a.peso)) { if (l.length >= 6) break; const v = P[m.che] ?? P.nos, n = conta[m.che] ?? 0; if (n > 2) continue; const prima = l.length; metti(m.t - 2.3, m.t + 1.9, m.t, m.che === 'botto' || m.che === 'sorpasso', v[n % v.length], m.che); if (l.length > prima) conta[m.che] = n + 1; }
    return l.sort((a, b) => a.da - b.da);
  }
}
export class Film {
  scene: Scena[]; n = 0; t: number; finito = false; auto: Auto[]; vivi: boolean[] = []; /** Vero al cambio di inquadratura. */ taglio = true; piano: Piano = 'muso'; /** Dove sta la camera fissa. */ sCam = 0; lato = 1; private io: number; private provaA: Auto[];
  constructor(private r: Nastro, g: Gara) { this.scene = r.monta(); this.t = this.scene[0]?.da ?? 0; this.finito = !this.scene.length; const copia = () => g.piloti.map((p) => new Auto(p.auto.scheda, p.auto.id)); this.auto = copia(); this.provaA = copia(); this.io = g.piloti.indexOf(g.io); if (!this.finito) { this.vivi = r.a(this.t, this.auto); this.inquadra(0); } }
  get mio() { return this.auto[this.io]; } private meta = 0; velocita = 1;
  private inquadra(k: number) { const s = this.scene[this.n], da = k ? (s.da + s.al) / 2 : s.da, al = k ? s.al : (s.da + s.al) / 2; this.meta = k; this.taglio = true; this.piano = s.piani[k]; this.r.a(da + (al - da) * 0.62, this.provaA); this.sCam = this.provaA[this.io].s; this.lato = (this.n + k) % 2 ? 1 : -1; if (this.piano === 'gru' && sotto(this.sCam) > -20) this.piano = 'ciglio'; }
  passo(dt: number) { if (this.finito) return 0; const s = this.scene[this.n], v = s.lento ? 1 - 0.68 * Math.max(0, 1 - ((this.t - s.clou) / 0.75) ** 2) : 1; this.velocita = v; this.t += dt * v; if (this.t >= s.al) { if (++this.n >= this.scene.length) { this.finito = true; return 0; } this.t = this.scene[this.n].da; this.inquadra(0); } else if (!this.meta && this.t > (s.da + s.al) / 2) this.inquadra(1); this.vivi = this.r.a(this.t, this.auto); return dt * v; }
}
