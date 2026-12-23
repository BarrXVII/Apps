// Opzioni del gioco: joystick, volumi, scossa, numeri del danno, qualità, vibrazione, FPS.
// Si salvano a parte dal profilo, così valgono per tutti i salvataggi.
import { h, testata } from './dom';
import { play } from '../audio';

export type JoyMode = 'segue' | 'tocco' | 'fisso';

export interface Settings {
  joystick: JoyMode;
  joySize: number;
  music: number;
  sfx: number;
  shake: number;
  calm: boolean;
  numbers: boolean;
  quality: 'bassa' | 'normale' | 'alta';
  vibrate: boolean;
  fps: boolean;
  autoTarget: boolean;
}

const KEY = 'cripta-opzioni-v1';
export const DEFAULT_SETTINGS: Settings = {
  joystick: 'segue',
  joySize: 1,
  music: 0.8,
  sfx: 1,
  shake: 1,
  calm: false,
  numbers: true,
  quality: 'normale',
  vibrate: true,
  fps: false,
  autoTarget: true,
};

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    /* opzioni rovinate: si riparte da quelle di base */
  }
  return { ...DEFAULT_SETTINGS };
}

export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* spazio pieno: le opzioni valgono solo per questa partita */
  }
}

export const QUALITY_DETAIL = { bassa: 0.75, normale: 1, alta: 1.3 } as const;

type Row = HTMLElement;

/** Finestra delle opzioni, divisa in schede. Le modifiche si applicano subito. */
export function optionsDialog(parent: HTMLElement, s: Settings, onChange: (s: Settings) => void, onClose: () => void) {
  const commit = () => {
    saveSettings(s);
    onChange(s);
  };
  const choice = <K extends keyof Settings>(key: K, label: string, opts: { v: Settings[K]; t: string }[], note?: (v: Settings[K]) => string): Row => {
    const noteEl = h('small', { class: 'opt-note' });
    const btns = opts.map((o) =>
      h(
        'button',
        {
          class: `opt-chip${s[key] === o.v ? ' on' : ''}`,
          type: 'button',
          onclick: () => {
            s[key] = o.v;
            btns.forEach((b, i) => b.classList.toggle('on', opts[i].v === o.v));
            if (note) noteEl.textContent = note(o.v);
            play('tap');
            commit();
          },
        },
        o.t,
      ),
    );
    if (note) noteEl.textContent = note(s[key]);
    return h('div', { class: 'opt-row' }, h('span', { class: 'opt-label' }, label, note ? noteEl : null), h('div', { class: 'opt-chips' }, ...btns));
  };
  const toggle = (key: 'calm' | 'numbers' | 'vibrate' | 'fps' | 'autoTarget', label: string, sub: string) =>
    choice(key, label, [
      { v: true, t: 'Sì' },
      { v: false, t: 'No' },
    ], () => sub);
  const slider = (key: 'music' | 'sfx' | 'shake', label: string) => {
    const out = h('b', { class: 'opt-val' }, `${Math.round(s[key] * 100)}%`);
    const input = h('input', { type: 'range', min: '0', max: '100', step: '5', value: String(Math.round(s[key] * 100)), class: 'opt-range', 'aria-label': label }) as HTMLInputElement;
    input.addEventListener('input', () => {
      s[key] = Number(input.value) / 100;
      out.textContent = `${input.value}%`;
      commit();
    });
    input.addEventListener('change', () => play('tap'));
    return h('div', { class: 'opt-row' }, h('span', { class: 'opt-label' }, label), h('div', { class: 'opt-slide' }, input, out));
  };

  const tabs: { id: string; name: string; rows: () => Row[] }[] = [
    {
      id: 'comandi',
      name: 'Comandi',
      rows: () => [
        choice(
          'joystick',
          'Joystick',
          [
            { v: 'segue', t: 'Segue il dito' },
            { v: 'tocco', t: 'Resta dove tocchi' },
            { v: 'fisso', t: 'Fisso' },
          ],
          (v) => (v === 'segue' ? 'Appare dove tocchi e ti insegue se vai lontano' : v === 'tocco' ? 'Appare dove tocchi e resta lì finché non alzi il dito' : 'Sempre visibile in basso a sinistra'),
        ),
        choice('joySize', 'Grandezza del joystick', [
          { v: 0.8, t: 'Piccolo' },
          { v: 1, t: 'Medio' },
          { v: 1.25, t: 'Grande' },
        ]),
        toggle('autoTarget', 'Mira automatica', 'Gli attacchi si girano verso il nemico più vicino'),
        toggle('vibrate', 'Vibrazione', 'Il telefono vibra quando vieni colpito o pari un colpo'),
      ],
    },
    {
      id: 'audio',
      name: 'Audio',
      rows: () => [slider('music', 'Musica'), slider('sfx', 'Effetti')],
    },
    {
      id: 'video',
      name: 'Schermo',
      rows: () => [
        choice(
          'quality',
          'Qualità',
          [
            { v: 'bassa', t: 'Leggera' },
            { v: 'normale', t: 'Normale' },
            { v: 'alta', t: 'Nitida' },
          ],
          (v) => (v === 'bassa' ? 'Pixel grossi: il gioco gira più fluido' : v === 'alta' ? 'Sempre al massimo, anche se rallenta' : 'Alta risoluzione, si adatta al telefono'),
        ),
        slider('shake', 'Scossa della camera'),
        toggle('calm', 'Riduci lampi e movimento', 'Meno lampi, scosse e scatti della camera'),
        toggle('numbers', 'Numeri del danno', 'Mostra i danni che fai sopra i nemici'),
        toggle('fps', 'Mostra gli FPS', 'Un contatore dei fotogrammi in alto'),
      ],
    },
    {
      id: 'grazie',
      name: 'Crediti',
      rows: () => [
        h(
          'div',
          { class: 'opt-row' },
          h(
            'span',
            { class: 'opt-label' },
            'Effetti a pixel delle mosse',
            h('small', { class: 'opt-note' }, 'Adattati da pixelfx (patch.gg). Copyright (c) 2026 Patch, Copyright (c) 2026 Hugo Duprez, licenza MIT; alcuni attrezzi vengono da rehan-remade. Testo completo nel file licenza-pixelfx.txt del gioco.'),
          ),
        ),
      ],
    },
  ];

  let tab = tabs[0].id;
  const list = h('div', { class: 'opt-list' });
  const tabBar = h('div', { class: 'opt-tabs' });
  const paint = () => {
    list.textContent = '';
    tabBar.textContent = '';
    for (const t of tabs) {
      tabBar.append(
        h(
          'button',
          {
            class: `opt-tab${t.id === tab ? ' on' : ''}`,
            type: 'button',
            onclick: () => {
              tab = t.id;
              play('tap');
              paint();
            },
          },
          t.name,
        ),
      );
    }
    list.append(...tabs.find((t) => t.id === tab)!.rows());
  };
  paint();
  const close = () => {
    back.remove();
    onClose();
  };
  const back = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal options', role: 'dialog', 'aria-label': 'Opzioni' },
      testata('Opzioni', null, close),
      tabBar,
      list,
      h(
        'div',
        { class: 'opt-foot' },
        h(
          'button',
          {
            class: 'btn ghost',
            type: 'button',
            onclick: () => {
              Object.assign(s, DEFAULT_SETTINGS);
              commit();
              paint();
            },
          },
          'Ripristina',
        ),
        h('button', { class: 'btn primary', type: 'button', onclick: close }, 'Fatto'),
      ),
    ),
  );
  parent.append(back);
}
