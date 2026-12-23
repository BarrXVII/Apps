// La Rondine: la barca di Nerina, il suo movimento sulle onde, la scia, chi ci sta sopra.
// Il fasciame è fatto a corsi sovrapposti come nelle barche vere; la vela è una tela che si gonfia, i
// due remi si incrociano davanti a chi voga in piedi. Regole e fisica sono in game/barca.ts.
import * as THREE from 'three';
import type { Unit } from '../game/combat';
import { barcaDi, type Ormeggio } from '../game/barca';
import type { Rig } from './models';
import { blocco, condivisiMat, Forme, masso, ramo, tornito } from './forme';
import { glowTex } from './fxtex';
import { pelo, type MareVista } from './mare';

/** sezioni da poppa a prua: posizione, mezza larghezza, chiglia, bordo */
const SEZ: [number, number, number, number][] = [
  [-2.15, 0.6, -0.12, 0.66],
  [-1.6, 0.78, -0.26, 0.54],
  [-0.85, 0.9, -0.33, 0.46],
  [0, 0.94, -0.35, 0.43],
  [0.75, 0.88, -0.33, 0.46],
  [1.4, 0.68, -0.24, 0.56],
  [1.95, 0.36, -0.04, 0.74],
  [2.38, 0.05, 0.3, 0.98],
];
const CORSI = 5;
/** punto del fasciame: sezione i (anche frazionaria), t da chiglia (0) a bordo (1), scostamento in fuori */
function scafo(i: number, t: number, fuori = 0): [number, number, number] {
  const a = Math.max(0, Math.min(SEZ.length - 1.0001, i));
  const k = Math.floor(a), f = a - k;
  const L = (q: number) => SEZ[k][q] + (SEZ[k + 1][q] - SEZ[k][q]) * f;
  const w = L(1), y0 = L(2), y1 = L(3);
  return [w * Math.pow(Math.sin((t * Math.PI) / 2), 0.72) + fuori, y0 + (y1 - y0) * Math.pow(t, 1.45), L(0)];
}
/** mezza larghezza a una certa quota (per schiuma e coperchio) */
function largo(i: number, y: number): number {
  let best = scafo(i, 1)[0];
  for (let t = 0; t <= 1; t += 0.05) if (scafo(i, t)[1] >= y) return scafo(i, t)[0];
  return best;
}

function daQuad(q: number[][][]): THREE.BufferGeometry {
  const pos: number[] = [];
  for (const [a, b, c, d] of q) pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

const TINTE = ['#4a3020', '#5e3f28', '#6e4b2e', '#83592f', '#2f7a78'];
let geoScafo: THREE.BufferGeometry | null = null;
let geoRemo: THREE.BufferGeometry | null = null;

/** Tutto ciò che sulla barca non si muove, in una geometria sola. */
function scafoGeo(): THREE.BufferGeometry {
  if (geoScafo) return geoScafo;
  const F = new Forme();
  const n = SEZ.length - 1;
  const N = 14;
  for (const s of [1, -1]) {
    for (let j = 0; j < CORSI; j++) {
      const t0 = j / CORSI, t1 = (j + 1) / CORSI;
      const fuori: number[][][] = [], sotto: number[][][] = [], dentro: number[][][] = [];
      for (let k = 0; k < N; k++) {
        const i0 = (k / N) * n, i1 = ((k + 1) / N) * n;
        // ogni corso copre il bordo alto di quello sotto: lo spigolo fa la riga d'ombra
        const p = (i: number, t: number, o: number) => {
          const v = scafo(i, t, o * Math.min(1, scafo(i, 1)[0] * 4));
          return [v[0] * s, v[1], v[2]];
        };
        const a = p(i0, t0, 0.035), b = p(i1, t0, 0.035), c = p(i1, t1, 0.006), d = p(i0, t1, 0.006);
        fuori.push(s > 0 ? [a, d, c, b] : [a, b, c, d]);
        const a1 = p(i0, t0, -0.004), b1 = p(i1, t0, -0.004);
        if (j) sotto.push(s > 0 ? [a1, a, b, b1] : [a1, b1, b, a]);
        const e = p(i0, t0, -0.045), f = p(i1, t0, -0.045), g = p(i1, t1, -0.045), h = p(i0, t1, -0.045);
        if (j > 1) dentro.push(s > 0 ? [e, f, g, h] : [e, h, g, f]);
      }
      F.pezzo(daQuad(fuori), 0, 0, 0, TINTE[j], { f: 'legno', p: { giu: 0.82, su: 1.14, grana: 0.05 } });
      if (sotto.length) F.pezzo(daQuad(sotto), 0, 0, 0, TINTE[j], { f: 'legno', k: 0.5 });
      if (dentro.length) F.pezzo(daQuad(dentro), 0, 0, 0, '#8a6238', { f: 'legno', k: 0.74, p: { giu: 0.6, su: 1.05 } });
    }
    // capo di banda crema e filetto rosso sotto
    const bordo = Array.from({ length: 12 }, (_, k) => scafo((k / 11) * n, 1, 0.005)).map(([x, y, z]) => [x * s, y + 0.02, z] as [number, number, number]);
    F.pezzo(ramo(bordo, bordo.map(() => 0.05), 5), 0, 0, 0, '#e8dcc0', { f: 'legno' });
    const fil = Array.from({ length: 12 }, (_, k) => scafo((k / 11) * n, 0.8, 0.03)).map(([x, y, z]) => [x * s, y, z] as [number, number, number]);
    F.pezzo(ramo(fil, fil.map(() => 0.018), 4), 0, 0, 0, '#c8483a');
    // ordinate dentro, visibili sopra il pagliolo
    for (const i of [1.2, 2.1, 3, 3.9, 4.8]) {
      const o = [0.35, 0.55, 0.78, 0.99].map((t) => scafo(i, t, -0.06)).map(([x, y, z]) => [x * s, y, z] as [number, number, number]);
      F.pezzo(ramo(o, [0.035, 0.035, 0.032, 0.03], 4), 0, 0, 0, '#5a3c24', { f: 'legno' });
    }
    // scalmo: la forcola curva su cui lavora il remo
    const [fx, fy, fz] = scafo(1.75, 1);
    F.pezzo(ramo([[0, -0.1, 0], [0.02 * s, 0.1, 0.02], [0.07 * s, 0.24, 0.05], [0.02 * s, 0.32, -0.02]], [0.05, 0.045, 0.04, 0.02], 5), fx * s, fy, fz, '#a8763e', { f: 'legno' });
  }
  // chiglia, ruota di prua che sale e la testa di rondine intagliata
  F.pezzo(ramo([[0, -0.2, -2.2], [0, -0.38, -1.2], [0, -0.42, 0.4], [0, -0.3, 1.4], [0, 0.02, 2.05], [0, 0.62, 2.42], [0, 1.12, 2.5]], [0.05, 0.055, 0.055, 0.055, 0.055, 0.06, 0.05], 5), 0, 0, 0, '#4a3020', { f: 'legno' });
  F.pezzo(masso(3, 0.105, 0.1, 0.13, 16), 0, 1.2, 2.53, '#1e3a5a', { p: { giu: 0.8, su: 1.25 } });
  F.pezzo(ramo([[0, 1.19, 2.62], [0, 1.16, 2.78]], [0.045, 0.004], 5), 0, 0, 0, '#d8a040');
  F.pezzo(masso(8, 0.075, 0.07, 0.06, 12), 0, 1.145, 2.6, '#c8483a');
  for (const s of [-1, 1]) {
    F.pezzo(masso(5, 0.016, 0.02, 0.018, 8), s * 0.082, 1.225, 2.6, '#f4ecd8');
    // le ali dipinte che abbracciano la prua
    F.pezzo(ramo([[s * 0.03, 1.02, 2.46], [s * 0.2, 0.96, 2.24], [s * 0.42, 0.88, 1.9], [s * 0.6, 0.72, 1.5]], [0.05, 0.05, 0.034, 0.006], 4), 0, 0, 0, '#1e3a5a');
  }
  // specchio di poppa: assi curve, dipinto, col nome intagliato
  {
    const q: number[][][] = [];
    const M = 10;
    for (let k = 0; k < M; k++) {
      const a = scafo(0, k / M), b = scafo(0, (k + 1) / M);
      q.push([[a[0], a[1], -2.15], [-a[0], a[1], -2.15], [-b[0], b[1], -2.17], [b[0], b[1], -2.17]]);
      q.push([[-a[0], a[1], -2.09], [a[0], a[1], -2.09], [b[0], b[1], -2.09], [-b[0], b[1], -2.09]]);
    }
    F.pezzo(daQuad(q), 0, 0, 0, '#2f7a78', { f: 'legno' });
    F.pezzo(ramo([[-0.6, 0.66, -2.13], [-0.3, 0.76, -2.15], [0, 0.8, -2.16], [0.3, 0.76, -2.15], [0.6, 0.66, -2.13]], [0.05, 0.05, 0.055, 0.05, 0.05], 5), 0, 0, 0, '#e8dcc0', { f: 'legno' });
    F.pezzo(blocco(0.62, 0.15, 0.03, 0.01), 0, 0.5, -2.185, '#e8dcc0', { f: 'legno' });
    for (let i = 0; i < 6; i++) F.pezzo(blocco(0.045, 0.075, 0.02, 0), -0.2 + i * 0.08, 0.5, -2.2, '#3a2a20', { k: 1 });
  }
  // pagliolo: tavole separate, più larghe al centro
  for (let i = 0; i < 6; i++) {
    const x = -0.625 + i * 0.25;
    const L = Math.abs(x) > 0.5 ? 2.3 : Math.abs(x) > 0.3 ? 3.1 : 3.5;
    F.asse(0.235, 0.05, L, x, 0.02 + (i % 2) * 0.006, -0.2 + (3.5 - L) * -0.05, i % 2 ? '#a57a46' : '#96693a');
  }
  // banchi, coperta di prua e gavone di poppa
  for (const [z, w] of [[0.18, 1.72], [-1.62, 1.44]] as const) {
    F.asse(w, 0.06, 0.34, 0, 0.32, z, '#b0824a');
    F.asse(0.07, 0.3, 0.26, 0, 0.17, z, '#6e4b2e');
  }
  for (let i = 0; i < 5; i++) F.asse(1.5 - i * 0.27, 0.05, 0.19, 0, 0.44 + i * 0.035, 1.22 + i * 0.2, i % 2 ? '#a57a46' : '#b48a50', { rx: -0.16 });
  // albero col piede fasciato, bozzelli, sartie
  F.pezzo(ramo([[0, 0, 0.78], [0, 1.6, 0.8], [0, 3.35, 0.84]], [0.075, 0.062, 0.04], 7), 0, 0, 0, '#b48a50', { f: 'legno' });
  F.pezzo(tornito([[0.08, 0], [0.12, 0.03], [0.12, 0.12], [0.08, 0.15]], 8), 0, 0.33, 0.78, '#4a4a52');
  F.pezzo(masso(2, 0.055, 0.06, 0.055, 10), 0, 3.38, 0.84, '#d8a040');
  for (const s of [-1, 1]) {
    const [x, y, z] = scafo(3.3, 1);
    F.pezzo(ramo([[x * s, y, z], [0.02 * s, 2.9, 0.82]], [0.012, 0.01], 3), 0, 0, 0, '#c8b890');
  }
  F.pezzo(ramo([[0, 1.05, 2.42], [0, 2.9, 0.86]], [0.012, 0.01], 3), 0, 0, 0, '#c8b890');
  // asta e lanterna di poppa
  F.pezzo(ramo([[0.5, 0.66, -2.05], [0.52, 1.2, -2.12], [0.44, 1.5, -2.2], [0.34, 1.5, -2.24]], [0.03, 0.026, 0.022, 0.018], 5), 0, 0, 0, '#3a3634');
  F.pezzo(tornito([[0, 0.13], [0.09, 0.09], [0.075, 0.07], [0, 0.07]], 6), 0.34, 1.32, -2.24, '#3a3634');
  F.pezzo(tornito([[0, -0.1], [0.075, -0.1], [0.085, -0.07], [0, -0.07]], 6), 0.34, 1.32, -2.24, '#3a3634');
  for (let i = 0; i < 4; i++) F.pezzo(blocco(0.014, 0.16, 0.014, 0), 0.34 + Math.cos(i * 1.57 + 0.78) * 0.075, 1.32, -2.24 + Math.sin(i * 1.57 + 0.78) * 0.075, '#3a3634');
  // roba di bordo: cima arrotolata, cesta con la rete, secchio, àncora sulla prua
  for (let i = 0; i < 3; i++) F.pezzo(tornito([[0.17 - i * 0.035, 0], [0.205 - i * 0.035, 0.022], [0.17 - i * 0.035, 0.045], [0.135 - i * 0.035, 0.022]], 10), -0.4, 0.05 + i * 0.038, -0.55, i % 2 ? '#d8c89c' : '#c0ac7c');
  F.pezzo(tornito([[0, 0], [0.15, 0], [0.2, 0.2], [0.17, 0.2], [0.14, 0.05], [0, 0.05]], 9), 0.5, 0.05, 0.72, '#a8803e', { f: 'legno' });
  F.pezzo(masso(6, 0.16, 0.09, 0.16, 16), 0.5, 0.24, 0.72, '#5a8a80', { p: { giu: 0.6, su: 1.2, grana: 0.2 } });
  F.pezzo(ramo([[0, 0.62, 1.55], [0.02, 0.6, 1.95]], [0.028, 0.022], 5), 0, 0.02, 0, '#4a4a52');
  F.pezzo(ramo([[-0.2, 0.66, 1.72], [-0.1, 0.61, 1.56], [0, 0.6, 1.52], [0.1, 0.61, 1.56], [0.2, 0.66, 1.72]], [0.008, 0.026, 0.03, 0.026, 0.008], 5), 0, 0.02, 0, '#4a4a52');
  geoScafo = F.fondi()!;
  geoScafo.userData.shared = true;
  return geoScafo;
}

/** Remo: impugnatura nell'origine, pala in fondo a +z. */
function remoGeo(): THREE.BufferGeometry {
  if (geoRemo) return geoRemo;
  const F = new Forme();
  F.pezzo(ramo([[0, 0, -0.16], [0, 0, 0.1], [0, 0, 1.6], [0, 0, 2.3]], [0.03, 0.03, 0.034, 0.03], 6), 0, 0, 0, '#c89a5a', { f: 'legno' });
  F.pezzo(ramo([[0, 0, 2.2], [0, 0, 2.45], [0, 0, 2.9], [0, 0, 3.12]], [0.03, 0.09, 0.105, 0.05], 6).scale(1, 0.32, 1), 0, 0, 0, '#2f7a78', { f: 'legno' });
  F.pezzo(tornito([[0.036, -0.05], [0.05, -0.03], [0.05, 0.03], [0.036, 0.05]], 7), 0, 0, 1.0, '#5a3c24', { rx: Math.PI / 2 });
  return (geoRemo = F.fondi()!);
}

let telaTex: THREE.CanvasTexture | null = null;
/** Vela di teli cuciti con la rondine dipinta. */
function velaTex(): THREE.CanvasTexture {
  if (telaTex) return telaTex;
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  g.fillStyle = '#eadfc4';
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 4200; i++) {
    const x = (i * 73.13) % S, y = (i * 151.7) % S;
    g.fillStyle = i % 2 ? 'rgba(120,95,60,0.07)' : 'rgba(255,255,255,0.10)';
    g.fillRect(x, y, 3, 1);
  }
  // due bande rosse sbiadite e le cuciture tra un telo e l'altro
  g.fillStyle = 'rgba(190,66,48,0.82)';
  g.fillRect(0, S * 0.74, S, S * 0.085);
  g.fillRect(0, S * 0.86, S, S * 0.03);
  g.setLineDash([5, 4]);
  for (let i = 1; i < 5; i++) {
    g.strokeStyle = 'rgba(110,85,55,0.55)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo((S * i) / 5, 0);
    g.lineTo((S * i) / 5, S);
    g.stroke();
  }
  g.setLineDash([]);
  // la rondine in volo
  g.save();
  g.translate(S * 0.5, S * 0.4);
  g.rotate(-0.35);
  g.fillStyle = '#1e3a5a';
  g.beginPath();
  g.moveTo(58, -6);
  g.quadraticCurveTo(44, -20, 22, -14);
  g.quadraticCurveTo(-6, -58, -62, -66);
  g.quadraticCurveTo(-28, -36, -14, -8);
  g.quadraticCurveTo(-40, 2, -78, -8);
  g.lineTo(-46, 8);
  g.lineTo(-74, 26);
  g.quadraticCurveTo(-34, 22, -8, 12);
  g.quadraticCurveTo(-20, 42, -48, 66);
  g.quadraticCurveTo(8, 48, 26, 10);
  g.quadraticCurveTo(46, 8, 58, -6);
  g.fill();
  g.fillStyle = '#c8483a';
  g.beginPath();
  g.ellipse(38, -3, 12, 7, 0.1, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#f4ecd8';
  g.beginPath();
  g.ellipse(8, 2, 20, 6, 0.1, 0, Math.PI * 2);
  g.fill();
  g.restore();
  // toppa
  g.fillStyle = 'rgba(206,186,140,0.95)';
  g.fillRect(S * 0.72, S * 0.55, 34, 30);
  g.strokeStyle = 'rgba(90,70,45,0.7)';
  g.setLineDash([3, 3]);
  g.strokeRect(S * 0.72, S * 0.55, 34, 30);
  telaTex = new THREE.CanvasTexture(c);
  telaTex.colorSpace = THREE.SRGBColorSpace;
  telaTex.anisotropy = 4;
  telaTex.userData.shared = true;
  return telaTex;
}

let schiumaT: THREE.CanvasTexture | null = null;
/** schiuma: bolle e fili, bianca con la trasparenza a macchie; si ripete lungo v */
function schiumaTex(): THREE.CanvasTexture {
  if (schiumaT) return schiumaT;
  const S = 128;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d')!;
  let s = 5;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 260; i++) {
    const x = r() * S, y = r() * S, q = 2 + r() * r() * 10, a = 0.25 + r() * 0.5;
    for (const oy of [-S, 0, S]) for (const ox of [-S, 0, S]) {
      if (x + ox < -14 || x + ox > S + 14 || y + oy < -14 || y + oy > S + 14) continue;
      const gr = g.createRadialGradient(x + ox, y + oy, q * 0.2, x + ox, y + oy, q);
      gr.addColorStop(0, `rgba(255,255,255,${a * 0.5})`);
      gr.addColorStop(0.72, `rgba(255,255,255,${a})`);
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(x + ox - q, y + oy - q, q * 2, q * 2);
    }
  }
  schiumaT = new THREE.CanvasTexture(c);
  schiumaT.wrapS = schiumaT.wrapT = THREE.RepeatWrapping;
  schiumaT.colorSpace = THREE.SRGBColorSpace;
  return schiumaT;
}

const VX = 7, VY = 7;
const N_SCIA = 46;

/** Una barca sullo schermo. */
class Barca {
  readonly root = new THREE.Group();
  private vela: THREE.Mesh;
  private velaMat: THREE.MeshStandardMaterial;
  private antenna: THREE.Mesh;
  private fiamma: THREE.Mesh;
  private remi: THREE.Mesh[] = [];
  private luce: THREE.Mesh;
  private alone: THREE.Sprite;
  private scia: THREE.Mesh;
  private bordo: THREE.Mesh;
  /** punti della scia: x, z, direzione, forza, età */
  private S: { x: number; z: number; a: number; f: number; t: number }[] = [];
  private y = 0;
  private vy = 0;
  private beccheggio = 0;
  private vb = 0;
  private rollio = 0;
  private vr = 0;
  private vPrima = 0;
  fase = 0;
  private aperta = 0;
  chiave = '';
  vista = 0;
  fresca = true;

  constructor(vivo: THREE.Object3D, mats: Mats) {
    this.root.rotation.order = 'YXZ';
    const corpo = new THREE.Mesh(scafoGeo(), condivisiMat().solido);
    corpo.receiveShadow = true;
    this.root.add(corpo);
    // coperchio invisibile a filo del bordo: l'acqua non si vede dentro la barca
    const cop: number[] = [];
    const n = SEZ.length - 1;
    for (let k = 0; k < 12; k++) {
      const a = scafo((k / 12) * n, 0.93), b = scafo(((k + 1) / 12) * n, 0.93);
      cop.push(-a[0], a[1], a[2], b[0], b[1], b[2], a[0], a[1], a[2], -a[0], a[1], a[2], -b[0], b[1], b[2], b[0], b[1], b[2]);
    }
    const cg = new THREE.BufferGeometry();
    cg.setAttribute('position', new THREE.Float32BufferAttribute(cop, 3));
    const cm = new THREE.Mesh(cg, mats.coperchio);
    cm.renderOrder = 9;
    this.root.add(cm);
    // vela: una tela di 7×7 nodi appesa all'antenna
    const vg = new THREE.PlaneGeometry(1, 1, VX - 1, VY - 1);
    vg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(VX * VY * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.velaMat = (mats.vela as THREE.MeshStandardMaterial).clone();
    this.velaMat.userData.steady = true;
    this.vela = new THREE.Mesh(vg, this.velaMat);
    this.vela.frustumCulled = false;
    const F = new Forme();
    F.pezzo(ramo([[-1.12, -0.05, 0], [-0.5, 0.02, 0], [0.5, 0.02, 0], [1.12, -0.05, 0]], [0.022, 0.042, 0.042, 0.022], 6), 0, 0, 0, '#a8763e', { f: 'legno' });
    F.pezzo(tornito([[0.05, -0.05], [0.085, 0], [0.05, 0.05]], 8), 0, 0, 0, '#3a3634');
    this.antenna = F.mesh(condivisiMat().solido)!;
    this.antenna.castShadow = false;
    // fiamma in testa d'albero
    const fg = new THREE.PlaneGeometry(1, 1, 6, 1);
    this.fiamma = new THREE.Mesh(fg, mats.stoffa);
    this.fiamma.frustumCulled = false;
    this.root.add(this.vela, this.antenna, this.fiamma);
    for (let i = 0; i < 2; i++) {
      const r = new THREE.Mesh(remoGeo(), condivisiMat().solido);
      this.remi.push(r);
      this.root.add(r);
    }
    this.luce = new THREE.Mesh(new THREE.SphereGeometry(0.05, 7, 6), mats.luce);
    this.luce.position.set(0.34, 1.32, -2.24);
    this.alone = new THREE.Sprite(mats.alone);
    this.alone.position.copy(this.luce.position);
    this.root.add(this.luce, this.alone);
    // scia e schiuma attorno allo scafo stanno nel mondo, non sulla barca
    const mk = (righe: number, col: number) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(righe * col * 3), 3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(righe * col * 2), 2).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(righe * col * 4).fill(1), 4).setUsage(THREE.DynamicDrawUsage));
      const idx: number[] = [];
      for (let r = 0; r + 1 < righe; r++) for (let q = 0; q + 1 < col; q++) {
        const a = r * col + q;
        idx.push(a, a + 1, a + col, a + 1, a + col + 1, a + col);
      }
      g.setIndex(idx);
      const m = new THREE.Mesh(g, mats.schiuma);
      m.frustumCulled = false;
      m.renderOrder = 0;
      return m;
    };
    this.scia = mk(N_SCIA, 7);
    this.bordo = mk(25, 3);
    vivo.add(this.scia, this.bordo, this.root);
  }

  mostra(on: boolean) {
    this.root.visible = this.scia.visible = this.bordo.visible = on;
    if (!on) {
      this.S.length = 0;
      this.fresca = true;
    }
  }

  /** punto della barca nel mondo */
  punto(v: THREE.Vector3): THREE.Vector3 {
    return v.applyMatrix4(this.root.matrixWorld);
  }

  scossa(b: number, r: number) {
    this.vb += b;
    this.vr += r;
  }

  aggiorna(m: MareVista, dt: number, t: number, x: number, z: number, f: number, o: { v: number; giro: number; vela: number; remi: number; notte: number; asecco?: number; vogatore: boolean }, spruzzo: (x: number, y: number, z: number, vx: number, vy: number, vz: number) => void) {
    const sx = Math.sin(f), cz = Math.cos(f);
    const P = (a: number, l: number) => pelo(m.mare, x + sx * a + cz * l, z + cz * a - sx * l, t);
    const p = P(1.7, 0), q = P(-1.7, 0), d = P(0, 0.8), s = P(0, -0.8);
    const secco = o.asecco ?? 0;
    // pesa: non copia l'onda, la insegue con una molla (e oltrepassa un poco)
    const wy = ((p + q) / 2) * (1 - secco) + 0.3 * secco;
    const wb = -(p - q) / 3.4 - o.v * 0.012 - Math.max(-0.12, Math.min(0.12, (o.v - this.vPrima) / Math.max(dt, 0.008) / 60));
    const wr = (d - s) / 1.6 + o.giro * Math.min(1, o.v / 4) * 0.16 + secco * 0.24;
    this.vPrima = o.v;
    if (this.fresca) {
      this.y = wy;
      this.beccheggio = wb;
      this.rollio = wr;
      this.vy = this.vb = this.vr = 0;
      this.fresca = false;
      this.aperta = o.vela;
    }
    const n = Math.max(1, Math.min(6, Math.ceil(dt * 120)));
    for (let i = 0; i < n; i++) {
      const e = dt / n;
      this.vy += ((wy - this.y) * 34 - this.vy * 7) * e;
      this.y += this.vy * e;
      this.vb += ((wb - this.beccheggio) * 30 - this.vb * 5) * e;
      this.beccheggio += this.vb * e;
      this.vr += ((wr - this.rollio) * 26 - this.vr * 3.6) * e;
      this.rollio += this.vr * e;
    }
    this.root.position.set(x, this.y, z);
    this.root.rotation.set(this.beccheggio, f, -this.rollio);
    this.root.updateMatrixWorld(true);

    // vela: sale con l'antenna e si gonfia; a riposo è serrata in alto, con le pieghe
    this.aperta += (o.vela - this.aperta) * Math.min(1, dt * 2.2);
    const a = this.aperta, ya = 2.72 + a * 0.3;
    this.antenna.position.set(0, ya, 0.9);
    this.antenna.rotation.set(0, 0, 0.05 + Math.sin(t * 0.9) * 0.012);
    const pos = this.vela.geometry.getAttribute('position') as THREE.BufferAttribute;
    const alta = 0.3 + a * 1.55;
    const batte = Math.sin(t * 7.3) * 0.03 + Math.sin(t * 11.9) * 0.02;
    for (let j = 0; j < VY; j++)
      for (let i = 0; i < VX; i++) {
        const u = i / (VX - 1), w = j / (VY - 1);
        const cx = (u - 0.5) * (2.1 - w * 0.14 * a);
        const pancia = Math.sin(u * Math.PI) * Math.sin(Math.min(1, w * 1.08) * Math.PI * 0.82);
        const pieghe = (1 - a) * (Math.sin(u * 28 + j) * 0.05 + (j % 2 ? 0.05 : -0.02));
        const wv = Math.sin(t * 5 + u * 6 + w * 4) * 0.02 * a;
        pos.setXYZ(j * VX + i, cx, ya - 0.05 - w * alta + Math.sin(u * Math.PI) * w * 0.12 * a - Math.abs(u - 0.5) * 0.09, 0.93 + pancia * (0.62 + batte) * a + pieghe + wv);
      }
    pos.needsUpdate = true;
    // con la prua verso chi guarda la vela coprirebbe chi voga: si fa più leggera
    this.velaMat.opacity += (1 - 0.55 * a * Math.max(0, Math.min(1, cz * 1.8 - 0.5)) - this.velaMat.opacity) * Math.min(1, dt * 3);
    this.vela.geometry.computeVertexNormals();
    const fp = this.fiamma.geometry.getAttribute('position') as THREE.BufferAttribute;
    const vento = 0.55 + a * 0.45;
    for (let i = 0; i < 7; i++) {
      const k = i / 6;
      const zz = 0.84 + k * 0.72 * vento, xx = Math.sin(t * 6 - k * 5) * 0.12 * k, yy = 3.27 - k * k * 0.3 * (1 - vento) - k * 0.03;
      fp.setXYZ(i, xx, yy + 0.09 * (1 - k * 0.85), zz);
      fp.setXYZ(7 + i, xx, yy - 0.09 * (1 - k * 0.85), zz);
    }
    fp.needsUpdate = true;

    // remi: spinta in avanti con la pala in acqua, ritorno con la pala alta; con la vela piena si alzano
    const forza = o.remi * (1 - a * 0.85);
    this.fase += dt * (2.2 + forza * 2.4) * (forza > 0.04 ? 1 : 0);
    const c = Math.cos(this.fase), sn = Math.sin(this.fase);
    for (let i = 0; i < 2; i++) {
      const l = i ? 1 : -1;
      const [fx, fy, fz] = scafo(1.75, 1);
      const V = this.vA.set(l * (fx + 0.06), fy + 0.3, fz + 0.02);
      // impugnature davanti a chi voga, incrociate; senza vogatore i remi stanno sui banchi
      const H = this.vB;
      if (o.vogatore) H.set(-l * 0.12, 1.02 - sn * 0.13 * forza - (1 - forza) * 0.17, -0.66 + c * 0.3 * forza + (1 - forza) * -0.1 + (i ? 0.05 : 0));
      else H.set(l * 0.42, 0.4, -1.72);
      const r = this.remi[i];
      if (o.vogatore) {
        r.position.copy(H);
        r.lookAt(this.punto(V));
      } else {
        r.position.set(l * 0.52, 0.42, -1.75);
        r.rotation.set(-0.02, l * 0.05, 0);
      }
      // la pala entra ed esce: gocce a ogni bracciata
      if (o.vogatore && forza > 0.3 && sn < 0 && this.sPrima[i] >= 0) {
        const b = this.punto(this.vC.set(l * 1.95, -0.05, 0.1 + c * -0.6));
        for (let k = 0; k < 4; k++) spruzzo(b.x, b.y + 0.1, b.z, (Math.random() - 0.5) * 1.2, 1 + Math.random() * 0.9, (Math.random() - 0.5) * 1.2);
      }
      this.sPrima[i] = sn;
    }
    this.vigore = forza;
    // lanterna: di notte ha il suo alone
    this.alone.visible = o.notte > 0.12;
    this.alone.scale.setScalar(0.9 + o.notte * 0.9 + Math.sin(t * 9) * 0.04);

    this.fiammaScia(m, dt, t, x, z, f, o.v, secco);
    // baffi di prua: spruzzi quando corre o quando batte sull'onda
    if (!secco && o.v > 3.4 && Math.random() < (o.v - 3) * 0.22 + Math.max(0, this.vb) * 0.5) {
      const l = Math.random() < 0.5 ? -1 : 1;
      const b = this.punto(this.vC.set(l * 0.35, 0.05, 1.9));
      spruzzo(b.x, b.y + 0.12, b.z, cz * l * (0.8 + Math.random()) + sx * o.v * 0.35, 1 + Math.random() * 1.2, -sx * l * (0.8 + Math.random()) + cz * o.v * 0.35);
    }
  }
  private vA = new THREE.Vector3();
  private vB = new THREE.Vector3();
  private vC = new THREE.Vector3();
  private sPrima = [1, 1];
  vigore = 0;

  private fiammaScia(m: MareVista, dt: number, t: number, x: number, z: number, f: number, v: number, secco: number) {
    const S = this.S;
    for (const p of S) p.t += dt;
    const px = x - Math.sin(f) * 1.7, pz = z - Math.cos(f) * 1.7;
    const last = S[0];
    if (!last || Math.hypot(last.x - px, last.z - pz) > 0.34) {
      if (last && Math.hypot(last.x - px, last.z - pz) > 6) S.length = 0;
      S.unshift({ x: px, z: pz, a: f, f: Math.min(1, v / 5), t: 0 });
      if (S.length > N_SCIA) S.length = N_SCIA;
    }
    const g = this.scia.geometry;
    const pos = g.getAttribute('position') as THREE.BufferAttribute, uv = g.getAttribute('uv') as THREE.BufferAttribute, col = g.getAttribute('color') as THREE.BufferAttribute;
    let vivi = 0;
    let lung = 0;
    for (let i = 0; i < N_SCIA; i++) {
      const p = S[Math.min(i, S.length - 1)];
      if (i && i < S.length) lung += Math.hypot(p.x - S[i - 1].x, p.z - S[i - 1].z);
      const eta = p.t;
      const forza = i >= S.length - 1 ? 0 : p.f * Math.max(0, 1 - eta / 4.2) * Math.min(1, i / 1.5);
      if (forza > 0.01) vivi++;
      const w = 0.5 + eta * 0.62;
      const nx = Math.cos(p.a), nz = -Math.sin(p.a);
      const L = [-w - 0.24, -w, -w + 0.3, 0, w - 0.3, w, w + 0.24];
      const A = [0, 1, 0.22, 0.75 * Math.max(0, 1 - eta / 1.7), 0.22, 1, 0];
      for (let k = 0; k < 7; k++) {
        const q = i * 7 + k;
        const X = p.x + nx * L[k], Z = p.z + nz * L[k];
        pos.setXYZ(q, X, pelo(m.mare, X, Z, t) + 0.035, Z);
        uv.setXY(q, L[k] * 0.36, lung * 0.36 + 3);
        col.setW(q, forza * A[k]);
      }
    }
    this.scia.visible = this.root.visible && vivi > 1;
    if (this.scia.visible) pos.needsUpdate = uv.needsUpdate = col.needsUpdate = true;
    // schiuma lungo lo scafo: tiene insieme barca e acqua anche da ferma
    const b = this.bordo.geometry;
    const bp = b.getAttribute('position') as THREE.BufferAttribute, bu = b.getAttribute('uv') as THREE.BufferAttribute, bc = b.getAttribute('color') as THREE.BufferAttribute;
    const n = SEZ.length - 1;
    const forza = (0.34 + Math.min(1, v / 4.5) * 0.6) * (1 - secco);
    for (let k = 0; k < 25; k++) {
      const u = k < 13 ? k / 12 : (24 - k) / 12, l = k < 13 ? 1 : -1;
      const i = u * n * 0.965;
      const [, , sz] = scafo(i, 1);
      const w0 = largo(i, 0) * l;
      for (let e = 0; e < 3; e++) {
        const w = w0 + l * [-0.06, 0.12, 0.34 + 0.12 * Math.min(1, v / 5)][e];
        const zz = sz + (u > 0.9 ? 0.06 * e : u < 0.05 ? -0.1 * e : 0);
        const X = x + Math.cos(f) * w + Math.sin(f) * zz, Z = z - Math.sin(f) * w + Math.cos(f) * zz;
        const q = k * 3 + e;
        bp.setXYZ(q, X, pelo(m.mare, X, Z, t) + 0.03, Z);
        bu.setXY(q, e * 0.12 + 0.2, u * 1.6 * l + t * 0.05 - (v > 0.5 ? t * v * 0.12 : 0));
        bc.setW(q, forza * [0.9, 0.75, 0][e] * (0.75 + 0.25 * Math.sin(t * 1.7 + k)));
      }
    }
    this.bordo.visible = this.root.visible && secco < 0.95;
    bp.needsUpdate = bu.needsUpdate = bc.needsUpdate = true;
  }
}

interface Mats {
  coperchio: THREE.Material;
  vela: THREE.Material;
  stoffa: THREE.Material;
  luce: THREE.Material;
  alone: THREE.SpriteMaterial;
  schiuma: THREE.MeshBasicMaterial;
}

export interface BarcaFx {
  spruzzo(x: number, y: number, z: number, vx: number, vy: number, vz: number): void;
}

/** Barca lasciata a riva: `mia` no se è dell'amico; `asecco` 1 = tirata sulla spiaggia, rotta. */
export interface Ferma extends Ormeggio {
  chiave: string;
  asecco?: number;
}

const HERO_Y = 0.055;

const POSATE = new WeakMap<THREE.Object3D, { da: THREE.Object3D; p: THREE.Vector3; r: THREE.Euler; s: THREE.Vector3; giu: THREE.Vector3 }>();
/** Ai remi servono le mani: arma e scudo stanno coricati sul fondo, ai lati di chi voga, e tornano in mano sbarcando. */
export function posaArmi(rig: Rig, giu: boolean) {
  (rig.mani ?? []).forEach((o, i) => {
    const era = POSATE.get(o);
    if (!era && !o.parent) return;
    const prima = era ?? { da: o.parent!, p: o.position.clone(), r: o.rotation.clone(), s: o.scale.clone(), giu: new THREE.Vector3() };
    if (!giu) {
      if (!era) return;
      era.da.add(o);
      o.position.copy(era.p);
      o.rotation.copy(era.r);
      o.scale.copy(era.s);
      POSATE.delete(o);
      return;
    }
    // punta in avanti e lama di piatto; lo scudo a faccia in su
    o.rotation.set(-Math.PI / 2, i ? 0 : Math.PI / 2, 0);
    if (era) {
      // le armi lunghe vengono rimesse in mano a ogni posa (tieniAsta)
      o.position.copy(era.giu);
      return;
    }
    const k = rig.body.scale.z;
    o.scale.multiplyScalar(k);
    o.position.set(0, 0, 0);
    o.removeFromParent();
    const b = new THREE.Box3().setFromObject(o);
    o.position.set((i ? -0.4 : 0.4) - (b.min.x + b.max.x) / 2, 0.05 - b.min.y, 0.12 - b.min.z);
    prima.giu.copy(o.position);
    POSATE.set(o, prima);
    rig.root.add(o);
  });
}

export class BarcheVista {
  private mats: Mats;
  private pool: Barca[] = [];
  private attive = new Map<string, Barca>();
  /** barche ferme da disegnare: le decide src/isole.ts */
  ferme: Ferma[] = [];
  notte = 0;
  /** quanto l'eroe è in barca (morbido): la camera si allarga */
  camK = 0;
  private salti = new Map<number, number>();

  constructor(private mare: MareVista, private fx: BarcaFx) {
    const steady = <T extends THREE.Material>(m: T) => {
      m.userData.steady = true;
      return m;
    };
    this.mats = {
      coperchio: steady(new THREE.MeshBasicMaterial({ colorWrite: false })),
      vela: steady(new THREE.MeshStandardMaterial({ map: velaTex(), roughness: 0.95, side: THREE.DoubleSide, emissive: '#fff2d8', emissiveIntensity: 0.12, transparent: true })),
      stoffa: steady(new THREE.MeshStandardMaterial({ color: '#c8483a', roughness: 0.95, side: THREE.DoubleSide, map: velaBianca() })),
      luce: steady(new THREE.MeshBasicMaterial({ color: '#ffd890', toneMapped: false })),
      alone: steady(new THREE.SpriteMaterial({ map: glowTex(), color: '#ffb35a', transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })),
      schiuma: steady(new THREE.MeshBasicMaterial({ map: schiumaTex(), vertexColors: true, transparent: true, depthWrite: false })),
    };
    for (let i = 0; i < 3; i++) {
      const b = new Barca(mare.vivo, this.mats);
      b.mostra(false);
      this.pool.push(b);
    }
  }

  private prendi(k: string): Barca {
    let b = this.attive.get(k);
    if (b) return b;
    b = this.pool.pop() ?? new Barca(this.mare.vivo, this.mats);
    b.chiave = k;
    b.fresca = true;
    b.mostra(true);
    this.attive.set(k, b);
    return b;
  }

  /** la barca che si sta salendo o lasciando sussulta */
  private giro = 0;
  frame(dt: number, t: number, units: readonly Unit[], eroe: Unit, cx: number, cz: number, luce: THREE.Color) {
    this.giro++;
    this.camK += ((eroe.nave ? 1 : 0) - this.camK) * Math.min(1, dt * 1.6);
    this.mats.schiuma.color.copy(luce);
    if (!this.mare.vicino) return;
    const visto = (x: number, z: number) => Math.abs(x - cx) < 32 && Math.abs(z - cz) < 28;
    for (const u of units) {
      const n = u.nave;
      if (u.kind !== 'eroe' || !n || u.dead) continue;
      const k = `n${n.di}`;
      const gia = this.attive.get(k);
      if (gia?.vista === this.giro) continue;
      // la barca segue chi tiene il timone; chi è rimasto da solo la tiene lui
      const cap = units.find((q) => q.kind === 'eroe' && !q.dead && q.nave?.di === n.di && !this.ospite(q)) ?? u;
      const b0 = barcaDi(cap);
      if (!visto(b0.x, b0.z)) continue;
      const b = this.prendi(k);
      b.vista = this.giro;
      const c = cap.nave!;
      const guida = units.some((q) => q.nave && q.nave.di === n.di && q.nave.st === 'bordo');
      // salto a bordo: quando i piedi toccano, la barca affonda e rolla
      const fase = n.st === 'sale' ? n.t : n.st === 'scende' ? 2 + n.t : 1;
      const prima = this.salti.get(u.id) ?? 1;
      if (prima < 0.95 && fase >= 0.95 && fase <= 1) b.scossa(0.35, 0.9);
      if (prima === 1 && fase >= 2) b.scossa(-0.4, -0.8);
      this.salti.set(u.id, fase);
      b.aggiorna(this.mare, dt, t, b0.x, b0.z, b0.f, { v: c.v, giro: c.giro, vela: c.vela, remi: c.remi, notte: this.notte, vogatore: guida }, this.fx.spruzzo);
    }
    for (const f of this.ferme) {
      if (!visto(f.x, f.z) || this.attive.get(f.chiave)?.vista === this.giro) continue;
      const b = this.prendi(f.chiave);
      b.vista = this.giro;
      b.aggiorna(this.mare, dt, t, f.x, f.z, f.f, { v: 0, giro: 0, vela: 0, remi: 0, notte: this.notte, asecco: f.asecco, vogatore: false }, this.fx.spruzzo);
    }
    for (const [k, b] of this.attive)
      if (b.vista !== this.giro) {
        b.mostra(false);
        this.attive.delete(k);
        this.pool.push(b);
      }
  }

  private p = new THREE.Vector3();
  /**
   * Mette chi è a bordo al suo posto (da chiamare dopo l'animazione): in piedi ai remi a poppa, seduto
   * sul banco se è ospite, a mezz'aria mentre salta. Il compagno sta accucciato sulla prua.
   */
  siedi(u: Unit, rig: Rig, t: number, capo?: Unit) {
    const n = u.nave ?? capo?.nave;
    if (!n) return;
    const b = this.attive.get(`n${n.di}`);
    if (!b) return;
    const pet = u.kind === 'compagno';
    const ospite = !pet && this.ospite(u);
    const sede = pet ? this.p.set(0, 0.5, 1.45) : ospite ? this.p.set(0, 0.36, 0.2) : this.p.set(0, HERO_Y, -1.12);
    const mondo = b.punto(sede);
    if (pet || n.st === 'bordo') {
      rig.root.position.copy(mondo);
      rig.root.quaternion.copy(b.root.quaternion);
    } else {
      posaArmi(rig, false);
      // il salto: un arco dalla riva al posto, raccolti a metà e molleggiati all'arrivo
      const k = Math.min(1, n.t), e = k * k * (3 - 2 * k);
      const v = n.st === 'sale' ? e : 1 - e;
      const tx = n.ax, tz = n.az;
      rig.root.rotation.set(0, u.face, 0);
      rig.root.position.set(tx + (mondo.x - tx) * v, mondo.y * v + Math.sin(k * Math.PI) * 0.85, tz + (mondo.z - tz) * v);
      const sq = k > 0.86 ? 1 - Math.sin(((k - 0.86) / 0.14) * Math.PI) * 0.14 : 1 + Math.sin(k * Math.PI) * 0.08;
      rig.body.scale.set(rig.body.scale.x / Math.sqrt(sq), rig.body.scale.y * sq, rig.body.scale.z / Math.sqrt(sq));
      const r = Math.sin(k * Math.PI);
      if (rig.legL) rig.legL.rotation.x = -1.0 * r;
      if (rig.legR) rig.legR.rotation.x = 0.55 * r;
      if (rig.armL) rig.armL.rotation.x = -2.2 * r;
      if (rig.armR) rig.armR.rotation.x = -1.8 * r;
      rig.body.rotation.x += 0.25 * r;
      return;
    }
    if (pet) return;
    posaArmi(rig, true);
    if (ospite) {
      if (rig.legL) rig.legL.rotation.x = -1.4;
      if (rig.legR) rig.legR.rotation.x = -1.35;
      rig.body.position.y -= 0.34;
      rig.body.rotation.x = -0.05 + Math.sin(t * 1.6) * 0.03;
      rig.body.rotation.z -= b.root.rotation.z * 0.6;
      if (rig.armL) rig.armL.rotation.x = -0.6;
      if (rig.armR) rig.armR.rotation.x = -0.55;
      return;
    }
    // chi voga: gambe piantate, una avanti; il busto va avanti e indietro coi remi
    const c = Math.cos(b.fase), s = Math.sin(b.fase), f = b.vigore;
    if (rig.legL) rig.legL.rotation.x = -0.34 - c * 0.06 * f;
    if (rig.legR) rig.legR.rotation.x = 0.3 - c * 0.06 * f;
    rig.body.rotation.x = 0.08 + (0.1 + c * 0.17) * f;
    rig.body.rotation.z -= b.root.rotation.z * 0.7;
    const su = -1.02 - c * 0.3 * f + s * 0.12 * f;
    if (rig.armL) {
      rig.armL.rotation.x = su;
      rig.armL.rotation.z = -0.22;
    }
    if (rig.armR) {
      rig.armR.rotation.x = su + 0.06;
      rig.armR.rotation.z = 0.22;
    }
  }
  /** chi non tiene il timone (src/isole.ts sa quale giocatore è ogni eroe) */
  ospite: (u: Unit) => boolean = () => false;

  clear() {
    for (const b of this.attive.values()) {
      b.mostra(false);
      this.pool.push(b);
    }
    this.attive.clear();
    this.salti.clear();
  }

  campioni(): THREE.Object3D[] {
    const g = new THREE.PlaneGeometry(1, 1);
    const gc = g.clone();
    gc.setAttribute('color', new THREE.Float32BufferAttribute(new Array(16).fill(1), 4));
    const v = new THREE.Mesh(g, this.mats.vela);
    v.receiveShadow = false;
    return [new THREE.Mesh(g, this.mats.coperchio), v, new THREE.Mesh(g, this.mats.stoffa), new THREE.Mesh(g, this.mats.luce), new THREE.Mesh(gc, this.mats.schiuma), new THREE.Sprite(this.mats.alone), new THREE.Mesh(scafoGeo(), condivisiMat().solido)];
  }
}

let bianca: THREE.DataTexture | null = null;
/** un pixel bianco: la stoffa liscia usa lo stesso programma della vela */
function velaBianca() {
  if (bianca) return bianca;
  bianca = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat);
  bianca.colorSpace = THREE.SRGBColorSpace;
  bianca.needsUpdate = true;
  return bianca;
}
