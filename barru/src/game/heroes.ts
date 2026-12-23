// Gli eroi: statistiche, abilità, passive e skin. Tutti dati: il combattimento li interpreta in combat.ts.
import { CAT_TECHS, UNIQUES, UNIQUE_BY_ID } from './uniques';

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
/** taglio dell'abito sul busto: rende ogni eroe riconoscibile a colpo d'occhio */
export type Chest = 'grembiule' | 'cotta' | 'giaco' | 'corsetto' | 'saio' | 'veste-rune' | 'pelli' | 'kimono' | 'cappotto' | 'regale' | 'piumino' | 'felpa';
/** segni sul viso */
export type Face = 'cicatrice' | 'pittura' | 'trucco' | 'benda' | 'baffi' | 'rughe' | 'sorriso' | 'barbetta' | 'orecchini'
  /** viso più fine: ciglia lunghe, sopracciglia sottili, labbra e mento delicato */
  | 'dolce';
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
  | 'cresta'
  | 'elmo-chiuso'
  | 'corona-spine'
  | 'pelle-lupo'
  | 'cilindro'
  | 'parka'
  /** occhiali da vista alzati sulla testa (il colore della montatura è trim) */
  | 'occhiali';

/** Pezzi di equipaggiamento in più, per rendere ogni eroe e skin riconoscibile. */
export type Extra =
  | 'spallacci'
  | 'spine'
  | 'mantello'
  | 'pelliccia'
  | 'teschi'
  | 'catene'
  | 'rune'
  | 'candele'
  | 'maschera'
  | 'gonna'
  | 'tabarro'
  | 'libro'
  | 'fiale'
  | 'faretra'
  | 'ali-ossa'
  | 'barba'
  | 'borsa'
  /** lacci bianchi del cappuccio della felpa */
  | 'lacci';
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
  | 'artigli'
  | 'tridente'
  | 'ascia'
  | 'liuto'
  | 'balestra'
  | 'ventaglio'
  /** il Maglio di Ottone: una serratura di bronzo sul manico */
  | 'serratura'
  /** a mani nude (solo per gli NPC) */
  | 'nessuna';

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
  /** occhi luminosi */
  eyes?: string;
  extras?: Extra[];
  /** montatura degli occhiali (cappello "occhiali") e stemma della felpa */
  specs?: string;
  badge?: string;
}

/** forma dei capelli */
export type HairStyle = 'corti' | 'lunghi' | 'coda' | 'spinosi' | 'ricci' | 'selvaggi' | 'rasati' | 'chignon' | 'boccoli';
/** capelli e colore degli occhi: chi non li ha prende quelli fissi del suo eroe */
export interface HairLook {
  hair: HairStyle;
  color: string;
  iris: string;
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
  chest?: Chest;
  face?: Face[];
  /** gambe più lunghe (1 = normale) */
  tall?: number;
  /** capelli e occhi propri (per gli NPC costruiti su un eroe) */
  look?: HairLook;
  hat: Hat;
  weapon: Weapon;
  cape?: boolean;
  outfit?: Extra[];
  /** l'attacco base colpisce anche i nemici attorno al bersaglio (raggio, frazione del danno) */
  area?: { r: number; mul: number };
  /** il terzo colpo della combo è una tecnica tutta sua (id di una tecnica in HERO_KITS) */
  finisher?: string;
  skill: Ability;
  ultimate: Ability;
  passive: { id: string; name: string; desc: string };
  skins: Skin[];
}

const ULT = 100;

export const HEROES: HeroDef[] = [
  // l'unico eroe che si gioca: gli altri restano solo come aspetto degli abitanti
  {
    id: 'barru',
    area: { r: 2, mul: 0.65 },
    name: 'Barrù',
    title: 'L’eroe di Pietranera',
    rarity: 'leggendaria',
    role: 'Guerriero',
    lore: 'Undici volte ha salvato la valle. La dodicesima non se la ricorda.',
    stats: { hp: 760, atk: 46, def: 30, spd: 3.8, rate: 0.95, range: 1.6, crit: 0.08 },
    attack: 'mischia',
    build: 'robusto',
    chest: 'cappotto',
    hat: 'nessuno',
    weapon: 'martello',
    outfit: ['barba'],
    skill: { id: 'incudine', name: "Colpo d'incudine", desc: 'Colpisce il suolo: danni ad area e stordisce i nemici vicini per 1,2 s.', cost: 6 },
    ultimate: { id: 'terremoto', name: 'Terremoto', desc: 'Tre onde d’urto sempre più grandi.', cost: ULT },
    passive: { id: 'pelle-dura', name: 'Pelle dura', desc: 'Subisce il 10% di danni in meno.' },
    skins: [{ id: 'base', name: 'Pelle e jeans', rarity: 'leggendaria', main: '#3d3e46', second: '#4a5064', trim: '#c9ced6', skin: '#e0ab86' }],
  },
  // chi gioca in due accanto a Barrù
  {
    id: 'isotta',
    area: { r: 2, mul: 0.65 },
    name: 'Isotta',
    title: 'Comandante della guardia',
    rarity: 'leggendaria',
    role: 'Guerriero',
    lore: 'Quella notte è uscita dalla finestra, non dalla porta: dalla porta passava la paura.',
    stats: { hp: 700, atk: 46, def: 28, spd: 4, rate: 1, range: 1.6, crit: 0.1 },
    attack: 'mischia',
    build: 'umano',
    chest: 'cappotto',
    hat: 'nessuno',
    weapon: 'spada-scudo',
    skill: { id: 'incudine', name: 'Carica della guardia', desc: 'Colpisce il suolo: danni ad area e stordisce i nemici vicini per 1,2 s.', cost: 6 },
    ultimate: { id: 'terremoto', name: 'A me la guardia!', desc: 'Tre onde d’urto sempre più grandi.', cost: ULT },
    passive: { id: 'pelle-dura', name: 'Pelle dura', desc: 'Subisce il 10% di danni in meno.' },
    skins: [{ id: 'base', name: 'Divisa', rarity: 'leggendaria', main: '#4a5a7a', second: '#262e3e', trim: '#d8c070', skin: '#c08a68' }],
  },
  // ───────────── Comuni ─────────────
  {
    id: 'bruno',
    area: { r: 1.9, mul: 0.65 },
    name: 'Bruno',
    title: 'Fabbro della Cripta',
    rarity: 'comune',
    role: 'Guerriero',
    lore: 'Ha forgiato le porte della Cripta. Ora vuole sapere chi le ha sfondate.',
    stats: { hp: 520, atk: 34, def: 24, spd: 3.6, rate: 0.9, range: 1.5, crit: 0.05 },
    attack: 'mischia',
    build: 'robusto',
    chest: 'grembiule',
    face: ['cicatrice'],
    hat: 'bandana',
    weapon: 'martello',
    outfit: ['tabarro', 'spallacci', 'pelliccia', 'barba'],
    skill: { id: 'incudine', name: "Colpo d'incudine", desc: 'Colpisce il suolo: danni ad area e stordisce i nemici vicini per 1,2 s.', cost: 6 },
    ultimate: { id: 'forgia', name: 'Forgia ardente', desc: 'Per 6 s: difesa +60% e ogni colpo incendia il bersaglio.', cost: ULT },
    passive: { id: 'pelle-dura', name: 'Pelle dura', desc: 'Subisce il 10% di danni in meno.' },
    skins: [
      { id: 'base', name: 'Cuoio e Fuliggine', rarity: 'comune', main: '#5a3a28', second: '#2e2a2b', trim: '#8a8f98', skin: '#c08a68' },
      { id: 'brace', name: 'Mastro di Brace', rarity: 'rara', main: '#3a1e18', second: '#1c1517', trim: '#ff7a1a', skin: '#a8734f', hat: 'elmo', glow: '#ff5a00', extras: ['rune'] },
      { id: 'mithril', name: 'Ferro Funebre', rarity: 'epica', main: '#3d4250', second: '#15161c', trim: '#9fb3c8', skin: '#b9a89a', hat: 'elmo-chiuso', glow: '#7fd6ff', eyes: '#7fd6ff', extras: ['spine', 'mantello', 'catene'] },
    ],
  },
  {
    id: 'lia',
    name: 'Ysolde',
    title: 'Cacciatrice di Spettri',
    rarity: 'comune',
    role: 'Tiratore',
    lore: "Le sue frecce trapassano la carne, e anche quello che c'è dopo.",
    stats: { hp: 360, atk: 30, def: 12, spd: 4.4, rate: 1.4, range: 6.5, crit: 0.2 },
    attack: 'freccia',
    build: 'umano',
    chest: 'giaco',
    face: ['pittura'],
    tall: 1.1,
    hat: 'cappuccio',
    weapon: 'arco',
    outfit: ['mantello', 'faretra'],
    skill: { id: 'raffica', name: 'Raffica', desc: 'Scocca un ventaglio di 5 frecce.', cost: 5 },
    ultimate: { id: 'pioggia', name: 'Pioggia di frecce', desc: 'Per 3 s piovono frecce su una grande area attorno al nemico più vicino.', cost: ULT },
    passive: { id: 'occhio', name: 'Occhio fino', desc: 'Probabilità di critico +15% (già inclusa).' },
    skins: [
      { id: 'base', name: 'Grigio di Brughiera', rarity: 'comune', main: '#3c4a3a', second: '#2a231e', trim: '#8f8064', skin: '#d6b49a' },
      { id: 'autunno', name: 'Foglia Morta', rarity: 'rara', main: '#5e2f1c', second: '#241712', trim: '#b88a3c', skin: '#c99a7c', extras: ['maschera'] },
      { id: 'luna', name: 'Velo di Luna Nera', rarity: 'epica', main: '#1f2238', second: '#0d0e1a', trim: '#b9c6ff', skin: '#d8c8c0', hat: 'velo', glow: '#8fa6ff', eyes: '#b9c6ff' },
    ],
  },
  {
    id: 'tobia',
    area: { r: 1.3, mul: 0.45 },
    name: 'Thorne',
    title: 'lo Scudo Infranto',
    rarity: 'comune',
    role: 'Difensore',
    lore: 'Il suo ordine è caduto la prima notte. Lui è rimasto in piedi, e non ha intenzione di smettere.',
    stats: { hp: 640, atk: 24, def: 34, spd: 3.5, rate: 1.0, range: 1.4, crit: 0.05 },
    attack: 'mischia',
    build: 'robusto',
    chest: 'cotta',
    face: ['cicatrice'],
    hat: 'elmo',
    weapon: 'spada-scudo',
    outfit: ['spallacci', 'tabarro'],
    skill: { id: 'carica', name: 'Carica con lo scudo', desc: 'Scatta in avanti travolgendo e spingendo via i nemici.', cost: 5 },
    ultimate: { id: 'muro', name: 'Muro di ferro', desc: 'Per 5 s attira tutti i nemici vicini e subisce il 70% di danni in meno.', cost: ULT },
    passive: { id: 'riparo', name: 'Riparo', desc: 'Blocca del tutto un colpo ogni 6 s.' },
    skins: [
      { id: 'base', name: 'Cotta Arrugginita', rarity: 'comune', main: '#5d5f63', second: '#3a2a24', trim: '#8b5a2b', skin: '#c9a183' },
      { id: 'rosso', name: 'Guardia Vermiglia', rarity: 'rara', main: '#4a0f14', second: '#1d1a1b', trim: '#b89b5e', skin: '#b98d70', extras: ['mantello'] },
      { id: 'quercia', name: 'Custode dei Rovi', rarity: 'epica', main: '#2f2a1e', second: '#23331f', trim: '#7fae4a', skin: '#a88b6e', hat: 'corna', glow: '#8fd14f', eyes: '#b6f45a', extras: ['spine', 'rune'] },
    ],
  },
  {
    id: 'nina',
    name: 'Belladonna',
    title: 'Strega delle Radici',
    rarity: 'comune',
    role: 'Supporto',
    lore: 'Cura ogni ferita con le erbe delle tombe. Meglio non chiedere quali tombe.',
    stats: { hp: 380, atk: 22, def: 14, spd: 4.1, rate: 1.1, range: 5.5, crit: 0.05 },
    attack: 'dardo',
    build: 'piccolo',
    chest: 'corsetto',
    face: ['trucco'],
    hat: 'chignon',
    weapon: 'bastone-fiori',
    outfit: ['gonna', 'fiale'],
    skill: { id: 'pozione', name: 'Pozione verde', desc: 'Cura il 22% della vita a tutta la squadra, anche in panchina.', cost: 9 },
    ultimate: { id: 'giardino', name: 'Giardino segreto', desc: 'Fa fiorire un cerchio che cura molto e rallenta i nemici per 6 s.', cost: ULT },
    passive: { id: 'radici', name: 'Radici', desc: 'Rigenera l’1,5% della vita al secondo.' },
    skins: [
      { id: 'base', name: 'Erbe di Cimitero', rarity: 'comune', main: '#3e4a2e', second: '#2a2420', trim: '#9c6b8a', skin: '#d8c0a8' },
      { id: 'funghi', name: 'Regina dei Funghi Neri', rarity: 'rara', main: '#4a1420', second: '#1e1a16', trim: '#d8cbb0', skin: '#c9ad98', hat: 'cappello-mago', extras: ['candele'] },
      { id: 'fata', name: 'Fata dei Rovi Morti', rarity: 'epica', main: '#2a1a2e', second: '#1a2a1e', trim: '#c77dff', skin: '#cfc0d0', hat: 'corona-spine', glow: '#b77dff', eyes: '#d8a8ff', extras: ['ali-ossa'] },
    ],
  },
  {
    id: 'grigio',
    name: 'Vex',
    title: 'il Ladro di Tombe',
    rarity: 'comune',
    role: 'Assassino',
    lore: 'Ha derubato ogni re sepolto nella Cripta. Qualcuno se n’è accorto.',
    stats: { hp: 340, atk: 30, def: 12, spd: 4.9, rate: 1.8, range: 1.3, crit: 0.15 },
    attack: 'mischia',
    build: 'umano',
    chest: 'giaco',
    face: ['benda'],
    tall: 1.05,
    hat: 'cappuccio',
    weapon: 'pugnali',
    outfit: ['mantello', 'maschera'],
    cape: true,
    skill: { id: 'ombra', name: "Passo d'ombra", desc: 'Appare alle spalle del nemico più vicino e lo pugnala per il doppio dei danni.', cost: 5 },
    ultimate: { id: 'lame', name: 'Mille lame', desc: 'Per 3 s turbina tra i nemici colpendo tutto attorno.', cost: ULT },
    passive: { id: 'furtivo', name: 'Furtivo', desc: 'Il primo colpo su un nemico illeso è sempre critico. Raccoglie il 30% di monete in più.' },
    skins: [
      { id: 'base', name: 'Mantello di Fumo', rarity: 'comune', main: '#2c2e36', second: '#15161b', trim: '#6f6a64', skin: '#c9a88e' },
      { id: 'gatto', name: 'Gatto del Sepolcro', rarity: 'rara', main: '#121214', second: '#24242a', trim: '#d4b43c', skin: '#b8957a', hat: 'orecchie', eyes: '#ffd23f' },
      { id: 'carnevale', name: 'Giullare Funesto', rarity: 'epica', main: '#5a0f1a', second: '#141019', trim: '#c9a227', skin: '#e8dccc', hat: 'piume', glow: '#c9a227', eyes: '#ff3b3b', extras: ['catene'] },
    ],
  },

  // ───────────── Rare ─────────────
  {
    id: 'selene',
    name: 'Selene',
    title: 'Strega dei Venti Neri',
    rarity: 'rara',
    role: 'Mago',
    lore: 'Quando arriva lei, le candele si spengono. Tutte insieme.',
    stats: { hp: 380, atk: 38, def: 14, spd: 4.5, rate: 1.0, range: 6, crit: 0.08 },
    attack: 'dardo',
    build: 'umano',
    chest: 'veste-rune',
    face: ['trucco'],
    tall: 1.08,
    hat: 'cappello-mago',
    weapon: 'bastone-vento',
    outfit: ['gonna', 'mantello'],
    cape: true,
    skill: { id: 'tornado', name: 'Tornado', desc: 'Lancia un tornado che attraversa i nemici e li spinge via.', cost: 5 },
    ultimate: { id: 'tempesta', name: 'Tempesta', desc: 'Un fulmine rimbalza fra 8 nemici.', cost: ULT },
    passive: { id: 'brezza', name: 'Brezza', desc: 'Velocità di movimento +15%.' },
    skins: [
      { id: 'base', name: 'Tempesta Grigia', rarity: 'rara', main: '#2a3a4a', second: '#141c26', trim: '#9fc4d8', skin: '#d4c0b4' },
      { id: 'uragano', name: 'Occhio del Ciclone', rarity: 'epica', main: '#1d1f26', second: '#3a3f4d', trim: '#c0c8d0', skin: '#c4ae9e', glow: '#8fd1ff', eyes: '#8fd1ff', extras: ['rune'] },
      { id: 'aurora', name: 'Aurora Spettrale', rarity: 'leggendaria', main: '#0f2a2a', second: '#1a0f2e', trim: '#5cffd0', skin: '#cfe0dc', hat: 'aureola', glow: '#5cffd0', eyes: '#5cffd0', extras: ['rune', 'catene'] },
    ],
  },
  {
    id: 'ferro',
    area: { r: 1.6, mul: 0.55 },
    name: 'Lapide',
    title: 'il Golem Sepolcrale',
    rarity: 'rara',
    role: 'Difensore',
    lore: 'Fatto con le pietre tombali dei cavalieri caduti. Ne porta ancora incisi i nomi.',
    stats: { hp: 760, atk: 30, def: 30, spd: 3.2, rate: 0.8, range: 1.6, crit: 0.05 },
    attack: 'mischia',
    build: 'golem',
    hat: 'nessuno',
    weapon: 'pugni',
    skill: { id: 'razzo', name: 'Pugno a razzo', desc: 'Spara il pugno: danni pesanti e stordisce il primo nemico colpito.', cost: 6 },
    ultimate: { id: 'terremoto', name: 'Terremoto', desc: 'Tre onde d’urto sempre più grandi.', cost: ULT },
    passive: { id: 'massiccio', name: 'Massiccio', desc: 'Non viene spinto né stordito.' },
    skins: [
      { id: 'base', name: 'Pietra Tombale', rarity: 'rara', main: '#5f6066', second: '#3c3d42', trim: '#6fe3ff', skin: '#5f6066' },
      { id: 'muschio', name: 'Muschio dei Morti', rarity: 'epica', main: '#3f4a37', second: '#2a3126', trim: '#b6f45a', skin: '#3f4a37', glow: '#b6f45a' },
      { id: 'oro', name: "Colosso d'Ossidiana", rarity: 'leggendaria', main: '#1b1820', second: '#2e2733', trim: '#ff6a2a', skin: '#1b1820', glow: '#ff6a2a' },
    ],
  },
  {
    id: 'mira',
    name: 'Fenra',
    title: 'Signora dei Lupi',
    rarity: 'rara',
    role: 'Evocatore',
    lore: 'È cresciuta con i lupi delle tombe. Ha imparato a cacciare prima che a parlare.',
    stats: { hp: 420, atk: 26, def: 16, spd: 4.3, rate: 1.2, range: 5.5, crit: 0.08 },
    attack: 'freccia',
    build: 'umano',
    chest: 'pelli',
    face: ['pittura'],
    tall: 1.06,
    hat: 'pelle-lupo',
    weapon: 'lancia',
    outfit: ['pelliccia', 'teschi'],
    skill: { id: 'lupo', name: 'Richiamo', desc: 'Chiama un lupo che combatte con te per 12 s.', cost: 8 },
    ultimate: { id: 'branco', name: 'Il branco', desc: 'Chiama tre lupi feroci per 12 s.', cost: ULT },
    passive: { id: 'legame', name: 'Legame', desc: 'Le creature evocate fanno il 30% di danni in più.' },
    skins: [
      { id: 'base', name: 'Pelli di Steppa', rarity: 'rara', main: '#4a3426', second: '#2b3226', trim: '#cbb994', skin: '#b38667' },
      { id: 'neve', name: "Lupa d'Inverno", rarity: 'epica', main: '#c9ced4', second: '#4e5d6e', trim: '#7fc8ff', skin: '#d8c6b8', glow: '#9fd8ff', eyes: '#9fd8ff' },
      { id: 'notte', name: 'Luna di Sangue', rarity: 'leggendaria', main: '#1d1a22', second: '#3a3442', trim: '#d1213a', skin: '#b8927a', hat: 'corna', glow: '#ff3355', eyes: '#ff3355', extras: ['spine'] },
    ],
  },
  {
    id: 'pip',
    area: { r: 1.3, mul: 0.5 },
    name: 'Malachia',
    title: "l'Artefice Folle",
    rarity: 'rara',
    role: 'Tiratore',
    lore: 'Le sue macchine vanno a ingranaggi, vapore e qualche anima intrappolata.',
    stats: { hp: 360, atk: 28, def: 14, spd: 4.2, rate: 1.6, range: 6, crit: 0.08 },
    attack: 'dardo',
    build: 'piccolo',
    chest: 'cappotto',
    face: ['baffi'],
    hat: 'occhialoni',
    weapon: 'chiave',
    outfit: ['tabarro', 'fiale'],
    skill: { id: 'torretta', name: 'Torretta', desc: 'Piazza una torretta che spara da sola per 10 s.', cost: 8 },
    ultimate: { id: 'bomba', name: 'Bombona', desc: 'Lancia una bomba enorme che esplode dopo 1 s.', cost: ULT },
    passive: { id: 'ingegno', name: 'Ingegno', desc: 'Le abilità si ricaricano il 25% più in fretta.' },
    skins: [
      { id: 'base', name: "Grembiule d'Ottone", rarity: 'rara', main: '#4a3a24', second: '#23262a', trim: '#b8863b', skin: '#c9a48a' },
      { id: 'vapore', name: 'Vapore Nero', rarity: 'epica', main: '#2e2420', second: '#171313', trim: '#d49a4a', skin: '#b89478', hat: 'cilindro', glow: '#ffaa33', extras: ['catene'] },
      { id: 'neon', name: 'Macchina Spettrale', rarity: 'leggendaria', main: '#121418', second: '#1e232b', trim: '#3cffd2', skin: '#b0c8c4', glow: '#3cffd2', eyes: '#3cffd2', extras: ['rune', 'catene'] },
    ],
  },
  {
    id: 'ada',
    area: { r: 1.4, mul: 0.5 },
    name: 'Sorella Morwen',
    title: 'Custode delle Campane',
    rarity: 'rara',
    role: 'Supporto',
    lore: 'Suona le campane a morto. Di solito per qualcun altro.',
    stats: { hp: 520, atk: 26, def: 24, spd: 3.8, rate: 1.0, range: 1.6, crit: 0.05 },
    attack: 'mischia',
    build: 'umano',
    chest: 'saio',
    hat: 'velo',
    weapon: 'mazza-sacra',
    outfit: ['gonna', 'candele', 'libro'],
    skill: { id: 'benedizione', name: 'Benedizione', desc: 'Si avvolge in uno scudo pari al 35% della vita per 6 s.', cost: 7 },
    ultimate: { id: 'luce', name: 'Luce sacra', desc: 'Un’esplosione di luce che ferisce i nemici attorno e cura la squadra del 30%.', cost: ULT },
    passive: { id: 'fede', name: 'Fede', desc: 'Una volta per discesa torna in piedi con il 40% della vita.' },
    skins: [
      { id: 'base', name: 'Abito del Chiostro', rarity: 'rara', main: '#1c1a1e', second: '#d8d2c4', trim: '#a8843a', skin: '#d8c2ae' },
      { id: 'campana', name: 'Campanara Funebre', rarity: 'epica', main: '#2a1a36', second: '#100c14', trim: '#c9a227', skin: '#c4a690', glow: '#ffcf6a', extras: ['catene'] },
      { id: 'serafino', name: 'Serafina Caduta', rarity: 'leggendaria', main: '#e6dccb', second: '#3a2f2a', trim: '#c9a227', skin: '#e0d0c0', hat: 'aureola', glow: '#ffe28a', eyes: '#ffe28a', extras: ['ali-ossa'] },
    ],
  },

  // ───────────── Epiche ─────────────
  {
    id: 'vesper',
    name: 'Lady Vesper',
    title: 'Contessa del Sangue',
    rarity: 'epica',
    role: 'Assassino',
    lore: 'Non dorme di giorno, non dorme di notte. Si nutre di chi la sveglia.',
    stats: { hp: 430, atk: 40, def: 16, spd: 4.8, rate: 1.5, range: 1.5, crit: 0.12 },
    attack: 'mischia',
    build: 'umano',
    chest: 'corsetto',
    face: ['trucco'],
    tall: 1.12,
    hat: 'chignon',
    weapon: 'falce',
    outfit: ['mantello', 'gonna'],
    cape: true,
    skill: { id: 'squarcio', name: 'Squarcio', desc: 'Attraversa i nemici in linea retta: danni e sanguinamento.', cost: 5 },
    ultimate: { id: 'sete', name: 'Sete', desc: 'Per 6 s: furto di vita 50% e velocità d’attacco +50%.', cost: ULT },
    passive: { id: 'vampira', name: 'Vampira', desc: 'Recupera il 10% dei danni inflitti.' },
    skins: [
      { id: 'base', name: 'Velluto Cremisi', rarity: 'epica', main: '#5a0f1a', second: '#120e10', trim: '#c9c2b8', skin: '#e4d8d0', eyes: '#ff2d4a' },
      { id: 'rosa', name: 'Rosa Nera', rarity: 'leggendaria', main: '#1a1020', second: '#3a1e3e', trim: '#c27ba0', skin: '#e8dcd8', hat: 'corona-spine', glow: '#e0779f', eyes: '#e0779f', extras: ['spine'] },
      { id: 'aurora', name: "Contessa dell'Eclissi", rarity: 'leggendaria', main: '#2a0f0f', second: '#0e0a0a', trim: '#ff9a3c', skin: '#e8dcd2', hat: 'velo', glow: '#ff7a2a', eyes: '#ffb36a', extras: ['catene'] },
    ],
  },
  {
    id: 'orso',
    area: { r: 1.4, mul: 0.5 },
    name: 'Hrimgar',
    title: 'il Gelido',
    rarity: 'epica',
    role: 'Mago',
    lore: 'Viene dal nord, dove i morti non marciscono. Ha portato il nord con sé.',
    stats: { hp: 480, atk: 36, def: 20, spd: 3.8, rate: 0.9, range: 6, crit: 0.06 },
    attack: 'dardo',
    build: 'robusto',
    chest: 'pelli',
    face: ['pittura'],
    hat: 'pelle-lupo',
    weapon: 'bastone-ghiaccio',
    outfit: ['pelliccia', 'spallacci', 'barba'],
    skill: { id: 'lancia-gelo', name: 'Lancia di gelo', desc: 'Una lancia di ghiaccio che trafigge e congela per 1,5 s.', cost: 5 },
    ultimate: { id: 'inverno', name: 'Inverno', desc: 'Congela per 3 s tutti i nemici in un grande raggio.', cost: ULT },
    passive: { id: 'brina', name: 'Brina', desc: 'I colpi rallentano i nemici del 30%.' },
    skins: [
      { id: 'base', name: 'Pelliccia Polare', rarity: 'epica', main: '#c9d2d8', second: '#5a6a78', trim: '#4a8ab0', skin: '#c8b4a4', glow: '#9fd8ff', eyes: '#9fd8ff' },
      { id: 'bufera', name: 'Bufera Grigia', rarity: 'epica', main: '#6a6e74', second: '#2e3136', trim: '#c8d0d8', skin: '#b8a698', hat: 'elmo-chiuso', eyes: '#c8f0ff', extras: ['spine'] },
      { id: 'cristallo', name: 'Re del Gelo Eterno', rarity: 'leggendaria', main: '#2a4a6a', second: '#10243a', trim: '#9fe8ff', skin: '#b8d8e8', hat: 'corona-spine', glow: '#48cae4', eyes: '#9fe8ff', extras: ['spine', 'rune'] },
    ],
  },
  {
    id: 'kaito',
    name: 'Kael',
    title: 'Ombra del Tuono',
    rarity: 'epica',
    role: 'Guerriero',
    lore: 'Si muove così in fretta che il tuono arriva sempre dopo di lui. Anche il dolore.',
    stats: { hp: 440, atk: 38, def: 18, spd: 5.0, rate: 1.3, range: 1.6, crit: 0.1 },
    attack: 'mischia',
    build: 'umano',
    chest: 'kimono',
    face: ['cicatrice'],
    tall: 1.05,
    hat: 'bandana',
    weapon: 'katana',
    outfit: ['tabarro', 'maschera'],
    skill: { id: 'lampo', name: 'Lampo', desc: 'Salta di nemico in nemico, fino a 3, colpendoli.', cost: 5 },
    ultimate: { id: 'mille-fulmini', name: 'Mille fulmini', desc: 'Un fulmine colpisce ogni nemico entro 9 caselle.', cost: ULT },
    passive: { id: 'scarica', name: 'Scarica', desc: 'Ogni 4° colpo rilascia un fulmine che rimbalza su 3 nemici.' },
    skins: [
      { id: 'base', name: 'Viandante delle Ceneri', rarity: 'epica', main: '#2a2c36', second: '#4a3a2e', trim: '#b8a07a', skin: '#c9a98e' },
      { id: 'tuono', name: 'Dio del Tuono', rarity: 'leggendaria', main: '#0e1424', second: '#1a1a1e', trim: '#ffb020', skin: '#c4a080', hat: 'corna', glow: '#ffb020', eyes: '#ffd070', extras: ['rune', 'spallacci'] },
      { id: 'sakura', name: 'Petalo Insanguinato', rarity: 'leggendaria', main: '#3a0e18', second: '#e8dcd8', trim: '#ff6a8a', skin: '#e2d0c8', hat: 'chignon', glow: '#ff6a8a', eyes: '#ff6a8a' },
    ],
  },
  {
    id: 'fiamma',
    area: { r: 1.5, mul: 0.5 },
    name: 'Madama Cenere',
    title: 'Cuoca dei Dannati',
    rarity: 'epica',
    role: 'Supporto',
    lore: 'Nessuno lascia la sua tavola affamato. I mostri, invece, finiscono nel pentolone.',
    stats: { hp: 560, atk: 30, def: 22, spd: 3.7, rate: 1.0, range: 1.7, crit: 0.06 },
    attack: 'mischia',
    build: 'robusto',
    chest: 'grembiule',
    face: ['rughe', 'trucco'],
    hat: 'cuoco',
    weapon: 'padella',
    outfit: ['tabarro', 'teschi'],
    skill: { id: 'padella', name: 'Padella rovente', desc: 'Un ventaglio di fuoco davanti a sé che brucia i nemici.', cost: 5 },
    ultimate: { id: 'banchetto', name: 'Banchetto', desc: 'Cura il 50% a tutta la squadra e dà +30% di attacco per 8 s.', cost: ULT },
    passive: { id: 'spuntino', name: 'Spuntino', desc: 'I nemici sconfitti lasciano cibo il doppio delle volte.' },
    skins: [
      { id: 'base', name: 'Grembiule Macchiato', rarity: 'epica', main: '#4a1a16', second: '#c8bca8', trim: '#8a8f98', skin: '#c09070' },
      { id: 'pizza', name: 'Strega del Calderone', rarity: 'epica', main: '#22301e', second: '#141a12', trim: '#9cff5a', skin: '#a8b890', hat: 'cappello-mago', glow: '#9cff5a', extras: ['fiale', 'candele'] },
      { id: 'stellata', name: 'Banchetto Funebre', rarity: 'leggendaria', main: '#121012', second: '#d8d0c0', trim: '#c9a227', skin: '#c8a080', glow: '#c9a227', eyes: '#ffd070', extras: ['catene'] },
    ],
  },

  // ───────────── Leggendarie ─────────────
  {
    id: 'corvo',
    name: 'Re Morvane',
    title: 'Signore dei Corvi',
    rarity: 'leggendaria',
    role: 'Evocatore',
    lore: 'Regnava sulla Cripta prima che fosse una cripta. Rivuole il trono, e i suoi sudditi.',
    stats: { hp: 470, atk: 34, def: 18, spd: 4.0, rate: 1.0, range: 6, crit: 0.08 },
    attack: 'dardo',
    build: 'umano',
    chest: 'regale',
    face: ['rughe', 'baffi'],
    tall: 1.04,
    hat: 'corona',
    weapon: 'scettro-ossa',
    outfit: ['mantello', 'pelliccia', 'teschi'],
    cape: true,
    skill: { id: 'risveglio', name: 'Risveglio', desc: 'Due scheletri escono dal terreno e combattono per lui per 14 s.', cost: 8 },
    ultimate: { id: 'esercito', name: "Esercito d'ossa", desc: 'Per 10 s ogni nemico sconfitto torna in vita come alleato, e ne evoca subito quattro.', cost: ULT },
    passive: { id: 'anima', name: 'Raccolta di anime', desc: 'Ogni nemico sconfitto gli restituisce il 3% della vita.' },
    skins: [
      { id: 'base', name: 'Piume di Corvo', rarity: 'leggendaria', main: '#16141e', second: '#2c2838', trim: '#9b5de5', skin: '#cfc8c0', glow: '#9b5de5', eyes: '#c49bff', extras: ['rune'] },
      { id: 'osso', name: "Re d'Avorio", rarity: 'leggendaria', main: '#d8ceb8', second: '#3a3028', trim: '#c9a227', skin: '#e0d8c8', glow: '#f3d36b', eyes: '#f3d36b', extras: ['catene'] },
      { id: 'smeraldo', name: 'Fuoco Fatuo', rarity: 'leggendaria', main: '#0b2a20', second: '#0e1a16', trim: '#52ffa8', skin: '#b8d0c4', hat: 'corna', glow: '#52ffa8', eyes: '#52ffa8' },
    ],
  },
  {
    id: 'astra',
    name: 'Nyxara',
    title: 'Tessitrice del Vuoto',
    rarity: 'leggendaria',
    role: 'Mago',
    lore: "Ha cucito il cielo notturno con fili d'ombra. Ora sta scucendo quello che resta.",
    stats: { hp: 420, atk: 42, def: 16, spd: 4.3, rate: 1.1, range: 6.5, crit: 0.1 },
    attack: 'dardo',
    build: 'umano',
    chest: 'veste-rune',
    face: ['pittura'],
    tall: 1.06,
    hat: 'aureola',
    weapon: 'globo',
    outfit: ['gonna', 'mantello', 'rune'],
    cape: true,
    skill: { id: 'stella', name: 'Stella cadente', desc: 'Fa cadere una stella sul nemico più vicino: grande esplosione.', cost: 6 },
    ultimate: { id: 'supernova', name: 'Supernova', desc: 'Ferma il tempo per 3 s ai nemici, poi tutto esplode.', cost: ULT },
    passive: { id: 'polvere', name: 'Polvere di stelle', desc: 'I suoi dardi attraversano tutti i nemici.' },
    skins: [
      { id: 'base', name: 'Mantello Notturno', rarity: 'leggendaria', main: '#1a1a2e', second: '#2e2e4a', trim: '#d8d0ff', skin: '#d8ccc8', glow: '#b8a6ff', eyes: '#d8d0ff' },
      { id: 'sole', name: 'Sole Morente', rarity: 'leggendaria', main: '#3a1408', second: '#1e0c06', trim: '#ffb020', skin: '#c8a088', hat: 'corona-spine', glow: '#ff8a00', eyes: '#ffd070' },
      { id: 'nebulosa', name: 'Nebulosa Abissale', rarity: 'leggendaria', main: '#2a0a4a', second: '#120628', trim: '#4cc9f0', skin: '#c8b8d8', hat: 'corona', glow: '#f72585', eyes: '#f72585', extras: ['catene'] },
    ],
  },
  {
    id: 'ignazio',
    name: 'Ignavar',
    title: 'il Drago Cinereo',
    rarity: 'leggendaria',
    role: 'Guerriero',
    lore: 'Piccolo per essere un drago. Abbastanza grande da ridurre in cenere un cavaliere.',
    stats: { hp: 600, atk: 36, def: 24, spd: 4.0, rate: 1.0, range: 1.8, crit: 0.08 },
    attack: 'mischia',
    build: 'drago',
    hat: 'cresta',
    weapon: 'artigli',
    skill: { id: 'soffio', name: 'Soffio', desc: 'Sputa fuoco davanti a sé per 1,5 s.', cost: 6 },
    ultimate: { id: 'forma-drago', name: 'Forma di drago', desc: 'Per 8 s diventa enorme: vita extra, danni +60% e ogni colpo esplode.', cost: ULT },
    passive: { id: 'scaglie', name: 'Scaglie', desc: 'Immune alle bruciature e il 15% di danni in meno.' },
    skins: [
      { id: 'base', name: 'Scaglie di Brace', rarity: 'leggendaria', main: '#6a1e0e', second: '#c86a1a', trim: '#1a0a06', skin: '#6a1e0e', glow: '#ff5a00', eyes: '#ffd070' },
      { id: 'smeraldo', name: 'Drago della Palude', rarity: 'leggendaria', main: '#1e3a2a', second: '#6a8a4a', trim: '#0a140e', skin: '#1e3a2a', glow: '#9cff5a', eyes: '#d0ff7a' },
      { id: 'abisso', name: "Drago dell'Abisso", rarity: 'leggendaria', main: '#160626', second: '#5a2a8a', trim: '#08020e', skin: '#160626', glow: '#c77dff', eyes: '#e0b0ff' },
    ],
  },
  // ───────────── Nuovi eroi (due per rarità) ─────────────
  {
    id: 'nerea',
    area: { r: 1.2, mul: 0.4 },
    name: 'Nerea',
    title: 'la Pescatrice del Lago Nero',
    rarity: 'comune',
    role: 'Supporto',
    lore: 'Ha tirato su dal Lago Nero pesci, stivali e una volta un re annegato. Le acque le obbediscono.',
    stats: { hp: 410, atk: 26, def: 14, spd: 4.1, rate: 1.1, range: 5.5, crit: 0.06 },
    attack: 'dardo',
    build: 'umano',
    chest: 'giaco',
    face: ['pittura'],
    hat: 'bandana',
    weapon: 'tridente',
    outfit: ['tabarro', 'fiale'],
    finisher: 'zampillo',
    skill: { id: 'onda-risacca', name: 'Onda di risacca', desc: 'Un’onda d’acqua davanti a sé: travolge, respinge e rallenta i nemici.', cost: 6 },
    ultimate: { id: 'maremoto', name: 'Maremoto', desc: 'Il lago si alza attorno a lei: un muro d’acqua che travolge tutto, cura la squadra del 30%.', cost: ULT },
    passive: { id: 'acqua-viva', name: 'Acqua viva', desc: 'Recupera l’1,5% della vita al secondo.' },
    skins: [
      { id: 'base', name: 'Reti e Salsedine', rarity: 'comune', main: '#2a5a6a', second: '#1a2a30', trim: '#9fd8e0', skin: '#d8b090' },
      { id: 'corallo', name: 'Barriera di Corallo', rarity: 'rara', main: '#c8506a', second: '#3a1a24', trim: '#ffd0a0', skin: '#c99a7c', hat: 'piume', glow: '#ff9ab0' },
      { id: 'abissale', name: 'Sirena degli Abissi', rarity: 'epica', main: '#0e2a4a', second: '#061224', trim: '#5affd8', skin: '#a8c8d0', hat: 'velo', glow: '#3affd0', eyes: '#5affd8', extras: ['rune'] },
    ],
  },
  {
    id: 'brando',
    area: { r: 1.6, mul: 0.5 },
    name: 'Brando',
    title: 'il Taglialegna',
    rarity: 'comune',
    role: 'Difensore',
    lore: 'Abbatte una quercia con tre colpi. Gli scheletri ne chiedono di meno.',
    stats: { hp: 670, atk: 26, def: 32, spd: 3.4, rate: 0.95, range: 1.5, crit: 0.05 },
    attack: 'mischia',
    build: 'robusto',
    chest: 'pelli',
    face: ['cicatrice'],
    hat: 'nessuno',
    weapon: 'ascia',
    outfit: ['pelliccia', 'barba', 'spallacci'],
    finisher: 'scheggia',
    skill: { id: 'tronco-rotante', name: 'Tronco rotante', desc: 'Fa rotolare un tronco in linea retta: travolge e stordisce 1 s.', cost: 7 },
    ultimate: { id: 'caduta-quercia', name: 'Caduta della quercia', desc: 'Abbatte una quercia gigante sul bersaglio: danni enormi, stordisce 1,8 s e si copre con uno scudo del 30%.', cost: ULT },
    passive: { id: 'corteccia', name: 'Corteccia', desc: 'Subisce il 12% di danni in meno.' },
    skins: [
      { id: 'base', name: 'Flanella e Segatura', rarity: 'comune', main: '#8a2a1e', second: '#2a2018', trim: '#c8a070', skin: '#c08a68' },
      { id: 'betulla', name: 'Spirito di Betulla', rarity: 'rara', main: '#e8e0d0', second: '#3a3a30', trim: '#7ab84a', skin: '#b89878', glow: '#9cff5a', extras: ['rune'] },
      { id: 'brughiera', name: 'Re della Brughiera', rarity: 'epica', main: '#3a2a4a', second: '#1a1220', trim: '#d0a0ff', skin: '#a88a78', hat: 'corna', glow: '#c08aff', eyes: '#e0c0ff', extras: ['mantello', 'teschi'] },
    ],
  },
  {
    id: 'cassio',
    area: { r: 1.0, mul: 0.35 },
    name: 'Cassio',
    title: 'il Menestrello Errante',
    rarity: 'rara',
    role: 'Supporto',
    lore: 'Le sue ballate fanno piangere le vedove e scappare i non morti. A volte il contrario.',
    stats: { hp: 420, atk: 27, def: 15, spd: 4.3, rate: 1.15, range: 5.5, crit: 0.08 },
    attack: 'dardo',
    build: 'umano',
    chest: 'cappotto',
    face: ['baffi'],
    tall: 1.05,
    hat: 'piume',
    weapon: 'liuto',
    cape: true,
    outfit: ['mantello'],
    finisher: 'accordo',
    skill: { id: 'ballata-ferro', name: 'Ballata di ferro', desc: 'Suona una marcia: attacco +30% e velocità +20% per 6 s, cura del 10% e ferisce chi è vicino.', cost: 9 },
    ultimate: { id: 'crescendo', name: 'Crescendo', desc: 'L’accordo finale: un’onda di suono che stordisce 1,5 s tutti attorno e cura la squadra del 15%.', cost: ULT },
    passive: { id: 'armonia', name: 'Armonia', desc: 'Le abilità si ricaricano il 15% più in fretta.' },
    skins: [
      { id: 'base', name: 'Velluto Liso', rarity: 'rara', main: '#6a2a5a', second: '#2a1424', trim: '#e8c060', skin: '#d8b49a' },
      { id: 'carnevale', name: 'Arlecchino', rarity: 'epica', main: '#d03a3a', second: '#1a1a3a', trim: '#ffe060', skin: '#e0c0a0', hat: 'cilindro', glow: '#ffd060', extras: ['maschera'] },
      { id: 'requiem', name: 'Bardo del Requiem', rarity: 'leggendaria', main: '#14141e', second: '#06060a', trim: '#b8c8ff', skin: '#c8c0c8', hat: 'cappuccio', glow: '#8fa6ff', eyes: '#b8c8ff', extras: ['candele', 'catene'] },
    ],
  },
  {
    id: 'dagna',
    name: 'Dagna',
    title: 'la Balestriera dei Monti',
    rarity: 'rara',
    role: 'Tiratore',
    lore: 'Nana di montagna, balestra di montagna, pazienza di montagna. Cioè nessuna.',
    stats: { hp: 390, atk: 33, def: 15, spd: 4.0, rate: 1.15, range: 7, crit: 0.15 },
    attack: 'freccia',
    build: 'piccolo',
    chest: 'cotta',
    face: ['cicatrice'],
    hat: 'occhialoni',
    weapon: 'balestra',
    outfit: ['faretra', 'spallacci'],
    finisher: 'quadrello',
    skill: { id: 'dardo-esplosivo', name: 'Dardo esplosivo', desc: 'Un quadrello con la polvere nera: esplode sul bersaglio e incendia per 2 s.', cost: 6 },
    ultimate: { id: 'salva-catapulta', name: 'Salva di catapulta', desc: 'Chiama i compagni sui monti: otto massi infuocati piovono attorno al bersaglio.', cost: ULT },
    passive: { id: 'mira-ferma', name: 'Mira ferma', desc: 'Probabilità di critico +10% (già inclusa).' },
    skins: [
      { id: 'base', name: 'Ferro e Pelliccia', rarity: 'rara', main: '#5a4a3a', second: '#2a2420', trim: '#c0a060', skin: '#d0a080' },
      { id: 'forgiarossa', name: 'Forgiarossa', rarity: 'epica', main: '#6a1e14', second: '#1a0a08', trim: '#ff8a3a', skin: '#b88060', glow: '#ff6a1a', extras: ['rune'] },
      { id: 'cristallo', name: 'Regina di Cristallo', rarity: 'leggendaria', main: '#3a5a7a', second: '#141e2a', trim: '#bfe8ff', skin: '#c8d0d8', hat: 'corona', glow: '#9fe7ff', eyes: '#bfe8ff', extras: ['mantello'] },
    ],
  },
  {
    id: 'sirio',
    area: { r: 1.5, mul: 0.5 },
    name: 'Sirio',
    title: 'l’Astronomo Cieco',
    rarity: 'epica',
    role: 'Mago',
    lore: 'Ha perso la vista guardando troppo a lungo una stella. In cambio, la stella ora guarda per lui.',
    stats: { hp: 380, atk: 37, def: 13, spd: 3.9, rate: 0.95, range: 6, crit: 0.1 },
    attack: 'dardo',
    build: 'umano',
    chest: 'veste-rune',
    face: ['benda', 'rughe'],
    tall: 1.08,
    hat: 'cappello-mago',
    weapon: 'globo',
    cape: true,
    outfit: ['libro', 'mantello'],
    finisher: 'stella-cadente',
    skill: { id: 'costellazione', name: 'Costellazione', desc: 'Disegna una costellazione sul bersaglio: cinque stelle esplodono una dopo l’altra.', cost: 8 },
    ultimate: { id: 'cometa', name: 'Cometa', desc: 'Una cometa attraversa il campo in linea retta per 12 caselle: brucia tutto ciò che tocca.', cost: ULT },
    passive: { id: 'veggente', name: 'Veggente', desc: 'Probabilità di critico +5% (già inclusa).' },
    skins: [
      { id: 'base', name: 'Mantello Stellato', rarity: 'epica', main: '#1a2a5a', second: '#0a1024', trim: '#ffe9a0', skin: '#d8c0a8', glow: '#ffe9a0' },
      { id: 'aurora', name: 'Aurora Boreale', rarity: 'epica', main: '#1a4a4a', second: '#081818', trim: '#7affc0', skin: '#c8b8a8', glow: '#5affb0', eyes: '#7affc0', extras: ['rune'] },
      { id: 'eclissi', name: 'Profeta dell’Eclissi', rarity: 'leggendaria', main: '#0a0a12', second: '#1a0a1a', trim: '#ff9a3a', skin: '#b0a0a8', hat: 'aureola', glow: '#ff7a1a', eyes: '#ffb060', extras: ['candele', 'catene'] },
    ],
  },
  {
    id: 'zaira',
    area: { r: 1.5, mul: 0.45 },
    name: 'Zaira',
    title: 'la Danzatrice delle Sabbie',
    rarity: 'epica',
    role: 'Assassino',
    lore: 'Danza tra le lame come tra i granelli del deserto. Chi la guarda troppo, finisce sepolto.',
    stats: { hp: 470, atk: 35, def: 17, spd: 4.7, rate: 1.3, range: 1.6, crit: 0.14 },
    attack: 'mischia',
    build: 'umano',
    chest: 'corsetto',
    face: ['trucco'],
    tall: 1.1,
    hat: 'velo',
    weapon: 'ventaglio',
    outfit: ['gonna'],
    finisher: 'lama-duna',
    skill: { id: 'turbine-sabbia', name: 'Turbine di sabbia', desc: 'Gira su sé stessa sollevando la sabbia: ferisce e rallenta tutti attorno.', cost: 6 },
    ultimate: { id: 'tempesta-deserto', name: 'Tempesta del deserto', desc: 'Una tempesta di sabbia sul bersaglio per 4 s: risucchia, ferisce e acceca i nemici.', cost: ULT },
    passive: { id: 'miraggio', name: 'Miraggio', desc: 'Subisce l’8% di danni in meno.' },
    skins: [
      { id: 'base', name: 'Veli del Deserto', rarity: 'epica', main: '#c8803a', second: '#3a2010', trim: '#ffe0a0', skin: '#b8805a' },
      { id: 'oasi', name: 'Perla dell’Oasi', rarity: 'epica', main: '#2a8a8a', second: '#0a2a2a', trim: '#e0ffd0', skin: '#c89a78', glow: '#6affe0', extras: ['rune'] },
      { id: 'scorpione', name: 'Regina Scorpione', rarity: 'leggendaria', main: '#2a1a0a', second: '#0a0604', trim: '#ffcc33', skin: '#9a6a4a', hat: 'corona-spine', glow: '#ffb000', eyes: '#ffd060', extras: ['spine', 'catene'] },
    ],
  },
  {
    id: 'thalassa',
    area: { r: 1.8, mul: 0.55 },
    name: 'Thalassa',
    title: 'la Regina degli Abissi',
    rarity: 'leggendaria',
    role: 'Difensore',
    lore: 'Regnava su una città sommersa prima che il lago avesse un nome. È salita a riva per riprendersela.',
    stats: { hp: 780, atk: 32, def: 36, spd: 3.7, rate: 1.0, range: 1.9, crit: 0.06 },
    attack: 'mischia',
    build: 'umano',
    chest: 'regale',
    face: ['pittura'],
    tall: 1.15,
    hat: 'corona',
    weapon: 'tridente',
    cape: true,
    outfit: ['mantello', 'spallacci'],
    finisher: 'colpo-marea',
    skill: { id: 'vortice-abissale', name: 'Vortice abissale', desc: 'Apre un gorgo sul bersaglio: risucchia i nemici al centro e li ferisce per 3 s.', cost: 8 },
    ultimate: { id: 'kraken', name: 'Risveglio del Kraken', desc: 'Tentacoli giganti escono dal suolo attorno a lei: danni enormi, stordisce 1,6 s e scudo del 40%.', cost: ULT },
    passive: { id: 'abisso', name: 'Pressione dell’abisso', desc: 'Subisce il 15% di danni in meno.' },
    skins: [
      { id: 'base', name: 'Corona Sommersa', rarity: 'leggendaria', main: '#0e3a5a', second: '#06182a', trim: '#e0c060', skin: '#9ac0c8', glow: '#3ad8ff', eyes: '#7ae8ff' },
      { id: 'perla', name: 'Imperatrice di Perla', rarity: 'leggendaria', main: '#e8e0f0', second: '#4a3a5a', trim: '#ffb0d0', skin: '#e0d0d8', glow: '#ffd0ff', eyes: '#ffb0e0' },
      { id: 'tempesta', name: 'Signora delle Tempeste', rarity: 'leggendaria', main: '#1a1a2a', second: '#0a0a12', trim: '#ffe066', skin: '#8a9aa8', hat: 'corona-spine', glow: '#ffe066', eyes: '#fff3b0', extras: ['catene'] },
    ],
  },
  {
    id: 'elios',
    name: 'Elios',
    title: 'l’Arciere del Sole',
    rarity: 'leggendaria',
    role: 'Tiratore',
    lore: 'Dicono che ogni alba sia una sua freccia, scoccata dalla montagna più alta. Dicono anche che non sbagli mai.',
    stats: { hp: 420, atk: 38, def: 16, spd: 4.4, rate: 1.25, range: 7.5, crit: 0.18 },
    attack: 'freccia',
    build: 'umano',
    chest: 'regale',
    face: ['pittura'],
    tall: 1.12,
    hat: 'aureola',
    weapon: 'arco',
    cape: true,
    outfit: ['faretra', 'mantello'],
    finisher: 'freccia-alba',
    skill: { id: 'raggio-solare', name: 'Raggio solare', desc: 'Una freccia di luce lunga 11 caselle: trapassa ogni nemico e lo incendia.', cost: 7 },
    ultimate: { id: 'sole-nascente', name: 'Sole nascente', desc: 'Fa scendere un piccolo sole sul bersaglio: esplosione accecante, incendia e stordisce 1 s.', cost: ULT },
    passive: { id: 'aurora', name: 'Aurora', desc: 'Probabilità di critico +10% (già inclusa).' },
    skins: [
      { id: 'base', name: 'Oro dell’Alba', rarity: 'leggendaria', main: '#e8c050', second: '#5a3a10', trim: '#ffffff', skin: '#d8a878', glow: '#ffe066', eyes: '#fff3b0' },
      { id: 'tramonto', name: 'Tramonto Rosso', rarity: 'leggendaria', main: '#c84a2a', second: '#3a1008', trim: '#ffd0a0', skin: '#c08860', glow: '#ff7a3a', eyes: '#ffb080' },
      { id: 'mezzanotte', name: 'Sole di Mezzanotte', rarity: 'leggendaria', main: '#1a1a3a', second: '#06061a', trim: '#c8b0ff', skin: '#b8b0c8', glow: '#a080ff', eyes: '#e0d0ff', extras: ['rune'] },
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

export const MAX_LEVEL = 10;
/** carte doppie necessarie per passare dal livello n al n+1 (l'indice è il livello attuale) */
// ogni livello chiede più carte del precedente
export const COPIES_FOR_LEVEL = [0, 1, 2, 3, 4, 5, 7, 9, 11, 14];

/** carte doppie totali per arrivare a un livello partendo dal livello 1 */
export function copiesToReach(level: number): number {
  let n = 0;
  for (let l = 1; l < Math.min(level, MAX_LEVEL); l++) n += COPIES_FOR_LEVEL[l];
  return n;
}

/** moltiplicatore di vita e attacco per livello: +10% a ogni livello */
export function levelMul(level: number): number {
  return 1 + 0.1 * (level - 1);
}

/** Statistiche al livello della carta; `fame` è il livello della compagnia (+4% vita e attacco per livello). */
export function effectiveStats(hero: HeroDef, level: number, fame = 1): Stats {
  const m = levelMul(level) * (1 + 0.04 * (Math.max(1, fame) - 1));
  const s = { ...hero.stats };
  s.hp = Math.round(s.hp * m);
  s.atk = Math.round(s.atk * m);
  s.def = Math.round(s.def * (1 + 0.05 * (level - 1)));
  s.crit = Math.min(0.5, s.crit + 0.005 * (level - 1));
  if (hero.passive.id === 'brezza') s.spd *= 1.15;
  return s;
}

// ───────────────────────── tecniche da sbloccare ─────────────────────────

/** Abilità extra che ogni eroe sblocca salendo di livello e può scegliere al posto della sua. */
export const TECHNIQUES: Record<string, Ability> = {
  vortice: { id: 'vortice', name: "Vortice d'acciaio", desc: 'Gira su sé stesso per 1,2 s colpendo tutto attorno.', cost: 7 },
  balzo: { id: 'balzo', name: 'Balzo devastante', desc: 'Salta sul nemico più vicino e schianta il suolo: danni ad area e stordimento.', cost: 7 },
  nova: { id: 'nova', name: 'Nova di brina', desc: 'Un anello di gelo congela per 1,4 s i nemici vicini.', cost: 8 },
  grandine: { id: 'grandine', name: 'Grandine di frecce', desc: 'Per 2,5 s piovono frecce dove mira, rallentando i nemici.', cost: 7 },
  catena: { id: 'catena', name: 'Catena di fulmini', desc: 'Un fulmine rimbalza fra 5 nemici.', cost: 6 },
  sanguisuga: { id: 'sanguisuga', name: 'Patto di sangue', desc: 'Per 5 s: furto di vita 35% e velocità d’attacco +35%.', cost: 9 },
  baluardo: { id: 'baluardo', name: 'Baluardo', desc: 'Scudo pari al 40% della vita e danni subiti −35% per 4 s.', cost: 9 },
  miasma: { id: 'miasma', name: 'Miasma', desc: 'Una nube velenosa che ferisce e rallenta per 4 s.', cost: 7 },
  'dardo-spettrale': { id: 'dardo-spettrale', name: 'Dardo spettrale', desc: 'Un enorme dardo che attraversa tutti i nemici in linea.', cost: 6 },
  grido: { id: 'grido', name: 'Grido di guerra', desc: 'Stordisce i nemici vicini per 1 s e dà +30% di attacco per 6 s.', cost: 9 },
  meteora: { id: 'meteora', name: 'Meteora', desc: 'Dopo un attimo una meteora colpisce il bersaglio: danni enormi e fuoco.', cost: 8 },
  'passo-spettrale': { id: 'passo-spettrale', name: 'Passo spettrale', desc: 'Scatta di 4 caselle attraverso i nemici e ottiene +50% di attacco per 3 s.', cost: 5 },
  // tecniche uniche, vendute solo dai mercanti erranti
  'corona-lame': { id: 'corona-lame', name: 'Corona di lame', desc: 'Dieci lame spettrali esplodono in cerchio attorno all’eroe e trapassano tutto.', cost: 8 },
  'abbraccio-palude': { id: 'abbraccio-palude', name: 'Abbraccio della palude', desc: 'Tentacoli di fango trascinano i nemici in un punto, li bloccano 1,2 s e li avvelenano.', cost: 9 },
  mietitura: { id: 'mietitura', name: 'Mietitura d’anime', desc: 'Strappa l’anima ai nemici vicini: danni forti e la squadra si cura per ognuno.', cost: 10 },
  'sentiero-lava': { id: 'sentiero-lava', name: 'Sentiero di lava', desc: 'Il suolo esplode in quattro colonne di fuoco una dopo l’altra, in linea davanti all’eroe.', cost: 9 },
  // tecniche uniche di ogni eroe (Scuola d'armi)
  ...Object.fromEntries(UNIQUES.map((u) => [u.id, { id: u.id, name: u.name, desc: u.desc, cost: u.cost }])),
  // tecniche di categoria del Grimorio
  ...Object.fromEntries(CAT_TECHS.map((u) => [u.id, { id: u.id, name: u.name, desc: u.desc, cost: u.cost }])),
};

/** Livelli a cui si sbloccano la seconda e la terza tecnica. */
export const UNLOCK_LEVELS = [3, 6] as const;

// ───────────────────────── categorie ─────────────────────────

/** Le cinque categorie di eroi: ogni tecnica del Grimorio appartiene a una sola. */
export type Category = 'assalto' | 'tank' | 'supporto' | 'tiratore' | 'mago';

export const CATEGORIES: { id: Category; name: string; who: string; icon: string; color: string; desc: string }[] = [
  { id: 'assalto', name: 'Assalto', who: 'gli eroi d’Assalto', icon: '⚔', color: '#ff7a5a', desc: 'In prima linea: tanti danni, colpi veloci e salti nella mischia.' },
  { id: 'tank', name: 'Tank', who: 'i Tank', icon: '⛨', color: '#7fb2ff', desc: 'Incassano per tutti: scudi, provocazioni e nemici tenuti fermi.' },
  { id: 'supporto', name: 'Supporto', who: 'gli eroi di Supporto', icon: '✚', color: '#7be08a', desc: 'Curano la squadra, rallentano e indeboliscono i nemici.' },
  { id: 'tiratore', name: 'Tiratore', who: 'i Tiratori', icon: '➶', color: '#ffd36a', desc: 'Colpiscono da lontano: frecce, pioggia di colpi e precisione.' },
  { id: 'mago', name: 'Mago', who: 'i Maghi', icon: '✦', color: '#c49bff', desc: 'Magie ad area: fulmini, fuoco e gelo su gruppi di nemici.' },
];
export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<Category, (typeof CATEGORIES)[number]>;

const HERO_CAT: Record<string, Category> = {
  barru: 'assalto',
  bruno: 'assalto',
  grigio: 'assalto',
  vesper: 'assalto',
  kaito: 'assalto',
  ignazio: 'assalto',
  tobia: 'tank',
  ferro: 'tank',
  nina: 'supporto',
  ada: 'supporto',
  fiamma: 'supporto',
  lia: 'tiratore',
  pip: 'tiratore',
  mira: 'tiratore',
  selene: 'mago',
  orso: 'mago',
  corvo: 'mago',
  astra: 'mago',
  nerea: 'supporto',
  brando: 'tank',
  cassio: 'supporto',
  dagna: 'tiratore',
  sirio: 'mago',
  zaira: 'assalto',
  thalassa: 'tank',
  elios: 'tiratore',
};

export function categoryOf(def: HeroDef): Category {
  return HERO_CAT[def.id] ?? 'assalto';
}

/** La categoria di ogni tecnica del Grimorio e dei mercanti. */
export const TECH_CAT: Record<string, Category> = {
  vortice: 'assalto',
  balzo: 'assalto',
  'passo-spettrale': 'assalto',
  sanguisuga: 'assalto',
  'corona-lame': 'assalto',
  baluardo: 'tank',
  grido: 'tank',
  'abbraccio-palude': 'tank',
  miasma: 'supporto',
  nova: 'supporto',
  mietitura: 'supporto',
  grandine: 'tiratore',
  'dardo-spettrale': 'tiratore',
  catena: 'mago',
  meteora: 'mago',
  'sentiero-lava': 'mago',
  ...Object.fromEntries(CAT_TECHS.map((u) => [u.id, u.cat])),
};

/** Un eroe può usare una tecnica se è della sua categoria (le uniche solo il loro eroe). */
export function canUseTechnique(def: HeroDef, id: string): boolean {
  const u = UNIQUE_BY_ID[id];
  if (u) return u.hero === def.id;
  const c = TECH_CAT[id];
  return !c || c === categoryOf(def);
}

/** Le due tecniche che ogni eroe sblocca salendo di livello: sempre della sua categoria. */
const HERO_TECHNIQUES: Record<string, [string, string]> = {
  barru: ['balzo', 'vortice'],
  bruno: ['balzo', 'vortice'],
  grigio: ['passo-spettrale', 'vortice'],
  vesper: ['sanguisuga', 'vortice'],
  kaito: ['passo-spettrale', 'sanguisuga'],
  ignazio: ['balzo', 'sanguisuga'],
  tobia: ['baluardo', 'grido'],
  ferro: ['grido', 'baluardo'],
  nina: ['miasma', 'nova'],
  ada: ['nova', 'miasma'],
  fiamma: ['miasma', 'nova'],
  lia: ['grandine', 'dardo-spettrale'],
  pip: ['dardo-spettrale', 'grandine'],
  mira: ['grandine', 'dardo-spettrale'],
  selene: ['catena', 'meteora'],
  orso: ['meteora', 'catena'],
  corvo: ['catena', 'meteora'],
  astra: ['meteora', 'catena'],
  nerea: ['nova', 'miasma'],
  brando: ['grido', 'baluardo'],
  cassio: ['miasma', 'nova'],
  dagna: ['dardo-spettrale', 'grandine'],
  sirio: ['catena', 'meteora'],
  zaira: ['passo-spettrale', 'vortice'],
  thalassa: ['baluardo', 'grido'],
  elios: ['grandine', 'dardo-spettrale'],
};

/**
 * Le abilità di un eroe: la sua, le due tecniche che sblocca salendo di livello
 * e quelle imparate dal Grimorio (level 0 = sbloccata dal Grimorio).
 */
export function skillOptions(def: HeroDef, grimoire: readonly string[] = []): { ability: Ability; level: number; grimoire?: boolean }[] {
  const [a, b] = HERO_TECHNIQUES[def.id] ?? ['vortice', 'balzo'];
  const out: { ability: Ability; level: number; grimoire?: boolean }[] = [
    { ability: def.skill, level: 1 },
    { ability: TECHNIQUES[a], level: UNLOCK_LEVELS[0] },
    { ability: TECHNIQUES[b], level: UNLOCK_LEVELS[1] },
  ];
  for (const id of grimoire) {
    // ogni tecnica la usano solo gli eroi della sua categoria; le uniche solo il loro eroe
    if (!canUseTechnique(def, id)) continue;
    if (TECHNIQUES[id] && !out.some((o) => o.ability.id === id)) out.push({ ability: TECHNIQUES[id], level: 1, grimoire: true });
  }
  // una tecnica dell'eroe già imparata dal Grimorio si può usare subito
  for (const o of out) if (grimoire.includes(o.ability.id)) o.level = 1;
  return out;
}

/** Abilità disponibili ora (sbloccate). */
export function unlockedSkills(def: HeroDef, level: number, grimoire: readonly string[] = []): Ability[] {
  return skillOptions(def, grimoire)
    .filter((o) => level >= o.level)
    .map((o) => o.ability);
}

/** L'abilità equipaggiata, se sbloccata; altrimenti quella di base (o `fallback`). */
export function equippedSkill(def: HeroDef, level: number, id?: string, grimoire: readonly string[] = [], fallback?: Ability): Ability {
  const open = unlockedSkills(def, level, grimoire);
  return open.find((a) => a.id === id) ?? fallback ?? def.skill;
}

/** Le due abilità dei tasti, sempre diverse: la seconda ripiega sulla prima sbloccata libera. */
export function equippedPair(def: HeroDef, level: number, id1: string | undefined, id2: string | undefined, grimoire: readonly string[] = []): [Ability, Ability | null] {
  const open = unlockedSkills(def, level, grimoire);
  const a = open.find((x) => x.id === id1) ?? def.skill;
  const b = open.find((x) => x.id === id2 && x.id !== a.id) ?? open.find((x) => x.id !== a.id) ?? null;
  return [a, b];
}
