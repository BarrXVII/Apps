// Materiali della forgia: minerali, cristalli, scaglie, essenze elementali e gemme.
// Solo dati e regole, niente grafica. Stanno in una sacca a parte (`profile.mat`), non nella
// bisaccia: non rubano caselle a cibo e pozioni, e ogni tipo arriva al massimo a MAT_CAP.
//
// ── Come usarli dagli altri sistemi (élite, isole, sotterranei, Barrù…) ──
//   import { materialDrops, addMats } from './materials';
//   const got = materialDrops('elite', tier, () => rng.next(), region);   // Stack[] (id, n)
//   const taken = addMats(profile, got);                                  // ciò che è entrato davvero
// `source` dice da dove vengono: 'mostro' | 'elite' | 'boss' | 'baule' | 'vena' | 'isola' |
// 'sotterraneo' | 'barru'. `tier` è il livello del posto (REGIONS[r].tier, il piano…): sceglie il
// minerale giusto. `region` (facoltativa) sceglie l'essenza elementale della zona.
// Le fonti sono scritte anche in `MatDef.from`, che la forgia mostra al giocatore.
import type { RegionId } from './overworld';

export type MatKind = 'minerale' | 'cristallo' | 'scaglia' | 'essenza' | 'gemma';

export interface MatDef {
  id: string;
  name: string;
  kind: MatKind;
  /** 1 = si trova presto, 4 = rarissimo */
  tier: 1 | 2 | 3 | 4;
  /** colore principale e riflesso (icone, vene nel mondo, effetti) */
  color: string;
  color2: string;
  desc: string;
  /** dove si trova, detto al giocatore */
  from: string;
}

export const MATS: MatDef[] = [
  // ── minerali: uno per fascia di regioni ──
  { id: 'ferro-grezzo', name: 'Ferro grezzo', kind: 'minerale', tier: 1, color: '#8a8f98', color2: '#c9875a', desc: 'Pepite rugginose: il ferro di tutti i giorni, buono per i primi colpi di martello.', from: 'Vene dei Prati e del Bosco · topi, lupi e cinghiali · bauli' },
  { id: 'argento-lunare', name: 'Argento lunare', kind: 'minerale', tier: 2, color: '#d8e2f0', color2: '#9fb4d8', desc: 'Brilla anche al buio. I fabbri dicono che ricorda la luna sotto cui è nato.', from: 'Vene della Palude e del Cimitero · mostri di quelle terre' },
  { id: 'ferro-nero', name: 'Ferro nero', kind: 'minerale', tier: 3, color: '#3a3446', color2: '#ff7a3a', desc: 'Pesante come un’incudine, caldo al tatto. Solo i forni migliori lo piegano.', from: 'Vene di Picchi, Dune, Ghiacci e Selva · boss · élite' },
  // ── cristalli ──
  { id: 'quarzo', name: 'Quarzo chiaro', kind: 'cristallo', tier: 1, color: '#e8f4ff', color2: '#9fd8ff', desc: 'Schegge limpide che fissano la tempra della lama.', from: 'Vene di cristallo lungo i confini delle regioni · bauli' },
  { id: 'cristallo-runico', name: 'Cristallo runico', kind: 'cristallo', tier: 3, color: '#b98cff', color2: '#7cf0ff', desc: 'Dentro scorrono rune che nessuno ha scritto. Fanno cantare l’acciaio.', from: 'Vene delle terre lontane · boss · isole e sotterranei' },
  // ── scaglie e cuori: dai mostri più forti ──
  { id: 'scaglia-antica', name: 'Scaglia antica', kind: 'scaglia', tier: 3, color: '#c9a227', color2: '#6a4a1a', desc: 'Strappata a una bestia che ha visto secoli. Non si graffia nemmeno col diamante.', from: 'Boss delle grotte e delle tane · nemici d’élite · sotterranei' },
  { id: 'cuore-titano', name: 'Cuore di titano', kind: 'scaglia', tier: 4, color: '#ff4d4d', color2: '#ffd166', desc: 'Batte ancora, piano. Serve per l’ultimo colpo di martello, quello che fa leggenda.', from: 'Boss (non sempre) · Barrù il gigante errante · isole nascoste' },
  // ── essenze elementali: danno l'elemento all'arma ──
  { id: 'essenza-fuoco', name: 'Essenza di brace', kind: 'essenza', tier: 2, color: '#ff6a1a', color2: '#ffd166', desc: 'Una fiammella chiusa nel vetro: dà all’arma il Fuoco.', from: 'Picchi di Cenere: mostri, vene e bauli' },
  { id: 'essenza-gelo', name: 'Essenza di brina', kind: 'essenza', tier: 2, color: '#7cd0ff', color2: '#e8fbff', desc: 'Fredda da far male: dà all’arma il Ghiaccio.', from: 'Ghiacci di Brinamorta: mostri, vene e bauli' },
  { id: 'essenza-fulmine', name: 'Essenza di tempesta', kind: 'essenza', tier: 2, color: '#ffe14a', color2: '#9fe7ff', desc: 'Ronza e pizzica le dita: dà all’arma il Fulmine.', from: 'Dune di Sale e Cimitero dei Re: mostri, vene e bauli' },
  { id: 'essenza-veleno', name: 'Essenza di miasma', kind: 'essenza', tier: 2, color: '#7dff5a', color2: '#b46aff', desc: 'Densa e verde, ribolle piano: dà all’arma il Veleno.', from: 'Palude Grigia e Selva delle Spore: mostri, vene e bauli' },
  // ── gemme: si incastonano nelle armi forgiate ──
  { id: 'rubino', name: 'Rubino', kind: 'gemma', tier: 3, color: '#e0303a', color2: '#ff9aa0', desc: 'Rosso sangue. Incastonato, rende i colpi più pesanti.', from: 'Rare ovunque: vene, bauli, boss ed élite' },
  { id: 'zaffiro', name: 'Zaffiro', kind: 'gemma', tier: 3, color: '#3a6ae0', color2: '#9fc4ff', desc: 'Blu profondo. Incastonato, irrobustisce chi impugna l’arma.', from: 'Rare ovunque: vene, bauli, boss ed élite' },
  { id: 'smeraldo', name: 'Smeraldo', kind: 'gemma', tier: 3, color: '#2ab45a', color2: '#9fffb0', desc: 'Verde vivo. Incastonato, fa muovere il braccio più svelto.', from: 'Rare ovunque: vene, bauli, boss ed élite' },
  { id: 'topazio', name: 'Topazio', kind: 'gemma', tier: 3, color: '#ffb02e', color2: '#fff1a8', desc: 'Oro caldo. Incastonato, guida la lama nei punti deboli.', from: 'Rare ovunque: vene, bauli, boss ed élite' },
  { id: 'ametista', name: 'Ametista', kind: 'gemma', tier: 3, color: '#a05ae0', color2: '#e0b8ff', desc: 'Viola cupo. Incastonata, beve un sorso della vita dei nemici.', from: 'Rare ovunque: vene, bauli, boss ed élite' },
];

export const MAT_BY_ID: Record<string, MatDef> = Object.fromEntries(MATS.map((m) => [m.id, m]));
export const isMat = (id: string) => !!MAT_BY_ID[id];
export const GEM_IDS = MATS.filter((m) => m.kind === 'gemma').map((m) => m.id);
export const MAT_KIND_LABEL: Record<MatKind, string> = { minerale: 'Minerale', cristallo: 'Cristallo', scaglia: 'Trofeo di mostro', essenza: 'Essenza', gemma: 'Gemma' };

/** quanti pezzi di un tipo stanno nella sacca */
export const MAT_CAP = 999;

// ───────────────────────── sacca ─────────────────────────

export interface MatHolder {
  mat?: Record<string, number>;
}

export function matCount(p: MatHolder, id: string): number {
  return p.mat?.[id] ?? 0;
}

/** Quanti `id` entrano ancora nella sacca. */
export function matRoom(p: MatHolder, id: string): number {
  return isMat(id) ? Math.max(0, MAT_CAP - matCount(p, id)) : 0;
}

/** Aggiunge fino a n pezzi; restituisce quanti ne sono entrati davvero. */
export function addMat(p: MatHolder, id: string, n: number): number {
  if (!isMat(id) || !(n > 0)) return 0;
  const k = Math.min(Math.floor(n), matRoom(p, id));
  if (k <= 0) return 0;
  (p.mat ??= {})[id] = matCount(p, id) + k;
  return k;
}

/** Aggiunge una lista; restituisce ciò che è entrato (le pile vuote si tolgono). */
export function addMats(p: MatHolder, list: readonly { id: string; n: number }[]): { id: string; n: number }[] {
  const out: { id: string; n: number }[] = [];
  for (const s of list) {
    const k = addMat(p, s.id, s.n);
    if (k) out.push({ id: s.id, n: k });
  }
  return out;
}

/** Ci sono tutti? */
export function hasMats(p: MatHolder, cost: Readonly<Record<string, number>>): boolean {
  return Object.entries(cost).every(([id, n]) => matCount(p, id) >= n);
}

/** Toglie tutto o niente. */
export function takeMats(p: MatHolder, cost: Readonly<Record<string, number>>): boolean {
  if (!hasMats(p, cost)) return false;
  for (const [id, n] of Object.entries(cost)) {
    if (!n) continue;
    const left = matCount(p, id) - n;
    if (left > 0) p.mat![id] = left;
    else delete p.mat![id];
  }
  return true;
}

/** Pulisce la sacca al caricamento: solo materiali conosciuti, numeri interi tra 1 e MAT_CAP. */
export function cleanMats(v: unknown): Record<string, number> | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const out: Record<string, number> = {};
  for (const [id, n] of Object.entries(v as Record<string, unknown>)) {
    if (!isMat(id) || typeof n !== 'number' || !isFinite(n)) continue;
    const k = Math.min(MAT_CAP, Math.floor(n));
    if (k > 0) out[id] = k;
  }
  return Object.keys(out).length ? out : undefined;
}

// ───────────────────────── bottino ─────────────────────────

export type DropSource = 'mostro' | 'elite' | 'boss' | 'baule' | 'vena' | 'isola' | 'sotterraneo' | 'barru';

/** Elemento di ogni regione: l'essenza che vi si trova. */
export const REGION_ESSENCE: Partial<Record<RegionId, string>> = {
  cenere: 'essenza-fuoco',
  gelo: 'essenza-gelo',
  dune: 'essenza-fulmine',
  cimitero: 'essenza-fulmine',
  palude: 'essenza-veleno',
  selva: 'essenza-veleno',
};
const ESSENCES = ['essenza-fuoco', 'essenza-gelo', 'essenza-fulmine', 'essenza-veleno'];

/** Il minerale del posto: le terre lontane danno soprattutto ferro nero, ma anche un po' di quelli di prima. */
export function mineralFor(tier: number, r: number): string {
  if (tier >= 8) return r < 0.62 ? 'ferro-nero' : r < 0.84 ? 'argento-lunare' : 'ferro-grezzo';
  if (tier >= 4) return r < 0.7 ? 'argento-lunare' : 'ferro-grezzo';
  return 'ferro-grezzo';
}
export const crystalFor = (tier: number) => (tier >= 8 ? 'cristallo-runico' : 'quarzo');

/**
 * Cosa lascia una fonte. Sempre uguale con lo stesso `rnd` (si può usare un seme fisso).
 * Le quantità sono pensate per la forgia: un +1 costa 4 ferri (6-8 mostri o una vena),
 * un +5 chiede scaglie e un cuore di titano, che vengono solo da boss, élite, isole e Barrù.
 */
export function materialDrops(source: DropSource, tier: number, rnd: () => number, region?: RegionId): { id: string; n: number }[] {
  const t = Math.max(1, Math.floor(tier) || 1);
  const out = new Map<string, number>();
  const add = (id: string, n: number) => n > 0 && out.set(id, (out.get(id) ?? 0) + n);
  const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
  const ess = () => (region && REGION_ESSENCE[region]) || ESSENCES[Math.floor(rnd() * ESSENCES.length)];
  const regionEss = region ? REGION_ESSENCE[region] : undefined;
  const gem = () => GEM_IDS[Math.floor(rnd() * GEM_IDS.length)];
  switch (source) {
    case 'mostro':
      if (rnd() < 0.3) add(mineralFor(t, rnd()), 1);
      if (rnd() < 0.07) add(crystalFor(t), 1);
      if (regionEss && rnd() < 0.06) add(regionEss, 1);
      if (rnd() < 0.008) add(gem(), 1);
      break;
    case 'elite':
      add(mineralFor(t, rnd()), int(2, 3));
      add(crystalFor(t), 1);
      if (rnd() < 0.45) add(ess(), 1);
      if (rnd() < 0.35) add('scaglia-antica', 1);
      if (rnd() < 0.15) add(gem(), 1);
      break;
    case 'boss':
      add(mineralFor(Math.max(t, 8), rnd()), int(3, 4));
      add(mineralFor(t, rnd()), 2);
      add(crystalFor(t), 2);
      add('scaglia-antica', int(1, 2));
      add(ess(), 2);
      add(gem(), 1);
      if (rnd() < 0.35) add('cuore-titano', 1);
      break;
    case 'baule':
      add(mineralFor(t, rnd()), int(1, 2));
      if (rnd() < 0.35) add(crystalFor(t), 1);
      if (regionEss && rnd() < 0.25) add(regionEss, 1);
      if (rnd() < 0.08) add(gem(), 1);
      break;
    case 'vena':
      add(mineralFor(t, rnd()), int(2, 3));
      if (rnd() < 0.3) add(crystalFor(t), 1);
      if (regionEss && rnd() < 0.15) add(regionEss, 1);
      if (rnd() < 0.05) add(gem(), 1);
      break;
    case 'sotterraneo':
      add(mineralFor(t, rnd()), 2);
      add(crystalFor(t), 1);
      if (rnd() < 0.3) add(ess(), 1);
      if (rnd() < 0.2) add('scaglia-antica', 1);
      if (rnd() < 0.1) add(gem(), 1);
      break;
    case 'isola':
      add('cristallo-runico', 2);
      add(mineralFor(Math.max(t, 8), rnd()), 2);
      if (rnd() < 0.5) add(gem(), 1);
      if (rnd() < 0.3) add('scaglia-antica', 1);
      if (rnd() < 0.15) add('cuore-titano', 1);
      break;
    case 'barru':
      add('cuore-titano', 2);
      add('scaglia-antica', 3);
      add('cristallo-runico', 3);
      add('ferro-nero', 4);
      add(gem(), 1);
      add(gem(), 1);
      add(ess(), 2);
      break;
  }
  return [...out].map(([id, n]) => ({ id, n }));
}
