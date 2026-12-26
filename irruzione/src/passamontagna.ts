/** Il passamontagna nasce dalla testa di chi lo porta: stessa pelle, stesse ossa, qualche millimetro più in fuori. Così segue ogni movimento e non può entrarci dentro. */
import * as T from 'three';
import { illumina } from './luce';
type Ossa = Record<string, T.Bone>;
interface Calco { maglia: T.BufferGeometry; pelle: T.BufferGeometry }
const calchi = new Map<string, Calco>(); let trama: { alfa: T.Texture; rilievo: T.Texture } | null = null;
const ALTO = 0.4, SOTTO = 0.05; // quanto copre in verticale la trama, e quanto scende sotto il collo
function disegna() {
  if (trama) return trama; const S = 512, tela = () => { const c = document.createElement('canvas'); c.width = c.height = S; return c; };
  const a = tela(), g = a.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, S, S); g.fillStyle = '#000'; g.fillRect(0, S - 6, S, 6);
  const b = tela(), h = b.getContext('2d')!; for (let x = 0; x < S; x++) for (let y = 0; y < S; y += 4) { const r = 0.5 + 0.5 * Math.cos((x / 8) * Math.PI * 2), m = 0.5 + 0.5 * Math.cos((y / 16 + (x % 8) / 8) * Math.PI * 2), v = Math.round(70 + r * 120 + m * 50); h.fillStyle = `rgb(${v},${v},${v})`; h.fillRect(x, y, 1, 4); }
  const alfa = new T.CanvasTexture(a), rilievo = new T.CanvasTexture(b); for (const t of [alfa, rilievo]) { t.wrapS = T.RepeatWrapping; t.anisotropy = 4; } rilievo.wrapT = T.RepeatWrapping; rilievo.repeat.set(2, 1.5); return (trama = { alfa, rilievo });
}
function calca(nome: string, pelle: T.SkinnedMesh, ossa: Ossa): Calco {
  const fatto = calchi.get(nome); if (fatto) return fatto;
  const g = pelle.geometry, P = g.attributes.position, ix = g.index!, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight, nomi = pelle.skeleton.bones.map((b) => b.name), n = P.count, v = new T.Vector3();
  const W = (b: string) => new T.Vector3().setFromMatrixPosition(ossa[b].matrixWorld), occhi = W('eye_l').add(W('eye_r')).multiplyScalar(0.5), collo = W('neck'), avanti = new T.Vector3(occhi.x - W('head').x, 0, occhi.z - W('head').z).normalize(), lato = new T.Vector3(avanti.z, 0, -avanti.x);
  // posizione vera di ogni punto, in metri, e quanto è "testa"
  const w: T.Vector3[] = [], testa = new Float32Array(n), occhio = new Uint8Array(n); for (let i = 0; i < n; i++) { pelle.getVertexPosition(i, v).applyMatrix4(pelle.matrixWorld); w.push(v.clone()); for (let k = 0; k < 4; k++) { const b = nomi[SI.getComponent(i, k)], p = SW.getComponent(i, k); if (!/^(spine|shoulder|upperarm|hip|root)/.test(b)) testa[i] += p; if (/^eye_/.test(b) && p > 0.5) occhio[i] = 1; } }
  // si uniscono i punti doppi lungo le cuciture, altrimenti la maglia si aprirebbe
  const chiave = new Map<string, number>(), di = new Int32Array(n), W2: T.Vector3[] = []; for (let i = 0; i < n; i++) { const k = `${Math.round(w[i].x * 2500)},${Math.round(w[i].y * 2500)},${Math.round(w[i].z * 2500)}`; let j = chiave.get(k); if (j === undefined) { j = W2.length; W2.push(w[i].clone()); chiave.set(k, j); } di[i] = j; }
  // solo l'isola della testa: occhi, denti e lingua restano fuori
  const tri: number[] = [], padre = W2.map((_, i) => i), radice = (i: number): number => { while (padre[i] !== i) i = padre[i] = padre[padre[i]]; return i; };
  const orlo = collo.y - SOTTO; for (let t = 0; t < ix.count; t += 3) { const q = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)]; if (q.every((i) => testa[i] > 0.25 && !occhio[i] && w[i].y > orlo - 0.02)) { tri.push(t); const [a, b, c] = q.map((i) => radice(di[i])); padre[b] = a; padre[radice(c)] = radice(a); } }
  const conta = new Map<number, number>(); for (const t of tri) { const r = radice(di[ix.getX(t)]); conta.set(r, (conta.get(r) ?? 0) + 1); } const isola = [...conta].sort((a, b) => b[1] - a[1])[0][0], mia = new Set(tri.filter((t) => radice(di[ix.getX(t)]) === isola));
  // centro del capo, per girare attorno alla testa
  const asse = occhi.clone().addScaledVector(avanti, -0.095), uv = (p: T.Vector3) => { const x = p.x - asse.x, z = p.z - asse.z; return [0.5 + Math.atan2(x * lato.x + z * lato.z, x * avanti.x + z * avanti.z) / (Math.PI * 2), (p.y - orlo) / ALTO]; };
  // quanto si è vicini all'apertura degli occhi: 1 sul bordo, meno dentro, più fuori
  const buco = (p: T.Vector3) => { const [u, q] = uv(p), dx = (u - 0.5) * Math.PI * 2 * 0.1, dy = q * ALTO + orlo - occhi.y; return Math.hypot(dx / 0.066, dy / 0.021); };
  // la maglia: liscia sopra i capelli e le orecchie, aderente attorno agli occhi
  const m = W2.map((p) => p.clone()), vicini: Set<number>[] = W2.map(() => new Set()); for (const t of mia) { const [a, b, c] = [0, 1, 2].map((k) => di[ix.getX(t + k)]); vicini[a].add(b).add(c); vicini[b].add(a).add(c); vicini[c].add(a).add(b); }
  const via = new Set<number>(), resta = new Set<number>(); for (const t of mia) { const q = [0, 1, 2].map((k) => ix.getX(t + k)); if (q.every((i) => buco(w[i]) > 1.45 && w[i].y > orlo + 0.03)) via.add(t); else q.forEach((i) => resta.add(di[i])); }
  const usati = [...new Set([...mia].flatMap((t) => [0, 1, 2].map((k) => di[ix.getX(t + k)])))], lisc = new Float32Array(W2.length); for (const i of usati) lisc[i] = resta.has(i) ? 0 : T.MathUtils.clamp((buco(W2[i]) - 2.2) / 1.6, 0, 1) * T.MathUtils.clamp((W2[i].y - collo.y - 0.02) / 0.04, 0, 1) * 0.6;
  for (let giro = 0; giro < 14; giro++) { const nu = usati.map((i) => { const s = new T.Vector3(); for (const j of vicini[i]) s.add(m[j]); return s.divideScalar(vicini[i].size || 1); }); usati.forEach((i, k) => m[i].lerp(nu[k], lisc[i])); }
  const N = W2.map(() => new T.Vector3()), e1 = new T.Vector3(), e2 = new T.Vector3(); for (const t of mia) { const [a, b, c] = [0, 1, 2].map((k) => di[ix.getX(t + k)]); e1.subVectors(m[b], m[a]).cross(e2.subVectors(m[c], m[a])); N[a].add(e1); N[b].add(e1); N[c].add(e1); } for (const i of usati) { N[i].normalize(); m[i].addScaledVector(N[i], 0.0042 + 0.0025 * lisc[i]); }
  // dal mondo alle misure della pelle
  const osso = nomi.indexOf('head'), M = new T.Matrix4().multiplyMatrices(ossa.head.matrixWorld, pelle.skeleton.boneInverses[osso]).multiply(pelle.bindMatrix).premultiply(pelle.bindMatrixInverse).premultiply(pelle.matrixWorld).invert(), nm = new T.Matrix3().getNormalMatrix(M);
  const pos: number[] = [], nor: number[] = [], tex: number[] = [], si: number[] = [], sw: number[] = [];
  for (const t of mia) { const q = [0, 1, 2].map((k) => ix.getX(t + k)), U = q.map((i) => uv(w[i])); if (Math.max(...U.map((x) => x[0])) - Math.min(...U.map((x) => x[0])) > 0.5) for (const x of U) if (x[0] < 0.5) x[0] += 1; q.forEach((i, k) => { v.copy(m[di[i]]).applyMatrix4(M); pos.push(v.x, v.y, v.z); v.copy(N[di[i]]).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); tex.push(U[k][0], U[k][1]); for (let c = 0; c < 4; c++) { si.push(SI.getComponent(i, c)); sw.push(SW.getComponent(i, c)); } }); }
  for (let t = 0; t < ix.count; t += 3) if (!via.has(t)) { const q = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)]; if (!mia.has(t) && q.every((i) => testa[i] > 0.6 && !occhio[i] && w[i].y > orlo + 0.03 && buco(w[i]) > 1.75)) via.add(t); } // denti e lingua
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(tex, 2)); G.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); G.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4));
  const sotto = g.clone(), I: number[] = []; for (let t = 0; t < ix.count; t += 3) if (!via.has(t)) I.push(ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)); sotto.setIndex(I); // quello che la stoffa copre non si disegna
  const r = { maglia: G, pelle: sotto }; calchi.set(nome, r); return r;
}
/** Da chiamare con il corpo nella posa di riposo. */
export function indossa(nome: string, pelle: T.SkinnedMesh, ossa: Ossa, cubo: { value: T.Color[] }) {
  const c = calca(nome, pelle, ossa), t = disegna();
  // l'apertura è un'ellisse alla quota degli occhi di questa testa
  const occhi = (ossa.eye_l.getWorldPosition(new T.Vector3()).y + ossa.eye_r.getWorldPosition(new T.Vector3()).y) / 2, q = (occhi - ossa.neck.getWorldPosition(new T.Vector3()).y + SOTTO) / ALTO, tela = document.createElement('canvas'); tela.width = tela.height = 512; const g = tela.getContext('2d')!; g.drawImage(t.alfa.image as HTMLCanvasElement, 0, 0); g.fillStyle = '#000'; g.beginPath(); g.ellipse(256, 512 * (1 - q), (0.066 / (Math.PI * 2 * 0.1)) * 512, (0.021 / ALTO) * 512, 0, 0, 7); g.fill(); const alfa = new T.CanvasTexture(tela); alfa.wrapS = T.RepeatWrapping;
  const mat = new T.MeshStandardMaterial({ color: 0x17181a, roughness: 0.96, metalness: 0, alphaMap: alfa, alphaTest: 0.5, bumpMap: t.rilievo, bumpScale: 0.7, envMapIntensity: 0.3 }); illumina(mat, 'sonde', cubo);
  const s = new T.SkinnedMesh(c.maglia, mat); s.name = 'passamontagna'; s.bind(pelle.skeleton, pelle.bindMatrix); s.bindMode = pelle.bindMode; s.position.copy(pelle.position); s.quaternion.copy(pelle.quaternion); s.scale.copy(pelle.scale); s.castShadow = true; s.receiveShadow = true; s.frustumCulled = false; pelle.parent!.add(s); pelle.geometry = c.pelle; return s;
}
