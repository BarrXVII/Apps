// Schermata dei talenti di un eroe: albero a 3 rami × 4 gradini che cresce dal basso.
// Si tocca un nodo per leggerlo, poi "Impara" per spendere i punti. La finestra resta ferma:
// scorre solo la descrizione a destra, se è lunga.
import './talents.css';
import type { HeroDef } from '../game/heroes';
import type { Profile } from '../game/save';
import { BRANCH_IDS, branchesOf, fxLines, learnTalent, nodeOf, resetPrice, resetTalents, spentPoints, talentFx, talentPoints, talentTree, whyNot, type TalentNode } from '../game/talents';
import { coinIcon, h } from './dom';
import { play } from '../audio';

export interface TalentHooks {
  save(): void;
  toast(text: string): void;
  onClose(): void;
}

/** Punti talento ancora da spendere per un eroe (per il segno sul pulsante). */
export function freeTalentPoints(p: Profile, heroId: string): number {
  const o = p.heroes[heroId];
  if (!o) return 0;
  return Math.max(0, talentPoints(o.level, p.fame) - spentPoints(heroId, o.talents ?? []));
}

export function talentScreen(parent: HTMLElement, p: Profile, def: HeroDef, hooks: TalentHooks) {
  const o = p.heroes[def.id];
  if (!o) return;
  const tree = talentTree(def.id);
  const branches = branchesOf(def);
  let sel: string = tree.find((n) => !(o.talents ?? []).includes(n.id) && !whyNot(def.id, o.talents ?? [], n.id, o.level, p.fame))?.id ?? 'offesa1';
  let confirmReset = false;

  const close = () => {
    box.remove();
    window.removeEventListener('keydown', onKey, true);
    hooks.onClose();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  };
  window.addEventListener('keydown', onKey, true);

  const pts = h('span', { class: 'tal-points' });
  const treeEl = h('div', { class: 'tal-tree' });
  const side = h('div', { class: 'tal-side' });
  const dlg = h(
    'div',
    { class: `modal tal-modal r-${def.rarity}`, role: 'dialog', 'aria-label': `Talenti di ${def.name}` },
    h('header', { class: 'tal-head' }, h('h2', null, `Talenti di ${def.name}`), pts, h('button', { class: 'icon-btn tal-close', type: 'button', 'aria-label': 'Chiudi', onclick: close }, '×')),
    h('div', { class: 'tal-body' }, treeEl, side),
  );
  const box = h('div', { class: 'modal-back tal-back' }, dlg);

  const learned = () => o.talents ?? [];
  const free = () => talentPoints(o.level, p.fame) - spentPoints(def.id, learned());

  /** stato di un nodo: imparato, si può imparare adesso, aperto ma senza punti, chiuso */
  const stateOf = (n: TalentNode) => {
    const l = learned();
    if (l.includes(n.id)) return 'on';
    const why = whyNot(def.id, l, n.id, o.level, p.fame);
    if (!why) return 'ready';
    const pre = n.tier > 0 ? `${n.branch}${n.tier}` : null;
    return !pre || l.includes(pre) ? 'open' : 'locked';
  };

  const renderTree = (justLearned?: string) => {
    treeEl.textContent = '';
    // linee fra i gradini (dietro ai nodi): accese se il gradino sopra è imparato
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'tal-lines');
    svg.setAttribute('viewBox', '0 0 300 400');
    svg.setAttribute('preserveAspectRatio', 'none');
    BRANCH_IDS.forEach((b, col) => {
      const x = 50 + col * 100;
      for (let tier = 0; tier < 3; tier++) {
        const upper = tree.find((n) => n.branch === b && n.tier === tier + 1)!;
        const lower = tree.find((n) => n.branch === b && n.tier === tier)!;
        const st = stateOf(upper);
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        // i gradini vanno dal basso (0) all'alto (3): y al centro di ogni riga
        const y1 = 400 - (tier + 0.5) * 100;
        const y2 = 400 - (tier + 1.5) * 100;
        line.setAttribute('x1', String(x));
        line.setAttribute('x2', String(x));
        line.setAttribute('y1', String(y1 - 30));
        line.setAttribute('y2', String(y2 + 30));
        const lit = learned().includes(lower.id);
        line.setAttribute('class', `tal-line ${st === 'on' ? 'on' : lit ? 'half' : ''}${justLearned === upper.id ? ' grow' : ''}`);
        line.style.setProperty('--c', branches[col].color);
        line.setAttribute('vector-effect', 'non-scaling-stroke');
        svg.append(line);
      }
    });
    treeEl.append(svg);
    for (let tier = 3; tier >= 0; tier--)
      for (const b of BRANCH_IDS) {
        const n = tree.find((x) => x.branch === b && x.tier === tier)!;
        const st = stateOf(n);
        const br = branches.find((x) => x.id === b)!;
        const btn = h(
          'button',
          {
            class: `tal-node ${st}${sel === n.id ? ' sel' : ''}${n.unique ? ' unique' : ''}${n.tier === 3 ? ' cap' : ''}${justLearned === n.id ? ' just' : ''}`,
            type: 'button',
            style: { '--c': br.color, gridColumn: String(BRANCH_IDS.indexOf(b) + 1), gridRow: String(4 - tier) },
            'aria-pressed': sel === n.id ? 'true' : 'false',
            'aria-label': `${n.name}: ${n.desc}`,
            onclick: () => {
              play('tap');
              sel = n.id;
              confirmReset = false;
              render();
            },
          },
          h('span', { class: 'tal-gemwrap' }, h('span', { class: 'tal-gem' }, h('span', null, st === 'locked' ? '🔒' : n.tier === 3 ? (n.unique ? '★' : '◆') : br.icon)), h('i', { class: 'tal-cost', 'aria-hidden': 'true' }, String(n.cost))),
          h('span', { class: 'tal-name' }, n.name),
        );
        treeEl.append(btn);
      }
    for (const br of branches) treeEl.append(h('div', { class: 'tal-branch', style: { '--c': br.color } }, `${br.icon} ${br.name}`));
    if (justLearned) sparks(treeEl.querySelector('.tal-node.just'));
  };

  const renderSide = () => {
    side.textContent = '';
    const n = nodeOf(def.id, sel)!;
    const st = stateOf(n);
    const br = branches.find((x) => x.id === n.branch)!;
    const why = whyNot(def.id, learned(), n.id, o.level, p.fame);
    const info = h(
      'div',
      { class: 'tal-info' },
      h('p', { class: 'tal-kind', style: { color: br.color } }, `${br.icon} ${br.name} · gradino ${n.tier + 1}${n.unique ? ' · solo suo' : ''}`),
      h('b', { class: 'tal-title' }, n.name),
      h('p', { class: 'tal-desc' }, n.desc),
      st === 'on' ? h('p', { class: 'tal-status ok' }, 'Imparato') : why ? h('p', { class: 'tal-status' }, why) : null,
      (() => {
        const lines = fxLines(talentFx(def.id, learned()));
        return lines.length ? h('div', { class: 'tal-sum' }, h('small', null, 'Effetti attivi'), h('p', null, lines.join(' · '))) : h('div', { class: 'tal-sum' }, h('small', null, 'Punti dal livello dell’eroe e dalla fama della compagnia.'));
      })(),
    );
    const learn = h(
      'button',
      {
        class: `btn tal-learn${st === 'ready' ? ' primary' : ''}`,
        type: 'button',
        disabled: st !== 'ready',
        onclick: () => {
          const err = learnTalent(p, def.id, n.id);
          if (err) {
            hooks.toast(err);
            return;
          }
          hooks.save();
          play('altare');
          // il prossimo da guardare: quello sopra nello stesso ramo
          const up = tree.find((x) => x.branch === n.branch && x.tier === n.tier + 1);
          const learnedId = n.id;
          if (up) sel = up.id;
          render(learnedId);
        },
      },
      st === 'on' ? 'Già imparato' : `Impara (${n.cost} ${n.cost === 1 ? 'punto' : 'punti'})`,
    );
    const price = resetPrice(def.id, learned());
    const reset = h(
      'button',
      {
        class: `btn tiny tal-reset${confirmReset ? ' warn' : ''}`,
        type: 'button',
        disabled: !learned().length,
        onclick: () => {
          if (!confirmReset) {
            confirmReset = true;
            play('tap');
            renderSide();
            return;
          }
          const err = resetTalents(p, def.id);
          confirmReset = false;
          if (err) hooks.toast(err);
          else {
            hooks.save();
            play('moneta');
            hooks.toast('Talenti azzerati: i punti sono di nuovo tuoi');
          }
          render();
        },
      },
      confirmReset ? 'Sicuro? Tocca ancora' : 'Azzera',
      price ? h('small', null, ' ', coinIcon(), ` ${price}`) : null,
    );
    side.append(info, h('div', { class: 'tal-actions' }, learn, reset));
  };

  const render = (justLearned?: string) => {
    const f = free();
    pts.textContent = '';
    pts.append(h('b', null, String(f)), f === 1 ? ' punto' : ' punti', h('small', null, ` · Liv. ${o.level} · Fama ${p.fame}`));
    pts.classList.toggle('has', f > 0);
    renderTree(justLearned);
    renderSide();
  };

  render();
  parent.append(box);
}

/** Scintille che schizzano via dal nodo appena imparato. */
function sparks(el: Element | null) {
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const gem = el.querySelector('.tal-gem') as HTMLElement | null;
  if (!gem) return;
  for (let i = 0; i < 14; i++) {
    const s = h('i', { class: 'tal-spark' });
    gem.append(s);
    const a = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
    const d = 26 + Math.random() * 26;
    s.animate(
      [
        { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(0.2)`, opacity: 0 },
      ],
      { duration: 520 + Math.random() * 260, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)', fill: 'forwards' },
    ).onfinish = () => s.remove();
  }
}
