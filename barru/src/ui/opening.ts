// Apertura di una busta, come una bustina vera: arriva e rimbalza, al tocco trema e si scalda,
// uno strappo luminoso corre lungo il bordo in alto, la linguetta si stacca e vola via, dalla busta
// esce una colonna di luce del colore della carta migliore, le carte salgono fuori e vengono distribuite.
// Skill usate: natural-motion (anticipazione, rimbalzi, follow-through) e game-feel (scossa, lampo, suoni).
import { PACKS, type PackCard, type PackId } from '../game/packs';
import { RARITY_COLOR, heroById, COPIES_FOR_LEVEL, MAX_LEVEL } from '../game/heroes';
import type { Profile } from '../game/save';
import { heroCard, skinCard } from './cards';
import { h } from './dom';
import { play } from '../audio';
import { reducedMotion } from '../render/motion';

const ORDER = ['comune', 'rara', 'epica', 'leggendaria'] as const;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Scintille, bagliori e stelline disegnate su una tela sopra tutto: niente forme piene. */
class Sparks {
  private ps: { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string; kind: 'glow' | 'streak' | 'star'; g: number; spin: number }[] = [];
  private ctx: CanvasRenderingContext2D;
  private raf = 0;
  private last = performance.now();
  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    const loop = (t: number) => {
      const dt = Math.min(0.05, (t - this.last) / 1000);
      this.last = t;
      this.step(dt);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
  emit(x: number, y: number, o: { n: number; color: string | string[]; speed: number; spread?: number; dir?: number; life?: number; size?: number; kind?: 'glow' | 'streak' | 'star'; g?: number }) {
    const cols = Array.isArray(o.color) ? o.color : [o.color];
    for (let i = 0; i < o.n; i++) {
      const a = (o.dir ?? -Math.PI / 2) + (Math.random() - 0.5) * (o.spread ?? Math.PI * 2);
      const sp = o.speed * (0.35 + Math.random() * 0.65);
      this.ps.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0, max: (o.life ?? 0.9) * (0.6 + Math.random() * 0.6), size: (o.size ?? 3) * (0.6 + Math.random() * 0.8), color: cols[i % cols.length], kind: o.kind ?? 'glow', g: o.g ?? 300, spin: Math.random() * 6 });
    }
    if (this.ps.length > 900) this.ps.splice(0, this.ps.length - 900);
  }
  private step(dt: number) {
    const c = this.canvas;
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (c.width !== Math.round(c.clientWidth * dpr)) {
      c.width = Math.round(c.clientWidth * dpr);
      c.height = Math.round(c.clientHeight * dpr);
    }
    const g = this.ctx;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'lighter';
    this.ps = this.ps.filter((p) => {
      p.life += dt;
      if (p.life >= p.max) return false;
      p.vy += p.g * dt;
      p.vx *= 0.985;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const k = 1 - p.life / p.max;
      g.globalAlpha = Math.min(1, k * 1.6);
      if (p.kind === 'streak') {
        // scintilla allungata nel verso in cui vola
        g.strokeStyle = p.color;
        g.lineWidth = p.size * 0.6;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(p.x, p.y);
        g.lineTo(p.x - p.vx * 0.04, p.y - p.vy * 0.04);
        g.stroke();
      } else if (p.kind === 'star') {
        // stellina a quattro punte che ruota
        const s = p.size * (0.6 + k * 0.6);
        g.save();
        g.translate(p.x, p.y);
        g.rotate(p.spin + p.life * 4);
        g.fillStyle = p.color;
        g.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const r = i % 2 ? s * 0.28 : s * 1.6;
          g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        g.fill();
        g.restore();
      } else {
        const s = p.size * (0.5 + k);
        const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, s * 2.4);
        gr.addColorStop(0, '#ffffff');
        gr.addColorStop(0.25, p.color);
        gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr;
        g.fillRect(p.x - s * 2.4, p.y - s * 2.4, s * 4.8, s * 4.8);
      }
      return true;
    });
    g.globalAlpha = 1;
  }
  stop() {
    cancelAnimationFrame(this.raf);
  }
}

export function openingOverlay(root: HTMLElement, packId: PackId, cards: PackCard[], profile: Profile, onDone: () => void) {
  const pk = PACKS[packId];
  const best = cards.reduce((b, c) => (ORDER.indexOf(c.rarity) > ORDER.indexOf(b) ? c.rarity : b), 'comune' as (typeof ORDER)[number]);
  const bestColor = best === 'comune' ? pk.accent : RARITY_COLOR[best];
  const fast = reducedMotion();
  const T = (ms: number) => (fast ? ms * 0.35 : ms);

  const overlay = h('div', { class: `opening best-${best}`, style: { '--pc': pk.color, '--pa': pk.accent, '--best': bestColor } });
  const stage = h('div', { class: 'opening-stage' });
  const footer = h('div', { class: 'opening-footer' });
  const canvas = h('canvas', { class: 'opening-sparks' }) as HTMLCanvasElement;
  overlay.append(h('div', { class: 'opening-rays' }), stage, footer, canvas);
  root.append(overlay);
  const sparks = new Sparks(canvas);

  // 1. La busta chiusa: corpo e linguetta sono due pezzi, così la linguetta può staccarsi
  const face = () => [h('span', { class: 'pack-foil' }), h('span', { class: 'pack-emblem' }, h('span', null, '✦')), h('span', { class: 'pack-label' }, pk.name), h('span', { class: 'pack-crimp bottom' })];
  const body = h('span', { class: 'pack-body' }, ...face());
  const top = h('span', { class: 'pack-top' }, h('span', { class: 'pack-crimp top' }), h('span', { class: 'pack-notch' }));
  const seam = h('span', { class: 'pack-seam' });
  const tear = h('span', { class: 'pack-tear' });
  const inner = h('span', { class: 'pack-inner' });
  const beam = h('span', { class: 'pack-beam' });
  const pack = h('button', { class: `big-pack pack-${packId}`, type: 'button', 'aria-label': `Apri ${pk.name}` }, beam, inner, body, top, seam, tear);
  const tip = h('p', { class: 'opening-tip' }, 'Tocca per strappare la busta');
  stage.append(pack, tip);

  // arriva dall'alto, schiaccia all'atterraggio e si assesta
  pack.animate(
    [
      { transform: 'translateY(-90vh) rotate(-14deg)', offset: 0 },
      { transform: 'translateY(0) rotate(3deg) scale(1.08, 0.86)', offset: 0.62, easing: 'ease-out' },
      { transform: 'translateY(-3vh) rotate(-2deg) scale(0.96, 1.05)', offset: 0.8 },
      { transform: 'translateY(0) rotate(0) scale(1)', offset: 1 },
    ],
    { duration: T(750), easing: 'cubic-bezier(.5,0,.75,0)' },
  );
  setTimeout(() => {
    play('atterra-busta');
    const r = pack.getBoundingClientRect();
    sparks.emit(r.left + r.width / 2, r.bottom, { n: 18, color: ['#bfae92', pk.accent], speed: 220, spread: Math.PI, dir: -Math.PI / 2, g: 400, size: 3 });
  }, T(460));

  let opened = false;
  pack.addEventListener('click', () => {
    if (opened) return;
    opened = true;
    tip.remove();
    void tearOpen();
  });

  const rect = () => pack.getBoundingClientRect();
  const shake = (el: HTMLElement, ms: number, amp: number) => {
    const kf: Keyframe[] = [];
    for (let i = 0; i <= 10; i++) {
      const a = amp * (i / 10) * (i === 10 ? 0 : 1);
      kf.push({ transform: `translate(${(Math.random() - 0.5) * a}px, ${(Math.random() - 0.5) * a}px) rotate(${(Math.random() - 0.5) * a * 0.4}deg)` });
    }
    return el.animate(kf, { duration: ms, easing: 'linear' });
  };

  async function tearOpen() {
    pack.classList.add('charging');
    // a. la busta trema sempre di più tra le dita e la luce filtra dal bordo
    const charge = T(800);
    pack.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }], { duration: charge, easing: 'ease-in', fill: 'forwards' });
    shake(stage, charge, 6);
    for (let t = 0; t < charge; t += 130) {
      setTimeout(() => {
        play('fruscio');
        const r = rect();
        sparks.emit(r.left + Math.random() * r.width, r.top + r.height * 0.17, { n: 3, color: [bestColor, '#ffffff'], speed: 120, spread: 1.2, g: -30, size: 2.5, life: 0.6 });
      }, t);
    }
    await wait(charge);

    // b. lo strappo corre da sinistra a destra lungo il bordo, con le scintille sulla punta
    pack.classList.add('tearing');
    play('strappo');
    const tearMs = T(650);
    tear.animate([{ width: '0%' }, { width: '100%' }], { duration: tearMs, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'forwards' });
    top.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-4deg) translateY(-2px)' }], { duration: tearMs, easing: 'ease-in', fill: 'forwards' });
    const steps = 12;
    for (let i = 0; i <= steps; i++) {
      setTimeout(() => {
        const r = rect();
        const x = r.left + (r.width * i) / steps;
        sparks.emit(x, r.top + r.height * 0.17, { n: 6, color: [bestColor, '#fff6d0', pk.accent], speed: 260, spread: 1.6, dir: -Math.PI / 2, g: 500, size: 2.4, kind: 'streak', life: 0.55 });
      }, (tearMs * i) / steps);
    }
    shake(stage, tearMs, 4);
    await wait(tearMs);

    // c. la linguetta si stacca e vola via ruotando; dalla busta esce una colonna di luce
    pack.classList.add('open');
    top.animate(
      [
        { transform: 'rotate(-4deg) translateY(-2px)', opacity: 1 },
        { transform: 'translate(10%, -60%) rotate(-24deg)', opacity: 1, offset: 0.3 },
        { transform: 'translate(140%, -260%) rotate(160deg)', opacity: 0 },
      ],
      { duration: T(800), easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'forwards' },
    );
    play('scoppio-busta');
    if (best === 'leggendaria') setTimeout(() => play('leggendaria'), 250);
    else if (best === 'epica') setTimeout(() => play('epica'), 250);
    overlay.classList.add('burst');
    const r = rect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height * 0.17;
    sparks.emit(cx, cy, { n: best === 'leggendaria' ? 90 : best === 'epica' ? 60 : 40, color: [bestColor, '#ffffff', pk.accent], speed: 520, spread: Math.PI * 0.9, dir: -Math.PI / 2, g: 420, size: 3.4, kind: 'streak', life: 1 });
    sparks.emit(cx, cy, { n: 26, color: [bestColor, '#fff6d0'], speed: 300, spread: Math.PI * 1.2, dir: -Math.PI / 2, g: 160, size: 4, kind: 'star', life: 1.4 });
    sparks.emit(cx, cy, { n: 20, color: bestColor, speed: 160, spread: Math.PI * 2, g: -40, size: 6, life: 1.1 });
    shake(stage, T(450), best === 'leggendaria' ? 16 : 9);
    await wait(T(650));

    // d. le carte salgono fuori dalla busta, una dopo l'altra, e la busta cade giù
    const peek = h('span', { class: 'pack-peek' });
    for (let i = 0; i < cards.length; i++) {
      const pc = h('span', { class: `peek-card r-${cards[i].rarity}`, style: { '--rc': RARITY_COLOR[cards[i].rarity] } });
      peek.append(pc);
      pc.animate(
        [
          { transform: 'translateY(60%) rotate(0deg)', opacity: 0 },
          { transform: `translateY(${-52 - i * 7}%) rotate(${(i - (cards.length - 1) / 2) * 7}deg)`, opacity: 1 },
        ],
        { duration: T(520), delay: T(i * 110), easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'forwards' },
      );
      setTimeout(() => play('volo-carta'), T(i * 110));
    }
    pack.append(peek);
    await wait(T(520 + cards.length * 110 + 250));
    pack.animate([{ transform: 'scale(1.06)' }, { transform: 'translateY(70vh) rotate(18deg) scale(0.9)', opacity: 0 }], { duration: T(500), easing: 'cubic-bezier(.5,0,.9,.4)', fill: 'forwards' });
    peek.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-30vh) scale(0.8)', opacity: 0 }], { duration: T(400), easing: 'ease-in', fill: 'forwards' });
    await wait(T(380));
    dealCards();
  }

  // 2. Le carte coperte: arrivano dal basso a ventaglio, si girano al tocco
  function dealCards() {
    stage.textContent = '';
    stage.classList.add('dealt');
    const row = h('div', { class: `deal-row n${cards.length}` });
    stage.append(row);
    let revealed = 0;
    const slots = cards.map((c, i) => {
      const color = RARITY_COLOR[c.rarity];
      const slot = h('div', { class: `deal-slot r-${c.rarity}`, style: { '--rc': color, animationDelay: `${i * 110}ms` } });
      setTimeout(() => play('volo-carta'), i * 110);
      const back = h(
        'button',
        { class: 'card-back', type: 'button', 'aria-label': `Gira la carta ${i + 1}` },
        h('span', { class: 'back-pattern' }),
        h('span', { class: 'back-emblem' }, '✦'),
      );
      slot.append(back);
      const flip = () => {
        if (slot.classList.contains('flipped') || slot.classList.contains('flipping')) return;
        // anticipazione: la carta si solleva e trema un attimo, poi gira
        slot.classList.add('flipping');
        const rare = ORDER.indexOf(c.rarity);
        back.animate(
          [
            { transform: 'translateY(0) scale(1)' },
            { transform: 'translateY(-10px) scale(1.06) rotate(-2deg)', offset: 0.5 },
            { transform: 'translateY(-12px) scale(1.08) rotate(2deg)', offset: 0.8 },
            { transform: 'translateY(-8px) scale(1.05) rotateY(90deg)' },
          ],
          { duration: T(260 + rare * 140), easing: 'ease-in', fill: 'forwards' },
        );
        setTimeout(() => {
          slot.classList.remove('flipping');
          slot.classList.add('flipped');
          back.remove();
          const faceEl = renderFace(c, profile);
          slot.append(faceEl);
          revealed++;
          const sr = slot.getBoundingClientRect();
          const x = sr.left + sr.width / 2;
          const y = sr.top + sr.height * 0.42;
          sparks.emit(x, y, { n: 14 + rare * 18, color: [color, '#ffffff'], speed: 220 + rare * 90, g: 260, size: 2.6, kind: 'streak', life: 0.8 });
          if (rare >= 1) sparks.emit(x, y, { n: 6 + rare * 8, color: [color, '#fff6d0'], speed: 160, g: 60, size: 3.6, kind: 'star', life: 1.2 });
          if (c.rarity === 'leggendaria') {
            play('leggendaria');
            overlay.classList.add('flash-legend');
            shake(stage, 450, 14);
            setTimeout(() => overlay.classList.remove('flash-legend'), 900);
          } else if (c.rarity === 'epica') {
            play('epica');
            shake(stage, 300, 7);
          } else if (c.rarity === 'rara') play('rara');
          else play('carta');
          if (revealed === cards.length) showContinue();
        }, T(260 + rare * 140));
      };
      back.addEventListener('click', flip);
      row.append(slot);
      return flip;
    });
    const all = h(
      'button',
      {
        class: 'btn',
        type: 'button',
        onclick: () => {
          all.remove();
          slots.forEach((f, i) => setTimeout(f, i * 380));
        },
      },
      'Rivela tutte',
    );
    footer.append(all);
  }

  function showContinue() {
    footer.textContent = '';
    if (cards.some((c) => c.kind === 'skin'))
      footer.append(h('p', { class: 'opening-skin-tip' }, 'Le skin nuove si indossano da Collezione › Skin, dall’armadio di casa o da Bisaccia › Equipaggiamento'));
    footer.append(
      h(
        'button',
        {
          class: 'btn primary big',
          type: 'button',
          onclick: () => {
            play('tap');
            overlay.classList.add('leaving');
            setTimeout(() => {
              sparks.stop();
              overlay.remove();
              onDone();
            }, 220);
          },
        },
        'Continua',
      ),
    );
  }
}

function renderFace(c: PackCard, profile: Profile): HTMLElement {
  if (c.kind === 'skin') {
    // una skin si deve capire al volo: titolo grande sopra la carta e cornice luminosa
    const el = skinCard(c.heroId, c.skinId, c.rarity);
    // la striscia trasparente al centro della carta: si capisce che è una skin e la si vede sotto
    el.append(h('span', { class: 'skin-ribbon' }, h('span', null, 'SKIN')));
    const face = wrap(el, `Nuovo aspetto per ${heroById(c.heroId).name}`);
    face.classList.add('face-skin');
    face.prepend(h('b', { class: 'face-head' }, 'NUOVA SKIN!'));
    return face;
  }
  if (c.kind === 'monete') return wrap(h('div', { class: 'card r-comune' }, `+${c.amount} monete`), '');
  const owned = profile.heroes[c.heroId];
  let badge = '';
  let note = '';
  if (c.isNew) {
    badge = 'Nuovo!';
    note = 'Nuovo eroe nella collezione';
  } else if (c.coins) {
    badge = `+${c.coins} monete`;
    note = `Già al livello ${MAX_LEVEL}`;
  } else if (c.levelUp) {
    badge = `Livello ${c.level}!`;
    note = 'Vita e attacco +10%';
  } else {
    badge = '+1 carta';
    note = owned && owned.level < MAX_LEVEL ? `${owned.copies}/${COPIES_FOR_LEVEL[owned.level]} per il livello ${owned.level + 1}` : '';
  }
  const progress = owned ? (owned.level >= MAX_LEVEL ? 1 : owned.copies / COPIES_FOR_LEVEL[owned.level]) : 0;
  const el = heroCard(c.heroId, { skin: 'base', level: c.level, progress, badge });
  el.querySelector('.card-badge')?.classList.add(c.isNew ? 'new' : c.levelUp ? 'up' : 'dup');
  if (c.levelUp) el.classList.add('level-up');
  el.tabIndex = -1;
  return wrap(el, note);
}

function wrap(card: HTMLElement, note: string) {
  return h('div', { class: 'face' }, card, note ? h('p', { class: 'face-note' }, note) : null);
}
