// Movimento naturale: molle fisiche, cadute con gravità e rimbalzi, oscillazioni smorzate.
// Ogni funzione simula il moto passo passo e restituisce fotogrammi per element.animate(),
// così il movimento ha l'inerzia e l'elasticità di un oggetto vero (non una curva fissa).
import { getState } from './store';

export type Frames = { keyframes: Keyframe[]; duration: number };

const STEP = 1 / 240; // passo di simulazione (s)
const FRAME = 1 / 60; // un fotogramma ogni 1/60 s

export function motionOn() {
  return getState().core.settings.anim !== false && !matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/** Molla smorzata da 0 a 1: `at(p)` riceve la posizione (che può superare 1) e dà il fotogramma. */
export function spring(at: (p: number) => Keyframe, { stiffness = 180, damping = 14, mass = 1, velocity = 0, max = 2.5 } = {}): Frames {
  let x = 0, v = velocity, t = 0, next = 0;
  const vals: number[] = [];
  while (t < max) {
    if (t >= next) { vals.push(x); next += FRAME; }
    const a = (-stiffness * (x - 1) - damping * v) / mass;
    v += a * STEP; x += v * STEP; t += STEP;
    if (t > 0.1 && Math.abs(x - 1) < 0.0015 && Math.abs(v) < 0.01) break;
  }
  vals.push(1);
  return frames(vals.map(at));
}

/** Caduta con gravità e rimbalzi; allo schiacciamento al suolo segue l'allungamento. */
export function bounceDrop(height: number, { restitution = 0.42, gravity = 3200, spin = -300 } = {}): Frames {
  let y = -height, v = 0, t = 0, next = 0, bounces = 0, squash = 0;
  const out: Keyframe[] = [];
  while (bounces < 4 && t < 3) {
    if (t >= next) {
      const stretch = Math.min(0.18, Math.abs(v) / 9000);
      const sx = 1 - stretch + squash * 0.22, sy = 1 + stretch - squash * 0.3;
      out.push({ transform: `translateY(${y.toFixed(1)}px) rotate(${(spin * Math.max(0, -y) / height).toFixed(1)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})` });
      next += FRAME;
      squash *= 0.6;
    }
    v += gravity * STEP; y += v * STEP; t += STEP;
    if (y >= 0 && v > 0) {
      y = 0; squash = Math.min(1, v / 1800); v = -v * restitution; bounces++;
      if (Math.abs(v) < 120) break;
    }
  }
  for (let i = 0; i < 6; i++) { squash *= 0.55; out.push({ transform: `translateY(0px) rotate(0deg) scale(${(1 + squash * 0.22).toFixed(3)}, ${(1 - squash * 0.3).toFixed(3)})` }); }
  out.push({ transform: 'translateY(0px) rotate(0deg) scale(1, 1)' });
  return frames(out);
}

/** Tremolio: anticipazione (si schiaccia e si piega dall'altra parte), saltello, oscillazione smorzata. */
export function wobble(amp: number, dir: 1 | -1, hop: number, ms = 650): Frames {
  const n = Math.round(ms / 1000 / FRAME);
  const out: Keyframe[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    let rot = 0, y = 0, sx = 1, sy = 1;
    if (t < 0.15) { // anticipazione
      const k = Math.sin((t / 0.15) * Math.PI / 2);
      rot = -dir * amp * 0.25 * k; sx = 1 + 0.07 * k; sy = 1 - 0.09 * k;
    } else {
      const u = (t - 0.15) / 0.85;
      rot = dir * amp * (Math.exp(-4.2 * u) * Math.sin(u * Math.PI * 3.2) * 1.4 - 0.25 * Math.exp(-u * 30));
      const h = u < 0.35 ? Math.sin((u / 0.35) * Math.PI) : 0;
      y = -hop * h;
      const land = u > 0.33 && u < 0.5 ? Math.sin(((u - 0.33) / 0.17) * Math.PI) : 0;
      sx = 1 - 0.05 * h + 0.06 * land; sy = 1 + 0.07 * h - 0.08 * land;
    }
    out.push({ transform: `translateY(${y.toFixed(1)}px) rotate(${rot.toFixed(2)}deg) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})` });
  }
  return frames(out);
}

/** Lancio con gravità (per le due metà della capsula): parte con velocità (vx, vy) e ruota. */
export function toss(vx: number, vy: number, spin: number, ms = 900, gravity = 2600): Frames {
  const out: Keyframe[] = [];
  const n = Math.round(ms / 1000 / FRAME);
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * (ms / 1000);
    const x = vx * t, y = vy * t + 0.5 * gravity * t * t;
    out.push({ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(spin * t).toFixed(1)}deg)`, opacity: String(Math.max(0, 1 - Math.pow(i / n, 3))) });
  }
  return frames(out);
}

/** Tremito di carica: vibrazione che cresce, con la capsula che sale ruotando sempre più veloce. */
export function charge(ms: number, rise: number): Frames {
  const n = Math.round(ms / 1000 / FRAME);
  const out: Keyframe[] = [];
  let ang = 0;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const ease = 1 - Math.pow(1 - t, 3);
    ang += 2 + 46 * t * t; // accelera
    const j = (1.5 + 6 * t * t) * (i % 2 ? 1 : -1);
    const s = 1 + 0.18 * ease + (t > 0.85 ? 0.12 * Math.sin(((t - 0.85) / 0.15) * Math.PI) : 0);
    out.push({ transform: `translate(${j.toFixed(1)}px, ${(-rise * ease + j * 0.4).toFixed(1)}px) rotate(${ang.toFixed(1)}deg) scale(${s.toFixed(3)})` });
  }
  return frames(out);
}

function frames(list: Keyframe[]): Frames {
  const last = list.length - 1 || 1;
  return { keyframes: list.map((k, i) => ({ ...k, offset: i / last })), duration: Math.round(last * FRAME * 1000) };
}

/** Avvia i fotogrammi su un elemento (se le animazioni sono attive). */
export function run(el: Element | null | undefined, f: Frames, opts: KeyframeAnimationOptions = {}) {
  if (!el || !motionOn()) return null;
  return (el as HTMLElement).animate(f.keyframes, { duration: f.duration, easing: 'linear', fill: 'both', ...opts });
}
