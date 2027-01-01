import { readFileSync } from 'node:fs';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { beforeAll, describe, expect, it } from 'vitest';
import * as modelli from '../src/modelli';
import { Creatura, SCHEDE } from '../src/creature';
import { quota } from '../src/terreno';
import type { Genere } from '../src/dati';
import type { Gioco } from '../src/gioco';
/* Chi corre non si teletrasporta: il corpo che si vede sta dove il gioco lo mette, a ogni fotogramma. */
const { BESTIE } = modelli, NOMI = ['pallido', 'radice', 'cervo', 'lepre', 'volpe', 'cinghiale', 'lupo', 'orso', 'lago', 'ocra'];
beforeAll(async () => {
  (globalThis as { self?: unknown }).self ??= globalThis; await MeshoptDecoder.ready; const l = new GLTFLoader(); l.setMeshoptDecoder(MeshoptDecoder);
  for (const n of NOMI) { const b = readFileSync(new URL(`../public/m/${n}.glb`, import.meta.url)), g = await l.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer, ''); modelli.sulPosto(g); BESTIE[n] = g; }
});
const QUI = { x: 64.1, z: 132.3 }; // dal rapporto di chi gioca
function mondo(terra = quota, ospite = false) {
  const io = { x: QUI.x, y: 10.6, z: QUI.z, v: 0, chino: false, g: 0 }, muto = new Proxy({}, { get: () => () => {} });
  const G = { io, altro: null, creature: [] as Creatura[], rete: ospite ? { ospite: true } : null, giri: 0, tempo: 0, notte: false, nessuno: false, pacifica: false, morto_: false, conti: {}, vicino: () => io, alberiVicini: function* () {}, urta: () => null, suolo: terra, legna: { urta: () => false, suolo: () => -99 }, au: muto, ef: muto, assalti: muto, terremoto() {}, fuocoVicino: () => null, gettoni: () => true, visto() {}, zampata() {}, bersaglio: () => null, astuzia: { trappole: [] }, grotte: { fracasso: 0 }, notti_: { prega: () => false }, branco: { capo: io, accanto: (x: number, z: number) => ({ x, z }) }, comp: { cavaliere: null }, s: { sc: new T.Scene() } };
  return G as unknown as Gioco;
}
const PASSI = { '51 al secondo': [1 / 51], 'a singhiozzo, da 10 a 60': [1 / 60, 1 / 12, 1 / 30, 1 / 10, 1 / 45] }, centro = (c: Creatura) => { const m = new T.Vector3(), q = new T.Vector3(); let n = 0; c.g.updateMatrixWorld(true); c.g.traverse((o) => { if ((o as T.Bone).isBone) { m.add(q.setFromMatrixPosition(o.matrixWorld)); n++; } }); return m.divideScalar(n); };
/** Porta avanti una creatura e dice di quanto, al massimo, il corpo scivola in un fotogramma rispetto a dove sta davvero. */
function segui(c: Creatura, G: Gioco, passi: number[], s: number) { let p: T.Vector3 | null = null, salto = 0, via = 0, t = 0, i = 0; while (t < s) { const dt = passi[i++ % passi.length]; (G as { tempo: number }).tempo += dt; c.passo(dt, G); G.giri++; t += dt; const q = centro(c).sub(c.g.position).setY(0); via = Math.max(via, q.length()); if (p) salto = Math.max(salto, q.distanceTo(p)); p = q; } return { salto, via }; }
describe('chi corre non si teletrasporta', () => {
  for (const [nome, passi] of Object.entries(PASSI)) {
    for (const t of ['cervo', 'stambecco', 'lepre', 'volpe', 'cinghiale', 'lupo', 'lupobianco', 'orso', 'ocra', 'lago'] as Genere[]) it(`${t} in fuga, ${nome}`, () => { const G = mondo(), c = new Creatura(t, G.s.sc, QUI.x + 5, QUI.z + 7); G.creature.push(c); c.scappa(G); const r = segui(c, G, passi, 3); expect(r.via).toBeLessThan(0.6); expect(r.salto).toBeLessThan(0.3); });
    for (const t of ['cinghiale', 'lupo', 'lupobianco', 'orso', 'pallido', 'gelido', 'capo', 'sfondatore', 'scalatore', 'strisciante', 'radice'] as Genere[]) it(`${t} che carica e colpisce, ${nome}`, () => { const G = mondo(), c = new Creatura(t, G.s.sc, QUI.x + 9, QUI.z + 12); (c as unknown as { sale: number }).sale = 1; G.creature.push(c); if (c.ostile) c.va('carica'); else c.arrabbia(20, true); const r = segui(c, G, passi, 5); expect(r.via).toBeLessThan(t === 'radice' ? 3 : 1); });
    it(`la mandria e il cervo al passo, ${nome}`, () => { const G = mondo(), c = new Creatura('cervo', G.s.sc, QUI.x + 8, QUI.z); G.creature.push(c); c.correBranco = { x: QUI.x - 60, z: QUI.z, fino: 99 }; expect(segui(c, G, passi, 3).via).toBeLessThan(0.5); const d = new Creatura('cervo', G.s.sc, QUI.x + 40, QUI.z); G.creature = [d]; d.va('gira'); d.verso(QUI.x + 50, QUI.z); expect(segui(d, G, passi, 6).via).toBeLessThan(0.5); });
    it(`il cervo cavalcato, ${nome}`, () => { const G = mondo(), r = { x: QUI.x, y: 10, z: QUI.z, g: 0, v: 11 }, c = new Creatura('monta', G.s.sc, r.x, r.z); G.creature.push(c); (G as unknown as { comp: unknown }).comp = { cavaliere: r }; for (const v of [5.4, 11]) { r.v = v; expect(segui(c, G, passi, 2).via).toBeLessThan(0.6); } });
  }
  it('nessun modello avanza da solo mentre cammina, corre o colpisce', () => { for (const n of NOMI) { const q = BESTIE[n], W = new T.Group(); q.scene.scale.multiplyScalar(SCHEDE[n as Genere].k); W.add(q.scene); const mx = new T.AnimationMixer(W), dove = (a: T.AnimationAction, t: number) => { a.time = t; mx.update(0); return centro({ g: W } as unknown as Creatura); }; for (const c of q.animations) { if (c.name === 'morte' || c.name === 'siede') continue; mx.stopAllAction(); const a = mx.clipAction(c, q.scene); a.play(); expect(dove(a, 0).setY(0).distanceTo(dove(a, c.duration - 1e-4).setY(0)), `${n} ${c.name}`).toBeLessThan(0.15); } } });
  it('in discesa resta a terra invece di saltellare', () => { for (const t of ['cervo', 'lepre', 'lupo', 'pallido', 'orso'] as Genere[]) { const terra = (x: number) => 60 - (x - QUI.x) * 0.4, G = mondo(terra), c = new Creatura(t, G.s.sc, QUI.x, QUI.z); c.y = terra(c.x); G.creature.push(c); c.correBranco = { x: QUI.x + 90, z: QUI.z, fino: 99 }; let su = 0; for (let i = 0; i < 150; i++) { c.passo(1 / 51, G); su = Math.max(su, c.y - terra(c.x)); } expect(su, t).toBeLessThan(0.12); } });
  it('ma giù da un salto cade davvero', () => { const terra = (x: number) => (x < QUI.x + 3 ? 20 : 16), G = mondo(terra), c = new Creatura('cervo', G.s.sc, QUI.x, QUI.z); c.y = 20; G.creature.push(c); c.correBranco = { x: QUI.x + 60, z: QUI.z, fino: 99 }; let aria = 0; for (let i = 0; i < 120; i++) { c.passo(1 / 51, G); if (c.y > terra(c.x) + 0.3) aria++; } expect(aria).toBeGreaterThan(15); expect(c.y).toBeCloseTo(16, 1); });
  it('in cima alla scala scavalca l’orlo senza sparire e ricomparire', () => { const G = mondo((x) => (x > QUI.x + 1 ? 14 : 10)), c = new Creatura('scalatore', G.s.sc, QUI.x, QUI.z), q = c as unknown as { sali: unknown }; c.y = 10; G.creature.push(c); q.sali = { t: 0, x: c.x, z: c.z, y0: 10, y1: 14, fx: 1, fz: 0 }; let salto = 0; while (q.sali) { const x = c.x, y = c.y; c.passo(1 / 51, G); salto = Math.max(salto, Math.hypot(c.x - x, c.y - y)); } expect(salto).toBeLessThan(0.15); expect(c.x).toBeCloseTo(QUI.x + 1.35, 1); });
  it('chi raggiunge la vede scorrere liscia fra una notizia e l’altra', () => {
    for (const ritardi of [[0], [0, 0.05, 0.01, 0.07, 0.02]]) { const A = mondo(), B = mondo(quota, true), a = new Creatura('cervo', A.s.sc, QUI.x + 5, QUI.z + 7), b = new Creatura('cervo', B.s.sc, a.x, a.z); A.creature.push(a); a.correBranco = { x: a.x + 90, z: a.z + 10, fino: 99 }; const posta: { t: number; f: number[] }[] = []; let inv = 0, n = 0, p = { x: a.x, z: a.z }; const V: number[] = []; for (let t = 0; t < 4; t += 1 / 51) { a.passo(1 / 51, A); if ((inv += 1 / 51) >= 0.1) { inv = 0; posta.push({ t: t + 0.06 + ritardi[n++ % ritardi.length], f: a.foto() }); } while (posta.length && posta[0].t <= t) b.imita(posta.shift()!.f); b.passo(1 / 51, B); if (t > 1.5) V.push(Math.hypot(b.x - p.x, b.z - p.z) * 51); p = { x: b.x, z: b.z }; } const mi = Math.min(...V), ma = Math.max(...V); expect(ma).toBeLessThan(8.4 * 1.45); expect(mi).toBeGreaterThan(8.4 * 0.55); }
  });
});
