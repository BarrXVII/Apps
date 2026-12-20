// Oggetti della bisaccia: pozioni, cibi e bevande, con i loro effetti. Solo dati e regole,
// niente grafica: l'inventario è una lista di caselle con pile, come nei giochi di sopravvivenza.
import type { RegionId } from './overworld';

export type ItemKind = 'pozione' | 'cibo' | 'bevanda';

/** Un piccolo potenziamento a tempo, per tutta la squadra del giocatore. */
export interface Boost {
  id: string;
  name: string;
  t: number;
  max: number;
  color: string;
  atk?: number;
  dr?: number;
  spd?: number;
  rate?: number;
  crit?: number;
  /** vita recuperata ogni secondo (frazione della vita massima) */
  regen?: number;
  /** recupero della resistenza più veloce (+0,5 = +50%) */
  staRegen?: number;
  /** la corsa non consuma resistenza */
  staFree?: boolean;
}

export interface ItemDef {
  id: string;
  name: string;
  kind: ItemKind;
  desc: string;
  /** quanti ne stanno in una casella */
  stack: number;
  /** valore in monete nelle botteghe */
  price: number;
  rarity: 0 | 1 | 2 | 3;
  /** vita curata all'eroe in campo (frazione della vita massima) */
  heal?: number;
  /** resistenza recuperata (su 100) */
  sta?: number;
  /** fame saziata (su 100) */
  food?: number;
  /** sete tolta (su 100) */
  drink?: number;
  /** rimette in piedi gli eroi caduti della squadra con questa frazione di vita */
  revive?: number;
  boost?: Omit<Boost, 't'>;
}

const b = (id: string, name: string, secs: number, color: string, extra: Partial<Boost>): Omit<Boost, 't'> => ({ id, name, max: secs, color, ...extra });

/** La pozione rossa di sempre resta a parte (tasto della pozione): qui le altre. */
export const ITEMS: ItemDef[] = [
  // ── pozioni ──
  { id: 'pozione', name: 'Pozione di vita', kind: 'pozione', desc: 'La fiala rossa di sempre: cura molto e protegge per un attimo.', stack: 5, price: 45, rarity: 0, heal: 0.45 },
  { id: 'pozione-grande', name: 'Grande pozione di vita', kind: 'pozione', desc: 'Una bottiglia panciuta, densa come sciroppo.', stack: 5, price: 110, rarity: 1, heal: 0.8 },
  { id: 'pozione-forza', name: 'Pozione della forza', kind: 'pozione', desc: 'Sa di ferro e pepe. I muscoli si gonfiano.', stack: 5, price: 90, rarity: 1, boost: b('forza', 'Forza', 60, '#ff6b5c', { atk: 0.25 }) },
  { id: 'pozione-pietra', name: 'Pozione di pietra', kind: 'pozione', desc: 'La pelle diventa dura e grigia come una lapide.', stack: 5, price: 90, rarity: 1, boost: b('pietra', 'Pelle di pietra', 60, '#9fb0c4', { dr: 0.25 }) },
  { id: 'pozione-vento', name: 'Pozione del vento', kind: 'pozione', desc: 'Leggera come una piuma: si corre più veloci.', stack: 5, price: 80, rarity: 1, boost: b('vento', 'Passo di vento', 60, '#9fe7ff', { spd: 0.2 }) },
  { id: 'pozione-furia', name: 'Pozione della furia', kind: 'pozione', desc: 'Il cuore batte forte: colpi a raffica.', stack: 5, price: 100, rarity: 2, boost: b('furia', 'Furia', 45, '#ffb347', { rate: 0.25 }) },
  { id: 'pozione-fiato', name: 'Pozione del fiato', kind: 'pozione', desc: 'Per un po’ si corre senza stancarsi mai.', stack: 5, price: 85, rarity: 1, sta: 100, boost: b('fiato', 'Fiato infinito', 45, '#7dff9a', { staFree: true }) },
  { id: 'elisir-fenice', name: 'Elisir della fenice', kind: 'pozione', desc: 'Brucia di luce: rialza gli eroi caduti e cura tutti.', stack: 3, price: 320, rarity: 3, heal: 0.6, revive: 0.5 },
  // ── cibi: saziano e curano un poco; alcuni danno un piccolo aiuto ──
  { id: 'mela', name: 'Mela rossa', kind: 'cibo', desc: 'Croccante e succosa: toglie anche un po’ di sete.', stack: 10, price: 6, rarity: 0, food: 12, drink: 6, heal: 0.05 },
  { id: 'pane', name: 'Pagnotta', kind: 'cibo', desc: 'Pane nero del forno di Pietranera.', stack: 10, price: 10, rarity: 0, food: 25, heal: 0.08 },
  { id: 'funghi', name: 'Funghi arrosto', kind: 'cibo', desc: 'Raccolti nel bosco, cotti sulla brace.', stack: 10, price: 9, rarity: 0, food: 18, heal: 0.06 },
  { id: 'formaggio', name: 'Formaggio stagionato', kind: 'cibo', desc: 'Pizzica la lingua e aguzza lo sguardo.', stack: 10, price: 18, rarity: 1, food: 20, heal: 0.06, boost: b('formaggio', 'Occhio fino', 60, '#c77dff', { crit: 0.05 }) },
  { id: 'pesce', name: 'Pesce affumicato', kind: 'cibo', desc: 'Pescato nel Lago Nero.', stack: 10, price: 20, rarity: 1, food: 30, heal: 0.12, boost: b('pesce', 'Mani svelte', 60, '#ffb347', { rate: 0.08 }) },
  { id: 'torta', name: 'Torta di miele', kind: 'cibo', desc: 'Dolcissima: mette le ali ai piedi.', stack: 10, price: 24, rarity: 1, food: 30, heal: 0.1, boost: b('torta', 'Zucchero', 60, '#9fe7ff', { spd: 0.1 }) },
  { id: 'carne', name: 'Cosciotto arrosto', kind: 'cibo', desc: 'Grondante di grasso: si combatte meglio a pancia piena.', stack: 10, price: 30, rarity: 2, food: 40, heal: 0.15, boost: b('carne', 'Pancia piena', 90, '#ff6b5c', { atk: 0.1 }) },
  { id: 'stufato', name: 'Stufato del cacciatore', kind: 'cibo', desc: 'Caldo e denso: rimette in sesto piano piano.', stack: 10, price: 36, rarity: 2, food: 55, heal: 0.2, boost: b('stufato', 'Calore', 30, '#ff8a5c', { regen: 0.01 }) },
  // ── bevande: ridanno fiato; alcune danno un piccolo aiuto ──
  { id: 'acqua', name: 'Borraccia d’acqua', kind: 'bevanda', desc: 'Fresca di fonte.', stack: 10, price: 4, rarity: 0, drink: 45 },
  { id: 'latte', name: 'Latte di capra', kind: 'bevanda', desc: 'Toglie la sete e un po’ di fame.', stack: 10, price: 8, rarity: 0, drink: 30, food: 8 },
  { id: 'sidro', name: 'Boccale di sidro', kind: 'bevanda', desc: 'Frizzante e un po’ forte.', stack: 10, price: 14, rarity: 1, drink: 30, sta: 20, boost: b('sidro', 'Coraggio', 60, '#ffb347', { atk: 0.06 }) },
  { id: 'tisana', name: 'Tisana di menta', kind: 'bevanda', desc: 'Il respiro torna lungo e regolare.', stack: 10, price: 16, rarity: 1, drink: 35, sta: 30, boost: b('tisana', 'Respiro calmo', 90, '#7dff9a', { staRegen: 0.5 }) },
  { id: 'vino', name: 'Vino rosso', kind: 'bevanda', desc: 'Di una vigna dimenticata.', stack: 10, price: 18, rarity: 1, drink: 20, boost: b('vino', 'Brio', 60, '#c77dff', { crit: 0.06 }) },
  { id: 'idromele', name: 'Idromele dei nani', kind: 'bevanda', desc: 'Scalda le ossa come un’armatura.', stack: 10, price: 26, rarity: 2, drink: 30, sta: 25, boost: b('idromele', 'Scorza dura', 90, '#9fb0c4', { dr: 0.08 }) },
  { id: 'infuso', name: 'Infuso di bacche', kind: 'bevanda', desc: 'Amaro e potente: sveglia anche i morti.', stack: 10, price: 30, rarity: 2, drink: 25, sta: 100, boost: b('infuso', 'Gambe svelte', 45, '#9fe7ff', { spd: 0.08 }) },
];

export const ITEM_BY_ID: Record<string, ItemDef> = Object.fromEntries(ITEMS.map((i) => [i.id, i]));

export const RARITY_ITEM_COLOR = ['#c8c0b0', '#7fd6ff', '#c77dff', '#ffd23f'];
export const KIND_LABEL: Record<ItemKind, string> = { pozione: 'Pozione', cibo: 'Cibo', bevanda: 'Bevanda' };

/** Le righe con l'effetto, da mostrare nell'inventario e nelle botteghe. */
export function effectLines(it: ItemDef): string[] {
  const out: string[] = [];
  if (it.heal) out.push(`Vita +${Math.round(it.heal * 100)}%`);
  if (it.revive) out.push(`Rialza i caduti (${Math.round(it.revive * 100)}% vita)`);
  if (it.food) out.push(`Fame +${it.food}`);
  if (it.drink) out.push(`Sete +${it.drink}`);
  if (it.sta) out.push(it.sta >= 100 ? 'Resistenza piena' : `Resistenza +${it.sta}`);
  const bo = it.boost;
  if (bo) {
    const parts: string[] = [];
    if (bo.atk) parts.push(`attacco +${Math.round(bo.atk * 100)}%`);
    if (bo.dr) parts.push(`danni subiti −${Math.round(bo.dr * 100)}%`);
    if (bo.spd) parts.push(`velocità +${Math.round(bo.spd * 100)}%`);
    if (bo.rate) parts.push(`colpi +${Math.round(bo.rate * 100)}%`);
    if (bo.crit) parts.push(`critico +${Math.round(bo.crit * 100)}%`);
    if (bo.regen) parts.push(`vita +${Math.round(bo.regen * 100)}% al secondo`);
    if (bo.staRegen) parts.push(`resistenza +${Math.round(bo.staRegen * 100)}% più veloce`);
    if (bo.staFree) parts.push('corsa senza fatica');
    out.push(`${parts.join(', ')} per ${bo.max} s`);
  }
  return out;
}

// ───────────────────────── inventario ─────────────────────────

export interface Stack {
  id: string;
  n: number;
}

export const INV_SLOTS = 24;

/** Quanti `id` entrano ancora nella bisaccia (riempiendo le pile aperte e poi le caselle vuote). */
export function roomFor(inv: Stack[], id: string): number {
  const def = ITEM_BY_ID[id];
  if (!def) return 0;
  let room = 0;
  for (const s of inv) if (s.id === id) room += Math.max(0, def.stack - s.n);
  room += Math.max(0, INV_SLOTS - inv.length) * def.stack;
  return room;
}

/** Aggiunge fino a n oggetti; restituisce quanti ne sono entrati davvero. */
export function addItem(inv: Stack[], id: string, n: number): number {
  const def = ITEM_BY_ID[id];
  if (!def || n <= 0) return 0;
  let left = Math.min(n, roomFor(inv, id));
  const added = left;
  for (const s of inv) {
    if (left <= 0) break;
    if (s.id !== id || s.n >= def.stack) continue;
    const k = Math.min(left, def.stack - s.n);
    s.n += k;
    left -= k;
  }
  while (left > 0 && inv.length < INV_SLOTS) {
    const k = Math.min(left, def.stack);
    inv.push({ id, n: k });
    left -= k;
  }
  return added;
}

export function countItem(inv: Stack[], id: string): number {
  return inv.reduce((a, s) => a + (s.id === id ? s.n : 0), 0);
}

/** Toglie n oggetti (dalle pile più piccole); false se non ce ne sono abbastanza e non tocca nulla. */
export function removeItem(inv: Stack[], id: string, n = 1): boolean {
  if (countItem(inv, id) < n) return false;
  let left = n;
  const order = inv.map((s, i) => ({ s, i })).filter((o) => o.s.id === id).sort((a, b) => a.s.n - b.s.n);
  for (const o of order) {
    if (left <= 0) break;
    const k = Math.min(left, o.s.n);
    o.s.n -= k;
    left -= k;
  }
  for (let i = inv.length - 1; i >= 0; i--) if (inv[i].n <= 0) inv.splice(i, 1);
  return true;
}

/** Riordina: pozioni, poi cibi, poi bevande, i più rari prima; unisce le pile spezzate. */
export function sortInv(inv: Stack[]): void {
  const counts = new Map<string, number>();
  for (const s of inv) counts.set(s.id, (counts.get(s.id) ?? 0) + s.n);
  const ids = [...counts.keys()].filter((id) => ITEM_BY_ID[id]);
  const order: ItemKind[] = ['pozione', 'cibo', 'bevanda'];
  ids.sort((a, b) => {
    const A = ITEM_BY_ID[a];
    const B = ITEM_BY_ID[b];
    return order.indexOf(A.kind) - order.indexOf(B.kind) || B.rarity - A.rarity || A.name.localeCompare(B.name);
  });
  inv.length = 0;
  for (const id of ids) addItem(inv, id, counts.get(id)!);
}

export function cleanInv(raw: unknown): Stack[] {
  const out: Stack[] = [];
  if (!Array.isArray(raw)) return out;
  for (const s of raw) if (s && typeof s.id === 'string' && ITEM_BY_ID[s.id] && s.id !== 'pozione' && typeof s.n === 'number' && s.n > 0) addItem(out, s.id, Math.floor(s.n));
  return out;
}

// ───────────────────────── bottino dei bauli ─────────────────────────

export interface Loot {
  coins: number;
  /** pozioni rosse (vanno nel tasto della pozione) */
  potions: number;
  items: Stack[];
}

/** Il bottino di un baule: più ricco nelle zone più pericolose. `rnd` restituisce numeri in [0,1). */
export function rollLoot(tier: number, rnd: () => number, rich = false): Loot {
  const t = Math.max(1, tier);
  const loot: Loot = { coins: Math.round((8 + t * 6) * (0.7 + rnd() * 0.6) * (rich ? 2 : 1)), potions: 0, items: [] };
  const pick = (kind: ItemKind | null) => {
    const pool = ITEMS.filter((i) => i.id !== 'pozione' && (!kind || i.kind === kind));
    // le cose rare escono più spesso andando avanti
    const w = pool.map((i) => [6, 2.2 + t * 0.25, 0.6 + t * 0.18, 0.08 + t * 0.04][i.rarity] * (i.kind === 'pozione' ? 0.7 : 1));
    let r = rnd() * w.reduce((a, x) => a + x, 0);
    for (let i = 0; i < pool.length; i++) if ((r -= w[i]) <= 0) return pool[i];
    return pool[pool.length - 1];
  };
  const n = 2 + Math.floor(rnd() * 2) + (rich ? 2 : 0);
  const kinds: (ItemKind | null)[] = ['cibo', 'bevanda', null, null, 'cibo', 'pozione'];
  for (let i = 0; i < n; i++) {
    const it = pick(kinds[i] ?? null);
    const q = it.kind === 'pozione' ? 1 : 1 + Math.floor(rnd() * (it.rarity === 0 ? 3 : 2));
    const have = loot.items.find((s) => s.id === it.id);
    if (have) have.n += q;
    else loot.items.push({ id: it.id, n: q });
  }
  if (rnd() < 0.45 || rich) loot.potions = 1;
  return loot;
}

/** Cosa si trova più spesso in ogni regione (per i nomi dei bauli). */
export const CHEST_NAME: Partial<Record<RegionId, string>> = {
  prati: 'Baule del contadino',
  bosco: 'Cassa del bracconiere',
  palude: 'Scrigno muschioso',
  cimitero: 'Cassa funebre',
  cenere: 'Scrigno di ferro nero',
  dune: 'Forziere del carovaniere',
  gelo: 'Baule incrostato di brina',
  selva: 'Cassa coperta di muffa',
};

// ───────────────────────── fame e resistenza ─────────────────────────

export const STA_MAX = 100;
export const HUNGER_MAX = 100;
export const THIRST_MAX = 100;
/** fame persa al secondo (piena → vuota in circa 14 minuti) */
export const HUNGER_DRAIN = 0.12;
/** sete persa al secondo (piena → vuota in circa 9 minuti); correre non la cambia: corsa = resistenza */
export const THIRST_DRAIN = 0.18;
/** resistenza consumata al secondo correndo e recuperata da fermi/camminando */
export const STA_DRAIN = 20;
export const STA_REGEN = 26;
/** sotto questa soglia di fame o di sete la resistenza torna a metà velocità */
export const HUNGER_LOW = 25;
/** quanto più veloce si va correndo */
export const SPRINT_MUL = 1.6;

export interface Needs {
  sta: number;
  hunger: number;
  thirst: number;
  /** secondi prima che la resistenza riparta dopo aver corso */
  staWait: number;
  /** resistenza finita: non si corre finché non risale */
  exhausted: boolean;
  sprinting: boolean;
  boosts: Boost[];
  /** quando si è avvisato l'ultima volta della fame e della sete (per non ripeterlo) */
  warned: number;
  warnedT: number;
  starveT: number;
}

export function newNeeds(hunger = HUNGER_MAX, thirst = THIRST_MAX): Needs {
  const clamp = (v: number, m: number) => Math.max(0, Math.min(m, Number.isFinite(v) ? v : m));
  return { sta: STA_MAX, hunger: clamp(hunger, HUNGER_MAX), thirst: clamp(thirst, THIRST_MAX), staWait: 0, exhausted: false, sprinting: false, boosts: [], warned: 100, warnedT: 100, starveT: 0 };
}
