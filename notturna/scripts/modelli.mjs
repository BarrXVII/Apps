/** Prende le auto scaricate da Sketchfab (cartella passata come argomento) e scrive public/m/*.glb: metri, muso verso +Z, ruote staccate,
 *  niente texture. Colore nei vertici; alfa = tipo (0 pieno, 1/4 vernice, 2/4 faro, 3/4 fanale), _RM = ruvidezza e metallo. */
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, meshopt } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp'; import fs from 'node:fs';
const DA = process.argv[2], A = new URL('../public/m/', import.meta.url).pathname; await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], uni = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const PIENO = 0, VERNICE = 0.25, FARO = 0.5, FANALE = 0.75;
const immagini = new Map(); async function pixel(t) { if (!t) return null; if (!immagini.has(t)) { const { data, info } = await sharp(t.getImage()).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); immagini.set(t, { d: data, w: info.width, h: info.height }); } return immagini.get(t); }
const leggi = (im, u, v) => { if (!im) return [1, 1, 1, 1]; const x = Math.min(im.w - 1, Math.floor((u - Math.floor(u)) * im.w)), y = Math.min(im.h - 1, Math.floor((v - Math.floor(v)) * im.h)), i = (y * im.w + x) * 4; return [im.d[i] / 255, im.d[i + 1] / 255, im.d[i + 2] / 255, im.d[i + 3] / 255]; };
/** Tutti i triangoli del file, coi punti nel mondo e il colore letto al centro della faccia. */
async function facce(d) {
  const out = [];
  for (const n of d.getRoot().listNodes()) { if (!n.getMesh()) continue; const m = n.getWorldMatrix(), neg = dot(cross([m[0], m[1], m[2]], [m[4], m[5], m[6]]), [m[8], m[9], m[10]]) < 0;
    for (const p of n.getMesh().listPrimitives()) { const M = p.getMaterial(), sg = M?.getExtension('KHR_materials_pbrSpecularGlossiness'), P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), U = p.getAttribute('TEXCOORD_0'), I = p.getIndices(), K = I ? I.getCount() : P.getCount();
      const tb = await pixel(sg ? sg.getDiffuseTexture() : M?.getBaseColorTexture()), tr = await pixel(sg ? sg.getSpecularGlossinessTexture() : M?.getMetallicRoughnessTexture()), f = sg ? sg.getDiffuseFactor() : M.getBaseColorFactor();
      for (let t = 0; t < K; t += 3) { const id = [0, 1, 2].map((k) => (I ? I.getScalar(t + k) : t + k)); if (neg) id.reverse();
        const v = id.map((i) => { const a = P.getElement(i, []), b = N.getElement(i, []); return { p: [0, 1, 2].map((k) => m[k] * a[0] + m[4 + k] * a[1] + m[8 + k] * a[2] + m[12 + k]), n: uni([0, 1, 2].map((k) => m[k] * b[0] + m[4 + k] * b[1] + m[8 + k] * b[2])) }; });
        const uv = U ? id.map((i) => U.getElement(i, [])) : [[0, 0], [0, 0], [0, 0]], u = (uv[0][0] + uv[1][0] + uv[2][0]) / 3, w = (uv[0][1] + uv[1][1] + uv[2][1]) / 3, b = leggi(tb, u, w), r = leggi(tr, u, w);
        let c = [0, 1, 2].map((k) => (tb ? lin(b[k]) : 1) * f[k]), ru, me;
        if (sg) { const s = sg.getSpecularFactor().map((x, k) => x * (tr ? lin(r[k]) : 1)), forte = Math.max(...s); ru = 1 - sg.getGlossinessFactor() * r[3]; me = forte > 0.2 ? 1 : 0; if (me) c = c.map((x, k) => Math.max(x, s[k])); }
        else { ru = M.getRoughnessFactor() * (tr ? r[1] : 1); me = M.getMetallicFactor() * (tr ? r[2] : 1); }
        out.push({ v, c, ru, me, mat: M?.getName() ?? '', nodo: n.getName(), vetro: M?.getAlphaMode() === 'BLEND', tipo: PIENO }); } } }
  return out;
}
const estremi = (F) => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (const f of F) for (const q of f.v) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], q.p[k]); b[k] = Math.max(b[k], q.p[k]); } return [a, b]; };
const centro = (F) => { const [a, b] = estremi(F); return a.map((x, k) => (x + b[k]) / 2); };
/** Gira tutto: avanti = +Z, su = +Y. */
const raddrizza = (F, av, su) => { const x = uni(cross(su, av)); for (const f of F) for (const q of f.v) { q.p = [dot(q.p, x), dot(q.p, su), dot(q.p, av)]; q.n = [dot(q.n, x), dot(q.n, su), dot(q.n, av)]; } };
const muovi = (F, o, s = 1) => { for (const f of F) for (const q of f.v) q.p = q.p.map((c, k) => (c - o[k]) * s); };
function pezzo(doc, buf, nome, F) {
  const mesh = doc.createMesh(nome); for (const [mn, G] of [['pieno', F.filter((f) => !f.vetro)], ['vetro', F.filter((f) => f.vetro)]]) { if (!G.length) continue; const p = [], n = [], c = [], r = [];
    for (const f of G) for (const q of f.v) { p.push(...q.p); n.push(...q.n); c.push(...f.c.map((x) => Math.round(Math.min(1, Math.max(0, x)) * 255)), Math.round(f.tipo * 255)); r.push(Math.round(Math.min(1, f.ru) * 255), Math.round(Math.min(1, f.me) * 255), 0, 0); }
    const ac = (t, a, z) => doc.createAccessor().setType(t).setArray(a).setBuffer(buf).setNormalized(!!z); let M = doc.getRoot().listMaterials().find((m) => m.getName() === mn) ?? doc.createMaterial(mn);
    mesh.addPrimitive(doc.createPrimitive().setMaterial(M).setAttribute('POSITION', ac('VEC3', new Float32Array(p))).setAttribute('NORMAL', ac('VEC3', new Float32Array(n))).setAttribute('COLOR_0', ac('VEC4', new Uint8Array(c), 1)).setAttribute('_RM', ac('VEC4', new Uint8Array(r), 1))); }
  return doc.createNode(nome).setMesh(mesh);
}
// Per le versioni leggere si può fondere anche fra spigoli e colori diversi: da lontano non si nota.
const largo = { ...MeshoptSimplifier, simplify: (i, p, n, t, e, f) => MeshoptSimplifier.simplify(i, p, n, t, e, [...(f ?? []), 'Permissive', 'Prune']) };
async function chiudi(doc, f, ratio, error) { await doc.transform(weld(), simplify({ simplifier: /_b/.test(f) ? largo : MeshoptSimplifier, ratio, error, lockBorder: false }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeColor: 8 })); await io.write(A + f, doc); let t = 0; for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) t += p.getIndices().getCount() / 3; console.log(f, fs.statSync(A + f).size >> 10, 'KB', t, 'facce'); }

async function auto(nome, o) {
  let F = (await facce(await io.read(`${DA}/${nome}.glb`))).filter((f) => !o.via.test(f.mat) && !o.viaNodo?.test(f.nodo)); const R = o.ruote.map((re) => F.filter((f) => re.test(f.nodo))); // AS, AD, PS, PD
  const c0 = R.map(centro), su = o.su ?? [0, 1, 0], av0 = c0[0].map((x, k) => (x + c0[1][k] - c0[2][k] - c0[3][k])), av = o.av ?? uni(av0.map((x, k) => x - su[k] * dot(av0, su))); raddrizza(F, av, su);
  if (o.doppia) { const cp = new Set(F.filter((f) => o.doppia[0].test(f.mat)).map(chiave)); F = F.filter((f) => !o.doppia[1].test(f.mat) || !cp.has(chiave(f))); } function chiave(f) { const L = o.passo; return [0, 1, 2].map((k) => Math.round((f.v[0].p[k] + f.v[1].p[k] + f.v[2].p[k]) / 3 / L)).join(); }
  let [a, b] = estremi(F); const s = o.lunga / (b[2] - a[2]); const c = R.map(centro), ox = (c[0][0] + c[1][0]) / 2; muovi(F, [ox, Math.min(...R.map((r) => estremi(r)[0][1])), (c[0][2] + c[2][2]) / 2], s);
  for (const f of F) { const z = (f.v[0].p[2] + f.v[1].p[2] + f.v[2].p[2]) / 3; o.tinta(f, z); }
  const doc = new Document(), buf = doc.createBuffer(), sc = doc.createScene(), tutte = new Set(R.flat()), corpo = F.filter((f) => !tutte.has(f)); sc.addChild(pezzo(doc, buf, 'corpo', corpo)); const posti = [];
  R.forEach((r, i) => { const vive = r.filter((f) => F.includes(f)), g = vive.filter((f) => o.gomma.test(f.mat)), k = centro(g.length ? g : vive), [q, w] = estremi(g.length ? g : vive); posti.push([...k, (w[1] - q[1]) / 2]); muovi(vive, k); if (i === 0 || i === 2) sc.addChild(pezzo(doc, buf, i ? 'ruotaP' : 'ruotaA', vive)); });
  [a, b] = estremi(corpo); const luci = (t) => { const L = corpo.filter((f) => f.tipo === t && f.v[0].p[0] > 0.1); if (!L.length) return null; return centro(L); }; const x = { posti, min: a, max: b, faro: luci(FARO), fanale: luci(FANALE) }; sc.setExtras(x); console.log(nome, JSON.stringify(x, (k, v) => (typeof v === 'number' ? +v.toFixed(2) : v))); await chiudi(doc, nome + (o.lieve ? '_b' : '') + '.glb', o.lieve ? 0.16 : o.tri, o.lieve ? 0.012 : o.err); if (!o.lieve) await auto(nome, { ...o, lieve: true });
}
const rosso = (c) => c[0] > 0.25 && c[1] < c[0] * 0.35 && c[2] < c[0] * 0.35;
await auto('goblin', { lunga: 4.55, via: /shadow/, ruote: [/car_wheel_FL/, /car_wheel_FR/, /car_wheel_BL/, /car_wheel_BR/], gomma: /tire/, doppia: [/clearcoat/, /car_body/], passo: 1e-5, tri: 0.75, err: 0.0006, tinta(f, z) { if (f.mat === 'clearcoat') { f.tipo = VERNICE; f.ru = 0.3; f.me = 0.6; } else if (f.mat === 'car_tire') { f.c = [0.012, 0.012, 0.013]; f.ru = 0.75; f.me = 0; } else if (f.mat === 'car_glass') { f.c = [0.01, 0.013, 0.015]; f.ru = 0.02; } else if (!/wheel|brake/.test(f.nodo)) { if (z < -1.4 && f.v[0].p[1] > 0.4 && (rosso(f.c) || (Math.min(...f.c) > 0.4 && Math.abs(f.v[0].p[0]) > 0.24))) { f.tipo = FANALE; f.c = [0.35, 0.01, 0.01]; } else if (Math.min(...f.c) > 0.5 && z > 1) f.tipo = FARO; } } });
await auto('azura', { lunga: 4.6, via: /Shadow/, ruote: [/WH_FL/, /WH_FR/, /WH_RL/, /WH_RR/], gomma: /Tire/, tri: 0.6, err: 0.0012, tinta(f, z) { if (f.mat === 'Azura_Body') { f.tipo = VERNICE; f.ru = 0.3; f.me = 0.6; } if (/Glass_Red/.test(f.mat)) { f.tipo = FANALE; f.vetro = false; } if (f.mat === 'Azura_Glass' && z > 1.35 && f.v[0].p[1] < 0.8) { f.tipo = FARO; f.vetro = false; } else if (f.mat === 'Azura_Glass') { f.c = [0.01, 0.012, 0.014]; f.ru = 0.03; } if (f.mat === 'Azura_Tire') { f.c = [0.014, 0.014, 0.015]; f.ru = 0.8; f.me = 0; } } });
await auto('saba', { lunga: 4.5, via: /badges|Numberpl/i, ruote: [/WheelStock_FL/, /WheelStock_FR/, /WheelStock_RL/, /WheelStock_RR/], gomma: /./, tri: 0.75, err: 0.0012, tinta(f) { if (/Bodymat/.test(f.mat)) { f.tipo = VERNICE; f.ru = 0.3; f.me = 0.6; } if (/Taillights|Brakelights/.test(f.nodo)) { f.tipo = FANALE; f.vetro = false; } else if (/Headlight_Glass|_Headlights/.test(f.nodo)) { f.tipo = FARO; f.vetro = false; } else if (/Glass_T/.test(f.mat)) { f.c = [0.01, 0.012, 0.014]; f.ru = 0.03; } } });
await auto('tokii', { lunga: 4.75, su: [0, 0, -1], av: [0, 1, 0], via: /Sticker|Suspension|Engine(Metal|Cover)|LightMetal|Interior|Steering|Aluminum$/, ruote: [/^Object_(7|8|9|11)$/, /^Object_(33|37|38|39)$/, /^Object_(13|15|16|17)$/, /^Object_(29|30|31|35)$/], gomma: /Tire/, tri: 0.42, err: 0.0016, tinta(f) { if (/CarPaintMain/.test(f.mat)) { f.tipo = VERNICE; f.ru = 0.3; f.me = 0.6; } if (/TailLight|RedTint/.test(f.mat)) { f.tipo = FANALE; f.vetro = false; } if (f.mat === 'Headlight') f.tipo = FARO; if (f.mat === 'Glass') { f.c = [0.01, 0.012, 0.014]; f.ru = 0.03; } if (/Tire/.test(f.mat)) { f.c = [0.014, 0.014, 0.015]; f.ru = 0.8; } } });
// Auto in sosta: ognuna tutta d'un pezzo.
for (const [suff, tri, err] of [['', 0.62, 0.004], ['_b', 0.16, 0.03]]) { const T = await facce(await io.read(`${DA}/pacco.glb`)), doc = new Document(), buf = doc.createBuffer(), sc = doc.createScene();
  for (const n of ['Compact', 'Coupe', 'Hatchback', 'minivan', 'Offroad', 'Pickup', 'Sedan', 'SUV', 'Wagon']) { const C = T.filter((f) => f.nodo.startsWith(n + ' ') && / body/i.test(f.nodo)), k = centro(C), W = T.filter((f) => /^Wheel_/.test(f.nodo) && Math.hypot(f.v[0].p[0] - k[0], f.v[0].p[2] - k[2]) < 2.45), av0 = []; let m = null, best = 0; const V = C.flatMap((f) => f.v.map((q) => [q.p[0] - k[0], q.p[2] - k[2]])); for (let g = 0; g < 180; g++) { const x = Math.cos(g * Math.PI / 180), z = Math.sin(g * Math.PI / 180); let e = 0; for (let i = 0; i < V.length; i += 7) e += (V[i][0] * x + V[i][1] * z) ** 2; if (e > best) { best = e; m = [x, 0, z]; } }
    const F = [...C, ...W]; let r = 0; for (const f of C) if (/Optics/.test(f.nodo)) { const d = (f.v[0].p[0] - k[0]) * m[0] + (f.v[0].p[2] - k[2]) * m[2]; if (rosso(f.c)) r += Math.sign(d); } if (r > 0) m = m.map((x) => -x); raddrizza(F, m, [0, 1, 0]); const [a, b] = estremi(F); muovi(F, [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2], 1.02);
    for (const f of F) { const s = Math.max(...f.c) - Math.min(...f.c); if (/Body/.test(f.mat) && !/^Wheel/.test(f.nodo) && s > 0.06) { f.tipo = VERNICE; f.ru = 0.35; f.me = 0.3; } if (f.vetro) { f.c = [0.01, 0.012, 0.014]; f.ru = 0.04; f.vetro = false; } }
    sc.addChild(pezzo(doc, buf, n.toLowerCase(), F)); void av0; }
  await chiudi(doc, 'sosta' + suff + '.glb', tri, err); }
