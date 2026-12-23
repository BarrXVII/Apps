// Schermata di caricamento: la stessa dell'apertura della pagina (sta già in index.html) e di quando
// si parte per il mondo. La barra segue il lavoro vero (`view.prepK`): non torna indietro e non finge.
import './carica.css';
import { h } from './dom';

const CONSIGLI = [
  'Gli armaioli tengono i ferri migliori per chi è salito di livello.',
  'I gingilli non servono a niente. Per questo c’è chi li compra.',
  'Un barile si prende con due mani, e si può anche lanciare.',
  'Prima di disegnare un segno guarda bene chi hai davanti: la mira si aggancia da sola.',
  'Quando la lenza diventa rossa, lascia andare. Il pesce lo sa.',
  'Dai belvedere si riprende fiato, e si vede chi eri.',
  'Le pietre del viaggio cantano quando hanno perso qualcuno.',
  'La schivata fatta all’ultimo istante apre la guardia del nemico.',
  'Chi cammina con te si ferma se vede un mostro. Tu no.',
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
    h('div', { class: 'carica-centro' }, h('b', { class: 'carica-nome' }, 'Barrù'), h('div', { class: 'carica-riga' }, voce, perc), h('div', { class: 'carica-barra' }, h('div', { class: 'carica-solco' }, piena), ...rune)),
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
