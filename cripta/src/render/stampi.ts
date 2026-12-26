// Lo stampo di ogni mostro. Il modello si costruisce una volta sola (sotto la schermata di caricamento),
// le parti dello stesso materiale diventano una mesh sola con le parti del corpo come ossa, e ogni mostro
// in scena ne è una copia: stesse forme nella scheda grafica, ossa e tinte sue. Si muove e si colora come
// prima, ma chiede 2-5 disegni invece di 20-40 e nasce in una frazione di millesimo.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { EnemyDef } from '../game/enemies';
import { buildEnemy, flipWinding, type Rig } from './models';

/** Le parti che si muovono da sole: restano nodi a sé. */
function mobili(rig: Rig): Set<THREE.Object3D> {
  const s = new Set<THREE.Object3D>([rig.root, rig.body]);
  for (const o of [rig.legL, rig.legR, rig.armL, rig.armR, rig.head, rig.jaw, rig.pain, ...(rig.wings ?? []), ...(rig.extraLegs ?? []), ...(rig.sway ?? []), ...(rig.wag ?? []), ...(rig.spin ?? []), ...(rig.mani ?? [])]) if (o) s.add(o);
  return s;
}

/** Porta una forma nelle coordinate di `m` senza toccare la lunghezza delle normali (due = pelle morbida, vedi retro.ts). */
function porta(g: THREE.BufferGeometry, m: THREE.Matrix4) {
  g.attributes.position.applyMatrix4(m);
  const N = g.attributes.normal as THREE.BufferAttribute | undefined;
  if (!N) return;
  const nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3();
  for (let i = 0; i < N.count; i++) {
    const l = v.fromBufferAttribute(N, i).length();
    v.applyMatrix3(nm).setLength(l);
    N.setXYZ(i, v.x, v.y, v.z);
  }
}

/** Unisce le mesh dello stesso materiale delle varie parti del corpo. Velate, nascoste e dolore restano a sé. */
export function unisciMostro(rig: Rig): Rig {
  const fermi = mobili(rig);
  type Pezzo = { m: THREE.Mesh; osso: THREE.Object3D; sciolto: boolean };
  const gruppi = new Map<string, Pezzo[]>();
  const visita = (o: THREE.Object3D, solo: boolean) => {
    if (o === rig.pain || !o.visible) return;
    solo ||= !!o.userData.unito;
    const m = o as THREE.Mesh;
    const mat = m.material as THREE.Material | undefined;
    if (m.isMesh && mat && !Array.isArray(mat) && !(m as THREE.InstancedMesh).isInstancedMesh && !mat.transparent && !m.geometry.morphAttributes.position && m.renderOrder === 0) {
      // una mesh che nessuno muove si scioglie nella parte a cui è attaccata: un osso e un nodo in meno
      const sciolto = !solo && !fermi.has(m) && !m.children.length && !!m.parent;
      const k = [mat.uuid, !!m.geometry.attributes.color, !!m.geometry.attributes.uv].join();
      const p = { m, osso: sciolto ? m.parent! : m, sciolto };
      const l = gruppi.get(k);
      if (l) l.push(p);
      else gruppi.set(k, [p]);
    }
    for (const c of o.children) visita(c, solo);
  };
  visita(rig.root, false);
  const liste = [...gruppi.values()].filter((l) => l.length > 1);
  if (!liste.length) return rig;
  rig.root.updateMatrixWorld(true);
  const ossa: THREE.Object3D[] = [];
  const indice = new Map<THREE.Object3D, number>();
  const nuove: { g: THREE.BufferGeometry; l: Pezzo[] }[] = [];
  const centro = new THREE.Vector3(0, rig.height * 0.5, 0), v = new THREE.Vector3();
  const giu = rig.root.matrixWorld.clone().invert(), inRoot = new THREE.Matrix4();
  let raggio = Math.max(1.6, rig.height);
  for (const l of liste) {
    const geos = l.map(({ m, osso, sciolto }) => {
      let i = indice.get(osso);
      if (i === undefined) indice.set(osso, (i = ossa.push(osso) - 1));
      const src = m.geometry, g = new THREE.BufferGeometry();
      for (const a of ['position', 'normal', 'uv', 'color']) if (src.attributes[a]) g.setAttribute(a, src.attributes[a].clone());
      const P = src.attributes.position, n = P.count;
      g.setIndex(src.index ? src.index.clone() : Array.from({ length: n }, (_, q) => q));
      if (m.matrixWorld.determinant() < 0) flipWinding(g);
      inRoot.multiplyMatrices(giu, m.matrixWorld);
      for (let q = 0; q < n; q++) raggio = Math.max(raggio, v.fromBufferAttribute(P, q).applyMatrix4(inRoot).distanceTo(centro) * 1.3);
      if (sciolto) porta(g, m.matrix);
      const si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
      for (let q = 0; q < n; q++) (si[q * 4] = i!), (sw[q * 4] = 255);
      g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
      return g;
    });
    const g = mergeGeometries(geos, false);
    if (!g) return rig;
    nuove.push({ g, l });
  }
  const scheletro = new THREE.Skeleton(ossa as THREE.Bone[], ossa.map(() => new THREE.Matrix4()));
  const sfera = new THREE.Sphere(centro, raggio);
  const niente = new THREE.BufferGeometry();
  niente.userData.shared = true;
  for (const { g, l } of nuove) {
    const pelle = new THREE.SkinnedMesh(g, l[0].m.material as THREE.Material);
    pelle.userData.contorno = l[0].m.userData.contorno;
    pelle.bind(scheletro, new THREE.Matrix4());
    pelle.boundingSphere = sfera;
    for (const { m, sciolto } of l) {
      if (sciolto) {
        m.removeFromParent();
        continue;
      }
      m.layers.disableAll();
      m.geometry = niente;
    }
    rig.root.add(pelle);
  }
  return rig;
}

class NonCopiabile extends Error {}

/** Una copia dello stampo: forme condivise, nodi, ossa e materiali tinti (rig.mats, rig.pulse) suoi. */
export function copiaRig(rig: Rig): Rig {
  const nodi = new Map<THREE.Object3D, THREE.Object3D>();
  const tinti = new Set<THREE.Material>([...rig.mats, ...(rig.pulse ?? [])]);
  const mats = new Map<THREE.Material, THREE.Material>();
  const mat = (m: THREE.Material) => {
    if (!tinti.has(m)) return m;
    let n = mats.get(m);
    if (!n) {
      mats.set(m, (n = m.clone()));
      n.userData = { ...m.userData };
    }
    return n;
  };
  const pelli: [THREE.SkinnedMesh, THREE.SkinnedMesh][] = [];
  const copia = (o: THREE.Object3D): THREE.Object3D => {
    const m = o as THREE.Mesh;
    let n: THREE.Object3D;
    if ((o as THREE.SkinnedMesh).isSkinnedMesh) {
      n = new THREE.SkinnedMesh(m.geometry, mat(m.material as THREE.Material));
      pelli.push([o as THREE.SkinnedMesh, n as THREE.SkinnedMesh]);
    } else if (o.type === 'Mesh' && !Array.isArray(m.material)) n = new THREE.Mesh(m.geometry, mat(m.material));
    else if (o.type === 'Group') n = new THREE.Group();
    else if (o.type === 'Object3D') n = new THREE.Object3D();
    else throw new NonCopiabile(o.type);
    n.name = o.name;
    n.rotation.order = o.rotation.order;
    n.position.copy(o.position);
    n.quaternion.copy(o.quaternion);
    n.scale.copy(o.scale);
    n.visible = o.visible;
    n.renderOrder = o.renderOrder;
    n.frustumCulled = o.frustumCulled;
    n.layers.mask = o.layers.mask;
    nodi.set(o, n);
    for (const c of o.children) n.add(copia(c));
    return n;
  };
  copia(rig.root);
  const rifai = (x: unknown): unknown => {
    if (x === null || typeof x !== 'object') {
      if (typeof x === 'function') throw new NonCopiabile('funzione');
      return x;
    }
    if ((x as THREE.Object3D).isObject3D) {
      const n = nodi.get(x as THREE.Object3D);
      if (!n) throw new NonCopiabile('fuori dal modello');
      return n;
    }
    if ((x as THREE.Material).isMaterial) return mat(x as THREE.Material);
    if (x instanceof THREE.Vector3 || x instanceof THREE.Color) return x.clone();
    if (Array.isArray(x)) return x.map(rifai);
    if (Object.getPrototypeOf(x) !== Object.prototype) throw new NonCopiabile(x.constructor?.name);
    return Object.fromEntries(Object.entries(x).map(([k, q]) => [k, rifai(q)]));
  };
  for (const [o, n] of nodi) n.userData = rifai(o.userData) as Record<string, unknown>;
  const scheletri = new Map<THREE.Skeleton, THREE.Skeleton>();
  for (const [o, n] of pelli) {
    let s = scheletri.get(o.skeleton);
    if (!s) scheletri.set(o.skeleton, (s = new THREE.Skeleton(o.skeleton.bones.map((b) => nodi.get(b) as THREE.Bone), o.skeleton.boneInverses)));
    n.bind(s, o.bindMatrix);
    n.boundingSphere = o.boundingSphere;
  }
  return rifai({ ...rig }) as Rig;
}

/** Forme e materiali comuni a tutte le copie: chi toglie un mostro dalla scena non li libera. */
function comuni(rig: Rig) {
  const tinti = new Set<THREE.Material>([...rig.mats, ...(rig.pulse ?? [])]);
  rig.root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    m.geometry.userData.shared = true;
    for (const q of Array.isArray(m.material) ? m.material : [m.material]) if (!tinti.has(q)) q.userData.shared = true;
  });
}

const stampi = new Map<string, Rig | null>();
/** Un mostro pronto da mettere in scena. */
export function mostro(def: EnemyDef): Rig {
  // Barrù ha un modello speciale, seguito pezzo per pezzo da render/barru.ts
  if (def.id === 'boss-barru' || def.id === 'boss-aura') return buildEnemy(def);
  let s = stampi.get(def.id);
  if (s === undefined) {
    s = unisciMostro(buildEnemy(def));
    comuni(s);
    try {
      copiaRig(s);
    } catch (e) {
      if (!(e instanceof NonCopiabile)) throw e;
      if (import.meta.env?.DEV) console.warn('stampo non copiabile', def.id, e.message);
      s = null;
    }
    stampi.set(def.id, s);
  }
  return s ? copiaRig(s) : unisciMostro(buildEnemy(def));
}

/** La tavoletta delle ossa sta nella scheda grafica: va liberata col mostro. */
export function liberaOssa(root: THREE.Object3D) {
  root.traverse((o) => (o as THREE.SkinnedMesh).skeleton?.dispose());
}

const calchi = new Map<string, THREE.Object3D>();
/** Un oggetto qualsiasi rifatto di continuo (monete, frecce, forzieri): si modella la prima volta, poi copie con la stessa forma. */
export function calco<T extends THREE.Object3D>(chiave: string, fai: () => T): T {
  let o = calchi.get(chiave) as T | undefined;
  if (!o) {
    calchi.set(chiave, (o = fai()));
    o.traverse((q) => {
      const m = q as THREE.Mesh;
      if (!m.isMesh) return;
      m.geometry.userData.shared = true;
      (m.material as THREE.Material).userData.shared = true;
    });
  }
  return o.clone() as T;
}
