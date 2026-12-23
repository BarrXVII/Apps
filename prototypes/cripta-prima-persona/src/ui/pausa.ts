// Menu di pausa: le voci divise per gruppi, con la loro icona, e in fondo le due che si usano sempre.
import { h, testata } from './dom';
import { play } from '../audio';

export interface VocePausa {
  icona: string;
  nome: string;
  /** riga piccola sotto il nome */
  sotto?: string;
  /** c'è qualcosa da ritirare */
  acceso?: boolean;
  /** la finestra resta aperta (es. il suono): restituisce la nuova riga piccola */
  resta?: boolean;
  fai: () => string | void;
}

export function pausaDialog(root: HTMLElement, o: { data: string; nota?: string; gruppi: { titolo: string; voci: VocePausa[] }[]; riprendi: () => void; campo: () => void }) {
  const box = h('div', { class: 'modal-back' });
  const chiudi = () => box.remove();
  const tasto = (v: VocePausa) => {
    const sotto = h('small', null, v.sotto ?? '');
    return h(
      'button',
      {
        class: `hub-tile ps-voce${v.acceso ? ' acceso' : ''}`,
        type: 'button',
        onclick: () => {
          play('tap');
          if (!v.resta) chiudi();
          const t = v.fai();
          if (t) sotto.textContent = t;
        },
      },
      h('span', { class: 'hub-ico', 'aria-hidden': 'true' }, v.icona),
      h('span', { class: 'hub-lbl' }, v.nome),
      sotto,
    );
  };
  box.append(
    h(
      'div',
      { class: 'modal small pause', role: 'dialog', 'aria-label': 'Pausa' },
      testata('Pausa', o.data, () => (chiudi(), o.riprendi())),
      o.nota ? h('p', { class: 'ps-nota' }, o.nota) : null,
      h('div', { class: `ps-gruppi n${o.gruppi.length}`, style: { '--ps-col': o.gruppi.map((g) => `${g.voci.length}fr`).join(' ') } }, ...o.gruppi.map((g) => h('section', { class: 'ps-gruppo', style: { '--n': String(g.voci.length) } }, h('h3', null, g.titolo), h('div', { class: 'ps-voci' }, ...g.voci.map(tasto))))),
      h(
        'div',
        { class: 'ps-fondo' },
        h('button', { class: 'btn ghost', type: 'button', onclick: () => (chiudi(), o.campo()) }, 'Salva e torna al campo'),
        h('button', { class: 'btn primary', type: 'button', onclick: () => (chiudi(), o.riprendi()) }, 'Riprendi'),
      ),
    ),
  );
  root.append(box);
  return box;
}
