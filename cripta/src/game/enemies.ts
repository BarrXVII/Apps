// Mostri della Cripta e boss. Le statistiche sono quelle del piano 1: crescono con floorScale().

export type EnemyAI = 'mischia' | 'distanza' | 'volante' | 'melma' | 'sciamano' | 'carica' | 'boss';

export interface EnemyDef {
  id: string;
  name: string;
  ai: EnemyAI;
  hp: number;
  atk: number;
  def: number;
  spd: number;
  rate: number;
  range: number;
  radius: number;
  coins: number;
  /** primo piano in cui compare */
  from: number;
  weight: number;
  color: string;
  accent: string;
  shape:
    | 'lupo'
    | 'cinghiale'
    | 'annegato'
    | 'rospo'
    | 'ghoul'
    | 'diavoletto'
    | 'golem-roccia'
    | 'topo'
    | 'scheletro' | 'arciere' | 'melma' | 'pipistrello' | 'orco' | 'sciamano' | 'ragno' | 'fantasma' | 'boss-ratto' | 'boss-cavaliere' | 'boss-ragno' | 'boss-golem'
    | 'scorpione' | 'mummia' | 'avvoltoio' | 'yeti' | 'fungo' | 'falena' | 'boss-scorpione' | 'boss-wyrm' | 'boss-spore'
    | 'goblin' | 'troll' | 'cristallino' | 'verme' | 'boss-troll' | 'boss-cristallo' | 'boss-verme' | 'boss-ares' | 'boss-barru' | 'boss-aura' | 'granchio'
    // i sotterranei
    | 'salamandra' | 'ossario' | 'lanterna' | 'automa' | 'boss-custode';
  boss?: boolean;
}

export const ENEMIES: EnemyDef[] = [
  { id: 'topo', name: 'Topo di cripta', ai: 'mischia', hp: 46, atk: 9, def: 4, spd: 3.9, rate: 1.2, range: 1.0, radius: 0.32, coins: 1, from: 1, weight: 10, color: '#7a6a5c', accent: '#f4a6a6', shape: 'topo' },
  { id: 'scheletro', name: 'Scheletro', ai: 'mischia', hp: 90, atk: 14, def: 10, spd: 2.8, rate: 0.9, range: 1.2, radius: 0.38, coins: 2, from: 1, weight: 8, color: '#e8e2d0', accent: '#5c5346', shape: 'scheletro' },
  { id: 'melma', name: 'Melma', ai: 'melma', hp: 110, atk: 11, def: 2, spd: 2.2, rate: 0.8, range: 1.1, radius: 0.48, coins: 2, from: 2, weight: 6, color: '#6ad66a', accent: '#2f7a2f', shape: 'melma' },
  { id: 'arciere', name: 'Arciere d’ossa', ai: 'distanza', hp: 70, atk: 13, def: 6, spd: 2.6, rate: 0.6, range: 6.5, radius: 0.36, coins: 3, from: 2, weight: 6, color: '#d9d1bb', accent: '#34452a', shape: 'arciere' },
  { id: 'pipistrello', name: 'Pipistrello', ai: 'volante', hp: 40, atk: 8, def: 2, spd: 4.8, rate: 1.4, range: 0.9, radius: 0.3, coins: 1, from: 3, weight: 7, color: '#4b3a5e', accent: '#ff5d73', shape: 'pipistrello' },
  { id: 'orco', name: 'Orco', ai: 'carica', hp: 240, atk: 22, def: 16, spd: 2.5, rate: 0.6, range: 1.4, radius: 0.55, coins: 5, from: 4, weight: 4, color: '#5f8d4e', accent: '#8b5a2b', shape: 'orco' },
  { id: 'sciamano', name: 'Sciamano goblin', ai: 'sciamano', hp: 90, atk: 12, def: 6, spd: 2.8, rate: 0.5, range: 6, radius: 0.36, coins: 4, from: 6, weight: 3, color: '#8ab17d', accent: '#c77dff', shape: 'sciamano' },
  { id: 'ragno', name: 'Ragno delle volte', ai: 'mischia', hp: 70, atk: 12, def: 6, spd: 4.6, rate: 1.3, range: 1.0, radius: 0.4, coins: 2, from: 7, weight: 6, color: '#3a2e39', accent: '#ff3d3d', shape: 'ragno' },
  // mostri delle Terre di Pietranera (mondo aperto)
  { id: 'lupo', name: 'Lupo grigio', ai: 'mischia', hp: 60, atk: 10, def: 4, spd: 4.4, rate: 1.3, range: 1.0, radius: 0.36, coins: 2, from: 3, weight: 6, color: '#6e6a66', accent: '#ffcf4a', shape: 'lupo' },
  { id: 'cinghiale', name: 'Cinghiale zannuto', ai: 'carica', hp: 130, atk: 15, def: 10, spd: 2.9, rate: 0.7, range: 1.2, radius: 0.46, coins: 3, from: 4, weight: 4, color: '#5a4030', accent: '#efe2c0', shape: 'cinghiale' },
  { id: 'annegato', name: 'Annegato', ai: 'mischia', hp: 160, atk: 15, def: 8, spd: 2.0, rate: 0.7, range: 1.2, radius: 0.4, coins: 3, from: 6, weight: 4, color: '#7d9a86', accent: '#3a5a4a', shape: 'annegato' },
  { id: 'rospo', name: 'Rospo velenoso', ai: 'distanza', hp: 80, atk: 13, def: 6, spd: 2.6, rate: 0.55, range: 6, radius: 0.4, coins: 3, from: 6, weight: 4, color: '#5f7d2e', accent: '#d6ff4a', shape: 'rospo' },
  { id: 'ghoul', name: 'Ghoul', ai: 'mischia', hp: 95, atk: 16, def: 8, spd: 4.2, rate: 1.2, range: 1.1, radius: 0.38, coins: 3, from: 9, weight: 5, color: '#8a8f7a', accent: '#ff4a4a', shape: 'ghoul' },
  { id: 'diavoletto', name: 'Diavoletto di brace', ai: 'volante', hp: 70, atk: 14, def: 6, spd: 4.6, rate: 1.3, range: 0.9, radius: 0.32, coins: 3, from: 12, weight: 5, color: '#b8341c', accent: '#ffb02e', shape: 'diavoletto' },
  { id: 'golem-roccia', name: 'Golem di roccia', ai: 'carica', hp: 320, atk: 24, def: 24, spd: 2.0, rate: 0.5, range: 1.5, radius: 0.6, coins: 6, from: 12, weight: 3, color: '#6a625a', accent: '#ff7a1a', shape: 'golem-roccia' },
  // mostri delle terre del sud
  { id: 'scorpione', name: 'Scorpione delle dune', ai: 'mischia', hp: 120, atk: 18, def: 12, spd: 4.0, rate: 1.1, range: 1.1, radius: 0.45, coins: 4, from: 13, weight: 5, color: '#b8862e', accent: '#ff5a2a', shape: 'scorpione' },
  { id: 'mummia', name: 'Mummia del deserto', ai: 'mischia', hp: 210, atk: 19, def: 14, spd: 2.2, rate: 0.8, range: 1.2, radius: 0.42, coins: 4, from: 13, weight: 4, color: '#d8c8a0', accent: '#7cf0ff', shape: 'mummia' },
  { id: 'avvoltoio', name: 'Avvoltoio', ai: 'volante', hp: 85, atk: 15, def: 6, spd: 5.0, rate: 1.3, range: 0.9, radius: 0.36, coins: 3, from: 13, weight: 4, color: '#4a3a30', accent: '#e8c8a8', shape: 'avvoltoio' },
  { id: 'yeti', name: 'Yeti', ai: 'carica', hp: 340, atk: 26, def: 18, spd: 2.6, rate: 0.6, range: 1.4, radius: 0.6, coins: 6, from: 14, weight: 3, color: '#e8eef4', accent: '#4ab8ff', shape: 'yeti' },
  { id: 'lupo-bianco', name: 'Lupo della brina', ai: 'mischia', hp: 95, atk: 16, def: 8, spd: 4.6, rate: 1.3, range: 1.0, radius: 0.36, coins: 3, from: 14, weight: 6, color: '#d8dee6', accent: '#6ad8ff', shape: 'lupo' },
  { id: 'spirito-gelo', name: 'Spirito del gelo', ai: 'volante', hp: 115, atk: 17, def: 18, spd: 3.6, rate: 0.9, range: 1.0, radius: 0.4, coins: 4, from: 14, weight: 4, color: '#a8dcff', accent: '#e8fbff', shape: 'fantasma' },
  { id: 'fungo', name: 'Fungo ambulante', ai: 'melma', hp: 150, atk: 16, def: 8, spd: 2.1, rate: 0.8, range: 1.1, radius: 0.46, coins: 4, from: 15, weight: 5, color: '#8a4ab8', accent: '#7dffb0', shape: 'fungo' },
  { id: 'falena', name: 'Falena delle spore', ai: 'volante', hp: 90, atk: 17, def: 8, spd: 4.8, rate: 1.2, range: 0.9, radius: 0.36, coins: 3, from: 15, weight: 5, color: '#5a4a7a', accent: '#c8ff6a', shape: 'falena' },
  { id: 'ragno-spore', name: 'Ragno muffito', ai: 'mischia', hp: 115, atk: 18, def: 10, spd: 4.6, rate: 1.3, range: 1.0, radius: 0.42, coins: 3, from: 15, weight: 5, color: '#33402a', accent: '#b46aff', shape: 'ragno' },
  // mostri delle grotte
  { id: 'goblin', name: 'Goblin minatore', ai: 'mischia', hp: 72, atk: 13, def: 6, spd: 4.3, rate: 1.3, range: 1.0, radius: 0.33, coins: 3, from: 99, weight: 0, color: '#6a8a3a', accent: '#ffd23f', shape: 'goblin' },
  { id: 'troll', name: 'Troll delle caverne', ai: 'carica', hp: 300, atk: 24, def: 14, spd: 2.4, rate: 0.55, range: 1.5, radius: 0.6, coins: 6, from: 99, weight: 0, color: '#5a6e58', accent: '#d8c878', shape: 'troll' },
  { id: 'cristallino', name: 'Cristallo vivente', ai: 'distanza', hp: 115, atk: 16, def: 20, spd: 2.4, rate: 0.6, range: 6, radius: 0.4, coins: 4, from: 99, weight: 0, color: '#7fd6ff', accent: '#d8a8ff', shape: 'cristallino' },
  { id: 'verme', name: 'Verme scavatore', ai: 'mischia', hp: 165, atk: 18, def: 10, spd: 3.3, rate: 1.0, range: 1.3, radius: 0.45, coins: 4, from: 99, weight: 0, color: '#c88a6a', accent: '#ffb04a', shape: 'verme' },
  // il Mare delle Nebbie (solo sulle isole)
  { id: 'granchio', name: 'Granchio corazzato', ai: 'mischia', hp: 150, atk: 17, def: 22, spd: 3.4, rate: 0.9, range: 1.2, radius: 0.48, coins: 4, from: 99, weight: 0, color: '#c8502e', accent: '#ffd9a0', shape: 'granchio' },
  // mostri dei sotterranei (sotterranei.ts)
  { id: 'salamandra', name: 'Salamandra cieca', ai: 'mischia', hp: 125, atk: 16, def: 8, spd: 3.9, rate: 1.0, range: 1.2, radius: 0.44, coins: 4, from: 99, weight: 0, color: '#e8cfc8', accent: '#e0607a', shape: 'salamandra' },
  { id: 'ossario', name: 'Mucchio d’ossa', ai: 'melma', hp: 190, atk: 17, def: 12, spd: 2.2, rate: 0.8, range: 1.2, radius: 0.5, coins: 4, from: 99, weight: 0, color: '#dccfae', accent: '#ffcf7a', shape: 'ossario' },
  { id: 'lanterna', name: 'Lanterna errante', ai: 'distanza', hp: 95, atk: 16, def: 10, spd: 2.9, rate: 0.6, range: 6, radius: 0.34, coins: 4, from: 99, weight: 0, color: '#8a6a3a', accent: '#ffb84a', shape: 'lanterna' },
  { id: 'automa', name: 'Automa di bronzo', ai: 'carica', hp: 270, atk: 24, def: 24, spd: 2.3, rate: 0.6, range: 1.4, radius: 0.52, coins: 6, from: 99, weight: 0, color: '#b07a3c', accent: '#ffb04a', shape: 'automa' },
  { id: 'fantasma', name: 'Anima errante', ai: 'volante', hp: 100, atk: 15, def: 20, spd: 3.4, rate: 0.9, range: 1.0, radius: 0.4, coins: 4, from: 11, weight: 4, color: '#b8e0ff', accent: '#3d5a80', shape: 'fantasma' },
];

export const BOSSES: EnemyDef[] = [
  { id: 'boss-ratto', name: 'Re dei Ratti', ai: 'boss', hp: 2200, atk: 60, def: 14, spd: 3.0, rate: 0.8, range: 1.8, radius: 1.0, coins: 60, from: 5, weight: 1, color: '#6b5b4f', accent: '#ffd166', shape: 'boss-ratto', boss: true },
  { id: 'boss-cavaliere', name: 'Cavaliere d’Ossa', ai: 'boss', hp: 2600, atk: 64, def: 22, spd: 2.8, rate: 0.7, range: 2.0, radius: 0.95, coins: 80, from: 10, weight: 1, color: '#d8d2c2', accent: '#6a040f', shape: 'boss-cavaliere', boss: true },
  { id: 'boss-ragno', name: 'Regina delle Volte', ai: 'boss', hp: 2800, atk: 66, def: 16, spd: 3.4, rate: 0.9, range: 1.8, radius: 1.1, coins: 100, from: 15, weight: 1, color: '#2b1d2f', accent: '#ff0054', shape: 'boss-ragno', boss: true },
  { id: 'boss-scorpione', name: 'Imperatore delle Sabbie', ai: 'boss', hp: 2600, atk: 62, def: 24, spd: 3.2, rate: 0.8, range: 2.1, radius: 1.25, coins: 160, from: 22, weight: 1, color: '#a8742a', accent: '#ffd23f', shape: 'boss-scorpione', boss: true },
  { id: 'boss-wyrm', name: 'Wyrm di Brina', ai: 'boss', hp: 2500, atk: 56, def: 22, spd: 2.8, rate: 0.7, range: 2.3, radius: 1.3, coins: 190, from: 24, weight: 1, color: '#4f86b8', accent: '#e8fbff', shape: 'boss-wyrm', boss: true },
  { id: 'boss-spore', name: 'Madre delle Spore', ai: 'boss', hp: 2300, atk: 56, def: 20, spd: 2.2, rate: 0.7, range: 2.1, radius: 1.3, coins: 220, from: 26, weight: 1, color: '#6a3a8a', accent: '#7dffb0', shape: 'boss-spore', boss: true },
  // i boss delle grotte
  { id: 'boss-troll', name: 'Re Troll Grumolo', ai: 'boss', hp: 2500, atk: 60, def: 18, spd: 2.8, rate: 0.7, range: 2.0, radius: 1.2, coins: 140, from: 99, weight: 0, color: '#4f6a4a', accent: '#ffd23f', shape: 'boss-troll', boss: true },
  { id: 'boss-cristallo', name: 'Colosso di Cristallo', ai: 'boss', hp: 2600, atk: 60, def: 28, spd: 2.3, rate: 0.6, range: 2.1, radius: 1.25, coins: 200, from: 99, weight: 0, color: '#6ab8e8', accent: '#e0b0ff', shape: 'boss-cristallo', boss: true },
  { id: 'boss-verme', name: 'Grande Verme delle Sabbie', ai: 'boss', hp: 2700, atk: 62, def: 22, spd: 3.0, rate: 0.7, range: 2.3, radius: 1.3, coins: 240, from: 99, weight: 0, color: '#b8784a', accent: '#ffd23f', shape: 'boss-verme', boss: true },
  { id: 'boss-ares', name: 'Ares, il Gatto di Brace', ai: 'boss', hp: 2600, atk: 60, def: 22, spd: 3.6, rate: 0.9, range: 2.2, radius: 1.3, coins: 230, from: 99, weight: 0, color: '#d9853b', accent: '#ffb347', shape: 'boss-ares', boss: true },
  // il boss finale della storia: Vigilio, il Re Senza Sepolcro (Cripta sotto la fontana); tre fasi in vigilio.ts
  { id: 'boss-vigilio', name: 'Vigilio, il Re Senza Sepolcro', ai: 'boss', hp: 3400, atk: 64, def: 26, spd: 3.0, rate: 0.75, range: 2.2, radius: 1.1, coins: 400, from: 99, weight: 0, color: '#3a3450', accent: '#7dffcf', shape: 'boss-cavaliere', boss: true },
  { id: 'boss-golem', name: 'Cuore di Lava', ai: 'boss', hp: 2500, atk: 60, def: 26, spd: 2.4, rate: 0.6, range: 2.2, radius: 1.25, coins: 130, from: 20, weight: 1, color: '#3d2b1f', accent: '#ff6b00', shape: 'boss-golem', boss: true },
  // in fondo ai sotterranei: il guardiano di bronzo dei Fondatori (custode.ts)
  { id: 'boss-custode', name: 'Ottone, il Guardiano senza Chiave', ai: 'boss', hp: 2900, atk: 62, def: 30, spd: 2.5, rate: 0.65, range: 2.3, radius: 1.25, coins: 260, from: 99, weight: 0, color: '#b8803c', accent: '#8fe8ff', shape: 'boss-custode', boss: true },
];

/**
 * I boss erranti: non stanno in una tana né nella Torre, girano per il mondo aperto (barru.ts).
 * Fuori da BOSSES, così i custodi della Torre e i boss dei piani restano quelli di sempre.
 */
export const WANDERERS: EnemyDef[] = [
  // il boss errante: Barrù, il Gigante delle Nebbie (cammina fra le regioni, mai nel villaggio; barru.ts)
  { id: 'boss-barru', name: 'Barrù, il Gigante delle Nebbie', ai: 'boss', hp: 4200, atk: 64, def: 24, spd: 2.5, rate: 0.6, range: 2.4, radius: 1.45, coins: 420, from: 99, weight: 0, color: '#1c1c22', accent: '#cfd8e3', shape: 'boss-barru', boss: true },
  // il secondo: Avrà Aura, il Gigante del Tramonto (aura.ts), più svelto e un po' meno coriaceo
  { id: 'boss-aura', name: 'Avrà Aura, il Gigante del Tramonto', ai: 'boss', hp: 3900, atk: 66, def: 22, spd: 2.8, rate: 0.65, range: 2.4, radius: 1.45, coins: 420, from: 99, weight: 0, color: '#5a3a9c', accent: '#ffc52e', shape: 'boss-aura', boss: true },
];

export const ENEMY_BY_ID: Record<string, EnemyDef> = Object.fromEntries([...ENEMIES, ...BOSSES, ...WANDERERS].map((e) => [e.id, e]));

/** Moltiplicatore di vita e danni dei mostri per piano. */
export function floorScale(floor: number): { hp: number; atk: number } {
  const f = floor - 1;
  return { hp: Math.pow(1.13, f), atk: Math.pow(1.09, f) };
}

export function isBossFloor(floor: number): boolean {
  return floor % 5 === 0;
}

export function bossForFloor(floor: number): EnemyDef {
  const i = Math.floor(floor / 5 - 1) % BOSSES.length;
  return BOSSES[i];
}

export function enemiesForFloor(floor: number): EnemyDef[] {
  return ENEMIES.filter((e) => e.from <= floor);
}
