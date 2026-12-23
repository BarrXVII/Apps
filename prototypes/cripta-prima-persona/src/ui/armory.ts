import { QUEST_BY_ID } from '../game/quests';
// Finestre delle armi: "Nuova arma!" quando se ne trova una e l'Armeria per scegliere chi impugna cosa.
import { RARITY_COLOR, RARITY_LABEL, heroById } from '../game/heroes';
import type { Profile } from '../game/save';
import { ARMI, ARMA_BY_ID, CLASS_LABEL, weaponPerks, weaponScore, type ArmaDef } from '../game/weapons';
import { armaOf } from '../game/forge';
import { play } from '../audio';
import { h, testata } from './dom';
import { weaponPreview } from '../render/preview';
import { REGIONS } from '../game/overworld';
import { ENEMY_BY_ID } from '../game/enemies';
import { AVAMPOSTO_BY_ID } from '../game/avamposti';

/** Dove si trova un'arma ancora da scoprire: un indizio, non la soluzione. */
function whereHint(a: ArmaDef): string {
  const f = a.from;
  if (f.kind === 'forziere') return `Forziere dorato · ${REGIONS[f.region]?.name ?? 'da qualche parte'}`;
  if (f.kind === 'boss') return `La lascia ${ENEMY_BY_ID[f.boss]?.name ?? 'un boss'}`;
  if (f.kind === 'altare') return 'Un altare nascosto';
  if (f.kind === 'avamposto') return `Armaiolo · ${AVAMPOSTO_BY_ID[f.posto].name} · ${f.price} monete`;
  if (f.kind === 'segreto') return 'Un posto segreto del mondo';
  if (f.kind === 'missione') return `Ricompensa: ${QUEST_BY_ID[f.quest]?.title ?? 'una missione'}`;
  return `${f.paese ? 'Armeria di ' + REGIONS[f.paese].name : 'Ogni armeria'} · livello ${f.fame}`;
}

function perksList(a: ArmaDef) {
  return h('ul', { class: 'arma-perks' }, weaponPerks(a).map((t) => h('li', null, t)));
}

function weaponHead(a: ArmaDef) {
  return h(
    'div',
    { class: 'arma-head' },
    h('b', { style: `color:${RARITY_COLOR[a.rarity]}` }, a.forge?.lv ? `${a.name} +${a.forge.lv}` : a.name),
    h('span', null, `${RARITY_LABEL[a.rarity]} · ${CLASS_LABEL[a.cls]}`),
  );
}

/** Confronto con l'arma che l'eroe impugna ora: "meglio", "peggio" o niente. */
function compare(p: Profile, heroId: string, a: ArmaDef): string {
  const cur = p.heroes[heroId]?.arma;
  if (cur === a.id) return 'in mano';
  const d = weaponScore(armaOf(p, a.id) ?? a) - weaponScore(armaOf(p, cur));
  return d > 0.005 ? '▲ meglio' : d < -0.005 ? '▼ peggio' : '';
}

/**
 * "Nuova arma!": nome, rarità, bonus e un pulsante per ogni eroe della squadra che può impugnarla.
 * `onEquip(null)` la lascia nella bisaccia.
 */
export function weaponFoundDialog(parent: HTMLElement, p: Profile, a: ArmaDef, onEquip: (heroId: string | null) => void) {
  const view3d = weaponPreview(a, RARITY_COLOR[a.rarity]);
  const close = (id: string | null) => {
    window.removeEventListener('keydown', onKey, true);
    view3d?.dispose();
    box.remove();
    onEquip(id);
  };
  const fit = p.team.filter((id) => heroById(id).attack === a.cls);
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: `modal small arma-found r-${a.rarity}`, role: 'dialog', 'aria-label': `Nuova arma: ${a.name}` },
      h('p', { class: 'arma-kicker' }, 'Nuova arma!'),
      h(
        'div',
        { class: 'arma-found-top' },
        view3d ? h('div', { class: 'arma-stage' }, view3d.canvas) : null,
        h('div', { class: 'arma-found-info' }, weaponHead(a), h('p', { class: 'arma-lore' }, a.lore), perksList(a)),
      ),
      fit.length
        ? h(
            'div',
            { class: 'arma-equip' },
            fit.map((id, i) =>
              h(
                'button',
                { class: `btn${i === 0 ? ' primary' : ''}`, type: 'button', onclick: () => (play('tap'), close(id)) },
                `Dalla a ${heroById(id).name}`,
                h('small', null, compare(p, id, a)),
              ),
            ),
          )
        : h('p', { class: 'arma-note' }, `Nessuno in squadra usa armi da ${CLASS_LABEL[a.cls].toLowerCase()}: resta nell’Armeria.`),
      h('button', { class: 'btn ghost wide', type: 'button', onclick: () => (play('tap'), close(null)) }, 'Tienila nell’Armeria'),
    ),
  );
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close(null);
    }
  };
  window.addEventListener('keydown', onKey, true);
  parent.append(box);
  play('vittoria');
}

export interface ArmoryHooks {
  save(): void;
  /** eroe mostrato per primo */
  heroId?: string;
  /** un eroe ha cambiato arma */
  onChange?(): void;
  onClose?(): void;
}

/** Armeria: per ogni eroe della squadra, le armi trovate che può impugnare. */
export function armoryDialog(parent: HTMLElement, p: Profile, hooks: ArmoryHooks) {
  let hero = hooks.heroId && p.team.includes(hooks.heroId) ? hooks.heroId : p.team[0];
  const tabs = h('div', { class: 'arma-tabs', role: 'tablist' });
  const list = h('div', { class: 'grim-list' });
  const close = () => {
    window.removeEventListener('keydown', onKey, true);
    box.remove();
    hooks.onClose?.();
  };
  const render = () => {
    tabs.textContent = '';
    for (const id of p.team) {
      const def = heroById(id);
      const cur = p.heroes[id]?.arma;
      tabs.append(
        h(
          'button',
          { class: `btn tiny${id === hero ? ' primary' : ''}`, type: 'button', role: 'tab', 'aria-selected': id === hero ? 'true' : 'false', onclick: () => ((hero = id), play('tap'), render()) },
          def.name,
          h('small', null, cur ? ARMA_BY_ID[cur].name : 'arma di serie'),
        ),
      );
    }
    list.textContent = '';
    if (!hero) return;
    const def = heroById(hero);
    const o = p.heroes[hero];
    const mine = p.armi.map((id) => armaOf(p, id)).filter((a): a is ArmaDef => !!a && a.cls === def.attack);
    mine.sort((a, b) => weaponScore(b) - weaponScore(a));
    if (!mine.length) list.append(h('p', { class: 'arma-none' }, `${def.name} usa armi da ${CLASS_LABEL[def.attack].toLowerCase()} e non ne hai ancora trovate: qui sotto ci sono tutte, con un indizio su dove cercarle.`));
    for (const a of mine) {
      const on = o?.arma === a.id;
      const holder = p.team.find((id) => id !== hero && p.heroes[id]?.arma === a.id);
      list.append(
        h(
          'div',
          { class: `ability tech arma-card${on ? ' on' : ''}` },
          weaponHead(a),
          perksList(a),
          h(
            'button',
            {
              class: `btn tiny${on ? '' : ' primary'}`,
              type: 'button',
              onclick: () => {
                if (!o) return;
                if (on) delete o.arma;
                else {
                  // un'arma la impugna un eroe solo: chi l'aveva torna alla sua
                  for (const id of Object.keys(p.heroes)) if (p.heroes[id].arma === a.id) delete p.heroes[id].arma;
                  o.arma = a.id;
                }
                play(on ? 'tap' : 'forziere');
                hooks.save();
                render();
                hooks.onChange?.();
              },
            },
            on ? 'Riponi (torna all’arma di serie)' : holder ? `Prendila a ${heroById(holder).name}` : 'Impugna',
          ),
        ),
      );
    }
    // le armi della sua classe ancora da trovare: in ombra, con rarità e un indizio
    const missing = ARMI.filter((a) => a.cls === def.attack && !p.armi.includes(a.id));
    if (missing.length) {
      list.append(h('b', { class: 'arma-sec' }, `Da trovare (${missing.length})`));
      list.append(
        h(
          'div',
          { class: 'arma-locked-grid' },
          missing.map((a) =>
            h(
              'div',
              { class: `arma-locked r-${a.rarity}` },
              h('span', { class: 'arma-lk-ico' }, '?'),
              h('span', { class: 'arma-lk-txt' }, h('b', { style: `color:${RARITY_COLOR[a.rarity]}` }, RARITY_LABEL[a.rarity]), h('small', null, whereHint(a))),
            ),
          ),
        ),
      );
    }
  };
  const found = p.armi.length;
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal grimoire armory', role: 'dialog', 'aria-label': 'Armeria' },
      testata('Armeria', `${found} armi su ${ARMI.length}. Ogni eroe impugna quelle della sua classe`, close),
      tabs,
      list,
    ),
  );
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };
  window.addEventListener('keydown', onKey, true);
  render();
  parent.append(box);
}
