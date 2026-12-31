/** Una mano sul volante: le frecce sono tutto o niente, ma l'auto deve andare dove si voleva. Si può spegnere dalle Opzioni. */
import type { Auto, Comando } from './fisica'; import { LIMITE, punto } from './pista';
const stringi = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x), ang = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export class Aiuto {
  private lato = 0;
  passo(a: Auto, c: Comando, dt: number): Comando {
    const v = a.vel, tieni = Math.abs(c.sterzo) > 0.05;
    // la freccia affonda poco a poco: un tocco corregge, tenerla premuta sterza davvero
    this.lato += stringi(c.sterzo - this.lato, -dt * (tieni && c.sterzo * this.lato >= 0 ? 3.6 : 9), dt * (tieni && c.sterzo * this.lato >= 0 ? 3.6 : 9));
    if (v < 6) return { ...c, sterzo: this.lato };
    const q = punto(a.s + 3 + v * 0.3), e = ang(Math.atan2(q.tx, q.tz) - a.dir), A = a.scheda.tenuta, B = LIMITE - 0.95, qui = punto(a.s), va = v * Math.sin(ang(a.dir - Math.atan2(qui.tx, qui.tz)));
    // dove si sarà fra poco rispetto ai muretti, contando la curva che la strada fa da sola
    const poi = a.d + va * 0.5, fuori = Math.abs(poi) - (B - 0.9), via = fuori > 0 ? -Math.sign(poi) * Math.min(1, fuori * 0.8) : 0;
    let gas = c.gas, freno = c.freno; { let vm = 999; for (let l = 0; l < 60; l += 6) { const k = Math.abs(punto(a.s + l).k); if (k > 0.004) vm = Math.min(vm, Math.sqrt((A * (a.verso || c.deriva ? 1.3 : 0.98)) / k + 2 * 20 * Math.max(0, l - 6))); } if (v > vm + 2 && !a.spinge) { gas = Math.min(gas, 0.15); if (v > vm + 5) freno = Math.max(freno, 0.35); } }
    if (a.verso) { const serve = (a.verso * q.k * v * v / (A * 1.42) * 0.55 - 0.34) / 0.3, meta = a.verso * stringi(serve, -1, 1) + e * 3.2 + via * 2; return { ...c, gas, freno, sterzo: stringi(meta * 0.72 + this.lato * 0.4, -1, 1) }; }
    const segue = stringi((q.k * v * v / A) * 0.85 + e * 1.5 * v / A, -0.8, 0.8), troppo = this.lato * e < 0 ? stringi(1.25 - Math.abs(e) * 3.2, 0.1, 1) : 1; // già girati più della strada: la freccia pesa meno
    return { ...c, gas, freno, sterzo: stringi(this.lato * troppo * 0.72 + segue * (1 - Math.abs(this.lato) * 0.45) + via, -1, 1) };
  }
}
