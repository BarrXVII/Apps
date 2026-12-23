/**
 * Curve di movimento (skill natural-motion): niente movimenti lineari o simmetrici.
 * Tutte le funzioni prendono t in [0, 1] e restituiscono 0 → 1.
 */
export const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);
export const easeOutCubic = (t: number) => 1 - (1 - clamp01(t)) ** 3;
export const easeOutQuad = (t: number) => 1 - (1 - clamp01(t)) ** 2;
export const easeInQuad = (t: number) => clamp01(t) ** 2;
export const easeInOutSine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp01(t));
/** arriva con un piccolo rimbalzo oltre la meta */
export const backOut = (t: number, s = 1.7) => {
  const x = clamp01(t) - 1;
  return 1 + (s + 1) * x * x * x + s * x * x;
};

/**
 * Inviluppo di un colpo: anticipazione lenta, colpo rapido, ritorno morbido.
 * - antic: 0 → 1 → 0 durante la carica (il corpo si ritrae)
 * - atk:   0 durante la carica, scatta a 1 col colpo, poi torna a 0 piano
 * - snap:  picco breve proprio durante il colpo (per lo stretch)
 */
export function swing(ap: number, windup = 0.2, strike = 0.3) {
  if (ap >= 1) return { antic: 0, atk: 0, snap: 0 };
  if (ap < windup) {
    const k = ap / windup;
    return { antic: easeInOutSine(k), atk: 0, snap: 0 };
  }
  if (ap < windup + strike) {
    const k = (ap - windup) / strike;
    return { antic: 1 - easeOutQuad(k * 2), atk: easeOutQuad(k), snap: Math.sin(Math.PI * k) };
  }
  const k = (ap - windup - strike) / (1 - windup - strike);
  return { antic: 0, atk: 1 - easeInOutSine(k), snap: 0 };
}

/**
 * Contraccolpo con assestamento: scatto all'indietro, poi un piccolo
 * rimbalzo oltre la posizione di riposo (follow-through). p va da 0 (colpito ora) a 1.
 */
export const recoilCurve = (p: number) => {
  const k = clamp01(p);
  return (1 - k) ** 2 * Math.cos(k * Math.PI * 1.6);
};

/** Ha senso ridurre il movimento? (impostazione del sistema) */
export const reducedMotion = () =>
  typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
