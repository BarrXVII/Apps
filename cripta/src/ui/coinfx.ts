/**
 * Monete che si spendono (e si guadagnano) si vedono: volano dalla borsa a quello che compri,
 * il contatore scende rotolando con un "-N" rosso e la merce si accende quando arrivano.
 * Principi di `natural-motion`: anticipazione (la moneta salta su prima di partire), archi,
 * easing in uscita, overlap (partono sfalsate) e squash all'arrivo.
 */
import { play } from '../audio';
import { coinIcon, fmt, h } from './dom';

const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Il contatore scende (o sale) rotolando dal vecchio al nuovo valore. */
export function rollCounter(el: HTMLElement, from: number, to: number, ms = 650, prefix?: () => Node) {
  const t0 = performance.now();
  const write = (v: number) => {
    el.textContent = '';
    if (prefix) el.append(prefix(), ` ${fmt(v)}`);
    else el.textContent = fmt(v);
  };
  if (reduce() || from === to) return write(to);
  const step = (now: number) => {
    const k = Math.min(1, (now - t0) / ms);
    const e = 1 - Math.pow(1 - k, 3);
    write(Math.round(from + (to - from) * e));
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/** "-120" rosso (o "+120" oro) che salta su dal contatore e sfuma, e il contatore sobbalza. */
export function deltaPop(anchor: HTMLElement, delta: number) {
  if (!delta) return;
  const r = anchor.getBoundingClientRect();
  const el = h('span', { class: `coin-delta ${delta < 0 ? 'spend' : 'gain'}` }, `${delta < 0 ? '−' : '+'}${fmt(Math.abs(delta))}`);
  el.style.left = `${r.left + r.width / 2}px`;
  el.style.top = `${r.top + r.height}px`;
  document.body.append(el);
  el.animate(
    [
      { transform: 'translate(-50%, 0) scale(0.4)', opacity: 0 },
      { transform: 'translate(-50%, -6px) scale(1.25)', opacity: 1, offset: 0.18 },
      { transform: 'translate(-50%, -10px) scale(1)', opacity: 1, offset: 0.5 },
      { transform: 'translate(-50%, -30px) scale(0.9)', opacity: 0 },
    ],
    { duration: reduce() ? 900 : 1500, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  ).onfinish = () => el.remove();
  anchor.classList.remove('coin-hit-spend', 'coin-hit-gain');
  void anchor.offsetWidth;
  anchor.classList.add(delta < 0 ? 'coin-hit-spend' : 'coin-hit-gain');
}

/** Scintille d'oro attorno a un punto (all'arrivo delle monete). */
function sparks(x: number, y: number, n: number) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
    const d = 22 + Math.random() * 34;
    const s = h('span', { class: `coin-spark${i % 3 === 0 ? ' star' : ''}` });
    s.style.left = `${x}px`;
    s.style.top = `${y}px`;
    document.body.append(s);
    s.animate(
      [
        { transform: 'translate(-50%,-50%) scale(1.4) rotate(0deg)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d - 10}px)) scale(0.2) rotate(${90 + Math.random() * 180}deg)`, opacity: 0 },
      ],
      { duration: 520 + Math.random() * 280, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    ).onfinish = () => s.remove();
  }
}

/**
 * Spesa: le monete partono dal contatore e volano in arco fino a ciò che hai comprato.
 * `to` può mancare (spesa senza un oggetto da colpire): allora cadono e si dissolvono.
 */
export function spendCoins(from: HTMLElement, to: HTMLElement | null, amount: number) {
  if (amount <= 0) return;
  const a = from.getBoundingClientRect();
  const b = to?.getBoundingClientRect();
  const ax = a.left + a.width / 2;
  const ay = a.top + a.height / 2;
  const bx = b ? b.left + b.width / 2 : ax;
  const by = b ? b.top + b.height / 2 : ay + 80;
  const n = reduce() ? 1 : Math.max(3, Math.min(14, Math.round(3 + Math.sqrt(amount) / 3)));
  play('moneta');
  let landed = 0;
  for (let i = 0; i < n; i++) {
    const c = h('span', { class: 'fly-coin' }, coinIcon());
    c.style.left = `${ax}px`;
    c.style.top = `${ay}px`;
    document.body.append(c);
    const jx = (Math.random() - 0.5) * 26;
    const lift = 40 + Math.random() * 50;
    const mx = (ax + bx) / 2 + jx;
    const my = Math.min(ay, by) - lift;
    const ex = bx - ax + (Math.random() - 0.5) * 18;
    const ey = by - ay + (Math.random() - 0.5) * 10;
    const spin = (Math.random() < 0.5 ? -1 : 1) * (360 + Math.random() * 360);
    const anim = c.animate(
      [
        { transform: 'translate(-50%,-50%) scale(0.6) rotate(0deg)', opacity: 0 },
        // anticipazione: un saltello prima di partire
        { transform: `translate(calc(-50% + ${jx * 0.3}px), calc(-50% - 14px)) scale(1.15, 0.9) rotate(${spin * 0.08}deg)`, opacity: 1, offset: 0.14 },
        { transform: `translate(calc(-50% + ${mx - ax}px), calc(-50% + ${my - ay}px)) scale(1.05) rotate(${spin * 0.55}deg)`, opacity: 1, offset: 0.55 },
        // squash all'arrivo
        { transform: `translate(calc(-50% + ${ex}px), calc(-50% + ${ey}px)) scale(1.25, 0.7) rotate(${spin}deg)`, opacity: 1, offset: 0.92 },
        { transform: `translate(calc(-50% + ${ex}px), calc(-50% + ${ey}px)) scale(0.2) rotate(${spin}deg)`, opacity: 0 },
      ],
      { duration: reduce() ? 300 : 620 + Math.random() * 160, delay: i * 55, easing: 'cubic-bezier(0.45, 0, 0.25, 1)', fill: 'backwards' },
    );
    anim.onfinish = () => {
      c.remove();
      landed++;
      if (landed % 3 === 1) play('moneta');
      if (landed === n) {
        sparks(bx, by, reduce() ? 0 : 14);
        if (to) {
          to.classList.remove('coin-paid');
          void to.offsetWidth;
          to.classList.add('coin-paid');
        }
      }
    };
  }
}
