// Barre della vita e macchie d'ombra sotto i piedi: tutte insieme in due disegni, invece di sei per mostro.
// I fogli si riscrivono a ogni fotogramma già al loro posto nel mondo; colori, misure e ordine sono quelli
// di quando ogni barra era fatta di cinque mesh.
import * as THREE from 'three';

const MAX = 96;
const COL = Object.fromEntries((['#6b5537', '#0a0506', '#d0202e', '#ffc14a', '#ffffff', '#ff6b4a'] as const).map((c) => [c, new THREE.Color(c)])) as Record<string, THREE.Color>;

export interface Vita {
  visible: boolean;
  x: number;
  y: number;
  z: number;
  /** quanta vita resta, 0-1 */
  k: number;
  /** equilibrio 0-1; meno di zero = non si vede */
  e: number;
  /** colore dell'equilibrio */
  ce: string;
}
export const nuovaVita = (): Vita => ({ visible: false, x: 0, y: 0, z: 0, k: 1, e: -1, ce: '#ffc14a' });

export interface Macchia {
  visible: boolean;
  x: number;
  y: number;
  z: number;
  s: number;
}

function foglio(vertici: number, colori: boolean) {
  const g = new THREE.BufferGeometry();
  for (const n of colori ? ['position', 'color'] : ['position']) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(vertici * 3), 3).setUsage(THREE.DynamicDrawUsage));
  return g;
}
/** alla scheda grafica va solo la parte scritta */
function spedisci(a: THREE.BufferAttribute, fino: number) {
  a.clearUpdateRanges();
  a.addUpdateRange(0, fino);
  a.needsUpdate = true;
}

export class Barre {
  private barre: THREE.Mesh;
  private ombre: THREE.Mesh;
  private vite: Vita[] = [];
  private macchie: Macchia[] = [];
  private dx = new THREE.Vector3();
  private dy = new THREE.Vector3();
  private dz = new THREE.Vector3();
  private v = 0;

  constructor(scena: THREE.Object3D, cerchio: THREE.CircleGeometry, nero: THREE.Material) {
    const g = foglio(MAX * 5 * 4, true);
    const ix: number[] = [];
    for (let i = 0; i < MAX * 5; i++) ix.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 2, i * 4 + 3, i * 4 + 1);
    g.setIndex(ix);
    // piene, ma nella fila delle velate per usare uno shader già pronto: per prime, come quando erano fra le piene
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    this.barre = new THREE.Mesh(g, m);
    this.barre.renderOrder = -1000;
    const P = cerchio.attributes.position, n = P.count, I = cerchio.index!;
    const o = foglio(MAX * n, false), io: number[] = [];
    for (let i = 0; i < MAX; i++) for (let q = 0; q < I.count; q++) io.push(i * n + I.getX(q));
    o.setIndex(io);
    this.ombre = new THREE.Mesh(o, nero);
    this.ombre.renderOrder = 1;
    this.cerchio = Float32Array.from({ length: n * 2 }, (_, i) => (i % 2 ? -P.getY(i >> 1) : P.getX(i >> 1)));
    this.perOmbra = I.count;
    for (const q of [this.barre, this.ombre]) {
      q.frustumCulled = false;
      q.visible = false;
      scena.add(q);
    }
  }
  private cerchio: Float32Array;
  private perOmbra: number;

  /** da chiamare per ogni unità in scena, poi `scrivi` una volta */
  metti(vita: Vita | undefined, macchia: Macchia | undefined) {
    if (vita?.visible && this.vite.length < MAX) this.vite.push(vita);
    if (macchia?.visible && this.macchie.length < MAX) this.macchie.push(macchia);
  }

  private quad(b: Vita, cx: number, cy: number, w: number, h: number, c: THREE.Color) {
    const P = (this.barre.geometry.attributes.position as THREE.BufferAttribute).array, C = (this.barre.geometry.attributes.color as THREE.BufferAttribute).array;
    const { dx, dy } = this;
    for (let i = 0; i < 4; i++) {
      const x = cx + (i & 1 ? w : -w) / 2, y = cy + (i & 2 ? -h : h) / 2, o = this.v * 3;
      P[o] = b.x + dx.x * x + dy.x * y;
      P[o + 1] = b.y + dx.y * x + dy.y * y;
      P[o + 2] = b.z + dx.z * x + dy.z * y;
      C[o] = c.r;
      C[o + 1] = c.g;
      C[o + 2] = c.b;
      this.v++;
    }
  }

  scrivi(camera: THREE.Camera) {
    const { vite, macchie } = this;
    this.barre.visible = vite.length > 0;
    if (vite.length) {
      camera.matrix.compose(camera.position, camera.quaternion, camera.scale).extractBasis(this.dx, this.dy, this.dz);
      this.v = 0;
      // prima tutte le cornici, poi i fondi, poi i pieni: due barre vicine si coprono come prima
      for (const b of vite) this.quad(b, 0, 0, 0.78, 0.15, COL['#6b5537']);
      for (const b of vite) {
        this.quad(b, 0, 0, 0.72, 0.09, COL['#0a0506']);
        if (b.e >= 0) this.quad(b, 0, -0.11, 0.62, 0.05, COL['#0a0506']);
      }
      for (const b of vite) {
        const k = Math.max(0.001, b.k), e = Math.max(0.001, b.e);
        this.quad(b, -0.33 * (1 - b.k), 0, 0.66 * k, 0.06, COL['#d0202e']);
        if (b.e >= 0) this.quad(b, -0.29 * (1 - b.e), -0.11, 0.58 * e, 0.03, COL[b.ce]);
      }
      const g = this.barre.geometry;
      g.setDrawRange(0, (this.v / 4) * 6);
      spedisci(g.attributes.position as THREE.BufferAttribute, this.v * 3);
      spedisci(g.attributes.color as THREE.BufferAttribute, this.v * 3);
    }
    this.ombre.visible = macchie.length > 0;
    if (macchie.length) {
      const g = this.ombre.geometry, A = g.attributes.position as THREE.BufferAttribute, P = A.array, c = this.cerchio;
      let o = 0;
      for (const m of macchie)
        for (let i = 0; i < c.length; i += 2) {
          P[o++] = m.x + c[i] * m.s;
          P[o++] = m.y;
          P[o++] = m.z + c[i + 1] * m.s;
        }
      g.setDrawRange(0, macchie.length * this.perOmbra);
      spedisci(A, o);
    }
    vite.length = macchie.length = 0;
  }

  nascondi() {
    this.barre.visible = this.ombre.visible = false;
  }
}
