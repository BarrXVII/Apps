// I banchi dei mercanti: cosa vendono, a quanto comprano. Regole senza grafica.
import { ITEMS, ITEM_BY_ID, addItem, countItem, removeItem } from '../game/items';
import { ARMA_BY_ID, type ArmaDef } from '../game/weapons';
import { fishValue, reconcileCesta } from './pesce';
import type { Profile } from '../game/save';
import { armiDi } from './armi';
import { GINGILLI } from './gingilli';
import type { Persona } from './gente';
import { prezzo } from './fama';

export interface Voce {
  id: string;
  tipo: 'arma' | 'oggetto' | 'pozione' | 'pasto';
  name: string;
  desc: string;
  price: number;
  /** perché non si può comprare */
  no?: string;
  mia?: boolean;
  arma?: ArmaDef;
}
export const MAX_POZIONI = 5;
const oggetto = (id: string, k = 1): Voce[] => {
  const o = ITEM_BY_ID[id];
  return o ? [{ id, tipo: 'oggetto', name: o.name, desc: o.desc, price: Math.max(2, Math.round(o.price * k)) }] : [];
};
/** Tre gingilli al giorno, sempre gli stessi per quel giorno. */
const vetrina = (giorno: number) => [0, 1, 2].map((i) => GINGILLI.filter((g) => g.id !== 'bustina' && g.id !== 'piuma-rosa')[(giorno * 5 + i * 7) % 15].id);

export function merce(p: Profile, chi: Persona, giorno = 0, pozioni = p.potions): Voce[] {
  const sconto = prezzo(p, chi.paese);
  const paga = (q: Voce): Voce => {
    const v = sconto === 1 ? q : { ...q, price: Math.max(1, Math.round(q.price * sconto)) };
    return v.no || v.mia || p.coins >= v.price ? v : { ...v, no: 'Non hai abbastanza monete' };
  };
  switch (chi.banco) {
    case 'armi':
      return armiDi(chi.paese)
        .map((a): Voce => {
          const f = a.from as Extract<ArmaDef['from'], { kind: 'negozio' }>;
          return { id: a.id, tipo: 'arma', name: a.name, desc: a.lore ?? '', price: f.price, arma: a, mia: p.armi.includes(a.id), no: p.fame < f.fame ? `Dal livello ${f.fame}` : undefined };
        })
        .sort((a, b) => (a.arma!.from as { fame: number }).fame - (b.arma!.from as { fame: number }).fame)
        .map(paga);
    case 'speziale':
      return [
        { id: 'rossa', tipo: 'pozione', name: 'Pozione rossa', desc: 'Va nella bisaccia: la bevi col tasto a sinistra.', price: 30, no: pozioni >= MAX_POZIONI ? 'Ne hai già cinque' : undefined } as Voce,
        ...ITEMS.filter((o) => o.kind === 'pozione').slice(0, 8).flatMap((o) => oggetto(o.id)),
      ].map(paga);
    case 'emporio':
      return [...ITEMS.filter((o) => (o.kind === 'cibo' || o.kind === 'bevanda') && !o.raw && !o.cooked).slice(0, 10).flatMap((o) => oggetto(o.id)), ...vetrina(giorno).slice(0, 1).flatMap((id) => oggetto(id, 1.8))].map(paga);
    case 'rigattiere':
      return vetrina(giorno).flatMap((id) => oggetto(id, 1.8)).map(paga);
    case 'locanda':
      return [{ id: 'letto', tipo: 'pasto', name: 'Zuppa di rape e una panca', desc: 'Ti siedi, mangi, chiudi gli occhi. Vita e fiato tornano pieni.', price: 25 } as Voce, ...ITEMS.filter((o) => o.kind === 'cibo' && !o.raw && !o.cooked).slice(-5).flatMap((o) => oggetto(o.id))].map(paga);
    default:
      return [];
  }
}

export interface Venduta { id: string; tipo: 'arma' | 'oggetto' | 'pesce'; name: string; n: number; price: number; kg?: number; nota?: string }
/** Quello che un mercante è disposto a comprare da te. */
export function compra(p: Profile, chi: Persona): Venduta[] {
  const out: Venduta[] = [];
  const cesta = (p.cesta = reconcileCesta(p));
  if (chi.banco === 'armi') {
    for (const id of p.armi) {
      const a = ARMA_BY_ID[id];
      if (!a) continue;
      const inMano = p.heroes.barru?.arma === id, base = a.from.kind === 'negozio' ? a.from.price : { comune: 90, rara: 260, epica: 700, leggendaria: 1800 }[a.rarity];
      // le armi legate alla storia non si vendono: si potrebbero perdere per sempre
      if (a.from.kind !== 'negozio') continue;
      out.push({ id, tipo: 'arma', name: a.name, n: 1, price: Math.round(base * 0.35), nota: inMano ? 'La stai usando' : undefined });
    }
    return out;
  }
  const visti = new Set<string>();
  for (const s of p.inv) {
    const o = ITEM_BY_ID[s.id];
    if (!o || visti.has(s.id) || o.gear) continue;
    visti.add(s.id);
    if (o.raw) continue;
    const g = o.kind === 'gingillo';
    if (chi.banco === 'pesci' || (chi.banco === 'speziale' && o.kind !== 'pozione' && !g)) continue;
    out.push({ id: s.id, tipo: 'oggetto', name: o.name, n: countItem(p.inv, s.id), price: Math.max(1, Math.round(o.price * (g ? (chi.banco === 'rigattiere' ? 1.25 : 1) : 0.4))), nota: g ? 'Gingillo' : undefined });
  }
  if (chi.banco !== 'speziale')
    for (const c of cesta) out.push({ id: c.id, tipo: 'pesce', name: ITEM_BY_ID[c.id].name, n: 1, kg: c.kg, price: Math.max(1, Math.round(fishValue(c.id, c.kg) * (chi.banco === 'pesci' ? 1 : 0.6))) });
  // i gingilli in cima: servono solo a questo
  return out.sort((a, b) => Number(b.nota === 'Gingillo') - Number(a.nota === 'Gingillo') || b.price - a.price);
}
export function vendi(p: Profile, chi: Persona, v: Venduta): string | null {
  const ora = compra(p, chi).find((q) => q.id === v.id && q.tipo === v.tipo && q.kg === v.kg);
  if (!ora) return 'Non ce l’hai più';
  if (v.tipo === 'arma') {
    if (p.heroes.barru?.arma === v.id) return 'Prima impugna un’altra arma';
    p.armi = p.armi.filter((a) => a !== v.id);
  } else {
    if (!removeItem(p.inv, v.id, 1)) return 'Non ce l’hai più';
    if (v.tipo === 'pesce') {
      const i = p.cesta!.findIndex((c) => c.id === v.id && c.kg === v.kg);
      if (i >= 0) p.cesta!.splice(i, 1);
    }
  }
  p.coins += ora.price;
  p.stat.venduti = (p.stat.venduti ?? 0) + 1;
  p.stat.incassi = (p.stat.incassi ?? 0) + ora.price;
  return null;
}
export function acquista(p: Profile, chi: Persona, id: string, giorno = 0, pozioni = p.potions): { ok: Voce } | { no: string } {
  const v = merce(p, chi, giorno, pozioni).find((q) => q.id === id);
  if (!v) return { no: 'Non è più in vendita' };
  if (v.mia) return { no: 'È già tua' };
  if (v.no) return { no: v.no };
  if (v.tipo === 'oggetto' && !addItem(p.inv, id, 1)) return { no: 'La bisaccia è piena' };
  if (v.tipo === 'arma') p.armi.push(id);
  p.coins -= v.price;
  p.stat.comprati = (p.stat.comprati ?? 0) + 1;
  return { ok: v };
}
