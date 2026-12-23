// Talenti degli eroi: un piccolo albero per eroe, 3 rami × 4 gradini.
// Solo dati e regole (niente grafica). I punti vengono dal livello dell'eroe e dalla fama;
// le scelte stanno nell'OwnedHero (`talents`) e si azzerano pagando monete.
import { NODO, pulisci } from '../prima/albero';
import { categoryOf, heroById, type Category, type HeroDef, type Stats } from './heroes';
import type { Profile } from './save';

export type BranchId = 'offesa' | 'difesa' | 'arcano';
export const BRANCH_IDS: BranchId[] = ['offesa', 'difesa', 'arcano'];
export const TIERS = 4;
/** punti che costa un nodo per gradino (1, 1, 2, 3: un ramo intero costa 7) */
export const TIER_COST = [1, 1, 2, 3];

/** Effetti dei talenti: moltiplicatori (frazioni) e qualche effetto speciale per il combattimento. */
export interface TalentFx {
  atk: number;
  hp: number;
  def: number;
  spd: number;
  rate: number;
  crit: number;
  /** riduzione delle ricariche delle abilità */
  cdr: number;
  lifesteal: number;
  /** carica della suprema più veloce */
  ult: number;
  /** secondi di stordimento del terzo colpo della combo */
  stun3: number;
  /** parata perfetta: cura questa frazione della vita */
  parryHeal: number;
  /** le abilità incendiano: danno al secondo come frazione dell'attacco */
  skillBurn: number;
  /** danni in più contro chi ha meno del 35% di vita */
  execute: number;
  /** rimanda a chi colpisce questa frazione del danno preso */
  thorns: number;
  /** ogni nemico abbattuto cura questa frazione della vita */
  killHeal: number;
}

export const NO_FX: Readonly<TalentFx> = Object.freeze({ atk: 0, hp: 0, def: 0, spd: 0, rate: 0, crit: 0, cdr: 0, lifesteal: 0, ult: 0, stun3: 0, parryHeal: 0, skillBurn: 0, execute: 0, thorns: 0, killHeal: 0 });

export interface TalentNode {
  id: string;
  branch: BranchId;
  /** 0..3 */
  tier: number;
  name: string;
  desc: string;
  cost: number;
  fx: Partial<TalentFx>;
  /** talento finale tutto suo di un eroe leggendario */
  unique?: boolean;
}

export interface BranchInfo {
  id: BranchId;
  name: string;
  icon: string;
  color: string;
}

type NodeSpec = { name: string; desc: string; fx: Partial<TalentFx> };

const BRANCH_COLOR: Record<BranchId, string> = { offesa: '#ff6b4a', difesa: '#6fa8ff', arcano: '#c49bff' };
const BRANCH_ICON: Record<BranchId, string> = { offesa: '⚔', difesa: '⛨', arcano: '✦' };

/** Nome dei tre rami per ogni categoria di eroe. */
const BRANCH_NAMES: Record<Category, Record<BranchId, string>> = {
  assalto: { offesa: 'Lama', difesa: 'Corazza', arcano: 'Furia' },
  tank: { offesa: 'Martello', difesa: 'Bastione', arcano: 'Giuramento' },
  supporto: { offesa: 'Spine', difesa: 'Grazia', arcano: 'Litania' },
  tiratore: { offesa: 'Mira', difesa: 'Agilità', arcano: 'Faretra' },
  mago: { offesa: 'Distruzione', difesa: 'Velo', arcano: 'Arcano' },
};

const pct = (x: number) => `${Math.round(x * 100)}%`;

/** I primi due gradini di ogni ramo sono uguali per tutti; il terzo e il quarto cambiano con la categoria. */
const BASE: Record<BranchId, [NodeSpec, NodeSpec]> = {
  offesa: [
    { name: 'Filo affilato', desc: `Attacco +${pct(0.08)}.`, fx: { atk: 0.08 } },
    { name: 'Occhio crudele', desc: `Probabilità di critico +6 punti.`, fx: { crit: 0.06 } },
  ],
  difesa: [
    { name: 'Tempra', desc: `Vita massima +${pct(0.1)}.`, fx: { hp: 0.1 } },
    { name: 'Pelle di cuoio', desc: `Difesa +${pct(0.15)}.`, fx: { def: 0.15 } },
  ],
  arcano: [
    { name: 'Mente svelta', desc: `Ricariche delle abilità −${pct(0.08)}.`, fx: { cdr: 0.08 } },
    { name: 'Fuoco interiore', desc: `La suprema si carica il ${pct(0.15)} più in fretta.`, fx: { ult: 0.15 } },
  ],
};

const TIER3: Record<Category, Record<BranchId, NodeSpec>> = {
  assalto: {
    offesa: { name: 'Colpo stordente', desc: 'Il terzo colpo della combo stordisce il nemico per 0,7 s.', fx: { stun3: 0.7 } },
    difesa: { name: 'Riflessi d’acciaio', desc: 'Una parata perfetta cura il 10% della vita.', fx: { parryHeal: 0.1 } },
    arcano: { name: 'Lame ardenti', desc: 'I colpi delle abilità incendiano i nemici.', fx: { skillBurn: 0.25 } },
  },
  tank: {
    offesa: { name: 'Martellata', desc: 'Il terzo colpo della combo stordisce il nemico per 1 s.', fx: { stun3: 1 } },
    difesa: { name: 'Scudo vivo', desc: 'Una parata perfetta cura il 12% della vita.', fx: { parryHeal: 0.12 } },
    arcano: { name: 'Rovi di ferro', desc: 'Chi ti colpisce si prende il 20% del danno.', fx: { thorns: 0.2 } },
  },
  supporto: {
    offesa: { name: 'Colpo di grazia', desc: 'Danni +25% ai nemici sotto il 35% di vita.', fx: { execute: 0.25 } },
    difesa: { name: 'Mano gentile', desc: 'Una parata perfetta cura il 10% della vita.', fx: { parryHeal: 0.1 } },
    arcano: { name: 'Raccolto', desc: 'Ogni nemico abbattuto cura il 4% della vita.', fx: { killHeal: 0.04 } },
  },
  tiratore: {
    offesa: { name: 'Punta velenosa', desc: 'Danni +25% ai nemici sotto il 35% di vita.', fx: { execute: 0.25 } },
    difesa: { name: 'Passo leggero', desc: `Velocità +${pct(0.08)} e una parata perfetta cura l’8% della vita.`, fx: { spd: 0.08, parryHeal: 0.08 } },
    arcano: { name: 'Frecce incendiarie', desc: 'I colpi delle abilità incendiano i nemici.', fx: { skillBurn: 0.25 } },
  },
  mago: {
    offesa: { name: 'Fiamma nera', desc: 'I colpi delle abilità incendiano i nemici.', fx: { skillBurn: 0.3 } },
    difesa: { name: 'Specchio d’arcano', desc: 'Una parata perfetta cura il 10% della vita.', fx: { parryHeal: 0.1 } },
    arcano: { name: 'Anime raccolte', desc: 'Ogni nemico abbattuto cura il 4% della vita.', fx: { killHeal: 0.04 } },
  },
};

const TIER4: Record<Category, Record<BranchId, NodeSpec>> = {
  assalto: {
    offesa: { name: 'Sete di sangue', desc: `Attacco +12% e furto di vita 6%.`, fx: { atk: 0.12, lifesteal: 0.06 } },
    difesa: { name: 'Inarrestabile', desc: 'Vita +12% e chi ti colpisce si prende il 15% del danno.', fx: { hp: 0.12, thorns: 0.15 } },
    arcano: { name: 'Danza delle lame', desc: 'Cadenza +12%, ricariche −10%.', fx: { rate: 0.12, cdr: 0.1 } },
  },
  tank: {
    offesa: { name: 'Terremoto', desc: 'Attacco +15% e il terzo colpo stordisce più a lungo (+0,4 s).', fx: { atk: 0.15, stun3: 0.4 } },
    difesa: { name: 'Muraglia', desc: 'Vita +18% e difesa +15%.', fx: { hp: 0.18, def: 0.15 } },
    arcano: { name: 'Voto di sangue', desc: 'Furto di vita 8% e suprema +20% più veloce.', fx: { lifesteal: 0.08, ult: 0.2 } },
  },
  supporto: {
    offesa: { name: 'Veleno lento', desc: 'Attacco +10% e le abilità incendiano.', fx: { atk: 0.1, skillBurn: 0.2 } },
    difesa: { name: 'Aura di pace', desc: 'Vita +14% e furto di vita 5%.', fx: { hp: 0.14, lifesteal: 0.05 } },
    arcano: { name: 'Coro dei santi', desc: 'Ricariche −12% e suprema +20% più veloce.', fx: { cdr: 0.12, ult: 0.2 } },
  },
  tiratore: {
    offesa: { name: 'Colpo mortale', desc: 'Critico +8 punti e attacco +10%.', fx: { crit: 0.08, atk: 0.1 } },
    difesa: { name: 'Ombra nel vento', desc: 'Velocità +10% e vita +10%.', fx: { spd: 0.1, hp: 0.1 } },
    arcano: { name: 'Raffica', desc: 'Cadenza +15% e ricariche −8%.', fx: { rate: 0.15, cdr: 0.08 } },
  },
  mago: {
    offesa: { name: 'Cataclisma', desc: 'Attacco +14% e critico +4 punti.', fx: { atk: 0.14, crit: 0.04 } },
    difesa: { name: 'Barriera eterna', desc: 'Vita +14% e chi ti colpisce si prende il 15% del danno.', fx: { hp: 0.14, thorns: 0.15 } },
    arcano: { name: 'Pozzo di mana', desc: 'Ricariche −15% e suprema +15% più veloce.', fx: { cdr: 0.15, ult: 0.15 } },
  },
};

/** I leggendari hanno un talento finale tutto loro, in cima al ramo d'Offesa. */
const LEGENDARY_CAP: Record<string, NodeSpec> = {
  corvo: { name: 'Corona di Corvi', desc: 'Suprema +30% più veloce, ogni nemico abbattuto cura il 5% della vita.', fx: { ult: 0.3, killHeal: 0.05 } },
  astra: { name: 'Stella Cadente', desc: 'Ricariche −15% e critico +10 punti.', fx: { cdr: 0.15, crit: 0.1 } },
  ignazio: { name: 'Brace Eterna', desc: 'Attacco +12% e le abilità incendiano con forza doppia.', fx: { atk: 0.12, skillBurn: 0.5 } },
  thalassa: { name: 'Marea che non Cede', desc: 'Vita +10% e chi ti colpisce si prende il 35% del danno.', fx: { hp: 0.1, thorns: 0.35 } },
  elios: { name: 'Sole allo Zenit', desc: 'Critico +12 punti e danni +30% ai nemici sotto il 35% di vita.', fx: { crit: 0.12, execute: 0.3 } },
};

const treeCache = new Map<string, TalentNode[]>();

/** Le tre colonne dell'albero di un eroe, con nome, icona e colore. */
export function branchesOf(def: HeroDef | string): BranchInfo[] {
  const d = typeof def === 'string' ? heroById(def) : def;
  const names = BRANCH_NAMES[categoryOf(d)];
  return BRANCH_IDS.map((id) => ({ id, name: names[id], icon: BRANCH_ICON[id], color: BRANCH_COLOR[id] }));
}

/** I 12 nodi dell'albero di un eroe (3 rami × 4 gradini). */
export function talentTree(heroId: string): TalentNode[] {
  const hit = treeCache.get(heroId);
  if (hit) return hit;
  const def = heroById(heroId);
  const cat = categoryOf(def);
  const out: TalentNode[] = [];
  for (const b of BRANCH_IDS) {
    const specs: NodeSpec[] = [...BASE[b], TIER3[cat][b], b === 'offesa' && LEGENDARY_CAP[heroId] ? LEGENDARY_CAP[heroId] : TIER4[cat][b]];
    specs.forEach((s, tier) => out.push({ id: `${b}${tier + 1}`, branch: b, tier, name: s.name, desc: s.desc, cost: TIER_COST[tier], fx: s.fx, unique: tier === 3 && b === 'offesa' && !!LEGENDARY_CAP[heroId] }));
  }
  treeCache.set(heroId, out);
  return out;
}

export function nodeOf(heroId: string, nodeId: string): TalentNode | undefined {
  return talentTree(heroId).find((n) => n.id === nodeId);
}

/** Punti talento di un eroe: uno per livello oltre il primo, più uno ogni 4 livelli di fama. */
export function talentPoints(level: number, fame: number): number {
  return Math.max(0, Math.floor(level) - 1) + Math.floor((Math.max(1, Math.floor(fame)) + 1) / 4);
}

export function spentPoints(heroId: string, learned: readonly string[]): number {
  let s = 0;
  for (const id of learned) s += nodeOf(heroId, id)?.cost ?? 0;
  return s;
}

/** Il nodo che va imparato prima (quello sotto nello stesso ramo), se c'è. */
export function prereqOf(node: TalentNode): string | null {
  return node.tier > 0 ? `${node.branch}${node.tier}` : null;
}

/** Perché non si può imparare un nodo (null: si può). */
export function whyNot(heroId: string, learned: readonly string[], nodeId: string, level: number, fame: number): string | null {
  const n = nodeOf(heroId, nodeId);
  if (!n) return 'Talento sconosciuto';
  if (learned.includes(nodeId)) return 'Già imparato';
  const pre = prereqOf(n);
  if (pre && !learned.includes(pre)) return `Prima impara ${nodeOf(heroId, pre)!.name}`;
  const free = talentPoints(level, fame) - spentPoints(heroId, learned);
  if (free < n.cost) return n.cost === 1 ? 'Ti serve un punto talento' : `Ti servono ${n.cost} punti talento`;
  return null;
}

/** Impara un talento per un eroe del profilo. Restituisce il motivo se non si può. */
export function learnTalent(p: Profile, heroId: string, nodeId: string): string | null {
  const o = p.heroes[heroId];
  if (!o) return 'Eroe sconosciuto';
  const list = (o.talents ??= []);
  const why = whyNot(heroId, list, nodeId, o.level, p.fame);
  if (why) return why;
  list.push(nodeId);
  return null;
}

/** Quanto costa azzerare l'albero: più punti spesi, più monete. */
export function resetPrice(heroId: string, learned: readonly string[]): number {
  const s = spentPoints(heroId, learned);
  return s ? 100 + 40 * s : 0;
}

export function resetTalents(p: Profile, heroId: string): string | null {
  const o = p.heroes[heroId];
  if (!o) return 'Eroe sconosciuto';
  const list = o.talents ?? [];
  if (!list.length) return 'Non hai talenti da azzerare';
  const price = resetPrice(heroId, list);
  if (p.coins < price) return 'Monete insufficienti';
  p.coins -= price;
  o.talents = [];
  return null;
}

/**
 * Pulisce i talenti salvati: via quelli sconosciuti, i doppioni e quelli rimasti senza il nodo
 * sotto. Se i punti non bastano più (salvataggio modificato) si tolgono dall'alto.
 */
export function cleanTalents(heroId: string, raw: unknown, level: number, fame: number): string[] {
  if (heroId === 'barru') return pulisci(raw);
  if (!Array.isArray(raw)) return [];
  let list = [...new Set(raw.filter((x): x is string => typeof x === 'string' && !!nodeOf(heroId, x)))];
  // un nodo vale solo se c'è quello sotto
  let changed = true;
  while (changed) {
    changed = false;
    const ok = list.filter((id) => {
      const pre = prereqOf(nodeOf(heroId, id)!);
      return !pre || list.includes(pre);
    });
    if (ok.length !== list.length) (list = ok), (changed = true);
  }
  const max = talentPoints(level, fame);
  while (spentPoints(heroId, list) > max && list.length) {
    // via il nodo più alto
    let top = 0;
    for (let i = 1; i < list.length; i++) if (nodeOf(heroId, list[i])!.tier > nodeOf(heroId, list[top])!.tier) top = i;
    list.splice(top, 1);
  }
  return list;
}

/** La somma degli effetti dei talenti imparati. */
export function talentFx(heroId: string, learned: readonly string[] | undefined): TalentFx {
  const fx: TalentFx = { ...NO_FX };
  if (!learned) return fx;
  for (const id of learned) {
    const n = heroId === 'barru' ? NODO[id] : nodeOf(heroId, id);
    if (!n) continue;
    for (const [k, v] of Object.entries(n.fx ?? {}) as [keyof TalentFx, number][]) fx[k] += v;
  }
  // tetti di sicurezza
  fx.cdr = Math.min(0.4, fx.cdr);
  fx.lifesteal = Math.min(0.2, fx.lifesteal);
  return fx;
}

/** Le statistiche dell'eroe con i talenti. */
export function applyTalentStats(s: Stats, fx: TalentFx): Stats {
  return {
    ...s,
    hp: Math.round(s.hp * (1 + fx.hp)),
    atk: Math.round(s.atk * (1 + fx.atk)),
    def: Math.round(s.def * (1 + fx.def)),
    spd: s.spd * (1 + fx.spd),
    rate: s.rate * (1 + fx.rate),
    crit: Math.min(0.75, s.crit + fx.crit),
  };
}

/** Righe brevi con gli effetti attivi (per la scheda e i test). */
export function fxLines(fx: TalentFx): string[] {
  const out: string[] = [];
  const add = (v: number, t: string) => v > 0 && out.push(t);
  add(fx.atk, `Attacco +${pct(fx.atk)}`);
  add(fx.hp, `Vita +${pct(fx.hp)}`);
  add(fx.def, `Difesa +${pct(fx.def)}`);
  add(fx.spd, `Velocità +${pct(fx.spd)}`);
  add(fx.rate, `Cadenza +${pct(fx.rate)}`);
  add(fx.crit, `Critico +${Math.round(fx.crit * 100)}`);
  add(fx.cdr, `Ricariche −${pct(fx.cdr)}`);
  add(fx.lifesteal, `Furto di vita ${pct(fx.lifesteal)}`);
  add(fx.ult, `Suprema +${pct(fx.ult)}`);
  add(fx.stun3, `3° colpo stordisce ${fx.stun3.toFixed(1).replace('.', ',')} s`);
  add(fx.parryHeal, `Parata perfetta cura ${pct(fx.parryHeal)}`);
  add(fx.skillBurn, 'Abilità incendiano');
  add(fx.execute, `Finitura +${pct(fx.execute)}`);
  add(fx.thorns, `Spine ${pct(fx.thorns)}`);
  add(fx.killHeal, `Uccisione cura ${pct(fx.killHeal)}`);
  return out;
}
