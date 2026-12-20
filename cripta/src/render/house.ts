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

/** Lastre di pietra del pavimento di chiese e torri: grandi, irregolari, con muschio nelle fughe. */
/** Pavimento di roccia viva: chiazze irregolari, ghiaia, crepe e qualche ciuffo di muschio. */
function caveFloorTex(base: string) {
  return canvasTex(64, 64, (g) => {
    const r = rnd(29);
    const c = new THREE.Color(base);
    g.fillStyle = '#' + c.getHexString();
    g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 46; i++) {
      const k = 0.78 + r() * 0.36;
      g.fillStyle = '#' + c.clone().multiplyScalar(k).getHexString();
      const x = Math.floor(r() * 64);
      const y = Math.floor(r() * 64);
      const w = 3 + Math.floor(r() * 9);
      const h = 2 + Math.floor(r() * 6);
      // si ripete senza giunture: la parte che esce a destra o in basso rientra dall'altro lato
      for (const ox of [0, -64]) for (const oy of [0, -64]) g.fillRect(x + ox, y + oy, w, h);
    }
    for (let i = 0; i < 70; i++) {
      g.fillStyle = r() < 0.5 ? '#00000030' : '#ffffff18';
      g.fillRect(Math.floor(r() * 64), Math.floor(r() * 64), 1, 1);
    }
    g.fillStyle = '#00000040';
    for (let i = 0; i < 5; i++) {
      let x = Math.floor(r() * 64);
      let y = Math.floor(r() * 64);
      for (let k = 0; k < 7; k++) {
        g.fillRect(x & 63, y & 63, 1, 1);
        x += r() < 0.5 ? 1 : 0;
        y += 1;
      }
    }
    g.fillStyle = '#4a6a3a66';
    for (let i = 0; i < 4; i++) g.fillRect(Math.floor(r() * 60), Math.floor(r() * 60), 2 + Math.floor(r() * 3), 1);
  });
}

function flagsTex(base: string) {
  return canvasTex(64, 64, (g) => {
    const r = rnd(17);
    const c = new THREE.Color(base);
    g.fillStyle = '#1c1a1e';
    g.fillRect(0, 0, 64, 64);
    for (let row = 0; row < 4; row++) {
      let x = row % 2 ? -8 : 0;
      while (x < 64) {
        const w = 12 + Math.floor(r() * 10);
        const k = 0.82 + r() * 0.3;
        g.fillStyle = '#' + c.clone().multiplyScalar(k).getHexString();
        g.fillRect(x + 1, row * 16 + 1, w - 1, 15);
        g.fillStyle = '#ffffff1c';
        g.fillRect(x + 1, row * 16 + 1, w - 1, 1);
        g.fillRect(x + 1, row * 16 + 1, 1, 15);
        g.fillStyle = '#00000038';
        g.fillRect(x + 1, row * 16 + 15, w - 1, 1);
        // crepe e macchie
        for (let i = 0; i < 3; i++) {
          g.fillStyle = r() < 0.5 ? '#00000026' : '#ffffff10';
          g.fillRect(x + 2 + Math.floor(r() * (w - 4)), row * 16 + 3 + Math.floor(r() * 10), 1 + Math.floor(r() * 3), 1);
        }
        if (r() < 0.25) {
          g.fillStyle = '#4a6a3a88';
          g.fillRect(x + 1, row * 16 + 14, Math.floor(r() * 6) + 2, 2);
        }
        x += w;
      }
    }
  });
}

/** Muro di conci di pietra, per chiese e torri. */
function blocksTex(base: string) {
  return canvasTex(32, 32, (g) => {
    const r = rnd(23);
    const c = new THREE.Color(base);
    g.fillStyle = '#' + c.clone().multiplyScalar(0.45).getHexString();
    g.fillRect(0, 0, 32, 32);
    for (let row = 0; row < 4; row++) {
      let x = row % 2 ? -6 : 0;
      while (x < 32) {
        const w = 9 + Math.floor(r() * 6);
        g.fillStyle = '#' + c.clone().multiplyScalar(0.8 + r() * 0.35).getHexString();
        g.fillRect(x + 1, row * 8 + 1, w - 1, 7);
        g.fillStyle = '#ffffff24';
        g.fillRect(x + 1, row * 8 + 1, w - 1, 1);
        g.fillStyle = '#00000040';
        g.fillRect(x + 1, row * 8 + 7, w - 1, 1);
        if (r() < 0.15) {
          g.fillStyle = '#4a6a3a99';
          g.fillRect(x + 2, row * 8 + 6, 3, 2);
        }
        x += w;
      }
    }
  });
}

/** Intonaco scrostato delle case abbandonate: chiazze, mattoni a vista e muffa. */
function ruinTex() {
  return canvasTex(32, 32, (g) => {
    const r = rnd(29);
    g.fillStyle = '#a8987a';
    g.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 110; i++) {
      g.fillStyle = r() < 0.5 ? '#968668' : '#b4a486';
      g.fillRect(Math.floor(r() * 32), Math.floor(r() * 32), 1 + Math.floor(r() * 2), 1);
    }
    // intonaco caduto: mattoni rossi sotto
    for (let k = 0; k < 3; k++) {
      const x0 = Math.floor(r() * 24);
      const y0 = Math.floor(r() * 22);
      for (let y = 0; y < 3; y++)
        for (let x = 0; x < 2; x++) {
          g.fillStyle = (x + y) % 2 ? '#7a3a2a' : '#8a4a32';
          g.fillRect(x0 + x * 4 + (y % 2) * 2, y0 + y * 3, 3, 2);
        }
    }
    g.fillStyle = '#3a4a2a66';
    g.fillRect(0, 26, 32, 6);
    g.fillStyle = '#5a4a3a';
    g.fillRect(0, 30, 32, 2);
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
      g.add(box(0.12, 0.04, 0.06, light, 0, 0.32, d / 2 - 0.03));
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
      const forz = f.tag === 'forziere';
      // il forziere senza fondo: cerchiature d'oro, rune azzurre che pulsano e una gemma sulla serratura
      const band = forz ? mat(BRASS, { metalness: 0.75, roughness: 0.35 }) : mat(IRON, { metalness: 0.5 });
      for (const px of [-0.55, 0, 0.55]) g.add(box(0.08, 0.86, 0.74, band, px, 0.42, 0));
      g.add(box(0.16, 0.18, 0.06, mat(BRASS, { metalness: 0.6 }), 0, 0.42, 0.37));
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
      addFlame(0.0, 2.39, 0.6, 0.5);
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
        // il gancio sale fino alla mensola: la pentola non resta sospesa nel vuoto
        g.add(box(0.02, 0.38, 0.02, mat(IRON), x, 1.48, -0.3));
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
      g.add(cyl(0.2, 0.22, 0.12, mat('#c89a5a'), -0.8, 0.89, 0.2, 10));
      g.add(cyl(0.1, 0.13, 0.3, mat('#a86a4a'), 0.8, 0.98, -0.1, 8));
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
      // candelabro di ferro alto come un uomo, con tre bracci e ceri colanti
      const iron = mat(IRON, { metalness: 0.6, roughness: 0.4 });
      g.add(cyl(0.28, 0.34, 0.08, iron, 0, 0.04, 0, 6));
      g.add(cyl(0.04, 0.05, 1.7, iron, 0, 0.9, 0, 6));
      for (const a of [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]) {
        const x = Math.cos(a) * 0.3;
        const z = Math.sin(a) * 0.3;
        const arm = box(0.32, 0.03, 0.03, iron, x / 2, 1.62, z / 2);
        arm.rotation.y = -a;
        g.add(arm);
        g.add(cyl(0.06, 0.04, 0.05, iron, x, 1.66, z, 6));
        g.add(cyl(0.04, 0.04, 0.22, mat('#efe6cc'), x, 1.8, z));
        addFlame(x, 1.98, z, 0.55);
      }
      g.add(cyl(0.04, 0.04, 0.3, mat('#efe6cc'), 0, 1.86, 0));
      addFlame(0, 2.06, 0, 0.65);
      break;
    }
    case 'colonna': {
      // colonna di pietra con base, fusto scanalato e capitello, che sale fin sopra la vista
      const st = new THREE.MeshStandardMaterial({ map: stone, color: '#b8b4c0', roughness: 0.9 });
      g.add(box(0.9, 0.3, 0.9, st, 0, 0.15, 0));
      g.add(cyl(0.34, 0.38, 3.4, st, 0, 2.0, 0, 12));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.add(box(0.05, 3.3, 0.05, mat('#7a7680'), Math.cos(a) * 0.36, 2.0, Math.sin(a) * 0.36));
      }
      g.add(box(0.95, 0.3, 0.95, st, 0, 3.8, 0));
      g.add(cyl(0.5, 0.36, 0.25, st, 0, 3.55, 0, 8));
      // edera che si arrampica
      for (let i = 0; i < 5; i++) g.add(box(0.14, 0.14, 0.05, mat(i % 2 ? '#3a6a2a' : '#4a7a32'), Math.sin(i * 1.3) * 0.36, 0.5 + i * 0.5, Math.cos(i * 1.3) * 0.36 + 0.04));
      break;
    }
    case 'casse': {
      // casse di legno inchiodate, impilate un po' storte
      const crate = (cx: number, cy: number, cz: number, s: number, rot: number) => {
        const c = new THREE.Group();
        c.add(box(s, s, s, wood, 0, 0, 0));
        for (const yy of [-s / 2 + 0.05, s / 2 - 0.05]) c.add(box(s + 0.02, 0.07, s + 0.02, dark, 0, yy, 0));
        const diag = box(s * 1.3, 0.07, 0.03, light, 0, 0, s / 2 + 0.01);
        diag.rotation.z = 0.78;
        c.add(diag);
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
      g.add(cyl(0.3, 0.34, 4.2, st, 0, 2.1, 0, 10));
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
      // letto sfondato: una gamba spezzata, materasso strappato, paglia per terra
      const frame = new THREE.Group();
      frame.add(box(w - 0.1, 0.25, d - 0.1, dark, 0, 0.2, 0));
      frame.add(box(w - 0.3, 0.12, d - 0.5, mat('#a89878'), 0, 0.38, 0.1));
      frame.add(box(w, 0.9, 0.12, wood, 0, 0.5, -d / 2 + 0.05));
      frame.rotation.z = 0.12;
      frame.position.y = -0.04;
      g.add(frame);
      for (let i = 0; i < 9; i++) g.add(box(0.3, 0.02, 0.04, mat('#c8a860'), Math.sin(i * 2.1) * 0.9, 0.02, d / 2 + 0.2 + Math.cos(i * 1.7) * 0.3).rotateY(i) as THREE.Mesh);
      break;
    }
    case 'tavolo-rotto': {
      // tavolo ribaltato su un fianco, con le stoviglie rotte attorno
      const top = box(w - 0.2, 0.1, d - 0.2, light, 0, 0.5, 0);
      top.rotation.x = 1.1;
      g.add(top);
      g.add(box(0.12, 0.7, 0.12, dark, -w / 2 + 0.3, 0.35, 0.4));
      g.add(box(0.12, 0.7, 0.12, dark, w / 2 - 0.3, 0.06, 0.6).rotateZ(Math.PI / 2) as THREE.Mesh);
      for (let i = 0; i < 6; i++) g.add(box(0.12, 0.02, 0.1, mat('#e8e0d0'), Math.sin(i * 2.3) * 1.2, 0.02, 0.8 + Math.cos(i * 1.9) * 0.4).rotateY(i) as THREE.Mesh);
      break;
    }
    case 'macerie': {
      // mucchio di pietre e travi crollate dal soffitto
      const st = new THREE.MeshStandardMaterial({ map: stone, color: '#a89888', roughness: 1, flatShading: true });
      for (let i = 0; i < 6; i++) {
        const r = 0.14 + ((i * 37) % 10) / 50;
        const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), st);
        m.position.set(Math.sin(i * 2.4) * 0.3, r * 0.8 + (i > 3 ? 0.2 : 0), Math.cos(i * 1.7) * 0.3);
        m.rotation.set(i, i * 2, 0);
        m.castShadow = m.receiveShadow = true;
        g.add(m);
      }
      const beam = box(1.4, 0.16, 0.16, dark, 0, 0.35, 0);
      beam.rotation.set(0.3, 0.6, 0.4);
      g.add(beam);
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
      g.add(cyl(0.5, 0.3, 0.3, iron, 0, 0.85, 0, 10));
      const coals = glow('#ff5a1a');
      g.add(cyl(0.44, 0.44, 0.04, coals, 0, 0.99, 0, 10));
      for (const [x, z, s] of [[0, 0, 1.8], [-0.2, 0.1, 1.2], [0.2, -0.1, 1.3]] as const) addFlame(x, 1.2, z, s);
      g.userData.coals = coals;
      break;
    }
    case 'organo': {
      // organo a canne: le canne d'ottone a scalare, la tastiera, uno sgabello
      const brass = mat(BRASS, { metalness: 0.7, roughness: 0.35 });
      g.add(box(w - 0.1, 1.1, d - 0.6, wood, 0, 0.55, -0.2));
      for (let i = 0; i < 9; i++) {
        const x = -w / 2 + 0.3 + i * ((w - 0.6) / 8);
        const hgt = 1.4 + Math.sin((i / 8) * Math.PI) * 1.4;
        g.add(cyl(0.09, 0.09, hgt, brass, x, 1.1 + hgt / 2, -0.4, 8));
      }
      g.add(box(w - 0.4, 0.06, 0.3, mat('#efe6cc'), 0, 0.9, 0.2));
      g.add(box(w - 0.4, 0.03, 0.12, mat('#1a1a1a'), 0, 0.95, 0.18));
      g.add(box(0.7, 0.06, 0.36, dark, 0, 0.5, 0.6));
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
      const shield = cyl(0.42, 0.42, 0.08, wood, 0, 1.6, -0.3, 10);
      shield.rotation.x = Math.PI / 2;
      g.add(shield);
      g.add(cyl(0.44, 0.44, 0.04, brass, 0, 1.6, -0.34, 10).rotateX(Math.PI / 2));
      const head = mat(col, { roughness: 0.7 });
      const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), head);
      skull.position.set(0, 1.62, -0.1);
      skull.scale.set(1, 0.9, 1.1);
      skull.castShadow = true;
      g.add(skull);
      g.add(box(0.26, 0.12, 0.22, head, 0, 1.48, 0.1));
      for (const sx of [-1, 1]) {
        const horn = cyl(0.0, 0.07, 0.4, mat('#e8dcc0'), sx * 0.24, 1.86, -0.1, 5);
        horn.rotation.z = -sx * 0.6;
        g.add(horn);
        const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.045), glow('#ffd23f'));
        eye.position.set(sx * 0.09, 1.66, 0.13);
        g.add(eye);
      }
      // corona d'oro sopra la testa
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        g.add(cyl(0, 0.04, 0.12, brass, Math.cos(a) * 0.14, 1.9, -0.1 + Math.sin(a) * 0.14, 4));
      }
      break;
    }
    case 'manichino': {
      // manichino con armatura: base a treppiede, corazza a piastre, spallacci, elmo con pennacchio
      const steel = mat('#b8bec8', { metalness: 0.75, roughness: 0.32 });
      const steelD = mat('#7a828e', { metalness: 0.7, roughness: 0.4 });
      g.add(cyl(0.3, 0.36, 0.08, dark, 0, 0.04, 0, 8));
      g.add(cyl(0.04, 0.05, 0.9, wood, 0, 0.5, 0, 6));
      // gambali e cosciali
      for (const sx of [-0.12, 0.12]) g.add(box(0.14, 0.42, 0.16, steelD, sx, 0.62, 0));
      g.add(box(0.5, 0.2, 0.3, steelD, 0, 0.9, 0));
      // corazza a piastre sovrapposte
      g.add(box(0.56, 0.62, 0.34, steel, 0, 1.28, 0));
      for (let i = 0; i < 3; i++) g.add(box(0.6, 0.06, 0.36, steelD, 0, 1.04 + i * 0.12, 0.01));
      g.add(box(0.1, 0.5, 0.02, mat(BRASS, { metalness: 0.8, roughness: 0.3 }), 0, 1.3, 0.18));
      // spallacci arrotondati
      for (const sx of [-0.36, 0.36]) {
        const sp = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), steel);
        sp.position.set(sx, 1.54, 0);
        sp.castShadow = true;
        g.add(sp);
        g.add(box(0.14, 0.36, 0.16, steelD, sx * 1.05, 1.32, 0));
      }
      // elmo con visiera e pennacchio rosso
      g.add(cyl(0.16, 0.18, 0.32, steel, 0, 1.78, 0, 10));
      g.add(box(0.26, 0.04, 0.02, mat('#1a1a1a'), 0, 1.8, 0.17));
      const plume = cyl(0.02, 0.07, 0.36, mat('#c41e3a'), 0, 2.05, -0.06, 6);
      plume.rotation.x = -0.5;
      g.add(plume);
      // spada appoggiata
      const sw = new THREE.Group();
      sw.add(box(0.06, 0.9, 0.02, steel, 0, 0.6, 0));
      sw.add(box(0.26, 0.04, 0.06, mat(BRASS), 0, 0.15, 0));
      sw.add(cyl(0.025, 0.025, 0.2, mat(WOOD_D), 0, 0.03, 0, 5));
      sw.position.set(0.5, 0.05, 0.1);
      sw.rotation.z = 0.12;
      g.add(sw);
      break;
    }
    case 'acquario': {
      // acquario su un mobiletto: vetro, acqua azzurra che brilla, alghe, sassi e pesci colorati
      const L = Math.max(w, 1) - 0.2;
      g.add(box(L, 0.7, 0.6, wood, 0, 0.35, 0));
      g.add(box(L + 0.06, 0.06, 0.66, light, 0, 0.72, 0));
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
      // statua di marmo dell'eroe: piedistallo a gradoni, figura con mantello e spada alzata
      const marble = mat('#e8e4dc', { roughness: 0.45 });
      const marbleD = mat('#c8c0b4', { roughness: 0.5 });
      g.add(box(0.9, 0.2, 0.8, marbleD, 0, 0.1, 0));
      g.add(box(0.7, 0.5, 0.6, marble, 0, 0.45, 0));
      g.add(box(0.4, 0.08, 0.02, mat(BRASS, { metalness: 0.8, roughness: 0.3 }), 0, 0.5, 0.31));
      // gambe, busto, mantello, testa
      for (const sx of [-0.09, 0.09]) g.add(box(0.12, 0.5, 0.14, marble, sx, 0.95, 0));
      g.add(box(0.36, 0.5, 0.22, marble, 0, 1.45, 0));
      const cape = box(0.4, 0.8, 0.06, marbleD, 0, 1.3, -0.14);
      cape.rotation.x = 0.15;
      g.add(cape);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), marble);
      head.position.set(0, 1.85, 0);
      head.castShadow = true;
      g.add(head);
      // braccio alzato con la spada verso il cielo
      const arm = box(0.1, 0.42, 0.1, marble, 0.24, 1.82, 0);
      arm.rotation.z = -0.3;
      g.add(arm);
      g.add(box(0.06, 0.8, 0.03, marble, 0.34, 2.4, 0));
      g.add(box(0.22, 0.04, 0.06, marbleD, 0.32, 2.02, 0));
      // l'altro braccio regge lo scudo
      g.add(cyl(0.16, 0.16, 0.05, marbleD, -0.26, 1.42, 0.06, 10).rotateZ(Math.PI / 2));
      break;
    }
    case 'sarcofago': {
      // sarcofago di pietra con il coperchio scolpito, socchiuso: dentro solo buio
      const st = new THREE.MeshStandardMaterial({ map: stone, color: '#b0aab8', roughness: 0.9 });
      g.add(box(w - 0.2, 0.8, d - 0.3, st, 0, 0.4, 0));
      const lid = new THREE.Group();
      lid.add(box(w - 0.1, 0.16, d - 0.2, st, 0, 0, 0));
      lid.add(box(w * 0.5, 0.12, 0.5, mat('#9a94a2'), 0, 0.12, -0.1));
      lid.add(cyl(0.16, 0.16, 0.14, mat('#9a94a2'), w * 0.3, 0.12, -0.1, 8));
      lid.position.set(0.25, 0.88, 0.1);
      lid.rotation.y = 0.15;
      g.add(lid);
      g.add(box(w - 0.4, 0.02, 0.2, mat('#050404'), -0.2, 0.81, -d / 2 + 0.35));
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
      g.add(box(0.3, 0.2, 0.022, mat('#6a6a7a'), 0.12, 1.8, 0.045));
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
      const top = new THREE.Mesh(new THREE.CircleGeometry(0.44, 3), glow(c, 0.9));
      top.position.set(0, 2.96, 0.08);
      top.rotation.z = Math.PI / 2;
      g.add(top);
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
      const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 1), bone);
      skull.position.set(0, 0.12, 0);
      skull.scale.set(1, 0.9, 1.1);
      g.add(skull);
      for (const sx of [-0.05, 0.05]) g.add(box(0.04, 0.04, 0.02, mat('#1a1410'), sx, 0.14, 0.14));
      for (let i = 0; i < 4; i++) g.add(cyl(0.025, 0.025, 0.36, bone, Math.sin(i * 2) * 0.3, 0.03, Math.cos(i * 1.4) * 0.25, 5).rotateZ(Math.PI / 2).rotateX(i) as THREE.Mesh);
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

/**
 * Pareti della grotta: massi irregolari (istanziati) solo dove toccano il pavimento, alti dietro e
 * bassi verso la camera; stalattiti, grappoli di cristalli che brillano, funghi, pozze e torce
 * dei minatori. Tutto da un seme fisso: la grotta è sempre uguale.
 */
function caveWalls(d: HouseData, group: THREE.Group, flames: HouseView['flames'], flameFn: (c: string) => THREE.Mesh) {
  const W = d.w;
  const H = d.h;
  const r = rnd(977 + (d.bld ?? 0) * 13);
  const isWall = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H || d.walls[y * W + x] === 1;
  const floorNear = (x: number, y: number) => {
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) if (!isWall(x + ox, y + oy)) return true;
    return false;
  };
  const tint = d.name?.includes('Cristalli') ? '#a49cb4' : d.name?.includes('Verme') ? '#c4a882' : '#a0a492';
  const crystalC = d.name?.includes('Cristalli') ? ['#7fd6ff', '#c77dff'] : d.name?.includes('Verme') ? ['#ffb04a', '#ffd23f'] : ['#7dffb0', '#7fd6ff'];
  const spots: { x: number; y: number; h: number; front: boolean }[] = [];
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (!isWall(x, y) || !floorNear(x, y)) continue;
      // la camera guarda da sud: una roccia con pavimento appena a nord (fino a 3 caselle) sta
      // tra la camera e l'eroe, quindi resta un sasso basso; alte solo le pareti in fondo e ai lati
      let front = false;
      for (let oy = 1; oy <= 3 && !front; oy++) for (let ox = -1; ox <= 1; ox++) if (!isWall(x + ox, y - oy)) front = true;
      const side = !front && (!isWall(x - 1, y) || !isWall(x + 1, y));
      spots.push({ x, y, h: front ? 0.25 + r() * 0.3 : side ? 1.2 + r() * 0.8 : 1.9 + r() * 1.4, front });
    }
  const rockM = new THREE.MeshStandardMaterial({ color: '#ffffff', map: stoneTex(), roughness: 0.95, flatShading: true });
  const lump = new THREE.DodecahedronGeometry(0.62, 0);
  const inst = new THREE.InstancedMesh(lump, rockM, spots.length * 2);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();
  let n = 0;
  for (const sp of spots) {
    for (let k = 0; k < 2; k++) {
      const hh = k === 0 ? sp.h : sp.h * (0.45 + r() * 0.3);
      dummy.position.set(sp.x + 0.5 + (r() - 0.5) * 0.3, hh * 0.5 * (k ? 1.6 : 1), sp.y + 0.5 + (r() - 0.5) * 0.3);
      dummy.rotation.set(r() * 3, r() * 3, r() * 3);
      // larghi poco più di una casella: i massi non debordano sul pavimento
      const wd = sp.front ? 0.8 + r() * 0.25 : 0.9 + r() * 0.2;
      dummy.scale.set(wd, k === 0 ? hh / 1.1 : hh / 1.6, wd);
      dummy.updateMatrix();
      inst.setMatrixAt(n, dummy.matrix);
      inst.setColorAt(n, col.set(tint).multiplyScalar(0.85 + r() * 0.3));
      n++;
    }
  }
  inst.count = n;
  inst.castShadow = inst.receiveShadow = true;
  group.add(inst);
  // stalattiti dalle pareti alte, cristalli, funghi luminosi e torce
  const coneM = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.9, flatShading: true });
  const tall = spots.filter((s) => !s.front);
  for (const sp of tall) {
    const v = r();
    if (v < 0.12) {
      const st = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9 + r() * 0.6, 5), coneM);
      st.rotation.x = Math.PI;
      st.position.set(sp.x + 0.5, sp.h - 0.2, sp.y + 0.9);
      group.add(st);
    } else if (v < 0.22) {
      // grappolo di cristalli che spunta dalla roccia verso la grotta
      const c = crystalC[Math.floor(r() * 2)];
      const gm = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.4, roughness: 0.2, flatShading: true });
      for (let k = 0; k < 3; k++) {
        const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.12 + r() * 0.08, 0), gm);
        cr.scale.y = 2.2 + r();
        cr.rotation.set((r() - 0.5) * 0.9, r() * 3, (r() - 0.5) * 0.9);
        cr.position.set(sp.x + 0.3 + r() * 0.4, 0.25 + r() * 0.9, sp.y + 0.85 + r() * 0.15);
        group.add(cr);
      }
    } else if (v < 0.25) {
      // torcia dei minatori su un puntello di legno
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.3, 0.1), new THREE.MeshStandardMaterial({ color: '#4a2e18', roughness: 0.9 }));
      post.position.set(sp.x + 0.5, 0.65, sp.y + 1.0);
      group.add(post);
      const fl = flameFn('#ffb766');
      fl.position.set(sp.x + 0.5, 1.4, sp.y + 1.0);
      group.add(fl);
      flames.push({ flame: fl, x: sp.x + 0.5, z: sp.y + 1.0, s: 0.8 });
    }
  }
  // funghi luminosi e pozze d'acqua sul pavimento, lontano dai passaggi stretti
  const mushM = new THREE.MeshStandardMaterial({ color: '#c8a0ff', emissive: '#9a6aff', emissiveIntensity: 0.9, flatShading: true });
  const stemM = new THREE.MeshStandardMaterial({ color: '#e8dcf0', emissive: '#4a3a6a', emissiveIntensity: 0.5, flatShading: true });
  const puddleM = new THREE.MeshStandardMaterial({ color: '#203040', roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.8 });
  for (let y = 2; y < H - 3; y++)
    for (let x = 2; x < W - 2; x++) {
      if (isWall(x, y)) continue;
      const v = r();
      if (v < 0.025 && floorNear(x, y)) {
        for (let k = 0; k < 3; k++) {
          // cappello e gambo: il fungo nasce dal pavimento
          const m = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.07, 6), mushM);
          m.position.set(x + 0.2 + r() * 0.6, 0.1, y + 0.2 + r() * 0.6);
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.075, 5), stemM);
          stem.position.set(m.position.x, 0.0375, m.position.z);
          group.add(m, stem);
        }
      } else if (v < 0.035) {
        const p = new THREE.Mesh(new THREE.CircleGeometry(0.35 + r() * 0.3, 9), puddleM);
        p.rotation.x = -Math.PI / 2;
        p.position.set(x + 0.5, 0.012, y + 0.5);
        group.add(p);
      }
    }
}

/** Costruisce tutta la casa. `flameFn` è la stessa fiamma usata dalle torce del mondo. */
export function buildHouseView(d: HouseData, flameFn: (c: string) => THREE.Mesh): HouseView {
  const group = new THREE.Group();
  const flames: HouseView['flames'] = [];
  const shafts: THREE.Mesh[] = [];
  const W = d.w;
  const H = d.h;

  const style = d.style ?? 'casa';
  const stoneFloor = style === 'chiesa' || style === 'torre' || style === 'grotta';
  // pavimento: assi nelle case, lastre di pietra in chiese e torri
  const ftex = style === 'grotta' ? caveFloorTex(d.name?.includes('Verme') ? '#8a7458' : d.name?.includes('Cristalli') ? '#6e6a78' : '#706a5a') : stoneFloor ? flagsTex(style === 'chiesa' ? '#8a8690' : '#86786a') : planksTex(W - 2, H - 2);
  ftex.repeat.set(stoneFloor ? (W - 2) / 4 : 1, stoneFloor ? (H - 2) / 4 : 1);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W - 2, H - 2), new THREE.MeshStandardMaterial({ map: ftex, roughness: 0.9, color: style === 'rovina' ? '#9a8a7a' : '#ffffff' }));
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
  const plaster = new THREE.MeshStandardMaterial({ map: style === 'rovina' ? ruinTex() : stoneFloor ? blocksTex(style === 'chiesa' ? '#9a96a2' : '#8a7c6c') : plasterTex(), roughness: 0.95 });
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
  if (style === 'grotta') caveWalls(d, group, flames, flameFn);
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
      group.add(m);
      // cimasa in cima a ogni muro (di legno nelle case, di pietra altrove); merli in cima alla torre
      group.add(box(1.02, 0.1, 1.02, beam, x + 0.5, h + 0.05, y + 0.5));
      if (style === 'torre' && h > 1 && (x + y) % 2 === 0) group.add(box(0.5, 0.4, 1.02, front, x + 0.5, h + 0.3, y + 0.5));
      if (style === 'rovina' && h > 1 && wrnd() < 0.3) group.add(box(0.4, 0.2, 0.4, front, x + 0.3 + wrnd() * 0.4, 0.1, y + 0.5 + (y === 0 ? 0.7 : 0)));
      if (stoneFloor && h > 1) {
        // contrafforti ogni tanto
        if ((x + y) % 4 === 0) group.add(box(1.06, h, 1.06, front, x + 0.5, h / 2, y + 0.5).translateY(0) as THREE.Mesh);
        continue;
      }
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
  // un riquadro di luce che entra dalla porta aperta
  const dl = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.6), new THREE.MeshBasicMaterial({ color: style === 'casa' ? '#ffe8b8' : '#cfe0ff', alphaMap: shaftTex(), transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  dl.rotation.x = Math.PI / 2;
  dl.position.set(door.x + 1, 0.02, door.y - 0.6);
  group.add(dl);
  const mat0 = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.7), new THREE.MeshStandardMaterial({ map: rugTex(style === 'casa' ? '#8a5a2a' : '#4a3a2a'), roughness: 1 }));
  mat0.rotation.x = -Math.PI / 2;
  mat0.position.set(door.x + 1, 0.016, door.y - 0.2);
  group.add(mat0);

  const quilt = quiltTex();
  const books = booksTex();
  const stone = stoneTex();
  let coals: THREE.MeshBasicMaterial = glow('#ff5a1a');
  let fireAt = new THREE.Vector3();
  let steam = new THREE.Vector3();
  let fireSet = false;
  const fishes: THREE.Object3D[] = [];
  for (const f of d.furniture) {
    const g = furniture(f, quilt, books, stone, flames, flameFn);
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

  return { group, fishes, flames, fire, fireAt, embers: fireAt.clone().add(new THREE.Vector3(0, -0.2, 0.1)), steam, motes, shafts, coals, style, hasSteam: steam.lengthSq() > 0 };
}
