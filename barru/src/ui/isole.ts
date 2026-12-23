// Le finestre del mare: una pagina alla volta (diario del guardiano, lastra del santuario, pietra
// dell'isola), con quello che si è trovato in fondo. Ferme sullo schermo, niente scorrimento.
import { h } from './dom';
import { itemIcon } from './icons';
import './isole.css';

export interface Pagina {
  /** riga piccola sopra il titolo */
  sopra: string;
  titolo: string;
  /** un pezzo di testo per volta: si va avanti toccando */
  testi: string[];
  /** cosa si è trovato: id dell'oggetto (per l'icona) e scritta */
  doni?: { id?: string; text: string }[];
  /** testo dell'ultimo pulsante */
  fine?: string;
  tono?: 'carta' | 'mare' | 'luce';
}

export function paginaMare(parent: HTMLElement, p: Pagina, onClose: () => void, onPage?: () => void) {
  let i = 0;
  let closed = false;
  const text = h('p', { class: 'mp-text' });
  const dots = h('div', { class: 'mp-dots', 'aria-hidden': 'true' }, ...p.testi.map(() => h('i')));
  const doni = h('div', { class: 'mp-doni' }, ...(p.doni ?? []).map((d) => h('span', null, d.id ? h('img', { src: itemIcon(d.id), alt: '' }) : null, d.text)));
  const btn = h('button', { class: 'btn primary wide', type: 'button', onclick: () => avanti() });
  const ultimo = () => i >= p.testi.length - 1;
  const mostra = () => {
    text.textContent = p.testi[i];
    text.classList.remove('in');
    void text.offsetWidth;
    text.classList.add('in');
    [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i));
    dots.hidden = p.testi.length < 2;
    doni.hidden = !p.doni?.length || !ultimo();
    btn.textContent = ultimo() ? (p.fine ?? 'Va bene') : 'Avanti';
  };
  const avanti = () => {
    if (ultimo()) return close();
    i++;
    onPage?.();
    mostra();
  };
  const close = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKey, true);
    box.remove();
    onClose();
  };
  const onKey = (e: KeyboardEvent) => {
    const k = e.key.toLowerCase();
    if (k === 'escape') close();
    else if (k === 'enter' || k === ' ' || k === 'f') avanti();
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  const box = h(
    'div',
    { class: 'modal-back' },
    h('div', { class: `modal small mare-pagina ${p.tono ?? 'mare'}`, role: 'dialog', 'aria-label': p.titolo }, h('small', { class: 'mp-sopra' }, p.sopra), h('h2', null, p.titolo), text, dots, doni, btn),
  );
  window.addEventListener('keydown', onKey, true);
  parent.append(box);
  mostra();
}

/** Velo del traghetto: Nerina riporta al pontile chi è rimasto senza barca. */
export function veloTraghetto(parent: HTMLElement, testo: string): { via: () => void } {
  const v = h('div', { class: 'mare-velo' }, h('b', null, testo));
  parent.append(v);
  return {
    via: () => {
      v.classList.add('out');
      setTimeout(() => v.remove(), 750);
    },
  };
}
