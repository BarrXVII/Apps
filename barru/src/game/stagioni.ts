// Quello che gli abitanti dicono della stagione e delle feste: così il calendario si impara
// chiacchierando, senza aprire nessuna finestra. Solo testi e regole, niente grafica.
import { calendarAt, festaAt, festaNow, festaTomorrow, seasonView, type FestaId, type SeasonId } from './calendar';

/** Frasi di chiunque, per stagione. */
const TUTTI: Record<SeasonId, string[]> = {
  primavera: ['Senti che profumo? I prati si sono svegliati tutti insieme.', 'Dopo tutta quella neve, un fiore fa più rumore di una campana.', 'Le trote risalgono il fiume: chi ha una lenza la bagni adesso.'],
  estate: ['Che caldo! La sera si sta in piazza finché il sole ne ha voglia.', 'Hai visto i girasoli? Si girano a guardarti, giuro.', 'Di notte i prati sono pieni di lucciole. Vacci, una volta.'],
  autunno: ['Ho appena finito di spazzare le foglie. Guarda: sono di nuovo lì.', 'Se vedi un mucchio di foglie e non ci corri dentro, sei invecchiato.', 'Le giornate si accorciano. È tempo di zucche e di castagne.'],
  inverno: ['Copriti! Stanotte ha gelato anche il secchio del pozzo.', 'Nella neve si vedono le orme di tutti: niente segreti, d’inverno.', 'I bambini hanno fatto i pupazzi di neve. Non dire a Tito che ne ho calpestato uno.'],
};

/** Qualcuno ha la sua. */
const SUE: Record<string, Partial<Record<SeasonId, string>>> = {
  fabbro: { inverno: 'D’inverno tutti vengono a scaldarsi alla mia fucina. Nessuno compra niente.', estate: 'Con questo caldo la forgia è un castigo. Ma il ferro non aspetta l’autunno.' },
  berta: { inverno: 'Mettiti la sciarpa, che poi ti ammali e chi ti cura? Io, ti curo.', autunno: 'Ho messo su la zuppa di castagne. Fabio dice che la fa meglio lui. Povero Fabio.' },
  tito: { inverno: 'Il pupazzo più bello è il mio! Quello storto.', autunno: 'Io so dove sono TUTTI i mucchi di foglie. Tutti.', estate: 'Ho preso una lucciola! Poi l’ho lasciata andare, aveva da fare.' },
  becchino: { inverno: 'Terra gelata, pala che rimbalza. D’inverno conviene non morire.', autunno: 'Tutto cade, in autunno. Per me è la stagione più onesta.' },
  bardo: { primavera: 'In primavera gli accordi si aprono da soli. Io fingo di suonarli.', inverno: 'Con le dita gelate suono solo canzoni lente. Il pubblico crede sia un’idea.' },
  mirta: { primavera: 'Adesso le erbe hanno tutta la forza: raccoglile la mattina presto.' },
  ambulante: { inverno: 'Merce d’inverno! Domani è già primavera e io sono già altrove.', estate: 'Merce d’estate: fresca, leggera e già quasi finita.' },
};

const DOMANI: Record<FestaId, string> = {
  disgelo: 'Domani c’è la Festa del Disgelo! Dalle nove, in piazza: si balla intorno al palo di maggio.',
  lanterne: 'Domani è la Notte delle Lanterne: si vola via con gli occhi, e poi i fuochi d’artificio. Ti aspettiamo in piazza.',
  raccolto: 'Domani è la Festa del Raccolto! Ci sarà la gara della zucca gigante: allenati a guardare le zucche.',
  zucche: 'Domani è la Notte delle Zucche. Se senti ridere una zucca, non rispondere.',
  ceppo: 'Domani è la Notte del Ceppo: accendiamo il grande abete in piazza, e i lumini nella neve.',
};
const OGGI: Record<FestaId, string> = {
  disgelo: 'Oggi si balla! Gelsomina è in piazza: chiedile della danza del Disgelo.',
  lanterne: 'È la Notte delle Lanterne! Resta fino a buio, i fuochi sopra la piazza valgono il viaggio.',
  raccolto: 'Festa del Raccolto! Vai a vedere le tre zucche in piazza e di’ a Gelsomina qual è la più pesante.',
  zucche: 'È la Notte delle Zucche: ce ne sono otto nascoste per il villaggio. Io non ti ho detto niente.',
  ceppo: 'È la Notte del Ceppo! Chiedi a Gelsomina la torcia: i lumini del villaggio aspettano te.',
};

/**
 * La frase del momento di un abitante, o null se stavolta dice le cose di sempre.
 * `chat` è quante volte ci si è già parlato: la prima chiacchiera del giorno di festa (o della
 * vigilia) parla della festa, poi si alterna con le sue frasi.
 */
export function fraseDelMomento(id: string, tempo: number, chat: number): string | null {
  const oggi = festaNow(tempo) ?? festaAt(tempo);
  const domani = festaTomorrow(tempo);
  const n = Math.abs(chat);
  if (oggi && n % 2 === 0) return OGGI[oggi.id];
  if (domani && n % 3 === 0) return DOMANI[domani.id];
  if (n % 3 !== 1) return null;
  const s = seasonView(tempo).season;
  const sua = SUE[id]?.[s];
  if (sua) return sua;
  let h = calendarAt(tempo).day * 7 + n;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return TUTTI[s][h % TUTTI[s].length];
}
