// La partenza: Barrù pronto, la spiegazione dei segni e il tasto per provarli.
import type { World } from '../game/combat';
import { grantHero } from '../game/packs';
import type { Profile } from '../game/save';
import { play } from '../audio';
import { h } from '../ui/dom';
import { iconaSegno } from './segni';
import type { Segno } from './rune';

export function primaSquadra(p: Profile) {
  if (Object.keys(p.heroes).length) return;
  grantHero(p, 'barru');
  p.team = ['barru'];
  p.freePacks = [];
  // si comincia di mattina, col sole
  p.tempo = 150;
}

const VOCI: [Segno, string][] = [['cerchio', 'Prima abilità'], ['vu', 'Seconda abilità'], ['saetta', 'Suprema']];
let spiegato = false;

export function benvenuto(ui: HTMLElement, _w: World) {
  if (spiegato) return;
  spiegato = true;
  const righe = VOCI.map(([s, t]) => {
    const ic = h('span', { class: 'pg-ic' });
    ic.innerHTML = iconaSegno(s);
    return h('li', null, ic, h('b', null, t));
  });
  const g = h(
    'div',
    { class: 'prima-guida', role: 'dialog', 'aria-label': 'Come si gioca' },
    h('div', { class: 'pg-in' },
      h('h2', null, 'Con gli occhi di Barrù'),
      h('p', null, 'Pollice sinistro per camminare, destro per guardarti intorno. Per le magie tocca Segni: il tempo rallenta, la mira si aggancia al nemico e col dito disegni uno di questi:'),
      h('ul', null, ...righe),
      h('button', { class: 'btn primary', type: 'button', onclick: () => (play('tap'), g.remove()) }, 'Alzati e cammina'),
    ),
  );
  g.addEventListener('pointerdown', (e) => e.stopPropagation());
  ui.append(g);
}
