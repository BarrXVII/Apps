// Le magie dell'albero: ognuna ha il suo segno e il suo riposo. Per lanciarle si presta un attimo
// al motore il posto della seconda abilità, poi lo si rimette com'era.
import type { World } from '../game/combat';
import { TECHNIQUES, type Ability } from '../game/heroes';
import { ARTE_DI, type Arte } from './albero';
import type { Segno } from './rune';

class Arti {
  /** magie imparate */
  sapute: Arte[] = [];
  private riposo: Record<string, number> = {};
  private prestito: { ab: Ability | null; cd: number; t: number } | null = null;
  di(s: Segno): Arte | null {
    const a = ARTE_DI[s];
    return a && this.sapute.includes(a) ? a : null;
  }
  resta(id: string) {
    return this.riposo[id] ?? 0;
  }
  lancia(w: World, a: Arte) {
    const s = w.team[w.active];
    if (this.prestito || !w.canUseSkill(0) && s.skillCd <= 0) return false;
    this.prestito = { ab: s.skill2, cd: s.skillCd2, t: 0 };
    s.skill2 = { ...TECHNIQUES[a.id], name: a.name };
    s.skillCd2 = 0;
    if (!w.useSkill(1)) return this.rendi(w), false;
    this.riposo[a.id] = a.cd * (1 - (s.tal?.cdr ?? 0));
    return true;
  }
  private rendi(w: World) {
    const p = this.prestito, s = w.team[w.active];
    this.prestito = null;
    if (!p) return;
    s.skill2 = p.ab;
    s.skillCd2 = Math.max(0, p.cd - p.t);
  }
  passo(w: World, dt: number) {
    for (const k in this.riposo) this.riposo[k] = Math.max(0, this.riposo[k] - dt);
    if (!this.prestito) return;
    this.prestito.t += dt;
    if (!w.hero.cast) this.rendi(w);
  }
}
export const arti = new Arti();
