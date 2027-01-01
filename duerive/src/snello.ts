// In campo i personaggi sono alti un dito: gli stessi modelli della schermata iniziale, con meno triangoli dove la forma è piatta.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshoptSimplifier as S } from 'meshoptimizer/simplifier';
import type { IdFigura } from './carte';

let pronto = false;
/** dove il browser blocca WebAssembly si scolpisce più grosso, così il peso resta basso lo stesso */
export const granaVera = (g: number) => (g > 1 && !pronto ? g * 1.45 : g);
export const prontoSnello = S.ready.then(() => { pronto = S.supported; }, () => {});
const TETTO: Partial<Record<IdFigura, number>> = { arcieri: 4200, fungacci: 2600, corvi: 3000, golem: 5200, cinghiale: 4800, polena: 8500, galeone: 15000, zattera: 7000, coffa: 7000, balestra: 5000, fungaia: 4000, mozzo: 4500, capitano: 5500, bruna: 7000, vesper: 7000, medusa: 4200, talpa: 4800, castoro: 5000, granchio: 5500, spettro: 4800, tamburo: 4500, onda: 1600 };

export function snellisci(g0: THREE.BufferGeometry, id: IdFigura | number): THREE.BufferGeometry {
  const g = mergeVertices(g0, 1e-3); if (!pronto) return g;
  const ix = new Uint32Array(g.index!.array), n = g.attributes.position.count, tetto = (typeof id === 'number' ? id : TETTO[id] ?? 5500) * 3; if (ix.length <= tetto) return g;
  const no = g.attributes.normal, co = g.attributes.color, at = new Float32Array(n * 6);
  for (let i = 0; i < n; i++) at.set([no.getX(i), no.getY(i), no.getZ(i), co.getX(i), co.getY(i), co.getZ(i)], i * 6);
  const [nuovi] = S.simplifyWithAttributes(ix, g.attributes.position.array as Float32Array, 3, at, 6, [0.25, 0.25, 0.25, 0.9, 0.9, 0.9], null, tetto, 0.03, ['Permissive']);
  // si tengono solo i vertici ancora usati
  const [mappa, usati] = S.compactMesh(nuovi), o = new THREE.BufferGeometry();
  for (const k in g.attributes) { const a = g.attributes[k] as THREE.BufferAttribute, w = a.itemSize, A = new (a.array.constructor as Float32ArrayConstructor)(usati * w); for (let i = 0; i < n; i++) if (mappa[i] !== 0xffffffff) for (let c = 0; c < w; c++) A[mappa[i] * w + c] = a.array[i * w + c]; o.setAttribute(k, new THREE.BufferAttribute(A, w, a.normalized)); }
  o.setIndex(new THREE.BufferAttribute(usati > 65535 ? nuovi : new Uint16Array(nuovi), 1)); g.dispose(); g0.dispose(); return o;
}
