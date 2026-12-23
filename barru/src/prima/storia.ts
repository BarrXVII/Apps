// La storia di Barrù, prima che diventasse il Gigante delle Nebbie: cosa gli chiedono, cosa trova
// nei borghi, cosa ricorda. Solo dati: le regole dei passi stanno in game/quests.ts.
import type { NpcDef, QuestDef } from '../game/quests';
import type { StorySpot } from '../game/story';
import { PERSONE } from './gente';
import { ATTO_DUE, LUOGHI_DUE, SECONDARIE_DUE } from './atto2';

export const GENTE_VALLE: Record<string, NpcDef> = Object.fromEntries(PERSONE.map((p) => [p.id, p]));

// ───────────────────────── i luoghi da toccare ─────────────────────────
const q = (id: string, name: string, lm: string, dx: number, dz: number, action: string, color = '#ffd9a0'): StorySpot => ({ id, name, anchor: { kind: 'landmark', id: lm }, dx, dz, color, action });
const NEB = '#a8b8d8';
export const LUOGHI: StorySpot[] = [
  ...LUOGHI_DUE,
  q('pozzo-tollo', 'Pozzo di Tollo', 'tollo', 0, 2.4, 'Guarda nell’acqua', '#7fd6ff'),
  q('porta-casa', 'La porta di casa', 'casa-barru', 0, 3, 'Tocca lo stipite', NEB),
  q('berretto', 'Baule di famiglia', 'casa-barru', 3.6, 2.4, 'Apri il baule'),
  q('tavola-valchiara', 'Tavola ancora apparecchiata', 'valchiara', -5, 2, 'Guarda la tavola'),
  q('orma-grande', 'Impronta del Gigante', 'orme', 0, 0, 'Misura l’impronta', NEB),
  q('fuoco-spento', 'Fuoco spento', 'accampamento', 0, 0, 'Fruga tra la cenere'),
  q('tetto-lucia', 'Muro spaccato', 'cadelponte', -6, -4, 'Guarda il segno sul muro', NEB),
  q('registro', 'Registro dei nomi', 'cimitero', 0, 3, 'Leggi il registro'),
  q('lettera-maestro', 'Elmo del maestro', 'santacroce', -2, -17, 'Raccogli la lettera', '#ff9a8a'),
  q('statua-eroe', 'Statua dell’Eroe', 'statua', 0, 2, 'Guarda la statua'),
  q('collare', 'Due occhi nella cenere', 'borgobrace', 0, -18, 'Tendi la mano', '#ffb347'),
  q('lavagna', 'Lavagna della scuola', 'fontescura', -5, 4, 'Leggi la lavagna', NEB),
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
  // ───── capitolo uno: tornare a casa ─────
  m({
    id: 'tre-giorni', title: 'Tre giorni di silenzio', giver: 'berta', level: 1, reward: { xp: 90, coins: 40, points: 1 },
    offer: 'Sei in piedi! Tre giorni che ti cerchiamo, Barrù, dalla Notte della Nebbia, e spunti dall’erba fuori Tollo come se niente fosse. Cosa ricordi? …Niente. Allora fatti vedere da Vera. E sciacquati la faccia al pozzo: sembri uno che ha dormito sotto una montagna.',
    progress: 'Vera sta dietro il pozzo. E non correre.',
    done: 'Le tue mani tremano. No, non nasconderle. Hai salvato questa valle undici volte: puoi anche tremare, una mattina. A casa tua ancora no, però. Ci sono… lavori. Gino ha inchiodato la porta. Dormi da me.',
    objective: { kind: 'passi', label: 'Rimettiti in piedi', passi: [
      { k: 'parla', npc: 'vera', label: 'Fatti visitare da Vera', dice: 'Siediti. Nessun osso rotto. Nessun taglio. Avevi addosso il sangue di venti cose diverse e nemmeno un graffio. E avevi nebbia nei capelli, Barrù. Non si asciugava. Ho dovuto pettinarla via.' },
      { k: 'usa', luogo: 'pozzo-tollo', label: 'Lavati il viso al pozzo', leggi: { titolo: 'Nell’acqua', tipo: 'Riflesso', testo: 'Il tuo viso, il berretto, gli occhi stanchi. Poi l’acqua si muove e per un momento il riflesso resta fermo. È più grande di te. Quando batti le palpebre siete di nuovo uguali.' } },
      { k: 'usa', luogo: 'porta-casa', label: 'Passa davanti a casa tua', leggi: { titolo: 'Chiusa', tipo: 'Porta di casa', testo: 'Undici assi e quaranta chiodi. Un lavoro fatto in fretta, di notte. Gino di solito pianta i chiodi storti. Questi sono dritti: li ha piantati con paura.' } },
    ] },
  }),
  m({
    id: 'una-mano', title: 'Una mano a tutti', giver: 'rocco', level: 1, requires: ['tre-giorni'], reward: { xp: 110, coins: 60, points: 0, potions: 1 },
    offer: 'Barrù! Proprio la schiena che cercavo. Berta deve sfamare i profughi e le provviste sono rimaste vicino allo stagno, da Duilio. Due barili. Io ho la sciatica dal millenovec… da sempre. Mettili accanto al mio banco. E tieni questo gingillo: è tuo, ma se me lo rivendi facciamo prima.',
    progress: 'I barili sono allo stagno, a est. Prendili con due mani: quel martello, dietro la schiena.',
    done: 'Li hai portati tutti e due! Berta manda questa. Dice che a lei serviva per le frittate, a te servirà per i topi. Sono la stessa cosa, dice.',
    objective: { kind: 'passi', label: 'Aiuta a sfamare Tollo', passi: [
      { k: 'porta', oggetto: 'barile', da: 'stagno', a: 'banco-rocco', n: 2, label: 'Porta i barili al banco di Rocco', pensa: 'Nemmeno il fiatone. Dovrebbero pesare.' },
      { k: 'evento', tipo: 'vendi', n: 1, label: 'Vendi un gingillo a Rocco' },
    ] },
  }),
  m({
    id: 'primo-ferro', title: 'Il primo martello', giver: 'agata', level: 1, requires: ['tre-giorni'], reward: { xp: 120, coins: 40, points: 1 },
    offer: 'Ti hanno trovato col martello in mano e il manico stritolato. Stritolato, Barrù. C’erano le tue dita, nel ferro. Dammi una mano e te lo rifaccio: mi serve una cassa di carbone, è dietro il carretto di Gino. Poi mi mostri se sai ancora fare un segno o se hai dimenticato anche quello.',
    progress: 'Carbone. Cassa. Due mani. Non è difficile.',
    done: 'Ecco. Il tuo primo martello, quello di quando avevi dodici anni. L’ho fuso insieme a quello nuovo. La U del tuo nome è ancora girata: non ho avuto il cuore di correggerla.',
    objective: { kind: 'passi', label: 'Aiuta Agata a rifare il martello', passi: [
      { k: 'porta', oggetto: 'cassa', da: 'banco-gino', a: 'banco-agata', n: 1, label: 'Porta la cassa di carbone ad Agata' },
      { k: 'evento', tipo: 'segno', n: 2, label: 'Mostra ad Agata due segni riusciti' },
      { k: 'parla', npc: 'agata', label: 'Senti cosa ne pensa Agata', dice: 'Fermo. Rifallo. …No, niente. È che la mano è la tua, ma la scia no. Prima era azzurra e basta. Adesso in mezzo c’è del grigio. Come fumo. Come nebbia.' },
    ] },
  }),
  m({
    id: 'pietra-canta', title: 'La pietra che canta', giver: 'berta', level: 2, requires: ['una-mano', 'primo-ferro'], reward: { xp: 180, coins: 70, points: 1 },
    offer: 'Senti questo ronzio? È la pietra del viaggio, in piazza. Canta da stanotte, e le pietre cantano quando hanno perso qualcuno. Svegliala. Poi va’ ai Mulini, a est, e sveglia anche la loro: Nora non risponde e io ho finito la farina. Se le pietre si sentono, si passa dall’una all’altra in un respiro.',
    progress: 'Prima quella in piazza, poi i Mulini: segui la strada a est.',
    done: 'Sei andato e tornato in un respiro? Allora la valle è ancora cucita insieme. Un filo alla volta, Barrù.',
    objective: { kind: 'passi', label: 'Risveglia le pietre del viaggio', passi: [
      { k: 'evento', tipo: 'pietra', id: 'tollo', n: 1, label: 'Sveglia la pietra di Tollo' },
      { k: 'vai', luogo: 'mulini', label: 'Raggiungi i Mulini, a est', pensa: 'La ruota gira. Qualcuno c’è.' },
      { k: 'evento', tipo: 'pietra', id: 'mulini', n: 1, label: 'Sveglia la pietra dei Mulini' },
      { k: 'parla', npc: 'nora', label: 'Parla con Nora', dice: 'Barrù! Allora è vero che sei tornato. La farina c’è, eccola. Ma senti: il grano veniva da Valchiara. Da tre giorni, niente carri. Niente fumo. Niente cani. Quando porti la farina a Berta passa dalla pietra, fa prima. E poi, ti prego, va’ a vedere.' },
      { k: 'evento', tipo: 'viaggio', n: 1, label: 'Torna a Tollo passando dalla pietra' },
    ] },
  }),
  // ───── capitolo due: i borghi ─────
  m({
    id: 'valchiara', title: 'Valchiara non risponde', giver: 'nora', level: 3, requires: ['pietra-canta'], reward: { xp: 340, coins: 120, points: 1, potions: 1 },
    offer: 'Valchiara è a ovest di Tollo, oltre i prati. Quattrocento persone, il forno più grande della valle. Se c’è qualcuno, portami un nome. Uno mi basta.',
    progress: 'A ovest di Tollo, sempre dritto.',
    done: 'Ezio è vivo. Uno su quattrocento. Lo scrivo grande, così riempie la pagina.',
    objective: { kind: 'passi', label: 'Cerca i vivi a Valchiara', passi: [
      { k: 'vai', luogo: 'valchiara', label: 'Raggiungi Valchiara, a ovest di Tollo', pensa: 'Nemmeno un cane che abbaia.' },
      { k: 'usa', luogo: 'tavola-valchiara', label: 'Guarda la tavola in piazza', leggi: { titolo: 'La festa del raccolto', tipo: 'Piazza di Valchiara', testo: 'Quaranta piatti, quaranta bicchieri. Il pane è ancora a fette. Nessuna sedia rovesciata: non sono scappati. Si sono alzati tutti insieme, con calma, e si sono incamminati verso la nebbia.' } },
      { k: 'uccidi', nemici: ['topo'], regione: 'valchiara', n: 6, label: 'Scaccia i topi dal borgo' },
      { k: 'parla', npc: 'ezio', label: 'Qualcuno ti chiama: trovalo', dice: 'Barrù? Sei tu davvero? Non accendere luci. Il Re sta nel suo slargo, a sud, e fiuta tutto. Era il guardiano del granaio, lo sai? Un omino. La Nebbia l’ha riempito di fame. Riportami il grano, almeno quello. Senza semina, qui non torna nessuno.' },
      { k: 'raccogli', item: 'sacco-grano', n: 4, label: 'Recupera i sacchi di grano' },
      { k: 'boss', nemico: 'boss-ratto', label: 'Affronta il Re dei Ratti, a sud del borgo' },
      { k: 'parla', npc: 'ezio', label: 'Torna da Ezio', dice: 'È finita? Mentre cadeva ha detto qualcosa, vero? L’ho sentito da qui. Ha detto: «Non tu. Non di nuovo tu.» …Vi eravate già incontrati?' },
    ] },
  }),
  m({
    id: 'orme', title: 'Le orme del Gigante', giver: 'agnese', level: 4, requires: ['valchiara'], reward: { xp: 420, coins: 140, points: 1 },
    offer: 'Hai la faccia di uno che fa domande. Bene: anch’io. C’è un’impronta nel bosco, a sud-ovest di Ca’ del Ponte. Ci si può sdraiare dentro. Voglio sapere da dove arriva quella cosa, e dove va. I miei cani non la seguono. Tu sì.',
    progress: 'L’impronta è nel bosco, a sud-ovest del ponte.',
    done: 'Quindi il Gigante ha attraversato la valle e i profughi li ha… scansati? Un mostro che guarda dove mette i piedi. Non lo scrivo da nessuna parte.',
    objective: { kind: 'passi', label: 'Segui le orme', passi: [
      { k: 'vai', luogo: 'orme', label: 'Raggiungi l’impronta nel bosco', pensa: 'Fango schiacciato per tre braccia. Qualunque cosa sia, pesa come una casa.' },
      { k: 'usa', luogo: 'orma-grande', label: 'Misura l’impronta', leggi: { titolo: 'Una suola', tipo: 'Impronta', testo: 'Non è una zampa. È una scarpa. Si vedono le cuciture, e un taglio sul tacco, a forma di mezzaluna. Appoggi il piede accanto, per misurare. Anche il tuo tacco ha un taglio a mezzaluna. Se ne fanno tante, di scarpe così.' } },
      { k: 'difendi', luogo: 'orme', nemici: [['lupo', 'lupo', 'lupo'], ['lupo', 'cinghiale', 'lupo', 'cinghiale']], label: 'I lupi in fuga ti travolgono: resisti' },
      { k: 'vai', luogo: 'quercia', orme: 'orme', label: 'Segui le orme fino alla quercia', pensa: 'Qui si è fermato. Le orme girano intorno all’albero, come chi non sa dove andare.' },
      { k: 'vai', luogo: 'accampamento', orme: 'quercia', label: 'Segui le orme verso nord' },
      { k: 'usa', luogo: 'fuoco-spento', label: 'Fruga nell’accampamento', visione: { titolo: 'La notte dei profughi', righe: ['Venti persone attorno al fuoco. La nebbia arriva alle ginocchia.', 'Un passo. Poi un altro. Una mano grande come un carro scende dal buio… e copre il fuoco, per ripararlo dal vento.', '«Zitti», bisbiglia una voce enorme. «Zitti, che vi sente.»'] } },
    ] },
  }),
  m({
    id: 'ponte', title: 'La bambina sul tetto', giver: 'dario', level: 5, requires: ['orme'], reward: { xp: 520, coins: 160, points: 1, potions: 1 },
    offer: 'Barrù! Meno male. Stanotte arrivano di nuovo, si sente dall’erba. Siamo in undici, e tre sono bambini. Aiutami a chiudere la piazza con due casse, e resta fino a che passa. Poi mia figlia ti deve dire una cosa. A me non la vuole dire.',
    progress: 'Le casse sono dietro il banco di Remigio. Poi resta vicino al pozzo.',
    done: 'Undici eravamo e undici siamo. Non succedeva da un pezzo. Grazie, Barrù.',
    objective: { kind: 'passi', label: 'Difendi Ca’ del Ponte', passi: [
      { k: 'porta', oggetto: 'cassa', da: 'banco-remigio', a: 'cadelponte', n: 2, label: 'Fai una barricata in piazza' },
      { k: 'difendi', luogo: 'cadelponte', nemici: [['cinghiale', 'cinghiale', 'lupo'], ['lupo', 'lupo', 'lupo', 'cinghiale'], ['orco', 'lupo', 'lupo']], label: 'Difendi la piazza' },
      { k: 'parla', npc: 'lucia', label: 'Ascolta Lucia', dice: 'Tu non ti arrabbi? Il Gigante mi ha presa in mano. Ero per strada e c’erano i mostri. Mi ha messa sul tetto, piano piano. Poi mi ha guardata. Piangeva, Barrù. Lacrime grosse così. Ha detto: «Ma che vuoi? Ma chi ti conosce?» Però lo diceva come quando uno ti conosce.' },
      { k: 'usa', luogo: 'tetto-lucia', label: 'Guarda il segno sul muro sotto il tetto', leggi: { titolo: 'Un colpo di martello', tipo: 'Muro spaccato', testo: 'Il Gigante si è fatto strada fra i mostri con un’arma pesante. Il segno è tondo, con una crepa a stella in mezzo. Lo stesso segno che lascia Agata quando tempra un martello troppo in fretta. Lo stesso del tuo.' } },
    ] },
  }),
  // ───── capitolo tre: la città del Re ─────
  m({
    id: 'udienza', title: 'Il Re che non dorme', giver: 'dario', level: 6, requires: ['ponte'], reward: { xp: 560, coins: 200, points: 1 },
    offer: 'È arrivato un messo: il Re vuole vederti. E Lucia vuole parlargli, dice che lei il Gigante l’ha visto e il Re no. Non posso lasciare il ponte. Accompagnala tu a Pietranera, piano, che ha le gambe corte. Ti fidi più di lei che dei soldati, vero? Anch’io.',
    progress: 'La città è a nord-ovest. Non lasciarla indietro.',
    done: 'È tornata con un cavaliere, sulla sella davanti, e un nastro del Re nei capelli. Dice che il Re ha pianto. I re piangono, Barrù?',
    objective: { kind: 'passi', label: 'Accompagna Lucia dal Re', passi: [
      { k: 'scorta', npc: 'lucia', a: 'piazza-re', agguati: [['lupo', 'lupo'], ['orco', 'cinghiale']], label: 'Accompagna Lucia fino in città' },
      { k: 'parla', npc: 'isotta', label: 'Presentati a Isotta, la comandante', dice: 'Guardati intorno: questo è tutto quello che resta. La Nebbia è scesa su sette borghi in una notte sola. E dentro c’era qualcosa che camminava. Il Re ha fatto chiudere le porte. Fuori c’era ancora gente. Io ho obbedito, Barrù. Poi sono uscita da una finestra.' },
      { k: 'parla', npc: 're', label: 'Parla con il Re nel suo palazzo', dice: 'Lo chiamano il Gigante. Tremila persone in sette borghi, e io chiudo le porte. Tu eri là fuori. Ti ho visto dalla torre, col martello, al posto mio. E poi, dove c’eri tu, ho visto lui. Trovalo. Non ti chiedo di ucciderlo. Ti chiedo di dirmi che non è colpa mia.' },
      { k: 'parla', npc: 'callisto', label: 'Chiedi all’archivista dei dispersi', dice: 'Duemilaseicentododici nomi. Li leggo ogni sera. Quelli di Santa Croce li ha scritti Fra Mauro, con una mano che trema. L’ultimo nome della sua lista è cancellato due volte. Chiedi a lui. Io so leggere tutto, ma non quella riga.' },
    ] },
  }),
  m({
    id: 'maestro', title: 'Il giuramento del maestro', giver: 'fraMauro', level: 7, requires: ['udienza'], reward: { xp: 720, coins: 220, points: 2 },
    offer: 'Il tuo maestro è morto l’inverno scorso, lo hai portato tu a spalla fin qui. Dopo la Notte si è alzato. Non odia nessuno: sta di guardia, e aspetta uno solo. Prima di andare da lui raccogli le medaglie dei suoi compagni. Lui le conta.',
    progress: 'Le medaglie sono sparse tra le case e il camposanto.',
    done: 'Ora dorme. Ti ha chiamato per nome, alla fine? …Capisco. Questa spada era sua. Voleva fermarti con questa. Poi l’ha lasciata a te: gli uomini cambiano idea anche da morti.',
    objective: { kind: 'passi', label: 'Dai pace al maestro', passi: [
      { k: 'raccogli', item: 'medaglia', n: 4, label: 'Raccogli le medaglie dei caduti' },
      { k: 'usa', luogo: 'registro', label: 'Leggi il registro nel camposanto', leggi: { titolo: 'I nomi della Notte', tipo: 'Registro', testo: 'Trecentododici nomi, tutti della stessa mano. Accanto a ognuno: «non trovato». L’ultima riga è cancellata due volte, ma controluce si legge: «Barrù di Tollo. Trovato. Dio ci aiuti».' } },
      { k: 'uccidi', nemici: ['scheletro', 'arciere', 'ghoul'], regione: 'santacroce', n: 7, label: 'Fatti strada tra i morti' },
      { k: 'boss', nemico: 'boss-cavaliere', label: 'Affronta il Cavaliere d’Ossa, dietro la chiesa' },
      { k: 'usa', luogo: 'lettera-maestro', label: 'Raccogli ciò che ha lasciato', leggi: { titolo: 'Lettera del maestro', tipo: 'Lettera', testo: '«Ragazzo, più la gente ti teme, più diventi forte. L’ho visto a Borgobrace, l’ho visto al guado. Non è un dono, è un debito. Se un giorno la Nebbia verrà a riscuoterlo, ho giurato di essere io a fermarti. Anche da morto. Perdonami. Eri il migliore di tutti noi.»' } },
    ] },
  }),
  m({
    id: 'cenere', title: 'Chi ha bruciato Borgobrace', giver: 'isotta', level: 9, requires: ['maestro'], reward: { xp: 900, coins: 280, points: 2, potions: 2 },
    offer: 'Resta Borgobrace. La Nebbia l’ha preso per ultimo, e poi qualcosa gli ha dato fuoco: un cerchio perfetto, tutto attorno. La gente parla di una bestia di brace con gli occhi verdi. La chiamano Ares. Se è stata lei, voglio saperlo. Se non è stata lei, voglio saperlo il doppio.',
    progress: 'Borgobrace è a est della città. Si vede il fumo.',
    done: 'Un gatto. Il tuo gatto ha bruciato un borgo vuoto per chiuderci dentro il Gigante. Barrù… perché il tuo gatto dava la caccia al Gigante? …Non rispondere. Tienitelo stretto.',
    objective: { kind: 'passi', label: 'Scopri chi ha dato fuoco al borgo', passi: [
      { k: 'vai', luogo: 'borgobrace', label: 'Raggiungi Borgobrace, a est', pensa: 'Le case sono bruciate da fuori verso dentro. Chi l’ha fatto stava chiudendo qualcosa in mezzo.' },
      { k: 'parla', npc: 'cenzo', label: 'Chiedi all’unico rimasto', dice: 'Quella notte ho visto chi ha acceso il cerchio. Era piccolo, arancione, e piangeva come un gatto. Girava attorno al borgo e dove passava prendeva fuoco. Dentro il cerchio c’era il Gigante, seduto, con la testa fra le mani. Non ha provato a uscire. Si è lasciato chiudere.' },
      { k: 'usa', luogo: 'statua-eroe', label: 'Guarda la statua dell’Eroe', leggi: { titolo: 'A Barrù, che non ha paura', tipo: 'Statua', testo: 'L’hanno fatta dopo la tua terza vittoria. Il martello, il giubbotto, il berretto: tutto giusto. Qualcuno ha scalpellato via il viso. Non è stato un mostro. Sotto, col carbone, una mano piccola ha scritto: «era qui e non ci ha visti».' } },
      { k: 'uccidi', nemici: ['diavoletto', 'orco'], regione: 'borgobrace', n: 8, label: 'Libera le strade di Borgobrace' },
      { k: 'usa', luogo: 'collare', label: 'Due occhi verdi ti fissano dalla cenere', visione: { titolo: 'Il collare', righe: ['Una targhetta di latta, storta, incisa col punteruolo: ARES. Dietro: SE MI PERDO PORTAMI DA BARRÙ.', 'Un gattino arancione che dorme nel tuo berretto. Un gattino che ti aspetta sulla porta.', 'Poi una notte di nebbia, e lui che ti soffia contro. A te. Con il pelo dritto e gli occhi pieni di fuoco. Ti segue lo stesso.'] } },
      { k: 'evento', tipo: 'accarezza', n: 1, label: 'Accarezza Ares', pensa: 'Fa le fusa. Scotta, ma fa le fusa.' },
      { k: 'boss', nemico: 'boss-golem', label: 'Con Ares, affronta il Cuore di Lava a nord' },
    ] },
  }),
  // ───── capitolo quattro: il nome ─────
  m({
    id: 'appello', title: 'L’appello di Fontescura', giver: 'guglielmo', level: 11, requires: ['cenere'], reward: { xp: 1000, coins: 300, points: 2 },
    offer: 'Sapevo che arrivavi. I miei scolari sono ancora in giro, in un certo senso. Rispondono all’appello, ma vogliono i loro giochi prima di andare a dormire. Riportali in piazza e tieni lontana la nebbia finché non hanno finito. Fanno in fretta: sono bravi.',
    progress: 'I giochi sono sparsi per il borgo. I bambini li sentono.',
    done: 'Ventidue presenti. Nessun assente. Posso smettere di scrivere la data. Hanno lasciato qualcosa per te sulla lavagna, vero? Allora torna a casa, Barrù. A casa tua.',
    objective: { kind: 'passi', label: 'Aiuta gli scolari di Fontescura', passi: [
      { k: 'raccogli', item: 'giocattolo', n: 3, label: 'Raccogli i giochi dei bambini' },
      { k: 'difendi', luogo: 'fontescura', nemici: [['fantasma', 'fantasma', 'fantasma'], ['fantasma', 'ghoul', 'ghoul', 'fantasma']], label: 'Posa i giochi in piazza e resisti alla nebbia' },
      { k: 'usa', luogo: 'lavagna', label: 'Leggi la lavagna', leggi: { titolo: 'Compito per casa', tipo: 'Lavagna', testo: 'Ventidue firme storte. In mezzo un disegno col gesso: un omone alto come la scuola, seduto per terra, e i bambini in fila che gli salgono sulle spalle. Sotto: «Grazie signor Gigante. Ci portava dove non c’era la nebbia. Era tanto stanco. Si chiama come te.»' } },
    ] },
  }),
  m({
    id: 'casa', title: 'Quaranta chiodi', giver: 'gino', level: 12, requires: ['appello'], reward: { xp: 1100, coins: 320, points: 2 },
    offer: 'Ho cercato la matita tutto il mese pur di non parlarti. Li ho piantati io, i chiodi. Berta teneva la lanterna. Quella notte… no. Vai a vedere tu. Ho tolto le assi stamattina. Le ho messe in ordine di grandezza. Non so perché.',
    progress: 'Casa tua è a nord-ovest della piazza. La porta è aperta, adesso.',
    done: 'L’hai vista, la porta. È spaccata da dentro. Io l’ho richiusa perché avevi la faccia di uno che vuole ancora un giorno. Va’ da Berta. Lei sa del cerchio di pietre. Ah: il Re ti manda questo, col messo. È rotto. Dice che capirai.',
    objective: { kind: 'passi', label: 'Torna a casa tua', passi: [
      { k: 'usa', luogo: 'porta-casa', label: 'Entra in casa tua', visione: { titolo: 'La porta di casa', righe: ['Il letto rotto in due, come sotto un peso enorme. Il soffitto sfondato, verso l’alto.', 'La porta non è stata buttata giù per entrare. È stata buttata giù per uscire.', 'Sulla soglia, nel legno, la prima orma. Un tacco con una mezzaluna. Da qui comincia tutto.'] } },
      { k: 'usa', luogo: 'berretto', label: 'Apri il baule di famiglia', leggi: { titolo: 'In fondo al baule', tipo: 'Biglietto', testo: 'La tua scrittura, la sera prima della Notte: «Se domani non mi riconoscete, non abbiate paura. Se avete paura, non importa: proteggetevi. Se qualcuno si ricorda come mi chiamo, me lo dica forte.»' } },
    ] },
  }),
  m({
    id: 'nome', title: 'Il nome del Gigante', giver: 'berta', level: 14, requires: ['casa'], reward: { xp: 1500, coins: 500, points: 3 },
    offer: 'Siediti, figlio mio. No? Allora ascolta in piedi. C’è un cerchio di pietre nei boschi, a sud-ovest della città. Ci sei andato la sera prima della Notte. Mi hai baciata sulla fronte e hai detto: «Domani non avranno più paura di niente». Va’ a riprenderti quello che ci hai lasciato. Anche se fa male.',
    progress: 'Il cerchio è nei boschi, a sud-ovest della città. Ti aspetto sveglia.',
    done: 'Lo so. L’ho sempre saputo. Hai preso la Nebbia dentro di te perché non prendesse noi, e lei ti ha dato la forma della nostra paura. La terza notte ti ho visto dalla finestra: grande come la chiesa, seduto fuori dal paese. All’alba eri di nuovo piccolo, e dormivi nell’erba. Non l’ho detto a nessuno. Sei ancora tu, Barrù. Finché qualcuno sa il tuo nome, sei ancora tu.',
    objective: { kind: 'passi', label: 'Ricorda la Notte della Nebbia', passi: [
      { k: 'vai', luogo: 'menhir', orme: 'casa-barru', label: 'Raggiungi il Cerchio della Nebbia', pensa: 'Conosco questa strada. I piedi la sanno prima di me.' },
      { k: 'usa', luogo: 'pietra-patto', label: 'Posa la mano sulla pietra', visione: { titolo: 'La Notte della Nebbia', righe: ['«Prendi me», dice una voce. È la tua. «Lascia stare loro e prendi me.»', 'La Nebbia ride piano. «Hanno paura di te quanto di me, eroe. Sarà facile starci in due.»', 'Le mani crescono. La valle si fa piccola. Cammini di borgo in borgo per metterli in salvo, e loro scappano, scappano da te, dritti nella nebbia.', 'Un ratto, un cavaliere, un gatto provano a fermarti. Avevano ragione loro.', 'Il Gigante sei tu.'] } },
      { k: 'difendi', luogo: 'menhir', nemici: [['fantasma', 'fantasma', 'fantasma', 'fantasma'], ['ghoul', 'fantasma', 'fantasma', 'ghoul'], ['orco', 'fantasma', 'fantasma', 'orco']], label: 'Tieni fuori la Nebbia ancora una volta' },
    ] },
  }),
  ...ATTO_DUE,
];

export const SECONDARIE: QuestDef[] = [
  // ───── senza combattere ─────
  m({
    id: 'contessa', title: 'La Contessa', giver: 'duilio', level: 1, requires: ['tre-giorni'], reward: { xp: 120, coins: 50, points: 0 },
    offer: 'Tieni la canna di mio padre. Io ho le mani che ballano. Fammi vedere tre pesci, uno alla volta, con calma. E se tiri su la Contessa, le dici che la saluto e la ributti. Quella è una signora.',
    progress: 'Avvicinati all’acqua e lancia. Quando affonda, tira.', done: 'Tre pesci e non ne hai spaventato nemmeno uno. Tuo padre invece li sgridava. La canna è tua, Barrù. Lo era già.',
    objective: { kind: 'passi', label: 'Pesca per Duilio', passi: [{ k: 'evento', tipo: 'pesca', n: 3, label: 'Pesca tre pesci' }] },
  }, false),
  m({
    id: 'campanelle', title: 'Il campanello contro i Giganti', giver: 'pina', level: 1, requires: ['tre-giorni'], reward: { xp: 110, coins: 45, points: 0 },
    offer: 'Barrù! Le capre sono scappate nei prati e hanno perso le campanelle. Se le trovi le attacchiamo al recinto: così se arriva il Gigante, suonano!',
    progress: 'Luccicano nell’erba, attorno a Tollo!', done: 'Senti che bel rumore! …Hanno suonato quando sei passato tu. Vuol dire che funzionano!',
    objective: { kind: 'raccogli', item: 'campanella', count: 4, label: 'Campanelle attorno a Tollo' },
  }, false),
  m({
    id: 'matita', title: 'Misura due volte', giver: 'gino', level: 2, requires: ['una-mano'], reward: { xp: 150, coins: 70, points: 0 },
    offer: 'Sto facendo un letto per i profughi. Tre letti. Forse uno grande. Mi servono due casse di assi: le ho lasciate accanto alla panchina del viandante, sulla via maestra. Ci stavo misurando la panchina. Non chiedermi perché.',
    progress: 'Sulla via maestra, a nord di Tollo.', done: 'Perfette! …Sono lunghe il doppio. Farò un letto per te, allora.',
    objective: { kind: 'passi', label: 'Porta le assi a Gino', passi: [{ k: 'porta', oggetto: 'cassa', da: 'sosta', a: 'banco-gino', n: 2, label: 'Porta le casse di assi a Gino' }] },
  }, false),
  m({
    id: 'lettera-rocco', title: 'Undici giorni', giver: 'rocco', level: 3, requires: ['pietra-canta'], reward: { xp: 220, coins: 110, points: 0 },
    offer: 'Devi andare in città? Ecco. È una fattura. Per Donna Perpetua. È solo una fattura, dico. Non leggerla. È sigillata con la cera perché… le fatture si sigillano. Portami la risposta.',
    progress: 'Donna Perpetua ha il grande emporio, in città.', done: 'Cosa ha detto? «Undici giorni sono pochi»? …Ha detto proprio così? Scusa, mi è entrata della farina in un occhio.',
    objective: { kind: 'passi', label: 'Consegna la fattura', passi: [{ k: 'parla', npc: 'perpetua', label: 'Consegna la «fattura» a Donna Perpetua', dice: 'Una fattura. Con un fiore secco dentro. È sempre stato un pessimo contabile. Digli… digli che undici giorni sono pochi per giudicare un emporio. E che i miei prezzi restano più bassi dei suoi.' }] },
  }, false),
  m({
    id: 'nomi', title: 'Due nomi sulla quercia', giver: 'cecilia', level: 3, requires: ['pietra-canta'], reward: { xp: 200, coins: 70, points: 0 },
    offer: 'A ovest dei Mulini c’è la Quercia dei Giuramenti. Chi si vuole bene ci incide il nome. Mi dici se il mio c’è ancora? Accanto a chi, non te lo dico.',
    progress: 'È sul poggio, a nord-ovest dei Mulini.', done: 'C’è ancora? E il suo? …Era di Borgobrace. Grazie, Barrù. Un nome è già qualcosa. Tieni: è caduto dalla quercia la notte che sono scappata. Portava sfortuna a me, magari a te porta un bernoccolo a qualcuno.',
    objective: { kind: 'passi', label: 'Trova i nomi', passi: [
      { k: 'vai', luogo: 'quercia', label: 'Raggiungi la Quercia dei Giuramenti' },
      { k: 'usa', luogo: 'incisioni', label: 'Leggi i nomi sulla corteccia', leggi: { titolo: 'Corteccia', tipo: 'Incisioni', testo: '«Cecilia e Marco». Più in alto, dove non arriva nessuno, un’altra incisione, storta, con lettere alte un braccio: «BARRÙ È STATO QUI». Non ricordi di averla fatta. E non sai come saresti arrivato lassù.' } },
    ] },
  }, false),
  m({
    id: 'scorta-agnese', title: 'Il passo di Fra Mauro', giver: 'fraMauro', level: 7, requires: ['maestro'], reward: { xp: 420, coins: 160, points: 1 },
    offer: 'Vorrei portare una candela al Cerchio dei boschi, a est di qui. Da solo non ci arrivo: le gambe pregano meglio di quanto camminino. Mi accompagni? Vado piano. Ma vado.',
    progress: 'Il cerchio è a est di Santa Croce. Aspettami, se resto indietro.', done: 'Ecco. Una candela sola, come faceva il tuo maestro. Adesso so tornare: la strada, quando l’hai fatta con qualcuno, si accorcia.',
    objective: { kind: 'passi', label: 'Accompagna Fra Mauro', passi: [{ k: 'scorta', npc: 'fraMauro', a: 'menhir', agguati: [['scheletro', 'scheletro'], ['ghoul', 'scheletro']], label: 'Accompagna Fra Mauro al Cerchio' }] },
  }, false),
  m({
    id: 'sedia-re', title: 'La ventitreesima sedia', giver: 'pasquale', level: 6, requires: ['udienza'], reward: { xp: 300, coins: 170, points: 0 },
    offer: 'Il Re ne ha rotta un’altra. Stavolta ho finito il legno buono. L’emporio di Donna Perpetua ha due barili di rovere: io non posso portarli, ho la schiena da carpentiere. Tu hai la schiena da… quella. Falli arrivare alla mia bottega.',
    progress: 'Dall’emporio alla mia bottega. Dentro la città, niente mostri. Solo gradini.', done: 'Rovere! Questa la faccio con sei gambe. Voglio vedere.',
    objective: { kind: 'passi', label: 'Porta il rovere a Pasquale', passi: [{ k: 'porta', oggetto: 'barile', da: 'banco-perpetua', a: 'banco-pasquale', n: 2, label: 'Porta i barili di rovere a Pasquale' }] },
  }, false),
  m({
    id: 'finale-ballata', title: 'La ballata senza finale', giver: 'florindo', level: 7, requires: ['udienza'], reward: { xp: 340, coins: 150, points: 1 },
    offer: 'Mi manca il finale! Una ballata su Barrù, e il protagonista mi sta davanti col berretto storto. Chiedi in giro come ti ricordano. Tre persone. La verità, mi raccomando: poi la peggioro io.',
    progress: 'Pina, a Tollo. Ezio, a Valchiara. Ombretta, a Fontescura.', done: '«Mi ha spostato la mela.» «Ha pianto.» «Paga sempre, anche quando non deve.» …È il finale più bello che abbia mai sentito e non fa rima con niente.',
    objective: { kind: 'passi', label: 'Chiedi come ti ricordano', passi: [
      { k: 'parla', npc: 'pina', label: 'Chiedi a Pina, a Tollo', dice: 'Una volta c’era una mela altissima e tu non me l’hai presa. Hai piegato il ramo, piano, così la prendevo io. Poi hai detto «brava». Ecco. Quella volta lì.' },
      { k: 'parla', npc: 'ezio', label: 'Chiedi a Ezio, a Valchiara', dice: 'Al funerale di mia moglie sei rimasto fuori, sotto la pioggia, perché dicevi che eri troppo grosso e toglievi il posto. Ti ho visto piangere dalla finestra. Non te l’ho mai detto.' },
      { k: 'parla', npc: 'ombretta', label: 'Chiedi a Ombretta, a Fontescura', dice: 'Chi, tu? Paghi sempre, anche quando non devi. È una brutta abitudine. La Nebbia fa lo stesso ragionamento, sai? Trova qualcuno che paga per tutti.' },
    ] },
  }, false),
  // ───── con qualche pericolo ─────
  m({
    id: 'luna', title: 'Erba di luna', giver: 'vera', level: 2, requires: ['una-mano'], reward: { xp: 180, coins: 60, points: 0, potions: 2 },
    offer: 'I profughi non dormono, sognano tutti la stessa cosa. Mi serve erba di luna dai boschi. Cresce dove non è passata la nebbia, quindi ce n’è poca.',
    progress: 'Cerca nei boschi, lontano dai borghi.', done: 'Questa basta per una settimana di sonno. Ne ho messa da parte un po’ per te. Parli, la notte.',
    objective: { kind: 'raccogli', item: 'erba-luna', count: 5, label: 'Erba di luna nei boschi' },
  }, false),
  m({
    id: 'mulino', title: 'Il mulino si è fermato', giver: 'nora', level: 3, requires: ['pietra-canta'], reward: { xp: 240, coins: 90, points: 1 },
    offer: 'Dalla Notte la ruota si blocca ogni sera alla stessa ora. Mio marito è salito a guardare e non riesce più a parlarne. Tu non hai paura di niente, vero?',
    progress: 'Il mulino è quello grande, sul poggio.', done: 'Gira! Senti che bella voce che ha. Tieni questa chiave: la usava Lino. Lui adesso preferisce i piccioni.',
    objective: { kind: 'passi', label: 'Rimetti in moto il mulino', passi: [
      { k: 'usa', luogo: 'ingranaggio', label: 'Controlla la ruota del mulino', leggi: { titolo: 'Qualcosa nella ruota', tipo: 'Mulino', testo: 'Un bottone. Grande come un piatto, di metallo scuro. Si è incastrato quando qualcuno si è appoggiato al tetto per riposare. Lo togli, e la ruota riparte. Sotto, qualcosa squittisce.' } },
      { k: 'difendi', luogo: 'colle-vento', nemici: [['topo', 'topo', 'topo', 'topo'], ['topo', 'topo', 'melma', 'topo', 'topo']], label: 'Scaccia ciò che viveva sotto la ruota' },
    ] },
  }, false),
  m({
    id: 'carretto', title: 'Il vino di Gaspare', giver: 'gaspare', level: 6, requires: ['ponte'], reward: { xp: 260, coins: 150, points: 0 },
    offer: 'Il carretto del vino è rimasto al vecchio guado, a nord dei Mulini. Il carrettiere dice che l’ha lasciato lì per un orco. Secondo me l’orco se lo sta bevendo. Le botti lasciale a Dario: le fa passare lui.',
    progress: 'Al vecchio guado, poi a Ca’ del Ponte.', done: 'Una botte su due! L’altra diciamo che era la parte dell’orco.',
    objective: { kind: 'passi', label: 'Recupera il vino', passi: [
      { k: 'vai', luogo: 'guado', label: 'Raggiungi il vecchio guado' },
      { k: 'difendi', luogo: 'guado', nemici: [['orco', 'cinghiale', 'cinghiale']], label: 'L’orco è ubriaco, e arrabbiato' },
      { k: 'usa', luogo: 'botte', label: 'Raddrizza il carretto', leggi: { titolo: 'In piedi', tipo: 'Carretto', testo: 'Lo rimetti sulle ruote con una mano sola, senza pensarci. Poi ci pensi. Una botte piena. Una mano sola.' } },
      { k: 'porta', oggetto: 'botte', da: 'guado', a: 'banco-dario', n: 1, label: 'Porta la botte a Dario' },
    ] },
  }, false),
  m({
    id: 'fossa', title: 'Una fossa di troppo', giver: 'fraMauro', level: 7, requires: ['udienza'], reward: { xp: 380, coins: 150, points: 1 },
    offer: 'Nel camposanto c’è una fossa che non ho scavato io. Lunga il doppio delle altre. Chi scava una fossa così, e per chi? Guardaci tu. A me i fantasmi danno del tu.',
    progress: 'Nel camposanto, a ovest della piazza.', done: '«Per me», c’era scritto? E basta? …Barrù, quella è la tua scrittura. Ho ancora le tue lettere di quando eri soldato. L’ho richiusa. Tieni il badile: non mi serve più, spero.',
    objective: { kind: 'passi', label: 'Indaga sulla fossa', passi: [
      { k: 'vai', luogo: 'cimitero', label: 'Raggiungi il camposanto' },
      { k: 'uccidi', nemici: ['scheletro', 'ghoul', 'arciere'], regione: 'santacroce', n: 5, label: 'Fai silenzio nel camposanto' },
      { k: 'usa', luogo: 'tomba-vuota', label: 'Guarda dentro la fossa', leggi: { titolo: 'Per me', tipo: 'Fossa', testo: 'Lunga quattro uomini, scavata a mani nude. Sul bordo, con un dito grosso come un tronco, qualcuno ha scritto due parole nel fango: «PER ME». Poi deve aver cambiato idea, o aver sentito qualcuno gridare aiuto. Le orme ripartono di corsa.' } },
    ] },
  }, false),
  m({
    id: 'branco', title: 'Il branco che scappa', giver: 'agnese', level: 4, requires: ['orme'], reward: { xp: 300, coins: 120, points: 0, potions: 1 },
    offer: 'I lupi scendono a valle a frotte. Non cacciano: fuggono. Ma quando un lupo fugge morde lo stesso. Diradiamoli prima che trovino il ponte.',
    progress: 'Boschi e prati. Va’ controvento.', done: 'Bene. Sai cosa ho notato? Quando arrivi tu, si buttano a terra. Non lo fanno con nessuno.',
    objective: { kind: 'uccidi', enemies: ['lupo'], count: 7, label: 'Lupi nei boschi e nei prati' },
  }, false),
  m({
    id: 'grumolo', title: 'Il pedaggio di Grumolo', giver: 'livia', level: 8, requires: ['udienza'], reward: { xp: 600, coins: 260, points: 1 },
    offer: 'C’è un troll che chiede il pedaggio su una strada che non esiste, nel bosco a ovest del crocevia. Ho provato a spiegargli che senza strada non c’è pedaggio. Si è mangiato la mappa. Era la mia migliore.',
    progress: 'A ovest del crocevia, dritto nel bosco.', done: 'Hai ritrovato la mappa? In che condizioni? …No, non dirmelo. La ridisegno.',
    objective: { kind: 'boss', enemy: 'boss-troll', label: 'Affronta Re Troll Grumolo' },
  }, false),
  m({
    id: 'regina', title: 'Seta nera', giver: 'ombretta', level: 11, requires: ['cenere'], reward: { xp: 760, coins: 340, points: 1 },
    offer: 'Il mio mantello è di seta di una vecchia amica. Otto zampe, pessimo carattere. La Nebbia l’ha fatta crescere più del dovuto e adesso tesse intorno alle case. Sta nel bosco, a sud di qui. Salutala. Forte.',
    progress: 'Nel bosco, a sud di Fontescura.', done: 'Peccato. Faceva una seta magnifica. Il suo caratteraccio, invece, non mancherà a nessuno.',
    objective: { kind: 'boss', enemy: 'boss-ragno', label: 'Affronta la Regina delle Volte' },
  }, false),
  ...SECONDARIE_DUE,
];
