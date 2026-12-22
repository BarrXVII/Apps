// Chi vive negli avamposti alleati: guardie e abitanti, con la loro faccia e le loro battute.
import type { NpcDef } from './quests';
import type { ShopId } from './shops';

/** la bottega di ognuno: le stesse di mercanti.ts (un test controlla che combacino) */
const coppie = (a: string, prov: string, armi: string, altro?: [string, string]): [string, ShopId][] => [[`av-${prov}`, `av-prov-${a}` as ShopId], [`av-${armi}`, `av-armi-${a}` as ShopId], ...(altro ? [[`av-${altro[0]}`, `av-${altro[1]}` as ShopId] as [string, ShopId]] : [])];
const BOTTEGA: Record<string, ShopId> = Object.fromEntries([
  ...coppie('prati', 'nunzia', 'oreste', ['amaranta', 'semi']),
  ...coppie('bosco', 'bastiano', 'ilaria', ['gildo', 'mangimi']),
  ...coppie('palude', 'fiorenza', 'quinto'),
  ...coppie('cimitero', 'celso', 'mafalda'),
  ...coppie('cenere', 'dalia', 'egidio', ['brunello', 'forgia']),
  ...coppie('dune', 'leila', 'samir', ['zahra', 'accessori']),
  ...coppie('gelo', 'gunnar', 'astrid'),
  ...coppie('selva', 'folco', 'micol'),
  ...coppie('porto', 'marinella', 'salvo', ['nando', 'pesca']),
  ...coppie('valico', 'costanza', 'ruggero', ['fiammetta', 'ventura']),
  ...coppie('sudest', 'zita', 'amedeo'),
  ...coppie('sudovest', 'delfino', 'ersilia'),
]);

const g = (id: string, name: string, title: string, look: NpcDef['look'], lines: string[]): [string, NpcDef] => [id, { id, name, title, look, lines, shop: BOTTEGA[id] }];

export const GENTE: Record<string, NpcDef> = Object.fromEntries([
  g('av-nunzia', 'Nunzia', 'Mugnaia dell’avamposto', { base: 'nina', hat: 'nessuno', weapon: 'nessuna', main: '#b8863a', second: '#f0e4c8', trim: '#7a9a3a', skin: '#d8a888', face: ['sorriso'], hair: { hair: 'chignon', color: '#8a4a24', iris: '#4a6a2a' } }, [
    'Qui dentro non entra neanche una talpa. Siediti, che il pane è quasi cotto.',
    'Le lepri dalle corna storte arrivano fin sulla palizzata, guardano, e se ne vanno offese.',
    'Se senti un tonfo di notte è Oreste che russa. I mostri fanno meno rumore.',
  ]),
  g('av-oreste', 'Oreste', 'Guardia dei prati', { base: 'bruno', hat: 'elmo', weapon: 'spada-scudo', main: '#5a7a3a', second: '#3a3024', trim: '#d8b04a', skin: '#c08a68', face: [], extras: ['barba'], hair: { hair: 'corti', color: '#5a3a20', iris: '#3a3020' } }, [
    'Alt! Chi va… ah, sei tu. Passa, passa.',
    'Il segreto della guardia? Stare in piedi e sembrare più alti. Il resto lo fa la palizzata.',
    'Da qui vedo fino al bosco. Cosa vedo? Bosco.',
  ]),
  g('av-bastiano', 'Bastiano', 'Capo dei guardaboschi', { base: 'bruno', hat: 'cappuccio', weapon: 'ascia', main: '#3a5a34', second: '#3a2a1c', trim: '#a8804a', skin: '#b8805c', face: ['rughe'], extras: ['barba', 'pelliccia'], hair: { hair: 'corti', color: '#6e6a62', iris: '#4a5a34' } }, [
    'Ogni tronco di questa cinta l’ho scelto io. Quello storto là in fondo l’ha scelto Ilaria.',
    'I lupi si fermano al confine. Hanno più educazione di certi viandanti.',
    'Il fuoco non si spegne mai: è la regola. L’altra regola è che tocca sempre a me.',
  ]),
  g('av-ilaria', 'Ilaria', 'Arciera di vedetta', { base: 'mira', hat: 'nessuno', weapon: 'arco', main: '#4a6a4a', second: '#2a3424', trim: '#d8c07a', skin: '#e0b090', extras: ['faretra'], hair: { hair: 'coda', color: '#b05a24', iris: '#3a7a4a' } }, [
    'Dalla torretta conto gli scoiattoli. Ieri ne mancava uno. Indago.',
    'Se torni ferito, resta un po’ accanto al fuoco: qui le ferite si chiudono da sole.',
    'Bastiano dice che il tronco storto l’ho scelto io. È vero. È il migliore.',
  ]),
  g('av-quinto', 'Quinto', 'Traghettatore di palude', { base: 'bruno', hat: 'cappuccio', weapon: 'bastone-fiori', main: '#4a5a3a', second: '#2a3028', trim: '#e0a84a', skin: '#b08868', face: ['rughe'], extras: ['barba'], hair: { hair: 'corti', color: '#b8b09c', iris: '#6a7a4a' } }, [
    'Se la lanterna è verde, cammina. Se è gialla, cammina piano. Se è spenta, corri.',
    'Le assi scricchiolano per salutare. Quando non salutano, preoccupati.',
    'Quarto era mio fratello. Non chiedermi di Terzo.',
  ]),
  g('av-fiorenza', 'Fiorenza', 'Raccoglitrice di erbe', { base: 'nina', hat: 'nessuno', weapon: 'nessuna', main: '#6a5a8a', second: '#3a4a34', trim: '#a8d07a', skin: '#c89878', face: ['dolce'], extras: ['fiale', 'borsa'], hair: { hair: 'ricci', color: '#2a2a30', iris: '#5a7a3a' } }, [
    'Il fango della palude fa bene alla pelle. Quello che ci vive dentro, meno.',
    'Tieni gli stivali vicino al fuoco, non dentro. L’ho già spiegato a Quinto tre volte.',
    'Barrù passa al largo, ultimamente. Avrà sentito l’odore della zuppa.',
  ]),
  g('av-celso', 'Frate Celso', 'Custode della cappella', { base: 'nina', hat: 'cappuccio', weapon: 'bastone-fiori', main: '#5a4a3a', second: '#d8ccb0', trim: '#d8b04a', skin: '#c89a78', face: ['rughe', 'sorriso'], extras: ['barba'], hair: { hair: 'rasati', color: '#8a6a48', iris: '#5a4228' } }, [
    'Qui si veglia chi dorme. E chi non riesce a dormire è il benvenuto.',
    'Suono la campana al tramonto: così i morti sanno che è ora di restare sotto.',
    'Un fantasma ha chiesto di entrare, una volta. Gli ho detto: da vivo, forse.',
  ]),
  g('av-mafalda', 'Mafalda', 'Lampionaia', { base: 'mira', hat: 'velo', weapon: 'nessuna', main: '#3a3a5a', second: '#22202e', trim: '#ffd07a', skin: '#e0bca0', face: ['dolce'], hair: { hair: 'lunghi', color: '#6a4a3a', iris: '#5a6a9a' } }, [
    'Una candela per ogni nome. Quando finiscono i nomi ricomincio.',
    'Non è paura, è rispetto. Va bene: è anche paura.',
    'Riposati un momento. Fuori di qui nessuno ti lascerà farlo.',
  ]),
  g('av-egidio', 'Egidio', 'Fabbro della brace', { base: 'bruno', hat: 'bandana', weapon: 'martello', main: '#5a3024', second: '#2a2220', trim: '#ff9a4a', skin: '#a06848', extras: ['barba'], hair: { hair: 'corti', color: '#2a1c16', iris: '#7a3a1a' } }, [
    'Qui il ferro si scalda da solo: basta posarlo per terra.',
    'Hai la suola che fuma. Tranquillo, succede a tutti.',
    'Queste pietre erano già nere quando sono arrivato io. Io no.',
  ]),
  g('av-dalia', 'Dalia', 'Guardia dei picchi', { base: 'mira', hat: 'elmo', weapon: 'lancia', main: '#7a3a34', second: '#3a3436', trim: '#ffb85a', skin: '#c08a6a', hair: { hair: 'lunghi', color: '#1e1a1c', iris: '#7a4a24' } }, [
    'I golem si fermano al muretto e ci fissano. Io fisso loro. Finora vinco io.',
    'Cenere negli occhi, cenere nella minestra. Poi uno si affeziona.',
    'Oltre il muretto non rispondo di niente. Di qua, di tutto.',
  ]),
  g('av-samir', 'Samir', 'Guida delle dune', { base: 'mira', hat: 'bandana', weapon: 'spada-scudo', main: '#d8b878', second: '#7a3a2a', trim: '#3a8a8a', skin: '#a87048', face: ['sorriso'], extras: ['borsa'], hair: { hair: 'corti', color: '#1c1512', iris: '#5a3a1c' } }, [
    'La sabbia cambia strada ogni notte. Le tende no: per questo le ho piantate.',
    'Bevi. Non hai sete? Bevi lo stesso.',
    'Uno scorpione ha provato a entrare. Ha visto il tappeto pulito e ci ha ripensato.',
  ]),
  g('av-leila', 'Leila', 'Tessitrice dell’oasi', { base: 'nina', hat: 'velo', weapon: 'nessuna', main: '#b84a5a', second: '#f0dcb0', trim: '#e8b84a', skin: '#b07c54', face: ['dolce'], hair: { hair: 'lunghi', color: '#1f1512', iris: '#7a5a24' } }, [
    'Questo tappeto l’ho cominciato io. L’ha finito mia nipote. Quindi è ancora da finire.',
    'L’ombra qui è gratis. Il tè pure, se mi racconti da dove vieni.',
    'Quando il vento canta fra le tende, vuol dire che domani farà caldo. Lo vuol dire sempre.',
  ]),
  g('av-astrid', 'Astrid', 'Cacciatrice dei ghiacci', { base: 'mira', hat: 'pelle-lupo', weapon: 'arco', main: '#5a7a9a', second: '#e0e4ea', trim: '#c8a86a', skin: '#ecc8b0', extras: ['pelliccia', 'faretra'], hair: { hair: 'coda', color: '#e8d8a0', iris: '#4a8ac0' } }, [
    'Avvicinati al fuoco finché ti senti le dita. Poi ancora un po’.',
    'Il ghiaccio racconta tutto: chi è passato, quanti erano, e chi non è tornato.',
    'Gunnar dice che questo non è freddo. Gunnar ha la barba.',
  ]),
  g('av-gunnar', 'Gunnar', 'Guardiano del focolare', { base: 'bruno', hat: 'elmo', weapon: 'ascia', main: '#4a5a6a', second: '#8a6a4a', trim: '#d8e0e8', skin: '#e0b098', face: ['rughe'], extras: ['barba', 'pelliccia'], hair: { hair: 'corti', color: '#d0a860', iris: '#4a80a8' } }, [
    'Questo non è freddo. Il freddo vero ha i denti.',
    'Ho visto il Wyrm passare sopra i pini. Lui ha visto me. Abbiamo deciso di non parlarne.',
    'Legna asciutta, zuppa calda, cinta alta. Il resto sono poesie.',
  ]),
  g('av-micol', 'Micol', 'Studiosa di funghi', { base: 'nina', hat: 'occhiali', weapon: 'nessuna', main: '#7a4a8a', second: '#e0d0e8', trim: '#8ae0d0', skin: '#d8a88c', face: ['dolce'], extras: ['fiale'], hair: { hair: 'corti', color: '#3a2438', iris: '#4a9a8a' } }, [
    'Ho contato quattrocentododici specie. Una mi ha contato a sua volta.',
    'La casa è un fungo, sì. No, non si mangia. Sì, Folco ci ha provato.',
    'Le spore si posano prima della cinta. Hanno più buon senso di noi.',
  ]),
  g('av-folco', 'Folco', 'Scavatore', { base: 'bruno', hat: 'bandana', weapon: 'nessuna', main: '#6a4a3a', second: '#8a6a9a', trim: '#e8a8d8', skin: '#b88464', face: ['sorriso'], extras: ['barba', 'borsa'], hair: { hair: 'ricci', color: '#a05a2c', iris: '#4a6a4a' } }, [
    'Scavare un fungo è come scavare il pane: si comincia dalla mollica.',
    'Ne ho assaggiato solo un angolino. Vedo ancora un po’ viola.',
    'Dormi dentro un cappello, una volta. Poi le stanze quadrate ti sembrano sbagliate.',
  ]),
  g('av-marinella', 'Marinella', 'Pescatrice', { base: 'nina', hat: 'nessuno', weapon: 'nessuna', main: '#3a7a9a', second: '#f0e4cc', trim: '#e8b04a', skin: '#c08c68', face: ['sorriso'], hair: { hair: 'ricci', color: '#2a1e1a', iris: '#2a6a7a' } }, [
    'Rammendo le reti. Poi le uso. Poi le rammendo. È una vita piena.',
    'Dal pontile in qua nessun mostro ha mai messo zampa. Le uova del gabbiano, invece…',
    'Nerina conosce ogni onda per nome. Io conosco ogni pesce. Loro non salutano.',
  ]),
  g('av-salvo', 'Salvo', 'Guardia del porto', { base: 'bruno', hat: 'bandana', weapon: 'lancia', main: '#2f4a6a', second: '#e0d4b8', trim: '#c8483a', skin: '#a87452', face: [], extras: ['barba'], hair: { hair: 'corti', color: '#1e1a1a', iris: '#2f5a78' } }, [
    'Mi chiamo Salvo e sto in una zona sicura. Le battute le ho già sentite tutte.',
    'Se arriva qualcosa dal mare suono la campana. Se arriva da terra, pure. È una bella campana.',
    'Riposati pure sulla branda: è asciutta quasi sempre.',
  ]),
  g('av-ruggero', 'Ruggero', 'Vecchia guardia del valico', { base: 'bruno', hat: 'elmo', weapon: 'lancia', main: '#5a5a64', second: '#3a3030', trim: '#c8b070', skin: '#c49a7c', face: ['rughe', 'cicatrice'], extras: ['barba'], hair: { hair: 'corti', color: '#d8d4cc', iris: '#5a6a74' } }, [
    'Vent’anni che guardo questa strada. Lei non ha mai guardato me.',
    'A destra la cenere, a sinistra le tombe. Bel posto per andare in pensione, vero?',
    'Fermati finché vuoi. Costanza finge di brontolare, ma mette un piatto in più.',
  ]),
  g('av-costanza', 'Costanza', 'Cuoca del valico', { base: 'nina', hat: 'nessuno', weapon: 'nessuna', main: '#8a4a3a', second: '#f0e8d8', trim: '#d8a84a', skin: '#d0a084', face: ['rughe'], hair: { hair: 'chignon', color: '#8a8078', iris: '#5a4a34' } }, [
    'Zuppa di radici. Ieri era zuppa di radici. Domani… sorpresa.',
    'Chi arriva dal valico ha sempre fame e non lo ammette mai.',
    'Ruggero dice che fa la guardia. Io dico che fa la siesta in piedi.',
  ]),
  g('av-amedeo', 'Amedeo', 'Guardiano del guado', { base: 'bruno', hat: 'cappuccio', weapon: 'lancia', main: '#4a6a6a', second: '#3a3428', trim: '#d8c48a', skin: '#b88a68', extras: ['barba'] }, [
    'Il ponte regge. Quasi tutto. Quasi sempre.',
    'Da una parte la palude, dall’altra la selva: qui almeno i calzini si asciugano.',
    'I ragnoni si fermano alla cinta e aspettano. Io ho più pazienza di loro.',
  ]),
  g('av-zita', 'Zita', 'Conta-viandanti', { base: 'mira', hat: 'nessuno', weapon: 'nessuna', main: '#a8683a', second: '#e8dcc4', trim: '#5a9a8a', skin: '#e0b498', face: ['sorriso', 'dolce'], extras: ['borsa'], hair: { hair: 'ricci', color: '#c8743a', iris: '#4a8a6a' } }, [
    'Un sassolino per ogni viandante che entra. Per quelli che escono, due.',
    'Tu sei il sassolino liscio. È un complimento.',
    'Se vai a sud tieni la bocca chiusa: le spore non chiedono permesso.',
  ]),
  g('av-delfino', 'Delfino', 'Segantino', { base: 'bruno', hat: 'bandana', weapon: 'ascia', main: '#a83a30', second: '#4a3a2a', trim: '#e0c08a', skin: '#c08c6a', face: ['sorriso'], extras: ['barba'] }, [
    'Taglia una volta, misura due. O era il contrario? Per questo la porta è storta.',
    'Mi chiamo Delfino e non so nuotare. Avanti, ridi.',
    'Gli alberi li chiediamo prima. Quelli che rispondono li lasciamo stare.',
  ]),
  g('av-ersilia', 'Ersilia', 'Intagliatrice', { base: 'nina', hat: 'nessuno', weapon: 'nessuna', main: '#5a7a5a', second: '#e8dcc0', trim: '#b8743a', skin: '#d4a484', face: ['dolce'], hair: { hair: 'lunghi', color: '#6a4228', iris: '#6a5a2a' } }, [
    'Dentro ogni ceppo c’è già una sedia. Bisogna solo convincerla a uscire.',
    'Ho intagliato un lupo così bene che i lupi veri gli girano al largo.',
    'Fermati finché le ferite non bruciano più. Il bosco ti aspetta, non ha impegni.',
  ]),
  // ── i mercanti venuti da fuori: uno solo per avamposto, ognuno col suo mestiere ──
  g('av-amaranta', 'Amaranta', 'Seminatrice', { base: 'nina', hat: 'bandana', weapon: 'nessuna', main: '#6a9a4a', second: '#e8d8a8', trim: '#d85a7a', skin: '#a87450', face: ['sorriso'], extras: ['borsa'], hair: { hair: 'coda', color: '#2e1c14', iris: '#6a4a24' } }, [
    'Un seme di zucca, una volta, mi è germogliato in tasca. L’ho portato a spasso tutta l’estate.',
    'Pianta quello che è di stagione. Il resto cresce lo stesso, ma brontola.',
    'Oreste dice che i semi non sono armi. Non ha mai pestato una castagna d’acqua.',
  ]),
  g('av-gildo', 'Gildo', 'Mangimi e finimenti', { base: 'bruno', hat: 'nessuno', weapon: 'nessuna', main: '#8a6a34', second: '#3a3a24', trim: '#e8b04a', skin: '#c8906c', face: ['sorriso', 'rughe'], extras: ['barba', 'borsa'], hair: { hair: 'corti', color: '#8a8078', iris: '#4a6a4a' } }, [
    'Le bestie capiscono tutto. Fanno finta di no quando gli conviene. Come me.',
    'La mia biada la vogliono anche i lupi. I lupi, capisci?',
    'Il tuo compagno ha l’aria di uno che ha già mangiato. Non credergli.',
  ]),
  g('av-nando', 'Nando', 'Esche e lenze', { base: 'bruno', hat: 'cappuccio', weapon: 'nessuna', main: '#d8a83a', second: '#2f4a5a', trim: '#e8e0d0', skin: '#d0987a', face: ['rughe', 'dolce'], extras: ['barba', 'borsa'] }, [
    'Il più grosso che ho preso? Così. No, più largo. Ti mancano le braccia per farlo.',
    'I vermi di molo non mordono. Quasi mai. Solo il martedì.',
    'Se il galleggiante balla, aspetta. Se affonda, tira. Se parla, torna a casa.',
  ]),
  g('av-brunello', 'Brunello', 'Mercante di metalli', { base: 'bruno', hat: 'nessuno', weapon: 'nessuna', main: '#4a4248', second: '#8a4a2a', trim: '#c8d0da', skin: '#a8704c', face: ['cicatrice'], extras: ['barba', 'borsa'], hair: { hair: 'corti', color: '#1e1816', iris: '#6a4a34' } }, [
    'Il ferro nero canta, se lo batti piano. Questo pezzo è un tenore.',
    'Le vene dei picchi sono gratis. Anche le scottature.',
    'Egidio compra, forgia, rompe e ricompra. Il cliente ideale.',
  ]),
  g('av-zahra', 'Zahra', 'Gioielliera della carovana', { base: 'mira', hat: 'velo', weapon: 'nessuna', main: '#7a3a8a', second: '#2e2440', trim: '#ffd23f', skin: '#9a6444', face: ['dolce'], hair: { hair: 'lunghi', color: '#1c1416', iris: '#8a6a24' } }, [
    'Questo anello ha avuto tre proprietari. Tutti contenti. Uno è ancora vivo.',
    'L’oro non cambia chi lo porta. Però lo si vede meglio da lontano.',
    'Torna domani: la carovana arriva di notte e io scelgo per prima.',
  ]),
  g('av-fiammetta', 'Fiammetta', 'Cacciatrice di tesori', { base: 'mira', hat: 'bandana', weapon: 'nessuna', main: '#b8482e', second: '#3a3040', trim: '#f0c050', skin: '#dca888', face: ['sorriso', 'cicatrice'], extras: ['borsa', 'mantello'], hair: { hair: 'coda', color: '#d0702a', iris: '#4a7a5a' } }, [
    'Ogni croce su una mappa è una promessa o una trappola. Costano uguale.',
    'La bomba si accende di qua e si lancia di là. Il contrario l’ho provato io per te.',
    'Ruggero dice che faccio rumore. Ruggero non ha mai trovato un tesoro.',
  ]),
]);
