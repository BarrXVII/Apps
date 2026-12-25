import { describe, expect, it, test } from 'vitest';
import { LUOGHI, TIPI, insieme, ondataArcade, premio, tosti, volte } from '../src/arcade';
import { spalleggiato, ARMI, ARREDO, BANCHI, MOBILI, PAESANI, RANCORE_MAX, TRAPPOLE, VISITE, durezzaNotte, frase, miscela, nuovaVita, orario, paesano, paga, prezzo, reagisce, ricarico, riparazione, umore, visita } from '../src/mondo';

test('le prime dieci notti portano dieci ospiti diversi, poi non torna mai lo stesso due volte di fila', () => {
  expect(new Set(Array.from({ length: VISITE.length }, (_, n) => visita(n, '', {}, () => 0.99).id)).size).toBe(VISITE.length);
  let ultimo = ''; for (let n = VISITE.length; n < 500; n++) { const v = visita(n, ultimo, {}); expect(v.id).not.toBe(ultimo); expect(v.ondate.flat().length).toBeGreaterThan(0); ultimo = v.id; }
  expect(durezzaNotte(300)).toBeGreaterThan(durezzaNotte(20)); expect(paga(VISITE[0], 20)).toBeGreaterThan(paga(VISITE[0], 0));
});
test('chi ce l’ha con te può venire di notte, e si sa chi è', () => {
  const r = { rocco: 8, peppe: 8, bruni: 8 }; let venuti = 0; for (let i = 0; i < 300; i++) { const v = visita(12, 'ladri', r); if (v.chi) { venuti++; expect(v.ondate.flat().length).toBe(v.chi.length); for (const c of v.chi) expect(paesano(c)).toBeTruthy(); } } expect(venuti).toBeGreaterThan(10);
  for (let i = 0; i < 100; i++) expect(visita(12, 'ladri', {}).chi).toBeUndefined();
});
test('più uno è offeso, più paghi; oltre un certo punto non ti serve', () => {
  expect(ricarico(0)).toBe(1); expect(ricarico(2)).toBeGreaterThan(1); expect(ricarico(5)).toBe(Infinity); expect(umore(0)).toBe('amico'); expect(umore(RANCORE_MAX)).toBe('nemico');
  for (const p of PAESANI) for (const r of [0, 2, 6]) expect(frase(p, r).length).toBeGreaterThan(2);
  expect(PAESANI.filter((p) => p.car === 'fifone').every((p) => !reagisce(p, 9))).toBe(true);
});
test('ogni banco ha un padrone e merce con un prezzo vero', () => {
  for (const id in BANCHI) { expect(paesano(id).banco).toBeTruthy(); for (const m of BANCHI[id].merce) expect(prezzo(m)).toBeGreaterThan(0); }
  const v = nuovaVita(), costi = Object.values(BANCHI).flatMap((b) => b.merce).map(prezzo); expect(Math.min(...costi)).toBeLessThan(v.soldi); for (const t of Object.values(TRAPPOLE)) expect(t.usi).toBeGreaterThan(0); for (const m in MOBILI) expect(MOBILI[m].prezzo).toBeGreaterThan(0);
});
test('una vita nuova non sporca quella di partenza', () => { const a = nuovaVita(), b = nuovaVita(); a.arredo[0].rotto = true; a.tasche.whisky = 9; expect(b.arredo[0].rotto).toBeFalsy(); expect(ARREDO[0].rotto).toBeFalsy(); expect(b.tasche.whisky).toBe(1); });
test('riparare costa meno che ricomprare', () => { const a = nuovaVita().arredo; expect(riparazione(a)).toBe(0); a.push({ m: 'credenza', x: 0, z: 0, ry: 0, rotto: true }); expect(riparazione(a)).toBeGreaterThan(0); expect(riparazione(a)).toBeLessThan(MOBILI.credenza.prezzo); });
test('le miscele vogliono tutti e due i vizi', () => {
  const con = (...l: string[]) => miscela((i) => l.includes(i)); expect(con('whisky')).toEqual({ fuoco: false, volo: false, raffica: false }); expect(con('whisky', 'sigaretta').fuoco).toBe(true); expect(con('funghi', 'canna').volo).toBe(true); expect(con('polvere', 'moka').raffica).toBe(true);
});
test('la bottiglia si rompe e resta il coccio, che poi finisce', () => { expect(ARMI.bottiglia.diventa).toBe('rotta'); expect(ARMI.rotta.diventa).toBeUndefined(); });
test('l’orologio scrive le ore giuste', () => { expect(orario(9)).toBe('9:00'); expect(orario(18.5)).toBe('18:30'); expect(orario(23.99)).toBe('23:55'); });
test('arcade: ogni ondata ha gente del locale e cresce', () => {
  for (const l of LUOGHI) { let prima = 0; for (let n = 1; n <= 40; n++) { const o = ondataArcade(n, l); expect(o.length).toBeGreaterThan(0); for (const t of o) expect(TIPI[t]).toBeTruthy(); if (n === 1) prima = o.length; if (n === 40) expect(o.length).toBeGreaterThan(prima); } }
  expect(tosti(20)).toBeGreaterThan(tosti(1)); expect(insieme(1)).toBeLessThanOrEqual(insieme(20)); expect(volte(999)).toBe(5); expect(premio(3)).toBe(true);
});

describe('chi meni ha gli amici', () => {
  it('solo ogni tanto, ma alla lunga succede', () => { expect(spalleggiato(0, () => 0.5)).toBe(0); expect(spalleggiato(1, () => 0.49)).toBeGreaterThan(1); expect(spalleggiato(4, () => 0.99)).toBe(4); });
  it('ne arrivano da due a quattro', () => { for (let i = 0; i < 300; i++) { const n = spalleggiato(9); expect(n).toBeGreaterThanOrEqual(2); expect(n).toBeLessThanOrEqual(4); } });
});
