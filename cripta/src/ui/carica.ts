// Schermata di caricamento: la stessa dell'apertura della pagina (sta già in index.html) e di quando
// si parte per il mondo. La barra segue il lavoro vero (`view.prepK`): non torna indietro e non finge.
import './carica.css';
import { h } from './dom';

const CONSIGLI = [
  'I boss battuti tornano dopo un giorno, un grado più forti e con un bottino migliore.',
  'Nerina, al pontile a est, ha una barca: ci sono isole che la mappa non segna.',
  'Alla forgia un’arma sale fino a +5 e prende elementi e gemme.',
  'Barrù non entra mai nel villaggio. Se la terra trema, guarda dove si alza la nebbia.',
  'Avrà Aura passeggia sul prato a sud del villaggio e palleggia con un pezzo di sole: guarda dove rimbalza, i colpi arrivano lì.',
  'Un compagno al livello massimo si evolve, e il suo dono diventa più forte.',
  'In due ognuno tiene i propri bauli, compagni e monete.',
  'Le verdure dell’orto servono per le ricette migliori.',
  'La capriola fatta all’ultimo istante apre la guardia del nemico.',
  'Le stagioni cambiano il mondo, e ogni festa ha il suo gioco in piazza.',
];
let giro = Math.floor(Math.random() * CONSIGLI.length);
const RUNE = 7;

export interface Caricamento {
  /** avanzamento 0-1 e che cosa si sta facendo */
  passo(k: number, voce: string): void;
  /** si dissolve e sparisce */
  via(): void;
}

let ora: HTMLElement | null = null;

export function caricamento(): Caricamento {
  ora?.remove();
  const voce = h('span', { class: 'carica-voce' }, 'Accendo le torce');
  const perc = h('span', { class: 'carica-perc' }, '0%');
  const piena = h('i', { class: 'carica-piena' });
  const rune = Array.from({ length: RUNE }, () => h('i', { class: 'carica-runa' }));
  const el = h(
    'div',
    { class: 'carica', role: 'progressbar', 'aria-label': 'Caricamento', 'aria-valuemin': '0', 'aria-valuemax': '100' },
    h('div', { class: 'carica-faville', 'aria-hidden': 'true' }, ...Array.from({ length: 12 }, () => h('i', null))),
    h('div', { class: 'carica-centro' }, h('b', { class: 'carica-nome' }, 'Cripta'), h('div', { class: 'carica-riga' }, voce, perc), h('div', { class: 'carica-barra' }, h('div', { class: 'carica-solco' }, piena), ...rune)),
    h('p', { class: 'carica-consiglio' }, CONSIGLI[giro++ % CONSIGLI.length]),
  );
  document.body.append(el);
  ora = el;
  let max = 0;
  return {
    passo(k, v) {
      max = Math.max(max, Math.min(1, k));
      piena.style.transform = `scaleX(${max.toFixed(3)})`;
      const p = `${Math.floor(max * 100)}%`;
      if (perc.textContent !== p) {
        perc.textContent = p;
        el.setAttribute('aria-valuenow', String(Math.floor(max * 100)));
      }
      if (v && voce.textContent !== v) voce.textContent = v;
      rune.forEach((r, i) => r.classList.toggle('on', max >= (i + 0.5) / RUNE));
    },
    via() {
      if (ora === el) ora = null;
      el.classList.add('via');
      setTimeout(() => el.remove(), 450);
    },
  };
}

/** Toglie la schermata d'apertura scritta in index.html. */
export function finisceApertura() {
  const el = document.getElementById('apertura');
  if (!el) return;
  el.classList.add('via');
  setTimeout(() => el.remove(), 450);
}
