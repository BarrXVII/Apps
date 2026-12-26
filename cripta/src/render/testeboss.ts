// Le teste vere dei boss per la sala dei trofei: si prendono dal loro modello, così i cimeli somigliano
// sempre a chi si è battuto anche quando il modello cambia. Tutto finisce nelle mesh della sala, coi
// colori nei vertici: nessun disegno in più.
import * as THREE from 'three';
import { ENEMY_BY_ID } from '../game/enemies';
import { berretto } from './berretto';
import type { Forme } from './forme';
import { Kit, buildEnemy } from './models';

const _c = new THREE.Color(), _e = new THREE.Color();

/** Versa un gruppo di mesh nelle due raccolte (solido e luce), poggiato in (x, y, z) dentro il suo spazio. */
function versa(g: THREE.Object3D, solido: Forme, luce: Forme, at: readonly [number, number, number], lato: number, alto: number, k = 0) {
  g.updateMatrixWorld(true);
  const pezzi: THREE.Mesh[] = [];
  // le palpebre chiuse stanno nascoste finché il mostro non batte gli occhi: si salta quel che non si vede
  g.traverseVisible((o) => {
    const m = o as THREE.Mesh;
    // il contorno nero serve ai mostri vivi: i mobili della casa non ce l'hanno
    if (m.isMesh && (m.material as THREE.Material).side !== THREE.BackSide) pezzi.push(m);
  });
  const box = new THREE.Box3();
  for (const m of pezzi) box.expandByObject(m);
  const d = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const s = k || Math.min(lato / d.x, alto / d.y, (lato * 1.05) / d.z);
  const posa = new THREE.Matrix4().makeScale(s, s, s).setPosition(at[0] - c.x * s, at[1] - box.min.y * s, at[2] - c.z * s);
  for (const m of pezzi) {
    const mt = m.material as THREE.MeshStandardMaterial;
    const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    q.applyMatrix4(new THREE.Matrix4().multiplyMatrices(posa, m.matrixWorld));
    const n = q.getAttribute('position').count;
    // facce piatte, come nel modello
    q.computeVertexNormals();
    const nr = q.getAttribute('normal'), vc = mt.vertexColors ? q.getAttribute('color') : null;
    const accesa = (mt as unknown as THREE.MeshBasicMaterial).isMeshBasicMaterial || (!!mt.emissive && mt.emissiveIntensity > 0.45 && mt.emissive.r + mt.emissive.g + mt.emissive.b > 0.3);
    _c.copy(mt.color);
    if (mt.emissive) _c.add(_e.copy(mt.emissive).multiplyScalar(Math.min(1, mt.emissiveIntensity) * 0.6));
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const l = accesa ? 1 : 0.92 + 0.2 * nr.getY(i);
      col[i * 3] = Math.min(1, _c.r * l * (vc ? vc.getX(i) : 1));
      col[i * 3 + 1] = Math.min(1, _c.g * l * (vc ? vc.getY(i) : 1));
      col[i * 3 + 2] = Math.min(1, _c.b * l * (vc ? vc.getZ(i) : 1));
    }
    for (const a of Object.keys(q.attributes)) if (a !== 'position' && a !== 'normal') q.deleteAttribute(a);
    q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).fill(0).map((_, i) => (i % 2 ? UV_LISCIA : 0)), 2));
    q.setAttribute('color', new THREE.BufferAttribute(col, 3));
    q.userData.ombra = true;
    (accesa ? luce : solido).parts.push(q);
  }
}
/** un punto della fascia liscia nella texture comune degli oggetti costruiti */
const UV_LISCIA = 0.88;

/** Mette sul piedistallo la testa del boss, com'è nel suo modello. Falso se non ne ha una. */
export function testaVera(id: string, solido: Forme, luce: Forme, x: number, y: number, z: number): boolean {
  const def = ENEMY_BY_ID[id];
  if (!def || id === 'boss-barru' || id === 'boss-aura') return false;
  const rig = buildEnemy(def);
  if (!rig.head) return false;
  rig.head.removeFromParent();
  rig.head.position.set(0, 0, 0);
  rig.head.rotation.set(0, 0, 0);
  versa(rig.head, solido, luce, [x, y, z], 0.98, 1.1);
  rig.root.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  rig.head.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  for (const m of rig.mats) m.dispose();
  return true;
}

/** Il berretto di Barrù, lo stesso che porta in testa, con la sua firma. */
export function berrettoVero(solido: Forme, luce: Forme, x: number, y: number, z: number) {
  const k = new Kit();
  const g = berretto(k, 0.42, 1.14, 0.66);
  versa(g, solido, luce, [x, y, z], 1.15, 1);
  g.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  for (const m of k.mats) m.dispose();
}
