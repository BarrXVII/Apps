// Finestra della stalla: a sinistra la bestia scelta che gira su sé stessa, coi suoi pregi; a destra
// le quattro poste. La cornice resta ferma, non scorre niente.
import './stalla.css';
import type { Profile } from '../game/save';
import { MOUNTS, MOUNT_BY_ID, bossWins, mountInUse, mountLock, type MountId } from '../game/cavalcature';
import { mountPreview, mountPortrait } from '../render/sellavista';
import { coinIcon, fmt, h } from './dom';
import { pxIcon } from './pxicons';
import { play } from '../audio';

export interface StallaHooks {
  take(id: MountId): string | null;
  choose(id: MountId): void;
  onClose(): void;
}

/** barre a tacche: 1-5 */
const PREGI: Record<MountId, [vel: number, agile: number, salda: number]> = { destriero: [3, 3, 3], lupo: [4, 5, 2], cinghiale: [2, 2, 5], cervo: [5, 4, 2] };

export function stallaDialog(parent: HTMLElement, p: Profile, hooks: StallaHooks) {
  let sel: MountId = mountInUse(p) ?? 'destriero';
  let msg = '';
  const view = mountPreview();
  const close = () => {
    view?.dispose();
    box.remove();
    window.removeEventListener('keydown', onKey, true);
    hooks.onClose();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    close();
  };
  window.addEventListener('keydown', onKey, true);
  const coins = h('span', { class: 'st-coins' });
  const stage = h('div', { class: 'st-stage' }, view?.canvas ?? null);
  const info = h('div', { class: 'st-info' });
  const list = h('div', { class: 'st-list' });
  const act = h('div', { class: 'st-act' });
  const dlg = h(
    'div',
    { class: 'modal stalla-modal', role: 'dialog', 'aria-label': 'La stalla' },
    h('header', { class: 'st-head' }, h('h2', null, 'La stalla di Ulderico'), coins, h('button', { class: 'icon-btn st-close', type: 'button', 'aria-label': 'Chiudi', onclick: close }, '×')),
    h('div', { class: 'st-body' }, h('div', { class: 'st-left' }, stage, act), h('div', { class: 'st-right' }, list, info)),
  );
  const box = h('div', { class: 'modal-back stalla-back' }, dlg);
  const tacche = (label: string, n: number) => h('div', { class: 'st-bar', 'aria-label': `${label}: ${n} su 5` }, h('small', null, label), h('span', { class: 'st-pips' }, [1, 2, 3, 4, 5].map((i) => h('i', { class: i <= n ? 'on' : '' }))));

  const render = () => {
    const usa = mountInUse(p);
    const m = MOUNT_BY_ID[sel];
    const mia = !!p.stalla?.mie.includes(sel);
    const lock = mia ? null : mountLock(p, sel);
    dlg.style.setProperty('--mc', m.color);
    coins.textContent = '';
    coins.append(coinIcon(), h('b', null, fmt(p.coins)));
    list.textContent = '';
    for (const q of MOUNTS) {
      const sua = !!p.stalla?.mie.includes(q.id);
      const tag = q.id === usa ? 'Con te' : sua ? 'In stalla' : q.boss ? `${Math.min(q.boss, bossWins(p))}/${q.boss} boss` : fmt(q.price);
      list.append(
        h(
          'button',
          { class: `st-card${q.id === sel ? ' on' : ''}${sua ? ' mia' : ''}`, type: 'button', style: { '--c': q.color }, 'aria-pressed': String(q.id === sel), onclick: () => ((sel = q.id), (msg = ''), play('tap'), view?.show(q.id), render()) },
          h('img', { src: mountPortrait(q.id), alt: '' }),
          h('b', null, q.name),
          h('small', null, !sua && !q.boss ? coinIcon() : null, tag),
        ),
      );
    }
    const [a, b, c] = PREGI[sel];
    info.textContent = '';
    info.append(h('h3', null, m.nick, h('small', null, ` · ${m.name}`)), h('p', null, m.desc), h('p', { class: 'st-dote' }, m.dote), h('div', { class: 'st-bars' }, tacche('Velocità', a), tacche('Agilità', b), tacche('Tenuta', c)));
    act.textContent = '';
    if (mia)
      act.append(
        sel === usa
          ? h('button', { class: 'btn st-go', type: 'button', disabled: true }, 'Risponde al tuo fischio')
          : h('button', { class: 'btn primary st-go', type: 'button', onclick: () => (hooks.choose(sel), view?.cheer(), render()) }, 'Scegli'),
      );
    else {
      const b2 = h(
        'button',
        {
          class: 'btn primary st-go',
          type: 'button',
          disabled: !!lock,
          onclick: () => {
            const why = hooks.take(sel);
            msg = why ?? `${m.nick} viene con te! Fischia quando sei all’aperto.`;
            if (!why) view?.cheer();
            render();
          },
        },
        m.boss ? 'Accogli' : h('span', { class: 'st-price' }, 'Compra ', coinIcon(), ` ${fmt(m.price)}`),
      );
      act.append(b2);
    }
    act.append(h('p', { class: `st-msg${lock && !msg ? ' lock' : ''}` }, msg || (lock ? [pxIcon('lucchetto'), ` ${lock}`] : mia ? 'Il tasto «Sella» la chiama, ovunque all’aperto.' : 'Pronta a partire con te.')));
  };
  view?.show(sel);
  render();
  parent.append(box);
}
