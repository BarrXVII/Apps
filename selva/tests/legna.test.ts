import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { Legna, ML, RT, vicini, type Tronco } from '../src/legna';
const piano = { suolo: () => 100, urta: () => null };
const mondo = (M: ConstructorParameters<typeof Legna>[0] = piano) => new Legna(M, [new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 160)], () => {}, () => {});
const nuovo = (x: number, y: number, z: number, g = 0): Tronco => ({ id: `a${Math.random()}`, x, y, z, g, p: 0, r: 0, b: 0, fermo: 0, vx: 0, vy: 0, vz: 0 });
const capi = (l: Tronco) => { const c = Math.cos(l.p) * ML, x = -Math.sin(l.g) * c, z = -Math.cos(l.g) * c, y = Math.sin(l.p) * ML; return [[l.x - x, l.y - y, l.z - z], [l.x + x, l.y + y, l.z + z]] as [[number, number, number], [number, number, number]]; };
export const compenetra = (L: Legna) => { let m = 0; L.l.forEach((a, i) => L.l.slice(i + 1).forEach((b) => { const [p, q] = capi(a), [r, s] = capi(b), [u, v] = vicini(p, q, r, s); m = Math.max(m, RT * 2 - Math.hypot(...[0, 1, 2].map((k) => p[k] + (q[k] - p[k]) * u - r[k] - (s[k] - r[k]) * v))); })); return m; };
const gira = (L: Legna, s: number, dt = 1 / 60) => { for (let t = 0; t < s; t += dt) L.passo(dt, []); };
describe('tronchi', () => {
  it('venti tronchi buttati nello stesso punto non si attraversano e si fermano', () => { const L = mondo(); for (let i = 0; i < 20; i++) { L.metti(nuovo((i % 3) * 0.1, 101 + (i % 4) * 0.5, (i % 2) * 0.1, i * 0.7)); gira(L, 0.4); } gira(L, 12); expect(L.l.every((l) => l.fermo === 1)).toBe(true); expect(compenetra(L)).toBeLessThan(0.05); expect(Math.min(...L.l.map((l) => l.y))).toBeGreaterThan(100.15); });
  it('anche a dieci fotogrammi al secondo', () => { const L = mondo(); for (let i = 0; i < 8; i++) { L.metti(nuovo(0.05 * i, 101 + i * 0.5, 0, i)); } gira(L, 12, 0.1); expect(compenetra(L)).toBeLessThan(0.06); for (const l of L.l) expect(Math.hypot(l.x, l.z)).toBeLessThan(5); });
  it('posati uno dopo l’altro fanno una pila ordinata', () => { const L = mondo(); for (let i = 0; i < 6; i++) { const q = L.posto(0, 0.05 * i, 100.4, 1.57 + i * 0.05); L.metti(nuovo(q.x, q.y, q.z, q.g)); gira(L, 2.5); } expect(compenetra(L)).toBeLessThan(0.04); for (const l of L.l) expect(Math.abs(Math.sin(l.g - L.l[0].g))).toBeLessThan(0.35); });
  it('se togli quello sotto, quello sopra cade', () => { const L = mondo(), a = L.metti(nuovo(0, 100.2, 0)), b = L.metti(nuovo(0.41, 100.2, 0)); gira(L, 3); const c = L.metti(nuovo(0.2, 100.62, 0)); gira(L, 4); expect(c.y).toBeGreaterThan(100.35); L.togli(a); L.togli(b); gira(L, 4); expect(c.y).toBeLessThan(100.25); });
  it('un tronco basso è un gradino, una pila ferma', () => { const L = mondo(); L.metti(nuovo(0, 100.2, 0)); gira(L, 3); expect(L.suolo(0, 0, 100)).toBeCloseTo(100.4, 1); expect(L.urta({ x: 0.1, z: 0 }, 100, 1.75, 0.34)).toBe(false); const alto = L.metti(nuovo(0, 100.8, 0)); L.fissa(alto, 0, 100.8, 0, 0, 0, 0); const p = { x: 0.1, z: 0 }; expect(L.urta(p, 100, 1.75, 0.34)).toBe(true); expect(p.x).toBeGreaterThan(0.5); });
});
