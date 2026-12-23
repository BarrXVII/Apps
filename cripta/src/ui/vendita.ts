// "Vendi a Gualtiero": a sinistra quello che hai (solo l'elenco scorre), a destra il pezzo scelto e
// quanto lo paga. Quattro schede: Armi, Armature, Materiali e Ricompra. La finestra resta ferma.
import { play } from '../audio';
import { armaOf, armaFromKey, forgeKey } from '../game/forge';
import { GEAR_BY_ID, SLOT_NAME, gearPerks } from '../game/gear';
import { RARITY_COLOR } from '../game/heroes';
import { MATS, MAT_BY_ID, MAT_KIND_LABEL, matCount } from '../game/materials';
import type { Profile } from '../game/save';
import { buybackList, gearPrice, matPrice, weaponPrice } from '../game/vendita';
import { ARMA_BY_ID, weaponPerks, type ArmaDef } from '../game/weapons';
import { deltaPop, rollCounter } from './coinfx';
import { coinIcon, fmt, h } from './dom';
import { panel, row, tabBar } from './extras';
import { gearIcon, itemIcon, weaponIcon } from './icons';

export interface VenditaHooks {
  /** nome di chi ce l'ha addosso, se qualcuno */
  holder(id: string): string | null;
  /** monete ricevute (0 = non si può) */
  weapon(id: string): number;
  gear(id: string): number;
  mat(id: string, n: number): number;
  /** null se è andata, altrimenti il motivo */
  back(id: string): string | null;
  onClose(): void;
}

type Tab = 'armi' | 'armature' | 'materiali' | 'ricompra';
const RANK = { comune: 0, rara: 1, epica: 2, leggendaria: 3 } as const;
const price = (n: number) => h('span', { class: 'x-price' }, coinIcon(), fmt(n));

/** Quello che serve per mostrare un'arma o un pezzo d'armatura allo stesso modo. */
interface Pezzo {
  id: string;
  name: string;
  kind: string;
  color: string;
  icon: string;
  perks: string[];
  lore: string;
  price: number;
  /** raro, forgiato o indossato: si chiede conferma */
  caro: boolean;
  rank: number;
}

export function sellDialog(parent: HTMLElement, p: Profile, hooks: VenditaHooks) {
  let tab: Tab = 'armi';
  const sel: Record<Tab, string> = { armi: '', armature: '', materiali: '', ricompra: '' };
  let sure = '';
  let shown = p.coins;
  const P = panel(parent, 'Vendi a Gualtiero', 'forge-panel sell-panel', hooks.onClose);
  const purse = h('span', { class: 'x-price' }, coinIcon(), ` ${fmt(shown)}`);
  const hint = h('span', { class: 'forge-sub' });
  P.sub.append(purse, hint);

  const arma = (a: ArmaDef, n: number): Pezzo => ({
    id: a.id,
    name: a.name + (a.forge?.lv ? ` +${a.forge.lv}` : ''),
    kind: `Arma ${a.rarity}`,
    color: RARITY_COLOR[a.rarity],
    icon: weaponIcon(a.cls, a.glow ?? '#d8e2ff', a.trim ?? '#8a6a3a'),
    perks: weaponPerks(a),
    lore: a.lore,
    price: n,
    caro: RANK[a.rarity] >= 2 || !!a.forge,
    rank: RANK[a.rarity],
  });
  const pezzo = (id: string, n: number): Pezzo => {
    const g = GEAR_BY_ID[id];
    return { id, name: g.name, kind: `${SLOT_NAME[g.slot]} · ${g.rarity}`, color: RARITY_COLOR[g.rarity], icon: gearIcon(g.slot, g.color, g.trim, g.id), perks: gearPerks(g), lore: g.lore, price: n, caro: RANK[g.rarity] >= 2, rank: RANK[g.rarity] };
  };
  const lista = (t: Tab): Pezzo[] => {
    if (t === 'ricompra')
      return buybackList(p).map((id) => {
        const v = p.venduti![id];
        return ARMA_BY_ID[id] ? arma(armaFromKey(forgeKey(id, v.f))!, v.n) : pezzo(id, v.n);
      });
    const l =
      t === 'armi'
        ? p.armi.map((id) => armaOf(p, id)).filter((a): a is ArmaDef => !!a).map((a) => arma(a, weaponPrice(p, a.id)))
        : p.gear.filter((id) => GEAR_BY_ID[id]).map((id) => pezzo(id, gearPrice(id)));
    // prima ciò che nessuno usa e vale meno: è quello che si vende più volentieri
    return l.sort((a, b) => Number(!!hooks.holder(a.id)) - Number(!!hooks.holder(b.id)) || a.rank - b.rank || a.price - b.price || a.name.localeCompare(b.name));
  };
  const paid = (got: number, what: string) => {
    if (!got) return P.note('Non si può');
    play('moneta');
    P.note(`${what}: +${fmt(got)} monete`, true);
  };
  const empty = (a: string, b: string) => {
    P.left.append(h('p', { class: 'journal-empty' }, a));
    P.right.append(h('p', { class: 'x-hint' }, b));
  };

  const render = () => {
    if (p.coins !== shown) {
      deltaPop(purse, p.coins - shown);
      rollCounter(purse, shown, p.coins, 650, coinIcon);
      shown = p.coins;
    }
    hint.textContent = tab === 'ricompra' ? ' · le stesse monete che ti ha dato' : ' · scegli cosa vendere a sinistra';
    const back = buybackList(p).length;
    tabBar(P.tabs, [['armi', 'Armi'], ['armature', 'Armature'], ['materiali', 'Materiali'], ['ricompra', back ? `Ricompra (${back})` : 'Ricompra']], tab, (k) => {
      tab = k as Tab;
      sure = '';
      render();
      P.left.scrollTop = 0;
    });
    const top = P.left.scrollTop;
    P.left.textContent = '';
    P.right.textContent = '';
    if (tab === 'materiali') renderMats();
    else renderPezzi();
    P.left.scrollTop = top;
  };

  const renderPezzi = () => {
    const list = lista(tab);
    if (!list.length) {
      if (tab === 'armi') return empty('Non hai armi da vendere.', 'Le armi si trovano nei forzieri, dai boss e sugli altari.');
      if (tab === 'armature') return empty('Non hai armature o accessori da vendere.', 'Si trovano nei bauli e dai boss.');
      return empty('Qui non c’è niente.', 'Le armi e le armature che vendi restano qui: se ci ripensi, le riprendi allo stesso prezzo.');
    }
    // venduto un pezzo, si passa a quello che ha preso il suo posto
    let i = list.findIndex((x) => x.id === sel[tab]);
    if (i < 0) i = 0;
    const cur = list[i];
    sel[tab] = cur.id;
    for (const x of list) {
      const who = tab === 'ricompra' ? null : hooks.holder(x.id);
      P.left.append(row({
        icon: x.icon, name: x.name, sub: who ? `Lo usa ${who}` : x.kind, tag: price(x.price), color: x.color, on: x === cur,
        onclick: () => (play('tap'), (sel[tab] = x.id), (sure = ''), render()),
      }));
    }
    const who = tab === 'ricompra' ? null : hooks.holder(cur.id);
    P.right.append(
      h('div', { class: 'x-big', style: `--rc:${cur.color}` }, h('img', { src: cur.icon, alt: '' }), h('div', null, h('b', { style: `color:${cur.color}` }, cur.name), h('small', null, cur.kind))),
      h('ul', { class: 'inv-fx' }, cur.perks.map((t) => h('li', null, t))),
      h('p', { class: 'x-lore' }, cur.lore),
    );
    if (tab === 'ricompra') {
      const no = p.coins < cur.price;
      P.right.append(h('div', { class: 'inv-actions' }, h('button', { class: 'btn primary', type: 'button', disabled: no, onclick: () => {
        const err = hooks.back(cur.id);
        if (err) return P.note(err);
        play('moneta');
        P.note(`${cur.name}: è di nuovo tuo`, true);
        render();
      } }, no ? 'Monete insufficienti ' : 'Riprendi ', price(cur.price))));
      return;
    }
    const ask = cur.caro || !!who;
    if (who) P.right.append(h('p', { class: 'forge-use' }, `Lo usa ${who}: se lo vendi resta senza.`));
    P.right.append(h('div', { class: 'inv-actions' }, h('button', { class: 'btn primary', type: 'button', onclick: () => {
      if (ask && sure !== cur.id) {
        sure = cur.id;
        play('tap');
        return render();
      }
      sure = '';
      const next = list[i + 1] ?? list[i - 1];
      const got = tab === 'armi' ? hooks.weapon(cur.id) : hooks.gear(cur.id);
      if (got && next) sel[tab] = next.id;
      paid(got, cur.name);
      render();
    } }, sure === cur.id ? 'Sicuro? Vendi ' : 'Vendi ', price(cur.price)), sure === cur.id ? h('button', { class: 'btn', type: 'button', onclick: () => (play('tap'), (sure = ''), render()) }, 'No, lo tengo') : null));
  };

  const renderMats = () => {
    const list = MATS.filter((m) => matCount(p, m.id) > 0);
    if (!list.length) return empty('La sacca dei materiali è vuota.', 'I materiali si trovano nelle vene, nei bauli e dai mostri.');
    const m = MAT_BY_ID[list.some((x) => x.id === sel.materiali) ? sel.materiali : list[0].id];
    sel.materiali = m.id;
    for (const x of list)
      P.left.append(row({ icon: itemIcon(x.id), name: x.name, sub: `${MAT_KIND_LABEL[x.kind]} · ne hai ${matCount(p, x.id)}`, tag: price(matPrice(x.id)), color: x.color, on: x === m, onclick: () => (play('tap'), (sel.materiali = x.id), render()) }));
    const n = matCount(p, m.id);
    const one = matPrice(m.id);
    const btn = (k: number, label: string, main = false) =>
      h('button', { class: `btn${main ? ' primary' : ''}`, type: 'button', onclick: () => {
        paid(hooks.mat(m.id, k), `${k} ${m.name}`);
        render();
      } }, label, ' ', price(one * k));
    P.right.append(
      h('div', { class: 'x-big', style: `--rc:${m.color}` }, h('img', { src: itemIcon(m.id), alt: '' }), h('div', null, h('b', null, m.name), h('small', null, `${MAT_KIND_LABEL[m.kind]} · ne hai ${n}`))),
      h('p', { class: 'inv-desc' }, m.desc),
      h('p', { class: 'x-hint' }, 'I materiali servono anche alla forgia: quelli venduti non si ricomprano.'),
      h('div', { class: 'inv-actions' }, btn(1, 'Vendi 1', true), n > 10 ? btn(10, 'Vendi 10') : null, n > 1 ? btn(n, `Tutti (${n})`) : null),
    );
  };
  render();
  return P;
}
