// Armature e accessori: elmo, armatura, guanti, stivali e anello per ogni eroe. Si trovano nei bauli (più
// ricchi nelle zone pericolose), li lasciano i boss e qualche mini-boss raro. Come per le armi, i
// bonus sono modificatori che si sommano alle statistiche dell'eroe e si tolgono esattamente
// quando il pezzo viene tolto: le statistiche base non vengono mai toccate.
import type { Stats, Rarity } from './heroes';

export type GearSlot = 'elmo' | 'armatura' | 'guanti' | 'stivali' | 'anello';

export interface GearDef {
  id: string;
  name: string;
  slot: GearSlot;
  rarity: Rarity;
  /** da che livello di zona può uscire nei bauli (0 = mai nei bauli) */
  tier: number;
  /** difesa in punti (si somma a quella dell'eroe) */
  def?: number;
  /** frazioni: 0.1 = +10% */
  hp?: number;
  atk?: number;
  rate?: number;
  spd?: number;
  /** punti di critico in più (0.05 = +5) */
  crit?: number;
  /** colore principale e del dettaglio, per l'icona */
  color: string;
  trim: string;
  lore: string;
  /** chi lo lascia, se non esce nei bauli */
  boss?: string;
}

export const GEAR: GearDef[] = [
  // ── elmi ──
  { id: 'cappuccio-cuoio', name: 'Cappuccio di cuoio', slot: 'elmo', rarity: 'comune', tier: 1, def: 4, hp: 0.03, color: '#8a5a3a', trim: '#c8a070', lore: 'Puzza di pioggia e di strada.' },
  { id: 'elmo-ferro', name: 'Elmo di ferro', slot: 'elmo', rarity: 'comune', tier: 3, def: 8, color: '#8a94a0', trim: '#c8d0d8', lore: 'Ammaccato in tre punti. Ha funzionato tre volte.' },
  { id: 'cappuccio-ombra', name: 'Cappuccio d’ombra', slot: 'elmo', rarity: 'rara', tier: 5, def: 5, crit: 0.04, color: '#3a3448', trim: '#9b7fd6', lore: 'Chi lo indossa vede i punti deboli prima del colpo.' },
  { id: 'elmo-ossa', name: 'Elmo d’ossa', slot: 'elmo', rarity: 'rara', tier: 6, def: 10, hp: 0.06, color: '#d8ccb0', trim: '#6a5a40', lore: 'Un teschio di troppo, cucito sul ferro.' },
  { id: 'corona-brace', name: 'Corona di brace', slot: 'elmo', rarity: 'epica', tier: 8, def: 10, atk: 0.08, color: '#4a2a22', trim: '#ff7a2a', lore: 'Le punte non smettono mai di ardere.' },
  { id: 'elmo-brina', name: 'Elmo di brina', slot: 'elmo', rarity: 'epica', tier: 10, def: 16, hp: 0.08, color: '#9fc8e8', trim: '#ffffff', lore: 'Fiato condensato in metallo.' },
  { id: 'corona-ratti', name: 'Corona del Re dei Ratti', slot: 'elmo', rarity: 'rara', tier: 0, boss: 'boss-ratto', def: 7, crit: 0.05, color: '#c8a040', trim: '#6a4a2a', lore: 'Rosicchiata sul bordo. È ancora d’oro.' },
  { id: 'berretto-nebbie', name: 'Berretto del Gigante', slot: 'elmo', rarity: 'leggendaria', tier: 0, boss: 'boss-barru', def: 12, hp: 0.1, spd: 0.06, crit: 0.04, color: '#16161a', trim: '#e8dcc0', lore: 'Nero davanti, rete color crema dietro. Ti sta largo, ma nessuno ti chiede più che vuoi.' },
  { id: 'corona-spore', name: 'Corona della Madre', slot: 'elmo', rarity: 'leggendaria', tier: 0, boss: 'boss-spore', def: 14, atk: 0.1, crit: 0.05, color: '#5a3a7a', trim: '#d6ff7a', lore: 'Germoglia piano sulla testa di chi la porta.' },
  // ── armature ──
  { id: 'giubba-cuoio', name: 'Giubba di cuoio', slot: 'armatura', rarity: 'comune', tier: 1, def: 6, hp: 0.05, color: '#8a5a3a', trim: '#5a3a22', lore: 'Comoda, calda, tagliata male.' },
  { id: 'cotta-maglia', name: 'Cotta di maglia', slot: 'armatura', rarity: 'comune', tier: 3, def: 12, hp: 0.06, color: '#8a94a0', trim: '#5a6470', lore: 'Mille anelli, nessuno uguale all’altro.' },
  { id: 'armatura-ranger', name: 'Armatura del ramingo', slot: 'armatura', rarity: 'rara', tier: 4, def: 8, hp: 0.05, spd: 0.06, color: '#4a6a3a', trim: '#c8a070', lore: 'Non fa rumore, nemmeno correndo.' },
  { id: 'corazza-palude', name: 'Corazza di scaglie', slot: 'armatura', rarity: 'rara', tier: 5, def: 14, hp: 0.1, color: '#4a5a3a', trim: '#9fbf6a', lore: 'Scaglie di rospo gigante, cucite a mano.' },
  { id: 'armatura-ossa', name: 'Armatura del re caduto', slot: 'armatura', rarity: 'epica', tier: 0, boss: 'boss-cavaliere', def: 18, hp: 0.12, color: '#6a6a7a', trim: '#b98cff', lore: 'Il cavaliere non l’ha mai tolta. Ora è tua.' },
  { id: 'piastre-cenere', name: 'Piastre di cenere', slot: 'armatura', rarity: 'epica', tier: 8, def: 22, hp: 0.1, atk: 0.05, color: '#3a2a26', trim: '#ff5a1a', lore: 'Forgiate nella lava, ancora tiepide.' },
  { id: 'manto-sabbia', name: 'Manto delle dune', slot: 'armatura', rarity: 'epica', tier: 9, def: 14, spd: 0.08, rate: 0.06, color: '#d8b878', trim: '#8a5a2a', lore: 'Leggero come il vento caldo del sud.' },
  { id: 'felpa-tramonto', name: 'Felpa del Tramonto', slot: 'armatura', rarity: 'leggendaria', tier: 0, boss: 'boss-aura', def: 20, hp: 0.14, spd: 0.07, crit: 0.04, color: '#5b3aa6', trim: '#ffc52e', lore: 'Taglia gigante, maniche da arrotolare. Tiene caldo come le sette di sera d’agosto.' },
  { id: 'corazza-wyrm', name: 'Corazza del Wyrm', slot: 'armatura', rarity: 'leggendaria', tier: 0, boss: 'boss-wyrm', def: 28, hp: 0.18, color: '#5a86b8', trim: '#dff4ff', lore: 'Ogni scaglia è un pezzo di inverno.' },
  // ── guanti ──
  { id: 'guanti-cuoio', name: 'Guanti di cuoio', slot: 'guanti', rarity: 'comune', tier: 1, def: 2, rate: 0.03, color: '#8a5a3a', trim: '#c8a070', lore: 'Consumati sul palmo a forza di stringere.' },
  { id: 'guanti-ferro', name: 'Manopole di ferro', slot: 'guanti', rarity: 'comune', tier: 3, def: 5, atk: 0.03, color: '#8a94a0', trim: '#c8d0d8', lore: 'Pesanti: ogni pugno vale doppio.' },
  { id: 'guanti-arciere', name: 'Guanti dell’arciere', slot: 'guanti', rarity: 'rara', tier: 4, rate: 0.07, crit: 0.02, color: '#4a6a3a', trim: '#e8d8a0', lore: 'Due dita scoperte, per sentire la corda.' },
  { id: 'guanti-brace', name: 'Guanti di brace', slot: 'guanti', rarity: 'epica', tier: 8, def: 6, atk: 0.07, rate: 0.04, color: '#3a2a26', trim: '#ff7a2a', lore: 'Fumano appena li togli.' },
  { id: 'guanti-spettro', name: 'Mani dello spettro', slot: 'guanti', rarity: 'epica', tier: 10, rate: 0.1, crit: 0.04, color: '#5a5a7a', trim: '#b98cff', lore: 'Trapassano le armature come nebbia.' },
  // ── stivali ──
  { id: 'stivali-cuoio', name: 'Stivali da viandante', slot: 'stivali', rarity: 'comune', tier: 1, def: 2, spd: 0.04, color: '#6a4a2a', trim: '#c8a070', lore: 'Hanno visto più strade del loro padrone.' },
  { id: 'schinieri-ferro', name: 'Schinieri di ferro', slot: 'stivali', rarity: 'comune', tier: 3, def: 6, hp: 0.03, color: '#8a94a0', trim: '#c8d0d8', lore: 'Fanno rumore, ma nessuno ti morde le caviglie.' },
  { id: 'stivali-palude', name: 'Stivali di giunco', slot: 'stivali', rarity: 'rara', tier: 5, def: 4, spd: 0.08, color: '#4a5a3a', trim: '#9fbf6a', lore: 'Asciutti anche nel fango più nero.' },
  { id: 'stivali-sabbia', name: 'Sandali delle dune', slot: 'stivali', rarity: 'epica', tier: 9, spd: 0.12, rate: 0.04, color: '#d8b878', trim: '#8a5a2a', lore: 'Non lasciano impronte sulla sabbia.' },
  { id: 'stivali-brina', name: 'Passi di brina', slot: 'stivali', rarity: 'leggendaria', tier: 11, def: 8, spd: 0.12, hp: 0.06, color: '#9fc8e8', trim: '#ffffff', lore: 'Dove passano, l’erba si copre di gelo.' },
  // ── anelli ──
  { id: 'anello-rame', name: 'Anello di rame', slot: 'anello', rarity: 'comune', tier: 1, atk: 0.04, color: '#c87a3a', trim: '#ffd8a0', lore: 'Lascia il dito verde. E i nemici a terra.' },
  { id: 'anello-vita', name: 'Anello della vita', slot: 'anello', rarity: 'comune', tier: 2, hp: 0.08, color: '#c8c8d0', trim: '#ff5d73', lore: 'Un rubino che batte come un cuore.' },
  { id: 'anello-falco', name: 'Anello del falco', slot: 'anello', rarity: 'rara', tier: 4, crit: 0.06, color: '#c8a040', trim: '#7fd6ff', lore: 'Vede lontano, colpisce giusto.' },
  { id: 'anello-vento', name: 'Anello del vento', slot: 'anello', rarity: 'rara', tier: 5, spd: 0.08, color: '#c8d0d8', trim: '#9fe7ff', lore: 'Fischia piano quando corri.' },
  { id: 'anello-tela', name: 'Anello della Regina', slot: 'anello', rarity: 'rara', tier: 0, boss: 'boss-ragno', rate: 0.08, crit: 0.03, color: '#3a3a4a', trim: '#9fbf6a', lore: 'Un filo di seta che non si spezza mai.' },
  { id: 'anello-furia', name: 'Anello della furia', slot: 'anello', rarity: 'epica', tier: 6, rate: 0.1, color: '#8a2a2a', trim: '#ffb347', lore: 'Scalda il sangue e la mano.' },
  { id: 'anello-lava', name: 'Cuore di lava', slot: 'anello', rarity: 'epica', tier: 0, boss: 'boss-golem', atk: 0.1, hp: 0.06, color: '#3a2a26', trim: '#ff7a2a', lore: 'Una goccia del golem, chiusa nell’oro.' },
  { id: 'sigillo-re', name: 'Sigillo dell’imperatore', slot: 'anello', rarity: 'leggendaria', tier: 0, boss: 'boss-scorpione', atk: 0.12, crit: 0.06, rate: 0.06, color: '#ffd23f', trim: '#c8302a', lore: 'Il pungiglione lo portava al posto della coda.' },
  { id: 'anello-custode', name: 'Anello del Custode', slot: 'anello', rarity: 'leggendaria', tier: 0, boss: 'boss-custode', atk: 0.1, hp: 0.12, crit: 0.05, color: '#c88c42', trim: '#8fe8ff', lore: 'Era l’anello del mazzo di chiavi. Le chiavi, no.' },
  { id: 'anello-luna', name: 'Anello della luna', slot: 'anello', rarity: 'leggendaria', tier: 0, atk: 0.1, hp: 0.1, crit: 0.04, color: '#d8e0f0', trim: '#b98cff', lore: 'Lo lascia solo chi cammina di notte: un mini-boss antico.' },
  // ── posti segreti (settima mappa): non escono nei bauli ──
  { id: 'guanti-contrabbandiere', name: 'Guanti del contrabbandiere', slot: 'guanti', rarity: 'rara', tier: 0, def: 6, rate: 0.07, crit: 0.03, color: '#4a3a2a', trim: '#c8a060', lore: 'Dita sottili per aprire casse che non sono tue.' },
  { id: 'stivali-radura', name: 'Stivali della radura', slot: 'stivali', rarity: 'epica', tier: 0, def: 8, spd: 0.1, hp: 0.06, color: '#3a5a2a', trim: '#d8f08a', lore: 'Non lasciano impronte. I fiori si rialzano dopo il passo.' },
  { id: 'anello-sommerso', name: 'Anello sommerso', slot: 'anello', rarity: 'epica', tier: 0, hp: 0.1, atk: 0.06, color: '#2a5a6a', trim: '#8affd0', lore: 'Ha passato cento anni sott’acqua e non ha perso il suo verde.' },
  { id: 'stivali-corsaro', name: 'Stivali del corsaro', slot: 'stivali', rarity: 'epica', tier: 0, def: 7, spd: 0.09, crit: 0.04, color: '#3a2a26', trim: '#c8a040', lore: 'Risvolto alto, fibbia d’oro. Dentro c’era ancora la sabbia.' },
  { id: 'anello-maree', name: 'Anello delle maree', slot: 'anello', rarity: 'leggendaria', tier: 0, hp: 0.12, rate: 0.06, atk: 0.06, color: '#dfe8ea', trim: '#4ad0d8', lore: 'La perla sale e scende di colore due volte al giorno.' },
  { id: 'elmo-miraggio', name: 'Elmo del miraggio', slot: 'elmo', rarity: 'epica', tier: 0, def: 12, crit: 0.05, color: '#c9a86a', trim: '#7cf0ff', lore: 'A guardarlo bene, non c’è. A colpirlo, sì.' },
];

export const GEAR_BY_ID: Record<string, GearDef> = Object.fromEntries(GEAR.map((g) => [g.id, g]));
export const SLOTS: GearSlot[] = ['elmo', 'armatura', 'guanti', 'stivali', 'anello'];
export const SLOT_NAME: Record<GearSlot, string> = { elmo: 'Elmo', armatura: 'Armatura', guanti: 'Guanti', stivali: 'Stivali', anello: 'Anello' };

/** Applica i pezzi indossati alle statistiche (si sommano tra loro, poi si applicano una volta). */
export function withGear(s: Stats, pieces: (GearDef | undefined)[]): Stats {
  let def = 0;
  let hp = 0;
  let atk = 0;
  let rate = 0;
  let spd = 0;
  let crit = 0;
  for (const g of pieces) {
    if (!g) continue;
    def += g.def ?? 0;
    hp += g.hp ?? 0;
    atk += g.atk ?? 0;
    rate += g.rate ?? 0;
    spd += g.spd ?? 0;
    crit += g.crit ?? 0;
  }
  if (!def && !hp && !atk && !rate && !spd && !crit) return s;
  return {
    ...s,
    def: s.def + def,
    hp: Math.round(s.hp * (1 + hp)),
    atk: Math.round(s.atk * (1 + atk)),
    rate: s.rate * (1 + rate),
    spd: s.spd * (1 + spd),
    crit: Math.min(0.6, s.crit + crit),
  };
}

export function gearPerks(g: GearDef): string[] {
  const p: string[] = [];
  if (g.def) p.push(`Difesa +${g.def}`);
  if (g.hp) p.push(`Vita +${Math.round(g.hp * 100)}%`);
  if (g.atk) p.push(`Attacco +${Math.round(g.atk * 100)}%`);
  if (g.rate) p.push(`Colpi +${Math.round(g.rate * 100)}%`);
  if (g.spd) p.push(`Velocità +${Math.round(g.spd * 100)}%`);
  if (g.crit) p.push(`Critico +${Math.round(g.crit * 100)}%`);
  return p;
}

export function gearScore(g: GearDef | undefined): number {
  if (!g) return 0;
  return (g.def ?? 0) / 60 + (g.hp ?? 0) * 0.8 + (g.atk ?? 0) + (g.rate ?? 0) * 0.9 + (g.spd ?? 0) * 0.5 + (g.crit ?? 0) * 1.2;
}

export function bossGear(boss: string): GearDef | undefined {
  return GEAR.find((g) => g.boss === boss);
}

/**
 * Un pezzo trovato in un baule: esce con probabilità che cresce con la zona (e di più dagli scrigni
 * dei campioni), solo fra quelli adatti al livello e non ancora posseduti. `rnd` in [0,1).
 */
export function rollGear(tier: number, owned: readonly string[], rnd: () => number, rich = false): GearDef | null {
  const chance = Math.min(0.5, 0.14 + tier * 0.02) + (rich ? 0.35 : 0);
  if (rnd() >= chance) return null;
  const pool = GEAR.filter((g) => g.tier > 0 && g.tier <= tier + 1 && !owned.includes(g.id));
  if (!pool.length) return null;
  const w = pool.map((g) => ({ comune: 6, rara: 3, epica: 1.4, leggendaria: 0.4 })[g.rarity] * (g.tier >= tier - 2 ? 1.6 : 1));
  let r = rnd() * w.reduce((a, x) => a + x, 0);
  for (let i = 0; i < pool.length; i++) if ((r -= w[i]) <= 0) return pool[i];
  return pool[pool.length - 1];
}
