// Alberi, sassi, fiori e tutto ciò che si ripete nel mondo aperto (decine di migliaia di istanze).
// Ogni tipo è UNA mesh a istanze: mentre la camera si sposta ci si copiano dentro solo le istanze
// dei riquadri in vista, più quelle fuori campo che servono all'ombra del sole. Così un tipo costa un
// disegno invece di uno per riquadro, e non si mandano alla scheda video alberi che nessuno vede.
import * as THREE from 'three';

/** lato del riquadro, in caselle */
const LATO = 8;
/** si ricopia quando la camera o l'eroe si sono spostati di tanto; il margine copre lo spostamento */
const PASSO = 2.5;
const MARGINE = 3.5;
/** raggio attorno all'eroe in cui le cose fanno ombra (il riquadro del sole è 42×42, girato) */
const RAGGIO_OMBRA = 31 + PASSO;
/** le cose più alte: servono a non perdere le cime che entrano dal bordo basso dello schermo */
const ALTO = 6;

export interface Tipo {
  /** che cos'è (chioma, cono, ciuffo...): lo usano le stagioni */
  kind: string;
  mesh: THREE.InstancedMesh;
  /** tutte le istanze del mondo, ordinate per riquadro: matrici e colori */
  M: Float32Array;
  C: Float32Array;
  n: number;
  righe: Map<number, [number, number]>;
  ombra: boolean;
  /** quante ne vede la camera e quante in tutto con quelle che fanno solo ombra */
  vista: number;
  tutte: number;
}

export class Semina {
  readonly tipi: Tipo[] = [];
  private largo: number;
  private lungo: number;
  private da = new THREE.Vector3(1e9, 0, 0);
  private verso = new THREE.Quaternion();
  private hx = 1e9;
  private hz = 1e9;
  private frustum = new THREE.Frustum();
  private pv = new THREE.Matrix4();
  private box = new THREE.Box3();
  private sporca = true;

  constructor(
    private group: THREE.Object3D,
    w: number,
    h: number,
  ) {
    this.largo = Math.ceil((w + 2) / LATO) + 1;
    this.lungo = Math.ceil((h + 2) / LATO) + 1;
  }

  private cella(x: number, z: number) {
    const cx = Math.max(0, Math.min(this.largo - 1, Math.floor(x / LATO)));
    const cz = Math.max(0, Math.min(this.lungo - 1, Math.floor(z / LATO)));
    return cz * this.largo + cx;
  }

  aggiungi(kind: string, geo: THREE.BufferGeometry, mat: THREE.Material, items: { m: THREE.Matrix4; c: THREE.Color }[], ombra: boolean) {
    const n = items.length;
    const ord = items.map((it) => ({ it, k: this.cella(it.m.elements[12], it.m.elements[14]) })).sort((a, b) => a.k - b.k);
    const M = new Float32Array(n * 16), C = new Float32Array(n * 3);
    const righe = new Map<number, [number, number]>();
    ord.forEach(({ it, k }, i) => {
      M.set(it.m.elements, i * 16);
      C.set([it.c.r, it.c.g, it.c.b], i * 3);
      const r = righe.get(k);
      if (r) r[1] = i + 1;
      else righe.set(k, [i, i + 1]);
    });
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    mesh.frustumCulled = false; // ci sono dentro solo quelle in vista
    mesh.castShadow = ombra;
    mesh.receiveShadow = true;
    mesh.count = 0;
    mesh.visible = false;
    const t: Tipo = { kind, mesh, M, C, n, righe, ombra, vista: 0, tutte: 0 };
    // nel giro delle ombre si disegnano anche quelle fuori campo, in coda al buffer
    mesh.onBeforeShadow = () => {
      mesh.count = t.tutte;
    };
    mesh.onAfterShadow = () => {
      mesh.count = t.vista;
    };
    this.tipi.push(t);
    this.group.add(mesh);
  }

  /** i colori sono cambiati (stagione): si ricopiano al prossimo fotogramma */
  ricolora() {
    this.sporca = true;
  }

  private via: { x0: number; x1: number; z0: number; z1: number; k: number } | null = null;
  /**
   * Durante le scene: le piante alte fra la camera e chi recita (il riquadro davanti a loro) si
   * abbassano finché k = 1. Si toccano solo le istanze copiate, quelle vere restano come sono.
   */
  sgombra(o: { x0: number; x1: number; z0: number; z1: number; k: number } | null) {
    if (!o && !this.via) return;
    if (o && this.via && Math.abs(o.k - this.via.k) < 0.004) return;
    this.via = o;
    this.sporca = true;
  }

  private abbassa(t: Tipo, M: Float32Array, n: number) {
    const v = this.via!, giu = Math.max(0.001, 1 - v.k);
    if (!/^(chioma|cono|pino|fusto|rupe|rovina|gambo|cappello|cactus|ghiaccio|cespuglio|bacche)/.test(t.kind)) return;
    // un cespuglio copre solo chi gli sta subito dietro
    const basso = /^(cespuglio|bacche)/.test(t.kind);
    for (let i = 0; i < n; i++) {
      const o = i * 16, x = M[o + 12], z = M[o + 14];
      if (x < v.x0 || x > v.x1 || z < v.z0 || z > v.z1 - (basso ? 3 : 0)) continue;
      for (let j = 0; j < 11; j++) M[o + j] *= giu;
      M[o + 13] *= giu;
    }
  }

  /** a ogni fotogramma, dopo aver messo la camera al suo posto */
  tick(cam: THREE.PerspectiveCamera, hx: number, hz: number) {
    if (!this.sporca && cam.position.distanceToSquared(this.da) < PASSO * PASSO && Math.abs(cam.quaternion.dot(this.verso)) > 0.99995 && Math.hypot(hx - this.hx, hz - this.hz) < PASSO) return;
    this.sporca = false;
    this.da.copy(cam.position);
    this.verso.copy(cam.quaternion);
    this.hx = hx;
    this.hz = hz;
    cam.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(this.pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const vista: number[] = [], ombra: number[] = [];
    for (let cz = 0; cz < this.lungo; cz++)
      for (let cx = 0; cx < this.largo; cx++) {
        const x = cx * LATO, z = cz * LATO;
        const dx = Math.max(0, x - hx, hx - x - LATO), dz = Math.max(0, z - hz, hz - z - LATO);
        const vicino = dx * dx + dz * dz < RAGGIO_OMBRA * RAGGIO_OMBRA;
        // oltre la nebbia non si vede niente
        if (!vicino && Math.max(Math.abs(x + LATO / 2 - cam.position.x), Math.abs(z + LATO / 2 - cam.position.z)) > 64) continue;
        this.box.min.set(x - MARGINE, -0.5, z - MARGINE);
        this.box.max.set(x + LATO + MARGINE, ALTO, z + LATO + MARGINE);
        if (this.frustum.intersectsBox(this.box)) vista.push(cz * this.largo + cx);
        else if (vicino) ombra.push(cz * this.largo + cx);
      }
    for (const t of this.tipi) {
      const M = t.mesh.instanceMatrix, C = t.mesh.instanceColor!;
      let n = 0;
      const copia = (k: number) => {
        const r = t.righe.get(k);
        if (!r) return;
        (M.array as Float32Array).set(t.M.subarray(r[0] * 16, r[1] * 16), n * 16);
        (C.array as Float32Array).set(t.C.subarray(r[0] * 3, r[1] * 3), n * 3);
        n += r[1] - r[0];
      };
      for (const k of vista) copia(k);
      t.vista = n;
      if (t.ombra) for (const k of ombra) copia(k);
      t.tutte = n;
      if (this.via) this.abbassa(t, M.array as Float32Array, n);
      t.mesh.count = t.vista;
      t.mesh.visible = n > 0;
      if (!n) continue;
      M.clearUpdateRanges();
      C.clearUpdateRanges();
      M.addUpdateRange(0, n * 16);
      C.addUpdateRange(0, n * 3);
      M.needsUpdate = C.needsUpdate = true;
    }
  }
}
