// Grafica delle Terre di Pietranera: terreno dipinto in una texture a pixel, alberi, rocce,
// lapidi, recinti e rupi con mesh istanziate, case del villaggio, lampioni e luoghi notevoli.
import * as THREE from 'three';
import { G, O, REGIONS, REGION_IDS, type OverworldData } from '../game/overworld';

const PX = 8; // pixel di texture per casella

function rngFrom(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

function hex(c: string, k = 1): string {
  const col = new THREE.Color(c).multiplyScalar(k);
  return `#${col.getHexString()}`;
}

/** Colore base del terreno di una casella. */
function groundColor(d: OverworldData, i: number): string {
  const r = REGIONS[REGION_IDS[d.region[i]] ?? 'prati'];
  switch (d.ground[i]) {
    case G.SENTIERO:
      return '#8a7350';
    case G.ACQUA:
      return '#2b4f6e';
    case G.FANGO:
      return '#4d4632';
    case G.PIETRA:
      return '#6d6a60';
    case G.CENERE:
      return '#4a3d37';
    case G.PALUDE:
      return '#3e4a33';
    case G.PONTE:
      return '#7a5532';
    case G.PIAZZA:
      return '#8b8478';
    default:
      return (i * 7) % 3 ? r.grass : r.grass2;
  }
}

/** Texture del terreno: una casella = 8×8 pixel, con puntini e pietre per l'effetto anni '90. */
export function groundTexture(d: OverworldData): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = d.w * PX;
  cv.height = d.h * PX;
  const g = cv.getContext('2d')!;
  const rnd = rngFrom(4242);
  for (let y = 0; y < d.h; y++)
    for (let x = 0; x < d.w; x++) {
      const i = y * d.w + x;
      const base = groundColor(d, i);
      const gt = d.ground[i];
      g.fillStyle = hex(base, 0.94 + rnd() * 0.12);
      g.fillRect(x * PX, y * PX, PX, PX);
      const specks = gt === G.ACQUA ? 3 : gt === G.PONTE ? 0 : 5;
      for (let k = 0; k < specks; k++) {
        const light = rnd() < 0.5;
        g.fillStyle = gt === G.ACQUA ? (light ? '#4f7fa3' : '#1f3d57') : hex(base, light ? 1.22 : 0.72);
        g.fillRect(x * PX + Math.floor(rnd() * PX), y * PX + Math.floor(rnd() * PX), gt === G.ACQUA ? 2 : 1, 1);
      }
      if (gt === G.PONTE) {
        // assi di legno
        g.fillStyle = '#5a3c22';
        for (let k = 0; k < PX; k += 3) g.fillRect(x * PX, y * PX + k, PX, 1);
      }
      if (gt === G.PIAZZA || gt === G.PIETRA) {
        g.fillStyle = hex(base, 0.78);
        g.fillRect(x * PX, y * PX + PX - 1, PX, 1);
        g.fillRect(x * PX + ((y & 1) * 4), y * PX, 1, PX);
      }
      // bordo più chiaro dove l'acqua tocca la riva
      if (gt === G.ACQUA) {
        const nb = (dx: number, dy: number) => {
          const xx = x + dx;
          const yy = y + dy;
          return xx < 0 || yy < 0 || xx >= d.w || yy >= d.h ? G.ACQUA : d.ground[yy * d.w + xx];
        };
        g.fillStyle = '#7fa9c4';
        if (nb(0, -1) !== G.ACQUA && nb(0, -1) !== G.PONTE) g.fillRect(x * PX, y * PX, PX, 1);
        if (nb(0, 1) !== G.ACQUA && nb(0, 1) !== G.PONTE) g.fillRect(x * PX, y * PX + PX - 1, PX, 1);
        if (nb(-1, 0) !== G.ACQUA && nb(-1, 0) !== G.PONTE) g.fillRect(x * PX, y * PX, 1, PX);
        if (nb(1, 0) !== G.ACQUA && nb(1, 0) !== G.PONTE) g.fillRect(x * PX + PX - 1, y * PX, 1, PX);
      }
      // sotto le rupi e le rocce, terra scura
      if (d.obj[i] === O.RUPE) {
        g.fillStyle = '#3a3530';
        g.fillRect(x * PX, y * PX, PX, PX);
      }
    }
  const tex = new THREE.CanvasTexture(cv);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Piccola mappa: un pixel per casella, per l'HUD. */
export function minimapImage(d: OverworldData): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = d.w;
  cv.height = d.h;
  const g = cv.getContext('2d')!;
  const img = g.createImageData(d.w, d.h);
  const col = new THREE.Color();
  for (let i = 0; i < d.w * d.h; i++) {
    const o = d.obj[i];
    let c = groundColor(d, i);
    if (o === O.QUERCIA || o === O.ABETE) c = '#2c4422';
    else if (o === O.SECCO) c = '#4a4034';
    else if (o === O.ROCCIA || o === O.RUPE) c = '#3b3732';
    else if (o === O.CASA) c = '#a0503a';
    else if (o === O.LAPIDE || o === O.ROVINA) c = '#77736a';
    col.set(c);
    img.data[i * 4] = col.r * 255;
    img.data[i * 4 + 1] = col.g * 255;
    img.data[i * 4 + 2] = col.b * 255;
    img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return cv;
}

interface Batch {
  geo: THREE.BufferGeometry;
  mat: THREE.Material;
  items: { m: THREE.Matrix4; c: THREE.Color }[];
}

export interface OverworldScene {
  group: THREE.Group;
  lamps: { x: number; z: number; flame: THREE.Mesh }[];
  /** acqua: si anima facendo scorrere la texture */
  water: THREE.Texture | null;
  /** punti da cui sale fumo (cratere, comignoli) */
  smoke: { x: number; y: number; z: number; color: string }[];
}

export function buildOverworld(d: OverworldData, flame: (color: string) => THREE.Mesh): OverworldScene {
  const group = new THREE.Group();
  const rnd = rngFrom(97);
  const std = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.95, ...extra });

  // terreno
  const tex = groundTexture(d);
  // tanti quadratini e non due triangoli enormi: la mappatura affine anni '90 deformerebbe tutto
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.h, d.w / 2, d.h / 2), new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(d.w / 2, 0, d.h / 2);
  ground.receiveShadow = true;
  group.add(ground);
  // bordo del mondo: un prato scuro tutto intorno, così oltre la mappa non c'è il vuoto
  const skirt = new THREE.Mesh(new THREE.PlaneGeometry(d.w + 80, d.h + 80, 28, 24), std('#1d2a18'));
  skirt.rotation.x = -Math.PI / 2;
  skirt.position.set(d.w / 2, -0.02, d.h / 2);
  group.add(skirt);

  // riflesso dell'acqua: un velo che scorre piano sopra fiume e laghi
  let water: THREE.Texture | null = null;
  {
    const cv = document.createElement('canvas');
    cv.width = d.w * 2;
    cv.height = d.h * 2;
    const g = cv.getContext('2d')!;
    const wr = rngFrom(7);
    for (let y = 0; y < d.h; y++)
      for (let x = 0; x < d.w; x++) {
        if (d.ground[y * d.w + x] !== G.ACQUA) continue;
        g.fillStyle = 'rgba(120,170,210,0.25)';
        g.fillRect(x * 2, y * 2, 2, 2);
        if (wr() < 0.3) {
          g.fillStyle = 'rgba(220,240,255,0.6)';
          g.fillRect(x * 2 + Math.floor(wr() * 2), y * 2, 1, 1);
        }
      }
    water = new THREE.CanvasTexture(cv);
    water.magFilter = water.minFilter = THREE.NearestFilter;
    water.generateMipmaps = false;
    water.wrapS = water.wrapT = THREE.RepeatWrapping;
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(d.w, d.h, d.w / 2, d.h / 2), new THREE.MeshBasicMaterial({ map: water, transparent: true, depthWrite: false }));
    wm.rotation.x = -Math.PI / 2;
    wm.position.set(d.w / 2, 0.015, d.h / 2);
    group.add(wm);
  }

  const batches = new Map<string, Batch>();
  const batch = (key: string, geo: () => THREE.BufferGeometry, mat: () => THREE.Material) => {
    let b = batches.get(key);
    if (!b) batches.set(key, (b = { geo: geo(), mat: mat(), items: [] }));
    return b;
  };
  const dummy = new THREE.Object3D();
  const put = (b: Batch, x: number, y: number, z: number, rx: number, ry: number, rz: number, sx: number, sy: number, sz: number, color: string, k = 1) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(rx, ry, rz);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    b.items.push({ m: dummy.matrix.clone(), c: new THREE.Color(color).multiplyScalar(k) });
  };
  const white = () => std('#ffffff');
  const trunk = batch('tronco', () => new THREE.CylinderGeometry(0.1, 0.16, 1, 5), white);
  const crown = batch('chioma', () => new THREE.IcosahedronGeometry(0.72, 0), white);
  const cone = batch('cono', () => new THREE.ConeGeometry(0.7, 1.5, 6), white);
  const rock = batch('roccia', () => new THREE.DodecahedronGeometry(0.55, 0), white);
  const box = batch('cubo', () => new THREE.BoxGeometry(1, 1, 1), white);
  const bush = batch('cespuglio', () => new THREE.IcosahedronGeometry(0.32, 0), white);
  const tiny = batch('piccolo', () => new THREE.OctahedronGeometry(0.08, 0), () => std('#ffffff', { emissive: '#222222' }));
  const stick = batch('canna', () => new THREE.CylinderGeometry(0.025, 0.03, 1, 3), white);
  const mush = batch('fungo', () => new THREE.ConeGeometry(0.12, 0.1, 6), () => std('#ffffff', { emissive: '#3a1010' }));

  const isObj = (x: number, y: number, o: number) => x >= 0 && y >= 0 && x < d.w && y < d.h && d.obj[y * d.w + x] === o;

  for (let y = 0; y < d.h; y++)
    for (let x = 0; x < d.w; x++) {
      const i = y * d.w + x;
      const o = d.obj[i];
      if (!o) continue;
      const reg = REGION_IDS[d.region[i]] ?? 'prati';
      const cx = x + 0.5 + (rnd() - 0.5) * 0.3;
      const cz = y + 0.5 + (rnd() - 0.5) * 0.3;
      const s = 0.85 + rnd() * 0.35;
      const ry = rnd() * Math.PI * 2;
      switch (o) {
        case O.QUERCIA: {
          put(trunk, cx, 0.5 * s, cz, 0, ry, 0, s, s, s, '#5a3e26');
          const leaf = reg === 'palude' ? '#4a5a2a' : reg === 'cenere' ? '#6a5a30' : rnd() < 0.15 ? '#5f7a2a' : '#3f6a2a';
          put(crown, cx, 1.35 * s, cz, rnd(), ry, rnd(), s * (0.9 + rnd() * 0.3), s * 0.85, s * (0.9 + rnd() * 0.3), leaf, 0.85 + rnd() * 0.3);
          break;
        }
        case O.ABETE:
          put(trunk, cx, 0.3 * s, cz, 0, ry, 0, s * 0.8, s * 0.6, s * 0.8, '#4a3020');
          put(cone, cx, 1.2 * s, cz, 0, ry, 0, s, s * 1.15, s, '#24442a', 0.8 + rnd() * 0.35);
          put(cone, cx, 1.95 * s, cz, 0, ry + 0.5, 0, s * 0.65, s * 0.7, s * 0.65, '#2c5232', 0.8 + rnd() * 0.3);
          break;
        case O.SECCO:
          put(trunk, cx, 0.8 * s, cz, (rnd() - 0.5) * 0.25, ry, (rnd() - 0.5) * 0.25, s * 0.7, s * 1.6, s * 0.7, '#4d4338', 0.8 + rnd() * 0.3);
          put(trunk, cx + 0.2, 1.3 * s, cz, 0, ry, 0.9, s * 0.35, s * 0.7, s * 0.35, '#4d4338');
          put(trunk, cx - 0.18, 1.05 * s, cz, 0, ry, -0.8, s * 0.3, s * 0.55, s * 0.3, '#4d4338');
          break;
        case O.ROCCIA: {
          const c = reg === 'cenere' ? '#4a403a' : reg === 'cimitero' ? '#6a6a70' : '#77756c';
          put(rock, cx, 0.3 * s, cz, rnd() * 3, ry, rnd() * 3, s * 1.1, s * 0.8, s, c, 0.8 + rnd() * 0.3);
          break;
        }
        case O.LAPIDE:
          put(box, x + 0.5, 0.32, y + 0.5, (rnd() - 0.5) * 0.25, (rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.2, 0.5, 0.64, 0.14, '#8a8a90', 0.75 + rnd() * 0.3);
          put(box, x + 0.5, 0.02, y + 0.78, 0, 0, 0, 0.5, 0.04, 0.5, '#4a4636');
          break;
        case O.ROVINA: {
          const hgt = 0.6 + rnd() * 1.6;
          put(box, x + 0.5, hgt / 2, y + 0.5, 0, (rnd() - 0.5) * 0.2, 0, 0.8, hgt, 0.8, '#7c776a', 0.75 + rnd() * 0.3);
          break;
        }
        case O.RECINTO: {
          const along = isObj(x - 1, y, O.RECINTO) || isObj(x + 1, y, O.RECINTO);
          put(box, x + 0.5, 0.42, y + 0.5, 0, along ? 0 : Math.PI / 2, 0, 1, 0.08, 0.06, '#7a5a38');
          put(box, x + 0.5, 0.22, y + 0.5, 0, along ? 0 : Math.PI / 2, 0, 1, 0.08, 0.06, '#7a5a38');
          put(box, x + 0.5, 0.3, y + 0.5, 0, 0, 0, 0.12, 0.6, 0.12, '#5e4228');
          break;
        }
        case O.RUPE: {
          const edge = !isObj(x - 1, y, O.RUPE) || !isObj(x + 1, y, O.RUPE) || !isObj(x, y - 1, O.RUPE) || !isObj(x, y + 1, O.RUPE);
          const c = reg === 'cenere' ? '#5a4a42' : reg === 'cimitero' ? '#555560' : reg === 'palude' ? '#4a4e44' : '#66625a';
          const hgt = edge ? 1.4 + rnd() * 0.9 : 2 + rnd() * 0.6;
          put(box, x + 0.5, hgt / 2, y + 0.5, 0, 0, 0, 1.02, hgt, 1.02, c, 0.75 + rnd() * 0.3);
          if (edge && rnd() < 0.5) put(rock, cx, 0.2, cz, rnd() * 3, ry, rnd() * 3, 0.6, 0.5, 0.6, c, 0.9);
          break;
        }
        case O.CESPUGLIO:
          put(bush, cx, 0.22, cz, rnd(), ry, rnd(), s * 1.2, s * 0.8, s * 1.2, reg === 'cenere' ? '#5a4a30' : '#3a5a26', 0.8 + rnd() * 0.4);
          break;
        case O.FIORI: {
          const cols = ['#e8d84a', '#e86a8a', '#f2f2f2', '#9a7ae8'];
          for (let k = 0; k < 4; k++) put(tiny, x + 0.2 + rnd() * 0.6, 0.08, y + 0.2 + rnd() * 0.6, 0, rnd() * 3, 0, 1, 1, 1, cols[Math.floor(rnd() * cols.length)]);
          break;
        }
        case O.CANNE:
          for (let k = 0; k < 4; k++) put(stick, x + 0.2 + rnd() * 0.6, 0.35, y + 0.2 + rnd() * 0.6, (rnd() - 0.5) * 0.3, 0, (rnd() - 0.5) * 0.3, 1, 0.7 + rnd() * 0.3, 1, '#7a8a4a', 0.8 + rnd() * 0.4);
          break;
        case O.OSSA:
          for (let k = 0; k < 3; k++) put(stick, x + 0.2 + rnd() * 0.6, 0.03, y + 0.2 + rnd() * 0.6, Math.PI / 2, rnd() * 3, 0, 1.4, 0.22, 1.4, '#e8e0c8');
          break;
        case O.FUNGHI:
          for (let k = 0; k < 3; k++) {
            const fx = x + 0.2 + rnd() * 0.6;
            const fz = y + 0.2 + rnd() * 0.6;
            put(stick, fx, 0.06, fz, 0, 0, 0, 1.5, 0.12, 1.5, '#e8e0c8');
            put(mush, fx, 0.14, fz, 0, 0, 0, 1, 1, 1, rnd() < 0.5 ? '#c0302a' : '#b08a40');
          }
          break;
      }
    }

  // case: muri, tetto a due falde, porta e comignolo
  const smoke: OverworldScene['smoke'] = [];
  for (const hs of d.houses) {
    const cx = hs.x + hs.w / 2;
    const cz = hs.y + hs.h / 2;
    const wallH = 1.5;
    put(box, cx, wallH / 2, cz, 0, 0, 0, hs.w - 0.1, wallH, hs.h - 0.1, hs.wall);
    // travi scure agli angoli
    for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
      put(box, cx + (ox * (hs.w - 0.1)) / 2, wallH / 2, cz + (oz * (hs.h - 0.1)) / 2, 0, 0, 0, 0.14, wallH + 0.02, 0.14, '#4a3020');
    // prisma triangolare sdraiato, con lo spigolo in alto
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 3, 1, false, Math.PI / 2), std(hs.roof));
    roof.rotation.order = 'YXZ';
    const along = hs.w >= hs.h;
    roof.rotation.set(0, along ? 0 : Math.PI / 2, Math.PI / 2);
    const span = (along ? hs.h : hs.w) + 0.4;
    const len = (along ? hs.w : hs.h) + 0.3;
    const rh = span * 0.32;
    roof.scale.set(rh, len, span / 1.732);
    roof.position.set(cx, wallH + rh * 0.5, cz);
    group.add(roof);
    const doorX = hs.door === 1 ? hs.x + hs.w : hs.door === 3 ? hs.x : cx;
    const doorZ = hs.door === 0 ? hs.y + hs.h : hs.door === 2 ? hs.y : cz;
    put(box, doorX, 0.45, doorZ, 0, hs.door % 2 ? Math.PI / 2 : 0, 0, 0.6, 0.9, 0.06, '#3a2414');
    const chx = cx + (along ? hs.w * 0.25 : 0.3);
    const chz = cz + (along ? -0.3 : hs.h * 0.25);
    put(box, chx, wallH + rh * 0.9, chz, 0, 0, 0, 0.3, 0.9, 0.3, '#6a5a50');
    smoke.push({ x: chx, y: wallH + rh * 0.9 + 0.5, z: chz, color: '#b8b0a8' });
    // finestre illuminate
    for (const side of [-1, 1]) put(box, cx + side * (hs.w * 0.25), 0.95, hs.y + hs.h - 0.03, 0, 0, 0, 0.32, 0.3, 0.04, '#ffcf7a', 1.2);
  }

  // lampioni del villaggio
  const lamps: OverworldScene['lamps'] = [];
  for (const l of d.lamps) {
    const x = l.x + 0.5;
    const z = l.y + 0.5;
    put(box, x, 0.9, z, 0, 0, 0, 0.1, 1.8, 0.1, '#2a2622');
    put(box, x, 1.85, z, 0, 0, 0, 0.28, 0.08, 0.28, '#2a2622');
    const f = flame('#ffb766');
    f.position.set(x, 2.02, z);
    group.add(f);
    lamps.push({ x, z, flame: f });
  }

  // luoghi notevoli
  for (const lm of d.landmarks) {
    const x = lm.x + 0.5;
    const z = lm.y + 0.5;
    if (lm.id === 'quercia-cava') {
      put(trunk, x, 1.4, z, 0, 0, 0, 4, 2.8, 4, '#4a3020');
      put(crown, x, 3.6, z, 0.3, 0.2, 0.1, 3.2, 2.2, 3.2, '#2f5a26');
      put(crown, x + 1.2, 3, z + 0.6, 0.5, 0, 0, 1.8, 1.3, 1.8, '#3a6a2a');
      put(box, x, 0.5, z + 0.62, 0, 0, 0, 0.5, 0.9, 0.1, '#140c08');
    } else if (lm.id === 'torre') {
      put(box, x, 2.4, z, 0, 0.3, 0, 2.2, 4.8, 2.2, '#6e6a60');
      put(box, x + 0.7, 5.1, z - 0.4, 0, 0.3, 0, 0.7, 0.8, 0.7, '#6e6a60');
      put(box, x - 0.6, 5.0, z + 0.5, 0, 0.3, 0, 0.6, 0.6, 0.6, '#6e6a60');
      put(box, x, 1.6, z + 1.12, 0, 0.3, 0, 0.5, 0.6, 0.06, '#140c08');
    } else if (lm.id === 'cratere') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.5, 5, 12), std('#3a2a24'));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, 0.1, z);
      const lava = new THREE.Mesh(new THREE.CircleGeometry(1.8, 12), new THREE.MeshBasicMaterial({ color: '#ff5a1a', toneMapped: false }));
      lava.rotation.x = -Math.PI / 2;
      lava.position.set(x, 0.03, z);
      group.add(ring, lava);
      for (let k = 0; k < 4; k++) smoke.push({ x: x + (rnd() - 0.5) * 2, y: 0.3, z: z + (rnd() - 0.5) * 2, color: '#6a5a50' });
    }
  }

  for (const b of batches.values()) {
    if (!b.items.length) continue;
    const m = new THREE.InstancedMesh(b.geo, b.mat, b.items.length);
    b.items.forEach((it, i) => {
      m.setMatrixAt(i, it.m);
      m.setColorAt(i, it.c);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  }
  return { group, lamps, water, smoke };
}
