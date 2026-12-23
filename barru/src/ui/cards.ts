// La carta di un eroe: cornice per rarità, ritratto 3D, nome, ruolo e livello.
import { CATEGORY_BY_ID, categoryOf, heroById, skinOf, RARITY_LABEL, MAX_LEVEL, type Rarity } from '../game/heroes';
import { portrait } from '../render/portraits';
import { h, levelTag } from './dom';

export function heroCard(heroId: string, o: { skin?: string; owned?: boolean; level?: number; progress?: number | null; small?: boolean; badge?: string; selected?: boolean; onClick?: () => void } = {}) {
  const def = heroById(heroId);
  const owned = o.owned ?? true;
  const skin = skinOf(def, o.skin ?? 'base');
  const card = h(
    'button',
    {
      class: `card r-${def.rarity}${owned ? '' : ' locked'}${o.small ? ' small' : ''}${o.selected ? ' selected' : ''}`,
      type: 'button',
      'aria-label': owned ? `${def.name} ${def.title}, ${RARITY_LABEL[def.rarity]}` : `Eroe ${RARITY_LABEL[def.rarity]} da trovare`,
      onclick: o.onClick,
    },
    h('span', { class: 'card-shine' }),
    h('span', { class: 'card-rarity' }, RARITY_LABEL[def.rarity]),
    h('span', { class: 'card-art', style: skin.glow ? { '--glow': skin.glow } : undefined }, h('img', { src: portrait(heroId, skin.id), alt: '', draggable: 'false' })),
    h('span', { class: 'card-name' }, owned ? def.name : '???'),
    h('span', { class: 'card-title' }, owned ? def.title : def.role),
    owned && o.level ? levelTag(o.level, o.progress ?? null, MAX_LEVEL) : null,
    owned ? h('span', { class: 'card-role', style: { color: CATEGORY_BY_ID[categoryOf(def)].color } }, `${CATEGORY_BY_ID[categoryOf(def)].icon} ${CATEGORY_BY_ID[categoryOf(def)].name}`) : null,
    o.badge ? h('span', { class: 'card-badge' }, o.badge) : null,
  );
  return card;
}

export function skinCard(heroId: string, skinId: string, rarity: Rarity) {
  const def = heroById(heroId);
  const skin = skinOf(def, skinId);
  return h(
    'div',
    { class: `card r-${rarity} skin-card` },
    h('span', { class: 'card-shine' }),
    h('span', { class: 'card-rarity' }, `Skin ${RARITY_LABEL[rarity]}`),
    h('span', { class: 'card-art', style: skin.glow ? { '--glow': skin.glow } : undefined }, h('img', { src: portrait(heroId, skinId), alt: '', draggable: 'false' })),
    h('span', { class: 'card-name' }, skin.name),
    h('span', { class: 'card-title' }, `${def.name} ${def.title}`),
  );
}
