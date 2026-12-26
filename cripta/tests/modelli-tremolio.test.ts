// Due facce sullo stesso piano con colori diversi "combattono" nel depth buffer e tremolano
// mentre il modello si muove (z-fighting). Qui si cercano su ogni modello, già fuso come in gioco.
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { buildEnemy, buildHero } from '../src/render/models';
import { BOSSES, ENEMIES, WANDERERS } from '../src/game/enemies';
import '../src/render/barru';
import '../src/render/aura';
import { MOUNTS } from '../src/game/cavalcature';
import { buildMount } from '../src/render/cavalcature';
import { HEROES, skinOf } from '../src/game/heroes';

type Tri = { a: THREE.Vector3; b: THREE.Vector3; c: THREE.Vector3; col: string; n: THREE.Vector3 };
function tris(root: THREE.Object3D): Tri[] {
  root.updateMatrixWorld(true);
  const out: Tri[] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const g = m.geometry;
    const pos = g.attributes.position;
    const col = g.attributes.color;
    const idx = g.index;
    const mat = Array.isArray(m.material) ? m.material[0] : m.material;
    if ((mat as THREE.Material).transparent) return;
    const n = idx ? idx.count : pos.count;
    const v = (i: number) => new THREE.Vector3().fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(m.matrixWorld);
    for (let i = 0; i < n; i += 3) {
      const a = v(i), b = v(i + 1), c = v(i + 2);
      const nn = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
      const area = nn.length() / 2;
      if (area < 1e-6) continue;
      nn.normalize();
      const ci = idx ? idx.getX(i) : i;
      const key = col ? `${col.getX(ci).toFixed(2)},${col.getY(ci).toFixed(2)},${col.getZ(ci).toFixed(2)}` : (mat as any).color?.getHexString() + (mat as any).uuid;
      out.push({ a, b, c, col: key, n: nn });
    }
  });
  return out;
}
// overlap of two coplanar triangles projected onto the dominant axes, by sampling points
function overlap(t: Tri, u: Tri): boolean {
  const ax = Math.abs(t.n.x) > Math.abs(t.n.y) ? (Math.abs(t.n.x) > Math.abs(t.n.z) ? 0 : 2) : Math.abs(t.n.y) > Math.abs(t.n.z) ? 1 : 2;
  const P = (v: THREE.Vector3) => (ax === 0 ? [v.y, v.z] : ax === 1 ? [v.x, v.z] : [v.x, v.y]);
  const inside = (p: number[], q: Tri) => {
    const [A, B, C] = [P(q.a), P(q.b), P(q.c)];
    const s = (p1: number[], p2: number[], p3: number[]) => (p1[0] - p3[0]) * (p2[1] - p3[1]) - (p2[0] - p3[0]) * (p1[1] - p3[1]);
    const d1 = s(p, A, B), d2 = s(p, B, C), d3 = s(p, C, A);
    const e = 1e-7;
    return (d1 > e && d2 > e && d3 > e) || (d1 < -e && d2 < -e && d3 < -e);
  };
  const [A, B, C] = [P(t.a), P(t.b), P(t.c)];
  for (const [wa, wb] of [[0.33, 0.33], [0.6, 0.2], [0.2, 0.6], [0.2, 0.2], [0.45, 0.45], [0.1, 0.45], [0.45, 0.1]]) {
    const wc = 1 - wa - wb;
    const p = [A[0] * wa + B[0] * wb + C[0] * wc, A[1] * wa + B[1] * wb + C[1] * wc];
    if (inside(p, u)) return true;
  }
  return false;
}
const ray = new THREE.Raycaster();
function hidden(root: THREE.Object3D, t: Tri): boolean {
  const c = new THREE.Vector3().add(t.a).add(t.b).add(t.c).multiplyScalar(1 / 3);
  ray.set(c.clone().addScaledVector(t.n, 0.0015), t.n);
  ray.far = 0.6;
  const hits = ray.intersectObject(root, true);
  // se uscendo dalla faccia si incontra il retro di un altro pezzo, la faccia è dentro un solido
  return hits.some((h) => h.face && h.face.normal.clone().transformDirection(h.object.matrixWorld).dot(t.n) > 0.5);
}
function fights(R: THREE.Object3D): string[] {
  // il contorno scuro avvolge tutto il modello: per questo controllo si toglie
  const hulls: THREE.Object3D[] = [];
  R.traverse((o) => o.userData.contorno && hulls.push(o));
  for (const h of hulls) h.removeFromParent();
  const T = tris(R);
  R.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined; if (m) for (const mm of Array.isArray(m) ? m : [m]) mm.side = THREE.DoubleSide; });
  const groups = new Map<string, Tri[]>();
  for (const t of T) {
    if (t.n.y < -0.3) continue; // le facce rivolte in basso dalla camera non si vedono mai
    const d = t.n.dot(t.a);
    const k = `${t.n.x.toFixed(2)},${t.n.y.toFixed(2)},${t.n.z.toFixed(2)},${(Math.round(d / 0.0002) * 0.0002).toFixed(4)}`;
    (groups.get(k) ?? groups.set(k, []).get(k)!).push(t);
  }
  const out: string[] = [];
  for (const [k, g] of groups) {
    if (g.length < 2) continue;
    for (let i = 0; i < g.length; i++)
      for (let j = i + 1; j < g.length; j++) {
        if (g[i].col === g[j].col) continue;
        if ((overlap(g[i], g[j]) || overlap(g[j], g[i])) && !hidden(R, g[i]) && !hidden(R, g[j])) out.push(k);
      }
  }
  return out;
}

describe('modelli senza tremolio', () => {
  it('nessun eroe, in nessuna veste, ha due facce visibili sullo stesso piano', () => {
    const rep: string[] = [];
    for (const def of HEROES)
      for (const sk of def.skins) {
        const f = fights(buildHero(def, skinOf(def, sk.id)).root);
        if (f.length) rep.push(`${def.id}/${sk.id}: ${f.length} (${f[0]})`);
      }
    expect(rep).toEqual([]);
  }, 60000);
  it('nessun mostro o boss ha due facce visibili sullo stesso piano', () => {
    const rep: string[] = [];
    for (const def of [...ENEMIES, ...BOSSES, ...WANDERERS]) {
      const f = fights(buildEnemy(def).root);
      if (f.length) rep.push(`${def.id}: ${f.length} (${f[0]})`);
    }
    expect(rep).toEqual([]);
  }, 60000);
  it('nessuna cavalcatura (viva o in mostra nella stalla) ha due facce visibili sullo stesso piano', () => {
    const rep: string[] = [];
    for (const m of MOUNTS)
      for (const ferma of [false, true]) {
        const f = fights(buildMount(m.id, ferma).root);
        if (f.length) rep.push(`${m.id}: ${f.length} (${f[0]})`);
      }
    expect(rep).toEqual([]);
  });
});
