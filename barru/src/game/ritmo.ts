// Il ritmo del gioco: il mondo avanza a passi fissi di 1/60 di secondo, lo schermo no.
// Qui si fanno combaciare, così il movimento scorre liscio anche quando i due non coincidono.
export const PASSO = 1 / 60;

/**
 * Durata di un fotogramma ripulita. I telefoni arrotondano gli orari al millesimo (16, 17, 17…): senza
 * correzione ogni tanto un fotogramma faceva zero passi e quello dopo due, e tutto andava a scatti.
 * Se la durata è quasi un numero intero di passi la si porta a quel numero.
 */
export function pulisci(dt: number): number {
  const n = Math.round(dt / PASSO);
  return n >= 1 && Math.abs(dt - n * PASSO) < 0.0021 ? n * PASSO : dt;
}

interface Mobile {
  x: number;
  z: number;
}

/**
 * Posizioni a metà fra due passi. Quando il telefono non tiene i 60 il numero di passi cambia da un
 * fotogramma all'altro: si disegna ogni cosa nel punto in cui sarebbe davvero in quell'istante.
 */
export class Fluido {
  private chi: Mobile[] = [];
  /** x e z prima dell'ultimo passo */
  private prima: number[] = [];
  private vere: number[] = [];
  private spostati = false;

  /** Da chiamare subito prima dell'ultimo passo del fotogramma. */
  segna(...liste: Iterable<Mobile>[]) {
    this.chi.length = this.prima.length = 0;
    for (const l of liste)
      for (const m of l) {
        this.chi.push(m);
        this.prima.push(m.x, m.z);
      }
  }

  /** Sposta tutto dove si vede in questo istante (`k` = quanto si è andati oltre l'ultimo passo, 0..1). */
  mostra(k: number) {
    if (this.spostati) return;
    this.spostati = true;
    this.vere.length = 0;
    for (let i = 0; i < this.chi.length; i++) {
      const m = this.chi[i];
      this.vere.push(m.x, m.z);
      const dx = m.x - this.prima[i * 2];
      const dz = m.z - this.prima[i * 2 + 1];
      // un salto (viaggio, risveglio) non si attraversa
      if (dx * dx + dz * dz > 2.25) continue;
      m.x -= dx * (1 - k);
      m.z -= dz * (1 - k);
    }
  }

  /** Rimette tutto al posto vero: il gioco non si accorge di niente. */
  rimetti() {
    if (!this.spostati) return;
    this.spostati = false;
    for (let i = 0; i < this.chi.length; i++) {
      this.chi[i].x = this.vere[i * 2];
      this.chi[i].z = this.vere[i * 2 + 1];
    }
  }

  /** Cambio di mondo: niente da spostare. */
  vuota() {
    this.rimetti();
    this.chi.length = this.prima.length = 0;
  }
}
