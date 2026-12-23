// Il secondo atto: Barrù sa di essere il Gigante. Adesso qualcosa, dentro, gli risponde.
// Solo dati: le parti giocate (la Notte, il disastro) stanno in ricordi.ts, le case in tollo.ts.
import type { QuestDef } from '../game/quests';
import type { StorySpot } from '../game/story';

const q = (id: string, name: string, lm: string, dx: number, dz: number, action: string, color = '#ffd9a0'): StorySpot => ({ id, name, anchor: { kind: 'landmark', id: lm }, dx, dz, color, action });
const NEB = '#a8b8d8';
export const LUOGHI_DUE: StorySpot[] = [
  q('pagina-strappata', 'Una pagina strappata', 'cimitero', -3, 3, 'Conta le pagine', NEB),
  q('statua-liscia', 'Statua senza volto', 'malanome', 0, -6, 'Tocca il viso', NEB),
  q('letto-enorme', 'Un letto enorme', 'malanome', -7, 1, 'Misura il letto'),
  q('nomi-malanome', 'Muro raschiato', 'malanome', 6, -3, 'Leggi quello che resta', NEB),
];

const m = (o: Omit<QuestDef, 'requires' | 'main'> & { requires?: string[] }, main = true): QuestDef => ({ requires: [], main, ...o });

export const ATTO_DUE: QuestDef[] = [
  // ───── capitolo cinque: grande quanto serve ─────
  m({
    id: 'gigante', title: 'Grande quanto serve', giver: 'berta', level: 14, requires: ['nome'], reward: { xp: 900, coins: 300, points: 1 },
    offer: 'Lucia dice che il Gigante la teneva in mano piano piano. Allora si può fare piano, Barrù. Se quella cosa è in te, meglio che ti obbedisca di giorno, con me che guardo, che di notte da sola. Torna al pozzo. Stavolta, quando il riflesso resta fermo, non battere le palpebre.',
    progress: 'Il pozzo, il riflesso, e poi la quercia. Io metto su l’acqua.',
    done: 'Ti ho visto da qui. Tutti ti hanno visto da qui. Qualcuno è scappato, e hai fatto finta di niente, ma io ti conosco. Usalo quando serve e basta: ogni volta che cresci tu, la nebbia si alza di un dito.',
    objective: { kind: 'passi', label: 'Impara a essere il Gigante', passi: [
      { k: 'usa', luogo: 'pozzo-tollo', label: 'Guarda nel pozzo di Tollo', leggi: { titolo: 'Quello di sotto', tipo: 'Riflesso', testo: 'Il riflesso resta fermo. È grande, stanco, ha la tua faccia. Non ti minaccia. Alza una mano e aspetta che tu alzi la tua. «Finalmente», dice la tua bocca. Tu non l’hai mossa.' }, pensa: 'Lo sento nelle ossa. Come uno starnuto che non arriva.' },
      { k: 'vai', luogo: 'quercia', label: 'Vai alla quercia, lontano dalle case' },
      { k: 'evento', tipo: 'gigante', n: 1, label: 'Tocca «Gigante» e diventa grande', pensa: 'Da quassù si vede casa. Non ricordavo che fosse così piccola.' },
      { k: 'difendi', luogo: 'quercia', nemici: [['orco', 'lupo', 'lupo', 'cinghiale'], ['orco', 'orco', 'ghoul', 'ghoul', 'lupo']], label: 'La Nebbia manda qualcuno: resisti' },
    ] },
  }),
  m({
    id: 'ricordo', title: 'La Notte della Nebbia', giver: 'isotta', level: 15, requires: ['gigante'], reward: { xp: 1100, coins: 350, points: 1 },
    offer: 'Tu ricordi l’inizio, forse. Io ricordo la fine, vista da un tetto. In mezzo c’è un buco, e in quel buco sono sparite tremila persone. Siediti. Ti racconto la mia metà, tu chiudi gli occhi e mi dici la tua. Se fa male, continua.',
    progress: 'Chiudi gli occhi. Torna indietro. Io sono qui.',
    done: 'Eri il più forte di tutti, e hai fatto l’unica cosa che non si fa con la forza. Hai detto «prendi me». E loro sono scappati dall’uomo che li portava in salvo. Non lo sapevano. Io lo sapevo, Barrù, e non ho parlato. Per tre giorni. È il mio buco, questo.',
    objective: { kind: 'passi', label: 'Rivivi la Notte della Nebbia', passi: [
      { k: 'vivi', ricordo: 'notte', label: 'Torna a quella notte', pensa: 'Li ho portati in salvo tutti. Nessuno mi ha detto grazie. Nemmeno io.' },
      { k: 'parla', npc: 'lucia', label: 'Parla con Lucia, a Ca’ del Ponte', dice: 'Lo sapevo! Lo dicevo a tutti che eri tu! …Però, Barrù, quella notte parlavi con qualcuno. Dicevi «no» e poi rispondevi «sì». Ma la voce era una sola.' },
    ] },
  }),
  // ───── capitolo sei: la Nebbia ha una voce ─────
  m({
    id: 'voce', title: 'Qualcuno risponde', giver: 'guglielmo', level: 16, requires: ['ricordo'], reward: { xp: 1200, coins: 380, points: 1 },
    offer: 'Barrù, vieni a vedere la lavagna. La mattina la trovo scritta, lo sai. Una data, un saluto. Stamattina no. Stamattina c’è una frase intera, ed è la tua scrittura. La U storta e tutto. Dimmi che l’hai fatta tu. Per favore.',
    progress: 'La lavagna è ancora lì. Non l’ho cancellata: non viene via.',
    done: 'Una pagina strappata, tra i morti. Un borgo che nessuno nomina. Insegno geografia da trent’anni e ti giuro che su quella mappa, a est dei Mulini, c’è sempre stato un buco. E nessuno, mai, mi ha chiesto perché.',
    objective: { kind: 'passi', label: 'Scopri chi parla con la tua voce', passi: [
      { k: 'usa', luogo: 'lavagna', label: 'Leggi la lavagna', leggi: { titolo: 'La mia scrittura', tipo: 'Lavagna di Fontescura', testo: '«NON SEI IL PRIMO. CHIEDI A CHI MANCA.» Il gesso è ancora umido. Hai le dita bianche. Non hai toccato niente, da quando sei entrato.' }, pensa: '«Sei lento», dice qualcuno. Con la mia voce.' },
      { k: 'usa', luogo: 'pagina-strappata', label: 'Cerca chi manca nel registro dei morti', leggi: { titolo: 'Pagina 31', tipo: 'Registro di Santa Croce', testo: 'Dopo la 30 c’è la 32. Lo strappo è vecchio di cent’anni. Sul bordo rimasto si leggono le ultime lettere di una riga: «…anome, borgo, anime duecentosei». E sotto, in piccolo: «non se ne parli».' }, pensa: '«Duecentosei», ripete la voce. «Li ho contati anch’io.»' },
      { k: 'difendi', luogo: 'cimitero', nemici: [['fantasma', 'fantasma', 'scheletro'], ['fantasma', 'ghoul', 'fantasma', 'scheletro']], label: 'Qualcuno non vuole che tu legga' },
    ] },
  }),
  m({
    id: 'primo', title: 'Chi c’era prima', giver: 'livia', level: 17, requires: ['voce'], reward: { xp: 1300, coins: 420, points: 1 },
    offer: 'Un borgo a est dei Mulini? Impossibile, ci sono pas… ci sono… Aspetta. Ho la strada, qui, sulla carta. L’ho disegnata io. Finisce in un punto bianco e non mi sono mai chiesta perché. Barrù, ho la pelle d’oca. Vacci tu. E scrivimi il nome, che sennò lo perdo di nuovo.',
    progress: 'A est dei Mulini. La strada c’è. Basta volerla vedere.',
    done: 'Malanome. Lo scrivo. M, A, L… come continuava? Ma-la-no-me. Lo scrivo grande, a inchiostro. Barrù, se domani ti chiedo di che stiamo parlando, tu ripetimelo.',
    objective: { kind: 'passi', label: 'Trova il borgo che nessuno ricorda', passi: [
      { k: 'vai', luogo: 'malanome', label: 'Segui la strada a est dei Mulini', pensa: 'Le case sono intere. I tetti sono buoni. Ma non c’è un nome su nessuna porta.' },
      { k: 'usa', luogo: 'statua-liscia', label: 'Guarda la statua', leggi: { titolo: 'Liscia', tipo: 'Statua', testo: 'Una donna enorme, inginocchiata, con le mani a coppa. Il viso non è rotto. È stato consumato, come il piede di un santo: da qualcuno che lo toccava ogni giorno per cercare di ricordarlo.' } },
      { k: 'usa', luogo: 'letto-enorme', label: 'Guarda il letto nello slargo', leggi: { titolo: 'Dodici passi', tipo: 'Letto', testo: 'Un letto lungo dodici passi, fatto con le travi di una stalla. Ci hanno cucito sopra dieci coperte. Qui, per un po’, qualcuno ha voluto bene a un gigante.' }, pensa: '«Per un po’», dice la voce. «È sempre per un po’.»' },
      { k: 'parla', npc: 'ines', label: 'C’è qualcuno, seduto nella nebbia', dice: 'Non alzarti sulle punte, ti vedo benissimo. Mi chiamo Ines. Ho fatto anch’io il tuo patto, cent’anni fa. «Prendi me», ho detto. Che fantasia, eh? Ero la più forte. La Nebbia ha preso i miei e io li ho riportati, uno per uno, in mano. Poi hanno smesso di guardarmi. Poi di nominarmi. E quando nessuno ti nomina, la voce che senti in testa diventa l’unica che hai.' },
      { k: 'usa', luogo: 'nomi-malanome', label: 'Leggi il muro', leggi: { titolo: 'Duecentosei', tipo: 'Muro raschiato', testo: 'Duecentosei nomi, scritti e poi raschiati. In fondo, uno solo si legge ancora, perché qualcuno lo riscrive ogni mattina: INES. L’inchiostro di oggi è ancora bagnato.' } },
      { k: 'parla', npc: 'ines', label: 'Chiedi a Ines come finisce', dice: 'Finisce che una notte ti addormenti in un paese che ti vuole bene, e ti svegli in un campo di travi. La voce non ti comanda. È peggio: ti dà ragione. Va’ a casa, Barrù. E non dormire. …Dormirai. Dormiamo tutti.' },
    ] },
  }),
  m({
    id: 'disastro', title: 'Una notte sola', giver: 'berta', level: 18, requires: ['primo'], reward: { xp: 1400, coins: 0, points: 1 },
    offer: 'Hai due occhi che sembrano due pozzi. Da quanto non dormi? No, non mi interessa cosa dice quella Ines. A casa mia chi è stanco dorme. Ti ho fatto il letto. Ti chiudo la porta. Resto io a guardia, e se russi ti tiro uno zoccolo.',
    progress: 'Dormi, Barrù. Una notte sola.',
    done: 'Siamo vivi. Tutti. Hai capito? Isotta ci ha fatti uscire dalle finestre, prima. Le case si rifanno. …Non mi guardare così. Sì, ho avuto paura. Di te. Per un momento. È passato. A me è passato. Agli altri ci vorrà di più.',
    objective: { kind: 'passi', label: 'Dormi una notte da Berta', passi: [
      { k: 'vivi', ricordo: 'disastro', label: 'Chiudi gli occhi', pensa: 'Cos’ho fatto. Cos’ho fatto. Cos’ho fatto.' },
      { k: 'parla', npc: 'isotta', label: 'Vai da Isotta, nella città del Re', dice: 'Ti stavo aspettando con la spada in mano. Poi ti ho visto la faccia. …Il Re voleva cento uomini. Gli ho detto che con cento uomini ti avremmo solo dato ragione. Hai rotto cinque case, Barrù. Nessuno è morto. Non è una scusa. È un punto da cui cominciare. Torna da loro. A piedi.' },
    ] },
  }),
  // ───── capitolo sette: pietra su pietra ─────
  m({
    id: 'rovine', title: 'Pietra su pietra', giver: 'berta', level: 19, requires: ['disastro'], reward: { xp: 1500, coins: 200, points: 1 },
    offer: 'Vuoi chiedere scusa? Le parole costano poco, e di questi tempi nessuno le compra. Le travi invece servono. Gino ha accatastato legna e pietre in piazza. Con le tue mani, Barrù: queste. Non quelle grandi. Due di legna e due di pietra per casa, e una sera di lavoro.',
    progress: 'Legna e pietre sono accanto alla piazza. Portale davanti a una casa crollata.',
    done: 'Tre tetti. Hai visto chi è tornato? Ha guardato la casa, poi te, poi di nuovo la casa. Non ti ha salutato. Però ha appeso le tende. È un saluto, a Tollo.',
    objective: { kind: 'passi', label: 'Ricostruisci Tollo con le tue mani', passi: [
      { k: 'evento', tipo: 'casa', n: 1, label: 'Porta 2 di legna e 2 di pietra a una casa crollata', pensa: 'Una trave alla volta. È lento. Va bene che sia lento.' },
      { k: 'evento', tipo: 'casa', n: 2, label: 'Ricostruisci altre due case' },
    ] },
  }),
  m({
    id: 'perdono', title: 'Bussare', giver: 'berta', level: 20, requires: ['rovine'], reward: { xp: 1500, coins: 300, points: 1 },
    offer: 'Adesso viene la parte difficile. Non c’è niente da sollevare. Devi bussare. Rocco, Agata, e poi la Pina, che è la più arrabbiata perché ti voleva più bene. Non spiegare. Ascolta. E se ti chiudono la porta in faccia, ringrazia: vuol dire che la porta c’è.',
    progress: 'Bussa. Ascolta. Non spiegare.',
    done: 'Pina ti ha dato la bambola da aggiustare? Allora è fatta. Gli altri seguono sempre lei. Senti… Ines ha mandato a dire che ti aspetta. Dice che stavolta la voce non se ne va da sola.',
    objective: { kind: 'passi', label: 'Chiedi scusa a Tollo', passi: [
      { k: 'parla', npc: 'rocco', label: 'Bussa da Rocco', dice: 'Io ti faccio il prezzo di sempre. Non perché ti ho perdonato. Perché se cambio il prezzo ho deciso qualcosa, e io non ho ancora deciso niente. Torna domani. E dopodomani.' },
      { k: 'parla', npc: 'agata', label: 'Bussa da Agata', dice: 'Ho pensato di fondere il martello. L’ho messo sul fuoco. Poi ho visto la U storta. Un mostro la U la fa dritta, Barrù. Riprenditelo. E la prossima volta svegliati prima.' },
      { k: 'parla', npc: 'pina', label: 'Bussa da Pina', dice: 'Hai rotto la casa di Amelia e c’era la mia bambola dentro. E io avevo detto a tutti che eri buono! A TUTTI! …La aggiusti? Ha perso un braccio. Anche Amelia ha perso una cosa, ha perso la strada. È giù all’accampamento e ha paura a venire da sola.' },
      { k: 'scorta', npc: 'amelia', a: 'tollo', agguati: [['ghoul', 'lupo', 'lupo'], ['fantasma', 'ghoul', 'orco']], label: 'Riporta Amelia a Tollo', pensa: 'Mi ha preso per la manica. Non se n’è nemmeno accorta.' },
    ] },
  }),
  m({
    id: 'scelta', title: 'L’ultima parola', giver: 'ines', level: 21, requires: ['perdono'], reward: { xp: 2400, coins: 900, points: 3, potions: 2 },
    offer: 'Ti hanno riaperto la porta. A me non è successo. Forse è questo che la voce non sopporta di te. Va’ al Cerchio, dove hai detto «prendi me», e chiamala fuori. Verrà con la tua faccia. Battila. E poi, Barrù, quando sarà in ginocchio, ti farà una domanda. Io ho risposto troppo in fretta.',
    progress: 'Al Cerchio della Nebbia. Verrà con la tua faccia.',
    done: 'Allora hai scelto. Non dirmi se era giusto. Dimmi solo una cosa: il mio nome te lo ricordi ancora? …Ines, sì. Duecentosette, allora. Con te fanno duecentosette.',
    objective: { kind: 'passi', label: 'Affronta la Voce', passi: [
      { k: 'vai', luogo: 'menhir', label: 'Torna al Cerchio della Nebbia', pensa: '«Finalmente», dice. Stavolta fuori dalla mia testa.' },
      { k: 'boss', nemico: 'boss-voce', label: 'Batti la Voce' },
      { k: 'scelta', label: 'Rispondi alla Voce' },
    ] },
  }),
];

export const SECONDARIE_DUE: QuestDef[] = [
  m({
    id: 'fuochi', title: 'Tre fuochi', giver: 'gino', level: 4, requires: ['pietra-canta'], reward: { xp: 320, coins: 160, points: 1 },
    offer: 'Certe notti la nebbia scende davvero. Non quella di sempre: quella. Ho messo tre bracieri attorno alla piazza. Se restano accesi fino all’alba lei gira al largo. Se si spengono… beh, io vado a letto con le scarpe. Mi aiuteresti? Una notte. Quando scende la senti: smettono i grilli.',
    progress: 'Aspetta una notte di nebbia, accendi un braciere e tienili vivi tutti e tre.',
    done: 'Tutti e tre accesi! Ho dormito. Con le scarpe, ma ho dormito.',
    objective: { kind: 'passi', label: 'Tieni accesi i fuochi', passi: [{ k: 'evento', tipo: 'notte', n: 1, label: 'Veglia una notte di nebbia, fino all’alba' }] },
  }, false),
  m({
    id: 'due-segni', title: 'Due segni, una frase', giver: 'rosvita', level: 5, requires: ['udienza'], reward: { xp: 400, coins: 160, points: 1 },
    offer: 'Disegni un segno, aspetti che finisca, ne disegni un altro. Sembri uno che dice una parola e poi va a prendere un caffè. Il primo segno resta nell’aria, lo vedi? Usalo. Cerchio e poi subito V. Senti cosa succede.',
    progress: 'Due segni di fila, senza aspettare. Comincia da cerchio e V.',
    done: 'Ecco. Quella era una frase. Ce ne sono altre sette. Non te le dico: le frasi degli altri non servono a niente.',
    objective: { kind: 'passi', label: 'Combina due segni', passi: [{ k: 'evento', tipo: 'combo', n: 2, label: 'Fai riuscire due segni combinati' }] },
  }, false),
  m({
    id: 'fido-ares', title: 'Seduto. Attacca. Seduto.', giver: 'agnese', level: 12, requires: ['cenere'], reward: { xp: 600, coins: 220, points: 1 },
    offer: 'Bella bestia. Però fa quello che gli pare. Un cane lo chiami, un gatto lo convinci. Prova con un segno: una riga dritta, verso chi vuoi. I miei la capiscono. Se la capisce lui, crescerà in fretta.',
    progress: 'Una riga dritta, verso il nemico. E poi carezze.',
    done: 'Ti ha dato retta? Allora ti ha scelto. Tienilo stretto: quelli così, quando sono grandi abbastanza, ti portano anche in spalla.',
    objective: { kind: 'passi', label: 'Insegna ad Ares a darti retta', passi: [{ k: 'evento', tipo: 'ares', n: 3, label: 'Manda Ares contro tre nemici con una linea' }] },
  }, false),
  m({
    id: 'paese-intero', title: 'Un paese intero', giver: 'berto', level: 20, requires: ['rovine'], reward: { xp: 1200, coins: 700, points: 2 },
    offer: 'Tre case su cinque. Sai cosa si dice di chi fa tre quinti di un tavolo? Niente, perché il tavolo cade. Finiamo il paese. Io taglio, tu porti. Senza diventare grande, intesi? Mi viene la nausea a guardare in su.',
    progress: 'Mancano le ultime case.',
    done: 'Cinque su cinque. Mi sono seduto in piazza e ho contato i camini. Fumavano tutti. Non mi succedeva da prima della Notte.',
    objective: { kind: 'passi', label: 'Finisci di ricostruire Tollo', passi: [{ k: 'evento', tipo: 'casa', n: 2, label: 'Ricostruisci le ultime due case' }] },
  }, false),
];
/** missioni che si offrono solo dopo una scelta o una condizione: niente, per ora tutte lineari */
export type Fine = 'tieni' | 'libera';
export const SCELTE: Record<Fine, { nome: string; detto: string; effetto: string }> = {
  tieni: { nome: 'Resta. Ma comando io.', detto: '«Allora siamo in due. Come sempre.»', effetto: 'Il Gigante non costa più niente e dura di più. Le notti di nebbia restano.' },
  libera: { nome: 'Vattene. E dimenticami.', detto: '«Nessuno mi aveva mai detto di andare. Mi avevano sempre detto: prendi.»', effetto: 'Le notti di nebbia finiscono e la valle si fida di te. Il Gigante dura meno.' },
};
