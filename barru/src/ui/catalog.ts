// Galleria dei Ritratti: il catalogo di tutte le skin di tutti gli eroi, posseduti o no.
// L'intestazione e i filtri restano fermi, scorre solo la griglia dei ritratti.
import { CATEGORIES, CATEGORY_BY_ID, type Category, HEROES, RARITIES, RARITY_COLOR, RARITY_LABEL, categoryOf, type HeroDef, type Rarity } from '../game/heroes';
import { SKIN_PRICE } from '../game/shops';
import type { Profile } from '../game/save';
import { portrait } from '../render/portraits';
import { play } from '../audio';
import { h } from './dom';
import { isNewSkin, seenSkins } from '../game/skins';

type Filter = 'tutti' | 'miei' | Rarity | Category;

/** come si ottiene una skin, in poche parole */
function howToGet(p: Profile, def: HeroDef, skinId: string): string {
  const own = p.heroes[def.id];
  const sk = def.skins.find((s) => s.id === skinId)!;
  if (own?.skins.includes(skinId)) return own.skin === skinId ? 'Indossata' : 'Posseduta';
  if (!own) return skinId === 'base' ? `Trova ${def.name} nelle buste` : `Prima trova ${def.name} nelle buste`;
  return `Dal Sarto: ${SKIN_PRICE[sk.rarity]} monete, o nelle buste`;
}

export function catalogDialog(root: HTMLElement, p: Profile, opts: { onClose: () => void; wear?: (heroId: string, skinId: string) => void }) {
  let filter: Filter = 'tutti';
  const chosen = new Map<string, string>();
  const grid = h('div', { class: 'cat-grid' });
  const count = h('span', { class: 'cat-count' });

  /**
   * Uno scaffale per eroe: a sinistra il suo nome e il ritratto grande, a destra TUTTE le sue skin
   * in fila, ognuna col suo nome. Così si vede subito di chi è ogni skin e quali hai già.
   */
  const card = (def: HeroDef, i: number) => {
    const own = p.heroes[def.id];
    const skinId = chosen.get(def.id) ?? own?.skin ?? 'base';
    const sk = def.skins.find((s) => s.id === skinId) ?? def.skins[0];
    const cat = CATEGORY_BY_ID[categoryOf(def)];
    const owned = !!own?.skins.includes(sk.id);
    const nHave = def.skins.filter((s) => own?.skins.includes(s.id)).length;
    const el: HTMLElement = h(
      'article',
      { class: `cat-card${own ? ' owned' : ''}`, style: `--rc:${RARITY_COLOR[def.rarity]};--sc:${RARITY_COLOR[sk.rarity]};--i:${i}` },
      h(
        'div',
        { class: 'cat-hero' },
        h('div', { class: 'cat-frame' }, h('img', { class: `cat-face${owned ? '' : ' locked'}`, src: portrait(def.id, sk.id), alt: `${def.name}, ${sk.name}` }), h('span', { class: 'cat-cat', title: cat.name, style: `color:${cat.color}` }, cat.icon)),
        h('b', { class: 'cat-name' }, def.name),
        h('small', { class: 'cat-have' }, own ? `${nHave}/${def.skins.length} skin` : 'Eroe da trovare'),
      ),
      h(
        'div',
        { class: 'cat-side' },
        h(
          'div',
          { class: 'cat-thumbs', role: 'list', 'aria-label': `Skin di ${def.name}` },
          ...def.skins.map((s) => {
            const have = !!own?.skins.includes(s.id);
            const worn = own?.skin === s.id;
            return h(
              'button',
              {
                class: `cat-thumb${s.id === sk.id ? ' on' : ''}${have ? ' have' : ' locked'}`,
                type: 'button',
                role: 'listitem',
                style: `--dr:${RARITY_COLOR[s.rarity]}`,
                title: `${def.name}: ${s.name}`,
                onclick: () => {
                  play('tap');
                  chosen.set(def.id, s.id);
                  // una skin tua si indossa subito
                  if (have && opts.wear && !worn) {
                    opts.wear(def.id, s.id);
                    play('equip');
                  }
                  const fresh = card(def, 0);
                  fresh.classList.add('flip');
                  el.replaceWith(fresh);
                },
              },
              h('img', { src: portrait(def.id, s.id), alt: '' }),
              h('small', null, s.name),
              worn ? h('em', { class: 'cat-tag worn' }, 'Indossata') : isNewSkin(p, def.id, s.id) ? h('em', { class: 'cat-tag new' }, 'Nuova!') : null,
            );
          }),
        ),
        h(
          'div',
          { class: 'cat-info' },
          h('span', { class: 'cat-skin', style: `color:${RARITY_COLOR[sk.rarity]}` }, `${sk.name} · ${RARITY_LABEL[sk.rarity]}`),
          h('small', { class: `cat-how${owned ? ' ok' : ''}` }, owned && opts.wear ? (own?.skin === sk.id ? 'Indossata' : 'Tocca per indossarla') : howToGet(p, def, sk.id)),
        ),
      ),
    );
    return el;
  };

  const d2new = (d: HeroDef) => d.skins.some((s) => isNewSkin(p, d.id, s.id));
  const paint = () => {
    grid.textContent = '';
    const list = HEROES.filter((d) => (filter === 'tutti' ? true : filter === 'miei' ? !!p.heroes[d.id] : filter in CATEGORY_BY_ID ? categoryOf(d) === filter : d.rarity === filter)).sort(
      (a, b) => Number(d2new(b)) - Number(d2new(a)) || Number(!!p.heroes[b.id]) - Number(!!p.heroes[a.id]),
    );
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
    ...(['tutti', 'miei', ...RARITIES, ...CATEGORIES.map((c) => c.id)] as Filter[]).map((f) =>
      h(
        'button',
        {
          class: `opt-chip${f === filter ? ' on' : ''}`,
          type: 'button',
          style: f in RARITY_COLOR ? `--chip:${RARITY_COLOR[f as Rarity]}` : f in CATEGORY_BY_ID ? `--chip:${CATEGORY_BY_ID[f as Category].color}` : '',
          onclick: (ev: Event) => {
            filter = f;
            for (const b of chips.children) b.classList.toggle('on', b === ev.currentTarget);
            play('tap');
            paint();
          },
        },
        f === 'tutti' ? 'Tutti' : f === 'miei' ? 'I miei' : f in CATEGORY_BY_ID ? `${CATEGORY_BY_ID[f as Category].icon} ${CATEGORY_BY_ID[f as Category].name}` : RARITY_LABEL[f as Rarity],
      ),
    ),
  );

  const close = () => {
    window.removeEventListener('keydown', onKey, true);
    box.remove();
    // le skin nuove sono state viste nel catalogo
    for (const id of Object.keys(p.heroes)) seenSkins(p, id);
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
