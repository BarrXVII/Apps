/** Ogni evento della carriera è superabile da un giocatore qualunque, con l'auto che può avere a quel punto. */
import { afterEach, describe, expect, it } from 'vitest'; import dati from '../src/mappe/tollo.json'; import { LARGA, Rete, inverti, vicina, type Dati } from '../src/percorso'; import { MAPPE } from '../src/mappe/indice'; import { cambia } from '../src/pista'; import { Gara } from '../src/gara'; import { RIVALI } from '../src/dati'; import { Aiuto } from '../src/aiuto'; import { EVENTI, montata, superato } from '../src/carriera'; import { gioca } from './umano';
const d = dati as unknown as Dati, rete = new Rete(d); afterEach(() => cambia());
describe('carriera: eventi', () => { EVENTI.forEach((e, i) => it(e.nome, () => {
  if (e.luogo === 'tollo') { let t = rete.cerca(MAPPE.tollo.pronti[e.pronto!].punti.map((p) => vicina(d, ...p, 90, (n) => rete.buone[n])))!; if (e.contrario) t = inverti(t); cambia({ ...t, larga: LARGA, id: 'tollo', nome: 'T', chiave: 'x', rilievo: d.rilievo }); }
  const m = i < 3 ? {} : i < 6 ? { motore: 1 } : i < 9 ? { motore: 2, gomme: 1, nos: 1 } : { motore: 3, gomme: 2, nos: 2 }; const posti: number[] = [];
  for (const s of [3, 11, 29, 47, 5, 71]) { const g = Object.assign(new Gara(montata(i < 9 ? 'goblin' : 'saba', m), '#fff', e.livello, e.giri, e.modo, e.capo ? RIVALI.filter((x) => x.nome === e.capo) : undefined), { aiuto: new Aiuto() }); posti.push(gioca(g, s).posto); expect(g.finita).toBe(true); if (posti.some((p) => superato(e, p))) break; } expect(posti.some((p) => superato(e, p)), `${e.nome}: ${posti}`).toBe(true);
})); });
