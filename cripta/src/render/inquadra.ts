// L'inquadratura dei boss: chi combatte e il boss, testa compresa, stanno sempre fra la barra in alto
// e i ritratti in basso. La camera si allarga e si sposta solo quanto serve. Conti puri, niente scena.
import * as THREE from 'three';

/** La camera guarda in giù di 55 gradi verso un punto a mezza unità da terra. */
const E = (55 * Math.PI) / 180, S = Math.sin(E), C = Math.cos(E);
/** quanto si può allargare al massimo, e quanto almeno per i boss grandi */
export const LARGO_MAX = 1.55;
const LARGO_MIN = 1.2;

/**
 * Quanto è alto un modello visto dalla camera quando guarda l'eroe che gli sta sotto: ali, corna e code
 * dietro le spalle salgono sullo schermo come se fossero più in alto. Si misura una volta per modello.
 */
export function altezzaVista(root: THREE.Object3D): number {
  root.updateWorldMatrix(true, true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), m = new THREE.Matrix4(), p = new THREE.Vector3();
  let alto = 0;
  root.traverseVisible((o) => {
    const g = (o as THREE.Mesh).isMesh ? (o as THREE.Mesh).geometry.getAttribute('position') : null;
    if (!g) return;
    // i mostri sono una mesh sola: ogni vertice segue la sua parte del corpo
    const ossa = (o as THREE.SkinnedMesh).skeleton?.bones, di = (o as THREE.Mesh).geometry.getAttribute('skinIndex');
    m.multiplyMatrices(inv, o.matrixWorld);
    let chi = -1;
    for (let i = 0; i < g.count; i += 3) {
      if (ossa && di.getX(i) !== chi) m.multiplyMatrices(inv, ossa[(chi = di.getX(i))].matrixWorld);
      p.fromBufferAttribute(g as THREE.BufferAttribute, i).applyMatrix4(m);
      alto = Math.max(alto, p.y - p.z * (S / C));
    }
  });
  return alto;
}

/** Posizione sullo schermo (-1…1) di un punto, dato a partire da dove guarda la camera. */
export function proietta(x: number, y: number, z: number, D: number, t: number, aspect: number): [number, number] {
  const h = y - 0.5, prof = D - h * S - z * C;
  return [x / (t * aspect * prof), (h * C - z * S) / (t * prof)];
}

export interface Quadro {
  /** quante volte più lontana */
  k: number;
  /** spostamento dall'eroe verso cui guardare */
  x: number;
  z: number;
}

/** Di quanto si esce dai margini: 0 = si vede tutto. */
export function fuori(q: Quadro, dx: number, dz: number, alto: number, largo: number, D: number, t: number, aspect: number): number {
  const d = D * q.k;
  const P = (x: number, y: number, z: number) => proietta(x - q.x, y, z - q.z, d, t, aspect);
  const oltre = (v: number, a: number, b: number) => Math.max(0, a - v, v - b);
  const [hx, hy] = P(0, 0, 0), [, hs] = P(0, 1.7, 0);
  const [bx, bs] = P(dx, alto, dz), [, bb] = P(dx, 0, dz + largo * 0.4);
  const bw = largo / (t * aspect * d);
  return oltre(hx, -0.6, 0.34) + oltre(hy, -0.5, 1) + oltre(hs, -1, 0.72) + oltre(bs, -1, 0.72) + oltre(bb, -0.86, 1) + oltre(bx - bw, -0.92, 1) + oltre(bx + bw, -1, 0.92);
}

/** Il quadro più stretto (e meno spostato) in cui si vedono tutti e due. `dx`, `dz`: dal'eroe al boss. */
export function inquadra(dx: number, dz: number, alto: number, largo: number, D: number, t: number, aspect: number): Quadro {
  let best: Quadro = { k: 1, x: 0, z: 0 }, voto = Infinity;
  for (let k = alto > 2 ? LARGO_MIN : 1; k <= LARGO_MAX + 0.001; k += 0.06)
    for (let i = -10; i <= 10; i++)
      for (let j = -4; j <= 4; j++) {
        const q = { k, x: (dx * j) / 8, z: i * 0.6 };
        const f = fuori(q, dx, dz, alto, largo, D, t, aspect);
        const v = f * 100 + (k - 1) * 6 + Math.abs(q.z) * 0.12 + Math.abs(q.x) * 0.12;
        if (v < voto) (voto = v), (best = q);
      }
  return best;
}
