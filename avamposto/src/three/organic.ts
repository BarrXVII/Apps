import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * Forme organiche per i personaggi: arti torniti con muscoli, teste scolpite,
 * borse morbide e scarponi. Niente scatole: tutto parte da profili curvi e sfere deformate.
 */
const V = (x: number, y: number) => new THREE.Vector2(x, y);
const gauss = (x: number, c: number, w: number) => Math.exp(-(((x - c) / w) ** 2));

/** interpolazione morbida (Catmull-Rom) di una lista di raggi, t da 0 (primo) a 1 (ultimo) */
function smoothAt(rs: number[], t: number) {
  const n = rs.length - 1, f = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(f), u = f - i;
  const p0 = rs[Math.max(0, i - 1)], p1 = rs[i], p2 = rs[Math.min(n, i + 1)], p3 = rs[Math.min(n, i + 2)];
  return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
}

/** normali lisce anche sulla cucitura: per le parti senza texture */
export function smooth(g: THREE.BufferGeometry) {
  g.deleteAttribute('uv');
  const m = mergeVertices(g, 1e-4);
  m.computeVertexNormals();
  return m;
}

/** sposta i vertici con una funzione (x, y, z) -> [x, y, z] */
export function deform(g: THREE.BufferGeometry, fn: (x: number, y: number, z: number) => [number, number, number]) {
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const [x, y, z] = fn(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, x, y, z); }
  p.needsUpdate = true;
  return g;
}

/**
 * Arto tornito che pende da y=0 a y=-len: raggi dall'alto in basso, estremità arrotondate,
 * sezione ellittica (sx, sz). `front` e `back` gonfiano davanti/dietro (bicipite, polpaccio).
 */
export function limb(len: number, radii: number[], o: { sx?: number; sz?: number; front?: [number, number, number]; back?: [number, number, number]; folds?: number; seed?: number; segs?: number } = {}) {
  const pts: THREE.Vector2[] = [];
  const rt = radii[0], rb = radii[radii.length - 1];
  for (let i = 0; i <= 3; i++) { const a = (i / 3) * Math.PI / 2; pts.push(V(Math.sin(a) * rb, -len - Math.cos(a) * rb * 0.7)); }
  const N = 12;
  for (let i = 1; i < N; i++) { const t = i / N; pts.push(V(smoothAt(radii, 1 - t), -len + t * len)); }
  for (let i = 0; i <= 3; i++) { const a = (i / 3) * Math.PI / 2; pts.push(V(Math.cos(a) * rt, Math.sin(a) * rt * 0.7)); }
  let g: THREE.BufferGeometry = new THREE.LatheGeometry(pts, o.segs ?? 10, Math.PI);
  const sx = o.sx ?? 1, sz = o.sz ?? 1, seed = o.seed ?? 0, folds = o.folds ?? 0;
  deform(g, (x, y, z) => {
    const t = -y / len; // 0 in alto, 1 in basso
    let k = 1;
    if (folds) k += folds * Math.sin(t * 23 + seed + Math.atan2(x, z) * 2) * Math.sin(t * 9 + seed * 2); // pieghe della stoffa
    let zz = z * sz * k, xx = x * sx * k;
    if (o.front && z > 0) zz += o.front[0] * gauss(t, o.front[1], o.front[2]) * (z / (rt + 1e-6));
    if (o.back && z < 0) zz += o.back[0] * gauss(t, o.back[1], o.back[2]) * (z / (rt + 1e-6));
    return [xx, y, zz];
  });
  g = smooth(g);
  return g;
}

/** superellissoide: e < 1 lo rende una borsa/cuscino morbido, e = 1 è un ellissoide */
export function pillow(w: number, h: number, d: number, e = 0.55, ws = 12, hs = 8) {
  const g = new THREE.SphereGeometry(1, ws, hs);
  const sp = (c: number) => Math.sign(c) * Math.pow(Math.abs(c), e);
  deform(g, (x, y, z) => [sp(x) * w / 2, sp(y) * h / 2, sp(z) * d / 2]);
  return smooth(g);
}

/** testa scolpita: cranio, mascella più stretta, mento, arcata sopraccigliare, viso piatto davanti */
export function headGeo(R: number, zombie: boolean) {
  const g = new THREE.SphereGeometry(R, 22, 16, -Math.PI / 2); // cucitura dietro, viso al centro della texture
  deform(g, (x, y, z) => {
    const ny = y / R, nz = z / R;
    let X = x, Y = y, Z = z;
    if (ny < 0) {            // mascella e mento
      const j = -ny;
      X *= 1 - 0.26 * j * j;
      Z *= 1 - 0.1 * j;
      if (nz > 0) Z += R * 0.07 * j * nz;
      Y *= 1 + 0.12 * j;
    }
    if (nz < 0 && ny > -0.2) Z *= 1.08;                          // nuca piena
    if (nz > 0.55) Z = R * 0.55 + (Z - R * 0.55) * 0.55;         // viso più piatto
    if (nz > 0) Z += R * 0.06 * gauss(ny, 0.12, 0.08) * nz;      // arcata sopraccigliare
    if (Math.abs(x / R) > 0.5 && nz > 0) Z += R * (zombie ? -0.05 : 0.025) * gauss(ny, -0.12, 0.12); // zigomi (incavati negli zombie)
    X *= 0.96;
    return [X, Y, Z];
  });
  g.computeVertexNormals();
  return g;
}

/**
 * Busto tornito con sezione ellittica: fianchi, vita, petto, spalle, collo.
 * La texture gira intorno con il davanti al centro (u = 0.5).
 */
export function torsoGeo(w: number, h: number, depth: number, zombie: boolean) {
  const r = w / 2;
  const prof: [number, number][] = [
    [0, -0.02], [r * 0.7, -0.01], [r * 0.86, 0.04], [r * 0.84, 0.16], [r * 0.78, 0.3], // fianchi e vita
    [r * 0.88, 0.45], [r * 0.98, 0.6], [r * 1.0, 0.72], [r * 0.9, 0.84],               // petto
    [r * 0.62, 0.94], [r * 0.3, 0.99], [0, 1.0],                                         // spalle e base del collo
  ];
  const g = new THREE.LatheGeometry(prof.map(([a, b]) => V(a, b * h)), 18, Math.PI);
  deform(g, (x, y, z) => {
    const t = y / h, nz = z / r;
    let Z = z * depth / w, X = x;
    if (nz > 0) Z += r * 0.08 * gauss(t, 0.66, 0.12) * gauss(x / r, 0.38, 0.35); // pettorali
    if (nz > 0) Z += r * 0.05 * gauss(t, 0.18, 0.1);                            // pancia
    if (nz < 0) Z += -r * 0.06 * gauss(t, 0.74, 0.15) * gauss(x / r, 0.45, 0.4); // scapole
    X *= 1 + 0.1 * gauss(t, 0.86, 0.08);                                       // trapezi verso le spalle
    if (zombie) Z += -r * 0.18 * t * t;                                         // schiena curva
    return [X, y, Z];
  });
  g.computeVertexNormals();
  return g;
}

/** casco con cupola e tesa svasata */
export function helmetGeo(R: number) {
  const prof: [number, number][] = [
    [R * 0.9, 0.02], [R * 1.1, -0.04], [R * 1.17, -0.03], [R * 1.12, 0.03],
    [R * 1.06, 0.14], [R * 0.98, 0.28], [R * 0.82, 0.4], [R * 0.55, 0.5], [R * 0.25, 0.54], [0, 0.55],
  ];
  const g = new THREE.LatheGeometry(prof.map(([a, b]) => V(a, b * R * 1.4)), 16, Math.PI);
  g.scale(1, 1, 1.08);
  g.computeVertexNormals();
  return g;
}

/** scarpone: punta arrotondata, suola piatta, tallone */
export function bootGeo(w: number, h: number, l: number) {
  const g = new THREE.SphereGeometry(1, 12, 8);
  deform(g, (x, y, z) => {
    const sp = (c: number, e: number) => Math.sign(c) * Math.pow(Math.abs(c), e);
    let X = sp(x, 0.7) * w / 2, Y = sp(y, 0.6) * h / 2, Z = sp(z, 0.75) * l / 2;
    if (Y < -h * 0.3) Y = -h * 0.3 - (Y + h * 0.3) * 0.15;     // suola piatta
    if (z > 0) Y -= h * 0.18 * z * z;                           // punta più bassa
    if (z > 0) X *= 1 - 0.12 * z;
    return [X, Y, Z];
  });
  return smooth(g);
}

/** mano a muffola con pollice */
export function handGeo(rad: number) {
  const palm = pillow(rad * 1.5, rad * 2.1, rad * 1.1, 0.8);
  deform(palm, (x, y, z) => [x, y, z + (y < 0 ? -y * 0.25 : 0)]); // dita che si chiudono
  return palm;
}
