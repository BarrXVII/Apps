/** Prende i modelli scaricati da Sketchfab (cartella passata come argomento), li pulisce, li alleggerisce e li mette in public/m. */
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, textureCompress, meshopt, mergeDocuments, unpartition, resample, metalRough, getSceneVertexCount } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
const DA = process.argv[2], solo = process.argv[3], A = new URL('../public/m/', import.meta.url).pathname;
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const mul = (m, x, y, z, w = 1) => [m[0] * x + m[4] * y + m[8] * z + m[12] * w, m[1] * x + m[5] * y + m[9] * z + m[13] * w, m[2] * x + m[6] * y + m[10] * z + m[14] * w];
const scrivi = async (d, f) => { await io.write(A + f, d); console.log(f, fs.statSync(A + f).size >> 10, 'KB', getSceneVertexCount(d.getRoot().listScenes()[0], 'upload'), 'vertici'); };

/** Un arredo: tutti i pezzi scelti finiscono in metri, base a terra, centrati, un pezzo per materiale. */
async function arredo(file, nome, o = {}) {
  const s = await io.read(`${DA}/${file}.glb`); await s.transform(metalRough()); const out = new Document(), buf = out.createBuffer(), per = new Map();
  const min = [1e9, 1e9, 1e9], max = [-1e9, -1e9, -1e9], c = Math.cos(o.gira ?? 0), q = Math.sin(o.gira ?? 0);
  for (const n of s.getRoot().listNodes()) {
    if (!n.getMesh() || (o.si && !o.si.test(n.getName())) || (o.no && o.no.test(n.getName()))) continue;
    const m = n.getWorldMatrix();
    for (const p of n.getMesh().listPrimitives()) {
      const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), U = p.getAttribute('TEXCOORD_0'), I = p.getIndices(), mat = p.getMaterial(); if (o.noMat?.test(mat?.getName() ?? '')) continue;
      const g = per.get(mat) ?? { p: [], n: [], u: [] }; per.set(mat, g); const K = I ? I.getCount() : P.getCount();
      for (let t = 0; t < K; t += 3) {
        const v = [0, 1, 2].map((k) => { const i = I ? I.getScalar(t + k) : t + k, a = P.getElement(i, []), b = N ? N.getElement(i, []) : [0, 1, 0]; let w = mul(m, ...a), nn = mul(m, ...b, 0); if (o.scala) w = w.map((x) => x * o.scala); return { w, nn, uv: U ? U.getElement(i, []) : [0, 0] }; });
        if (o.tieni && !o.tieni(...[0, 1, 2].map((k) => (v[0].w[k] + v[1].w[k] + v[2].w[k]) / 3 / (o.scala ?? 1)))) continue;
        for (const x of v) { const r = ([a, b, d]) => [a * c + d * q, b, -a * q + d * c]; const w = r(x.w), l = Math.hypot(...x.nn) || 1; g.p.push(...w); g.n.push(...r(x.nn.map((k) => k / l))); g.u.push(...x.uv); for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], w[k]); max[k] = Math.max(max[k], w[k]); } }
      }
    }
  }
  const off = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2], mesh = out.createMesh(nome), nodo = out.createNode(nome).setMesh(mesh); out.createScene().addChild(nodo);
  const tex = new Map(), T = (t) => { if (!t) return null; if (!tex.has(t)) tex.set(t, out.createTexture(nome).setImage(t.getImage()).setMimeType(t.getMimeType())); return tex.get(t); };
  for (const [m, g] of per) { if (!g.p.length) continue;
    for (let i = 0; i < g.p.length; i++) g.p[i] -= off[i % 3];
    const M = out.createMaterial(nome + '_' + (m?.getName() ?? '')); if (m) M.setBaseColorFactor(m.getBaseColorFactor()).setBaseColorTexture(T(m.getBaseColorTexture())).setNormalTexture(o.semplice ? null : T(m.getNormalTexture())).setMetallicRoughnessTexture(o.semplice ? null : T(m.getMetallicRoughnessTexture())).setRoughnessFactor(m.getRoughnessFactor()).setMetallicFactor(m.getMetallicFactor()).setAlphaMode(m.getAlphaMode()).setAlphaCutoff(m.getAlphaCutoff()).setDoubleSided(m.getDoubleSided());
    const ac = (t, a) => out.createAccessor().setType(t).setArray(new Float32Array(a)).setBuffer(buf);
    mesh.addPrimitive(out.createPrimitive().setMaterial(M).setAttribute('POSITION', ac('VEC3', g.p)).setAttribute('NORMAL', ac('VEC3', g.n)).setAttribute('TEXCOORD_0', ac('VEC2', g.u))); }
  await out.transform(weld(), ...(o.tri ? [simplify({ simplifier: MeshoptSimplifier, ratio: o.tri, error: o.err ?? 0.004 })] : []), prune({ keepAttributes: false }), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [o.tex ?? 512, o.tex ?? 512], quality: 82 }));
  console.log(' ', nome, max.map((x, k) => +(x - min[k]).toFixed(2)).join(' x ')); return out;
}
/** Persona: ossa con lo stesso nome per tutti, in metri. */
async function persona(file, o = {}) {
  const d = await io.read(`${DA}/${file}.glb`), r = d.getRoot();
  for (const j of r.listNodes()) { let n = j.getName(); n = n.replace(/^rp_\w+?_(?:animated|rigged)_\d+_(?:walking|dancing|idling)_/, '').replace(/_0\d*$/, ''); j.setName(n); }
  for (const a of r.listAnimations()) if (!o.anim) { for (const x of [...a.listSamplers(), ...a.listChannels()]) { x.getInput?.()?.dispose(); x.getOutput?.()?.dispose(); x.dispose(); } a.dispose(); } else a.setName(o.anim);
  for (const m of r.listMaterials()) { m.setMetallicFactor(0); m.setRoughnessFactor(0.85); m.setMetallicRoughnessTexture(null); m.setAlphaMode('OPAQUE'); }
  await d.transform(resample(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.5, error: 0.002 }), prune(), dedup(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 84 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await scrivi(d, file + '.glb');
}
async function arma(file, fuori) {
  const d = await io.read(`${DA}/${file}.glb`);
  for (const a of d.getRoot().listAnimations()) a.setName(a.getName().replace(/^.*(FPS_Pistol_|KDW_|AK_|SRifle_|Saiga_|\|)/i, '').toLowerCase());
  await d.transform(metalRough(), resample(), dedup(), weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.55, error: 0.0008 }), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 84 }), prune(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await scrivi(d, fuori);
}
const fai = (n) => !solo || solo === n;
if (fai('persone')) await Promise.all([persona('nathan', { anim: 'cammina' }), persona('manuel'), persona('eric'), persona('carla'), persona('claudia'), persona('sophia', { anim: 'ferma' })]);
if (fai('armi')) await Promise.all([arma('fpspistola', 'pistola.glb'), arma('fpssmg', 'mitra.glb')]);
if (fai('armi2')) await Promise.all([arma('fpsak', 'fucile.glb'), arma('fpssaiga', 'pompa.glb'), arma('fpssniper', 'cecchino.glb')]);
const unisci = async (l, f) => { const d = l[0]; for (const x of l.slice(1)) mergeDocuments(d, x); const [s, ...altre] = d.getRoot().listScenes(); for (const a of altre) { for (const n of a.listChildren()) s.addChild(n); a.dispose(); } await d.transform(unpartition(), dedup(), prune({ keepAttributes: false, keepLeaves: true })); await d.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14 })); await scrivi(d, f); };
if (fai('arredi2')) await unisci([
  await arredo('container', 'container', { scala: 0.5, tex: 1024 }), await arredo('scaffale', 'scaffale', { si: /PalletRacking_1/, scala: 0.65, tex: 512 }), await arredo('cassa', 'cassa', { si: /crate_2/, scala: 0.5 }), await arredo('cassa', 'cassa2', { si: /crate_1/, scala: 0.5 }), await arredo('fusto', 'fusto', { si: /Object_4/, scala: 0.58, tri: 0.5 }), await arredo('fusto', 'fusto2', { si: /Object_6/, scala: 0.58, tri: 0.5 }), await arredo('bancale', 'bancale', { si: /Pallet_1/, scala: 0.6 }), await arredo('barriera', 'barriera', { si: /orange/, scala: 0.5 }), await arredo('muletto', 'muletto', { scala: 0.01, tri: 0.6 }),
  await arredo('cestino', 'cestino', { si: /Outside/, tex: 256 }), await arredo('distributore', 'distributore', { si: /Metal_0|Drink_[1-8]_|Money_Slot_Drink_Buttons_0$/, scala: 0.0254, tieni: (x, y, z) => z < 20, tri: 0.5 }), await arredo('panca', 'panca', { scala: 0.7, tri: 0.5, tex: 256 }), await arredo('tornello', 'tornello', { scala: 0.01, tri: 0.4 }),
], 'arredi2.glb');
if (fai('arredi')) {
  const l = [
    await arredo('divano', 'divano', { tex: 1024 }), await arredo('camera', 'letto', { no: /Plane/, tieni: (x, y, z) => x < (z < 0 ? 0.2 : 0.35), tri: 0.6, tex: 1024, scala: 0.82 }), await arredo('camera', 'scrivania', { no: /Plane/, tieni: (x, y, z) => x >= (z < 0 ? 0.2 : 0.35), gira: -0.36, tri: 0.7, tex: 512, scala: 0.88 }),
    await arredo('bagno', 'doccia', { noMat: /Material_3/, tri: 0.7 }), await arredo('cucina', 'frigo', { si: /Object_8/ }), await arredo('cucina', 'lavatrice', { si: /Object_6/ }), await arredo('cucina', 'caffe', { si: /Object_4/, tex: 256 }), await arredo('cucina', 'bollitore', { si: /Object_15/, tex: 256 }), await arredo('cucina', 'tubi', { si: /Object_17/, tri: 0.6, tex: 256 }), await arredo('cucina2', 'cucina', { tri: 0.35, tex: 1024 }),
    await arredo('armadio', 'armadio', { tri: 0.6 }), await arredo('tavolo', 'tavolo', { scala: 0.00185 }), await arredo('lampada', 'lampada', { tri: 0.6, scala: 0.85 }), await arredo('pianta', 'pianta', { scala: 0.0135 }), await arredo('scatole', 'scatole', { tri: 0.6 }), await arredo('flash', 'granata', { scala: 0.0045, tri: 0.35 }), await arredo('quadroel', 'quadroel', { tri: 0.5, scala: 0.7 }), await arredo('termo', 'termo', { scala: 0.62 }), await arredo('libreria', 'libreria', { si: /^Victorian Bookcase Tall/, scala: 1.1 }),
    await arredo('water', 'water', { tri: 0.3 }), await arredo('lavabo', 'lavabo', { tri: 0.5, scala: 0.74 }), await arredo('scarpe', 'scarpe', { tri: 0.06, err: 0.02, tex: 256 }), await arredo('sediaufficio', 'sedia', {}), await arredo('passamontagna', 'passamontagna', { tri: 0.35, tex: 512 }),
  ];
  const d = l[0]; for (const x of l.slice(1)) { mergeDocuments(d, x); } const [s, ...altre] = d.getRoot().listScenes(); for (const a of altre) { for (const n of a.listChildren()) s.addChild(n); a.dispose(); }
  await d.transform(unpartition(), dedup(), prune({ keepAttributes: false, keepLeaves: true })); await d.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14 })); await scrivi(d, 'arredi.glb');
}
