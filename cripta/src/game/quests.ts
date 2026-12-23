// NPC, missioni e progressione della compagnia (fama, punti abilità, Grimorio).
// Solo dati e regole: nessuna grafica, si testa senza browser.
import { GENTE } from './avamposti-gente';
import type { PackId } from './packs';
import type { RegionId } from './overworld';
import type { Hat, Weapon, Extra, Chest, Face, HairLook } from './heroes';
import type { ShopId } from './shops';
import { STORY_QUESTS } from './storyquests';

// ───────────────────────── NPC ─────────────────────────

export interface NpcLook {
  /** eroe da cui prende corporatura e abito */
  base: string;
  hat: Hat;
  weapon: Weapon;
  main: string;
  second: string;
  trim: string;
  skin: string;
  chest?: Chest;
  face?: Face[];
  extras?: Extra[];
  /** capelli e occhi suoi, invece di quelli dell'eroe base */
  hair?: HairLook;
  /** montatura degli occhiali e stemma della felpa */
  specs?: string;
  badge?: string;
}

export interface NpcDef {
  id: string;
  name: string;
  title: string;
  look: NpcLook;
  /** cosa dice quando non ha niente da chiedere */
  lines: string[];
  /** ruolo speciale oltre alle missioni */
  role?: 'grimorio' | 'guaritrice' | 'falegname' | 'pescheria' | 'locandiera';
  /** bottega di cui sta al banco */
  shop?: ShopId;
}

export const NPCS: Record<string, NpcDef> = {
  berta: {
    id: 'berta',
    name: 'Nonna Berta',
    title: 'Anziana del villaggio',
    look: { base: 'nina', hat: 'velo', weapon: 'bastone-fiori', main: '#4a3b5c', second: '#2a2233', trim: '#c9b37a', skin: '#d8b89a', face: ['rughe'], hair: { hair: 'chignon', color: '#cfcac2', iris: '#4a8ad0' } },
    lines: ['Pietranera ha resistito a cento inverni. Resisterà anche a questo.', 'Le Quattro Ombre si sono svegliate tutte insieme. Non è un caso.'],
  },
  mirta: {
    id: 'mirta',
    name: 'Mirta',
    title: 'Erborista',
    look: { base: 'nina', hat: 'cappuccio', weapon: 'bastone-fiori', main: '#3d5a3a', second: '#23301f', trim: '#a7d08c', skin: '#c99c7a', extras: ['fiale'] },
    lines: ['Ogni erba cura qualcosa. Anche l’ortica, se sai come prenderla.', 'Torna quando vuoi: le mie pozioni non scadono, al massimo diventano più forti.'],
    role: 'guaritrice',
    shop: 'erboristeria',
  },
  fabbro: {
    id: 'fabbro',
    name: 'Gualtiero',
    title: 'Fabbro',
    look: { base: 'bruno', hat: 'bandana', weapon: 'martello', main: '#4a3020', second: '#2a2020', trim: '#9a8f88', skin: '#b07d5c', extras: ['barba'] },
    lines: ['L’incudine là fuori affila qualsiasi lama. A pagamento, si capisce.', 'Il ferro dei Picchi di Cenere è il migliore. Peccato per gli orchi.'],
    shop: 'fabbro',
  },
  corrado: {
    id: 'corrado',
    name: 'Corrado',
    title: 'Maestro d’armi',
    look: { base: 'kaito', hat: 'elmo', weapon: 'katana', main: '#5a1a1a', second: '#1a1414', trim: '#ff6b6b', skin: '#c09070', face: ['cicatrice'], extras: ['mantello'] },
    lines: ['Ogni eroe ha un colpo che è solo suo. Mettimi davanti chi vuoi imparare e cominciamo.', 'Cambia eroe e ti mostro altre tecniche: ognuno ha le sue.'],
    shop: 'maestro',
  },
  capitano: {
    id: 'capitano',
    name: 'Capitana Ilde',
    title: 'Guardia del villaggio',
    look: { base: 'tobia', hat: 'elmo', weapon: 'spada-scudo', main: '#5a6270', second: '#2a2e36', trim: '#c9a227', skin: '#c08a68', extras: ['mantello'], face: ['cicatrice', 'dolce'] },
    lines: ['La porta nord resta aperta finché ci sono io.', 'Niente mostri dentro il recinto. È l’unica regola.'],
  },
  becchino: {
    id: 'becchino',
    name: 'Osvaldo',
    title: 'Becchino',
    look: { base: 'corvo', hat: 'cilindro', weapon: 'falce', main: '#2a2a33', second: '#15151a', trim: '#8a8aa0', skin: '#b8a898', face: ['rughe'] },
    lines: ['Al cimitero i morti non stanno più al loro posto. Pessimo per gli affari.', 'Ho scavato tante buche. Nessuna è rimasta piena.'],
  },
  cacciatrice: {
    id: 'cacciatrice',
    name: 'Agnese',
    title: 'Cacciatrice',
    look: { base: 'lia', hat: 'pelle-lupo', weapon: 'arco', main: '#4a3a2a', second: '#2a2218', trim: '#b8b0a0', skin: '#c99c7a', extras: ['faretra', 'pelliccia'], face: ['pittura', 'dolce'] },
    lines: ['Nel bosco si sente tutto. Anche quello che non vorresti.', 'Un buon arco vale dieci spade. Non dirlo a Gualtiero.'],
  },
  esploratrice: {
    id: 'esploratrice',
    name: 'Selvaggia',
    title: 'Esploratrice delle terre del sud',
    look: { base: 'lia', hat: 'cappuccio', weapon: 'lancia', main: '#b8862e', second: '#5a3a1a', trim: '#f0d890', skin: '#a8724e', extras: ['faretra'], face: ['pittura', 'dolce'], hair: { hair: 'coda', color: '#2c1c14', iris: '#9a6424' } },
    lines: ['Oltre i prati la terra cambia: sabbia, ghiaccio, funghi alti come torri.', 'Ho visto tre Ombre nuove al sud. Più vecchie delle altre quattro.'],
  },
  cartografo: {
    id: 'cartografo',
    name: 'Fosco',
    title: 'Cartografo',
    look: { base: 'pip', hat: 'occhialoni', weapon: 'chiave', main: '#6b5a3a', second: '#3a3020', trim: '#d8c08a', skin: '#d0a888', extras: ['libro'], face: ['rughe'], hair: { hair: 'selvaggi', color: '#a59a8a', iris: '#5a8296' } },
    lines: ['Una mappa senza mostri è una mappa sbagliata.', 'Ho disegnato ogni sasso di queste terre. Quasi ogni sasso.', 'Le mie mappe strappate portano a scrigni sepolti. Porta una pala... anzi, la pala ce l’hai già.'],
    shop: 'cartografo',
  },
  maestra: {
    id: 'maestra',
    name: 'Maestra Ofelia',
    title: 'Custode del Grimorio',
    look: { base: 'selene', hat: 'cappello-mago', weapon: 'globo', main: '#3a2e5c', second: '#1e1830', trim: '#b98cff', skin: '#d8b89a', extras: ['rune', 'libro'] },
    lines: ['Il Grimorio insegna a chi ha già combattuto. I punti abilità si guadagnano, non si comprano.', 'Ogni tecnica è un patto con il proprio corpo.'],
    role: 'grimorio',
  },
  guardiano: {
    id: 'guardiano',
    name: 'Tancredi',
    title: 'Guardiano del Ponte',
    look: { base: 'tobia', hat: 'elmo-chiuso', weapon: 'lancia', main: '#3d4250', second: '#1c1e24', trim: '#9fb3c8', skin: '#c08a68', extras: ['spallacci'] },
    lines: ['Oltre il ponte comincia la palude. Lì non c’è nessuno da salvare.', 'Il guado è mio da vent’anni. Nessuno passa senza un saluto.'],
  },
  // ───── botteghe del villaggio ─────
  rocco: {
    id: 'rocco',
    name: 'Rocco',
    title: 'Mercante dell’emporio',
    look: { base: 'pip', hat: 'cilindro', weapon: 'chiave', main: '#7a3a2a', second: '#3a2018', trim: '#ffd166', skin: '#d0a888', face: ['baffi'], extras: ['tabarro'], hair: { hair: 'ricci', color: '#4a2a1a', iris: '#5a3a20' } },
    lines: ['Buste, pergamene, cianfrusaglie: se esiste, Rocco ce l’ha. Se non esiste, la ordina.', 'Il prezzo delle pergamene sale? Colpa della domanda, amico mio.'],
    shop: 'emporio',
  },
  ginevra: {
    id: 'ginevra',
    name: 'Ginevra',
    title: 'Sarta',
    look: { base: 'vesper', hat: 'chignon', weapon: 'pugnali', main: '#6a1a3a', second: '#2a1020', trim: '#e0779f', skin: '#e2c8b8', face: ['trucco'], extras: ['gonna'] },
    lines: ['Questi forbici hanno tagliato mantelli per tre re. Il quarto non pagava.', 'Il nero sfina, ma il rosso spaventa i mostri. Scegli tu.'],
    shop: 'sarto',
  },
  aurelio: {
    id: 'aurelio',
    name: 'Aurelio',
    title: 'Ritrattista della Galleria',
    look: { base: 'vesper', hat: 'piume', weapon: 'bastone-fiori', main: '#2f4a6b', second: '#1a2638', trim: '#7fd6ff', skin: '#e0c0a0', face: ['baffi'], extras: ['tabarro'] },
    lines: ['Ho dipinto ogni eroe della valle, in ogni veste. Anche quelli che non hai ancora incontrato.', 'Un buon ritratto dice chi sei. Un ottimo ritratto dice chi potresti diventare.'],
    shop: 'galleria',
  },
  // ───── la locanda ─────
  fabio: {
    id: 'fabio',
    name: 'Fabio',
    title: 'Oste della Locanda del Focolare',
    // capelli grigi corti, occhiali alzati sulla testa, barba corta brizzolata, felpa scura con la zip e il collo blu
    look: {
      base: 'kaito',
      hat: 'occhiali',
      weapon: 'nessuna',
      chest: 'felpa',
      main: '#3a3436',
      second: '#33353c',
      trim: '#3f7fd0',
      skin: '#c99878',
      specs: '#d8dde4',
      badge: '#d02a2a',
      face: ['barbetta', 'rughe'],
      hair: { hair: 'rasati', color: '#55504c', iris: '#5a3a1e' },
    },
    lines: [
      'Siediti dove vuoi, il camino scalda tutti allo stesso modo.',
      'Pippo! Scendi dalla trave, che spaventi i clienti!',
      'Qui si mangia bene, si beve meglio e si dorme come sassi. Parola di Fabio.',
      'Le freccette? Se fai più di cento punti, ti offro un sorriso. La birra la paghi.',
    ],
    shop: 'taverna',
  },
  antonella: {
    id: 'antonella',
    name: 'Antonella',
    title: 'Locandiera',
    // capelli lunghi scuri, occhiali rossi alzati sulla testa, felpa nera col cappuccio e i lacci bianchi, orecchini
    look: {
      base: 'vesper',
      hat: 'occhiali',
      weapon: 'nessuna',
      chest: 'felpa',
      main: '#141214',
      second: '#1e1a1c',
      trim: '#1a1618',
      skin: '#d0a07e',
      specs: '#c0202a',
      badge: '#e8e4dc',
      face: ['orecchini', 'dolce'],
      extras: ['lacci'],
      hair: { hair: 'lunghi', color: '#24180f', iris: '#4a2a14' },
    },
    lines: [
      'Le stanze sono sopra la cucina: lenzuola pulite tutte le mattine, garantito.',
      'Se sei stanco, una notte qui e ti rimetto in piedi tutta la squadra.',
      'Pippo fischia sempre la stessa canzone. L’ha imparata da Fabio, purtroppo.',
      'Mangia qualcosa, che sei sciupato. Gli eroi a stomaco vuoto non salvano nessuno.',
    ],
    role: 'locandiera',
  },
  // ───── municipio ─────
  sindaco: {
    id: 'sindaco',
    name: 'Podestà Ermenegildo',
    title: 'Sindaco di Pietranera',
    look: { base: 'bruno', hat: 'cilindro', weapon: 'scettro-ossa', main: '#3a2a5a', second: '#1e1630', trim: '#e8c860', skin: '#d8b090', extras: ['barba'], face: ['sorriso'], hair: { hair: 'corti', color: '#cfc8bb', iris: '#5a4a30' } },
    lines: ['Le grotte attorno al villaggio erano miniere. Poi ci si sono trasferiti i mostri, e le tasse sono crollate.', 'Firma qui, qui e qui. Poi vai a salvare il mondo, con calma.'],
  },
  archivista: {
    id: 'archivista',
    name: 'Clelia',
    title: 'Archivista del municipio',
    look: { base: 'nina', hat: 'cappuccio', weapon: 'bastone-fiori', main: '#2f4a6b', second: '#1a2a3e', trim: '#c8d8ff', skin: '#e0c0a0', extras: ['candele'], face: ['dolce'], hair: { hair: 'chignon', color: '#33263c', iris: '#6a7ab0' } },
    lines: ['Ogni mostro che sconfiggi finisce nell’albo degli eroi, lì in fondo. Io lo aggiorno, tu lo riempi.', 'Il tavolo delle mappe è di tutti: studialo prima di partire, non dopo.'],
  },
  // ───── gente del villaggio ─────
  bardo: {
    id: 'bardo',
    name: 'Lucio',
    title: 'Cantastorie',
    look: { base: 'kaito', hat: 'piume', weapon: 'bastone-vento', main: '#3a4a8a', second: '#1a2040', trim: '#ffd166', skin: '#d8b89a', extras: ['mantello'], face: ['sorriso'], hair: { hair: 'spinosi', color: '#6a4428', iris: '#3f7a86' } },
    lines: ['Sto scrivendo una ballata sulle tue imprese. Per ora fa rima con “disastro”.', 'Le Quattro Ombre meritano una canzone. Triste, però.'],
  },
  ortensia: {
    id: 'ortensia',
    name: 'Ortensia',
    title: 'Contadina',
    look: { base: 'nina', hat: 'velo', weapon: 'falce', main: '#5a6a2a', second: '#3a3018', trim: '#e0c880', skin: '#c99c7a', extras: ['gonna'], hair: { hair: 'chignon', color: '#8f8068', iris: '#5a7a4a' } },
    lines: ['I topi mi hanno mangiato le rape. Tutte. Anche quelle piccole.', 'Quando i prati erano tranquilli si poteva dormire con la finestra aperta.'],
  },
  tito: {
    id: 'tito',
    name: 'Tito',
    title: 'Ragazzino',
    look: { base: 'pip', hat: 'nessuno', weapon: 'chiave', main: '#4a6a8a', second: '#2a3a4a', trim: '#e8dcc0', skin: '#e0b898', face: ['sorriso'], hair: { hair: 'ricci', color: '#8a5a2c', iris: '#5a7a3a' } },
    lines: ['Da grande voglio essere come te! Ma con meno cicatrici.', 'Ho visto un ragno grosso come un carro! Va bene, come una carriola.'],
  },
  vedetta: {
    id: 'vedetta',
    name: 'Sandro',
    title: 'Vedetta',
    look: { base: 'lia', hat: 'elmo', weapon: 'lancia', main: '#5a6270', second: '#2a2e36', trim: '#c9a227', skin: '#c08a68', extras: ['mantello'], face: [], hair: { hair: 'corti', color: '#3a2a1e', iris: '#4a6a8a' } },
    lines: ['Dalla torretta si vede fino ai Picchi. E i Picchi vedono noi.', 'Se suono la campana, corri. Se non la suono, corri lo stesso.'],
  },
  // ───── mercanti erranti ─────
  ramingo: {
    id: 'ramingo',
    name: 'Silvano il Ramingo',
    title: 'Mercante errante',
    look: { base: 'grigio', hat: 'cappuccio', weapon: 'katana', main: '#2f4a2a', second: '#1a2a18', trim: '#9fffb0', skin: '#c99c7a', extras: ['mantello', 'faretra'] },
    lines: ['Ho venduto lame in dieci regni. Il trucco della corona l’ho imparato nell’undicesimo.', 'Il bosco sussurra. Io rispondo con l’acciaio.'],
    shop: 'ramingo',
  },
  melusina: {
    id: 'melusina',
    name: 'Melusina',
    title: 'Strega della palude',
    look: { base: 'selene', hat: 'cappello-mago', weapon: 'bastone-fiori', main: '#2a3a1a', second: '#1a2010', trim: '#7fd34e', skin: '#a8b890', face: ['rughe'], extras: ['fiale', 'candele'] },
    lines: ['Il fango ricorda tutto. Anche il tuo nome, ora.', 'Le rane mi portano le notizie. Sono lente, ma precise.'],
    shop: 'melusina',
  },
  collezionista: {
    id: 'collezionista',
    name: 'Il Collezionista',
    title: 'Mercante di anime',
    look: { base: 'corvo', hat: 'cilindro', weapon: 'scettro-ossa', main: '#2a1a3a', second: '#120a18', trim: '#b98cff', skin: '#c8c0d0', extras: ['catene', 'teschi'] },
    lines: ['Ogni anima ha un prezzo. La tua, per ora, non è in vendita.', 'I re sepolti qui pagavano bene. Peccato che siano tornati a reclamare il resto.'],
    shop: 'collezionista',
  },
  pescivendolo: {
    id: 'pescivendolo',
    name: 'Nerino',
    title: 'Pescivendolo',
    look: { base: 'bruno', hat: 'bandana', weapon: 'lancia', main: '#2e5a6a', second: '#1c3440', trim: '#e8d8a0', skin: '#c08a64', extras: ['barba'], face: ['rughe'], hair: { hair: 'corti', color: '#8d8a84', iris: '#3a6a80' } },
    lines: ['Più è grosso, più lo pago. Un luccio da venti chili mi fa ballare per una settimana.', 'Il catalogo lo tengo io: ogni pesce che mi porti, lo segno col suo peso record.', 'La carpa dorata? L’ho vista una volta sola. Mi è scappata. Ci penso ancora.'],
    role: 'pescheria',
  },
  // ───── il villaggio grande: mercato, arena e Serraglio ─────
  ambulante: {
    id: 'ambulante',
    name: 'Gaspare',
    title: 'Venditore ambulante',
    look: { base: 'pip', hat: 'cilindro', weapon: 'nessuna', main: '#8a3a1a', second: '#3a2010', trim: '#ffb35c', skin: '#c89a74', face: ['baffi'], extras: ['borsa'] },
    lines: ['Ogni stagione cambio strada e cambio merce. Torna quando cambia il vento.', 'Questo? Viene da molto lontano. Più lontano di così non si può.'],
    shop: 'ambulante',
  },
  mercante: {
    id: 'mercante',
    name: 'Lucrezia',
    title: 'Mercante del mercatino',
    look: { base: 'nina', hat: 'chignon', weapon: 'nessuna', main: '#2e6a5a', second: '#1a3a30', trim: '#e8d8a0', skin: '#d8b89a', chest: 'grembiule' },
    lines: ['Al mercatino tutto costa un quarto in meno. Domani, chissà.', 'Le offerte del giorno finiscono al tramonto. O quando finiscono.'],
    shop: 'mercatino',
  },
  cuoca: {
    id: 'cuoca',
    name: 'Adelina',
    title: 'Cuoca e dispensiera',
    look: { base: 'nina', hat: 'cuoco', weapon: 'padella', main: '#e8e0d0', second: '#8a3a2a', trim: '#c9a227', skin: '#d8a888', chest: 'grembiule', face: ['sorriso'], hair: { hair: 'chignon', color: '#8a4a24', iris: '#4a6a3a' } },
    lines: ['Un buon piatto comincia da un buon pesce. Il resto è pazienza.', 'Ai fornelli di casa tua ci vuole roba fresca: da me la trovi sempre.'],
    shop: 'dispensa',
  },
  arena: {
    id: 'arena',
    name: 'Ettore',
    title: 'Maestro d’arena',
    look: { base: 'bruno', hat: 'elmo', weapon: 'spada-scudo', main: '#6a1a1a', second: '#2a1414', trim: '#ffd166', skin: '#b07d5c', face: ['cicatrice'], extras: ['spallacci', 'mantello'] },
    lines: ['Nell’arena si combatte per la folla, non per la pelle. Quasi sempre.', 'Vinci un duello e ti pago il triplo. Perdilo e ti offro da bere.'],
    shop: 'arena',
  },
  falegname: {
    id: 'falegname',
    name: 'Mastro Tullio',
    title: 'Falegname di Pietranera',
    look: { base: 'bruno', hat: 'cappuccio', weapon: 'martello', main: '#6a4428', second: '#3e2616', trim: '#d8b878', skin: '#c89a74', extras: ['barba'], face: ['sorriso'], hair: { hair: 'corti', color: '#a8703a', iris: '#5a6a3a' } },
    lines: ['Un tavolo ben fatto dura più di un regno. Ne ho visti cadere tre.', 'Porta a casa un trofeo di quei mostri: te lo monto su uno scudo di quercia.'],
    role: 'falegname',
  },
  cecilia: {
    id: 'cecilia',
    name: 'Cecilia',
    title: 'Viandante dei monti',
    // parka blu notte col cappuccio di pelliccia abbassato sulle spalle, ricci castano scuro raccolti in una coda con due ciuffi davanti, dolcevita nero,
    // jeans chiari, borsa a tracolla con le borchie, orecchini a cerchio e un gran sorriso
    look: {
      base: 'lia',
      hat: 'parka',
      weapon: 'nessuna',
      chest: 'piumino',
      main: '#1c1f2b',
      second: '#7d8a86',
      trim: '#c9a46e',
      skin: '#eabf9f',
      face: ['sorriso', 'dolce', 'orecchini'],
      extras: ['borsa'],
      hair: { hair: 'boccoli', color: '#221713', iris: '#4c2a14' },
    },
    lines: [
      'Che sole oggi! Lassù sui monti c’è già la neve, ma qui si sta da re.',
      'Appoggiati al muretto con me: da qui si vedono le nuvole scivolare giù dai picchi.',
      'Il freddo non mi spaventa: con questo cappuccio di pelliccia potrei dormire nella neve.',
      'Ogni paese di montagna ha una strada che sale e un muretto per guardare. Questo è il mio preferito.',
    ],
  },
  cinerino: {
    id: 'cinerino',
    name: 'Cinerino',
    title: 'Fabbro dei picchi',
    look: { base: 'bruno', hat: 'occhialoni', weapon: 'martello', main: '#3a1e18', second: '#1c1517', trim: '#ff7a1a', skin: '#a8734f', extras: ['barba', 'spallacci'], face: ['cicatrice'], hair: { hair: 'corti', color: '#1e1715', iris: '#c8641e' } },
    lines: ['Il fuoco della montagna non si spegne. Io l’ho solo chiuso in una brocca.', 'Gualtiero? Bravo ragazzo. Gli ho insegnato io a non bruciarsi. Quasi.'],
    shop: 'cinerino',
  },
  // --- mare e isole ---
  nerina: {
    id: 'nerina',
    name: 'Nerina',
    title: 'Barcaiola',
    look: { base: 'nina', hat: 'nessuno', weapon: 'nessuna', main: '#2f6a72', second: '#e8dcc0', trim: '#c8483a', skin: '#b8825e', face: ['sorriso'], hair: { hair: 'coda', color: '#5a3a2a', iris: '#3a6a5a' } },
    lines: ['Il mare non si comanda: gli si chiede permesso.'],
  },
  // --- cavalcature ---
  stalliere: {
    id: 'stalliere',
    name: 'Ulderico',
    title: 'Stalliere',
    look: { base: 'bruno', hat: 'nessuno', weapon: 'nessuna', main: '#5a6b34', second: '#4a3322', trim: '#d8b04a', skin: '#c08a68', face: ['rughe', 'sorriso'], extras: ['barba'], hair: { hair: 'corti', color: '#b8a48a', iris: '#4a3420' } },
    lines: [
      'Un cavallo sente se hai fretta, un lupo se hai paura. Un cinghiale non sente niente: è quello il bello.',
      'Fischia e arriva. In sella non ti stanchi mai, ma se ti colpiscono forte finisci col sedere per terra.',
      'Dentro le case niente zoccoli, per carità: Antonella ha appena lavato i pavimenti.',
      'Il cervo? Quello non è mio. Viene lui, di notte, e guarda chi ha battuto i mostri più grossi.',
    ],
  },
  // --- talenti e compagni ---
  serraglista: {
    id: 'serraglista',
    name: 'Ottavia la Serraglista',
    title: 'Mercante di animali',
    look: { base: 'mira', hat: 'pelle-lupo', weapon: 'nessuna', main: '#6a4a2a', second: '#2e2418', trim: '#e8b04a', skin: '#c8956e', face: ['sorriso', 'dolce'], extras: ['pelliccia', 'borsa'], hair: { hair: 'coda', color: '#7a3a1a', iris: '#3a5a2a' } },
    lines: [
      'Un compagno a quattro zampe vale più di tre spade. E non si arrugginisce.',
      'Il corvo ruba, il gatto graffia, il lupo morde. Il cinghialetto… beh, il cinghialetto ci prova.',
      'Accarezzalo ogni tanto: un animale contento combatte il doppio.',
    ],
    shop: 'serraglio',
  },
  // --- avamposti alleati ---
  ...GENTE,
};

/** prezzo di una notte alla locanda: tutta la squadra torna in piena salute e piena di forze */
export const ROOM_PRICE = 25;

// ───────────────────────── missioni ─────────────────────────

export type Objective =
  | { kind: 'uccidi'; enemies: string[]; region?: RegionId; count: number; label: string }
  | { kind: 'raccogli'; item: string; count: number; label: string }
  | { kind: 'parla'; npc: string; label: string }
  | { kind: 'esplora'; places: string[]; label: string }
  | { kind: 'boss'; enemy: string; label: string };

export interface Reward {
  xp: number;
  coins: number;
  points: number;
  pack?: PackId;
  potions?: number;
}

export interface QuestDef {
  id: string;
  title: string;
  giver: string;
  main?: boolean;
  requires: string[];
  /** livello della compagnia consigliato (solo indicazione) */
  level: number;
  objective: Objective;
  reward: Reward;
  offer: string;
  progress: string;
  done: string;
  /** commissione che si ripete: tornata disponibile dopo una pausa */
  repeat?: boolean;
  /** condizione in più per offrirla (eroe posseduto, finale raggiunto…): missioni della storia */
  gate?: (p: QuestProfile) => boolean;
}

export const ITEM_NAMES: Record<string, string> = {
  'fiore-lunare': 'Fiore lunare',
  'osso-antico': 'Osso antico',
  'pietra-brace': 'Pietra di brace',
  'cristallo-brina': 'Cristallo di brina',
  'spora-lucente': 'Spora lucente',
};

export const QUESTS: QuestDef[] = [
  // ───── storia principale: le Quattro Ombre ─────
  {
    id: 'granaio',
    title: 'Ratti nel granaio',
    giver: 'berta',
    main: true,
    requires: [],
    level: 1,
    objective: { kind: 'uccidi', enemies: ['topo'], region: 'prati', count: 6, label: 'Topi nei Prati del Vespro' },
    reward: { xp: 140, coins: 40, points: 1 },
    offer: 'Sei arrivato al momento giusto. I topi si sono presi il granaio e i prati qui attorno. Scacciane qualcuno e vediamo di che pasta sei fatto.',
    progress: 'Ancora topi nei prati, li sento squittire fin da qui.',
    done: 'Bene! Le Quattro Ombre si sono risvegliate e ogni bestia della zona impazzisce. Ho bisogno di qualcuno come te.',
  },
  {
    id: 'quercia',
    title: 'Il silenzio del bosco',
    giver: 'berta',
    main: true,
    requires: ['granaio'],
    level: 2,
    objective: { kind: 'esplora', places: ['quercia-cava'], label: 'Raggiungi la Quercia Cava nel Bosco dei Sussurri' },
    reward: { xp: 180, coins: 50, points: 1 },
    offer: 'Nel Bosco dei Sussurri c’è una quercia cava dove i cacciatori lasciavano le offerte. Da settimane non torna nessuno. Va’ a vedere.',
    progress: 'La Quercia Cava è a ovest, segui il sentiero oltre il recinto.',
    done: 'Ossa rosicchiate e una corona di paglia? Allora è vero: il Re dei Ratti è tornato.',
  },
  {
    id: 're-ratti',
    title: 'Il Re dei Ratti',
    giver: 'berta',
    main: true,
    requires: ['quercia'],
    level: 3,
    objective: { kind: 'boss', enemy: 'boss-ratto', label: 'Sconfiggi il Re dei Ratti nella sua tana a ovest' },
    reward: { xp: 450, coins: 120, points: 2, pack: 'argento' },
    offer: 'Il Re dei Ratti ha la tana in fondo al bosco. È la prima delle Quattro Ombre. Abbattilo e il bosco tornerà a respirare.',
    progress: 'La tana è in fondo al bosco, dove finisce il sentiero dell’ovest.',
    done: 'Ce l’hai fatta! Tieni, è quello che resta del tesoro del villaggio. Ma le Ombre sono quattro.',
  },
  {
    id: 'regina',
    title: 'La Regina delle Volte',
    giver: 'berta',
    main: true,
    requires: ['re-ratti'],
    level: 5,
    objective: { kind: 'boss', enemy: 'boss-ragno', label: 'Sconfiggi la Regina delle Volte nella Palude Grigia' },
    reward: { xp: 700, coins: 180, points: 2, pack: 'argento' },
    offer: 'La seconda Ombra tesse le sue tele nella Palude Grigia, oltre il ponte a est. Tancredi, il guardiano, conosce la strada.',
    progress: 'La palude è a est, oltre il Ponte del Guado. La Regina sta nell’angolo più profondo.',
    done: 'La palude è libera. Restano due Ombre, e sono le peggiori.',
  },
  {
    id: 'cavaliere',
    title: 'Il Cavaliere d’Ossa',
    giver: 'berta',
    main: true,
    requires: ['regina'],
    level: 7,
    objective: { kind: 'boss', enemy: 'boss-cavaliere', label: 'Sconfiggi il Cavaliere d’Ossa nel Cimitero dei Re' },
    reward: { xp: 1000, coins: 240, points: 2, pack: 'argento' },
    offer: 'Il Cavaliere d’Ossa era il re di queste terre, mille anni fa. Ora comanda i morti del cimitero a nord-ovest.',
    progress: 'Il cimitero è a nord-ovest. Il Cavaliere aspetta sul lastricato in fondo.',
    done: 'Un re che non voleva restare sepolto. Ne resta solo una: il Cuore di Lava.',
  },
  {
    id: 'cuore',
    title: 'Il Cuore di Lava',
    giver: 'berta',
    main: true,
    requires: ['cavaliere'],
    level: 9,
    objective: { kind: 'boss', enemy: 'boss-golem', label: 'Sconfiggi il Cuore di Lava sui Picchi di Cenere' },
    reward: { xp: 1500, coins: 400, points: 3, pack: 'oro' },
    offer: 'L’ultima Ombra è un cuore di roccia fusa sui Picchi di Cenere, a nord-est. Se cade, cadono tutte.',
    progress: 'I Picchi di Cenere sono a nord-est, dopo il ponte sul fiume.',
    done: 'Le Quattro Ombre sono cadute. Pietranera ti deve tutto. Le canzoni parleranno della tua squadra.',
  },
  // ───── le terre del sud: le Tre Ombre antiche ─────
  {
    id: 'sabbie',
    title: 'L’Imperatore delle Sabbie',
    giver: 'esploratrice',
    main: true,
    requires: ['cuore'],
    level: 10,
    objective: { kind: 'boss', enemy: 'boss-scorpione', label: 'Sconfiggi l’Imperatore delle Sabbie al centro delle Dune di Sale' },
    reward: { xp: 2000, coins: 500, points: 3, pack: 'oro' },
    offer: 'Le Quattro Ombre erano solo le figlie. Al sud dormono le madri. La prima è uno scorpione grande come una casa, sepolto sotto le Dune di Sale.',
    progress: 'Le Dune di Sale sono a sud del villaggio. L’Imperatore aspetta in mezzo alle rocce, dove la sabbia trema.',
    done: 'Il suo pungiglione era lungo quanto la mia lancia. Ne mancano due, e fa sempre più freddo.',
  },
  {
    id: 'brina',
    title: 'Il Wyrm di Brina',
    giver: 'esploratrice',
    main: true,
    requires: ['sabbie'],
    level: 11,
    objective: { kind: 'boss', enemy: 'boss-wyrm', label: 'Sconfiggi il Wyrm di Brina nei Ghiacci di Brinamorta' },
    reward: { xp: 2400, coins: 600, points: 3, pack: 'oro' },
    offer: 'A sud-ovest c’è un drago di ghiaccio che dorme sotto la neve dei Ghiacci di Brinamorta. Il suo respiro congela il sangue. Copriti bene.',
    progress: 'I Ghiacci sono a sud-ovest. Il Wyrm sta sulla lastra di ghiaccio in fondo, oltre il lago gelato.',
    done: 'Un drago! Un drago vero! Ne resta una sola, ed è la più antica di tutte.',
  },
  {
    id: 'madre',
    title: 'La Madre delle Spore',
    giver: 'esploratrice',
    main: true,
    requires: ['brina'],
    level: 13,
    objective: { kind: 'boss', enemy: 'boss-spore', label: 'Sconfiggi la Madre delle Spore nella Selva delle Spore' },
    reward: { xp: 3200, coins: 900, points: 4, pack: 'oro' },
    offer: 'L’ultima è a sud-est, nella Selva delle Spore. È lei che ha seminato tutte le Ombre. Se cade, la terra smette di avere incubi.',
    progress: 'La Selva è a sud-est, oltre il Fungo Antico. La Madre sta nel cuore del bosco, dove il muschio brilla.',
    done: 'È finita. Sette Ombre, tutte cadute. Scriverò il tuo nome su ogni mappa che disegnerò.',
  },
  // ───── missioni secondarie ─────
  {
    id: 'erbe',
    title: 'Fiori di luna',
    giver: 'mirta',
    requires: ['granaio'],
    level: 4,
    objective: { kind: 'raccogli', item: 'fiore-lunare', count: 5, label: 'Fiori lunari nella Palude Grigia' },
    reward: { xp: 320, coins: 80, points: 1, potions: 2 },
    offer: 'Mi servono i fiori lunari: crescono solo nella Palude Grigia, brillano di azzurro. Cinque mi bastano.',
    progress: 'I fiori lunari brillano d’azzurro tra le canne della palude.',
    done: 'Perfetti. Eccoti due pozioni fresche, e qualcosa per il disturbo.',
  },
  {
    id: 'ossa',
    title: 'I morti non dormono',
    giver: 'becchino',
    requires: ['re-ratti'],
    level: 6,
    objective: { kind: 'uccidi', enemies: ['scheletro', 'arciere'], region: 'cimitero', count: 10, label: 'Scheletri nel Cimitero dei Re' },
    reward: { xp: 500, coins: 120, points: 1 },
    offer: 'Gli scheletri escono dalle tombe e girano per il cimitero. Rimettine a dormire una decina, ti pago bene.',
    progress: 'Il cimitero è a nord-ovest. Fai attenzione agli arcieri.',
    done: 'Silenzio, finalmente. Torna quando vuoi: c’è sempre qualcuno da riseppellire.',
  },
  {
    id: 'reliquie',
    title: 'Ossa antiche',
    giver: 'becchino',
    requires: ['ossa'],
    level: 7,
    objective: { kind: 'raccogli', item: 'osso-antico', count: 5, label: 'Ossa antiche nel Cimitero dei Re' },
    reward: { xp: 560, coins: 140, points: 1, pack: 'bronzo' },
    offer: 'Tra le lapidi ci sono le ossa dei vecchi re, sparpagliate dagli scheletri. Riportamene cinque e le ricomporrò.',
    progress: 'Le ossa antiche hanno un bagliore dorato. Cercale tra le lapidi.',
    done: 'Ora possono riposare. Prendi questa busta: l’ho trovata in una cripta, non chiedermi quale.',
  },
  {
    id: 'ali',
    title: 'Ali nella notte',
    giver: 'cacciatrice',
    requires: ['granaio'],
    level: 3,
    objective: { kind: 'uccidi', enemies: ['pipistrello'], count: 8, label: 'Pipistrelli (Bosco e Picchi)' },
    reward: { xp: 260, coins: 70, points: 1 },
    offer: 'I pipistrelli del bosco attaccano le pecore. Abbattine otto e ti insegno un paio di trucchi.',
    progress: 'I pipistrelli volano a zig-zag: aspetta che si avvicinino, poi colpisci.',
    done: 'Bel lavoro. Hai la mano ferma, per essere uno che combatte con… quello.',
  },
  {
    id: 'ragni',
    title: 'Tele nel bosco',
    giver: 'cacciatrice',
    requires: ['ali'],
    level: 4,
    objective: { kind: 'uccidi', enemies: ['ragno'], count: 8, label: 'Ragni (Bosco e Palude)' },
    reward: { xp: 380, coins: 90, points: 1 },
    offer: 'I ragni hanno coperto di tele mezzo bosco. Non riesco più a seguire una traccia. Pensaci tu.',
    progress: 'I ragni sono veloci ma fragili. Colpisci per primo.',
    done: 'Il bosco si vede di nuovo. Grazie.',
  },
  {
    id: 'lettera',
    title: 'Una lettera per il ponte',
    giver: 'capitano',
    requires: ['granaio'],
    level: 2,
    objective: { kind: 'parla', npc: 'guardiano', label: 'Porta la lettera a Tancredi, al Ponte del Guado' },
    reward: { xp: 160, coins: 40, points: 1 },
    offer: 'Porta questa lettera a Tancredi, il guardiano del Ponte del Guado, a est. Sono ordini: niente deve passare dalla palude.',
    progress: 'Il Ponte del Guado è appena fuori dalla porta est.',
    done: 'Tancredi ha risposto? Bene. Uno in meno di cui preoccuparmi.',
  },
  {
    id: 'orchi',
    title: 'La guerra degli orchi',
    giver: 'capitano',
    requires: ['cavaliere'],
    level: 8,
    objective: { kind: 'uccidi', enemies: ['orco'], region: 'cenere', count: 6, label: 'Orchi sui Picchi di Cenere' },
    reward: { xp: 900, coins: 220, points: 2 },
    offer: 'Gli orchi dei Picchi stanno scendendo verso valle. Abbattine sei prima che arrivino al ponte nord.',
    progress: 'Gli orchi caricano: quando vedi il cerchio rosso, spostati di lato.',
    done: 'Sei orchi! Al villaggio ne parleranno per anni.',
  },
  {
    id: 'melme',
    title: 'Melma ovunque',
    giver: 'mirta',
    requires: ['erbe'],
    level: 5,
    objective: { kind: 'uccidi', enemies: ['melma'], count: 10, label: 'Melme (Prati e Palude)' },
    reward: { xp: 420, coins: 100, points: 1 },
    offer: 'Le melme rovinano le mie erbe. Dieci in meno e il mio orto torna a vivere.',
    progress: 'Le melme sono lente. Non lasciarti circondare.',
    done: 'L’orto ringrazia. E anche io.',
  },
  {
    id: 'brace',
    title: 'Pietre di brace',
    giver: 'fabbro',
    requires: ['regina'],
    level: 8,
    objective: { kind: 'raccogli', item: 'pietra-brace', count: 4, label: 'Pietre di brace sui Picchi di Cenere' },
    reward: { xp: 760, coins: 200, points: 2 },
    offer: 'Per forgiare come si deve mi servono le pietre di brace dei Picchi. Brillano di arancione, non puoi sbagliarti.',
    progress: 'Le pietre di brace sono calde: le vedrai fumare tra le rocce.',
    done: 'Che fuoco! Ora posso lavorare. Tieni, te lo sei guadagnato.',
  },
  {
    id: 'mappa',
    title: 'Ai confini della mappa',
    giver: 'cartografo',
    requires: ['quercia'],
    level: 4,
    objective: { kind: 'esplora', places: ['torre', 'lago-nero', 'cratere'], label: 'Visita la Torre in rovina, il Lago Nero e il Cratere fumante' },
    reward: { xp: 600, coins: 150, points: 2 },
    offer: 'Mi mancano tre posti sulla mappa: la Torre in rovina nel cimitero, il Lago Nero nella palude e il Cratere fumante sui Picchi. Vai a vederli per me.',
    progress: 'Non serve combattere: basta arrivarci. Ma i mostri non lo sanno.',
    done: 'Tre segni in più sulla mia mappa. Sei un esploratore nato.',
  },
  {
    id: 'cristalli',
    title: 'Cristalli di brina',
    giver: 'fabbro',
    requires: ['sabbie'],
    level: 11,
    objective: { kind: 'raccogli', item: 'cristallo-brina', count: 5, label: 'Cristalli di brina nei Ghiacci di Brinamorta' },
    reward: { xp: 1300, coins: 320, points: 2 },
    offer: 'Una lama temprata nella brina non si spezza mai. Mi servono cinque cristalli dei Ghiacci, quelli che brillano d’azzurro.',
    progress: 'I cristalli spuntano dalla neve nei Ghiacci. Attento agli yeti, non amano chi ruba.',
    done: 'Freddi come la morte. Perfetti. Questi valgono una fortuna.',
  },
  {
    id: 'spore',
    title: 'Spore lucenti',
    giver: 'mirta',
    requires: ['brina'],
    level: 12,
    objective: { kind: 'raccogli', item: 'spora-lucente', count: 5, label: 'Spore lucenti nella Selva delle Spore' },
    reward: { xp: 1500, coins: 360, points: 2, potions: 3 },
    offer: 'Nella Selva al sud crescono spore che brillano di verde. Con quelle faccio pozioni che resuscitano un mulo. Me ne porti cinque?',
    progress: 'Le spore lucenti brillano verdi sul muschio. Non respirarle troppo.',
    done: 'Guarda come brillano! Tieni queste pozioni, sono le prime che ci faccio.',
  },
  {
    id: 'scorpioni',
    title: 'Code velenose',
    giver: 'cacciatrice',
    requires: ['cuore'],
    level: 10,
    objective: { kind: 'uccidi', enemies: ['scorpione'], region: 'dune', count: 12, label: 'Scorpioni nelle Dune di Sale' },
    reward: { xp: 1100, coins: 280, points: 2 },
    offer: 'Le carovane del sud non passano più: gli scorpioni le assaltano. Dodici code e la strada torna libera.',
    progress: 'Gli scorpioni si nascondono tra le rocce delle dune. Occhio alla coda.',
    done: 'Dodici code! Le appenderò sopra il camino.',
  },
  {
    id: 'yeti',
    title: 'Caccia allo yeti',
    giver: 'capitano',
    requires: ['sabbie'],
    level: 11,
    objective: { kind: 'uccidi', enemies: ['yeti'], region: 'gelo', count: 6, label: 'Yeti nei Ghiacci di Brinamorta' },
    reward: { xp: 1400, coins: 340, points: 2 },
    offer: 'Gli yeti scendono dai ghiacci e spaventano le pattuglie. Sei bestioni in meno e le mie guardie tornano a dormire.',
    progress: 'Gli yeti caricano a testa bassa. Spostati di lato e colpisci.',
    done: 'Sei yeti! Le guardie parleranno di te per un anno.',
  },
  {
    id: 'sud',
    title: 'Le meraviglie del sud',
    giver: 'cartografo',
    requires: ['cuore'],
    level: 10,
    objective: { kind: 'esplora', places: ['oasi', 'lago-gelato', 'fungo-antico'], label: 'Visita l’Oasi di Sale, il Lago Ghiacciato e il Fungo Antico' },
    reward: { xp: 1600, coins: 400, points: 2 },
    offer: 'Le terre del sud sono ancora bianche sulla mia mappa. Un’oasi tra le dune, un lago di ghiaccio, un fungo più vecchio del villaggio. Portami i dettagli.',
    progress: 'Basta arrivarci. Selvaggia, all’oasi, conosce la strada.',
    done: 'Tre meraviglie in più! La mia mappa ora arriva fino al mare… quasi.',
  },
  // ───── il municipio: le grotte attorno a Pietranera ─────
  {
    id: 'goblin-miniere',
    title: 'Goblin nelle miniere',
    giver: 'archivista',
    requires: ['granaio'],
    level: 3,
    objective: { kind: 'uccidi', enemies: ['goblin'], count: 8, label: 'Goblin minatori nelle grotte' },
    reward: { xp: 320, coins: 110, points: 1 },
    offer: 'I registri dicono che le vecchie miniere sono piene di goblin. Ne servono otto in meno, per poter scrivere “bonificate”.',
    progress: 'I goblin stanno nell’Antro del Troll, nel bosco a ovest. Seguono la luce delle candele.',
    done: 'Otto goblin. Lo scrivo in bella calligrafia: “bonificate, più o meno”.',
  },
  {
    id: 'antro-troll',
    title: 'Il Re Troll',
    giver: 'sindaco',
    requires: ['re-ratti'],
    level: 4,
    objective: { kind: 'boss', enemy: 'boss-troll', label: 'Sconfiggi Re Grumolo in fondo all’Antro del Troll' },
    reward: { xp: 650, coins: 220, points: 2, pack: 'argento' },
    offer: 'Nell’Antro del Troll, nel Bosco dei Sussurri, un troll si è proclamato re e chiede un pedaggio in pecore. Pietranera non paga pedaggi. Scendi giù e fagli cambiare idea.',
    progress: 'L’antro è nel bosco: entra dalla bocca della grotta e scendi fino alla sala più profonda.',
    done: 'Re Grumolo abdica! Il municipio ti è riconoscente, e anche le pecore.',
  },
  {
    id: 'cristalli-viventi',
    title: 'Cristalli che camminano',
    giver: 'archivista',
    requires: ['antro-troll'],
    level: 8,
    objective: { kind: 'uccidi', enemies: ['cristallino'], count: 6, label: 'Cristalli viventi nella Miniera dei Cristalli' },
    reward: { xp: 700, coins: 260, points: 1 },
    offer: 'Dalla Miniera dei Cristalli, sui Picchi di Cenere, arrivano voci di sassi che camminano e sparano schegge. Portami la prova: sei frantumi.',
    progress: 'La miniera è sui Picchi di Cenere, a nord-est. Attento alle schegge.',
    done: 'Sei frantumi che brillano ancora. Li metto sotto vetro, li etichetto e non li tocco mai più.',
  },
  {
    id: 'miniera-cristalli',
    title: 'Il Colosso di Cristallo',
    giver: 'sindaco',
    requires: ['antro-troll', 'cavaliere'],
    level: 9,
    objective: { kind: 'boss', enemy: 'boss-cristallo', label: 'Sconfiggi il Colosso di Cristallo nella Miniera dei Cristalli' },
    reward: { xp: 1200, coins: 380, points: 2, pack: 'oro' },
    offer: 'In fondo alla Miniera dei Cristalli qualcosa è cresciuto fino a diventare un colosso. Finché resta lì, nessun minatore torna al lavoro.',
    progress: 'La Miniera dei Cristalli è sui Picchi di Cenere. Il Colosso aspetta nella sala in fondo.',
    done: 'Il Colosso è in frantumi e la miniera riapre. Ho già firmato tre permessi di scavo.',
  },
  {
    id: 'tana-verme',
    title: 'Il Grande Verme',
    giver: 'sindaco',
    requires: ['miniera-cristalli', 'sabbie'],
    level: 11,
    objective: { kind: 'boss', enemy: 'boss-verme', label: 'Sconfiggi il Grande Verme nella sua tana sotto le Dune di Sale' },
    reward: { xp: 1700, coins: 520, points: 3, pack: 'oro' },
    offer: 'Le carovane del sud spariscono nella sabbia, carri e cammelli compresi. L’esploratrice dice che sotto le dune c’è una tana, e nella tana un verme grande come un fiume.',
    progress: 'La Tana del Grande Verme è nelle Dune di Sale. Quando la sabbia trema, spostati.',
    done: 'Il Grande Verme non mangerà più carovane. Il sud è aperto, e il municipio ha un eroe ufficiale.',
  },
  {
    id: 'crematorio-ares',
    title: 'Ares, il Gatto di Brace',
    giver: 'sindaco',
    requires: ['cavaliere', 'miniera-cristalli'],
    level: 10,
    objective: { kind: 'boss', enemy: 'boss-ares', label: 'Sconfiggi Ares nel Crematorio sotto il Cimitero dei Re' },
    reward: { xp: 1500, coins: 460, points: 2, pack: 'oro' },
    offer: 'Sotto il Cimitero dei Re c’è un vecchio crematorio. Ci dorme un gatto arancione grande come una casa, con il pelo che brucia: si chiama Ares. Ogni volta che sbadiglia, le lapidi si sciolgono.',
    progress: 'Il Crematorio di Ares è nel Cimitero dei Re. Quando si acquatta, sta per balzare: spostati.',
    done: 'Ares è sconfitto e fa le fusa tra la cenere. Il cimitero torna fresco, e qualcuno giura di averlo sentito miagolare.',
  },
];

// la storia nuova (capitolo finale, missioni personali, eroi leggendari, dopo la guerra): src/game/storyquests.ts
QUESTS.push(...STORY_QUESTS);

// ───── commissioni di Cecilia: sempre qualcosa da fare, ma non una dopo l'altra ─────

/** pausa fra una commissione e la successiva (millisecondi di tempo vero) */
export const ERRAND_PAUSE = 6 * 60 * 1000;

const errand = (id: string, level: number, title: string, objective: Objective, xp: number, coins: number, offer: string, progress: string, done: string, potions?: number): QuestDef => ({
  id: `cecilia-${id}`,
  title,
  giver: 'cecilia',
  requires: [],
  level,
  objective,
  reward: { xp, coins, points: 0, potions },
  offer,
  progress,
  done,
  repeat: true,
});

/** Cecilia le propone a giro, scegliendo fra quelle adatte alla fama della compagnia. */
export const ERRANDS: QuestDef[] = [
  errand('topi', 1, 'Il muretto dei topi', { kind: 'uccidi', enemies: ['topo'], region: 'prati', count: 5, label: 'Topi nei Prati del Vespro' }, 70, 30,
    'Ehi, tu! Mi daresti una mano? I topi rosicchiano il muretto dove mi siedo a guardare i monti. Cinque in meno e torno a sorridere tranquilla.',
    'Sento ancora squittire là sotto… dai, che ce la fai!',
    'Grazie mille! Il mio muretto è salvo. Tieni, te lo sei proprio meritato.'),
  errand('lupi', 2, 'Ululati sul sentiero', { kind: 'uccidi', enemies: ['lupo'], count: 4, label: 'Lupi grigi (Prati e Bosco)' }, 110, 45,
    'Stanotte i lupi ululavano così forte che non ho chiuso occhio. Ne scacci un po’? Io intanto ti preparo qualcosa di caldo.',
    'Ancora ululati… ma meno di ieri, giuro!',
    'Stanotte dormo come un sasso, finalmente. Grazie, sei un tesoro!', 1),
  errand('cinghiali', 2, 'Cinghiali nell’orto', { kind: 'uccidi', enemies: ['cinghiale'], count: 4, label: 'Cinghiali (Prati e Bosco)' }, 120, 50,
    'I cinghiali hanno scavato tutto l’orto di Ortensia. Lei è troppo orgogliosa per chiedertelo… quindi te lo chiedo io!',
    'Ortensia continua a brontolare: qualche cinghiale c’è ancora.',
    'Ortensia mi ha detto “grazie” due volte. Due! È un record, credimi.'),
  errand('quercia', 3, 'Una passeggiata fino alla Quercia', { kind: 'esplora', places: ['quercia-cava'], label: 'Raggiungi la Quercia Cava' }, 130, 40,
    'Mi racconti com’è la Quercia Cava? Dicono che d’inverno sembri coperta di zucchero. Vai a vederla per me?',
    'La Quercia è nel Bosco dei Sussurri. Vai, e guarda bene i rami!',
    'Coperta di brina, eh? Lo sapevo! Un giorno ci vengo anch’io, promesso.'),
  errand('ragni', 4, 'Ragnatele sui balconi', { kind: 'uccidi', enemies: ['ragno'], count: 6, label: 'Ragni (Bosco e Palude)' }, 190, 70,
    'Ho trovato una ragnatela grande come un lenzuolo sul balcone! Se ne togli un po’ dal bosco, forse smettono di venire fin qui.',
    'Stamattina un altro ragno sulla ringhiera. Brr!',
    'Niente più ragnatele! Il balcone è di nuovo mio. Grazie davvero!', 1),
  errand('melme', 4, 'Scarpe infangate', { kind: 'uccidi', enemies: ['melma'], count: 8, label: 'Melme (Prati e Palude)' }, 200, 75,
    'Le melme lasciano scie appiccicose dappertutto, e io ci ho appena rovinato gli stivali. Me ne togli otto di torno?',
    'Ancora scie verdi sul sentiero… che schifo!',
    'Sentiero pulito, stivali salvi! Sei il mio eroe preferito, non dirlo agli altri.'),
  errand('lago', 5, 'Il Lago Nero', { kind: 'esplora', places: ['lago-nero'], label: 'Raggiungi il Lago Nero' }, 220, 70,
    'Mia nonna diceva che nel Lago Nero si specchiano le stelle anche di giorno. Ci vai a vedere se è vero?',
    'Il Lago Nero è oltre la palude. Stai attento all’acqua!',
    'Le stelle di giorno… allora la nonna aveva ragione! Grazie per avermelo detto.'),
  errand('scheletri', 7, 'Ossa che camminano', { kind: 'uccidi', enemies: ['scheletro', 'arciere'], region: 'cimitero', count: 8, label: 'Scheletri nel Cimitero dei Re' }, 340, 110,
    'Osvaldo il becchino è disperato: gli scheletri gli rubano le pale. Gli diamo una mano? Cioè… gliela dai tu, io faccio il tifo!',
    'Osvaldo dice che manca ancora qualche scheletro all’appello.',
    'Osvaldo ha ritrovato tutte le sue pale. E io ho una storia nuova da raccontare!', 2),
  errand('cratere', 8, 'Fumo sui Picchi', { kind: 'esplora', places: ['cratere'], label: 'Raggiungi il Cratere fumante' }, 360, 100,
    'Dal mio muretto vedo il fumo del Cratere salire sopra le nuvole. Vai a vedere da vicino e poi mi racconti tutto?',
    'Il Cratere è su per i Picchi di Cenere. Copriti, lassù brucia!',
    'Caldo come un forno, eh? E io che ho freddo col cappuccio! Grazie del racconto.'),
  errand('diavoletti', 9, 'Scintille dispettose', { kind: 'uccidi', enemies: ['diavoletto'], region: 'cenere', count: 6, label: 'Diavoletti sui Picchi di Cenere' }, 440, 140,
    'I diavoletti dei Picchi lanciano scintille fin giù al villaggio. Una mi ha quasi bruciato la pelliccia del cappuccio!',
    'Altre scintille stanotte… ne restano ancora.',
    'La mia pelliccia è salva! Prendi, e grazie di cuore.', 2),
];

export const ERRAND_BY_ID: Record<string, QuestDef> = Object.fromEntries(ERRANDS.map((q) => [q.id, q]));

/** tutte le missioni: la storia, le secondarie e le commissioni ripetibili */
const ALL: QuestDef[] = [...QUESTS, ...ERRANDS];

export const QUEST_BY_ID: Record<string, QuestDef> = Object.fromEntries(ALL.map((q) => [q.id, q]));

/** Stato di una missione nel salvataggio. */
export interface QuestState {
  s: 'attiva' | 'pronta' | 'fatta';
  /** avanzamento: uccisioni o oggetti raccolti */
  n: number;
  /** luoghi già visitati (esplora) */
  seen?: string[];
  /** l'obiettivo era già stato raggiunto prima di accettare: l'NPC se ne stupisce */
  early?: boolean;
}

/** Ciò che serve del profilo: tenuto separato per i test. */
export interface QuestProfile {
  xp: number;
  fame: number;
  points: number;
  coins: number;
  grimoire: string[];
  quests: Record<string, QuestState>;
  freePacks: PackId[];
  /** boss già sconfitti (non tornano più) */
  bosses?: string[];
  /** commissioni ripetibili: quante fatte e quando torna disponibile la prossima */
  errands?: { n: number; next: number };
}

// ───────────────────────── fama (livello della compagnia) ─────────────────────────

export const FAME_CAP = 25;

/** XP per passare dal livello L al successivo: veloce all'inizio, più lento poi. */
export function xpToNext(level: number): number {
  return Math.round(90 * Math.pow(level, 1.45) + 60);
}

/** Bonus di vita e attacco della compagnia: +4% per livello. */
export function fameMul(fame: number): number {
  return 1 + 0.04 * (Math.max(1, fame) - 1);
}

/** Aggiunge XP e restituisce i livelli guadagnati (un punto abilità per livello). */
export function grantXp(p: QuestProfile, xp: number): number {
  if (p.fame >= FAME_CAP) return 0;
  p.xp += Math.max(0, Math.round(xp));
  let up = 0;
  while (p.fame < FAME_CAP && p.xp >= xpToNext(p.fame)) {
    p.xp -= xpToNext(p.fame);
    p.fame++;
    p.points++;
    up++;
  }
  if (p.fame >= FAME_CAP) p.xp = 0;
  return up;
}

/** XP di un mostro: cresce con la sua forza e con il livello della regione. */
export function enemyXp(hp: number, atk: number, tier: number, boss = false): number {
  const base = (hp / 40 + atk / 6) * (1 + 0.3 * (tier - 1)) * 2;
  return Math.max(2, Math.round(boss ? base * 4 : base));
}

// ───────────────────────── Grimorio ─────────────────────────

/** Costo in punti abilità delle tecniche del Grimorio. */
export const GRIMOIRE_COST: Record<string, number> = {
  vortice: 2,
  balzo: 2,
  nova: 2,
  grandine: 2,
  catena: 2,
  sanguisuga: 3,
  baluardo: 3,
  miasma: 2,
  'dardo-spettrale': 2,
  grido: 3,
  meteora: 3,
  'passo-spettrale': 1,
  // tecniche di categoria: le più forti costano di più
  'tempesta-lame': 3,
  'carica-toro': 2,
  'fendente-luna': 2,
  'salto-predatore': 3,
  'furia-berserker': 4,
  'muro-pietra': 3,
  'catene-sacre': 3,
  'scossa-terra': 2,
  sfida: 3,
  'martello-giudizio': 4,
  sorgente: 3,
  'nebbia-veleno': 2,
  'luce-rimbalzante': 2,
  'benedizione-alata': 4,
  'gelo-protettivo': 3,
  'pioggia-dardi': 2,
  'colpo-perforante': 3,
  'ventaglio-fuoco': 2,
  'trappola-ghiaccio': 3,
  'freccia-tuono': 3,
  'pioggia-meteore': 4,
  'tempesta-fulmini': 3,
  'raggio-vuoto': 3,
  'soffio-artico': 2,
  'legione-spettri': 4,
};

export function learn(p: QuestProfile, id: string): boolean {
  const cost = GRIMOIRE_COST[id];
  if (cost === undefined || p.grimoire.includes(id) || p.points < cost) return false;
  p.points -= cost;
  p.grimoire.push(id);
  return true;
}

// ───────────────────────── regole delle missioni ─────────────────────────

export function questState(p: QuestProfile, id: string): QuestState | undefined {
  return p.quests[id];
}

/**
 * La prossima commissione ripetibile di un NPC, se è il momento: una sola alla volta,
 * dopo la pausa dall'ultima consegnata, a giro fra quelle adatte alla fama.
 */
export function nextErrand(p: QuestProfile, npc: string, now = Date.now()): QuestDef | null {
  const mine = ERRANDS.filter((q) => q.giver === npc);
  if (!mine.length || mine.some((q) => p.quests[q.id] && p.quests[q.id].s !== 'fatta')) return null;
  if (now < (p.errands?.next ?? 0)) return null;
  const fit = mine.filter((q) => q.level <= Math.max(1, p.fame) + 1);
  const pool = fit.length ? fit : mine.slice(0, 1);
  return pool[(p.errands?.n ?? 0) % pool.length];
}

/** Millisecondi che mancano alla prossima commissione (0 se è già pronta). */
export function errandWait(p: QuestProfile, now = Date.now()): number {
  return Math.max(0, (p.errands?.next ?? 0) - now);
}

/** Missioni che un NPC può offrire adesso. */
export function offers(p: QuestProfile, npc: string, now = Date.now()): QuestDef[] {
  const story = QUESTS.filter((q) => q.giver === npc && !p.quests[q.id] && q.requires.every((r) => p.quests[r]?.s === 'fatta') && (!q.gate || q.gate(p)));
  const e = nextErrand(p, npc, now);
  return e ? [...story, e] : story;
}

/** Missioni di un NPC già accettate e non ancora chiuse. */
export function openWith(p: QuestProfile, npc: string): QuestDef[] {
  return ALL.filter((q) => q.giver === npc && p.quests[q.id] && p.quests[q.id].s !== 'fatta');
}

export function active(p: QuestProfile): QuestDef[] {
  return ALL.filter((q) => p.quests[q.id] && p.quests[q.id].s !== 'fatta');
}

export function accept(p: QuestProfile, id: string): boolean {
  const q = QUEST_BY_ID[id];
  if (!q || p.quests[id] || !q.requires.every((r) => p.quests[r]?.s === 'fatta') || (q.gate && !q.gate(p))) return false;
  if (q.repeat && nextErrand(p, q.giver)?.id !== id) return false;
  p.quests[id] = { s: 'attiva', n: 0, seen: q.objective.kind === 'esplora' ? [] : undefined };
  settleDone(p);
  return true;
}

/**
 * Missioni il cui obiettivo è già stato raggiunto prima: un boss sconfitto non torna più,
 * quindi la missione di ucciderlo si completa subito (e chi la dà resta sorpreso).
 * Sistema anche i salvataggi rimasti bloccati. Restituisce le missioni sistemate.
 */
export function settleDone(p: QuestProfile): QuestDef[] {
  const out: QuestDef[] = [];
  for (const q of ALL) {
    const st = p.quests[q.id];
    if (!st || st.s !== 'attiva') continue;
    const o = q.objective;
    if (o.kind === 'boss' && p.bosses?.includes(o.enemy)) {
      st.n = 1;
      st.s = 'pronta';
      st.early = true;
      out.push(q);
    }
  }
  return out;
}

/** Cosa dice chi ti dà una missione che avevi già portato a termine. */
export const SURPRISED = [
  'Aspetta… l’hai già fatto? E io che stavo in pensiero per niente!',
  'Come sarebbe, è già sistemato? Sei più veloce delle voci in taverna!',
  'Non ci posso credere: ci avevi già pensato tu, prima ancora che te lo chiedessi!',
  'Allora le chiacchiere erano vere… qualcuno l’aveva già fatto. Ed eri tu!',
  'Già fatto?! Beh, un lavoro così merita lo stesso la sua ricompensa.',
  'Per tutti i santi di Pietranera… mi hai preceduto! Tieni, te la sei guadagnata.',
];

export function goal(q: QuestDef): number {
  const o = q.objective;
  return o.kind === 'uccidi' || o.kind === 'raccogli' ? o.count : o.kind === 'esplora' ? o.places.length : 1;
}

/** Testo dell'avanzamento, es. "Topi 3/6". */
export function progressLabel(q: QuestDef, st: QuestState): string {
  if (st.s === 'pronta') return `Torna da ${NPCS[q.giver].name}`;
  if (st.s === 'fatta') return 'Completata';
  const g = goal(q);
  return g > 1 ? `${q.objective.label} ${st.n}/${g}` : q.objective.label;
}

function bump(p: QuestProfile, q: QuestDef, amount = 1): QuestDef | null {
  const st = p.quests[q.id];
  if (!st || st.s !== 'attiva') return null;
  st.n = Math.min(goal(q), st.n + amount);
  if (st.n >= goal(q)) st.s = 'pronta';
  return q;
}

/** Un mostro è caduto: restituisce le missioni avanzate. */
export function onKill(p: QuestProfile, enemyId: string, region: RegionId): QuestDef[] {
  const out: QuestDef[] = [];
  for (const q of active(p)) {
    const o = q.objective;
    if (o.kind === 'uccidi' && o.enemies.includes(enemyId) && (!o.region || o.region === region)) bump(p, q) && out.push(q);
    if (o.kind === 'boss' && o.enemy === enemyId) bump(p, q) && out.push(q);
  }
  return out;
}

export function onCollect(p: QuestProfile, item: string): QuestDef[] {
  const out: QuestDef[] = [];
  for (const q of active(p)) if (q.objective.kind === 'raccogli' && q.objective.item === item) bump(p, q) && out.push(q);
  return out;
}

export function onVisit(p: QuestProfile, place: string): QuestDef[] {
  const out: QuestDef[] = [];
  for (const q of active(p)) {
    const o = q.objective;
    const st = p.quests[q.id];
    if (o.kind !== 'esplora' || st.s !== 'attiva' || !o.places.includes(place)) continue;
    st.seen ??= [];
    if (st.seen.includes(place)) continue;
    st.seen.push(place);
    bump(p, q) && out.push(q);
  }
  return out;
}

/** Parlare con un NPC completa le consegne verso di lui. */
export function onTalk(p: QuestProfile, npc: string): QuestDef[] {
  const out: QuestDef[] = [];
  for (const q of active(p)) if (q.objective.kind === 'parla' && q.objective.npc === npc) bump(p, q) && out.push(q);
  return out;
}

/** Quanti oggetti di questo tipo servono ancora (per farli comparire sulla mappa). */
export function itemsNeeded(p: QuestProfile, item: string): number {
  let n = 0;
  for (const q of active(p)) if (q.objective.kind === 'raccogli' && q.objective.item === item && p.quests[q.id].s === 'attiva') n = Math.max(n, q.objective.count - p.quests[q.id].n);
  return n;
}

export interface TurnIn {
  quest: QuestDef;
  levels: number;
}

/** Consegna una missione pronta: la ricompensa si paga una volta sola, qui. */
export function turnIn(p: QuestProfile, id: string, now = Date.now()): TurnIn | null {
  const q = QUEST_BY_ID[id];
  const st = p.quests[id];
  if (!q || !st || st.s !== 'pronta') return null;
  if (q.repeat) {
    // la commissione torna nel mazzo: la prossima arriva dopo la pausa
    delete p.quests[id];
    p.errands = { n: (p.errands?.n ?? 0) + 1, next: now + ERRAND_PAUSE };
  } else st.s = 'fatta';
  p.coins += q.reward.coins;
  p.points += q.reward.points;
  if (q.reward.pack) p.freePacks.push(q.reward.pack);
  const levels = grantXp(p, q.reward.xp);
  return { quest: q, levels };
}

/** La missione da mostrare nell'HUD: la principale se c'è, altrimenti la prima attiva. */
export function tracked(p: QuestProfile, prefer?: string): QuestDef | null {
  const list = active(p);
  return list.find((q) => q.id === prefer) ?? list.find((q) => q.main) ?? list[0] ?? null;
}

/** Il prossimo NPC da cui andare se non ci sono missioni attive. */
export function nextGiver(p: QuestProfile): string | null {
  for (const q of QUESTS) if (!p.quests[q.id] && q.requires.every((r) => p.quests[r]?.s === 'fatta') && (!q.gate || q.gate(p))) return q.giver;
  return null;
}

// ───────────────────────── conversazioni ─────────────────────────

export type Choice =
  | { kind: 'accetta'; quest: string; label: string }
  | { kind: 'consegna'; quest: string; label: string }
  | { kind: 'grimorio'; label: string }
  | { kind: 'cura'; label: string }
  | { kind: 'falegname'; label: string }
  | { kind: 'stanza'; label: string }
  | { kind: 'pesci'; label: string }
  | { kind: 'catalogo-pesci'; label: string }
  | { kind: 'minigiochi'; label: string }
  | { kind: 'mercatino'; label: string }
  | { kind: 'negozio'; shop: ShopId; label: string }
  | { kind: 'compagni'; label: string }
  /** Nerina e il mare (src/isole.ts) */
  | { kind: 'mare'; id: string; label: string }
  /** la stalla di Ulderico: prendere e scegliere le cavalcature */
  | { kind: 'stalla'; label: string }
  /** la forgia di Gualtiero: potenziare le armi, elementi e gemme */
  | { kind: 'forgia'; label: string }
  | { kind: 'vendi'; label: string }
  | { kind: 'chiudi'; label: string }
  /** scelte della storia (bivi, regali, confidenze): le gestisce src/storydirector.ts */
  | { kind: 'storia'; id: string; label: string };

export interface Talk {
  npc: NpcDef;
  text: string;
  /** titolo della missione di cui si parla, se c'è */
  quest?: QuestDef;
  choices: Choice[];
  /** cuori dell'amicizia (0-5), mostrati nel dialogo */
  hearts?: number;
}

/**
 * Cosa dice un NPC adesso. Ordine: prima le consegne, poi le nuove missioni,
 * poi i promemoria, infine due chiacchiere. Ogni ramo ha sempre "chiudi": nessun vicolo cieco.
 */
export function talk(p: QuestProfile, npcId: string, chat = 0, now = Date.now()): Talk {
  const npc = NPCS[npcId];
  const extra: Choice[] = [];
  if (npc.role === 'grimorio') extra.push({ kind: 'grimorio', label: `Apri il Grimorio (${p.points} punti)` });
  if (npc.shop) extra.push({ kind: 'negozio', shop: npc.shop, label: npc.shop === 'galleria' ? 'Guarda i ritratti' : 'Vedi la merce' });
  if (npcId === 'serraglista') extra.push({ kind: 'compagni', label: 'I tuoi compagni' });
  if (npcId === 'stalliere') extra.push({ kind: 'stalla', label: 'Vedi le cavalcature' });
  if (npcId === 'fabbro') extra.push({ kind: 'forgia', label: 'Alla forgia: potenzia le armi' }, { kind: 'vendi', label: 'Vendi armi, armature e materiali' });
  if (npc.role === 'guaritrice') extra.push({ kind: 'cura', label: 'Curami la squadra' });
  if (npc.role === 'falegname') extra.push({ kind: 'falegname', label: 'Vedi i mobili' });
  if (npc.role === 'locandiera') extra.push({ kind: 'stanza', label: `Prendi una stanza (${ROOM_PRICE} monete)` }, { kind: 'negozio', shop: 'taverna', label: 'Qualcosa da mangiare' });
  // giochi della locanda da Fabio, il banco del mercatino da Rocco
  if (npcId === 'fabio') extra.push({ kind: 'minigiochi', label: 'Giochiamo? (freccette, dadi, carte…)' });
  if (npcId === 'rocco') extra.push({ kind: 'mercatino', label: 'Il tuo banco al mercatino' });
  if (npc.role === 'pescheria') extra.push({ kind: 'pesci', label: 'Vendi il pescato' }, { kind: 'catalogo-pesci', label: 'Catalogo dei pesci' });
  const ready = openWith(p, npcId).find((q) => p.quests[q.id].s === 'pronta');
  if (ready) {
    const st = p.quests[ready.id];
    const text = st.early ? `${SURPRISED[Math.floor(Math.random() * SURPRISED.length)]} ${ready.done}` : ready.done;
    return { npc, text, quest: ready, choices: [{ kind: 'consegna', quest: ready.id, label: 'Ritira la ricompensa' }, ...extra] };
  }
  const offer = offers(p, npcId, now)[0];
  if (offer) return { npc, text: offer.offer, quest: offer, choices: [{ kind: 'accetta', quest: offer.id, label: 'Accetto' }, ...extra, { kind: 'chiudi', label: 'Non ora' }] };
  const doing = openWith(p, npcId)[0];
  if (doing) return { npc, text: doing.progress, quest: doing, choices: [...extra, { kind: 'chiudi', label: 'Ci penso io' }] };
  let text = npc.lines[chat % npc.lines.length];
  if (ERRANDS.some((q) => q.giver === npcId)) {
    // chi dà commissioni dice quando ripassare
    const min = Math.ceil(errandWait(p, now) / 60000);
    if (min > 0) text += min <= 1 ? ' Ripassa tra un attimo: ho già in mente un’altra cosa da chiederti!' : ` Ripassa tra ${min} minuti: avrò sicuramente un altro favore da chiederti!`;
  }
  return { npc, text, choices: [...extra, { kind: 'chiudi', label: 'Arrivederci' }] };
}

/** Segno sopra la testa: "!" nuova missione, "?" da consegnare, niente altrimenti. */
export function npcMark(p: QuestProfile, npcId: string, now = Date.now()): '!' | '?' | '' {
  if (openWith(p, npcId).some((q) => p.quests[q.id].s === 'pronta')) return '?';
  if (offers(p, npcId, now).length) return '!';
  return '';
}
