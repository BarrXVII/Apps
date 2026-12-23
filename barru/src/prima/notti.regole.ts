// Quando scende la Nebbia, e quanto durano i fuochi. Conti puri.
import type { Profile } from '../game/save';
export const DURATA = 150;
/** quanto regge un braciere senza che nessuno lo ravvivi */
export const TIENE = 62;
export function notteDiNebbia(p: Profile, giorno: number): boolean {
  if (p.scelta === 'libera') return false;
  if (p.quests['pietra-canta']?.s !== 'fatta') return false;
  // chi ha svegliato troppo il Gigante se la chiama addosso
  if ((p.gigante?.nebbia ?? 0) >= 100) return true;
  // la prima arriva presto, se Gino l'ha chiesta
  if (p.quests.fuochi?.s === 'attiva') return true;
  return (giorno * 7 + 2) % 3 === 0;
}
/** quanto si consuma un fuoco in `dt` secondi, con `vicini` mostri addosso */
export const consumo = (dt: number, vicini: number) => (dt / TIENE) * (1 + Math.min(4, vicini) * 0.9);
