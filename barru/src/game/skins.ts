// Le skin appena trovate restano segnate "Nuova!" finché non le guardi: così si ritrovano
// subito nella collezione, nell'armadio di casa e nella schermata dell'equipaggiamento.
import type { Profile } from './save';

const key = (heroId: string, skinId: string) => `${heroId}:${skinId}`;

/** Una skin appena presa: la segna come nuova. */
export function markNewSkin(p: Profile, heroId: string, skinId: string) {
  const list = (p.skinNuove ??= []);
  const k = key(heroId, skinId);
  if (!list.includes(k)) list.push(k);
}

export function isNewSkin(p: Profile, heroId: string, skinId: string): boolean {
  return !!p.skinNuove?.includes(key(heroId, skinId));
}

/** Quante skin nuove: di un eroe, o di tutti. */
export function newSkinCount(p: Profile, heroId?: string): number {
  return (p.skinNuove ?? []).filter((k) => !heroId || k.startsWith(heroId + ':')).length;
}

/** L'eroe è stato guardato: le sue skin non sono più nuove. */
export function seenSkins(p: Profile, heroId: string) {
  if (p.skinNuove) p.skinNuove = p.skinNuove.filter((k) => !k.startsWith(heroId + ':'));
}
