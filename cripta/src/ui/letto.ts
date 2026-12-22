// Il letto di casa: si sceglie fino a che ora dormire, poi una breve notte con l'orologio che corre.
import { play } from '../audio';
import { h } from './dom';
import { pxIconUrl } from './pxicons';
import './letto.css';

/** Le quattro sveglie, in ordine di giornata. */
export const SVEGLIE: { ora: number; nome: string; icona: string; colore: string }[] = [
  { ora: 7, nome: 'Mattina', icona: 'sole', colore: '#ffb46a' },
  { ora: 12, nome: 'Mezzogiorno', icona: 'sole', colore: '#ffe07a' },
  { ora: 20, nome: 'Sera', icona: 'luna', colore: '#a99bff' },
  { ora: 0, nome: 'Mezzanotte', icona: 'luna', colore: '#6f8dff' },
];

const hh = (ore: number) => {
  const m = Math.floor((((ore % 24) + 24) % 24) * 60 + 1e-6);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};
/** ore da dormire: se è già quell'ora si dorme fino a domani */
export const oreDiSonno = (adesso: number, ora: number) => ((ora - adesso + 48) % 24 < 0.05 ? 24 : (ora - adesso + 48) % 24);

export function lettoDialog(parent: HTMLElement, adesso: number, hooks: { dormi(ora: number): void; onClose(): void }) {
  const chiudi = () => {
    window.removeEventListener('keydown', onKey, true);
    box.remove();
  };
  const esci = () => (chiudi(), hooks.onClose());
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    e.stopPropagation();
    esci();
  };
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal letto', role: 'dialog', 'aria-label': 'Fino a che ora vuoi dormire?' },
      h('button', { class: 'icon-btn close', type: 'button', 'aria-label': 'Chiudi', onclick: esci }, '×'),
      h('h2', null, 'Fino a che ora dormi?'),
      h('p', null, `Adesso sono le ${hh(adesso)}. Al risveglio la squadra è in piena salute.`),
      h(
        'div',
        { class: 'letto-ore' },
        ...SVEGLIE.map((s) => {
          const n = Math.max(1, Math.round(oreDiSonno(adesso, s.ora)));
          return h(
            'button',
            { class: 'letto-ora', type: 'button', style: { '--c': s.colore }, onclick: () => (play('tap'), chiudi(), hooks.dormi(s.ora)) },
            h('img', { src: pxIconUrl(s.icona), alt: '' }),
            h('b', null, hh(s.ora)),
            h('span', null, s.nome),
            h('small', null, `${n} ${n === 1 ? 'ora' : 'ore'} di sonno`),
          );
        }),
      ),
    ),
  );
  window.addEventListener('keydown', onKey, true);
  parent.append(box);
}

/** Buio, stelle e orologio che corre. `buio` scatta a schermo coperto, `fine` quando ci si è svegliati. */
export function sonno(parent: HTMLElement, adesso: number, ora: number, buio: () => void, fine: () => void) {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ore = oreDiSonno(adesso, ora);
  const orologio = h('b', null, hh(adesso));
  const velo = h(
    'div',
    { class: 'sonno', role: 'status' },
    ...Array.from({ length: 26 }, (_, i) => h('i', { style: { left: `${(i * 37 + 11) % 100}%`, top: `${(i * 53 + 7) % 82}%`, animationDelay: `${(i % 7) * 0.19}s` } })),
    h('div', { class: 'sonno-zzz', 'aria-hidden': 'true' }, h('span', null, 'Z'), h('span', null, 'z'), h('span', null, 'z')),
    orologio,
    h('small', null, 'Sogni d’oro'),
  );
  parent.append(velo);
  const T0 = 550;
  const T1 = calmo ? 700 : 2500;
  setTimeout(buio, T0);
  const t0 = performance.now();
  const giro = () => {
    const t = performance.now() - t0;
    const k = Math.max(0, Math.min(1, (t - T0) / (T1 - T0)));
    orologio.textContent = k >= 1 ? hh(ora) : hh(adesso + ore * k * k * (3 - 2 * k));
    if (t < T1 + 350) return void requestAnimationFrame(giro);
    velo.classList.add('via');
    setTimeout(() => velo.remove(), 700);
    fine();
  };
  requestAnimationFrame(giro);
}
