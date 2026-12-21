// Le targhe della sala dei trofei: a sinistra tutti i cimeli (solo l'elenco scorre), a destra la
// targa d'ottone di quello scelto. Si apre davanti a un piedistallo, già sul suo cimelio.
import { contaCimeli, targhe, totaleCimeli, type SalaData } from '../game/sala';
import { play } from '../audio';
import { iconUrl } from './diario';
import { h } from './dom';
import { panel, row } from './extras';

export function salaDialog(parent: HTMLElement, s: SalaData | undefined, key: string, mia: boolean, onClose: () => void) {
  const P = panel(parent, mia ? 'Sala dei trofei' : 'La sala del tuo amico', 'sala-panel', onClose);
  const list = targhe(s);
  let sel = Math.max(0, list.findIndex((t) => t.key === key));
  // davanti alla parete dei pesci o alle armi si parte dal primo di quel gruppo
  if (list[sel].key !== key) sel = Math.max(0, list.findIndex((t) => t.key.split(':')[0] === key.split(':')[0]));
  P.sub.textContent = `Cimeli esposti: ${s ? contaCimeli(s) : 0} su ${totaleCimeli()}`;
  const render = (scroll = false) => {
    const top = P.left.scrollTop;
    P.left.textContent = '';
    list.forEach((t, i) =>
      P.left.append(row({ icon: iconUrl(t.icona), name: t.titolo, sub: t.righe[0], tag: t.c ? '' : 'vuoto', color: t.c ? '#e0b850' : undefined, on: i === sel, dim: !t.c, onclick: () => (play('tap'), (sel = i), render()), delay: Math.min(i, 12) * 14 })),
    );
    P.left.scrollTop = top;
    if (scroll) P.left.children[sel]?.scrollIntoView({ block: 'center' });
    const t = list[sel];
    P.right.replaceChildren(
      h('div', { class: `targa${t.c ? '' : ' vuota'}` }, h('img', { src: iconUrl(t.icona), alt: '' }), h('b', null, t.titolo), ...t.righe.map((r) => h('small', null, r))),
      h('p', { class: 'x-lore' }, `«${t.testo}»`),
    );
  };
  render(true);
}
