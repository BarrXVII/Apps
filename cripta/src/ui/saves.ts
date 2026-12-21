// Salvataggi manuali: tre slot in cui copiare tutta la partita, da ricaricare quando vuoi.
// L'autosalvataggio continua a funzionare come prima: gli slot sono copie a parte.
import { h } from './dom';
import { play } from '../audio';
import type { Profile } from '../game/save';
import { heroById } from '../game/heroes';

export const SLOTS = 3;
const key = (i: number) => `cripta-slot-${i + 1}`;

export interface SlotMeta {
  at: number;
  fame: number;
  coins: number;
  heroes: number;
  team: string[];
  place: string;
  quests: number;
}

export interface SlotData {
  meta: SlotMeta;
  profile: Profile;
}

export function readSlot(i: number, storage: Pick<Storage, 'getItem'> = localStorage): SlotData | null {
  try {
    const raw = storage.getItem(key(i));
    if (!raw) return null;
    const d = JSON.parse(raw) as SlotData;
    return d && d.profile && d.meta ? d : null;
  } catch {
    return null;
  }
}

export function writeSlot(i: number, p: Profile, place: string, storage: Pick<Storage, 'setItem'> = localStorage): boolean {
  const meta: SlotMeta = {
    at: Date.now(),
    fame: p.fame,
    coins: p.coins,
    heroes: Object.keys(p.heroes).length,
    team: [...p.team],
    place,
    quests: Object.values(p.quests).filter((q) => q.s === 'fatta').length,
  };
  try {
    storage.setItem(key(i), JSON.stringify({ meta, profile: p }));
    return true;
  } catch {
    return false;
  }
}

export function clearSlot(i: number, storage: Pick<Storage, 'removeItem'> = localStorage) {
  storage.removeItem(key(i));
}

const when = (t: number) => {
  const d = new Date(t);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()} · ${two(d.getHours())}:${two(d.getMinutes())}`;
};

export interface SavesHooks {
  /** il profilo da salvare, già aggiornato con posizione e monete */
  current: () => Profile;
  place: () => string;
  /** carica la partita dello slot: il chiamante sostituisce il profilo e riparte */
  load: (p: Profile) => void;
  onClose: () => void;
  /** sullo scrittoio di casa, accanto ai salvataggi, c'è anche il diario del viaggio */
  travel?: () => void;
  /** dal campo base si può solo caricare se non c'è ancora una squadra */
  canSave: boolean;
}

/** Finestra dei salvataggi: tre slot, ognuno con Salva, Carica e Cancella. */
export function savesDialog(parent: HTMLElement, hooks: SavesHooks) {
  const list = h('div', { class: 'save-list' });
  const msg = h('p', { class: 'save-msg' });
  const say = (t: string) => {
    msg.textContent = t;
    msg.classList.remove('pop');
    void msg.offsetWidth;
    msg.classList.add('pop');
  };
  const confirmIn = (btn: HTMLButtonElement, label: string, run: () => void) => {
    // secondo tocco per confermare le azioni che sovrascrivono o cancellano
    if (btn.dataset.armed) {
      run();
      return;
    }
    btn.dataset.armed = '1';
    const old = btn.textContent;
    btn.textContent = label;
    btn.classList.add('armed');
    setTimeout(() => {
      if (!btn.isConnected) return;
      delete btn.dataset.armed;
      btn.textContent = old;
      btn.classList.remove('armed');
    }, 2500);
  };
  const paint = () => {
    list.textContent = '';
    for (let i = 0; i < SLOTS; i++) {
      const d = readSlot(i);
      const faces = d
        ? h(
            'div',
            { class: 'save-team' },
            ...d.meta.team.slice(0, 3).map((id) => {
              let name = id;
              try {
                name = heroById(id).name;
              } catch {
                /* eroe sconosciuto */
              }
              return h('span', { class: 'save-hero' }, name);
            }),
          )
        : null;
      const saveBtn = h('button', { class: 'btn primary', type: 'button', disabled: !hooks.canSave }, d ? 'Sovrascrivi' : 'Salva qui') as HTMLButtonElement;
      saveBtn.addEventListener('click', () => {
        const run = () => {
          if (writeSlot(i, hooks.current(), hooks.place())) {
            play('moneta');
            say(`Partita salvata nello slot ${i + 1}`);
          } else say('Spazio pieno: non sono riuscito a salvare');
          paint();
        };
        if (d) confirmIn(saveBtn, 'Tocca ancora', run);
        else run();
      });
      const loadBtn = h('button', { class: 'btn', type: 'button', disabled: !d }, 'Carica') as HTMLButtonElement;
      loadBtn.addEventListener('click', () => {
        if (!d) return;
        confirmIn(loadBtn, 'Sicuro?', () => {
          play('arrivo');
          back.remove();
          hooks.load(d.profile);
        });
      });
      const delBtn = h('button', { class: 'btn ghost', type: 'button', disabled: !d, 'aria-label': `Cancella lo slot ${i + 1}` }, '🗑') as HTMLButtonElement;
      delBtn.addEventListener('click', () => {
        confirmIn(delBtn, 'Sicuro?', () => {
          clearSlot(i);
          say(`Slot ${i + 1} cancellato`);
          paint();
        });
      });
      list.append(
        h(
          'div',
          { class: `save-slot${d ? '' : ' empty'}` },
          h('span', { class: 'save-num' }, String(i + 1)),
          h(
            'div',
            { class: 'save-info' },
            d
              ? [
                  h('b', null, `Fama ${d.meta.fame} · ${d.meta.place}`),
                  h('small', null, `${when(d.meta.at)} · ${d.meta.coins} monete · ${d.meta.heroes} eroi · ${d.meta.quests} missioni fatte`),
                  faces,
                ]
              : [h('b', null, 'Slot libero'), h('small', null, hooks.canSave ? 'Salva qui la partita di adesso' : 'Nessun salvataggio')],
          ),
          h('div', { class: 'save-btns' }, saveBtn, loadBtn, delBtn),
        ),
      );
    }
  };
  paint();
  const close = () => {
    back.remove();
    hooks.onClose();
  };
  const back = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal saves', role: 'dialog', 'aria-label': 'Salvataggi' },
      h('button', { class: 'icon-btn close', type: 'button', 'aria-label': 'Chiudi', onclick: close }, '×'),
      hooks.travel
        ? h('div', { class: 'save-top' }, h('h2', null, 'Salvataggi'), h('button', { class: 'btn tiny', type: 'button', onclick: () => (close(), hooks.travel!()) }, 'Sfoglia il diario del viaggio'))
        : h('h2', null, 'Salvataggi'),
      h('p', { class: 'save-sub' }, 'Tre slot per conservare la partita. Il gioco continua anche a salvare da solo.'),
      list,
      msg,
    ),
  );
  parent.append(back);
}
