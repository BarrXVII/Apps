/** Venti secondi di prova: il gioco si misura da solo e sceglie la grafica che regge. */
export const TEMPI = [6, 7, 7], SCARTO = 1.4;
/** Fotogrammi al secondo di Bassa, Media e Alta → livello da usare e quanto ridurre i punti. */
export function scegli(f: number[]): { l: number; dens: number } { const serve = Math.min(50, f[0] * 0.92); let l = 0; for (let i = 1; i < f.length; i++) if (f[i] >= serve) l = i; else break; return { l, dens: l === 0 && f[0] < 40 ? Math.max(0.5, Math.sqrt(f[0] / 45)) : 1 }; }
export class Prova {
  l = 0; t = 0; private n = 0; private s = 0; f: number[] = []; fine = false;
  /** Vero quando cambia livello o finisce. */
  passo(dt: number) { if (this.fine) return false; this.t += dt; if (this.t > SCARTO) { this.n++; this.s += dt; } if (this.t < TEMPI[this.l]) return false; this.f.push(this.n / Math.max(0.001, this.s)); this.t = this.n = this.s = 0; if (this.l === TEMPI.length - 1 || this.f.at(-1)! < 24) { while (this.f.length < TEMPI.length) this.f.push(0); this.fine = true; } else this.l++; return true; }
  get quanto() { return this.fine ? 1 : (TEMPI.slice(0, this.l).reduce((a, b) => a + b, 0) + this.t) / 20; }
}
