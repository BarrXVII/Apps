import * as THREE from 'three';
import { O, type OverworldData } from '../game/overworld';
import { STABLE_H, STABLE_W, YARD_H } from '../game/stalla';
import { VEDETTA_SIDE } from '../game/vedetta';
import type { FestaId } from '../game/calendar';
import { BANCO } from '../game/schedule';
import { blocco, fattoMat, Forme, masso, ramo, tornito } from './forme';
import { glowMatMorbido as glowMat, glowTex } from './fxtex';

/**
 * Gli addobbi che fanno capire da lontano che è festa: festoni alti che attraversano tutta la
 * piazza, portali con le bandierine lungo le quattro strade fino ai confini del villaggio,
 * luminarie su ogni lampione, il disegno grande per terra, coriandoli, lanterne che salgono in
 * cielo la notte e il banco di Gelsomina. Tutto a istanze: una decina di disegni in tutto.
 */

const CORIANDOLI = 130;
const CIELO = 26;

/** Dove non si mette nessun addobbo: Torre di Guardia con la scala, stalla col cortile, orto, pozzo dei Fondatori. */
export function vietato(d: OverworldData, x: number, z: number, m = 0.6): boolean {
  const in_ = (x0: number, z0: number, x1: number, z1: number) => x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m;
  const t = d.watchtower, s = d.stalla, o = d.orto, p = d.pozzo;
  return (!!t && in_(t.stairX, t.y0, t.x0 + VEDETTA_SIDE, t.y0 + VEDETTA_SIDE + 1)) || (!!s && in_(s.x0, s.y0, s.x0 + STABLE_W, s.y0 + STABLE_H + YARD_H)) || (!!o && in_(o.x0, o.y0, o.x0 + o.w, o.y0 + o.h)) || (!!p && in_(p.x - 1.5, p.y - 1.5, p.x + 2.5, p.y + 3.5));
}

type Punto = { x: number; z: number };
/** I pali della festa: gli otto attorno alla piazza e le coppie dei portali lungo le quattro strade. */
export function pianta(d: OverworldData, cx: number, cz: number): { volta: Punto[]; portali: [Punto, Punto][] } {
  const libero = (p: Punto) => {
    const k = d.obj[Math.floor(p.z) * d.w + Math.floor(p.x)];
    return (k === O.NULLA || k >= O.DECOR) && !vietato(d, p.x, p.z);
  };
  const volta = Array.from({ length: 8 }, (_, k) => {
    const a = (k * Math.PI) / 4 + Math.PI / 8;
    return { x: cx + Math.cos(a) * 12.6, z: cz + Math.sin(a) * 12.6 };
  });
  const portali: [Punto, Punto][] = [];
  for (const [dx, dz] of [[1, 0], [0, 1], [-1, 0], [0, -1]])
    for (const r of [19, 26, 33, 40]) {
      const px = cx + dx * r, pz = cz + dz * r;
      const p1 = { x: px + dz * 2.35, z: pz + dx * 2.35 }, p2 = { x: px - dz * 2.35, z: pz - dx * 2.35 };
      if (libero(p1) && libero(p2)) portali.push([p1, p2]);
    }
  return { volta, portali };
}

/** posizione dell'eroe sullo schermo (-1..1) e mezze misure del buco, comune a tutti gli addobbi alti */
const uEroe = { value: new THREE.Vector4(9, 9, 0.1, 0.2) };
/**
 * Fili, bandierine e lampadine che passerebbero davanti all'eroe si diradano fino a sparire: un
 * ovale attorno a lui resta sempre libero. Vale solo sopra le teste (i pali e il banco no).
 */
function buca<T extends THREE.Material>(m: T): T {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uEroe = uEroe;
    sh.vertexShader = 'varying vec3 vBuca;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
  {
    vec4 bq = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      bq = instanceMatrix * bq;
    #endif
    vBuca = vec3(gl_Position.xy / gl_Position.w, (modelMatrix * bq).y);
  }`);
    sh.fragmentShader = 'varying vec3 vBuca;\nuniform vec4 uEroe;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
  {
    vec2 bd = (vBuca.xy - uEroe.xy) / uEroe.zw;
    float bk = dot(bd, bd);
    // retino fine: niente trasparenze da ordinare
    float br = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
    if (vBuca.z > 2.1 && bk < 0.55 + 0.45 * br) discard;
  }`);
  };
  m.customProgramCacheKey = () => 'buca';
  return m;
}

interface Luce {
  x: number;
  y: number;
  z: number;
  c: string;
  s: number;
}

const steady = <T extends THREE.Material>(m: T): T => {
  m.userData.steady = true;
  return m;
};

/** Bandierina a punta di stoffa, con un filo di pancia. */
function bandiera(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.17, 0, 0, 0, -0.2, 0.05, 0.17, 0, 0, -0.17, 0, 0, 0, -0.42, 0, 0, -0.2, 0.05, 0, -0.2, 0.05, 0, -0.42, 0, 0.17, 0, 0], 3));
  g.computeVertexNormals();
  return g;
}

export class Addobbi {
  group = new THREE.Group();
  solidi: { x: number; z: number; r: number }[] = [];
  private punti: Luce[] = [];
  private bulbi: THREE.InstancedMesh | null = null;
  private aloni: THREE.Points | null = null;
  private alone: THREE.PointsMaterial | null = null;
  private luciMat: THREE.MeshBasicMaterial | null = null;
  private terra: THREE.Mesh | null = null;
  private cor: THREE.InstancedMesh | null = null;
  private corP = new Float32Array(CORIANDOLI * 4);
  private cielo: THREE.InstancedMesh | null = null;
  private cieloP = Array.from({ length: CIELO }, () => ({ x: 0, y: -9, z: 0, s: 1, v: 0.5 }));
  private v = new THREE.Vector3();
  private v2 = new THREE.Vector3();
  private o = new THREE.Object3D();
  private c = new THREE.Color();
  private cx = 0;
  private cz = 0;
  private festa: FestaId | null = null;

  /** Altre luci (il grande abete): si uniscono alle luminarie prima di disegnarle. */
  luci(l: Luce[]) {
    this.punti.push(...l);
    // s piccolissima: solo l'alone, la lampadina è già un'altra cosa (una lanterna, una zucca)
    this.accendi();
  }

  monta(f: FestaId, d: OverworldData, cx: number, cz: number, cols: string[]) {
    this.festa = f;
    this.cx = cx;
    this.cz = cz;
    this.solidi = [];
    this.punti = [];
    const legno = new Forme();
    const fili = new Forme();
    const bandiere: { x: number; y: number; z: number; ry: number; s: number; c: string }[] = [];
    let ci = 0;
    const notte = f === 'lanterne' || f === 'ceppo';
    /** un festone fra due punti: corda che pende, bandierine e lampadine alternate */
    const festone = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, pancia: number, passo = 0.62) => {
      const len = Math.hypot(bx - ax, bz - az);
      const n = Math.max(3, Math.round(len / passo));
      const ry = -Math.atan2(bz - az, bx - ax);
      const at = (t: number): [number, number, number] => [ax + (bx - ax) * t, ay + (by - ay) * t - Math.sin(t * Math.PI) * pancia, az + (bz - az) * t];
      const corda: [number, number, number][] = [];
      const m = Math.max(4, Math.round(len / 2));
      for (let i = 0; i <= m; i++) corda.push(at(i / m));
      const [x0, y0, z0] = corda[0];
      fili.pezzo(ramo(corda.map(([x, y, z]) => [x - x0, y - y0, z - z0]), corda.map(() => 0.018), 3), x0, y0, z0, '#4a3626', { ombra: false });
      for (let i = 1; i < n; i++) {
        const [x, y, z] = at(i / n);
        const col = cols[ci++ % cols.length];
        if (notte ? i % 2 : i % 3 === 0) this.punti.push({ x, y: y - 0.09, z, c: f === 'ceppo' ? ['#ffd890', '#ff7a5a', '#9fe0ff'][ci % 3] : '#ffc46a', s: 1 });
        else bandiere.push({ x, y, z, ry, s: 1, c: col });
      }
    };
    /** palo di legno chiaro con la punta dorata e la base di pietra */
    const palo = (x: number, z: number, h: number) => {
      legno.pezzo(ramo([[0, 0, 0], [0, h * 0.5, 0], [0, h, 0]], [0.1, 0.085, 0.07], 7), x, 0, z, '#8a5e38', { f: 'legno' });
      legno.pezzo(tornito([[0.24, 0], [0.22, 0.12], [0.14, 0.2], [0, 0.2]], 8), x, 0, z, '#8c867a', { f: 'pietra' });
      legno.pezzo(tornito([[0, 0], [0.11, 0.02], [0.14, 0.12], [0.06, 0.24], [0, 0.4]], 8), x, h, z, '#e8b83a');
      // nastro a spirale coi colori della festa
      for (let k = 0; k < 9; k++) legno.pezzo(blocco(0.17, 0.09, 0.03, 0.01), x + Math.sin(k * 0.9) * 0.085, 0.5 + (k / 9) * (h - 0.8), z + Math.cos(k * 0.9) * 0.085, cols[k % 2], { ry: k * 0.9, rz: 0.35, ombra: false });
    };
    // la grande volta: otto pali attorno alla piazza e i festoni che si incrociano sopra la fontana
    const { volta: pali, portali } = pianta(d, cx, cz);
    for (const p of pali) {
      palo(p.x, p.z, 4.6);
      this.solidi.push({ x: p.x, z: p.z, r: 0.38 });
    }
    for (let k = 0; k < 4; k++) festone(pali[k].x, 4.55, pali[k].z, pali[k + 4].x, 4.55, pali[k + 4].z, 0.75);
    for (let k = 0; k < 8; k++) festone(pali[k].x, 4.5, pali[k].z, pali[(k + 2) % 8].x, 4.5, pali[(k + 2) % 8].z, 0.6);
    // i portali lungo le strade: da qualunque parte si arrivi, portano in piazza
    for (const [p1, p2] of portali) {
      palo(p1.x, p1.z, 3.5);
      palo(p2.x, p2.z, 3.5);
      festone(p1.x, 3.45, p1.z, p2.x, 3.45, p2.z, 0.55, 0.42);
      this.solidi.push({ ...p1, r: 0.36 }, { ...p2, r: 0.36 });
    }
    // luminarie: una corona di luci attorno a ogni lampione del villaggio
    for (const l of d.lamps) {
      const r = Math.hypot(l.x - cx, l.y - cz);
      if (r > 62 || r < 8 || vietato(d, l.x + 0.5, l.y + 0.5, 0)) continue;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const x = l.x + 0.5 + Math.cos(a) * 0.46, z = l.y + 0.5 + Math.sin(a) * 0.46;
        if (k % 2) this.punti.push({ x, y: 1.92, z, c: cols[k % cols.length] === '#1a1a1a' ? '#ff7a1a' : cols[k % cols.length], s: 0.85 });
        else bandiere.push({ x, y: 2.0, z, ry: -a + Math.PI / 2, s: 0.8, c: cols[(k / 2) % cols.length] });
      }
    }
    this.banco(legno, cols);
    const gf = fili.fondi()!;
    const mf = new THREE.Mesh(gf, buca(steady(fattoMat({ side: THREE.DoubleSide }))));
    mf.frustumCulled = false;
    this.group.add(mf);
    const g = legno.fondi()!;
    const m = new THREE.Mesh(g, steady(fattoMat({ side: THREE.DoubleSide })));
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    this.group.add(m);
    const b = new THREE.InstancedMesh(bandiera(), buca(steady(new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide, roughness: 1 }))), bandiere.length);
    bandiere.forEach((q, i) => {
      this.o.position.set(q.x, q.y, q.z);
      // un po' inclinate verso la camera: dall'alto si vede la stoffa, non il taglio
      this.o.rotation.set(0, q.ry, 0);
      this.o.rotateX(-0.55 * Math.cos(q.ry));
      this.o.scale.setScalar(q.s * 1.1);
      this.o.updateMatrix();
      b.setMatrixAt(i, this.o.matrix);
      b.setColorAt(i, this.c.set(q.c));
    });
    b.frustumCulled = false;
    this.group.add(b);
    this.accendi();
    // di notte la piazza si tinge di luce calda
    this.terra = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), glowMat(glowTex(), f === 'zucche' ? '#ff6a1a' : f === 'ceppo' ? '#ffb060' : '#ffa850', 0.3));
    this.terra.position.set(cx, 0.03, cz);
    this.terra.renderOrder = 1;
    this.group.add(this.terra);
    // coriandoli (petali, foglie d'oro, fiocchi: i colori della festa)
    const cg = new THREE.BufferGeometry();
    cg.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, -0.28, 0, 0.12, 0.3, 0.5, 0, -0.28, -0.5, 0, -0.28, -0.2, 0.05, 0.5, 0, 0.12, 0.3, 0, 0.12, 0.3, 0.3, 0.02, 0.5, 0.5, 0, -0.28], 3));
    this.cor = new THREE.InstancedMesh(cg, steady(new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, toneMapped: false })), CORIANDOLI);
    this.cor.frustumCulled = false;
    for (let i = 0; i < CORIANDOLI; i++) {
      this.corP[i * 4 + 1] = Math.random() * 6;
      this.sparge(i);
      this.cor.setMatrixAt(i, this.o.matrix);
      this.cor.setColorAt(i, this.c.set(cols[i % cols.length] === '#1a1a1a' ? '#c77dff' : cols[i % cols.length]));
    }
    this.group.add(this.cor);
    // lanterne di carta che salgono in cielo
    const lg = new Forme(true);
    lg.pezzo(tornito([[0.1, -0.22], [0.2, -0.1], [0.24, 0.08], [0.18, 0.24], [0, 0.3]], 8), 0, 0, 0, '#ffb04a');
    lg.pezzo(tornito([[0.05, -0.26], [0.1, -0.24], [0.06, -0.16], [0, -0.14]], 6), 0, 0, 0, '#fff0b0');
    this.cielo = new THREE.InstancedMesh(lg.fondi()!, steady(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false })), CIELO);
    this.cielo.frustumCulled = false;
    this.cielo.visible = false;
    this.cieloP.forEach((p, i) => {
      p.y = -9 - i * 0.7;
      this.o.position.set(0, -50, 0);
      this.o.updateMatrix();
      this.cielo!.setMatrixAt(i, this.o.matrix);
    });
    this.group.add(this.cielo);
  }

  /** Il banco di Gelsomina: tendone a spicchi, bancone con la merce e l'insegna col sole. */
  private banco(f: Forme, cols: string[]) {
    // il bancone è davanti a lei, il tendone dietro: dalla camera si vede tutto
    const x = this.cx + BANCO.x, z = this.cz + BANCO.y;
    const c1 = cols[0], c2 = cols[0] === '#ffffff' ? cols[1] : '#fff4dc';
    f.pezzo(blocco(2.3, 0.1, 0.62, 0.03), x, 0.86, z + 1.05, '#a06c40', { f: 'legno' });
    f.pezzo(blocco(2.1, 0.78, 0.44, 0.04), x, 0.42, z + 1.05, '#7a4e2c', { f: 'legno' });
    for (let k = 0; k < 9; k++) f.pezzo(blocco(0.235, 0.4, 0.03, 0.01), x - 0.94 + k * 0.235, 0.62, z + 1.38, k % 2 ? c1 : c2, { ombra: false });
    // merce: torte, cesti, boccette
    for (let k = 0; k < 6; k++) {
      const px = x - 0.9 + k * 0.36;
      if (k % 3 === 0) {
        f.pezzo(tornito([[0.17, 0], [0.19, 0.08], [0.12, 0.13], [0, 0.14]], 9), px, 0.91, z + 1.08, '#e8b060');
        f.pezzo(masso(k, 0.05, 0.05, 0.05, 9), px, 1.07, z + 1.08, '#e0443a');
      } else if (k % 3 === 1) {
        f.pezzo(tornito([[0.11, 0], [0.16, 0.12], [0.14, 0.14], [0, 0.12]], 8), px, 0.91, z + 1.05, '#a87842');
        for (let j = 0; j < 4; j++) f.pezzo(masso(j + k, 0.06, 0.055, 0.06, 9), px + Math.cos(j * 1.6) * 0.07, 1.06, z + 1.05 + Math.sin(j * 1.6) * 0.07, cols[(j + 1) % cols.length] === '#1a1a1a' ? '#ff7a1a' : cols[(j + 1) % cols.length]);
      } else f.pezzo(tornito([[0.07, 0], [0.08, 0.14], [0.03, 0.2], [0.035, 0.26], [0, 0.26]], 7), px, 0.91, z + 1.08, '#7ab8d8');
    }
    // tendone alle spalle: due pali e gli spicchi di stoffa che scendono in avanti
    for (const s of [-1, 1]) f.pezzo(ramo([[0, 0, 0], [0, 1.4, 0], [0, 2.75, 0]], [0.07, 0.06, 0.05], 6), x + s * 1.3, 0, z - 0.75, '#6a4426', { f: 'legno' });
    for (let k = 0; k < 8; k++) f.pezzo(blocco(0.35, 0.05, 1.15, 0.015), x - 1.225 + k * 0.35, 2.62, z - 0.42, k % 2 ? c1 : c2, { rx: 0.42 });
    for (let k = 0; k < 8; k++) f.pezzo(tornito([[0, -0.16], [0.13, -0.08], [0.17, 0.02], [0, 0.03]], 6, 1, 0.25), x - 1.225 + k * 0.35, 2.38, z + 0.11, k % 2 ? c1 : c2, { ombra: false });
    // il sole d'oro dell'insegna
    f.pezzo(tornito([[0, -0.05], [0.24, -0.04], [0.26, 0.02], [0, 0.07]], 14).rotateX(Math.PI / 2), x, 3.12, z - 0.72, '#ffc93a');
    for (let k = 0; k < 10; k++) f.pezzo(ramo([[0, 0, 0], [0, 0.1, 0], [0, 0.22, 0]], [0.05, 0.035, 0.004], 4), x + Math.sin(k * 0.628) * 0.28, 3.12 + Math.cos(k * 0.628) * 0.28, z - 0.72, '#ffb02a', { rz: -k * 0.628 });
    this.solidi.push({ x: x - 0.7, z: z + 1.05, r: 0.62 }, { x: x + 0.7, z: z + 1.05, r: 0.62 }, { x, z: z + 1.05, r: 0.62 });
    for (const [dx, dy] of [[-1.3, 2.8], [1.3, 2.8], [-0.65, 2.42], [0, 2.42], [0.65, 2.42]]) this.punti.push({ x: x + dx, y: dy, z: z + (Math.abs(dx) > 1 ? -0.75 : 0.18), c: '#ffd890', s: 1.2 });
  }

  /** Le lampadine (goccia di vetro) e il loro alone, in due disegni soli. */
  private accendi() {
    for (const m of [this.bulbi, this.aloni]) {
      if (!m) continue;
      m.removeFromParent();
      m.geometry.dispose();
    }
    this.luciMat ??= buca(steady(new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })));
    this.alone ??= new THREE.PointsMaterial({ size: 1.15, vertexColors: true, transparent: true, depthWrite: false, map: glowTex(), toneMapped: false, blending: THREE.AdditiveBlending, opacity: 0.5 });
    buca(this.alone);
    const n = this.punti.length;
    const g = tornito([[0, -0.1], [0.055, -0.06], [0.07, 0], [0.04, 0.06], [0.02, 0.09]], 6);
    for (const k of ['tono', 'uv']) if (g.getAttribute(k)) g.deleteAttribute(k);
    this.bulbi = new THREE.InstancedMesh(g, this.luciMat, n);
    this.bulbi.frustumCulled = false;
    const P = new Float32Array(n * 3), C = new Float32Array(n * 3);
    this.punti.forEach((p, i) => {
      this.o.position.set(p.x, p.y, p.z);
      this.o.rotation.set(0, 0, 0);
      this.o.scale.setScalar(p.s * 1.25);
      this.o.updateMatrix();
      this.bulbi!.setMatrixAt(i, this.o.matrix);
      this.bulbi!.setColorAt(i, this.c.set(p.c));
      P.set([p.x, p.y, p.z], i * 3);
      C.set([this.c.r, this.c.g, this.c.b], i * 3);
    });
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.BufferAttribute(P, 3));
    pg.setAttribute('color', new THREE.BufferAttribute(C, 3));
    this.aloni = new THREE.Points(pg, this.alone);
    this.aloni.frustumCulled = false;
    this.group.add(this.bulbi, this.aloni);
  }

  /** Toglie tutto dalla scena senza distruggerlo (lo usa il giro di preparazione). */
  stacca() {
    this.group.clear();
    this.bulbi = null;
    this.aloni = null;
    this.alone = null;
    this.luciMat = null;
    this.terra = this.cor = this.cielo = null;
    this.punti = [];
    this.festa = null;
  }

  smonta() {
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      if (m.material) (m.material as THREE.Material).dispose();
    });
    this.stacca();
    this.solidi = [];
  }

  private sparge(i: number) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * 13;
    this.corP[i * 4] = this.cx + Math.cos(a) * r;
    this.corP[i * 4 + 2] = this.cz + Math.sin(a) * r;
    this.corP[i * 4 + 3] = Math.random() * 100;
  }

  frame(on: boolean, dt: number, t: number, night: number, hx: number, hz: number, viva: boolean, cam: THREE.PerspectiveCamera) {
    this.group.visible = on;
    if (!on || !this.festa) return;
    // l'ovale libero attorno all'eroe: dal petto, largo un po' più di lui
    const v = this.v.set(hx, 1, hz).project(cam);
    const alto = Math.abs(this.v2.set(hx, 2.3, hz).project(cam).y - v.y);
    uEroe.value.set(v.x, v.y, (alto * 1.35) / cam.aspect, alto * 1.45);
    if (this.alone) this.alone.opacity = 0.16 + night * 0.62 + Math.sin(t * 2.1) * 0.03;
    if (this.terra) {
      this.terra.visible = night > 0.05;
      (this.terra.material as THREE.MeshBasicMaterial).opacity = night * (this.festa === 'ceppo' ? 0.1 : this.festa === 'zucche' ? 0.16 : 0.22);
    }
    const { o } = this;
    if (this.cor) {
      this.cor.visible = viva && Math.abs(hx - this.cx) < 24 && Math.abs(hz - this.cz) < 22;
      if (this.cor.visible) {
        const b = 1 - night * 0.45;
        (this.cor.material as THREE.MeshBasicMaterial).color.setRGB(b, b, b);
        for (let i = 0; i < CORIANDOLI; i++) {
          const q = i * 4;
          const s = this.corP[q + 3];
          this.corP[q + 1] -= (0.5 + (s % 1) * 0.5) * dt;
          this.corP[q] += Math.sin(t * 1.6 + s) * dt * 0.5;
          if (this.corP[q + 1] < 0.03) {
            this.corP[q + 1] = 5 + Math.random() * 2;
            this.sparge(i);
          }
          o.position.set(this.corP[q], this.corP[q + 1], this.corP[q + 2]);
          o.rotation.set(t * 2.4 + s, t * 1.1 + s, t * 1.7);
          o.scale.setScalar(0.13);
          o.updateMatrix();
          this.cor.setMatrixAt(i, o.matrix);
        }
        this.cor.instanceMatrix.needsUpdate = true;
      }
    }
    if (this.cielo) {
      const vola = viva && night > 0.3 && this.festa !== 'zucche';
      let viste = false;
      this.cieloP.forEach((p, i) => {
        if (this.festa !== 'lanterne' && i > 8) return;
        p.y += p.v * dt;
        if (p.y > 9 || (p.y < 0 && p.y > -0.5 && !vola)) p.y = -1 - Math.random() * 6;
        if (p.y >= 0 && p.y < p.v * dt + 0.001) {
          // parte da vicino a chi guarda, se è in giro per il villaggio
          p.x = hx + (Math.random() - 0.5) * 22;
          p.z = hz + (Math.random() - 0.5) * 16;
          p.v = 0.45 + Math.random() * 0.4;
          p.s = 0.9 + Math.random() * 0.5;
        }
        p.x += dt * 0.22;
        const k = p.y < 0 ? 0.0001 : Math.min(1, p.y * 2) * Math.min(1, (9 - p.y) / 2);
        o.position.set(p.x + Math.sin(t * 0.7 + i) * 0.4, p.y < 0 ? -50 : p.y, p.z);
        o.rotation.set(0, t * 0.3 + i, Math.sin(t + i) * 0.08);
        o.scale.setScalar(Math.max(0.0001, p.s * k));
        o.updateMatrix();
        this.cielo!.setMatrixAt(i, o.matrix);
        viste ||= p.y >= 0;
      });
      this.cielo.visible = viste;
      this.cielo.instanceMatrix.needsUpdate = true;
    }
  }
}

// ───────────────────────── il disegno per terra ─────────────────────────

const disegni = new Map<FestaId, THREE.Texture>();

/** Il grande disegno di gesso colorato sul selciato della piazza, diverso per ogni festa. */
export function tappeto(f: FestaId, cx: number, cz: number): THREE.Mesh {
  let tex = disegni.get(f);
  if (!tex) {
    const N = 768;
    const cv = document.createElement('canvas');
    cv.width = cv.height = N;
    const g = cv.getContext('2d')!;
    g.translate(N / 2, N / 2);
    const u = N / 2;
    const giro = (n: number, fn: (i: number) => void, off = 0) => {
      for (let i = 0; i < n; i++) {
        g.save();
        g.rotate(((i + off) / n) * Math.PI * 2);
        fn(i);
        g.restore();
      }
    };
    const petalo = (r0: number, r1: number, w: number, c: string) => {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(0, -r0 * u);
      g.quadraticCurveTo(w * u, -((r0 + r1) / 2) * u, 0, -r1 * u);
      g.quadraticCurveTo(-w * u, -((r0 + r1) / 2) * u, 0, -r0 * u);
      g.fill();
    };
    const cerchio = (r: number, w: number, c: string) => {
      g.strokeStyle = c;
      g.lineWidth = w * u;
      g.beginPath();
      g.arc(0, 0, r * u, 0, Math.PI * 2);
      g.stroke();
    };
    const punto = (r: number, s: number, c: string) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(0, -r * u, s * u, 0, Math.PI * 2);
      g.fill();
    };
    if (f === 'disgelo') {
      cerchio(0.95, 0.03, '#6cc04a');
      giro(24, (i) => petalo(0.78, 0.93, 0.05, i % 2 ? '#ff8ac0' : '#ffe27a'));
      cerchio(0.74, 0.02, '#ffffff');
      giro(12, (i) => petalo(0.4, 0.73, 0.13, ['#ff9ad0', '#c8a0ff', '#fff27a'][i % 3]));
      giro(12, () => petalo(0.45, 0.66, 0.05, '#ffffff'));
      giro(12, () => punto(0.36, 0.03, '#6cc04a'), 0.5);
    } else if (f === 'lanterne') {
      cerchio(0.95, 0.035, '#ffb84a');
      giro(16, (i) => {
        petalo(0.76, 0.92, 0.09, i % 2 ? '#ff7a3a' : '#e8384f');
        punto(0.84, 0.025, '#ffe9a0');
      });
      for (let k = 0; k < 3; k++) {
        g.strokeStyle = ['#7dd0ff', '#4a9ae0', '#bfe8ff'][k];
        g.lineWidth = 0.022 * u;
        g.beginPath();
        for (let a = 0; a <= 360; a++) {
          const r = (0.68 - k * 0.09 + Math.sin((a * Math.PI) / 15 + k * 2) * 0.025) * u;
          const q = (a * Math.PI) / 180;
          g[a ? 'lineTo' : 'moveTo'](Math.cos(q) * r, Math.sin(q) * r);
        }
        g.stroke();
      }
      giro(10, (i) => petalo(0.32, 0.45, 0.05, i % 2 ? '#ffe27a' : '#ffb84a'));
    } else if (f === 'raccolto') {
      cerchio(0.95, 0.03, '#c0501e');
      // spighe in giro, foglie e chicchi
      giro(20, () => {
        for (let k = 0; k < 5; k++) for (const s of [-1, 1]) {
          g.save();
          g.translate(s * 0.02 * u, -(0.76 + k * 0.033) * u);
          g.rotate(s * 0.6);
          g.fillStyle = '#f2c83a';
          g.beginPath();
          g.ellipse(0, 0, 0.011 * u, 0.026 * u, 0, 0, 7);
          g.fill();
          g.restore();
        }
      });
      cerchio(0.7, 0.02, '#ffe08a');
      giro(10, (i) => petalo(0.4, 0.68, 0.15, ['#e8901e', '#a83a1a', '#d8b02a'][i % 3]));
      giro(10, () => petalo(0.44, 0.62, 0.03, '#ffe9b0'));
    } else if (f === 'zucche') {
      // ragnatela viola e ghigni arancioni
      g.strokeStyle = '#a05ad8';
      g.lineWidth = 0.014 * u;
      giro(12, () => {
        g.beginPath();
        g.moveTo(0, -0.34 * u);
        g.lineTo(0, -0.95 * u);
        g.stroke();
        for (const r of [0.46, 0.6, 0.76, 0.93]) {
          g.beginPath();
          g.moveTo(0, -r * u);
          g.quadraticCurveTo(Math.sin(0.26) * r * 0.86 * u, -Math.cos(0.26) * r * 0.86 * u, Math.sin(0.5236) * r * u, -Math.cos(0.5236) * r * u);
          g.stroke();
        }
      });
      giro(6, () => {
        g.translate(0, -0.7 * u);
        g.fillStyle = '#ff7a1a';
        g.beginPath();
        g.ellipse(0, 0, 0.115 * u, 0.09 * u, 0, 0, 7);
        g.fill();
        g.fillStyle = '#2a1030';
        for (const s of [-1, 1]) {
          g.beginPath();
          g.moveTo(s * 0.055 * u, -0.035 * u);
          g.lineTo(s * 0.02 * u, -0.015 * u);
          g.lineTo(s * 0.06 * u, 0);
          g.fill();
        }
        g.beginPath();
        g.moveTo(-0.07 * u, 0.02 * u);
        g.quadraticCurveTo(0, 0.09 * u, 0.07 * u, 0.02 * u);
        g.quadraticCurveTo(0, 0.05 * u, -0.07 * u, 0.02 * u);
        g.fill();
      }, 0.25);
    } else {
      // un grande cristallo di neve
      g.lineCap = 'round';
      for (const [c, w] of [['#4a90d0', 0.05], ['#eaf6ff', 0.026]] as const) {
        g.strokeStyle = c;
        g.lineWidth = w * u;
        giro(6, () => {
          g.beginPath();
          g.moveTo(0, -0.34 * u);
          g.lineTo(0, -0.92 * u);
          for (const [r, l] of [[0.5, 0.13], [0.65, 0.17], [0.8, 0.1]]) for (const s of [-1, 1]) {
            g.moveTo(0, -r * u);
            g.lineTo(s * l * u, -(r + l * 0.75) * u);
          }
          g.stroke();
        });
        giro(6, () => {
          g.beginPath();
          g.moveTo(0, -0.42 * u);
          g.lineTo(0, -0.62 * u);
          g.stroke();
        }, 0.5);
      }
      giro(12, (i) => punto(0.94, 0.022, i % 2 ? '#e0443a' : '#ffd166'));
    }
    // gesso: si consuma a chiazze, così si vede la pietra sotto
    const im = g.getImageData(0, 0, N, N);
    let s = 9;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 3; i < im.data.length; i += 4) if (im.data[i]) im.data[i] *= 0.62 + rnd() * 0.3;
    g.putImageData(im, 0, 0);
    tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.userData.shared = true;
    disegni.set(f, tex);
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(17, 17).rotateX(-Math.PI / 2), steady(new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 1 })));
  m.position.set(cx, 0.016, cz);
  m.receiveShadow = true;
  return m;
}
