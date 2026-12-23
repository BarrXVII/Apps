// Il granchio corazzato delle isole: carapace largo a spigoli con le bozze, occhi sui peduncoli,
// una chela enorme e una piccola, otto zampe piegate. La sagoma si legge dall'alto: largo e basso.
import * as THREE from 'three';
import type { EnemyDef } from '../game/enemies';
import { masso, ramo, tornito } from './forme';
import type { Rig } from './models';

type P3 = [number, number, number];

export function buildGranchio(def: EnemyDef): Rig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const mats: THREE.MeshStandardMaterial[] = [];
  const cache = new Map<string, THREE.MeshStandardMaterial>();
  const col = (c: string, k = 1) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
  const mat = (c: string, em = 0) => {
    const key = c + em;
    let m = cache.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.62, flatShading: true, emissive: em ? c : '#000000', emissiveIntensity: em || 1 });
      m.userData.baseEmissive = m.emissive.clone();
      m.userData.baseEI = m.emissiveIntensity;
      cache.set(key, m);
      mats.push(m);
    }
    return m;
  };
  const put = (p: THREE.Object3D, g: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0, em = 0) => {
    for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal') g.deleteAttribute(a);
    const m = new THREE.Mesh(g, mat(c, em));
    m.position.set(x, y, z);
    m.castShadow = true;
    p.add(m);
    return m;
  };
  const c = def.color, chiaro = col(c, 1.45), scuro = col(c, 0.5), pancia = def.accent;
  // carapace: largo davanti, stretto dietro, bordo a dentelli
  const guscio = tornito([[0, -0.16], [0.36, -0.12], [0.5, -0.02], [0.47, 0.07], [0.34, 0.17], [0.16, 0.225], [0, 0.235]], 11, 1.18, 0.86);
  put(body, guscio, c, 0, 0.42, 0);
  put(body, tornito([[0, -0.03], [0.44, 0], [0.4, 0.06], [0, 0.06]], 11, 1.14, 0.84), pancia, 0, 0.27, 0);
  for (let i = 0; i < 9; i++) {
    const a = -1.25 + (i / 8) * 2.5;
    const x = Math.sin(a) * 0.57, z = Math.cos(a) * 0.4;
    put(body, ramo([[x * 0.88, 0.43, z * 0.88], [x * 1.13, 0.46, z * 1.13]], [0.062, 0.006], 4), chiaro);
  }
  // bozze e placche sul dorso, un ciuffo d'alghe e due balani
  for (const [x, z, r] of [[0, 0.12, 0.13], [-0.24, 0.05, 0.1], [0.24, 0.05, 0.1], [-0.13, -0.17, 0.09], [0.13, -0.17, 0.09], [0, -0.04, 0.08]] as const) put(body, masso(Math.round(x * 50 + z * 90) + 60, r, 0.05, r * 0.85, 13), chiaro, x, 0.63 - Math.abs(x) * 0.28 - Math.abs(z) * 0.2, z);
  put(body, masso(12, 0.12, 0.05, 0.1, 12), '#5a7a4a', -0.2, 0.63, -0.16);
  for (const [x, z] of [[0.27, -0.13], [0.33, -0.05]]) put(body, tornito([[0.055, 0], [0.032, 0.06], [0, 0.045]], 6), '#d8d2c4', x, 0.54, z);
  // testa: bocca, occhi sui peduncoli che dondolano
  const head = new THREE.Group();
  head.position.set(0, 0.42, 0.36);
  body.add(head);
  put(head, masso(5, 0.19, 0.08, 0.09, 14), scuro, 0, -0.05, 0.05);
  for (const s of [-1, 1]) {
    put(head, ramo([[s * 0.11, 0.02, 0.02], [s * 0.14, 0.15, 0.06], [s * 0.15, 0.24, 0.08]], [0.032, 0.026, 0.03], 5), chiaro);
    put(head, masso(9, 0.06, 0.068, 0.06, 14), '#1a1210', s * 0.15, 0.27, 0.09);
    put(head, masso(9, 0.02, 0.024, 0.014, 8), '#ffd86a', s * 0.15, 0.285, 0.145, 1.4);
    put(head, ramo([[s * 0.05, 0.02, 0.08], [s * 0.09, 0.08, 0.22]], [0.012, 0.004], 3), scuro);
  }
  const jaw = new THREE.Group();
  jaw.position.set(0, -0.06, 0.12);
  for (const s of [-1, 1]) put(jaw, ramo([[s * 0.07, 0, 0], [s * 0.05, -0.04, 0.05], [s * 0.015, -0.05, 0.03]], [0.03, 0.024, 0.008], 4), pancia);
  head.add(jaw);
  // chele: omero, avambraccio, pinza con il dito mobile; la destra è enorme
  const chela = (s: number, k: number) => {
    const g = new THREE.Group();
    g.position.set(s * 0.42, 0.42, 0.26);
    put(g, ramo([[0, 0, 0], [s * 0.16, 0.05, 0.1], [s * 0.17, 0.06, 0.24]], [0.06, 0.07 * k, 0.06 * k], 6), c);
    const f = new THREE.Group();
    f.position.set(s * 0.17, 0.06, 0.26);
    f.rotation.y = -s * 0.5;
    f.scale.setScalar(k);
    put(f, masso(31, 0.13, 0.12, 0.16, 20), c, 0, 0.01, 0.11);
    put(f, ramo([[-s * 0.05, 0.05, 0.18], [-s * 0.09, 0.07, 0.31], [-s * 0.03, 0.05, 0.43]], [0.065, 0.05, 0.008], 5), chiaro);
    put(f, ramo([[s * 0.06, -0.02, 0.18], [s * 0.11, -0.03, 0.29], [s * 0.05, -0.01, 0.4]], [0.05, 0.04, 0.008], 5), scuro);
    for (let i = 0; i < 3; i++) put(f, masso(i + 3, 0.018, 0.018, 0.018, 7), '#f4e8d0', -s * 0.055, 0.03, 0.26 + i * 0.045);
    for (let i = 0; i < 3; i++) put(f, ramo([[0, 0.1, 0.03 + i * 0.07], [0, 0.17, 0.02 + i * 0.07]], [0.028, 0.004], 4), chiaro);
    g.add(f);
    body.add(g);
    return g;
  };
  const armL = chela(-1, 0.86);
  const armR = chela(1, 1.5);
  // zampe: coscia che sale, tibia che scende a punta
  const extraLegs: THREE.Object3D[] = [];
  for (let i = 0; i < 8; i++) {
    const s = i < 4 ? -1 : 1, j = i % 4;
    const g = new THREE.Group();
    g.position.set(s * 0.4, 0.36, 0.16 - j * 0.15);
    g.rotation.y = s * (j - 1.1) * 0.34;
    const L = 1 - Math.abs(j - 1) * 0.08;
    const gin: P3 = [s * 0.3 * L, 0.15, 0];
    put(g, ramo([[0, 0, 0], [s * 0.14, 0.11, 0], gin], [0.05, 0.052, 0.036], 5), c);
    put(g, ramo([gin, [s * 0.45 * L, -0.07, 0], [s * 0.52 * L, -0.355, 0]], [0.036, 0.034, 0.005], 5), scuro);
    body.add(g);
    extraLegs.push(g);
  }
  return { root, body, head, jaw, armL, armR, extraLegs, mats, height: 0.75, hover: 0, kind: 'ragno', style: 'artiglio', mass: 1.4 };
}
