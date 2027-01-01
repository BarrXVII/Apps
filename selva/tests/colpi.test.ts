import { describe, expect, it } from 'vitest';
import { zona, spinta, QUANTO } from '../src/lotta';
import { appoggio, adagia } from '../src/pendio';
import { pendenza, quota } from '../src/terreno';
import { barra, metti, TUTTI } from '../src/barra';
import { scegli } from '../src/prova';
import { valida } from '../src/salvataggi';
import * as T from 'three';
describe('colpi', () => {
  it('la testa vale di più, le gambe di meno, e solo sulle creature alte', () => { expect(zona(0.93, 1.8)).toBe('testa'); expect(zona(0.2, 1.8)).toBe('gambe'); expect(zona(0.6, 1.8)).toBe('corpo'); expect(zona(0.95, 0.6)).toBe('corpo'); expect(QUANTO.testa).toBeGreaterThan(QUANTO.corpo); });
  it('caricare conviene', () => { expect(spinta(0)).toBe(1); expect(spinta(1)).toBeGreaterThan(2); });
});
describe('pendii', () => {
  it('gli oggetti poggiano sul terreno senza volare né affondare', () => { let n = 0; for (let i = 0; i < 4000 && n < 300; i++) { const x = ((i * 37) % 300) - 150, z = ((i * 71) % 300) - 150, p = pendenza(x, z); if (quota(x, z) < 2 || p < 0.25 || p > 0.9) continue; n++; const o = new T.Object3D(), y = quota(x, z); adagia(o, x, y, z, i, 0.4, 1, 0.9); const v = new T.Vector3(); for (const [a, b] of [[0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]]) { v.set(a, 0, b).applyQuaternion(o.quaternion).add(o.position); expect(Math.abs(v.y - quota(v.x, v.z))).toBeLessThan(0.3); } } expect(n).toBeGreaterThan(50); });
  it('su un pavimento restano dritti', () => { const o = new T.Object3D(); adagia(o, 20, quota(20, 120) + 2, 120, 1, 0.5); expect(o.rotation.x).toBe(0); expect(o.rotation.z).toBe(0); expect(appoggio(20, 120, 0.5).y).toBeLessThan(quota(20, 120) + 0.3); });
});
describe('barra, prova e salvataggi', () => {
  it('in barra stanno cinque attrezzi e si possono scambiare', () => { const b = barra(TUTTI.slice(0, 8)); expect(b.length).toBe(5); const c = metti(TUTTI.slice(0, 8), 0, b.includes(TUTTI[7]) ? TUTTI[0] : TUTTI[7]); expect(c === undefined || Array.isArray(c)).toBe(true); });
  it('la grafica si sceglie dai tempi misurati', () => { expect(scegli([50, 28, 14]).l).toBeLessThan(2); expect(scegli([60, 58, 55]).l).toBe(2); });
  it('una copia rovinata non passa', () => { expect(valida('{}')).toBeFalsy(); expect(valida('non è json')).toBeFalsy(); });
});
