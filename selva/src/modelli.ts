/** I modelli animati e le cose in mano, già low poly. */
import * as T from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
export const BESTIE: Record<string, GLTF> = {}; const cose = new Map<string, T.BufferGeometry>(), FERME = ['cose', 'roba'];
/** Appiattisce ogni oggetto fermo in una geometria con posizione, normale e colore. */
function stacca(g: GLTF) { g.scene.updateMatrixWorld(true); g.scene.traverse((o) => { const m = o as T.Mesh; if (!m.isMesh) return; const s = m.geometry, q = new T.BufferGeometry(), p = s.attributes.position, c = s.attributes.color, a = new Float32Array(p.count * 3), b = new Float32Array(p.count * 3), v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray(a, i * 3); b[i * 3] = c.getX(i); b[i * 3 + 1] = c.getY(i); b[i * 3 + 2] = c.getZ(i); } q.setAttribute('position', new T.BufferAttribute(a, 3)); q.setAttribute('color', new T.BufferAttribute(b, 3)); q.computeVertexNormals(); q.computeBoundingSphere(); cose.set(m.name || o.parent!.name, q); }); }
export async function carica(su: (k: number) => void) { const l = [...FERME, 'pallido', 'radice', 'cervo', 'lepre', 'volpe', 'cinghiale', 'lupo', 'orso', 'lago', 'ocra']; let n = 0; await Promise.all(l.map(async (k) => { const g = await gl.loadAsync(`./m/${k}.glb`); if (FERME.includes(k)) stacca(g); else BESTIE[k] = g; su(++n / l.length); })); }
export const cosa = (n: string) => { const g = cose.get(n); if (!g) throw new Error('manca ' + n + ' tra ' + [...cose.keys()].join()); return g; };
const misurate = new Map<string, T.BufferGeometry>();
/** Lo stesso oggetto poggiato a terra, centrato, col lato più lungo di l metri. */
export function aMisura(n: string, l: number) { const k = n + l; let g = misurate.get(k); if (!g) { g = cosa(n).clone(); g.computeBoundingBox(); const b = g.boundingBox!, d = b.getSize(new T.Vector3()), s = l / Math.max(d.x, d.y, d.z); g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale(s, s, s); g.computeBoundingSphere(); misurate.set(k, g); } return g; }
