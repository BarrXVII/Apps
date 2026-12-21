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

// Passaggio a metà risoluzione: in RGB il bagliore delle parti più luminose (sole sul metallo,
// sull'acqua, fiamme e finestre di notte), in A i raggi di luce che attraversano l'aria.
const FX = /* glsl */ `
uniform sampler2D tColor;
uniform vec2 res;
uniform float thr;
uniform vec2 rayDir;
uniform float rayOn;
uniform float time;
varying vec2 vUv;

vec3 bright(vec2 uv) {
  vec3 c = texture2D(tColor, uv).rgb;
  float l = max(c.r, max(c.g, c.b));
  return c * (max(l - thr, 0.0) / max(l, 1e-4));
}
float lit(vec2 uv) {
  vec3 c = texture2D(tColor, uv).rgb;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  return smoothstep(0.08, 0.5, l);
}
void main() {
  vec2 px = 1.0 / res;
  // bagliore: 9 campioni a croce e diagonale, larghi due pixel del gioco
  vec3 b = bright(vUv) * 0.2;
  b += (bright(vUv + vec2(2.0, 0.0) * px) + bright(vUv - vec2(2.0, 0.0) * px) + bright(vUv + vec2(0.0, 2.0) * px) + bright(vUv - vec2(0.0, 2.0) * px)) * 0.12;
  b += (bright(vUv + vec2(4.0, 4.0) * px) + bright(vUv - vec2(4.0, 4.0) * px) + bright(vUv + vec2(4.0, -4.0) * px) + bright(vUv - vec2(-4.0, 4.0) * px)) * 0.08;
  float r = 0.0;
  if (rayOn > 0.001) {
    // raggi: la luce arriva da una direzione sola (il sole è fuori dallo schermo), quindi si
    // risale lungo quella direzione e si conta quanta luce libera c'è: dove passa fra alberi
    // e tetti lascia una scia nell'ombra, dove sbatte su un muro si interrompe
    float acc = 0.0;
    // la colonna d'aria sopra un punto al sole si vede spostata verso la luce: si cerca la luce
    // risalendo al contrario
    vec2 st = -rayDir * 0.022;
    float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 0.5;
    for (int i = 1; i <= 10; i++) acc += lit(vUv + st * (float(i) + j));
    acc /= 10.0;
    // fasci larghi e morbidi, come la luce che filtra fra le nuvole, che scorrono piano
    vec2 iso = normalize(rayDir * vec2(res.x / res.y, 1.0));
    vec2 perp = vec2(-iso.y, iso.x);
    float k = dot(vUv * vec2(res.x / res.y, 1.0), perp);
    float beams = 0.5 + 0.5 * sin(k * 9.0 + time * 0.12) * sin(k * 23.0 - time * 0.07 + 1.3);
    beams = smoothstep(0.25, 0.95, beams);
    r = acc * (0.35 + 0.65 * beams);
  }
  gl_FragColor = vec4(b, r);
}`;

const FRAG = /* glsl */ `
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform sampler2D tFx;
uniform vec2 res;
uniform float cNear;
uniform float cFar;
uniform float levels;
uniform float fxOn;
uniform float bloom;
uniform float rays;
uniform vec3 rayCol;
uniform vec3 grade;
uniform vec3 lift;
uniform float sepia;
varying vec2 vUv;

float b2(vec2 p) { return 2.0 * abs(p.x - p.y) + p.y; }
float bayer4(vec2 p) {
  p = floor(mod(p, 4.0));
  vec2 lo = mod(p, 2.0);
  vec2 hi = floor(p / 2.0);
  return (4.0 * b2(lo) + b2(hi)) / 16.0;
}

void main() {
  vec3 c = texture2D(tColor, vUv).rgb;
  if (fxOn > 0.5) {
    vec4 fx = texture2D(tFx, vUv);
    c += fx.rgb * bloom;
    c += rayCol * fx.a * rays;
  }
  // tonalità dell'ora (oro al tramonto, blu di notte) e un pavimento di luce blu: il buio
  // resta leggibile, i sentieri si vedono sempre
  c *= grade;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c += lift * (1.0 - smoothstep(0.0, 0.3, l));
  gl_FragColor = vec4(c, 1.0);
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
  // Qualità leggera: colore a 15 bit (32 livelli per canale) con la retinatura 4×4 delle console
  // anni '90. In alta risoluzione i livelli sono 255: colori pieni, e la retinatura toglie solo le bande.
  float b = bayer4(gl_FragCoord.xy) - 0.5;
  gl_FragColor.rgb = clamp(floor(gl_FragColor.rgb * levels + 0.5 + b) / levels, 0.0, 1.0);
}`;

/** Le impostazioni di luce che il mondo passa all'ultimo passaggio. */
export interface PostLook {
  bloom: number;
  bloomThr: number;
  rays: number;
  rayCol: THREE.Color;
  rayDir: THREE.Vector2;
  grade: THREE.Color;
  lift: THREE.Color;
}

/** righe massime sul lato corto dello schermo (oltre non si distinguono) */
const MAX_LINES = 1170;
/** gradini della risoluzione adattiva */
const STEPS = [1, 0.82, 0.68, 0.56];

export class PixelPipeline {
  readonly rt: THREE.WebGLRenderTarget;
  private fxRt: THREE.WebGLRenderTarget;
  private quadScene = new THREE.Scene();
  private quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private mat: THREE.ShaderMaterial;
  private fxMat: THREE.ShaderMaterial;
  private quad: THREE.Mesh;
  width = 1;
  height = 1;
  /** Quanti pixel dello schermo (CSS) per ogni pixel del gioco. */
  scale = 3;
  /** qualità scelta nelle opzioni: sotto 0,9 pixel grossi, 1 alta risoluzione che si adatta al
   *  telefono, sopra 1 sempre la risoluzione piena dello schermo */
  detail = 1;
  /** gradino della risoluzione adattiva (0 = piena) */
  private step = 0;
  private css = { w: 1, h: 1 };
  private last = 0;
  private win = { n: 0, ms: 0, bad: 0 };
  /** media dei fotogrammi prima dell'ultimo calo: se il calo non serve, si torna indietro */
  private before = 0;
  private holdUntil = 0;
  /** bagliore e raggi accesi (spenti nella qualità bassa e dove non servono) */
  fx = false;
  private clock = 0;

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
    this.fxRt = new THREE.WebGLRenderTarget(1, 1, {
      type: half ? THREE.HalfFloatType : THREE.UnsignedByteType,
      magFilter: THREE.LinearFilter,
      minFilter: THREE.LinearFilter,
      depthBuffer: false,
    });
    this.fxMat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FX,
      uniforms: {
        tColor: { value: this.rt.texture },
        res: { value: new THREE.Vector2(1, 1) },
        thr: { value: 1 },
        rayDir: { value: new THREE.Vector2(0, 1) },
        rayOn: { value: 0 },
        time: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        tColor: { value: this.rt.texture },
        tDepth: { value: this.rt.depthTexture },
        tFx: { value: this.fxRt.texture },
        res: { value: new THREE.Vector2(1, 1) },
        cNear: { value: 0.1 },
        cFar: { value: 100 },
        levels: { value: 31 },
        fxOn: { value: 0 },
        bloom: { value: 0 },
        rays: { value: 0 },
        rayCol: { value: new THREE.Color(1, 1, 1) },
        grade: { value: new THREE.Color(1, 1, 1) },
        lift: { value: new THREE.Color(0, 0, 0) },
        sepia: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.mat);
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);
  }

  /** Luce dell'ora: tonalità, pavimento della notte, bagliore e raggi. */
  setLook(l: PostLook | null) {
    const u = this.mat.uniforms;
    if (!l) {
      u.grade.value.setRGB(1, 1, 1);
      u.lift.value.setRGB(0, 0, 0);
      u.bloom.value = 0;
      u.rays.value = 0;
      this.fxMat.uniforms.rayOn.value = 0;
      return;
    }
    u.grade.value.copy(l.grade);
    u.lift.value.copy(l.lift);
    u.bloom.value = l.bloom;
    u.rays.value = l.rays;
    u.rayCol.value.copy(l.rayCol);
    this.fxMat.uniforms.thr.value = l.bloomThr;
    this.fxMat.uniforms.rayDir.value.copy(l.rayDir);
    this.fxMat.uniforms.rayOn.value = l.rays;
  }

  /** Seppia delle visioni: 0 colori veri, 1 tutto seppia. */
  setSepia(k: number) {
    this.mat.uniforms.sepia.value = Math.max(0, Math.min(1, k));
  }

  /** Alta risoluzione (qualità normale e nitida): i modelli si vedono interi, non a blocchi. */
  get sharp() {
    return this.detail >= 0.9;
  }

  /** Dimensiona il canvas: risoluzione dello schermo, oppure (qualità leggera) blocchi grossi. */
  setSize(cssW: number, cssH: number) {
    this.css = { w: cssW, h: cssH };
    const dpr = Math.min(window.devicePixelRatio || 1, 4);
    const short = Math.min(cssW, cssH) * dpr;
    const el = this.renderer.domElement;
    if (this.sharp) {
      const lines = Math.min(short, MAX_LINES) * (this.detail > 1 ? 1 : STEPS[this.step]);
      this.scale = short / lines;
      this.width = Math.max(1, Math.round((cssW * dpr) / this.scale));
      this.height = Math.max(1, Math.round((cssH * dpr) / this.scale));
    } else {
      this.scale = Math.max(2, Math.round(short / (400 * this.detail)));
      this.width = Math.ceil((cssW * dpr) / this.scale);
      this.height = Math.ceil((cssH * dpr) / this.scale);
    }
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(this.width, this.height, false);
    el.style.width = this.sharp ? `${cssW}px` : `${(this.width * this.scale) / dpr}px`;
    el.style.height = this.sharp ? `${cssH}px` : `${(this.height * this.scale) / dpr}px`;
    el.style.imageRendering = this.sharp ? 'auto' : 'pixelated';
    // bordi lisci dove i pixel sono pochi; sui telefoni a risoluzione piena sono già minuscoli
    // e più campioni costerebbero troppa memoria
    const n = this.width * this.height;
    const samples = !this.sharp || !this.renderer.capabilities.isWebGL2 ? 0 : n < 1.3e6 ? 4 : n < 2.2e6 ? 2 : 0;
    if (this.rt.samples !== samples) {
      this.rt.dispose();
      this.rt.samples = samples;
    }
    this.rt.setSize(this.width, this.height);
    // bagliore e raggi sono morbidi: restano piccoli, così il loro costo non cresce con lo schermo
    const k = Math.min(0.5, 240 / Math.min(this.width, this.height));
    this.fxRt.setSize(Math.max(1, Math.ceil(this.width * k)), Math.max(1, Math.ceil(this.height * k)));
    this.mat.uniforms.res.value.set(this.width, this.height);
    this.mat.uniforms.levels.value = this.sharp ? 255 : 31;
    const g = Math.min(1, 400 / Math.min(this.width, this.height));
    this.fxMat.uniforms.res.value.set(this.width * g, this.height * g);
    // qualità leggera: i vertici si agganciano ai pixel del gioco, un leggero tremolio da console
    // anni '90. In alta risoluzione la griglia è più fine di un pixel: niente tremolio
    const f = this.sharp ? 8 : 0.5;
    retroSnap.value.set(this.width * f, this.height * f);
    this.win = { n: 0, ms: 0, bad: 0 };
  }

  /** Se il telefono non regge, la risoluzione scende di un gradino; se scendere non serve (è lenta
   *  un'altra cosa, o il risparmio energetico tiene i 30 fps) si torna su. */
  private adapt() {
    const now = performance.now();
    const ms = now - this.last;
    this.last = now;
    // pause, caricamenti e schede nascoste non contano
    if (this.detail !== 1 || ms > 120 || ms <= 0) return;
    const w = this.win;
    w.n++;
    w.ms += ms;
    if (w.n < 90) return;
    const avg = w.ms / w.n;
    w.n = 0;
    w.ms = 0;
    if (this.before > 0) {
      const useful = avg < this.before * 0.92;
      this.before = 0;
      if (!useful) {
        this.step--;
        this.holdUntil = now + 60000;
        this.setSize(this.css.w, this.css.h);
        return;
      }
    }
    w.bad = avg > 19.5 ? w.bad + 1 : 0;
    if (w.bad >= 2 && this.step < STEPS.length - 1 && now > this.holdUntil) {
      this.before = avg;
      this.step++;
      this.setSize(this.css.w, this.css.h);
    }
  }

  /** Gli effetti nascono e muoiono di continuo: quando l'ultimo materiale di un tipo viene
   *  eliminato, three.js butta anche lo shader e la volta dopo lo ricompila (20-35 ms di
   *  blocco sul telefono). Teniamo vivo ogni shader già compilato: sono poche decine. */
  private pinned = 0;
  private pinPrograms() {
    const progs = (this.renderer.info as unknown as { programs: { usedTimes: number }[] | null }).programs;
    if (!progs || progs.length === this.pinned) return;
    for (const p of progs) {
      const q = p as { usedTimes: number; __pin?: boolean };
      if (!q.__pin) {
        q.__pin = true;
        q.usedTimes++;
      }
    }
    this.pinned = progs.length;
  }

  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera, dt = 0) {
    this.adapt();
    retroizeScene(scene);
    this.clock = (this.clock + dt) % 10000;
    this.mat.uniforms.cNear.value = camera.near;
    this.mat.uniforms.cFar.value = camera.far;
    this.renderer.setRenderTarget(this.rt);
    this.renderer.render(scene, camera);
    this.pinPrograms();
    const fx = this.fx && (this.mat.uniforms.bloom.value > 0 || this.mat.uniforms.rays.value > 0);
    this.mat.uniforms.fxOn.value = fx ? 1 : 0;
    if (fx) {
      this.fxMat.uniforms.time.value = this.clock;
      this.quad.material = this.fxMat;
      this.renderer.setRenderTarget(this.fxRt);
      this.renderer.render(this.quadScene, this.quadCam);
      this.quad.material = this.mat;
    }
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
