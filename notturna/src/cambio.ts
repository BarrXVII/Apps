/** Il cambio automatico: serve al suono, al contagiri e alle vampate fra una marcia e l'altra. */
const M = [0, 15, 24, 34, 45, 57, 80];
export class Cambio {
  marcia = 1; giri = 0;
  /** Vero nel momento in cui sale di marcia. attesa: gas a vuoto prima del via. */
  passo(vel: number, attesa: number, dt: number) { let su = false; while (this.marcia < 6 && vel > M[this.marcia] * 1.01) { this.marcia++; su = true; } while (this.marcia > 1 && vel < M[this.marcia - 1] * 0.86) this.marcia--; const da = M[this.marcia - 1] * 0.55, r = Math.min(1.08, Math.max(attesa * 0.85, 0.2 + 0.8 * (vel - da) / (M[this.marcia] - da))); this.giri += (r - this.giri) * (1 - Math.exp(-dt * 15)); return su; }
}
