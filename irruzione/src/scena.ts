/** Mette in piedi la casa: muri, mobili, cielo, lampade. */
import * as T from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { Pianta, Finitura, Materia } from './pianta';
import { gradi } from './pianta';
import { costruisci, trianguliListelli, grigliaSonde, stanzaIn, SEMPLICI, LATO, type Listello } from './geometria';
import { INGOMBRI, posa } from './ingombri';
import { Mondo, Percorsi } from './mondo';
import { illumina, metti, Sonde, colori, cuboNuovo } from './luce';

const gl = new GLTFLoader(); gl.setMeshoptDecoder(MeshoptDecoder);
const memo = new Map<string, Promise<GLTF>>();
export const modello = (n: string) => { let p = memo.get(n); if (!p) memo.set(n, (p = gl.loadAsync(`./m/${n}.glb`))); return p; };
const tl = new T.TextureLoader();
const MT: Record<Finitura | 'legno', { m: number; r?: number; n: number }> = { parquet: { m: 1.15, n: 0.7 }, piastrelle: { m: 1.6, n: 0.6 }, maiolica: { m: 1.6, n: 0.7 }, intonaco: { m: 1.8, n: 0.55 }, soffitto: { m: 2, n: 0.4 }, cemento: { m: 2.2, n: 0.8 }, mattoni: { m: 1.05, n: 1 }, lamiera: { m: 1.6, n: 1 }, legno: { m: 1, n: 0.5 } };
const texM = new Map<string, Promise<[T.Texture, T.Texture]>>();
export const superficie = (f: Finitura | 'legno') => { let p = texM.get(f); if (!p) texM.set(f, (p = Promise.all([tl.loadAsync(`./t/${f}.webp`), tl.loadAsync(`./t/${f}_n.webp`)]).then(([a, b]) => { a.colorSpace = T.SRGBColorSpace; for (const t of [a, b]) { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; } return [a, b] as [T.Texture, T.Texture]; }))); return p; };
/** Normale e ruvidità stanno nella stessa immagine: x e y nel rosso e verde, ruvidità nel blu. */
export function conRilievo(m: T.MeshStandardMaterial, a: T.Texture, n: T.Texture, forza: number) {
  m.map = a; m.normalMap = n; m.normalScale.set(forza, forza); const prima = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { prima.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * texture2D(normalMap, vNormalMapUv).b;').replace('#include <normal_fragment_maps>', 'vec3 mapN = vec3(texture2D(normalMap, vNormalMapUv).xy * 2.0 - 1.0, 0.0); mapN.z = sqrt(max(0.0, 1.0 - dot(mapN.xy, mapN.xy))); mapN.xy *= normalScale; normal = normalize(tbn * mapN);'); }; const k = m.customProgramCacheKey(); m.customProgramCacheKey = () => k + '-rilievo'; return m;
}
export interface Lume { id: string; nome: string; canale: number; p: T.Vector3; corpo: T.Group; vetro: T.Mesh; accesa: boolean; rotta: boolean; colore: T.Color; tremola: number; /** quante lampade ha la sua linea */ di: number }
export type Casa = Awaited<ReturnType<typeof casa>>;

export async function casa(P: Pianta) {
  const G = costruisci(P), sc = new T.Scene(), json = (await (await fetch(`./luci/${P.id}.json`)).json()) as { altezza: number; blocchi: [string, number, number][]; sonde: number };
  const extra = P.arredi2 ? await modello('arredi2') : null; const [bin, arredi, ...tr] = await Promise.all([fetch(`./luci/${P.id}.bin`).then((r) => r.arrayBuffer()), modello('arredi'), ...[0, 1, 2].map((i) => tl.loadAsync(`./luci/${P.id}${i}.webp`))]) as [ArrayBuffer, GLTF, ...T.Texture[]];
  for (const t of tr) { t.flipY = false; t.generateMipmaps = false; t.minFilter = t.magFilter = T.LinearFilter; t.colorSpace = T.NoColorSpace; } metti(tr);
  const dati = new Uint8Array(bin), sonde = new Sonde(dati.subarray(json.sonde * 9), grigliaSonde(P)), mondo = new Mondo(G.scatole.slice()), inf = new Set<T.Material>();
  // muri, pavimenti, soffitti: un disegno per finitura
  for (const fin of new Set(G.facce.map((f) => f.fin))) {
    const p: number[] = [], n: number[] = [], u: number[] = [], l: number[] = [], c: number[] = [], idx: number[] = [], k = new T.Color(), S = MT[fin].m;
    for (const f of G.facce) { if (f.fin !== fin) continue; const b = p.length / 3, [X, Y, w, h] = f.lm; k.set(f.tinta); if (fin === 'maiolica' || fin === 'soffitto' || fin === 'mattoni') k.set(0xffffff);
      for (const [a, d] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const q = [0, 1, 2].map((t) => f.o[t] + f.u[t] * a + f.v[t] * d); p.push(...q); n.push(...f.n); u.push(...(f.n[1] ? [q[0] / S, q[2] / S] : f.n[0] ? [(q[2] * -f.n[0]) / S, q[1] / S] : [(q[0] * f.n[2]) / S, q[1] / S])); l.push((X + 0.5 + a * (w - 1)) / LATO, (Y + 0.5 + d * (h - 1)) / json.altezza); c.push(k.r, k.g, k.b); }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new T.BufferGeometry(); g.setIndex(idx); for (const [nome, a, q] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2], ['uvL', l, 2], ['color', c, 3]] as [string, number[], number][]) g.setAttribute(nome, new T.Float32BufferAttribute(a, q));
    const m = illumina(new T.MeshStandardMaterial({ vertexColors: true, envMapIntensity: 1 }), 'mappa'), [a, b] = await superficie(fin); conRilievo(m, a, b, MT[fin].n); inf.add(m); const me = new T.Mesh(g, m); me.receiveShadow = true; me.matrixAutoUpdate = false; me.name = 'muri-' + fin; sc.add(me);
  }
  const luceV = (g: T.BufferGeometry, nome: string) => { const b = json.blocchi.find((q) => q[0] === nome); if (!b) return; const d = dati.subarray(b[1] * 9, (b[1] + b[2]) * 9), ib = new T.InterleavedBuffer(d, 9); ['lA', 'lB', 'lC'].forEach((a, i) => g.setAttribute(a, new T.InterleavedBufferAttribute(ib, 3, i * 3, true))); };
  const semplice = (l: Listello[], nome: string) => { const t = trianguliListelli(l), g = new T.BufferGeometry(), c: number[] = [], k = new T.Color(); g.setIndex(t.idx); g.setAttribute('position', new T.Float32BufferAttribute(t.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(t.n, 3)); for (const x of t.c) { k.set(x); c.push(k.r, k.g, k.b); } g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); luceV(g, nome); return new T.Mesh(g, legnetto); };
  const legnetto = illumina(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), 'vertici'); inf.add(legnetto);
  const li = semplice(G.listelli, 'listelli'); li.receiveShadow = true; sc.add(li);
  const matV = new Map<T.Material, T.Material>(), mobili: { o: (typeof P.mobili)[0]; g: T.Object3D }[] = [];
  P.mobili.forEach((o, i) => { const g = new T.Group(); g.position.set(o.p[0], o.y ?? 0, o.p[1]); g.rotation.y = gradi(o.g ?? 0);
    if (SEMPLICI[o.m]) g.add(semplice(SEMPLICI[o.m].l, `${i}`)); else { const n = (arredi.scene.getObjectByName(o.m) ?? extra!.scene.getObjectByName(o.m)!).clone(true); const l: T.Mesh[] = []; n.traverse((x) => { if ((x as T.Mesh).isMesh) l.push(x as T.Mesh); }); l.forEach((x, k) => { x.geometry = x.geometry.clone(); luceV(x.geometry, `${i}/${k}`); const v = x.material as T.MeshStandardMaterial; let m = matV.get(v); if (!m) { const q = v.clone(); q.metalness = Math.min(q.metalness, 0.85); if (v.transparent || v.alphaTest || v.name.startsWith('pianta')) { q.alphaTest = 0.4; q.transparent = false; q.side = T.DoubleSide; } m = illumina(q, 'vertici'); matV.set(v, m); inf.add(m); } x.material = m; x.castShadow = x.receiveShadow = true; }); g.add(n); }
    sc.add(g); g.updateMatrixWorld(true); mobili.push({ o, g });
    for (const q of INGOMBRI[o.m] ?? []) mondo.scatole.push({ ...posa(q, o.p[0], o.y ?? 0, o.p[1], gradi(o.g ?? 0)), m: q[6] ?? o.mat ?? 'legno', di: o }); });
  // lampade
  const linee = P.lampade.flatMap((l, i) => [l.p, ...(l.copie ?? [])].map((p, k) => ({ l: { ...l, p, id: k ? `${l.id}-${k}` : l.id }, i, di: 1 + (l.copie?.length ?? 0) })));
  const lumi: Lume[] = linee.map(({ l, i, di }) => { const corpo = new T.Group(); corpo.position.set(...l.p); const met = new T.MeshStandardMaterial({ color: 0x8d8a84, roughness: 0.4, metalness: 0.7 }), sm = illumina(met, 'sonde', cuboNuovo()); void sm; const su = P.alto - l.p[1]; let vetro: T.Mesh; const lu = new T.MeshBasicMaterial({ color: 0xffffff });
    if (l.tipo === 'neon') { vetro = new T.Mesh(new T.CylinderGeometry(0.018, 0.018, 1.16, 8).rotateZ(Math.PI / 2), lu); const b = new T.Mesh(new T.BoxGeometry(1.24, 0.05, 0.09), met); b.position.y = 0.05; corpo.add(b); }
    else if (l.tipo === 'sospesa') { vetro = new T.Mesh(new T.SphereGeometry(0.05, 14, 10), lu); const pa = new T.Mesh(new T.CylinderGeometry(0.05, 0.24, 0.17, 24, 1, true), illumina(new T.MeshStandardMaterial({ color: 0x23201d, side: T.DoubleSide, roughness: 0.5 }), 'sonde', cuboNuovo())); pa.position.y = 0.05; const f = new T.Mesh(new T.CylinderGeometry(0.004, 0.004, su, 5), met); f.position.y = su / 2 + 0.12; corpo.add(pa, f); }
    else { vetro = new T.Mesh(new T.SphereGeometry(0.15, 22, 10, 0, 6.3, Math.PI / 2, Math.PI / 2).scale(1, 0.55, 1), lu); const b = new T.Mesh(new T.CylinderGeometry(0.165, 0.165, 0.025, 24), met); b.position.y = 0.005; corpo.add(b); if (su > 0.2) { vetro.position.y = 0; } }
    corpo.add(vetro); sc.add(corpo); return { id: l.id, nome: l.nome, canale: i, p: corpo.position, corpo, vetro, accesa: true, rotta: false, colore: new T.Color(l.colore), tremola: 0, di }; });
  const tmpC = new T.Color(), FUORI = new T.Color(0x7f95c4).multiplyScalar(P.buio ? 0 : 0.34);
  const accendi = () => { for (const c of colori.value) c.setRGB(0, 0, 0); for (const l of lumi) { const a = l.accesa && !l.rotta ? (l.tremola > 0 ? (Math.sin(l.tremola * 60) > 0 ? 1 : 0.1) : 1) : 0; colori.value[l.canale].add(tmpC.copy(l.colore).multiplyScalar(a / l.di)); (l.vetro.material as T.MeshBasicMaterial).color.copy(l.colore).multiplyScalar(a ? 5 * a : 0.12); } colori.value[8].copy(FUORI); };
  const amb = P.stanze.reduce((a, s) => [Math.min(a[0], s.r[0]), Math.min(a[1], s.r[1]), Math.max(a[2], s.r[2]), Math.max(a[3], s.r[3])], [1e9, 1e9, -1e9, -1e9]);
  accendi(); if (!P.buio) cielo(sc, amb); else sc.background = new T.Color(0x010101);
  const percorsi = new Percorsi(mondo, amb[0], amb[1], amb[2], amb[3], (x, z) => !!stanzaIn(P, x, z));
  return { P, G, sc, mondo, percorsi, sonde, lumi, accendi, mobili, arredi, stanza: (x: number, z: number) => stanzaIn(P, x, z), materiali: inf, bordi: amb };
}
/** La città di notte fuori dalle finestre. */
function cielo(sc: T.Scene, bo: number[]) { const cx = (bo[0] + bo[2]) / 2, cz = (bo[1] + bo[3]) / 2;
  const k = document.createElement('canvas'); k.width = 2048; k.height = 512; const c = k.getContext('2d')!, g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#05070d'); g.addColorStop(0.55, '#141a28'); g.addColorStop(0.72, '#3a3434'); g.addColorStop(1, '#0a0a0c'); c.fillStyle = g; c.fillRect(0, 0, 2048, 512);
  let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); for (let strato = 0; strato < 3; strato++) { let x = -20; while (x < 2048) { const w = 50 + r() * 120, h = 60 + r() * (150 - strato * 25) + strato * 10, y = 400 + strato * 34 - h; c.fillStyle = ['#12151d', '#0d0f15', '#08090d'][strato]; c.fillRect(x, y, w, 512 - y); for (let j = y + 10; j < 500; j += 13) for (let i = x + 7; i < x + w - 9; i += 12) if (r() < 0.13) { c.fillStyle = r() < 0.75 ? `rgba(255,${180 + r() * 50},${100 + r() * 60},${0.35 + r() * 0.6})` : `rgba(170,200,255,${0.4 + r() * 0.5})`; c.fillRect(i, j, 5, 7); } x += w + r() * 14; } }
  const t = new T.CanvasTexture(k); t.colorSpace = T.SRGBColorSpace; const m = new T.Mesh(new T.CylinderGeometry(60, 60, 50, 32, 1, true), new T.MeshBasicMaterial({ map: t, side: T.BackSide, fog: false })); m.position.set(cx, 8, cz); sc.add(m); const cp = new T.Mesh(new T.CircleGeometry(61, 24).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: 0x05070d })); cp.position.set(cx, 32, cz); sc.add(cp);
  const terra = new T.Mesh(new T.CircleGeometry(60, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x07080a })); terra.position.set(cx, -9, cz); sc.add(terra);
}
export const TINTA_POLVERE: Record<Materia, number> = { cartongesso: 0xd8d2c6, mattone: 0xa8705a, cemento: 0x9a968e, legno: 0x7a5434, stoffa: 0xb8b0a4, metallo: 0xffc070, ceramica: 0xe8eaea, vetro: 0xcfe0e4, carta: 0xb08a5c, carne: 0x6a0a0a, terra: 0x4a3626 };
