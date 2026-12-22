// Risoluzione che si adatta: decide a che gradino disegnare guardando quanto dura un fotogramma.
// Scende se il telefono non regge, torna indietro se scendere non è servito (la lentezza era altrove, o
// il risparmio energetico tiene i 30 fps), e quando la scena si alleggerisce riprova a salire.
/** oltre questa media (ms) un fotogramma è lento: sotto i 51 al secondo circa */
const LENTO = 19.5;
/** sotto questa media il telefono tiene il passo dello schermo e si può provare a salire */
const LISCIO = 17.6;
const FINESTRA = 60;

export class Adatta {
  gradino = 0;
  private n = 0;
  private ms = 0;
  private lente = 0;
  private lisce = 0;
  /** media di prima dell'ultima discesa: serve a capire se è servita (0 = niente da controllare) */
  private prima = 0;
  /** la finestra dopo un cambio parte con le tele rifatte: non fa testo */
  private salta = 0;
  private fermoFino = 0;
  /** finestre lisce da aspettare prima di riprovare a salire: raddoppiano a ogni tentativo fallito */
  private pazienza = 8;
  /** finestre passate dall'ultima salita di prova (-1 = nessuna in corso) */
  private prova = -1;

  constructor(private readonly gradini: number) {}

  /** La finestra di gioco ha cambiato misura: le misure in corso non valgono più, il gradino sì. */
  riparti() {
    this.n = this.ms = this.lente = this.lisce = 0;
  }

  /** Un fotogramma durato `ms` all'istante `ora`. Vero se il gradino è cambiato. */
  passo(ms: number, ora: number): boolean {
    // pause, caricamenti e schede nascoste non contano
    if (ms > 120 || ms <= 0) return false;
    this.n++;
    this.ms += ms;
    if (this.n < FINESTRA) return false;
    const media = this.ms / this.n;
    this.n = this.ms = 0;
    if (this.salta > 0) {
      this.salta--;
      return false;
    }
    if (this.prima > 0) {
      const utile = media < this.prima * 0.92;
      this.prima = 0;
      if (!utile) {
        this.fermoFino = ora + 60000;
        return this.vai(-1);
      }
    }
    this.lente = media > LENTO ? this.lente + 1 : 0;
    this.lisce = media < LISCIO ? this.lisce + 1 : 0;
    if (this.prova >= 0 && ++this.prova > 6) {
      // la salita ha retto: la prossima si può tentare presto
      this.prova = -1;
      this.pazienza = 8;
    }
    if (this.lente >= 2 && this.gradino < this.gradini - 1 && ora > this.fermoFino) {
      if (this.prova >= 0) {
        // salire era troppo: si torna dov'era e si aspetta di più prima di riprovare
        this.pazienza = Math.min(160, this.pazienza * 2);
        this.prova = -1;
      } else this.prima = media;
      return this.vai(1);
    }
    if (this.gradino > 0 && this.lisce >= this.pazienza) {
      this.prova = 0;
      return this.vai(-1);
    }
    return false;
  }

  private vai(d: number) {
    this.gradino += d;
    this.riparti();
    this.salta = 1;
    return true;
  }
}
