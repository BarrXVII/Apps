import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { blocco, masso, proietta, ramo, tornito } from './forme';
import { abete, corolla, troncoAbete } from './natura';
import { Addobbi, tappeto } from './addobbi';
import { G, VILLAGE, type OverworldData } from '../game/overworld';
import type { FestaId } from '../game/calendar';

/**
 * Le feste in piazza: ghirlande fra i lampioni, stendardi, falò, palo di maggio, bancarelle,
 * zucche giganti e intagliate, fantasmi buoni, lanterne sul lago e fuochi d'artificio.
 * Tutto in stile low poly: poche forme ripetute (mesh istanziate) e particelle additive.
 * Anche le cose della sfida (lanterne da prendere, zucche nascoste) le disegna questo modulo.
 */

export interface FestaTarget {
  x: number;
  z: number;
  kind: 'lanterna' | 'zucca' | 'lumino' | 'lumino-acceso';
  /** quota in più (lanterne che salgono e scendono) */
  y?: number;
}

const FW = 700;

interface Batch {
  geo: THREE.BufferGeometry;
  mat: THREE.Material;
  items: { m: THREE.Matrix4; c: THREE.Color }[];
}

const steady = <T extends THREE.Material>(m: T): T => {
  m.userData.steady = true;
  return m;
};

function glowTexture(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.3, 'rgba(255,255,255,0.55)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** fonde sole posizioni e normali: materiali senza colori ai vertici (nessuno shader nuovo) */
function unite(gs: THREE.BufferGeometry[]): THREE.BufferGeometry {
  for (const g of gs) for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  return proietta(mergeGeometries(gs, false)!);
}

/** Zucca a dieci spicchi, schiacciata, con la conca del picciolo (centro all'origine). */
function zucca(): THREE.BufferGeometry {
  const g = tornito([[0.05, -0.25], [0.24, -0.24], [0.38, -0.08], [0.4, 0.06], [0.3, 0.2], [0.12, 0.25], [0.04, 0.2], [0, 0.19]], 20);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getX(i), p.getZ(i));
    const k = 0.93 + 0.1 * Math.abs(Math.cos(a * 5));
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  g.computeVertexNormals();
  g.deleteAttribute('tono');
  return proietta(g);
}

/** Il ghigno: occhi a triangolo, naso e sorriso a denti in una sola geometria. */
function visoGeo(): THREE.BufferGeometry {
  const pezzi: [number, number][][] = [
    [[-0.2, 0.05], [-0.06, 0.05], [-0.13, 0.15]],
    [[0.06, 0.05], [0.2, 0.05], [0.13, 0.15]],
    [[-0.03, -0.02], [0.03, -0.02], [0, 0.04]],
    [[-0.22, -0.04], [-0.14, -0.14], [-0.08, -0.1], [-0.04, -0.16], [0.04, -0.16], [0.08, -0.1], [0.14, -0.14], [0.22, -0.04], [0.12, -0.08], [0.06, -0.06], [0, -0.09], [-0.06, -0.06], [-0.12, -0.08]],
  ];
  return unite(pezzi.map((p) => new THREE.ShapeGeometry(new THREE.Shape(p.map(([x, y]) => new THREE.Vector2(x, y)))).toNonIndexed()));
}

export class FestaFx {
  group = new THREE.Group();
  private deco = new THREE.Group();
  private festa: FestaId | null = null;
  private viva = false;
  private built = '';
  private d: OverworldData | null = null;
  private cx = 0;
  private cz = 0;
  private glowTex = glowTexture();
  /** cose che si muovono: fiamme, fantasmi, nastri, lanterne sul lago, stendardi */
  private flames: { m: THREE.Object3D; base: number; ph: number }[] = [];
  private ghosts: { g: THREE.Group; ang: number; r: number; ph: number; mats: THREE.Material[] }[] = [];
  private ribbons: THREE.Group | null = null;
  private floaters: { m: THREE.Object3D; y: number; ph: number }[] = [];
  private banners: { m: THREE.Mesh; ph: number }[] = [];
  private embers: { x: number; z: number } | null = null;
  // cose della sfida
  private targetPool: THREE.Group[] = [];
  private targetKind: FestaTarget['kind'][] = [];
  // fuochi d'artificio e sbuffi
  private fw: THREE.Points;
  private fwPos = new Float32Array(FW * 3);
  private fwCol = new Float32Array(FW * 3);
  private fwVel = new Float32Array(FW * 3);
  private fwLife = new Float32Array(FW);
  private fwBase = new Float32Array(FW * 3);
  private fwNext = 0;
  private fwT = 2;
  /** callback: è scoppiato un fuoco d'artificio (per il suono), con la distanza dall'eroe */
  onFirework: ((dist: number) => void) | null = null;
  /** fuochi d'artificio: ogni quanti secondi (0 = spenti) */
  fireworks = 0;
  /** festoni, portali, luminarie, coriandoli e il banco di Gelsomina */
  private addobbi = new Addobbi();
  /** cose piene in piazza: chi gioca ci gira intorno (main.ts sposta gli eroi) */
  solidi: { x: number; z: number; r: number }[] = [];

  constructor() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.fwPos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.fwCol, 3));
    const m = new THREE.PointsMaterial({ size: 0.5, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, map: this.glowTex, toneMapped: false });
    this.fw = new THREE.Points(g, m);
    this.fw.frustumCulled = false;
    for (let i = 0; i < FW; i++) this.fwPos[i * 3 + 1] = -99;
    this.group.add(this.deco, this.addobbi.group, this.fw);
  }

  /** Quale festa mostrare (null = nessuna); `viva`: è in corso (sennò ci sono solo gli addobbi). */
  set(f: FestaId | null, viva = true) {
    this.festa = f;
    this.viva = viva;
  }

  /** Sbuffo di scintille (lanterna presa, zucca trovata). */
  burst(x: number, y: number, z: number, color: string, n = 40, speed = 2.5) {
    const c = new THREE.Color(color);
    for (let k = 0; k < n; k++) {
      const i = this.fwNext;
      this.fwNext = (this.fwNext + 1) % FW;
      const o = i * 3;
      const a = Math.random() * Math.PI * 2;
      const e = Math.acos(Math.random() * 2 - 1);
      const s = speed * (0.6 + Math.random() * 0.5);
      this.fwPos[o] = x;
      this.fwPos[o + 1] = y;
      this.fwPos[o + 2] = z;
      this.fwVel[o] = Math.sin(e) * Math.cos(a) * s;
      this.fwVel[o + 1] = Math.cos(e) * s;
      this.fwVel[o + 2] = Math.sin(e) * Math.sin(a) * s;
      this.fwLife[i] = 1 + Math.random() * 0.6;
      const tint = Math.random() < 0.25 ? 1.4 : 1;
      this.fwBase[o] = c.r * tint;
      this.fwBase[o + 1] = c.g * tint;
      this.fwBase[o + 2] = c.b * tint;
    }
  }

  /** Le cose della sfida in corso. */
  setTargets(list: FestaTarget[], t: number) {
    while (this.targetPool.length < list.length) {
      const g = new THREE.Group();
      this.group.add(g);
      this.targetPool.push(g);
      this.targetKind.push('zucca');
    }
    this.targetPool.forEach((g, i) => {
      const tg = list[i];
      g.visible = !!tg;
      if (!tg) return;
      if (this.targetKind[i] !== tg.kind || !g.children.length) {
        g.clear();
        g.add(tg.kind === 'lanterna' ? this.lanternMesh(1.25) : tg.kind === 'zucca' ? this.carvedPumpkin(0.9, true) : this.lumino(tg.kind === 'lumino-acceso'));
        this.targetKind[i] = tg.kind;
      }
      const bob = Math.sin(t * 2 + i) * 0.12;
      g.position.set(tg.x, (tg.y ?? (tg.kind === 'lanterna' ? 1.6 : 0)) + (tg.kind === 'lanterna' ? bob : 0), tg.z);
      if (tg.kind !== 'lanterna') g.rotation.y = Math.atan2(this.cx - tg.x, this.cz - tg.z);
      else g.rotation.y = t * 0.6 + i;
    });
  }

  // ───────────────────────── pezzi ─────────────────────────

  private lanternMesh(s = 1): THREE.Group {
    const g = new THREE.Group();
    // lanterna di carta: pancia a spicchi, anelli di legno in cima e in fondo, nappina
    const body = new THREE.Mesh(tornito([[0.06, -0.15], [0.12, -0.09], [0.145, 0], [0.12, 0.09], [0.06, 0.15]].map(([r, y]) => [r * s, y * s] as [number, number]), 8), steady(new THREE.MeshBasicMaterial({ color: '#ffb04a', toneMapped: false })));
    const cap = new THREE.Mesh(unite([tornito([[0, 0], [0.075, 0], [0.08, 0.03], [0.03, 0.06], [0, 0.06]], 8), tornito([[0, -0.4], [0.07, -0.39], [0.075, -0.355], [0, -0.35]], 8), tornito([[0.0, -0.56], [0.035, -0.54], [0.018, -0.4], [0, -0.4]], 5)]).scale(s, s, s), steady(new THREE.MeshBasicMaterial({ color: '#c0302a' })));
    cap.position.y = 0.18 * s;
    const halo = new THREE.Sprite(steady(new THREE.SpriteMaterial({ map: this.glowTex, color: '#ffa040', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8, toneMapped: false })));
    halo.scale.setScalar(1.1 * s);
    g.add(body, cap, halo);
    return g;
  }

  private carvedPumpkin(s: number, lit: boolean): THREE.Group {
    const g = new THREE.Group();
    const body = new THREE.Mesh(zucca().scale(s, s, s), steady(new THREE.MeshStandardMaterial({ color: '#e8701a', flatShading: true, roughness: 0.8, emissive: lit ? '#5a1a00' : '#000000' })));
    body.position.y = 0.26 * s;
    const stem = new THREE.Mesh(proietta(ramo([[0, -0.08, 0], [0.01, 0.02, 0], [0.07, 0.1, 0.02]], [0.06, 0.04, 0.035], 6)).scale(s, s, s), steady(new THREE.MeshStandardMaterial({ color: '#4a6a2a', flatShading: true })));
    stem.position.y = 0.55 * s;
    g.add(body, stem);
    if (lit) {
      const face = steady(new THREE.MeshBasicMaterial({ color: '#ffd84a', toneMapped: false }));
      // occhi a triangolo, naso e sorriso a denti (sagome vere, non rettangoli)
      const q = new THREE.Mesh(visoGeo().scale(s, s, s), face);
      q.position.set(0, 0.26 * s, 0.425 * s);
      g.add(q);
      const halo = new THREE.Sprite(steady(new THREE.SpriteMaterial({ map: this.glowTex, color: '#ff9a2a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.55, toneMapped: false })));
      halo.scale.setScalar(1.3 * s);
      halo.position.y = 0.3 * s;
      g.add(halo);
    }
    return g;
  }

  /** Lumino di neve: una cupoletta di palle di neve con la candela dentro. */
  private lumino(acceso: boolean): THREE.Group {
    const g = new THREE.Group();
    const palle: THREE.BufferGeometry[] = [];
    for (const [n, r, y, s] of [[7, 0.3, 0.1, 0.13], [6, 0.23, 0.27, 0.11], [4, 0.12, 0.41, 0.1]] as const)
      for (let k = 0; k < n; k++) {
        const a = (k / n) * Math.PI * 2 + y * 5;
        palle.push(masso(k + n, s, s * 0.85, s, 12).translate(Math.sin(a) * r, y, Math.cos(a) * r));
      }
    const neve = new THREE.Mesh(unite(palle), steady(new THREE.MeshStandardMaterial({ color: '#dfe9f6', flatShading: true, roughness: 0.9, emissive: acceso ? '#8a4a10' : '#000000' })));
    g.add(neve);
    // un paletto col nastro rosso: nella neve si trova da lontano anche spento
    const asta = new THREE.Mesh(unite([ramo([[0, 0, 0], [0.02, 0.7, 0], [0, 1.45, 0]], [0.045, 0.04, 0.03], 5).translate(0.42, 0, -0.1), tornito([[0, 0], [0.06, 0.03], [0.05, 0.1], [0, 0.14]], 6).translate(0.42, 1.44, -0.1)]), steady(new THREE.MeshStandardMaterial({ color: '#6a4426', flatShading: true, roughness: 0.9 })));
    const nastro = new THREE.Mesh(unite([blocco(0.06, 0.34, 0.44, 0.02).translate(0.42, 1.24, 0.14), ramo([[0, 0, 0], [0.03, -0.2, 0.05], [0, -0.42, 0.02]], [0.05, 0.06, 0.02], 4).translate(0.44, 1.12, 0.3)]), steady(new THREE.MeshStandardMaterial({ color: acceso ? '#ffb040' : '#e0342e', flatShading: true, roughness: 0.9, emissive: acceso ? '#8a4a10' : '#000000' })));
    g.add(asta, nastro);
    if (acceso) {
      const luce = new THREE.Mesh(tornito([[0.05, 0], [0.09, 0.12], [0.05, 0.26], [0, 0.36]], 7), steady(new THREE.MeshBasicMaterial({ color: '#ffd070', toneMapped: false })));
      luce.position.y = 0.38;
      const halo = new THREE.Sprite(steady(new THREE.SpriteMaterial({ map: this.glowTex, color: '#ffa040', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.75, toneMapped: false })));
      halo.scale.setScalar(3);
      halo.position.y = 0.55;
      g.add(luce, halo);
    }
    return g;
  }

  private ghost(): { g: THREE.Group; mats: THREE.Material[] } {
    const g = new THREE.Group();
    const white = steady(new THREE.MeshStandardMaterial({ color: '#eef4ff', emissive: '#8098c0', flatShading: true, transparent: true, opacity: 0.7, depthWrite: false }));
    // lenzuolo: testa tonda che si allarga in basso, con l'orlo a punte e due braccine
    const telo = proietta(tornito([[0.2, -0.1], [0.3, 0.02], [0.27, 0.2], [0.29, 0.42], [0.25, 0.62], [0.13, 0.74], [0, 0.77]], 12));
    const tp = telo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < tp.count; i++) if (tp.getY(i) < -0.05) tp.setY(i, tp.getY(i) + (Math.sin(Math.atan2(tp.getZ(i), tp.getX(i)) * 6) > 0 ? 0.1 : -0.08));
    telo.computeVertexNormals();
    const head = new THREE.Mesh(telo, white);
    const skirt = new THREE.Mesh(unite([ramo([[-0.24, 0.36, 0], [-0.4, 0.4, 0.08], [-0.46, 0.5, 0.12]], [0.08, 0.065, 0.02], 5), ramo([[0.24, 0.36, 0], [0.4, 0.4, 0.08], [0.46, 0.5, 0.12]], [0.08, 0.065, 0.02], 5)]), white);
    const eyeM = steady(new THREE.MeshBasicMaterial({ color: '#101018', transparent: true }));
    for (const x of [-0.1, 0.1]) {
      const e = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.02), eyeM);
      e.position.set(x, 0.5, 0.28);
      g.add(e);
    }
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.02), eyeM);
    mouth.position.set(0, 0.38, 0.29);
    g.add(head, skirt, mouth);
    return { g, mats: [white, eyeM] };
  }

  /** Costruisce le decorazioni della festa intorno alla piazza. */
  private build(f: FestaId) {
    this.clearDeco();
    const d = this.d!;
    const cx = this.cx;
    const cz = this.cz;
    const batches = new Map<string, Batch>();
    const dummy = new THREE.Object3D();
    const put = (key: string, geo: () => THREE.BufferGeometry, mat: () => THREE.Material, x: number, y: number, z: number, rx: number, ry: number, rz: number, sx: number, sy: number, sz: number, color: string) => {
      let b = batches.get(key);
      if (!b) batches.set(key, (b = { geo: geo(), mat: steady(mat()), items: [] }));
      dummy.position.set(x, y, z);
      dummy.rotation.set(rx, ry, rz);
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      b.items.push({ m: dummy.matrix.clone(), c: new THREE.Color(color) });
    };
    const std = () => new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 0.9 });
    const flagGeo = () => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([-0.11, 0, 0, 0.11, 0, 0, 0, -0.24, 0], 3));
      g.computeVertexNormals();
      return g;
    };
    const fioreGeo = () => {
      const g = corolla();
      return g.scale(0.85, 0.85, 0.85);
    };
    const fioreMat = () => new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, toneMapped: false, side: THREE.DoubleSide });
    const flagMat = () => new THREE.MeshStandardMaterial({ color: '#ffffff', side: THREE.DoubleSide, roughness: 1 });
    const pole = (x: number, z: number, h: number, color = '#5a3e26') => put('palo', () => proietta(ramo([[0, -0.5, 0], [0, 0, 0], [0, 0.5, 0]], [0.08, 0.06, 0.05], 6)), std, x, h / 2, z, 0, 0, 0, 1, h, 1, color);
    const pal: Record<FestaId, string[]> = {
      disgelo: ['#ff9ad0', '#fff27a', '#ffffff', '#9fe07a', '#c8a0ff'],
      lanterne: ['#ffb84a', '#ff7a3a', '#ffe27a', '#e8384f'],
      raccolto: ['#e8901e', '#c0501e', '#f2d04a', '#8a5a2a'],
      zucche: ['#ff7a1a', '#6a2a9a', '#1a1a1a', '#ffd84a'],
      ceppo: ['#e0443a', '#ffffff', '#4a9a5a', '#ffd166'],
    };
    const cols = pal[f];
    this.solidi = [];
    this.deco.add(tappeto(f, cx, cz));
    this.addobbi.monta(f, d, cx, cz, cols);
    this.solidi.push(...this.addobbi.solidi);
    // zucche e lanterne ferme: a istanze, sennò sono centinaia di disegni
    const luci: { x: number; y: number; z: number; c: string; s: number }[] = [];
    const mettiZucca = (x: number, y: number, z: number, ry: number, s: number, lit: boolean) => {
      put(lit ? 'zucca-lit' : 'zucca', zucca, () => new THREE.MeshStandardMaterial({ color: '#ffffff', flatShading: true, roughness: 0.8, emissive: lit ? '#5a1a00' : '#000000' }), x, y + 0.26 * s, z, 0, ry, 0, s, s, s, '#e8701a');
      put('picciolo', () => proietta(ramo([[0, -0.08, 0], [0.01, 0.02, 0], [0.07, 0.1, 0.02]], [0.06, 0.04, 0.035], 6)), std, x, y + 0.55 * s, z, 0, ry, 0, s, s, s, '#4a6a2a');
      if (!lit) return;
      put('ghigno', visoGeo, () => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), x + Math.sin(ry) * 0.425 * s, y + 0.26 * s, z + Math.cos(ry) * 0.425 * s, 0, ry, 0, s, s, s, '#ffd84a');
      luci.push({ x, y: y + 0.3 * s, z, c: '#ff9a2a', s: 0.01 });
    };
    const mettiLanterna = (x: number, y: number, z: number, s: number) => {
      put('lan-corpo', () => unite([tornito([[0.06, -0.15], [0.12, -0.09], [0.145, 0], [0.12, 0.09], [0.06, 0.15]], 8)]), () => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), x, y, z, 0, x, 0, s, s, s, '#ffb04a');
      put('lan-legno', () => unite([tornito([[0, 0], [0.075, 0], [0.08, 0.03], [0.03, 0.06], [0, 0.06]], 8), tornito([[0, -0.4], [0.07, -0.39], [0.075, -0.355], [0, -0.35]], 8), tornito([[0.0, -0.56], [0.035, -0.54], [0.018, -0.4], [0, -0.4]], 5)]), std, x, y + 0.18 * s, z, 0, x, 0, s, s, s, '#c0302a');
      luci.push({ x, y, z, c: '#ffa040', s: 0.01 });
    };
    // ghirlande fra i lampioni della piazza: bandierine (o lanterne, o fiori) su un filo che pende
    const lamps = d.lamps
      .map((l) => ({ x: l.x + 0.5, z: l.y + 0.5 }))
      .filter((l) => {
        const r = Math.hypot(l.x - cx, l.z - cz);
        return r > 8 && r < 15;
      })
      .sort((a, b) => Math.atan2(a.z - cz, a.x - cx) - Math.atan2(b.z - cz, b.x - cx));
    const ends = lamps.length >= 4 ? lamps : Array.from({ length: 8 }, (_, k) => ({ x: cx + Math.cos(k * 0.785 + 0.39) * 12, z: cz + Math.sin(k * 0.785 + 0.39) * 12 }));
    if (lamps.length < 4) for (const e of ends) pole(e.x, e.z, 1.9);
    let ci = 0;
    for (let k = 0; k < ends.length; k++) {
      const a = ends[k];
      const b = ends[(k + 1) % ends.length];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      if (len > 16) continue;
      const n = Math.max(4, Math.round(len / 0.55));
      const ry = -Math.atan2(b.z - a.z, b.x - a.x);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const x = a.x + (b.x - a.x) * t;
        const z = a.z + (b.z - a.z) * t;
        const y = 1.8 - Math.sin(t * Math.PI) * 0.55;
        // il filo
        if (i < n) {
          const y2 = 1.8 - Math.sin(((i + 1) / n) * Math.PI) * 0.55;
          put('filo', () => new THREE.BoxGeometry(1, 1, 1), std, x + (b.x - a.x) / n / 2, (y + y2) / 2, z + (b.z - a.z) / n / 2, 0, ry, Math.atan2(y2 - y, len / n), len / n + 0.03, 0.015, 0.015, '#3a2a1a');
        }
        if (i === 0 || i === n) continue;
        const c = cols[ci++ % cols.length];
        if (f === 'lanterne' && i % 2 === 0) {
          mettiLanterna(x, y - 0.2, z, 0.8);
        } else if (f === 'disgelo') {
          put('fiore', fioreGeo, fioreMat, x, y - 0.04, z, 0, i, 0, 1, 1, 1, c);
          put('foglia', () => proietta(ramo([[-0.06, 0, 0], [0, 0.015, 0], [0.07, 0, 0]], [0.01, 0.035, 0.005], 4)), std, x + 0.08, y - 0.02, z, 0, 0, 0, 1.4, 0.6, 1, '#4caf50');
        } else put('bandierina', flagGeo, flagMat, x, y, z, 0, ry, 0, 1, 1, 1, c);
      }
    }
    // stendardi alti sulle quattro vie che escono dalla piazza
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      for (const side of [-1, 1]) {
        const x = cx + Math.cos(a) * 13 + Math.cos(a + Math.PI / 2) * 2.4 * side;
        const z = cz + Math.sin(a) * 13 + Math.sin(a + Math.PI / 2) * 2.4 * side;
        pole(x, z, 3.2, '#4a3020');
        put('pomo', () => proietta(tornito([[0, -0.08], [0.06, -0.06], [0.1, 0.02], [0.05, 0.1], [0, 0.22]], 7)), std, x, 3.25, z, 0, 0, 0, 1, 1, 1, '#d8b04a');
        const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.3, 1, 4), steady(new THREE.MeshStandardMaterial({ color: cols[(k + (side > 0 ? 1 : 0)) % cols.length], side: THREE.DoubleSide, roughness: 1, flatShading: true })));
        cloth.position.set(x, 2.45, z);
        cloth.rotation.y = -a;
        this.deco.add(cloth);
        this.banners.push({ m: cloth, ph: Math.random() * 6 });
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.04, 0.04), steady(new THREE.MeshStandardMaterial({ color: '#3a2a1a' })));
        bar.position.set(x, 3.1, z);
        bar.rotation.y = -a;
        this.deco.add(bar);
      }
    }
    const at = (ang: number, r: number) => ({ x: cx + Math.cos(ang) * r, z: cz + Math.sin(ang) * r });
    if (f !== 'lanterne') this.solidi.push({ ...at((Math.PI * 3) / 4, 9.3), r: 1.05 });
    // falò (non alla notte delle lanterne: lì bastano le lanterne)
    if (f !== 'lanterne') {
      const b = at((Math.PI * 3) / 4, 9.3);
      for (let k = 0; k < 6; k++) put('ceppo', () => proietta(ramo([[0, -0.5, 0], [0.02, 0, 0], [0, 0.5, 0]], [0.11, 0.095, 0.08], 6)), std, b.x + Math.cos(k) * 0.15, 0.25, b.z + Math.sin(k) * 0.15, 0.9, k * 1.05, 0, 1, 1.1, 1, '#4a3020');
      for (let k = 0; k < 9; k++) put('sasso', () => proietta(masso(4, 0.2, 0.15, 0.17, 12)), std, b.x + Math.cos(k * 0.7) * 0.75, 0.08, b.z + Math.sin(k * 0.7) * 0.75, 0, k, 0, 1, 0.9, 1, k % 2 ? '#7c766e' : '#635e58');
      const fm = steady(new THREE.MeshBasicMaterial({ color: '#ff8a2a', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      const fy = steady(new THREE.MeshBasicMaterial({ color: '#ffe07a', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      for (let k = 0; k < 4; k++) {
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.32 - k * 0.05, 1.1 - k * 0.15, 5), k % 2 ? fy : fm);
        fl.position.set(b.x + (k - 1.5) * 0.08, 0.5, b.z + ((k % 2) - 0.5) * 0.1);
        this.deco.add(fl);
        this.flames.push({ m: fl, base: 1 - k * 0.12, ph: k * 1.7 });
      }
      const halo = new THREE.Sprite(steady(new THREE.SpriteMaterial({ map: this.glowTex, color: '#ff7a2a', transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
      halo.scale.setScalar(3.2);
      halo.position.set(b.x, 0.8, b.z);
      this.deco.add(halo);
      this.flames.push({ m: halo, base: 1, ph: 0.4 });
      this.embers = { x: b.x, z: b.z };
    }
    if (f === 'disgelo') {
      // il palo di maggio coi nastri che girano e la corona di fiori
      const m = at(-Math.PI / 4, 9.3);
      this.solidi.push({ ...m, r: 0.5 });
      pole(m.x, m.z, 4.4, '#e8e0d0');
      const rib = new THREE.Group();
      rib.position.set(m.x, 0, m.z);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const r = new THREE.Mesh(new THREE.BoxGeometry(0.05, 4.6, 0.01), steady(new THREE.MeshStandardMaterial({ color: cols[k % cols.length], side: THREE.DoubleSide })));
        r.position.set(Math.cos(a) * 1.1, 2.15, Math.sin(a) * 1.1);
        r.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
        rib.add(r);
      }
      this.deco.add(rib);
      this.ribbons = rib;
      for (let k = 0; k < 14; k++) put('fiore', fioreGeo, fioreMat, m.x + Math.cos(k * 0.45) * 0.22, 4.4, m.z + Math.sin(k * 0.45) * 0.22, 0, k, 0, 1.4, 1.4, 1.4, cols[k % cols.length]);
      // cesti di fiori ai piedi dei lampioni
      for (const e of ends) for (let k = 0; k < 5; k++) put('fiore', fioreGeo, fioreMat, e.x + Math.cos(k * 1.3) * 0.3, 0.12, e.z + Math.sin(k * 1.3) * 0.3, 0, k, 0, 1.5, 1.5, 1.5, cols[k % cols.length]);
    }
    if (f === 'ceppo') {
      // il grande abete della piazza: rami carichi di neve, palline, nastri di luci e la stella in cima
      const m = at(-Math.PI / 4, 9.7);
      this.solidi.push({ ...m, r: 1.5 });
      const albero = (geo: THREE.BufferGeometry, color: string, s: [number, number, number], y: number) => {
        const q = new THREE.Mesh(unite([geo]), steady(new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.9 })));
        q.scale.set(...s);
        q.position.set(m.x, y, m.z);
        q.castShadow = true;
        this.deco.add(q);
        return q;
      };
      const g0 = abete(0, false);
      g0.computeBoundingBox();
      const alto = g0.boundingBox!.max.y;
      const lato = Math.max(g0.boundingBox!.max.x, g0.boundingBox!.max.z);
      const H = 6.2, L = 2.15;
      albero(g0, '#2f6a3a', [L / lato, H / alto, L / lato], 0.35);
      albero(troncoAbete(), '#5a3a20', [2.2, 1.6, 2.2], 0);
      const luci: { x: number; y: number; z: number; c: string; s: number }[] = [];
      for (let k = 0; k < 92; k++) {
        // una spirale di luci che sale stringendosi
        const u = k / 92;
        const a = u * Math.PI * 2 * 6.5;
        const r = (1 - u) * L * 0.95 + 0.1;
        luci.push({ x: m.x + Math.cos(a) * r, y: 1 + u * (H - 1.1), z: m.z + Math.sin(a) * r, c: ['#ffd166', '#ff5a4a', '#ffe9b0', '#7dd0ff'][k % 4], s: 1 });
      }
      for (let k = 0; k < 26; k++) {
        const u = (k + 0.5) / 26;
        const a = k * 2.4;
        const r = (1 - u) * L * 0.98 + 0.05;
        put('pallina', () => proietta(tornito([[0, -0.13], [0.09, -0.09], [0.13, 0], [0.09, 0.09], [0.03, 0.13], [0, 0.17]], 9)), std, m.x + Math.cos(a) * r, 0.85 + u * (H - 1.3), m.z + Math.sin(a) * r, 0, 0, 0, 1.2, 1.2, 1.2, cols[k % cols.length]);
      }
      this.addobbi.luci(luci);
      const punte: [number, number][] = Array.from({ length: 10 }, (_, k) => [Math.sin((k * Math.PI) / 5) * (k % 2 ? 0.17 : 0.42), Math.cos((k * Math.PI) / 5) * (k % 2 ? 0.17 : 0.42)]);
      const stella = new THREE.Mesh(unite([new THREE.ExtrudeGeometry(new THREE.Shape(punte.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.1, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.05, bevelSegments: 1 }).toNonIndexed()]), steady(new THREE.MeshBasicMaterial({ color: '#ffe07a', toneMapped: false })));
      stella.position.set(m.x, H + 0.75, m.z);
      stella.rotation.x = -0.5;
      const halo = new THREE.Sprite(steady(new THREE.SpriteMaterial({ map: this.glowTex, color: '#ffc040', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7, toneMapped: false })));
      halo.scale.setScalar(3);
      halo.position.copy(stella.position);
      this.deco.add(stella, halo);
      // pacchi coi nastri ai piedi dell'abete
      for (let k = 0; k < 7; k++) {
        const a = k * 0.9 + 0.3;
        const px = m.x + Math.cos(a) * (1.75 + (k % 2) * 0.35), pz = m.z + Math.sin(a) * (1.75 + (k % 2) * 0.35);
        const s = 0.34 + (k % 3) * 0.09;
        put('pacco', () => proietta(blocco(1, 1, 1, 0.08)), std, px, s / 2, pz, 0, k, 0, s, s, s, cols[k % 3]);
        for (const g of [0, Math.PI / 2]) put('nastro', () => proietta(blocco(1.03, 1.03, 0.16, 0.04)), std, px, s / 2 + 0.004, pz, 0, k + g, 0, s, s, s, k % 3 === 1 ? '#e0443a' : '#ffe07a');
        put('fiocco', () => proietta(unite([masso(1, 0.1, 0.06, 0.05, 10).rotateY(0.5).translate(0.08, 0, 0), masso(2, 0.1, 0.06, 0.05, 10).rotateY(-0.5).translate(-0.08, 0, 0)])), std, px, s + 0.04, pz, 0, k, 0, 1.1, 1.1, 1.1, k % 3 === 1 ? '#e0443a' : '#ffe07a');
      }
    }
    if (f === 'raccolto' || f === 'zucche') {
      // balle di fieno e zucche intorno alla piazza
      for (let k = 0; k < 6; k++) {
        const p = at(k * 1.05 + 0.5, 10.2);
        put('fieno', () => proietta(unite([tornito([[0, -0.36], [0.3, -0.37], [0.4, -0.33], [0.43, 0], [0.4, 0.33], [0.3, 0.37], [0, 0.36]], 12), tornito([[0.42, -0.2], [0.45, -0.17], [0.42, -0.14]], 12), tornito([[0.42, 0.14], [0.45, 0.17], [0.42, 0.2]], 12)])), std, p.x, 0.42, p.z, 0, k, Math.PI / 2, 1, 1, 1, '#d8b04a');
        if (f === 'raccolto') {
          mettiZucca(p.x + 0.3, 0.84, p.z, k, 0.9, false);
        }
      }
    }
    if (f === 'raccolto') {
      // bancarelle con il tendone a righe e la merce
      for (const [ang, cloth] of [[Math.PI / 4, '#c0302a'], [(Math.PI * 5) / 4, '#2a6ab0'], [Math.PI * 1.6, '#3a8a3a']] as const) {
        const s = at(ang, 9.6);
        this.solidi.push({ ...s, r: 1.05 });
        const ry = -ang + Math.PI / 2;
        put('banco', () => proietta(blocco(1, 1, 1, 0.03)), std, s.x, 0.42, s.z, 0, ry, 0, 1.8, 0.08, 0.8, '#7a5a38');
        for (const dx of [-0.8, 0.8]) for (const dz of [-0.35, 0.35]) {
          const px = s.x + Math.cos(-ry) * dx - Math.sin(-ry) * dz;
          const pz = s.z + Math.sin(-ry) * dx + Math.cos(-ry) * dz;
          put('palo', () => proietta(ramo([[0, -0.5, 0], [0, 0, 0], [0, 0.5, 0]], [0.08, 0.06, 0.05], 6)), std, px, 0.8, pz, 0, 0, 0, 0.8, 1.6, 0.8, '#5a3e26');
        }
        for (let k = 0; k < 4; k++) put('tenda', () => proietta(blocco(1, 1, 1, 0.03)), std, s.x + Math.cos(-ry) * (-0.68 + k * 0.45), 1.62, s.z + Math.sin(-ry) * (-0.68 + k * 0.45), 0.25, ry, 0, 0.46, 0.04, 1.05, k % 2 ? '#f4ecd8' : cloth);
        for (let k = 0; k < 5; k++) put('merce', () => proietta(unite([masso(3, 0.1, 0.09, 0.1, 14), ramo([[0, 0.07, 0], [0.01, 0.12, 0]], [0.015, 0.01], 4)])), std, s.x + Math.cos(-ry) * (-0.6 + k * 0.3), 0.55, s.z + Math.sin(-ry) * (-0.6 + k * 0.3), 0, k, 0, 1, 1, 1, ['#d62e3a', '#e8a04a', '#8a5a2a', '#f2d04a', '#4caf50'][k]);
      }
      // la pedana delle zucche giganti
      const z0 = at(Math.PI, 9.3);
      put('pedana', () => proietta(blocco(1, 1, 1, 0.03)), std, z0.x, 0.1, z0.z, 0, Math.PI / 2, 0, 3.6, 0.2, 1.4, '#7a5a38');
      [1.25, 1.6, 1.4].forEach((s, k) => {
        mettiZucca(z0.x, 0.2, z0.z + (k - 1) * 1.15, Math.PI / 2, s * 1.6, false);
      });
    }
    if (f === 'zucche') {
      // zucche intagliate accese in cerchio e fantasmi buoni che girano intorno alla fontana
      for (let k = 0; k < 12; k++) {
        const p = at((k / 12) * Math.PI * 2 + 0.15, 8.6);
        mettiZucca(p.x, 0, p.z, Math.atan2(cx - p.x, cz - p.z), 0.8, true);
      }
      for (let k = 0; k < 5; k++) {
        const gh = this.ghost();
        gh.g.scale.setScalar(1.7);
        this.deco.add(gh.g);
        this.ghosts.push({ g: gh.g, ang: (k / 5) * Math.PI * 2, r: 3.2 + (k % 2) * 1.6, ph: k * 1.3, mats: gh.mats });
      }
    }
    if (f === 'lanterne') {
      // lanterne di carta che galleggiano sull'acqua più vicina alla piazza
      let best = -1;
      let bd = Infinity;
      for (let y = Math.max(0, Math.floor(cz) - 45); y < Math.min(d.h, cz + 45); y++)
        for (let x = Math.max(0, Math.floor(cx) - 45); x < Math.min(d.w, cx + 45); x++) {
          if (d.ground[y * d.w + x] !== G.ACQUA) continue;
          const dd = Math.hypot(x - cx, y - cz);
          if (dd < bd) ((bd = dd), (best = y * d.w + x));
        }
      if (best >= 0) {
        const wx = best % d.w;
        const wy = Math.floor(best / d.w);
        const spots: { x: number; y: number }[] = [];
        for (let r = 0; r < 10 && spots.length < 18; r++)
          for (let dy = -r; dy <= r; dy++)
            for (let dx = -r; dx <= r; dx++) {
              if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || spots.length >= 18) continue;
              const x = wx + dx;
              const y = wy + dy;
              if (x < 0 || y < 0 || x >= d.w || y >= d.h || d.ground[y * d.w + x] !== G.ACQUA) continue;
              if (spots.some((s) => Math.hypot(s.x - x, s.y - y) < 1.8)) continue;
              spots.push({ x, y });
            }
        for (const s of spots) {
          const l = this.lanternMesh(1);
          l.position.set(s.x + 0.5 + (Math.random() - 0.5) * 0.4, 0.15, s.y + 0.5 + (Math.random() - 0.5) * 0.4);
          this.deco.add(l);
          this.floaters.push({ m: l, y: 0.15, ph: Math.random() * 6 });
        }
      }
    }
    if (luci.length) this.addobbi.luci(luci);
    for (const b of batches.values()) {
      const m = new THREE.InstancedMesh(b.geo, b.mat, b.items.length);
      b.items.forEach((it, i) => {
        m.setMatrixAt(i, it.m);
        m.setColorAt(i, it.c);
      });
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
      this.deco.add(m);
    }
  }

  private clearDeco() {
    this.addobbi.smonta();
    this.solidi = [];
    this.deco.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (mat) for (const mm of Array.isArray(mat) ? mat : [mat]) mm.dispose();
    });
    this.deco.clear();
    this.flames = [];
    this.ghosts = [];
    this.ribbons = null;
    this.floaters = [];
    this.banners = [];
    this.embers = null;
  }

  /** Ogni fotogramma: costruisce/smonta le decorazioni, le anima, fa scoppiare i fuochi d'artificio. */
  frame(scene: THREE.Scene, root: THREE.Object3D | null, d: OverworldData | null, dt: number, hx: number, hz: number, t: number, night: number) {
    if (this.group.parent !== scene) scene.add(this.group);
    this.group.visible = !!root;
    if (!root || !d) return;
    if (d !== this.d) {
      this.d = d;
      this.cx = VILLAGE.x + 0.5;
      this.cz = VILLAGE.y + 0.5;
      this.built = '';
    }
    // si monta e si smonta quando nessuno guarda, o con calma all'alba: mai a metà di un fotogramma pieno
    const key = this.festa ?? '';
    if (key !== this.built) {
      this.built = key;
      if (this.festa) this.build(this.festa);
      else this.clearDeco();
    }
    const near = Math.hypot(hx - this.cx, hz - this.cz) < 70;
    this.deco.visible = near && !!this.festa;
    this.addobbi.frame(near && !!this.festa, dt, t, night, hx, hz, this.viva);
    if (this.deco.visible) {
      for (const f of this.flames) {
        const k = f.base * (0.85 + Math.sin(t * 9 + f.ph) * 0.1 + Math.sin(t * 23 + f.ph * 2) * 0.06);
        f.m.scale.set(f.m instanceof THREE.Sprite ? 3.2 * k : k, f.m instanceof THREE.Sprite ? 3.2 * k : k * (1 + Math.sin(t * 13 + f.ph) * 0.15), f.m instanceof THREE.Sprite ? 1 : k);
      }
      if (this.embers && Math.random() < dt * 10) this.burst(this.embers.x, 0.9, this.embers.z, Math.random() < 0.5 ? '#ffb03a' : '#ff5a1a', 1, 0.6);
      if (this.ribbons) this.ribbons.rotation.y = t * 0.6;
      for (const fl of this.floaters) {
        fl.m.position.y = fl.y + Math.sin(t * 1.6 + fl.ph) * 0.06;
        fl.m.rotation.y = t * 0.3 + fl.ph;
      }
      for (const b of this.banners) b.m.rotation.x = Math.sin(t * 1.8 + b.ph) * 0.08;
      // fantasmi: solo col buio, girano piano intorno alla fontana ondeggiando
      for (const g of this.ghosts) {
        const a = g.ang + t * 0.25 * (g.r > 4 ? -1 : 1);
        const vis = night > 0.35;
        g.g.visible = vis;
        if (!vis) continue;
        g.g.position.set(this.cx + Math.cos(a) * g.r, 0.8 + Math.sin(t * 1.5 + g.ph) * 0.3, this.cz + Math.sin(a) * g.r);
        g.g.rotation.y = -a + (g.r > 4 ? Math.PI : 0);
        g.g.rotation.z = Math.sin(t * 1.2 + g.ph) * 0.15;
        const op = Math.min(1, (night - 0.35) * 3);
        (g.mats[0] as THREE.MeshStandardMaterial).opacity = 0.7 * op;
        (g.mats[1] as THREE.MeshBasicMaterial).opacity = op;
      }
      // fuochi d'artificio sopra la piazza
      if (this.fireworks && night > 0.6) {
        this.fwT -= dt;
        if (this.fwT <= 0) {
          this.fwT = this.fireworks * (0.6 + Math.random() * 0.8);
          // sopra la piazza, un po' verso chi guarda: dall'alto si vedono bene anche da vicino
          const x = (Math.abs(hx - this.cx) < 20 ? hx : this.cx) + (Math.random() - 0.5) * 12;
          const z = (Math.abs(hz - this.cz) < 20 ? hz : this.cz) + 0.5 + Math.random() * 2.5;
          const y = 3.4 + Math.random() * 1.4;
          const cols = ['#ff5a8a', '#ffd84a', '#7dd0ff', '#9dff7a', '#ff9a3a', '#c88aff'];
          this.burst(x, y, z, cols[Math.floor(Math.random() * cols.length)], 70, 4.2);
          if (Math.random() < 0.4) this.burst(x, y, z, '#ffffff', 25, 2.4);
          this.onFirework?.(Math.hypot(x - hx, z - hz));
        }
      }
    }
    // particelle: salgono/si aprono, la gravità le tira giù, si spengono
    const P = this.fwPos;
    let alive = false;
    for (let i = 0; i < FW; i++) {
      const o = i * 3;
      if (this.fwLife[i] <= 0) {
        if (P[o + 1] !== -99) {
          P[o + 1] = -99;
          alive = true;
        }
        continue;
      }
      alive = true;
      this.fwLife[i] -= dt * 0.8;
      this.fwVel[o + 1] -= 2.2 * dt;
      this.fwVel[o] *= 1 - dt * 0.9;
      this.fwVel[o + 2] *= 1 - dt * 0.9;
      P[o] += this.fwVel[o] * dt;
      P[o + 1] += this.fwVel[o + 1] * dt;
      P[o + 2] += this.fwVel[o + 2] * dt;
      const k = Math.max(0, Math.min(1, this.fwLife[i]));
      const tw = 0.7 + Math.random() * 0.3;
      this.fwCol[o] = this.fwBase[o] * k * tw;
      this.fwCol[o + 1] = this.fwBase[o + 1] * k * tw;
      this.fwCol[o + 2] = this.fwBase[o + 2] * k * tw;
    }
    if (alive) {
      (this.fw.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (this.fw.geometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;
    }
  }

  /** Dove si balla: gli abitanti fermi qui muovono i piedi. */
  balla(x: number, z: number): boolean {
    return this.viva && !!this.festa && Math.hypot(x - this.cx, z - this.cz) < 12;
  }

  /**
   * Per il giro di preparazione della vista: un pezzo per ogni tipo di materiale di tutte le feste,
   * così al mattino della festa non si compila niente.
   */
  warmObjects(d: OverworldData): THREE.Object3D[] {
    this.d = d;
    this.cx = VILLAGE.x + 0.5;
    this.cz = VILLAGE.y + 0.5;
    const out = new Map<string, THREE.Object3D>();
    const prendi = (r: THREE.Object3D) =>
      r.traverse((o) => {
        const m = o as THREE.InstancedMesh;
        const mat = m.material as THREE.MeshStandardMaterial | undefined;
        if (!mat) return;
        const k = [o.type, mat.type, !!m.isInstancedMesh, !!m.instanceColor, !!mat.map, mat.transparent, mat.side, mat.blending, mat.toneMapped, mat.vertexColors, mat.flatShading, mat.fog, m.receiveShadow, Object.keys(m.geometry?.attributes ?? {}).join()].join('|');
        if (out.has(k)) return;
        const c = o.clone(false);
        if (m.isInstancedMesh) (c as THREE.InstancedMesh).count = Math.min(1, m.count);
        c.visible = true;
        c.frustumCulled = false;
        out.set(k, c);
      });
    for (const f of ['disgelo', 'lanterne', 'raccolto', 'zucche', 'ceppo'] as FestaId[]) {
      this.build(f);
      prendi(this.deco);
      prendi(this.addobbi.group);
      // si stacca senza buttare: i materiali servono al giro di preparazione
      this.deco.clear();
      this.addobbi.stacca();
      this.clearDeco();
    }
    for (const g of [this.lumino(true), this.lumino(false), this.lanternMesh(), this.carvedPumpkin(1, true)]) prendi(g);
    this.built = '';
    return [...out.values()];
  }
}
