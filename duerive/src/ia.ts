// L'avversario. Vede solo quello che vede un giocatore: niente energia in più, niente carte nascoste.
// Prima pensa a qualche mossa sensata, poi le prova una per una su una copia della partita
// portata avanti di qualche secondo, e fa quella che finisce meglio.
import { CARTE, type IdCarta } from './carte';
import { FIUME, PONTI, corsia, scarto, verso, type Corpo, type Lato, type Partita } from './sim';

export type Difficolta = 'facile' | 'medio' | 'difficile';
export interface Testa { ogni: number; errore: number; soglia: number; magie: boolean; suprema: number; eroe: number; /** quanto deve essere entrato il nemico prima che se ne accorga */ sveglio: number; /** quante mosse prova prima di decidere: 0 = gioca d'istinto */ prove: number; /** le carte che preferisce, e quanto */ gusti?: Partial<Record<IdCarta, number>> }
export const TESTE: Record<Difficolta, Testa> = {
  facile: { ogni: 3, errore: 7, soglia: 5.5, magie: false, suprema: 0.5, eroe: 4.5, sveglio: 5, prove: 0 },
  medio: { ogni: 3, errore: 9, soglia: 7.5, magie: true, suprema: 1, eroe: 3, sveglio: 2, prove: 2 },
  difficile: { ogni: 0.6, errore: 1.5, soglia: 6, magie: true, suprema: 2, eroe: 0.5, sveglio: -2.5, prove: 9 },
};
interface Mossa { v: number; id: IdCarta; x: number; z: number }
const AVANTI = 9;

const valore = (c: Corpo) => c.genere === 'eroe' ? 4 : CARTE[c.figura as IdCarta] ? CARTE[c.figura as IdCarta].costo / (CARTE[c.figura as IdCarta].quanti ?? 1) : 0;

export class Avversario {
  private t = 1.5;
  private te = 1;
  private daProvare: Mossa[] = [];
  private meglio?: Mossa;
  private aspetta = 0;
  constructor(private p: Partita, private lato: Lato, private testa: Testa) {}

  passo(dt: number) {
    // una prova per passo, così il telefono non si ferma mai a pensare
    const c = this.daProvare.pop();
    if (c) {
      const v = this.prova(c) - CARTE[c.id].costo * 0.055 + (this.p.rnd() - 0.5) * this.testa.errore * 0.04;
      if (v > this.aspetta && (!this.meglio || v > this.meglio.v)) this.meglio = { ...c, v };
      if (!this.daProvare.length && this.meglio) { const m = this.meglio; this.meglio = undefined; this.p.gioca(this.lato, m.id, m.x, m.z); }
      return;
    }
    if ((this.t -= dt) <= 0) { this.t = this.testa.ogni * (0.7 + this.p.rnd() * 0.6); this.carte(); }
    if ((this.te -= dt) <= 0) { this.te = this.testa.eroe * (0.8 + this.p.rnd() * 0.4); this.eroe(); }
  }

  /** com'è messa la partita per me, fra qualche secondo, se faccio questa mossa (o se aspetto) */
  private prova(m?: Mossa): number {
    const p = this.p.copia(), l = this.lato;
    if (m && !p.gioca(l, m.id, m.x, m.z)) return -99;
    for (let t = 0; t < AVANTI && p.fase !== 'finita'; t += 1 / 15) { p.passo(1 / 15); p.eventi.length = 0; }
    let v = p.mani[l].corone * 1.5 - p.mani[1 - l].corone * 1.5;
    for (const c of p.corpi) {
      const io = c.lato === l ? 1 : -1, vita = c.hp / c.hpMax;
      if (c.genere === 'torre') v += io * (c.figura === 'galeone' ? 1.7 : c.figura === 'zattera' ? 1.2 : 1) * (0.7 * vita + 0.3 * Math.sqrt(vita));
      else v += io * valore(c) * 0.05 * (0.35 + 0.65 * vita) * (c.genere === 'edificio' ? 0.7 : 1 - 0.02 * c.z * verso(c.lato));
    }
    return v;
  }

  /** nemici che stanno entrando o sono già nella mia metà, per corsia */
  private minacce(cx: number) {
    const s = verso(this.lato);
    return this.p.corpi.filter((c) => c.lato !== this.lato && !c.nascosto && c.genere !== 'torre' && c.genere !== 'edificio' && c.z * s > this.testa.sveglio - FIUME && corsia(c.x) === cx);
  }
  private miei(cx: number) { return this.p.corpi.filter((c) => c.lato === this.lato && c.genere === 'truppa' && corsia(c.x) === cx); }

  private carte() {
    const p = this.p, l = this.lato, s = verso(l), m = p.mani[l], rnd = p.rnd;
    const pronte = m.mano.filter((id) => CARTE[id].costo <= m.energia);
    if (!pronte.length) return;
    const idee: Mossa[] = [];
    const proponi = (v: number, id: IdCarta, x: number, z: number) => {
      x = Math.max(-9.3, Math.min(9.3, x));
      v += (rnd() - 0.5) * this.testa.errore + (this.testa.gusti?.[id] ?? 0);
      if (!p.valido(l, id, x, z)) { const q = [2, -2].find((d) => p.valido(l, id, x + d, z)); if (!q) return; x += q; }
      idee.push({ v, id, x, z });
    };
    const nemiciTorri = p.corpi.filter((c) => c.genere === 'torre' && c.lato !== l);

    // magie
    if (this.testa.magie) for (const id of pronte) {
      const g = CARTE[id].magia;
      if (!g) continue;
      for (const c of p.corpi) {
        if (c.lato === l || c.genere === 'torre' || c.nascosto) continue;
        if (g.corre) { // l'onda serve contro chi è già venuto di qua, meglio se in gruppo
          if (c.c.vola || c.z * s < -1) continue; const ax = c.x, az = c.z + s * 1.5; let q = 0;
          for (const o of p.corpi) if (o.lato !== l && !o.nascosto && !o.c.vola && o.c.velocita && Math.abs(o.x - ax) < g.raggio && (az - o.z) * s > -0.5 && (az - o.z) * s < 5) q += valore(o) * (0.45 + Math.min(0.55, (g.danno * 0.6) / o.hp));
          if (q >= CARTE[id].costo * (this.testa.prove ? 0.5 : 0.85)) proponi(4 + (q - CARTE[id].costo) * 2, id, ax, az); continue;
        }
        const ant = c.muove ? c.c.velocita * g.ritardo * 0.8 : 0, d = Math.hypot(c.dx, c.dz) || 1;
        const x = c.x + (c.dx / d) * ant, z = c.z + (c.dz / d) * ant;
        let v = 0, su = 0;
        for (const o of p.corpi) if (o.lato !== l && o.genere !== 'torre' && Math.hypot(o.x - x, o.z - z) < g.raggio) {
          v += id === 'gelo' ? valore(o) * 0.7 : valore(o) * Math.min(1, (g.danno * 1.1) / o.hp);
          if (g.crepe && Math.abs(o.z) < FIUME && !o.c.vola) su++;
        }
        if (id === 'gelo') { const vicini = p.corpi.filter((o) => o.lato === l && o.genere !== 'torre' && Math.hypot(o.x - x, o.z - z) < 5).length; if (!vicini && c.z * s < 5) v *= 0.3; }
        if (v + su * 1.5 >= CARTE[id].costo * (this.testa.prove ? 0.5 : 0.85)) proponi(4 + (v + su * 1.5 - CARTE[id].costo) * 2, id, x, z);
      }
      if (id === 'meteora') for (const t of nemiciTorri) if (t.hp < 84 * p.mani[l].livTorri ** 0.2) proponi(30, id, t.x, t.z);
    }

    let pericolo = 0;
    for (const cx of [-1, 0, 1]) {
      const n = this.minacce(cx);
      if (!n.length) continue;
      const forzaN = n.reduce((a, c) => a + valore(c) * (0.4 + 0.6 * c.hp / c.hpMax), 0);
      const difesa = p.corpi.filter((c) => c.lato === l && c.genere !== 'torre' && c.z * s > -1 && corsia(c.x) === cx).reduce((a, c) => a + valore(c) * (c.hp / c.hpMax), 0);
      const manca = forzaN - difesa * 0.9;
      pericolo = Math.max(pericolo, manca);
      if (manca < 0.8) continue;
      const capo = n.reduce((a, b) => (b.z * s > a.z * s ? b : a));
      const vola = n.some((c) => c.c.vola), sciame = n.length >= 3, grosso = n.some((c) => c.hpMax > 700), edif = n.some((c) => c.c.bersagli === 'edifici');
      for (const id of pronte) {
        const k = CARTE[id], c = k.corpo;
        if (!c) continue;
        let v = 4 + manca - Math.abs(k.costo - manca) * 0.5;
        if (capo.c.vola && c.bersagli !== 'tutti') v -= 6; else if (vola && c.bersagli !== 'tutti') v -= 2;
        if (c.bersagli === 'edifici') v -= 7;
        if (sciame && c.area) v += 3;
        if (sciame && (k.quanti ?? 1) === 1 && !c.area) v -= 1;
        if (grosso && ((k.quanti ?? 1) > 1 || id === 'balestra')) v += 2;
        if (id === 'fungaia' || id === 'tamburo') v -= 3;
        if (c.cura) v -= difesa > 3 ? 2 : 6;
        if (id === 'castoro' && p.ponti[cx + 1].giu > 0) v -= 2;
        if (id === 'spettro') v += 1;
        if (k.tipo === 'edificio' && edif) v += 2.5;
        const lontano = c.gittata > 3;
        const zz = Math.max(FIUME + 0.6, Math.min(18, capo.z * s + (k.tipo === 'edificio' ? 4 : lontano ? 4.2 : 1.6)));
        proponi(v + 3, id, k.tipo === 'edificio' ? cx * 4.2 : capo.x * 0.75 + (rnd() - 0.5), s * (k.tipo === 'edificio' ? Math.min(zz, 8) : zz));
      }
    }

    // attacco: con abbastanza energia, o per dare una mano a chi sta già spingendo
    const fretta = p.doppia ? 1 : 0;
    if (pericolo < 1.5) for (const cx of [-1, 0, 1]) {
      const spinta = this.miei(cx).filter((c) => c.z * s < 8), tank = spinta.find((c) => c.c.massa >= 5);
      const torre = nemiciTorri.find((t) => t.corsia === cx);
      const debole = torre ? 1.5 * (1 - torre.hp / torre.hpMax) : -0.5;
      const giu = p.chiuso(cx + 1) && p.ponti[cx + 1].giu !== 0 ? p.ponti[cx + 1].giu > 3 : p.chiuso(cx + 1);
      if (m.energia < this.testa.soglia - fretta - (tank ? 3 : 0)) continue;
      for (const id of pronte) {
        const k = CARTE[id], c = k.corpo;
        if (!c) continue;
        let v = debole + (tank ? 1.5 : 0) + rnd();
        let z = 3;
        if (id === 'golem') { v += tank ? 0 : m.energia > 8.5 ? 3 : -2; z = 14; }
        else if (id === 'cinghiale') v += 2.5 + (giu ? 1.5 : 0);
        else if (id === 'talpa') v += 2;
        else if (id === 'tamburo') { v += spinta.length > 1 ? 2.5 : -2; z = 4; }
        else if (c.cura) { v += tank ? 3 : -3; z = tank ? Math.min(18, Math.max(2.6, tank.z * s + 2)) : 11; }
        else if (id === 'castoro') { const q = p.ponti[cx + 1]; v += giu ? 4 : q.crepe ? 2 : tank ? 1 : 0.6; }
        else if (k.tipo === 'edificio') { v += id === 'fungaia' ? 0.8 : -2; z = 6.5; }
        else if (c.gittata > 3) { v += tank ? 2.5 : 0.5; z = tank ? Math.min(18, Math.max(2.6, tank.z * s + 3)) : 11; }
        else if (c.vola) v += tank ? 2 : 1;
        else v += tank ? 1 : 0.8;
        if (giu && !c.vola && !c.salta && !c.scava && !c.ripara) v -= 3;
        proponi(v, id, k.tipo === 'edificio' ? cx * 4.4 : id === 'golem' ? cx * 5 : PONTI[cx + 1].x * 0.95 + (rnd() - 0.5), s * z);
      }
    }
    if (!idee.length) return;
    idee.sort((a, b) => b.v - a.v);
    const n = this.testa.prove;
    if (!n) { if (idee[0].v > 2) p.gioca(l, idee[0].id, idee[0].x, idee[0].z); return; }
    // al massimo tre posti per la stessa carta, per non provare sempre la stessa cosa
    const conta: Partial<Record<IdCarta, number>> = {};
    this.daProvare = idee.filter((i) => (conta[i.id] = (conta[i.id] ?? 0) + 1) <= 3).slice(0, n).reverse();
    this.aspetta = this.prova() + (m.energia > 9.3 ? -0.25 : 0);
  }

  private eroe() {
    const p = this.p, l = this.lato, s = verso(l), e = p.eroe(l), m = p.mani[l];
    if (!e || e.nasce > 0) return;
    if (m.carica >= 100) {
      const r = m.eroe === 'bruna' ? 3.4 : 9;
      let v = 0;
      for (const c of p.corpi) if (c.lato !== l && scarto(e.x, e.z, c) < r + c.c.raggio) v += c.genere === 'torre' ? 2.5 : valore(c) * 0.7;
      if (v >= this.testa.suprema * 2) { p.suprema(l); return; }
    }
    if (e.hp < e.hpMax * 0.3) { p.comanda(l, 5 * s, 17 * s); return; }
    const dist = e.c.gittata > 3 ? 4.5 : 0.5;
    // prima si difende
    let m1: Corpo | undefined, mz = -Infinity;
    for (const cx of [-1, 0, 1]) for (const c of this.minacce(cx)) if (c.z * s > mz && !(c.c.vola && e.c.bersagli === 'terra')) { mz = c.z * s; m1 = c; }
    if (m1 && mz > -1) { p.comanda(l, m1.x * 0.9, s * Math.min(18, Math.max(FIUME + 0.4, mz + dist))); return; }
    // poi accompagna la spinta più avanzata
    const sp = p.corpi.filter((c) => c.lato === l && c.genere === 'truppa' && c.c.massa >= 4 && c.z * s < 3).sort((a, b) => a.z * s - b.z * s)[0];
    if (sp && e.hp > e.hpMax * 0.55) { p.comanda(l, sp.x * 0.95, sp.z + s * (dist + 0.6)); return; }
    p.comanda(l, 0, 4.6 * s);
  }
}
