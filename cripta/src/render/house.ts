import * as THREE from 'three';
import { blocco, caso, condivisiMat, Forme, masso, ramo, rifinisci, rullo, tornito } from './forme';
import { Lato } from './edifici';
import { materialeLiquido } from './acqua';
import { prendiGrotta } from './grotta';
import { assi, conci, intonaco, lastre, muratura, tappeto, trapunta } from './interni';
import { salaTrofei } from './trofei';
import type { HouseData, Furn, Deco } from '../game/house';

/**
 * L'interno della casa: pavimento di assi, muri d'intonaco con le travi, finestre con la luce
 * che entra di sbieco, il camino acceso, il letto, la cucina con la stufa e la pentola che fuma.
 * Il muro davanti alla camera è basso (vista in sezione), così si vede tutto dall'alto.
 */
export interface HouseView {
  group: THREE.Group;
  /** fiamme da far tremolare (con la luce che le segue) */
  flames: { flame: THREE.Mesh; x: number; z: number; s: number }[];
  /** luce del camino, che tremola più forte */
  fire: THREE.PointLight;
  fireAt: THREE.Vector3;
  /** dove nascono le braci del camino e il vapore della pentola */
  embers: THREE.Vector3;
  steam: THREE.Vector3;
  motes: THREE.Points;
  shafts: THREE.Mesh[];
  /** braci che brillano sul fondo del camino */
  coals: THREE.MeshBasicMaterial;
  style: NonNullable<HouseData['style']>;
  /** pesci dell'acquario, che nuotano avanti e indietro */
  fishes: THREE.Object3D[];
  /** c'è una pentola che fuma (solo in casa) */
  hasSteam: boolean;
}

// ───────────────────────── texture in pixel art ─────────────────────────

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rx = 1, ry = 1): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  draw(g);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  return t;
}

function rnd(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Fascio di luce: chiaro in alto, sfuma verso il pavimento e ai lati. */
let shaftAlpha: THREE.CanvasTexture | null = null;
function shaftTex() {
  shaftAlpha ??= canvasTex(16, 32, (g) => {
    for (let y = 0; y < 32; y++) {
      for (let x = 0; x < 16; x++) {
        const side = 1 - Math.abs(x - 7.5) / 8;
        const a = Math.max(0, (1 - y / 32) * Math.min(1, side * 2.2));
        const v = Math.round(a * 255);
        g.fillStyle = `rgb(${v},${v},${v})`;
        g.fillRect(x, y, 1, 1);
      }
    }
  });
  return shaftAlpha;
}

// ───────────────────────── mattoncini ─────────────────────────

const mat = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...o });
const glow = (color: string, opacity = 1) =>
  new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });

function box(w: number, h: number, d: number, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh {
  const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}

function cyl(rt: number, rb: number, h: number, m: THREE.Material, x = 0, y = 0, z = 0, seg = 8): THREE.Mesh {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}

const WOOD = '#6a4428';
const WOOD_D = '#3e2616';
const WOOD_L = '#946a44';
const IRON = '#2e2c30';
const BRASS = '#c9a24a';

// ───────────────────────── mobili ─────────────────────────

function furniture(f: Furn, quilt: THREE.Texture, stone: THREE.Texture, flames: HouseView['flames'], flameFn: (c: string) => THREE.Mesh): THREE.Group {
  const g = new THREE.Group();
  let w = f.w;
  let d = f.h;
  let rot = f.face ?? 0;
  // i mobili comprati si girano verso la stanza: sui muri laterali il lato lungo va lungo il muro
  if (f.tag) {
    const long = Math.max(f.w, f.h);
    const short = Math.min(f.w, f.h);
    if (f.kind === 'libreria') {
      w = short;
      d = long;
      rot -= Math.PI / 2;
    } else if (Math.abs(Math.sin(rot)) > 0.5) {
      w = f.h;
      d = f.w;
    }
  }
  const wood = mat(WOOD);
  const dark = mat(WOOD_D);
  const light = mat(WOOD_L);
  const addFlame = (x: number, y: number, z: number, s = 0.7) => {
    const fl = flameFn('#ffb04a');
    fl.scale.setScalar(s);
    fl.position.set(x, y, z);
    g.add(fl);
    flames.push({ flame: fl, x: f.x + w / 2 + x, z: f.y + d / 2 + z, s });
  };
  /** un pezzo di forma libera: colore, posizione, rotazione; `metallo` per ottone, ferro e acciaio */
  const P = (geo: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, metallo = false) => {
    const m = new THREE.Mesh(geo, mat(c, metallo ? { metalness: 0.6, roughness: 0.4 } : {}));
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = m.receiveShadow = true;
    g.add(m);
    return m;
  };
  /** cuscini, materassi e stoffe: spigoli molto morbidi */
  const soffice = (w2: number, h2: number, d2: number, c: string, x: number, y: number, z: number, r = 0.07) => P(blocco(w2, h2, d2, Math.min(r, h2 * 0.42, w2 * 0.42, d2 * 0.42)), c, x, y, z);
  /** gamba tornita alta h */
  const gamba = (x: number, z: number, h: number, r = 0.055, c = WOOD_D) => P(tornito([[0, 0], [r * 0.7, 0], [r * 0.9, h * 0.1], [r * 0.6, h * 0.18], [r * 1.1, h * 0.55], [r * 0.7, h * 0.72], [r * 1.15, h * 0.8], [r * 1.15, h], [0, h]], 7), c, x, 0, z);
  /** botte panciuta con i cerchi e il coperchio incassato */
  const botte = (x: number, y: number, z: number, r: number, h: number, c = '#7d5230') => {
    P(tornito([[0, 0.03 * h], [r * 0.74, 0.03 * h], [r * 0.76, 0], [r * 0.84, 0], [r, h * 0.34], [r, h * 0.66], [r * 0.84, h], [r * 0.76, h], [r * 0.74, h * 0.96], [0, h * 0.96]], 11), c, x, y, z);
    for (const [q, k] of [[0.1, 0.9], [0.36, 1.012], [0.64, 1.012], [0.9, 0.9]]) P(tornito([[r * k * 0.98, -0.025], [r * k + 0.013, -0.02], [r * k + 0.013, 0.02], [r * k * 0.98, 0.025]], 11), '#4a4a52', x, y + h * q, z);
  };
  switch (f.kind) {
    case 'letto': {
      // letto di legno intagliato: testiera ad arco, montanti torniti, materasso alto, trapunta che cade ai lati
      g.add(box(w - 0.12, 0.24, d - 0.14, dark, 0, 0.22, 0));
      soffice(w - 0.2, 0.22, d - 0.26, '#efe6d2', 0, 0.44, 0.03);
      const qm = new THREE.MeshStandardMaterial({ map: quilt, roughness: 0.95 });
      const q = new THREE.Mesh(new THREE.BoxGeometry(w - 0.12, 0.1, d * 0.62), qm);
      q.position.set(0, 0.56, d * 0.17);
      q.castShadow = q.receiveShadow = true;
      g.add(q);
      for (const sx of [-1, 1]) g.add(box(0.05, 0.22, d * 0.6, qm, sx * (w / 2 - 0.07), 0.46, d * 0.17));
      g.add(box(w - 0.16, 0.2, 0.06, qm, 0, 0.47, d / 2 - 0.12));
      // risvolto del lenzuolo e due cuscini gonfi
      soffice(w - 0.14, 0.08, 0.3, '#fbf6ea', 0, 0.61, -d * 0.12, 0.03);
      for (const px of [-0.42, 0.42]) soffice(0.74, 0.2, 0.44, '#fbf6ea', px, 0.64, -d / 2 + 0.42, 0.08).rotation.x = -0.22;
      for (let i = 0; i < 5; i++) g.add(box((w - 0.24) / 5 - 0.02, 1.0 - Math.abs(i - 2) * 0.09, 0.09, i % 2 ? wood : light, -w / 2 + 0.12 + ((i + 0.5) * (w - 0.24)) / 5, 0.62 - Math.abs(i - 2) * 0.045, -d / 2 + 0.06));
      for (const sx of [-1, 1]) P(ramo([[sx * (w / 2 - 0.05), 1.08, 0], [sx * w * 0.27, 1.24, 0], [0, 1.3, 0]], [0.06, 0.07, 0.075], 6), WOOD_L, 0, 0, -d / 2 + 0.06);
      P(new THREE.OctahedronGeometry(0.13, 0).scale(1, 1.1, 0.4), '#b8443c', 0, 0.92, -d / 2 + 0.12);
      for (const px of [-w / 2 + 0.06, w / 2 - 0.06]) {
        P(tornito([[0, 0], [0.08, 0], [0.07, 0.12], [0.09, 0.3], [0.09, 0.7], [0.06, 0.8], [0.09, 1.05], [0.06, 1.18], [0.1, 1.26], [0.08, 1.38], [0, 1.44]], 8), WOOD_D, px, 0, -d / 2 + 0.05);
        P(tornito([[0, 0], [0.08, 0], [0.07, 0.12], [0.09, 0.3], [0.09, 0.5], [0.05, 0.56], [0.1, 0.64], [0.07, 0.75], [0, 0.78]], 8), WOOD_D, px, 0, d / 2 - 0.06);
      }
      g.add(box(w - 0.1, 0.36, 0.08, wood, 0, 0.36, d / 2 - 0.05));
      break;
    }
    case 'comodino': {
      for (const sx of [-0.27, 0.27]) for (const sz of [-0.22, 0.22]) gamba(sx, sz, 0.2, 0.05);
      g.add(box(0.66, 0.44, 0.56, wood, 0, 0.38, 0));
      g.add(box(0.78, 0.06, 0.68, light, 0, 0.63, 0));
      // due cassetti con la cornice e i pomoli
      for (const y of [0.28, 0.48]) {
        g.add(box(0.54, 0.16, 0.05, light, 0, y, 0.28));
        P(tornito([[0, 0], [0.018, 0], [0.036, 0.03], [0, 0.05]], 6), BRASS, 0, y, 0.305, Math.PI / 2, 0, 0, true);
      }
      P(tornito([[0, 0], [0.13, 0], [0.15, 0.04], [0.12, 0.03], [0, 0.02]], 9), BRASS, -0.12, 0.66, 0, 0, 0, 0, true);
      P(tornito([[0, 0], [0.055, 0], [0.04, 0.08], [0.045, 0.2], [0, 0.18]], 7), '#efe6cc', -0.12, 0.68, 0);
      addFlame(-0.12, 0.95, 0, 0.55);
      for (const [c, y, r] of [['#5a2a6a', 0.69, 0.1], ['#2f5a4a', 0.75, -0.25]] as const) {
        P(blocco(0.24, 0.055, 0.32, 0.012), c, 0.18, y, 0.04, 0, r, 0);
        P(blocco(0.21, 0.035, 0.305, 0), '#f0e6cc', 0.195, y, 0.05, 0, r, 0);
      }
      break;
    }
    case 'armadio': {
      // armadio a due ante bombate: zoccolo, cornice sporgente, pannelli in rilievo, cimasa
      for (const sx of [-1, 1]) for (const sz of [-0.4, 0.16]) P(tornito([[0, 0], [0.05, 0], [0.09, 0.08], [0.07, 0.14], [0, 0.14]], 7), WOOD_D, sx * (w / 2 - 0.16), 0, sz);
      g.add(box(w - 0.14, 1.84, 0.66, wood, 0, 1.03, -0.12));
      g.add(box(w - 0.02, 0.12, 0.78, light, 0, 0.18, -0.12));
      g.add(box(w - 0.02, 0.1, 0.78, light, 0, 1.94, -0.12));
      g.add(box(w + 0.08, 0.08, 0.86, dark, 0, 2.03, -0.12));
      P(ramo([[-w * 0.36, 2.07, 0], [0, 2.22, 0], [w * 0.36, 2.07, 0]], [0.05, 0.07, 0.05], 6), WOOD_L, 0, 0, 0.18);
      const dw = (w - 0.3) / 2;
      for (const sx of [-1, 1]) {
        const x = sx * (dw / 2 + 0.02);
        g.add(box(dw, 1.6, 0.06, light, x, 1.06, 0.22));
        g.add(box(dw - 0.18, 0.72, 0.05, wood, x, 1.4, 0.255));
        g.add(box(dw - 0.18, 0.52, 0.05, wood, x, 0.62, 0.255));
        P(new THREE.OctahedronGeometry(0.12, 0).scale(1, 1.6, 0.25), WOOD_L, x, 1.4, 0.285);
        P(tornito([[0, 0], [0.02, 0], [0.04, 0.035], [0, 0.055]], 6), BRASS, sx * 0.09, 1.05, 0.25, Math.PI / 2, 0, 0, true);
      }
      // cappello a tesa larga e cesta di vimini sopra
      P(tornito([[0, 0], [0.32, 0], [0.33, 0.03], [0.19, 0.05], [0.17, 0.22], [0.1, 0.27], [0, 0.24]], 9), '#7a4632', -0.42, 2.07, -0.1);
      P(tornito([[0.17, 0.055], [0.2, 0.06], [0.19, 0.1], [0.17, 0.1]], 9), '#c9a24a', -0.42, 2.07, -0.1);
      P(tornito([[0, 0], [0.2, 0], [0.26, 0.22], [0.28, 0.24], [0.24, 0.26], [0.2, 0.2], [0, 0.18]], 9), '#c09a5a', 0.45, 2.07, -0.12);
      break;
    }
    case 'baule': {
      // cassa di assi a due toni, coperchio a botte con le doghe, piedini e maniglie
      for (let i = 0; i < 3; i++) g.add(box(w - 0.2, 0.15, 0.7, i % 2 ? light : wood, 0, 0.13 + i * 0.155, 0));
      g.add(box(w - 0.26, 0.46, 0.64, dark, 0, 0.28, 0));
      for (let i = 0; i < 7; i++) {
        const a = ((i + 0.5) / 7) * Math.PI;
        P(blocco(w - 0.18, 0.05, 0.17, 0.012), i % 2 ? WOOD : '#7d5232', 0, 0.5 + Math.sin(a) * 0.335, Math.cos(a) * 0.335, Math.PI / 2 - a, 0, 0);
      }
      for (const sx of [-1, 1]) {
        P(rullo(0.33, 0.33, 0.05, 14), WOOD_D, sx * (w / 2 - 0.14), 0.5, 0, 0, 0, Math.PI / 2);
        P(new THREE.TorusGeometry(0.075, 0.018, 5, 9, Math.PI), IRON, sx * (w / 2 - 0.09), 0.34, 0, Math.PI, Math.PI / 2, 0, true);
        for (const sz of [-0.27, 0.27]) P(rullo(0.06, 0.06, 0.06, 7), IRON, sx * (w / 2 - 0.2), 0.03, sz, 0, 0, 0, true);
      }
      const forz = f.tag === 'forziere';
      // il forziere senza fondo: cerchiature d'oro, rune azzurre che pulsano e una gemma sulla serratura
      const band = forz ? mat(BRASS, { metalness: 0.75, roughness: 0.35 }) : mat(IRON, { metalness: 0.5 });
      for (const px of [-0.55, 0, 0.55]) {
        g.add(box(0.08, 0.46, 0.75, band, px, 0.27, 0));
        for (let i = 0; i < 7; i++) {
          const a = ((i + 0.5) / 7) * Math.PI;
          const b = box(0.08, 0.03, 0.185, band, px, 0.5 + Math.sin(a) * 0.37, Math.cos(a) * 0.37);
          b.rotation.x = Math.PI / 2 - a;
          g.add(b);
        }
      }
      // serratura a scudo con la linguetta che scende dal coperchio, buco della chiave e borchie
      P(blocco(0.24, 0.15, 0.04, 0.012), BRASS, 0, 0.41, 0.37, 0, 0, 0, true);
      P(tornito([[0, -0.02], [0.12, -0.02], [0.12, 0.02], [0, 0.02]], 16, 1, 0.7).rotateX(Math.PI / 2), BRASS, 0, 0.335, 0.37, 0, 0, 0, true);
      P(blocco(0.11, 0.17, 0.03, 0.012), '#8a6628', 0, 0.47, 0.395, 0, 0, 0, true);
      P(rullo(0.022, 0.022, 0.02, 9).rotateX(Math.PI / 2), '#140d06', 0, 0.365, 0.392);
      P(blocco(0.018, 0.06, 0.02, 0), '#140d06', 0, 0.33, 0.392);
      for (const px of [-0.55, 0, 0.55]) for (const y of px ? [0.1, 0.25, 0.4] : [0.1, 0.2]) P(tornito([[0.022, 0], [0.017, 0.012], [0, 0.018]], 8).rotateX(Math.PI / 2), forz ? '#f0cc6a' : BRASS, px, y, 0.376, 0, 0, 0, true);
      for (const px of [-0.55, 0, 0.55]) for (const a of [0.5, 1.15, 1.95, 2.6]) P(tornito([[0.022, 0], [0.017, 0.012], [0, 0.018]], 8).rotateX(Math.PI / 2 - a), forz ? '#f0cc6a' : BRASS, px, 0.5 + Math.sin(a) * 0.384, Math.cos(a) * 0.384, 0, 0, 0, true);
      for (const sx of [-1, 1]) for (const y of [0.09, 0.44]) P(blocco(0.17, 0.07, 0.03, 0.008), forz ? BRASS : IRON, sx * (w / 2 - 0.19), y, 0.358, 0, 0, 0, true);
      if (forz) {
        g.add(box(w - 0.12, 0.06, 0.76, band, 0, 0.04, 0));
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), glow('#7ae7ff'));
        gem.position.set(0, 0.44, 0.42);
        g.add(gem);
        for (const px of [-0.28, 0.28]) g.add(box(0.14, 0.03, 0.02, glow('#5ad8ff', 0.85), px, 0.3, 0.36));
        for (const px of [-0.28, 0.28]) g.add(box(0.03, 0.14, 0.02, glow('#5ad8ff', 0.85), px, 0.3, 0.36));
      }
      break;
    }
    case 'camino': {
      // camino di pietra con la cappa che sale fino al soffitto, mensola e ceppi accesi
      const W2 = w + 0.3;
      // due pilastri e l'architrave: in mezzo la bocca aperta, dove si vede il fuoco
      const SASSI = ['#8a8278', '#766f66', '#9a9286', '#6a645c'];
      const concio = (cw: number, ch: number, cd: number, x: number, y: number, z: number) => P(blocco(cw - 0.02, ch - 0.02, cd, 0.03), SASSI[Math.floor(caso(x * 3, y * 5, z) * 4)], x, y, z);
      for (const sx of [-1, 1]) {
        g.add(box(0.46, 1.3, 0.84, mat('#4a443e'), sx * (W2 / 2 - 0.25), 0.65, -0.1));
        for (let r = 0; r < 5; r++) concio(0.5 + (r % 2) * 0.06, 0.25, 0.92, sx * (W2 / 2 - 0.25), 0.13 + r * 0.25, -0.1);
      }
      // architrave ad arco: conci a cuneo con la chiave al centro
      for (let i = 0; i < 7; i++) {
        const u = (i - 3) / 3.5;
        P(blocco((W2 - 0.9) / 7, 0.36 + (i === 3 ? 0.08 : 0), 0.94 + (i === 3 ? 0.06 : 0), 0.03), SASSI[(i * 3) % 4], (u * (W2 - 0.9)) / 2, 1.12 - Math.abs(u) * 0.05, -0.1, 0, 0, -u * 0.12);
      }
      g.add(box(W2 - 1, 0.95, 0.12, mat('#1a0e08', { roughness: 1 }), 0, 0.47, -0.5));
      for (const sx of [-1, 1]) g.add(box(0.06, 0.95, 0.8, mat('#24140c', { roughness: 1 }), sx * (W2 / 2 - 0.53), 0.47, -0.1));
      // cappa che si stringe salendo, a corsi sfalsati
      for (let r = 0; r < 7; r++) {
        const cw = w - 0.2 - r * 0.16, n = 5;
        for (let i = 0; i < n; i++) concio(cw / n, 0.34, 0.7 - r * 0.03, -cw / 2 + ((i + 0.5) * cw) / n + (r % 2 ? 0.05 : -0.05), 1.58 + r * 0.34, -0.25);
      }
      g.add(box(W2 + 0.2, 0.16, 1.05, mat('#5a3a24'), 0, 1.36, -0.05));
      const coals = materialeLiquido('brace', '#ff5a1a', 1);
      const letto = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24).scale(W2 - 1.05, 0.62, 1).rotateX(-Math.PI / 2).translate(0, 0.13, -0.12), coals);
      g.add(letto);
      for (let i = 0; i < 9; i++) P(masso(i + 2, 0.13, 0.08, 0.1, 10), i % 2 ? '#2c1c16' : '#3a3230', (i - 4) * ((W2 - 1.3) / 9), 0.1, 0.12 + (i % 3) * 0.05 - (i % 2) * 0.32);
      // alari di ferro e ceppi incrociati
      for (const sx of [-0.55, 0.55]) g.add(box(0.06, 0.3, 0.5, mat(IRON, { metalness: 0.5 }), sx, 0.15, -0.1));
      const log = mat('#4a2a18');
      const l1 = cyl(0.1, 0.1, 1.2, log, 0, 0.22, -0.05, 6);
      l1.rotation.z = Math.PI / 2;
      l1.rotation.y = 0.25;
      g.add(l1);
      const l2 = cyl(0.09, 0.09, 1.1, log, 0, 0.32, -0.15, 6);
      l2.rotation.z = Math.PI / 2;
      l2.rotation.y = -0.3;
      g.add(l2);
      // tre fiamme grandi
      for (const [x, s] of [[-0.45, 1.6], [0, 2.4], [0.45, 1.7], [-0.2, 1.2], [0.25, 1.3]] as const) addFlame(x, 0.5, -0.08, s);
      // focolare davanti
      for (let i = 0; i < 6; i++) concio((w + 0.6) / 6, 0.08, 0.5, -(w + 0.6) / 2 + ((i + 0.5) * (w + 0.6)) / 6, 0.04, 0.6);
      // sulla mensola: candele, un orologio e una spada appesa sopra
      for (const x of [-1.2, 1.2]) {
        g.add(cyl(0.05, 0.05, 0.24, mat('#efe6cc'), x, 1.54, -0.05));
        addFlame(x, 1.74, -0.05, 0.6);
      }
      g.add(box(0.36, 0.42, 0.22, dark, 0.4, 1.65, -0.1));
      g.add(cyl(0.13, 0.13, 0.02, mat('#efe6cc'), 0.4, 1.72, 0.02, 12).rotateX(Math.PI / 2));
      const sword = new THREE.Group();
      sword.add(box(0.08, 1.3, 0.03, mat('#c8ccd4', { metalness: 0.7, roughness: 0.3 }), 0, 0, 0));
      sword.add(box(0.4, 0.06, 0.06, mat(BRASS), 0, -0.5, 0));
      sword.add(box(0.06, 0.24, 0.06, mat('#3a2416'), 0, -0.66, 0));
      sword.rotation.z = Math.PI / 2 + 0.15;
      sword.position.set(0, 2.2, 0.14);
      g.add(sword);
      // scudo di famiglia
      g.add(cyl(0.3, 0.3, 0.06, mat('#8a2a2a'), 0, 2.2, 0.16, 10).rotateX(Math.PI / 2));
      g.add(box(0.1, 0.36, 0.04, mat(BRASS), 0, 2.2, 0.2));
      g.userData.coals = coals;
      break;
    }
    case 'poltrona': {
      // poltrona bergère: schienale con le orecchie, braccioli arrotolati, cuscino gonfio, bottoni
      const c0 = '#7a3030', c1 = '#93403c', c2 = '#5f2426';
      soffice(0.78, 0.26, 0.72, c2, 0, 0.27, 0.02);
      soffice(0.62, 0.18, 0.62, c1, 0, 0.47, 0.08, 0.08);
      soffice(0.72, 0.78, 0.2, c0, 0, 0.78, -0.3, 0.08).rotation.x = -0.1;
      P(ramo([[-0.36, 1.08, -0.34], [0, 1.24, -0.36], [0.36, 1.08, -0.34]], [0.07, 0.09, 0.07], 7), c1);
      for (const sx of [-1, 1]) {
        soffice(0.14, 0.4, 0.68, c0, sx * 0.38, 0.45, 0.03, 0.05);
        P(rullo(0.1, 0.1, 0.7, 9), c1, sx * 0.39, 0.67, 0.04, Math.PI / 2, 0, 0);
        P(rullo(0.06, 0.06, 0.02, 8), BRASS, sx * 0.39, 0.67, 0.4, Math.PI / 2, 0, 0, true);
        soffice(0.12, 0.42, 0.26, c0, sx * 0.35, 0.92, -0.2, 0.05);
        for (const sz of [-0.27, 0.3]) P(tornito([[0, 0], [0.03, 0], [0.055, 0.1], [0.04, 0.15], [0, 0.15]], 6), WOOD_D, sx * 0.32, 0, sz);
      }
      for (const [x, y] of [[-0.17, 0.98], [0.17, 0.98], [0, 0.82], [-0.17, 0.68], [0.17, 0.68]]) P(new THREE.OctahedronGeometry(0.028, 0), BRASS, x, y, -0.185, 0, 0, 0, true);
      // coperta a righe buttata sul bracciolo
      for (let i = 0; i < 4; i++) P(blocco(0.24, 0.035, 0.12, 0.012), i % 2 ? '#e0c468' : '#c8963c', 0.4, 0.78, -0.13 + i * 0.12);
      for (let i = 0; i < 4; i++) P(blocco(0.035, 0.24, 0.12, 0.012), i % 2 ? '#e0c468' : '#c8963c', 0.51, 0.66, -0.13 + i * 0.12);
      break;
    }
    case 'libreria': {
      // libreria a giorno: fianchi, ripiani e libri veri di altezze e colori diversi, qualcuno sdraiato
      const L = d - 0.1;
      g.add(box(0.06, 2.1, L, dark, -0.34, 1.05, 0));
      for (const sz of [-1, 1]) g.add(box(0.5, 2.1, 0.09, wood, -0.12, 1.05, sz * (L / 2 - 0.045)));
      g.add(box(0.6, 0.12, d + 0.04, light, -0.1, 0.06, 0));
      g.add(box(0.62, 0.1, d + 0.06, light, -0.1, 2.12, 0));
      P(ramo([[0.16, 2.16, -L * 0.4], [0.16, 2.28, 0], [0.16, 2.16, L * 0.4]], [0.04, 0.06, 0.04], 6), WOOD_L);
      const COL = ['#8a2f2f', '#2f5a7a', '#4d7a3a', '#b08a3a', '#6a3a7a', '#a8502a', '#d8c8a0', '#2f6a60'];
      const r = rnd(31 + Math.round(f.x * 7 + f.y));
      for (let k = 0; k < 5; k++) {
        const y = 0.12 + k * 0.4;
        if (k) g.add(box(0.48, 0.045, L - 0.1, wood, -0.12, y, 0));
        let z = -L / 2 + 0.12;
        while (z < L / 2 - 0.2) {
          const bw = 0.05 + r() * 0.05, bh = 0.23 + r() * 0.1;
          if (r() < 0.12) {
            // pila sdraiata
            for (let q = 0; q < 3; q++) P(blocco(0.24, 0.05, 0.2, 0.01), COL[Math.floor(r() * 8)], -0.02, y + 0.05 + q * 0.052, z + 0.1, 0, (r() - 0.5) * 0.3, 0);
            z += 0.25;
            continue;
          }
          const c = COL[Math.floor(r() * 8)];
          P(blocco(0.28, bh, bw - 0.008, 0.01), c, -0.02 + r() * 0.03, y + 0.022 + bh / 2, z + bw / 2, r() < 0.1 ? 0.18 : 0, 0, 0);
          if (r() < 0.4) P(blocco(0.01, 0.03, bw, 0), '#e0c060', 0.135, y + bh * 0.8, z + bw / 2);
          z += bw + (r() < 0.12 ? 0.08 : 0.004);
        }
      }
      // teschio, mappamondo e candela in cima
      P(masso(5, 0.12, 0.12, 0.14, 15), '#e0d4ba', 0.0, 2.28, -L * 0.3);
      P(new THREE.IcosahedronGeometry(0.13, 1), '#5a86a8', 0, 2.38, 0.02);
      P(tornito([[0, 0], [0.09, 0], [0.03, 0.05], [0.03, 0.1], [0, 0.1]], 7), BRASS, 0, 2.17, 0.02, 0, 0, 0, true);
      P(tornito([[0, 0], [0.055, 0], [0.04, 0.08], [0.045, 0.2], [0, 0.18]], 7), '#efe6cc', 0, 2.17, L * 0.3);
      addFlame(0.0, 2.43, L * 0.3, 0.5);
      break;
    }
    case 'bancone': {
      // cucina: mobile a telaio con le ante bugnate, piano di legno spesso, tagliere col pane,
      // coltello, verdure, barattoli col tappo, piatti in piedi sulla mensola e pentole appese
      const F1 = WOOD, F2 = WOOD_L, F3 = WOOD_D;
      P(blocco(w - 0.09, 0.74, 0.74, 0.02), F3, 0, 0.49, -0.05);
      P(blocco(w - 0.14, 0.12, 0.66, 0.02), '#2c1c10', 0, 0.06, -0.07);
      P(blocco(w + 0.06, 0.075, 0.92, 0.025), F2, 0, 0.9, -0.05);
      P(blocco(w - 0.02, 0.05, 0.82, 0.012), F1, 0, 0.84, -0.05);
      for (let i = 0; i <= w; i++) P(blocco(0.09, 0.72, 0.05, 0.012), F1, -w / 2 + 0.06 + (i * (w - 0.12)) / w, 0.47, 0.34);
      for (const y of [0.15, 0.665]) P(blocco(w - 0.05, 0.07, 0.045, 0.012), F1, 0, y, 0.34);
      for (let i = 0; i < w; i++) {
        const x = -w / 2 + 0.5 + i, pari = i % 2 === 0;
        // cassetto in alto e anta con la specchiatura rialzata
        P(blocco(0.8, 0.12, 0.04, 0.012), F2, x, 0.755, 0.345);
        P(tornito([[0, 0], [0.03, 0.01], [0.032, 0.03], [0, 0.04]], 8).rotateX(Math.PI / 2), BRASS, x, 0.755, 0.365, 0, 0, 0, true);
        P(blocco(0.8, 0.44, 0.03, 0.012), F1, x, 0.41, 0.335);
        P(blocco(0.56, 0.24, 0.05, 0.03), F2, x, 0.41, 0.345);
        for (const [ox, oy, ww, hh] of [[0, 0.165, 0.76, 0.07], [0, -0.165, 0.76, 0.07], [-0.345, 0, 0.07, 0.4], [0.345, 0, 0.07, 0.4]]) P(blocco(ww, hh, 0.045, 0.01), '#7a5030', x + ox, 0.41 + oy, 0.35);
        P(ramo([[x + (pari ? 0.27 : -0.27), 0.47, 0.37], [x + (pari ? 0.27 : -0.27), 0.41, 0.41], [x + (pari ? 0.27 : -0.27), 0.35, 0.37]], [0.013, 0.015, 0.013], 6), BRASS, 0, 0, 0, 0, 0, 0, true);
      }
      // tagliere col manico, pagnotta incisa con due fette, coltello
      P(blocco(0.62, 0.035, 0.4, 0.015), '#b98a58', -1.2, 0.955, 0.06, 0, 0.12, 0);
      P(blocco(0.16, 0.034, 0.1, 0.02), '#b98a58', -0.83, 0.955, 0.01, 0, 0.12, 0);
      P(masso(7, 0.2, 0.095, 0.12, 22), '#c48c48', -1.3, 1.05, 0.04, 0, 0.2, 0);
      for (let k = 0; k < 3; k++) P(blocco(0.02, 0.022, 0.13, 0), '#f0d8a4', -1.39 + k * 0.08, 1.135 - Math.abs(k - 1) * 0.012, 0.04, 0, 0.5, 0);
      for (let k = 0; k < 2; k++) P(tornito([[0, 0], [0.075, 0], [0.085, 0.012], [0.075, 0.025], [0, 0.025]], 12, 1, 0.8), k ? '#e8cc92' : '#dcb878', -1.08 + k * 0.05, 0.975 + k * 0.024, 0.13);
      P(blocco(0.24, 0.012, 0.045, 0.004), '#ccd2da', -0.93, 0.98, 0.2, 0, 0.3, 0, true);
      P(rullo(0.018, 0.016, 0.12, 7), '#4a2c1a', -0.77, 0.985, 0.15, 0, 0.3, Math.PI / 2);
      // ciotola di verdure: pomodori, carote col ciuffo, un cavolo a foglie
      P(tornito([[0, 0], [0.09, 0], [0.18, 0.08], [0.19, 0.1], [0.16, 0.09], [0, 0.03]], 13), '#9a6a40', 0.25, 0.94, 0.02);
      for (let k = 0; k < 5; k++) {
        const a = k * 1.26;
        P(tornito([[0, 0], [0.05, 0.012], [0.062, 0.05], [0.04, 0.085], [0, 0.08]], 10), k % 2 ? '#d8402a' : '#e05a34', 0.25 + Math.cos(a) * 0.075, 0.99 + (k === 4 ? 0.05 : 0), 0.02 + Math.sin(a) * 0.075);
        P(new THREE.OctahedronGeometry(0.016), '#4a7a2a', 0.25 + Math.cos(a) * 0.075, 1.08 + (k === 4 ? 0.05 : 0), 0.02 + Math.sin(a) * 0.075);
      }
      for (let k = 0; k < 3; k++) {
        P(ramo([[0.5, 0.965, -0.02 + k * 0.07], [0.62, 0.97, 0.0 + k * 0.07], [0.76, 0.955, 0.03 + k * 0.06]], [0.034, 0.026, 0.004], 8), '#e8842a');
        for (let q = 0; q < 3; q++) P(ramo([[0.5, 0.97, -0.02 + k * 0.07], [0.42 - q * 0.01, 1.0 + q * 0.012, -0.05 + k * 0.07 + q * 0.03]], [0.01, 0.003], 4), '#5a9a34');
      }
      // barattoli col tappo di stoffa legato
      for (const [x, c, t] of [[1.25, '#6a90b0', '#d8c8a0'], [1.52, '#b0683e', '#c05040'], [1.78, '#8cae62', '#e4dcc4']] as const) {
        if (x > w / 2 - 0.12) continue;
        P(tornito([[0, 0], [0.085, 0], [0.098, 0.03], [0.098, 0.19], [0.07, 0.225], [0.07, 0.25], [0, 0.25]], 12), c, x, 0.94, -0.2);
        P(tornito([[0.1, -0.03], [0.085, 0.005], [0.08, 0.03], [0, 0.04]], 12), t, x, 1.18, -0.2);
      }
      // mensola su due staffe, piatti dipinti in piedi, pentole di rame ai ganci
      P(blocco(w - 0.4, 0.055, 0.3, 0.015), F2, 0, 1.7, -0.32);
      P(blocco(w - 0.4, 0.05, 0.03, 0.01), F1, 0, 1.75, -0.19);
      for (const sx of [-1, 1]) P(ramo([[sx * (w / 2 - 0.4), 1.38, -0.45], [sx * (w / 2 - 0.4), 1.52, -0.32], [sx * (w / 2 - 0.4), 1.68, -0.21]], [0.028, 0.032, 0.028], 6), F3);
      for (let i = 0; i < 6; i++) {
        const x = -1.6 + i * 0.62;
        if (Math.abs(x) > w / 2 - 0.3) continue;
        const giro = Math.PI / 2 - 0.25;
        P(tornito([[0, 0], [0.09, 0], [0.155, 0.022], [0.155, 0.032], [0.09, 0.014], [0, 0.014]], 18), '#ece4d4', x, 1.885, -0.39, giro);
        P(tornito([[0.118, 0.018], [0.135, 0.028], [0.13, 0.03]], 18), i % 2 ? '#3a6a9a' : '#b04a3a', x, 1.886, -0.388, giro);
      }
      for (const [x, r2] of [[-0.6, 0.17], [0.2, 0.13], [0.9, 0.19]] as const) {
        P(ramo([[x, 1.68, -0.3], [x, 1.5, -0.3], [x, 1.42, -0.27]], [0.01, 0.01, 0.012], 5), IRON, 0, 0, 0, 0, 0, 0, true);
        P(ramo([[x - r2, 1.27, -0.28], [x - r2 * 0.5, 1.42, -0.28], [x + r2 * 0.5, 1.42, -0.28], [x + r2, 1.27, -0.28]], [0.012, 0.012, 0.012, 0.012], 5), IRON, 0, 0, 0, 0, 0, 0, true);
        P(tornito([[0, 0], [r2 * 0.7, 0], [r2 * 0.98, r2 * 0.3], [r2, r2 * 0.75], [r2 * 1.08, r2 * 0.8], [r2 * 0.92, r2 * 0.82], [r2 * 0.88, r2 * 0.3], [0, r2 * 0.12]], 14), '#b0683c', x, 1.27 - r2 * 0.8, -0.28, 0, 0, 0, true);
      }
      break;
    }
    case 'stufa': {
      // stufa di ghisa: piedi a zampa, corpo bombato con le cornici, sportello del fuoco con la grata
      // e la fiamma vera dietro, forno col termometro, cerchi di cottura, corrimano d'ottone, tubo a gomiti
      const G0 = '#3c3a42', G1 = '#55525c', G2 = '#2a2830';
      const W3 = w - 0.2;
      for (const sx of [-1, 1]) for (const sz of [-0.36, 0.26]) P(ramo([[sx * (W3 / 2 + 0.02), 0.015, sz + 0.09 * Math.sign(sz)], [sx * (W3 / 2 - 0.05), 0.06, sz + 0.03], [sx * (W3 / 2 - 0.03), 0.14, sz], [sx * (W3 / 2 - 0.12), 0.24, sz]], [0.05, 0.035, 0.05, 0.07], 8), G0, 0, 0, 0, 0, 0, 0, true);
      P(blocco(W3, 0.7, 0.76, 0.05), G0, 0, 0.54, -0.05, 0, 0, 0, true);
      P(blocco(W3 + 0.14, 0.07, 0.94, 0.025), G1, 0, 0.93, -0.05, 0, 0, 0, true);
      P(blocco(W3 + 0.08, 0.04, 0.87, 0.015), G2, 0, 0.875, -0.05, 0, 0, 0, true);
      P(blocco(W3 + 0.09, 0.07, 0.87, 0.025), G1, 0, 0.215, -0.05, 0, 0, 0, true);
      // sportello del fuoco: bocca nera, braci, fiamma, grata, cornice e cerniere
      P(blocco(0.6, 0.38, 0.05, 0.02), '#100a08', -0.3, 0.56, 0.32);
      g.add(box(0.48, 0.05, 0.02, glow('#ff6a1a'), -0.3, 0.415, 0.352));
      for (let k = 0; k < 6; k++) P(masso(k + 3, 0.05, 0.035, 0.03, 9), '#2a1612', -0.5 + k * 0.08, 0.43 + (k % 2) * 0.02, 0.355);
      addFlame(-0.4, 0.52, 0.36, 0.62);
      addFlame(-0.22, 0.5, 0.36, 0.5);
      for (const [ox, oy, ww, hh] of [[0, 0.215, 0.72, 0.07], [0, -0.215, 0.72, 0.07], [-0.325, 0, 0.07, 0.5], [0.325, 0, 0.07, 0.5]]) P(blocco(ww, hh, 0.06, 0.018), G1, -0.3 + ox, 0.56 + oy, 0.36, 0, 0, 0, true);
      for (let i = 0; i < 6; i++) P(rullo(0.011, 0.011, 0.36, 6), G2, -0.52 + i * 0.088, 0.56, 0.385, 0, 0, 0, true);
      for (const y of [0.4, 0.72]) P(rullo(0.024, 0.024, 0.09, 8), BRASS, -0.665, y, 0.385, 0, 0, 0, true);
      P(tornito([[0, 0], [0.018, 0.01], [0.016, 0.05], [0.034, 0.075], [0.02, 0.105], [0, 0.11]], 9).rotateX(Math.PI / 2), BRASS, 0.025, 0.56, 0.38, 0, 0, 0, true);
      // forno a destra con la maniglia e il quadrante
      if (W3 > 1.2) {
        const ox = Math.min(W3 / 2 - 0.32, 0.42);
        P(blocco(0.46, 0.44, 0.04, 0.03), G1, ox, 0.53, 0.345, 0, 0, 0, true);
        P(blocco(0.34, 0.26, 0.04, 0.03), G0, ox, 0.48, 0.36, 0, 0, 0, true);
        P(ramo([[ox - 0.15, 0.69, 0.37], [ox - 0.12, 0.69, 0.42], [ox + 0.12, 0.69, 0.42], [ox + 0.15, 0.69, 0.37]], [0.014, 0.016, 0.016, 0.014], 7), BRASS, 0, 0, 0, 0, 0, 0, true);
        P(rullo(0.05, 0.05, 0.02, 14).rotateX(Math.PI / 2), '#e8e0cc', ox, 0.52, 0.385);
        P(blocco(0.008, 0.04, 0.01, 0), '#a02a1a', ox + 0.008, 0.53, 0.398, 0, 0, -0.6);
      }
      // corrimano d'ottone con lo straccio appeso
      for (const sx of [-1, 1]) P(ramo([[sx * (W3 / 2 - 0.05), 0.9, 0.38], [sx * (W3 / 2 - 0.05), 0.9, 0.49]], [0.018, 0.016], 6), BRASS, 0, 0, 0, 0, 0, 0, true);
      P(rullo(0.014, 0.014, W3 - 0.04, 7), BRASS, 0, 0.9, 0.49, 0, 0, Math.PI / 2, true);
      P(blocco(0.2, 0.26, 0.03, 0.01), '#e4dac4', 0.18, 0.79, 0.5, 0.05);
      P(blocco(0.2, 0.03, 0.034, 0), '#b04038', 0.18, 0.7, 0.504, 0.05);
      // cerchi di cottura sul piano
      for (const [x, z, r2] of [[-0.2, 0, 0.3], [0.42, 0.12, 0.17]] as const) for (const q of [1, 0.66]) P(tornito([[r2 * q - 0.025, -0.004], [r2 * q - 0.012, 0.008], [r2 * q, -0.004]], 18), G2, x, 0.967, z, 0, 0, 0, true);
      // tubo con gli anelli e il gomito che entra nel muro
      P(ramo([[0.55, 0.95, -0.3], [0.55, 1.9, -0.3], [0.55, 2.55, -0.31], [0.55, 2.78, -0.42], [0.55, 2.82, -0.62]], [0.125, 0.12, 0.12, 0.12, 0.12], 12), '#4a4750', 0, 0, 0, 0, 0, 0, true);
      P(tornito([[0.13, 0], [0.19, 0.01], [0.16, 0.06], [0.125, 0.08]], 12), G1, 0.55, 0.96, -0.3, 0, 0, 0, true);
      for (const y of [1.45, 1.95, 2.45]) P(tornito([[0.118, -0.035], [0.145, -0.02], [0.145, 0.02], [0.118, 0.035]], 12), '#6a6772', 0.55, y, -0.3, 0, 0, 0, true);
      P(ramo([[0.66, 1.68, -0.24], [0.74, 1.72, -0.16]], [0.012, 0.02], 6), BRASS, 0, 0, 0, 0, 0, 0, true);
      // pentolone di rame, minestra che sobbolle, coperchio appoggiato di sbieco e mestolo
      P(tornito([[0, 0], [0.22, 0], [0.3, 0.05], [0.325, 0.14], [0.31, 0.29], [0.35, 0.315], [0.35, 0.335], [0.29, 0.33], [0.285, 0.26], [0, 0.26]], 18), '#a8623a', -0.2, 0.97, 0, 0, 0, 0, true);
      const zuppa = new THREE.Mesh(new THREE.CircleGeometry(0.285, 18), materialeLiquido('brodo', '#e0a848', 0.285));
      zuppa.rotation.x = -Math.PI / 2;
      zuppa.position.set(-0.2, 1.25, 0);
      g.add(zuppa);
      for (let k = 0; k < 5; k++) P(masso(k, 0.045, 0.03, 0.04, 10), ['#d8602a', '#8ab04a', '#e8d8a8'][k % 3], -0.2 + Math.cos(k * 2.4) * 0.15, 1.255, Math.sin(k * 2.4) * 0.15);
      for (const sx of [-1, 1]) P(ramo([[-0.2 + sx * 0.32, 1.2, -0.07], [-0.2 + sx * 0.42, 1.22, 0], [-0.2 + sx * 0.32, 1.2, 0.07]], [0.018, 0.02, 0.018], 6), IRON, 0, 0, 0, 0, 0, 0, true);
      P(ramo([[-0.1, 1.24, 0.08], [0.02, 1.42, 0.1], [0.13, 1.62, 0.13]], [0.02, 0.018, 0.022], 6), WOOD_L);
      P(tornito([[0.17, 0], [0.175, 0.012], [0.1, 0.045], [0.03, 0.06], [0.035, 0.085], [0, 0.095]], 16), '#8a5030', 0.42, 0.975, 0.12, 0, 0, 0, true);
      g.userData.steam = new THREE.Vector3(-0.2, 1.5, 0);
      break;
    }
    case 'credenza': {
      // credenza a vista: ante sotto, ripiani aperti sopra con barattoli, bottiglie e piatti in piedi
      const L = d - 0.1;
      g.add(box(0.06, 1.9, L, dark, -0.36, 0.95, 0));
      for (const sz of [-1, 1]) g.add(box(0.56, 1.9, 0.08, wood, -0.12, 0.95, sz * (L / 2 - 0.04)));
      g.add(box(0.56, 0.78, L - 0.1, wood, -0.1, 0.44, 0));
      g.add(box(0.66, 0.07, d, light, -0.09, 0.87, 0));
      g.add(box(0.68, 0.1, d + 0.04, light, -0.1, 1.95, 0));
      for (const y of [1.25, 1.6]) g.add(box(0.42, 0.045, L - 0.12, light, -0.14, y, 0));
      for (let i = 0; i < 3; i++) {
        const z = -L / 2 + ((i + 0.5) * L) / 3;
        g.add(box(0.05, 0.6, L / 3 - 0.08, light, 0.19, 0.44, z));
        g.add(box(0.04, 0.42, L / 3 - 0.24, wood, 0.215, 0.44, z));
        P(tornito([[0, 0], [0.018, 0], [0.036, 0.03], [0, 0.05]], 6), BRASS, 0.23, 0.5, z + L / 6 - 0.12, 0, 0, -Math.PI / 2, true);
      }
      const cols = ['#6a8aa8', '#a86a4a', '#8aa86a', '#c8a060', '#8a3a3a'];
      for (let i = 0; i < 5; i++) {
        P(tornito([[0, 0], [0.085, 0], [0.1, 0.05], [0.1, 0.19], [0.07, 0.23], [0, 0.23]], 8), cols[i], 0, 0.905, -L * 0.36 + i * L * 0.18);
        P(rullo(0.075, 0.075, 0.04, 8), '#c8a878', 0, 1.15, -L * 0.36 + i * L * 0.18);
      }
      for (let i = 0; i < 5; i++) P(tornito([[0, 0], [0.13, 0], [0.14, 0.02], [0.08, 0.03], [0, 0.02]], 10), i % 2 ? '#f0e8d8' : '#8fb0cc', -0.2, 1.42, -L * 0.34 + i * L * 0.17, 0, 0, -Math.PI / 2 + 0.2);
      for (let i = 0; i < 4; i++) P(tornito([[0, 0], [0.06, 0], [0.07, 0.03], [0.065, 0.15], [0.025, 0.2], [0.028, 0.29], [0, 0.29]], 8), i % 2 ? '#3a6a4a' : '#7a3a3a', -0.08, 1.62, -L * 0.3 + i * L * 0.2);
      break;
    }
    case 'tavolo': {
      // tavolo da pranzo con tovaglia, candela, pane e brocca
      g.add(box(w - 0.2, 0.1, d - 0.2, light, 0, 0.78, 0));
      for (const px of [-w / 2 + 0.25, w / 2 - 0.25]) for (const pz of [-d / 2 + 0.25, d / 2 - 0.25]) gamba(px, pz, 0.74, 0.085);
      g.add(box(w - 0.4, 0.09, d - 0.4, wood, 0, 0.69, 0));
      g.add(box(w * 0.55, 0.02, d - 0.1, mat('#e8dcc0'), 0, 0.84, 0));
      g.add(box(w * 0.55, 0.02, 0.06, mat('#a83a3a'), 0, 0.85, -d / 2 + 0.2));
      g.add(box(w * 0.55, 0.02, 0.06, mat('#a83a3a'), 0, 0.85, d / 2 - 0.2));
      g.add(cyl(0.08, 0.1, 0.04, mat(BRASS, { metalness: 0.6 }), 0, 0.87, 0));
      g.add(cyl(0.05, 0.05, 0.3, mat('#efe6cc'), 0, 1.03, 0));
      addFlame(0, 1.25, 0, 0.65);
      P(masso(3, 0.24, 0.12, 0.17, 16), '#c89250', -0.8, 0.9, 0.2);
      for (const q of [-0.08, 0.02, 0.12]) P(blocco(0.02, 0.02, 0.18, 0), '#ecd09a', -0.8 + q, 1.01, 0.2, 0, 0.4, 0);
      P(tornito([[0, 0], [0.09, 0], [0.13, 0.1], [0.07, 0.22], [0.09, 0.3], [0, 0.26]], 9), '#a86a4a', 0.8, 0.83, -0.1);
      P(ramo([[0.9, 1.06, -0.1], [1.0, 1.0, -0.1], [0.92, 0.9, -0.1]], [0.018, 0.02, 0.016], 5), '#a86a4a');
      for (const [x, z] of [[-0.6, -0.5], [0.6, 0.5], [0.5, -0.55]] as const) g.add(cyl(0.18, 0.16, 0.03, mat('#e8e0d0'), x, 0.87, z, 10));
      g.add(cyl(0.08, 0.06, 0.14, mat('#8a8a92', { metalness: 0.6 }), -0.3, 0.92, 0.5, 8));
      break;
    }
    case 'botti': {
      for (const [x, z, s2] of [[-0.45, -0.4, 1], [0.45, -0.4, 1], [0, 0.45, 0.9]] as const) botte(x, 0, z, 0.39 * s2, 0.92 * s2, s2 < 1 ? '#8a5c36' : '#7d5230');
      // spina d'ottone, una cassetta e un sacco sopra
      P(rullo(0.03, 0.03, 0.14, 6), BRASS, 0, 0.3, 0.84, Math.PI / 2, 0, 0, true);
      g.add(box(0.5, 0.34, 0.5, light, 0.45, 1.1, -0.4));
      for (const sx of [-1, 1]) g.add(box(0.07, 0.36, 0.54, dark, 0.45 + sx * 0.23, 1.1, -0.4));
      P(tornito([[0, 0], [0.18, 0], [0.22, 0.1], [0.16, 0.28], [0.06, 0.34], [0.1, 0.42], [0, 0.4]], 8), '#d8b86a', -0.45, 0.89, -0.4);
      break;
    }
    case 'pianta': {
      P(tornito([[0, 0], [0.15, 0], [0.21, 0.28], [0.25, 0.3], [0.25, 0.37], [0.2, 0.38], [0.19, 0.33], [0, 0.32]], 9), '#b0603c', 0, 0, 0);
      P(tornito([[0.19, 0.12], [0.205, 0.14], [0.21, 0.19], [0.195, 0.2]], 9), '#e0b070', 0, 0, 0);
      // foglie arcuate a due falde, corte dentro e lunghe fuori
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4, k = i < 5 ? 0.6 : 1;
        const c = Math.cos(a), n = Math.sin(a);
        P(ramo([[c * 0.04, 0.32, n * 0.04], [c * 0.13 * k, 0.32 + 0.38, n * 0.13 * k], [c * 0.32 * k, 0.32 + 0.6 - (1 - k) * -0.25, n * 0.32 * k], [c * 0.5 * k, 0.32 + 0.5 + (1 - k) * 0.7, n * 0.5 * k]], [0.02, 0.055, 0.06, 0.008], 4), ['#4a8a3a', '#6aaa4a', '#3a7434'][i % 3]);
      }
      break;
    }
    case 'panca': {
      // panca da chiesa: seduta, schienale con la cornice, fianchi intagliati
      g.add(box(w - 0.1, 0.08, 0.44, wood, 0, 0.44, 0.05));
      g.add(box(w - 0.1, 0.6, 0.07, wood, 0, 0.78, -0.22));
      g.add(box(w - 0.05, 0.06, 0.12, light, 0, 1.1, -0.22));
      for (const px of [-w / 2 + 0.08, w / 2 - 0.08]) {
        g.add(box(0.1, 1.0, 0.6, dark, px, 0.5, -0.02));
        g.add(cyl(0.07, 0.07, 0.1, dark, px, 1.06, -0.22));
      }
      g.add(box(w - 0.2, 0.05, 0.12, dark, 0, 0.12, 0.2));
      // un libro di preghiere dimenticato
      if ((f.x + f.y) % 3 === 0) g.add(box(0.22, 0.05, 0.3, mat('#5a1a22'), w / 4, 0.51, 0.05).rotateY(0.4) as THREE.Mesh);
      break;
    }
    case 'altare': {
      // altare di marmo con la tovaglia ricamata, il reliquiario d'oro e i ceri
      const marble = mat('#d8d0c4', { roughness: 0.4 });
      g.add(box(w - 0.4, 1.0, d - 0.6, marble, 0, 0.5, 0));
      g.add(box(w - 0.1, 0.12, d - 0.3, mat('#c8c0b4', { roughness: 0.4 }), 0, 1.06, 0));
      g.add(box(w - 0.2, 0.02, d - 0.5, mat('#f0e8d8'), 0, 1.13, 0));
      g.add(box(w - 0.5, 0.5, 0.02, mat('#8a1a22'), 0, 0.82, d / 2 - 0.29));
      g.add(box(0.5, 0.3, 0.03, mat(BRASS, { metalness: 0.7, roughness: 0.3 }), 0, 0.85, d / 2 - 0.27));
      for (let i = 0; i < 3; i++) g.add(box(w - 0.3 + i * 0.3, 0.12, d + i * 0.25, mat('#a8a094'), 0, -0.04 + i * 0.0, 0.1 + i * 0.12).translateY(0.06 - i * 0.04) as THREE.Mesh);
      // reliquiario con la gemma che brilla
      const gold = mat(BRASS, { metalness: 0.8, roughness: 0.25 });
      g.add(box(0.5, 0.4, 0.34, gold, 0, 1.34, -0.1));
      g.add(cyl(0.02, 0.2, 0.3, gold, 0, 1.68, -0.1, 4));
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.1), glow('#c77dff'));
      gem.position.set(0, 1.9, -0.1);
      g.add(gem);
      // croce alta dietro l'altare
      g.add(box(0.14, 1.9, 0.1, gold, 0, 2.3, -d / 2 + 0.1));
      g.add(box(0.9, 0.14, 0.1, gold, 0, 2.75, -d / 2 + 0.1));
      for (const x of [-1.6, -1.1, 1.1, 1.6]) {
        const hgt = x * x > 2 ? 0.5 : 0.35;
        g.add(cyl(0.06, 0.06, hgt, mat('#efe6cc'), x, 1.12 + hgt / 2, 0.15));
        addFlame(x, 1.18 + hgt, 0.15, 0.6);
      }
      g.userData.coals = glow('#ffcf8a');
      break;
    }
    case 'candelabro': {
      // candelabro di ferro battuto: base a tre zampe, fusto con i nodi, bracci a ricciolo
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + 0.5;
        P(ramo([[Math.cos(a) * 0.38, 0.02, Math.sin(a) * 0.38], [Math.cos(a) * 0.24, 0.12, Math.sin(a) * 0.24], [0, 0.18, 0]], [0.05, 0.035, 0.04], 5), IRON, 0, 0, 0, 0, 0, 0, true);
      }
      P(tornito([[0, 0.14], [0.05, 0.16], [0.032, 0.3], [0.06, 0.5], [0.03, 0.56], [0.034, 1.1], [0.065, 1.16], [0.03, 1.22], [0.035, 1.7], [0.09, 1.74], [0, 1.76]], 7), '#45424a', 0, 0, 0, 0, 0, 0, true);
      for (const a of [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]) {
        const c = Math.cos(a), n = Math.sin(a);
        P(ramo([[0, 1.3, 0], [c * 0.2, 1.28, n * 0.2], [c * 0.34, 1.44, n * 0.34], [c * 0.3, 1.64, n * 0.3]], [0.028, 0.026, 0.024, 0.028], 5), '#45424a', 0, 0, 0, 0, 0, 0, true);
        P(tornito([[0, 0], [0.04, 0], [0.1, 0.05], [0.08, 0.06], [0, 0.04]], 7), BRASS, c * 0.3, 1.62, n * 0.3, 0, 0, 0, true);
        P(tornito([[0, 0], [0.05, 0], [0.04, 0.1], [0.045, 0.24], [0, 0.22]], 6), '#efe6cc', c * 0.3, 1.67, n * 0.3);
        addFlame(c * 0.3, 1.98, n * 0.3, 0.55);
      }
      P(tornito([[0, 0], [0.055, 0], [0.042, 0.1], [0.048, 0.28], [0, 0.26]], 6), '#efe6cc', 0, 1.75, 0);
      addFlame(0, 2.1, 0, 0.65);
      break;
    }
    case 'colonna': {
      // colonna: plinto, base a toro, fusto rastremato con le scanalature, capitello a foglie, edera
      const c0 = '#9a96a4', c1 = '#7a7686', c2 = '#b4b0bc';
      P(blocco(0.96, 0.2, 0.96, 0.04), c1, 0, 0.1, 0);
      P(tornito([[0, 0.2], [0.46, 0.2], [0.48, 0.26], [0.44, 0.33], [0.4, 0.36], [0.43, 0.42], [0.36, 0.46], [0.32, 2.4], [0.33, 3.45], [0.4, 3.5], [0.38, 3.56], [0, 3.56]], 12), c0);
      for (let i = 0; i < 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        P(blocco(0.055, 2.8, 0.04, 0.01), i % 2 ? c2 : c1, Math.cos(a) * 0.335, 1.92, Math.sin(a) * 0.335, 0, Math.PI / 2 - a, 0);
      }
      P(tornito([[0.32, 3.5], [0.38, 3.6], [0.52, 3.82], [0, 3.82]], 8), c2);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        P(ramo([[Math.cos(a) * 0.34, 3.48, Math.sin(a) * 0.34], [Math.cos(a) * 0.45, 3.66, Math.sin(a) * 0.45], [Math.cos(a) * 0.56, 3.7, Math.sin(a) * 0.56]], [0.07, 0.08, 0.02], 4), c0);
      }
      P(blocco(1.06, 0.16, 1.06, 0.04), c1, 0, 3.9, 0);
      for (let i = 0; i < 9; i++) P(masso(i, 0.13, 0.12, 0.05, 9), i % 2 ? '#3f7030' : '#558a3c', Math.sin(i * 0.7) * 0.37, 0.4 + i * 0.27, Math.cos(i * 0.7) * 0.37, 0, i * 0.7, 0);
      break;
    }
    case 'casse': {
      // casse di legno inchiodate, impilate un po' storte
      const crate = (cx: number, cy: number, cz: number, s: number, rot: number) => {
        const c = new THREE.Group();
        // telaio in rilievo sugli spigoli, assi incassate e la traversa in diagonale su ogni faccia
        c.add(box(s * 0.92, s * 0.92, s * 0.92, light, 0, 0, 0));
        for (const u of [-1, 1])
          for (const v of [-1, 1]) {
            c.add(box(s * 0.13, s, s * 0.13, dark, u * s * 0.44, 0, v * s * 0.44));
            c.add(box(s, s * 0.13, s * 0.11, wood, 0, u * s * 0.44, v * s * 0.45));
            c.add(box(s * 0.11, s * 0.13, s, wood, u * s * 0.45, v * s * 0.44, 0));
          }
        for (const v of [-1, 1]) {
          const diag = box(s * 1.08, s * 0.11, 0.04, wood, 0, 0, v * s * 0.462);
          diag.rotation.z = 0.78 * v;
          c.add(diag);
        }
        c.position.set(cx, cy, cz);
        c.rotation.y = rot;
        g.add(c);
      };
      for (let i = 0; i < w; i++) {
        const x = -w / 2 + 0.5 + i;
        crate(x, 0.32, 0, 0.64, (i * 0.37) % 0.3);
        if (i % 2 === 0) crate(x + 0.05, 0.9, 0.02, 0.52, 0.25);
      }
      for (let j = 1; j < d; j++) crate(0, 0.32, -d / 2 + 0.5 + j, 0.64, 0.15);
      break;
    }
    case 'scala': {
      // scala a chiocciola di pietra attorno a un pilastro, che sale verso il piano di sopra
      const st = new THREE.MeshStandardMaterial({ map: stone, color: '#a8a098', roughness: 0.9 });
      P(tornito([[0, 0], [0.46, 0], [0.44, 0.1], [0.34, 0.18], [0.3, 0.3], [0.28, 4.2], [0, 4.2]], 10), '#9a9288');
      const n = 16;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2.4;
        const step = box(1.2, 0.14, 0.42, st, Math.cos(a) * 0.75, 0.12 + i * 0.24, Math.sin(a) * 0.75);
        step.rotation.y = -a;
        g.add(step);
        if (i % 3 === 0) {
          const post = cyl(0.03, 0.03, 0.7, mat(IRON, { metalness: 0.5 }), Math.cos(a) * 1.32, 0.5 + i * 0.24, Math.sin(a) * 1.32, 5);
          g.add(post);
        }
      }
      // botola buia in cima
      const hole = new THREE.Mesh(new THREE.CircleGeometry(1.3, 16), new THREE.MeshBasicMaterial({ color: '#050404' }));
      hole.rotation.x = Math.PI / 2;
      hole.position.y = 4.3;
      g.add(hole);
      break;
    }
    case 'rastrelliera': {
      // rastrelliera con lance, spade e uno scudo appoggiato
      g.add(box(w - 0.1, 0.1, 0.4, dark, 0, 0.3, 0));
      g.add(box(w - 0.1, 0.1, 0.3, dark, 0, 1.3, -0.1));
      for (const px of [-w / 2 + 0.1, w / 2 - 0.1]) g.add(box(0.1, 1.5, 0.4, wood, px, 0.75, 0));
      const steel = mat('#c8ccd4', { metalness: 0.7, roughness: 0.3 });
      for (let i = 0; i < 4; i++) {
        const x = -w / 2 + 0.35 + i * ((w - 0.7) / 3);
        const spear = new THREE.Group();
        spear.add(cyl(0.025, 0.025, 1.8, mat(WOOD_L), 0, 0.9, 0, 5));
        spear.add(cyl(0, 0.06, 0.25, steel, 0, 1.9, 0, 4));
        spear.position.set(x, 0.1, -0.05);
        spear.rotation.z = (i - 1.5) * 0.06;
        g.add(spear);
      }
      g.add(cyl(0.32, 0.32, 0.06, mat('#6a1a22'), w / 2 - 0.4, 0.45, 0.25, 10).rotateX(1.3));
      g.add(box(0.12, 0.42, 0.04, mat(BRASS), w / 2 - 0.4, 0.46, 0.3).rotateX(-0.27) as THREE.Mesh);
      break;
    }
    case 'letto-rotto': {
      // letto sfondato: una gamba ceduta, assi storte, materasso strappato con la paglia fuori
      const frame = new THREE.Group();
      frame.rotation.z = 0.12;
      frame.position.y = -0.04;
      const F = (o: THREE.Object3D) => frame.add(o);
      for (const sx of [-1, 1]) F(box(0.1, 0.18, d - 0.1, dark, sx * (w / 2 - 0.08), 0.24, 0));
      for (let i = 0; i < 6; i++) {
        const t = box(w - 0.2, 0.05, 0.2, i % 2 ? wood : light, 0, 0.27 - (i === 3 ? 0.08 : 0), -d / 2 + 0.3 + (i * (d - 0.5)) / 5);
        t.rotation.z = i === 3 ? 0.14 : (i % 2) * 0.03;
        F(t);
      }
      for (let i = 0; i < 4; i++) {
        const t = box((w - 0.1) / 4 - 0.03, i === 2 ? 0.5 : 0.95 - i * 0.06, 0.09, i % 2 ? wood : light, -w / 2 + 0.05 + ((i + 0.5) * (w - 0.1)) / 4, i === 2 ? 0.45 : 0.62, -d / 2 + 0.05);
        t.rotation.z = (i - 1.5) * 0.05;
        F(t);
      }
      const mt = new THREE.Mesh(blocco(w - 0.34, 0.2, d * 0.56, 0.08), mat('#b8a884'));
      mt.position.set(-0.05, 0.42, -d * 0.12);
      mt.rotation.y = 0.07;
      mt.castShadow = mt.receiveShadow = true;
      F(mt);
      g.add(frame);
      P(masso(3, 0.34, 0.09, 0.26, 13), '#cfa85c', 0.2, 0.42, d * 0.24);
      for (let i = 0; i < 14; i++) P(blocco(0.34, 0.025, 0.035, 0), i % 2 ? '#d4b060' : '#b8923e', Math.sin(i * 2.1) * 0.8, 0.02 + (i % 3) * 0.02, d / 2 - 0.1 + Math.cos(i * 1.7) * 0.4, 0, i, 0);
      break;
    }
    case 'tavolo-rotto': {
      // tavolo crollato: spezzato a metà, un moncone ancora in piedi e l'altro caduto, assi
      // scheggiate, traverse a vista, gambe divelte, una sedia di cocci e il lume rovesciato
      const n = 5, dw = (d - 0.24) / n, L1 = (w - 0.2) * 0.52, L2 = (w - 0.2) * 0.46;
      const scheggia = (gr: THREE.Group, x: number, y: number, z: number, dir: number, k: number) => {
        // punte di legno strappato, di lunghezze diverse
        for (let q = 0; q < 3; q++) {
          const m = new THREE.Mesh(tornito([[0, 0], [dw * 0.16, 0], [0, 0.12 + caso(k, q, 3) * 0.2]], 4, 1, 0.45), mat(q % 2 ? '#c09058' : '#a87844'));
          m.position.set(x, y, z + (q - 1) * dw * 0.3);
          m.rotation.set(0, 0, dir * (-Math.PI / 2 + (caso(q, k) - 0.5) * 0.3));
          m.castShadow = true;
          gr.add(m);
        }
      };
      const meta = (len: number, verso: number, seme: number) => {
        const gr = new THREE.Group();
        for (let i = 0; i < n; i++) {
          const taglio = caso(i, seme, 5) * 0.26, l = len - taglio, z = (i - (n - 1) / 2) * dw;
          const as = new THREE.Mesh(blocco(l, 0.075, dw - 0.018, 0.012), mat([WOOD_L, WOOD, '#8a5c38'][(i + seme) % 3]));
          as.position.set((verso * -taglio) / 2, 0, z);
          as.castShadow = as.receiveShadow = true;
          gr.add(as);
          scheggia(gr, verso * (l / 2 - taglio / 2 - 0.02), 0, z, verso, i + seme * 7);
          for (const e of [-1, 1]) gr.add(new THREE.Mesh(tornito([[0.014, 0], [0.01, 0.008], [0, 0.01]], 6).translate(verso * (-len / 2 + 0.12), 0.037, z + e * dw * 0.28), mat(IRON)));
        }
        const tr = new THREE.Mesh(blocco(0.12, 0.07, d - 0.34, 0.015), mat(WOOD_D));
        tr.position.set(-verso * (len / 2 - 0.16), -0.07, 0);
        tr.castShadow = true;
        gr.add(tr);
        return gr;
      };
      const A = meta(L1, 1, 1), B = meta(L2, -1, 2);
      // il moncone in piedi pende verso la rottura; l'altro è a terra, alzato solo dal bordo
      A.position.set(-w * 0.23, 0.5, 0);
      A.rotation.z = -0.3;
      B.position.set(w * 0.22, 0.2, 0.06);
      B.rotation.set(0.08, 0.1, 0.24);
      g.add(A, B);
      for (const sz of [-1, 1]) {
        const m = gamba(-w / 2 + 0.24, sz * (d / 2 - 0.26), 0.6, 0.06);
        m.rotation.z = -0.06;
        P(blocco(0.05, 0.05, 0.05, 0.01), WOOD_D, -w / 2 + 0.24, 0.6, sz * (d / 2 - 0.26));
      }
      P(ramo([[-w / 2 + 0.24, 0.25, -(d / 2 - 0.26)], [-w / 2 + 0.24, 0.25, d / 2 - 0.26]], [0.026, 0.026], 6), WOOD_D);
      // gambe divelte, col perno strappato
      for (const [x, z, a] of [[0.35, 0.62, 0.4], [w / 2 - 0.1, -0.5, 1.9]] as const) {
        const l = P(tornito([[0, 0], [0.042, 0], [0.054, 0.06], [0.036, 0.11], [0.066, 0.33], [0.042, 0.44], [0.07, 0.48], [0.07, 0.58], [0.025, 0.6], [0.02, 0.68], [0, 0.7]], 9), WOOD_D, x, 0.07, z);
        l.rotation.set(0, a, Math.PI / 2, 'YXZ');
      }
      // stecche, cocci di un piatto e di una brocca, lume rovesciato con la cera colata
      for (let i = 0; i < 9; i++) P(blocco(0.1 + caso(i, 2) * 0.2, 0.018, 0.022, 0), i % 2 ? '#c09058' : '#8a5c38', (caso(i, 4) - 0.35) * 1.5, 0.012 + (i % 3) * 0.006, 0.45 + (caso(i, 9) - 0.4) * 0.8, 0, i * 1.3, 0);
      for (let i = 0; i < 6; i++) P(tornito([[0.05, 0], [0.13, 0.022], [0.13, 0.032], [0.05, 0.012]], 4).scale(0.55 + caso(i, 1) * 0.4, 1, 0.5), '#e4dccc', Math.sin(i * 2.3) * 0.7 - 0.1, 0.012, 0.72 + Math.cos(i * 1.9) * 0.22, 0, i, 0.08);
      P(tornito([[0, 0], [0.075, 0], [0.115, 0.08], [0.1, 0.15], [0.055, 0.21], [0.07, 0.25], [0.05, 0.25], [0.04, 0.2], [0.085, 0.14], [0, 0.04]], 13), '#a8604a', 0.62, 0.105, 0.86, Math.PI / 2, 0.6, 0);
      P(rullo(0.028, 0.03, 0.16, 8), '#e8dcc0', -0.42, 0.035, 0.78, 0, 0.7, Math.PI / 2);
      P(tornito([[0, 0], [0.12, 0.002], [0.08, 0.014], [0, 0.016]], 11, 1, 0.7), '#dccfae', -0.32, 0.001, 0.71);
      break;
    }
    case 'macerie': {
      // mucchio di conci spaccati, calcinacci e una trave spezzata
      const SASSI = ['#8a8074', '#756c62', '#9c9284'];
      for (let i = 0; i < 6; i++) P(masso(i + 3, 0.26 + (i % 3) * 0.05, 0.17 + (i % 2) * 0.05, 0.22, 13), SASSI[i % 3], Math.sin(i * 2.4) * 0.32, i > 3 ? 0.34 : 0.13, Math.cos(i * 1.7) * 0.3, 0, i, 0);
      for (let i = 0; i < 3; i++) P(blocco(0.3, 0.17, 0.2, 0.03), SASSI[(i + 1) % 3], Math.cos(i * 2.2 + 0.5) * 0.36, 0.16 + i * 0.09, Math.sin(i * 2.2 + 0.5) * 0.32, i * 0.6, i * 1.2, i * 0.5);
      for (let i = 0; i < 7; i++) P(masso(i + 20, 0.07, 0.05, 0.07, 8), SASSI[i % 3], Math.cos(i * 0.9) * 0.55, 0.03, Math.sin(i * 0.9) * 0.5);
      P(ramo([[-0.72, 0.1, -0.2], [-0.1, 0.42, 0.02], [0.55, 0.72, 0.18], [0.66, 0.86, 0.2]], [0.11, 0.1, 0.09, 0.02], 5), '#5a3a24');
      break;
    }
    case 'braciere': {
      // braciere di ferro su tre zampe, con le braci vive e il fuoco alto
      const iron = mat(IRON, { metalness: 0.5, roughness: 0.5 });
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const leg = box(0.06, 0.8, 0.06, iron, Math.cos(a) * 0.3, 0.38, Math.sin(a) * 0.3);
        leg.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
        g.add(leg);
      }
      P(tornito([[0, 0.66], [0.16, 0.68], [0.36, 0.78], [0.48, 0.94], [0.54, 0.96], [0.54, 1.03], [0.47, 1.03], [0.42, 0.95], [0, 0.95]], 10), '#45424a', 0, 0, 0, 0, 0, 0, true);
      P(tornito([[0.27, 0.22], [0.3, 0.24], [0.27, 0.27]], 10), IRON, 0, 0, 0, 0, 0, 0, true);
      for (let i = 0; i < 7; i++) P(masso(i, 0.11, 0.08, 0.1, 9), '#2a2022', Math.cos(i * 0.9) * 0.3, 1.0, Math.sin(i * 0.9) * 0.3);
      const coals = materialeLiquido('brace', '#ff5a1a', 0.44);
      const letto = new THREE.Mesh(new THREE.CircleGeometry(0.44, 20), coals);
      letto.rotation.x = -Math.PI / 2;
      letto.position.y = 1.01;
      g.add(letto);
      for (const [x, z, s] of [[0, 0, 1.8], [-0.2, 0.1, 1.2], [0.2, -0.1, 1.3]] as const) addFlame(x, 1.2, z, s);
      g.userData.coals = coals;
      break;
    }
    case 'organo': {
      // organo: cassa con i pannelli, tre torri di canne con la bocca intagliata, tastiera e panchetto
      g.add(box(w - 0.1, 1.05, d - 0.7, wood, 0, 0.55, -0.25));
      g.add(box(w, 0.12, d - 0.6, light, 0, 1.12, -0.25));
      g.add(box(w, 0.14, d - 0.6, dark, 0, 0.07, -0.25));
      for (const sx of [-1, 0, 1]) g.add(box(w / 3 - 0.14, 0.44, 0.05, light, (sx * w) / 3, 0.42, d / 2 - 0.58));
      const n = 11;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        const x = -w / 2 + 0.22 + u * (w - 0.44);
        const hgt = 1.1 + Math.abs(Math.cos(u * Math.PI * 2)) * 0.8 + (Math.abs(u - 0.5) < 0.12 ? 0.55 : 0);
        P(tornito([[0, 0], [0.03, 0], [0.085, 0.2], [0.085, hgt], [0.07, hgt], [0, hgt - 0.02]], 9), BRASS, x, 1.15, -0.35, 0, 0, 0, true);
        P(blocco(0.09, 0.09, 0.02, 0), '#2a1c10', x, 1.42, -0.265);
      }
      for (const sx of [-1, 1]) P(tornito([[0, 0], [0.1, 0], [0.08, 0.2], [0.11, 1.6], [0.13, 1.7], [0.05, 1.8], [0.09, 1.9], [0, 2.05]], 8), WOOD_D, sx * (w / 2 - 0.06), 1.15, -0.35);
      g.add(box(w - 0.5, 0.08, 0.42, dark, 0, 0.86, 0.22));
      for (let i = 0; i < 14; i++) P(blocco((w - 0.6) / 14 - 0.012, 0.04, 0.3, 0.008), '#f2ead4', -(w - 0.6) / 2 + ((i + 0.5) * (w - 0.6)) / 14, 0.92, 0.24);
      for (let i = 0; i < 13; i++) if (i % 7 !== 2 && i % 7 !== 6) P(blocco(0.05, 0.05, 0.17, 0.008), '#1c1a1e', -(w - 0.6) / 2 + ((i + 1) * (w - 0.6)) / 14, 0.95, 0.17);
      g.add(box(0.8, 0.08, 0.36, light, 0, 0.5, 0.66));
      for (const sx of [-0.3, 0.3]) for (const sz of [0.54, 0.78]) gamba(sx, sz, 0.46, 0.05);
      break;
    }
    case 'trofeo': {
      // trofeo del boss: piedistallo di legno scuro, targa d'ottone e la testa del mostro montata su
      // uno scudo, con corna e occhi che brillano del colore del boss
      const col = f.color ?? '#8a6a4a';
      const brass = mat(BRASS, { metalness: 0.75, roughness: 0.3 });
      g.add(box(Math.min(w, 1.2) - 0.2, 0.9, 0.6, dark, 0, 0.45, -0.1));
      g.add(box(Math.min(w, 1.2) - 0.1, 0.1, 0.7, light, 0, 0.95, -0.1));
      g.add(box(0.5, 0.16, 0.02, brass, 0, 0.6, 0.21));
      // scudo sagomato a punta con la bordura d'ottone, retro ben piantato sul piedistallo
      P(tornito([[0, -0.62], [0.34, -0.2], [0.42, 0.2], [0.36, 0.38], [0, 0.42]], 8, 1, 0.16), WOOD, 0, 1.62, -0.32);
      P(tornito([[0, -0.68], [0.38, -0.22], [0.46, 0.2], [0.4, 0.42], [0, 0.47]], 8, 1, 0.1), BRASS, 0, 1.62, -0.35, 0, 0, 0, true);
      // testa del mostro: cranio, arcate, muso con le zanne, corna ricurve
      const scuro = '#' + new THREE.Color(col).multiplyScalar(0.6).getHexString();
      P(masso(8, 0.27, 0.26, 0.27, 18), col, 0, 1.66, -0.1);
      P(masso(12, 0.17, 0.13, 0.2, 14), col, 0, 1.52, 0.12);
      P(blocco(0.24, 0.07, 0.2, 0.025), scuro, 0, 1.42, 0.1, 0.12, 0, 0);
      for (const sx of [-1, 1]) {
        P(blocco(0.17, 0.06, 0.09, 0.02), scuro, sx * 0.1, 1.74, 0.13, 0, 0, sx * 0.35);
        P(tornito([[0.024, 0], [0, 0.11]], 5), '#f0e6cc', sx * 0.09, 1.44, 0.21);
        P(ramo([[sx * 0.17, 1.8, -0.1], [sx * 0.36, 1.9, -0.08], [sx * 0.42, 2.12, 0.02]], [0.075, 0.055, 0.01], 6), '#e8dcc0');
        P(tornito([[0.05, 0], [0, 0.17]], 4), col, sx * 0.27, 1.62, -0.12, 0, 0, -sx * 1.3);
        const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.045), glow('#ffd23f'));
        eye.position.set(sx * 0.1, 1.68, 0.17);
        g.add(eye);
      }
      // corona d'oro sopra la testa
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        g.add(cyl(0, 0.04, 0.12, brass, Math.cos(a) * 0.14, 1.95, -0.1 + Math.sin(a) * 0.14, 4));
      }
      break;
    }
    case 'manichino': {
      // manichino con l'armatura: treppiede, corazza bombata, falde, spallacci a lame, elmo con la cresta
      const A0 = '#b8bec8', A1 = '#8a929e';
      for (let i = 0; i < 3; i++) P(ramo([[Math.cos(i * 2.1 + 0.5) * 0.34, 0.02, Math.sin(i * 2.1 + 0.5) * 0.34], [0, 0.22, 0]], [0.045, 0.045], 5), WOOD_D);
      P(rullo(0.045, 0.045, 0.9, 7), WOOD, 0, 0.55, 0);
      for (const sx of [-1, 1]) {
        P(tornito([[0, 0], [0.09, 0], [0.075, 0.2], [0.1, 0.26], [0.08, 0.32], [0.11, 0.5], [0, 0.5]], 8), A1, sx * 0.13, 0.38, 0, 0, 0, 0, true);
        P(new THREE.OctahedronGeometry(0.07, 0), A0, sx * 0.13, 0.64, 0.08, 0, 0, 0, true);
      }
      P(tornito([[0, 0], [0.33, 0], [0.32, 0.05], [0.27, 0.1], [0.3, 0.1], [0.24, 0.2], [0, 0.2]], 9, 1, 0.75), A1, 0, 0.82, 0, 0, 0, 0, true);
      P(tornito([[0, 0], [0.23, 0], [0.25, 0.12], [0.33, 0.38], [0.3, 0.55], [0.14, 0.62], [0, 0.62]], 10, 1, 0.68), A0, 0, 1.0, 0, 0, 0, 0, true);
      P(blocco(0.05, 0.5, 0.05, 0.015), BRASS, 0, 1.3, 0.21, -0.12, 0, 0, true);
      P(tornito([[0.24, 0], [0.27, 0.02], [0.24, 0.05]], 10, 1, 0.7), '#5a3a22', 0, 1.02, 0);
      for (const sx of [-1, 1]) {
        for (let i = 0; i < 3; i++) P(tornito([[0.17 - i * 0.02, 0], [0.18 - i * 0.02, 0.04], [0.1, 0.14], [0, 0.16]], 8), i % 2 ? A1 : A0, sx * (0.36 + i * 0.03), 1.5 - i * 0.075, 0, 0, 0, -sx * 0.35, true);
        P(ramo([[sx * 0.4, 1.42, 0], [sx * 0.44, 1.16, 0.03], [sx * 0.38, 0.95, 0.12]], [0.08, 0.075, 0.065], 7), A1, 0, 0, 0, 0, 0, 0, true);
        P(masso(sx + 3, 0.09, 0.08, 0.09, 11), A0, sx * 0.37, 0.9, 0.14, 0, 0, 0, true);
      }
      P(tornito([[0, 0], [0.15, 0], [0.18, 0.08], [0.17, 0.24], [0.1, 0.35], [0, 0.37]], 10), A0, 0, 1.64, 0, 0, 0, 0, true);
      P(blocco(0.24, 0.035, 0.03, 0), '#1a1a1e', 0, 1.8, 0.165);
      for (const sx of [-0.05, 0, 0.05]) P(blocco(0.015, 0.09, 0.02, 0), '#1a1a1e', sx, 1.71, 0.17);
      P(ramo([[0, 1.98, 0.08], [0, 2.16, 0.0], [0, 2.18, -0.16], [0, 1.98, -0.3]], [0.03, 0.07, 0.08, 0.02], 5), '#c8303e');
      const sw = new THREE.Group();
      const sm = (geo: THREE.BufferGeometry, c: string, y: number) => {
        const m = new THREE.Mesh(geo, mat(c, { metalness: 0.6, roughness: 0.35 }));
        m.position.y = y;
        m.castShadow = true;
        sw.add(m);
      };
      sm(tornito([[0, 0], [0.05, 0.1], [0.045, 0.85], [0, 0.98]], 4, 1, 0.3), '#d4dae4', 0.02);
      sm(blocco(0.28, 0.05, 0.07, 0.015), BRASS, 1.02);
      sm(rullo(0.028, 0.028, 0.18, 6), '#4a2e1c', 1.13);
      sm(new THREE.OctahedronGeometry(0.045, 0), BRASS, 1.25);
      sw.position.set(0.55, 0.02, 0.12);
      sw.rotation.z = 0.14;
      g.add(sw);
      break;
    }
    case 'acquario': {
      // acquario su un mobiletto: vetro, acqua azzurra che brilla, alghe, sassi e pesci colorati
      const L = Math.max(w, 1) - 0.2;
      for (const sx of [-1, 1]) for (const sz of [-0.22, 0.22]) gamba(sx * (L / 2 - 0.08), sz, 0.18, 0.06);
      g.add(box(L, 0.52, 0.6, wood, 0, 0.42, 0));
      for (const sx of [-1, 1]) {
        g.add(box(L / 2 - 0.1, 0.38, 0.05, light, (sx * L) / 4, 0.42, 0.3));
        P(tornito([[0, 0], [0.018, 0], [0.036, 0.03], [0, 0.05]], 6), BRASS, sx * 0.08, 0.46, 0.33, Math.PI / 2, 0, 0, true);
      }
      g.add(box(L + 0.08, 0.07, 0.68, light, 0, 0.72, 0));
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.05, 0.78, 0.05, mat(BRASS, { metalness: 0.6 }), sx * (L / 2), 1.13, sz * 0.27));
      const water = new THREE.Mesh(new THREE.BoxGeometry(L - 0.08, 0.66, 0.5), new THREE.MeshStandardMaterial({ color: '#3a9ad8', transparent: true, opacity: 0.45, roughness: 0.1, emissive: '#1a5a8a', emissiveIntensity: 0.6 }));
      water.position.set(0, 1.08, 0);
      g.add(water);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(L, 0.76, 0.56), new THREE.MeshStandardMaterial({ color: '#dff4ff', transparent: true, opacity: 0.18, roughness: 0.05, depthWrite: false }));
      glass.position.set(0, 1.12, 0);
      g.add(glass);
      g.add(box(L + 0.04, 0.05, 0.6, dark, 0, 1.52, 0));
      // sassi e alghe
      const r = rnd(7);
      for (let i = 0; i < 7; i++) g.add(cyl(0.05, 0.07, 0.06, mat(['#8a8070', '#c8b890', '#6a6a72'][i % 3]), -L / 2 + 0.15 + r() * (L - 0.3), 0.78, -0.15 + r() * 0.3, 5));
      for (let i = 0; i < 5; i++) {
        const weed = cyl(0.0, 0.04, 0.3 + r() * 0.25, mat('#3aaa5a', { emissive: '#0a3a1a' }), -L / 2 + 0.2 + i * ((L - 0.4) / 4), 0.95, -0.12 + r() * 0.1, 4);
        weed.rotation.z = (r() - 0.5) * 0.5;
        g.add(weed);
      }
      // pesci: corpo a goccia e coda
      const fishes: THREE.Object3D[] = [];
      for (let i = 0; i < 4; i++) {
        const fish = new THREE.Group();
        const col = ['#ffb347', '#ff5d73', '#ffd23f', '#9fe7ff'][i];
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), glow(col));
        body.scale.set(1.6, 1, 0.6);
        fish.add(body);
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.08, 4), glow(col));
        tail.rotation.z = Math.PI / 2;
        tail.position.x = -0.12;
        fish.add(tail);
        fish.position.set(-L / 2 + 0.25 + r() * (L - 0.5), 0.95 + r() * 0.35, -0.1 + r() * 0.2);
        fish.userData.phase = r() * 6;
        g.add(fish);
        fishes.push(fish);
      }
      g.userData.fishes = fishes;
      g.userData.tankL = L;
      break;
    }
    case 'statua': {
      // statua di marmo dell'eroe: piedistallo a gradoni con la targa, armatura a lame, volto e
      // capelli scolpiti, mantello a pieghe, spada al cielo e scudo con l'umbone
      const m0 = '#e2ded6', m1 = '#c2bab0', m2 = '#f2eee6', m3 = '#a49c94';
      P(blocco(0.94, 0.12, 0.86, 0.03), m1, 0, 0.06, 0);
      P(blocco(0.86, 0.06, 0.78, 0.025), m0, 0, 0.15, 0);
      P(blocco(0.7, 0.42, 0.62, 0.02), m0, 0, 0.39, 0);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) P(blocco(0.08, 0.42, 0.08, 0.02), m2, sx * 0.33, 0.39, sz * 0.29);
      P(blocco(0.8, 0.05, 0.72, 0.02), m1, 0, 0.62, 0);
      P(blocco(0.86, 0.07, 0.78, 0.025), m2, 0, 0.675, 0);
      P(blocco(0.38, 0.17, 0.03, 0.012), BRASS, 0, 0.4, 0.315, 0, 0, 0, true);
      for (let k = 0; k < 3; k++) P(blocco(0.26 - k * 0.05, 0.014, 0.012, 0), '#6a4a1a', 0, 0.445 - k * 0.045, 0.334);
      const B0 = 0.71;
      // gambe in posa: cosciali, ginocchiere, schinieri, calzari
      for (const [sx, zk, za] of [[-1, 0.11, 0.09], [1, 0.0, -0.09]] as const) {
        P(ramo([[sx * 0.09, B0 + 0.54, 0], [sx * 0.125, B0 + 0.31, zk]], [0.105, 0.075], 10), m0);
        P(ramo([[sx * 0.125, B0 + 0.31, zk], [sx * 0.135, B0 + 0.17, (zk + za) / 2 - 0.01], [sx * 0.14, B0 + 0.05, za]], [0.07, 0.076, 0.05], 10), m1);
        P(masso(sx + 6, 0.07, 0.065, 0.06, 16), m2, sx * 0.126, B0 + 0.31, zk + 0.035);
        P(blocco(0.115, 0.065, 0.21, 0.03), m1, sx * 0.145, B0 + 0.033, za + 0.05, 0, sx * 0.2, 0);
      }
      // falda, cintura con la fibbia, corazza coi pettorali e il costolone
      P(tornito([[0.215, 0], [0.22, 0.05], [0.19, 0.06], [0.195, 0.12], [0.165, 0.13], [0.15, 0.2]], 12, 1, 0.76), m1, 0, B0 + 0.4, 0);
      P(tornito([[0.152, 0], [0.165, 0.02], [0.152, 0.045]], 12, 1, 0.78), m3, 0, B0 + 0.585, 0);
      P(blocco(0.06, 0.05, 0.03, 0.01), m2, 0, B0 + 0.61, 0.13);
      P(tornito([[0, 0], [0.145, 0], [0.14, 0.05], [0.2, 0.22], [0.215, 0.31], [0.17, 0.4], [0.08, 0.44], [0, 0.44]], 13, 1, 0.72), m0, 0, B0 + 0.62, 0);
      for (const sx of [-1, 1]) P(masso(sx + 15, 0.088, 0.075, 0.05, 18), m2, sx * 0.082, B0 + 0.86, 0.118);
      P(blocco(0.024, 0.2, 0.03, 0.01), m2, 0, B0 + 0.72, 0.125, -0.1);
      // mantello: pieghe che si allargano mosse dal vento, fermate sulle spalle
      for (let k = 0; k < 8; k++) {
        const u = (k - 3.5) / 3.5;
        P(ramo([[u * 0.17, B0 + 1.0, -0.08 - (1 - u * u) * 0.04], [u * 0.24 + 0.02, B0 + 0.62, -0.16 - (1 - u * u) * 0.05], [u * 0.32 + 0.06, B0 + 0.26, -0.21 - (k % 2) * 0.04], [u * 0.38 + 0.12, B0 + 0.03, -0.25 - (k % 2) * 0.03]], [0.045, 0.055, 0.062, 0.05], 7), k % 2 ? m1 : m3);
      }
      for (const sx of [-1, 1]) {
        for (let k = 0; k < 3; k++) P(tornito([[0.115 - k * 0.01, 0], [0.11 - k * 0.01, 0.04], [0.06, 0.08], [0, 0.092]], 11), k === 1 ? m1 : m2, sx * (0.225 + k * 0.02), B0 + 0.97 - k * 0.045, 0, 0, 0, -sx * (0.35 + k * 0.25));
        P(tornito([[0, 0], [0.028, 0.006], [0.022, 0.018], [0, 0.022]], 9).rotateX(Math.PI / 2), BRASS, sx * 0.15, B0 + 1.0, 0.12, 0, 0, 0, true);
      }
      // collo e volto: mascella, naso, orbite, barba, ciocche che ricadono
      P(rullo(0.05, 0.06, 0.1, 9), m0, 0, B0 + 1.08, 0.0);
      P(tornito([[0, -0.115], [0.05, -0.105], [0.085, -0.045], [0.098, 0.03], [0.085, 0.1], [0, 0.135]], 13, 0.92, 1.05), m2, 0, B0 + 1.23, 0.015);
      P(ramo([[0, B0 + 1.265, 0.108], [0, B0 + 1.215, 0.135]], [0.012, 0.02], 5), m2);
      for (const sx of [-1, 1]) {
        P(blocco(0.05, 0.016, 0.03, 0.006), m1, sx * 0.04, B0 + 1.275, 0.108, 0, sx * 0.3, sx * 0.12);
        P(new THREE.OctahedronGeometry(0.013), m3, sx * 0.038, B0 + 1.252, 0.107);
      }
      P(blocco(0.05, 0.009, 0.02, 0), m3, 0, B0 + 1.178, 0.108);
      for (let k = 0; k < 5; k++) P(ramo([[(k - 2) * 0.028, B0 + 1.165, 0.085 - Math.abs(k - 2) * 0.012], [(k - 2) * 0.017, B0 + 1.09, 0.085]], [0.026, 0.008], 6), m1);
      for (let k = 0; k < 9; k++) {
        const a = Math.PI * (0.08 + (k / 8) * 1.84) - Math.PI / 2, c = Math.sin(a - 0.0), z = -Math.cos(a);
        const fr = Math.max(0, z);
        P(ramo([[0, B0 + 1.36, 0], [c * 0.085, B0 + 1.33, 0.01 - (1 - fr) * 0.0 + z * -0.085], [c * 0.118, B0 + 1.21 + (z < -0.2 ? 0.05 : 0), -z * 0.1], [c * 0.125, B0 + 1.09 + (z < -0.2 ? 0.13 : 0), -z * 0.12]], [0.03, 0.045, 0.036, 0.01], 7), k % 2 ? m1 : '#d2cbc0');
      }
      // braccio destro al cielo con la spada, sinistro con lo scudo
      P(ramo([[0.25, B0 + 0.94, 0], [0.37, B0 + 1.1, 0.03]], [0.062, 0.055], 9), m0);
      P(ramo([[0.37, B0 + 1.1, 0.03], [0.36, B0 + 1.22, 0.04], [0.32, B0 + 1.36, 0.05]], [0.055, 0.058, 0.042], 9), m1);
      P(masso(31, 0.05, 0.048, 0.05, 16), m2, 0.317, B0 + 1.4, 0.05);
      P(rullo(0.018, 0.018, 0.16, 8), m3, 0.317, B0 + 1.41, 0.05, 0, 0, -0.08);
      P(ramo([[0.19, B0 + 1.505, 0.05], [0.317, B0 + 1.485, 0.05], [0.445, B0 + 1.51, 0.05]], [0.014, 0.028, 0.014], 7), m1);
      P(tornito([[0, 0], [0.04, 0], [0.036, 0.5], [0, 0.66]], 4, 1, 0.34), m2, 0.325, B0 + 1.5, 0.05, 0, 0, -0.08);
      P(blocco(0.01, 0.42, 0.026, 0), m3, 0.342, B0 + 1.74, 0.05, 0, 0, -0.08);
      P(ramo([[-0.25, B0 + 0.94, 0], [-0.33, B0 + 0.74, 0.07], [-0.26, B0 + 0.64, 0.17]], [0.062, 0.056, 0.045], 9), m0);
      const sc = (geo: THREE.BufferGeometry, c: string) => P(geo, c, -0.29, B0 + 0.62, 0.2, Math.PI / 2 - 0.15, 0, 0.4);
      sc(tornito([[0, 0], [0.2, 0], [0.21, 0.012], [0.2, 0.026], [0.17, 0.03], [0.165, 0.022], [0, 0.05]], 20), m1);
      sc(tornito([[0.055, 0.035], [0.05, 0.06], [0, 0.078]], 12), m2);
      for (let k = 0; k < 8; k++) sc(tornito([[0, 0.02], [0.014, 0.024], [0, 0.04]], 7).translate(Math.cos(k * 0.785) * 0.186, 0.004, Math.sin(k * 0.785) * 0.186), m2);
      break;
    }
    case 'sarcofago': {
      // sarcofago: cassa con le formelle, coperchio con il re giacente, socchiuso sul buio
      const c0 = '#a49eac', c1 = '#7e7888', c2 = '#beb8c4';
      const W2 = w - 0.2, D2 = d - 0.3;
      P(blocco(W2 + 0.14, 0.14, D2 + 0.14, 0.04), c1, 0, 0.07, 0);
      P(blocco(W2 - 0.06, 0.62, D2 - 0.06, 0.03), c0, 0, 0.44, 0);
      P(blocco(W2 + 0.06, 0.1, D2 + 0.06, 0.03), c1, 0, 0.78, 0);
      for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) P(blocco(0.05, 0.38, D2 / 3 - 0.16, 0.02), c2, sx * (W2 / 2 - 0.02), 0.44, -D2 / 2 + ((i + 0.5) * D2) / 3);
      for (let i = 0; i < 2; i++) P(blocco(W2 / 2 - 0.16, 0.38, 0.05, 0.02), c2, -W2 / 4 + (i * W2) / 2, 0.44, D2 / 2 - 0.02);
      g.add(box(W2 - 0.3, 0.02, D2 - 0.3, mat('#060505'), 0, 0.835, 0));
      const lid = new THREE.Group();
      const Lm = (geo: THREE.BufferGeometry, c: string, x: number, y: number, z: number, rx = 0) => {
        const m = new THREE.Mesh(geo, mat(c));
        m.position.set(x, y, z);
        m.rotation.x = rx;
        m.castShadow = m.receiveShadow = true;
        lid.add(m);
      };
      Lm(blocco(W2 + 0.04, 0.14, D2 + 0.04, 0.04), c1, 0, 0, 0);
      Lm(blocco(W2 - 0.24, 0.08, D2 - 0.24, 0.03), c0, 0, 0.1, 0);
      Lm(masso(5, 0.17, 0.15, 0.2, 17), c2, 0, 0.26, -D2 * 0.33);
      Lm(tornito([[0.15, 0], [0.18, 0.02], [0.17, 0.09], [0.14, 0.09]], 9), '#c0a050', 0, 0.26, -D2 * 0.38, -Math.PI / 2 + 0.3);
      Lm(tornito([[0, 0], [0.24, 0], [0.3, D2 * 0.14], [0.2, D2 * 0.5], [0.17, D2 * 0.62], [0, D2 * 0.62]], 8, 1, 0.55), c0, 0, 0.17, -D2 * 0.26, Math.PI / 2);
      Lm(blocco(0.07, 0.05, D2 * 0.5, 0.015), c2, 0, 0.35, 0.02);
      Lm(blocco(0.3, 0.05, 0.07, 0.015), c2, 0, 0.35, -D2 * 0.12);
      lid.position.set(0.26, 0.9, 0.1);
      lid.rotation.y = 0.16;
      g.add(lid);
      break;
    }
  }
  g.position.set(f.x + f.w / 2, 0, f.y + f.h / 2);
  if (rot) g.rotation.y = rot;
  return g;
}

function decoration(dc: Deco, flames: HouseView['flames'], flameFn: (c: string) => THREE.Mesh, shafts: THREE.Mesh[]): THREE.Object3D {
  const g = new THREE.Group();
  switch (dc.kind) {
    case 'tappeto': {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(dc.w!, dc.h!), new THREE.MeshStandardMaterial({ map: tappeto(dc.color ?? '#7a2e3a', dc.w!, dc.h!), roughness: 1 }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(dc.x + dc.w! / 2, 0.015, dc.y + dc.h! / 2);
      m.receiveShadow = true;
      return m;
    }
    case 'sedia': {
      const wood = mat(WOOD);
      g.add(box(0.5, 0.06, 0.5, wood, 0, 0.48, 0));
      for (const px of [-0.2, 0.2]) for (const pz of [-0.2, 0.2]) g.add(box(0.06, 0.48, 0.06, mat(WOOD_D), px, 0.24, pz));
      // schienale a due montanti e tre stecche, non una tavola piena
      for (const px of [-0.21, 0.21]) g.add(box(0.07, 0.66, 0.07, wood, px, 0.8, -0.22));
      for (const px of [-0.09, 0.03, 0.12]) g.add(box(0.06, 0.46, 0.04, mat(WOOD_L), px - 0.02, 0.76, -0.22));
      g.add(box(0.54, 0.12, 0.07, mat(WOOD_L), 0, 1.12, -0.23));
      g.add(box(0.36, 0.05, 0.36, mat('#a83a3a'), 0, 0.53, 0.02));
      g.position.set(dc.x + 0.5, 0, dc.y + 0.5);
      g.rotation.y = dc.face ?? 0;
      return g;
    }
    case 'finestra': {
      // finestra a croce con il cielo chiaro, davanzale con un vaso di fiori e un fascio di luce
      g.add(box(1.3, 1.1, 0.12, mat(WOOD_D), 0, 1.55, 0));
      g.add(box(1.1, 0.9, 0.04, glow('#bfe0ff'), 0, 1.55, 0.06));
      g.add(box(0.06, 0.9, 0.06, mat(WOOD_D), 0, 1.55, 0.09));
      g.add(box(1.1, 0.06, 0.06, mat(WOOD_D), 0, 1.55, 0.09));
      g.add(box(1.45, 0.08, 0.3, mat(WOOD_L), 0, 0.98, 0.12));
      g.add(cyl(0.1, 0.08, 0.16, mat('#a85a3a'), 0.4, 1.1, 0.14, 6));
      for (const [x, c] of [[0.35, '#ff6a8a'], [0.45, '#ffd84a'], [0.4, '#c86aff']] as const) g.add(box(0.07, 0.07, 0.07, mat(c), x, 1.24, 0.14));
      // tendine
      for (const x of [-0.6, 0.6]) g.add(box(0.2, 1.15, 0.05, mat('#c86a5a'), x, 1.55, 0.14));
      const shaft = new THREE.Mesh(
        new THREE.PlaneGeometry(1.0, 3.2),
        new THREE.MeshBasicMaterial({ color: '#ffeccc', alphaMap: shaftTex(), transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }),
      );
      shaft.position.set(0, 0.9, 1.3);
      shaft.rotation.x = -0.95;
      g.add(shaft);
      shafts.push(shaft);
      const shaft2 = shaft.clone();
      shaft2.material = shaft.material.clone();
      shaft2.scale.set(0.6, 0.9, 1);
      shaft2.position.x = 0.15;
      g.add(shaft2);
      shafts.push(shaft2);
      // pozza di luce calda sul pavimento
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.4), new THREE.MeshBasicMaterial({ color: '#ffe8b8', alphaMap: shaftTex(), transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(0, 0.02, 2.2);
      g.add(pool);
      const face = dc.face ?? 0;
      // sul muro di fondo la finestra guarda a sud; sui lati guarda verso l'interno
      g.position.set(dc.x + (face > 0 ? 0.62 : face < 0 ? 0.38 : 0), 0, dc.y + (face === 0 ? 0.62 : 0.5));
      g.rotation.y = face;
      return g;
    }
    case 'lanterna': {
      // lanterna appesa a una catena dal soffitto
      g.add(box(0.02, 0.9, 0.02, mat(IRON), 0, 3.0, 0));
      g.add(box(0.26, 0.04, 0.26, mat(IRON, { metalness: 0.5 }), 0, 2.55, 0));
      g.add(box(0.22, 0.3, 0.22, glow('#ffd890', 0.55), 0, 2.38, 0));
      g.add(box(0.28, 0.04, 0.28, mat(IRON, { metalness: 0.5 }), 0, 2.22, 0));
      const fl = flameFn('#ffc060');
      fl.scale.setScalar(0.7);
      fl.position.set(0, 2.36, 0);
      g.add(fl);
      flames.push({ flame: fl, x: dc.x, z: dc.y, s: 0.7 });
      g.position.set(dc.x, 0, dc.y);
      return g;
    }
    case 'erbe': {
      // mazzi di erbe e trecce d'aglio appesi sopra la cucina
      g.add(box(2.2, 0.05, 0.05, mat(WOOD_D), 0, 2.4, 0.1));
      for (let i = 0; i < 6; i++) {
        const x = -0.9 + i * 0.36;
        g.add(box(0.015, 0.3, 0.015, mat('#c8b08a'), x, 2.25, 0.1));
        if (i % 2) for (let k = 0; k < 3; k++) g.add(cyl(0.06, 0.05, 0.08, mat('#ece4d0'), x, 2.065 - k * 0.07, 0.1, 6));
        else g.add(cyl(0.02, 0.1, 0.34, mat(i % 4 ? '#5a8a3a' : '#8a6a3a'), x, 1.98, 0.1, 6));
      }
      g.position.set(dc.x, 0, dc.y + 0.5);
      return g;
    }
    case 'quadro': {
      g.add(box(0.9, 0.7, 0.06, mat(BRASS, { metalness: 0.5, roughness: 0.4 }), 0, 1.75, 0));
      // un paesaggio in pixel: cielo, monte, prato
      g.add(box(0.76, 0.3, 0.02, mat('#7ab0e0'), 0, 1.86, 0.04));
      g.add(box(0.76, 0.26, 0.02, mat('#5a8a3a'), 0, 1.6, 0.04));
      // monti con la neve, sole basso e un sentiero
      const T = (pts: [number, number][], c: string, z: number) => {
        const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)))), mat(c));
        m.position.set(0, 1.71, z);
        g.add(m);
      };
      T([[-0.34, 0], [-0.02, 0], [-0.17, 0.22]], '#5a6478', 0.054);
      T([[-0.12, 0], [0.34, 0], [0.12, 0.27]], '#74708a', 0.058);
      T([[0.05, 0.18], [0.19, 0.18], [0.12, 0.27]], '#f0f4fa', 0.062);
      T([[-0.06, -0.24], [0.06, -0.24], [0.03, 0], [-0.0, 0]], '#c8b080', 0.056);
      g.add(cyl(0.06, 0.06, 0.02, mat('#ffd87a'), -0.24, 1.92, 0.052, 9).rotateX(Math.PI / 2) as THREE.Mesh);
      const face = dc.face ?? 0;
      g.position.set(dc.x + (face > 0 ? 0.62 : 0), 0, dc.y + (face === 0 ? 0.62 : 0.5));
      g.rotation.y = face;
      return g;
    }
    case 'vetrata': {
      // vetrata gotica: arco a sesto acuto con i vetri colorati e un fascio di luce del suo colore
      const c = dc.color ?? '#c77dff';
      const lead = mat('#1a1a20');
      g.add(box(1.2, 1.8, 0.14, mat('#4a4650'), 0, 2.2, 0));
      const cols = [c, '#ffd23f', '#7fd6ff', '#ff6b5c', c, '#7dff9a'];
      for (let yy = 0; yy < 3; yy++)
        for (let xx = 0; xx < 2; xx++) g.add(box(0.42, 0.42, 0.04, glow(cols[(yy * 2 + xx + Math.round(dc.x)) % cols.length], 0.9), -0.22 + xx * 0.44, 1.65 + yy * 0.44, 0.08));
      // sesto acuto: cornice di pietra a due archi e il vetro che la segue
      const og = (r: number, h: number) => {
        const q = new THREE.Shape();
        q.moveTo(-r, 0);
        q.lineTo(r, 0);
        q.quadraticCurveTo(r * 0.92, h * 0.62, 0, h);
        q.quadraticCurveTo(-r * 0.92, h * 0.62, -r, 0);
        return q;
      };
      const arch = new THREE.Mesh(new THREE.ExtrudeGeometry(og(0.62, 0.86), { depth: 0.14, bevelEnabled: false, curveSegments: 5 }), mat('#6a6672'));
      arch.position.set(0, 3.08, -0.07);
      g.add(arch);
      const top = new THREE.Mesh(new THREE.ShapeGeometry(og(0.44, 0.62), 5), glow(c, 0.9));
      top.position.set(0, 3.0, 0.09);
      g.add(top);
      for (const sx of [-1, 1]) g.add(box(0.14, 1.86, 0.2, mat('#7a7682'), sx * 0.58, 2.2, 0.02));
      g.add(box(1.46, 0.13, 0.3, mat('#8a8692'), 0, 1.26, 0.06));
      g.add(box(0.05, 1.5, 0.06, lead, 0, 2.05, 0.1));
      g.add(box(0.95, 0.05, 0.06, lead, 0, 1.87, 0.1));
      g.add(box(0.95, 0.05, 0.06, lead, 0, 2.31, 0.1));
      const shaft = new THREE.Mesh(
        new THREE.PlaneGeometry(1.1, 4),
        new THREE.MeshBasicMaterial({ color: c, alphaMap: shaftTex(), transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }),
      );
      shaft.position.set(0, 1.2, 1.5);
      shaft.rotation.x = -0.9;
      g.add(shaft);
      shafts.push(shaft);
      const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.6), new THREE.MeshBasicMaterial({ color: c, alphaMap: shaftTex(), transparent: true, opacity: 0.14, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(0, 0.02, 2.6);
      g.add(pool);
      const face = dc.face ?? 0;
      g.position.set(dc.x + (face > 0 ? 0.62 : face < 0 ? 0.38 : 0), 0, dc.y + (face === 0 ? 0.62 : 0.5));
      g.rotation.y = face;
      return g;
    }
    case 'stendardo': {
      // stendardo appeso con l'emblema e la frangia d'oro
      const c = dc.color ?? '#6a1a22';
      g.add(cyl(0.03, 0.03, 1.2, mat(WOOD_D), 0, 2.9, 0.1, 5).rotateZ(Math.PI / 2));
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.6, 1, 4), mat(c, { side: THREE.DoubleSide }));
      const pos = cloth.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getY(i) * 3) * 0.04);
      cloth.position.set(0, 2.1, 0.12);
      g.add(cloth);
      g.add(box(0.36, 0.36, 0.02, mat(BRASS, { metalness: 0.6 }), 0, 2.3, 0.15).rotateZ(Math.PI / 4) as THREE.Mesh);
      g.add(box(0.9, 0.06, 0.02, mat(BRASS), 0, 1.3, 0.13));
      g.position.set(dc.x, 0, dc.y + 0.5);
      return g;
    }
    case 'ragnatela': {
      const web = new THREE.Mesh(new THREE.CircleGeometry(0.8, 7, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e8e8f0', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
      web.position.set(dc.x + (dc.x < 3 ? 0 : 1), 2.4, dc.y);
      web.rotation.set(0, 0, dc.x < 3 ? -Math.PI / 2 : Math.PI);
      return web;
    }
    case 'ossa': {
      // un teschio e qualche osso sparso
      const bone = mat('#d9ccb0');
      const B = (geo: THREE.BufferGeometry, x: number, y: number, z: number, m = bone, ry = 0) => {
        const o = new THREE.Mesh(geo, m);
        o.position.set(x, y, z);
        o.rotation.y = ry;
        o.castShadow = o.receiveShadow = true;
        g.add(o);
      };
      // teschio con zigomi, orbite e mandibola; costole ad arco; ossa lunghe coi capi
      B(masso(5, 0.15, 0.135, 0.16, 18), 0, 0.17, 0);
      B(blocco(0.15, 0.08, 0.1, 0.02), 0, 0.055, 0.09);
      for (const sx of [-1, 1]) B(new THREE.OctahedronGeometry(0.036, 0), sx * 0.055, 0.16, 0.128, mat('#1a1410'));
      for (let i = 0; i < 4; i++) B(ramo([[-0.42 - i * 0.07, 0, -0.12], [-0.42 - i * 0.07, 0.17, 0], [-0.4 - i * 0.07, 0.05, 0.14]], [0.018, 0.018, 0.008], 4), 0, 0, 0);
      for (let i = 0; i < 3; i++) {
        const x = Math.sin(i * 2 + 0.6) * 0.34 + 0.08, z = Math.cos(i * 1.4) * 0.28, r = i * 1.1;
        B(ramo([[-0.17, 0, 0], [0, 0.015, 0], [0.17, 0, 0]], [0.026, 0.02, 0.026], 5), x, 0.035, z, bone, r);
        for (const e of [-1, 1]) B(new THREE.IcosahedronGeometry(0.04, 0), x + Math.cos(r) * e * 0.18, 0.04, z - Math.sin(r) * e * 0.18);
      }
      g.position.set(dc.x, 0, dc.y);
      return g;
    }
    case 'candele': {
      // ceri accesi per terra, di altezze diverse, con la cera colata
      for (let i = 0; i < 5; i++) {
        const x = Math.sin(i * 2.2) * 0.3;
        const z = Math.cos(i * 1.6) * 0.25;
        const hgt = 0.15 + ((i * 7) % 5) * 0.06;
        g.add(cyl(0.05, 0.06, hgt, mat('#efe6cc'), x, hgt / 2, z, 6));
        const fl = flameFn('#ffc060');
        fl.scale.setScalar(0.45);
        fl.position.set(x, hgt + 0.05, z);
        g.add(fl);
        flames.push({ flame: fl, x: dc.x + x, z: dc.y + z, s: 0.45 });
      }
      g.add(cyl(0.4, 0.4, 0.01, mat('#e8dcc0'), 0, 0.005, 0, 10));
      g.position.set(dc.x, 0, dc.y);
      return g;
    }
  }
  return g;
}

/** Costruisce tutta la casa. `flameFn` è la stessa fiamma usata dalle torce del mondo. */
export function buildHouseView(d: HouseData, flameFn: (c: string) => THREE.Mesh): HouseView {
  const group = new THREE.Group();
  const flames: HouseView['flames'] = [];
  const shafts: THREE.Mesh[] = [];
  const W = d.w;
  const H = d.h;

  // grotte e sotterranei si costruiscono per conto loro (grotta.ts, sotterranei.ts)
  const style = d.style === 'sotterraneo' ? 'grotta' : (d.style ?? 'casa');
  const stoneFloor = style === 'chiesa' || style === 'torre' || style === 'grotta';
  // pavimento: assi nelle case, lastre di pietra in chiese e torri
  const ftex = style === 'grotta' ? new THREE.Texture() : stoneFloor ? lastre(style === 'chiesa' ? '#8a8690' : '#86786a', style === 'torre') : assi(W - 2, H - 2);
  if (stoneFloor) ftex.repeat.set((W - 2) / 8, (H - 2) / 8);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W - 2, H - 2), new THREE.MeshStandardMaterial({ map: ftex, roughness: 0.9, color: style === 'rovina' ? '#9a8a7a' : '#ffffff' }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(W / 2, 0, H / 2);
  floor.receiveShadow = true;
  if (style !== 'grotta') group.add(floor);
  // sotto la casa: buio, così fuori dai muri non si vede nulla (non troppo vicino al pavimento, o ogni tanto lo copre)
  const under = new THREE.Mesh(new THREE.PlaneGeometry(W + 40, H + 40), new THREE.MeshBasicMaterial({ color: style === 'grotta' ? '#040405' : '#0a0705' }));
  under.rotation.x = -Math.PI / 2;
  under.position.set(W / 2, style === 'grotta' ? -0.6 : -0.2, H / 2);
  group.add(under);

  // muri: alti dietro e ai lati, bassi davanti (vista in sezione), con travi a graticcio
  const plaster = new THREE.MeshStandardMaterial({ map: style === 'grotta' ? null : stoneFloor ? conci(style === 'chiesa' ? '#9a96a2' : '#8a7c6c') : intonaco(style === 'rovina'), roughness: 0.95 });
  const beam = mat(stoneFloor ? '#3a3640' : WOOD_D);
  const front = mat(stoneFloor ? '#4a4650' : '#5a3a24');
  const wrnd = rnd(41 + (d.bld ?? 0));
  const tall = style === 'chiesa' ? 4 : style === 'torre' ? 3.4 : 3.0;
  // muri "in sezione": quelli in basso (verso la camera) restano bassi
  const wallH = (x: number, y: number) => {
    if (style === 'torre') return y >= H / 2 + 1 ? 0.45 : tall;
    if (y === H - 1) return 0.45;
    if (x > 0 && x < W - 1 && y > 0) return 1.25; // tramezzi
    // le case abbandonate hanno muri sbrecciati, di altezze diverse
    if (style === 'rovina') return tall * (0.55 + wrnd() * 0.45);
    return tall;
  };
  const vivi: THREE.Object3D[] = [];
  if (style === 'grotta') {
    const { group: g, vista } = prendiGrotta(d, flameFn);
    group.add(g);
    flames.push(...vista.fiamme);
    vivi.push(g, ...vista.vivi);
  }
  else for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!d.walls[y * W + x]) continue;
      // nella torre si disegna solo il muro che tocca l'interno
      if (style === 'torre') {
        let edge = false;
        for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (!d.walls[(y + oy) * W + x + ox] && y + oy >= 0 && y + oy < H && x + ox >= 0 && x + ox < W) edge = true;
        if (!edge) continue;
      }
      const h = wallH(x, y);
      const m = box(1, h, 1, h < 0.5 ? front : plaster, x + 0.5, h / 2, y + 0.5);
      if (h >= 0.5) {
        // la trama corre lungo tutto il muro: 4 caselle per ripetizione, uguale in orizzontale e in alto
        const p = m.geometry.getAttribute('position'), n = m.geometry.getAttribute('normal'), uv = m.geometry.getAttribute('uv');
        for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.abs(n.getX(i)) > 0.5 ? y + p.getZ(i) + 0.5 : x + p.getX(i) + 0.5) / 4, (Math.abs(n.getY(i)) > 0.5 ? y + p.getZ(i) : p.getY(i) + h / 2) / 4);
      }
      group.add(m);
      // cimasa in cima a ogni muro (di legno nelle case, di pietra altrove); merli in cima alla torre
      group.add(box(1.02, 0.1, 1.02, beam, x + 0.5, h + 0.05, y + 0.5));
      if (style === 'torre' && h > 1 && (x + y) % 2 === 0) group.add(box(0.5, 0.4, 1.02, front, x + 0.5, h + 0.3, y + 0.5));
      if (style === 'rovina' && h > 1 && wrnd() < 0.3) group.add(box(0.4, 0.2, 0.4, front, x + 0.3 + wrnd() * 0.4, 0.1, y + 0.5 + (y === 0 ? 0.7 : 0)));
      if (stoneFloor) continue;
      // zoccolo scuro alla base dei muri alti
      if (h > 1) {
        // travi verticali ogni tre caselle, sulla faccia che guarda dentro
        if ((x + y) % 3 === 0) group.add(box(0.16, h, 1.04, beam, x + 0.5, h / 2, y + 0.5));
        group.add(box(1.03, 0.14, 1.03, beam, x + 0.5, h * 0.55, y + 0.5));
      }
    }
  }
  // vestito delle pareti, solo sulle facce che si vedono da dentro (sud, est, ovest): boiserie di
  // assi nelle case, conci sporgenti e lesene nelle chiese e nelle torri
  if (style !== 'grotta') {
    const veste = new Forme();
    const muro = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H || !!d.walls[y * W + x];
    const alto = (x: number, y: number) => muro(x, y) && y < H - 1 && y >= 0 && !(style === 'torre' && y >= H / 2 + 1);
    const parete = (L: Lato, a: number, b: number, tram: boolean) => {
      const h = tram ? 1.2 : style === 'rovina' ? tall * 0.55 : tall;
      if (stoneFloor) {
        // zoccolo e cornice corrono lungo tutto il muro, le lesene lo dividono in campate
        L.box((a + b) / 2, 0.12, b - a, 0.24, 0.05, 0.16, style === 'chiesa' ? '#7c7884' : '#746854', 'pietra');
        L.box((a + b) / 2, 0.27, b - a, 0.07, 0.03, 0.12, style === 'chiesa' ? '#aaa6b2' : '#9c907a', 'pietra');
        L.box((a + b) / 2, h - 0.09, b - a, 0.16, 0.07, 0.2, style === 'chiesa' ? '#aaa6b2' : '#9c907a', 'pietra');
        for (let u = a + 1; u < b - 0.4; u += 3) {
          L.box(u, h / 2, 0.34, h, 0.06, 0.2, style === 'chiesa' ? '#87838f' : '#7c705e', 'pietra');
          L.box(u, 0.14, 0.5, 0.28, 0.1, 0.28, style === 'chiesa' ? '#a19da9' : '#94866f', 'pietra');
          L.box(u, h - 0.16, 0.5, 0.2, 0.1, 0.28, style === 'chiesa' ? '#b4b0bc' : '#a69a84', 'pietra');
        }
        return;
      }
      const hb = Math.min(0.92, h - 0.15), rotta = style === 'rovina';
      const n = Math.max(1, Math.round((b - a) / 0.34));
      for (let i = 0; i < n; i++) {
        if (rotta && caso(i, a, b) < 0.3) continue;
        const hh = rotta ? hb * (0.6 + caso(i, b, a) * 0.4) : hb;
        L.box(a + ((i + 0.5) * (b - a)) / n, hh / 2, (b - a) / n - 0.015, hh, 0.02, 0.06, i % 2 ? '#7c5232' : '#6e4628', 'legno', 0, { k: 0.88 + caso(i, a) * 0.24 });
      }
      if (rotta) return;
      L.box((a + b) / 2, 0.07, b - a, 0.14, 0.05, 0.1, '#4a2e1a');
      L.box((a + b) / 2, hb + 0.02, b - a, 0.09, 0.06, 0.13, '#946a44');
      if (!tram) L.box((a + b) / 2, h - 0.07, b - a, 0.14, 0.05, 0.12, '#4a2e1a');
    };
    // tratti orizzontali rivolti a sud e verticali rivolti a est e ovest
    for (let y = 0; y < H - 1; y++)
      for (let x = 0; x < W; ) {
        if (!(alto(x, y) && !muro(x, y + 1))) {
          x++;
          continue;
        }
        const x0 = x;
        while (x < W && alto(x, y) && !muro(x, y + 1)) x++;
        parete(new Lato(veste, 'x', y + 1, 1), x0, x, y > 0 && style !== 'torre');
      }
    for (const s of [1, -1])
      for (let x = 0; x < W; x++)
        for (let y = 0; y < H - 1; ) {
          const ok = (yy: number) => alto(x, yy) && x + s >= 0 && x + s < W && !muro(x + s, yy);
          if (!ok(y)) {
            y++;
            continue;
          }
          const y0 = y;
          while (y < H - 1 && ok(y)) y++;
          parete(new Lato(veste, 'z', s > 0 ? x + 1 : x, s), y0, y, x > 0 && x < W - 1 && style !== 'torre');
        }
    const vm = veste.mesh(condivisiMat().solido);
    if (vm) group.add(vm);
  }
  // stipiti e architrave della porta d'ingresso, con lo zerbino
  const door = d.door;
  for (const x of [door.x - 0.08, door.x + 2.08]) group.add(box(0.16, 0.9, 1.0, beam, x, 0.45, door.y + 0.5));
  // un riquadro di luce che entra dalla porta aperta
  const dl = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.6), new THREE.MeshBasicMaterial({ color: style === 'casa' ? '#ffe8b8' : '#cfe0ff', alphaMap: shaftTex(), transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  dl.rotation.x = Math.PI / 2;
  dl.position.set(door.x + 1, 0.02, door.y - 0.6);
  group.add(dl);
  const mat0 = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.7), new THREE.MeshStandardMaterial({ map: tappeto(style === 'casa' ? '#8a5a2a' : '#4a3a2a', 1.6, 0.7), roughness: 1 }));
  mat0.rotation.x = -Math.PI / 2;
  mat0.position.set(door.x + 1, 0.016, door.y - 0.2);
  group.add(mat0);

  const quilt = trapunta();
  const stone = muratura();
  let coals: THREE.MeshBasicMaterial = glow('#ff5a1a');
  let fireAt = new THREE.Vector3();
  let steam = new THREE.Vector3();
  let fireSet = false;
  const fishes: THREE.Object3D[] = [];
  for (const f of d.furniture) {
    const g = furniture(f, quilt, stone, flames, flameFn);
    group.add(g);
    if (g.userData.coals && (f.kind === 'camino' || !fireSet)) {
      fireSet = f.kind === 'camino';
      coals = g.userData.coals as THREE.MeshBasicMaterial;
      fireAt = new THREE.Vector3(f.x + f.w / 2, 0.6, f.y + f.h / 2 + 0.3);
    }
    if (g.userData.steam) steam = (g.userData.steam as THREE.Vector3).clone().add(g.position);
    if (g.userData.fishes) fishes.push(...(g.userData.fishes as THREE.Object3D[]));
  }
  for (const dc of d.decor) group.add(decoration(dc, flames, flameFn, shafts));

  // ragnatela nell'angolo, per l'atmosfera
  const web = new THREE.Mesh(new THREE.CircleGeometry(0.6, 6, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e8e8f0', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
  web.position.set(W - 1, 2.8, 1);
  web.rotation.set(0, 0, Math.PI);
  group.add(web);

  const fire = new THREE.PointLight(style === 'chiesa' ? '#ffd8a0' : '#ff8a3a', 22, 14, 1.4);
  fire.position.copy(fireAt).add(new THREE.Vector3(0, 0.6, 0.6));
  fire.castShadow = false;
  // in grotta non c'è un camino: la luce la fanno torce e cristalli
  if (style !== 'grotta') group.add(fire);

  // pulviscolo che danza nella luce
  const n = 90;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = 1 + Math.random() * (W - 2);
    pos[i * 3 + 1] = Math.random() * 2.6;
    pos[i * 3 + 2] = 1 + Math.random() * (H - 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const motes = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#ffe8b8', size: 0.05, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  group.add(motes);

  // smussi, luci e ombre dipinte, e tutto ciò che è fermo fuso in poche mesh
  rifinisci(group, new Set<THREE.Object3D>([...fishes, ...flames.map((f) => f.flame), ...shafts, ...vivi, web, motes, fire]));

  // la sala dei trofei di casa: già fusa per conto suo (render/trofei.ts)
  if (style === 'casa') group.add(salaTrofei(d.sala));

  return { group, fishes, flames, fire, fireAt, embers: fireAt.clone().add(new THREE.Vector3(0, -0.2, 0.1)), steam, motes, shafts, coals, style, hasSteam: steam.lengthSq() > 0 };
}

/** Provini: un mobile per tipo (o le decorazioni), uno per uno. Usato solo dagli strumenti di prova. */
export function provaMobili(che: 'mobili' | 'deco', flameFn: (c: string) => THREE.Mesh): [string, THREE.Object3D][] {
  const M: [string, number, number][] = [['letto', 2, 3], ['comodino', 1, 1], ['armadio', 2, 1], ['baule', 2, 1], ['camino', 4, 1], ['poltrona', 1, 1], ['libreria', 1, 3], ['bancone', 5, 1], ['stufa', 2, 1], ['credenza', 1, 3], ['tavolo', 3, 2], ['botti', 2, 2], ['pianta', 1, 1], ['panca', 3, 1], ['altare', 4, 2], ['candelabro', 1, 1], ['colonna', 1, 1], ['casse', 2, 1], ['scala', 3, 3], ['rastrelliera', 2, 1], ['letto-rotto', 2, 3], ['tavolo-rotto', 3, 2], ['macerie', 1, 1], ['braciere', 1, 1], ['organo', 3, 2], ['trofeo', 1, 1], ['manichino', 1, 1], ['acquario', 2, 1], ['statua', 1, 1], ['sarcofago', 2, 3]];
  const D = ['tappeto', 'sedia', 'finestra', 'lanterna', 'erbe', 'quadro', 'vetrata', 'stendardo', 'ragnatela', 'ossa', 'candele'];
  const quilt = trapunta(), stone = muratura();
  const fl: HouseView['flames'] = [];
  const sh: THREE.Mesh[] = [];
  const out: [string, THREE.Object3D][] = che === 'deco' ? D.map((k) => [k, decoration({ kind: k, x: 0, y: 0, w: 2, h: 2 } as unknown as Deco, fl, flameFn, sh)]) : M.map(([k, w, h]) => [k, furniture({ kind: k, x: 0, y: 0, w, h } as unknown as Furn, quilt, stone, fl, flameFn)]);
  for (const [, g] of out) rifinisci(g, new Set<THREE.Object3D>([...fl.map((f) => f.flame), ...sh]));
  for (const s of sh) s.removeFromParent();
  return out;
}
