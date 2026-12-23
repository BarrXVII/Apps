// Vendere a Gualtiero: armi, armature, accessori e materiali. Solo dati e regole.
//
// Si vende sempre a molto meno di quanto costa comprare: comprare e rivendere non rende mai.
// Quello che si vende resta da lui (`profile.venduti`) e si può ricomprare allo stesso prezzo, con
// grado ed elemento della forgia intatti. Finché è lì, un'arma o un pezzo unico non riappare nel
// mondo (altari, missioni, boss): così non si può vendere due volte la stessa cosa.
import type { Rarity } from './heroes';
import { GEAR_BY_ID, SLOTS } from './gear';
import { ARMA_BY_ID } from './weapons';
import { MAT_BY_ID, addMat, matCount } from './materials';
import { ELEM_COST, cleanForge, forgeOf, upgradeCost, type Forged } from './forge';
import { addItem, removeItem, stashPut } from './items';
import type { Profile } from './save';

/** cosa si è venduto: quanto l'ha pagato e, per le armi, com'era forgiata (le gemme tornano nella sacca) */
export type Venduti = Record<string, { n: number; f?: Forged }>;

/** parte del prezzo che Gualtiero restituisce */
const QUOTA = 0.35;
const ARMA_BASE: Record<Rarity, number> = { comune: 90, rara: 200, epica: 380, leggendaria: 700 };
const GEAR_BASE: Record<Rarity, number> = { comune: 40, rara: 110, epica: 260, leggendaria: 500 };
/** un pezzo di materiale */
const MAT_BASE: Record<string, number> = {
  'ferro-grezzo': 7, quarzo: 8, 'argento-lunare': 18, 'ferro-nero': 40, 'cristallo-runico': 45, 'scaglia-antica': 60, 'cuore-titano': 180,
  'essenza-fuoco': 28, 'essenza-gelo': 28, 'essenza-fulmine': 28, 'essenza-veleno': 28,
};
const GEMMA = 120;

export function matPrice(id: string): number {
  return MAT_BASE[id] ?? (MAT_BY_ID[id]?.kind === 'gemma' ? GEMMA : 0);
}

export function gearPrice(id: string): number {
  const g = GEAR_BY_ID[id];
  return g ? GEAR_BASE[g.rarity] : 0;
}

/** Quanto vale un'arma: di più se è stata forgiata (le monete spese contano in parte, i materiali no). */
export function weaponPrice(p: Pick<Profile, 'forgia'>, id: string): number {
  const a = ARMA_BY_ID[id];
  if (!a) return 0;
  const from = a.from;
  let n = 'price' in from ? Math.min(ARMA_BASE[a.rarity], from.price * QUOTA) : ARMA_BASE[a.rarity];
  const f = forgeOf(p, id);
  for (let lv = 1; lv <= f.lv; lv++) n += upgradeCost(a, lv).coins * QUOTA;
  if (f.el) n += ELEM_COST.coins * QUOTA;
  return Math.round(n);
}

/** L'eroe che ha addosso l'arma o il pezzo, se c'è. */
export function wearer(p: Pick<Profile, 'heroes'>, id: string): string | null {
  return Object.keys(p.heroes).find((k) => p.heroes[k].arma === id || SLOTS.some((s) => p.heroes[k][s] === id)) ?? null;
}

/** È da Gualtiero: il mondo non deve ridarlo. */
export const venduto = (p: Pick<Profile, 'venduti'>, id: string) => !!p.venduti?.[id];

export function sellWeapon(p: Profile, id: string): number {
  if (!ARMA_BY_ID[id] || !p.armi.includes(id)) return 0;
  const n = weaponPrice(p, id);
  const f = forgeOf(p, id);
  let gemme = 0;
  // le gemme tornano nella sacca; se non ci stanno, le paga
  for (const g of f.gems) if (g && !addMat(p, g, 1)) gemme += matPrice(g);
  p.armi = p.armi.filter((x) => x !== id);
  for (const h of Object.values(p.heroes)) if (h.arma === id) delete h.arma;
  if (p.forgia) {
    delete p.forgia[id];
    if (!Object.keys(p.forgia).length) delete p.forgia;
  }
  (p.venduti ??= {})[id] = f.lv || f.el ? { n, f: { ...f, gems: f.gems.map(() => '') } } : { n };
  p.coins += n + gemme;
  return n + gemme;
}

export function sellGear(p: Profile, id: string): number {
  if (!GEAR_BY_ID[id] || !p.gear.includes(id)) return 0;
  const n = gearPrice(id);
  p.gear = p.gear.filter((x) => x !== id);
  removeItem(p.inv, id, 1);
  p.stash = p.stash.filter((s) => s.id !== id);
  for (const h of Object.values(p.heroes)) for (const s of SLOTS) if (h[s] === id) delete h[s];
  (p.venduti ??= {})[id] = { n };
  p.coins += n;
  return n;
}

export function sellMat(p: Profile, id: string, n: number): number {
  const k = Math.min(Math.floor(n), matCount(p, id));
  if (!(k > 0)) return 0;
  const left = matCount(p, id) - k;
  if (left) p.mat![id] = left;
  else delete p.mat![id];
  const got = k * matPrice(id);
  p.coins += got;
  return got;
}

const owned = (p: Profile, id: string) => p.armi.includes(id) || p.gear.includes(id);

/** Ciò che si può ricomprare, dall'ultima vendita. */
export function buybackList(p: Profile): string[] {
  return Object.keys(p.venduti ?? {}).filter((id) => !owned(p, id)).reverse();
}

/** Ricompra allo stesso prezzo: null se è andata, altrimenti perché no. */
export function buyBack(p: Profile, id: string): string | null {
  const v = p.venduti?.[id];
  if (!v || owned(p, id)) return 'Non c’è più';
  if (p.coins < v.n) return 'Monete insufficienti';
  p.coins -= v.n;
  delete p.venduti![id];
  if (ARMA_BY_ID[id]) {
    p.armi.push(id);
    if (v.f) (p.forgia ??= {})[id] = v.f;
  } else {
    p.gear.push(id);
    if (!addItem(p.inv, id, 1)) stashPut(p.stash, id, 1);
  }
  return null;
}

/** Al caricamento: solo cose vere, non possedute, con un prezzo sensato. */
export function cleanVenduti(v: unknown, armi: readonly string[], gear: readonly string[]): Venduti | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const out: Venduti = {};
  for (const [id, raw] of Object.entries(v as Record<string, { n?: unknown; f?: unknown } | null>)) {
    if ((!ARMA_BY_ID[id] && !GEAR_BY_ID[id]) || armi.includes(id) || gear.includes(id) || !raw || typeof raw !== 'object') continue;
    const f = ARMA_BY_ID[id] ? cleanForge({ [id]: raw.f }, [id])?.[id] : undefined;
    const base = ARMA_BY_ID[id] ? weaponPrice({ forgia: f ? { [id]: f } : undefined }, id) : gearPrice(id);
    const n = typeof raw.n === 'number' && isFinite(raw.n) && raw.n > 0 ? Math.round(raw.n) : base;
    out[id] = f ? { n, f } : { n };
  }
  return Object.keys(out).length ? out : undefined;
}
