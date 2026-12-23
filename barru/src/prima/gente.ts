// Chi abita la valle: aspetto, voce, scheda personale per il Taccuino, e cosa vende chi vende.
// Rocco, Cecilia, Berta sono quelli di sempre (Cecilia però ha cambiato paese). Solo dati.
import type { NpcDef } from '../game/quests';
import type { RegionId } from '../game/overworld';

type Look = NpcDef['look'];
export type Banco = 'armi' | 'emporio' | 'speziale' | 'rigattiere' | 'pesci' | 'locanda';
export interface Persona extends NpcDef {
  paese: RegionId;
  /** scheda personale: si scrive nel Taccuino la prima volta che ci parli */
  scheda: string;
  banco?: Banco;
  /** posto: scostamento dalla piazza del borgo, o l'abitante di Cripta di cui prende il banco (in città) */
  dove: [number, number] | string;
}
/** corporatura, copricapo, colori (veste, fondo, bordo), pelle, capelli, segni */
const L = (base: string, hat: Look['hat'], main: string, second: string, trim: string, skin: string, hair: NonNullable<Look['hair']>['hair'] | '', color = '#4a3420', face: string[] = [], extras: string[] = []): Look =>
  ({ base, hat, weapon: 'nessuna', main, second, trim, skin, face, extras, ...(hair ? { hair: { hair, color, iris: '#5a6a4a' } } : {}) }) as Look;
const l: Persona[] = [];
const P = (id: string, name: string, title: string, paese: RegionId, dove: Persona['dove'], look: Look, lines: string[], scheda: string, banco?: Banco) => l.push({ id, name, title, paese, dove, look, lines, scheda, banco });

// ───────────── Tollo, dove Barrù è nato ─────────────
P('berta', 'Nonna Berta', 'Chi ti ha cresciuto', 'tollo', [-5, -3], L('nina', 'velo' as never, '#7a4a5a', '#3a2830', '#d8c0a0', '#d0a888', 'chignon', '#d8d4cc', ['rughe', 'dolce']),
  ['Ti conosco da quando rubavi le mele, Barrù. Non guardarmi come se fossi vecchia.', 'Mangia qualcosa. Gli eroi a stomaco vuoto combinano guai.'],
  'Non è tua nonna: è la vicina che ti ha tirato su quando in casa tua non è rimasto nessuno. Tiene le chiavi di mezza Tollo e i segreti dell’altra metà. Quando mente si liscia il grembiule.');
P('rocco', 'Rocco', 'Emporio, da sempre', 'tollo', [6, -5], L('bruno', 'nessuno', '#8a5a2a', '#4a3420', '#ffd166', '#c8926a', 'corti', '#3a2a20', ['baffi', 'sorriso'], ['borsa']),
  ['Vendo quello che c’è. Compro quello che avanza.', 'Ho seguito la gente: dove c’è gente c’è Rocco. Dove non c’è, arrivo prima.'],
  'Lo stesso Rocco di sempre: stesso carretto, stessi baffi, stessa bilancia che pende un po’. Compra qualsiasi gingillo senza chiedere da dove viene. Alla domanda «e tu da dove vieni?» risponde con uno sconto.', 'emporio');
P('agata', 'Agata', 'Armaiola di Tollo', 'tollo', [8, 3], L('mira', 'bandana', '#a84a34', '#3a2a28', '#d8b070', '#b87a58', 'coda', '#6a2a1a', ['cicatrice'], ['spallacci']),
  ['Il ferro non mente. Se si piega, avevi torto tu.', 'Il primo martello te l’ha fatto mio padre. Io reggevo il mantice e avevo sei anni.'],
  'Ha preso la forgia del padre a sedici anni e da allora non ha più tolto il grembiule. Eravate a scuola insieme: lei finiva i compiti, tu finivi la sua merenda. È l’unica che non si alza in piedi quando entri.', 'armi');
P('vera', 'Vera', 'Speziale', 'tollo', [-8, 4], L('nina', 'cappuccio', '#4a7a5a', '#22362a', '#d8f0c0', '#dcb090', 'ricci', '#8a5a2a', ['orecchini']),
  ['Le ferite si chiudono da sole, le tue. Non so se è una bella notizia.', 'Bevi piano. Piano, ho detto.'],
  'Studiava medicina in città, poi è tornata per una settimana. Sono passati nove anni. Scrive su un quaderno tutto quello che non sa spiegare: il tuo nome compare quattordici volte.', 'speziale');
P('duilio', 'Duilio', 'Vecchio pescatore', 'tollo', 'stagno', L('grigio', 'cappuccio', '#3a5a6a', '#20303a', '#c8b080', '#b08060', '', '#c8c8c8', ['rughe'], ['barba']),
  ['Il pesce non ha fretta. È per questo che vince quasi sempre lui.', 'Zitto. No, non a te. Alla rana.'],
  'Pesca nello stesso stagno da cinquant’anni e dà del tu a una carpa di nome Contessa. Dice di averla presa tre volte e lasciata andare tre volte. «Una quarta sarebbe maleducazione».', 'pesci');
P('pina', 'Pina', 'Sette anni e mezzo', 'tollo', [3, 7], L('pip', 'nessuno', '#e0a83a', '#6a4a20', '#fff0c0', '#e0b492', 'coda', '#8a4a20', ['sorriso', 'dolce']),
  ['Da grande faccio Barrù!', 'È vero che hai alzato un cavallo? Con sopra il cavaliere?'],
  'Il «mezzo» è importantissimo. Ha una collezione di sassi con i nomi delle persone: il tuo è il più grosso e lo usa per tenere aperta la porta. Dorme con la luce accesa dalla Notte, ma non lo dice.');
P('gino', 'Gino', 'Falegname distratto', 'tollo', [-3, 9], L('bruno', 'nessuno', '#7a6a3a', '#3e3420', '#e8d8a8', '#c89068', 'corti', '#5a3a20', ['barbetta']),
  ['Avevo una matita. Ce l’ho dietro l’orecchio, vero?', 'Misuro due volte e taglio tre. È un sistema.'],
  'Costruisce benissimo cose leggermente sbagliate. La porta di casa tua l’ha inchiodata lui, da fuori, su ordine di Berta. Se gli chiedi perché, perde la matita.');

// ───────────── i Mulini ─────────────
P('nora', 'Nora', 'Mugnaia', 'mulini', [3, 3], L('nina', 'cappuccio', '#8a6a3a', '#4a3420', '#e8dcb0', '#d0a07c', 'chignon', '#7a4a28', ['dolce']),
  ['Il mulino gira ancora. Finché gira, qui c’è un paese.', 'La prima volta che sei passato avevi vent’anni e una fame da lupo. Tre pagnotte.'],
  'Tiene i conti del grano di tutta la valle a memoria. Suo marito Lino è salito sul tetto la terza notte e da allora parla solo di quanto sono belli i piccioni.');
P('cecilia', 'Cecilia', 'La ragazza del muretto', 'mulini', [-6, 2], L('nina', 'cappuccio', '#c86a7a', '#5a2a3a', '#f0e0d0', '#eabf9f', 'boccoli', '#221713', ['sorriso', 'dolce', 'orecchini'], ['borsa']),
  ['Ho cambiato muretto! Da questo si vede il mulino, e se fa sereno anche il castello.', 'Sorridi, ogni tanto. Fai scappare le galline.'],
  'Stava a Pietranera, sul muretto di fronte alla locanda. Dopo la Notte ha preso il cappuccio e ha seguito il rumore del mulino. Aspetta notizie di Marco di Borgobrace senza dirlo mai due volte nello stesso modo.');
P('teodora', 'Teodora', 'Armaiola dei Mulini', 'mulini', [6, -5], L('mira', 'occhialoni', '#6a7a4a', '#2e3622', '#ffd76a', '#a86a48', 'corti', '#2a1a14', ['sorriso']),
  ['Affilo falci da trent’anni. Una spada è una falce che si dà delle arie.', 'Prova questa. Non lì! C’è il gatto.'],
  'Ripara attrezzi da campo e ne fa armi quasi senza volerlo. Il suo gatto, Bullone, dorme nell’incudine. Ha rifiutato tre volte un posto a corte perché «là non c’è niente da falciare».', 'armi');

// ───────────── Ca’ del Ponte ─────────────
P('dario', 'Dario', 'Traghettatore', 'cadelponte', [-3, 3], L('grigio', 'cappuccio', '#3a5a6a', '#22303a', '#b8a070', '#b98a68', 'corti', '#3a2a20', ['cicatrice']),
  ['Il ponte lo chiudo io, al tramonto. Con una sedia, ma lo chiudo.', 'Metà del borgo dorme ancora vestita. Per scappare prima.'],
  'Faceva il traghettatore prima che costruissero il ponte. Ha continuato per orgoglio, gratis, controcorrente. La Notte ha portato di là undici persone in quattro viaggi.');
P('lucia', 'Lucia', 'La bambina sul tetto', 'cadelponte', [5, -3], L('pip', 'cappuccio', '#a84a4a', '#4a2424', '#f0d890', '#dcb08c', 'coda', '#5a3420', ['dolce']),
  ['Io non ho paura. Quasi mai.', 'Dal tetto si vede tutta la valle. Ci sono salita da sola. Beh, quasi.'],
  'Nove anni, figlia di Dario. È l’unica ad aver visto il Gigante da vicino e l’unica a cui dispiace per lui. Fa la vedetta sul tetto col fischietto al collo.');
P('norma', 'Norma', 'Armaiola del Ponte', 'cadelponte', [7, 5], L('bruno', 'nessuno', '#5a5a6a', '#2a2a34', '#f0c080', '#9a6a4a', 'rasati', '#1a1412', ['orecchini', 'cicatrice'], ['spallacci']),
  ['Costa così. No. No. Va bene, ma solo perché sei tu. Costa così lo stesso.', 'Il ponte l’ho armato io. Nel senso dei chiodi.'],
  'Prima carpentiera, poi armaiola: la differenza, dice, è solo da che parte tieni il chiodo. Contratta per sport. Se vinci tu, ti rispetta per un giorno intero.', 'armi');
P('agnese', 'Agnese', 'Cacciatrice', 'cadelponte', [-8, -4], L('mira', 'pelle-lupo', '#5a6a3a', '#2a321c', '#c8b080', '#b07850', 'coda', '#3a2214', ['cicatrice'], ['pelliccia']),
  ['Le orme del Gigante non arrivano da fuori. È questo che non mi torna.', 'I lupi scappano da qualcosa. Verso di noi.'],
  'Legge le tracce come altri leggono il giornale. Ha capito prima di tutti di chi erano le orme, e ha scelto di farti trovare la verità da solo.');
P('remigio', 'Remigio', 'Pescivendolo', 'cadelponte', [1, 8], L('bruno', 'nessuno', '#4a7a8a', '#2a3a44', '#f0f0e0', '#c89070', 'ricci', '#8a6a4a', ['baffi', 'sorriso']),
  ['Freschissimo! …Relativamente.', 'Più pesa, più pago. La poesia la lascio a Duilio.'],
  'Ha il mal d’acqua: non sopporta nemmeno di guardare il torrente. Compra pesce da chi ha coraggio e lo rivende da un banco girato di spalle.', 'pesci');

// ───────────── Pietranera, la città del Re ─────────────
P('re', 'Aldobrando', 'Re di Pietranera', 'villaggio', 'sindaco', L('bruno', 'corona', '#6a2a3a', '#2a1a24', '#ffd76a', '#c89a78', 'lunghi', '#b8b0a0', ['rughe', 'barbetta'], ['mantello', 'pelliccia']),
  ['Regno su sei borghi e tremila persone. Fino a un mese fa, almeno.', 'Un re che non dorme è solo un signore con un cappello scomodo.'],
  'Regna da trent’anni su tutta la regione. Ha firmato lui l’ordine di chiudere le porte della città la Notte della Nebbia, con la gente ancora fuori. Da allora cammina nei corridoi e conta i passi: sono sempre tremila.');
P('isotta', 'Isotta', 'Comandante della guardia', 'villaggio', 'capitano', L('grigio', 'elmo', '#4a5a7a', '#262e3e', '#d8c070', '#c08a68', 'corti', '#7a3a1a', ['cicatrice'], ['spallacci']),
  ['Finché ci sei tu alla porta, i miei dormono. È una cosa bella, e mi fa paura.', 'Sei borghi, tremila persone. Trovamene anche solo una.'],
  'Quando il Re ha ordinato di chiudere le porte, lei ha obbedito. Poi è uscita da una finestra e ne ha riportati dentro diciannove. Non ne parla: conta quelli che mancano.');
P('brando', 'Mastro Brando', 'Armeria reale', 'villaggio', 'fabbro', L('bruno', 'occhialoni', '#7a3a2a', '#2e2020', '#ffb060', '#a8704a', '', '#2a1a14', ['baffi'], ['barba', 'spallacci']),
  ['Tutto lucido, tutto numerato, tutto mai usato. Fino a oggi.', 'Il pezzo buono lo tengo sotto il banco. Torna più famoso.'],
  'Lucida duecento spade ogni mattina e le conosce per nome. Commosso all’idea che qualcuno ne rovini finalmente una.', 'armi');
P('selvaggia', 'Selvaggia', 'Speziale di corte', 'villaggio', 'mirta', L('nina', 'cappello-mago', '#5a4a8a', '#2a2244', '#c8f0c0', '#d8b8a0', 'selvaggi', '#c8c0d8', ['trucco']),
  ['Il Re non dorme. Gli ho dato di tutto. Adesso nemmeno io dormo.', 'Quella verde non annusarla. Quella rossa non guardarla.'],
  'Prepara il sonnifero del Re, che non funziona, e il suo, che funziona troppo. Vera è stata la sua allieva migliore: si scrivono lettere cortesi piene di veleno.', 'speziale');
P('perpetua', 'Donna Perpetua', 'Grande emporio', 'villaggio', 'rocco', L('nina', 'cilindro' as never, '#8a3a5a', '#3a1c2a', '#ffd166', '#c89878', 'chignon', '#4a2a20', ['rughe', 'trucco'], ['borsa']),
  ['Rocco? Un dilettante con un carretto.', 'Se non ce l’ho, non esiste. Se esiste, costa.'],
  'È stata fidanzata con Rocco per undici giorni. Hanno aperto due empori uguali ai due capi della valle per non incontrarsi, e si copiano i prezzi a vicenda.', 'emporio');
P('zelinda', 'Zelinda', 'Rigattiera', 'villaggio', 'ginevra', L('nina', 'bandana', '#9a6a3a', '#3e2a20', '#a8e0e0', '#a86a4a', 'ricci', '#6a5040', ['orecchini', 'sorriso'], ['borsa']),
  ['Un gingillo è un ricordo che ha perso il padrone. Io gliene trovo un altro.', 'Pago bene. Pago meglio se ha una storia.'],
  'Compra ciò che nessuno vuole e lo ascolta prima di metterlo in vetrina. Tiene da parte, gratis, tutto quello che potrebbe essere reclamato da chi torna.', 'rigattiere');
P('rosvita', 'Rosvita', 'Maestra d’armi', 'villaggio', 'corrado', L('grigio', 'bandana', '#8a2a2a', '#2e1a1a', '#e8d0a0', '#b88060', 'corti', '#d0ccc4', ['benda', 'rughe'], ['spallacci']),
  ['I segni non si disegnano con il dito. Si disegnano con la spalla.', 'Il tuo maestro ha imparato da me. Quindi sei mio nipote, tecnicamente.'],
  'Ottantun anni, un occhio, nessuna pazienza. Ha insegnato i primi segni al tuo maestro. Se hai speso male i tuoi punti, lei te li fa dimenticare. Letteralmente.');
P('callisto', 'Callisto', 'Archivista', 'villaggio', 'aurelio', L('corvo', 'cappuccio', '#4a4a6a', '#24243a', '#d8c8a0', '#d8b8a0', 'lunghi', '#8a8078', ['rughe'], ['libro']),
  ['Tutto ciò che non è scritto è successo un po’ meno.', 'Il tuo taccuino ha una grafia terribile. Me lo presti?'],
  'Tiene l’elenco dei dispersi della Notte e lo rilegge ogni sera ad alta voce, piano, così nessuno viene dimenticato. Ti ricompensa per ogni pagina che riempi.');
P('livia', 'Livia', 'Cartografa', 'villaggio', 'cartografo', L('mira', 'nessuno', '#4a7a7a', '#22383a', '#f0d8a0', '#c08a68', 'coda', '#2a1c18', ['sorriso'], ['borsa']),
  ['Ho rifatto la mappa sei volte in un mese. I borghi non si spostano: spariscono.', 'Le pietre del viaggio seguono linee dritte. La gente no.'],
  'Disegna mappe camminando, e cammina perché da ferma pensa. Sostiene che ci siano cinque cose nascoste nella valle che nessuna mappa ha il coraggio di segnare.');
P('gaspare', 'Gaspare', 'Oste del Focolare', 'villaggio', 'fabio', L('bruno', 'cuoco', '#8a5a34', '#4a3020', '#f0e8d8', '#d09a78', 'corti', '#5a3a24', ['baffi', 'sorriso']),
  ['Il primo giro è tuo. Anche il secondo. Chi te lo fa pagare, a te?', 'Qui cantavano la tua ballata tutte le sere. Adesso nessuno canta.'],
  'Ha dato le stanze ai profughi e dorme in cantina. Sa fare undici zuppe con le stesse quattro rape, e le chiama tutte con nomi diversi.', 'locanda');
P('milena', 'Milena', 'Cuoca del Focolare', 'villaggio', 'antonella', L('nina', 'nessuno', '#b86a4a', '#4a2a24', '#f8ecd0', '#c89070', 'boccoli', '#2a1814', ['dolce', 'orecchini']),
  ['Quando sei entrato si sono alzati tutti in piedi. L’hai visto? Io sì.', 'Porta del pesce, e ti faccio cambiare idea sul pesce.'],
  'Sposata con Gaspare da vent’anni e con la cucina da trenta. Mette sempre un piatto in più in tavola. Non dice per chi, e nessuno lo tocca.');
P('pasquale', 'Pasquale', 'Carpentiere reale', 'villaggio', 'falegname', L('bruno', 'bandana', '#7a6a4a', '#3a3224', '#e0c890', '#b87a54', 'corti', '#6a5a4a', ['barbetta', 'sorriso']),
  ['Ho ventidue sedie da riparare. Il Re si siede forte.', 'Cugino di Gino, sì. No, non ne parliamo.'],
  'Ripara le sedie che il Re rompe camminando di notte al buio. Ha costruito le case dei profughi in nove giorni, senza chiedere il permesso a nessuno.');
P('florindo', 'Florindo', 'Bardo', 'villaggio', 'bardo', L('pip', 'nessuno', '#5a7ab0', '#2a3454', '#ffe08a', '#e0b090', 'lunghi', '#b87a3a', ['sorriso'], ['mantello']),
  ['«E venne Barrù, e la notte si fece da parte…» Poi mi manca il finale.', 'Le ballate hanno bisogno di un cattivo. Il Gigante è perfetto: non ha nemmeno un nome.'],
  'Ha scritto la tua ballata senza averti mai visto. Quando ti ha incontrato ha detto «ti facevo più alto». Tre giorni prima avrebbe avuto ragione.');
P('gerolamo', 'Gerolamo', 'Guardia del portone', 'villaggio', 'tito', L('grigio', 'elmo', '#5a6a7a', '#2a323a', '#c8b070', '#c89070', 'corti', '#4a3020', ['baffi']),
  ['Chi va là! …Ah. Vada, vada.', 'Il portone cigola in re minore. Me l’ha detto Florindo.'],
  'Era di turno la Notte. Ha sentito bussare fino all’alba e non poteva aprire. Adesso chiede scusa a ogni portone che chiude.');
P('ortensia', 'Ortensia', 'Ortolana', 'villaggio', 'ortensia', L('nina', 'velo' as never, '#6a8a4a', '#34442a', '#f0e0a8', '#b87a54', 'chignon', '#8a7a6a', ['rughe']),
  ['Gli orti non sanno niente delle disgrazie. Crescono lo stesso.', 'Se calpesti l’insalata, eroe o non eroe, ti tiro la zappa.'],
  'Coltiva dentro le mura da quando i campi fuori sono pericolosi. L’insalata del Re viene da qui; quella dei profughi è la stessa, ma ne ricevono di più.');

// ───────────── i borghi vuoti ─────────────
P('ezio', 'Ezio', 'L’ultimo di Valchiara', 'valchiara', [12, -4], L('bruno', 'pelle-lupo', '#6a5a34', '#3a3020', '#c8b070', '#b8845c', '', '#5a4a34', ['rughe'], ['barba']),
  ['Sono rimasto a guardia del grano. Poi dei sacchi. Adesso sto a guardia dei topi.', 'Il Re dei Ratti teneva le chiavi del granaio. Una volta erano le mie.'],
  'Quattrocento persone abitavano qui. La Notte lui dormiva ubriaco in cantina, e non se lo perdona. Apparecchia ancora la piazza, ogni sera.');
P('sante', 'Sante', 'Armaiolo in cantina', 'valchiara', [-7, -5], L('corvo', 'cappuccio', '#5a4a3a', '#2a221a', '#ffe090', '#c89a78', 'corti', '#6a5a4a', ['rughe', 'barbetta']),
  ['Parla piano. Vendo piano. Paga piano, ma paga.', 'Finché i topi mangiano il grano, non mangiano me.'],
  'Tiene aperta la bottega in un borgo senza clienti perché «se chiudo io, è finita davvero». Vende forche affilate da entrambe le parti.', 'armi');
P('fraMauro', 'Fra Mauro', 'Custode di Santa Croce', 'santacroce', [9, 8], L('corvo', 'cappuccio', '#5a4a38', '#2e261e', '#d8c8a0', '#c8a080', 'rasati', '#6a5a4a', ['rughe'], ['libro']),
  ['Prego per i vivi. I morti, ultimamente, si arrangiano.', 'Il tuo maestro veniva qui ogni venerdì. Accendeva una candela sola. Per te.'],
  'Era soldato, e si vede da come tiene la zappa. Ha seppellito il tuo maestro d’inverno, da solo, nella terra gelata. Poi l’ha visto alzarsi e gli ha chiesto scusa.');
P('ulrica', 'Ulrica', 'Armaiola del camposanto', 'santacroce', [-6, 6], L('mira', 'velo' as never, '#4a4058', '#221e2c', '#d8c8ff', '#dcc0b0', 'lunghi', '#e0dcd4', ['trucco']),
  ['Vendo solo ciò che nessuno è venuto a riprendersi.', 'Quella falce? Sa la strada da sola.'],
  'Raccoglie le armi lasciate sulle tombe, le pulisce e le rimette in giro. Dice che un’arma sepolta fa brutti sogni. Ha una risata bellissima, e la usa nei momenti sbagliati.', 'armi');
P('cenzo', 'Cenzo', 'Armaiolo tra le braci', 'borgobrace', [-6, 5], L('bruno', 'occhialoni', '#4a2e28', '#1e1614', '#ff8a3a', '#8a5a40', '', '#1a1210', ['cicatrice'], ['barba', 'spallacci']),
  ['La fucina è bruciata. La forgia no: è fatta apposta.', 'Il borgo brucia da un mese. Risparmio sul carbone.'],
  'L’unico rimasto a Borgobrace, perché il fuoco è il suo mestiere e non ne ha paura. Ha visto chi ha acceso il cerchio, quella notte: «Era piccolo, arancione, e piangeva come un gatto».', 'armi');
P('guglielmo', 'Guglielmo', 'Maestro senza scolari', 'fontescura', [-4, 4], L('corvo', 'cilindro' as never, '#4a5a5a', '#2a3434', '#a8b8b8', '#c0a890', 'corti', '#a8a49c', ['rughe']),
  ['A Fontescura la nebbia c’è sempre stata. Ma prima, al mattino, se ne andava.', 'Li sento ancora fare l’appello. Rispondono tutti.'],
  'Insegnava a leggere a ventidue bambini. Ogni mattina scrive la data sulla lavagna. Se ti fermi abbastanza, la mattina dopo la trovi scritta da un’altra mano.');
P('ombretta', 'Ombretta', 'Mercante di nebbia', 'fontescura', [6, -5], L('mira', 'cappuccio', '#5a5a7a', '#20202e', '#cfe4f0', '#d8d0d8', 'lunghi', '#2a2a3a', ['benda', 'trucco'], ['mantello']),
  ['La merce non è rubata. È… avanzata.', 'Non chiedermi se sono viva. È scortese, e non sono sicura.'],
  'Nessuno a Fontescura ricorda di averla mai avuta come vicina. Il suo banco c’è solo quando c’è la nebbia, cioè sempre. Accetta monete, gingilli e, una volta, un nome.', 'armi');

// ───────────── Malanome, che nessuno nomina ─────────────
P('ines', 'Ines', 'Chi c’era prima di te', 'malanome', [2, 5], L('mira', 'velo' as never, '#7a8490', '#3a424c', '#dfe8ee', '#cdbcb0', 'lunghi', '#e6e8ea', ['rughe', 'cicatrice'], ['mantello']),
  ['Dillo ancora. Il nome. …Ines. Suona meglio quando lo dice un altro.', 'Cent’anni sono pochi, se non li conta nessuno.', 'Ero alta come il campanile. Adesso non arrivo allo scaffale.'],
  'Fece il patto cent’anni prima di Barrù, per salvare Malanome. Ci riuscì. Poi il paese ebbe paura e smise di dire il suo nome, e il paese stesso svanì dalle carte. Ogni mattina lo riscrive sul muro: l’inchiostro dura un giorno.');

// ───────────── i profughi: tornano a Tollo quando la loro casa è in piedi ─────────────
P('amelia', 'Amelia', 'Fornaia senza forno', 'tollo', 'accampamento', L('nina', 'nessuno', '#c07a4a', '#5a3424', '#f0dcb0', '#c89070', 'chignon', '#6a3a22', ['lentiggini', 'dolce']),
  ['Il pane si fa anche su una pietra. Viene brutto, ma viene.', 'A Valchiara avevo il forno più grande della valle. Adesso ho una padella.'],
  'Il forno di Valchiara era suo. Quella sera era andata a prendere la legna. Quando perde la pazienza impasta, e nell’accampamento c’è sempre pane.', 'locanda');
P('berto', 'Berto', 'Carpentiere', 'tollo', 'accampamento', L('bruno', 'bandana', '#5a7a8a', '#2a3a44', '#d8c090', '#b87a54', 'corti', '#2a1a14', ['baffi'], ['borsa']),
  ['Misura due volte, taglia una. Piangi zero.', 'Mi gira la testa in alto. Faccio il carpentiere. Sì, lo so.'],
  'Soffre di vertigini e costruisce tetti. Dice che è per questo che i suoi non cadono: li fa stando con la pancia attaccata alle travi.');
P('sofia', 'Sofia', 'Erborista', 'tollo', 'accampamento', L('nina', 'cappuccio', '#5a8a5a', '#2a4430', '#e8e0b0', '#a87050', 'ricci', '#1a1210', ['dolce']),
  ['Questa fa bene al cuore. Quest’altra lo ferma. Ho scritto quale, da qualche parte.', 'Vera dice che le ho rubato il mestiere. Ha ragione.'],
  'Allieva di Vera, ma non ditelo a Vera. Sa distinguere quaranta erbe a occhi chiusi, e a occhi aperti ne confonde due.', 'speziale');
P('tullio', 'Tullio', 'Pescatore di fiume', 'tollo', 'accampamento', L('grigio', 'cappuccio', '#4a6a8a', '#22323f', '#c8d8e0', '#b8886a', 'rasati', '#8a8478', ['barbetta']),
  ['Il pesce buono non si vanta.', 'Duilio pesca nello stagno. Nello STAGNO. Non commento.'],
  'In guerra aperta con Duilio da trent’anni su chi abbia preso il luccio del ’62. Se compri da uno, l’altro lo viene a sapere entro sera.', 'pesci');
P('mirella', 'Mirella', 'Rigattiera a domicilio', 'tollo', 'accampamento', L('mira', 'bandana', '#9a5a8a', '#4a2a44', '#ffd8a0', '#d8a888', 'coda', '#8a3a1a', ['lentiggini', 'sorriso'], ['borsa']),
  ['Non è robaccia. È memoria con la polvere sopra.', 'Se l’hai perso, ce l’ho. Se ce l’ho, si paga.'],
  'Quando il paese scappava, lei tornava indietro a prendere le cose degli altri. Non per rubarle: per ridarle. Tiene un quaderno con scritto di chi è ogni cucchiaio.', 'rigattiere');

export const PERSONE: Persona[] = l;
export const PERSONA: Record<string, Persona> = Object.fromEntries(l.map((p) => [p.id, p]));
export const BANCO_NOME: Record<Banco, string> = { armi: 'Armeria', emporio: 'Emporio', speziale: 'Spezieria', rigattiere: 'Rigattiera', pesci: 'Banco del pesce', locanda: 'Locanda del Focolare' };
