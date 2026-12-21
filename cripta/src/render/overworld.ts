// Grafica delle Terre di Pietranera: terreno dipinto in una texture a pixel, alberi, rocce,
// lapidi, recinti e rupi con mesh istanziate, case del villaggio, lampioni e luoghi notevoli.
import * as THREE from 'three';
import { houseShopInfo } from '../game/shops';
import { G, O, REGIONS, REGION_IDS, type OverworldData } from '../game/overworld';
import { buildMondoScene, type MondoScene } from './mondo';
import { buildWatchtower } from './vedetta';
import { buildStable } from './stalla';
import { VEDETTA_SIDE } from '../game/vedetta';
import { barkTex, CHUNK, GROUND_LOW, groundPainter, leafTex, needleTex, plasterTex, rockTex, shingleTex, strataTex, woodTex } from './worldtex';

function rngFrom(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}


function shade(hex: string, f: number): string {
  return '#' + new THREE.Color(hex).multiplyScalar(f).getHexString();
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
    case G.SABBIA:
      return '#c9a86a';
    case G.NEVE:
      return '#dfe8f0';
    case G.GHIACCIO:
      return '#9cc8e4';
    case G.MUSCHIO:
      return '#3e3456';
    case G.TAVOLATO:
      return '#7a5a38';
    default:
      return (i * 7) % 3 ? r.grass : r.grass2;
  }
}

/** Piccola mappa: un pixel per casella, per l'HUD. */
export function minimapImage(d: OverworldData): HTMLCanvasElement {
  const cv = document.createElement('canvas');
  cv.width = d.w;
  cv.height = d.h;
  const g = cv.getContext('2d')!;
  const img = g.createImageData(d.w, d.h);
  const col = new THREE.Color();
  const tw = d.watchtower;
  for (let i = 0; i < d.w * d.h; i++) {
    const o = d.obj[i];
    let c = groundColor(d, i);
    if (o === O.QUERCIA || o === O.ABETE) c = '#2c4422';
    else if (o === O.SECCO) c = '#4a4034';
    else if (o === O.ROCCIA || o === O.RUPE) c = '#3b3732';
    else if (o === O.CASA) c = '#a0503a';
    else if (o === O.BANCO) c = '#5a3a22';
    else if (o === O.EDIFICIO) c = '#8a7a8a';
    // la Torre di Guardia: pietra chiara con la terrazza di legno, si riconosce anche in piccolo
    if (tw && i % d.w >= tw.stairX && i % d.w < tw.x0 + VEDETTA_SIDE && Math.floor(i / d.w) >= tw.y0 && Math.floor(i / d.w) < tw.y0 + VEDETTA_SIDE) {
      const tx = i % d.w;
      const ty = Math.floor(i / d.w);
      const deck = tx > tw.x0 && tx < tw.x0 + VEDETTA_SIDE - 1 && ty > tw.y0 && ty < tw.y0 + VEDETTA_SIDE - 1;
      c = tx < tw.x0 ? (ty > tw.y0 ? '#7a7264' : c) : deck ? '#a0703c' : '#c8bca4';
    }
    else if (o === O.LAPIDE || o === O.ROVINA) c = '#77736a';
    else if (o === O.CACTUS) c = '#4a7a3a';
    else if (o === O.PINO_NEVE) c = '#3a5a52';
    else if (o === O.GHIACCIOLO) c = '#bfe8ff';
    else if (o === O.FUNGO_GIGANTE) c = '#7a3a9a';
    const rgb = col.set(c).getRGB({ r: 0, g: 0, b: 0 }, THREE.SRGBColorSpace);
    img.data[i * 4] = rgb.r * 255;
    img.data[i * 4 + 1] = rgb.g * 255;
    img.data[i * 4 + 2] = rgb.b * 255;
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
  /** acqua: il velo dei riflessi, che luccica */
  water: THREE.Texture | null;
  waterMat: THREE.ShaderMaterial | null;
  /** punti da cui sale fumo (cratere, comignoli) */
  smoke: { x: number; y: number; z: number; color: string }[];
  /**
   * case: muri e tetto diventano trasparenti quando coprono l'eroe. Nelle botteghe aperte `top`
   * (tetto e muro verso la camera) si sbiadisce anche quando l'eroe è dentro.
   */
  /** il terreno a pezzi: `tick(x, z)` a ogni fotogramma dipinge i pezzi vicini alla camera */
  ground: GroundChunks;
  /** parti vive del mondo nuovo (acqua della cascata, rune della torre, lucciole, pale) */
  mondo: MondoScene;
  houses: { meshes: THREE.Mesh[]; top: THREE.Mesh[]; x0: number; x1: number; z0: number; z1: number; fade: number; fadeTop: number; open: boolean }[];
  /** ridipinge il terreno dopo che il telefono ha perso la grafica */
  restoreGround: () => void;
}

let cache: { d: OverworldData; scene: OverworldScene } | null = null;

/** Dopo una perdita della grafica (telefono senza memoria, cambio di app) ridipinge il terreno. */
export function restoreOverworldGround() {
  cache?.scene.restoreGround();
}

/** pezzi di terreno dipinti a piena risoluzione tenuti in memoria */
const MAX_SHARP = 9;

export interface GroundChunks {
  group: THREE.Group;
  /** dipinge (a fette, entro un tempo) i pezzi vicini a (x, z); libera quelli lontani */
  tick(x: number, z: number, radius?: number): void;
  /** quanti pezzi sono dipinti a piena risoluzione */
  sharp(): number;
  /** dopo una perdita della grafica: ridipinge le anteprime e rifà i pezzi nitidi (le tele erano state liberate) */
  restore(): void;
}

/**
 * Il terreno diviso in pezzi: subito un'anteprima leggera (4 pixel per casella) per tutti,
 * poi la texture vera solo per i pezzi vicini alla camera, dipinta un po' per fotogramma.
 */
function groundChunks(d: OverworldData): GroundChunks {
  const painter = groundPainter(d);
  const group = new THREE.Group();
  type Chunk = { x0: number; y0: number; nw: number; nh: number; mat: THREE.MeshStandardMaterial; low: THREE.Texture; hi: THREE.Texture | null; used: number };
  const chunks: Chunk[] = [];
  for (let y0 = 0; y0 < d.h; y0 += CHUNK)
    for (let x0 = 0; x0 < d.w; x0 += CHUNK) {
      const nw = Math.min(CHUNK, d.w - x0);
      const nh = Math.min(CHUNK, d.h - y0);
      const low = painter.job(x0, y0, nw, nh, GROUND_LOW).run(Infinity)!;
      const mat = new THREE.MeshStandardMaterial({ map: low, roughness: 1 });
      // tanti quadratini e non due triangoli enormi: la mappatura affine anni '90 deformerebbe tutto
      const m = new THREE.Mesh(new THREE.PlaneGeometry(nw, nh, Math.ceil(nw / 2), Math.ceil(nh / 2)), mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x0 + nw / 2, 0, y0 + nh / 2);
      m.receiveShadow = true;
      m.userData.season = 'terreno';
      group.add(m);
      chunks.push({ x0, y0, nw, nh, mat, low, hi: null, used: 0 });
    }
  let busy: { c: Chunk; job: ReturnType<typeof painter.job> } | null = null;
  // pezzo appena dipinto: si mette sul terreno al fotogramma dopo (il caricamento sulla scheda
  // grafica costa) e in quel fotogramma non si dipinge niente, così i due costi non si sommano
  let ready: { c: Chunk; tex: THREE.Texture } | null = null;
  let rest = 0;
  let clock = 0;
  let first = true;
  const dist = (c: Chunk, x: number, z: number) => {
    const dx = Math.max(c.x0 - x, 0, x - (c.x0 + c.nw));
    const dz = Math.max(c.y0 - z, 0, z - (c.y0 + c.nh));
    return Math.hypot(dx, dz);
  };
  return {
    group,
    sharp: () => chunks.filter((c) => c.hi).length,
    restore() {
      busy = null;
      first = true;
      for (const c of chunks) {
        c.hi?.dispose();
        c.hi = null;
        c.low.dispose();
        c.low = painter.job(c.x0, c.y0, c.nw, c.nh, GROUND_LOW).run(Infinity)!;
        c.mat.map = c.low;
      }
    },
    tick(x, z, radius = 34) {
      clock++;
      for (const c of chunks) if (c.hi && dist(c, x, z) <= radius) c.used = clock;
      if (ready) {
        const { c, tex } = ready;
        ready = null;
        c.hi = tex;
        c.used = clock;
        c.mat.map = tex;
        rest = 1;
        // troppi pezzi nitidi: si libera quello usato meno di recente (torna l'anteprima)
        const sharp = chunks.filter((k) => k.hi);
        if (sharp.length > MAX_SHARP) {
          const old = sharp.reduce((a, b) => (a.used <= b.used ? a : b));
          old.hi!.dispose();
          old.hi = null;
          old.mat.map = old.low;
        }
        first = false;
        return;
      }
      if (rest > 0) {
        rest--;
        first = false;
        return;
      }
      if (!busy) {
        // il pezzo più vicino ancora sfocato
        let best: Chunk | null = null;
        let bd = radius;
        for (const c of chunks) {
          if (c.hi) continue;
          const dd = dist(c, x, z);
          if (dd <= bd) (bd = dd), (best = c);
        }
        if (best) busy = { c: best, job: painter.job(best.x0, best.y0, best.nw, best.nh, 1) };
      }
      if (busy) {
        // al primo fotogramma il pezzo sotto i piedi si dipinge tutto: niente terreno sfocato all'avvio
        // poco per volta (3 ms): il pezzo arriva un po' dopo, ma il gioco non singhiozza
        const now = first && dist(busy.c, x, z) === 0;
        const tex = busy.job.run(now ? Infinity : 3);
        if (tex) {
          if (now) {
            busy.c.hi = tex;
            busy.c.used = clock;
            busy.c.mat.map = tex;
          } else ready = { c: busy.c, tex };
          busy = null;
        }
      }
      first = false;
    },
  };
}

/** Costruisce il mondo una volta sola (dipingere il terreno costa): poi lo riusa. */
export function buildOverworld(d: OverworldData, flame: (color: string) => THREE.Mesh): OverworldScene {
  if (cache?.d === d) return cache.scene;
  const scene = buildOnce(d, flame);
  cache = { d, scene };
  return scene;
}

function buildOnce(d: OverworldData, flame: (color: string) => THREE.Mesh): OverworldScene {
  const group = new THREE.Group();
  const rnd = rngFrom(97);
  const std = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.95, ...extra });

  // terreno: a pezzi di CHUNK caselle (una texture unica sarebbe troppo grande per i telefoni)
  const ground = groundChunks(d);
  group.add(ground.group);
  const restoreGround = () => ground.restore();
  // bordo del mondo: un prato scuro tutto intorno, così oltre la mappa non c'è il vuoto
  const skirt = new THREE.Mesh(new THREE.PlaneGeometry(d.w + 80, d.h + 80, 28, 24), std('#1d2a18'));
  skirt.rotation.x = -Math.PI / 2;
  skirt.position.set(d.w / 2, -0.02, d.h / 2);
  group.add(skirt);

  // superficie dell'acqua e delle pozzanghere: increspature che si muovono, il cielo riflesso e
  // il luccichio del sole o della luna (con la scia lunga sul lago). Una maschera dice dove:
  // R = acqua, G = pozzanghere sul fango e qua e là sui sentieri, B = rumore per i brillii.
  let water: THREE.Texture | null = null;
  let waterMat: THREE.ShaderMaterial | null = null;
  {
    // 2 pixel per quadretto (come il vecchio velo: poca memoria sui telefoni); con il filtro
    // morbido le pozzanghere vengono macchie tonde, non quadretti
    const S = 2;
    const cv = document.createElement('canvas');
    cv.width = d.w * S;
    cv.height = d.h * S;
    const g = cv.getContext('2d')!;
    const img = g.createImageData(cv.width, cv.height);
    const D = img.data;
    const wr = rngFrom(7);
    for (let i = 0; i < D.length; i += 4) {
      D[i + 2] = Math.floor(wr() * 255);
      D[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    g.globalCompositeOperation = 'lighter';
    g.fillStyle = '#ff0000';
    for (let y = 0; y < d.h; y++)
      for (let x = 0; x < d.w; x++) if (d.ground[y * d.w + x] === G.ACQUA) g.fillRect(x * S, y * S, S, S);
    g.fillStyle = '#00ff00';
    // dove serve la superficie: solo i quadretti d'acqua e quelli con una pozzanghera
    const surf = new Uint8Array(d.w * d.h);
    for (let i = 0; i < surf.length; i++) surf[i] = d.ground[i] === G.ACQUA ? 1 : 0;
    for (let y = 0; y < d.h; y++)
      for (let x = 0; x < d.w; x++) {
        const k = d.ground[y * d.w + x];
        const chance = k === G.FANGO ? 0.4 : k === G.SENTIERO ? 0.04 : 0;
        if (!chance || wr() >= chance) continue;
        surf[y * d.w + x] = 1;
        // la macchia può sbordare nel quadretto accanto
        if (x + 1 < d.w) surf[y * d.w + x + 1] = 1;
        if (x > 0) surf[y * d.w + x - 1] = 1;
        if (y + 1 < d.h) surf[(y + 1) * d.w + x] = 1;
        if (y > 0) surf[(y - 1) * d.w + x] = 1;
        // una o due macchie tonde, a volte unite in una pozza allungata
        const n = wr() < 0.4 ? 2 : 1;
        let px = x * S + 0.5 + wr() * (S - 1);
        let py = y * S + 0.5 + wr() * (S - 1);
        for (let i = 0; i < n; i++) {
          g.beginPath();
          g.ellipse(px, py, 0.6 + wr() * 0.5, 0.45 + wr() * 0.35, wr() * Math.PI, 0, Math.PI * 2);
          g.fill();
          px += (wr() - 0.5) * 1.2;
          py += (wr() - 0.5) * 0.8;
        }
      }
    water = new THREE.CanvasTexture(cv);
    water.magFilter = water.minFilter = THREE.LinearFilter;
    water.generateMipmaps = false;
    water.colorSpace = THREE.NoColorSpace;
    waterMat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        {
          tMask: { value: null },
          time: { value: 0 },
          lDir: { value: new THREE.Vector3(0, 1, 0) },
          lCol: { value: new THREE.Color(1, 1, 1) },
          glint: { value: 2 },
          glintPow: { value: 200 },
          skyCol: { value: new THREE.Color('#a4c0ff') },
          wet: { value: 0 },
        },
      ]),
      vertexShader: WATER_VERT,
      fragmentShader: WATER_FRAG,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
      fog: true,
    });
    waterMat.uniforms.tMask.value = water;
    waterMat.userData.steady = true;
    // un rettangolo per ogni tratto di riga con acqua o pozzanghere, non un velo su tutta la
    // mappa: il resto del prato non paga il disegno dell'acqua
    const pos: number[] = [];
    const uvs: number[] = [];
    const idx: number[] = [];
    for (let y = 0; y < d.h; y++) {
      let x = 0;
      while (x < d.w) {
        if (!surf[y * d.w + x]) {
          x++;
          continue;
        }
        const x0 = x;
        while (x < d.w && surf[y * d.w + x]) x++;
        const b = pos.length / 3;
        for (const [px, pz] of [[x0, y], [x, y], [x, y + 1], [x0, y + 1]]) {
          pos.push(px, 0.015, pz);
          uvs.push(px / d.w, 1 - pz / d.h);
        }
        idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
      }
    }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    wg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    wg.setIndex(idx);
    wg.computeBoundingSphere();
    const wm = new THREE.Mesh(wg, waterMat);
    wm.receiveShadow = false;
    group.add(wm);
  }

  const batches = new Map<string, Batch>();
  const batch = (key: string, geo: () => THREE.BufferGeometry, mat: () => THREE.Material) => {
    let b = batches.get(key);
    if (!b) batches.set(key, (b = { geo: geo(), mat: mat(), items: [] }));
    b.mat.userData.batch = key; // le stagioni ricolorano chiome, coni, ciuffi e cespugli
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
  const textured = (map: THREE.Texture) => () => std('#ffffff', { map });
  const T = { bark: barkTex(), leaf: leafTex(), needle: needleTex(), rock: rockTex(), strata: strataTex(), wood: woodTex() };
  const trunk = batch('tronco', () => new THREE.CylinderGeometry(0.1, 0.16, 1, 5), textured(T.bark));
  const crown = batch('chioma', () => new THREE.IcosahedronGeometry(0.72, 0), textured(T.leaf));
  const cone = batch('cono', () => new THREE.ConeGeometry(0.7, 1.5, 6), textured(T.needle));
  const rock = batch('roccia', () => new THREE.DodecahedronGeometry(0.55, 0), textured(T.rock));
  const box = batch('cubo', () => new THREE.BoxGeometry(1, 1, 1), white);
  const stone = batch('pietra', () => new THREE.BoxGeometry(1, 1, 1), textured(T.rock));
  const cliff = batch('rupe', () => new THREE.BoxGeometry(1, 1, 1), textured(T.strata));
  const wood = batch('legno', () => new THREE.BoxGeometry(1, 1, 1), textured(T.wood));
  const tuft = batch('ciuffo', () => new THREE.ConeGeometry(0.05, 0.24, 3), white);
  const bush = batch('cespuglio', () => new THREE.IcosahedronGeometry(0.32, 0), white);
  const tiny = batch('piccolo', () => new THREE.OctahedronGeometry(0.08, 0), () => std('#ffffff', { emissive: '#222222' }));
  const stick = batch('canna', () => new THREE.CylinderGeometry(0.025, 0.03, 1, 3), white);
  const mush = batch('fungo', () => new THREE.ConeGeometry(0.12, 0.1, 6), () => std('#ffffff', { emissive: '#3a1010' }));

  const isObj = (x: number, y: number, o: number) => x >= 0 && y >= 0 && x < d.w && y < d.h && d.obj[y * d.w + x] === o;

  for (let y = 0; y < d.h; y++)
    for (let x = 0; x < d.w; x++) {
      const i = y * d.w + x;
      const o = d.obj[i];
      // ciuffi d'erba in rilievo sui prati liberi
      if (!o && d.ground[i] === G.ERBA && rnd() < 0.3) {
        const reg0 = REGIONS[REGION_IDS[d.region[i]] ?? 'prati'];
        for (let k = 0; k < 3; k++) put(tuft, x + 0.15 + rnd() * 0.7, 0.1, y + 0.15 + rnd() * 0.7, (rnd() - 0.5) * 0.4, rnd() * 3, (rnd() - 0.5) * 0.4, 1, 0.7 + rnd() * 0.6, 1, reg0.grass, 0.95 + rnd() * 0.35);
      }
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
          put(crown, cx, 1.35 * s, cz, rnd(), ry, rnd(), s * (0.85 + rnd() * 0.15), s * 0.85, s * (0.85 + rnd() * 0.15), leaf, 0.85 + rnd() * 0.3);
          break;
        }
        case O.ABETE:
          put(trunk, cx, 0.3 * s, cz, 0, ry, 0, s * 0.8, s * 0.6, s * 0.8, '#4a3020');
          put(cone, cx, 1.2 * s, cz, 0, ry, 0, s, s * 1.15, s, '#24442a', 0.8 + rnd() * 0.35);
          put(cone, cx, 1.95 * s, cz, 0, ry + 0.5, 0, s * 0.65, s * 0.7, s * 0.65, '#2c5232', 0.8 + rnd() * 0.3);
          break;
        case O.SECCO:
          put(trunk, cx, 0.8 * s, cz, (rnd() - 0.5) * 0.25, ry, (rnd() - 0.5) * 0.25, s * 0.7, s * 1.6, s * 0.7, '#4d4338', 0.8 + rnd() * 0.3);
          // i rami partono dal tronco: la loro base è infilata nel fusto, non sospesa accanto
          for (const [yb, rz, sw, sl] of [[1.15, 0.9, 0.35, 0.7], [0.9, -0.8, 0.3, 0.55]] as const) {
            const half = s * sl * 0.5;
            const dxr = -Math.sin(rz) * Math.cos(ry);
            const dzr = Math.sin(rz) * Math.sin(ry);
            const dyr = Math.cos(rz);
            put(trunk, cx + dxr * half * 0.85, yb * s + dyr * half * 0.85, cz + dzr * half * 0.85, 0, ry, rz, s * sw, s * sl, s * sw, '#4d4338');
          }
          break;
        case O.ROCCIA: {
          const c = reg === 'cenere' ? '#4a403a' : reg === 'cimitero' ? '#6a6a70' : reg === 'dune' ? '#a8865a' : reg === 'gelo' ? '#8a96a4' : reg === 'selva' ? '#4e4660' : '#77756c';
          put(rock, cx, 0.3 * s, cz, rnd() * 3, ry, rnd() * 3, s * 1.1, s * 0.8, s, c, 0.8 + rnd() * 0.3);
          break;
        }
        case O.LAPIDE:
          put(stone, x + 0.5, 0.32, y + 0.5, (rnd() - 0.5) * 0.25, (rnd() - 0.5) * 0.4, (rnd() - 0.5) * 0.2, 0.5, 0.64, 0.14, '#8a8a90', 0.75 + rnd() * 0.3);
          put(stone, x + 0.5, 0.02, y + 0.78, 0, 0, 0, 0.5, 0.04, 0.5, '#4a4636');
          break;
        case O.ROVINA: {
          const hgt = 0.6 + rnd() * 1.6;
          put(stone, x + 0.5, hgt / 2, y + 0.5, 0, (rnd() - 0.5) * 0.2, 0, 0.8, hgt, 0.8, '#7c776a', 0.75 + rnd() * 0.3);
          break;
        }
        case O.RECINTO: {
          // un palo per casella; le traverse vanno verso ogni recinto vicino, anche in obliquo
          // (in diagonale solo se nessun lato dritto chiude già l'angolo: niente triangoli)
          const F = (dx: number, dy: number) => isObj(x + dx, y + dy, O.RECINTO);
          const links: [number, number][] = [];
          if (F(1, 0)) links.push([1, 0]);
          if (F(0, 1)) links.push([0, 1]);
          if (F(1, 1) && !F(1, 0) && !F(0, 1)) links.push([1, 1]);
          if (F(-1, 1) && !F(-1, 0) && !F(0, 1)) links.push([-1, 1]);
          const lone = !links.length && !F(-1, 0) && !F(0, -1) && !F(-1, -1) && !F(1, -1);
          if (lone) links.push([0.5, 0]);
          for (const [dx, dy] of links) {
            const len = Math.hypot(dx, dy);
            const ang = -Math.atan2(dy, dx);
            const mx = x + 0.5 + (lone ? 0 : dx / 2);
            const mz = y + 0.5 + (lone ? 0 : dy / 2);
            const l = lone ? 1 : len + 0.04;
            put(wood, mx, 0.42, mz, 0, ang, 0, l, 0.08, 0.06, '#7a5a38');
            put(wood, mx, 0.22, mz, 0, ang, 0, l, 0.08, 0.06, '#6e5032');
          }
          put(wood, x + 0.5, 0.3, y + 0.5, 0, Math.PI / 4, 0, 0.12, 0.6, 0.12, '#5e4228');
          put(wood, x + 0.5, 0.62, y + 0.5, 0, Math.PI / 4, 0, 0.16, 0.05, 0.16, '#4e3620');
          break;
        }
        case O.RUPE: {
          const edge = !isObj(x - 1, y, O.RUPE) || !isObj(x + 1, y, O.RUPE) || !isObj(x, y - 1, O.RUPE) || !isObj(x, y + 1, O.RUPE);
          const c = reg === 'cenere' ? '#5a4a42' : reg === 'cimitero' ? '#555560' : reg === 'palude' ? '#4a4e44' : reg === 'dune' ? '#a07a4e' : reg === 'gelo' ? '#7a8898' : reg === 'selva' ? '#463e58' : '#66625a';
          const hgt = edge ? 1.4 + rnd() * 0.9 : 2 + rnd() * 0.6;
          put(cliff, x + 0.5, hgt / 2, y + 0.5, 0, 0, 0, 1.02, hgt, 1.02, c, 0.85 + rnd() * 0.25);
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
        case O.CACTUS: {
          // fusto a costole con due bracci che salgono e un fiore in cima
          const g = '#4a7a3a';
          const h = 1.1 + rnd() * 0.6;
          put(stick, cx, h / 2, cz, 0, ry, 0, 6, h, 6, g, 0.85 + rnd() * 0.25);
          put(stick, cx, h / 2, cz, 0, ry + 0.5, 0, 6.6, h * 0.96, 3, shade(g, 0.8));
          for (const sd of [-1, 1]) {
            if (rnd() < 0.25) continue;
            const ay = h * (0.35 + rnd() * 0.25);
            put(stick, cx + sd * 0.18, ay, cz, 0, 0, Math.PI / 2, 4, 0.22, 4, g, 0.9);
            put(stick, cx + sd * 0.28, ay + 0.2, cz, 0, 0, 0, 4, 0.42, 4, g, 0.9);
          }
          put(tiny, cx, h + 0.03, cz, 0, ry, 0, 1.2, 1.2, 1.2, rnd() < 0.5 ? '#ff6a8a' : '#ffd23f', 1.2);
          break;
        }
        case O.PINO_NEVE:
          put(trunk, cx, 0.3 * s, cz, 0, ry, 0, s * 0.8, s * 0.6, s * 0.8, '#4a3a2a');
          put(cone, cx, 1.2 * s, cz, 0, ry, 0, s, s * 1.15, s, '#2a4a46', 0.8 + rnd() * 0.3);
          put(cone, cx, 1.42 * s, cz, 0, ry, 0, s * 0.78, s * 0.5, s * 0.78, '#eef4fa', 1.05);
          put(cone, cx, 1.95 * s, cz, 0, ry + 0.5, 0, s * 0.65, s * 0.7, s * 0.65, '#30524c', 0.85);
          put(cone, cx, 2.12 * s, cz, 0, ry + 0.5, 0, s * 0.45, s * 0.34, s * 0.45, '#f4f8fc', 1.1);
          break;
        case O.GHIACCIOLO:
          // grappolo di cristalli di ghiaccio che spuntano dal terreno in angoli diversi
          for (let k = 0; k < 4; k++) {
            const h = 0.5 + rnd() * 1.1;
            const a = rnd() * Math.PI * 2;
            const tilt = (rnd() - 0.5) * 0.6;
            put(cone, cx + Math.cos(a) * 0.18 * (k ? 1 : 0), h * 0.45, cz + Math.sin(a) * 0.18 * (k ? 1 : 0), tilt, a, -tilt, 0.18 + rnd() * 0.08, h * 0.62, 0.18 + rnd() * 0.08, '#bfe8ff', 1.25);
          }
          break;
        case O.FUNGO_GIGANTE: {
          // gambo chiaro, cappello largo con le macchie che brillano
          const h = (1.2 + rnd() * 0.8) * s;
          const cap = rnd() < 0.5 ? '#7a3a9a' : '#3a6a9a';
          put(trunk, cx, h / 2, cz, (rnd() - 0.5) * 0.15, ry, (rnd() - 0.5) * 0.15, s * 1.6, h, s * 1.6, '#e0d4c4', 0.9);
          put(crown, cx, h, cz, 0, ry, 0, s * 1.35, s * 0.38, s * 1.35, cap, 0.9 + rnd() * 0.2);
          for (let k = 0; k < 4; k++) {
            const a = rnd() * Math.PI * 2;
            put(tiny, cx + Math.cos(a) * 0.55 * s, h + 0.18 * s, cz + Math.sin(a) * 0.55 * s, 0, a, 0, 1.3, 0.8, 1.3, '#7dffb0', 1.6);
          }
          break;
        }
        case O.CUMULO:
          put(bush, cx, 0.1, cz, 0, ry, 0, s * 1.5, s * 0.45, s * 1.3, '#f2f6fa', 1);
          if (rnd() < 0.5) put(bush, cx + 0.2, 0.08, cz - 0.15, 0, ry, 0, s * 0.8, s * 0.3, s * 0.8, '#e6eef6', 1);
          break;
        case O.SPORE:
          for (let k = 0; k < 5; k++) put(tiny, x + 0.15 + rnd() * 0.7, 0.06 + rnd() * 0.5, y + 0.15 + rnd() * 0.7, rnd() * 3, rnd() * 3, 0, 0.6, 0.6, 0.6, rnd() < 0.6 ? '#7dffb0' : '#c88aff', 1.8);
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

  const lamps: OverworldScene['lamps'] = [];
  const houseFades: OverworldScene['houses'] = [];
  // case: muri, tetto a due falde, porta e comignolo
  const smoke: OverworldScene['smoke'] = [];
  /**
   * Lanterna di ferro attorno a una fiamma: base, coperchio, quattro montanti e l'anello in cima.
   * `hang` = quota della trave/del soffitto da cui pende con una catenella; senza, la lanterna
   * poggia sul supporto che le sta sotto (palo, mensola). Restituisce la quota del suo anello.
   */
  const lantern = (x: number, y: number, z: number, color: string, scale = 0.7, hang?: number) => {
    const f = flame(color);
    f.scale.setScalar(scale);
    f.position.set(x, y, z);
    group.add(f);
    lamps.push({ x, z, flame: f });
    const hh = 0.26 * scale;
    const w = 0.1 + scale * 0.1;
    const y0 = y - hh / 2 - 0.03;
    const y1 = y + hh / 2 + 0.02;
    put(box, x, y0, z, 0, 0, 0, w, 0.03, w, '#2a2622');
    put(box, x, y1, z, 0, Math.PI / 4, 0, w * 0.95, 0.035, w * 0.95, '#2a2622');
    put(box, x, y1 + 0.04, z, 0, Math.PI / 4, 0, w * 0.5, 0.05, w * 0.5, '#2a2622');
    for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) put(box, x + (ox * w) / 2.2, (y0 + y1) / 2, z + (oz * w) / 2.2, 0, 0, 0, 0.018, y1 - y0, 0.018, '#2a2622');
    const top = y1 + 0.065;
    put(stick, x, top + 0.02, z, Math.PI / 2, 0, 0, 1.2, 0.05, 1.2, '#2a2622');
    if (hang !== undefined && hang > top + 0.02) put(stick, x, (top + hang) / 2, z, 0, 0, 0, 0.5, hang - top, 0.5, '#2a2622');
    return top;
  };
  const plaster = plasterTex();
  const shingles = shingleTex();
  const rockWall = T.rock;
  const cyl = batch('cilindro', () => new THREE.CylinderGeometry(0.5, 0.5, 1, 8), white);
  const ball = batch('sfera', () => new THREE.IcosahedronGeometry(0.5, 1), white);
  const glowB = batch('luce', () => new THREE.IcosahedronGeometry(0.5, 1), () => new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }));
  const wallTex = (style: string, w: number, h: number) => {
    const base = style === 'pietra' ? rockWall : style === 'legno' ? T.wood : plaster;
    const t = base.clone();
    t.needsUpdate = true;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(Math.max(1, Math.round(w / 1.6)), Math.max(1, Math.round(h / 1.5)));
    return t;
  };
  /** merce sopra banchi e scaffali, diversa per ogni bottega */
  const goods = (shop: string, x: number, y: number, z: number, len: number, along: boolean, k: number) => {
    const n = Math.max(2, Math.floor(len / 0.32));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n - 0.5;
      const gx = along ? x + t * len : x;
      const gz = along ? z : z + t * len;
      const r = (i * 7 + k * 3) % 5;
      switch (shop) {
        case 'erboristeria': {
          const c = ['#7dff9a', '#ff5d73', '#7fd6ff', '#ffd166', '#c77dff'][r];
          put(cyl, gx, y + 0.08, gz, 0, 0, 0, 0.11, 0.16, 0.11, c, 0.8);
          put(glowB, gx, y + 0.11, gz, 0, 0, 0, 0.07, 0.07, 0.07, c, 1.2);
          put(cyl, gx, y + 0.18, gz, 0, 0, 0, 0.04, 0.06, 0.04, '#c8a878');
          break;
        }
        case 'fabbro':
        case 'maestro':
          if (r % 2) put(box, gx, y + 0.025, gz, 0, along ? 0 : Math.PI / 2, 0, 0.26, 0.05, 0.1, '#9aa0aa', 1.1);
          else put(box, gx, y + 0.06, gz, 0, r, 0, 0.14, 0.12, 0.14, '#5a5a62');
          break;
        case 'emporio':
          put(r % 2 ? wood : box, gx, y + 0.09, gz, 0, r * 0.4, 0, 0.18, 0.18, 0.18, r % 2 ? '#8a6a3a' : '#d8c8a0');
          break;
        case 'sarto':
          put(box, gx, y + 0.04, gz, 0, r * 0.2, 0, 0.24, 0.08, 0.18, ['#e0779f', '#7fd6ff', '#f2e6c8', '#8a3a6a', '#ffd166'][r]);
          break;
        case 'taverna':
          put(cyl, gx, y + 0.08, gz, 0, 0, 0, 0.1, 0.16, 0.1, '#c9a227');
          put(cyl, gx, y + 0.17, gz, 0, 0, 0, 0.1, 0.03, 0.1, '#f8f0d8', 1.1);
          break;
        case 'galleria':
          put(box, gx, y + 0.12, gz, -0.15, along ? 0 : Math.PI / 2, 0, 0.24, 0.24, 0.03, ['#7fd6ff', '#e0779f', '#ffd166', '#7dff9a', '#c77dff'][r], 0.9);
          break;
        case 'falegname':
          put(wood, gx, y + 0.05, gz, 0, r * 0.5, 0, 0.26, 0.1, 0.12, '#a87a48');
          break;
        default:
          put(box, gx, y + 0.015, gz, 0, r * 0.3, 0, 0.22, 0.03, 0.3, '#f2ead8');
      }
    }
  };
  /** un mobile dentro la bottega aperta */
  const shopFurn = (shop: string, f: NonNullable<OverworldData['houses'][number]['furn']>[number], door: number, accent: string) => {
    const fx = f.x + f.w / 2;
    const fz = f.y + f.h / 2;
    const along = f.w >= f.h;
    const len = (along ? f.w : f.h) - 0.1;
    const dep = (along ? f.h : f.w) - 0.25;
    const front = door === 0 ? 1 : -1;
    switch (f.kind) {
      case 'banco': {
        // bancone: corpo di assi, piano più largo, pannelli e una striscia del colore della bottega
        put(wood, fx, 0.42, fz, 0, along ? 0 : Math.PI / 2, 0, len, 0.84, dep * 0.8, '#6a4428');
        put(wood, fx, 0.88, fz, 0, along ? 0 : Math.PI / 2, 0, len + 0.12, 0.08, dep + 0.05, '#8a5a32');
        put(box, fx, 0.62, fz + front * (dep * 0.4 + 0.01), 0, 0, 0, len - 0.1, 0.07, 0.02, accent, 0.85);
        for (let i = 0; i <= Math.round(len); i++) put(wood, f.x + 0.05 + (i / Math.max(1, Math.round(len))) * (len - 0.1) + 0.05, 0.42, fz + front * (dep * 0.4 + 0.015), 0, 0, 0, 0.06, 0.8, 0.03, '#4a2e18');
        goods(shop, fx, 0.92, fz, len * 0.7, along, 1);
        if (shop !== 'municipio') {
          // la bilancia o la cassa dei soldi, a un capo del banco
          put(box, f.x + len - 0.2, 1.0, fz, 0, 0.3, 0, 0.22, 0.14, 0.16, '#c9a24a', 1.1);
        }
        break;
      }
      case 'scaffale': {
        // scaffale contro il muro di fondo: fianchi, tre ripiani carichi
        const z = door === 0 ? f.y + 0.3 : f.y + f.h - 0.3;
        put(wood, fx, 0.9, z - front * 0.12, 0, 0, 0, f.w - 0.1, 1.8, 0.06, '#4a2e18');
        for (const sx of [-1, 1]) put(wood, fx + (sx * (f.w - 0.12)) / 2, 0.9, z, 0, 0, 0, 0.07, 1.8, 0.38, '#5a3a20');
        for (let i = 0; i < 3; i++) {
          const yy = 0.35 + i * 0.55;
          put(wood, fx, yy, z, 0, 0, 0, f.w - 0.12, 0.05, 0.38, '#7a5030');
          goods(shop, fx, yy + 0.025, z, f.w - 0.3, true, i + f.x);
        }
        break;
      }
      case 'tavolo': {
        // tavolo delle mappe del municipio: gambe, piano, la mappa stesa e le candele
        put(wood, fx, 0.74, fz, 0, 0, 0, f.w - 0.2, 0.08, f.h - 0.2, '#7a4e2a');
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(wood, fx + sx * (f.w / 2 - 0.25), 0.36, fz + sz * (f.h / 2 - 0.25), 0, 0, 0, 0.1, 0.72, 0.1, '#4a2e18');
        put(box, fx, 0.79, fz, 0, 0.04, 0, f.w - 0.6, 0.01, f.h - 0.5, '#e8d8b0');
        for (let i = 0; i < 6; i++) put(box, fx - 0.8 + i * 0.32, 0.8, fz - 0.2 + ((i * 3) % 4) * 0.12, 0, i, 0, 0.18, 0.012, 0.06, ['#6a8a5a', '#4a6a8a', '#8a5a3a'][i % 3]);
        for (const sx of [-1, 1]) {
          put(cyl, fx + sx * (f.w / 2 - 0.4), 0.86, fz - f.h / 2 + 0.4, 0, 0, 0, 0.06, 0.16, 0.06, '#f2ead8');
          put(glowB, fx + sx * (f.w / 2 - 0.4), 0.98, fz - f.h / 2 + 0.4, 0, 0, 0, 0.05, 0.08, 0.05, '#ffcf6a', 1.4);
        }
        break;
      }
      case 'camino': {
        // camino di pietra contro il muro di fondo: bocca annerita, ciocchi, fuoco vivo, mensola con boccali
        const z = f.y + 0.28;
        put(stone, fx, 0.8, z, 0, 0, 0, f.w - 0.3, 1.6, 0.62, '#7a7066');
        put(stone, fx, 2.1, z - 0.06, 0, 0, 0, f.w * 0.45, 1.1, 0.5, '#6a6058');
        put(box, fx, 0.48, z + 0.32, 0, 0, 0, f.w * 0.48, 0.78, 0.02, '#140c08');
        put(stone, fx, 0.06, z + 0.5, 0, 0, 0, f.w - 0.1, 0.12, 0.4, '#5a524a');
        put(wood, fx, 1.62, z + 0.12, 0, 0, 0, f.w + 0.1, 0.12, 0.85, '#5a3a20');
        for (const [ox, rz] of [[-0.18, 0.2], [0.16, -0.25], [0, 0]] as const) put(cyl, fx + ox, 0.18 + (ox === 0 ? 0.1 : 0), z + 0.22, 0, 0, Math.PI / 2 + rz, 0.13, 0.62, 0.13, '#4a2e18');
        put(glowB, fx, 0.22, z + 0.26, 0, 0, 0, 0.95, 0.2, 0.36, '#ff6a1a', 1.8);
        // bagliore del fuoco sulla bocca del camino e sul pavimento davanti
        put(glowB, fx, 0.5, z + 0.3, 0, 0, 0, 1.0, 0.7, 0.05, '#ff8a2a', 0.9);
        put(box, fx, 0.015, z + 0.95, 0, 0, 0, 1.8, 0.01, 0.9, '#ff9a3a', 0.55);
        for (const ox of [-0.3, 0, 0.3]) {
          const fl = flame(ox === 0 ? '#ffb030' : '#ff7a1a');
          fl.scale.setScalar(ox === 0 ? 3.4 : 2.6);
          fl.position.set(fx + ox, 0.55 + (ox === 0 ? 0.1 : 0), z + 0.3);
          group.add(fl);
          lamps.push({ x: fl.position.x, z: fl.position.z, flame: fl });
        }
        // sulla mensola: boccali, una candela e un piatto appeso
        for (let i = 0; i < 3; i++) put(cyl, fx - 0.7 + i * 0.18, 1.76, z + 0.15, 0, 0, 0, 0.1, 0.16, 0.1, '#c9a227');
        put(cyl, fx + 0.75, 1.8, z + 0.15, 0, 0, 0, 0.06, 0.22, 0.06, '#f2ead8');
        put(glowB, fx + 0.75, 1.95, z + 0.15, 0, 0, 0, 0.05, 0.08, 0.05, '#ffcf6a', 1.4);
        put(cyl, fx, 2.2, z + 0.2, Math.PI / 2, 0, 0, 0.42, 0.03, 0.42, '#e8dcc0');
        smoke.push({ x: fx, y: 3.6, z: z - 0.1, color: '#9a928a' });
        break;
      }
      case 'tavola': {
        // tavolo apparecchiato: piatti, boccali di sidro con la schiuma, pane e una candela
        put(wood, fx, 0.7, fz, 0, 0, 0, f.w - 0.15, 0.08, f.h - 0.2, '#7a4e2a');
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(wood, fx + sx * (f.w / 2 - 0.2), 0.34, fz + sz * (f.h / 2 - 0.2), 0, 0, 0, 0.08, 0.68, 0.08, '#4a2e18');
        for (const sx of [-1, 1]) {
          put(cyl, fx + sx * 0.5, 0.755, fz, 0, 0, 0, 0.34, 0.025, 0.34, '#efe6d2');
          put(cyl, fx + sx * 0.5, 0.78, fz, 0, 0, 0, 0.2, 0.03, 0.2, ['#b85a2a', '#8a6a3a'][(f.x + (sx > 0 ? 1 : 0)) % 2]);
          put(cyl, fx + sx * 0.5, 0.84, fz - 0.24, 0, 0, 0, 0.1, 0.17, 0.1, '#c9a227');
          put(cyl, fx + sx * 0.5, 0.93, fz - 0.24, 0, 0, 0, 0.1, 0.03, 0.1, '#f8f0d8', 1.1);
        }
        put(ball, fx, 0.8, fz + 0.18, 0, 0.4, 0, 0.26, 0.14, 0.18, '#c8904a');
        put(cyl, fx, 0.84, fz - 0.05, 0, 0, 0, 0.05, 0.18, 0.05, '#f2ead8');
        put(glowB, fx, 0.97, fz - 0.05, 0, 0, 0, 0.05, 0.08, 0.05, '#ffcf6a', 1.4);
        break;
      }
      case 'sedia':
      case 'sgabello': {
        const face = f.face ?? 0;
        const sx = Math.sin(face);
        const sz = Math.cos(face);
        if (f.kind === 'sgabello') {
          put(cyl, fx, 0.56, fz, 0, 0, 0, 0.36, 0.06, 0.36, '#8a5a32');
          for (let i = 0; i < 3; i++) put(wood, fx + Math.cos(i * 2.1) * 0.12, 0.28, fz + Math.sin(i * 2.1) * 0.12, 0, 0, 0, 0.05, 0.56, 0.05, '#4a2e18');
        } else {
          // sedia di legno con lo schienale dalla parte opposta a dove si guarda
          put(wood, fx, 0.42, fz, 0, face, 0, 0.44, 0.06, 0.44, '#8a5a32');
          for (const a of [-1, 1]) for (const b2 of [-1, 1]) put(wood, fx + a * 0.18, 0.21, fz + b2 * 0.18, 0, 0, 0, 0.05, 0.42, 0.05, '#4a2e18');
          put(wood, fx - sx * 0.2, 0.74, fz - sz * 0.2, 0, face, 0, 0.44, 0.6, 0.05, '#7a4e2a');
          put(wood, fx - sx * 0.2, 0.98, fz - sz * 0.2, 0, face, 0, 0.5, 0.07, 0.07, '#5a3a20');
        }
        break;
      }
      case 'letto': {
        // letto delle stanze: testiera, materasso, cuscino e coperta a quadri
        const z0 = f.y;
        put(wood, fx, 0.22, fz, 0, 0, 0, f.w - 0.12, 0.3, f.h - 0.15, '#5a3a20');
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(wood, fx + sx * (f.w / 2 - 0.12), 0.05, fz + sz * (f.h / 2 - 0.13), 0, 0, 0, 0.08, 0.1, 0.08, '#3a2414');
        put(box, fx, 0.42, fz + 0.05, 0, 0, 0, f.w - 0.2, 0.14, f.h - 0.3, '#efe8da');
        put(box, fx, 0.5, fz + 0.3, 0, 0, 0, f.w - 0.16, 0.08, f.h * 0.55, f.x % 2 ? '#8a3a3a' : '#3a5a8a');
        for (let i = 0; i < 3; i++) put(box, fx, 0.545, fz + 0.05 + i * 0.3, 0, 0, 0, f.w - 0.15, 0.01, 0.06, '#e8d8b0');
        put(box, fx, 0.55, z0 + 0.35, 0, 0, 0, f.w - 0.35, 0.12, 0.3, '#ffffff');
        put(wood, fx, 0.6, z0 + 0.1, 0, 0, 0, f.w - 0.05, 0.9, 0.1, '#4a2e18');
        break;
      }
      case 'botti': {
        // botti di sidro sdraiate sul cavalletto, con la spina d'ottone
        for (let i = 0; i < f.w; i++) {
          const bx = f.x + 0.5 + i;
          put(wood, bx, 0.12, fz, 0, 0, 0, 0.7, 0.24, 0.6, '#4a2e18');
          put(cyl, bx, 0.55, fz, Math.PI / 2, 0, 0, 0.62, 0.8, 0.62, '#7a5030');
          for (const dz of [-0.28, 0.28]) put(cyl, bx, 0.55, fz + dz, Math.PI / 2, 0, 0, 0.65, 0.05, 0.65, '#3a3a40');
          put(cyl, bx, 0.45, fz + 0.43, Math.PI / 2, 0, 0, 0.06, 0.12, 0.06, '#c9a24a');
        }
        break;
      }
      case 'bersaglio': {
        // bersaglio delle freccette appeso al muro, con le freccette piantate
        // il muro della locanda è a 0,3 caselle oltre il mobile: la tavola ci sta appesa contro
        const wallX = f.x + f.w + 0.3;
        const x = wallX - 0.1;
        put(wood, wallX - 0.025, 1.3, fz, 0, 0, 0, 0.05, 0.9, 0.9, '#3a2414');
        const rings = ['#1a1a1a', '#e8dcc0', '#c0302a', '#2a7a3a', '#c0302a'];
        rings.forEach((c, i) => put(cyl, wallX - 0.05 - (0.04 + i * 0.006) / 2, 1.3, fz, 0, 0, Math.PI / 2, 0.72 - i * 0.14, 0.04 + i * 0.006, 0.72 - i * 0.14, c));
        for (const [dy, dz] of [[0.05, -0.08], [-0.12, 0.1], [0.18, 0.15]] as const) put(stick, x - 0.08, 1.3 + dy, fz + dz, 0, 0, Math.PI / 2, 1, 0.2, 1, '#ffd166');
        put(box, wallX - 0.01, 0.62, fz, 0, 0, 0, 0.02, 0.25, 0.35, '#2a2a2a');
        put(box, wallX - 0.03, 0.47, fz, 0, 0, 0, 0.05, 0.04, 0.3, '#5a3a20');
        break;
      }
      case 'fornello': {
        // fornello di mattoni con la pentola che bolle
        put(stone, fx, 0.45, fz, 0, 0, 0, f.w - 0.15, 0.9, f.h - 0.2, '#8a5a4a');
        put(box, fx + 0.36, 0.3, fz, 0, 0, 0, 0.02, 0.3, 0.5, '#140c08');
        put(glowB, fx + 0.37, 0.25, fz, 0, 0, 0, 0.04, 0.16, 0.36, '#ff7a1a', 1.5);
        put(cyl, fx, 1.05, fz - 0.35, 0, 0, 0, 0.42, 0.3, 0.42, '#2a2a30');
        put(glowB, fx, 1.2, fz - 0.35, 0, 0, 0, 0.34, 0.03, 0.34, '#e8c890', 0.9);
        put(cyl, fx, 0.95, fz + 0.4, 0, 0, 0, 0.36, 0.1, 0.36, '#3a3a40');
        smoke.push({ x: fx, y: 1.4, z: fz - 0.35, color: '#e8e4dc' });
        break;
      }
      case 'paravento': {
        // paravento a tre ante di legno e tela: separa l'angolo delle stanze
        for (let i = 0; i < f.h; i++) {
          const z = f.y + 0.5 + i;
          put(wood, fx, 0.85, z, 0, (i % 2 ? 0.25 : -0.25), 0, 0.06, 1.7, 0.9, '#5a3a20');
          put(box, fx + 0.035, 0.85, z, 0, (i % 2 ? 0.25 : -0.25), 0, 0.02, 1.4, 0.75, '#d8c8a0');
        }
        break;
      }
      case 'espositore': {
        const x = fx;
        const z = fz;
        switch (shop) {
          case 'fabbro':
          case 'maestro': {
            // rastrelliera con spade, asce e una lancia in piedi
            put(wood, x, 0.1, z, 0, 0, 0, 0.8, 0.12, 0.4, '#4a2e18');
            put(wood, x, 0.85, z - 0.045, 0, 0, 0, 0.8, 0.08, 0.07, '#5a3a20');
            for (const sx of [-1, 1]) put(wood, x + sx * 0.38, 0.5, z - 0.045, 0, 0, 0, 0.06, 0.8, 0.06, '#4a2e18');
            for (let i = 0; i < 3; i++) {
              const ox = -0.26 + i * 0.26;
              put(box, x + ox, 0.62, z, 0, 0, 0, 0.06, 0.95, 0.02, '#c8ccd4', 1.15);
              put(box, x + ox, 0.2, z, 0, 0, 0, 0.18, 0.04, 0.05, '#c9a24a');
              put(cyl, x + ox, 0.1, z, 0, 0, 0, 0.04, 0.16, 0.04, '#3a2414');
            }
            if (shop === 'maestro') {
              // manichino d'allenamento di paglia
              put(cyl, x, 0.55, z + 0.1, 0, 0, 0, 0.18, 0.5, 0.18, '#d8b868');
              put(ball, x, 0.95, z + 0.1, 0, 0, 0, 0.26, 0.26, 0.26, '#d8b868');
            }
            break;
          }
          case 'erboristeria': {
            // calderone che ribolle sul treppiede e un mazzo d'erbe appeso
            put(cyl, x, 0.32, z, 0, 0, 0, 0.55, 0.42, 0.55, '#2a2a30');
            put(glowB, x, 0.54, z, 0, 0, 0, 0.42, 0.06, 0.42, '#7dff9a', 1.2);
            for (let i = 0; i < 3; i++) put(stick, x + Math.cos(i * 2.1) * 0.3, 0.3, z + Math.sin(i * 2.1) * 0.3, Math.cos(i * 2.1) * 0.3, 0, -Math.sin(i * 2.1) * 0.3, 1.5, 0.6, 1.5, '#3a2414');
            for (let i = 0; i < 4; i++) {
              put(bush, x - 0.2 + i * 0.13, 1.3, z - 0.35, 0, i, 0, 0.18, 0.4, 0.18, i % 2 ? '#6a9a4a' : '#9ab84a');
              put(stick, x - 0.2 + i * 0.13, 1.48, z - 0.35, 0, 0, 0, 0.4, 0.17, 0.4, '#c8b080');
            }
            // la pertica delle erbe, appoggiata su due pali
            put(wood, x, 1.57, z - 0.35, 0, 0, 0, 0.86, 0.05, 0.05, '#3a2414');
            for (const sx of [-1, 1]) put(wood, x + sx * 0.4, 0.8, z - 0.35, 0, 0, 0, 0.05, 1.6, 0.05, '#3a2414');
            break;
          }
          case 'emporio':
          case 'taverna': {
            // botti con il cerchio di ferro e sacchi di farina
            for (const [ox, oz, s2] of [[-0.2, 0, 1], [0.22, 0.1, 0.85]]) {
              put(cyl, x + ox, 0.32 * s2, z + oz, 0, 0, 0, 0.4 * s2, 0.64 * s2, 0.4 * s2, '#7a5030');
              for (const yy of [0.14, 0.5]) put(cyl, x + ox, yy * s2, z + oz, 0, 0, 0, 0.42 * s2, 0.04, 0.42 * s2, '#3a3a40');
            }
            put(ball, x + 0.05, 0.12, z - 0.26, 0, 0, 0, 0.3, 0.24, 0.24, '#e8dcc0');
            break;
          }
          case 'sarto': {
            // manichino con l'abito e il rotolo di stoffa
            put(cyl, x, 0.08, z, 0, 0, 0, 0.3, 0.06, 0.3, '#3a2414');
            put(cyl, x, 0.5, z, 0, 0, 0, 0.04, 0.9, 0.04, '#3a2414');
            put(cyl, x, 0.75, z, 0, 0, 0, 0.3, 0.6, 0.24, accent);
            put(ball, x, 1.12, z, 0, 0, 0, 0.32, 0.2, 0.24, '#d8c8b0');
            put(cyl, x + 0.3, 0.2, z + 0.15, 0, 0, Math.PI / 2, 0.16, 0.5, 0.16, '#7fd6ff');
            break;
          }
          case 'galleria': {
            // cavalletto con un ritratto
            for (const sx of [-1, 1]) put(stick, x + sx * 0.18, 0.6, z, -0.1, 0, sx * 0.12, 1.4, 1.2, 1.4, '#5a3a20');
            put(wood, x, 0.85, z + 0.05, -0.12, 0, 0, 0.6, 0.72, 0.04, '#c9a24a');
            put(box, x, 0.85, z + 0.08, -0.12, 0, 0, 0.5, 0.6, 0.02, ['#7fd6ff', '#e0779f'][Math.round(x) % 2], 0.9);
            break;
          }
          case 'falegname': {
            // una sedia e un piccolo armadio finiti, in vendita
            put(wood, x, 0.6, z, 0, 0, 0, 0.6, 1.2, 0.45, '#8a5a32');
            put(wood, x, 0.6, z + 0.23, 0, 0, 0, 0.02, 1.1, 0.02, '#4a2e18');
            put(box, x + 0.06, 0.62, z + 0.235, 0, 0, 0, 0.05, 0.05, 0.02, '#c9a24a');
            break;
          }
          default: {
            // municipio: armatura del capitano su un supporto e lo stendardo del villaggio
            put(cyl, x, 0.06, z, 0, 0, 0, 0.36, 0.08, 0.36, '#4a4650');
            put(cyl, x, 0.3, z, 0, 0, 0, 0.06, 0.42, 0.06, '#3a2414');
            put(cyl, x, 0.75, z, 0, 0, 0, 0.32, 0.55, 0.26, '#9aa0aa');
            put(ball, x, 1.18, z, 0, 0, 0, 0.26, 0.28, 0.26, '#9aa0aa');
            put(box, x, 1.2, z + 0.12, 0, 0, 0, 0.16, 0.04, 0.02, '#1a1a20');
            put(box, x, 0.75, z + 0.14, 0, 0, 0, 0.1, 0.4, 0.02, accent);
          }
        }
        break;
      }
    }
  };
  for (const hs of d.houses) {
    const cx = hs.x + hs.w / 2;
    const cz = hs.y + hs.h / 2;
    const style = hs.style ?? 'graticcio';
    const wallH = (hs.floors ?? 1) > 1 ? 2.6 : hs.open ? 1.9 : 1.5;
    const along = hs.w >= hs.h;
    const span = (along ? hs.h : hs.w) + 0.4;
    const len = (along ? hs.w : hs.h) + 0.3;
    const rh = span * 0.32;
    const info = hs.shop ? houseShopInfo(hs.shop) : null;
    // prisma triangolare sdraiato, con lo spigolo in alto
    const rt = shingles.clone();
    rt.needsUpdate = true;
    rt.wrapS = rt.wrapT = THREE.RepeatWrapping;
    rt.repeat.set(2, Math.max(2, Math.round(Math.max(hs.w, hs.h) / 1.2)));
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 3, 1, false, Math.PI / 2), std(hs.roof, { map: rt }));
    roof.rotation.order = 'YXZ';
    roof.rotation.set(0, along ? 0 : Math.PI / 2, Math.PI / 2);
    roof.scale.set(rh, len, span / 1.732);
    roof.position.set(cx, wallH + rh * 0.5, cz);
    roof.castShadow = true;
    roof.userData.season = 'tetto';
    group.add(roof);
    if (hs.open) {
      // bottega aperta: quattro muri sottili con il varco della porta, tetto che si sbiadisce
      const T2 = 0.4;
      const wallM = std(hs.wall, { map: wallTex(style, hs.w, wallH) });
      const frontM = std(hs.wall, { map: wallTex(style, hs.w, wallH) });
      const meshes: THREE.Mesh[] = [];
      const top: THREE.Mesh[] = [roof];
      const seg = (x0: number, x1: number, z0: number, z1: number, m: THREE.Material, isTop: boolean) => {
        const w = x1 - x0;
        const dd = z1 - z0;
        if (w <= 0.01 || dd <= 0.01) return;
        const me = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, dd), m);
        me.position.set(x0 + w / 2, wallH / 2, z0 + dd / 2);
        me.castShadow = me.receiveShadow = true;
        group.add(me);
        (isTop ? top : meshes).push(me);
      };
      const nz0 = hs.y + 0.5 - T2 / 2;
      const sz0 = hs.y + hs.h - 0.5 - T2 / 2;
      const wx0 = hs.x + 0.5 - T2 / 2;
      const ex0 = hs.x + hs.w - 0.5 - T2 / 2;
      const gap0 = hs.x + Math.floor(hs.w / 2) - 1;
      const gap1 = gap0 + 3;
      // muro nord (in fondo per la camera) e muro sud (davanti: si sbiadisce quando sei dentro)
      for (const [z0, isSouth] of [[nz0, false], [sz0, true]] as [number, boolean][]) {
        const hasDoor = (hs.door === 0) === isSouth;
        const m = isSouth ? frontM : wallM;
        if (hasDoor) {
          seg(wx0, gap0, z0, z0 + T2, m, isSouth);
          seg(gap1, ex0 + T2, z0, z0 + T2, m, isSouth);
          // architrave sopra il varco
          const lintel = new THREE.Mesh(new THREE.BoxGeometry(gap1 - gap0, 0.4, T2), m);
          lintel.position.set((gap0 + gap1) / 2, wallH - 0.2, z0 + T2 / 2);
          group.add(lintel);
          (isSouth ? top : meshes).push(lintel);
        } else seg(wx0, ex0 + T2, z0, z0 + T2, m, isSouth);
      }
      seg(wx0, wx0 + T2, nz0 + T2, sz0, wallM, false);
      seg(ex0, ex0 + T2, nz0 + T2, sz0, wallM, false);
      // pilastri di legno agli angoli e ai lati del varco
      for (const [px, pz] of [[wx0, nz0], [ex0, nz0], [wx0, sz0], [ex0, sz0]]) put(wood, px + T2 / 2, wallH / 2, pz + T2 / 2, 0, 0, 0, 0.5, wallH + 0.04, 0.5, '#4a3020');
      const dz = hs.door === 0 ? sz0 + T2 / 2 : nz0 + T2 / 2;
      for (const px of [gap0, gap1]) put(wood, px, wallH / 2, dz, 0, 0, 0, 0.16, wallH, T2 + 0.1, '#3a2414');
      houseFades.push({ meshes, top, x0: hs.x - 0.5, x1: hs.x + hs.w + 0.5, z0: hs.y, z1: hs.y + hs.h, fade: 1, fadeTop: 1, open: true });
      // dentro: i mobili, una lanterna appesa e un tappeto
      const accent = info?.color ?? '#ffd166';
      for (const f of hs.furn ?? []) shopFurn(hs.shop ?? '', f, hs.door, accent);
      // lanterne appese con la catenella al tetto (niente travi di traverso: coprirebbero la bottega vista dall'alto)
      const hangY = wallH + 0.05;
      lantern(cx, wallH - 0.45, cz, accent, 0.6, hangY);
      if (hs.shop === 'taverna') {
        // la locanda è grande: lanterne appese sopra i tavoli
        for (const [lx, lz] of [[5, 7], [14, 7], [5, 4], [14, 4]]) lantern(hs.x + lx, wallH - 0.55, hs.y + lz, '#ffb766', 0.55, hangY);
      }
      put(box, cx, 0.012, (hs.door === 0 ? hs.y + hs.h - 2.2 : hs.y + 2.2), 0, 0, 0, Math.min(4, hs.w - 3), 0.01, 1.6, accent, 0.55);
    } else {
      // muri pieni (a graticcio, di pietra o di assi) con la texture ripetuta per lato, non stirata
      const walls = new THREE.Mesh(new THREE.BoxGeometry(hs.w - 0.1, wallH, hs.h - 0.1), std(hs.wall, { map: wallTex(style, Math.max(hs.w, hs.h), wallH) }));
      walls.position.set(cx, wallH / 2, cz);
      walls.castShadow = walls.receiveShadow = true;
      group.add(walls);
      houseFades.push({ meshes: [], top: [walls, roof], x0: hs.x - 0.5, x1: hs.x + hs.w + 0.5, z0: hs.y, z1: hs.y + hs.h, fade: 1, fadeTop: 1, open: false });
      const beamC = style === 'pietra' ? '#4a4650' : '#4a3020';
      for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]])
        put(style === 'pietra' ? stone : wood, cx + (ox * (hs.w - 0.1)) / 2, wallH / 2, cz + (oz * (hs.h - 0.1)) / 2, 0, 0, 0, 0.16, wallH + 0.02, 0.16, beamC);
      // due piani: una trave che segna il solaio e una seconda fila di finestre
      if ((hs.floors ?? 1) > 1) put(wood, cx, wallH * 0.5, hs.y + hs.h - 0.04, 0, 0, 0, hs.w - 0.05, 0.12, 0.06, '#4a3020');
      const doorX = hs.door === 1 ? hs.x + hs.w : hs.door === 3 ? hs.x : cx;
      const doorZ = hs.door === 0 ? hs.y + hs.h : hs.door === 2 ? hs.y : cz;
      put(wood, doorX, 0.45, doorZ, 0, hs.door % 2 ? Math.PI / 2 : 0, 0, 0.6, 0.9, 0.06, '#3a2414');
      const chx = cx + (along ? hs.w * 0.25 : 0.3);
      const chz = cz + (along ? -0.3 : hs.h * 0.25);
      put(stone, chx, wallH + rh * 0.9, chz, 0, 0, 0, 0.3, 0.9, 0.3, '#6a5a50');
      smoke.push({ x: chx, y: wallH + rh * 0.9 + 0.5, z: chz, color: '#b8b0a8' });
      // finestre illuminate con il davanzale, una o due file
      for (let fl = 0; fl < (hs.floors ?? 1); fl++)
        for (const side of [-1, 1]) {
          const wy = 0.95 + fl * 1.25;
          put(box, cx + side * (hs.w * 0.25), wy, hs.y + hs.h - 0.03, 0, 0, 0, 0.32, 0.3, 0.04, '#ffcf7a', 1.2);
          put(wood, cx + side * (hs.w * 0.25), wy - 0.19, hs.y + hs.h + 0.02, 0, 0, 0, 0.42, 0.05, 0.12, '#4a3020');
        }
      // orticello recintato davanti alla porta: file di cavoli e fiori, paletti
      if (hs.garden) {
        const gz = hs.door === 0 ? hs.y + hs.h + 0.6 : hs.y - 1.6;
        const gx0 = hs.x + 0.2;
        const gx1 = hs.x + Math.max(1.4, Math.floor(hs.w / 2) - 0.6);
        for (let gx = gx0; gx <= gx1; gx += 0.36) {
          put(bush, gx + 0.18, 0.12, gz + 0.3, 0, gx, 0, 0.42, 0.3, 0.42, '#5a8a3a');
          put(bush, gx + 0.18, 0.12, gz + 0.75, 0, gx, 0, 0.36, 0.3, 0.36, (Math.round(gx * 3) % 2) ? '#e0779f' : '#ffd166');
        }
        for (let gx = gx0; gx <= gx1 + 0.4; gx += 0.45) put(wood, gx, 0.18, gz + 1.05, 0, 0, 0, 0.06, 0.36, 0.06, '#6a4a2a');
        put(wood, (gx0 + gx1 + 0.4) / 2, 0.28, gz + 1.05, 0, 0, 0, gx1 - gx0 + 0.4, 0.05, 0.04, '#6a4a2a');
      }
    }
    if (hs.shop) {
      // bottega: tenda a strisce sopra la porta, insegna appesa a una trave e una lanterna
      const color = info!.color;
      const sgn = hs.door === 2 ? -1 : 1;
      const fz = hs.door === 2 ? hs.y : hs.y + hs.h;
      const dx = cx;
      // la faccia esterna del muro con la porta: le botteghe aperte hanno il muro mezza casella più indietro
      const wz = fz - sgn * (hs.open ? 0.3 : 0.05);
      // tenda a strisce: il bordo di dietro è inchiodato a un listello sul muro (sopra la porta),
      // il bordo davanti scende ed è retto da due tiranti di ferro che partono dal muro
      const tilt = 0.5;
      const depth = 0.75;
      const backY = wallH - (hs.open ? 0.24 : 0.1);
      const ty = backY - Math.sin(tilt) * depth * 0.5;
      const tz = wz + sgn * Math.cos(tilt) * depth * 0.5;
      for (let i = 0; i < 5; i++) {
        const ox = (i - 2) * 0.36;
        put(box, dx + ox, ty, tz, sgn * tilt, 0, 0, 0.36, 0.05, depth, i % 2 ? '#f2e6c8' : color, 0.9);
      }
      put(wood, dx, backY + 0.02, wz + sgn * 0.03, 0, 0, 0, 1.9, 0.08, 0.06, '#3a2414');
      // orlo a frange sul davanti
      const frontY = backY - Math.sin(tilt) * depth;
      const frontZ = wz + sgn * Math.cos(tilt) * depth;
      for (let i = 0; i < 9; i++) put(box, dx - 0.8 + i * 0.2, frontY - 0.05, frontZ, 0, 0, 0, 0.16, 0.1, 0.03, i % 2 ? '#f2e6c8' : color, 0.85);
      for (const sx of [-1, 1]) {
        const ay = backY - 0.7;
        const len = Math.hypot(frontZ - wz, frontY - 0.04 - ay);
        put(stick, dx + sx * 0.86, (ay + frontY - 0.04) / 2, (wz + frontZ) / 2, Math.atan2(frontZ - wz, frontY - 0.04 - ay), 0, 0, 0.6, len, 0.6, '#2a2622');
        put(box, dx + sx * 0.86, ay, wz + sgn * 0.02, 0, 0, 0, 0.06, 0.08, 0.04, '#2a2622');
      }
      // insegna: trave infilata nel muro con il saettone sotto, l'insegna appesa a due catenelle
      const sx = dx + (hs.open ? 2.2 : 1.05);
      const by = Math.min(1.9, wallH - 0.1);
      put(wood, sx, by, wz + sgn * 0.5, 0, 0, 0, 0.08, 0.08, 1.0, '#3a2414');
      put(wood, sx, by - 0.22, wz + sgn * 0.2, -sgn * Math.PI / 4, 0, 0, 0.06, 0.06, 0.58, '#3a2414');
      const signY = by - 0.36;
      put(wood, sx, signY, wz + sgn * 0.8, 0, 0, 0, 0.5, 0.4, 0.06, '#5a3a20');
      put(box, sx, signY, wz + sgn * 0.8 + sgn * 0.04, 0, 0, Math.PI / 4, 0.2, 0.2, 0.03, color, 1.6);
      put(wood, sx, by - 0.02, wz + sgn * 0.8, 0, 0, 0, 0.46, 0.05, 0.05, '#3a2414');
      for (const ox of [-0.18, 0.18]) put(stick, sx + ox, (signY + 0.2 + by - 0.04) / 2, wz + sgn * 0.8, 0, 0, 0, 0.5, by - 0.04 - signY - 0.2 + 0.02, 0.5, '#2a2622');
      // lanterna sul braccio di ferro piantato nel muro
      const lx = dx - (hs.open ? 2.2 : 1.1);
      const lz = wz + sgn * 0.32;
      const armY = 1.82;
      put(box, lx, armY, (wz + lz) / 2 + sgn * 0.02, 0, 0, 0, 0.04, 0.04, 0.36, '#2a2622');
      put(box, lx, armY - 0.12, wz + sgn * 0.02, 0, 0, 0, 0.08, 0.3, 0.04, '#2a2622');
      lantern(lx, 1.55, lz, color, 0.7, armY - 0.02);
      if (hs.shop === 'casa') {
        // giardinetto davanti a casa tua: fiori
        for (let i = 0; i < 6; i++) put(bush, hs.x + 0.4 + i * ((hs.w - 0.8) / 5), 0.18, fz + 0.55, 0, i, 0, 0.5, 0.45, 0.5, i % 2 ? '#e0779f' : '#ffd166');
      } else {
        // merce davanti alla bottega: casse e barili ai lati del varco
        put(wood, dx - 3, 0.22, fz + sgn * 0.6, 0, 0.3, 0, 0.45, 0.45, 0.45, '#6a4a2a');
        put(wood, dx - 3, 0.6, fz + sgn * 0.6, 0, 0.7, 0, 0.32, 0.32, 0.32, '#7a5a3a');
        put(cyl, dx + 3, 0.3, fz + sgn * 0.6, 0, 0, 0, 0.4, 0.6, 0.4, '#7a5030');
      }
    }
  }

  // lampioni del villaggio
  for (const l of d.lamps) {
    const x = l.x + 0.5;
    const z = l.y + 0.5;
    put(wood, x, 0.9, z, 0, 0, 0, 0.1, 1.8, 0.1, '#2a2622');
    put(wood, x, 1.85, z, 0, 0, 0, 0.28, 0.08, 0.28, '#2a2622');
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
      put(stone, x, 2.4, z, 0, 0.3, 0, 2.2, 4.8, 2.2, '#6e6a60');
      put(stone, x + 0.7, 5.1, z - 0.4, 0, 0.3, 0, 0.7, 0.8, 0.7, '#6e6a60');
      put(stone, x - 0.6, 5.0, z + 0.5, 0, 0.3, 0, 0.6, 0.6, 0.6, '#6e6a60');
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

  // edifici in cui si entra: case abbandonate, chiese e torri (si sbiadiscono come le case)
  const rockMap = T.rock;
  const stoneWall = (w: number, h: number, dd: number, color: string) => {
    const t = rockMap.clone();
    t.needsUpdate = true;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(Math.max(1, Math.round(Math.max(w, dd) / 1.2)), Math.max(1, Math.round(h / 1.2)));
    return new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), std(color, { map: t }));
  };
  const darkHole = new THREE.MeshBasicMaterial({ color: '#0a0606' });
  const glowM = (c: string) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  for (const b of d.buildings) {
    const cx = b.x + b.w / 2;
    const cz = b.y + b.h / 2;
    const fz = b.y + b.h;
    const meshes: THREE.Mesh[] = [];
    const add = (m: THREE.Mesh, x: number, y: number, z: number, fade = true) => {
      m.position.set(x, y, z);
      m.castShadow = m.receiveShadow = true;
      group.add(m);
      if (fade) meshes.push(m);
      return m;
    };
    if (b.kind === 'rovina') {
      // casa abbandonata: muri scrostati, tetto sfondato, travi annerite, finestre buie
      const wallH = 1.5;
      const wt = plaster.clone();
      wt.needsUpdate = true;
      wt.wrapS = wt.wrapT = THREE.RepeatWrapping;
      wt.repeat.set(Math.max(1, Math.round(b.w / 1.6)), 1);
      add(new THREE.Mesh(new THREE.BoxGeometry(b.w - 0.1, wallH, b.h - 0.1), std('#8a7a64', { map: wt })), cx, wallH / 2, cz);
      const rt = shingles.clone();
      rt.needsUpdate = true;
      rt.wrapS = rt.wrapT = THREE.RepeatWrapping;
      rt.repeat.set(2, 3);
      // metà tetto: l'altra metà è crollata e si vedono le travi
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 3, 1, false, Math.PI / 2), std('#4a3a30', { map: rt }));
      roof.rotation.order = 'YXZ';
      roof.rotation.set(0, 0, Math.PI / 2);
      const span = b.h + 0.4;
      const rh = span * 0.32;
      roof.scale.set(rh, b.w * 0.55, span / 1.732);
      add(roof, b.x + b.w * 0.3, wallH + rh * 0.5, cz);
      for (let i = 0; i < 4; i++) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, span * 0.62), std('#2a1c12'));
        beam.rotation.x = i % 2 ? 0.55 : -0.55;
        add(beam, b.x + b.w * 0.62 + i * 0.45, wallH + rh * 0.45, cz + (i % 2 ? -span * 0.2 : span * 0.2));
      }
      // fuliggine sopra le finestre, finestre e porta buie con le assi inchiodate
      for (const side of [-1, 1]) {
        add(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.05), darkHole), cx + side * (b.w * 0.28), 0.95, fz - 0.03, false);
        const plank = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.04), std('#5a4030'));
        plank.rotation.z = side * 0.5;
        add(plank, cx + side * (b.w * 0.28), 0.95, fz, false);
      }
      add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.0, 0.06), darkHole), cx, 0.5, fz - 0.02, false);
      put(stone, b.x - 0.3, 0.15, fz + 0.3, 0.4, 0.3, 0, 0.5, 0.3, 0.4, '#6a6058');
      put(stone, b.x + b.w + 0.2, 0.12, b.y + 0.5, 0.2, 1, 0.3, 0.4, 0.25, 0.4, '#6a6058');
    } else if (b.kind === 'chiesa') {
      // chiesa di pietra: navata, tetto spiovente di ardesia, campanile con la guglia, rosone acceso
      const naveH = 2.3;
      add(stoneWall(b.w - 0.2, naveH, b.h - 2.2, '#9a96a0'), cx, naveH / 2, cz + 1);
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 3, 1, false, Math.PI / 2), std('#3a3a4a'));
      roof.rotation.order = 'YXZ';
      roof.rotation.set(0, Math.PI / 2, Math.PI / 2);
      const span = b.w + 0.3;
      const rh = span * 0.42;
      roof.scale.set(rh, b.h - 1.9, span / 1.732);
      add(roof, cx, naveH + rh * 0.5, cz + 1);
      // campanile in fondo, con la cella campanaria aperta e la guglia
      const tw = 2;
      add(stoneWall(tw, 4.6, tw, '#8e8a94'), cx, 2.3, b.y + 1.1);
      add(new THREE.Mesh(new THREE.BoxGeometry(tw * 0.6, 0.7, tw + 0.02), darkHole), cx, 3.9, b.y + 1.1);
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.4, 8, 1, true), std('#c9a24a', { metalness: 0.6, roughness: 0.4, side: THREE.DoubleSide }));
      add(bell, cx, 3.9, b.y + 1.1, false);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(tw * 0.8, 2.4, 4), std('#3a3a4a'));
      spire.rotation.y = Math.PI / 4;
      add(spire, cx, 4.6 + 1.2, b.y + 1.1);
      add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), std('#c9a24a', { metalness: 0.7 })), cx, 7.3, b.y + 1.1);
      add(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.08, 0.08), std('#c9a24a', { metalness: 0.7 })), cx, 7.4, b.y + 1.1);
      // facciata: portale ad arco, rosone, vetrate colorate sui fianchi
      add(new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.3, 0.08), darkHole), cx, 0.65, fz - 0.06, false);
      const arch = new THREE.Mesh(new THREE.CircleGeometry(0.5, 10, 0, Math.PI), darkHole);
      add(arch, cx, 1.3, fz - 0.02, false);
      const rose = new THREE.Mesh(new THREE.CircleGeometry(0.42, 12), glowM('#c77dff'));
      add(rose, cx, 1.85, fz - 0.05, false);
      const roseC = new THREE.Mesh(new THREE.CircleGeometry(0.16, 8), glowM('#ffd23f'));
      add(roseC, cx, 1.85, fz - 0.04, false);
      // cornice di pietra del rosone, incastrata nella facciata
      add(new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.07, 4, 14), std('#7a7680')), cx, 1.85, fz - 0.07, false);
      add(new THREE.Mesh(new THREE.TorusGeometry(0.53, 0.06, 4, 10, Math.PI), std('#7a7680')), cx, 1.3, fz - 0.06, false);
      const cols = ['#7fd6ff', '#ff6b5c', '#7dff9a', '#ffd23f'];
      for (let i = 0; i < 3; i++)
        for (const side of [-1, 1]) {
          const win = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 0.34), glowM(cols[(i + (side > 0 ? 1 : 0)) % cols.length]));
          add(win, cx + side * (b.w / 2 - 0.08), 1.3, b.y + 3 + i * 1.6, false);
        }
      for (const side of [-1, 1]) add(stoneWall(0.4, 1.6, 0.4, '#7a7680'), cx + side * (b.w / 2 - 0.1), 0.8, fz - 0.2, false);
    } else if (b.kind === 'grotta') {
      // bocca della grotta: una collina di massi, l'apertura buia ad arco con le zanne di roccia,
      // i puntelli di legno della vecchia miniera e (nella miniera) cristalli che brillano
      const rc = b.region === 'dune' ? '#a88a5a' : b.region === 'cenere' ? '#5a4c44' : '#5e6a58';
      const rt = rockMap.clone();
      rt.needsUpdate = true;
      rt.wrapS = rt.wrapT = THREE.RepeatWrapping;
      rt.repeat.set(2, 2);
      const rockM = std(rc, { map: rt });
      const lumps: [number, number, number, number, number][] = [
        [0, 1.2, -0.2, 2.1, 1.5], [-1.5, 0.8, 0.2, 1.4, 1.1], [1.6, 0.9, 0.1, 1.5, 1.2], [-0.6, 2.1, -0.6, 1.3, 0.9], [0.9, 2.0, -0.7, 1.2, 0.9], [0, 0.5, -1.2, 2.2, 0.8],
      ];
      lumps.forEach(([ox, oy, oz, sx, sy], i) => {
        const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 0), rockM);
        m.scale.set(sx, sy, sx * 0.9);
        m.rotation.set(i * 0.7, i * 1.3, i * 0.4);
        add(m, cx + ox, oy, cz + oz);
      });
      // l'apertura: un mezzo disco buio con la soglia scura
      const mouthR = 0.95;
      const mouth = new THREE.Mesh(new THREE.CircleGeometry(mouthR, 14, 0, Math.PI), darkHole);
      add(mouth, cx, 0.02, fz + 0.12, false);
      mouth.scale.y = 1.35;
      const hole = new THREE.Mesh(new THREE.PlaneGeometry(mouthR * 2, 0.04), darkHole);
      add(hole, cx, 0.01, fz + 0.13, false);
      // zanne di roccia attorno all'arco
      for (let i = 0; i < 7; i++) {
        const a = (i / 6) * Math.PI;
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.42, 5), rockM);
        tooth.rotation.z = a - Math.PI / 2 + Math.PI;
        add(tooth, cx + Math.cos(a) * (mouthR + 0.05), Math.sin(a) * mouthR * 1.35, fz + 0.2, false);
      }
      // puntelli e architrave di legno
      for (const sx of [-1, 1]) put(wood, cx + sx * (mouthR + 0.1), 0.65, fz + 0.3, 0, 0, sx * 0.05, 0.16, 1.3, 0.16, '#5a3a20');
      put(wood, cx, 1.34, fz + 0.3, 0, 0, 0, mouthR * 2 + 0.6, 0.16, 0.18, '#4a2e18');
      // un cartello di pericolo con il teschio, ossa e sassi davanti
      put(wood, cx - 1.9, 0.45, fz + 0.8, 0, 0, 0.08, 0.08, 0.9, 0.08, '#4a2e18');
      put(wood, cx - 1.9, 0.82, fz + 0.84, 0, 0.2, 0.08, 0.6, 0.36, 0.05, '#7a5030');
      put(box, cx - 1.9, 0.82, fz + 0.88, 0, 0.2, 0.08, 0.14, 0.14, 0.02, '#e8e0c8');
      for (let i = 0; i < 4; i++) put(rock, cx + 1.4 + (i % 2) * 0.4, 0.12, fz + 0.5 + i * 0.25, i, i, 0, 0.3, 0.2, 0.3, rc);
      if (b.region === 'cenere') {
        for (let i = 0; i < 5; i++) {
          const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), glowM(i % 2 ? '#7fd6ff' : '#c77dff'));
          cr.scale.set(0.6, 1.6, 0.6);
          cr.rotation.z = (i - 2) * 0.3;
          add(cr, cx - 1.2 + i * 0.6, 0.4 + (i % 3) * 0.5, fz - 0.1 - (i % 2) * 0.4, false);
        }
      }
    } else {
      // torre rotonda: pietra, feritoie accese, merli in cima e un tetto a cono un po' storto
      const r = Math.min(b.w, b.h) / 2 - 0.1;
      const hgt = 5.2;
      const t = rockMap.clone();
      t.needsUpdate = true;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(5, 4);
      add(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.08, hgt, 14), std('#8a7e70', { map: t })), cx, hgt / 2, cz);
      add(new THREE.Mesh(new THREE.CylinderGeometry(r + 0.2, r + 0.2, 0.3, 14), std('#7a6e60', { map: t })), cx, hgt + 0.1, cz);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.32), std('#7a6e60'));
        m.rotation.y = -a;
        add(m, cx + Math.cos(a) * (r + 0.08), hgt + 0.48, cz + Math.sin(a) * (r + 0.08));
      }
      const top = new THREE.Mesh(new THREE.ConeGeometry(r * 0.95, 2.2, 10), std(b.region === 'cenere' ? '#3a2a2a' : '#4a3a5a'));
      top.rotation.z = 0.06;
      add(top, cx, hgt + 1.6, cz);
      // feritoie accese ad altezze diverse
      for (const [a, y] of [[0.2, 1.6], [-0.5, 2.8], [0.6, 3.8], [-0.1, 4.4]] as const) {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.4, 0.06), glowM('#ffb35c'));
        m.rotation.y = a;
        add(m, cx + Math.sin(a) * (r + 0.02), y, cz + Math.cos(a) * (r + 0.02), false);
      }
      add(new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.15, 0.1), darkHole), cx, 0.58, cz + r * 0.98, false);
      const arch = new THREE.Mesh(new THREE.CircleGeometry(0.4, 10, 0, Math.PI), darkHole);
      add(arch, cx, 1.15, cz + r * 0.99 + 0.02, false);
      smoke.push({ x: cx, y: hgt + 2.6, z: cz, color: '#8a8078' });
    }
    // una torcia accanto alla porta: si vede da lontano che lì si può entrare
    const f = flame(b.kind === 'chiesa' ? '#c8d8ff' : '#ffb766');
    f.scale.setScalar(0.8);
    f.position.set(cx + (b.kind === 'grotta' ? 1.35 : 0.95), 1.35, (b.kind === 'torre' ? cz + Math.min(b.w, b.h) / 2 : fz) + 0.15);
    group.add(f);
    lamps.push({ x: f.position.x, z: f.position.z, flame: f });
    // il palo della torcia è piantato in terra, con il fascio di stracci sotto la fiamma
    put(wood, f.position.x, 0.62, f.position.z, 0, 0, 0, 0.07, 1.24, 0.07, '#3a2414');
    put(cyl, f.position.x, 1.24, f.position.z, 0, 0, 0, 0.12, 0.1, 0.12, '#4a3a2a');
    put(stone, f.position.x, 0.05, f.position.z, 0, 0.4, 0, 0.22, 0.1, 0.22, '#6a6058');
    houseFades.push({ meshes: [], top: meshes, x0: b.x - 0.5, x1: b.x + b.w + 0.5, z0: b.y - (b.kind === 'chiesa' ? 2 : b.kind === 'torre' ? 2.5 : b.kind === 'grotta' ? 2 : 0), z1: b.y + b.h, fade: 1, fadeTop: 1, open: false });
  }

  // ogni gruppo di oggetti uguali è diviso in riquadri da 24 caselle: così la scheda video
  // salta i riquadri fuori dallo schermo invece di disegnare tutto il mondo a ogni fotogramma
  const CELL = 24;
  for (const b of batches.values()) {
    if (!b.items.length) continue;
    const cells = new Map<string, typeof b.items>();
    for (const it of b.items) {
      const key = Math.floor(it.m.elements[12] / CELL) + ',' + Math.floor(it.m.elements[14] / CELL);
      let list = cells.get(key);
      if (!list) cells.set(key, (list = []));
      list.push(it);
    }
    for (const items of cells.values()) {
      const m = new THREE.InstancedMesh(b.geo, b.mat, items.length);
      items.forEach((it, i) => {
        m.setMatrixAt(i, it.m);
        m.setColorAt(i, it.c);
      });
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
      m.castShadow = true;
      m.receiveShadow = true;
      group.add(m);
    }
  }
  // il mondo fermo non trema e non si deforma come i personaggi: niente sfarfallio
  group.traverse((ob) => {
    const m = (ob as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
    if (!m) return;
    for (const mm of Array.isArray(m) ? m : [m]) mm.userData.steady = true;
  });
  // mondo nuovo: Torre dell'Infinito, mercato, arena, monumenti e luoghi segreti
  const nuovo = buildMondoScene(d, group, { lamps, smoke, houses: houseFades }, flame);
  // la Torre di Guardia del villaggio, con la terrazza e le panchine panoramiche in cima
  const torre = buildWatchtower(d, group, { lamps, houses: houseFades }, flame);
  const stalla = buildStable(d, group, { lamps, houses: houseFades }, flame);
  const mondo: MondoScene = {
    animate(t, dt, cx, cz) {
      nuovo.animate(t, dt, cx, cz);
      torre.animate(t, dt, cx, cz);
      stalla.animate(t, dt, cx, cz);
    },
  };
  return { group, lamps, water, waterMat, smoke, houses: houseFades, ground, mondo, restoreGround };
}

/**
 * Colori della mappa tenuti in memoria normale (non in un canvas): su iPhone un canvas fuori
 * schermo può essere buttato o rovinato dalla memoria grafica (mappa nera, minimappa a macchie).
 * Da qui la mappa si copia pixel per pixel con putImageData, che non dipende da nessuna texture.
 */
export function mapPixels(d: OverworldData): Uint32Array {
  const cv = minimapImage(d);
  const data = cv.getContext('2d')!.getImageData(0, 0, d.w, d.h).data;
  return new Uint32Array(data.buffer.slice(0));
}

export interface MapBlit {
  key: string;
  img: ImageData | null;
}

/** Disegna nel canvas la parte di mappa che parte da (sx, sy) a scala k (pixel per casella). */
export function blitMap(g: CanvasRenderingContext2D, px: Uint32Array, mw: number, mh: number, W: number, H: number, sx: number, sy: number, k: number, cache: MapBlit, bg = 0xff09070a): void {
  const key = `${W},${H},${sx.toFixed(3)},${sy.toFixed(3)},${k.toFixed(4)}`;
  if (cache.key !== key || !cache.img || cache.img.width !== W || cache.img.height !== H) {
    const img = cache.img && cache.img.width === W && cache.img.height === H ? cache.img : g.createImageData(W, H);
    const out = new Uint32Array(img.data.buffer);
    const cols = new Int32Array(W);
    for (let x = 0; x < W; x++) {
      const tx = Math.floor(sx + x / k);
      cols[x] = tx >= 0 && tx < mw ? tx : -1;
    }
    for (let y = 0; y < H; y++) {
      const ty = Math.floor(sy + y / k);
      const row = y * W;
      if (ty < 0 || ty >= mh) {
        out.fill(bg, row, row + W);
        continue;
      }
      const base = ty * mw;
      for (let x = 0; x < W; x++) {
        const c = cols[x];
        out[row + x] = c < 0 ? bg : px[base + c];
      }
    }
    cache.img = img;
    cache.key = key;
  }
  g.putImageData(cache.img!, 0, 0);
}

const WATER_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vW;
#include <fog_pars_vertex>
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vec4 mvPosition = viewMatrix * w;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const WATER_FRAG = /* glsl */ `
uniform sampler2D tMask;
uniform float time;
uniform vec3 lDir;
uniform vec3 lCol;
uniform float glint;
uniform float glintPow;
uniform vec3 skyCol;
uniform float wet;
varying vec2 vUv;
varying vec3 vW;
#include <fog_pars_fragment>

void main() {
  vec3 m = texture2D(tMask, vUv).rgb;
  float water = smoothstep(0.3, 0.62, m.r);
  // le pozzanghere crescono quando piove e si restringono asciugandosi
  float pud = smoothstep(0.55 - 0.3 * wet, 0.72 - 0.3 * wet, m.g) * (1.0 - water);
  float a = water + pud;
  // increspature: somma di onde che scorrono (derivate già calcolate: 4 coseni, leggero)
  vec2 p = vW.xz;
  float c1 = cos(p.x * 1.7 + time * 1.3);
  float c2 = cos(p.y * 2.3 - time * 1.1);
  float c3 = cos((p.x + p.y) * 3.1 + time * 2.0);
  float c4 = cos((p.x - p.y) * 5.3 - time * 2.6);
  float dx = 0.85 * c1 + 0.78 * c3 + 0.8 * c4;
  float dz = 1.6 * c2 + 0.78 * c3 - 0.8 * c4;
  // onde basse e allungate verso la camera: il riflesso si stira in una scia verticale
  float k = mix(0.025, 0.06, water);
  vec3 N = normalize(vec3(-dx * k * 0.3, 1.0, -dz * k));
  vec3 V = normalize(cameraPosition - vW);
  vec3 R = reflect(-V, N);
  // il riflesso del sole o della luna: la luce "specchiata" sta davanti alla camera, così la scia
  // si vede sull'acqua a metà schermo; spostata a destra o sinistra col sole
  vec3 L = normalize(vec3(lDir.x * 0.55, 0.62 + 0.25 * lDir.y, -0.62));
  float rl = max(dot(R, L), 0.0);
  float spec = pow(rl, glintPow) * glint;
  // brillii che si accendono e spengono, solo dove arriva il riflesso largo
  vec2 cell = floor(p * 8.0);
  float h = fract(sin(dot(cell, vec2(12.9898, 78.233)) + floor(time * 2.5 + m.b * 7.0)) * 43758.5453);
  float sparkle = step(0.94, h) * pow(rl, glintPow * 0.25) * glint * 0.45 * water;
  float s = spec * (water + pud * 0.45) + sparkle;
  // corpo: il cielo riflesso; nelle pozzanghere un fondo scuro di fango bagnato sotto
  float fres = 0.25 + 0.5 * pow(1.0 - max(dot(N, V), 0.0), 2.0);
  vec3 body = mix(vec3(0.02, 0.025, 0.03), skyCol * mix(0.18, 0.5, water), fres);
  float bodyA = water * 0.22 + pud * 0.55;
  vec3 col = body * bodyA + lCol * s;
  float ff = 0.0;
  #ifdef USE_FOG
    ff = smoothstep(fogNear, fogFar, vFogDepth);
  #endif
  gl_FragColor = vec4(col * (1.0 - ff), bodyA * (1.0 - ff));
}`;
