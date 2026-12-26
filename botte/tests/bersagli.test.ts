import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { EFFETTO, MASSE, RIPRESA, distanzaCapsula, partenza, raggioCapsula, sbilancia, spintaColpo } from '../src/bersagli';
import { FERRI, ID_FERRI, aggiorna, fondina } from '../src/ferri';
import { ARMI, BANCHI, prezzo, type IdArma } from '../src/mondo';
import { COLPI } from '../src/combo';

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
describe('hitbox', () => {
  it('un raggio dritto entra dalla parte davanti della capsula', () => { expect(raggioCapsula(V(0, 0, 2), V(0, 0, -1), V(0, 0, 0), V(0, 1, 0), 0.5, 0.1)).toBeCloseTo(1.9, 2); });
  it('passa oltre se è largo, e oltre la punta', () => { expect(raggioCapsula(V(0.2, 0, 2), V(0, 0, -1), V(0, 0, 0), V(0, 1, 0), 0.5, 0.1)).toBe(-1); expect(raggioCapsula(V(0, 0.7, 2), V(0, 0, -1), V(0, 0, 0), V(0, 1, 0), 0.5, 0.1)).toBe(-1); });
  it('non colpisce all\u2019indietro', () => { expect(raggioCapsula(V(0, 0, 2), V(0, 0, 1), V(0, 0, 0), V(0, 1, 0), 0.5, 0.1)).toBe(-1); });
  it('distanza dalla pelle', () => { expect(distanzaCapsula(V(0.3, 0, 0), V(0, 0, 0), V(0, 1, 0), 0.5, 0.1)).toBeCloseTo(0.2, 5); });
});
describe('equilibrio', () => {
  it('le masse del corpo fanno uno', () => { expect(Object.values(MASSE).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 1); });
  it('al mento si cade prima che al petto, e chi pesa di più regge meglio', () => { expect(sbilancia(24, 70, 'mento')).toBeGreaterThan(sbilancia(24, 70, 'petto') * 1.5); expect(sbilancia(24, 220, 'mento')).toBeLessThan(sbilancia(24, 70, 'mento') / 3); });
  it('un pugno solo non stende, un gancio al mento dopo l\u2019altro sì', () => { for (const id of ['jab', 'diretto', 'ganciosx', 'ganciodx']) expect(sbilancia(spintaColpo(id, 0, 0, false), 70, 'mento')).toBeLessThan(0.7); let s = 0; for (const id of ['diretto', 'ganciosx', 'ganciodx', 'ganciosx']) s = Math.max(0, s + sbilancia(spintaColpo(id, 0, 0, false), 70, 'mento') - RIPRESA * 0.3); expect(s).toBeGreaterThan(0.8); });
  it('correre e un\u2019arma pesante spingono di più', () => { expect(spintaColpo('diretto', 0, 4, false)).toBeGreaterThan(spintaColpo('diretto', 0, 0, false)); expect(spintaColpo('diretto', 2, 0, false)).toBeGreaterThan(spintaColpo('diretto', 0.3, 0, false)); });
  it('ogni colpo ha una partenza e una spinta', () => { for (const [id, c] of Object.entries(COLPI)) { expect(partenza(id, c.dove, false, 0).every(Number.isFinite)).toBe(true); expect(spintaColpo(id, 0, 0, c.dove === 'piede')).toBeGreaterThan(10); } expect(Object.values(EFFETTO).every((e) => e.male > 0)).toBe(true); });
});
describe('armi nuove', () => {
  it('un salvataggio vecchio le riceve a zero e tiene i suoi colpi', () => { const f = aggiorna({ dentro: { pistola: 3, revolver: 2 }, riserva: { pistola: 7, revolver: 1, mitraglietta: 0, canne: 4 } as never }); for (const i of ID_FERRI) expect(Number.isFinite(f.riserva[i])).toBe(true); expect(f.dentro.revolver).toBe(2); expect(f.riserva.canne).toBe(4); expect(aggiorna(undefined)).toEqual(fondina()); });
  it('si comprano tutte da qualche parte, a un prezzo vero', () => { const m = Object.values(BANCHI).flatMap((b) => b.merce); for (const id of ['coltello', 'machete', 'katana', 'ascia', 'martello', 'spranga'] as IdArma[]) { const x = m.find((k) => k.tipo === 'arma' && k.id === id)!; expect(prezzo(x)).toBeGreaterThan(20); expect(ARMI[id].peso).toBeGreaterThan(0); } for (const id of ID_FERRI) if (id !== 'pistola') { expect(m.some((k) => k.tipo === 'ferro' && k.id === id)).toBe(true); expect(FERRI[id].prezzo).toBeGreaterThan(0); } });
});
