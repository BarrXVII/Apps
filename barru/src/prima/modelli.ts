// I modelli tutti di questo gioco: carichi da portare, canna, pesci, stranezze, panchina, pietra del viaggio.
import * as THREE from 'three';
import { Kit } from '../render/models';
import { blocco, masso, tornito } from '../render/forme';
import { glowSprite, glowTex, glowMat } from '../render/fxtex';
import type { FishDef } from '../game/fish';
import type { Carico } from '../game/quests';

const at = (o: THREE.Object3D, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => (o.position.set(x, y, z), o.rotation.set(rx, ry, rz), o);
/** L'origine è alla base, al centro. */
export function carico(t: Carico): THREE.Group {
  const g = new THREE.Group(), k = new Kit(), FERRO = { metal: 0.5, rough: 0.5 };
  if (t === 'cassa') {
    g.add(at(k.mesh(blocco(0.62, 0.56, 0.62, 0.02), '#8a6238'), 0, 0.29, 0));
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(at(k.mesh(blocco(0.09, 0.6, 0.09, 0.015), '#5e3f22'), x * 0.3, 0.3, z * 0.3));
    for (const y of [0.045, 0.555]) for (let i = 0; i < 4; i++) g.add(at(k.mesh(blocco(0.6, 0.085, 0.06, 0.012), '#6c4a29'), [0, 0.31, 0, -0.31][i], y, [0.31, 0, -0.31, 0][i], 0, (i % 2) * Math.PI / 2, 0));
    // la traversa in diagonale e le assi segnate
    for (let i = 0; i < 4; i++) g.add(at(k.mesh(blocco(0.68, 0.07, 0.03, 0.01), '#6c4a29'), [0, 0.318, 0, -0.318][i], 0.3, [0.318, 0, -0.318, 0][i], 0, (i % 2) * Math.PI / 2, 0.62));
    for (let i = 0; i < 4; i++) g.add(at(k.mesh(blocco(0.13, 0.03, 0.56, 0.008), i % 2 ? '#94693d' : '#7d5731'), -0.21 + i * 0.14, 0.585, 0));
    return g;
  }
  if (t === 'legna') {
    // tre travi legate: una sopra, due sotto, la corda in due punti
    for (const [x, y, q] of [[-0.13, 0.1, 0], [0.13, 0.1, 0.03], [0, 0.29, -0.02]] as const) {
      const b = k.loft([{ p: [0, 0, -0.62], w: 0.1, d: 0.095, n: 3 }, { p: [0, 0.01, 0], w: 0.112, d: 0.1, n: 3 }, { p: [0, 0, 0.62], w: 0.1, d: 0.095, n: 3 }], q ? '#8a6238' : '#74502d', undefined, { seg: 8 });
      g.add(at(b, x, y, 0, 0, q, 0));
      for (const z of [-0.62, 0.62]) g.add(at(k.cyl(0.07, 0.07, 0.02, '#c49a62'), x, y, z, Math.PI / 2));
    }
    for (const z of [-0.3, 0.3]) g.add(at(k.mesh(tornito([[0.255, -0.025], [0.275, 0], [0.255, 0.025]], 12), '#c8b080'), 0, 0.17, z, Math.PI / 2));
    return g;
  }
  if (t === 'pietre') {
    for (const [x, y, z, r, c] of [[-0.17, 0.13, 0.08, 0.19, '#8a8478'], [0.18, 0.12, 0.06, 0.18, '#7a756a'], [0.01, 0.12, -0.19, 0.17, '#948d80'], [0.02, 0.32, 0.01, 0.16, '#827c70']] as const) g.add(at(k.mesh(masso(Math.round(r * 100), r, r * 0.8, r), c), x, y, z, x, r * 9, z));
    return g;
  }
  const r = t === 'botte' ? 0.36 : 0.29, h = t === 'botte' ? 0.92 : 0.74, legno = t === 'botte' ? ['#6e3f22', '#7c4a2a'] : ['#8d6034', '#9c6f40'];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, d = new THREE.Group();
    // ogni doga è un pezzo curvo: stretta ai capi, larga in pancia
    const m = k.loft([{ p: [0, 0, 0], w: r * 0.225, d: 0.03, n: 4 }, { p: [0, h * 0.28, r * 0.13], w: r * 0.262, d: 0.03, n: 4 }, { p: [0, h * 0.5, r * 0.165], w: r * 0.272, d: 0.03, n: 4 }, { p: [0, h * 0.72, r * 0.13], w: r * 0.262, d: 0.03, n: 4 }, { p: [0, h, 0], w: r * 0.225, d: 0.03, n: 4 }], legno[i % 2], undefined, { seg: 8 });
    d.add(at(m, 0, 0, r * 0.84));
    d.rotation.y = a;
    g.add(d);
  }
  for (const [y, q] of [[0.09, 0.91], [0.3, 1.035], [0.7, 1.035], [0.91, 0.91]] as const) g.add(at(k.mesh(tornito([[r * q, -0.025], [r * q + 0.022, -0.02], [r * q + 0.022, 0.02], [r * q, 0.025]], 14), '#4a4642', FERRO), 0, y * h, 0));
  for (const y of [0.035, h - 0.035]) g.add(at(k.mesh(tornito([[0, -0.012], [r * 0.83, -0.012], [r * 0.83, 0.012], [0, 0.012]], 14), '#5e4024'), 0, y, 0));
  if (t === 'botte') g.add(at(k.cyl(0.035, 0.045, 0.12, '#3a2414'), 0, h * 0.5, r * 1.02, Math.PI / 2));
  return g;
}

/** La canna da pesca: sei pezzi uno dentro l'altro, così si piega davvero. La mano è nell'origine. */
export function canna() {
  const g = new THREE.Group(), k = new Kit(), pezzi: THREE.Object3D[] = [];
  g.add(at(k.loft([{ p: [0, -0.24, 0], w: 0.026 }, { p: [0, -0.05, 0], w: 0.022, l: 1.1 }, { p: [0, 0.14, 0], w: 0.024 }], '#c49a62', undefined, { seg: 9 }), 0, 0, 0));
  g.add(at(k.cyl(0.03, 0.03, 0.03, '#b08a3a', { metal: 0.6, rough: 0.4 }), 0, 0.15, 0));
  // il mulinello, con la manovella che gira
  const mul = new THREE.Group();
  mul.add(at(k.cyl(0.05, 0.05, 0.05, '#6a5a3a', { metal: 0.5, rough: 0.5 }, 12), 0, 0, 0, 0, 0, Math.PI / 2), at(k.cyl(0.058, 0.058, 0.01, '#c8a04a', { metal: 0.6, rough: 0.4 }, 12), -0.03, 0, 0, 0, 0, Math.PI / 2));
  mul.add(at(k.box(0.012, 0.09, 0.016, '#c8a04a', { metal: 0.6, rough: 0.4 }), -0.045, 0.035, 0), at(k.cyl(0.012, 0.012, 0.04, '#3a2414'), -0.066, 0.075, 0, 0, 0, Math.PI / 2));
  at(mul, 0, 0.1, 0.065);
  g.add(mul);
  let su: THREE.Object3D = g, y = 0.15;
  for (let i = 0; i < 7; i++) {
    const p = new THREE.Group(), w = 0.0165 * (1 - i * 0.125), L = 0.21;
    p.position.y = y;
    p.add(k.loft([{ p: [0, 0, 0], w }, { p: [0, L * 1.02, 0], w: w * 0.87 }], i % 2 ? '#7a4f2a' : '#8a5c33', undefined, { seg: 7 }));
    if (i % 2) p.add(at(k.mesh(new THREE.TorusGeometry(0.012 + w * 0.3, 0.003, 5, 9), '#d8b45a', { metal: 0.7, rough: 0.3 }), 0, 0.02, w + 0.012, Math.PI / 2));
    su.add(p);
    pezzi.push(p);
    su = p;
    y = L;
  }
  const punta = new THREE.Object3D();
  punta.position.y = 0.21;
  su.add(punta);
  return { g, punta, piega: (a: number, lato = 0) => pezzi.forEach((p, i) => p.rotation.set(-a * (0.35 + i * 0.16), 0, lato * (0.3 + i * 0.12))), mulinello: mul };
}

/** Un pesce lungo 1, testa verso +x. */
export function pesce(f: FishDef): THREE.Group {
  const g = new THREE.Group(), k = new Kit(), al = f.shape === 'lungo' ? 0.125 : f.shape === 'tondo' ? 0.25 : 0.18;
  const prof: [number, number][] = [[-0.4, 0.2], [-0.28, 0.42], [-0.1, 0.86], [0.08, 1], [0.24, 0.92], [0.36, 0.68], [0.45, 0.36], [0.5, 0.06]];
  const geo = new THREE.LatheGeometry(prof.map(([x, r]) => new THREE.Vector2(r * al, x)), 14);
  geo.rotateZ(-Math.PI / 2);
  geo.scale(1, 1, f.shape === 'lungo' ? 0.72 : 0.46);
  const p = geo.attributes.position, c = new Float32Array(p.count * 3), sopra = new THREE.Color(f.body), sotto = new THREE.Color(f.belly), scuro = sopra.clone().multiplyScalar(0.55), q = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), v = p.getY(i) / al;
    q.lerpColors(sotto, sopra, THREE.MathUtils.smoothstep(v, -0.35, 0.3));
    const segno = f.pattern === 'strisce' ? Math.sin(x * 40) > 0.35 : f.pattern === 'macchie' ? Math.sin(x * 57 + v * 9) * Math.sin(v * 13 - x * 21) > 0.35 : f.pattern === 'scaglie' ? (Math.round(x * 24) + Math.round(v * 5)) % 2 === 0 : false;
    if (segno && v > -0.1) q.lerp(scuro, f.pattern === 'scaglie' ? 0.3 : 0.6);
    if (f.pattern === 'oro') q.lerp(new THREE.Color('#fff2b0'), 0.25 + 0.25 * Math.sin(x * 60));
    c.set([q.r, q.g, q.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const luce = f.pattern === 'luce' ? { emissive: f.belly, ei: 0.35 } : {};
  g.add(k.mesh(geo, '#ffffff', { vc: true, rough: 0.35, metal: f.pattern === 'oro' ? 0.6 : 0.15, ...luce }));
  // pinne: lamine sottili a raggi
  const pinna = (pt: [number, number][], x: number, y: number, z = 0, rx = 0) => {
    const s = new THREE.Shape(pt.map(([a, b]) => new THREE.Vector2(a, b)));
    const m = k.mesh(new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false }), f.fin, { rough: 0.6 });
    g.add(at(m, x, y, z - 0.004, rx));
  };
  pinna([[0, -0.03], [-0.13, -al * 0.95], [-0.08, 0], [-0.13, al * 0.95], [0, 0.03]], -0.38, 0);
  pinna([[0.14, 0], [0.07, al * 0.62], [-0.02, al * 0.45], [-0.14, 0]], 0, al * 0.88);
  pinna([[0.06, 0], [-0.02, -al * 0.5], [-0.09, -al * 0.12]], -0.12, -al * 0.72);
  for (const s of [-1, 1]) pinna([[0, 0], [-0.13, -al * 0.35], [-0.1, al * 0.12]], 0.2, -al * 0.2, s * al * (f.shape === 'lungo' ? 0.7 : 0.45), s * 0.6);
  for (const s of [-1, 1]) {
    g.add(at(k.sph(0.023, '#f4ecc8', { rough: 0.3 }, 10), 0.375, al * 0.2, s * al * (f.shape === 'lungo' ? 0.42 : 0.265)));
    g.add(at(k.sph(0.0135, '#0c0a0a', { rough: 0.2 }, 8), 0.383, al * 0.2, s * (al * (f.shape === 'lungo' ? 0.42 : 0.265) + 0.014)));
  }
  g.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.side = THREE.DoubleSide; });
  return g;
}
export function galleggiante() {
  const g = new THREE.Group(), k = new Kit();
  g.add(at(k.mesh(tornito([[0, -0.08], [0.055, -0.03], [0.062, 0]], 10), '#f4efe2'), 0, 0, 0), at(k.mesh(tornito([[0.062, 0], [0.05, 0.05], [0, 0.085]], 10), '#d8342a'), 0, 0, 0), at(k.cyl(0.007, 0.007, 0.12, '#2a1a10'), 0, 0.12, 0));
  return g;
}

const ROSA = '#ff6ab0', ROSA2 = '#ff9acb';
/** Fenicottero da giardino, di plastica, con le gambe di ferro. `corpo` oscilla quando lo si colpisce. */
export function fenicottero() {
  const g = new THREE.Group(), corpo = new THREE.Group(), k = new Kit(), P = { rough: 0.28 };
  for (const x of [-0.08, 0.08]) g.add(at(k.cyl(0.012, 0.012, 0.78, '#8a8f96', { metal: 0.7, rough: 0.4 }), x, 0.38, 0, 0.04));
  corpo.add(k.loft([{ p: [0, 0.02, -0.42], w: 0.03, d: 0.02 }, { p: [0, 0.03, -0.28], w: 0.11, d: 0.1, l: 1.1 }, { p: [0, 0, -0.02], w: 0.19, d: 0.18, l: 1.15 }, { p: [0, 0.02, 0.18], w: 0.13, d: 0.13 }, { p: [0, 0.1, 0.27], w: 0.06 }], ROSA, P, { seg: 12 }));
  corpo.add(k.loft([{ p: [0, 0.06, 0.24], w: 0.062 }, { p: [0, 0.24, 0.35], w: 0.046, l: 1.1 }, { p: [0, 0.42, 0.26], w: 0.04 }, { p: [0, 0.58, 0.2], w: 0.04 }, { p: [0, 0.7, 0.28], w: 0.044 }], ROSA, P, { seg: 10 }));
  corpo.add(at(k.sph(0.075, ROSA, P, 12), 0, 0.71, 0.32));
  corpo.add(k.loft([{ p: [0, 0.71, 0.38], w: 0.04 }, { p: [0, 0.68, 0.48], w: 0.03, l: 1.1 }, { p: [0, 0.6, 0.54], w: 0.01 }], '#f6efe0', P, { seg: 8 }), k.loft([{ p: [0, 0.665, 0.49], w: 0.0275 }, { p: [0, 0.59, 0.545], w: 0.0095 }], '#1c1a1e', P, { seg: 8 }));
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) corpo.add(at(k.loft([{ p: [0, 0, 0.14], w: 0.03, d: 0.012 }, { p: [0, 0.01, 0], w: 0.075 - i * 0.012, d: 0.02, l: 1.1 }, { p: [0, 0.0, -0.24], w: 0.02, d: 0.01 }], i % 2 ? ROSA : ROSA2, P, { seg: 8 }), s * (0.155 + i * 0.015), 0.06 - i * 0.055, -0.04 - i * 0.05, 0, 0, s * 1.25));
    corpo.add(at(k.sph(0.017, '#ffffff', P, 8), s * 0.062, 0.735, 0.345), at(k.sph(0.0095, '#0c0a0a', P, 7), s * 0.074, 0.735, 0.352));
  }
  corpo.position.y = 0.92;
  g.add(corpo);
  g.scale.setScalar(1.15);
  return { g, corpo };
}
export function bustina() {
  const g = new THREE.Group(), k = new Kit();
  g.add(at(k.loft([{ p: [0, 0, 0], w: 0.09, d: 0.05, n: 4 }, { p: [0, 0.08, 0], w: 0.1, d: 0.06, n: 4 }, { p: [0, 0.14, 0], w: 0.085, d: 0.03, n: 4 }], '#fbf8f0', { rough: 1 }, { seg: 10 }), 0, 0, 0));
  g.add(at(k.loft([{ p: [0, -0.01, 0], w: 0.1, d: 0.058, n: 4 }, { p: [0, 0.09, 0], w: 0.112, d: 0.07, n: 4 }, { p: [0, 0.2, 0], w: 0.09, d: 0.012, n: 4 }], '#dff0ff', { opacity: 0.35, rough: 0.1 }, { seg: 10 }), 0, 0, 0));
  g.add(at(k.box(0.17, 0.02, 0.018, '#d8483a'), 0, 0.2, 0));
  return g;
}
export function gnomo() {
  const g = new THREE.Group(), k = new Kit();
  for (const s of [-1, 1]) g.add(at(k.loft([{ p: [0, 0, 0.05], w: 0.05, d: 0.04 }, { p: [0, 0.03, -0.02], w: 0.055 }, { p: [0, 0.12, -0.02], w: 0.05 }], '#3a2a1c', undefined, { seg: 8 }), s * 0.065, 0.02, 0.02));
  g.add(k.loft([{ p: [0, 0.1, 0], w: 0.13 }, { p: [0, 0.22, 0.01], w: 0.155, l: 1.1 }, { p: [0, 0.36, 0], w: 0.11 }], '#2f6a9a', { rough: 0.4 }, { seg: 12 }), at(k.mesh(tornito([[0.158, -0.018], [0.168, 0], [0.158, 0.018]], 14), '#2a1a10'), 0, 0.2, 0.005));
  g.add(at(k.sph(0.095, '#e8b48a', { rough: 0.5 }, 12), 0, 0.45, 0.015), at(k.sph(0.028, '#d88a6a', { rough: 0.5 }, 8), 0, 0.445, 0.115));
  g.add(k.loft([{ p: [0, 0.44, 0.05], w: 0.098, d: 0.07 }, { p: [0, 0.34, 0.09], w: 0.085, d: 0.06, l: 1.1 }, { p: [0, 0.2, 0.13], w: 0.012 }], '#f4f0e6', undefined, { seg: 10 }), k.loft([{ p: [0, 0.49, 0], w: 0.112 }, { p: [0, 0.62, -0.01], w: 0.07, l: 1.05 }, { p: [0, 0.82, -0.05], w: 0.008 }], '#c8362c', { rough: 0.4 }, { seg: 12 }));
  for (const s of [-1, 1]) g.add(at(k.sph(0.0125, '#0c0a0a', { rough: 0.1 }, 7), s * 0.038, 0.475, 0.103), at(k.loft([{ p: [0, 0, 0], w: 0.045 }, { p: [s * 0.05, -0.1, 0.05], w: 0.036 }, { p: [s * 0.0, -0.13, 0.12], w: 0.03 }], '#2f6a9a', undefined, { seg: 8 }), s * 0.13, 0.35, 0));
  g.scale.setScalar(1.25);
  return g;
}
export function porta() {
  const g = new THREE.Group(), k = new Kit(), anta = new THREE.Group();
  for (const s of [-1, 1]) g.add(at(k.mesh(blocco(0.16, 2.3, 0.2), '#5a3d26'), s * 0.62, 1.15, 0));
  g.add(at(k.mesh(blocco(1.5, 0.18, 0.24), '#5a3d26'), 0, 2.32, 0), at(k.mesh(blocco(1.7, 0.1, 0.6), '#8a8478'), 0, 0.04, 0));
  for (let i = 0; i < 5; i++) anta.add(at(k.mesh(blocco(0.205, 2.12, 0.07, 0.012), i % 2 ? '#a83a34' : '#983028'), 0.12 + i * 0.212, 1.16, 0));
  for (const y of [0.45, 1.8]) anta.add(at(k.mesh(blocco(1.0, 0.09, 0.09), '#3a3632', { metal: 0.5 }), 0.54, y, 0));
  anta.add(at(k.sph(0.05, '#d8b04a', { metal: 0.7, rough: 0.3 }), 0.95, 1.1, 0.08), at(k.mesh(new THREE.TorusGeometry(0.09, 0.018, 7, 14), '#d8b04a', { metal: 0.7, rough: 0.3 }), 0.54, 1.45, 0.06));
  anta.position.x = -0.54;
  g.add(anta);
  return { g, anta };
}
export function paperella() {
  const g = new THREE.Group(), k = new Kit(), P = { rough: 0.25 };
  g.add(k.loft([{ p: [0, 0.35, -1.05], w: 0.1 }, { p: [0, 0.18, -0.75], w: 0.42, d: 0.3 }, { p: [0, 0.1, 0], w: 0.72, d: 0.52, l: 1.1 }, { p: [0, 0.16, 0.6], w: 0.5, d: 0.42 }, { p: [0, 0.2, 0.85], w: 0.12 }], '#ffd23a', P, { seg: 14 }));
  g.add(at(k.sph(0.46, '#ffd23a', P, 16), 0, 0.98, 0.42));
  g.add(k.loft([{ p: [0, 0.95, 0.8], w: 0.2, d: 0.1 }, { p: [0, 0.92, 1.0], w: 0.2, d: 0.06, l: 1.1 }, { p: [0, 0.95, 1.14], w: 0.12, d: 0.03 }], '#ff8a2a', P, { seg: 10 }));
  for (const s of [-1, 1]) {
    g.add(at(k.sph(0.085, '#0c0a0a', P, 10), s * 0.24, 1.12, 0.77), at(k.sph(0.028, '#ffffff', P, 7), s * 0.255, 1.15, 0.845));
    g.add(at(k.loft([{ p: [0, 0, 0.35], w: 0.1, d: 0.06 }, { p: [0, 0, 0], w: 0.27, d: 0.09, l: 1.1 }, { p: [0, 0.12, -0.45], w: 0.06, d: 0.03 }], '#ffc21a', P, { seg: 9 }), s * 0.7, 0.3, -0.05, 0, 0, s * 1.2));
  }
  return g;
}
export function lapide() {
  const g = new THREE.Group(), k = new Kit();
  g.add(k.loft([{ p: [0, 0, 0], w: 0.42, d: 0.11, n: 5 }, { p: [0, 0.75, 0], w: 0.4, d: 0.1, n: 5 }, { p: [0, 0.98, 0], w: 0.3, d: 0.095, n: 3 }, { p: [0, 1.08, 0], w: 0.1, d: 0.07 }], '#9a98a0', undefined, { seg: 12 }));
  g.add(at(k.mesh(masso(4, 0.6, 0.12, 0.3), '#5a5046'), 0, 0.03, 0.5));
  // sopra, inciso, un piccolo ragno a quadretti come in un gioco vecchissimo
  for (const [x, y] of [[-2, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [-1, 0], [1, 0], [0, 0], [-2, -1], [2, -1], [-1, 2], [1, 2]]) g.add(at(k.box(0.045, 0.045, 0.02, '#2f2d34'), x * 0.05, 0.72 + y * 0.05, 0.108));
  return g;
}
export function cono() {
  const g = new THREE.Group(), k = new Kit(), P = { rough: 0.4 };
  g.add(at(k.mesh(blocco(0.52, 0.05, 0.52), '#e8621c', P), 0, 0.03, 0));
  const c = ['#f06a1e', '#f8f4ea', '#f06a1e', '#f8f4ea', '#f06a1e'], y = [0.05, 0.22, 0.38, 0.52, 0.64, 0.78], r = (v: number) => 0.2 - (v - 0.05) * 0.225;
  for (let i = 0; i < 5; i++) g.add(k.mesh(tornito([[r(y[i]), y[i]], [r(y[i + 1]), y[i + 1]]], 14), c[i], P));
  return g;
}
export function panchina() {
  const g = new THREE.Group(), k = new Kit();
  for (let i = 0; i < 3; i++) g.add(at(k.mesh(blocco(1.7, 0.06, 0.15), i % 2 ? '#8a6238' : '#7a5530'), 0, 0.46, -0.16 + i * 0.17));
  for (let i = 0; i < 2; i++) g.add(at(k.mesh(blocco(1.7, 0.15, 0.05), i ? '#8a6238' : '#7a5530'), 0, 0.7 + i * 0.19, -0.27 - i * 0.05, -0.18));
  for (const s of [-1, 1]) g.add(at(k.mesh(blocco(0.1, 0.46, 0.46), '#5a5a62'), s * 0.68, 0.22, 0), at(k.mesh(blocco(0.08, 0.6, 0.07), '#4e3520'), s * 0.68, 0.72, -0.3, -0.18));
  return g;
}

/** Pietra del viaggio di questa regione: un arco di pietra viva con una corda di luce tesa in mezzo. */
export function arcoViaggio(luci: THREE.Object3D[], gira: THREE.Object3D[]) {
  const g = new THREE.Group(), k = new Kit(), S = ['#7c776c', '#6a665d', '#8c8678'];
  g.add(at(k.mesh(tornito([[0, 0], [1.35, 0], [1.3, 0.1], [1.12, 0.14], [1.08, 0.24], [0, 0.24]], 11), '#5e5a52'), 0, 0, 0));
  // undici conci che salgono, si chiudono in alto e lasciano fuori posto quello di chiave
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * (i / 10), x = Math.cos(a) * 0.98, y = 0.95 + Math.sin(a) * 1.25 * (i % 10 ? 1 : 0), chiave = i === 5;
    g.add(at(k.mesh(blocco(0.42 - (i % 3) * 0.03, 0.44, 0.5 - (i % 2) * 0.05, 0.05), S[i % 3]), x, y + (chiave ? 0.2 : 0), 0, 0, 0, a - Math.PI / 2));
  }
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) g.add(at(k.mesh(blocco(0.5 - i * 0.05, 0.42, 0.56, 0.05), S[(i + (s > 0 ? 1 : 0)) % 3]), s * (0.98 + i * 0.01), 0.36 + i * 0.36, 0, 0, s * 0.06, 0));
  for (let i = 0; i < 6; i++) g.add(at(k.mesh(masso(i + 9, 0.16, 0.12, 0.15), S[i % 3]), Math.cos(i * 1.05 + 0.3) * 1.28, 0.08, Math.sin(i * 1.05 + 0.3) * 1.28));
  const muschio = k.mesh(masso(3, 0.34, 0.07, 0.24), '#5a7a3a');
  g.add(at(muschio, -0.55, 2.13, 0.02, 0, 0, 0.6));
  // la campana di vetro che canta: tre gocce appese, che girano piano
  const perno = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(tornito([[0, -0.2], [0.075, -0.07], [0.05, 0.06], [0, 0.16]], 6), new THREE.MeshBasicMaterial({ color: '#ffd68a', transparent: true, opacity: 0.95, toneMapped: false }));
    perno.add(at(m, Math.cos(i * 2.09) * 0.2, i * 0.16 - 0.1, Math.sin(i * 2.09) * 0.2));
    luci.push(m);
  }
  at(perno, 0, 1.3, 0);
  g.add(perno);
  gira.push(perno);
  const al = glowSprite(glowTex(), '#ffb347', 1.7, 0.5);
  at(al, 0, 1.35, 0);
  g.add(al);
  void glowMat;
  return g;
}

/** Braciere di ferro su tre piedi: la fiamma la mette chi lo accende. */
export function braciere() {
  const k = new Kit(), g = new THREE.Group();
  g.add(k.mesh(tornito([[0, 0.62], [0.16, 0.64], [0.3, 0.76], [0.35, 0.92], [0.39, 0.95], [0.37, 0.98], [0.3, 0.93], [0.2, 0.82], [0, 0.8]], 16), '#3a332e'));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * 6.283, s = Math.sin(a), c = Math.cos(a);
    g.add(k.loft([{ p: [s * 0.36, 0, c * 0.36], w: 0.035, d: 0.035 }, { p: [s * 0.2, 0.34, c * 0.2], w: 0.026, d: 0.026 }, { p: [s * 0.27, 0.8, c * 0.27], w: 0.034, d: 0.034 }], '#2e2824', undefined, { seg: 7 }));
  }
  for (let i = 0; i < 6; i++) g.add(at(k.mesh(masso(i + 31, 0.1, 0.07, 0.09), i % 2 ? '#2a201a' : '#4a2a1c'), Math.sin(i * 1.05) * 0.16, 0.88, Math.cos(i * 1.05) * 0.16));
  return g;
}
/** La catasta in piazza: travi o pietre, da cui ne prendi una alla volta. */
export function catasta(t: 'legna' | 'pietre') {
  const g = new THREE.Group();
  for (const [x, y, z, r] of t === 'legna' ? [[-0.55, 0, 0, 0.03], [0.05, 0, 0.05, -0.04], [0.62, 0, 0, 0.02], [-0.24, 0.36, 0, 0], [0.34, 0.36, 0.04, 0.05]] : [[-0.5, 0, 0, 0.4], [0.35, 0, 0.1, 2], [-0.05, 0, 0.55, 1.1], [-0.08, 0.3, 0.12, 2.7]]) g.add(at(carico(t), x, y, z, 0, r, 0));
  return g;
}
/** La statua di Ines: una donna enorme in ginocchio, le mani a coppa, il viso consumato. */
export function statua() {
  const g = new THREE.Group(), k = new Kit(), P = '#8d8f92', Q = '#7c7e82', M = '#5f7046';
  g.add(at(k.mesh(tornito([[0, 0], [1.25, 0], [1.2, 0.16], [1.08, 0.2], [1.04, 0.42], [0, 0.42]], 10), '#6a665d'), 0, 0, 0));
  // la veste che si allarga sulle ginocchia, il busto, le spalle
  g.add(k.loft([{ p: [0, 0.4, 0.12], w: 0.86, d: 0.92, n: 3 }, { p: [0, 0.72, 0.1], w: 0.78, d: 0.84, n: 3 }, { p: [0, 1.05, -0.08], w: 0.52, d: 0.46 }, { p: [0, 1.5, -0.1], w: 0.43, d: 0.32 }, { p: [0, 1.95, -0.06], w: 0.56, d: 0.33 }, { p: [0, 2.14, -0.04], w: 0.42, d: 0.26 }, { p: [0, 2.28, -0.01], w: 0.16, d: 0.15 }], P, undefined, { seg: 14 }));
  // la testa china, liscia; il velo le scende sulla schiena
  g.add(k.loft([{ p: [0, 2.24, 0.02], w: 0.13, d: 0.13 }, { p: [0, 2.4, 0.09], w: 0.2, d: 0.22 }, { p: [0, 2.62, 0.12], w: 0.24, d: 0.255 }, { p: [0, 2.82, 0.07], w: 0.18, d: 0.2 }, { p: [0, 2.9, 0.04], w: 0.05, d: 0.06 }], '#a2a4a6', undefined, { seg: 14 }));
  g.add(k.loft([{ p: [0, 2.94, 0], w: 0.12, d: 0.13 }, { p: [0, 2.74, -0.05], w: 0.29, d: 0.25 }, { p: [0, 2.4, -0.13], w: 0.32, d: 0.2 }, { p: [0, 1.9, -0.26], w: 0.46, d: 0.16 }, { p: [0, 1.2, -0.38], w: 0.5, d: 0.13 }, { p: [0, 0.6, -0.55], w: 0.62, d: 0.14 }], Q, undefined, { seg: 13 }));
  for (const s of [-1, 1]) {
    g.add(k.loft([{ p: [s * 0.5, 1.98, -0.04], w: 0.17 }, { p: [s * 0.62, 1.6, 0.08], w: 0.15 }, { p: [s * 0.54, 1.3, 0.3], w: 0.135 }, { p: [s * 0.3, 1.24, 0.66], w: 0.105 }, { p: [s * 0.15, 1.27, 0.84], w: 0.085 }], P, undefined, { seg: 10 }));
    // una mano a coppa: palmo e quattro dita che salgono
    g.add(k.loft([{ p: [s * 0.15, 1.27, 0.82], w: 0.085, d: 0.05 }, { p: [s * 0.1, 1.25, 0.98], w: 0.12, d: 0.045 }, { p: [s * 0.08, 1.29, 1.1], w: 0.1, d: 0.035 }], P, undefined, { seg: 9 }));
    for (let i = 0; i < 4; i++) g.add(k.loft([{ p: [s * (0.02 + i * 0.05), 1.28, 1.07], w: 0.026 }, { p: [s * (0.02 + i * 0.053), 1.34, 1.16 - i * 0.015], w: 0.025 }, { p: [s * (0.02 + i * 0.05), 1.42, 1.17 - i * 0.02], w: 0.014 }], P, undefined, { seg: 7 }));
  }
  for (const [i, x, y, z, w] of [[1, -0.6, 0.5, 0.7, 0.36], [2, 0.7, 0.44, 0.5, 0.28], [3, 0.2, 2.1, -0.32, 0.22]] as const) g.add(at(k.mesh(masso(i + 50, w, 0.07, w * 0.7), M), x, y, z));
  return g;
}
/** Il letto fatto con le travi di una stalla, e dieci coperte cucite insieme. */
export function lettone() {
  const g = new THREE.Group(), k = new Kit(), L = ['#6b4a2c', '#7c5733', '#5b3e24'], C = ['#8a5a4a', '#5a6f86', '#a08a58', '#6d7f5a', '#7a5a78', '#a87a4a', '#52687a', '#8f6a5a', '#6f7a4e', '#94806a'];
  for (const s of [-1, 1]) {
    g.add(at(k.mesh(blocco(0.26, 0.34, 6.2, 0.04), L[0]), s * 1.35, 0.42, 0));
    for (const z of [-3, 3]) g.add(at(k.mesh(blocco(0.34, z < 0 ? 1.7 : 1.05, 0.34, 0.05), L[2]), s * 1.35, z < 0 ? 0.85 : 0.52, z));
  }
  for (let i = 0; i < 4; i++) g.add(at(k.mesh(blocco(2.6, 0.24, 0.14, 0.03), L[i % 3]), 0, 0.62 + i * 0.27, -3, 0, 0, (i % 2 ? 1 : -1) * 0.012));
  for (let i = 0; i < 2; i++) g.add(at(k.mesh(blocco(2.6, 0.24, 0.14, 0.03), L[i]), 0, 0.5 + i * 0.27, 3));
  g.add(k.loft([{ p: [0, 0.52, -2.85], w: 1.2, d: 0.13, n: 5 }, { p: [0, 0.6, 0], w: 1.24, d: 0.17, n: 5 }, { p: [0, 0.52, 2.85], w: 1.2, d: 0.13, n: 5 }], '#cbbf9f', undefined, { seg: 14 }));
  // le coperte: dieci pezze diverse, un po' storte
  for (let i = 0; i < 10; i++) g.add(at(k.mesh(blocco(1.27, 0.1, 0.9, 0.04), C[i]), (i % 2 ? 0.63 : -0.63), 0.75 + (i % 3) * 0.012, -1 + Math.floor(i / 2) * 0.88, 0, ((i * 7) % 5 - 2) * 0.012, 0));
  g.add(at(k.loft([{ p: [-0.8, 0, 0], w: 0.12, d: 0.1 }, { p: [-0.4, 0.03, 0], w: 0.34, d: 0.17 }, { p: [0.4, 0.03, 0], w: 0.34, d: 0.17 }, { p: [0.8, 0, 0], w: 0.12, d: 0.1 }], '#ddd3bb', undefined, { seg: 12 }), 0, 0.82, -2.25));
  return g;
}
/** Un muro di nomi raschiati: in fondo se ne legge uno. Oppure la lavagna di Fontescura. */
export function scritta(tipo: 'muro' | 'lavagna') {
  const g = new THREE.Group(), k = new Kit(), muro = tipo === 'muro', c = document.createElement('canvas');
  c.width = 512;
  c.height = muro ? 300 : 280;
  const x = c.getContext('2d')!;
  x.fillStyle = muro ? '#8b867b' : '#25332c';
  x.fillRect(0, 0, 512, c.height);
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  if (muro) {
    for (let i = 0; i < 900; i++) (x.fillStyle = r() > 0.5 ? '#968f8233' : '#6f6a6033'), x.fillRect(r() * 512, r() * 300, 4 + r() * 16, 2 + r() * 5);
    for (let q = 0; q < 6; q++) for (let n = 0; n < 11; n++) {
      const X = 26 + q * 80, Y = 28 + n * 21;
      x.strokeStyle = '#5b554b';
      x.lineWidth = 2;
      x.beginPath();
      for (let j = 0; j < 9; j++) x.lineTo(X + j * 6, Y + (r() - 0.5) * 9);
      x.stroke();
      x.strokeStyle = '#a8a193';
      for (let j = 0; j < 5; j++) x.beginPath(), x.moveTo(X - 6 + r() * 18, Y - 7 + r() * 12), x.lineTo(X + 34 + r() * 26, Y - 7 + r() * 12), x.stroke();
    }
    x.fillStyle = '#17130f';
    x.font = 'bold 38px Georgia, serif';
    x.textAlign = 'center';
    x.fillText('INES', 256, 288);
  } else {
    x.fillStyle = '#ffffff10';
    for (let i = 0; i < 60; i++) x.fillRect(r() * 512, r() * 280, 50 + r() * 90, 5);
    x.fillStyle = '#e8ece4';
    x.font = 'italic 34px Georgia, serif';
    x.textAlign = 'center';
    ['Non sei il primo.', 'Chiedi a chi manca.'].forEach((t, i) => x.fillText(t, 256, 120 + i * 58));
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const W = muro ? 3 : 2, H = muro ? 1.75 : 1.1, Y = muro ? 1.1 : 1.35, m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }));
  if (muro) {
    for (let i = 0; i < 4; i++) g.add(at(k.mesh(masso(i + 70, 0.5, 0.28, 0.36), '#746f66'), -1.5 + i, 0.12, 0.05));
    g.add(at(k.mesh(blocco(3.3, 2.05, 0.36, 0.06), '#7d786e'), 0, 1.05, 0), at(m, 0, Y, 0.195));
    for (let i = 0; i < 5; i++) g.add(at(k.mesh(masso(i + 80, 0.42, 0.2, 0.3), i % 2 ? '#8a857a' : '#6b665d'), -1.35 + i * 0.68, 2.1, 0, 0, i));
  } else {
    g.add(at(k.mesh(blocco(2.2, 1.3, 0.09, 0.03), '#6b4a2c'), 0, Y, 0), at(m, 0, Y, 0.052));
    for (const q of [-1, 1]) g.add(k.loft([{ p: [q * 1.05, 0, 0.3], w: 0.045 }, { p: [q * 0.95, 2.1, -0.05], w: 0.035 }], '#5b3e24', undefined, { seg: 6 }), k.loft([{ p: [q * 0.95, 0, -0.6], w: 0.04 }, { p: [q * 0.95, 1.8, -0.06], w: 0.03 }], '#5b3e24', undefined, { seg: 6 }));
    g.add(at(k.mesh(blocco(2, 0.05, 0.14, 0.015), '#7c5733'), 0, 0.74, 0.08));
  }
  return g;
}
