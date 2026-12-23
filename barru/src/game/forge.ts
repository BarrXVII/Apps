// Forgia del fabbro: le armi trovate si migliorano da +1 a +5 con materiali e monete, prendono un
// elemento (fuoco, ghiaccio, fulmine, veleno) e si incastonano gemme. Solo dati e regole.
//
// Lo stato sta nel profilo: `forgia[idArma] = { lv, el?, gems }`. Ogni operazione è atomica:
// controlla tutto, poi toglie e cambia in un colpo solo; se qualcosa non va non tocca niente.
// Un'arma forgiata viaggia come chiave testuale (`lama-alba@3.fuoco.rubino,`): così passa in due
// giocatori dentro i campi `arma` che esistevano già, e l'altro la vede con grado ed elemento.
import type { Rarity } from './heroes';
import { ARMA_BY_ID, type ArmaDef } from './weapons';
import { MAT_BY_ID, addMat, hasMats, matCount, matRoom, takeMats, type MatHolder } from './materials';

export type Elem = 'fuoco' | 'ghiaccio' | 'fulmine' | 'veleno';
export const ELEMS: Elem[] = ['fuoco', 'ghiaccio', 'fulmine', 'veleno'];

export interface Forged {
  /** grado: 0 (mai forgiata) … 5 */
  lv: number;
  el?: Elem;
  /** gemme incastonate, una per incastro ('' = vuoto) */
  gems: string[];
}

export const MAX_FORGE = 5;
/** attacco in più per ogni grado (frazione: 0.05 = +5%) */
export const ATK_PER_LV = 0.05;

export const ELEM_INFO: Record<Elem, { name: string; color: string; color2: string; essence: string; short: string; desc: string }> = {
  fuoco: { name: 'Fuoco', color: '#ff6a1a', color2: '#ffd166', essence: 'essenza-fuoco', short: 'i colpi bruciano', desc: 'I colpi bruciano: fiamme che consumano il nemico per qualche secondo.' },
  ghiaccio: { name: 'Ghiaccio', color: '#7cd0ff', color2: '#e8fbff', essence: 'essenza-gelo', short: 'i colpi rallentano, il finale congela', desc: 'I colpi rallentano; il colpo finale della combinazione congela per un attimo.' },
  fulmine: { name: 'Fulmine', color: '#ffe14a', color2: '#9fe7ff', essence: 'essenza-fulmine', short: 'il colpo rimbalza su altri due nemici', desc: 'Il colpo rimbalza come una saetta su altri due nemici vicini.' },
  veleno: { name: 'Veleno', color: '#7dff5a', color2: '#b46aff', essence: 'essenza-veleno', short: 'i colpi avvelenano, il veleno si accumula', desc: 'I colpi avvelenano: il veleno si accumula colpo dopo colpo.' },
};

/** Bonus di ogni gemma incastonata. */
export const GEM_FX: Record<string, { stat: 'atk' | 'hp' | 'rate' | 'crit' | 'lifesteal'; v: number; label: string }> = {
  rubino: { stat: 'atk', v: 0.06, label: 'Attacco +6%' },
  zaffiro: { stat: 'hp', v: 0.08, label: 'Vita +8%' },
  smeraldo: { stat: 'rate', v: 0.06, label: 'Velocità d’attacco +6%' },
  topazio: { stat: 'crit', v: 0.04, label: 'Critico +4%' },
  ametista: { stat: 'lifesteal', v: 0.03, label: 'Furto di vita 3%' },
};

/** Incastri aperti a ogni grado: il primo a +2, il secondo a +4. */
export function socketsAt(lv: number): number {
  return lv >= 4 ? 2 : lv >= 2 ? 1 : 0;
}

const RARITY_MUL: Record<Rarity, number> = { comune: 0.8, rara: 1, epica: 1.3, leggendaria: 1.7 };
const STEP_COINS = [120, 260, 480, 800, 1300];
const STEP_MATS: Record<string, number>[] = [
  { 'ferro-grezzo': 4 },
  { 'ferro-grezzo': 6, quarzo: 2 },
  { 'argento-lunare': 5, quarzo: 3 },
  { 'ferro-nero': 5, 'cristallo-runico': 2, 'scaglia-antica': 1 },
  { 'ferro-nero': 6, 'cristallo-runico': 3, 'scaglia-antica': 2, 'cuore-titano': 1 },
];
export const ELEM_COST = { coins: 250, essence: 3 };

export interface Cost {
  coins: number;
  mats: Record<string, number>;
}

/** Quanto costa portare l'arma al grado `toLv` (1…5). */
export function upgradeCost(a: ArmaDef, toLv: number): Cost {
  const i = Math.max(1, Math.min(MAX_FORGE, toLv)) - 1;
  return { coins: Math.round((STEP_COINS[i] * RARITY_MUL[a.rarity]) / 10) * 10, mats: { ...STEP_MATS[i] } };
}

export function elementCost(el: Elem): Cost {
  return { coins: ELEM_COST.coins, mats: { [ELEM_INFO[el].essence]: ELEM_COST.essence } };
}

// ───────────────────────── stato nel profilo ─────────────────────────

export interface ForgeHolder extends MatHolder {
  coins: number;
  armi: string[];
  forgia?: Record<string, Forged>;
}

export function forgeOf(p: { forgia?: Record<string, Forged> }, id: string): Forged {
  return p.forgia?.[id] ?? { lv: 0, gems: [] };
}

/** Pulisce lo stato della forgia al caricamento: solo armi possedute, gradi 0-5, gemme vere negli incastri aperti. */
export function cleanForge(v: unknown, owned: readonly string[]): Record<string, Forged> | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const out: Record<string, Forged> = {};
  for (const [id, raw] of Object.entries(v as Record<string, unknown>)) {
    if (!ARMA_BY_ID[id] || !owned.includes(id) || !raw || typeof raw !== 'object') continue;
    const f = sanitize(raw as Partial<Forged>);
    if (f.lv > 0 || f.el || f.gems.some(Boolean)) out[id] = f;
  }
  return Object.keys(out).length ? out : undefined;
}

function sanitize(f: Partial<Forged>): Forged {
  const lv = typeof f.lv === 'number' && isFinite(f.lv) ? Math.max(0, Math.min(MAX_FORGE, Math.floor(f.lv))) : 0;
  const el = ELEMS.includes(f.el as Elem) ? (f.el as Elem) : undefined;
  const n = socketsAt(lv);
  const gems: string[] = [];
  for (let i = 0; i < n; i++) {
    const g = Array.isArray(f.gems) ? f.gems[i] : undefined;
    gems.push(typeof g === 'string' && GEM_FX[g] ? g : '');
  }
  return el ? { lv, el, gems } : { lv, gems };
}

// ───────────────────────── arma forgiata ─────────────────────────

/** Chiave dell'arma forgiata: l'id da solo se non è mai stata toccata. */
export function forgeKey(id: string, f: Forged | undefined): string {
  if (!f || (f.lv <= 0 && !f.el && !f.gems.some(Boolean))) return id;
  return `${id}@${f.lv}.${f.el ?? ''}.${f.gems.join(',')}`;
}

export function parseKey(key: string): { id: string; f?: Forged } {
  const at = key.indexOf('@');
  if (at < 0) return { id: key };
  const id = key.slice(0, at);
  const [lv, el, gems] = key.slice(at + 1).split('.');
  return { id, f: sanitize({ lv: Number(lv), el: (el || undefined) as Elem | undefined, gems: (gems ?? '').split(',') }) };
}

const cache = new Map<string, ArmaDef>();

/** L'arma con i bonus della forgia (grado, gemme ed elemento). Le chiavi sconosciute danno undefined. */
export function armaFromKey(key: string | undefined): ArmaDef | undefined {
  if (!key) return undefined;
  const hit = cache.get(key);
  if (hit) return hit;
  const { id, f } = parseKey(key);
  const base = ARMA_BY_ID[id];
  if (!base) return undefined;
  const a = f ? forgedArma(base, f) : base;
  if (cache.size > 300) cache.clear();
  cache.set(key, a);
  return a;
}

/** Applica grado, gemme ed elemento all'arma (non tocca quella di base). */
export function forgedArma(base: ArmaDef, f: Forged): ArmaDef {
  if (f.lv <= 0 && !f.el && !f.gems.some(Boolean)) return base;
  const a: ArmaDef = { ...base, forge: { lv: f.lv, el: f.el, gems: [...f.gems] }, key: forgeKey(base.id, f) };
  a.atk = base.atk + ATK_PER_LV * f.lv;
  for (const g of f.gems) {
    const fx = GEM_FX[g];
    if (!fx) continue;
    if (fx.stat === 'atk') a.atk += fx.v;
    else a[fx.stat] = (a[fx.stat] ?? 0) + fx.v;
  }
  return a;
}

/** L'arma come la tiene il giocatore (con i bonus della forgia). */
export function armaOf(p: { forgia?: Record<string, Forged> }, id: string | undefined): ArmaDef | undefined {
  if (!id) return undefined;
  return armaFromKey(forgeKey(id, p.forgia?.[id]));
}

/** La chiave da mettere nelle carte degli eroi (anche quelle che vanno all'altro giocatore). */
export function armaKey(p: { forgia?: Record<string, Forged> }, id: string | undefined): string | undefined {
  return id ? forgeKey(id, p.forgia?.[id]) : undefined;
}

// ───────────────────────── operazioni (tutte atomiche) ─────────────────────────

/** Perché non si può portare l'arma al grado successivo, oppure null. */
export function upgradeBlocked(p: ForgeHolder, id: string): string | null {
  const a = ARMA_BY_ID[id];
  if (!a || !p.armi.includes(id)) return 'Non hai quest’arma';
  const f = forgeOf(p, id);
  if (f.lv >= MAX_FORGE) return 'È già al massimo: +5';
  const c = upgradeCost(a, f.lv + 1);
  if (!hasMats(p, c.mats)) return 'Mancano materiali';
  if (p.coins < c.coins) return 'Monete insufficienti';
  return null;
}

export function upgradeWeapon(p: ForgeHolder, id: string): string | null {
  const why = upgradeBlocked(p, id);
  if (why) return why;
  const f = forgeOf(p, id);
  const c = upgradeCost(ARMA_BY_ID[id], f.lv + 1);
  if (!takeMats(p, c.mats)) return 'Mancano materiali';
  p.coins -= c.coins;
  const lv = f.lv + 1;
  const gems = [...f.gems];
  while (gems.length < socketsAt(lv)) gems.push('');
  (p.forgia ??= {})[id] = f.el ? { lv, el: f.el, gems } : { lv, gems };
  return null;
}

export function elementBlocked(p: ForgeHolder, id: string, el: Elem): string | null {
  if (!ARMA_BY_ID[id] || !p.armi.includes(id)) return 'Non hai quest’arma';
  if (forgeOf(p, id).el === el) return `Ha già il ${ELEM_INFO[el].name.toLowerCase()}`;
  const c = elementCost(el);
  if (!hasMats(p, c.mats)) return `Servono ${ELEM_COST.essence} ${MAT_BY_ID[ELEM_INFO[el].essence].name.toLowerCase()}`;
  if (p.coins < c.coins) return 'Monete insufficienti';
  return null;
}

/** Dà (o cambia) l'elemento: l'essenza si consuma, quella di prima non torna. */
export function setElement(p: ForgeHolder, id: string, el: Elem): string | null {
  const why = elementBlocked(p, id, el);
  if (why) return why;
  const c = elementCost(el);
  if (!takeMats(p, c.mats)) return 'Mancano materiali';
  p.coins -= c.coins;
  const f = forgeOf(p, id);
  (p.forgia ??= {})[id] = { lv: f.lv, el, gems: [...f.gems] };
  return null;
}

/**
 * Incastona una gemma (o la toglie con `gem` = null). La gemma che c'era torna nella sacca:
 * se la sacca è piena di quella gemma non cambia nulla.
 */
export function socketGem(p: ForgeHolder, id: string, slot: number, gem: string | null): string | null {
  if (!ARMA_BY_ID[id] || !p.armi.includes(id)) return 'Non hai quest’arma';
  const f = forgeOf(p, id);
  if (slot < 0 || slot >= socketsAt(f.lv)) return f.lv < 2 ? 'Il primo incastro si apre a +2' : 'Il secondo incastro si apre a +4';
  const old = f.gems[slot] || '';
  if ((gem ?? '') === old) return null;
  if (gem && !GEM_FX[gem]) return 'Non è una gemma';
  if (gem && matCount(p, gem) < 1) return 'Non hai questa gemma';
  // la vecchia torna nella sacca: serve posto (togliere la nuova ne libera uno solo se è la stessa)
  if (old && matRoom(p, old) < 1) return 'La sacca dei materiali è piena';
  if (gem) takeMats(p, { [gem]: 1 });
  if (old) addMat(p, old, 1);
  const gems = [...f.gems];
  gems[slot] = gem ?? '';
  (p.forgia ??= {})[id] = f.el ? { lv: f.lv, el: f.el, gems } : { lv: f.lv, gems };
  return null;
}

/** Righe della forgia per le schede: grado, elemento, gemme. */
export function forgeLines(a: ArmaDef): string[] {
  const f = a.forge;
  if (!f) return [];
  const out: string[] = [];
  if (f.el) out.push(`${ELEM_INFO[f.el].name}: ${ELEM_INFO[f.el].short}`);
  return out;
}
