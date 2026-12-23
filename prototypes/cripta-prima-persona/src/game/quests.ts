// NPC, missioni e progressione della compagnia (fama, punti abilità, Grimorio).
// Solo dati e regole: nessuna grafica, si testa senza browser.
import { GENTE } from './avamposti-gente';
import type { PackId } from './packs';
import type { RegionId } from './overworld';
import type { Hat, Weapon, Extra, Chest, Face, HairLook } from './heroes';
import type { ShopId } from './shops';
import { GENTE_VALLE, OGGETTI, PRINCIPALI, SECONDARIE } from '../prima/storia';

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
Object.assign(NPCS, GENTE_VALLE);

export const ROOM_PRICE = 25;

// ───────────────────────── missioni ─────────────────────────

export type Objective =
  | { kind: 'uccidi'; enemies: string[]; region?: RegionId; count: number; label: string }
  | { kind: 'raccogli'; item: string; count: number; label: string }
  | { kind: 'parla'; npc: string; label: string }
  | { kind: 'esplora'; places: string[]; label: string }
  | { kind: 'boss'; enemy: string; label: string }
  /** più passi di fila: lo stato `passo` dice a che punto si è, `n` quanto manca al passo */
  | { kind: 'passi'; label: string; passi: Passo[] };

export interface Lettura { titolo: string; tipo: string; testo: string }
export type Passo = { label: string; /** cosa pensa Barrù appena finito il passo */ pensa?: string } & (
  | { k: 'vai'; luogo: string; /** le orme del Gigante partono da questo luogo */ orme?: string }
  | { k: 'usa'; luogo: string; leggi?: Lettura; visione?: { titolo: string; righe: string[] } }
  | { k: 'parla'; npc: string; dice: string }
  | { k: 'uccidi'; nemici: string[]; regione?: RegionId; n: number }
  | { k: 'raccogli'; item: string; n: number }
  | { k: 'difendi'; luogo: string; nemici: string[][] }
  | { k: 'boss'; nemico: string }
  /** oggetti pesanti da prendere con due mani e posare in un altro posto */
  | { k: 'porta'; oggetto: Carico; da: string; a: string; n: number }
  /** qualcuno che cammina con te, e chi prova a fermarvi */
  | { k: 'scorta'; npc: string; a: string; agguati: string[][] }
  /** cose che si fanno: vendere, comprare, svegliare una pietra, viaggiare, pescare… */
  | { k: 'evento'; tipo: Evento; id?: string; n: number }
);
export type Carico = 'barile' | 'cassa' | 'botte';
export type Evento = 'compra' | 'vendi' | 'pietra' | 'viaggio' | 'pesca' | 'segno' | 'abilita' | 'accarezza';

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

export const ITEM_NAMES: Record<string, string> = OGGETTI;

/** la storia di Barrù e le secondarie (prima/storia.ts) */
export const QUESTS: QuestDef[] = [...PRINCIPALI, ...SECONDARIE];

// ───── commissioni di Cecilia: sempre qualcosa da fare, ma non una dopo l'altra ─────

/** pausa fra una commissione e la successiva (millisecondi di tempo vero) */
export const ERRAND_PAUSE = 6 * 60 * 1000;

export const ERRANDS: QuestDef[] = [];

export const ERRAND_BY_ID: Record<string, QuestDef> = Object.fromEntries(ERRANDS.map((q) => [q.id, q]));

/** tutte le missioni: la storia, le secondarie e le commissioni ripetibili */
const ALL: QuestDef[] = [...QUESTS, ...ERRANDS];

export const QUEST_BY_ID: Record<string, QuestDef> = Object.fromEntries(ALL.map((q) => [q.id, q]));

/** Stato di una missione nel salvataggio. */
export interface QuestState {
  s: 'attiva' | 'pronta' | 'fatta';
  /** avanzamento: uccisioni o oggetti raccolti */
  n: number;
  /** passo attuale delle missioni a passi */
  passo?: number;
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

export const FAME_CAP = 30;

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
    // un boss già caduto non torna: il suo passo si chiude da solo
    const s = passoOra(p, q);
    if (s?.k === 'boss' && p.bosses?.includes(s.nemico)) avanza(p, q) && out.push(q);
  }
  return out;
}

/** Il passo da fare adesso di una missione a passi. */
export function passoOra(p: QuestProfile, q: QuestDef): Passo | null {
  const st = p.quests[q.id];
  return st?.s === 'attiva' && q.objective.kind === 'passi' ? q.objective.passi[st.passo ?? 0] ?? null : null;
}
export const quantoPasso = (s: Passo) => (s.k === 'uccidi' || s.k === 'raccogli' || s.k === 'porta' || s.k === 'evento' ? s.n : s.k === 'difendi' ? s.nemici.length : 1);
/** pensieri di Barrù da mostrare (li svuota chi disegna) */
export const pensieri: string[] = [];
/** Avanza di `n` il passo attuale; finito l'ultimo la missione è pronta da consegnare. */
export function avanza(p: QuestProfile, q: QuestDef, n = 1): QuestDef | null {
  const s = passoOra(p, q), st = p.quests[q.id];
  if (!s || q.objective.kind !== 'passi') return null;
  st.n += n;
  if (st.n < quantoPasso(s)) return q;
  if (s.pensa) pensieri.push(s.pensa);
  st.n = 0;
  st.passo = (st.passo ?? 0) + 1;
  if (st.passo >= q.objective.passi.length) st.s = 'pronta';
  else {
    const dopo = passoOra(p, q);
    if (dopo?.k === 'boss' && p.bosses?.includes(dopo.nemico)) return avanza(p, q);
  }
  return q;
}
/** Le missioni attive il cui passo attuale soddisfa la prova. */
export function conPasso(p: QuestProfile, ok: (s: Passo) => boolean): { q: QuestDef; s: Passo }[] {
  return active(p).flatMap((q) => {
    const s = passoOra(p, q);
    return s && ok(s) ? [{ q, s }] : [];
  });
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
  const s = q.objective.kind === 'passi' ? q.objective.passi[st.passo ?? 0] : null;
  if (s) return quantoPasso(s) > 1 ? `${s.label} ${st.n}/${quantoPasso(s)}` : s.label;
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
    const s = passoOra(p, q);
    if ((s?.k === 'uccidi' && s.nemici.includes(enemyId) && (!s.regione || s.regione === region)) || (s?.k === 'boss' && s.nemico === enemyId)) avanza(p, q) && out.push(q);
  }
  return out;
}

export function onCollect(p: QuestProfile, item: string): QuestDef[] {
  const out: QuestDef[] = [];
  for (const q of active(p)) if (q.objective.kind === 'raccogli' && q.objective.item === item) bump(p, q) && out.push(q);
  for (const { q } of conPasso(p, (s) => s.k === 'raccogli' && s.item === item)) avanza(p, q) && out.push(q);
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

/** Qualcosa che Barrù ha appena fatto (vendere, pescare, viaggiare…): fa avanzare chi lo aspettava. */
export function onEvento(p: QuestProfile, tipo: Evento, id?: string): QuestDef[] {
  return conPasso(p, (s) => s.k === 'evento' && s.tipo === tipo && (!s.id || s.id === id)).flatMap(({ q }) => avanza(p, q) ?? []);
}

/** Le parole che un NPC ha in serbo per il passo di adesso (da chiedere prima di onTalk). */
export function parolePasso(p: QuestProfile, npc: string): Talk | null {
  const c = conPasso(p, (s) => s.k === 'parla' && s.npc === npc)[0];
  return c && c.s.k === 'parla' ? { npc: NPCS[npc], text: c.s.dice, quest: c.q, choices: [{ kind: 'chiudi', label: 'Ho capito' }] } : null;
}

/** Parlare con un NPC completa le consegne verso di lui. */
export function onTalk(p: QuestProfile, npc: string): QuestDef[] {
  const out: QuestDef[] = [];
  for (const { q } of conPasso(p, (s) => s.k === 'parla' && s.npc === npc)) avanza(p, q) && out.push(q);
  for (const q of active(p)) if (q.objective.kind === 'parla' && q.objective.npc === npc) bump(p, q) && out.push(q);
  return out;
}

/** Quanti oggetti di questo tipo servono ancora (per farli comparire sulla mappa). */
export function itemsNeeded(p: QuestProfile, item: string): number {
  let n = 0;
  for (const q of active(p)) if (q.objective.kind === 'raccogli' && q.objective.item === item && p.quests[q.id].s === 'attiva') n = Math.max(n, q.objective.count - p.quests[q.id].n);
  for (const { q, s } of conPasso(p, (s) => s.k === 'raccogli' && s.item === item)) if (s.k === 'raccogli') n = Math.max(n, s.n - p.quests[q.id].n);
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
  if (npcId === 'fabbro') extra.push({ kind: 'forgia', label: 'Alla forgia: potenzia le armi' });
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
  if (conPasso(p, (s) => s.k === 'parla' && s.npc === npcId).length) return '?';
  if (offers(p, npcId, now).length) return '!';
  return '';
}
