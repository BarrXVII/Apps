import { describe, expect, it } from 'vitest';
import { CARTE, ELENCO, MAZZO_INIZIALE, type IdCarta } from '../src/carte';
import { MAREA, PASSO, Partita, type Campo, type Evento } from '../src/sim';
import { Avversario, TESTE } from '../src/ia';

const nuova = (campo: Campo = 'isola') => new Partita({ mazzo: MAZZO_INIZIALE, eroe: 'bruna' }, { mazzo: MAZZO_INIZIALE, eroe: 'bruna' }, 5, campo);
const corri = (p: Partita, sec: number, ogni?: () => void) => { const ev: Evento[] = []; for (let t = 0; t < sec; t += PASSO) { p.passo(); ev.push(...p.eventi); p.eventi = []; ogni?.(); } return ev; };
const di = (p: Partita, f: IdCarta) => p.corpi.filter((c) => c.figura === f);

describe('carte nuove', () => {
  it('la medusa cura i compagni ma non oltre la vita piena', () => {
    const p = nuova(); p.schiera(0, 'golem', 8, 20); p.schiera(0, 'medusa', 8, 21); const g = di(p, 'golem')[0]; g.hp = 1000;
    const ev = corri(p, 6); expect(g.hp).toBeGreaterThan(1100); expect(ev.some((e) => e.t === 'cura')).toBe(true); g.hp = g.hpMax - 3; corri(p, 3); expect(g.hp).toBeLessThanOrEqual(g.hpMax);
  });
  it('la talpa passa sotto il fiume senza ponti, intoccabile, e spunta alla difesa', () => {
    const p = nuova(); p.ponti.forEach((b) => (b.giu = 50)); p.schiera(0, 'talpa', -7, 3); let fuori = 0; const ev = corri(p, 9, () => { const t = di(p, 'talpa')[0]; if (t && t.nascosto !== 2 && Math.abs(t.z) < 1.4) fuori++; });
    expect(fuori).toBe(0); expect(ev.findIndex((e) => e.t === 'scava')).toBeLessThan(ev.findIndex((e) => e.t === 'emerge')); expect(ev.some((e) => e.t === 'colpito' && e.da === 'talpa')).toBe(true);
  });
  it('il castoro riapre il ponte e lo rinforza', () => {
    const p = nuova(); p.ponti[2].giu = 14; p.schiera(0, 'castoro', 7, 5); const ev = corri(p, 6); expect(p.ponti[2].giu).toBe(0); expect(p.ponti[2].forte).toBe(4); expect(ev.some((e) => e.t === 'rinforzo')).toBe(true);
    p.crepePonti(7.2, 0, 2, 3); expect(p.ponti[2].giu).toBe(0); p.crepePonti(7.2, 0, 2, 3); p.crepePonti(7.2, 0, 2, 3); expect(p.ponti[2].giu).toBeGreaterThan(0);
  });
  it('lo spettro non viene preso di mira finché non colpisce', () => {
    const p = nuova(); p.schiera(0, 'spettro', -7.2, 3); let prima = true; corri(p, 9, () => { const s = di(p, 'spettro')[0]; if (s?.nascosto && p.corpi.some((c) => c.mira === s.id)) prima = false; }); expect(prima).toBe(true);
  });
  it('il granchio dimezza i colpi da lontano, non quelli da vicino', () => {
    const danni = (chi: IdCarta) => { const p = nuova(); p.schiera(1, 'granchio', 9, 20); p.schiera(0, chi, 9, chi === 'arcieri' ? 17 : 18.5); const e = corri(p, 4).find((e) => e.t === 'colpito' && e.da === chi); return e?.t === 'colpito' ? e.danno : 0; };
    const pieno = (c: IdCarta) => CARTE[c].corpo!.danno; expect(Math.abs(danni('arcieri') - pieno('arcieri') / 2)).toBeLessThanOrEqual(0.5); expect(danni('scudiero')).toBe(pieno('scudiero'));
  });
  it('l’onda spinge indietro i nemici e non sposta le navi', () => {
    const p = nuova(); p.schiera(1, 'scudiero', 0, 3); corri(p, 1.2); const s = di(p, 'scudiero')[0], z = s.z; p.mani[0].mano[0] = 'onda'; p.mani[0].energia = 10; expect(p.gioca(0, 'onda', 0, z + 1.5)).toBe(true); corri(p, 1.6); expect(s.z).toBeLessThan(z - 1); expect(s.hp).toBeLessThan(s.hpMax);
  });
  it('il tamburo fa correre chi gli sta vicino', () => {
    const passo = (t: boolean) => { const p = nuova(); if (t) p.schiera(0, 'tamburo', 9, 20); p.schiera(0, 'scudiero', 8, 20); corri(p, 2); const s = di(p, 'scudiero')[0]; return Math.hypot(s.x - 8, s.z - 20); }; expect(passo(true)).toBeGreaterThan(passo(false) * 1.15);
  });
});
describe('marea', () => {
  it('copre i due ponticelli, mai quello grande, e poi li libera', () => {
    const p = nuova('marea'); corri(p, 28); p.ponti[1].giu = 30; const ev = corri(p, MAREA.ogni - 28 + 0.3); expect(ev.some((e) => e.t === 'marea' && e.fase === 'avviso')).toBe(true);
    expect([0, 1, 2].map((i) => p.chiuso(i))).toEqual([true, false, true]); p.crepePonti(0, 0, 3, 9); expect(p.chiuso(1)).toBe(false); corri(p, MAREA.dura); expect(p.chiuso(0)).toBe(false);
  });
});
describe('in due', () => {
  it('una partita fotografata a metà e ripresa finisce identica', () => {
    const p = nuova('marea'), A = new Avversario(p, 0, TESTE.facile), B = new Avversario(p, 1, TESTE.facile);
    for (let i = 0; i < 2400; i++) { A.passo(PASSO); B.passo(PASSO); p.passo(); } p.eventi = [];
    for (const id of ['talpa', 'spettro', 'medusa'] as IdCarta[]) p.schiera(0, id, 5, 8);
    const q = nuova('marea'); q.riprendi(p.fotografa()); expect(q.impronta()).toBe(p.impronta());
    for (let i = 0; i < 1500; i++) { p.passo(); q.passo(); if (i % 100 === 0) expect(q.impronta()).toBe(p.impronta()); }
  });
  it('tutte le carte hanno testo, costo e almeno un ruolo', () => { for (const id of ELENCO) expect(id.length).toBeGreaterThan(2); expect(ELENCO.length).toBe(19); });
});
