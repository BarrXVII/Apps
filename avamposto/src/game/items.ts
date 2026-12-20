// Risorse, armi, consumabili, tabelle di bottino e ricette.

import type { WeaponArt } from '../art/characters';
import { randInt, type RNG } from '../core/util';

export const RES = ['legno', 'rottami', 'metallo', 'stoffa', 'componenti', 'cibo', 'acqua', 'medicine', 'carburante', 'bossoli'] as const;
export type Res = (typeof RES)[number];
export type Bag = Partial<Record<Res, number>>;

export const RES_INFO: Record<Res, { name: string; col: string }> = {
  legno: { name: 'Legno', col: '#b8864a' },
  rottami: { name: 'Rottami', col: '#9a8a78' },
  metallo: { name: 'Metallo', col: '#a8b0b8' },
  stoffa: { name: 'Stoffa', col: '#c8a8d0' },
  componenti: { name: 'Componenti', col: '#5ad0a0' },
  cibo: { name: 'Cibo', col: '#e0a040' },
  acqua: { name: 'Acqua', col: '#5aa8e8' },
  medicine: { name: 'Medicine', col: '#e86a6a' },
  carburante: { name: 'Carburante', col: '#d8c040' },
  bossoli: { name: 'Bossoli', col: '#ffcf5a' },
};

export type AmmoType = 'leggere' | 'cartucce' | 'fucile';
export const AMMO_NAME: Record<AmmoType, string> = { leggere: 'Colpi 9mm', cartucce: 'Cartucce', fucile: 'Colpi da fucile' };

export interface Weapon {
  id: string;
  name: string;
  art: WeaponArt;
  melee: boolean;
  dmg: number;
  rate: number; // secondi tra un colpo e l'altro
  range: number; // px
  spread: number; // radianti
  pellets?: number;
  mag?: number;
  ammo?: AmmoType;
  reload?: number;
  knock: number;
  sound: 'pistol' | 'rifle' | 'shotgun' | 'smg' | 'sniper' | 'swing';
  pierce?: number;
  price: number;
  tier: number;
  slot: 0 | 1 | 2; // 0 corpo a corpo, 1 pistola, 2 arma lunga
}

export const WEAPONS: Record<string, Weapon> = {
  fists: { id: 'fists', name: 'Pugni', art: 'fists', melee: true, dmg: 7, rate: 0.42, range: 20, spread: 0, knock: 40, sound: 'swing', price: 0, tier: 0, slot: 0 },
  pipe: { id: 'pipe', name: 'Tubo di ferro', art: 'pipe', melee: true, dmg: 14, rate: 0.55, range: 24, spread: 0, knock: 70, sound: 'swing', price: 20, tier: 1, slot: 0 },
  bat: { id: 'bat', name: 'Mazza chiodata', art: 'bat', melee: true, dmg: 18, rate: 0.6, range: 26, spread: 0, knock: 90, sound: 'swing', price: 40, tier: 1, slot: 0 },
  machete: { id: 'machete', name: 'Machete', art: 'machete', melee: true, dmg: 24, rate: 0.45, range: 26, spread: 0, knock: 50, sound: 'swing', price: 70, tier: 2, slot: 0 },
  axe: { id: 'axe', name: 'Ascia antincendio', art: 'axe', melee: true, dmg: 40, rate: 0.85, range: 28, spread: 0, knock: 150, sound: 'swing', price: 120, tier: 3, slot: 0 },
  pistol: { id: 'pistol', name: 'Pistola 9mm', art: 'pistol', melee: false, dmg: 17, rate: 0.3, range: 175, spread: 0.07, mag: 12, ammo: 'leggere', reload: 1.1, knock: 40, sound: 'pistol', price: 80, tier: 1, slot: 1 },
  revolver: { id: 'revolver', name: 'Revolver', art: 'revolver', melee: false, dmg: 42, rate: 0.55, range: 190, spread: 0.04, mag: 6, ammo: 'leggere', reload: 1.8, knock: 90, sound: 'rifle', price: 180, tier: 2, slot: 1 },
  smg: { id: 'smg', name: 'Mitraglietta', art: 'smg', melee: false, dmg: 11, rate: 0.085, range: 160, spread: 0.13, mag: 30, ammo: 'leggere', reload: 1.6, knock: 25, sound: 'smg', price: 260, tier: 3, slot: 2 },
  shotgun: { id: 'shotgun', name: 'Fucile a pompa', art: 'shotgun', melee: false, dmg: 10, rate: 0.85, range: 115, spread: 0.32, pellets: 7, mag: 6, ammo: 'cartucce', reload: 2.2, knock: 160, sound: 'shotgun', price: 220, tier: 2, slot: 2 },
  rifle: { id: 'rifle', name: 'Fucile d\'assalto', art: 'rifle', melee: false, dmg: 24, rate: 0.13, range: 230, spread: 0.06, mag: 30, ammo: 'fucile', reload: 1.9, knock: 55, sound: 'rifle', price: 420, tier: 3, slot: 2 },
  sniper: { id: 'sniper', name: 'Fucile di precisione', art: 'sniper', melee: false, dmg: 95, rate: 1.25, range: 320, spread: 0.01, mag: 5, ammo: 'fucile', reload: 2.5, knock: 200, sound: 'sniper', pierce: 3, price: 600, tier: 4, slot: 2 },
  // armi dei nemici
  device: { id: 'device', name: 'Richiamo', art: 'device', melee: false, dmg: 9, rate: 0.12, range: 150, spread: 0.12, mag: 40, ammo: 'leggere', reload: 2, knock: 20, sound: 'smg', price: 0, tier: 5, slot: 2 },
};

export interface Consumable { id: string; name: string; desc: string; heal?: number; food?: number; water?: number; price: number; throwable?: 'molotov' | 'granata' | 'esca'; }
export const CONSUMABLES: Record<string, Consumable> = {
  bende: { id: 'bende', name: 'Bende', desc: 'Cura 30 PV.', heal: 30, price: 15 },
  medikit: { id: 'medikit', name: 'Medikit', desc: 'Cura 90 PV.', heal: 90, price: 60 },
  scatoletta: { id: 'scatoletta', name: 'Scatoletta', desc: 'Toglie la fame.', food: 45, price: 10 },
  borraccia: { id: 'borraccia', name: 'Borraccia', desc: 'Toglie la sete.', water: 50, price: 8 },
  molotov: { id: 'molotov', name: 'Molotov', desc: 'Incendia un\'area.', price: 35, throwable: 'molotov' },
  granata: { id: 'granata', name: 'Granata', desc: 'Esplode dopo 1,2 secondi.', price: 70, throwable: 'granata' },
};

export interface LootRoll { res?: Bag; ammo?: Partial<Record<AmmoType, number>>; items?: Record<string, number>; weapon?: string; }

type Entry = [kind: 'res' | 'ammo' | 'item' | 'weapon', id: string, min: number, max: number, weight: number];
export const LOOT: Record<string, Entry[]> = {
  casa: [['res', 'stoffa', 1, 3, 4], ['res', 'cibo', 1, 3, 5], ['res', 'acqua', 1, 2, 4], ['item', 'bende', 1, 1, 2], ['res', 'legno', 2, 4, 3], ['ammo', 'leggere', 4, 10, 2], ['item', 'scatoletta', 1, 1, 3], ['res', 'bossoli', 3, 10, 2], ['res', 'componenti', 1, 1, 1]],
  cucina: [['res', 'cibo', 2, 5, 6], ['res', 'acqua', 1, 3, 5], ['item', 'scatoletta', 1, 2, 4], ['item', 'borraccia', 1, 1, 3]],
  medico: [['res', 'medicine', 1, 3, 6], ['item', 'bende', 1, 2, 6], ['item', 'medikit', 1, 1, 2], ['res', 'stoffa', 1, 3, 2]],
  officina: [['res', 'rottami', 3, 6, 6], ['res', 'metallo', 1, 3, 4], ['res', 'componenti', 1, 2, 3], ['res', 'carburante', 1, 2, 2], ['weapon', 'pipe', 1, 1, 1]],
  polizia: [['ammo', 'leggere', 8, 18, 6], ['ammo', 'cartucce', 3, 8, 4], ['weapon', 'pistol', 1, 1, 1], ['weapon', 'shotgun', 1, 1, 1], ['item', 'bende', 1, 2, 2], ['weapon', 'revolver', 1, 1, 0.5]],
  militare: [['ammo', 'fucile', 10, 25, 6], ['ammo', 'leggere', 10, 20, 3], ['ammo', 'cartucce', 4, 8, 2], ['item', 'granata', 1, 2, 2], ['item', 'medikit', 1, 1, 2], ['weapon', 'rifle', 1, 1, 0.7], ['weapon', 'smg', 1, 1, 0.7], ['weapon', 'sniper', 1, 1, 0.25], ['res', 'componenti', 2, 4, 2]],
  industria: [['res', 'metallo', 2, 5, 6], ['res', 'rottami', 4, 8, 6], ['res', 'componenti', 1, 3, 4], ['res', 'carburante', 1, 3, 3], ['weapon', 'axe', 1, 1, 0.5], ['item', 'molotov', 1, 1, 1]],
  negozio: [['res', 'cibo', 3, 6, 6], ['res', 'acqua', 2, 4, 5], ['item', 'scatoletta', 1, 3, 4], ['res', 'stoffa', 2, 4, 3], ['res', 'bossoli', 5, 15, 3]],
  predoni: [['ammo', 'leggere', 6, 14, 5], ['ammo', 'cartucce', 2, 6, 3], ['res', 'bossoli', 10, 25, 5], ['res', 'carburante', 1, 3, 3], ['item', 'molotov', 1, 2, 2], ['weapon', 'machete', 1, 1, 0.6], ['res', 'cibo', 2, 4, 3]],
  aurora: [['res', 'componenti', 3, 6, 6], ['res', 'medicine', 2, 4, 4], ['ammo', 'leggere', 15, 30, 4], ['item', 'medikit', 1, 2, 3], ['res', 'bossoli', 20, 40, 3]],
  // nodi da raccogliere nel mondo
  albero: [['res', 'legno', 3, 5, 1]],
  rottame: [['res', 'rottami', 2, 4, 3], ['res', 'metallo', 1, 2, 2], ['res', 'componenti', 1, 1, 0.6], ['res', 'carburante', 1, 1, 0.6]],
  cumulo: [['res', 'rottami', 2, 4, 3], ['res', 'stoffa', 1, 3, 2], ['res', 'legno', 1, 3, 2], ['res', 'componenti', 1, 1, 0.4]],
  // bottino dai nemici
  zombie: [['res', 'stoffa', 1, 1, 2], ['res', 'bossoli', 1, 3, 2], ['ammo', 'leggere', 2, 4, 1]],
  umano: [['ammo', 'leggere', 3, 8, 4], ['ammo', 'cartucce', 1, 3, 2], ['res', 'bossoli', 4, 12, 4], ['item', 'bende', 1, 1, 1], ['res', 'cibo', 1, 2, 1]],
};

/** Tira il bottino. luck 1..10, bonus moltiplica le quantità. */
export function rollLoot(r: RNG, table: string, luck: number, bonus = 1, picks?: number): LootRoll {
  const list = LOOT[table] ?? [];
  const out: LootRoll = { res: {}, ammo: {}, items: {} };
  if (!list.length) return out;
  const n = picks ?? (table === 'albero' ? 1 : 1 + (r() < 0.35 + luck * 0.04 ? 1 : 0) + (r() < luck * 0.03 ? 1 : 0));
  const tot = list.reduce((a, e) => a + e[4], 0);
  for (let i = 0; i < n; i++) {
    let x = r() * tot;
    let e = list[0];
    for (const it of list) { x -= it[4]; if (x <= 0) { e = it; break; } }
    const q = Math.max(1, Math.round(randInt(r, e[2], e[3]) * bonus * (1 + luck * 0.03)));
    if (e[0] === 'res') out.res![e[1] as Res] = (out.res![e[1] as Res] ?? 0) + q;
    else if (e[0] === 'ammo') out.ammo![e[1] as AmmoType] = (out.ammo![e[1] as AmmoType] ?? 0) + q;
    else if (e[0] === 'item') out.items![e[1]] = (out.items![e[1]] ?? 0) + Math.max(1, Math.round(q / bonus));
    else out.weapon = e[1];
  }
  return out;
}

export interface Recipe { id: string; name: string; station: 'banco' | 'officina' | 'infermeria' | 'laboratorio'; cost: Bag; out: { item?: string; ammo?: AmmoType; weapon?: string; key?: string; n: number }; }
export const RECIPES: Recipe[] = [
  { id: 'r_bende', name: 'Bende x2', station: 'banco', cost: { stoffa: 3 }, out: { item: 'bende', n: 2 } },
  { id: 'r_9mm', name: '9mm x15', station: 'banco', cost: { rottami: 3, carburante: 1 }, out: { ammo: 'leggere', n: 15 } },
  { id: 'r_molotov', name: 'Molotov', station: 'banco', cost: { stoffa: 1, carburante: 2 }, out: { item: 'molotov', n: 1 } },
  { id: 'r_bat', name: 'Mazza chiodata', station: 'banco', cost: { legno: 6, rottami: 3 }, out: { weapon: 'bat', n: 1 } },
  { id: 'r_cart', name: 'Cartucce x8', station: 'officina', cost: { rottami: 4, carburante: 2 }, out: { ammo: 'cartucce', n: 8 } },
  { id: 'r_fucile', name: 'Colpi da fucile x20', station: 'officina', cost: { metallo: 3, carburante: 2 }, out: { ammo: 'fucile', n: 20 } },
  { id: 'r_machete', name: 'Machete', station: 'officina', cost: { metallo: 6, legno: 2 }, out: { weapon: 'machete', n: 1 } },
  { id: 'r_axe', name: 'Ascia antincendio', station: 'officina', cost: { metallo: 10, legno: 4, componenti: 1 }, out: { weapon: 'axe', n: 1 } },
  { id: 'r_shotgun', name: 'Fucile a pompa', station: 'officina', cost: { metallo: 14, legno: 6, componenti: 3 }, out: { weapon: 'shotgun', n: 1 } },
  { id: 'r_smg', name: 'Mitraglietta', station: 'officina', cost: { metallo: 18, componenti: 6 }, out: { weapon: 'smg', n: 1 } },
  { id: 'r_granata', name: 'Granata', station: 'officina', cost: { metallo: 3, carburante: 2, componenti: 1 }, out: { item: 'granata', n: 1 } },
  { id: 'r_medikit', name: 'Medikit', station: 'infermeria', cost: { medicine: 3, stoffa: 2 }, out: { item: 'medikit', n: 1 } },
  { id: 'r_disturbatore', name: 'Disturbatore di frequenza', station: 'laboratorio', cost: { componenti: 12, metallo: 10, carburante: 5 }, out: { key: 'disturbatore', n: 1 } },
];

export function bagAdd(a: Bag, b: Bag, mul = 1) {
  for (const k of Object.keys(b) as Res[]) a[k] = (a[k] ?? 0) + (b[k] ?? 0) * mul;
}
export function bagHas(a: Bag, cost: Bag) {
  return (Object.keys(cost) as Res[]).every((k) => (a[k] ?? 0) >= (cost[k] ?? 0));
}
