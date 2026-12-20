// Galleria dei Ritratti: il catalogo di tutte le skin di tutti gli eroi, posseduti o no.
// L'intestazione e i filtri restano fermi, scorre solo la griglia dei ritratti.
import { CATEGORY_BY_ID, HEROES, RARITIES, RARITY_COLOR, RARITY_LABEL, categoryOf, type HeroDef, type Rarity } from '../game/heroes';
import { SKIN_PRICE } from '../game/shops';
import type { Profile } from '../game/save';
import { portrait } from '../render/portraits';
import { play } from '../audio';
import { h } from './dom';

type Filter = 'tutti' | 'miei' | Rarity;

/** come si ottiene una skin, in poche parole */
function howToGet(p: Profile, def: HeroDef, skinId: string): string {
  const own = p.heroes[def.id];
  const sk = def.skins.find((s) => s.id === skinId)!;
  if (own?.skins.includes(skinId)) return own.skin === skinId ? 'Indossata' : 'Posseduta';
  if (!own) return skinId === 'base' ? `Trova ${def.name} nelle buste` : `Prima trova ${def.name} nelle buste`;
  return `Dal Sarto: ${SKIN_PRICE[sk.rarity]} monete, o nelle buste`;
}

export function catalogDialog(root: HTMLElement, p: Profile, opts: { onClose: () => void }) {
  let filter: Filter = 'tutti';
  const chosen = new Map<string, string>();
  const grid = h('div', { class: 'cat-grid' });
  const count = h('span', { class: 'cat-count' });

  const card = (def: HeroDef, i: number) => {
    const own = p.heroes[def.id];
    const skinId = chosen.get(def.id) ?? own?.skin ?? 'base';
    const sk = def.skins.find((s) => s.id === skinId) ?? def.skins[0];
    const cat = CATEGORY_BY_ID[categoryOf(def)];
    const owned = !!own?.skins.includes(sk.id);
    const img = h('img', { class: `cat-face${owned ? '' : ' locked'}`, src: portrait(def.id, sk.id), alt: `${def.name}, ${sk.name}` });
    const el: HTMLElement = h(
      'article',
      { class: `cat-card${owned ? ' owned' : ''}`, style: `--rc:${RARITY_COLOR[def.rarity]};--sc:${RARITY_COLOR[sk.rarity]};--i:${i}` },
      h('div', { class: 'cat-frame' }, img, h('span', { class: 'cat-cat', title: cat.name, style: `color:${cat.color}` }, cat.icon)),
      h('b', { class: 'cat-name' }, def.name),
      h('span', { class: 'cat-skin', style: `color:${RARITY_COLOR[sk.rarity]}` }, `${sk.name} · ${RARITY_LABEL[sk.rarity]}`),
      h(
        'div',
        { class: 'cat-dots', role: 'tablist', 'aria-label': `Skin di ${def.name}` },
        ...def.skins.map((s) =>
          h('button', {
            class: `cat-dot${s.id === sk.id ? ' on' : ''}${own?.skins.includes(s.id) ? ' have' : ''}`,
            type: 'button',
            style: `--dc:${s.main};--dr:${RARITY_COLOR[s.rarity]}`,
            title: s.name,
            'aria-label': s.name,
            onclick: () => {
              chosen.set(def.id, s.id);
              play('tap');
              const fresh = card(def, 0);
              fresh.classList.add('flip');
              el.replaceWith(fresh);
            },
          }),
        ),
      ),
      h('small', { class: 'cat-how' }, howToGet(p, def, sk.id)),
    );
    return el;
  };

  const paint = () => {
    grid.textContent = '';
    const list = HEROES.filter((d) => (filter === 'tutti' ? true : filter === 'miei' ? !!p.heroes[d.id] : d.rarity === filter));
    let have = 0;
    let all = 0;
    for (const d of HEROES) for (const s of d.skins) {
      all++;
      if (p.heroes[d.id]?.skins.includes(s.id)) have++;
    }
    count.textContent = `${have} / ${all} skin`;
    list.forEach((d, i) => {
      const el = card(d, i);
      grid.append(el);
    });
    grid.scrollTop = 0;
  };

  const chips = h(
    'div',
    { class: 'opt-chips cat-filters' },
    ...(['tutti', 'miei', ...RARITIES] as Filter[]).map((f) =>
      h(
        'button',
        {
          class: `opt-chip${f === filter ? ' on' : ''}`,
          type: 'button',
          style: f in RARITY_COLOR ? `--chip:${RARITY_COLOR[f as Rarity]}` : '',
          onclick: (ev: Event) => {
            filter = f;
            for (const b of chips.children) b.classList.toggle('on', b === ev.currentTarget);
            play('tap');
            paint();
          },
        },
        f === 'tutti' ? 'Tutti' : f === 'miei' ? 'I miei' : RARITY_LABEL[f as Rarity],
      ),
    ),
  );

  const close = () => {
    window.removeEventListener('keydown', onKey, true);
    box.remove();
    opts.onClose();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal catalog', role: 'dialog', 'aria-label': 'Galleria dei Ritratti' },
      h('button', { class: 'icon-btn close', type: 'button', 'aria-label': 'Chiudi', onclick: close }, '×'),
      h('div', { class: 'cat-head' }, h('h2', null, 'Galleria dei Ritratti'), count),
      chips,
      grid,
    ),
  );
  window.addEventListener('keydown', onKey, true);
  paint();
  root.append(box);
  return box;
}
