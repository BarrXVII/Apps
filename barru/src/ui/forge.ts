// La forgia di Gualtiero: si sceglie un'arma a sinistra (solo l'elenco scorre) e a destra si vede
// l'arma sull'incudine, le statistiche prima e dopo e quanto costa. Quattro schede: Potenzia
// (+1…+5), Elemento, Gemme e Materiali (cosa hai e dove trovarlo). La finestra resta ferma.
import { play, playForge } from '../audio';
import { RARITY_COLOR } from '../game/heroes';
import type { Profile } from '../game/save';
import { ARMA_BY_ID, type ArmaDef } from '../game/weapons';
import { ELEMS, ELEM_COST, ELEM_INFO, GEM_FX, MAX_FORGE, armaOf, elementBlocked, elementCost, forgeOf, forgedArma, socketsAt, upgradeBlocked, upgradeCost, type Elem, type Forged } from '../game/forge';
import { GEM_IDS, MATS, MAT_BY_ID, MAT_KIND_LABEL, matCount } from '../game/materials';
import { forgePreview, type ForgePreview } from '../render/forgefx';
import { coinIcon, fmt, h } from './dom';
import { panel, row, tabBar } from './extras';
import { itemIcon, weaponIcon } from './icons';

export interface ForgeHooks {
  /** chi impugna l'arma nella squadra (nome), se qualcuno */
  holder(id: string): string | null;
  upgrade(id: string): string | null;
  element(id: string, el: Elem): string | null;
  socket(id: string, slot: number, gem: string | null): string | null;
  onClose(): void;
}

type Tab = 'potenzia' | 'elemento' | 'gemme' | 'materiali';
const TABS: [Tab, string][] = [
  ['potenzia', 'Potenzia'],
  ['elemento', 'Elemento'],
  ['gemme', 'Gemme'],
  ['materiali', 'Materiali'],
];

const pct = (v: number | undefined) => `+${Math.round((v ?? 0) * 100)}%`;

/** Le righe da confrontare: nome, valore prima, valore dopo. */
function statRows(a: ArmaDef, b: ArmaDef): [string, string, string][] {
  const rows: [string, string, string][] = [
    ['Attacco', pct(a.atk), pct(b.atk)],
    ['Vita', pct(a.hp), pct(b.hp)],
    ['Velocità', pct(a.rate), pct(b.rate)],
    ['Critico', pct(a.crit), pct(b.crit)],
    ['Furto di vita', `${Math.round((a.lifesteal ?? 0) * 100)}%`, `${Math.round((b.lifesteal ?? 0) * 100)}%`],
  ];
  const el = (x: ArmaDef) => (x.forge?.el ? ELEM_INFO[x.forge.el].name : '—');
  rows.push(['Elemento', el(a), el(b)]);
  rows.push(['Incastri', String(socketsAt(a.forge?.lv ?? 0)), String(socketsAt(b.forge?.lv ?? 0))]);
  // le righe ferme a zero non servono (restano attacco, elemento e incastri)
  return rows.filter(([k, x, y], i) => i === 0 || k === 'Elemento' || k === 'Incastri' || x !== y || (x !== '+0%' && x !== '0%'));
}

function compareTable(a: ArmaDef, b: ArmaDef) {
  return h(
    'div',
    { class: 'forge-stats' },
    statRows(a, b).map(([k, x, y]) =>
      h('div', { class: `forge-stat${x !== y ? ' up' : ''}` }, h('span', null, k), h('b', null, x), x !== y ? h('i', null, '→') : null, x !== y ? h('b', { class: 'new' }, y) : null),
    ),
  );
}

export function forgeDialog(parent: HTMLElement, p: Profile, hooks: ForgeHooks) {
  let tab: Tab = 'potenzia';
  let sel: string | null = null;
  let matSel: string = MATS[0].id;
  let slot = 0;
  let preview: ForgePreview | null = null;
  const P = panel(parent, 'Forgia di Gualtiero', 'forge-panel', () => {
    preview?.dispose();
    preview = null;
    hooks.onClose();
  });
  const weapons = () =>
    p.armi
      .map((id) => armaOf(p, id))
      .filter((a): a is ArmaDef => !!a)
      .sort((a, b) => Number(!!hooks.holder(b.id)) - Number(!!hooks.holder(a.id)) || (b.forge?.lv ?? 0) - (a.forge?.lv ?? 0));
  const busy = () => !!preview?.busy();
  const lookOf = (a: ArmaDef | undefined) => (a ? { look: a.look, sagoma: a.sagoma, glow: a.glow, trim: a.trim, forge: a.forge } : null);
  let shown = '';
  const showOnAnvil = (a: ArmaDef | undefined) => {
    const k = a ? (a.key ?? a.id) : '';
    if (k === shown || busy()) return;
    shown = k;
    preview?.show(lookOf(a));
  };
  const costChips = (coins: number, mats: Record<string, number>) =>
    h(
      'div',
      { class: 'cook-ings forge-cost' },
      Object.entries(mats).map(([id, n]) => {
        const have = matCount(p, id);
        return h('span', { class: `cook-ing${have >= n ? ' ok' : ''}`, title: MAT_BY_ID[id].from }, h('img', { src: itemIcon(id), alt: '' }), `${MAT_BY_ID[id].name} ${Math.min(have, 999)}/${n}`);
      }),
      h('span', { class: `cook-ing${p.coins >= coins ? ' ok' : ''}` }, coinIcon(), `${fmt(coins)}`),
    );
  const act = (label: string, why: string | null, run: () => void) =>
    h('div', { class: 'inv-actions' }, h('button', { class: 'btn primary', type: 'button', disabled: !!why || busy(), onclick: () => !busy() && run() }, why ?? label));

  const render = () => {
    P.sub.textContent = '';
    P.sub.append(coinIcon(), fmt(p.coins), h('span', { class: 'forge-sub' }, tab === 'materiali' ? ' · cosa hai e dove trovarlo' : ' · scegli un’arma a sinistra'));
    tabBar(P.tabs, TABS, tab, (k) => {
      if (busy()) return;
      tab = k as Tab;
      slot = 0;
      render();
    });
    P.left.textContent = '';
    P.right.textContent = '';
    if (tab === 'materiali') return renderMats();
    const list = weapons();
    if (!list.length) {
      P.left.append(h('p', { class: 'journal-empty' }, 'Non hai ancora armi da forgiare: si trovano nei forzieri dorati, dai boss e sugli altari. Alcune le vende Gualtiero.'));
      P.right.append(h('p', { class: 'x-hint' }, 'Gualtiero ti aspetta: portagli un’arma e i materiali giusti.'));
      return;
    }
    if (!sel || !list.some((a) => a.id === sel)) sel = list[0].id;
    list.forEach((a, i) => {
      const f = a.forge;
      const who = hooks.holder(a.id);
      const tag = h('span', { class: 'forge-tag' }, f?.lv ? `+${f.lv}` : '', f?.el ? h('img', { src: itemIcon(ELEM_INFO[f.el].essence), alt: ELEM_INFO[f.el].name, class: 'inline-ic' }) : null);
      P.left.append(
        row({
          icon: weaponIcon(a.cls, a.glow ?? '#d8e2ff', a.trim ?? '#8a6a3a'),
          name: a.name,
          sub: who ? `In mano a ${who}` : f?.lv === MAX_FORGE ? 'Al massimo' : `Grado +${f?.lv ?? 0}`,
          tag,
          color: RARITY_COLOR[a.rarity],
          on: a.id === sel,
          onclick: () => {
            if (busy()) return;
            play('tap');
            sel = a.id;
            slot = 0;
            render();
          },
          delay: i * 12,
        }),
      );
    });
    const cur = armaOf(p, sel)!;
    const base = ARMA_BY_ID[sel];
    const f = forgeOf(p, sel);
    // l'incudine (fissa in alto a sinistra del dettaglio) e il nome
    preview ??= forgePreview();
    const top = h('div', { class: 'forge-top' });
    if (preview) top.append(preview.canvas);
    top.append(h('div', { class: 'forge-name' }, h('b', { style: `color:${RARITY_COLOR[cur.rarity]}` }, cur.name), h('small', null, `Grado +${f.lv} di ${MAX_FORGE}${f.el ? ` · ${ELEM_INFO[f.el].name}` : ''}`), h('div', { class: 'forge-pips' }, Array.from({ length: MAX_FORGE }, (_, i) => h('i', { class: i < f.lv ? 'on' : '' })))));
    P.right.append(top);
    showOnAnvil(cur);
    if (tab === 'potenzia') renderUpgrade(cur, base, f);
    else if (tab === 'elemento') renderElement(cur, base, f);
    else renderGems(cur, base, f);
  };

  const renderUpgrade = (cur: ArmaDef, base: ArmaDef, f: Forged) => {
    if (f.lv >= MAX_FORGE) {
      P.right.append(compareTable(cur, cur), h('p', { class: 'x-lore' }, 'Gualtiero la guarda in silenzio. «Non c’è altro da insegnarle. Ora è leggenda.»'));
      return;
    }
    const nf: Forged = { ...f, lv: f.lv + 1, gems: [...f.gems] };
    while (nf.gems.length < socketsAt(nf.lv)) nf.gems.push('');
    const next = forgedArma(base, nf);
    const c = upgradeCost(base, f.lv + 1);
    const why = upgradeBlocked(p, base.id);
    P.right.append(
      compareTable(cur, next),
      costChips(c.coins, c.mats),
      act(`Forgia +${f.lv + 1}`, why, () => {
        const err = hooks.upgrade(base.id);
        if (err) return P.note(err);
        const after = armaOf(p, base.id)!;
        const hits = 2 + Math.min(3, after.forge?.lv ?? 1);
        let n = 0;
        preview?.strike(hits, after.forge?.el ? ELEM_INFO[after.forge.el].color : (after.glow ?? '#ffd166'), lookOf(after), () => {
          shown = after.key ?? after.id;
          playForge('forgiata');
          P.note(`${after.name} +${after.forge?.lv}: il metallo canta!`, true);
          render();
        });
        // il suono di ogni colpo arriva quando il martello tocca il ferro (dopo l'anticipazione)
        const tick = () => {
          playForge('martello');
          if (++n < hits) setTimeout(tick, 870);
        };
        setTimeout(tick, 520);
        render();
      }),
    );
  };

  const renderElement = (cur: ArmaDef, base: ArmaDef, f: Forged) => {
    const grid = h('div', { class: 'forge-elems' });
    for (const el of ELEMS) {
      const info = ELEM_INFO[el];
      const have = matCount(p, info.essence);
      grid.append(
        h(
          'button',
          {
            class: `forge-elem${f.el === el ? ' cur' : ''}${slot === ELEMS.indexOf(el) ? ' on' : ''}`,
            type: 'button',
            style: `--ec:${info.color}`,
            onclick: () => {
              if (busy()) return;
              play('tap');
              slot = ELEMS.indexOf(el);
              render();
            },
          },
          h('img', { src: itemIcon(info.essence), alt: '' }),
          h('b', null, info.name),
          h('small', null, f.el === el ? 'già suo' : `${Math.min(have, 99)}/${ELEM_COST.essence}`),
        ),
      );
    }
    const el = ELEMS[Math.min(slot, ELEMS.length - 1)];
    const info = ELEM_INFO[el];
    const next = forgedArma(base, { ...f, el, gems: [...f.gems] });
    const c = elementCost(el);
    P.right.append(grid, h('p', { class: 'x-hint' }, info.desc), compareTable(cur, next), costChips(c.coins, c.mats));
    const why = elementBlocked(p, base.id, el);
    P.right.append(
      act(f.el && f.el !== el ? `Cambia in ${info.name}` : `Infondi ${info.name}`, why, () => {
        const err = hooks.element(base.id, el);
        if (err) return P.note(err);
        const after = armaOf(p, base.id)!;
        playForge('elemento');
        setTimeout(() => playForge('martello'), 1450);
        preview?.infuse(info.color, lookOf(after), () => {
          shown = after.key ?? after.id;
          P.note(`${after.name}: ora porta il ${info.name.toLowerCase()}!`, true);
          render();
        });
        render();
      }),
    );
  };

  const renderGems = (cur: ArmaDef, base: ArmaDef, f: Forged) => {
    const n = socketsAt(f.lv);
    if (!n) {
      P.right.append(h('p', { class: 'x-hint' }, 'Le gemme si incastonano nelle armi forgiate: il primo incastro si apre a +2, il secondo a +4.'), compareTable(cur, cur));
      return;
    }
    slot = Math.min(slot, n - 1);
    const slots = h('div', { class: 'forge-sockets' });
    for (let i = 0; i < n; i++) {
      const g = f.gems[i];
      slots.append(
        h(
          'button',
          { class: `forge-socket${slot === i ? ' on' : ''}`, type: 'button', onclick: () => (busy() ? 0 : (play('tap'), (slot = i), render())) },
          g ? h('img', { src: itemIcon(g), alt: '' }) : h('span', { class: 'forge-empty' }),
          h('small', null, g ? GEM_FX[g].label : `Incastro ${i + 1}: vuoto`),
        ),
      );
    }
    const gems = h('div', { class: 'forge-gems' });
    const put = (gem: string | null) => {
      const err = hooks.socket(base.id, slot, gem);
      if (err) return P.note(err);
      const after = armaOf(p, base.id)!;
      playForge('gemma');
      preview?.gem(gem ? MAT_BY_ID[gem].color : '#ffffff', lookOf(after), () => render());
      shown = after.key ?? after.id;
      P.note(gem ? `${MAT_BY_ID[gem].name} incastonato` : 'Gemma tolta: è tornata nella sacca', true);
      render();
    };
    for (const id of GEM_IDS) {
      const have = matCount(p, id);
      gems.append(
        h(
          'button',
          { class: `forge-gem${have ? '' : ' dim'}`, type: 'button', disabled: !have || busy(), title: GEM_FX[id].label, onclick: () => put(id) },
          h('img', { src: itemIcon(id), alt: '' }),
          h('small', null, `${GEM_FX[id].label.replace(/ \+?\d+%$/, '')} ×${Math.min(have, 99)}`),
        ),
      );
    }
    P.right.append(slots, h('p', { class: 'x-hint' }, 'Tocca una gemma per incastonarla qui; quella di prima torna nella sacca.'), gems);
    if (f.gems[slot]) P.right.append(act('Togli la gemma', null, () => put(null)));
  };

  const renderMats = () => {
    preview?.dispose();
    preview = null;
    shown = '';
    MATS.forEach((m, i) => {
      const n = matCount(p, m.id);
      P.left.append(
        row({
          icon: itemIcon(m.id),
          name: m.name,
          sub: MAT_KIND_LABEL[m.kind],
          tag: `×${n}`,
          color: m.color,
          on: m.id === matSel,
          dim: !n,
          onclick: () => (play('tap'), (matSel = m.id), render()),
          delay: i * 10,
        }),
      );
    });
    const m = MAT_BY_ID[matSel];
    const uses: string[] = [];
    for (let lv = 1; lv <= MAX_FORGE; lv++) if (upgradeCost(ARMA_BY_ID['spada-pietranera'], lv).mats[m.id]) uses.push(`+${lv}`);
    const elem = ELEMS.find((e) => ELEM_INFO[e].essence === m.id);
    const use = m.kind === 'gemma' ? `Si incastona: ${GEM_FX[m.id].label}` : elem ? `Dà all’arma il ${ELEM_INFO[elem].name}` : uses.length ? `Serve per forgiare ${uses.join(', ')}` : '';
    P.right.append(
      h('div', { class: 'x-big', style: `--rc:${m.color}` }, h('img', { src: itemIcon(m.id), alt: '' }), h('div', null, h('b', null, m.name), h('small', null, `${MAT_KIND_LABEL[m.kind]} · ne hai ${matCount(p, m.id)}`))),
      h('p', { class: 'inv-desc' }, m.desc),
      h('p', { class: 'x-hint' }, `Dove: ${m.from}`),
    );
    if (use) P.right.append(h('p', { class: 'forge-use' }, use));
  };
  render();
  return P;
}
