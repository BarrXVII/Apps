// Animazioni "vive": onda e vibrazione al tocco, comparsa allo scorrimento, festeggiamenti.
// Tutto si spegne con Aspetto → Animazioni o con "Riduci movimento" del telefono.
import type { Motion } from './types';

let motion: Motion = { buttons: true, haptics: true, reveal: true, celebrate: true, transitions: true };
let master = true;

const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
export const motionOn = (k: keyof Motion) => master && motion[k] && (k === 'haptics' || !reduced());

export function setMotion(on: boolean, m: Motion) {
  master = on;
  motion = m;
  const root = document.documentElement;
  for (const k of Object.keys(m) as (keyof Motion)[]) root.dataset[`m${k[0].toUpperCase()}${k.slice(1)}`] = motionOn(k) ? 'on' : 'off';
}

export function haptic(ms = 8) {
  if (motionOn('haptics')) navigator.vibrate?.(ms);
}

const TAPPABLE = 'button, .tile-btn, .chip, [role="switch"]';

/** Onda di colore dove si tocca + vibrazione leggera. Un solo ascoltatore per tutta l'app. */
export function installTapEffects() {
  const onDown = (ev: PointerEvent) => {
    const el = (ev.target as HTMLElement | null)?.closest?.(TAPPABLE) as HTMLElement | null;
    if (!el || (el as HTMLButtonElement).disabled) return;
    haptic();
    if (!motionOn('buttons') || el.closest('.no-ripple')) return;
    const r = el.getBoundingClientRect();
    if (r.width > 520 || r.height > 260) return;
    const size = Math.max(r.width, r.height) * 2;
    const dot = document.createElement('span');
    dot.className = 'ripple';
    dot.style.cssText = `width:${size}px;height:${size}px;left:${ev.clientX - r.left - size / 2}px;top:${ev.clientY - r.top - size / 2}px`;
    if (getComputedStyle(el).position === 'static') el.classList.add('ripple-host');
    el.appendChild(dot);
    setTimeout(() => dot.remove(), 600);
  };
  document.addEventListener('pointerdown', onDown, { passive: true });
  return () => document.removeEventListener('pointerdown', onDown);
}

const REVEAL = '.content .card, .content .tile, .content .insight, .content .widget, .content .stat-card, .content .section-title, .content .chart-card';

/** Card che entrano con un piccolo rimbalzo quando arrivano sullo schermo. */
export function installReveal(root: HTMLElement) {
  if (!('IntersectionObserver' in window)) return () => {};
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    },
    { rootMargin: '0px 0px -6% 0px', threshold: 0.05 }
  );
  const scan = () => {
    if (!motionOn('reveal')) return;
    let n = 0;
    root.querySelectorAll<HTMLElement>(REVEAL).forEach((el) => {
      if (el.dataset.rv) return;
      el.dataset.rv = '1';
      const r = el.getBoundingClientRect();
      // Quello già visibile entra subito, a cascata; il resto quando ci arrivi.
      if (r.top < window.innerHeight) el.style.setProperty('--rv-delay', `${Math.min(n++, 8) * 45}ms`);
      el.classList.add('rv');
      io.observe(el);
    });
  };
  scan();
  const mo = new MutationObserver(scan);
  mo.observe(root, { childList: true, subtree: true });
  return () => {
    mo.disconnect();
    io.disconnect();
  };
}

export type CelebrateKind = 'confetti' | 'hearts' | 'stars' | 'flowers';

const SETS: Record<CelebrateKind, string[]> = {
  confetti: ['🎉', '✨', '🎊', '💖', '⭐'],
  hearts: ['💖', '💗', '💕', '🩷', '✨'],
  stars: ['⭐', '🌟', '✨', '💫', '🌙'],
  flowers: ['🌸', '🌷', '🌼', '💮', '✨'],
};

/** Pioggia di coriandoli, cuori o stelline. Si ferma da sola. */
export function celebrate(kind: CelebrateKind = 'confetti', count = 26) {
  if (!motionOn('celebrate')) return;
  haptic(20);
  const layer = document.createElement('div');
  layer.className = 'celebrate';
  layer.setAttribute('aria-hidden', 'true');
  const set = SETS[kind];
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    p.textContent = set[i % set.length];
    const x = 50 + (Math.random() - 0.5) * 30;
    p.style.cssText = `left:${x}vw;--dx:${(Math.random() - 0.5) * 90}vw;--dy:${-(35 + Math.random() * 45)}vh;--rot:${(Math.random() - 0.5) * 720}deg;--d:${0.9 + Math.random() * 0.8}s;--s:${0.8 + Math.random() * 0.9};animation-delay:${Math.random() * 0.15}s`;
    layer.appendChild(p);
  }
  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 2200);
}
