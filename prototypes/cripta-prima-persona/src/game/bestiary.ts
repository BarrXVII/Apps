// Il bestiario: ogni mostro incontrato nel mondo, con quante volte l'hai sconfitto, dove vive e cosa
// lascia. Più ne sconfiggi, più il libro ti racconta (3 gradi di conoscenza). In fondo, le imprese:
// traguardi che si riscuotono una volta sola con un premio.
import { TROFEI } from '../prima/trofei';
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
  // Barrù cammina avanti e indietro fra queste regioni (mai nel villaggio)
  if (id === 'boss-barru') return [];
  if (CAVE_BOSSES[id]) return [CAVE_BOSSES[id]];
  if (sotto(id)) return [];
  const caves = Object.entries(CAVE_POOL).filter(([, pool]) => pool.includes(id)).map(([b]) => CAVE_BOSSES[b]).filter((r) => r && REGIONS[r]);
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

export const TROPHIES = (): Trophy[] => TROFEI;

/** Imprese completate e non ancora riscosse. */
export function trophiesReady(p: Profile): Trophy[] {
  return TROFEI.filter((t) => !p.trofei.includes(t.id) && (() => {
    const [n, g] = t.check(p);
    return n >= g;
  })());
}

export function bossName(id: string) {
  return ENEMY_BY_ID[id]?.name ?? id;
}
