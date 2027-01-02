import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ARREDI, DUREZZA, GRADI, PEZZI, SFONDA, VITA_GRADO, addosso, assalto, costoGrado, ferocia, resaArredo, resaPezzo, vitaPezzo, type Arredo, type Cosa, type Costo, type Tipo } from '../src/dati';
import { contenuto, parole } from '../src/smonta';
import { DISTANZA, MAX_ZAINI, perde, riparte, type Roba, type Terra } from '../src/perso';
import { mondoPer } from '../src/rete';
import type { Salvo } from '../src/gioco';
/** Un tronco spaccato dà quattro rami: si conta tutto in rami, così non si bara cambiando materiale. */
const inRami = (c: Costo) => (c.tronco ?? 0) * 4 + (c.ramo ?? 0), TT = Object.keys(PEZZI) as Tipo[], AA = Object.keys(ARREDI) as Arredo[], somma = (l: Costo[]) => { const o: Costo = {}; for (const c of l) for (const k of Object.keys(c) as (keyof Costo)[]) o[k] = (o[k] ?? 0) + c[k]!; return o; };
describe('smontare', () => {
  it('un pezzo rende il materiale del suo grado', () => { expect(Object.keys(resaPezzo('muro', 0, vitaPezzo('muro', 0)))).toEqual(['ramo']); const t = resaPezzo('muro', 1, vitaPezzo('muro', 1)); expect(inRami(t)).toBeGreaterThan(0); expect(Object.keys(resaPezzo('muro', 2, vitaPezzo('muro', 2)))).toEqual(['pietra']); expect(Object.keys(resaPezzo('muro', 3, vitaPezzo('muro', 3)))).toEqual(['rottame']); });
  it('costruire, migliorare e smontare non fa mai guadagnare niente', () => { for (const t of TT) for (let g = 0; g < GRADI.length; g++) { const spesa = somma(Array.from({ length: g + 1 }, (_, k) => costoGrado(t, k))), r = resaPezzo(t, g, vitaPezzo(t, g)); expect(inRami(r), `${t} ${g}`).toBeLessThanOrEqual(inRami(spesa) / 1.9); for (const k of ['pietra', 'rottame'] as const) expect(r[k] ?? 0).toBeLessThanOrEqual((spesa[k] ?? 0) / 2); } });
  it('nemmeno con una vita gonfiata, e un pezzo rovinato rende meno', () => { for (const t of TT) for (let g = 0; g < 4; g++) { const v = vitaPezzo(t, g), q = (x: number) => { const r = resaPezzo(t, g, x); return inRami(r) + (r.pietra ?? 0) * 10 + (r.rottame ?? 0) * 10; }; expect(q(v * 9)).toBe(q(v)); expect(q(v * 0.5)).toBeLessThanOrEqual(q(v)); expect(q(v * 0.05)).toBe(0); expect(q(-3)).toBe(0); } });
  it('un mobile rende al massimo metà, e gli oggetti unici tornano interi', () => { for (const t of AA) { const c = ARREDI[t].costo, r = resaArredo(t, ARREDI[t].vita); for (const k of Object.keys(r) as (keyof Costo)[]) if (k !== 'ramo') expect(r[k]!, `${t} ${k}`).toBeLessThanOrEqual(c[k] ?? 0); expect(inRami(r), t).toBeLessThanOrEqual(inRami(c) / 2 + 1e-6); } const radio = resaArredo('radio', 1); for (const k of ['batteria', 'antenna', 'valvola'] as Cosa[]) expect(radio[k], k).toBe(1); });
  it('niente di quello che un mobile tiene si perde', () => { const v = { tronchi: 0, acqua: 0, segno: 0, cose: {}, preda: null, spiedi: undefined, lega: undefined } as never as Parameters<typeof contenuto>[0], c = (q: object) => contenuto({ ...(v as object), ...q } as never); expect(c({ t: 'baule', cose: { ramo: 12, pietra: 3 } }).cose).toEqual({ ramo: 12, pietra: 3 }); expect(c({ t: 'catasta', tronchi: 9 }).tronchi).toBe(9); expect(c({ t: 'essiccatoio', tronchi: 2 }).cose).toEqual({ carne: 2 }); expect(c({ t: 'baule', cose: { inventata: 5 } }).cose).toEqual({}); });
  it('dice in italiano che cosa torna', () => { expect(parole({ tronco: 1, ramo: 2 })).toMatch(/^1 tronco e 2 rami$/); expect(parole({})).toBe(''); });
});
describe('zaini persi', () => {
  const nuovo = (x: number, cose: Roba): Terra => ({ x, y: 0, z: 0, cose }), cade = (l: Terra[], x: number, cose: Roba) => perde(l, x, 0, 0, cose, () => nuovo(x, cose), () => undefined), conta = (l: Terra[]) => l.reduce((a, q) => a + (q.cose.ramo ?? 0), 0);
  it('la seconda morte non fa sparire il primo zaino', () => { const l: Terra[] = []; cade(l, 0, { ramo: 10 }); const s = cade(l, 50, { ramo: 4 }); expect(l).toHaveLength(2); expect(conta(l)).toBe(14); expect(s).toContain('2'); });
  it('due cadute nello stesso posto si uniscono', () => { const l: Terra[] = []; cade(l, 0, { ramo: 10 }); cade(l, 2, { ramo: 4, pietra: 1 }); expect(l).toHaveLength(1); expect(l[0].cose).toEqual({ ramo: 14, pietra: 1 }); });
  it('anche dopo tante cadute non si perde un ramo', () => { const l: Terra[] = []; for (let i = 0; i < 20; i++) cade(l, i * 30, { ramo: 3 }); expect(l.length).toBeLessThanOrEqual(MAX_ZAINI); expect(conta(l)).toBe(60); });
  it('con lo zaino vuoto non ne nasce uno, e lo dice', () => { const l: Terra[] = []; expect(cade(l, 0, {})).toContain('vuoto'); expect(l).toHaveLength(0); });
});
describe('rientrare durante un assalto', () => {
  it('nessuno ricompare addosso, e chi era lontano resta dov’era', () => { for (const [x, z] of [[0, 0], [3, 1], [-10, 20]]) { const [a, b] = riparte(x, z, { x: 0, z: 0 }, () => true); expect(Math.hypot(a, b)).toBeGreaterThanOrEqual(DISTANZA); } expect(riparte(60, 0, { x: 0, z: 0 }, () => true)).toEqual([60, 0]); });
  it('cerca un posto asciutto', () => { const [x] = riparte(5, 0, { x: 0, z: 0 }, (px) => px < 0); expect(x).toBeLessThan(0); });
  it('chi raggiunge un amico non eredita la morte né gli zaini di chi ospita', () => { const s = { giorno: 3, fatti: [], aperte: [], posati: [], basi: [], conti: {}, mondo: 'abc', morto: 1, sacche: [{ x: 1, y: 0, z: 1, cose: { ramo: 2 } }] } as unknown as Salvo, m = mondoPer({ t: 'mondo', s, dove: [10, 5, 20] } as never, null); expect(m.morto).toBeFalsy(); expect(m.sacche ?? []).toHaveLength(0); });
});
describe('la curva degli assalti', () => {
  it('cresce piano e non torna mai indietro', () => { for (let n = 2; n < 40; n++) { const d = assalto(n + 1).pallidi - assalto(n).pallidi; expect(d).toBeGreaterThanOrEqual(0); expect(d).toBeLessThanOrEqual(1); expect(ferocia(n + 1)).toBeGreaterThanOrEqual(ferocia(n)); expect(addosso(n + 1)).toBeGreaterThanOrEqual(addosso(n)); } expect(assalto(2).pallidi).toBe(3); expect(assalto(10).radici).toBe(1); });
  it('le difficoltà cambiano già dalla seconda notte', () => { const q = DUREZZA.map((d) => Math.ceil(assalto(2).pallidi * d.quanti)); expect(q[0]).toBeLessThan(q[1]); expect(q[1]).toBeLessThan(q[2]); for (const k of ['danno', 'vita', 'quanti', 'rompe'] as const) { expect(DUREZZA[0][k]).toBeLessThan(DUREZZA[1][k]); expect(DUREZZA[1][k]).toBeLessThan(DUREZZA[2][k]); } });
  it('ogni materiale regge più colpi di quello prima', () => { for (const k of ['mani', 'peso'] as const) for (let g = 1; g < 4; g++) expect(VITA_GRADO[g] / SFONDA[k][g]).toBeGreaterThan((VITA_GRADO[g - 1] / SFONDA[k][g - 1]) * 1.9); });
});
describe('titolo grande e avvisi', () => {
  const css = readFileSync(new URL('../src/stile.css', import.meta.url), 'utf8'), ui = readFileSync(new URL('../src/interfaccia.ts', import.meta.url), 'utf8');
  it('il titolo ha un fondo suo, e gli avvisi aspettano che finisca (la prova vera è scripts/prova-hud.cjs)', () => { expect(css).toMatch(/\.grande \{[^}]*background: var\(--lastra\)/); expect(ui).toMatch(/e\.hidden = this\.tt > 0/); });
});
