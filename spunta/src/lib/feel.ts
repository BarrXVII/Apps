// Suoni brevi (sintetizzati, nessun file) e vibrazione.
import { getState } from './store';

let ctx: AudioContext | null = null;
function ac() {
  if (!ctx) {
    const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.12) {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime + start);
  g.gain.setValueAtTime(0, c.currentTime + start);
  g.gain.linearRampToValueAtTime(vol, c.currentTime + start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + start);
  o.stop(c.currentTime + start + dur + 0.05);
}

function sweep(from: number, to: number, dur: number, vol: number) {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(from, c.currentTime);
  o.frequency.exponentialRampToValueAtTime(to, c.currentTime + dur);
  g.gain.setValueAtTime(vol, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g).connect(c.destination);
  o.start();
  o.stop(c.currentTime + dur + 0.05);
}

/** Nota che scivola da un'altezza all'altra, passando per `mid` se c'è: il fischio di Pippo. */
function glide(pts: number[], start: number, dur: number, vol = 0.05) {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  const t0 = c.currentTime + start;
  o.type = 'sine';
  o.frequency.setValueAtTime(pts[0], t0);
  pts.slice(1).forEach((f, i) => o.frequency.exponentialRampToValueAtTime(f, t0 + (dur * (i + 1)) / (pts.length - 1)));
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.03);
  g.gain.setValueAtTime(vol, t0 + dur * 0.8);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}
/** I fischi di Pippo: ne sceglie uno a caso. */
const TUNES: [number[], number, number][][] = [
  [[[1300, 2600], 0, 0.2], [[1400, 2500, 1100], 0.32, 0.5]],
  [[[2000, 2500], 0, 0.1], [[2100, 2600], 0.14, 0.1], [[2000, 2800], 0.28, 0.12], [[2600, 1800], 0.46, 0.25]],
  [[[1500, 1900], 0, 0.15], [[1700, 2200], 0.2, 0.15], [[2000, 2600], 0.4, 0.18], [[2600, 2300, 2900], 0.64, 0.35]],
  [[[2400, 1500], 0, 0.22], [[2400, 1500], 0.3, 0.22], [[1500, 2700], 0.62, 0.3]],
];

/** Fa tremare un elemento (di solito tutto lo schermo). Intensità 0–3. */
// Scossa a "trauma" (skill game-feel): ogni evento aggiunge trauma, che cala da solo nel tempo;
// lo spostamento è trauma² per somme di seni (non un rumore casuale), così i colpi piccoli
// quasi non si sentono, quelli grandi si sentono tanto, e la scossa finisce sempre a riposo.
const TRAUMA = new WeakMap<HTMLElement, { t: number; last: number; time: number; raf: number }>();
export function shake(el: Element | null, level: number) {
  if (!el || level <= 0 || getState().core.settings.anim === false || matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const h = el as HTMLElement;
  const add = [0, 0.22, 0.45, 0.8][Math.min(3, level)];
  const st = TRAUMA.get(h) ?? { t: 0, last: performance.now(), time: Math.random() * 100, raf: 0 };
  st.t = Math.min(1, st.t + add);
  TRAUMA.set(h, st);
  if (st.raf) return;
  st.last = performance.now();
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - st.last) / 1000);
    st.last = now;
    st.t = Math.max(0, st.t - 1.4 * dt);
    st.time += dt * 30;
    const k = st.t * st.t;
    if (k <= 0.0001) { h.style.transform = ''; st.raf = 0; return; }
    const x = 14 * k * (0.6 * Math.sin(st.time * 1.7) + 0.4 * Math.sin(st.time * 3.1 + 1.3));
    const y = 10 * k * (0.6 * Math.sin(st.time * 2.3 + 0.7) + 0.4 * Math.sin(st.time * 4.1));
    const r = 1.6 * k * Math.sin(st.time * 1.1 + 2);
    h.style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${r.toFixed(2)}deg)`;
    st.raf = requestAnimationFrame(tick);
  };
  st.raf = requestAnimationFrame(tick);
}

/** Fermo immagine (hit-stop): mette in pausa le animazioni di un elemento per un attimo. */
export function hitStop(el: Element | null, ms: number) {
  if (!el || ms <= 0 || getState().core.settings.anim === false) return;
  const list = el.getAnimations({ subtree: true }).filter((a) => a.playState === 'running');
  list.forEach((a) => a.pause());
  setTimeout(() => list.forEach((a) => { try { a.play(); } catch { /* finita */ } }), ms);
}

export type Sound = 'tick' | 'pop' | 'success' | 'coin' | 'water' | 'reveal' | 'legendary' | 'level' | 'error' | 'boom' | 'sparkle' | 'rumble' | 'chirp' | 'whistle';

export function play(s: Sound) {
  const st = getState().core.settings;
  // Il verso di Pippo non vibra: parla anche da solo, senza che tu tocchi lo schermo.
  if (st.haptics && s !== 'chirp' && s !== 'whistle' && 'vibrate' in navigator) {
    const pat: Record<Sound, number | number[]> = { tick: 8, pop: 15, success: [20, 40, 30], coin: 12, water: 10, reveal: [30, 30, 60], legendary: [40, 40, 40, 40, 120], level: [30, 60, 30, 60, 90], error: [60, 40, 60], boom: [80, 30, 40], sparkle: 10, rumble: [15, 30, 15, 30, 15], chirp: [8, 40, 8], whistle: 0 };
    try {
      navigator.vibrate(pat[s]);
    } catch {
      /* */
    }
  }
  if (!st.sounds) return;
  try {
    switch (s) {
      case 'tick': tone(1200, 0, 0.04, 'square', 0.03); break;
      case 'pop': tone(500, 0, 0.08, 'sine', 0.15); tone(900, 0.03, 0.06, 'sine', 0.08); break;
      case 'success': tone(660, 0, 0.12); tone(880, 0.09, 0.12); tone(1320, 0.18, 0.2); break;
      case 'coin': tone(988, 0, 0.08, 'square', 0.05); tone(1319, 0.07, 0.25, 'square', 0.05); break;
      case 'water': tone(300, 0, 0.15, 'sine', 0.1); tone(520, 0.05, 0.12, 'sine', 0.06); break;
      case 'reveal': [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.25, 'triangle', 0.09)); break;
      case 'legendary': [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, i * 0.08, 0.5, 'triangle', 0.1)); break;
      case 'level': [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.1, 0.3, 'sawtooth', 0.04)); break;
      case 'error': tone(200, 0, 0.15, 'square', 0.05); break;
      case 'boom': sweep(220, 40, 0.45, 0.25); tone(880, 0.02, 0.3, 'triangle', 0.06); break;
      case 'sparkle': [1568, 2093, 2637].forEach((f, i) => tone(f, i * 0.05, 0.18, 'sine', 0.05)); break;
      case 'rumble': sweep(90, 60, 0.25, 0.12); break;
      case 'whistle': TUNES[Math.floor(Math.random() * TUNES.length)].forEach(([pts, at, d]) => glide(pts, at, d)); break;
      case 'chirp': tone(2300, 0, 0.06, 'sine', 0.05); tone(2900, 0.08, 0.07, 'sine', 0.05); tone(2500, 0.18, 0.09, 'sine', 0.04); break;
    }
  } catch {
    /* audio non disponibile */
  }
}

/** Coriandoli su un canvas temporaneo. */
export function confetti(opts: { x?: number; y?: number; count?: number; colors?: string[] } = {}) {
  if (getState().core.settings.anim === false || matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const cv = document.createElement('canvas');
  cv.className = 'confetti-canvas';
  const dpr = Math.min(2, devicePixelRatio || 1);
  cv.width = innerWidth * dpr;
  cv.height = innerHeight * dpr;
  document.body.appendChild(cv);
  const g = cv.getContext('2d')!;
  g.scale(dpr, dpr);
  const css = getComputedStyle(document.documentElement);
  const colors = opts.colors ?? [css.getPropertyValue('--accent'), css.getPropertyValue('--accent-2'), '#ffd43b', '#69db7c', '#4dabf7'];
  const x0 = opts.x ?? innerWidth / 2, y0 = opts.y ?? innerHeight / 3;
  const parts = Array.from({ length: opts.count ?? 90 }, () => {
    const a = Math.random() * Math.PI * 2, v = 4 + Math.random() * 8;
    return { x: x0, y: y0, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.4, w: 6 + Math.random() * 6, h: 4 + Math.random() * 4, c: colors[(Math.random() * colors.length) | 0], life: 0 };
  });
  let frame = 0;
  const step = () => {
    g.clearRect(0, 0, innerWidth, innerHeight);
    for (const p of parts) {
      p.vy += 0.28; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.globalAlpha = Math.max(0, 1 - frame / 110);
      g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore();
    }
    if (++frame < 110) requestAnimationFrame(step);
    else cv.remove();
  };
  requestAnimationFrame(step);
}
