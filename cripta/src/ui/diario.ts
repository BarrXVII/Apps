// Il diario del viaggio: un libro aperto su due pagine, che si sfoglia (frecce, tasti o dito). La
// finestra è ferma e niente scorre: i brani si impaginano misurandoli, così stanno sempre nella pagina.
// Cosa c'è scritto lo decide game/diario.ts.
import { CAPITOLI, nuove, pagine, segnaLette, type Capitolo, type Icona, type Pagina } from '../game/diario';
import type { Profile } from '../game/save';
import { ARMA_BY_ID } from '../game/weapons';
import { enemyPortrait, portrait } from '../render/portraits';
import { play, playBanco } from '../audio';
import { h } from './dom';
import { itemIcon, weaponIcon } from './icons';
import { petIconUrl } from './peticons';
import { pxIcon, pxIconUrl } from './pxicons';

const calm = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function iconUrl(i: Icona): string {
  try {
    if ('px' in i) return pxIconUrl(i.px);
    if ('item' in i) return itemIcon(i.item);
    if ('pet' in i) return petIconUrl(i.pet, i.evo);
    if ('mostro' in i) return enemyPortrait(i.mostro);
    if ('eroe' in i) return portrait(i.eroe);
    const a = ARMA_BY_ID[i.arma];
    return weaponIcon(a.cls, a.glow, a.trim);
  } catch {
    return pxIconUrl('penna');
  }
}

export interface DiarioHooks {
  /** la data di oggi nel gioco */
  oggi: string;
  onClose(): void;
}

export function diarioDialog(parent: HTMLElement, p: Profile, hooks: DiarioHooks): void {
  /** da qui in poi le pagine non sono ancora state lette */
  const fresh = (p.diario?.voci.length ?? 0) - nuove(p);
  let cap: Capitolo | null = null;
  let fogli: Pagina[][] = [];
  /** la pagina di sinistra (sempre pari) */
  let at = 0;
  let leaf: { el: HTMLElement; end(): void } | null = null;
  let closed = false;

  const tabs = h('nav', { class: 'tb-tabs', 'aria-label': 'Capitoli' });
  const left = h('div', { class: 'tb-page l' });
  const right = h('div', { class: 'tb-page r' });
  const book = h('div', { class: 'tb-book' }, left, right);
  const where = h('span', { class: 'tb-where', role: 'status' });
  const arrow = (cls: string, label: string, sign: string, go: () => void) => h('button', { class: `tb-arrow ${cls}`, type: 'button', 'aria-label': label, onclick: go }, sign) as HTMLButtonElement;
  const first = arrow('first', 'Prima pagina', '«', () => jump(0));
  const prev = arrow('prev', 'Pagina precedente', '‹', () => flip(-1));
  const next = arrow('next', 'Pagina seguente', '›', () => flip(1));
  const last = arrow('last', 'Ultima pagina', '»', () => jump(lastAt()));
  const box = h(
    'div',
    { class: 'modal-back' },
    h(
      'div',
      { class: 'modal travel', role: 'dialog', 'aria-label': 'Diario del viaggio' },
      h('button', { class: 'icon-btn close', type: 'button', 'aria-label': 'Chiudi', onclick: () => close() }, '×'),
      h('header', { class: 'tb-head' }, h('h2', null, 'Diario del viaggio'), tabs),
      book,
      h('footer', { class: 'tb-foot' }, first, prev, where, next, last),
    ),
  );

  const close = () => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('resize', onSize);
    clearTimeout(sizeT);
    leaf?.end();
    box.remove();
    segnaLette(p);
    hooks.onClose();
  };
  const onKey = (e: KeyboardEvent) => {
    const k = e.key;
    if (k === 'Escape' || k === 'Tab') close();
    else if (k === 'ArrowRight' || k === 'PageDown') flip(1);
    else if (k === 'ArrowLeft' || k === 'PageUp') flip(-1);
    else if (k === 'Home') jump(0);
    else if (k === 'End') jump(lastAt());
    else return;
    e.preventDefault();
    e.stopPropagation();
  };

  const lastAt = () => Math.max(0, Math.floor((fogli.length - 1) / 2) * 2);

  const entry = (g: Pagina, img: boolean) =>
    h(
      'article',
      { class: `tb-entry${g.i >= fresh ? ' fresh' : ''}` },
      h('span', { class: `tb-ico${'px' in g.icona ? ' px' : ''}` }, img ? h('img', { src: iconUrl(g.icona), alt: '' }) : null),
      h('div', { class: 'tb-txt' }, h('small', null, g.sotto ? `${g.data} · ${g.sotto}` : g.data), h('b', null, g.titolo), h('p', null, g.testo)),
    );

  /** Divide i brani in pagine: si misurano tutti in una volta sola, in una colonna larga come la pagina. */
  const paginate = () => {
    const all = pagine(p, cap ?? undefined);
    const probe = h('div', { class: 'tb-page l tb-probe', 'aria-hidden': 'true' }, all.map((g) => entry(g, false)));
    book.append(probe);
    const cs = getComputedStyle(left);
    const room = left.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const gap = parseFloat(cs.rowGap) || 0;
    const hs = [...probe.children].map((c) => (c as HTMLElement).offsetHeight);
    probe.remove();
    fogli = [];
    let used = Infinity;
    all.forEach((g, i) => {
      if (used + gap + hs[i] > room) {
        fogli.push([]);
        used = -gap;
      }
      fogli[fogli.length - 1].push(g);
      used += gap + hs[i];
    });
  };

  const fill = (el: HTMLElement, n: number, side: 'l' | 'r') => {
    const f = fogli[n];
    el.className = `tb-page ${side}${f ? '' : ' blank'}`;
    if (f) el.replaceChildren(...f.map((g) => entry(g, true)), h('span', { class: 'tb-num' }, String(n + 1)));
    else if (n === 0) el.replaceChildren(h('p', { class: 'tb-none' }, cap ? 'Qui non c’è ancora niente da raccontare.' : 'Le pagine si riempiranno da sole, strada facendo.'));
    else el.replaceChildren(h('p', { class: 'tb-none' }, 'Il resto è ancora da vivere.'));
  };
  const chrome = () => {
    const n = fogli.length;
    first.disabled = prev.disabled = at <= 0;
    next.disabled = last.disabled = at >= lastAt();
    where.textContent = n ? `${at + 1 < n ? `Pagine ${at + 1}-${at + 2}` : `Pagina ${at + 1}`} di ${n} · oggi: ${hooks.oggi}` : `Oggi: ${hooks.oggi}`;
  };
  const show = () => {
    fill(left, at, 'l');
    fill(right, at + 1, 'r');
    chrome();
  };
  const jump = (to: number) => {
    if (to === at) return;
    const d = to > at ? 1 : -1;
    turn(to, d);
  };
  const flip = (d: 1 | -1) => {
    // un tocco mentre la pagina gira: la finisce subito e parte la successiva
    leaf?.end();
    const to = at + d * 2;
    if (to < 0 || to > lastAt()) return;
    turn(to, d);
  };

  /** La pagina si solleva, si piega verso chi legge e ricade dall'altra parte, con la sua ombra. */
  const turn = (to: number, d: 1 | -1) => {
    leaf?.end();
    playBanco('pagina');
    if (calm()) {
      at = to;
      show();
      return;
    }
    const front = (d > 0 ? right : left).cloneNode(true) as HTMLElement;
    const back = h('div', { class: 'tb-page' });
    const from = at;
    at = to;
    fill(back, d > 0 ? to : to + 1, d > 0 ? 'l' : 'r');
    front.classList.add('front');
    back.classList.add('back');
    // sotto si vede già la pagina nuova dal lato che si scopre; l'altra resta finché il foglio non la copre
    if (d > 0) fill(right, to + 1, 'r');
    else fill(left, to, 'l');
    chrome();
    const el = h('div', { class: `tb-leaf ${d > 0 ? 'fwd' : 'bwd'}` }, front, back);
    book.append(el);
    const s = d > 0 ? -1 : 1;
    const anim = el.animate(
      [
        { transform: 'rotateY(0deg)', easing: 'cubic-bezier(0.4,0,0.8,0.5)' },
        { transform: `rotateY(${s * 88}deg) skewY(${s * -1.5}deg)`, offset: 0.46, easing: 'cubic-bezier(0.2,0.5,0.3,1)' },
        { transform: `rotateY(${s * 180}deg)`, offset: 0.9, easing: 'ease-out' },
        { transform: `rotateY(${s * 177.5}deg)`, offset: 0.95, easing: 'ease-in' },
        { transform: `rotateY(${s * 180}deg)` },
      ],
      { duration: Math.abs(to - from) > 2 ? 420 : 560, fill: 'forwards' },
    );
    const me = {
      el,
      end() {
        if (leaf !== me) return;
        leaf = null;
        anim.cancel();
        el.remove();
        if (!closed) show();
      },
    };
    leaf = me;
    anim.onfinish = () => me.end();
  };

  const drawTabs = () => {
    const btn = (id: Capitolo | null, nome: string, px: string) =>
      h(
        'button',
        {
          class: `tb-tab${cap === id ? ' on' : ''}`,
          type: 'button',
          title: nome,
          'aria-label': nome,
          'aria-pressed': String(cap === id),
          onclick: () => {
            if (cap === id) return;
            cap = id;
            play('tap');
            leaf?.end();
            drawTabs();
            paginate();
            at = lastAt();
            show();
          },
        },
        pxIcon(px),
        h('span', null, nome),
      );
    tabs.replaceChildren(btn(null, 'Tutto', 'penna'), ...CAPITOLI.map((c) => btn(c.id, c.nome, c.px)));
  };

  let sizeT = 0;
  const onSize = () => {
    clearTimeout(sizeT);
    sizeT = window.setTimeout(() => {
      leaf?.end();
      const keep = fogli[at]?.[0]?.i;
      paginate();
      const n = keep === undefined ? 0 : fogli.findIndex((f) => f.some((g) => g.i === keep));
      at = Math.min(lastAt(), Math.max(0, Math.floor(n / 2) * 2));
      show();
    }, 180);
  };
  let down: { x: number; y: number } | null = null;
  book.addEventListener('pointerdown', (e) => (down = { x: e.clientX, y: e.clientY }));
  book.addEventListener('pointerup', (e) => {
    if (!down) return;
    const dx = e.clientX - down.x;
    const far = Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(e.clientY - down.y) * 1.3;
    const r = book.getBoundingClientRect();
    // un colpo di dito, oppure un tocco sul bordo esterno della pagina
    if (far) flip(dx < 0 ? 1 : -1);
    else if (Math.abs(dx) < 8 && e.clientX > r.right - 46) flip(1);
    else if (Math.abs(dx) < 8 && e.clientX < r.left + 46) flip(-1);
    down = null;
  });

  window.addEventListener('keydown', onKey, true);
  window.addEventListener('resize', onSize);
  drawTabs();
  parent.append(box);
  paginate();
  // si apre dove si era rimasti: la prima pagina non letta, o l'ultima scritta
  const n = fogli.findIndex((f) => f.some((g) => g.i >= fresh));
  at = n >= 0 ? Math.floor(n / 2) * 2 : lastAt();
  show();
  playBanco('pagina');
}
