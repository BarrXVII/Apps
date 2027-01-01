import { describe, expect, it } from 'vitest';
import { Duello, type Via } from '../src/duello';
import type { Busta, Linea } from '../src/filo';
import { ELENCO, MAZZO_INIZIALE } from '../src/carte';
import { apri, DA_PRENDERE, mettiBaule, mie, nuovi, prendi, sistema, vintaIsola } from '../src/salva';
import { ISOLE } from '../src/isole';
import { caso } from '../src/sim';

const via: Via = { seme: 77, campo: 'marea', a: { mazzo: MAZZO_INIZIALE, eroe: 'bruna' }, b: { mazzo: ELENCO.slice(-8), eroe: 'vesper' } };
/** due telefoni finti con la rete che arriva in ritardo */
function coppia(lag: number) {
  const coda: { t: number; a: 0 | 1; b: Busta }[] = []; let ora = 0; const D: Duello[] = [];
  const filo = (da: 0 | 1) => ({ manda: (b: Busta) => { coda.push({ t: ora + lag, a: da ? 0 : 1, b: JSON.parse(JSON.stringify(b)) as Busta }); return true; } }) as unknown as Linea;
  D.push(new Duello(filo(0), 0, via), new Duello(filo(1), 1, via));
  return { D, giro() { ora++; for (let i = 0; i < coda.length;) if (coda[i].t <= ora) { const m = coda.splice(i, 1)[0]; D[m.a].ricevi(m.b); } else i++; for (const d of D) d.passo(); } };
}
describe('in due', () => {
  it('le due partite restano identiche e quella dell’ospite è lo specchio', () => {
    const q = coppia(4), r = caso(3), [A, B] = q.D;
    for (let i = 0; i < 3200; i++) { q.giro(); for (const d of q.D) { const v = d.vista, m = v.mani[0]; if (r() < 0.03) { const id = m.mano[Math.floor(r() * 4)], x = r() * 16 - 8, z = 3 + r() * 14; if (v.valido(0, id, x, z)) d.ordina({ f: 'carta', id, x, z }); } if (r() < 0.01) d.ordina({ f: 'vai', x: r() * 10 - 5, z: r() * 12 }); if (r() < 0.01) d.ordina({ f: 'suprema' }); } A.vera.eventi = []; B.vista.eventi = []; }
    expect(A.riparati).toBe(0); expect(A.turno).toBeGreaterThan(600); while (A.turno !== B.turno) q.giro();
    const g = B.vista.corpi.find((c) => c.figura === 'galeone' && c.lato === 0); if (g) expect(g.z).toBeGreaterThan(0);
    for (const c of B.vista.corpi) { const o = B.vera.corpo(c.id)!; expect(c.x).toBeCloseTo(-o.x); expect(c.lato).toBe(1 - o.lato); }
  });
  it('se le partite si scollano, chi ospita rimette a posto l’altra', () => {
    const q = coppia(3), [A, B] = q.D; for (let i = 0; i < 300; i++) q.giro(); B.vera.corpi[0].hp -= 111; for (let i = 0; i < 500; i++) { q.giro(); A.vera.eventi = []; B.vista.eventi = []; }
    expect(B.riparati).toBe(1); for (let i = 0; i < 40; i++) { q.giro(); } const d = A.vera.corpi[0].hp; expect(B.vera.corpi[0].hp).toBe(d);
  });
  it('se l’altro tace ci si ferma, e poi si riparte', () => {
    const q = coppia(2), [A] = q.D; for (let i = 0; i < 90; i++) q.giro(); const t = A.turno; for (let i = 0; i < 60; i++) A.passo(); expect(A.turno - t).toBeLessThanOrEqual(3); for (let i = 0; i < 90; i++) q.giro(); expect(A.turno).toBeGreaterThan(t + 20);
  });
});
describe('viaggio e bauli', () => {
  it('i mazzi dei capitani sono da otto carte diverse', () => { for (const i of ISOLE) { expect(new Set(i.mazzo).size).toBe(8); for (const c of i.mazzo) expect(ELENCO).toContain(c); } expect(new Set(ISOLE.map((i) => i.premio).filter(Boolean)).size).toBe(7); });
  it('ogni tre vittorie un baule d’oro dà una carta nuova, mai doppia', () => { const d = nuovi(); for (let i = 0; i < 21; i++) mettiBaule(d); d.bauli = Array(8).fill('oro'); for (let i = 0; i < 7; i++) expect(apri(d)!.doni[1].t).toBe('nuova'); expect(new Set(d.prese).size).toBe(7); expect(apri(d)!.doni.length).toBe(3); expect(apri(d)).toBeUndefined(); expect(mie(d).length).toBe(19); });
  it('un salvataggio vecchio tiene tutto e non può avere nel mazzo carte non prese', () => {
    const v = sistema({ v: 1, monete: 500, mazzo: MAZZO_INIZIALE, livelli: { golem: 4 }, visto: 1 }); expect(v.monete).toBe(500); expect(v.livelli.golem).toBe(4); expect(v.prese).toEqual([]); expect(mie(v).length).toBe(12);
    const r = sistema({ v: 1, mazzo: [...MAZZO_INIZIALE.slice(1), DA_PRENDERE[0]], stelle: [9, 'x'], bauli: ['oro', 'boh'] }); expect(r.mazzo).toEqual(nuovi().mazzo); expect(r.stelle[0]).toBe(3); expect(r.bauli).toEqual(['oro']);
  });
  it('la carta del capitano arriva una volta sola', () => { const d = nuovi(); expect(vintaIsola(d, 0, 2).carta).toBe('castoro'); expect(vintaIsola(d, 0, 3)).toMatchObject({ prima: false, carta: undefined, monete: 20 }); prendi(d, 'granchio'); expect(vintaIsola(d, 1, 1).monete).toBe(220); });
});
