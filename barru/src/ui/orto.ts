// La finestra dei semi, davanti a un letto libero dell'orto: a sinistra le colture (solo l'elenco
// scorre), a destra quella scelta con stagione, tempi, piatti che se ne fanno e i due tasti.
import { SEASONS, type SeasonId } from '../game/calendar';
import { ITEM_BY_ID, RECIPES } from '../game/items';
import { COLTURE, COLTURA_BY_ID, K_INVERNO, kStagione, K_STAGIONE, semi } from '../game/orto';
import type { Profile } from '../game/save';
import { play } from '../audio';
import { coinIcon, fmt, h } from './dom';
import { panel, row } from './extras';
import { itemIcon } from './icons';

export interface OrtoHooks {
  stagione: SeasonId;
  buy(c: string, n: number): string | null;
  plant(c: string): void;
  onClose(): void;
}

const elenco = (a: string[]) => (a.length < 2 ? (a[0] ?? '') : `${a.slice(0, -1).join(', ')} e ${a[a.length - 1]}`);

export function ortoDialog(parent: HTMLElement, p: Profile, hooks: OrtoHooks) {
  const P = panel(parent, 'Cosa semini?', 'orto-panel', hooks.onClose);
  const S = SEASONS[hooks.stagione];
  // prima quelle di stagione di cui si hanno i semi
  const ord = [...COLTURE].sort((a, b) => Number(semi(p, b.id) > 0) - Number(semi(p, a.id) > 0) || kStagione(b, hooks.stagione) - kStagione(a, hooks.stagione));
  let sel = ord[0].id;
  const render = () => {
    P.sub.replaceChildren(coinIcon(), fmt(p.coins), ` · ${S.icon} ${S.name}`);
    const top = P.left.scrollTop;
    P.left.textContent = '';
    ord.forEach((c, i) => {
      const n = semi(p, c.id);
      const k = kStagione(c, hooks.stagione);
      P.left.append(
        row({
          icon: itemIcon(c.item),
          name: c.name,
          sub: `${Math.round(c.secs / k / 60)} min · ${k >= K_STAGIONE ? 'è la sua stagione' : k <= K_INVERNO ? 'soffre il gelo' : 'fuori stagione'}`,
          tag: n ? `${n} semi` : 'niente semi',
          color: c.color,
          on: sel === c.id,
          dim: !n,
          onclick: () => (play('tap'), (sel = c.id), render()),
          delay: i * 20,
        }),
      );
    });
    P.left.scrollTop = top;
    const c = COLTURA_BY_ID[sel];
    const n = semi(p, c.id);
    const piatti = RECIPES.filter((r) => r.inputs[c.item]).map((r) => r.name).slice(0, 3);
    P.right.replaceChildren(
      h('div', { class: 'x-big', style: `--rc:${c.color}` }, h('img', { src: itemIcon(c.item), alt: '' }), h('div', null, h('b', null, c.name), h('small', null, n ? `Hai ${n} ${n === 1 ? 'seme' : 'semi'}` : 'Il sacchetto è vuoto'))),
      h('ul', { class: 'inv-fx' }, h('li', null, `Se ne ${c.max > 1 ? 'raccolgono' : 'raccoglie'} ${c.min === c.max ? c.min : `da ${c.min} a ${c.max}`}${c.item === 'farina' ? ' sacchetti di farina' : ''}`), h('li', null, `Ama: ${elenco(c.stag.map((s) => SEASONS[s].name.toLowerCase()))}`), h('li', null, 'A terra bagnata cresce tre volte più in fretta')),
      piatti.length ? h('p', { class: 'x-hint' }, `In cucina: ${piatti.join(', ')}`) : h('p', { class: 'x-hint' }, ITEM_BY_ID[c.item].desc),
      h(
        'div',
        { class: 'inv-actions' },
        h('button', { class: 'btn primary', type: 'button', disabled: !n, onclick: () => (hooks.plant(c.id), P.close()) }, 'Semina'),
        ...[1, 5].map((q) =>
          h(
            'button',
            {
              class: 'btn',
              type: 'button',
              disabled: p.coins < c.price * q,
              onclick: () => {
                const err = hooks.buy(c.id, q);
                if (err) P.note(err);
                else {
                  play('moneta');
                  P.note(`Ortensia ti dà ${q === 1 ? 'un seme' : `${q} semi`}`, true);
                }
                render();
              },
            },
            h('span', null, `Compra ${q} · `, coinIcon(), fmt(c.price * q)),
          ),
        ),
      ),
    );
  };
  render();
}
