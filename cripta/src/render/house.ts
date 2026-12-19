import * as THREE from 'three';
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

/** Assi di legno: righe sfalsate, venature, giunte scure e chiodi. */
function planksTex(W: number, H: number) {
  return canvasTex(
    64,
    64,
    (g) => {
      const r = rnd(7);
      const cols = ['#7a5434', '#6e4b2e', '#84603c', '#734f31'];
      for (let row = 0; row < 8; row++) {
        const y = row * 8;
        let x = -((row * 23) % 40);
        while (x < 64) {
          const len = 24 + Math.floor(r() * 20);
          g.fillStyle = cols[Math.floor(r() * cols.length)];
          g.fillRect(x, y, len, 8);
          // venature
          g.fillStyle = '#00000022';
          for (let i = 0; i < 3; i++) g.fillRect(x + Math.floor(r() * len), y + 2 + Math.floor(r() * 4), 4 + Math.floor(r() * 6), 1);
          g.fillStyle = '#ffffff14';
          g.fillRect(x, y, len, 1);
          // giunta e chiodi
          g.fillStyle = '#2a1a10';
          g.fillRect(x + len - 1, y, 1, 8);
          g.fillStyle = '#c8b08a';
          g.fillRect(x + 2, y + 3, 1, 1);
          g.fillRect(x + len - 4, y + 3, 1, 1);
          x += len;
        }
        g.fillStyle = '#2a1a10';
        g.fillRect(0, y + 7, 64, 1);
      }
    },
    W / 4,
    H / 4,
  );
}

/** Intonaco chiaro con macchie e qualche mattone che spunta. */
function plasterTex() {
  return canvasTex(32, 32, (g) => {
    const r = rnd(3);
    g.fillStyle = '#d8c8a8';
    g.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = r() < 0.5 ? '#cbb994' : '#e4d6b8';
      g.fillRect(Math.floor(r() * 32), Math.floor(r() * 32), 1 + Math.floor(r() * 2), 1);
    }
    g.fillStyle = '#bfae8c';
    g.fillRect(0, 29, 32, 3);
  });
}

function stoneTex() {
  return canvasTex(32, 32, (g) => {
    const r = rnd(11);
    g.fillStyle = '#3a3430';
    g.fillRect(0, 0, 32, 32);
    for (let row = 0; row < 4; row++) {
      let x = row % 2 ? -5 : 0;
      while (x < 32) {
        const w = 8 + Math.floor(r() * 6);
        const c = 100 + Math.floor(r() * 40);
        g.fillStyle = `rgb(${c},${c - 8},${c - 14})`;
        g.fillRect(x + 1, row * 8 + 1, w - 1, 7);
        g.fillStyle = '#ffffff22';
        g.fillRect(x + 1, row * 8 + 1, w - 1, 1);
        g.fillStyle = '#00000033';
        g.fillRect(x + 1, row * 8 + 7, w - 1, 1);
        x += w;
      }
    }
  });
}

/** Trapunta a toppe del letto. */
function quiltTex() {
  return canvasTex(16, 24, (g) => {
    const cols = ['#a83a3a', '#d8b860', '#3a6a9a', '#e8dcc0', '#6a8a3a', '#8a3a6a'];
    const r = rnd(5);
    for (let y = 0; y < 6; y++) for (let x = 0; x < 4; x++) {
      g.fillStyle = cols[Math.floor(r() * cols.length)];
      g.fillRect(x * 4, y * 4, 4, 4);
      g.fillStyle = '#00000030';
      g.fillRect(x * 4 + 3, y * 4, 1, 4);
      g.fillRect(x * 4, y * 4 + 3, 4, 1);
    }
  });
}

/** Tappeto con bordo, frange e un rombo al centro. */
function rugTex(color: string) {
  return canvasTex(32, 24, (g) => {
    const c = new THREE.Color(color);
    const dark = '#' + c.clone().multiplyScalar(0.6).getHexString();
    const light = '#' + c.clone().lerp(new THREE.Color('#f0d8a0'), 0.45).getHexString();
    g.fillStyle = color;
    g.fillRect(0, 0, 32, 24);
    g.fillStyle = light;
    g.fillRect(2, 2, 28, 1);
    g.fillRect(2, 21, 28, 1);
    g.fillRect(2, 2, 1, 20);
    g.fillRect(29, 2, 1, 20);
    g.fillStyle = dark;
    g.fillRect(4, 4, 24, 1);
    g.fillRect(4, 19, 24, 1);
    g.fillRect(4, 4, 1, 16);
    g.fillRect(27, 4, 1, 16);
    for (let i = 0; i < 6; i++) {
      g.fillStyle = light;
      g.fillRect(16 - i, 7 + i, 1 + i * 2, 1);
      g.fillRect(16 - i, 17 - i, 1 + i * 2, 1);
    }
    g.fillStyle = dark;
    g.fillRect(15, 11, 2, 2);
    for (let y = 1; y < 24; y += 2) {
      g.fillStyle = '#e8dcc0';
      g.fillRect(0, y, 1, 1);
      g.fillRect(31, y, 1, 1);
    }
  });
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

function booksTex() {
  return canvasTex(16, 16, (g) => {
    const r = rnd(9);
    const cols = ['#8a2a2a', '#2a4a8a', '#3a6a2a', '#8a6a2a', '#5a2a6a', '#c8a060', '#2a2a2a'];
    g.fillStyle = '#3a2416';
    g.fillRect(0, 0, 16, 16);
    for (const sy of [0, 8]) {
      let x = 0;
      while (x < 16) {
        const w = 1 + Math.floor(r() * 2);
        const hgt = 5 + Math.floor(r() * 3);
        g.fillStyle = cols[Math.floor(r() * cols.length)];
        g.fillRect(x, sy + 8 - hgt, w, hgt);
        g.fillStyle = '#e8d8a0';
        g.fillRect(x, sy + 8 - hgt + 1, w, 1);
        x += w;
      }
      g.fillStyle = '#5a3a22';
      g.fillRect(0, sy + 7, 16, 1);
    }
  });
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

function furniture(f: Furn, quilt: THREE.Texture, books: THREE.Texture, stone: THREE.Texture, flames: HouseView['flames'], flameFn: (c: string) => THREE.Mesh): THREE.Group {
  const g = new THREE.Group();
  const w = f.w;
  const d = f.h;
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
  switch (f.kind) {
    case 'letto': {
      // letto a baldacchino basso: testiera intagliata, materasso, trapunta a toppe, due cuscini
      g.add(box(w - 0.1, 0.3, d - 0.1, dark, 0, 0.2, 0));
      g.add(box(w - 0.2, 0.18, d - 0.3, mat('#e8dcc0'), 0, 0.44, 0.05));
      const q = new THREE.Mesh(new THREE.BoxGeometry(w - 0.16, 0.08, d * 0.62), new THREE.MeshStandardMaterial({ map: quilt, roughness: 0.95 }));
      q.position.set(0, 0.56, d * 0.17);
      q.castShadow = q.receiveShadow = true;
      g.add(q);
      g.add(box(w - 0.16, 0.12, 0.1, new THREE.MeshStandardMaterial({ map: quilt, roughness: 0.95 }), 0, 0.5, d / 2 - 0.08));
      for (const px of [-0.42, 0.42]) g.add(box(0.7, 0.14, 0.42, mat('#f4ecd8'), px, 0.6, -d / 2 + 0.42));
      g.add(box(w, 1.1, 0.14, wood, 0, 0.6, -d / 2 + 0.05));
      g.add(box(w + 0.1, 0.1, 0.2, light, 0, 1.18, -d / 2 + 0.05));
      for (const px of [-w / 2 + 0.06, w / 2 - 0.06]) {
        g.add(box(0.14, 1.4, 0.14, dark, px, 0.7, -d / 2 + 0.05));
        g.add(box(0.14, 0.7, 0.14, dark, px, 0.35, d / 2 - 0.06));
        g.add(cyl(0.1, 0.1, 0.1, mat(BRASS, { metalness: 0.6, roughness: 0.4 }), px, 1.45, -d / 2 + 0.05));
      }
      // cuore intagliato sulla testiera
      g.add(box(0.3, 0.24, 0.04, mat('#a83a3a'), 0, 0.78, -d / 2 + 0.14));
      g.add(box(0.12, 0.04, 0.1, light, 0, 0.32, d / 2 + 0.02));
      break;
    }
    case 'comodino': {
      g.add(box(0.7, 0.6, 0.6, wood, 0, 0.3, 0));
      g.add(box(0.76, 0.06, 0.66, light, 0, 0.63, 0));
      g.add(box(0.5, 0.16, 0.04, dark, 0, 0.4, 0.31));
      g.add(box(0.08, 0.05, 0.04, mat(BRASS), 0, 0.4, 0.34));
      // candela nel piattino e un libro
      g.add(cyl(0.12, 0.12, 0.03, mat(BRASS, { metalness: 0.5 }), -0.1, 0.67, 0));
      g.add(cyl(0.04, 0.04, 0.18, mat('#efe6cc'), -0.1, 0.77, 0));
      addFlame(-0.1, 0.92, 0, 0.55);
      g.add(box(0.22, 0.06, 0.3, mat('#5a2a6a'), 0.18, 0.69, 0.04));
      break;
    }
    case 'armadio': {
      g.add(box(w - 0.1, 2.0, 0.7, wood, 0, 1.0, -0.12));
      g.add(box(w, 0.12, 0.8, light, 0, 2.04, -0.12));
      g.add(box(0.04, 1.7, 0.04, dark, 0, 1.0, 0.24));
      for (const px of [-0.48, 0.48]) {
        g.add(box(0.8, 0.8, 0.04, dark, px, 1.3, 0.24));
        g.add(box(0.8, 0.5, 0.04, dark, px, 0.45, 0.24));
      }
      for (const px of [-0.08, 0.08]) g.add(box(0.05, 0.14, 0.05, mat(BRASS), px, 1.0, 0.28));
      // cappello e cesta sopra
      g.add(cyl(0.22, 0.28, 0.14, mat('#6a3a28'), -0.4, 2.18, -0.1));
      g.add(cyl(0.12, 0.14, 0.18, mat('#6a3a28'), -0.4, 2.3, -0.1));
      g.add(cyl(0.24, 0.2, 0.22, mat('#b89a5a'), 0.45, 2.2, -0.12));
      break;
    }
    case 'baule': {
      g.add(box(w - 0.2, 0.5, 0.7, wood, 0, 0.25, 0));
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, w - 0.2, 10, 1, false, 0, Math.PI), wood);
      lid.rotation.z = Math.PI / 2;
      lid.position.set(0, 0.5, 0);
      lid.castShadow = true;
      g.add(lid);
      for (const px of [-0.55, 0, 0.55]) g.add(box(0.08, 0.86, 0.74, mat(IRON, { metalness: 0.5 }), px, 0.42, 0));
      g.add(box(0.16, 0.18, 0.06, mat(BRASS, { metalness: 0.6 }), 0, 0.42, 0.37));
      break;
    }
    case 'camino': {
      // camino di pietra con la cappa che sale fino al soffitto, mensola e ceppi accesi
      const st = new THREE.MeshStandardMaterial({ map: stone, roughness: 0.95 });
      const W2 = w + 0.3;
      // due pilastri e l'architrave: in mezzo la bocca aperta, dove si vede il fuoco
      for (const sx of [-1, 1]) g.add(box(0.5, 1.3, 0.9, st, sx * (W2 / 2 - 0.25), 0.65, -0.1));
      g.add(box(W2, 0.36, 0.9, st, 0, 1.12, -0.1));
      g.add(box(W2 - 1, 0.95, 0.12, mat('#1a0e08', { roughness: 1 }), 0, 0.47, -0.5));
      for (const sx of [-1, 1]) g.add(box(0.06, 0.95, 0.8, mat('#24140c', { roughness: 1 }), sx * (W2 / 2 - 0.53), 0.47, -0.1));
      g.add(box(w - 0.2, 2.4, 0.7, st, 0, 2.5, -0.25));
      g.add(box(W2 + 0.2, 0.16, 1.05, mat('#5a3a24'), 0, 1.36, -0.05));
      const coals = glow('#ff5a1a');
      g.add(box(W2 - 1.1, 0.08, 0.5, coals, 0, 0.08, -0.15));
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
      g.add(box(w + 0.6, 0.06, 0.5, st, 0, 0.03, 0.6));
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
      const fab = mat('#6a2a2a');
      g.add(box(0.8, 0.36, 0.76, fab, 0, 0.3, 0));
      g.add(box(0.8, 0.8, 0.18, fab, 0, 0.62, -0.32));
      for (const px of [-0.38, 0.38]) g.add(box(0.14, 0.5, 0.76, fab, px, 0.42, 0));
      g.add(box(0.6, 0.1, 0.5, mat('#8a3a3a'), 0, 0.53, 0.04));
      for (const px of [-0.34, 0.34]) for (const pz of [-0.3, 0.3]) g.add(cyl(0.04, 0.03, 0.14, dark, px, 0.07, pz));
      // coperta piegata sul bracciolo
      g.add(box(0.2, 0.08, 0.5, mat('#d8b860'), 0.38, 0.7, 0.05));
      break;
    }
    case 'libreria': {
      const bk = new THREE.MeshStandardMaterial({ map: books, roughness: 0.9 });
      bk.map!.repeat.set(1, 2);
      g.add(box(0.5, 2.1, d - 0.1, wood, -0.12, 1.05, 0));
      const front = new THREE.Mesh(new THREE.PlaneGeometry(d - 0.3, 1.9), bk);
      front.rotation.y = Math.PI / 2;
      front.position.set(0.14, 1.05, 0);
      g.add(front);
      for (const y of [0.05, 2.1]) g.add(box(0.56, 0.08, d, light, -0.1, y, 0));
      // un teschio e una candela sullo scaffale in alto
      g.add(cyl(0.1, 0.12, 0.2, mat('#d9ccb0'), 0.0, 2.24, -0.6));
      g.add(cyl(0.04, 0.04, 0.2, mat('#efe6cc'), 0.0, 2.24, 0.6));
      addFlame(0.0, 2.42, 0.6, 0.5);
      break;
    }
    case 'bancone': {
      // bancone da cucina: ante, piano di lavoro, tagliere, pane, coltello, verdure, mestoli appesi
      g.add(box(w - 0.05, 0.86, 0.8, wood, 0, 0.43, -0.05));
      g.add(box(w + 0.05, 0.08, 0.9, light, 0, 0.9, -0.05));
      for (let i = 0; i < w; i++) {
        const x = -w / 2 + 0.5 + i;
        g.add(box(0.8, 0.6, 0.04, dark, x, 0.42, 0.36));
        g.add(box(0.05, 0.1, 0.04, mat(BRASS), x + 0.28, 0.5, 0.39));
      }
      g.add(box(0.7, 0.05, 0.45, mat('#b88a5a'), -1.2, 0.97, 0.05));
      g.add(box(0.36, 0.16, 0.2, mat('#c89a5a'), -1.25, 1.06, 0.05));
      g.add(box(0.34, 0.02, 0.06, mat('#c8ccd4', { metalness: 0.7 }), -0.95, 1.0, 0.2));
      for (const [x, c] of [[0.2, '#d84a2a'], [0.35, '#e88a2a'], [0.5, '#6a9a2a']] as const) g.add(cyl(0.07, 0.07, 0.12, mat(c), x, 1.0, 0.1, 6));
      // barattoli
      for (const [x, c] of [[1.3, '#6a8aa8'], [1.55, '#a86a4a'], [1.8, '#8aa86a']] as const) g.add(cyl(0.09, 0.09, 0.26, mat(c, { roughness: 0.4 }), x, 1.07, -0.2));
      // mensola con piatti sopra il bancone
      g.add(box(w - 0.4, 0.06, 0.3, light, 0, 1.7, -0.32));
      for (let i = 0; i < 6; i++) g.add(cyl(0.15, 0.15, 0.03, mat('#e8e0d0'), -1.6 + i * 0.62, 1.88, -0.38, 10).rotateX(Math.PI / 2 - 0.25));
      // pentole appese
      for (const [x, s] of [[-0.6, 0.18], [0.2, 0.14], [0.9, 0.2]] as const) {
        g.add(box(0.02, 0.3, 0.02, mat(IRON), x, 1.45, -0.3));
        g.add(cyl(s, s * 0.9, s * 0.9, mat('#8a5a3a', { metalness: 0.6, roughness: 0.4 }), x, 1.22, -0.28, 10));
      }
      break;
    }
    case 'stufa': {
      // stufa di ghisa con lo sportello acceso e una pentola che bolle
      const iron = mat(IRON, { metalness: 0.4, roughness: 0.6 });
      g.add(box(w - 0.2, 0.9, 0.8, iron, 0, 0.45, -0.05));
      g.add(box(w - 0.1, 0.08, 0.9, mat('#1e1c20', { metalness: 0.5 }), 0, 0.93, -0.05));
      g.add(box(0.7, 0.4, 0.04, glow('#ff7a2a'), -0.3, 0.4, 0.36));
      for (let i = 0; i < 4; i++) g.add(box(0.7, 0.03, 0.05, iron, -0.3, 0.26 + i * 0.1, 0.38));
      g.add(cyl(0.14, 0.14, 2.2, iron, 0.55, 2.0, -0.3));
      // pentolone con il coperchio sollevato dal vapore
      g.add(cyl(0.32, 0.28, 0.4, mat('#4a4a52', { metalness: 0.6, roughness: 0.35 }), -0.2, 1.17, 0, 12));
      g.add(cyl(0.29, 0.29, 0.03, glow('#d8a85a'), -0.2, 1.36, 0, 12));
      g.add(cyl(0.33, 0.33, 0.04, mat('#5a5a62', { metalness: 0.6 }), -0.2, 1.45, 0.05, 12).rotateX(0.25));
      g.add(box(0.05, 0.5, 0.05, mat('#8a6a4a'), -0.05, 1.5, 0.1).rotateZ(-0.5) as THREE.Mesh);
      g.userData.steam = new THREE.Vector3(-0.2, 1.5, 0);
      break;
    }
    case 'credenza': {
      g.add(box(0.6, 1.9, d - 0.1, wood, -0.1, 0.95, 0));
      g.add(box(0.7, 0.08, d, light, -0.1, 1.94, 0));
      for (const y of [0.9, 1.4]) g.add(box(0.56, 0.05, d - 0.2, light, -0.08, y, 0));
      g.add(box(0.04, 0.7, d - 0.2, dark, 0.2, 0.42, 0));
      // barattoli, bottiglie e un prosciutto appeso
      const cols = ['#6a8aa8', '#a86a4a', '#8aa86a', '#c8a060', '#8a3a3a'];
      for (let i = 0; i < 5; i++) g.add(cyl(0.08, 0.08, 0.24, mat(cols[i], { roughness: 0.4 }), 0, 1.05, -1.0 + i * 0.5));
      for (let i = 0; i < 4; i++) {
        g.add(cyl(0.06, 0.07, 0.3, mat('#2a5a3a', { roughness: 0.2, metalness: 0.2 }), 0, 1.6, -0.8 + i * 0.5));
        g.add(cyl(0.02, 0.03, 0.1, mat('#5a3a22'), 0, 1.8, -0.8 + i * 0.5));
      }
      break;
    }
    case 'tavolo': {
      // tavolo da pranzo con tovaglia, candela, pane e brocca
      g.add(box(w - 0.2, 0.1, d - 0.2, light, 0, 0.78, 0));
      for (const px of [-w / 2 + 0.25, w / 2 - 0.25]) for (const pz of [-d / 2 + 0.25, d / 2 - 0.25]) g.add(box(0.12, 0.76, 0.12, dark, px, 0.38, pz));
      g.add(box(w * 0.55, 0.02, d - 0.1, mat('#e8dcc0'), 0, 0.84, 0));
      g.add(box(w * 0.55, 0.02, 0.06, mat('#a83a3a'), 0, 0.85, -d / 2 + 0.2));
      g.add(box(w * 0.55, 0.02, 0.06, mat('#a83a3a'), 0, 0.85, d / 2 - 0.2));
      g.add(cyl(0.08, 0.1, 0.04, mat(BRASS, { metalness: 0.6 }), 0, 0.87, 0));
      g.add(cyl(0.05, 0.05, 0.3, mat('#efe6cc'), 0, 1.03, 0));
      addFlame(0, 1.25, 0, 0.65);
      g.add(cyl(0.2, 0.22, 0.12, mat('#c89a5a'), -0.8, 0.91, 0.2, 10));
      g.add(cyl(0.1, 0.13, 0.3, mat('#a86a4a'), 0.8, 1.0, -0.1, 8));
      for (const [x, z] of [[-0.6, -0.5], [0.6, 0.5], [0.5, -0.55]] as const) g.add(cyl(0.18, 0.16, 0.03, mat('#e8e0d0'), x, 0.87, z, 10));
      g.add(cyl(0.08, 0.06, 0.14, mat('#8a8a92', { metalness: 0.6 }), -0.3, 0.92, 0.5, 8));
      break;
    }
    case 'botti': {
      for (const [x, z, s] of [[-0.45, -0.4, 1], [0.45, -0.4, 1], [0, 0.45, 0.9]] as const) {
        g.add(cyl(0.38 * s, 0.34 * s, 0.9 * s, wood, x, 0.45 * s, z, 10));
        for (const y of [0.15, 0.75]) g.add(cyl(0.385 * s, 0.385 * s, 0.05, mat(IRON, { metalness: 0.5 }), x, y * s, z, 10));
      }
      g.add(box(0.5, 0.4, 0.5, light, 0.45, 1.1, -0.4));
      g.add(cyl(0.2, 0.15, 0.3, mat('#d8b860'), -0.45, 1.05, -0.4, 8));
      break;
    }
    case 'pianta': {
      g.add(cyl(0.22, 0.16, 0.36, mat('#a85a3a'), 0, 0.18, 0, 8));
      g.add(cyl(0.24, 0.24, 0.05, mat('#8a4a2a'), 0, 0.37, 0, 8));
      const leaf = mat('#4a8a3a');
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const l = box(0.12, 0.5, 0.04, i % 2 ? leaf : mat('#6aaa4a'), Math.cos(a) * 0.12, 0.62, Math.sin(a) * 0.12);
        l.rotation.set(Math.sin(a) * 0.5, -a, Math.cos(a) * 0.5);
        g.add(l);
      }
      break;
    }
  }
  g.position.set(f.x + w / 2, 0, f.y + d / 2);
  if (f.face) g.rotation.y = f.face;
  return g;
}

function decoration(dc: Deco, flames: HouseView['flames'], flameFn: (c: string) => THREE.Mesh, shafts: THREE.Mesh[]): THREE.Object3D {
  const g = new THREE.Group();
  switch (dc.kind) {
    case 'tappeto': {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(dc.w!, dc.h!), new THREE.MeshStandardMaterial({ map: rugTex(dc.color ?? '#7a2e3a'), roughness: 1 }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(dc.x + dc.w! / 2, 0.015, dc.y + dc.h! / 2);
      m.receiveShadow = true;
      return m;
    }
    case 'sedia': {
      const wood = mat(WOOD);
      g.add(box(0.5, 0.06, 0.5, wood, 0, 0.48, 0));
      for (const px of [-0.2, 0.2]) for (const pz of [-0.2, 0.2]) g.add(box(0.06, 0.48, 0.06, mat(WOOD_D), px, 0.24, pz));
      g.add(box(0.5, 0.6, 0.06, wood, 0, 0.8, -0.22));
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
        if (i % 2) for (let k = 0; k < 3; k++) g.add(cyl(0.06, 0.05, 0.08, mat('#ece4d0'), x, 2.05 - k * 0.1, 0.1, 6));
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
      g.add(box(0.3, 0.2, 0.022, mat('#6a6a7a'), 0.12, 1.8, 0.045));
      const face = dc.face ?? 0;
      g.position.set(dc.x + (face > 0 ? 0.62 : 0), 0, dc.y + (face === 0 ? 0.62 : 0.5));
      g.rotation.y = face;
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

  // pavimento di assi, con un bordo di pietra sotto i muri
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W - 2, H - 2), new THREE.MeshStandardMaterial({ map: planksTex(W - 2, H - 2), roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(W / 2, 0, H / 2);
  floor.receiveShadow = true;
  group.add(floor);
  // sotto la casa: buio, così fuori dai muri non si vede nulla
  const under = new THREE.Mesh(new THREE.PlaneGeometry(W + 40, H + 40), new THREE.MeshBasicMaterial({ color: '#0a0705' }));
  under.rotation.x = -Math.PI / 2;
  under.position.set(W / 2, -0.02, H / 2);
  group.add(under);

  // muri: alti dietro e ai lati, bassi davanti (vista in sezione), con travi a graticcio
  const plaster = new THREE.MeshStandardMaterial({ map: plasterTex(), roughness: 0.95 });
  const beam = mat(WOOD_D);
  const front = mat('#5a3a24');
  const wallH = (x: number, y: number) => {
    if (y === H - 1) return 0.45;
    if (x > 0 && x < W - 1 && y > 0) return 1.25; // tramezzi
    return 3.0;
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (!d.walls[y * W + x]) continue;
      const h = wallH(x, y);
      const m = box(1, h, 1, h < 0.5 ? front : plaster, x + 0.5, h / 2, y + 0.5);
      group.add(m);
      // cimasa di legno in cima a ogni muro
      group.add(box(1.02, 0.1, 1.02, beam, x + 0.5, h + 0.05, y + 0.5));
      // zoccolo scuro alla base dei muri alti
      if (h > 1) {
        // travi verticali ogni tre caselle, sulla faccia che guarda dentro
        if ((x + y) % 3 === 0) group.add(box(0.16, h, 1.04, beam, x + 0.5, h / 2, y + 0.5));
        group.add(box(1.03, 0.14, 1.03, beam, x + 0.5, h * 0.55, y + 0.5));
      }
    }
  }
  // stipiti e architrave della porta d'ingresso, con lo zerbino
  const door = d.door;
  for (const x of [door.x - 0.08, door.x + 2.08]) group.add(box(0.16, 0.9, 1.0, beam, x, 0.45, door.y + 0.5));
  const mat0 = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.7), new THREE.MeshStandardMaterial({ map: rugTex('#8a5a2a'), roughness: 1 }));
  mat0.rotation.x = -Math.PI / 2;
  mat0.position.set(door.x + 1, 0.016, door.y - 0.2);
  group.add(mat0);

  const quilt = quiltTex();
  const books = booksTex();
  const stone = stoneTex();
  let coals: THREE.MeshBasicMaterial = glow('#ff5a1a');
  let fireAt = new THREE.Vector3();
  let steam = new THREE.Vector3();
  for (const f of d.furniture) {
    const g = furniture(f, quilt, books, stone, flames, flameFn);
    group.add(g);
    if (g.userData.coals) {
      coals = g.userData.coals as THREE.MeshBasicMaterial;
      fireAt = new THREE.Vector3(f.x + f.w / 2, 0.6, f.y + f.h / 2 + 0.3);
    }
    if (g.userData.steam) steam = (g.userData.steam as THREE.Vector3).clone().add(g.position);
  }
  for (const dc of d.decor) group.add(decoration(dc, flames, flameFn, shafts));

  // ragnatela nell'angolo, per l'atmosfera
  const web = new THREE.Mesh(new THREE.CircleGeometry(0.6, 6, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#e8e8f0', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
  web.position.set(W - 1, 2.8, 1);
  web.rotation.set(0, 0, Math.PI);
  group.add(web);

  const fire = new THREE.PointLight('#ff8a3a', 22, 14, 1.4);
  fire.position.copy(fireAt).add(new THREE.Vector3(0, 0.6, 0.6));
  fire.castShadow = false;
  group.add(fire);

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

  return { group, flames, fire, fireAt, embers: fireAt.clone().add(new THREE.Vector3(0, -0.2, 0.1)), steam, motes, shafts, coals };
}
