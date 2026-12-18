// Catalogo dei collezionabili. Ogni serie ha 15 pezzi: 6 comuni, 4 non comuni,
// 3 rari, 1 epico, 1 leggendario. Ogni pezzo esiste anche in versione brillante.
import type { Rarity } from './types';

export interface SetDef {
  id: string;
  name: string;
  icon: string;
  colors: [string, string];
  /** Premio quando la serie è completa: un tema o un titolo. */
  reward: { theme?: string; title: string };
  items: [string, string][]; // [emoji, nome] in ordine di rarità
}

export interface Item {
  id: string;
  set: string;
  emoji: string;
  name: string;
  rarity: Rarity;
  index: number;
}

const LAYOUT: Rarity[] = ['common', 'common', 'common', 'common', 'common', 'common', 'uncommon', 'uncommon', 'uncommon', 'uncommon', 'rare', 'rare', 'rare', 'epic', 'legendary'];

export const SETS: SetDef[] = [
  {
    id: 'frutta', name: 'Frutteto', icon: '🍎', colors: ['#ffd6a5', '#ff8fa3'], reward: { title: 'Giardiniera/e' },
    items: [['🍎', 'Mela rossa'], ['🍐', 'Pera'], ['🍌', 'Banana'], ['🍊', 'Arancia'], ['🍋', 'Limone'], ['🍇', 'Grappolo'], ['🍓', 'Fragola'], ['🍒', 'Ciliegie'], ['🍑', 'Pesca'], ['🥝', 'Kiwi'], ['🥭', 'Mango'], ['🍍', 'Ananas'], ['🥥', 'Cocco'], ['🫐', 'Mirtilli'], ['🍉', 'Anguria d’oro']],
  },
  {
    id: 'bosco', name: 'Bosco', icon: '🦊', colors: ['#c7f0bd', '#8fbf6b'], reward: { theme: 'foresta', title: 'Guardaboschi' },
    items: [['🐿️', 'Scoiattolo'], ['🦔', 'Riccio'], ['🐇', 'Coniglio'], ['🦡', 'Tasso'], ['🐸', 'Rana'], ['🐌', 'Lumaca'], ['🦊', 'Volpe'], ['🦉', 'Gufo'], ['🦌', 'Cervo'], ['🐗', 'Cinghiale'], ['🐻', 'Orso'], ['🐺', 'Lupo'], ['🦫', 'Castoro'], ['🦬', 'Bisonte'], ['🍄', 'Fungo magico']],
  },
  {
    id: 'mare', name: 'Abissi', icon: '🐙', colors: ['#9be7ff', '#3a7bd5'], reward: { theme: 'abisso', title: 'Esploratore degli abissi' },
    items: [['🐟', 'Pesciolino'], ['🐠', 'Pesce tropicale'], ['🐚', 'Conchiglia'], ['🦀', 'Granchio'], ['🦐', 'Gamberetto'], ['🪸', 'Corallo'], ['🐡', 'Pesce palla'], ['🦑', 'Calamaro'], ['🐢', 'Tartaruga'], ['🦭', 'Foca'], ['🐙', 'Polpo'], ['🦈', 'Squalo'], ['🐬', 'Delfino'], ['🐋', 'Balena'], ['🧜', 'Sirena']],
  },
  {
    id: 'spazio', name: 'Galassia', icon: '🪐', colors: ['#5b3fd9', '#1b1446'], reward: { theme: 'galassia', title: 'Astronauta' },
    items: [['🌑', 'Luna nuova'], ['🌒', 'Falce di luna'], ['⭐', 'Stella'], ['☄️', 'Cometa'], ['🌍', 'Terra'], ['🔭', 'Telescopio'], ['🌕', 'Luna piena'], ['🛰️', 'Satellite'], ['🪐', 'Saturno'], ['🌠', 'Stella cadente'], ['🚀', 'Razzo'], ['👽', 'Visitatore'], ['🛸', 'Disco volante'], ['🌌', 'Via Lattea'], ['🌞', 'Sole radiante']],
  },
  {
    id: 'dolci', name: 'Pasticceria', icon: '🧁', colors: ['#ffc8dd', '#cdb4db'], reward: { theme: 'zucchero', title: 'Pasticciere' },
    items: [['🍪', 'Biscotto'], ['🍬', 'Caramella'], ['🍭', 'Lecca-lecca'], ['🍩', 'Ciambella'], ['🍫', 'Cioccolato'], ['🍮', 'Budino'], ['🧁', 'Cupcake'], ['🍰', 'Fetta di torta'], ['🥧', 'Crostata'], ['🍡', 'Dango'], ['🍦', 'Gelato'], ['🥮', 'Dolce della luna'], ['🧇', 'Waffle'], ['🍯', 'Miele'], ['🎂', 'Torta dei desideri']],
  },
  {
    id: 'piante', name: 'Serra', icon: '🌿', colors: ['#d8f3dc', '#52b788'], reward: { title: 'Pollice verde' },
    items: [['🌱', 'Germoglio'], ['🌿', 'Erba'], ['☘️', 'Trifoglio'], ['🍃', 'Foglie'], ['🌾', 'Spiga'], ['🌵', 'Cactus'], ['🌷', 'Tulipano'], ['🌻', 'Girasole'], ['🌼', 'Margherita'], ['🪴', 'Pianta in vaso'], ['🌹', 'Rosa'], ['🌸', 'Ciliegio in fiore'], ['🪷', 'Loto'], ['🍀', 'Quadrifoglio'], ['🌳', 'Albero millenario']],
  },
  {
    id: 'cucina', name: 'Cucina italiana', icon: '🍝', colors: ['#ffe5b4', '#e76f51'], reward: { title: 'Chef' },
    items: [['🍅', 'Pomodoro'], ['🧄', 'Aglio'], ['🧅', 'Cipolla'], ['🫒', 'Oliva'], ['🥖', 'Pane'], ['🧀', 'Formaggio'], ['🍕', 'Pizza'], ['🍝', 'Spaghetti'], ['🥗', 'Insalata'], ['🍤', 'Frittura'], ['🥘', 'Risotto'], ['🍷', 'Vino rosso'], ['☕', 'Espresso'], ['🍨', 'Tiramisù'], ['👨‍🍳', 'La nonna']],
  },
  {
    id: 'meteo', name: 'Cielo e meteo', icon: '🌈', colors: ['#a2d2ff', '#ffafcc'], reward: { theme: 'pastello', title: 'Meteorologo' },
    items: [['☀️', 'Sole'], ['⛅', 'Nuvoletta'], ['🌧️', 'Pioggia'], ['💨', 'Vento'], ['🌫️', 'Nebbia'], ['❄️', 'Fiocco di neve'], ['⛈️', 'Temporale'], ['🌨️', 'Nevicata'], ['☔', 'Ombrello'], ['🌙', 'Notte serena'], ['🌈', 'Arcobaleno'], ['🌪️', 'Tornado'], ['⚡', 'Fulmine'], ['☃️', 'Pupazzo di neve'], ['🌅', 'Aurora']],
  },
  {
    id: 'musica', name: 'Concerto', icon: '🎸', colors: ['#f72585', '#7209b7'], reward: { theme: 'neon', title: 'Rockstar' },
    items: [['🎵', 'Nota'], ['🎶', 'Melodia'], ['🥁', 'Tamburo'], ['🪇', 'Maracas'], ['🔔', 'Campanella'], ['📯', 'Corno'], ['🎹', 'Pianoforte'], ['🎺', 'Tromba'], ['🎷', 'Sassofono'], ['🪈', 'Flauto'], ['🎸', 'Chitarra'], ['🎻', 'Violino'], ['🪗', 'Fisarmonica'], ['🎤', 'Microfono d’oro'], ['🎼', 'Sinfonia perfetta']],
  },
  {
    id: 'sport', name: 'Olimpiadi', icon: '🏅', colors: ['#90e0ef', '#0077b6'], reward: { title: 'Campione' },
    items: [['⚽', 'Pallone'], ['🏀', 'Basket'], ['🎾', 'Tennis'], ['🏐', 'Pallavolo'], ['🏓', 'Ping pong'], ['🛹', 'Skateboard'], ['🚴', 'Ciclista'], ['🏊', 'Nuotatore'], ['🧗', 'Arrampicata'], ['⛷️', 'Sciatore'], ['🥉', 'Bronzo'], ['🥈', 'Argento'], ['🥇', 'Oro'], ['🏆', 'Coppa'], ['🏅', 'Leggenda dello sport']],
  },
  {
    id: 'mostri', name: 'Mostriciattoli', icon: '👾', colors: ['#b8f2e6', '#5e60ce'], reward: { title: 'Domatore di mostri' },
    items: [['👻', 'Fantasmino'], ['👾', 'Invasore'], ['🤖', 'Robottino'], ['🎃', 'Zucca'], ['💀', 'Teschietto'], ['🦠', 'Microbo'], ['👹', 'Orco'], ['👺', 'Tengu'], ['🧟', 'Zombie'], ['🧛', 'Vampiro'], ['🦇', 'Pipistrello'], ['🕷️', 'Ragno'], ['🐲', 'Draghetto'], ['🦖', 'T-rex'], ['🐉', 'Drago antico']],
  },
  {
    id: 'fantasy', name: 'Regno incantato', icon: '🧚', colors: ['#e0aaff', '#9d4edd'], reward: { theme: 'incanto', title: 'Mago' },
    items: [['🪄', 'Bacchetta'], ['🔮', 'Sfera'], ['📜', 'Pergamena'], ['🗝️', 'Chiave antica'], ['🛡️', 'Scudo'], ['⚔️', 'Spade'], ['🧙', 'Mago'], ['🧝', 'Elfo'], ['🧚', 'Fata'], ['🧞', 'Genio'], ['🏰', 'Castello'], ['⚗️', 'Pozione'], ['🧌', 'Troll'], ['🦄', 'Unicorno'], ['👑', 'Corona del regno']],
  },
  {
    id: 'viaggi', name: 'Giro del mondo', icon: '✈️', colors: ['#ffe066', '#ff7b54'], reward: { theme: 'tramonto', title: 'Viaggiatore' },
    items: [['🧳', 'Valigia'], ['🗺️', 'Mappa'], ['🧭', 'Bussola'], ['🎫', 'Biglietto'], ['📸', 'Macchina foto'], ['🏖️', 'Spiaggia'], ['🚂', 'Treno'], ['⛵', 'Barca a vela'], ['🏔️', 'Montagna'], ['🏝️', 'Isola'], ['🗼', 'Torre'], ['🗽', 'Statua'], ['🎡', 'Ruota panoramica'], ['🛕', 'Tempio'], ['🗿', 'Moai']],
  },
  {
    id: 'tesori', name: 'Tesori', icon: '💎', colors: ['#fff3b0', '#e09f3e'], reward: { theme: 'oro', title: 'Cacciatore di tesori' },
    items: [['🪙', 'Moneta'], ['💰', 'Sacchetto'], ['🔑', 'Chiave'], ['📿', 'Collana'], ['🪞', 'Specchio'], ['🏺', 'Anfora'], ['💍', 'Anello'], ['⚱️', 'Urna'], ['🧿', 'Amuleto'], ['🗡️', 'Pugnale'], ['💎', 'Diamante'], ['🎖️', 'Medaglione'], ['📦', 'Scrigno'], ['💠', 'Gemma celeste'], ['🌟', 'Stella del destino']],
  },
  {
    id: 'insetti', name: 'Giardino segreto', icon: '🦋', colors: ['#fdffb6', '#caffbf'], reward: { title: 'Entomologo' },
    items: [['🐜', 'Formica'], ['🐞', 'Coccinella'], ['🐝', 'Ape'], ['🐛', 'Bruco'], ['🦗', 'Grillo'], ['🪲', 'Scarabeo'], ['🪳', 'Blatta coraggiosa'], ['🦟', 'Zanzara'], ['🪰', 'Mosca'], ['🕸️', 'Ragnatela'], ['🦂', 'Scorpione'], ['🪱', 'Lombrico'], ['🪻', 'Giacinto'], ['🦋', 'Farfalla'], ['✨', 'Lucciola regina']],
  },
  {
    id: 'uccelli', name: 'Voliera', icon: '🦜', colors: ['#caf0f8', '#48cae4'], reward: { title: 'Ornitologo' },
    items: [['🐤', 'Pulcino'], ['🐦', 'Passerotto'], ['🐔', 'Gallina'], ['🦆', 'Anatra'], ['🕊️', 'Colomba'], ['🐧', 'Pinguino'], ['🦜', 'Pappagallo'], ['🦢', 'Cigno'], ['🦩', 'Fenicottero'], ['🦃', 'Tacchino'], ['🦚', 'Pavone'], ['🦅', 'Aquila'], ['🦤', 'Dodo'], ['🐦‍🔥', 'Fenice'], ['🪶', 'Piuma d’oro']],
  },
  {
    id: 'safari', name: 'Safari', icon: '🦁', colors: ['#ffe8a3', '#e9a23b'], reward: { theme: 'savana', title: 'Ranger' },
    items: [['🐒', 'Scimmietta'], ['🦓', 'Zebra'], ['🐪', 'Cammello'], ['🐫', 'Dromedario'], ['🦘', 'Canguro'], ['🐊', 'Coccodrillo'], ['🦒', 'Giraffa'], ['🦛', 'Ippopotamo'], ['🦏', 'Rinoceronte'], ['🐘', 'Elefante'], ['🐆', 'Leopardo'], ['🐅', 'Tigre'], ['🦍', 'Gorilla'], ['🦧', 'Orango saggio'], ['🦁', 'Re leone']],
  },
  {
    id: 'fattoria', name: 'Fattoria', icon: '🐮', colors: ['#e9f5db', '#b5c99a'], reward: { theme: 'prato', title: 'Contadino' },
    items: [['🐄', 'Mucca'], ['🐖', 'Maialino'], ['🐑', 'Pecora'], ['🐐', 'Capra'], ['🐓', 'Gallo'], ['🐁', 'Topolino'], ['🐕', 'Cane'], ['🐈', 'Gatto'], ['🐎', 'Cavallo'], ['🐂', 'Toro'], ['🐃', 'Bufalo'], ['🦙', 'Lama'], ['🐈‍⬛', 'Gatto nero'], ['🦮', 'Cane guida'], ['🐏', 'Ariete d’oro']],
  },
  {
    id: 'veicoli', name: 'Motori', icon: '🏎️', colors: ['#dee2e6', '#ff6b6b'], reward: { title: 'Pilota' },
    items: [['🛴', 'Monopattino'], ['🚲', 'Bicicletta'], ['🛵', 'Scooter'], ['🚗', 'Utilitaria'], ['🚕', 'Taxi'], ['🚌', 'Autobus'], ['🚎', 'Filobus'], ['🏍️', 'Moto'], ['🚜', 'Trattore'], ['🚑', 'Ambulanza'], ['🚒', 'Pompieri'], ['🚓', 'Polizia'], ['🚁', 'Elicottero'], ['🚤', 'Motoscafo'], ['🏎️', 'Bolide da corsa']],
  },
  {
    id: 'street', name: 'Street food', icon: '🍔', colors: ['#ffd6a5', '#ff9f68'], reward: { title: 'Buongustaio' },
    items: [['🥨', 'Brezel'], ['🥐', 'Cornetto'], ['🥯', 'Bagel'], ['🌭', 'Hot dog'], ['🍟', 'Patatine'], ['🍿', 'Popcorn'], ['🍔', 'Hamburger'], ['🌮', 'Taco'], ['🌯', 'Burrito'], ['🥪', 'Panino'], ['🍣', 'Sushi'], ['🍜', 'Ramen'], ['🥟', 'Raviolo cinese'], ['🍱', 'Bento'], ['🍙', 'Onigiri leggendario']],
  },
];

export const RARITIES: Rarity[] = ['common', 'uncommon', 'rare', 'epic', 'legendary'];
export const RARITY_LABEL: Record<Rarity, string> = {
  common: 'Comune',
  uncommon: 'Non comune',
  rare: 'Raro',
  epic: 'Epico',
  legendary: 'Leggendario',
};

export const ITEMS: Item[] = SETS.flatMap((s) =>
  s.items.map(([emoji, name], i) => ({ id: `${s.id}-${i}`, set: s.id, emoji, name, rarity: LAYOUT[i], index: i }))
);
export const ITEM_BY_ID = new Map(ITEMS.map((i) => [i.id, i]));
export const SET_BY_ID = new Map(SETS.map((s) => [s.id, s]));
