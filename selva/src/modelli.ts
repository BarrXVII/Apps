/** I modelli animati e le cose in mano, già low poly. */
import * as T from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
export const BESTIE: Record<string, GLTF> = {}; const cose = new Map<string, T.BufferGeometry>();
export async function carica(su: (k: number) => void) { const l = ['cose', 'pallido', 'radice', 'cervo', 'lepre']; let n = 0; await Promise.all(l.map(async (k) => { const g = await gl.loadAsync(`./m/${k}.glb`); if (k === 'cose') { g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { const m = o as T.Mesh; if (!m.isMesh) return; const s = m.geometry, q = new T.BufferGeometry(), p = s.attributes.position, c = s.attributes.color, a = new Float32Array(p.count * 3), b = new Float32Array(p.count * 3), v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray(a, i * 3); b[i * 3] = c.getX(i); b[i * 3 + 1] = c.getY(i); b[i * 3 + 2] = c.getZ(i); } q.setAttribute('position', new T.BufferAttribute(a, 3)); q.setAttribute('color', new T.BufferAttribute(b, 3)); q.computeVertexNormals(); q.computeBoundingSphere(); cose.set(m.name || o.parent!.name, q); }); } else BESTIE[k] = g; su(++n / l.length); })); }
export const cosa = (n: string) => { const g = cose.get(n); if (!g) throw new Error('manca ' + n + ' tra ' + [...cose.keys()].join()); return g; };
