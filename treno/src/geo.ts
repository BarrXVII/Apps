import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
/** Costruttore low poly: pezzi colorati per vertice, facce piatte, un solo mesh per gruppo di pezzi. */
export interface Pz { rx?: number; ry?: number; rz?: number; luce?: boolean; st?: number; stz?: number; ruv?: number; sx?: number; sy?: number; sz?: number; ombra?: number }
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), C = new T.Color();
const rnd = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export class Geo {
  s: T.BufferGeometry[] = []; l: T.BufferGeometry[] = [];
  add(g: T.BufferGeometry, c: number, x: number, y: number, z: number, o: Pz = {}) {
    if (g.index) g = g.toNonIndexed(); else g = g.clone();
    const p = g.attributes.position as T.BufferAttribute; g.computeBoundingBox(); const b = g.boundingBox!, h = b.max.y - b.min.y || 1;
    const col = new Float32Array(p.count * 3), base = new T.Color(c);
    for (let i = 0; i < p.count; i++) {
      let px = p.getX(i), py = p.getY(i), pz = p.getZ(i); const f = (py - b.min.y) / h;
      if (o.st !== undefined) px *= 1 + (o.st - 1) * f; if ((o.stz ?? o.st) !== undefined) pz *= 1 + ((o.stz ?? o.st)! - 1) * f;
      if (o.ruv) { const a = rnd(Math.round(px * 50), Math.round(py * 50), Math.round(pz * 50)) - 0.5, d = rnd(Math.round(pz * 50), Math.round(px * 50), Math.round(py * 50)) - 0.5; px += a * o.ruv; py += d * o.ruv; pz += (a + d) * 0.7 * o.ruv; }
      p.setXYZ(i, px, py, pz);
      const t = o.luce ? 1 : (1 - (o.ombra ?? 0.3)) + (o.ombra ?? 0.3) * f;
      const k = o.luce ? 1 : t * (0.95 + 0.1 * rnd(Math.floor(i / 3), c % 97, 3));
      C.copy(base).multiplyScalar(k); col[i * 3] = C.r; col[i * 3 + 1] = C.g; col[i * 3 + 2] = C.b;
    }
    g.setAttribute('color', new T.BufferAttribute(col, 3)); g.deleteAttribute('uv');
    M.compose(new T.Vector3(x, y, z), Q.setFromEuler(E.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)), new T.Vector3(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1));
    g.applyMatrix4(M); g.computeVertexNormals(); (o.luce ? this.l : this.s).push(g); return this;
  }
  box(w: number, h: number, d: number, c: number, x = 0, y = 0, z = 0, o?: Pz) { return this.add(new T.BoxGeometry(w, h, d), c, x, y, z, o); }
  cil(ra: number, rb: number, h: number, n: number, c: number, x = 0, y = 0, z = 0, o?: Pz) { return this.add(new T.CylinderGeometry(ra, rb, h, n), c, x, y, z, o); }
  cono(r: number, h: number, n: number, c: number, x = 0, y = 0, z = 0, o?: Pz) { return this.add(new T.ConeGeometry(r, h, n), c, x, y, z, o); }
  ico(r: number, c: number, x = 0, y = 0, z = 0, o?: Pz, d = 0) { return this.add(new T.IcosahedronGeometry(r, d), c, x, y, z, o); }
  geoS() { return this.s.length ? mergeGeometries(this.s)! : null; }
  geoL() { return this.l.length ? mergeGeometries(this.l)! : null; }
  /** Mesh finito: `mat` per i pezzi normali, uno condiviso per quelli che fanno luce. */
  mesh(mat: T.Material = MAT, ombra = true): T.Group {
    const g = new T.Group(), a = this.geoS(), b = this.geoL();
    if (a) { const m = new T.Mesh(a, mat); m.castShadow = ombra; m.receiveShadow = true; g.add(m); }
    if (b) g.add(new T.Mesh(b, LUCE));
    return g;
  }
}
export const MAT = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
export const LUCE = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
