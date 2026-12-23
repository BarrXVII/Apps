// La storia di Barrù, prima che diventasse il Gigante delle Nebbie: chi incontra, cosa gli chiedono,
// cosa trova nei borghi. Solo dati: le regole dei passi stanno in game/quests.ts.
import type { NpcDef, QuestDef } from '../game/quests';
import type { StorySpot } from '../game/story';

// ───────────────────────── chi si incontra nei borghi ─────────────────────────
export const GENTE_VALLE: Record<string, NpcDef> = {
  nora: { id: 'nora', name: 'Nora', title: 'Mugnaia dei Mulini', look: { base: 'nina', hat: 'velo', weapon: 'bastone-fiori', main: '#8a6a3a', second: '#4a3420', trim: '#e8dcb0', skin: '#d0a07c', face: ['dolce'], hair: { hair: 'chignon', color: '#7a4a28', iris: '#6a8a4a' } }, lines: ['Il mulino gira ancora. Finché gira, qui c’è un paese.', 'Quando sei passato la prima volta avevi vent’anni e una fame da lupo. Tre pagnotte, ti sei mangiato.'] },
  dario: { id: 'dario', name: 'Dario', title: 'Traghettatore di Ca’ del Ponte', look: { base: 'grigio', hat: 'cappuccio', weapon: 'lancia', main: '#3a5a6a', second: '#22303a', trim: '#b8a070', skin: '#b98a68', face: ['cicatrice'], hair: { hair: 'corti', color: '#3a2a20', iris: '#4a7a8a' } }, lines: ['Il ponte lo chiudo io, al tramonto. Con una sedia, ma lo chiudo.', 'Metà del borgo dorme ancora vestita. Per scappare prima.'] },
  lucia: { id: 'lucia', name: 'Lucia', title: 'Figlia del traghettatore', look: { base: 'pip', hat: 'cappuccio', weapon: 'chiave', main: '#a84a4a', second: '#4a2424', trim: '#f0d890', skin: '#dcb08c', face: ['dolce'], hair: { hair: 'coda', color: '#5a3420', iris: '#5a8a5a' } }, lines: ['Io non ho paura. Quasi mai.', 'Dal tetto si vede tutta la valle. Ci sono salita da sola. Beh, quasi.'] },
  ezio: { id: 'ezio', name: 'Ezio', title: 'L’ultimo di Valchiara', look: { base: 'bruno', hat: 'pelle-lupo', weapon: 'ascia', main: '#6a5a34', second: '#3a3020', trim: '#c8b070', skin: '#b8845c', extras: ['barba'], face: ['rughe'] }, lines: ['Sono rimasto a guardia del grano. Poi dei sacchi. Adesso sto a guardia dei topi.', 'Il Re dei Ratti teneva le chiavi del granaio. Una volta erano le mie.'] },
  fraMauro: { id: 'fraMauro', name: 'Fra Mauro', title: 'Custode di Santa Croce', look: { base: 'corvo', hat: 'cappuccio', weapon: 'nessuna', main: '#5a4a38', second: '#2e261e', trim: '#d8c8a0', skin: '#c8a080', face: ['rughe'], extras: ['libro'] }, lines: ['Prego per i vivi. I morti, ultimamente, si arrangiano.', 'Il tuo maestro veniva qui ogni venerdì. Accendeva una candela sola. Per te.'] },
  guglielmo: { id: 'guglielmo', name: 'Guglielmo', title: 'Il vicino di casa', look: { base: 'corvo', hat: 'cilindro', weapon: 'bastone-fiori', main: '#4a5a5a', second: '#2a3434', trim: '#a8b8b8', skin: '#c0a890', face: ['rughe'] }, lines: ['A Fontescura la nebbia c’è sempre stata. Ma prima, al mattino, se ne andava.', 'Tua madre stendeva i panni lì. Sempre storti.'] },
};

/** Quello che dice adesso chi è rimasto a Pietranera. */
export const RIGHE: Record<string, string[]> = {
  berta: ['Tre giorni senza di te. E in tre giorni, qui, nessuno ha chiuso occhio.', 'Ti conosco da quando rubavi le mele, Barrù. Non guardarmi come se fossi vecchia.'],
  mirta: ['Le ferite si chiudono da sole, le tue. Non so se è una bella notizia.', 'Bevi piano. Piano, ho detto.'],
  fabbro: ['Quel martello l’ho rifatto tre volte. Sei tu che lo rompi, non il ferro.', 'Il manico ha i segni delle tue dita. Nel ferro, Barrù. Nel ferro.'],
  capitano: ['Finché ci sei tu alla porta, i miei dormono. È una cosa bella, e mi fa paura.', 'Sei borghi, tremila persone. Trovamene anche solo una.'],
  becchino: ['Ho finito le croci, non i nomi.', 'Lavoro in silenzio. Tu passi e i corvi se ne vanno: comodo.'],
  fabio: ['Il primo giro è tuo. Anche il secondo. Chi te lo fa pagare, a te?', 'Qui cantavano la tua ballata tutte le sere. Adesso nessuno canta.'],
  antonella: ['Ho dato le stanze ai profughi. Tu dormi nella tua, non l’ha voluta nessuno.', 'Quando sei entrato si sono alzati tutti in piedi. L’hai visto? Io sì.'],
  rocco: ['Vendo quello che c’è. C’è poco.', 'Agli altri faccio credito. A te faccio lo sconto. Capisci la differenza?'],
  cecilia: ['Dal mio muretto si vedevano le luci di sei paesi. Adesso ne conto due.', 'Sorridi, ogni tanto! Fai scappare anche le galline.'],
  tito: ['Da grande faccio Barrù!', 'È vero che hai alzato un cavallo? Con sopra il cavaliere?'],
  maestra: ['Ho ventidue banchi e nove alunni.', 'I bambini giocano a fare te e il Gigante. Nessuno vuole fare il Gigante.'],
  sindaco: ['Il Comune ringrazia. Il Comune, al momento, sono io.', 'Ti faremo una statua. Un’altra, intendo.'],
  bardo: ['«E venne Barrù, e la notte si fece da parte…» Poi mi manca il finale.', 'Le ballate hanno bisogno di un cattivo. Il Gigante è perfetto: non ha nemmeno un nome.'],
  ortensia: ['Gli orti non sanno niente delle disgrazie. Crescono lo stesso.', 'Se calpesti l’insalata, eroe o non eroe, ti tiro la zappa.'],
  cacciatrice: ['Le orme del Gigante non arrivano da fuori. È questo che non mi torna.', 'I lupi scappano da qualcosa. Verso di noi.'],
};

// ───────────────────────── i luoghi da toccare ─────────────────────────
const q = (id: string, name: string, lm: string, dx: number, dz: number, action: string, color = '#ffd9a0'): StorySpot => ({ id, name, anchor: { kind: 'landmark', id: lm }, dx, dz, color, action });
export const LUOGHI: StorySpot[] = [
  { id: 'fontana', name: 'Fontana di Pietranera', anchor: { kind: 'prop', id: 'fontana' }, dx: 0, dz: 2.6, color: '#7fd6ff', action: 'Guarda nell’acqua' },
  q('tavola-valchiara', 'Tavola ancora apparecchiata', 'valchiara', -5, 2, 'Guarda la tavola'),
  q('orma-grande', 'Impronta del Gigante', 'orme', 0, 0, 'Misura l’impronta', '#a8b8d8'),
  q('fuoco-spento', 'Fuoco spento', 'accampamento', 0, 0, 'Fruga tra la cenere'),
  q('tetto-lucia', 'Muro spaccato', 'cadelponte', -6, -4, 'Guarda il segno sul muro', '#a8b8d8'),
  q('registro', 'Registro dei nomi', 'cimitero', 0, 3, 'Leggi il registro'),
  q('lettera-maestro', 'Elmo del maestro', 'santacroce', -2, -17, 'Raccogli la lettera', '#ff9a8a'),
  q('statua-eroe', 'Statua dell’Eroe', 'statua', 0, 2, 'Guarda la statua'),
  q('collare', 'Collare nella cenere', 'borgobrace', 21, 1, 'Raccogli il collare', '#ffb347'),
  q('porta-casa', 'La porta di casa', 'fontescura', 7, 6, 'Tocca lo stipite', '#a8b8d8'),
  q('pietra-patto', 'Pietra del patto', 'menhir', 0, 0, 'Posa la mano sulla pietra', '#cfd8e3'),
  // secondarie
  q('incisioni', 'Incisioni nella corteccia', 'quercia', 0, 2, 'Leggi i nomi'),
  q('botte', 'Carretto rovesciato', 'guado', 0, 0, 'Raddrizza il carretto'),
  q('ingranaggio', 'Ruota del mulino', 'colle-vento', 0, 2, 'Sblocca la ruota'),
  q('tomba-vuota', 'Fossa aperta', 'cimitero', 3, -2, 'Guarda nella fossa'),
];

export const OGGETTI: Record<string, string> = { 'sacco-grano': 'Sacco di grano', medaglia: 'Medaglia del caduto', giocattolo: 'Giocattolo', 'erba-luna': 'Erba di luna', campanella: 'Campanella' };

// ───────────────────────── missioni ─────────────────────────
const m = (o: Omit<QuestDef, 'requires' | 'main'> & { requires?: string[] }, main = true): QuestDef => ({ requires: [], main, ...o });

export const PRINCIPALI: QuestDef[] = [
  m({
    id: 'tre-giorni', title: 'Tre giorni di silenzio', giver: 'berta', level: 1, reward: { xp: 120, coins: 40, points: 1 },
    offer: 'Sei in piedi! Tre giorni che ti cerchiamo, Barrù, dalla Notte della Nebbia, e spunti dall’erba davanti alla porta come se niente fosse. Cosa ricordi? …Niente. Allora fatti vedere da Mirta, e poi da Ilde. Ti aspettano tutti, anche se fanno finta di no.',
    progress: 'Va’ da Mirta e da Ilde. E non correre.',
    done: 'Le tue mani tremano. No, non nasconderle. Hai salvato questa valle undici volte: puoi anche tremare, una mattina.',
    objective: { kind: 'passi', label: 'Rimettiti in piedi', passi: [
      { k: 'parla', npc: 'mirta', label: 'Fatti visitare da Mirta', dice: 'Siediti. Nessun osso rotto. Nessun taglio. Avevi addosso il sangue di venti cose diverse e nemmeno un graffio. E avevi nebbia nei capelli, Barrù. Non si asciugava. Ho dovuto pettinarla via.' },
      { k: 'usa', luogo: 'fontana', label: 'Lavati il viso alla fontana', leggi: { titolo: 'Nell’acqua', tipo: 'Riflesso', testo: 'Il tuo viso, il berretto, gli occhi stanchi. Poi l’acqua si muove e per un momento il riflesso resta fermo. È più grande di te. Quando batti le palpebre siete di nuovo uguali.' } },
      { k: 'parla', npc: 'capitano', label: 'Parla con la capitana Ilde', dice: 'Guardati intorno: questo è tutto quello che resta. La Nebbia è scesa su sei borghi in una notte sola. E dentro c’era qualcosa che camminava. Un Gigante. Quando si è alzata, le case erano vuote. Tutte tranne le nostre. Perché noi avevamo te sulla porta, col martello in mano. Poi è venuta l’alba e sulla porta non c’era nessuno.' },
    ] },
  }),
  m({
    id: 'valchiara', title: 'Valchiara non risponde', giver: 'capitano', level: 2, requires: ['tre-giorni'], reward: { xp: 320, coins: 120, points: 1, potions: 1 },
    offer: 'Valchiara ci mandava il pane ogni mattina. Da tre giorni, niente. I miei non vogliono uscire se non esci tu. Va’ a ovest, segui la strada. Se c’è qualcuno, portami un nome.',
    progress: 'Valchiara è a ovest, dritto oltre il recinto.',
    done: 'Ezio è vivo. Uno su quattrocento. Lo scrivo grande, così riempie la pagina.',
    objective: { kind: 'passi', label: 'Cerca i vivi a Valchiara', passi: [
      { k: 'vai', luogo: 'valchiara', label: 'Raggiungi Valchiara, a ovest', pensa: 'Nemmeno un cane che abbaia.' },
      { k: 'usa', luogo: 'tavola-valchiara', label: 'Guarda la tavola in piazza', leggi: { titolo: 'La festa del raccolto', tipo: 'Piazza di Valchiara', testo: 'Quaranta piatti, quaranta bicchieri. Il pane è ancora a fette. Nessuna sedia rovesciata: non sono scappati. Si sono alzati tutti insieme, con calma, e si sono incamminati verso la nebbia.' } },
      { k: 'uccidi', nemici: ['topo'], regione: 'valchiara', n: 6, label: 'Scaccia i topi dal borgo' },
      { k: 'parla', npc: 'ezio', label: 'Qualcuno ti chiama da una casa: trovalo', dice: 'Barrù? Sei tu davvero? Non accendere luci. Il Re sta nel suo slargo, a sud, e fiuta tutto. Era il guardiano del granaio, lo sai? Un omino. La Nebbia l’ha riempito di fame. Riportami il grano, almeno quello. Senza semina, qui non torna nessuno.' },
      { k: 'raccogli', item: 'sacco-grano', n: 4, label: 'Recupera i sacchi di grano' },
      { k: 'boss', nemico: 'boss-ratto', label: 'Affronta il Re dei Ratti, a sud del borgo' },
      { k: 'parla', npc: 'ezio', label: 'Torna da Ezio', dice: 'È finita? Mentre cadeva ha detto qualcosa, vero? L’ho sentito da qui. Ha detto: «Non tu. Non di nuovo tu.» …Vi eravate già incontrati?' },
    ] },
  }),
  m({
    id: 'orme', title: 'Le orme del Gigante', giver: 'capitano', level: 3, requires: ['valchiara'], reward: { xp: 420, coins: 140, points: 1 },
    offer: 'Agnese ha trovato un’impronta nel bosco, a nord-ovest. Dice che ci si può sdraiare dentro. Voglio sapere da dove arriva quella cosa, e dove va. Seguila, Barrù. Tu solo puoi seguirla e tornare.',
    progress: 'Le orme partono dal bosco a nord-ovest.',
    done: 'Quindi il Gigante ha attraversato la valle e i profughi li ha… scansati? Un mostro che guarda dove mette i piedi. Non lo dico a nessuno.',
    objective: { kind: 'passi', label: 'Segui le orme', passi: [
      { k: 'vai', luogo: 'orme', label: 'Raggiungi l’impronta nel bosco', pensa: 'Fango schiacciato per tre braccia. Qualunque cosa sia, pesa come una casa.' },
      { k: 'usa', luogo: 'orma-grande', label: 'Misura l’impronta', leggi: { titolo: 'Una suola', tipo: 'Impronta', testo: 'Non è una zampa. È una scarpa. Si vedono le cuciture, e un taglio sul tacco, a forma di mezzaluna. Appoggi il piede accanto, per misurare. Anche il tuo tacco ha un taglio a mezzaluna. Se ne fanno tante, di scarpe così.' } },
      { k: 'difendi', luogo: 'orme', nemici: [['lupo', 'lupo', 'lupo'], ['lupo', 'cinghiale', 'lupo', 'cinghiale']], label: 'I lupi in fuga ti travolgono: resisti' },
      { k: 'vai', luogo: 'quercia', orme: 'orme', label: 'Segui le orme verso est' , pensa: 'Qui si è fermato. Le orme girano intorno alla quercia, come chi non sa dove andare.' },
      { k: 'vai', luogo: 'accampamento', orme: 'quercia', label: 'Segui le orme oltre il villaggio' },
      { k: 'usa', luogo: 'fuoco-spento', label: 'Fruga nell’accampamento', visione: { titolo: 'La notte dei profughi', righe: ['Venti persone attorno al fuoco. La nebbia arriva alle ginocchia.', 'Un passo. Poi un altro. Una mano grande come un carro scende dal buio… e copre il fuoco, per ripararlo dal vento.', '«Zitti», bisbiglia una voce enorme. «Zitti, che vi sente.»'] } },
    ] },
  }),
  m({
    id: 'ponte', title: 'La bambina sul tetto', giver: 'dario', level: 4, requires: ['orme'], reward: { xp: 520, coins: 160, points: 1, potions: 1 },
    offer: 'Barrù! Meno male. Stanotte arrivano di nuovo, si sente dall’erba. Noi siamo in undici, e tre sono bambini. Resta fino a che passa. Poi mia figlia ti deve dire una cosa. A me non la vuole dire.',
    progress: 'Stanno arrivando. Resta vicino al pozzo.',
    done: 'Undici eravamo e undici siamo. Non succedeva da un pezzo. Grazie, Barrù.',
    objective: { kind: 'passi', label: 'Difendi Ca’ del Ponte', passi: [
      { k: 'difendi', luogo: 'cadelponte', nemici: [['cinghiale', 'cinghiale', 'lupo'], ['lupo', 'lupo', 'lupo', 'cinghiale'], ['orco', 'lupo', 'lupo']], label: 'Difendi la piazza di Ca’ del Ponte' },
      { k: 'parla', npc: 'lucia', label: 'Ascolta Lucia', dice: 'Tu non ti arrabbi? Il Gigante mi ha presa in mano. Ero per strada e c’erano i mostri. Mi ha messa sul tetto, piano piano. Poi mi ha guardata. Piangeva, Barrù. Lacrime grosse così. Ha detto: «Ma che vuoi? Ma chi ti conosce?» Però lo diceva come quando uno ti conosce.' },
      { k: 'usa', luogo: 'tetto-lucia', label: 'Guarda il segno sul muro sotto il tetto', leggi: { titolo: 'Un colpo di martello', tipo: 'Muro spaccato', testo: 'Il Gigante si è fatto strada fra i mostri con un’arma pesante. Il segno è tondo, con una crepa a stella in mezzo. Lo stesso segno che lascia Gualtiero quando tempra un martello troppo in fretta. Lo stesso del tuo.' } },
    ] },
  }),
  m({
    id: 'maestro', title: 'Il giuramento del maestro', giver: 'fraMauro', level: 5, requires: ['ponte'], reward: { xp: 720, coins: 220, points: 2 },
    offer: 'Il tuo maestro è morto l’inverno scorso, lo hai portato tu a spalla fin qui. Dopo la Notte si è alzato. Non odia nessuno: sta di guardia, e aspetta uno solo. Prima di andare da lui raccogli le medaglie dei suoi compagni. Lui le conta.',
    progress: 'Le medaglie sono sparse tra le case e il camposanto.',
    done: 'Ora dorme. Ti ha chiamato per nome, alla fine? …Capisco. Tieni la lettera. Leggila di nuovo quando sarai pronto.',
    objective: { kind: 'passi', label: 'Dai pace al maestro', passi: [
      { k: 'raccogli', item: 'medaglia', n: 4, label: 'Raccogli le medaglie dei caduti' },
      { k: 'usa', luogo: 'registro', label: 'Leggi il registro nel camposanto', leggi: { titolo: 'I nomi della Notte', tipo: 'Registro', testo: 'Trecentododici nomi, tutti della stessa mano. Accanto a ognuno: «non trovato». L’ultima riga è più recente e la scrittura trema: «Barrù di Fontescura. Non trovato». La data è quella della Notte. Qualcuno ti ha cercato, qui. Qualcuno sapeva che c’eri.' } },
      { k: 'uccidi', nemici: ['scheletro', 'arciere', 'ghoul'], regione: 'santacroce', n: 7, label: 'Fatti strada tra i morti' },
      { k: 'boss', nemico: 'boss-cavaliere', label: 'Affronta il Cavaliere d’Ossa, dietro la chiesa' },
      { k: 'usa', luogo: 'lettera-maestro', label: 'Raccogli ciò che ha lasciato', leggi: { titolo: 'Lettera del maestro', tipo: 'Lettera', testo: '«Ragazzo, più la gente ti teme, più diventi forte. L’ho visto a Borgobrace, l’ho visto al guado. Non è un dono, è un debito. Se un giorno la Nebbia verrà a riscuoterlo, ho giurato di essere io a fermarti. Anche da morto. Perdonami. Eri il migliore di tutti noi.»' } },
    ] },
  }),
  m({
    id: 'cenere', title: 'Chi ha bruciato Borgobrace', giver: 'capitano', level: 7, requires: ['maestro'], reward: { xp: 900, coins: 280, points: 2, potions: 2 },
    offer: 'Resta Borgobrace. La Nebbia l’ha preso per ultimo, e poi qualcuno gli ha dato fuoco: un cerchio perfetto, tutto attorno. Lassù c’è una bestia di brace. La chiamano Ares. Se è stata lei, voglio saperlo. Se non è stata lei, voglio saperlo il doppio.',
    progress: 'Borgobrace è a nord-est. Si vede il fumo.',
    done: 'Un gatto. Il tuo gatto ha bruciato un borgo vuoto per chiuderci dentro il Gigante. Barrù… perché il tuo gatto dava la caccia al Gigante?',
    objective: { kind: 'passi', label: 'Scopri chi ha dato fuoco al borgo', passi: [
      { k: 'vai', luogo: 'borgobrace', label: 'Raggiungi Borgobrace, a nord-est', pensa: 'Le case sono bruciate da fuori verso dentro. Chi l’ha fatto stava chiudendo qualcosa in mezzo.' },
      { k: 'usa', luogo: 'statua-eroe', label: 'Guarda la statua in fondo alla piazza', leggi: { titolo: 'A Barrù, che non ha paura', tipo: 'Statua', testo: 'L’hanno fatta dopo la tua terza vittoria. Il martello, il giubbotto, il berretto: tutto giusto. Qualcuno ha scalpellato via il viso. Non è stato un mostro. Sotto, col carbone, una mano piccola ha scritto: «era qui e non ci ha visti».' } },
      { k: 'uccidi', nemici: ['diavoletto', 'orco'], regione: 'borgobrace', n: 8, label: 'Libera le strade di Borgobrace' },
      { k: 'boss', nemico: 'boss-ares', label: 'Affronta Ares, a est del borgo' },
      { k: 'usa', luogo: 'collare', label: 'Raccogli ciò che brilla nella cenere', visione: { titolo: 'Il collare', righe: ['Una targhetta di latta, storta, incisa col punteruolo: ARES. Dietro: SE MI PERDO PORTAMI DA BARRÙ.', 'Un gattino arancione che dorme nel tuo berretto. Un gattino che ti aspetta sulla porta.', 'Poi una notte di nebbia, e lui che ti soffia contro. A te. Con il pelo dritto e gli occhi pieni di fuoco.'] } },
    ] },
  }),
  m({
    id: 'casa', title: 'Casa', giver: 'guglielmo', level: 8, requires: ['cenere'], reward: { xp: 1100, coins: 320, points: 2 },
    offer: 'Sapevo che tornavi. Ci hai messo tanto a venire qui per ultimo, eh? A casa tua non è entrato nessuno. I bambini della piazza sono ancora in giro, in un certo senso. Rivogliono i loro giochi. Dopo, ti lasceranno passare.',
    progress: 'I giochi sono sparsi per il borgo. I bambini li sentono.',
    done: 'L’hai vista, la porta. È spaccata da dentro, Barrù. Io c’ero. Non ti ho detto niente perché avevi la faccia di uno che vuole ancora un giorno. Va’ da Berta. Lei sa del cerchio di pietre.',
    objective: { kind: 'passi', label: 'Torna a Fontescura', passi: [
      { k: 'raccogli', item: 'giocattolo', n: 3, label: 'Raccogli i giochi dei bambini' },
      { k: 'difendi', luogo: 'fontescura', nemici: [['fantasma', 'fantasma', 'fantasma'], ['fantasma', 'ghoul', 'ghoul', 'fantasma']], label: 'Posa i giochi in piazza e resisti alla nebbia' },
      { k: 'usa', luogo: 'porta-casa', label: 'Entra in casa tua', visione: { titolo: 'La porta di casa', righe: ['Il letto rotto in due, come sotto un peso enorme. Il soffitto sfondato, verso l’alto.', 'La porta non è stata buttata giù per entrare. È stata buttata giù per uscire.', 'Sulla soglia, nel legno, la prima orma. Un tacco con una mezzaluna. Da qui comincia tutto.'] } },
    ] },
  }),
  m({
    id: 'nome', title: 'Il nome del Gigante', giver: 'berta', level: 9, requires: ['casa'], reward: { xp: 1500, coins: 500, points: 3 },
    offer: 'Siediti, figlio mio. No? Allora ascolta in piedi. C’è un cerchio di pietre nei boschi a sud-ovest. Ci sei andato la sera prima della Notte. Mi hai baciata sulla fronte e hai detto: «Domani non avranno più paura di niente». Va’ a riprenderti quello che ci hai lasciato. Anche se fa male.',
    progress: 'Il cerchio è nei boschi, a sud-ovest. Ti aspetto sveglia.',
    done: 'Lo so. L’ho sempre saputo. Hai preso la Nebbia dentro di te perché non prendesse noi, e lei ti ha dato la forma della nostra paura. La terza notte ti ho visto dal muretto: grande come la chiesa, seduto fuori dalla porta. All’alba eri di nuovo piccolo, e dormivi nell’erba. Non l’ho detto a nessuno. Sei ancora tu, Barrù. Finché qualcuno sa il tuo nome, sei ancora tu.',
    objective: { kind: 'passi', label: 'Ricorda la Notte della Nebbia', passi: [
      { k: 'vai', luogo: 'menhir', orme: 'fontescura', label: 'Raggiungi il Cerchio della Nebbia', pensa: 'Conosco questa strada. I piedi la sanno prima di me.' },
      { k: 'usa', luogo: 'pietra-patto', label: 'Posa la mano sulla pietra', visione: { titolo: 'La Notte della Nebbia', righe: ['«Prendi me», dice una voce. È la tua. «Lascia stare loro e prendi me.»', 'La Nebbia ride piano. «Hanno paura di te quanto di me, eroe. Sarà facile starci in due.»', 'Le mani crescono. La valle si fa piccola. Cammini di borgo in borgo per metterli in salvo, e loro scappano, scappano da te, dritti nella nebbia.', 'Un ratto, un cavaliere, un gatto provano a fermarti. Avevano ragione loro.', 'Il Gigante sei tu.'] } },
      { k: 'difendi', luogo: 'menhir', nemici: [['fantasma', 'fantasma', 'fantasma', 'fantasma'], ['ghoul', 'fantasma', 'fantasma', 'ghoul'], ['orco', 'fantasma', 'fantasma', 'orco']], label: 'Tieni fuori la Nebbia ancora una volta' },
    ] },
  }),
];

export const SECONDARIE: QuestDef[] = [
  m({
    id: 'campanelle', title: 'Le campanelle di Tito', giver: 'tito', level: 1, requires: ['tre-giorni'], reward: { xp: 110, coins: 45, points: 0 },
    offer: 'Barrù! Le capre sono scappate nei prati e hanno perso le campanelle. Se le trovi, le attacchiamo al recinto: così se arriva il Gigante, suonano!',
    progress: 'Luccicano nell’erba, fuori dal recinto!', done: 'Senti che bel rumore! …Hanno suonato quando sei passato tu. Vuol dire che funzionano!',
    objective: { kind: 'raccogli', item: 'campanella', count: 4, label: 'Campanelle nei prati' },
  }, false),
  m({
    id: 'luna', title: 'Erba di luna', giver: 'mirta', level: 2, requires: ['tre-giorni'], reward: { xp: 180, coins: 60, points: 0, potions: 2 },
    offer: 'I profughi non dormono, sognano tutti la stessa cosa. Mi serve erba di luna dai boschi. Cresce dove non è passata la nebbia, quindi ce n’è poca.',
    progress: 'Cerca nei boschi, lontano dai borghi.', done: 'Questa basta per una settimana di sonno. Ne ho messa da parte un po’ per te. Parli, la notte.',
    objective: { kind: 'raccogli', item: 'erba-luna', count: 5, label: 'Erba di luna nei boschi' },
  }, false),
  m({
    id: 'mulino', title: 'Il mulino si è fermato', giver: 'nora', level: 2, requires: ['tre-giorni'], reward: { xp: 240, coins: 90, points: 1 },
    offer: 'Dalla Notte la ruota si blocca ogni sera alla stessa ora. Mio marito è salito a guardare e non riesce più a parlarne. Tu non hai paura di niente, vero?',
    progress: 'Il mulino è quello grande, sul poggio.', done: 'Gira! Senti che bella voce che ha. Con il tuo grano di Valchiara faremo pane per due paesi.',
    objective: { kind: 'passi', label: 'Rimetti in moto il mulino', passi: [
      { k: 'usa', luogo: 'ingranaggio', label: 'Controlla la ruota del mulino', leggi: { titolo: 'Qualcosa nella ruota', tipo: 'Mulino', testo: 'Un bottone. Grande come un piatto, di metallo scuro. Si è incastrato quando qualcuno si è appoggiato al tetto per riposare. Lo togli, e la ruota riparte. Sotto, qualcosa squittisce.' } },
      { k: 'difendi', luogo: 'colle-vento', nemici: [['topo', 'topo', 'topo', 'topo'], ['topo', 'topo', 'melma', 'topo', 'topo']], label: 'Scaccia ciò che viveva sotto la ruota' },
    ] },
  }, false),
  m({
    id: 'nomi', title: 'Due nomi sulla quercia', giver: 'cecilia', level: 2, requires: ['valchiara'], reward: { xp: 200, coins: 70, points: 0 },
    offer: 'A nord c’è la Quercia dei Giuramenti. Chi si vuole bene ci incide il nome. Mi dici se il mio c’è ancora? Accanto a chi, non te lo dico.',
    progress: 'È dritta a nord, oltre la porta.', done: 'C’è ancora? E il suo? …Era di Borgobrace. Grazie, Barrù. Un nome è già qualcosa.',
    objective: { kind: 'passi', label: 'Trova i nomi', passi: [
      { k: 'vai', luogo: 'quercia', label: 'Raggiungi la Quercia dei Giuramenti' },
      { k: 'usa', luogo: 'incisioni', label: 'Leggi i nomi sulla corteccia', leggi: { titolo: 'Corteccia', tipo: 'Incisioni', testo: '«Cecilia e Marco». Più in alto, dove non arriva nessuno, un’altra incisione, storta, con lettere alte un braccio: «BARRÙ È STATO QUI». Non ricordi di averla fatta. E non sai come saresti arrivato lassù.' } },
    ] },
  }, false),
  m({
    id: 'carretto', title: 'Il vino di Fabio', giver: 'fabio', level: 3, requires: ['valchiara'], reward: { xp: 260, coins: 130, points: 0 },
    offer: 'Il carretto del vino è rimasto al vecchio guado, a nord-est. Il carrettiere dice che l’ha lasciato lì per un orco. Secondo me l’orco se lo sta bevendo.',
    progress: 'Al vecchio guado, a nord-est del villaggio.', done: 'Tre botti su quattro! La quarta diciamo che era la parte dell’orco.',
    objective: { kind: 'passi', label: 'Recupera il carretto', passi: [
      { k: 'vai', luogo: 'guado', label: 'Raggiungi il vecchio guado' },
      { k: 'difendi', luogo: 'guado', nemici: [['orco', 'cinghiale', 'cinghiale']], label: 'L’orco è ubriaco, e arrabbiato' },
      { k: 'usa', luogo: 'botte', label: 'Raddrizza il carretto' , leggi: { titolo: 'In piedi', tipo: 'Carretto', testo: 'Lo rimetti sulle ruote con una mano sola, senza pensarci. Poi ci pensi. Tre botti piene. Una mano sola.' } },
    ] },
  }, false),
  m({
    id: 'fossa', title: 'Una fossa di troppo', giver: 'becchino', level: 4, requires: ['ponte'], reward: { xp: 380, coins: 150, points: 1 },
    offer: 'Nel camposanto di Santa Croce c’è una fossa che non ho scavato io. Lunga il doppio delle altre. Chi scava una fossa così, e per chi? Vacci tu, che a me i fantasmi danno del tu.',
    progress: 'Nel camposanto, a ovest della chiesa.', done: '«Per me», c’era scritto? E basta? …Barrù, quella è la tua scrittura. Le ho viste, le tue ricevute.',
    objective: { kind: 'passi', label: 'Indaga sulla fossa', passi: [
      { k: 'vai', luogo: 'cimitero', label: 'Raggiungi il camposanto di Santa Croce' },
      { k: 'uccidi', nemici: ['scheletro', 'ghoul', 'arciere'], regione: 'santacroce', n: 5, label: 'Fai silenzio nel camposanto' },
      { k: 'usa', luogo: 'tomba-vuota', label: 'Guarda dentro la fossa', leggi: { titolo: 'Per me', tipo: 'Fossa', testo: 'Lunga quattro uomini, scavata a mani nude. Sul bordo, con un dito grosso come un tronco, qualcuno ha scritto due parole nel fango: «PER ME». Poi deve aver cambiato idea, o aver sentito qualcuno gridare aiuto. Le orme ripartono di corsa.' } },
    ] },
  }, false),
  m({
    id: 'branco', title: 'Il branco che scappa', giver: 'cacciatrice', level: 3, requires: ['orme'], reward: { xp: 300, coins: 120, points: 0, potions: 1 },
    offer: 'I lupi scendono a valle a frotte. Non cacciano: fuggono. Ma quando un lupo fugge morde lo stesso. Diradiamoli prima che trovino il recinto.',
    progress: 'Boschi e prati. Vai controvento.', done: 'Bene. Sai cosa ho notato? Quando arrivi tu, si buttano a terra. Non lo fanno con nessuno.',
    objective: { kind: 'uccidi', enemies: ['lupo'], count: 7, label: 'Lupi nei boschi e nei prati' },
  }, false),
];
