// Finestra del compagno animale: carezze, bocconcini, nome, collare o bandana e chi ti segue.
// La cornice resta ferma; scorre solo l'elenco dei compagni.
import './pets.css';
import type { Profile } from '../game/save';
import { BOND_PER_LVL, PET_ACCS, PET_ACC_BY_ID, PET_BY_ID, PET_MAX_LVL, PET_NAME_MAX, petLevel } from '../game/pets';
import { h } from './dom';
import { petIconUrl } from './peticons';
import { pxIcon } from './pxicons';
import type { OwnedPet } from '../game/pets';
import { play } from '../audio';

export interface PetHooks {
  profile: Profile;
  /** carezza al compagno nel mondo (chiude la finestra per vederla) */
  pat(): void;
  feed(): string | null;
  rename(name: string): void;
  wear(acc: string | null): void;
  choose(index: number | null): void;
  toast(text: string): void;
  onClose(): void;
}

/** icona pixel del compagno (niente emoji), con la stellina se è evoluto */
function icon(o: OwnedPet, small = false) {
  const im = h('i', { class: 'pet-pix', 'aria-hidden': 'true', style: { backgroundImage: `url("${petIconUrl(o.sp, !!o.evo)}")` } });
  return h('span', { class: `pet-icon${small ? ' small' : ''}${o.evo ? ' evo' : ''}`, style: { '--c': PET_BY_ID[o.sp].color } }, im);
}

export function petDialog(parent: HTMLElement, hooks: PetHooks) {
  const p = hooks.profile;
  const close = () => {
    box.remove();
    window.removeEventListener('keydown', onKey, true);
    hooks.onClose();
  };
  const onKey = (e: KeyboardEvent) => {
    // mentre si scrive il nome, i tasti vanno alla casella
    if ((e.target as HTMLElement)?.tagName === 'INPUT' && e.key !== 'Escape') return;
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };
  window.addEventListener('keydown', onKey, true);
  const head = h('header', { class: 'pet-head' });
  const main = h('div', { class: 'pet-main' });
  const list = h('div', { class: 'pet-list' });
  const dlg = h('div', { class: 'modal pet-modal', role: 'dialog', 'aria-label': 'Il tuo compagno' }, head, h('div', { class: 'pet-body' }, main, h('div', { class: 'pet-side' }, h('small', { class: 'pet-sub' }, 'I tuoi compagni'), list)));
  const box = h('div', { class: 'modal-back pet-back' }, dlg);
  let renaming = false;

  const render = () => {
    const pets = p.pets ?? [];
    const o = pets[p.activePet ?? -1];
    head.textContent = '';
    head.append(h('h2', null, o ? o.name : 'Nessun compagno'), h('button', { class: 'icon-btn pet-close', type: 'button', 'aria-label': 'Chiudi', onclick: close }, '×'));
    main.textContent = '';
    if (o) {
      const d = PET_BY_ID[o.sp];
      const lv = petLevel(o.bond);
      const into = lv >= PET_MAX_LVL ? 1 : (o.bond % BOND_PER_LVL) / BOND_PER_LVL;
      // evoluto: nome e dono nuovi; altrimenti il dono e cosa diventerà al livello massimo
      main.append(
        h(
          'div',
          { class: 'pet-card' },
          icon(o),
          h(
            'div',
            { class: 'pet-id' },
            h('b', null, o.evo ? d.evoName : d.name, h('small', null, o.evo ? ' · evoluto' : ` · livello ${lv}`)),
            h('span', { class: `pet-bond${o.evo ? ' evo' : ''}`, title: 'Legame' }, h('i', { style: { width: `${Math.round(into * 100)}%` } })),
            h('p', null, o.evo ? d.evoPerk : d.perk),
            o.evo ? null : h('p', { class: 'pet-next' }, lv >= PET_MAX_LVL ? `Pronto a evolvere in ${d.evoName}: portalo con te` : `Al livello ${PET_MAX_LVL} evolve in ${d.evoName}`),
          ),
        ),
      );
      if (renaming) {
        const inp = h('input', { class: 'pet-input', type: 'text', maxlength: String(PET_NAME_MAX), value: o.name, 'aria-label': 'Nome del compagno', autocomplete: 'off' }) as HTMLInputElement;
        const ok = () => {
          hooks.rename(inp.value);
          renaming = false;
          play('tap');
          render();
        };
        inp.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') ok();
        });
        main.append(h('div', { class: 'pet-rename' }, inp, h('button', { class: 'btn tiny primary', type: 'button', onclick: ok }, 'Salva')));
        requestAnimationFrame(() => inp.focus());
      } else
        main.append(
          h(
            'div',
            { class: 'pet-actions' },
            h('button', { class: 'btn tiny primary', type: 'button', onclick: () => (hooks.pat(), close()) }, '♥ Accarezza'),
            h(
              'button',
              {
                class: 'btn tiny',
                type: 'button',
                disabled: !(p.petFood ?? 0),
                onclick: () => {
                  const r = hooks.feed();
                  play('cibo');
                  hooks.toast(r ?? `${o.name} gradisce! Legame più forte`);
                  render();
                },
              },
              pxIcon('carne'),
              ` Bocconcino (${p.petFood ?? 0})`,
            ),
            h('button', { class: 'btn tiny', type: 'button', onclick: () => ((renaming = true), play('tap'), render()) }, pxIcon('penna'), ' Nome'),
          ),
        );
      const owned = PET_ACCS.filter((a) => (p.petAccs ?? []).includes(a.id));
      main.append(
        h(
          'div',
          { class: 'pet-accs' },
          h('small', { class: 'pet-sub' }, owned.length ? 'Al collo' : 'Collari e bandane li vende Ottavia'),
          owned.length
            ? h(
                'div',
                { class: 'pet-chips' },
                h('button', { class: `pet-chip${!o.acc ? ' on' : ''}`, type: 'button', onclick: () => (hooks.wear(null), play('tap'), render()) }, 'Niente'),
                owned.map((a) => h('button', { class: `pet-chip${o.acc === a.id ? ' on' : ''}`, type: 'button', style: { '--c': a.color }, onclick: () => (hooks.wear(a.id), play('equip'), render()) }, a.name)),
              )
            : null,
        ),
      );
    } else main.append(h('p', { class: 'pet-empty' }, 'Nessun animale ti segue. Sceglilo dall’elenco o compralo da Ottavia la Serraglista, vicino alla piazza.'));
    list.textContent = '';
    pets.forEach((x, i) => {
      const on = i === p.activePet;
      list.append(
        h(
          'button',
          { class: `pet-row${on ? ' on' : ''}`, type: 'button', onclick: () => (on ? null : (hooks.choose(i), play('tap'), render())) },
          icon(x, true),
          h('span', { class: 'pet-row-name' }, x.name, h('small', null, ` ${x.evo ? PET_BY_ID[x.sp].evoName : PET_BY_ID[x.sp].name}`)),
          h('small', { class: 'pet-row-tag' }, on ? 'con te' : x.acc ? PET_ACC_BY_ID[x.acc]?.name ?? '' : `liv. ${petLevel(x.bond)}`),
        ),
      );
    });
    if (pets.length && p.activePet !== undefined) list.append(h('button', { class: 'pet-row home', type: 'button', onclick: () => (hooks.choose(null), play('tap'), render()) }, h('span', { class: 'pet-row-name' }, 'Lascia tutti a casa')));
    if (!pets.length) list.append(h('p', { class: 'pet-empty' }, 'Ancora nessuno.'));
  };
  render();
  parent.append(box);
}
