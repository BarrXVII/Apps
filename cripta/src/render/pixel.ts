// Stile low poly anni '90: texture granulose generate dal codice e un passaggio finale che disegna
// la scena a bassa risoluzione con il colore a 15 bit e la retinatura delle console di allora.
import * as THREE from 'three';
import { Adatta } from './adatta';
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

/** come le altre trame del mondo: nitide da vicino, ferme da lontano */
function ferma(t: THREE.CanvasTexture) {
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  return t;
}

/** Lastroni di pietra, una casella: tre lastre di misure diverse coi bordi vivi, angoli mangiati e una crepa. */
function floorTex() {
  const N = 64;
  const L = [[0, 0, 40, 34], [40, 0, 24, 34], [0, 34, 64, 30]];
  return ferma(makeTex(N, N, (px, rnd) => {
    const n1 = valueNoise(rnd, 16), n2 = valueNoise(rnd, 32), t = L.map(() => 0.7 + rnd() * 0.18);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const k = L.findIndex(([a, b, w, h]) => x >= a && x < a + w && y >= b && y < b + h);
        const [a, b, w, h] = L[k], lx = x - a, ly = y - b;
        const bx = Math.min(lx, w - 1 - lx), by = Math.min(ly, h - 1 - ly);
        const g = (n2(x / 2, y / 2) - 0.5) * 0.16 + (Math.round(n1(x / 4, y / 4) * 4) / 4 - 0.5) * 0.12;
        let v = t[k] + g;
        if (bx < 1 || by < 1 || bx + by < 4) v = 0.32 + g * 0.5;
        else if (ly < 3 || lx < 3) v += 0.12;
        else if (h - ly < 4 || w - lx < 4) v -= 0.13;
        px(x, y, v, 0.03);
      }
    let cx = 20 + Math.floor(rnd() * 20);
    for (let y = 36; y < 58; y++) {
      px(cx, y, 0.36);
      px(cx + 1, y, 0.86);
      if (rnd() < 0.5) cx += rnd() < 0.5 ? -1 : 1;
    }
  }, 11));
}

/** Conci sfalsati di corsi alti e bassi, malta incassata, spigolo in luce e colature d'umido (1×1,3). */
function brickTex(seed: number) {
  const W = 64, H = 84, corsi = [0, 18, 30, 48, 58, 74, 84];
  return ferma(makeTex(W, H, (px, rnd) => {
    const n = valueNoise(rnd, 16), m = valueNoise(rnd, 32), t = Array.from({ length: 40 }, () => 0.6 + rnd() * 0.26);
    for (let y = 0; y < H; y++) {
      let j = 0;
      while (corsi[j + 1] <= y) j++;
      const h = corsi[j + 1] - corsi[j], ly = y - corsi[j], w = j % 2 ? 21.333 : 32;
      for (let x = 0; x < W; x++) {
        const X = (x + (j % 2 ? 9 : j * 5)) % W, i = Math.floor(X / w), lx = X - i * w;
        const g = (m(x / 2, y / 2) - 0.5) * 0.17 + (Math.round(n(x / 4, y / 4) * 4) / 4 - 0.5) * 0.12;
        let v = t[j * 5 + i] + g;
        if (lx < 1.2 || ly < 1.2) v = 0.26 + g * 0.4;
        else if (ly < 3.4) v += 0.15;
        else if (h - ly < 2.6) v -= 0.17;
        else if (lx < 3) v += 0.06;
        else if (w - lx < 2.4) v -= 0.1;
        if (n(x / 4 + 9, 0.5) > 0.7) v *= 0.85;
        px(x, y, v, 0.04);
      }
    }
  }, seed));
}

/** Cima del muro: pietra levigata con il bordo smussato, venature e qualche scheggia. */
function capTex() {
  const N = 64;
  return ferma(makeTex(N, N, (px, rnd) => {
    const n = valueNoise(rnd, 16), m = valueNoise(rnd, 32);
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const e = Math.min(x, y, N - 1 - x, N - 1 - y);
        let v = 0.74 + (n(x / 4, y / 4) - 0.5) * 0.18 + (m(x / 2, y / 2) - 0.5) * 0.14;
        if (Math.abs(Math.sin((x + n(x / 6, y / 6) * 26) * 0.24)) < 0.05) v *= 0.8;
        if (e < 1.5) v *= 0.55;
        else if (e < 4) v += x < 4 || y < 4 ? 0.13 : -0.12;
        px(x, y, v, 0.03);
      }
  }, 23));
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
uniform vec2 lati;
varying vec2 vUv;

// lettura diretta del pixel: niente filtro, che sui colori a mezza precisione costa il doppio
vec3 punto(vec2 uv) { return texelFetch(tColor, ivec2(clamp(uv, vec2(0.0), vec2(0.9999)) * lati), 0).rgb; }
vec3 bright(vec2 uv) {
  vec3 c = punto(uv);
  float l = max(c.r, max(c.g, c.b));
  return c * (max(l - thr, 0.0) / max(l, 1e-4));
}
float lit(vec2 uv) {
  vec3 c = punto(uv);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  // i lampi dei colpi non sono sole: niente fasci che velano chi combatte
  return smoothstep(0.08, 0.5, l) * (1.0 - smoothstep(0.6, 0.9, l));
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
uniform sampler2D tFx;
uniform vec2 uvK;
uniform vec2 uvMax;
uniform vec2 passo;
uniform float liscia;
uniform vec2 lati;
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

// chiarore come lo vede l'occhio dopo la curva dei toni: serve a trovare i bordi
float chiaro(vec3 c) { float l = dot(c, vec3(0.299, 0.587, 0.114)); return sqrt(l / (1.0 + l)); }
vec3 scena(vec2 uv) { return texture2D(tColor, clamp(uv, vec2(0.0), uvMax)).rgb; }

/** Bordi levigati (FXAA): si cerca dove finisce lo scalino lungo il bordo e si legge il colore appena
 *  spostato di lato, così la scaletta diventa una riga dritta. Quasi ogni pixel si ferma al primo
 *  controllo; niente memoria in più, che con più campioni per pixel sarebbe il doppio. */
float vicino(ivec2 p) { return chiaro(texelFetch(tColor, p, 0).rgb); }
float ch(vec2 p) { return chiaro(texelFetch(tColor, clamp(ivec2(p / passo), ivec2(0), ivec2(lati) - 1), 0).rgb); }
vec3 levigata(vec2 uv) {
  // si ragiona sul centro del pixel della scena, anche quando è disegnata più piccola della tela
  ivec2 P = ivec2(uv / passo);
  vec2 q = (vec2(P) + 0.5) * passo;
  vec3 qui = texelFetch(tColor, P, 0).rgb;
  float M = chiaro(qui);
  float N = vicino(P + ivec2(0, 1)), S = vicino(P - ivec2(0, 1));
  float E = vicino(P + ivec2(1, 0)), W = vicino(P - ivec2(1, 0));
  float hi = max(M, max(max(N, S), max(E, W))), lo = min(M, min(min(N, S), min(E, W)));
  float salto = hi - lo;
  if (salto < max(0.04, hi * 0.12)) return uvK.x < 0.999 ? scena(uv) : qui;
  float NE = vicino(P + ivec2(1, 1)), SW = vicino(P - ivec2(1, 1));
  float NW = vicino(P + ivec2(-1, 1)), SE = vicino(P + ivec2(1, -1));
  float oriz = abs(NW + SW - 2.0 * W) + 2.0 * abs(N + S - 2.0 * M) + abs(NE + SE - 2.0 * E);
  float vert = abs(NW + NE - 2.0 * N) + 2.0 * abs(E + W - 2.0 * M) + abs(SW + SE - 2.0 * S);
  bool h = oriz >= vert;
  // da che parte sta il salto più forte
  float l1 = h ? S : W, l2 = h ? N : E;
  float g1 = abs(l1 - M), g2 = abs(l2 - M);
  float lato = h ? passo.y : passo.x;
  float medio = 0.5 * (l2 + M);
  if (g1 >= g2) { lato = -lato; medio = 0.5 * (l1 + M); }
  float soglia = 0.25 * max(g1, g2);
  vec2 orlo = q + (h ? vec2(0.0, lato * 0.5) : vec2(lato * 0.5, 0.0));
  vec2 v = h ? vec2(passo.x, 0.0) : vec2(0.0, passo.y);
  // si cammina lungo l'orlo nei due versi finché il salto cambia
  vec2 a = orlo - v, b = orlo + v;
  float da = ch(a) - medio, db = ch(b) - medio;
  bool fa = abs(da) >= soglia, fb = abs(db) >= soglia;
  float t = 1.5;
  for (int i = 0; i < 5; i++) {
    if (fa && fb) break;
    if (!fa) { a -= v * t; da = ch(a) - medio; fa = abs(da) >= soglia; }
    if (!fb) { b += v * t; db = ch(b) - medio; fb = abs(db) >= soglia; }
    t = i < 2 ? 2.0 : 4.0;
  }
  float ka = h ? (q.x - a.x) / passo.x : (q.y - a.y) / passo.y, kb = h ? (b.x - q.x) / passo.x : (b.y - q.y) / passo.y;
  float sposta = 0.5 - min(ka, kb) / (ka + kb);
  bool sotto = M < medio;
  if (((ka < kb ? da : db) < 0.0) == sotto) sposta = 0.0;
  // le cose più sottili di un pixel si ammorbidiscono appena
  float media = (2.0 * (N + S + E + W) + NW + NE + SW + SE) / 12.0;
  float s = smoothstep(0.0, 1.0, clamp(abs(media - M) / salto, 0.0, 1.0));
  sposta = max(sposta, s * s * 0.6);
  return scena(uv + (h ? vec2(0.0, lato * sposta) : vec2(lato * sposta, 0.0)));
}

void main() {
  vec3 c = liscia > 0.5 ? levigata(vUv * uvK) : uvK.x < 0.999 ? scena(vUv * uvK) : texelFetch(tColor, ivec2(gl_FragCoord.xy), 0).rgb;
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
  /** grandezza a cui si disegna la scena (la parte usata di `rt`) */
  width = 1;
  height = 1;
  /** grandezza della tela e di `rt`: quella piena, non cambia coi gradini */
  private pieno = { w: 1, h: 1 };
  /** Quanti pixel dello schermo (CSS) per ogni pixel del gioco. */
  scale = 3;
  /** qualità scelta nelle opzioni: sotto 0,9 pixel grossi, 1 alta risoluzione che si adatta al
   *  telefono, sopra 1 sempre la risoluzione piena dello schermo */
  detail = 1;
  /** gradino della risoluzione adattiva (0 = piena) */
  private adatta = new Adatta(STEPS.length);
  private last = 0;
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
      magFilter: THREE.LinearFilter,
      minFilter: THREE.LinearFilter,
      // la profondità serve solo mentre si disegna: finito il fotogramma si butta
      resolveDepthBuffer: false,
      stencilBuffer: false,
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
        lati: { value: new THREE.Vector2(1, 1) },
      },
      depthTest: false,
      depthWrite: false,
    });
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        tColor: { value: this.rt.texture },
        tFx: { value: this.fxRt.texture },
        uvK: { value: new THREE.Vector2(1, 1) },
        uvMax: { value: new THREE.Vector2(1, 1) },
        passo: { value: new THREE.Vector2(1, 1) },
        liscia: { value: 0 },
        lati: { value: new THREE.Vector2(1, 1) },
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
    const dpr = Math.min(window.devicePixelRatio || 1, 4);
    const short = Math.min(cssW, cssH) * dpr;
    const el = this.renderer.domElement;
    if (this.sharp) this.scale = short / Math.min(short, MAX_LINES);
    else this.scale = Math.max(2, Math.round(short / (400 * this.detail)));
    const tondo = this.sharp ? Math.round : Math.ceil;
    const W = Math.max(1, tondo((cssW * dpr) / this.scale)), H = Math.max(1, tondo((cssH * dpr) / this.scale));
    this.pieno = { w: W, h: H };
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(W, H, false);
    el.style.width = this.sharp ? `${cssW}px` : `${(W * this.scale) / dpr}px`;
    el.style.height = this.sharp ? `${cssH}px` : `${(H * this.scale) / dpr}px`;
    el.style.imageRendering = this.sharp ? 'auto' : 'pixelated';
    // bordi lisci: dove i pixel sono pochi più campioni per pixel; sui telefoni a risoluzione piena
    // costerebbero troppa memoria e li leviga l'ultimo passaggio
    const samples = this.sharp && this.renderer.capabilities.isWebGL2 && W * H < 1.3e6 ? 4 : 0;
    this.mat.uniforms.liscia.value = this.sharp && !samples ? 1 : 0;
    if (this.rt.samples !== samples) {
      this.rt.dispose();
      this.rt.samples = samples;
    }
    this.rt.setSize(W, H);
    // bagliore e raggi sono morbidi: restano piccoli, così il loro costo non cresce con lo schermo
    const k = Math.min(0.5, 240 / Math.min(W, H));
    this.fxRt.setSize(Math.max(1, Math.ceil(W * k)), Math.max(1, Math.ceil(H * k)));
    this.mat.uniforms.levels.value = this.sharp ? 255 : 31;
    this.gradua();
    this.adatta.riparti();
  }

  /**
   * Il gradino della risoluzione adattiva. Tela e bersagli restano quelli: si disegna in un angolo più
   * piccolo e l'ultimo passaggio lo ingrandisce. Rifarli a ogni cambio fermava il telefono per un attimo.
   */
  private gradua() {
    const { w: W, h: H } = this.pieno;
    const k = this.sharp && this.detail === 1 ? STEPS[this.adatta.gradino] : 1;
    const w = (this.width = Math.max(1, Math.round(W * k))), h = (this.height = Math.max(1, Math.round(H * k)));
    this.rt.viewport.set(0, 0, w, h);
    this.rt.scissor.set(0, 0, w, h);
    this.rt.scissorTest = true;
    const u = this.mat.uniforms;
    u.uvK.value.set(w / W, h / H);
    u.lati.value.set(w, h);
    this.fxMat.uniforms.lati.value.set(w, h);
    u.uvMax.value.set((w - 0.5) / W, (h - 0.5) / H);
    u.passo.value.set(1 / W, 1 / H);
    const g = Math.min(1, 400 / Math.min(w, h));
    this.fxMat.uniforms.res.value.set(w * g, h * g);
    // qualità leggera: i vertici si agganciano ai pixel del gioco, un leggero tremolio da console
    // anni '90. In alta risoluzione la griglia è più fine di un pixel: niente tremolio
    const f = this.sharp ? 8 : 0.5;
    retroSnap.value.set(w * f, h * f);
  }

  /** Se il telefono non regge, la risoluzione scende di un gradino; quando la scena si alleggerisce risale. */
  private adapt() {
    const now = performance.now();
    const ms = now - this.last;
    this.last = now;
    if (this.detail === 1 && this.adatta.passo(ms, now)) this.gradua();
  }

  /** Gli effetti nascono e muoiono di continuo: quando l'ultimo materiale di un tipo viene
   *  eliminato, three.js butta anche lo shader e la volta dopo lo ricompila (20-35 ms di
   *  blocco sul telefono). Teniamo vivo ogni shader già compilato: sono poche decine. */
  private pinned = 0;
  pinPrograms() {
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
