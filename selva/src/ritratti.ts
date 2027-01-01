/** Il quaderno disegna le creature con i loro stessi modelli, una volta sola. */
import * as T from 'three';
import { TINTE, corpo } from './creature';
import type { Genere } from './dati';
import { Corpo, type Vestito } from './scheletro';
const fatti = new Map<Genere, string>(), VOLTO: Partial<Record<Genere, [number, number, number]>> = { lago: [0.35, 0.74, 0.62], mercante: [0.35, 0.74, 0.7], gelido: [0.5, 0.62, 0.8], ocra: [0.35, 0.74, 0.66], pallido: [0.5, 0.62, 0.8], capo: [0.45, 0.72, 0.8], radice: [0.5, 0.55, 0.95] };
export function ritratto(r: T.WebGLRenderer, t: Genere): string {
  const gia = fatti.get(t); if (gia) return gia; const mat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), { g } = corpo(t, mat, 1); { const q = TINTE[t]; if (q) mat.color.setRGB(...q); } const u = scatta(r, g, VOLTO[t] ?? [0.85, 0.5, 1]); mat.dispose(); fatti.set(t, u); return u;
}
/** Com'è vestito chi gioca, intero. */
export function figura(r: T.WebGLRenderer, v: Vestito): string { const mat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true }), c = new Corpo(mat, new Map(), v); c.passo(0.02, { v: 0, dir: 0, terra: true, chino: false, nuota: false, seduto: false, steso: false, i: 0, mano: null, tesa: 0, tronchi: 0, para: 0 }); const u = scatta(r, c.g, [Math.PI + 0.42, 0.5, 0.86]); c.g.traverse((o) => { const m = o as T.SkinnedMesh; if (m.isSkinnedMesh) { m.geometry.dispose(); m.skeleton.dispose(); } }); mat.dispose(); return u; }
function scatta(r: T.WebGLRenderer, g: T.Object3D, [az, su, zo]: [number, number, number]): string {
  const N = 256, s = new T.Scene(), rt = new T.WebGLRenderTarget(N, N, { samples: 4 }); s.add(g, new T.HemisphereLight(0xeaf4ff, 0x7a6a58, 1.9)); const d = new T.DirectionalLight(0xfff0dc, 2.6); d.position.set(Math.sin(az + 0.35) * 3.4, 3, Math.cos(az + 0.35) * 3.4); s.add(d); s.updateMatrixWorld(true);
  const B = new T.Box3(); g.traverse((o) => { const m = o as T.SkinnedMesh; if (m.isSkinnedMesh) { m.skeleton.update(); m.computeBoundingBox(); B.union(m.boundingBox!.clone().applyMatrix4(m.matrixWorld)); } }); const c = B.getCenter(new T.Vector3()), q = B.getSize(new T.Vector3()), D = Math.max(q.y, q.x * 0.6 + q.z * 0.8) * 1.75 * zo, cam = new T.PerspectiveCamera(36, 1, 0.05, 60); c.y = B.min.y + q.y * su; cam.position.set(c.x + Math.sin(az) * D, c.y + D * 0.14, c.z + Math.cos(az) * D); cam.lookAt(c);
  const px = new Uint8Array(N * N * 4), col = new T.Color(), al = r.getClearAlpha(), om = r.shadowMap.enabled; r.getClearColor(col); r.shadowMap.enabled = false; r.setClearColor(0, 0); r.setRenderTarget(rt); r.clear(); r.render(s, cam); r.readRenderTargetPixels(rt, 0, 0, N, N, px); r.setRenderTarget(null); r.setClearColor(col, al); r.shadowMap.enabled = om; rt.dispose();
  const cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d')!, im = x.createImageData(N, N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = ((N - 1 - j) * N + i) * 4, b = (j * N + i) * 4, k = px[a + 3] / 255 || 1; for (let c = 0; c < 3; c++) { const l = px[a + c] / 255 / k; im.data[b + c] = 255 * (l < 0.0031 ? l * 12.92 : 1.055 * Math.pow(l, 1 / 2.4) - 0.055); } im.data[b + 3] = px[a + 3]; } x.putImageData(im, 0, 0); return cv.toDataURL();
}
