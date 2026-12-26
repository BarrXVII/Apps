// Le entrate in scena dei boss: ognuno la sua. Un solo orologio (T, i secondi del copione) muove il
// boss, gli effetti nel mondo, la camera e l'interfaccia (ui/entrata.ts): si può saltare in ogni
// momento, la versione breve è lo stesso copione più svelto, e chi gioca in due vede le stesse cose.
//
//   0,0  stacco: la camera va dove arriverà il boss, che ancora non si vede (solo il Custode è già lì, spento)
//   0,5  la minaccia: torce, rune, bersaglio a terra, filo di seta, nebbia…
//   2,0  l'arrivo: tocca terra (o sorge) e le lastre del pavimento saltano a onda
//   2,4  il ruggito: la camera stringe, tre onde di puntini dalla bocca, nome e barra della vita
//   4,6  si torna a giocare
//
// Tutto quello che si vede è costruito una volta e poi riusato: durante l'entrata non nasce niente.
import * as THREE from 'three';
import type { Rig } from './models';
import type { UniqueStyle } from '../game/uniques';
import { backOut, clamp01, easeInOutSine, easeInQuad, easeOutCubic, easeOutQuad } from './motion';
import { columnGeo, energyTex, glowMat, glowTex, quadGeo, runeTex, spireGeo, streakTex } from './fxtex';
import { creaFiamma } from './fiamma';

export const ARRIVO = 2;
export const RUGGITO = 2.42;
export const FINE = 4.6;
/** quanto dura per chi non l'ha mai vista e per chi la conosce già */
export const SECONDI = { prima: FINE, dopo: 2.3 };

/** come arriva */
type Mossa = 'salto' | 'torce' | 'occhi' | 'rune' | 'filo' | 'sotto' | 'volo' | 'meteora' | 'fiore' | 'schegge' | 'ferro' | 'nebbia';
export interface Copione {
  mossa: Mossa;
  /** quanto si fa buio attorno (0 = pieno giorno) */
  buio: number;
  /** la firma dell'impatto */
  colpo: UniqueStyle;
  /** colori: luce principale, luce chiara, lastre che saltano */
  luce: string;
  chiaro: string;
  lastra: string;
  /** a terra: bersaglio che si stringe, cerchio di rune, ingranaggio */
  segno?: 'mirino' | 'rune' | 'ruota';
  pilastro?: boolean;
  /** la fascia di pericolo che attraversa lo schermo: materiale e scritta */
  fascia?: { tema: 'pietra' | 'ottone' | 'sabbia' | 'ghiaccio' | 'lava'; testo: string };
  suoni: [number, string][];
  /** inquadratura più larga per chi è lungo o alto */
  largo?: number;
}

export const COPIONI: Record<string, Copione> = {
  'boss-ratto': { mossa: 'occhi', buio: 0.9, colpo: 'ossa', luce: '#ff3b2e', chiaro: '#ffd166', lastra: '#5d5348', suoni: [[0.1, 'fruscio'], [0.7, 'passo'], [1.1, 'passo'], [1.5, 'passo'], [2, 'pietra']] },
  'boss-cavaliere': { mossa: 'rune', buio: 0.62, colpo: 'ossa', luce: '#ff3a3a', chiaro: '#ffd9c0', lastra: '#cfc6ae', segno: 'rune', pilastro: true, suoni: [[0.3, 'ossa'], [0.6, 'runa'], [1.6, 'portale'], [2, 'ossa']] },
  'boss-ragno': { mossa: 'filo', buio: 0.7, colpo: 'veleno', luce: '#ff2d6a', chiaro: '#ffe3ee', lastra: '#4b3f52', segno: 'mirino', suoni: [[0.3, 'vento'], [1, 'fruscio'], [2, 'tonfo']] },
  'boss-golem': { mossa: 'meteora', buio: 0.45, colpo: 'fuoco', luce: '#ff7a1a', chiaro: '#ffe08a', lastra: '#4a3a32', segno: 'mirino', fascia: { tema: 'lava', testo: 'PERICOLO' }, suoni: [[0.4, 'tonfo'], [1.4, 'fuoco'], [2, 'esplosione']] },
  'boss-scorpione': { mossa: 'sotto', buio: 0.35, colpo: 'sabbia', luce: '#ffcf4a', chiaro: '#fff0c0', lastra: '#b08a4c', suoni: [[0.3, 'pala'], [0.9, 'pala'], [1.4, 'pala'], [2, 'esplosione']] },
  'boss-wyrm': { mossa: 'volo', buio: 0.4, colpo: 'gelo', luce: '#8fd8ff', chiaro: '#ffffff', lastra: '#a9d3ea', largo: 1.25, fascia: { tema: 'ghiaccio', testo: 'ALI NEL GELO' }, suoni: [[0.3, 'ali'], [1.2, 'vento'], [2, 'gelo']] },
  'boss-spore': { mossa: 'fiore', buio: 0.68, colpo: 'natura', luce: '#5dffa0', chiaro: '#d9ffe6', lastra: '#4c5a3c', largo: 1.15, suoni: [[0.2, 'melma'], [0.7, 'goccia'], [1.1, 'goccia'], [1.5, 'goccia'], [2, 'melma']] },
  'boss-troll': { mossa: 'salto', buio: 0.3, colpo: 'roccia', luce: '#ffb02e', chiaro: '#fff0b8', lastra: '#6d6a5c', segno: 'mirino', fascia: { tema: 'pietra', testo: 'PERICOLO' }, suoni: [[0.35, 'tonfo'], [0.9, 'campana'], [2, 'esplosione']] },
  'boss-cristallo': { mossa: 'schegge', buio: 0.6, colpo: 'stelle', luce: '#b98cff', chiaro: '#f4e8ff', lastra: '#8fb6e0', segno: 'rune', pilastro: true, suoni: [[0.2, 'rovescio'], [0.8, 'runa'], [2, 'gelo']] },
  'boss-verme': { mossa: 'sotto', buio: 0.3, colpo: 'sabbia', luce: '#ffb84a', chiaro: '#ffe9b0', lastra: '#a57c48', largo: 1.38, segno: 'mirino', fascia: { tema: 'sabbia', testo: 'LA TERRA TREMA' }, suoni: [[0.4, 'pietra'], [1, 'pietra'], [2, 'esplosione']] },
  'boss-ares': { mossa: 'torce', buio: 0.93, colpo: 'fuoco', luce: '#ff8a2a', chiaro: '#ffe0a0', lastra: '#5a4438', suoni: [[0.6, 'fuoco'], [0.82, 'fuoco'], [1.04, 'fuoco'], [1.26, 'fuoco'], [2, 'tonfo']] },
  'boss-custode': { mossa: 'ferro', buio: 0.5, colpo: 'acciaio', luce: '#7fe6ff', chiaro: '#eaffff', lastra: '#8a6a3a', segno: 'ruota', fascia: { tema: 'ottone', testo: 'ALLARME' }, suoni: [[0.4, 'ingranaggio'], [0.8, 'campana'], [1.5, 'ingranaggio'], [2, 'martello']] },
  'boss-barru': { mossa: 'nebbia', buio: 0.55, colpo: 'vento', luce: '#cfd8e3', chiaro: '#ffffff', lastra: '#5c6068', suoni: [[0.9, 'tonfo'], [1.45, 'tonfo'], [2, 'tonfo']] },
  'boss-aura': { mossa: 'nebbia', buio: 0.6, colpo: 'sacro', luce: '#ffc52e', chiaro: '#fff0b8', lastra: '#5a4a78', suoni: [[0.6, 'tonfo'], [1.1, 'tonfo'], [1.5, 'tonfo'], [2, 'esplosione']] },
  'boss-vigilio': { mossa: 'rune', buio: 0.8, colpo: 'spettro', luce: '#4dffc0', chiaro: '#e6fff6', lastra: '#3f4a55', segno: 'rune', pilastro: true, suoni: [[0.3, 'runa'], [0.9, 'runa'], [1.6, 'portale'], [2, 'altare']] },
};

export interface EntrataHooks {
  spark(x: number, y: number, z: number, vx: number, vy: number, vz: number, max: number, size: number, color: THREE.Color, g?: number): void;
  impatto(style: UniqueStyle, color: string, x: number, z: number, r: number): void;
  shake(a: number, punch?: number): void;
  suono(s: string): void;
  lowFx(): boolean;
  camera(): THREE.Camera;
}

const N_LASTRE = 34;
const N_PUNTI = 132;
const N_OCCHI = 8;
const N_SCIE = 10;
const N_FUOCHI = 6;
const N_PUNTE = 22;
/** ordine di disegno: il velo del buio, e sopra quello che fa luce */
const VELO = 60;

const caso = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const tra = (T: number, a: number, b: number) => clamp01((T - a) / (b - a));

function tela(w: number, h: number, disegna: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  disegna(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.userData.shared = true;
  return t;
}

/** il buio: pieno ai bordi, un filo più rado al centro */
const veloTex = () =>
  tela(64, 64, (g) => {
    const r = g.createRadialGradient(32, 32, 4, 32, 32, 40);
    r.addColorStop(0, 'rgba(255,255,255,0.86)');
    r.addColorStop(0.55, 'rgba(255,255,255,0.95)');
    r.addColorStop(1, 'rgba(255,255,255,1)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
  });

/** il bersaglio a terra: anello di tacche scheggiate, quattro ganci d'angolo, punte verso il centro */
const mirinoTex = () =>
  tela(128, 128, (g) => {
    g.translate(64, 64);
    g.fillStyle = '#fff';
    for (let i = 0; i < 28; i++) {
      if (i % 7 === 3) continue;
      const a = (i / 28) * Math.PI * 2;
      g.save();
      g.rotate(a);
      const l = 3 + caso(i) * 3;
      g.fillRect(44 - caso(i + 9) * 2, -l / 2, 4, l);
      g.restore();
    }
    for (let k = 0; k < 4; k++) {
      g.save();
      g.rotate((k * Math.PI) / 2 + Math.PI / 4);
      // gancio d'angolo, spezzato
      g.beginPath();
      g.moveTo(62, 0);
      g.lineTo(50, -13);
      g.lineTo(53, -15);
      g.lineTo(57, -10);
      g.lineTo(58, 0);
      g.lineTo(57, 9);
      g.lineTo(53, 15);
      g.lineTo(50, 13);
      g.fill();
      g.restore();
      g.save();
      g.rotate((k * Math.PI) / 2);
      g.beginPath();
      g.moveTo(40, -5);
      g.lineTo(26, 0);
      g.lineTo(40, 5);
      g.lineTo(36, 0);
      g.fill();
      g.restore();
    }
    g.globalAlpha = 0.5;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      g.fillRect(Math.cos(a) * 20 - 1, Math.sin(a) * 20 - 1, 2, 2);
    }
  });

/** la grande ruota di Ottone: corona dentata, razze, tacche d'orologio */
const ruotaTex = () =>
  tela(128, 128, (g) => {
    g.translate(64, 64);
    g.strokeStyle = g.fillStyle = '#fff';
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const r = i % 4 < 2 ? 61 : 54;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.stroke();
    g.lineWidth = 1.5;
    for (const r of [47, 18]) {
      g.beginPath();
      g.arc(0, 0, r, 0, Math.PI * 2);
      g.stroke();
    }
    for (let i = 0; i < 6; i++) {
      g.save();
      g.rotate((i / 6) * Math.PI * 2);
      g.beginPath();
      g.moveTo(18, -4);
      g.lineTo(46, -7);
      g.moveTo(18, 4);
      g.lineTo(46, 7);
      g.stroke();
      g.restore();
    }
    for (let i = 0; i < 24; i++) {
      g.save();
      g.rotate((i / 24) * Math.PI * 2);
      g.fillRect(i % 6 ? 42 : 37, -0.8, i % 6 ? 3 : 8, 1.6);
      g.restore();
    }
    g.globalAlpha = 0.35;
    g.beginPath();
    g.arc(0, 0, 7, 0, Math.PI * 2);
    g.fill();
  });

/** due occhi socchiusi */
const occhioTex = () =>
  tela(32, 32, (g) => {
    const r = g.createRadialGradient(16, 16, 1, 16, 16, 15);
    r.addColorStop(0, 'rgba(255,255,255,0.55)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(5, 12);
    g.quadraticCurveTo(17, 8, 27, 18);
    g.quadraticCurveTo(15, 23, 5, 12);
    g.fill();
  });

/** una lastra del pavimento: prisma storto, facce piatte, mai uguale a un cubo */
function lastraGeo(seme: number): THREE.BufferGeometry {
  const n = 6;
  const su: THREE.Vector3[] = [];
  const giu: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (caso(seme + i) - 0.5) * 0.5;
    const r = 0.72 + caso(seme + i * 3.3) * 0.4;
    su.push(new THREE.Vector3(Math.cos(a) * r, 0.12 + caso(seme + i * 7) * 0.12, Math.sin(a) * r * 0.78));
    giu.push(new THREE.Vector3(Math.cos(a) * r * 0.62, -0.3 - caso(seme + i * 5) * 0.28, Math.sin(a) * r * 0.5));
  }
  const p: number[] = [];
  const t = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
  const cima = new THREE.Vector3(0.08, 0.27, -0.05);
  const fondo = new THREE.Vector3(0, -0.62, 0.04);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    t(cima, su[j], su[i]);
    t(su[i], su[j], giu[i]);
    t(su[j], giu[j], giu[i]);
    t(giu[i], giu[j], fondo);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.computeVertexNormals();
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2).map((_, i) => p[Math.floor(i / 2) * 3 + (i % 2) * 2] * 0.5 + 0.5), 2));
  return g;
}

/** un fungo storto: gambo sottile e cappello a falde, base sull'origine, alto uno */
function fungoGeo(): THREE.BufferGeometry {
  const p = [[0, 0.98], [0.2, 0.92], [0.36, 0.76], [0.44, 0.58], [0.3, 0.6], [0.1, 0.62], [0.07, 0.3], [0.12, 0]].map(([x, y]) => new THREE.Vector2(x, y));
  const g = new THREE.LatheGeometry(p.reverse(), 7).toNonIndexed();
  const a = g.attributes.position;
  // cappello viola a macchie di menta e gambo chiaro, come la madre
  const c = new Float32Array(a.count * 3);
  const col = new THREE.Color();
  for (let i = 0; i < a.count; i += 3) {
    const y = (a.getY(i) + a.getY(i + 1) + a.getY(i + 2)) / 3;
    const f = i / 3;
    col.set(y < 0.56 ? '#b9ad92' : y < 0.63 ? '#4a2a5e' : caso(f * 3.3) > 0.74 ? '#8fe8b4' : caso(f * 1.7) > 0.5 ? '#6f35a8' : '#5b2890');
    for (let j = 0; j < 3; j++) col.toArray(c, (i + j) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  for (let i = 0; i < a.count; i++) a.setX(i, a.getX(i) + a.getY(i) ** 2 * 0.14);
  g.computeVertexNormals();
  return g;
}

/** un braciere low poly: tre piedi storti, coppa di ferro, braci (un pezzo solo, colori ai vertici) */
function braciereGeo(): THREE.BufferGeometry {
  const p: number[] = [];
  const c: number[] = [];
  const col = new THREE.Color();
  const pezzo = (g: THREE.BufferGeometry, colore: string, m: THREE.Matrix4) => {
    const q = (g.index ? g.toNonIndexed() : g).applyMatrix4(m);
    const a = q.attributes.position;
    col.set(colore);
    for (let i = 0; i < a.count; i++) {
      p.push(a.getX(i), a.getY(i), a.getZ(i));
      c.push(col.r, col.g, col.b);
    }
  };
  const M = (x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(1, 1, 1));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    pezzo(new THREE.CylinderGeometry(0.05, 0.085, 1.05, 5), '#2b2622', M(Math.cos(a) * 0.2, 0.5, Math.sin(a) * 0.2, 0.22 * Math.sin(-a), 0, 0.22 * Math.cos(a)));
  }
  pezzo(new THREE.CylinderGeometry(0.42, 0.2, 0.3, 7), '#3a322b', M(0, 1.12, 0));
  pezzo(new THREE.CylinderGeometry(0.47, 0.43, 0.08, 7), '#6a5136', M(0, 1.28, 0));
  for (let i = 0; i < 5; i++) pezzo(new THREE.DodecahedronGeometry(0.13 + caso(i) * 0.05), i % 2 ? '#1a1412' : '#7a2c10', M((caso(i) - 0.5) * 0.46, 1.32, (caso(i + 4) - 0.5) * 0.46));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}

/** pietre, cristalli, funghi e bracieri: un solo shader per tutti (istanze, colori ai vertici, niente uv) */
function solido(luce = false): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ flatShading: true, vertexColors: true, roughness: luce ? 0.6 : 0.95, transparent: true, emissive: luce ? '#ffffff' : '#000000', emissiveIntensity: 0.05 });
  m.userData.steady = true;
  return m;
}

/** colori ai vertici bianchi se la forma non ne ha */
function conColori(g: THREE.BufferGeometry, uv = false): THREE.BufferGeometry {
  if (!uv) g.deleteAttribute('uv');
  if (!g.attributes.color) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
  return g;
}

export class Entrate {
  /** l'entrata in corso */
  ora: { id: number; def: string; c: Copione; x: number; z: number; T: number; t: number; secs: number; calm: boolean; h: number; r: number; sc: number; su: (T: number, t: number) => void } | null = null;
  /** ingrandimento della camera (1 = normale) */
  zoom = 1;
  /** quanto la camera si abbassa per vedere i volti (0..1) */
  basso = 0;

  private g = new THREE.Group();
  private velo: THREE.Mesh;
  private segno: THREE.Mesh;
  private rune: THREE.Mesh;
  private runeGeo: THREE.CircleGeometry;
  private ruota: THREE.Mesh;
  private ombra: THREE.Mesh;
  private lastre: THREE.InstancedMesh;
  private punte: THREE.InstancedMesh;
  private funghi: THREE.InstancedMesh;
  private punti: THREE.InstancedMesh;
  private pilastro: THREE.Mesh;
  private pilastro2: THREE.Mesh;
  private occhi: THREE.Mesh[] = [];
  private fuochi: { g: THREE.Group; f: THREE.Mesh; terra: THREE.Mesh; alone: THREE.Mesh }[] = [];
  private scie: THREE.Mesh[] = [];
  private filo: THREE.Mesh;
  private fatti = new Set<string>();
  private m4 = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private v = new THREE.Vector3();
  private s = new THREE.Vector3();
  private bocca = new THREE.Vector3();
  private col = { luce: new THREE.Color(), chiaro: new THREE.Color(), lastra: new THREE.Color(), terra: new THREE.Color('#8a7f6c'), nebbia: new THREE.Color('#8b95a3'), tmp: new THREE.Color() };
  private polvere = 0;

  constructor(scene: THREE.Scene, private hooks: EntrataHooks) {
    const disc = () => new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
    const mk = (geo: THREE.BufferGeometry, mat: THREE.Material, ord = VELO + 1) => {
      const m = new THREE.Mesh(geo, mat);
      m.renderOrder = ord;
      m.frustumCulled = false;
      m.visible = false;
      this.g.add(m);
      return m;
    };
    const vm = new THREE.MeshBasicMaterial({ map: veloTex(), color: '#05030a', transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false, side: THREE.DoubleSide });
    vm.userData.steady = true;
    this.velo = mk(quadGeo(), vm, VELO);
    this.segno = mk(disc(), glowMat(mirinoTex(), '#fff'));
    this.runeGeo = new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2) as THREE.CircleGeometry;
    this.rune = mk(this.runeGeo, glowMat(runeTex(), '#fff'));
    this.ruota = mk(disc(), glowMat(ruotaTex(), '#fff'));
    const om = new THREE.MeshBasicMaterial({ map: glowTex(), color: '#000000', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    om.userData.steady = true;
    this.ombra = mk(disc(), om, 3);
    const ist = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number, ord = 0) => {
      const m = new THREE.InstancedMesh(geo, mat, n);
      m.setColorAt(0, new THREE.Color('#fff'));
      m.count = 0;
      m.renderOrder = ord;
      m.frustumCulled = false;
      m.visible = false;
      this.g.add(m);
      return m;
    };
    this.lastre = ist(conColori(lastraGeo(3)), solido(), N_LASTRE);
    this.punte = ist(conColori(spireGeo(0.34, 1, 5)), solido(true), N_PUNTE, VELO + 1);
    this.funghi = ist(conColori(fungoGeo()), solido(true), N_PUNTE, VELO + 1);
    this.punti = ist(conColori(quadGeo().clone(), true), glowMat(glowTex(), '#fff', 1, { vertexColors: true }), N_PUNTI, VELO + 3);
    // istanza sola: stesso shader dei punti di luce
    const una = (geo: THREE.BufferGeometry, mat: THREE.Material, ord = VELO + 1) => {
      const m = ist(geo, mat, 1, ord);
      m.setMatrixAt(0, this.m4.identity());
      m.count = 1;
      return m;
    };
    this.pilastro = una(columnGeo(0.8, 1, 1), glowMat(energyTex(), '#fff', 1, { vertexColors: true }));
    this.pilastro2 = una(columnGeo(0.8, 1, 1), glowMat(glowTex(), '#fff', 1, { vertexColors: true }));
    const ot = occhioTex();
    for (let i = 0; i < N_OCCHI * 2; i++) this.occhi.push(mk(quadGeo(), glowMat(ot, '#fff', 1, { depthTest: false }), VELO + 2));
    const bg = braciereGeo();
    const bm = solido();
    for (let i = 0; i < N_FUOCHI; i++) {
      const gr = new THREE.Group();
      const br = una(bg, bm, 0);
      br.visible = true;
      gr.add(br);
      const f = creaFiamma('#ff8a2a', 2.4, true);
      f.position.y = 1.5;
      f.renderOrder = VELO + 2;
      const terra = new THREE.Mesh(disc(), glowMat(glowTex(), '#fff'));
      terra.position.y = 0.05;
      terra.renderOrder = VELO + 1;
      const alone = new THREE.Mesh(quadGeo(), glowMat(glowTex(), '#fff'));
      alone.position.y = 1.7;
      alone.renderOrder = VELO + 1;
      gr.add(f, terra, alone);
      gr.visible = false;
      this.g.add(gr);
      this.fuochi.push({ g: gr, f, terra, alone });
    }
    for (let i = 0; i < N_SCIE; i++) this.scie.push(mk(quadGeo(), glowMat(streakTex(), '#fff'), VELO + 2));
    this.filo = mk(quadGeo(), glowMat(streakTex(), '#fff'), VELO + 1);
    this.g.visible = false;
    scene.add(this.g);
  }

  /** un esemplare di ogni cosa, per preparare gli shader prima di giocare */
  warmObjects(): THREE.Object3D[] {
    const out: THREE.Object3D[] = [];
    const visti = new Set<string>();
    this.g.traverse((o) => {
      const m = o as THREE.InstancedMesh;
      if (!m.material) return;
      const k = `${(m.material as THREE.Material).uuid}`;
      if (visti.has(k)) return;
      visti.add(k);
      const geo = m.geometry.clone();
      const c = m.isInstancedMesh ? new THREE.InstancedMesh(geo, m.material, 1) : new THREE.Mesh(geo, m.material);
      if (m.isInstancedMesh) {
        (c as THREE.InstancedMesh).setMatrixAt(0, new THREE.Matrix4());
        (c as THREE.InstancedMesh).setColorAt(0, new THREE.Color('#fff'));
      }
      out.push(c);
    });
    return out;
  }

  inizia(o: { id: number; def: string; x: number; z: number; secs: number; calm: boolean; alto: number; r: number; scala: number; su: (T: number, t: number) => void }) {
    const c = COPIONI[o.def] ?? COPIONI['boss-troll'];
    this.finisci();
    this.ora = { id: o.id, def: o.def, c, x: o.x, z: o.z, T: 0, t: 0, secs: o.secs, calm: o.calm, h: o.alto, r: Math.max(1, o.r), sc: o.scala, su: o.su };
    this.g.position.set(0, 0, 0);
    this.g.visible = true;
    this.fatti.clear();
    this.polvere = 0;
    this.bocca.set(o.x, o.alto * 0.75, o.z);
    this.col.luce.set(c.luce);
    this.col.chiaro.set(c.chiaro);
    this.col.lastra.set(c.lastra);
    const L = this.col.luce;
    for (const m of [this.segno, this.rune, this.ruota, this.pilastro, ...this.scie, ...this.occhi]) (m.material as THREE.MeshBasicMaterial).color.copy(L);
    (this.pilastro2.material as THREE.MeshBasicMaterial).color.copy(this.col.chiaro);
    (this.filo.material as THREE.MeshBasicMaterial).color.copy(this.col.chiaro);
    // gli occhi di Ares sono verdi, come i suoi
    if (c.mossa === 'torce') for (const m of this.occhi) (m.material as THREE.MeshBasicMaterial).color.set('#c8ff4a');
    for (const f of this.fuochi) {
      (f.f.material as THREE.MeshBasicMaterial).color.copy(L);
      (f.terra.material as THREE.MeshBasicMaterial).color.copy(L);
      (f.alone.material as THREE.MeshBasicMaterial).color.copy(L);
    }
    // le lastre: tre giri attorno a dove cade, sfumature diverse
    for (let i = 0; i < N_LASTRE; i++) this.lastre.setColorAt(i, this.col.tmp.copy(this.col.lastra).multiplyScalar(0.75 + caso(i * 2.7) * 0.5));
    this.lastre.instanceColor!.needsUpdate = true;
    for (const m of [this.punte, this.funghi]) {
      for (let i = 0; i < N_PUNTE; i++) {
        if (m === this.funghi) this.col.tmp.setScalar(0.6 + caso(i * 9.7) * 0.4);
        else this.col.tmp.copy(this.col.luce).lerp(this.col.chiaro, caso(i * 5.1) * 0.4).multiplyScalar(0.7);
        m.setColorAt(i, this.col.tmp);
      }
      m.instanceColor!.needsUpdate = true;
    }
  }

  /** via tutto, anche a metà */
  finisci() {
    if (!this.ora) return;
    this.ora = null;
    this.g.visible = false;
    for (const m of this.g.children) m.visible = false;
  }

  /**
   * Un boss che non è ancora entrato in scena non si vede, nemmeno da lontano: lo svela l'entrata.
   * Il Custode sta lì spento, come una statua; Barrù cammina per la valle e lo si vede arrivare.
   */
  attesa(def: string): boolean {
    const c = COPIONI[def];
    return !!c && c.mossa !== 'ferro' && c.mossa !== 'nebbia';
  }

  /** quale boss sta entrando, e se in questo momento non si deve vedere */
  nascosto(id: number): boolean {
    const o = this.ora;
    if (!o || o.id !== id) return false;
    const T = o.T;
    switch (o.c.mossa) {
      case 'salto':
      case 'meteora':
        return T < 1.68;
      case 'volo':
        return T < 1.55;
      case 'filo':
        return T < 0.95;
      case 'torce':
        return T < 1.72;
      case 'occhi':
        return T < 1.9;
      case 'nebbia':
        return T < 0.75;
      case 'sotto':
        return T < 1.9;
      case 'rune':
        return T < 1.5;
      case 'fiore':
        return T < 1.55;
      case 'schegge':
        return T < 1.92;
      default:
        return false;
    }
  }

  private una(nome: string, T: number, quando: number, f: () => void) {
    if (T < quando || this.fatti.has(nome)) return;
    this.fatti.add(nome);
    f();
  }

  /** un fotogramma: `dt` in secondi veri */
  frame(dt: number) {
    const o = this.ora;
    this.basso += ((o ? 1 - easeInOutSine(tra(o.T, 4.05, FINE)) : 0) - this.basso) * Math.min(1, dt * 5);
    if (this.basso < 0.002 && !o) this.basso = 0;
    if (!o) {
      // finita (o saltata): la camera torna indietro morbida
      this.zoom += (1 - this.zoom) * Math.min(1, dt * 8);
      if (Math.abs(this.zoom - 1) < 0.002) this.zoom = 1;
      return;
    }
    o.t += dt;
    const breve = o.secs < FINE - 0.5;
    // la breve è lo stesso copione, più svelto e senza il primo pezzo
    const T = (o.T = breve ? 0.7 + (o.t / o.secs) * (FINE - 0.7) : o.t);
    const c = o.c;
    const cam = this.hooks.camera();
    const poco = this.hooks.lowFx();

    // camera: si avvicina, all'arrivo la botta la allarga, col ruggito stringe
    const grande = o.def === 'boss-barru' || o.def === 'boss-aura' ? 1.35 : c.largo ? c.largo : Math.min(1.35, Math.max(1, o.h / 2.75));
    const vicino = 1 - 0.24 * easeInOutSine(tra(T, 0, 0.7));
    const ruggito = easeOutCubic(tra(T, RUGGITO, RUGGITO + 0.35)) * (1 - easeInOutSine(tra(T, 4.05, FINE)));
    const torna = easeInOutSine(tra(T, 4.05, FINE));
    this.zoom = ((vicino + (1 - vicino) * torna) * (1 - 0.05 * ruggito)) * (1 + (grande - 1) * (1 - torna));

    // il buio
    const luceTorce = c.mossa === 'torce' ? this.torceAccese(T) / N_FUOCHI : 0;
    const buio = c.buio * easeOutQuad(tra(T, 0, 0.45)) * (1 - luceTorce * 0.22) * (1 - 0.72 * easeOutQuad(tra(T, ARRIVO - 0.03, ARRIVO + 0.3))) * (1 - tra(T, 3.9, FINE));
    this.velo.visible = buio > 0.01;
    if (this.velo.visible) {
      cam.getWorldDirection(this.v);
      this.velo.position.copy(cam.position).addScaledVector(this.v, 2);
      this.velo.quaternion.copy(cam.quaternion);
      this.velo.scale.setScalar(9);
      (this.velo.material as THREE.MeshBasicMaterial).opacity = buio;
    }

    for (const [i, [q, s]] of c.suoni.entries()) this.una('s' + i, T, q, () => this.hooks.suono(s));
    this.terra(o, T, cam, poco);
    this.minaccia(o, T, cam, dt, poco);

    // l'arrivo
    this.una('arrivo', T, ARRIVO, () => {
      const forte = c.mossa === 'rune' || c.mossa === 'fiore' ? 0.55 : 0.95;
      this.hooks.shake(o.calm ? forte * 0.35 : forte, 0.06);
      this.hooks.impatto(c.colpo, c.luce, o.x, o.z, o.r * 2.1);
      const n = poco ? 18 : 44;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + caso(i) * 0.3;
        const v = 4 + caso(i + 40) * 6;
        this.hooks.spark(o.x + Math.cos(a) * o.r * 0.7, 0.15, o.z + Math.sin(a) * o.r * 0.7, Math.cos(a) * v, 0.8 + caso(i + 80) * 2.6, Math.sin(a) * v, 0.6 + caso(i) * 0.5, 0.14 + caso(i + 9) * 0.12, i % 3 ? this.col.terra : this.col.luce, i % 3 ? 2 : 7);
      }
    });
    this.muoviLastre(o, T, poco);

    // il ruggito
    this.una('ruggito', T, RUGGITO, () => {
      this.hooks.suono(o.def === 'boss-barru' || o.def === 'boss-aura' ? 'barru' : 'ruggito');
      this.hooks.shake(o.calm ? 0.2 : 0.6);
    });
    this.onde(o, T, cam, poco);
    o.su(T, o.t);
  }

  private torceAccese(T: number) {
    let n = 0;
    for (let i = 0; i < N_FUOCHI; i++) if (T > 0.6 + i * 0.19) n++;
    return n;
  }

  /** i segni a terra: bersaglio che si stringe, rune che si disegnano, ingranaggio, ombra che cresce */
  private terra(o: NonNullable<Entrate['ora']>, T: number, cam: THREE.Camera, poco: boolean) {
    void cam;
    void poco;
    const c = o.c;
    const via = 1 - tra(T, ARRIVO, ARRIVO + 0.18);
    const s = this.segno;
    const k = tra(T, 0.7, ARRIVO);
    s.visible = c.segno === 'mirino' && k > 0 && via > 0;
    if (s.visible) {
      // si stringe a scatti sempre più fitti, e gira: quando è chiuso, arriva
      const a = easeInOutSine(k);
      s.position.set(o.x, 0.07, o.z);
      s.scale.setScalar(o.r * (4.6 - 3 * a) * (1 + (1 - via) * 0.8));
      s.rotation.y = -a * 2.6;
      (s.material as THREE.MeshBasicMaterial).opacity = Math.min(1, k * 5) * via * (0.75 + 0.25 * Math.sin(T * 22));
    }
    this.ombra.visible = (c.mossa === 'salto' || c.mossa === 'meteora' || c.mossa === 'filo' || c.mossa === 'volo') && T > 0.4 && T < 2.4;
    if (this.ombra.visible) {
      const q = T < ARRIVO ? easeInQuad(tra(T, 0.8, ARRIVO)) : 1;
      this.ombra.position.set(o.x, 0.055, o.z);
      this.ombra.scale.setScalar(o.r * (0.5 + 1.7 * q));
      (this.ombra.material as THREE.MeshBasicMaterial).opacity = 0.85 * q * (1 - tra(T, 2.1, 2.4));
    }
    const r = this.rune;
    const disegna = easeInOutSine(tra(T, 0.45, 1.55));
    const spegni = 1 - tra(T, 3.2, 3.9);
    r.visible = c.segno === 'rune' && disegna > 0 && spegni > 0;
    if (r.visible) {
      this.runeGeo.setDrawRange(0, Math.floor(disegna * 96) * 3);
      r.position.set(o.x, 0.08, o.z);
      const lampo = tra(T, 1.55, 1.7) * (1 - tra(T, 1.7, 2.2));
      r.scale.setScalar(o.r * 2.7 * (1 + lampo * 0.12));
      r.rotation.y = 0.6 + T * 0.35;
      (r.material as THREE.MeshBasicMaterial).opacity = spegni * (0.8 + lampo * 0.2);
      // la punta che scrive: una scintilla in testa all'arco
      if (disegna < 1 && Math.random() < 0.8) {
        const a = disegna * Math.PI * 2 + r.rotation.y;
        const R = o.r * 2.55;
        this.hooks.spark(o.x + Math.cos(a) * R, 0.12, o.z - Math.sin(a) * R, (Math.random() - 0.5) * 1.5, 1 + Math.random() * 2, (Math.random() - 0.5) * 1.5, 0.5, 0.12, this.col.chiaro, 3);
      }
    }
    const w = this.ruota;
    const gira = tra(T, 0.4, 1);
    w.visible = c.segno === 'ruota' && gira > 0 && spegni > 0;
    if (w.visible) {
      w.position.set(o.x, 0.07, o.z);
      w.scale.setScalar(o.r * 2.5 * backOut(gira, 1.4));
      // gira a scatti, come un orologio
      const q = T * 5;
      w.rotation.y = -(Math.floor(q) + easeOutCubic((q % 1) * 2.4)) * 0.26;
      (w.material as THREE.MeshBasicMaterial).opacity = 0.85 * spegni * gira;
    }
    // il pilastro di luce: si apre di scatto, poi si assottiglia fino a un filo
    const p = tra(T, 1.5, 2.65);
    for (const [i, m] of [this.pilastro, this.pilastro2].entries()) {
      m.visible = !!c.pilastro && p > 0 && p < 1;
      if (!m.visible) continue;
      const apre = easeOutCubic(tra(T, 1.5, 1.72));
      const stringe = 1 - easeInQuad(tra(T, 1.95, 2.65));
      const w2 = o.r * (i ? 0.55 : 1.25) * apre * Math.max(0.03, stringe);
      m.position.set(o.x, 5.5, o.z);
      m.scale.set(w2, 11, w2);
      m.rotation.y = T * (i ? -2 : 1.4);
      (m.material as THREE.MeshBasicMaterial).opacity = (o.calm ? 0.4 : i ? 0.5 : 0.85) * Math.min(1, stringe * 2);
    }
  }

  /** quello che succede prima dell'arrivo, diverso per ogni boss */
  private minaccia(o: NonNullable<Entrate['ora']>, T: number, cam: THREE.Camera, dt: number, poco: boolean) {
    const { c, x, z } = o;
    const R = Math.random;
    const quanti = poco ? 0.5 : 1;
    const via = 1 - tra(T, 3.6, 4.4);
    // ── torce (e bracieri spettrali del Re): si accendono una dopo l'altra, da sinistra a destra ──
    const fuochi = c.mossa === 'torce' || o.def === 'boss-vigilio';
    for (const [i, f] of this.fuochi.entries()) {
      const u = i / (N_FUOCHI - 1) - 0.5;
      const da = c.mossa === 'torce' ? 0.6 + i * 0.19 : 0.5 + i * 0.17;
      f.g.visible = fuochi && via > 0;
      if (!f.g.visible) continue;
      f.g.position.set(x + u * o.r * 6.4, -(1 - via) * 1.6, z - o.r * 1.15 - Math.cos(u * Math.PI) * o.r * 0.95);
      const a = tra(T, da, da + 0.22);
      // la vampata d'accensione, poi il fuoco si posa
      const vamp = a <= 0 ? 0 : backOut(a, 3) * (1 + 0.5 * tra(T, RUGGITO, RUGGITO + 0.15) * (1 - tra(T, RUGGITO + 0.15, 3.2)));
      f.f.visible = f.terra.visible = f.alone.visible = a > 0;
      f.f.scale.setScalar(Math.max(0.01, vamp) * (1 + Math.sin(T * 17 + i * 2) * 0.06));
      f.terra.scale.setScalar(o.r * 1.9 * Math.min(1.2, vamp));
      (f.terra.material as THREE.MeshBasicMaterial).opacity = 0.5 * Math.min(1, a * 2) * via * (c.mossa === 'torce' ? 1 : 0.5);
      f.alone.quaternion.copy(cam.quaternion);
      f.alone.scale.setScalar(3.4 * Math.min(1.25, vamp));
      (f.alone.material as THREE.MeshBasicMaterial).opacity = (c.mossa === 'torce' ? 0.42 : 0.2) * via;
      this.una('fuoco' + i, T, fuochi ? da : 99, () => {
        for (let j = 0; j < 9; j++) this.hooks.spark(f.g.position.x, 1.5, f.g.position.z, (R() - 0.5) * 2.4, 2 + R() * 2.5, (R() - 0.5) * 2.4, 0.5 + R() * 0.4, 0.1, j % 2 ? this.col.luce : this.col.chiaro, 5);
      });
    }

    // ── occhi che si aprono nel buio ──
    const coppie = c.mossa === 'occhi' ? N_OCCHI : c.mossa === 'torce' || c.mossa === 'nebbia' ? 1 : 0;
    const dim = c.mossa === 'occhi' ? 0.3 : 0.62;
    for (let i = 0; i < N_OCCHI; i++) {
      const da = c.mossa === 'occhi' ? 0.5 + i * 0.13 : c.mossa === 'nebbia' ? 0.6 : 1.15;
      const fine = c.mossa === 'occhi' ? 1.78 + caso(i) * 0.1 : c.mossa === 'nebbia' ? 1.55 : 1.74;
      const ap = backOut(tra(T, da, da + 0.16), 2) * (1 - tra(T, fine, fine + 0.08));
      // un battito di palpebre prima dell'attacco
      const bat = Math.abs(T - (da + 0.42 + caso(i + 3) * 0.2)) < 0.05 ? 0.12 : 1;
      const boss = c.mossa !== 'occhi' || i === 0;
      const ang = i * 2.4 + 0.6;
      const d = boss ? 0 : o.r * (1.7 + caso(i) * 1.6);
      for (let l = 0; l < 2; l++) {
        const e = this.occhi[i * 2 + l];
        e.visible = i < coppie && ap > 0.02;
        if (!e.visible) continue;
        const g = dim * (boss ? (c.mossa === 'occhi' ? 1.9 : 1.15) : 0.8 + caso(i + 7) * 0.4);
        this.v.set((l ? 1 : -1) * g * 0.62, 0, 0).applyQuaternion(cam.quaternion);
        const y = boss ? (c.mossa === 'nebbia' ? o.h * 0.84 : o.h * 0.62) : 0.45 + caso(i + 5) * 0.5;
        const passi = c.mossa === 'nebbia' ? -(1 - tra(T, 0.75, ARRIVO)) * 3.2 : c.mossa === 'torce' ? -2.6 : 0;
        e.position.set(x + Math.cos(ang) * d + this.v.x, y + this.v.y, z + (boss ? passi : Math.sin(ang) * d * 0.8) + this.v.z);
        e.quaternion.copy(cam.quaternion);
        e.scale.set(g * (l ? -1 : 1), g * Math.max(0.02, ap * bat), 1);
      }
    }

    // ── scie di chi cade: arancio e oro che si allungano verso l'alto ──
    const cade = c.mossa === 'salto' || c.mossa === 'meteora' || c.mossa === 'volo';
    const giu = (cade && T > 1.66 && T < 2.34) || (c.mossa === 'torce' && T > 1.84 && T < 2.2);
    const p = this.posto(o, T);
    for (const [i, m] of this.scie.entries()) {
      m.visible = giu;
      if (!m.visible) continue;
      const t0 = tra(T, 1.66, 2.34);
      const lato = (i / (N_SCIE - 1) - 0.5) * 2;
      const w = 0.09 + caso(i * 3) * 0.24;
      const lungo = (c.mossa === 'meteora' ? 8 : c.mossa === 'torce' ? 3 : 6) * (0.6 + caso(i) * 0.7) * Math.sin(Math.min(1, t0 * 1.15) * Math.PI);
      const obl = c.mossa === 'volo' ? 0.75 : c.mossa === 'torce' ? 0.5 : 0;
      this.v.set(p.x + lato * o.r * 0.95, p.y + o.h * 0.3 + lungo * 0.5, p.z - 0.3 - caso(i) * 0.6);
      m.position.set(this.v.x + obl * lungo * 0.35, this.v.y, this.v.z);
      m.rotation.set(0, 0, -obl * 0.75);
      m.scale.set(w * (1 - t0 * 0.5), Math.max(0.01, lungo), 1);
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.color.copy(i % 4 === 0 ? this.col.chiaro : this.col.luce);
      mat.opacity = 0.75 * (1 - tra(T, 2, 2.2));
    }

    // ── il filo di seta ──
    this.filo.visible = c.mossa === 'filo' && T > 0.9 && T < 2.1;
    if (this.filo.visible) {
      const tira = tra(T, 0.9, 1.1);
      const base0 = p.y + o.h * 1.05;
      const alto = base0 + 7;
      const base = base0;
      this.filo.position.set(p.x, base + (alto - base) * (1 - tira / 2), z - 0.1);
      this.filo.scale.set(0.05, Math.max(0.1, (alto - base) * tira), 1);
      (this.filo.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - tra(T, 1.95, 2.1));
    }

    // ── cristalli che convergono a spirale, funghi luminosi che spuntano in cerchio ──
    const conv = c.mossa === 'schegge';
    const funghi = c.mossa === 'fiore';
    const ps = conv ? this.punte : this.funghi;
    this.punte.visible = conv && T > 0.32 && T < ARRIVO + 0.05;
    this.funghi.visible = funghi && T > 0.55 && T < 4.4;
    if (ps.visible) {
      const n = poco ? 14 : N_PUNTE;
      ps.count = n;
      for (let i = 0; i < n; i++) {
        const a0 = (i / n) * Math.PI * 2;
        if (conv) {
          const scoppio = easeOutCubic(tra(T, 0.32, 0.75));
          const chiude = easeInQuad(tra(T, 1.05, ARRIVO));
          const d = o.r * (0.3 + (2.6 + caso(i) * 1.4) * scoppio) * (1 - chiude * 0.88);
          const a = a0 + scoppio * 0.4 + chiude * (3 + caso(i + 3) * 1.5) + T * 0.25;
          this.v.set(x + Math.cos(a) * d, 0.4 + caso(i + 6) * o.h * 0.9 * (0.5 + scoppio * 0.5) + Math.sin(T * 3 + i) * 0.1, z + Math.sin(a) * d * 0.9);
          this.e.set(T * (1 + caso(i) * 3) + chiude * 6, a, T * 2 * (caso(i + 1) - 0.5));
          this.s.setScalar((0.55 + caso(i + 2) * 0.75) * (1 - 0.3 * chiude));
        } else {
          // un fungo dopo l'altro, tutt'attorno: spunta con un rimbalzo e si piega verso la madre
          const da = 0.55 + (i / n) * 0.95;
          const su = backOut(tra(T, da, da + 0.2), 2.6) * (1 - tra(T, 3.8, 4.4));
          const d = o.r * (1.7 + caso(i) * 0.9);
          this.v.set(x + Math.cos(a0) * d, 0, z + Math.sin(a0) * d);
          this.e.set(-Math.sin(a0) * 0.3, a0, Math.cos(a0) * 0.3);
          const h = 0.45 + caso(i + 2) ** 2 * 0.75;
          this.s.set(h * Math.max(0.01, su), h * Math.max(0.01, su) ** 1.3, h * Math.max(0.01, su));
          this.una('fungo' + i, T, da, () => {
            for (let j = 0; j < 4; j++) this.hooks.spark(this.v.x, 0.7, this.v.z, (R() - 0.5) * 0.8, 0.9 + R(), (R() - 0.5) * 0.8, 1 + R() * 0.6, 0.12, j % 2 ? this.col.luce : this.col.chiaro, -0.3);
          });
        }
        ps.setMatrixAt(i, this.m4.compose(this.v, this.q.setFromEuler(this.e), this.s));
      }
      ps.instanceMatrix.needsUpdate = true;
    }

    // ── polvere, terra che si gonfia, nebbia: poche particelle, a ritmo fisso ──
    this.polvere += dt;
    while (this.polvere > 0.03) {
      this.polvere -= 0.03;
      if (c.mossa === 'sotto' && T > 0.55 && T < ARRIVO) {
        // la gobba di terra gira attorno e poi punta dritta al centro
        const k = tra(T, 0.6, 1.85);
        const a = k * 7 + 1;
        const d = o.r * 3.4 * (1 - easeInQuad(k));
        for (let j = 0; j < 5 * quanti; j++) this.hooks.spark(x + Math.cos(a) * d + (R() - 0.5) * 0.9, 0.1, z + Math.sin(a) * d * 0.8 + (R() - 0.5) * 0.9, (R() - 0.5) * 2, 2 + R() * 3 + k * 2, (R() - 0.5) * 2, 0.5 + R() * 0.35, 0.17 + R() * 0.16, j % 2 ? this.col.lastra : this.col.terra, 6);
      }
      if ((c.mossa === 'salto' || c.mossa === 'meteora') && T > 1.0 && T < ARRIVO && R() < 0.7) {
        // sassolini che ballano: qualcosa sta per cadere
        const a = R() * 6.28;
        const d = o.r * (0.5 + R() * 2);
        this.hooks.spark(x + Math.cos(a) * d, 0.05, z + Math.sin(a) * d, 0, 1.2 + tra(T, 1, 2) * 2, 0, 0.35, 0.07, this.col.lastra, 9);
      }
      if (c.mossa === 'meteora' && T > 1.66 && T < ARRIVO) for (let j = 0; j < 3 * quanti; j++) this.hooks.spark(p.x + (R() - 0.5) * o.r, p.y + o.h * R(), p.z, (R() - 0.5) * 2, 4 + R() * 4, 0, 0.35 + R() * 0.3, 0.22 + R() * 0.2, j % 2 ? this.col.luce : this.col.chiaro, 0);
      if (c.mossa === 'nebbia' && T < 2.6) for (let j = 0; j < 1.4 * quanti; j++) this.hooks.spark(x + (R() - 0.5) * 10, 0.2 + R() * (R() < 0.3 ? 2.6 : 0.9), z + (R() - 0.7) * 6, (R() - 0.5) * 1.6, 0.1 + R() * 0.3, (R() - 0.5) * 0.4, 0.9 + R() * 0.7, 0.3 + R() * 0.4, this.col.nebbia, 0);
      if (c.mossa === 'ferro' && T > 0.4 && T < 2.3) {
        // sfiati di vapore dalle giunture
        const l = R() < 0.5 ? -1 : 1;
        for (let j = 0; j < 2 * quanti; j++) this.hooks.spark(x + l * o.r * 0.6, o.h * (0.35 + R() * 0.3), z + 0.2, l * (2 + R() * 2.5), 0.5 + R(), (R() - 0.5) * 1, 0.5 + R() * 0.3, 0.16 + R() * 0.12, this.col.nebbia, -0.5);
      }
      if (c.mossa === 'rune' && T > 1.4 && T < 2.5) for (let j = 0; j < 3 * quanti; j++) this.hooks.spark(x + (R() - 0.5) * o.r * 2.6, 0.1, z + (R() - 0.5) * o.r * 2.6, 0, 3 + R() * 4, 0, 0.6 + R() * 0.4, 0.09 + R() * 0.06, j % 2 ? this.col.luce : this.col.chiaro, -1);
      if (c.mossa === 'volo' && T > 0.9 && T < ARRIVO) for (let j = 0; j < 2 * quanti; j++) this.hooks.spark(x + (R() - 0.5) * 10, 3 + R() * 3, z + (R() - 0.5) * 6, -5 - R() * 3, -1, 0.5, 0.8, 0.08 + R() * 0.05, this.col.chiaro, 0.5);
      if (c.mossa === 'occhi' && T > 0.5 && T < 1.9 && R() < 0.4) this.hooks.spark(x + (R() - 0.5) * 7, 0.06, z + (R() - 0.5) * 5, (R() - 0.5) * 3, 0.5, (R() - 0.5) * 2, 0.3, 0.1, this.col.terra, 2);
    }
    // i passi del gigante che esce dalla nebbia
    if (c.mossa === 'nebbia')
      for (const [i, q] of [0.9, 1.45, ARRIVO].entries())
        this.una('passo' + i, T, q, () => {
          this.hooks.shake(o.calm ? 0.12 : 0.3 + i * 0.12);
          for (let j = 0; j < 10 * quanti; j++) this.hooks.spark(p.x + (R() - 0.5), 0.1, p.z + (R() - 0.5), (R() - 0.5) * 5, 1 + R(), (R() - 0.5) * 5, 0.6, 0.2, this.col.terra, 2);
        });
  }

  /** le lastre del pavimento: saltano a onda dal centro, si inclinano verso fuori e restano sconnesse */
  private muoviLastre(o: NonNullable<Entrate['ora']>, T: number, poco: boolean) {
    const m = this.lastre;
    if (o.c.mossa === 'sotto' && T > 0.55 && T < ARRIVO) {
      // qualcosa scava sotto i piedi: il terreno si gonfia al suo passaggio e ricade
      m.visible = true;
      m.count = 26;
      const q = tra(T, 0.6, 1.85);
      for (let i = 0; i < 26; i++) {
        const k = (i + 0.5) / 26;
        const a = k * 7 + 1 + (caso(i) - 0.5) * 0.12;
        const d = o.r * 3.4 * (1 - k * k);
        const da = tra(q, k - 0.03, k + 0.05);
        const su = backOut(da, 2.4) * (1 - 0.55 * tra(q, k + 0.12, k + 0.45));
        this.v.set(o.x + Math.cos(a) * d, -0.75 + su * 0.72, o.z + Math.sin(a) * d * 0.8);
        this.e.set((caso(i + 3) - 0.5) * 1.3 * da, a, (caso(i + 6) - 0.5) * 1.3 * da);
        this.s.setScalar(0.5 + caso(i + 9) * 0.3 + k * 0.2);
        m.setMatrixAt(i, this.m4.compose(this.v, this.q.setFromEuler(this.e), this.s));
      }
      m.instanceMatrix.needsUpdate = true;
      return;
    }
    m.visible = T >= ARRIVO && T < FINE;
    if (!m.visible) return;
    const n = poco ? 18 : N_LASTRE;
    m.count = n;
    const dolce = o.c.mossa === 'rune' || o.c.mossa === 'fiore' || o.c.mossa === 'nebbia';
    for (let i = 0; i < n; i++) {
      const giro = i < n * 0.24 ? 0 : i < n * 0.58 ? 1 : 2;
      const nel = giro === 0 ? n * 0.24 : giro === 1 ? n * 0.34 : n * 0.42;
      const a = ((i + caso(i) * 0.5) / nel) * Math.PI * 2 + giro * 0.4;
      const d = o.r * (1.25 + giro * 0.72 + caso(i + 11) * 0.22);
      const t = T - ARRIVO - giro * 0.07 - caso(i + 5) * 0.03;
      const v0 = (dolce ? 2.2 : 4.4) - giro * 0.8 + caso(i + 2) * 0.8;
      const su = t <= 0 ? 0 : Math.max(0, v0 * t - 9.5 * t * t);
      const k = tra(t, 0, 0.4);
      const giu = tra(T, 3.7, 4.5);
      const g = (dolce ? 0.4 : 0.64) * (0.75 + caso(i + 8) * 0.6) * (1 - giro * 0.14);
      this.v.set(o.x + Math.cos(a) * d, t <= 0 ? -1 : su - 0.02 - giu * 0.7, o.z + Math.sin(a) * d);
      // ribaltata verso l'esterno: di più in volo, poi si posa storta
      const inc = (0.28 + caso(i + 4) * 0.25) * k + Math.min(1.1, su * 1.4) * (caso(i + 7) > 0.5 ? 1 : 0.6);
      this.e.set(Math.sin(a) * inc, a * 2.1, -Math.cos(a) * inc);
      this.s.setScalar(g);
      m.setMatrixAt(i, this.m4.compose(this.v, this.q.setFromEuler(this.e), this.s));
    }
    m.instanceMatrix.needsUpdate = true;
  }

  /** tre onde di puntini che si allargano dalla bocca, nel piano dello schermo */
  private onde(o: NonNullable<Entrate['ora']>, T: number, cam: THREE.Camera, poco: boolean) {
    const m = this.punti;
    m.visible = T >= RUGGITO && T < RUGGITO + 1.15;
    if (!m.visible) return;
    const per = poco ? 24 : 44;
    let n = 0;
    for (let w = 0; w < 3; w++) {
      const k = tra(T, RUGGITO + w * 0.17, RUGGITO + w * 0.17 + 0.72);
      if (k <= 0 || k >= 1) continue;
      const R = o.r * (0.3 + 3.6 * easeOutQuad(k));
      for (let i = 0; i < per; i++) {
        const a = (i / per) * Math.PI * 2 + w * 0.07;
        const rr = R * (1 + (caso(i * 1.7 + w * 31) - 0.5) * 0.09 + Math.sin(a * 9 + T * 40) * 0.02);
        this.v.set(Math.cos(a) * rr, Math.sin(a) * rr, 0).applyQuaternion(cam.quaternion).add(this.bocca);
        const s = (0.3 - k * 0.14) * (i % 4 === 0 ? 1.7 : 1) * (0.8 + o.r * 0.25);
        this.s.setScalar(s);
        m.setMatrixAt(n, this.m4.compose(this.v, cam.quaternion, this.s));
        m.setColorAt(n, this.col.tmp.copy(w === 0 ? this.col.chiaro : this.col.luce).multiplyScalar((1 - k) * (o.calm ? 0.6 : 1.15)));
        n++;
      }
    }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }

  private P = { x: 0, y: 0, z: 0 };
  /** dove sta il corpo in questo momento del copione */
  private posto(o: NonNullable<Entrate['ora']>, T: number) {
    const p = this.P;
    p.x = o.x;
    p.z = o.z;
    p.y = 0;
    switch (o.c.mossa) {
      case 'salto':
      case 'meteora':
        if (T < ARRIVO) p.y = (1 - easeInQuad(tra(T, 1.62, ARRIVO)) * 0.45 - tra(T, 1.62, ARRIVO) * 0.55) * 15;
        else if (T >= ARRIVO) p.y = Math.max(0, Math.sin(tra(T, ARRIVO + 0.06, ARRIVO + 0.26) * Math.PI)) * 0.22;
        break;
      case 'volo': {
        if (T < ARRIVO) {
          const k = 1 - easeOutQuad(tra(T, 1.5, ARRIVO)) * 0.35 - tra(T, 1.5, ARRIVO) * 0.65;
          p.x += k * 8;
          p.z -= k * 1.5;
          p.y = k * 10;
        }
        break;
      }
      case 'filo': {
        if (T < ARRIVO) {
          // scende a strappi, si ferma a dondolare, poi si lascia cadere
          const scende = backOut(tra(T, 0.98, 1.4), 1.3);
          p.y = 11 - scende * 9.9;
          p.y *= 1 - easeInQuad(tra(T, 1.78, ARRIVO));
          p.x += Math.sin(T * 5) * 0.3 * (1 - tra(T, 1.7, 1.9));
        }
        break;
      }
      case 'torce':
        // il balzo dal buio, da dietro le fiamme
        if (T < ARRIVO) {
          const k = tra(T, 1.72, ARRIVO);
          p.z -= (1 - k) * 2.6;
          p.y = Math.sin(k * Math.PI) * 1.6 + (1 - k) * 0.3;
        }
        break;
      case 'nebbia': {
        // tre passi pesanti in avanti
        const q = tra(T, 0.75, ARRIVO) * 3;
        const f = Math.min(3, Math.floor(q) + easeInOutSine((q % 1) * 1.25));
        p.z -= (1 - (q >= 3 ? 1 : f / 3)) * 3.2;
        break;
      }
      case 'sotto': {
        {
          const k = tra(T, 1.9, 2.3);
          p.y = T < 1.9 ? -o.h * 1.2 : k < 0.45 ? -o.h * 1.2 + easeOutCubic(k / 0.45) * (o.h * 1.2 + 1.5) : 1.5 * (1 - easeInQuad((k - 0.45) / 0.55));
        }
        break;
      }
      case 'occhi': {
        const k = tra(T, 1.9, 2.3);
        p.y = T < 1.9 ? 0 : k < 0.4 ? -o.h + easeOutCubic(k / 0.4) * (o.h + 1.3) : 1.3 * (1 - easeInQuad((k - 0.4) / 0.6));
        break;
      }
      case 'rune':
        {
          // sorge dalla luce, sale oltre e si posa
          const k = tra(T, 1.5, 2.12);
          p.y = -o.h * 1.15 * (1 - easeOutCubic(k)) + Math.sin(k * Math.PI) * 0.7;
        }
        break;
    }
    return p;
  }

  /** La posa del boss che entra, sopra quella che ha già (dopo animateRig). */
  posa(rig: Rig, id: number) {
    const o = this.ora;
    if (!o || o.id !== id) return;
    const T = o.T;
    const m = o.c.mossa;
    const sc = o.sc;
    const p = this.posto(o, T);
    rig.root.position.set(p.x, p.y, p.z);
    rig.root.visible = !this.nascosto(id);
    // in scena guarda verso di noi, appena girato dalla parte dell'eroe; alla fine torna su di lui
    const verso = rig.kind === 'quadrupede' || rig.kind === 'ragno' ? 0.62 : 0.28;
    const vero = Math.atan2(Math.sin(rig.root.rotation.y), Math.cos(rig.root.rotation.y));
    rig.root.rotation.y = vero + (Math.sign(vero || 1) * verso - vero) * (o.c.mossa === 'ferro' ? easeInOutSine(tra(T, 1.3, 2)) : 1) * (1 - easeInOutSine(tra(T, 4.0, 4.5)));
    const b = rig.body;
    /** deforma a volume costante: k > 0 si allunga */
    const tira = (k: number) => {
      const y = Math.max(0.15, 1 + k);
      b.scale.set(b.scale.x / Math.sqrt(y), b.scale.y * y, b.scale.z / Math.sqrt(y));
    };
    let lean = 0;
    let braccia = 0;
    let apre = 0;
    let testa = 0;
    let bocca = 0;

    const stacca = m === 'salto' || m === 'meteora' || m === 'volo' || m === 'filo';
    // in volo: allungato, braccia in alto
    if (stacca && T > 1.6 && T < ARRIVO) {
      tira(0.28 * tra(T, 1.68, 1.95));
      braccia -= 2.7;
      apre += 0.5;
      lean += m === 'volo' ? 0.55 : -0.1;
    }
    if (m === 'filo' && T >= 0.95 && T < ARRIVO) {
      // appeso a testa in giù; si gira solo all'ultimo
      const gira = easeInOutSine(tra(T, 1.76, 1.98));
      b.rotation.z += Math.PI * (1 - gira);
      b.position.y += o.h * 0.55 * (1 - gira);
      b.rotation.y += Math.sin(T * 4) * 0.5 * (1 - gira);
    }
    if (m === 'torce' && T >= 1.72 && T < ARRIVO) {
      tira(0.2);
      lean -= 0.3 * (1 - tra(T, 1.8, ARRIVO));
      bocca = 1;
    }
    if (m === 'nebbia' && T < ARRIVO) {
      const q = tra(T, 0.75, ARRIVO) * 3;
      const f = Math.sin((q % 1) * Math.PI);
      const l = Math.floor(q) % 2 ? 1 : -1;
      if (rig.legL) rig.legL.rotation.x = -0.7 * f * l;
      if (rig.legR) rig.legR.rotation.x = 0.7 * f * l;
      b.position.y += f * 0.12;
      b.rotation.z += 0.06 * f * l;
      lean += 0.12;
    }
    if (m === 'fiore') {
      // si apre come un fiore di notte
      const k = 0.03 + 0.97 * (T < 1.55 ? 0 : backOut(tra(T, 1.55, 2.15), 2));
      rig.root.scale.setScalar(sc * Math.max(0.03, k));
      b.rotation.y += (1 - Math.min(1, k)) * 3;
    }
    if (m === 'schegge') {
      const k = backOut(tra(T, 1.92, 2.2), 2.4);
      rig.root.scale.setScalar(sc * Math.max(0.05, k));
    }
    if (m === 'ferro') {
      // spento: piegato in avanti, braccia a penzoloni; si rialza in tre scatti d'ingranaggio
      const q = tra(T, 1.35, 2.0) * 3;
      const su = T >= 2 ? 1 : (Math.floor(q) + easeOutCubic((q % 1) * 3)) / 3;
      const spento = easeInOutSine(tra(T, 0, 0.35)) * (1 - su);
      lean += 0.75 * spento;
      braccia -= 0.55 * spento;
      testa += 0.5 * spento;
      tira(-0.1 * spento);
      b.rotation.z += T > 1.3 && T < 2.05 ? Math.sin(T * 80) * 0.012 : 0;
    }
    if (m === 'rune' && T > 1.45 && T < RUGGITO) {
      const k = 1 - tra(T, 2.0, RUGGITO);
      braccia -= 1.1 * k;
      apre += 0.9 * k;
      testa += 0.35 * k;
    }
    // l'atterraggio: si schiaccia, rimbalza e si rialza (molla smorzata)
    if (T >= ARRIVO && m !== 'fiore' && m !== 'schegge') {
      const t = T - ARRIVO - (m === 'sotto' || m === 'occhi' ? 0.3 : 0);
      if (t > 0) {
        const f = (m === 'rune' ? 0.07 : m === 'filo' ? 0.2 : 0.3) * Math.exp(-t * 8);
        tira(-f * Math.cos(t * 17));
        lean += 0.5 * Math.exp(-t * 7) * (m === 'rune' || m === 'ferro' ? 0.2 : 1);
        braccia += 0.8 * Math.exp(-t * 7) * (m === 'rune' ? 0 : 1);
      }
    }
    // il ruggito: si raccoglie un attimo, poi esplode all'indietro con la bocca spalancata
    const carica = Math.sin(tra(T, RUGGITO - 0.24, RUGGITO + 0.02) * Math.PI);
    const urla = backOut(tra(T, RUGGITO - 0.02, RUGGITO + 0.14), 2) * (1 - easeInOutSine(tra(T, 3.35, 3.85)));
    if (carica > 0) {
      lean += 0.35 * carica;
      testa += 0.45 * carica;
      tira(-0.1 * carica);
    }
    if (urla > 0) {
      const trema = Math.sin(T * 75) * 0.02 * urla;
      const quattro = rig.kind !== 'umano' && rig.kind !== 'fantasma';
      // petto in fuori e muso verso la camera, che sta in alto: si legge il volto, non la corona
      lean += (quattro ? -0.2 : -0.3) * urla + trema;
      testa -= (quattro ? 0.42 : 0.34) * urla;
      bocca = Math.max(bocca, urla);
      braccia -= 1.1 * urla;
      apre += 1.05 * urla;
      tira(0.09 * urla + trema);
      b.rotation.z += trema * 0.8;
      if (!rig.jaw) b.position.z += Math.sin(T * 60) * 0.015 * urla;
    }
    b.rotation.x += lean;
    if (rig.armL) {
      rig.armL.rotation.x += braccia;
      rig.armL.rotation.z += apre;
    }
    if (rig.armR) {
      rig.armR.rotation.x += braccia;
      rig.armR.rotation.z -= apre;
    }
    if (rig.head) rig.head.rotation.x += testa;
    if (rig.jaw) rig.jaw.rotation.x += bocca * 0.75;
    if (rig.wings && (m === 'volo' || urla > 0)) {
      const w = m === 'volo' && T < ARRIVO ? Math.sin(T * 16) * 0.9 : -0.5 * urla;
      rig.wings[0].rotation.z += w;
      rig.wings[1].rotation.z -= w;
    }
    const su = rig.jaw ?? rig.head;
    if (su && T > RUGGITO - 0.1 && T < RUGGITO + 0.1) su.getWorldPosition(this.bocca);
  }
}
