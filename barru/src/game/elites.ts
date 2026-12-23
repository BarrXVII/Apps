// Nemici d'élite: mostri rari con un nome proprio, un tratto speciale, un'aura del colore del tratto
// e un bottino migliore. Nascono nei campi d'élite del mondo aperto, ogni tanto in un campo
// qualsiasi (ELITE_ROAM_CHANCE), dalle bare maledette, come guardiani di chiese e torri e negli
// eventi del mostro antico. Le regole di combattimento dei tratti stanno in combat.ts (makeElite,
// drOf, damage, kill, updateEnemy); qui ci sono i dati, i nomi e il bottino in più.
import type { EnemyDef } from './enemies';

export type EliteTrait = 'veloce' | 'corazzato' | 'evocatore' | 'esplosivo' | 'vampiro';

export interface TraitDef {
  id: EliteTrait;
  /** come si chiama il tratto (HUD e bestiario) */
  name: string;
  /** secondo nome del campione */
  epithet: string;
  /** colore dell'aura e delle particelle, e il suo riflesso chiaro */
  color: string;
  color2: string;
  /** cosa fa, in una riga */
  desc: string;
  /** moltiplicatori rispetto a un'élite normale */
  hp: number;
  atk: number;
  spd: number;
  rate: number;
  /** materiale in più che lascia (oltre a quelli dell'élite) */
  drop: string;
}

export const TRAITS: Record<EliteTrait, TraitDef> = {
  veloce: { id: 'veloce', name: 'Fulmineo', epithet: 'Piè di Lampo', color: '#5ce1ff', color2: '#e8fbff', desc: 'Velocissimo: attacca a raffica. Paralo e contrattacca.', hp: 0.85, atk: 1, spd: 1.45, rate: 1.4, drop: 'essenza-fulmine' },
  corazzato: { id: 'corazzato', name: 'Corazzato', epithet: 'Pelle di Ferro', color: '#ffc94a', color2: '#fff3c4', desc: 'Corazza d’oro: i colpi lo graffiano appena. Rompigli la guardia.', hp: 1.1, atk: 1, spd: 0.85, rate: 0.9, drop: 'ferro-nero' },
  evocatore: { id: 'evocatore', name: 'Evocatore', epithet: 'Mille Zanne', color: '#b47cff', color2: '#ecdcff', desc: 'Chiama piccoli della sua razza. Abbattilo per primo.', hp: 1, atk: 0.9, spd: 1, rate: 1, drop: 'essenza-veleno' },
  esplosivo: { id: 'esplosivo', name: 'Ardente', epithet: 'Cuore di Brace', color: '#ff6a1a', color2: '#ffe08a', desc: 'Quando cade esplode: allontanati appena lo abbatti.', hp: 0.95, atk: 1.1, spd: 1.05, rate: 1, drop: 'essenza-fuoco' },
  vampiro: { id: 'vampiro', name: 'Sanguinario', epithet: 'Sete Rossa', color: '#ff2a55', color2: '#ffc0cc', desc: 'Ogni colpo che dà lo cura. Non dargli tregua.', hp: 1, atk: 1.05, spd: 1.1, rate: 1.05, drop: 'scaglia-antica' },
};
export const TRAIT_IDS = Object.keys(TRAITS) as EliteTrait[];

const NAMES = ['Grakka', 'Morvak', 'Zannagrigia', 'Ossorotto', 'Brunhal', 'Skarn', 'Vesh', 'Ghorm', 'Raspa', 'Tharg', 'Ulka', 'Drevo', 'Kragh', 'Nyss', 'Sorbo', 'Malgrin', 'Torva', 'Ruggine', 'Fosco', 'Ombretta'];

/** probabilità che il primo mostro di un campo qualsiasi (fuori dai Prati) sia un campione */
export const ELITE_ROAM_CHANCE = 0.05;
/** evocatore: ogni quanto chiama rinforzi, e quanti piccoli al massimo in giro */
export const SUMMON_EVERY = 8;
export const SUMMON_MAX = 4;
/** corazzato: parte del danno che la corazza assorbe */
export const ARMOR_DR = 0.35;
/** vampiro: parte del danno dato che torna in vita */
export const VAMP_LEECH = 0.35;

/** Il tratto di un campione: le melme non evocano (si dividono già), i volanti non portano corazza. */
export function pickTrait(def: EnemyDef, rnd: () => number): EliteTrait {
  const pool = TRAIT_IDS.filter((t) => !(t === 'evocatore' && def.ai === 'melma') && !(t === 'corazzato' && def.ai === 'volante'));
  return pool[Math.floor(rnd() * pool.length) % pool.length];
}

/** Il nome proprio: "Skarn Pelle di Ferro". */
export function eliteName(trait: EliteTrait, rnd: () => number): string {
  return `${NAMES[Math.floor(rnd() * NAMES.length) % NAMES.length]} ${TRAITS[trait].epithet}`;
}

/** Bottino in più di un campione, oltre a quello dell'élite (materials.ts): il materiale del suo tratto. */
export function eliteBonus(trait: string | undefined, tier: number, rnd: () => number): { id: string; n: number }[] {
  const t = TRAITS[trait as EliteTrait];
  if (!t) return [];
  return [{ id: t.drop, n: 1 + (tier >= 8 && rnd() < 0.5 ? 1 : 0) }];
}
