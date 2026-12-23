// Un errore in un pezzo del disegno (una bestia, una lanterna, un effetto) non deve mai fermare
// l'immagine: si salta quel pezzo per questo fotogramma e il resto va avanti.
const detti = new Map<string, number>();

/** Vero se è andata bene. L'errore si scrive in console al massimo una volta ogni 5 secondi per nome. */
export function riparo(nome: string, fai: () => void): boolean {
  try {
    fai();
    return true;
  } catch (e) {
    const ora = performance.now();
    if (ora - (detti.get(nome) ?? -1e9) > 5000) {
      detti.set(nome, ora);
      console.error(`errore nel disegno (${nome})`, e);
    }
    return false;
  }
}
