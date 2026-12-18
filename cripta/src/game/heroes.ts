// Gli eroi: statistiche, abilità, passive e skin. Tutti dati: il combattimento li interpreta in combat.ts.

export type Rarity = 'comune' | 'rara' | 'epica' | 'leggendaria';
export const RARITIES: Rarity[] = ['comune', 'rara', 'epica', 'leggendaria'];
export const RARITY_LABEL: Record<Rarity, string> = {
  comune: 'Comune',
  rara: 'Rara',
  epica: 'Epica',
  leggendaria: 'Leggendaria',
};
export const RARITY_COLOR: Record<Rarity, string> = {
  comune: '#9fb0c4',
  rara: '#3ea6ff',
  epica: '#b45cff',
  leggendaria: '#ffbb33',
};

export type Role = 'Guerriero' | 'Difensore' | 'Tiratore' | 'Mago' | 'Supporto' | 'Assassino' | 'Evocatore';

export type Build = 'umano' | 'robusto' | 'piccolo' | 'golem' | 'drago';
export type Hat =
  | 'nessuno'
  | 'elmo'
  | 'cappuccio'
  | 'cappello-mago'
  | 'corona'
  | 'bandana'
  | 'corna'
  | 'cuoco'
  | 'chignon'
  | 'velo'
  | 'orecchie'
  | 'occhialoni'
  | 'piume'
  | 'aureola'
  | 'cresta';
export type Weapon =
  | 'martello'
  | 'arco'
  | 'spada-scudo'
  | 'bastone-fiori'
  | 'pugnali'
  | 'bastone-vento'
  | 'pugni'
  | 'lancia'
  | 'chiave'
  | 'mazza-sacra'
  | 'falce'
  | 'bastone-ghiaccio'
  | 'katana'
  | 'padella'
  | 'scettro-ossa'
  | 'globo'
  | 'artigli';

export type AttackKind = 'mischia' | 'freccia' | 'dardo';

export interface Stats {
  hp: number;
  atk: number;
  def: number;
  /** caselle al secondo */
  spd: number;
  /** attacchi al secondo */
  rate: number;
  /** portata in caselle */
  range: number;
  crit: number;
}

export interface Ability {
  id: string;
  name: string;
  desc: string;
  /** secondi per l'abilità; per la suprema è la carica richiesta */
  cost: number;
}

export interface Skin {
  id: string;
  name: string;
  rarity: Rarity;
  main: string;
  second: string;
  trim: string;
  skin: string;
  hat?: Hat;
  glow?: string;
}

export interface HeroDef {
  id: string;
  name: string;
  title: string;
  rarity: Rarity;
  role: Role;
  lore: string;
  stats: Stats;
  attack: AttackKind;
  build: Build;
  hat: Hat;
  weapon: Weapon;
  cape?: boolean;
  skill: Ability;
  ultimate: Ability;
  passive: { id: string; name: string; desc: string };
  skins: Skin[];
}

const ULT = 100;

export const HEROES: HeroDef[] = [
  // ───────────── Comuni ─────────────
  {
    id: 'bruno',
    name: 'Bruno',
    title: 'il Fabbro',
    rarity: 'comune',
    role: 'Guerriero',
    lore: 'Ha forgiato le porte della Cripta. Ora vuole sapere chi le ha sfondate.',
    stats: { hp: 520, atk: 34, def: 24, spd: 3.6, rate: 0.9, range: 1.5, crit: 0.05 },
    attack: 'mischia',
    build: 'robusto',
    hat: 'bandana',
    weapon: 'martello',
    skill: { id: 'incudine', name: "Colpo d'incudine", desc: 'Colpisce il suolo: danni ad area e stordisce i nemici vicini per 1,2 s.', cost: 6 },
    ultimate: { id: 'forgia', name: 'Forgia ardente', desc: 'Per 6 s: difesa +60% e ogni colpo incendia il bersaglio.', cost: ULT },
    passive: { id: 'pelle-dura', name: 'Pelle dura', desc: 'Subisce il 10% di danni in meno.' },
    skins: [
      { id: 'base', name: 'Grembiule di cuoio', rarity: 'comune', main: '#8a5a3b', second: '#4b5563', trim: '#d1a054', skin: '#e0ac7e' },
      { id: 'brace', name: 'Mastro di brace', rarity: 'rara', main: '#b5321f', second: '#2b2b2b', trim: '#ff9b3d', skin: '#c98d62', hat: 'elmo', glow: '#ff6a00' },
      { id: 'mithril', name: 'Fabbro di mithril', rarity: 'epica', main: '#c7d6e8', second: '#5f7fa8', trim: '#e8f4ff', skin: '#e9bf96', hat: 'corona', glow: '#9fd8ff' },
    ],
  },
  {
    id: 'lia',
    name: 'Lia',
    title: "l'Arciera",
    rarity: 'comune',
    role: 'Tiratore',
    lore: 'Non sbaglia un colpo da tre anni. Il quarto anno è stato complicato.',
    stats: { hp: 360, atk: 30, def: 12, spd: 4.4, rate: 1.4, range: 6.5, crit: 0.2 },
    attack: 'freccia',
    build: 'umano',
    hat: 'cappuccio',
    weapon: 'arco',
    skill: { id: 'raffica', name: 'Raffica', desc: 'Scocca un ventaglio di 5 frecce.', cost: 5 },
    ultimate: { id: 'pioggia', name: 'Pioggia di frecce', desc: 'Per 3 s piovono frecce su una grande area attorno al nemico più vicino.', cost: ULT },
    passive: { id: 'occhio', name: 'Occhio fino', desc: 'Probabilità di critico +15% (già inclusa).' },
    skins: [
      { id: 'base', name: 'Guardaboschi', rarity: 'comune', main: '#3f7d4a', second: '#6b4a2f', trim: '#c9b26b', skin: '#f1c7a0' },
      { id: 'autunno', name: 'Foglia d’autunno', rarity: 'rara', main: '#c4622d', second: '#5a3418', trim: '#f2c14e', skin: '#e8b48c' },
      { id: 'luna', name: 'Cacciatrice lunare', rarity: 'epica', main: '#3b4a8f', second: '#1c2246', trim: '#d6e2ff', skin: '#f4d4c0', hat: 'velo', glow: '#a9c4ff' },
    ],
  },
  {
    id: 'tobia',
    name: 'Tobia',
    title: 'lo Scudiero',
    rarity: 'comune',
    role: 'Difensore',
    lore: 'Il suo cavaliere è scappato al primo topo. Lo scudo è rimasto a lui.',
    stats: { hp: 640, atk: 24, def: 34, spd: 3.5, rate: 1.0, range: 1.4, crit: 0.05 },
    attack: 'mischia',
    build: 'robusto',
    hat: 'elmo',
    weapon: 'spada-scudo',
    skill: { id: 'carica', name: 'Carica con lo scudo', desc: 'Scatta in avanti travolgendo e spingendo via i nemici.', cost: 5 },
    ultimate: { id: 'muro', name: 'Muro di ferro', desc: 'Per 5 s attira tutti i nemici vicini e subisce il 70% di danni in meno.', cost: ULT },
    passive: { id: 'riparo', name: 'Riparo', desc: 'Blocca del tutto un colpo ogni 6 s.' },
    skins: [
      { id: 'base', name: 'Latta lucidata', rarity: 'comune', main: '#8d99a6', second: '#2f5d9e', trim: '#e7c45a', skin: '#efc39b' },
      { id: 'rosso', name: 'Guardia vermiglia', rarity: 'rara', main: '#9e2a2b', second: '#3a3a3a', trim: '#e9d8a6', skin: '#d9a47c' },
      { id: 'quercia', name: 'Scudo di quercia', rarity: 'epica', main: '#6d4c2f', second: '#2f6b3a', trim: '#a8d672', skin: '#e2b48d', hat: 'corna', glow: '#9be07a' },
    ],
  },
  {
    id: 'nina',
    name: 'Nina',
    title: "l'Erborista",
    rarity: 'comune',
    role: 'Supporto',
    lore: 'Sa curare tutto tranne la sua passione per i funghi strani.',
    stats: { hp: 380, atk: 22, def: 14, spd: 4.1, rate: 1.1, range: 5.5, crit: 0.05 },
    attack: 'dardo',
    build: 'piccolo',
    hat: 'chignon',
    weapon: 'bastone-fiori',
    skill: { id: 'pozione', name: 'Pozione verde', desc: 'Cura il 22% della vita a tutta la squadra, anche in panchina.', cost: 9 },
    ultimate: { id: 'giardino', name: 'Giardino segreto', desc: 'Fa fiorire un cerchio che cura molto e rallenta i nemici per 6 s.', cost: ULT },
    passive: { id: 'radici', name: 'Radici', desc: 'Rigenera l’1,5% della vita al secondo.' },
    skins: [
      { id: 'base', name: 'Camice di lino', rarity: 'comune', main: '#7fb069', second: '#f4f1de', trim: '#e07a5f', skin: '#f6d2b5' },
      { id: 'funghi', name: 'Regina dei funghi', rarity: 'rara', main: '#c1121f', second: '#fdf0d5', trim: '#ffffff', skin: '#efc6a6', hat: 'cappello-mago' },
      { id: 'fata', name: 'Fata dei rovi', rarity: 'epica', main: '#ff8fab', second: '#3a5a40', trim: '#ffe5ec', skin: '#ffd9c4', hat: 'orecchie', glow: '#ffb3c6' },
    ],
  },
  {
    id: 'grigio',
    name: 'Grigio',
    title: 'il Ladro',
    rarity: 'comune',
    role: 'Assassino',
    lore: 'Ha rubato una moneta a ogni mostro della Cripta. Ai mostri non è piaciuto.',
    stats: { hp: 340, atk: 30, def: 12, spd: 4.9, rate: 1.8, range: 1.3, crit: 0.15 },
    attack: 'mischia',
    build: 'umano',
    hat: 'cappuccio',
    weapon: 'pugnali',
    cape: true,
    skill: { id: 'ombra', name: "Passo d'ombra", desc: 'Appare alle spalle del nemico più vicino e lo pugnala per il doppio dei danni.', cost: 5 },
    ultimate: { id: 'lame', name: 'Mille lame', desc: 'Per 3 s turbina tra i nemici colpendo tutto attorno.', cost: ULT },
    passive: { id: 'furtivo', name: 'Furtivo', desc: 'Il primo colpo su un nemico illeso è sempre critico. Raccoglie il 30% di monete in più.' },
    skins: [
      { id: 'base', name: 'Mantello fumo', rarity: 'comune', main: '#4a4e69', second: '#22223b', trim: '#c9ada7', skin: '#e9c2a0' },
      { id: 'gatto', name: 'Gatto nero', rarity: 'rara', main: '#1b1b1e', second: '#3d3d45', trim: '#ffd23f', skin: '#d8b08c', hat: 'orecchie' },
      { id: 'carnevale', name: 'Arlecchino', rarity: 'epica', main: '#e63946', second: '#1d3557', trim: '#f1c40f', skin: '#f1d0b4', hat: 'piume', glow: '#ffd166' },
    ],
  },

  // ───────────── Rare ─────────────
  {
    id: 'selene',
    name: 'Selene',
    title: 'Strega dei Venti',
    rarity: 'rara',
    role: 'Mago',
    lore: 'Arriva sempre con un colpo di vento. Anche quando entra in cucina.',
    stats: { hp: 380, atk: 38, def: 14, spd: 4.5, rate: 1.0, range: 6, crit: 0.08 },
    attack: 'dardo',
    build: 'umano',
    hat: 'cappello-mago',
    weapon: 'bastone-vento',
    cape: true,
    skill: { id: 'tornado', name: 'Tornado', desc: 'Lancia un tornado che attraversa i nemici e li spinge via.', cost: 5 },
    ultimate: { id: 'tempesta', name: 'Tempesta', desc: 'Un fulmine rimbalza fra 8 nemici.', cost: ULT },
    passive: { id: 'brezza', name: 'Brezza', desc: 'Velocità di movimento +15%.' },
    skins: [
      { id: 'base', name: 'Cielo d’aprile', rarity: 'rara', main: '#5fa8d3', second: '#1b4965', trim: '#cae9ff', skin: '#f3d1bd' },
      { id: 'uragano', name: 'Occhio del ciclone', rarity: 'epica', main: '#2d3142', second: '#4f5d75', trim: '#bfc0c0', skin: '#e2b799', glow: '#9ad1ff' },
      { id: 'aurora', name: 'Aurora boreale', rarity: 'leggendaria', main: '#2ec4b6', second: '#3a0ca3', trim: '#ff9f1c', skin: '#f6d6c2', hat: 'aureola', glow: '#7cffcb' },
    ],
  },
  {
    id: 'ferro',
    name: 'Ferro',
    title: 'il Golem',
    rarity: 'rara',
    role: 'Difensore',
    lore: 'Costruito per sorvegliare una porta. La porta è crollata, lui no.',
    stats: { hp: 760, atk: 30, def: 30, spd: 3.2, rate: 0.8, range: 1.6, crit: 0.05 },
    attack: 'mischia',
    build: 'golem',
    hat: 'nessuno',
    weapon: 'pugni',
    skill: { id: 'razzo', name: 'Pugno a razzo', desc: 'Spara il pugno: danni pesanti e stordisce il primo nemico colpito.', cost: 6 },
    ultimate: { id: 'terremoto', name: 'Terremoto', desc: 'Tre onde d’urto sempre più grandi.', cost: ULT },
    passive: { id: 'massiccio', name: 'Massiccio', desc: 'Non viene spinto né stordito.' },
    skins: [
      { id: 'base', name: 'Pietra di cava', rarity: 'rara', main: '#8b8c89', second: '#5c5f58', trim: '#7ae7ff', skin: '#8b8c89' },
      { id: 'muschio', name: 'Golem di muschio', rarity: 'epica', main: '#5b6e4f', second: '#3f4a33', trim: '#c7f464', skin: '#5b6e4f', glow: '#c7f464' },
      { id: 'oro', name: 'Colosso d’oro', rarity: 'leggendaria', main: '#d4a017', second: '#8c6a0e', trim: '#fff1a8', skin: '#d4a017', glow: '#ffe066' },
    ],
  },
  {
    id: 'mira',
    name: 'Mira',
    title: 'la Domatrice',
    rarity: 'rara',
    role: 'Evocatore',
    lore: 'Parla con i lupi. I lupi, educatamente, rispondono.',
    stats: { hp: 420, atk: 26, def: 16, spd: 4.3, rate: 1.2, range: 5.5, crit: 0.08 },
    attack: 'freccia',
    build: 'umano',
    hat: 'piume',
    weapon: 'lancia',
    skill: { id: 'lupo', name: 'Richiamo', desc: 'Chiama un lupo che combatte con te per 12 s.', cost: 8 },
    ultimate: { id: 'branco', name: 'Il branco', desc: 'Chiama tre lupi feroci per 12 s.', cost: ULT },
    passive: { id: 'legame', name: 'Legame', desc: 'Le creature evocate fanno il 30% di danni in più.' },
    skins: [
      { id: 'base', name: 'Pelli di steppa', rarity: 'rara', main: '#a26a42', second: '#3d5a40', trim: '#e9d8a6', skin: '#c68c5d' },
      { id: 'neve', name: 'Lupa delle nevi', rarity: 'epica', main: '#e8eef2', second: '#8da9c4', trim: '#5bc0eb', skin: '#f2d5be', hat: 'orecchie', glow: '#bde0fe' },
      { id: 'notte', name: 'Notte di luna piena', rarity: 'leggendaria', main: '#2b2d42', second: '#8d99ae', trim: '#ef233c', skin: '#d9a77e', hat: 'corna', glow: '#ff4d6d' },
    ],
  },
  {
    id: 'pip',
    name: 'Pip',
    title: "l'Inventore",
    rarity: 'rara',
    role: 'Tiratore',
    lore: 'Ogni invenzione funziona. Prima o poi. Più o meno.',
    stats: { hp: 360, atk: 28, def: 14, spd: 4.2, rate: 1.6, range: 6, crit: 0.08 },
    attack: 'dardo',
    build: 'piccolo',
    hat: 'occhialoni',
    weapon: 'chiave',
    skill: { id: 'torretta', name: 'Torretta', desc: 'Piazza una torretta che spara da sola per 10 s.', cost: 8 },
    ultimate: { id: 'bomba', name: 'Bombona', desc: 'Lancia una bomba enorme che esplode dopo 1 s.', cost: ULT },
    passive: { id: 'ingegno', name: 'Ingegno', desc: 'Le abilità si ricaricano il 25% più in fretta.' },
    skins: [
      { id: 'base', name: 'Tuta da officina', rarity: 'rara', main: '#e9c46a', second: '#264653', trim: '#e76f51', skin: '#f4c9a8' },
      { id: 'vapore', name: 'Ingegnere a vapore', rarity: 'epica', main: '#8c5e3c', second: '#3b2f2f', trim: '#d4a373', skin: '#e8b996', hat: 'cuoco', glow: '#ffb703' },
      { id: 'neon', name: 'Pip 3000', rarity: 'leggendaria', main: '#1a1a2e', second: '#16213e', trim: '#00f5d4', skin: '#f1c8ab', glow: '#00f5d4' },
    ],
  },
  {
    id: 'ada',
    name: 'Suor Ada',
    title: 'la Custode',
    rarity: 'rara',
    role: 'Supporto',
    lore: 'Custodisce le campane della Cripta. Le suona sulla testa dei mostri.',
    stats: { hp: 520, atk: 26, def: 24, spd: 3.8, rate: 1.0, range: 1.6, crit: 0.05 },
    attack: 'mischia',
    build: 'umano',
    hat: 'velo',
    weapon: 'mazza-sacra',
    skill: { id: 'benedizione', name: 'Benedizione', desc: 'Si avvolge in uno scudo pari al 35% della vita per 6 s.', cost: 7 },
    ultimate: { id: 'luce', name: 'Luce sacra', desc: 'Un’esplosione di luce che ferisce i nemici attorno e cura la squadra del 30%.', cost: ULT },
    passive: { id: 'fede', name: 'Fede', desc: 'Una volta per discesa torna in piedi con il 40% della vita.' },
    skins: [
      { id: 'base', name: 'Abito del chiostro', rarity: 'rara', main: '#f8f9fa', second: '#343a40', trim: '#ffd166', skin: '#f2cdb0' },
      { id: 'campana', name: 'Campanara', rarity: 'epica', main: '#6a4c93', second: '#1d1d1d', trim: '#ffca3a', skin: '#e9b896', glow: '#ffe28a' },
      { id: 'serafino', name: 'Serafina', rarity: 'leggendaria', main: '#fff8e7', second: '#ffd6a5', trim: '#ffb703', skin: '#f6d6c0', hat: 'aureola', glow: '#fff1a8' },
    ],
  },

  // ───────────── Epiche ─────────────
  {
    id: 'vesper',
    name: 'Vesper',
    title: 'Lama di Sangue',
    rarity: 'epica',
    role: 'Assassino',
    lore: 'Non dorme di giorno. Non dorme nemmeno di notte. Non chiedetele perché.',
    stats: { hp: 430, atk: 40, def: 16, spd: 4.8, rate: 1.5, range: 1.5, crit: 0.12 },
    attack: 'mischia',
    build: 'umano',
    hat: 'chignon',
    weapon: 'falce',
    cape: true,
    skill: { id: 'squarcio', name: 'Squarcio', desc: 'Attraversa i nemici in linea retta: danni e sanguinamento.', cost: 5 },
    ultimate: { id: 'sete', name: 'Sete', desc: 'Per 6 s: furto di vita 50% e velocità d’attacco +50%.', cost: ULT },
    passive: { id: 'vampira', name: 'Vampira', desc: 'Recupera il 10% dei danni inflitti.' },
    skins: [
      { id: 'base', name: 'Velluto cremisi', rarity: 'epica', main: '#7b1e2b', second: '#1a1a1a', trim: '#e5e5e5', skin: '#f0e0d6' },
      { id: 'rosa', name: 'Rosa nera', rarity: 'leggendaria', main: '#231942', second: '#5e548e', trim: '#e0b1cb', skin: '#efe2da', hat: 'corona', glow: '#e0b1cb' },
      { id: 'aurora', name: 'Contessa dell’alba', rarity: 'leggendaria', main: '#ffb4a2', second: '#6d6875', trim: '#ffe5d9', skin: '#f6e3d7', hat: 'velo', glow: '#ffcdb2' },
    ],
  },
  {
    id: 'orso',
    name: 'Orso Bianco',
    title: 'il Gelido',
    rarity: 'epica',
    role: 'Mago',
    lore: 'Viene dal nord. Ha portato il nord con sé.',
    stats: { hp: 480, atk: 36, def: 20, spd: 3.8, rate: 0.9, range: 6, crit: 0.06 },
    attack: 'dardo',
    build: 'robusto',
    hat: 'orecchie',
    weapon: 'bastone-ghiaccio',
    skill: { id: 'lancia-gelo', name: 'Lancia di gelo', desc: 'Una lancia di ghiaccio che trafigge e congela per 1,5 s.', cost: 5 },
    ultimate: { id: 'inverno', name: 'Inverno', desc: 'Congela per 3 s tutti i nemici in un grande raggio.', cost: ULT },
    passive: { id: 'brina', name: 'Brina', desc: 'I colpi rallentano i nemici del 30%.' },
    skins: [
      { id: 'base', name: 'Pelliccia polare', rarity: 'epica', main: '#f1faee', second: '#a8dadc', trim: '#457b9d', skin: '#f1faee', glow: '#bde0fe' },
      { id: 'bufera', name: 'Bufera', rarity: 'epica', main: '#adb5bd', second: '#495057', trim: '#e9ecef', skin: '#ced4da' },
      { id: 'cristallo', name: 'Re di cristallo', rarity: 'leggendaria', main: '#90e0ef', second: '#0077b6', trim: '#caf0f8', skin: '#e0fbfc', hat: 'corona', glow: '#48cae4' },
    ],
  },
  {
    id: 'kaito',
    name: 'Kaito',
    title: 'Ombra del Fulmine',
    rarity: 'epica',
    role: 'Guerriero',
    lore: 'Si muove così in fretta che il tuono arriva sempre dopo di lui.',
    stats: { hp: 440, atk: 38, def: 18, spd: 5.0, rate: 1.3, range: 1.6, crit: 0.1 },
    attack: 'mischia',
    build: 'umano',
    hat: 'bandana',
    weapon: 'katana',
    skill: { id: 'lampo', name: 'Lampo', desc: 'Salta di nemico in nemico, fino a 3, colpendoli.', cost: 5 },
    ultimate: { id: 'mille-fulmini', name: 'Mille fulmini', desc: 'Un fulmine colpisce ogni nemico entro 9 caselle.', cost: ULT },
    passive: { id: 'scarica', name: 'Scarica', desc: 'Ogni 4° colpo rilascia un fulmine che rimbalza su 3 nemici.' },
    skins: [
      { id: 'base', name: 'Viandante', rarity: 'epica', main: '#3d405b', second: '#81b29a', trim: '#f2cc8f', skin: '#eac4a3' },
      { id: 'tuono', name: 'Dio del tuono', rarity: 'leggendaria', main: '#14213d', second: '#fca311', trim: '#e5e5e5', skin: '#e0b48f', hat: 'corna', glow: '#fca311' },
      { id: 'sakura', name: 'Petalo di ciliegio', rarity: 'leggendaria', main: '#ffafcc', second: '#ffffff', trim: '#cdb4db', skin: '#f6dcc8', hat: 'chignon', glow: '#ffc8dd' },
    ],
  },
  {
    id: 'fiamma',
    name: 'Mamma Fiamma',
    title: 'Cuoca da Battaglia',
    rarity: 'epica',
    role: 'Supporto',
    lore: 'Nessuno lascia la sua tavola affamato. Nemmeno i mostri, che diventano il pranzo.',
    stats: { hp: 560, atk: 30, def: 22, spd: 3.7, rate: 1.0, range: 1.7, crit: 0.06 },
    attack: 'mischia',
    build: 'robusto',
    hat: 'cuoco',
    weapon: 'padella',
    skill: { id: 'padella', name: 'Padella rovente', desc: 'Un ventaglio di fuoco davanti a sé che brucia i nemici.', cost: 5 },
    ultimate: { id: 'banchetto', name: 'Banchetto', desc: 'Cura il 50% a tutta la squadra e dà +30% di attacco per 8 s.', cost: ULT },
    passive: { id: 'spuntino', name: 'Spuntino', desc: 'I nemici sconfitti lasciano cibo il doppio delle volte.' },
    skins: [
      { id: 'base', name: 'Grembiule a quadri', rarity: 'epica', main: '#e63946', second: '#f1faee', trim: '#ffb703', skin: '#e9b58e' },
      { id: 'pizza', name: 'Pizzaiola', rarity: 'epica', main: '#2a9d8f', second: '#ffffff', trim: '#e76f51', skin: '#e2a679' },
      { id: 'stellata', name: 'Tre stelle', rarity: 'leggendaria', main: '#1d1d1d', second: '#f8f8f8', trim: '#ffd700', skin: '#edc09b', glow: '#ffd700' },
    ],
  },

  // ───────────── Leggendarie ─────────────
  {
    id: 'corvo',
    name: 'Re Corvo',
    title: 'il Negromante',
    rarity: 'leggendaria',
    role: 'Evocatore',
    lore: 'Regnava sulla Cripta prima che fosse una cripta. Rivuole il trono, e un po’ di compagnia.',
    stats: { hp: 470, atk: 34, def: 18, spd: 4.0, rate: 1.0, range: 6, crit: 0.08 },
    attack: 'dardo',
    build: 'umano',
    hat: 'corona',
    weapon: 'scettro-ossa',
    cape: true,
    skill: { id: 'risveglio', name: 'Risveglio', desc: 'Due scheletri escono dal terreno e combattono per lui per 14 s.', cost: 8 },
    ultimate: { id: 'esercito', name: "Esercito d'ossa", desc: 'Per 10 s ogni nemico sconfitto torna in vita come alleato, e ne evoca subito quattro.', cost: ULT },
    passive: { id: 'anima', name: 'Raccolta di anime', desc: 'Ogni nemico sconfitto gli restituisce il 3% della vita.' },
    skins: [
      { id: 'base', name: 'Piume di corvo', rarity: 'leggendaria', main: '#1b1b2f', second: '#3a3a5a', trim: '#9b5de5', skin: '#d8d4cf', glow: '#9b5de5' },
      { id: 'osso', name: 'Re d’avorio', rarity: 'leggendaria', main: '#e9e3d5', second: '#4a3f35', trim: '#c9a227', skin: '#efe9dd', glow: '#f3d36b' },
      { id: 'smeraldo', name: 'Fuoco fatuo', rarity: 'leggendaria', main: '#0b3d2e', second: '#1b4332', trim: '#52ffa8', skin: '#cfe1d6', hat: 'corna', glow: '#52ffa8' },
    ],
  },
  {
    id: 'astra',
    name: 'Astra',
    title: 'Tessitrice di Stelle',
    rarity: 'leggendaria',
    role: 'Mago',
    lore: 'Ha cucito il cielo notturno. Le è avanzato un po’ di filo.',
    stats: { hp: 420, atk: 42, def: 16, spd: 4.3, rate: 1.1, range: 6.5, crit: 0.1 },
    attack: 'dardo',
    build: 'umano',
    hat: 'aureola',
    weapon: 'globo',
    cape: true,
    skill: { id: 'stella', name: 'Stella cadente', desc: 'Fa cadere una stella sul nemico più vicino: grande esplosione.', cost: 6 },
    ultimate: { id: 'supernova', name: 'Supernova', desc: 'Ferma il tempo per 3 s ai nemici, poi tutto esplode.', cost: ULT },
    passive: { id: 'polvere', name: 'Polvere di stelle', desc: 'I suoi dardi attraversano tutti i nemici.' },
    skins: [
      { id: 'base', name: 'Mantello notturno', rarity: 'leggendaria', main: '#22223b', second: '#4a4e69', trim: '#f2e9e4', skin: '#f5dccb', glow: '#c8b6ff' },
      { id: 'sole', name: 'Figlia del sole', rarity: 'leggendaria', main: '#ff9e00', second: '#ff6d00', trim: '#fff3b0', skin: '#f3c9a8', glow: '#ffd000' },
      { id: 'nebulosa', name: 'Nebulosa', rarity: 'leggendaria', main: '#7209b7', second: '#3a0ca3', trim: '#4cc9f0', skin: '#efd3c7', hat: 'corona', glow: '#f72585' },
    ],
  },
  {
    id: 'ignazio',
    name: 'Ignazio',
    title: 'il Draghetto',
    rarity: 'leggendaria',
    role: 'Guerriero',
    lore: 'Piccolo per essere un drago. Enorme per essere un problema.',
    stats: { hp: 600, atk: 36, def: 24, spd: 4.0, rate: 1.0, range: 1.8, crit: 0.08 },
    attack: 'mischia',
    build: 'drago',
    hat: 'cresta',
    weapon: 'artigli',
    skill: { id: 'soffio', name: 'Soffio', desc: 'Sputa fuoco davanti a sé per 1,5 s.', cost: 6 },
    ultimate: { id: 'forma-drago', name: 'Forma di drago', desc: 'Per 8 s diventa enorme: vita extra, danni +60% e ogni colpo esplode.', cost: ULT },
    passive: { id: 'scaglie', name: 'Scaglie', desc: 'Immune alle bruciature e il 15% di danni in meno.' },
    skins: [
      { id: 'base', name: 'Drago di brace', rarity: 'leggendaria', main: '#e85d04', second: '#ffba08', trim: '#370617', skin: '#e85d04', glow: '#ff7b00' },
      { id: 'smeraldo', name: 'Drago di giada', rarity: 'leggendaria', main: '#2d6a4f', second: '#95d5b2', trim: '#081c15', skin: '#2d6a4f', glow: '#74c69d' },
      { id: 'abisso', name: 'Drago dell’abisso', rarity: 'leggendaria', main: '#240046', second: '#9d4edd', trim: '#10002b', skin: '#240046', glow: '#c77dff' },
    ],
  },
];

export const HERO_BY_ID: Record<string, HeroDef> = Object.fromEntries(HEROES.map((h) => [h.id, h]));

export function heroById(id: string): HeroDef {
  const h = HERO_BY_ID[id];
  if (!h) throw new Error(`Eroe sconosciuto: ${id}`);
  return h;
}

export function skinOf(hero: HeroDef, skinId: string): Skin {
  return hero.skins.find((s) => s.id === skinId) ?? hero.skins[0];
}

export const MAX_STARS = 5;
/** copie in più necessarie per passare da n stelle a n+1 */
export const COPIES_FOR_STAR = [0, 1, 2, 3, 5];

/** moltiplicatore di vita e attacco per numero di stelle */
export function starMul(stars: number): number {
  return 1 + 0.12 * (stars - 1);
}

export function effectiveStats(hero: HeroDef, stars: number): Stats {
  const m = starMul(stars);
  const s = { ...hero.stats };
  s.hp = Math.round(s.hp * m);
  s.atk = Math.round(s.atk * m);
  s.def = Math.round(s.def * (1 + 0.06 * (stars - 1)));
  if (hero.passive.id === 'brezza') s.spd *= 1.15;
  return s;
}
