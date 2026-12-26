/** Prende i modelli scaricati da Sketchfab (cartella passata come argomento) e li rende low poly: poche facce, un colore pieno per faccia, nessuna texture. */
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, meshopt, resample, metalRough } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import fs from 'node:fs';
/** Secondo argomento facoltativo: quali file rifare, separati da virgole. */
const SOLO = process.argv[3]?.split(',');
const DA = process.argv[2], A = new URL('../public/m/', import.meta.url).pathname; fs.mkdirSync(A, { recursive: true });
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const mul = (m, x, y, z, w = 1) => [m[0] * x + m[4] * y + m[8] * z + m[12] * w, m[1] * x + m[5] * y + m[9] * z + m[13] * w, m[2] * x + m[6] * y + m[10] * z + m[14] * w];
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const scrivi = async (d, f) => { await io.write(A + f, d); let t = 0; for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) t += (p.getIndices() ?? p.getAttribute('POSITION')).getCount() / 3; console.log(f, fs.statSync(A + f).size >> 10, 'KB', t, 'facce'); };
const nude = (d) => { for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) for (const k of ['NORMAL', 'TANGENT', 'TEXCOORD_1', 'TEXCOORD_2', 'COLOR_0']) p.setAttribute(k, null); };
/** Colori della texture ridotta a poche macchie: ogni faccia prende la media della sua zona. */
async function tavola(mat, tinta) {
  const t = mat?.getBaseColorTexture(), f = mat?.getBaseColorFactor() ?? [1, 1, 1, 1], N = 96; let px = null;
  if (t) px = await sharp(Buffer.from(t.getImage())).flatten({ background: '#555' }).resize(N, N, { fit: 'fill' }).removeAlpha().toColourspace('srgb').raw().toBuffer();
  return (u, v) => { let c = [1, 1, 1]; if (px) { const w = (a) => Math.min(N - 1, Math.floor((a - Math.floor(a)) * N)), i = (w(v) * N + w(u)) * 3; c = [0, 1, 2].map((k) => lin(px[i + k] / 255)); } c = c.map((q, k) => q * f[k]); return tinta ? tinta(c, mat?.getName() ?? '') : c; };
}
/** Da maglia con indici a facce separate, ognuna col suo colore. */
async function sfaccetta(d, buf, p, tinta) {
  const col = await tavola(p.getMaterial(), tinta), I = p.getIndices(), n = I ? I.getCount() : p.getAttribute('POSITION').getCount(), U = p.getAttribute('TEXCOORD_0'), g = (t) => (I ? I.getScalar(t) : t), out = d.createPrimitive();
  for (const s of ['POSITION', 'JOINTS_0', 'WEIGHTS_0']) { const a = p.getAttribute(s); if (!a) continue; const k = a.getElementSize(), v = new (s === 'JOINTS_0' ? Uint16Array : Float32Array)(n * k); for (let t = 0; t < n; t++) v.set(a.getElement(g(t), []), t * k); out.setAttribute(s, d.createAccessor().setType(a.getType()).setArray(v).setBuffer(buf)); }
  const c = new Uint16Array(n * 3); for (let t = 0; t < n; t += 3) { const w = [0, 1, 2].map((k) => (U ? U.getElement(g(t + k), []) : [0, 0])), q = [0, 0, 0]; for (const b of [[1, 1, 1], [3, 1, 1], [1, 3, 1], [1, 1, 3]]) { const z = b[0] + b[1] + b[2], r = col((w[0][0] * b[0] + w[1][0] * b[1] + w[2][0] * b[2]) / z, (w[0][1] * b[0] + w[1][1] * b[1] + w[2][1] * b[2]) / z); for (let k = 0; k < 3; k++) q[k] += r[k] / 4; } for (let v = 0; v < 3; v++) for (let k = 0; k < 3; k++) c[(t + v) * 3 + k] = Math.min(1, Math.max(0, q[k])) * 65535; }
  return out.setAttribute('COLOR_0', d.createAccessor().setType('VEC3').setArray(c).setNormalized(true).setBuffer(buf));
}
/** Un oggetto: metri, base a terra, centrato. facce = quante tenerne. */
async function oggetto(out, file, nome, o = {}) {
  const s = await io.read(`${DA}/${file}.glb`); nude(s); await s.transform(metalRough(), weld()); const tot = s.getRoot().listNodes().filter((n) => n.getMesh() && !o.no?.test(n.getName())).flatMap((n) => n.getMesh().listPrimitives()).reduce((a, p) => a + (p.getIndices() ?? p.getAttribute('POSITION')).getCount() / 3, 0);
  if (o.facce < tot) await s.transform(simplify({ simplifier: MeshoptSimplifier, ratio: o.facce / tot, error: o.err ?? 0.06 }));
  const buf = out.getRoot().listBuffers()[0] ?? out.createBuffer(), sb = s.getRoot().listBuffers()[0], P = [], C = [], c = Math.cos(o.gira ?? 0), q = Math.sin(o.gira ?? 0), k = o.scala ?? 1;
  for (const n of s.getRoot().listNodes()) { if (!n.getMesh() || o.no?.test(n.getName())) continue; const m = n.getWorldMatrix(); for (const p of n.getMesh().listPrimitives()) { const f = await sfaccetta(s, sb, p, o.tinta), a = f.getAttribute('POSITION'); for (let i = 0; i < a.getCount(); i++) { const [x, y, z] = mul(m, ...a.getElement(i, [])).map((w) => w * k); P.push(x * c + z * q, y, -x * q + z * c); } C.push(...f.getAttribute('COLOR_0').getArray()); } }
  const min = [0, 1, 2].map((e) => P.reduce((a, x, i) => (i % 3 === e ? Math.min(a, x) : a), 1e9)), max = [0, 1, 2].map((e) => P.reduce((a, x, i) => (i % 3 === e ? Math.max(a, x) : a), -1e9)); for (let i = 0; i < P.length; i++) P[i] -= i % 3 === 1 ? min[1] : (min[i % 3] + max[i % 3]) / 2;
  metti(out, buf, nome, P, C); console.log(' ', nome, P.length / 9, 'facce', max.map((x, e) => +(x - min[e]).toFixed(2)).join(' x '));
}
const metti = (out, buf, nome, P, C) => { const sc = out.getRoot().listScenes()[0] ?? out.createScene(), M = out.getRoot().listMaterials()[0] ?? out.createMaterial('piatto').setRoughnessFactor(0.9).setMetallicFactor(0); const ac = (a) => out.createAccessor().setType('VEC3').setArray(a).setBuffer(buf); sc.addChild(out.createNode(nome).setMesh(out.createMesh(nome).addPrimitive(out.createPrimitive().setMaterial(M).setAttribute('POSITION', ac(new Float32Array(P))).setAttribute('COLOR_0', ac(new Uint16Array(C)).setNormalized(true))))); };
/** Bestia o nemico: tiene solo le animazioni che servono, con nomi corti. */
async function bestia(file, anim, facce, tinta, err = 0.05, esce = file) {
  if (SOLO && !SOLO.includes(esce)) return;
  const d = await io.read(`${DA}/${file}.glb`), r = d.getRoot(), buf = r.listBuffers()[0];
  for (const a of r.listAnimations()) { const k = Object.keys(anim).find((k) => a.getName().trim() === anim[k]); if (k) a.setName(k); else { for (const x of [...a.listChannels(), ...a.listSamplers()]) x.dispose(); a.dispose(); } }
  nude(d); for (const a of r.listAnimations()) for (const c of a.listChannels()) if (c.getTargetPath() === 'scale') c.dispose();
  await d.transform(metalRough(), resample(), weld()); const tot = r.listMeshes().flatMap((m) => m.listPrimitives()).reduce((a, p) => a + p.getIndices().getCount() / 3, 0); await d.transform(simplify({ simplifier: MeshoptSimplifier, ratio: facce / tot, error: err }));
  const M = d.createMaterial('piatto').setRoughnessFactor(0.9).setMetallicFactor(0); for (const m of r.listMeshes()) for (const p of m.listPrimitives()) { const f = await sfaccetta(d, buf, p, tinta); m.removePrimitive(p); m.addPrimitive(f.setMaterial(M)); p.dispose(); }
  await d.transform(prune({ keepAttributes: true }), dedup(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await scrivi(d, esce + '.glb');
}
/** Le braccia del giocatore: posa a pugno cotta nella maglia. Origine nel centro della presa, +Y lungo il manico, +Z verso il gomito. */
async function braccia(out) {
  const s = await io.read(`${DA}/braccia.glb`), r = s.getRoot(); nude(s); await s.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.02, error: 0.03 })); const buf = out.getRoot().listBuffers()[0] ?? out.createBuffer();
  const a = r.listAnimations().find((x) => x.getName().includes('Fists')); for (const c of a.listChannels()) { const n = c.getTargetNode(), v = c.getSampler().getOutput().getElement(0, []), p = c.getTargetPath(); p === 'translation' ? n.setTranslation(v) : p === 'rotation' ? n.setRotation(v) : n.setScale(v); }
  const J = (re) => r.listNodes().filter((n) => re.test(n.getName())).map((n) => n.getWorldTranslation()), med = (l) => [0, 1, 2].map((k) => l.reduce((q, x) => q + x[k], 0) / l.length), sub = (x, y) => x.map((q, k) => q - y[k]), dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2], nor = (x) => x.map((q) => q / Math.hypot(...x)), cro = (x, y) => [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
  for (const n of r.listNodes()) { if (!n.getMesh() || !n.getSkin()) continue; const sk = n.getSkin(), jo = sk.listJoints(), ib = sk.getInverseBindMatrices(), W = jo.map((j) => j.getWorldMatrix()), B = jo.map((_, i) => ib.getElement(i, []));
    for (const p0 of n.getMesh().listPrimitives()) { const p = await sfaccetta(s, r.listBuffers()[0], p0), P = p.getAttribute('POSITION'), JJ = p.getAttribute('JOINTS_0'), WW = p.getAttribute('WEIGHTS_0'), pos = []; let sin = 0;
      for (let i = 0; i < P.getCount(); i++) { const a = P.getElement(i, []), j = JJ.getElement(i, []), w = WW.getElement(i, []), q = [0, 0, 0]; for (let k = 0; k < 4; k++) if (w[k]) { const x = mul(W[j[k]], ...mul(B[j[k]], ...a)); for (let t = 0; t < 3; t++) q[t] += x[t] * w[k]; sin += jo[j[k]].getName().includes('.L') ? 1 : -1; } pos.push(q); }
      const L = sin > 0 ? 'L' : 'R', O = med(J(new RegExp(`^Finger_[1-4]\\.[234]\\.${L}_\\d+$`))), Y = nor(sub(J(new RegExp(`^Finger_4\\.2\\.${L}`))[0], J(new RegExp(`^Finger_1\\.2\\.${L}`))[0])), F = sub(J(new RegExp(`^Forearm\\.${L}`))[0], J(new RegExp(`^Hand\\.${L}`))[0]), Z = nor(sub(F, Y.map((q) => q * dot(F, Y)))), X = cro(Y, Z), S = 0.27 / Math.hypot(...F), giro = (v) => [dot(v, X), dot(v, Y), dot(v, Z)];
      const pp = pos.map((v) => giro(sub(v, O)).map((q) => q * S)), go = giro(nor(F)), C = p.getAttribute('COLOR_0').getArray(), PP = [], CC = []; for (let t = 0; t < pp.length; t += 3) if ([0, 1, 2].every((k) => dot(pp[t + k], go) < 0.36)) for (let k = 0; k < 3; k++) { PP.push(...pp[t + k]); const man = dot(pp[t + k], go); void man; CC.push(C[(t + k) * 3], C[(t + k) * 3 + 1], C[(t + k) * 3 + 2]); }
      metti(out, buf, 'mano' + L, PP, CC); console.log('  mano' + L, PP.length / 9, 'facce, gomito', go.map((x) => x.toFixed(2)).join()); } }
}
const sat = (c, s, l = 1) => { const g = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return c.map((x) => Math.max(0, (g + (x - g) * s) * l)); };
await Promise.all([
  bestia('pallido', { fermo: 'idle', passo: 'walk', corsa: 'run', colpo: 'attack', morte: 'death' }, 1500, (c) => { const x = sat(c, 0.7, 2.6); return [x[0] * 1.06 + 0.02, x[1] + 0.015, x[2] * 0.95 + 0.012]; }),
  bestia('radice', { fermo: 'idle', passo: 'walk', corsa: 'run', colpo: 'attack', morte: 'death' }, 4200, (c) => { const x = sat(c, 0.8, 2.2); return [x[0] * 0.75 + 0.012, x[1] * 0.95 + 0.012, x[2] * 0.8 + 0.006]; }, 0.08),
  bestia('cervo', { mangia: 'Stand_Eating_01', fermo: 'Stand_Breathing_01', passo: 'Walk', corsa: 'Run', morte: 'Death_Stand_R01' }, 1500, (c) => sat(c, 1.15, 1.5)),
  bestia('lepre', { fermo: 'Armature|Idle', corsa: 'Armature|run', passo: 'Armature|walk' }, 520, () => [0.36, 0.23, 0.13]),
  bestia('orso', { fermo: 'Stand_Breathing_01', mangia: 'Stand_Eating_01', passo: 'Walk', corsa: 'Run', colpo: 'Attack_Run_01_AttackF', morte: 'Death_Stand_R01' }, 1700, (c) => sat(c, 1.1, 1.25)),
  bestia('volpe', { fermo: 'Fox_Idle', passo: 'Fox_Walk_InPlace', corsa: 'Fox_Run_InPlace', siede: 'Fox_Sit2_Idle' }, 1000, (c) => sat(c, 1.05, 1.2)),
  bestia('cinghiale', { fermo: 'idle', corsa: 'run', colpo: 'attack1', morte: 'die' }, 1300, (c) => sat(c, 1.1, 1.3)),
  bestia('lupo', { fermo: 'idle', passo: 'walk' }, 1700, (c, m) => (m === 'Material.001' || c[0] > c[2] * 1.6 ? [0.3, 0.26, 0.21] : c[0] > 0.5 ? c : c.map((x, k) => x * [0.52, 0.55, 0.6][k] + 0.012)), 0.02),
  ...[['ocra', { Skin: 0x8d5534, Shirt: 0xb04a24, Pants: 0xb39250, Eyes: 0x1a1210, Socks: 0x6b4128, Hair: 0x1b1411 }], ['lago', { Skin: 0xa97850, Shirt: 0x2c6c84, Pants: 0x274356, Eyes: 0x1a1210, Socks: 0x5a4636, Hair: 0x2b211a }]].map(([n, col]) => bestia('uomo', { fermo: 'HumanArmature|Man_Idle', passo: 'HumanArmature|Man_Walk', corsa: 'HumanArmature|Man_Run', colpo: 'HumanArmature|Man_SwordSlash', morte: 'HumanArmature|Man_Death', siede: 'HumanArmature|Man_Sitting', saluta: 'HumanArmature|Man_Clapping' }, 1800, (c, m) => { const k = Object.keys(col).find((q) => m.startsWith(q)); return k ? [16, 8, 0].map((b) => lin(((col[k] >> b) & 255) / 255)) : c; }, 0.01, n)),
  (async () => { if (SOLO && !SOLO.includes('roba')) return; const d = new Document(), O = (...a) => oggetto(d, ...a), hex = (h) => [16, 8, 0].map((b) => lin(((h >> b) & 255) / 255)), V = { chrome: 0xc9cdca, body: 0x2f8a86, body_2: 0xe9dfc4, rear_light: 0xa52a1c, windos: 0x24343c, rubber: 0x1d1d1f, lites: 0xf4ecc8 };
    await O('camper', 'camper', { facce: 5200, err: 0.002, tinta: (c, m) => (V[m] ? hex(V[m]) : c) }); await O('zaino', 'zaino', { facce: 620, err: 0.02, tinta: (c) => sat(c, 1.1, 1.5) }); await O('borsone', 'borsone', { facce: 420, err: 0.02, tinta: (c) => { const g = c[0] * 0.4 + 0.3 * c[1] + 0.3 * c[2]; return [0.05 + g * 1.4, 0.09 + g * 1.8, 0.07 + g * 1.5]; } }); await O('valigia', 'valigia', { facce: 460, err: 0.02, tinta: (c) => sat(c, 1.3, 2.1) }); await O('cesta', 'cesta', { facce: 620, err: 0.03, tinta: (c) => sat(c, 1.1, 1.3) });
    await d.transform(prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await scrivi(d, 'roba.glb'); })(),
  (async () => { if (SOLO && !SOLO.includes('cose')) return; const d = new Document(), O = (...a) => oggetto(d, ...a); await braccia(d);
    await O('ascia', 'ascia', { scala: 0.034, facce: 260, tinta: (c) => sat(c, 1.1, 1.4) }); await O('martello', 'martello', { scala: 0.0021, facce: 420, tinta: (c) => sat(c, 1.1, 1.5) }); await O('lancia', 'lancia', { scala: 0.122, facce: 240, tinta: (c) => sat(c, 1.1, 1.6) }); await O('arco', 'arco', { scala: 0.105, facce: 420, tinta: (c) => sat(c, 1.2, 1.7) }); await O('torcia', 'torcia', { scala: 0.5, facce: 220, tinta: (c) => sat(c, 1, 1.4) });
    await O('banco', 'banco', { gira: Math.PI / 2, scala: 1.05, facce: 900, no: /Stool/, tinta: (c) => sat(c, 1.1, 1.3) }); await O('cassa', 'cassa', { scala: 0.25, facce: 520, tinta: (c) => sat(c, 1.15, 1.2) }); await O('radio', 'radio', { scala: 0.13, facce: 800, tinta: (c) => sat(c, 1, 1.8) }); await O('sacco', 'sacco', { scala: 1.02, facce: 220, tinta: (c) => sat(c, 1.05, 1) }); await O('totem', 'totem', { scala: 0.0075, facce: 2200, err: 0.03, tinta: (c) => sat(c, 1, 2.4) }); await O('aereo', 'aereo', { scala: 9.2, facce: 2400, err: 0.01 });
    await d.transform(prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await scrivi(d, 'cose.glb'); })()]);
