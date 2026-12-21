import * as THREE from 'three';
import { mulberry32 } from '../core/util';

/** Palette sporca e spenta, con pochi colori accesi per i punti da far risaltare. */
export const PAL = {
  outline: '#1b1520',
  grass: '#6b7a3a', grassD: '#55622e', grassL: '#808f48', dryGrass: '#8f8a4a',
  dirt: '#7a6040', dirtD: '#634d33', dirtL: '#8e7350',
  asphalt: '#4a4744', asphaltD: '#3e3b39', asphaltL: '#58544f', stripe: '#c8b060',
  concrete: '#8a8780', concreteD: '#74716b', concreteL: '#9d9a92',
  brick: '#8a4a36', brickD: '#6e3a2b', brickL: '#a05a42', mortar: '#9a8f80',
  plaster: '#b5a78a', plasterD: '#9a8d72',
  roofRed: '#8e3e2e', roofRedD: '#6e2f24', roofRedL: '#a85040',
  wood: '#7a5a3a', woodD: '#5e4429', woodL: '#94714a',
  bark: '#5a4430', barkD: '#45331f',
  leaf: '#4f6a2e', leafD: '#3c5224', leafL: '#66843a',
  olive: '#5e6a3a', oliveD: '#48522c', oliveL: '#727f48',
  khaki: '#8a7a52', khakiD: '#6e6040',
  navy: '#2e3a4e', navyD: '#222b3a',
  metal: '#6a6e72', metalD: '#4e5256', metalL: '#868a8e',
  glass: '#2a3a48', glassL: '#4e6a7a',
  skin: '#e0b088', skinD: '#c08e68',
  zskin: '#a8c27a', zskinD: '#86a05c', zskinL: '#bfd694',
  blood: '#a3201a', bloodD: '#6e1410',
  eye: '#ecc63c', mouth: '#2a0b0b', mouthR: '#c8331f',
  black: '#17121b', boot: '#3a2e24', bootD: '#2a211a',
};

let grad: THREE.DataTexture | null = null;
/** Luce a 4 toni netti: ombra, mezzatinta, luce, piena luce. */
export function toonGradient(): THREE.DataTexture {
  if (grad) return grad;
  const v = [70, 135, 200, 255];
  const d = new Uint8Array(v.length * 4);
  v.forEach((x, i) => d.set([x, x, x, 255], i * 4));
  grad = new THREE.DataTexture(d, v.length, 1);
  grad.magFilter = grad.minFilter = THREE.NearestFilter;
  grad.needsUpdate = true;
  return grad;
}

/** Piccola tela per texture a pixel. */
export class PixTex {
  c: HTMLCanvasElement; x: CanvasRenderingContext2D; r: () => number;
  constructor(public w: number, public h: number, seed = 1) {
    this.c = document.createElement('canvas'); this.c.width = w; this.c.height = h;
    this.x = this.c.getContext('2d')!; this.r = mulberry32(seed);
  }
  fill(col: string, x = 0, y = 0, w = this.w, h = this.h) { this.x.fillStyle = col; this.x.fillRect(x, y, w, h); return this; }
  px(x: number, y: number, col: string) { this.x.fillStyle = col; this.x.fillRect(x, y, 1, 1); return this; }
  /** puntinatura irregolare: variazioni di colore senza sfumature */
  speckle(cols: string[], n: number) { for (let i = 0; i < n; i++) this.px(Math.floor(this.r() * this.w), Math.floor(this.r() * this.h), cols[Math.floor(this.r() * cols.length)]); return this; }
  clumps(cols: string[], n: number, size = 2) {
    for (let i = 0; i < n; i++) {
      const x = Math.floor(this.r() * this.w), y = Math.floor(this.r() * this.h), c = cols[Math.floor(this.r() * cols.length)];
      for (let k = 0; k < size * 2; k++) this.px((x + Math.floor(this.r() * size * 2 - size) + this.w) % this.w, (y + Math.floor(this.r() * size - size / 2) + this.h) % this.h, c);
    }
    return this;
  }
  tex(repeat = false): THREE.CanvasTexture {
    const t = new THREE.CanvasTexture(this.c);
    t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
    t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    return t;
  }
}

const texCache = new Map<string, THREE.Texture>();
function cached(key: string, make: () => THREE.Texture) {
  let t = texCache.get(key);
  if (!t) { t = make(); texCache.set(key, t); }
  return t;
}

export const TEX = {
  grass: () => cached('grass', () => new PixTex(16, 16, 3).fill(PAL.grass).clumps([PAL.grassD, PAL.grassL, PAL.dryGrass], 14, 2).speckle([PAL.grassD, PAL.grassL], 18).tex(true)),
  dirt: () => cached('dirt', () => new PixTex(16, 16, 5).fill(PAL.dirt).clumps([PAL.dirtD, PAL.dirtL], 10, 2).speckle([PAL.dirtD, PAL.dirtL, '#5a4a38'], 22).tex(true)),
  asphalt: () => cached('asphalt', () => new PixTex(16, 16, 7).fill(PAL.asphalt).speckle([PAL.asphaltD, PAL.asphaltL], 40).tex(true)),
  road: () => cached('road', () => {
    // corsia con striscia tratteggiata sul bordo superiore
    const p = new PixTex(16, 16, 9).fill(PAL.asphalt).speckle([PAL.asphaltD, PAL.asphaltL], 40);
    p.fill(PAL.stripe, 2, 0, 7, 1); p.px(4, 0, '#a89048'); p.px(7, 1, PAL.asphaltD);
    for (let i = 0; i < 4; i++) p.px(Math.floor(p.r() * 16), 8 + Math.floor(p.r() * 6), '#2e2c2a'); // crepe
    return p.tex(true);
  }),
  sidewalk: () => cached('sidewalk', () => {
    const p = new PixTex(16, 16, 11).fill(PAL.concrete).speckle([PAL.concreteD, PAL.concreteL], 24);
    p.fill(PAL.concreteD, 0, 15, 16, 1); p.fill(PAL.concreteD, 15, 0, 1, 16); p.fill(PAL.concreteL, 0, 0, 15, 1);
    return p.tex(true);
  }),
  brick: () => cached('brick', () => {
    const p = new PixTex(16, 16, 13).fill(PAL.mortar);
    for (let row = 0; row < 4; row++) for (let b = -1; b < 2; b++) {
      const x = b * 8 + (row % 2 ? 4 : 0), y = row * 4;
      const c = [PAL.brick, PAL.brickD, PAL.brickL, PAL.brick][Math.floor(p.r() * 4)];
      p.fill(c, x, y, 7, 3); p.fill(PAL.brickL, x, y, 7, 1);
      if (p.r() < 0.3) p.px(x + 2 + Math.floor(p.r() * 3), y + 1, PAL.brickD);
    }
    return p.tex(true);
  }),
  plaster: () => cached('plaster', () => new PixTex(16, 16, 15).fill(PAL.plaster).speckle([PAL.plasterD, '#c4b698'], 26).clumps(['#8a7e66'], 2, 2).tex(true)),
  roof: () => cached('roof', () => {
    const p = new PixTex(16, 16, 17).fill(PAL.roofRed);
    for (let row = 0; row < 4; row++) { p.fill(PAL.roofRedD, 0, row * 4 + 3, 16, 1); p.fill(PAL.roofRedL, 0, row * 4, 16, 1);
      for (let x = (row % 2) * 2; x < 16; x += 4) p.px(x, row * 4 + 1, PAL.roofRedD); }
    return p.speckle(['#5e2a20', '#7a4436'], 8).tex(true);
  }),
  wood: () => cached('wood', () => {
    const p = new PixTex(16, 16, 19).fill(PAL.wood);
    for (let y = 0; y < 16; y += 4) { p.fill(PAL.woodD, 0, y + 3, 16, 1); p.fill(PAL.woodL, 0, y, 16, 1); }
    return p.speckle([PAL.woodD], 10).tex(true);
  }),
  bark: () => cached('bark', () => new PixTex(8, 16, 21).fill(PAL.bark).speckle([PAL.barkD, '#6e5640'], 30).tex(true)),
  leaves: () => cached('leaves', () => new PixTex(16, 16, 23).fill(PAL.leaf).clumps([PAL.leafD, PAL.leafL], 18, 2).speckle([PAL.leafL, '#7a9244'], 10).tex(true)),
  concrete: () => cached('concrete', () => new PixTex(16, 16, 25).fill(PAL.concrete).speckle([PAL.concreteD, PAL.concreteL], 30).tex(true)),
};

const matCache = new Map<string, THREE.Material>();
/** Materiale toon condiviso: colore pieno o texture a pixel. */
export function toon(key: string, opts: { color?: string; map?: THREE.Texture; repeat?: [number, number] } = {}): THREE.MeshToonMaterial {
  let m = matCache.get(key) as THREE.MeshToonMaterial | undefined;
  if (!m) {
    let map = opts.map;
    if (map && opts.repeat) { map = map.clone(); map.repeat.set(opts.repeat[0], opts.repeat[1]); map.needsUpdate = true; }
    m = new THREE.MeshToonMaterial({ color: opts.map ? '#ffffff' : (opts.color ?? '#ff00ff'), map: map ?? null, gradientMap: toonGradient() });
    matCache.set(key, m);
  }
  return m;
}

/** Materiale toon tutto nuovo (per i personaggi, che lampeggiano quando vengono colpiti). */
export function toonOwn(color: string, map?: THREE.Texture): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({ color: map ? '#ffffff' : color, map: map ?? null, gradientMap: toonGradient() });
}

/** Box con UV in unità mondo, così le texture a pixel non si stirano. */
export function worldBox(w: number, h: number, d: number, texel = 1): THREE.BoxGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const pos = g.attributes.position as THREE.BufferAttribute;
  const nor = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i));
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (ny > 0.5) uv.setXY(i, x / texel, z / texel);
    else if (nx > 0.5) uv.setXY(i, z / texel, y / texel);
    else uv.setXY(i, x / texel, y / texel);
  }
  uv.needsUpdate = true;
  return g;
}
