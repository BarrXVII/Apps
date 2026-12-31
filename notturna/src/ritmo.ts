/** Tiene il gioco fluido: guarda quanto dura un fotogramma e regola nitidezza e livello di grafica da solo. Nessuna grafica qui: si prova coi test. */
export interface Resa { /** Livello di grafica. */ q: number; /** Nitidezza, 1 = piena. */ scala: number }
const GIRO = 40, BUONO = 1 / 54, MINIMA = 0.6;
export class Ritmo {
  private somma = 0; private n = 0; private male = 0; private bene = 0; private tetto = 9; private salita = -1; private prima: (Resa & { dt: number }) | null = null; private fermo = 0;
  /** massimo: il livello pensato per questo tipo di dispositivo. */
  constructor(public r: Resa, private massimo: number) {}
  private get voto() { return this.r.q + this.r.scala * 0.99; }
  /** Da chiamare a ogni fotogramma; dà la resa nuova quando va cambiata. */
  passo(dt: number): Resa | null {
    if (dt >= 0.095) return null; // caricamenti e ritorni alla scheda non contano
    this.somma += dt; if (++this.n < GIRO) return null; const m = this.somma / this.n, durata = this.somma; this.somma = this.n = 0; if (this.fermo > 0) { this.fermo -= durata; return null; }
    if (this.salita >= 0) this.salita += durata;
    if (m > BUONO) {
      this.bene = 0; if (++this.male < 2) return null; this.male = 0; if (this.salita >= 0 && this.salita < 20) this.tetto = Math.min(this.tetto, this.voto); this.salita = -1; this.prima ??= { ...this.r, dt: m };
      const { q, scala } = this.r; if (scala > MINIMA + 0.01) return (this.r = { q, scala: Math.max(MINIMA, scala * Math.min(0.92, Math.max(0.75, Math.sqrt(1 / 60 / m)))) }); if (q > 0) return (this.r = { q: q - 1, scala: 0.85 });
      // al minimo e non è cambiato niente: è il telefono che si limita da solo (risparmio energetico), inutile rovinare l'immagine
      const p = this.prima; if (m > p.dt * 0.93) { this.r = { q: p.q, scala: p.scala }; this.fermo = 60; this.prima = null; return this.r; } this.prima = null; this.fermo = 20; return null;
    }
    this.male = 0; this.prima = null; this.bene += durata; if (this.bene < 18) return null; this.bene = 0; const { q, scala } = this.r, su: Resa = scala < 0.99 ? { q, scala: Math.min(1, scala + 0.1) } : { q: q + 1, scala: 0.8 }; if (su.q > this.massimo || su.q + su.scala * 0.99 > this.tetto - 0.07) return null; this.salita = 0; return (this.r = su);
  }
}
