import { fishValue, reconcileBag, type Catch } from '../game/fish';
import type { Profile } from '../game/save';
export { fishValue };
export const reconcileCesta = (p: Profile): Catch[] => reconcileBag(p.cesta ?? [], p.inv);
