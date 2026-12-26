/** Un albero che cade, come un'asta incernierata al ceppo: parte piano, si strappano le fibre, accelera, l'aria frena la chioma, rimbalza appena. */
export interface Piega { /** inclinazione */ an: number; /** velocità */ w: number; /** quanto legno tiene ancora, da 1 a 0 */ fibre: number; /** ha toccato terra */ giu: boolean; /** da quanto è fermo */ fermo: number; /** la cima resta indietro e poi frusta */ onda: number; vo: number; t: number }
export const inPiedi = (): Piega => ({ an: 0.022, w: 0.026, fibre: 1, giu: false, fermo: 0, onda: 0, vo: 0, t: 0 });
/** Un passo di tempo. H = altezza, fine = inclinazione a cui il tronco poggia. Dice con che forza ha battuto, 0 se no. */
export function cade(c: Piega, dt: number, H: number, fine: number): number {
  let urto = 0; c.t += dt; for (let r = dt; r > 1e-6; r -= 1 / 120) { const d = Math.min(r, 1 / 120), g = (1.5 * 9.81) / H; c.fibre = Math.max(0, 1 - Math.max(0, c.an - 0.02) / 0.4); const a = g * Math.sin(c.an) * (1 - 0.62 * c.fibre) - (0.34 + 0.012 * H) * c.w * Math.abs(c.w); c.w += a * d; c.an += c.w * d;
    if (c.an >= fine) { c.an = fine; const v = c.w; c.w = v > 0.12 ? -v * 0.17 : 0; if (!c.giu || v > 0.2) urto = Math.max(urto, v); if (!c.giu) c.vo += v * 1.5; c.giu = true; } if (c.giu && Math.abs(c.w) < 0.05 && fine - c.an < 0.02) c.fermo += d;
    c.vo += (-(c.onda + (c.giu ? 0 : a * 0.05 + c.w * 0.035)) * 46 - c.vo * 3.4) * d; c.onda += c.vo * d; }
  return urto;
}
