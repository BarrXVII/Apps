// I gingilli: cose senza alcuna utilità, che qualcuno però vuole comprare. Solo dati.
export interface Gingillo { id: string; name: string; desc: string; price: number; rarity: 0 | 1 | 2 | 3; px: string }
const g = (id: string, name: string, price: number, rarity: 0 | 1 | 2 | 3, px: string, desc: string): Gingillo => ({ id, name, price, rarity, px, desc });
export const GINGILLI: Gingillo[] = [
  g('bottone', 'Bottone spaiato', 6, 0, 'bottone', 'Da qualche parte c’è una giacca che lo rimpiange.'),
  g('cucchiaio', 'Cucchiaio piegato', 8, 0, 'cucchiaio', 'Piegato con la forza. O con molta noia.'),
  g('dado', 'Dado truccato', 12, 0, 'dado', 'Fa sempre quattro. Un trucco poco ambizioso.'),
  g('ditale', 'Ditale della sarta', 10, 0, 'ditale', 'Ammaccato in un punto solo: quello giusto.'),
  g('dente-latte', 'Dente da latte', 9, 0, 'dente', 'In una scatolina, con una data. Nessun nome.'),
  g('nastro', 'Nastro rosso', 14, 0, 'nastro', 'Ancora annodato a fiocco.'),
  g('pipa', 'Pipa di gesso', 22, 1, 'pipa', 'Sa ancora di sera d’inverno.'),
  g('occhiali', 'Occhiali senza lenti', 24, 1, 'occhiali', 'Chi li portava voleva solo sembrare istruito.'),
  g('carillon', 'Carillon rotto', 38, 1, 'carillon', 'Tre note, poi si pente.'),
  g('soldatino', 'Soldatino di stagno', 30, 1, 'soldatino', 'Fa la guardia da trent’anni. Nessuno gli ha detto di smettere.'),
  g('medaglione', 'Medaglione con ritratto', 65, 2, 'medaglione', 'Due visi piccolissimi. Uno ride.'),
  g('orologio', 'Orologio fermo', 80, 2, 'orologio', 'Segna l’ora della Notte. Tutti gli orologi dei borghi segnano quell’ora.'),
  g('corona-latta', 'Corona di latta', 90, 2, 'corona-latta', 'Per recite scolastiche e re molto poveri.'),
  g('uovo-smalto', 'Uovo smaltato', 160, 3, 'uovo', 'Dentro ce n’è un altro. E dentro un altro ancora. L’ultimo è vuoto.'),
  g('anello-nozze', 'Anello di nozze', 140, 3, 'anello', 'Inciso: «torna presto».'),
  g('bustina', 'Bustina trasparente di farina', 45, 1, 'bustina', 'È farina. Trasparente è la bustina. Rocco chiede di non fare domande.'),
  g('piuma-rosa', 'Piuma di plastica rosa', 120, 3, 'piuma', 'Non viene da nessun uccello conosciuto.'),
];
/** Un gingillo a caso: i belli escono di rado, un po' di più nei posti ricchi. */
export function pesca(rnd: () => number, fortuna = 0): string {
  const l = GINGILLI.filter((q) => q.id !== 'bustina' && q.id !== 'piuma-rosa'), pesi = l.map((q) => [10, 4, 1.4 + fortuna, 0.4 + fortuna * 0.5][q.rarity]);
  let t = rnd() * pesi.reduce((s, v) => s + v, 0);
  for (let i = 0; i < l.length; i++) if ((t -= pesi[i]) <= 0) return l[i].id;
  return l[0].id;
}
