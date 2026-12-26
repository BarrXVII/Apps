// Il bestiario: ogni mostro incontrato nel mondo, con quante volte l'hai sconfitto, dove vive e cosa
// lascia. Più ne sconfiggi, più il libro ti racconta (3 gradi di conoscenza). In fondo, le imprese:
// traguardi che si riscuotono una volta sola con un premio.
import { PIETRE_TOTALI } from './avamposti';
import { FISH } from './fish';
import { BOSSES, ENEMIES, ENEMY_BY_ID, WANDERERS, floorScale, type EnemyDef } from './enemies';
import { CAVE_BOSSES, LAIRS, REGIONS, type RegionId } from './overworld';
import { CAVE_POOL } from './interiors';
import type { Profile } from './save';
import { CUSTODE, SOTTO } from './sotterranei';

/** Il piano dei sotterranei dove si incontra per primo (se vive solo là sotto). */
const sotto = (id: string) => (SOLO_SOTTO.has(id) ? SOTTO.find((s) => s.pool.includes(id) || (id === CUSTODE && s.n === 4)) : undefined);
const SOLO_SOTTO = new Set(['salamandra', 'ossario', 'lanterna', 'automa', CUSTODE]);
/** Dove si incontra, in parole (bestiario). */
export function dimora(id: string): string {
  const s = sotto(id);
  return s ? `Sotterranei, ${s.name}` : homesOf(id).map((r) => REGIONS[r].name).join(', ');
}

/** In che regioni vive un mostro (i boss nella loro tana). */
export function homesOf(id: string): RegionId[] {
  const lair = LAIRS[id];
  if (lair) return [lair.region];
  // i giganti erranti camminano avanti e indietro fra queste regioni (mai nel villaggio)
  if (id === 'boss-aura') return ['prati'];
  if (id === 'boss-barru') return ['gelo', 'dune', 'selva', 'palude', 'cenere', 'cimitero', 'bosco'];
  if (CAVE_BOSSES[id]) return [CAVE_BOSSES[id]];
  if (sotto(id)) return [];
  const caves = Object.entries(CAVE_POOL).filter(([, pool]) => pool.includes(id)).map(([b]) => CAVE_BOSSES[b]);
  return [...new Set([...(Object.keys(REGIONS) as RegionId[]).filter((r) => REGIONS[r].enemies.includes(id)), ...caves])];
}

/** I mostri del mondo aperto, in ordine di zona (dal più facile al più duro), poi i boss. */
export const BESTIARY: EnemyDef[] = (() => {
  const tierOf = (e: EnemyDef) => sotto(e.id)?.tier ?? Math.min(...homesOf(e.id).map((r) => REGIONS[r].tier), 99);
  const world = ENEMIES.filter((e) => sotto(e.id) || homesOf(e.id).length).sort((a, b) => tierOf(a) - tierOf(b));
  const bosses = BOSSES.filter((b) => LAIRS[b.id] || CAVE_BOSSES[b.id] || sotto(b.id)).sort((a, b) => tierOf(a) - tierOf(b));
  return [...world, ...bosses, ...WANDERERS];
})();

/** Quanto sai di un mostro: 0 mai visto, 1 nome e zona, 2 statistiche, 3 tutto (curiosità). */
export function knowledge(kills: number, boss: boolean): 0 | 1 | 2 | 3 {
  if (kills <= 0) return 0;
  if (boss) return 3;
  return kills >= 25 ? 3 : kills >= 5 ? 2 : 1;
}

/** Vita e attacco di un mostro nella sua zona più facile. */
export function statsAt(e: EnemyDef): { hp: number; atk: number; tier: number } {
  const tier = sotto(e.id)?.tier ?? Math.min(...homesOf(e.id).map((r) => REGIONS[r].tier));
  const sc = floorScale(tier);
  const k = Math.min(2.5, 1 + (tier - 1) * 0.05);
  return { hp: Math.round(e.hp * sc.hp * k), atk: Math.round(e.atk * sc.atk), tier };
}

const AI_TEXT: Record<string, string> = {
  mischia: 'Corre addosso e morde.',
  volante: 'Vola a scatti: colpiscilo quando si abbassa.',
  melma: 'Lento ma si divide: finisci anche i pezzi.',
  distanza: 'Colpisce da lontano: chiudi le distanze.',
  carica: 'Prende la rincorsa e carica: scansati di lato.',
  sciamano: 'Lancia magie e cura gli alleati: abbattilo per primo.',
  boss: 'Un’Ombra: ha attacchi speciali. Parali o scansali.',
};

const LORE: Record<string, string> = {
  salamandra: 'Non ha occhi: sente i passi. Se resti fermo ti passa accanto.',
  ossario: 'Lento, pesante, e cadendo si divide in due mucchi più piccoli.',
  lanterna: 'Sputa lapilli lenti che scoppiano a terra: girale attorno.',
  automa: 'Corazza di bronzo e una rincorsa che non sa frenare. Fallo sbattere.',
  [CUSTODE]: 'I suoi colpi hanno la forma di una chiave: fra un dente e l’altro si sta al sicuro.',
};
export function lore(e: EnemyDef): string {
  return LORE[e.id] ?? AI_TEXT[e.ai] ?? AI_TEXT[e.boss ? 'boss' : 'mischia'] ?? '';
}

// ───────────────────────── imprese ─────────────────────────

export interface Trophy {
  id: string;
  name: string;
  desc: string;
  /** progresso attuale e obiettivo */
  check: (p: Profile) => [number, number];
  coins: number;
  item?: string;
  gear?: string;
}

const totalKills = (p: Profile) => Object.values(p.bestiario).reduce((a, n) => a + n, 0);
const species = (p: Profile) => BESTIARY.filter((e) => !e.boss && (p.bestiario[e.id] ?? 0) > 0).length;
const worldSpecies = BESTIARY.filter((e) => !e.boss).length;
const worldBosses = BESTIARY.filter((e) => e.boss).length;

export const TROPHIES: Trophy[] = [
  { id: 'kill-50', name: 'Primo sangue', desc: 'Sconfiggi 50 mostri', check: (p) => [totalKills(p), 50], coins: 120 },
  { id: 'kill-300', name: 'Flagello', desc: 'Sconfiggi 300 mostri', check: (p) => [totalKills(p), 300], coins: 400, item: 'pozione-grande' },
  { id: 'kill-1000', name: 'Leggenda vivente', desc: 'Sconfiggi 1000 mostri', check: (p) => [totalKills(p), 1000], coins: 1200, item: 'elisir-fenice' },
  { id: 'specie-10', name: 'Naturalista', desc: 'Scopri 10 specie di mostri', check: (p) => [species(p), 10], coins: 200 },
  { id: 'specie-all', name: 'Il grande bestiario', desc: `Scopri tutte le ${worldSpecies} specie del mondo`, check: (p) => [species(p), worldSpecies], coins: 1000, gear: 'anello-falco' },
  { id: 'boss-4', name: 'Le Quattro Ombre', desc: 'Sconfiggi i quattro boss del nord', check: (p) => [p.bosses.filter((b) => ['boss-ratto', 'boss-ragno', 'boss-cavaliere', 'boss-golem'].includes(b)).length, 4], coins: 600 },
  { id: 'boss-all', name: 'Ammazzaombre', desc: `Sconfiggi tutti i ${worldBosses} boss`, check: (p) => [p.bosses.filter((b) => BESTIARY.some((e) => e.boss && e.id === b)).length, worldBosses], coins: 2000, item: 'elisir-fenice' },
  // campioni e rivincite
  { id: 'elite-10', name: 'Cacciatore di campioni', desc: 'Abbatti 10 campioni d’élite', check: (p) => [p.stat.elite ?? 0, 10], coins: 500, item: 'pozione-grande' },
  { id: 'rivincita-5', name: 'Ombra leggendaria', desc: 'Batti un boss al Grado V', check: (p) => [Math.min(1, Object.values(p.bossRanks ?? {}).filter((r) => r.v > 5).length), 1], coins: 1500, item: 'elisir-fenice' },
  { id: 'pesca-10', name: 'Lenza paziente', desc: 'Pesca 10 pesci', check: (p) => [Object.values(p.pesca).reduce((a, n) => a + n, 0), 10], coins: 150, item: 'zuppa-pesce' },
  { id: 'pesca-oro', name: 'Fortuna d’oro', desc: 'Pesca una carpa dorata', check: (p) => [Math.min(1, p.pesca['carpa-dorata'] ?? 0), 1], coins: 500 },
  { id: 'pesca-tutti', name: 'Maestro pescatore', desc: 'Pesca ogni tipo di pesce', check: (p) => [Object.keys(p.pesca).filter((k) => (p.pesca[k] ?? 0) > 0).length, FISH.length], coins: 800 },
  { id: 'cuoco-10', name: 'Mestolo d’oro', desc: 'Cucina 10 piatti a casa', check: (p) => [p.stat.cucinati ?? 0, 10], coins: 250 },
  { id: 'notte-50', name: 'Figlio della notte', desc: 'Sconfiggi 50 mostri di notte', check: (p) => [p.stat.notte ?? 0, 50], coins: 400, gear: 'cappuccio-ombra' },
  { id: 'eventi-5', name: 'Buon samaritano', desc: 'Completa 5 eventi casuali', check: (p) => [p.stat.eventi ?? 0, 5], coins: 500 },
  { id: 'pietre-all', name: 'Viandante', desc: 'Attiva tutte le pietre del viaggio', check: (p) => [p.pietre.length, PIETRE_TOTALI], coins: 600 },
  { id: 'arredo-6', name: 'Casa dolce casa', desc: 'Sistema 6 mobili in casa', check: (p) => [Object.keys(p.casa?.posti ?? {}).length, 6], coins: 300 },
  { id: 'daily-10', name: 'Bacheca vuota', desc: 'Completa 10 incarichi della bacheca', check: (p) => [p.stat.incarichi ?? 0, 10], coins: 500 },
  // orto, commissioni e taglie
  { id: 'orto-20', name: 'Pollice verde', desc: 'Raccogli 20 letti dell’orto del villaggio', check: (p) => [p.stat.raccolti ?? 0, 20], coins: 350, item: 'minestrone' },
  { id: 'commissioni-10', name: 'Parola mantenuta', desc: 'Consegna 10 commissioni della bacheca', check: (p) => [p.stat.commissioni ?? 0, 10], coins: 400 },
  { id: 'taglie-10', name: 'Il terrore dei fuorilegge', desc: 'Riscuoti 10 taglie', check: (p) => [p.stat.taglie ?? 0, 10], coins: 700, item: 'pozione-grande' },
  // locanda e mercatino
  { id: 'locanda-10', name: 'Re della locanda', desc: 'Vinci 10 partite ai giochi della locanda', check: (p) => [p.stat.vittorieLocanda ?? 0, 10], coins: 300, item: 'spezzatino' },
  { id: 'locanda-tutti', name: 'Asso di ogni tavolo', desc: 'Vinci almeno una volta a ogni gioco della locanda', check: (p) => [['vinteFreccette', 'vinteDadi', 'vinteCarte', 'vinteBraccio', 'vinteBevute'].filter((k) => (p.stat[k] ?? 0) > 0).length, 5], coins: 500 },
  { id: 'mercato-10', name: 'Mercante nato', desc: 'Vendi 10 oggetti al mercatino', check: (p) => [p.stat.venduteMercato ?? 0, 10], coins: 250 },
];

/** Imprese completate e non ancora riscosse. */
export function trophiesReady(p: Profile): Trophy[] {
  return TROPHIES.filter((t) => !p.trofei.includes(t.id) && (() => {
    const [n, g] = t.check(p);
    return n >= g;
  })());
}

export function bossName(id: string) {
  return ENEMY_BY_ID[id]?.name ?? id;
}
