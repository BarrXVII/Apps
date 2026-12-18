// Apertura di una busta: la busta trema, si strappa, le carte coperte brillano del colore della rarità e si girano al tocco.
import { PACKS, type PackCard, type PackId } from '../game/packs';
import { RARITY_COLOR, heroById, COPIES_FOR_LEVEL, MAX_LEVEL } from '../game/heroes';
import type { Profile } from '../game/save';
import { heroCard, skinCard } from './cards';
import { h } from './dom';
import { play } from '../audio';

export function openingOverlay(root: HTMLElement, packId: PackId, cards: PackCard[], profile: Profile, onDone: () => void) {
  const pk = PACKS[packId];
  const overlay = h('div', { class: 'opening', style: { '--pc': pk.color, '--pa': pk.accent } });
  const stage = h('div', { class: 'opening-stage' });
  const footer = h('div', { class: 'opening-footer' });
  overlay.append(h('div', { class: 'opening-rays' }), stage, footer);
  root.append(overlay);

  // 1. La busta chiusa
  const pack = h(
    'button',
    { class: `big-pack pack-${packId}`, type: 'button', 'aria-label': `Apri ${pk.name}` },
    h('span', { class: 'pack-crimp top' }),
    h('span', { class: 'pack-emblem' }, h('span', null, '✦')),
    h('span', { class: 'pack-label' }, pk.name),
    h('span', { class: 'pack-crimp bottom' }),
  );
  stage.append(pack, h('p', { class: 'opening-tip' }, 'Tocca per aprire'));
  let opened = false;
  pack.addEventListener('click', () => {
    if (opened) return;
    opened = true;
    play('busta');
    pack.classList.add('tearing');
    setTimeout(() => dealCards(), 650);
  });

  // 2. Le carte coperte
  function dealCards() {
    stage.textContent = '';
    stage.classList.add('dealt');
    const row = h('div', { class: `deal-row n${cards.length}` });
    stage.append(row);
    let revealed = 0;
    const slots = cards.map((c, i) => {
      const color = RARITY_COLOR[c.rarity];
      const slot = h('div', { class: `deal-slot r-${c.rarity}`, style: { '--rc': color, animationDelay: `${i * 90}ms` } });
      const back = h(
        'button',
        { class: 'card-back', type: 'button', 'aria-label': `Gira la carta ${i + 1}` },
        h('span', { class: 'back-pattern' }),
        h('span', { class: 'back-emblem' }, '✦'),
      );
      slot.append(back);
      const flip = () => {
        if (slot.classList.contains('flipped')) return;
        slot.classList.add('flipped');
        back.remove();
        const face = renderFace(c, profile);
        slot.append(face);
        revealed++;
        if (c.rarity === 'leggendaria') {
          play('leggendaria');
          overlay.classList.add('flash-legend');
          setTimeout(() => overlay.classList.remove('flash-legend'), 900);
        } else if (c.rarity === 'epica') play('epica');
        else if (c.rarity === 'rara') play('rara');
        else play('carta');
        if (revealed === cards.length) showContinue();
      };
      back.addEventListener('click', flip);
      row.append(slot);
      return flip;
    });
    const all = h(
      'button',
      {
        class: 'btn',
        type: 'button',
        onclick: () => {
          all.remove();
          slots.forEach((f, i) => setTimeout(f, i * 220));
        },
      },
      'Rivela tutte',
    );
    footer.append(all);
  }

  function showContinue() {
    footer.textContent = '';
    footer.append(
      h(
        'button',
        {
          class: 'btn primary big',
          type: 'button',
          onclick: () => {
            play('tap');
            overlay.classList.add('leaving');
            setTimeout(() => {
              overlay.remove();
              onDone();
            }, 220);
          },
        },
        'Continua',
      ),
    );
  }
}

function renderFace(c: PackCard, profile: Profile): HTMLElement {
  if (c.kind === 'skin') {
    const el = skinCard(c.heroId, c.skinId, c.rarity);
    el.append(h('span', { class: 'card-badge new' }, 'Nuova skin!'));
    return wrap(el, `Skin per ${heroById(c.heroId).name}`);
  }
  if (c.kind === 'monete') return wrap(h('div', { class: 'card r-comune' }, `+${c.amount} monete`), '');
  const owned = profile.heroes[c.heroId];
  let badge = '';
  let note = '';
  if (c.isNew) {
    badge = 'Nuovo!';
    note = 'Nuovo eroe nella collezione';
  } else if (c.coins) {
    badge = `+${c.coins} monete`;
    note = `Già al livello ${MAX_LEVEL}`;
  } else if (c.levelUp) {
    badge = `Livello ${c.level}!`;
    note = 'Vita e attacco +10%';
  } else {
    badge = '+1 carta';
    note = owned && owned.level < MAX_LEVEL ? `${owned.copies}/${COPIES_FOR_LEVEL[owned.level]} per il livello ${owned.level + 1}` : '';
  }
  const progress = owned ? (owned.level >= MAX_LEVEL ? 1 : owned.copies / COPIES_FOR_LEVEL[owned.level]) : 0;
  const el = heroCard(c.heroId, { skin: 'base', level: c.level, progress, badge });
  el.querySelector('.card-badge')?.classList.add(c.isNew ? 'new' : c.levelUp ? 'up' : 'dup');
  if (c.levelUp) el.classList.add('level-up');
  el.tabIndex = -1;
  return wrap(el, note);
}

function wrap(card: HTMLElement, note: string) {
  return h('div', { class: 'face' }, card, note ? h('p', { class: 'face-note' }, note) : null);
}
