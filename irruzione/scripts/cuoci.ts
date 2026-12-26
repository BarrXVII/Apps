/** Precalcola le luci: per ogni lampada una traccia a parte (diretta con ombre morbide + due rimbalzi), su muri, mobili e nell'aria. */
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs';
import * as T from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { PIANTE, gradi, type IdPianta } from '../src/pianta';
import { costruisci, trianguliListelli, grigliaSonde, SONDE, LATO, SEMPLICI, type Listello } from '../src/geometria';

const RAD = process.cwd(), CAN = 9, RAGGI = 48;
type M4 = T.Matrix4;
async function prepara(id: string) {
  await MeshoptDecoder.ready; const P = PIANTE[id as IdPianta], G = costruisci(P), io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }), doc = await io.read(`${RAD}/public/m/arredi.glb`), doc2 = P.arredi2 ? await io.read(`${RAD}/public/m/arredi2.glb`) : null;
  const reali = (a: import('@gltf-transform/core').Accessor) => { const o = new Float32Array(a.getCount() * 3), e: number[] = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, e); o.set(e.slice(0, 3), i * 3); } return o; };
  // elementi: prima i punti della mappa, poi i vertici, poi le sonde
  const nm = LATO * G.altezzaMappa, pos: number[] = new Array(nm * 3).fill(0), nor: number[] = new Array(nm * 3).fill(0), alb: number[] = new Array(nm).fill(0), vale = new Uint8Array(nm);
  const tri: number[] = [], chi: number[] = []; // per ogni triangolo: -1-faccia oppure indice del primo vertice
  const pieno = (x: number, y: number, z: number) => G.scatole.some((b) => x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1 && z > b.z0 && z < b.z1), c = new T.Color();
  const ALB: Record<string, number> = { parquet: 0.3, piastrelle: 0.55, maiolica: 0.7, cemento: 0.4, mattoni: 0.3, soffitto: 0.75, intonaco: 1, lamiera: 0.45 };
  G.facce.forEach((f, k) => { const [X, Y, w, h] = f.lm, l = f.fin === 'intonaco' ? c.set(f.tinta).getHSL({ h: 0, s: 0, l: 0 }).l * 0.95 : ALB[f.fin];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = i / (w - 1), b = j / (h - 1), e = (Y + j) * LATO + X + i, a2 = Math.min(Math.max(a, 0.02 / f.lu), 1 - 0.02 / f.lu), b2 = Math.min(Math.max(b, 0.02 / f.lv), 1 - 0.02 / f.lv); const q = [0, 1, 2].map((t) => f.o[t] + f.u[t] * a2 + f.v[t] * b2 + f.n[t] * 0.012); for (let t = 0; t < 3; t++) { pos[e * 3 + t] = q[t]; nor[e * 3 + t] = f.n[t]; } alb[e] = l; vale[e] = pieno(q[0], q[1], q[2]) ? 2 : 1; }
    const v = (a: number, b: number) => [0, 1, 2].map((t) => f.o[t] + f.u[t] * a + f.v[t] * b); tri.push(...v(0, 0), ...v(1, 0), ...v(1, 1), ...v(0, 0), ...v(1, 1), ...v(0, 1)); chi.push(-1 - k, -1 - k); });
  const blocchi: { nome: string; da: number; n: number }[] = [];
  const pezzo = (nome: string, p: ArrayLike<number>, n: ArrayLike<number>, idx: ArrayLike<number>, m: M4, a: number) => { const base = pos.length / 3, v = new T.Vector3(), N = new T.Matrix3().getNormalMatrix(m); for (let i = 0; i < p.length; i += 3) { v.set(n[i], n[i + 1], n[i + 2]).applyMatrix3(N).normalize(); const nx = v.x, ny = v.y, nz = v.z; v.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(m); pos.push(v.x + nx * 0.008, v.y + ny * 0.008, v.z + nz * 0.008); nor.push(nx, ny, nz); alb.push(a); } for (let i = 0; i < idx.length; i += 3) { for (let k = 0; k < 3; k++) { const j = base + idx[i + k]; tri.push(pos[j * 3] - nor[j * 3] * 0.008, pos[j * 3 + 1] - nor[j * 3 + 1] * 0.008, pos[j * 3 + 2] - nor[j * 3 + 2] * 0.008); } chi.push(base + idx[i]); } blocchi.push({ nome, da: base, n: p.length / 3 }); };
  const L = trianguliListelli(G.listelli); pezzo('listelli', L.p, L.n, L.idx, new T.Matrix4(), 0.4);
  P.mobili.forEach((o, i) => { const m = new T.Matrix4().makeRotationY(gradi(o.g ?? 0)).setPosition(o.p[0], o.y ?? 0, o.p[1]); if (SEMPLICI[o.m]) { const l = trianguliListelli(SEMPLICI[o.m].l as Listello[]); pezzo(`${i}`, l.p, l.n, l.idx, m, 0.3); return; }
    const nodo = [doc, ...(doc2 ? [doc2] : [])].flatMap((d) => d.getRoot().listNodes()).find((n) => n.getName() === o.m); if (!nodo) throw new Error('manca ' + o.m); const mm = m.clone().multiply(new T.Matrix4().fromArray(nodo.getWorldMatrix())); nodo.getMesh()!.listPrimitives().forEach((q, k) => pezzo(`${i}/${k}`, reali(q.getAttribute('POSITION')!), reali(q.getAttribute('NORMAL')!), q.getIndices()!.getArray()!, mm, 0.32)); });
  const daSonde = pos.length / 3, g = grigliaSonde(P); for (let y = 0; y < g.ny; y++) for (let z = 0; z < g.nz; z++) for (let x = 0; x < g.nx; x++) for (let d = 0; d < 6; d++) { pos.push(g.x0 + x * SONDE.passo, SONDE.y[y], g.z0 + z * SONDE.passo); const n = [0, 0, 0]; n[d >> 1] = d & 1 ? -1 : 1; nor.push(...n); alb.push(0); }
  return { P, G, nm, pos: new Float32Array(pos), nor: new Float32Array(nor), alb: new Float32Array(alb), vale, tri: new Float32Array(tri), chi: new Int32Array(chi), blocchi, daSonde, g };
}
type Dati = Awaited<ReturnType<typeof prepara>>;
if (!isMainThread) {
  const { id, E0, E, hit, parte, parti } = workerData as { id: string; E0: Float32Array; E: Float32Array; hit: Int32Array; parte: number; parti: number }, D = await prepara(id), geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(D.tri, 3));
  const perTri = D.chi, bvh = new MeshBVH(geo, { indirect: true, targetLeafSize: 6 } as object), r = new T.Ray(), N = D.pos.length / 3, luci = [...D.P.lampade.flatMap((l, i) => [l.p, ...(l.copie ?? [])].map((p) => ({ p, f: l.forza, c: i, t: l.tipo as string }))), ...D.P.esterne.map((l) => ({ p: l.p, f: l.forza, c: 8, t: 'plafoniera' }))];
  let s = 1234 + parte * 77; const caso = () => ((s = (s * 16807) % 2147483647) / 2147483647), v = new T.Vector3(), t1 = new T.Vector3(), t2 = new T.Vector3(), n = new T.Vector3();
  const lavora = (fase: string) => { const A = fase === 'rimbalzo0' ? E0 : E;
    if (fase === 'fine') { for (let e = parte; e < N; e += parti) for (let c = 0; c < CAN; c++) E[e * CAN + c] = E0[e * CAN + c] + E[e * CAN + c]; return; }
    const tmp = fase.startsWith('rimbalzo') ? new Float32Array(CAN) : null;
    for (let e = parte; e < N; e += parti) { if (e < D.nm && !D.vale[e]) continue; const px = D.pos[e * 3], py = D.pos[e * 3 + 1], pz = D.pos[e * 3 + 2]; n.set(D.nor[e * 3], D.nor[e * 3 + 1], D.nor[e * 3 + 2]);
      if (fase === 'diretta') { for (const l of luci) { const d0 = Math.hypot(l.p[0] - px, l.p[1] - py, l.p[2] - pz); if (d0 > 13) continue; const K = d0 < 6 ? 14 : 6, R = l.t === 'neon' ? 0.05 : 0.13; let o = 0; for (let k = 0; k < K; k++) { v.set(caso() - 0.5, caso() - 0.5, caso() - 0.5).normalize().multiplyScalar(R); if (l.t === 'neon') v.x += (caso() - 0.5) * 1.1; v.x += l.p[0] - px; v.y += l.p[1] - py; v.z += l.p[2] - pz; const d = v.length(); v.divideScalar(d); const co = v.dot(n); if (co <= 0) continue; const giu = l.t === 'sospesa' ? 0.12 + 0.88 * T.MathUtils.smoothstep(v.y, 0.25, 0.6) : 0.45 + 0.55 * Math.max(0, v.y); r.origin.set(px, py, pz); r.direction.copy(v); if (bvh.raycastFirst(r, T.DoubleSide, 0, d - 0.17)) continue; o += (co * giu) / (d * d); } E0[e * CAN + l.c] += (o / K) * l.f; } continue; }
      if (fase === 'raggi') { t1.set(Math.abs(n.y) < 0.9 ? 0 : 1, Math.abs(n.y) < 0.9 ? 1 : 0, 0).cross(n).normalize(); t2.crossVectors(n, t1); const giro = caso(); for (let k = 0; k < RAGGI; k++) { const u = (k + caso()) / RAGGI, a = 6.2832 * ((k * 0.61803) % 1 + giro), q = Math.sqrt(u); v.copy(n).multiplyScalar(Math.sqrt(1 - u)).addScaledVector(t1, q * Math.cos(a)).addScaledVector(t2, q * Math.sin(a)); r.origin.set(px, py, pz); r.direction.copy(v); const h = bvh.raycastFirst(r, T.DoubleSide); let x = -1; if (h) { const w = perTri[h.faceIndex!]; if (v.dot(h.face!.normal) > 0 && w < 0) x = -2; else if (w >= 0) x = w; else { const f = D.G.facce[-1 - w], a = [h.point.x - f.o[0], h.point.y - f.o[1], h.point.z - f.o[2]], uu = (a[0] * f.u[0] + a[1] * f.u[1] + a[2] * f.u[2]) / (f.lu * f.lu), vv = (a[0] * f.v[0] + a[1] * f.v[1] + a[2] * f.v[2]) / (f.lv * f.lv), [X, Y, W, H] = f.lm; x = (Y + Math.round(Math.min(1, Math.max(0, vv)) * (H - 1))) * LATO + X + Math.round(Math.min(1, Math.max(0, uu)) * (W - 1)); } } else x = v.y > -0.15 ? -1 : -3; hit[e * RAGGI + k] = x; } continue; }
      tmp!.fill(0); for (let k = 0; k < RAGGI; k++) { const h = hit[e * RAGGI + k]; if (h === -1) tmp![8] += 0.34; else if (h === -3) tmp![8] += 0.1; else if (h >= 0) { const a = D.alb[h]; for (let c = 0; c < CAN; c++) tmp![c] += Math.min(A[h * CAN + c], 1.6) * a; } }
      const dove = (workerData as { B: Float32Array }).B; for (let c = 0; c < CAN; c++) dove[e * CAN + c] = tmp![c] / RAGGI;
    } };
  parentPort!.on('message', (f: string) => { lavora(f); parentPort!.postMessage(f); }); parentPort!.postMessage('pronto');
} else {
  for (const id of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PIANTE)) {
    const t0 = Date.now(), D: Dati = await prepara(id), N = D.pos.length / 3; console.log(id, 'mappa', LATO, 'x', D.G.altezzaMappa, 'facciate', D.G.facce.length, 'elementi', N, 'sonde', D.g);
    const sh = (n: number) => new Float32Array(new SharedArrayBuffer(n * 4)), E0 = sh(N * CAN), E = sh(N * CAN), B = sh(N * CAN), hit = new Int32Array(new SharedArrayBuffer(N * RAGGI * 4)).fill(-2), parti = 4;
    const W = Array.from({ length: parti }, (_, parte) => new Worker(fileURLToPath(import.meta.url), { workerData: { id, E0, E, B, hit, parte, parti } })); const tutti = (f?: string) => Promise.all(W.map((w) => new Promise((ok, ko) => { w.once('message', ok); w.once('error', ko); if (f) w.postMessage(f); })));
    await tutti(); await tutti('diretta'); console.log(' diretta', Date.now() - t0); await tutti('raggi'); console.log(' raggi', Date.now() - t0); await tutti('rimbalzo0'); for (let i = 0; i < E.length; i++) E[i] = E0[i] + B[i]; await tutti('rimbalzo1'); for (let i = 0; i < E.length; i++) E[i] = E0[i] + B[i]; for (const w of W) void w.terminate();
    // i punti dentro i muri prendono il valore dei vicini della stessa facciata; una passata leggera toglie la grana
    for (const f of D.G.facce) { const [X, Y, w, h] = f.lm; for (let g = 0; g < 8; g++) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const e = (Y + j) * LATO + X + i; if (D.vale[e] !== 2) continue; let k = 0; const s = new Float32Array(CAN); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (i + a < 0 || i + a >= w || j + b < 0 || j + b >= h) continue; const q = (Y + j + b) * LATO + X + i + a; if (D.vale[q] !== 1) continue; k++; for (let c = 0; c < CAN; c++) s[c] += E[q * CAN + c]; } if (k) { for (let c = 0; c < CAN; c++) E[e * CAN + c] = s[c] / k; D.vale[e] = 1; } }
      for (let g = 0; g < 2; g++) { const o = new Float32Array(w * h * CAN); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (let c = 0; c < CAN; c++) { let s = 0, k = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const I = i + a, J = j + b; if (I < 0 || I >= w || J < 0 || J >= h) continue; const p = (a ? 1 : 2) * (b ? 1 : 2); s += E[((Y + J) * LATO + X + I) * CAN + c] * p; k += p; } o[(j * w + i) * CAN + c] = s / k; } for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (let c = 0; c < CAN; c++) E[((Y + j) * LATO + X + i) * CAN + c] = o[(j * w + i) * CAN + c]; } }
    const MASSIMO = 4, cod = (x: number) => Math.min(255, Math.round(Math.sqrt(Math.min(1, x / MASSIMO)) * 255)), H = D.G.altezzaMappa, dir = `${RAD}/public/luci`; fs.mkdirSync(dir, { recursive: true }); const sharp = (await import('sharp')).default;
    for (let k = 0; k < 3; k++) { const px = Buffer.alloc(LATO * H * 3); for (let e = 0; e < LATO * H; e++) for (let c = 0; c < 3; c++) px[e * 3 + c] = cod(E[e * CAN + k * 3 + c]); await sharp(px, { raw: { width: LATO, height: H, channels: 3 } }).webp({ lossless: true, effort: 5 }).toFile(`${dir}/${id}${k}.webp`); }
    const nv = N - D.nm, bin = Buffer.alloc(nv * CAN); for (let e = 0; e < nv * CAN; e++) bin[e] = cod(E[D.nm * CAN + e]); fs.writeFileSync(`${dir}/${id}.bin`, bin); fs.writeFileSync(`${dir}/${id}.json`, JSON.stringify({ altezza: H, massimo: MASSIMO, blocchi: D.blocchi.map((b) => [b.nome, b.da - D.nm, b.n]), sonde: D.daSonde - D.nm }));
    console.log(' fatto in', Date.now() - t0, 'ms', fs.readdirSync(dir).map((f) => f + ' ' + (fs.statSync(dir + '/' + f).size >> 10) + 'K').join(', '));
  }
}
