// Quale effetto pixelfx accompagna ogni attacco dei mostri e dei boss. Solo nomi: i fogli e il modo di
// mostrarli stanno in pixelfx.ts, qui non si disegna niente. I nomi sono quelli del catalogo di pixelfx,
// Copyright (c) 2026 Patch, Copyright (c) 2026 Hugo Duprez, MIT.
// `terra` si posa sul terreno nella prospettiva vera e il suo fronte arriva al raggio del colpo, mai oltre.

export interface EffettiMostro {
  /** un effetto per ogni mossa base di repertorio.ts, nello stesso ordine */
  colpi: string[];
  comparsa: string;
  morte: string;
}

export const EFFETTI: Record<string, EffettiMostro> = {
  topo: { colpi: ['impacts/hit-spark', 'impacts/hit-spark'], comparsa: 'spawn/poof', morte: 'spawn/poof' },
  lupo: { colpi: ['impacts/hit-spark', 'impacts/crit-hit', 'impacts/hit-spark'], comparsa: 'spawn/poof', morte: 'spawn/poof' },
  goblin: { colpi: ['impacts/crit-hit', 'impacts/hit-spark'], comparsa: 'spawn/poof', morte: 'spawn/poof' },
  ghoul: { colpi: ['impacts/crit-hit', 'impacts/crit-hit', 'impacts/crit-hit'], comparsa: 'shadow/grasping-hands', morte: 'spawn/disintegrate' },
  pipistrello: { colpi: ['impacts/crit-hit', 'impacts/hit-spark'], comparsa: 'spawn/poof', morte: 'spawn/poof' },
  avvoltoio: { colpi: ['impacts/crit-hit', 'impacts/hit-spark'], comparsa: 'spawn/poof', morte: 'spawn/poof' },
  falena: { colpi: ['nature/spore-burst', 'impacts/hit-spark'], comparsa: 'spawn/poof', morte: 'spawn/disintegrate' },
  diavoletto: { colpi: ['fire/fireball', 'impacts/hit-spark'], comparsa: 'spawn/spawn-portal', morte: 'spawn/dissolve-burn' },
  fantasma: { colpi: ['shadow/shadow-flames', 'shadow/curse'], comparsa: 'spawn/soul-rise', morte: 'spawn/soul-rise' },
  melma: { colpi: ['nature/acid-splash', 'impacts/blunt-hit'], comparsa: 'nature/acid-splash', morte: 'nature/toxic-puddle' },
  fungo: { colpi: ['nature/spore-burst', 'impacts/blunt-hit'], comparsa: 'nature/spore-burst', morte: 'nature/poison-cloud' },
  verme: { colpi: ['impacts/hit-spark', 'explosions/dirt-explosion'], comparsa: 'explosions/dirt-explosion', morte: 'explosions/dirt-explosion' },
  ragno: { colpi: ['impacts/hit-spark', 'nature/acid-splash'], comparsa: 'spawn/poof', morte: 'nature/acid-splash' },
  scorpione: { colpi: ['nature/acid-splash', 'impacts/crit-hit'], comparsa: 'explosions/dirt-explosion', morte: 'spawn/poof' },
  granchio: { colpi: ['impacts/crit-hit', 'impacts/blunt-hit'], comparsa: 'water/splash', morte: 'water/splash' },
  salamandra: { colpi: ['fire/fire-breath', 'impacts/hit-spark'], comparsa: 'fire/flame-pillar', morte: 'spawn/dissolve-burn' },
  ossario: { colpi: ['impacts/blunt-hit', 'impacts/heavy-landing'], comparsa: 'spawn/summon-rise', morte: 'spawn/disintegrate' },
  scheletro: { colpi: ['impacts/hit-spark', 'impacts/crit-hit'], comparsa: 'spawn/summon-rise', morte: 'spawn/disintegrate' },
  mummia: { colpi: ['shadow/curse', 'impacts/blunt-hit'], comparsa: 'spawn/summon-rise', morte: 'spawn/disintegrate' },
  annegato: { colpi: ['water/splash', 'water/splash'], comparsa: 'water/geyser', morte: 'water/splash' },
  orco: { colpi: ['impacts/heavy-landing', 'impacts/blunt-hit'], comparsa: 'impacts/heavy-landing', morte: 'impacts/heavy-landing' },
  troll: { colpi: ['impacts/ground-slam', 'impacts/blunt-hit'], comparsa: 'impacts/heavy-landing', morte: 'impacts/heavy-landing' },
  yeti: { colpi: ['ice/ice-spikes', 'ice/snowflake-burst'], comparsa: 'ice/snowflake-burst', morte: 'ice/ice-shatter' },
  'golem-roccia': { colpi: ['impacts/blunt-hit', 'impacts/ground-slam'], comparsa: 'nature/earth-spike', morte: 'nature/boulder' },
  automa: { colpi: ['lightning/zap-hit', 'impacts/blunt-hit'], comparsa: 'lightning/charge-up', morte: 'explosions/plasma-explosion' },
  cinghiale: { colpi: ['impacts/crit-hit', 'impacts/heavy-landing'], comparsa: 'spawn/poof', morte: 'spawn/poof' },
  arciere: { colpi: ['projectiles/arrow'], comparsa: 'spawn/poof', morte: 'spawn/poof' },
  sciamano: { colpi: ['shadow/shadow-flames'], comparsa: 'spawn/spawn-portal', morte: 'spawn/disintegrate' },
  rospo: { colpi: ['nature/acid-splash'], comparsa: 'water/splash', morte: 'nature/toxic-puddle' },
  cristallino: { colpi: ['ice/ice-lance'], comparsa: 'ice/ice-crystal', morte: 'ice/ice-shatter' },
  lanterna: { colpi: ['fire/spirit-flame'], comparsa: 'fire/spirit-flame', morte: 'spawn/soul-rise' },
};

/** Speciali dei boss: `zona` allo scoppio di ogni cerchio di pericolo, `onda` per quella attorno a lui, `tiro` per i proiettili. */
export interface EffettiSpeciale {
  carica?: string;
  zona?: string;
  onda?: string;
  tiro?: string;
}
export interface EffettiBoss {
  colpi: string[];
  morte: string;
  0: EffettiSpeciale;
  1: EffettiSpeciale;
}

export const EFFETTI_BOSS: Record<string, EffettiBoss> = {
  'boss-ratto': { colpi: ['impacts/heavy-landing', 'impacts/crit-hit'], morte: 'spawn/poof', 0: { carica: 'spawn/spawn-portal' }, 1: { zona: 'impacts/crit-hit' } },
  'boss-cavaliere': { colpi: ['impacts/crit-hit', 'impacts/hit-spark', 'impacts/crit-hit'], morte: 'spawn/disintegrate', 0: { onda: 'impacts/ground-slam' }, 1: { carica: 'shadow/necro-skulls', tiro: 'shadow/necro-skulls' } },
  'boss-ragno': { colpi: ['impacts/heavy-landing', 'nature/acid-splash'], morte: 'nature/acid-splash', 0: { carica: 'nature/acid-splash', zona: 'shadow/shadow-tendrils' }, 1: { zona: 'impacts/ground-slam' } },
  'boss-scorpione': { colpi: ['nature/acid-splash', 'impacts/crit-hit'], morte: 'nature/tornado', 0: { zona: 'explosions/dirt-explosion' }, 1: { onda: 'nature/tornado', tiro: 'projectiles/arrow' } },
  'boss-wyrm': { colpi: ['ice/snowflake-burst', 'ice/ice-spikes'], morte: 'ice/ice-shatter', 0: { carica: 'ice/frost-breath', tiro: 'ice/ice-lance' }, 1: { zona: 'ice/icicle-fall', onda: 'ice/frost-nova' } },
  'boss-spore': { colpi: ['nature/spore-burst', 'nature/thorns'], morte: 'nature/spore-burst', 0: { zona: 'nature/poison-cloud' }, 1: { onda: 'nature/thorns', tiro: 'nature/spore-burst' } },
  'boss-troll': { colpi: ['impacts/ground-slam', 'impacts/blunt-hit', 'nature/quake'], morte: 'impacts/ground-slam', 0: { zona: 'nature/earth-spike' }, 1: { onda: 'nature/quake' } },
  'boss-cristallo': { colpi: ['ice/ice-shatter', 'ice/ice-spikes'], morte: 'ice/ice-shatter', 0: { zona: 'ice/ice-spikes', tiro: 'ice/ice-lance' }, 1: { carica: 'ice/ice-crystal', onda: 'explosions/plasma-explosion' } },
  'boss-verme': { colpi: ['explosions/dirt-explosion', 'impacts/crit-hit'], morte: 'explosions/dirt-explosion', 0: { zona: 'explosions/dirt-explosion' }, 1: { zona: 'nature/toxic-puddle', tiro: 'nature/acid-splash' } },
  'boss-ares': { colpi: ['impacts/crit-hit', 'fire/flame-pillar', 'fire/fire-tornado'], morte: 'spawn/dissolve-burn', 0: { zona: 'fire/flame-pillar' }, 1: { carica: 'fire/fire-breath', onda: 'fire/fire-ring', tiro: 'fire/fireball' } },
  'boss-golem': { colpi: ['fire/flame-pillar', 'impacts/ground-slam'], morte: 'explosions/big-explosion', 0: { zona: 'fire/meteor' }, 1: { onda: 'fire/fire-ring', tiro: 'fire/fireball' } },
  'boss-vigilio': { colpi: ['shadow/shadow-flames', 'impacts/crit-hit', 'impacts/hit-spark'], morte: 'spawn/soul-rise', 0: { zona: 'shadow/grasping-hands' }, 1: { carica: 'shadow/hex-sigil', zona: 'shadow/shadow-tendrils', onda: 'shadow/dark-explosion', tiro: 'shadow/necro-skulls' } },
  'boss-custode': { colpi: ['lightning/zap-hit', 'impacts/ground-slam'], morte: 'lightning/thunderclap', 0: { zona: 'lightning/lightning-strike' }, 1: { carica: 'lightning/charge-up', zona: 'lightning/lightning-strike', onda: 'lightning/thunderclap' } },
  'boss-barru': { colpi: ['impacts/ground-slam', 'impacts/blunt-hit', 'impacts/ground-slam'], morte: 'shadow/dark-explosion', 0: { zona: 'nature/quake', onda: 'nature/quake' }, 1: { carica: 'explosions/smoke-bomb', zona: 'nature/boulder', onda: 'impacts/ground-slam', tiro: 'nature/boulder' } },
};

/** quelli che vanno rifatti nel mondo, sul terreno, invece che su un cartello rivolto alla camera */
export const A_TERRA = new Set([
  'fire/fire-ring', 'ice/frost-nova', 'ice/ice-spikes', 'impacts/ground-slam', 'impacts/heavy-landing', 'nature/quake',
  'nature/thorns', 'nature/toxic-puddle', 'nature/poison-cloud', 'lightning/thunderclap', 'spawn/spawn-portal',
]);

/** tutti gli effetti richiesti, una volta sola */
export const RICHIESTI = [
  ...new Set([
    ...Object.values(EFFETTI).flatMap((e) => [...e.colpi, e.comparsa, e.morte]),
    ...Object.values(EFFETTI_BOSS).flatMap((e) => [...e.colpi, e.morte, ...Object.values(e[0]), ...Object.values(e[1])]),
  ]),
].sort();
