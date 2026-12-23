// Buste di carte: probabilità per rarità, garanzie, pietà (leggendaria assicurata) e applicazione al profilo.
import { markNewSkin } from './skins';
import { HEROES, HERO_BY_ID, MAX_LEVEL, COPIES_FOR_LEVEL, type Rarity, RARITIES } from './heroes';
import type { Profile } from './save';
import type { Rng } from './rng';

export type PackId = 'bronzo' | 'argento' | 'oro' | 'benvenuto';

export interface PackDef {
  id: PackId;
  name: string;
  price: number;
  cards: number;
  /** pesi per comune, rara, epica, leggendaria */
  weights: [number, number, number, number];
  /** l'ultima carta è almeno di questa rarità */
  guarantee?: Rarity;
  color: string;
  accent: string;
  desc: string;
}

export const PACKS: Record<PackId, PackDef> = {
  bronzo: {
    id: 'bronzo',
    name: 'Busta di Bronzo',
    price: 120,
    cards: 3,
    weights: [70, 25, 4.5, 0.5],
    color: '#b87333',
    accent: '#ffd8b0',
    desc: '3 carte',
  },
  argento: {
    id: 'argento',
    name: "Busta d'Argento",
    price: 350,
    cards: 4,
    weights: [50, 36, 11, 3],
    guarantee: 'rara',
    color: '#9aa9b9',
    accent: '#ffffff',
    desc: '4 carte, almeno una Rara',
  },
  oro: {
    id: 'oro',
    name: "Busta d'Oro",
    price: 900,
    cards: 5,
    weights: [25, 45, 22, 8],
    guarantee: 'epica',
    color: '#e0a526',
    accent: '#fff2b3',
    desc: '5 carte, almeno una Epica',
  },
  benvenuto: {
    id: 'benvenuto',
    name: 'Busta di Benvenuto',
    price: 0,
    cards: 3,
    weights: [100, 0, 0, 0],
    color: '#5b8def',
    accent: '#e0ecff',
    desc: 'La tua prima squadra',
  },
};

/** Dopo tante buste senza Leggendaria, la prossima ne contiene una. */
export const PITY_LEGENDARY = 30;
export const SKIN_CHANCE = 0.15;

export const DUPLICATE_MAXED_COINS: Record<Rarity, number> = {
  comune: 40,
  rara: 100,
  epica: 250,
  leggendaria: 600,
};

export type PackCard =
  | { kind: 'eroe'; heroId: string; rarity: Rarity; isNew: boolean; levelUp: boolean; level: number; coins: number }
  | { kind: 'skin'; heroId: string; skinId: string; rarity: Rarity }
  | { kind: 'monete'; amount: number; rarity: Rarity };

const rank = (r: Rarity) => RARITIES.indexOf(r);

export function rollRarity(pack: PackDef, rng: Rng, atLeast?: Rarity): Rarity {
  const min = atLeast ? rank(atLeast) : 0;
  const pool = RARITIES.filter((r) => rank(r) >= min);
  return rng.weighted(pool, (r) => pack.weights[rank(r)] || (rank(r) === min ? 1 : 0));
}

function lockedSkins(profile: Profile, rarity: Rarity): { heroId: string; skinId: string }[] {
  const out: { heroId: string; skinId: string }[] = [];
  for (const [heroId, owned] of Object.entries(profile.heroes)) {
    const def = HERO_BY_ID[heroId];
    if (!def) continue;
    for (const s of def.skins) {
      if (s.rarity === rarity && !owned.skins.includes(s.id)) out.push({ heroId, skinId: s.id });
    }
  }
  return out;
}

/**
 * Apre una busta e applica subito il risultato al profilo.
 * Ritorna le carte in ordine di rivelazione (la più rara per ultima).
 */
export function openPack(profile: Profile, packId: PackId, rng: Rng): PackCard[] {
  const pack = PACKS[packId];
  const cards: PackCard[] = [];

  if (packId === 'benvenuto') {
    for (const id of ['bruno', 'lia', 'nina']) cards.push(grantHero(profile, id));
    return cards;
  }

  const rarities: Rarity[] = [];
  for (let i = 0; i < pack.cards; i++) {
    const last = i === pack.cards - 1;
    rarities.push(rollRarity(pack, rng, last ? pack.guarantee : undefined));
  }
  profile.pity += 1;
  if (!rarities.includes('leggendaria') && profile.pity >= PITY_LEGENDARY) {
    rarities[rarities.length - 1] = 'leggendaria';
  }
  if (rarities.includes('leggendaria')) profile.pity = 0;
  rarities.sort((a, b) => rank(a) - rank(b));

  for (const rarity of rarities) {
    // Ogni tanto una carta skin per un eroe che già possiedi.
    if (rng.chance(SKIN_CHANCE)) {
      const options = lockedSkins(profile, rarity);
      if (options.length) {
        const pick = rng.pick(options);
        profile.heroes[pick.heroId].skins.push(pick.skinId);
        markNewSkin(profile, pick.heroId, pick.skinId);
        cards.push({ kind: 'skin', heroId: pick.heroId, skinId: pick.skinId, rarity });
        continue;
      }
    }
    const pool = HEROES.filter((h) => h.rarity === rarity);
    // Leggero favore per gli eroi che non hai ancora.
    const hero = rng.weighted(pool, (h) => (profile.heroes[h.id] ? 1 : 1.6));
    cards.push(grantHero(profile, hero.id));
  }
  profile.packsOpened += 1;
  return cards;
}

export function grantHero(profile: Profile, heroId: string): PackCard {
  const def = HERO_BY_ID[heroId];
  const owned = profile.heroes[heroId];
  if (!owned) {
    profile.heroes[heroId] = { level: 1, copies: 0, skins: ['base'], skin: 'base' };
    return { kind: 'eroe', heroId, rarity: def.rarity, isNew: true, levelUp: false, level: 1, coins: 0 };
  }
  if (owned.level >= MAX_LEVEL) {
    const coins = DUPLICATE_MAXED_COINS[def.rarity];
    profile.coins += coins;
    return { kind: 'eroe', heroId, rarity: def.rarity, isNew: false, levelUp: false, level: owned.level, coins };
  }
  // ogni carta uguale avvicina al livello successivo
  owned.copies += 1;
  let levelUp = false;
  if (owned.copies >= COPIES_FOR_LEVEL[owned.level]) {
    owned.copies = 0;
    owned.level += 1;
    levelUp = true;
  }
  return { kind: 'eroe', heroId, rarity: def.rarity, isNew: false, levelUp, level: owned.level, coins: 0 };
}

/** Probabilità teorica di almeno una carta di quella rarità in una busta (senza pietà). */
export function rarityOdds(pack: PackDef): Record<Rarity, number> {
  const total = pack.weights.reduce((a, b) => a + b, 0);
  return Object.fromEntries(RARITIES.map((r, i) => [r, pack.weights[i] / total])) as Record<Rarity, number>;
}
