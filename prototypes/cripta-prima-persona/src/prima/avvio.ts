// La partenza della bozza: una squadra pronta, la spiegazione dei segni e il tasto per provarli.
import type { World } from '../game/combat';
import { grantHero } from '../game/packs';
import type { Profile } from '../game/save';
import { play } from '../audio';
import { h } from '../ui/dom';
import { occhi } from './occhi';
import { iconaSegno } from './segni';
import type { Segno } from './rune';

export function primaSquadra(p: Profile) {
  if (Object.keys(p.heroes).length) return;
  // per ora solo Bruno: gli altri eroi arrivano dopo la prima prova
  for (const id of ['bruno']) {
    grantHero(p, id);
    p.heroes[id].level = 6;
  }
  p.team = ['bruno'];
  p.freePacks = [];
  // si comincia di mattina, col sole
  p.tempo = 150;
}

const VOCI: [Segno, string][] = [['cerchio', 'Prima abilità'], ['vu', 'Seconda abilità'], ['saetta', 'Suprema']];
let spiegato = false;

/** Tre mostri nella direzione dello sguardo, a qualche passo, e la suprema carica. */
function prova(w: World) {
  const u = w.hero;
  for (const [i, id] of ['scheletro', 'scheletro', 'orco'].entries()) {
    const a = occhi.yaw + (i - 1) * 0.42, d = i === 2 ? 7.5 : 6.5;
    const p = w.spotNear(u.x + Math.sin(a) * d, u.z + Math.cos(a) * d);
    const m = w.spawnAt(id, p.x, p.z, 1);
    m.awake = true;
  }
  for (const s of w.team) s.ult = 100;
}

export function benvenuto(ui: HTMLElement, w: World) {
  ui.querySelector('.prima-prova')?.remove();
  const b = h('button', { class: 'prima-prova', type: 'button' }, 'Prova i segni');
  b.addEventListener('pointerdown', (e) => e.stopPropagation());
  b.addEventListener('click', () => {
    if (w.units.some((u) => u.team !== w.hero.team && u.awake && !u.dead)) return;
    play('tap');
    prova(w);
  });
  ui.querySelector('.hud')!.append(b);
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
      h('h2', null, 'Con gli occhi dell’eroe'),
      h('p', null, 'Pollice sinistro per camminare, destro per guardarti intorno. Per le magie tocca Segni: il tempo rallenta, la mira si aggancia al nemico e col dito disegni uno di questi:'),
      h('ul', null, ...righe),
      h('button', { class: 'btn primary', type: 'button', onclick: () => (play('tap'), g.remove()) }, 'Entra a Pietranera'),
    ),
  );
  g.addEventListener('pointerdown', (e) => e.stopPropagation());
  ui.append(g);
}
