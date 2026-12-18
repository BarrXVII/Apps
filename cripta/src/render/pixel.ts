// Stile pixel art: texture a pixel generate dal codice e un passaggio finale che disegna la scena
// a bassa risoluzione, aggiunge i contorni scuri e riduce la palette con una retinatura ordinata.
import * as THREE from 'three';

// ───────────────────────── texture ─────────────────────────

// Livelli di luminosità della palette (la texture è in scala di grigi e viene tinta dal colore del materiale).
const LV = [0.42, 0.56, 0.7, 0.84, 1];

function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

function makeTex(w: number, h: number, draw: (px: (x: number, y: number, l: number) => void, rnd: () => number) => void, seed: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  const img = g.createImageData(w, h);
  const px = (x: number, y: number, l: number) => {
    x = ((x % w) + w) % w;
    y = ((y % h) + h) % h;
    const v = Math.round(LV[Math.max(0, Math.min(LV.length - 1, l))] * 255);
    const i = (y * w + x) * 4;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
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

/** Lastra di pietra: bordo smussato, macchie e qualche crepa. */
function floorTex() {
  return makeTex(16, 16, (px, rnd) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        let l = 3;
        const r = rnd();
        if (r < 0.18) l = 2;
        else if (r > 0.92) l = 4;
        if (x === 0 || y === 0) l = 4;
        if (x === 15 || y === 15) l = 1;
        if ((x === 0 && y === 15) || (x === 15 && y === 0)) l = 2;
        px(x, y, l);
      }
    // crepa
    let cx = 4 + Math.floor(rnd() * 6);
    for (let y = 3; y < 10; y++) {
      px(cx, y, 0);
      if (rnd() < 0.4) cx += rnd() < 0.5 ? -1 : 1;
    }
    // sassolini
    for (let i = 0; i < 3; i++) {
      const x = 2 + Math.floor(rnd() * 12);
      const y = 2 + Math.floor(rnd() * 12);
      px(x, y, 1);
      px(x + 1, y, 4);
    }
  }, 11);
}

/** Mattoni sfalsati con la malta scura, alti quanto il muro (1×1,3). */
function brickTex(seed: number) {
  return makeTex(16, 21, (px, rnd) => {
    for (let row = 0; row < 5; row++) {
      const y0 = row * 4 + 1;
      const off = row % 2 ? 4 : 0;
      for (let y = y0; y < y0 + 4 && y < 21; y++)
        for (let x = 0; x < 16; x++) {
          const bx = (x + off) % 8;
          let l = 3;
          if (y === y0 + 3 || bx === 7) l = 0; // malta
          else if (y === y0 || bx === 0) l = 4; // spigolo illuminato
          else if (rnd() < 0.2) l = 2;
          px(x, y, l);
        }
      // qualche mattone più scuro
      if (rnd() < 0.7) {
        const bx = Math.floor(rnd() * 2) * 8 + (row % 2 ? 4 : 0);
        for (let y = y0 + 1; y < y0 + 3; y++) for (let x = bx + 1; x < bx + 7; x++) px(x, y, 2);
      }
    }
    for (let x = 0; x < 16; x++) px(x, 0, 1);
  }, seed);
}

/** Cima del muro: pietra grezza con il bordo chiaro. */
function capTex() {
  return makeTex(16, 16, (px, rnd) => {
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        let l = rnd() < 0.25 ? 3 : 4;
        if (rnd() < 0.06) l = 2;
        if (x === 0 || y === 0 || x === 15 || y === 15) l = 2;
        px(x, y, l);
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

/** I colori del tema sono pensati per superfici lisce: con la texture (al massimo 1) servono un po' più chiari. */
export function texColor(c: string | THREE.Color, boost = 1.35) {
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
  vec2 px = 1.0 / res;
  vec4 c = texture2D(tColor, vUv);
  float d = lin(texture2D(tDepth, vUv).x);
  float dl = lin(texture2D(tDepth, vUv - vec2(px.x, 0.0)).x);
  float dr = lin(texture2D(tDepth, vUv + vec2(px.x, 0.0)).x);
  float du = lin(texture2D(tDepth, vUv + vec2(0.0, px.y)).x);
  float dd = lin(texture2D(tDepth, vUv - vec2(0.0, px.y)).x);
  float near = min(min(dl, dr), min(du, dd));
  // Contorno esterno: questo pixel sta dietro a un vicino molto più vicino alla camera.
  float edge = step(0.25 + d * 0.02, d - near);
  c.rgb *= mix(1.0, 0.28, edge);

  gl_FragColor = vec4(c.rgb, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // Palette ridotta con retinatura ordinata 4×4.
  float b = bayer4(gl_FragCoord.xy) - 0.5;
  gl_FragColor.rgb = clamp(floor(gl_FragColor.rgb * levels + 0.5 + b * 0.45) / levels, 0.0, 1.0);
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

  constructor(private renderer: THREE.WebGLRenderer) {
    this.rt = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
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
        levels: { value: 18 },
      },
      depthTest: false,
      depthWrite: false,
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    quad.frustumCulled = false;
    this.quadScene.add(quad);
  }

  /** Dimensiona il canvas a bassa risoluzione e lo ingrandisce a blocchi via CSS. */
  setSize(cssW: number, cssH: number) {
    // Scala in pixel del dispositivo: ~300 pixel di gioco sul lato corto, blocchi interi.
    const dpr = Math.min(window.devicePixelRatio || 1, 4);
    this.scale = Math.max(2, Math.round((Math.min(cssW, cssH) * dpr) / 300));
    this.width = Math.ceil((cssW * dpr) / this.scale);
    this.height = Math.ceil((cssH * dpr) / this.scale);
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(this.width, this.height, false);
    const el = this.renderer.domElement;
    el.style.width = `${(this.width * this.scale) / dpr}px`;
    el.style.height = `${(this.height * this.scale) / dpr}px`;
    this.rt.setSize(this.width, this.height);
    this.mat.uniforms.res.value.set(this.width, this.height);
  }

  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    this.mat.uniforms.cNear.value = camera.near;
    this.mat.uniforms.cFar.value = camera.far;
    this.renderer.setRenderTarget(this.rt);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.quadScene, this.quadCam);
  }
}

/** Contorno scuro di 1 pixel attorno a una figura su sfondo trasparente e palette ridotta (per i ritratti). */
export function pixelateSprite(src: HTMLCanvasElement, outline = '#0b0812'): HTMLCanvasElement {
  const w = src.width;
  const h = src.height;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.drawImage(src, 0, 0);
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  const alpha = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) alpha[i] = d[i * 4 + 3] > 110 ? 1 : 0;
  const o = [1, 3, 5].map((i) => parseInt(outline.slice(i, i + 2), 16));
  const L = 16;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const p = i * 4;
      if (alpha[i]) {
        const b = (((x & 1) ^ (y & 1)) * 2 + (y & 1)) / 4 - 0.375;
        for (let k = 0; k < 3; k++) d[p + k] = Math.max(0, Math.min(255, Math.round(((d[p + k] / 255) * L + b * 0.25)) * (255 / L)));
        d[p + 3] = 255;
        continue;
      }
      const n = (x > 0 && alpha[i - 1]) || (x < w - 1 && alpha[i + 1]) || (y > 0 && alpha[i - w]) || (y < h - 1 && alpha[i + w]);
      if (n) {
        d[p] = o[0];
        d[p + 1] = o[1];
        d[p + 2] = o[2];
        d[p + 3] = 255;
      } else d[p + 3] = 0;
    }
  g.putImageData(img, 0, 0);
  return c;
}
