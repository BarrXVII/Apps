// Stile low poly anni '90: texture granulose generate dal codice e un passaggio finale che disegna
// la scena a bassa risoluzione con il colore a 15 bit e la retinatura delle console di allora.
import * as THREE from 'three';
import { retroSnap, retroizeScene } from './retro';

// ───────────────────────── texture ─────────────────────────
// Texture piccole (32 pixel) ma con tanta grana, sporco e usura, come quelle "fotografate"
// e ridotte dei giochi 3D di fine anni '90. Sono quasi grigie: il colore lo dà il materiale.

export function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

/** Rumore a valori morbido e ripetibile (si ripete ogni `p` celle). */
export function valueNoise(rnd: () => number, p: number) {
  const g = Array.from({ length: p * p }, () => rnd());
  return (x: number, y: number) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const at = (i: number, j: number) => g[(((j % p) + p) % p) * p + (((i % p) + p) % p)];
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx;
    const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx;
    return a + (b - a) * sy;
  };
}

export type Px = (x: number, y: number, v: number, warm?: number) => void;

export function makeTex(w: number, h: number, draw: (px: Px, rnd: () => number) => void, seed: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const img = g.createImageData(w, h);
  const px: Px = (x, y, v, warm = 0) => {
    x = ((x % w) + w) % w;
    y = ((y % h) + h) % h;
    const i = (y * w + x) * 4;
    const k = Math.max(0, Math.min(1, v));
    img.data[i] = Math.round(Math.min(1, k * (1 + warm)) * 255);
    img.data[i + 1] = Math.round(k * 255);
    img.data[i + 2] = Math.round(Math.min(1, k * (1 - warm)) * 255);
    img.data[i + 3] = 255;
  };
  draw(px, seeded(seed));
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Lastroni di pietra: quattro lastre per piastrella, fughe scure, macchie d'umido e crepe. */
function floorTex() {
  const N = 32;
  return makeTex(N, N, (px, rnd) => {
    const n1 = valueNoise(rnd, 8);
    const n2 = valueNoise(rnd, 16);
    const shade = [0.95, 0.85, 0.9, 0.8];
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const slab = (x < 16 ? 0 : 1) + (y < 16 ? 0 : 2);
        const lx = x % 16;
        const ly = y % 16;
        let v = 0.62 + n1(x / 4, y / 4) * 0.22 + n2(x / 2, y / 2) * 0.12 + (rnd() - 0.5) * 0.12;
        v *= shade[slab];
        // umido scuro e muschio verso le fughe
        const damp = n1(x / 3 + 5, y / 3 + 9);
        if (damp > 0.7) v *= 0.82;
        if (lx === 0 || ly === 0) v *= 0.45;
        else if (lx === 1 || ly === 1) v *= 1.12;
        else if (lx === 15 || ly === 15) v *= 0.75;
        px(x, y, v, damp > 0.75 ? -0.08 : 0.04);
      }
    // crepe sottili
    for (let k = 0; k < 2; k++) {
      let cx = 3 + Math.floor(rnd() * 26);
      let cy = 3 + Math.floor(rnd() * 8);
      for (let i = 0; i < 12; i++) {
        px(cx, cy, 0.28);
        cy++;
        if (rnd() < 0.45) cx += rnd() < 0.5 ? -1 : 1;
      }
    }
  }, 11);
}

/** Mattoni grezzi sfalsati, malta incassata, bordi scheggiati e colature d'umido (1×1,3). */
function brickTex(seed: number) {
  const W = 32;
  const H = 42;
  return makeTex(W, H, (px, rnd) => {
    const n = valueNoise(rnd, 8);
    const rows = 6;
    const rh = H / rows;
    const tones = Array.from({ length: 40 }, () => 0.75 + rnd() * 0.3);
    for (let y = 0; y < H; y++) {
      const row = Math.floor(y / rh);
      const ly = y - row * rh;
      const off = row % 2 ? 8 : 0;
      for (let x = 0; x < W; x++) {
        const bx = (x + off) % 16;
        const id = row * 3 + Math.floor((x + off) / 16);
        let v = (0.55 + n(x / 4, y / 4) * 0.25 + (rnd() - 0.5) * 0.14) * tones[id % tones.length];
        const mortar = ly < 1.2 || bx === 15 || bx === 0;
        if (mortar) v = 0.22 + rnd() * 0.08;
        else if (ly < 2.2 || bx === 1) v *= 1.15;
        else if (ly > rh - 1.6 || bx === 14) v *= 0.72;
        // colature verticali d'umido
        const streak = n(x / 2 + 30, 0.5) > 0.72 ? 1 - (y / H) * 0.5 : 1;
        v *= streak;
        px(x, y, v, mortar ? 0 : 0.06);
      }
    }
    // scheggiature
    for (let i = 0; i < 10; i++) px(Math.floor(rnd() * W), Math.floor(rnd() * H), 0.18);
  }, seed);
}

/** Cima del muro: pietra levigata con bordo e venature. */
function capTex() {
  const N = 32;
  return makeTex(N, N, (px, rnd) => {
    const n = valueNoise(rnd, 8);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        let v = 0.72 + n(x / 4, y / 4) * 0.2 + (rnd() - 0.5) * 0.1;
        const vein = Math.abs(Math.sin((x + n(x / 3, y / 3) * 12) * 0.5));
        if (vein < 0.08) v *= 0.8;
        if (x === 0 || y === 0 || x === N - 1 || y === N - 1) v *= 0.55;
        else if (x === 1 || y === 1) v *= 1.12;
        px(x, y, v, 0.03);
      }
  }, 23);
}

let cached: { floor: THREE.Texture; brick: THREE.Texture; pillar: THREE.Texture; cap: THREE.Texture } | null = null;
export function pixelTextures() {
  if (!cached) {
    const pillar = brickTex(9);
    pillar.wrapS = THREE.RepeatWrapping;
    pillar.repeat.set(2, 1);
    cached = { floor: floorTex(), brick: brickTex(5), pillar, cap: capTex() };
  }
  return cached;
}

/** I colori del tema sono pensati per superfici lisce: con la texture (in media più scura) servono più chiari. */
export function texColor(c: string | THREE.Color, boost = 1.6) {
  return new THREE.Color(c).multiplyScalar(boost);
}

// ───────────────────────── passaggio finale ─────────────────────────

const VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const FRAG = /* glsl */ `
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform vec2 res;
uniform float cNear;
uniform float cFar;
uniform float levels;
uniform float sepia;
varying vec2 vUv;

float lin(float d) {
  float z = d * 2.0 - 1.0;
  return 2.0 * cNear * cFar / (cFar + cNear - z * (cFar - cNear));
}
float b2(vec2 p) { return 2.0 * abs(p.x - p.y) + p.y; }
float bayer4(vec2 p) {
  p = floor(mod(p, 4.0));
  vec2 lo = mod(p, 2.0);
  vec2 hi = floor(p / 2.0);
  return (4.0 * b2(lo) + b2(hi)) / 16.0;
}

void main() {
  vec4 c = texture2D(tColor, vUv);
  gl_FragColor = vec4(c.rgb, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // visioni del passato: il mondo si fa seppia e si scurisce ai bordi
  if (sepia > 0.0) {
    float g = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
    vec3 sp = vec3(g * 1.07, g * 0.9, g * 0.68);
    vec2 q = vUv - 0.5;
    float vig = 1.0 - dot(q, q) * 1.4;
    gl_FragColor.rgb = mix(gl_FragColor.rgb, sp * vig, sepia);
  }
  // Colore a 15 bit (32 livelli per canale) con la retinatura 4×4 delle console anni '90.
  float b = bayer4(gl_FragCoord.xy) - 0.5;
  gl_FragColor.rgb = clamp(floor(gl_FragColor.rgb * levels + 0.5 + b) / levels, 0.0, 1.0);
}`;

export class PixelPipeline {
  readonly rt: THREE.WebGLRenderTarget;
  private quadScene = new THREE.Scene();
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private mat: THREE.ShaderMaterial;
  width = 1;
  height = 1;
  /** Quanti pixel dello schermo (CSS) per ogni pixel del gioco. */
  scale = 3;
  /** qualità scelta nelle opzioni: più alta = pixel più piccoli (più nitido, più pesante) */
  detail = 1;

  constructor(private renderer: THREE.WebGLRenderer) {
    // colori a mezza precisione solo dove la scheda grafica sa disegnarci sopra: su alcuni telefoni
    // vecchi non può, e lo schermo restava nero
    const ext = renderer.extensions;
    const half = renderer.capabilities.isWebGL2 ? ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float') : ext.has('EXT_color_buffer_half_float');
    this.rt = new THREE.WebGLRenderTarget(1, 1, {
      type: half ? THREE.HalfFloatType : THREE.UnsignedByteType,
      magFilter: THREE.NearestFilter,
      minFilter: THREE.NearestFilter,
      depthTexture: new THREE.DepthTexture(1, 1),
    });
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        tColor: { value: this.rt.texture },
        tDepth: { value: this.rt.depthTexture },
        res: { value: new THREE.Vector2(1, 1) },
        cNear: { value: 0.1 },
        cFar: { value: 100 },
        levels: { value: 31 },
        sepia: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    quad.frustumCulled = false;
    this.quadScene.add(quad);
  }

  /** Seppia delle visioni: 0 colori veri, 1 tutto seppia. */
  setSepia(k: number) {
    this.mat.uniforms.sepia.value = Math.max(0, Math.min(1, k));
  }

  /** Dimensiona il canvas a bassa risoluzione e lo ingrandisce a blocchi via CSS. */
  setSize(cssW: number, cssH: number) {
    // Scala in pixel del dispositivo: ~400 pixel di gioco sul lato corto, blocchi interi.
    const dpr = Math.min(window.devicePixelRatio || 1, 4);
    this.scale = Math.max(2, Math.round((Math.min(cssW, cssH) * dpr) / (400 * this.detail)));
    this.width = Math.ceil((cssW * dpr) / this.scale);
    this.height = Math.ceil((cssH * dpr) / this.scale);
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(this.width, this.height, false);
    const el = this.renderer.domElement;
    el.style.width = `${(this.width * this.scale) / dpr}px`;
    el.style.height = `${(this.height * this.scale) / dpr}px`;
    this.rt.setSize(this.width, this.height);
    this.mat.uniforms.res.value.set(this.width, this.height);
    // i vertici si agganciano alla griglia dei pixel del gioco: un leggero tremolio da PlayStation
    // (con passi più grossi i personaggi sfarfallavano)
    retroSnap.value.set(this.width / 2, this.height / 2);
  }

  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    retroizeScene(scene);
    this.mat.uniforms.cNear.value = camera.near;
    this.mat.uniforms.cFar.value = camera.far;
    this.renderer.setRenderTarget(this.rt);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.quadScene, this.quadCam);
  }
}

/** Ritratti delle carte: colore a 15 bit con retinatura, bordi netti, senza contorno (come i render dei giochi anni '90). */
export function pixelateSprite(src: HTMLCanvasElement): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.drawImage(src, 0, 0);
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  const L = 31;
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      if (d[p + 3] <= 110) {
        d[p + 3] = 0;
        continue;
      }
      const b = bayer[(y & 3) * 4 + (x & 3)] / 16 - 0.5;
      for (let k = 0; k < 3; k++) d[p + k] = Math.max(0, Math.min(255, Math.floor((d[p + k] / 255) * L + 0.5 + b) * (255 / L)));
      d[p + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  return c;
}
