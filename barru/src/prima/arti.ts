// Le magie dell'albero: ognuna ha il suo segno e il suo riposo. Per lanciarle si presta un attimo
// al motore il posto della seconda abilità, poi lo si rimette com'era.
import type { World } from '../game/combat';
import { TECHNIQUES, type Ability } from '../game/heroes';
import { ARTE_DI, type Arte } from './albero';
import type { Combo } from './combo';
import { RIPOSO } from './combo';
import type { Segno } from './rune';

export class Arti {
  /** chi si è unito non muove il mondo: la magia la lancia chi ospita */
  remoto: ((tecnica: string, name: string, forza: number) => void) | null = null;
  /** magie imparate */
  sapute: Arte[] = [];
  private riposo: Record<string, number> = {};
  private prestito: { ab: Ability | null; cd: number; t: number; atk: number } | null = null;
  di(s: Segno): Arte | null {
    const a = ARTE_DI[s];
    return a && this.sapute.includes(a) ? a : null;
  }
  resta(id: string) {
    return this.riposo[id] ?? 0;
  }
  /** nel ricordo le magie non riposano */
  sveglia() {
    this.riposo = {};
  }
  combo(w: World, c: Combo) {
    return this.manda(w, `combo:${c.id}`, c.tecnica, c.name, RIPOSO, c.forza);
  }
  lancia(w: World, a: Arte) {
    return this.manda(w, a.id, a.id, a.name, a.cd, 1);
  }
  /** la magia dell'amico, chiesta dal suo telefono */
  perAmico(w: World, tecnica: string, name: string, forza: number) {
    if (Object.hasOwn(TECHNIQUES, tecnica)) this.manda(w, 'amico', tecnica, name.slice(0, 40), 0, Math.max(1, Math.min(2.5, forza || 1)));
  }
  private manda(w: World, chiave: string, tecnica: string, name: string, cd: number, forza: number) {
    const s = w.team[w.active];
    if (this.coda) (this.coda.u.atk = this.coda.atk), (this.coda = null);
    if (this.prestito || !w.canUseSkill(0) && s.skillCd <= 0) return false;
    if (this.remoto) {
      this.remoto(tecnica, name, forza);
      this.riposo[chiave] = cd * (1 - (s.tal?.cdr ?? 0));
      return true;
    }
    this.prestito = { ab: s.skill2, cd: s.skillCd2, t: 0, atk: w.hero.atk };
    w.hero.atk *= forza;
    s.skill2 = { ...TECHNIQUES[tecnica], name };
    s.skillCd2 = 0;
    if (!w.useSkill(1)) return this.rendi(w), false;
    this.riposo[chiave] = cd * (1 - (s.tal?.cdr ?? 0));
    return true;
  }
  private rendi(w: World) {
    const p = this.prestito, s = w.team[w.active];
    this.prestito = null;
    if (!p) return;
    s.skill2 = p.ab;
    // i colpi che cadono un attimo dopo tengono ancora la forza
    this.coda = { atk: p.atk, t: 1.2, u: w.hero };
    s.skillCd2 = Math.max(0, p.cd - p.t);
  }
  private coda: { atk: number; t: number; u: World['hero'] } | null = null;
  passo(w: World, dt: number) {
    if (this.coda && (this.coda.t -= dt) <= 0) (this.coda.u.atk = this.coda.atk), (this.coda = null);
    for (const k in this.riposo) this.riposo[k] = Math.max(0, this.riposo[k] - dt);
    if (!this.prestito) return;
    this.prestito.t += dt;
    if (!w.hero.cast) this.rendi(w);
  }
}
export const arti = new Arti();
