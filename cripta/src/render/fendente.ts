/**
 * FENDENTE A STRATI: l'effetto condiviso di ogni colpo di lama, artiglio, mazza, frusta o affondo.
 *
 * Un colpo è fatto di strati che nascono e muoiono a tempi diversi, mai una forma piena:
 *   1. faville sottili che appaiono per prime lungo la strada della lama;
 *   2. la PENNELLATA: larga, chiara, tagliata netta in testa, coi bordi interni sfrangiati;
 *   3. il filo più acceso sulla testa e sul bordo esterno (prende il bagliore del gioco);
 *   4. le BANDE DI VENTO, larghe e trasparenti, che la seguono in ritardo;
 *   5. la LINEA D'IMPATTO: una lente bianca, tangente alla lama, che schizza via;
 *   6. l'EROSIONE: la pennellata si consuma in trattini lungo l'arco, dalla coda verso la testa;
 *   7. l'IMPATTO sul bersaglio (`impatto`): schegge di luce spezzate, poche e nette.
 * Tutto sta in un solo disegno (istanze di un'unica forma, uno shader), con posti fissi: in gioco non
 * si crea e non si compila niente, e quando non c'è nessun colpo non si disegna nulla.
 *
 * COME SI USA (in View c'è `this.fendenti`; in SkillFx c'è `this.host.fendenti`):
 *
 *   fendenti.taglia({ x, z, dir: u.face, r: 2.1, colore: '#7fd0ff' });                    // taglio semplice
 *   fendenti.taglia({ x, z, dir, r: 2.4, tipo: 'giro', colore, peso: 1 });                // giro completo
 *   fendenti.taglia({ x, z, dir, r: 2, tipo: 'verticale', colore, peso: 1, ritardo: 0.1 }); // dall'alto
 *   fendenti.taglia({ x, z, dir, r: 2, incl: 0.6, senso: -1, colore });                   // diagonale, al contrario
 *   fendenti.impatto({ x, y: 0.8, z, dir, colore, peso: 0.6, critico });                  // sul bersaglio
 *
 * `dir` è lo sguardo (come Unit.face: 0 = +z). `incl` inclina il piano attorno allo sguardo: 0 = orizzontale,
 * +PI/2 = verticale (positivo = più alto dal lato dell'arma). `senso` -1 = dal lato dell'arma attraverso il corpo
 * (il diritto; dall'alto in basso se verticale), 1 = il rovescio (o dal basso in alto).
 * `critico: true` lo fa d'oro. `ritardo` in secondi: per farlo cadere sul contatto della posa (recita.ts).
 */
import * as THREE from 'three';

export type TipoTaglio = 'taglio' | 'doppio' | 'giro' | 'verticale' | 'montante' | 'affondo' | 'artigli' | 'falce' | 'frusta';

export interface Taglio {
  x: number;
  z: number;
  /** altezza del centro sopra il terreno (0.75 = petto) */
  y?: number;
  /** quota del terreno: la pennellata non ci entra mai */
  quota?: number;
  /** direzione dello sguardo, come Unit.face */
  dir: number;
  /** raggio esterno (o lunghezza, per affondo e frusta) */
  r: number;
  tipo?: TipoTaglio;
  /** ampiezza in radianti */
  arco?: number;
  /** larghezza della pennellata rispetto al raggio (0.4 = come nel riferimento) */
  largo?: number;
  /** inclinazione del piano attorno allo sguardo */
  incl?: number;
  /** alza (+) o abbassa (-) la punta del piano davanti */
  alza?: number;
  /** sposta il centro dell'arco di questi radianti nel verso positivo */
  centro?: number;
  senso?: 1 | -1;
  colore: string;
  /** 0 = colpetto, 1 = colpo pesante: faville, vento, linea e durata crescono insieme */
  peso?: number;
  critico?: boolean;
  /** secondi prima di partire */
  ritardo?: number;
  /** secondi che la testa impiega a fare tutto l'arco */
  durata?: number;
  /** niente linea d'impatto (colpo a vuoto, passaggi intermedi di una raffica) */
  muto?: boolean;
}

export interface Impatto {
  x: number;
  y?: number;
  z: number;
  /** direzione in cui va il colpo */
  dir: number;
  colore: string;
  peso?: number;
  critico?: boolean;
  ritardo?: number;
  /** la linea sale (+1) o scende (-1) invece di correre in piano */
  sale?: number;
}

const N = 224;
const PASSO = 28;
const FORMA = { colpo: 0, vento: 1, lente: 2, affondo: 4, soffio: 5, frusta: 6, stella: 7, solchi: 8 } as const;
const TIPI: Record<Exclude<TipoTaglio, 'doppio'>, { arco: number; largo: number; incl: number; centro: number; durata: number }> = {
  taglio: { arco: 3.3, largo: 0.42, incl: 0.18, centro: 0, durata: 0.12 },
  giro: { arco: Math.PI * 2.05, largo: 0.36, incl: 0.06, centro: 0, durata: 0.2 },
  verticale: { arco: 2.7, largo: 0.46, incl: Math.PI / 2, centro: 0.95, durata: 0.11 },
  montante: { arco: 2.6, largo: 0.4, incl: Math.PI / 2, centro: 0.55, durata: 0.12 },
  affondo: { arco: 0, largo: 0.17, incl: 0, centro: 0, durata: 0.08 },
  artigli: { arco: 2.1, largo: 0.5, incl: 0.75, centro: 0, durata: 0.1 },
  falce: { arco: 4.3, largo: 0.5, incl: 0.1, centro: 0, durata: 0.17 },
  frusta: { arco: 0, largo: 0.05, incl: 0.2, centro: 0, durata: 0.13 },
};

const VERT = /* glsl */ `
attribute vec4 iPos;   // centro, quota del terreno
attribute vec3 iAx;    // davanti (angolo 0)
attribute vec3 iAy;    // verso gli angoli positivi
attribute vec4 iForma; // forma, raggio, arco (col segno), angolo di partenza
attribute vec4 iTempo; // nascita, spazzata, erosione, seme
attribute vec4 iAltro; // larghezza, peso, opacita, additivo
attribute vec3 iChiaro;
attribute vec3 iTinta;
uniform float uOra;
varying vec2 vUv;
varying vec4 vForma;
varying vec4 vTempo;
varying vec4 vAltro;
varying vec3 vChiaro;
varying vec3 vTinta;
void main() {
  float t = uOra - iTempo.x, f = iForma.x;
  vUv = uv;
  vForma = iForma;
  vTempo = vec4(t, iTempo.y, iTempo.z, iTempo.w);
  vAltro = iAltro;
  vChiaro = iChiaro;
  vTinta = iTinta;
  // posto libero, o non ancora partito: un punto fuori campo
  if (t < 0.0 || t > iTempo.y + iTempo.z) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec3 p = iPos.xyz;
  vec3 occhio = normalize(cameraPosition - iPos.xyz);
  float avanti = 0.18;
  if (f < 1.5 || f > 7.5) {
    // arco: anello attorno al centro, appena a scodella
    float a = iForma.w + iForma.z * uv.x;
    float dentro = 1.0 - iAltro.x, fuori = 1.0;
    if (f > 0.5 && f < 1.5) { dentro = 1.0 - iAltro.x * 1.25; fuori = 1.32 + 0.1 * min(1.0, t / 0.3); }
    float r = iForma.y * mix(dentro, fuori, uv.y) * (1.0 + 0.05 * min(1.0, t / 0.25));
    p += (iAx * cos(a) + iAy * sin(a)) * r + cross(iAx, iAy) * 0.05 * iForma.y * (uv.y - 0.5);
  } else if (f < 2.5) {
    // lente: scatta lungo iAx e si assottiglia (linea d'impatto, faville, schegge)
    float k = clamp(t / (iTempo.y + iTempo.z), 0.0, 1.0);
    float cresce = min(1.0, t / max(0.001, iTempo.y));
    float x = uv.x * 2.0 - 1.0;
    float lungo = iForma.y * (0.15 + 0.85 * cresce) * (1.0 - 0.35 * k);
    vec3 lato = normalize(cross(iAx, occhio));
    float w = iAltro.x * (1.0 - x * x) * (1.0 - k) * (uv.y - 0.5) * 2.0;
    p += iAx * (x * lungo + iForma.z * (1.0 - (1.0 - k) * (1.0 - k))) + lato * w;
    p.y -= iForma.w * t * t;
    avanti = 0.9;
  } else if (f < 5.5) {
    // affondo: una lancia di luce dritta, larga a tre quarti e appuntita in testa
    vec3 lato = normalize(cross(iAx, occhio));
    float w = f > 4.5 ? iAltro.x * (0.8 + 1.5 * uv.x) : iAltro.x * pow(uv.x, 0.6) * (1.0 - pow(uv.x, 5.0)) * 1.25;
    p += iAx * iForma.y * uv.x + lato * (uv.y - 0.5) * 2.0 * w;
  } else if (f < 6.5) {
    // frusta: una curva a S che si srotola; la punta arriva per ultima e schiocca
    float s = min(1.0, t / iTempo.y), u = uv.x;
    float onda = sin(u * 7.0 - s * 6.0) * (1.0 - s) * 0.34 + sin(u * 3.1) * 0.12 * (1.0 - s * 0.6);
    float allunga = u * mix(0.35, 1.0, 1.0 - (1.0 - s) * (1.0 - s));
    vec3 lato = normalize(cross(iAx, occhio));
    p += (iAx * allunga + iAy * onda * iForma.z) * iForma.y + lato * (uv.y - 0.5) * 2.0 * iAltro.x * iForma.y * (1.15 - 0.75 * u);
  } else {
    // stella d'impatto: un foglio sempre rivolto a chi guarda
    vec3 dx = normalize(cross(vec3(0.0, 1.0, 0.0), occhio));
    vec3 dy = cross(occhio, dx);
    p += (dx * (uv.x * 2.0 - 1.0) + dy * (uv.y * 2.0 - 1.0)) * iForma.y;
    avanti = 0.9;
  }
  p.y = max(p.y, iPos.w + 0.05 + 0.03 * uv.y);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  // un filo davanti ai corpi, senza cambiare posto sullo schermo
  vec4 q = projectionMatrix * vec4(mv.xy, mv.z + avanti, 1.0);
  gl_Position.z = q.z / q.w * gl_Position.w;
}`;

const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uRumore;
varying vec2 vUv;
varying vec4 vForma;
varying vec4 vTempo;
varying vec4 vAltro;
varying vec3 vChiaro;
varying vec3 vTinta;
void main() {
  float f = vForma.x, t = vTempo.x, u = vUv.x, v = vUv.y, seme = vTempo.w;
  float s = clamp(t / vTempo.y, 0.0, 1.0);
  float testa = 1.0 - (1.0 - s) * sqrt(1.0 - s + 1e-4);
  vec3 col = vChiaro;
  float a = 1.0, add = vAltro.w;
  if (f > 1.5 && f < 2.5) {
    // lente: piena al centro, il bordo appena morbido
    float x = u * 2.0 - 1.0, y = v * 2.0 - 1.0;
    a = 1.0 - smoothstep(0.55, 1.0, abs(y));
    col = mix(vChiaro, vTinta, 0.35 * abs(x));
  } else if (f > 6.5 && f < 7.5) {
    // stella: punte di lunghezza diversa, spezzate, vuota al centro mentre si consuma
    vec2 q = vUv * 2.0 - 1.0;
    float r = length(q), an = atan(q.y, q.x) / 6.2831853;
    float k = clamp(t / (vTempo.y + vTempo.z), 0.0, 1.0);
    float n1 = texture2D(uRumore, vec2(seme, an)).r, n2 = texture2D(uRumore, vec2(seme + 0.37, an * 2.0)).g;
    float punta = 0.16 + 0.95 * pow(n1 * 0.65 + n2 * 0.45, 2.6);
    float apre = 1.0 - pow(1.0 - min(1.0, k * 2.4), 3.0);
    float fuori = punta * apre, dentro = fuori * smoothstep(0.12, 0.85, k) * 1.02;
    a = (1.0 - smoothstep(fuori - 0.035, fuori, r)) * smoothstep(dentro - 0.03, dentro + 0.01, r);
    col = mix(vChiaro, vTinta, smoothstep(0.05, 0.5, r / max(0.05, fuori)));
  } else {
    float lungo = f > 3.5 && f < 6.5 ? vForma.y * 0.42 : abs(vForma.z) * 0.34;
    vec2 q = vec2(u * lungo + seme, v * 0.5 + seme * 1.7);
    vec4 n = texture2D(uRumore, q);
    vec4 m = texture2D(uRumore, vec2(q.x * 1.8 + 0.21, v * 0.5 + seme));
    // ogni punto invecchia da quando ci è passata la lama: la coda si consuma per prima
    float eta = clamp((t - vTempo.y * (0.55 + 0.45 * u)) / vTempo.z, 0.0, 1.0);
    bool vento = (f > 0.5 && f < 1.5) || (f > 4.5 && f < 5.5);
    if (vento) {
      float lag = testa - 0.05;
      float orlo = smoothstep(0.0, 0.16, v) * (1.0 - smoothstep(0.72, 1.0, v));
      float bande = smoothstep(0.42, 0.56, n.b * 0.55 + 0.45 * (0.5 + 0.5 * sin(v * 24.0 + seme * 40.0)));
      a = bande * orlo * smoothstep(0.0, 0.1, u) * (1.0 - smoothstep(lag - 0.12, lag, u));
      a *= smoothstep(eta * 1.5 - 0.05, eta * 1.5 + 0.03, n.r * 0.55 + m.g * 0.35);
      col = vTinta;
    } else {
      // la testa è il filo della lama: la punta (bordo esterno) è avanti, il resto la segue di sbieco
      float capo = f < 0.5 ? testa - (1.0 - v) * (1.35 - 0.35 * v) * 0.42 / max(0.6, abs(vForma.z)) : f < 7.5 ? testa - abs(v * 2.0 - 1.0) * 0.16 : testa;
      capo += (n.r - 0.5) * 0.03;
      if (u > capo) discard;
      float vv = f > 3.5 && f < 6.5 ? 1.0 - abs(v * 2.0 - 1.0) : v;
      if (f > 7.5) {
        // tre solchi appuntiti ai due capi, sfalsati
        float c = v * 3.0, i = floor(c);
        float w = 1.0 - abs(fract(c) * 2.0 - 1.0);
        float uu = clamp((u - 0.05 * i) / 0.88, 0.0, 1.0);
        vv = w - 1.0 + 1.25 * pow(max(0.0, sin(3.14159 * pow(uu, 1.4))), 0.6);
      }
      // la coda si assottiglia verso il filo esterno, con il bordo interno sfrangiato
      float coda = smoothstep(-0.25, 0.75, u);
      float dentro = f < 0.5 ? min(0.9, 0.84 * pow(max(0.0, 1.0 - u / max(0.2, capo)), 0.8) + 0.3 * eta) : 0.0;
      float d = (vv - dentro) / (1.0 - dentro) + (n.r - 0.5) * (f < 0.5 ? 0.62 : 0.5) * (0.35 + 0.65 * (1.0 - vv));
      a = smoothstep(0.05, 0.1, d);
      // tagli scuri lungo il verso della lama, più fitti dentro
      a *= smoothstep(-0.04, 0.05, m.g - 0.2 - (f < 0.5 ? 0.13 + 0.24 * (1.0 - vv) : 0.17 * (1.0 - vv)) - 0.16 * eta);
      // erosione in trattini
      float dura = n.r * 0.5 + m.g * 0.3 + 0.18 * vv + 0.2 * u;
      a *= smoothstep(eta * 1.22 - 0.05, eta * 1.22 + 0.03, dura);
      float presso = 1.0 - clamp((capo - u) / 0.22, 0.0, 1.0);
      float luce = smoothstep(0.42, 0.56, m.r * 0.6 + vv * 0.32 + presso * 0.38 - eta * 0.12);
      // tre toni netti: filo e nucleo chiari, corpo saturo, bordo interno scuro
      float ombra = f < 0.5 ? 1.0 - smoothstep(0.16, 0.24, d + (m.b - 0.5) * 0.3) : 0.0;
      if (f < 0.5) luce *= smoothstep(0.34, 0.46, vv + presso * 0.4 + (m.b - 0.5) * 0.3);
      col = mix(mix(vTinta, vTinta * vTinta * 0.42, ombra), vChiaro, luce);
      // il filo: testa e bordo esterno più accesi
      col *= 1.0 + 0.85 * smoothstep(0.84, 0.97, vv) + 0.55 * smoothstep(capo - 0.06, capo - 0.03, u) * (1.0 - eta);
      a *= mix(0.82, 1.0, luce);
    }
  }
  a *= vAltro.z;
  if (a < 0.004) discard;
  gl_FragColor = vec4(col * a, a * (1.0 - add));
}`;

/** rumore ripetibile a strisce: r = strisce lunghe, g = strisce fitte, b = bande larghe */
function rumore(): THREE.DataTexture {
  const S = 128;
  let s = 90217;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const strato = (cx: number, cy: number) => {
    const g = Array.from({ length: cx * cy }, rnd);
    return (x: number, y: number) => {
      const fx = (x / S) * cx, fy = (y / S) * cy;
      const x0 = Math.floor(fx), y0 = Math.floor(fy);
      const l = (a: number, b: number, k: number) => a + (b - a) * k * k * (3 - 2 * k);
      const at = (i: number, j: number) => g[(j % cy) * cx + (i % cx)];
      return l(l(at(x0, y0), at(x0 + 1, y0), fx - x0), l(at(x0, y0 + 1), at(x0 + 1, y0 + 1), fx - x0), fy - y0);
    };
  };
  const canale = (a: (x: number, y: number) => number, b: (x: number, y: number) => number, k: number) => {
    const v = new Float32Array(S * S);
    let lo = 9, hi = -9;
    for (let i = 0; i < v.length; i++) {
      v[i] = a(i % S, (i / S) | 0) * (1 - k) + b(i % S, (i / S) | 0) * k;
      lo = Math.min(lo, v[i]);
      hi = Math.max(hi, v[i]);
    }
    return v.map((q) => (q - lo) / (hi - lo));
  };
  const r = canale(strato(4, 26), strato(9, 60), 0.35), g = canale(strato(6, 44), strato(13, 64), 0.4), b = canale(strato(3, 14), strato(6, 30), 0.3);
  const d = new Uint8Array(S * S * 4);
  for (let i = 0; i < S * S; i++) d.set([r[i] * 255, g[i] * 255, b[i] * 255, 255], i * 4);
  const t = new THREE.DataTexture(d, S, S);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  t.userData.shared = true;
  return t;
}

const BIANCO = new THREE.Color('#fff4ea');
const FUMO = new THREE.Color('#7a5a4c');
const ORO = new THREE.Color('#ffa81c');
const ORO_CHIARO = new THREE.Color('#ffe45a');
/** da dove guarda la camera del gioco (55 gradi): serve a non far mai vedere una lama di taglio */
const VISTA = new THREE.Vector3(0, 0.82, 0.57);

export class Fendenti {
  readonly mesh: THREE.Mesh;
  /** qualità bassa: niente vento e metà faville */
  leggero = false;
  private mat: THREE.ShaderMaterial;
  private geo: THREE.InstancedBufferGeometry;
  private dati = new Float32Array(N * PASSO);
  private buf = new THREE.InstancedInterleavedBuffer(this.dati, PASSO);
  private fine = new Float32Array(N);
  private ora = 0;
  private ultima = 0;
  private f = new THREE.Vector3();
  private l = new THREE.Vector3();
  private v = new THREE.Vector3();
  private c1 = new THREE.Color();
  private c2 = new THREE.Color();
  private c3 = new THREE.Color();
  private rnd = Math.random;

  constructor(scena?: THREE.Object3D) {
    const g = (this.geo = new THREE.InstancedBufferGeometry());
    const pezzi = 44;
    const uv = new Float32Array((pezzi + 1) * 4), idx: number[] = [];
    for (let i = 0; i <= pezzi; i++) {
      uv.set([i / pezzi, 0, i / pezzi, 1], i * 4);
      if (i < pezzi) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    g.setIndex(idx);
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((pezzi + 1) * 6), 3));
    this.buf.setUsage(THREE.DynamicDrawUsage);
    let o = 0;
    for (const [nome, n] of [['iPos', 4], ['iAx', 3], ['iAy', 3], ['iForma', 4], ['iTempo', 4], ['iAltro', 4], ['iChiaro', 3], ['iTinta', 3]] as const) {
      g.setAttribute(nome, new THREE.InterleavedBufferAttribute(this.buf, n, o));
      o += n;
    }
    g.instanceCount = 0;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: { uOra: { value: 0 }, uRumore: { value: rumore() } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      forceSinglePass: true,
      // colore già moltiplicato per l'alfa: ogni strato sceglie se coprire (pennellata) o sommare luce
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      toneMapped: false,
    });
    this.mat.userData.steady = true;
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 18;
    this.mesh.visible = false;
    this.mesh.name = 'fendenti';
    scena?.add(this.mesh);
  }

  /** per il riscaldamento: lo stesso materiale su una copia, così lo shader è pronto prima di giocare */
  warmObjects(): THREE.Object3D[] {
    const g = this.geo.clone();
    g.instanceCount = 1;
    const m = new THREE.Mesh(g, this.mat);
    m.frustumCulled = false;
    return [m];
  }

  /** avanza il tempo (rallentato nel fermo-immagine: il colpo resta sospeso a metà, come la lama) */
  tick(dt: number) {
    if (!this.ultima) return;
    this.ora += dt;
    let u = 0;
    for (let i = 0; i < this.ultima; i++) if (this.fine[i] > this.ora) u = i + 1;
    this.ultima = u;
    this.geo.instanceCount = u;
    this.mesh.visible = u > 0;
    if (!u) this.ora = 0;
    this.mat.uniforms.uOra.value = this.ora;
  }

  private posto(vita: number) {
    let i = 0, meno = 0;
    for (; i < N; i++) {
      if (i >= this.ultima || this.fine[i] <= this.ora) break;
      if (this.fine[i] < this.fine[meno]) meno = i;
    }
    if (i === N) i = meno;
    this.fine[i] = this.ora + vita;
    if (i >= this.ultima) this.ultima = i + 1;
    this.geo.instanceCount = this.ultima;
    this.mesh.visible = true;
    this.buf.needsUpdate = true;
    return i * PASSO;
  }

  /** scrive uno strato: tutto il resto della classe passa di qui */
  private strato(forma: number, x: number, y: number, z: number, quota: number, ax: THREE.Vector3, ay: THREE.Vector3, raggio: number, arco: number, da: number, ritardo: number, spazza: number, erode: number, largo: number, peso: number, op: number, add: number, chiaro: THREE.Color, tinta: THREE.Color) {
    const o = this.posto(ritardo + spazza + erode), d = this.dati;
    d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = quota;
    d[o + 4] = ax.x; d[o + 5] = ax.y; d[o + 6] = ax.z;
    d[o + 7] = ay.x; d[o + 8] = ay.y; d[o + 9] = ay.z;
    d[o + 10] = forma; d[o + 11] = raggio; d[o + 12] = arco; d[o + 13] = da;
    d[o + 14] = this.ora + ritardo; d[o + 15] = spazza; d[o + 16] = erode; d[o + 17] = this.rnd();
    d[o + 18] = largo; d[o + 19] = peso; d[o + 20] = op; d[o + 21] = add;
    d[o + 22] = chiaro.r; d[o + 23] = chiaro.g; d[o + 24] = chiaro.b;
    d[o + 25] = tinta.r; d[o + 26] = tinta.g; d[o + 27] = tinta.b;
  }

  private colori(colore: string, critico: boolean) {
    this.c2.set(colore);
    if (critico) {
      this.c1.copy(ORO_CHIARO).multiplyScalar(1.7);
      this.c2.copy(ORO).multiplyScalar(1.1);
    } else {
      // chiaro come il riferimento, appena sporco del colore dell'eroe; la tinta il colore si vede
      this.c1.copy(this.c2).lerp(BIANCO, 0.74).multiplyScalar(1.22);
      this.c2.lerp(BIANCO, 0.06).multiplyScalar(0.95);
    }
    this.c3.set(colore).lerp(FUMO, 0.55).multiplyScalar(0.8);
  }

  /** Una scheggia di luce: dove, verso dove (vettore qualsiasi), quanto lunga, larga e veloce. */
  scheggia(x: number, y: number, z: number, vx: number, vy: number, vz: number, lunga: number, larga: number, vita: number, colore: string, ritardo = 0, cade = 0) {
    this.v.set(vx, vy, vz);
    const sp = this.v.length() || 1;
    this.v.divideScalar(sp);
    this.c1.set(colore).lerp(BIANCO, 0.6).multiplyScalar(1.4);
    this.c2.set(colore);
    this.strato(FORMA.lente, x, y, z, 0, this.v, this.v, lunga, sp * vita, cade, ritardo, vita * 0.3, vita * 0.7, larga, 0, 1, 0.4, this.c1, this.c2);
  }

  taglia(o: Taglio) {
    if (o.tipo === 'doppio') {
      // due tagli incrociati, il secondo al contrario e un attimo dopo
      const i = o.incl ?? 0.6;
      this.taglia({ ...o, tipo: 'taglio', incl: i, muto: true });
      this.taglia({ ...o, tipo: 'taglio', incl: -i, senso: o.senso === -1 ? 1 : -1, ritardo: (o.ritardo ?? 0) + 0.08 });
      return;
    }
    const tipo = o.tipo ?? 'taglio', T = TIPI[tipo];
    const peso = Math.min(1, o.peso ?? 0.4), critico = !!o.critico, quota = o.quota ?? 0;
    const y = quota + (o.y ?? 0.75), rit = o.ritardo ?? 0, dur = o.durata ?? T.durata;
    const senso = o.senso ?? (tipo === 'montante' ? 1 : -1);
    const erode = 0.16 + 0.06 * peso + (critico ? 0.05 : 0);
    const largo = o.largo ?? T.largo, r = Math.max(0.5, o.r);
    this.colori(o.colore, critico);
    const { f, l, v } = this;
    const sd = Math.sin(o.dir), cd = Math.cos(o.dir), alza = o.alza ?? 0;
    f.set(sd * Math.cos(alza), Math.sin(alza), cd * Math.cos(alza));
    if (tipo === 'affondo' || tipo === 'frusta') {
      const incl = o.incl ?? T.incl;
      l.set(cd * Math.cos(incl), Math.sin(incl), -sd * Math.cos(incl));
      if (tipo === 'affondo') {
        this.strato(FORMA.affondo, o.x, y, o.z, quota, f, l, r, 0, 0, rit, dur, erode, largo * (0.8 + 0.5 * peso), peso, 1, 0.15, this.c1, this.c2);
        if (!this.leggero) this.strato(FORMA.soffio, o.x, y, o.z, quota, f, l, r * 1.08, 0, 0, rit + 0.015, dur * 1.2, erode * 1.3, largo * (0.75 + 0.6 * peso), peso, 0.42, 0, this.c3, this.c3);
      } else this.strato(FORMA.frusta, o.x, y, o.z, quota, f, l, r, senso, 0, rit, dur, erode, largo, peso, 1, 0.15, this.c1, this.c2);
      const n = Math.round((3 + 6 * peso) * (this.leggero ? 0.5 : 1));
      for (let i = 0; i < n; i++) {
        const d = r * (0.3 + this.rnd() * 0.7), k = (this.rnd() - 0.5) * largo * 5;
        this.strato(FORMA.lente, o.x + f.x * d + l.x * k, y + (this.rnd() - 0.5) * 0.3, o.z + f.z * d + l.z * k, quota, f, l, 0.05 + this.rnd() * 0.1, 0.3 + this.rnd() * 0.5, 0, rit + this.rnd() * 0.04, 0.05, 0.16 + this.rnd() * 0.12, 0.014, 0, 1, 0.5, this.c1, this.c2);
      }
      if (!o.muto) {
        // in punta: la linea corre avanti e, per la frusta, lo schiocco
        this.c2.copy(BIANCO).multiplyScalar(1.8);
        this.strato(FORMA.lente, o.x + f.x * r, y + f.y * r, o.z + f.z * r, quota, f, l, r * (0.3 + 0.25 * peso), 0.5, 0, rit + dur * 0.7, 0.05, 0.1, 0.03 + 0.02 * peso, 0, 1, 0.5, this.c2, this.c2);
        if (tipo === 'frusta') this.impatto({ x: o.x + f.x * r, y: y, z: o.z + f.z * r, dir: o.dir, colore: o.colore, peso: peso * 0.7, critico, ritardo: rit + dur * 0.85 });
      }
      return;
    }
    const incl = o.incl ?? T.incl;
    // sinistra di chi colpisce, inclinata verso l'alto
    l.set(cd * Math.cos(incl), Math.sin(incl), -sd * Math.cos(incl));
    if (alza) l.addScaledVector(f, -l.dot(f)).normalize();
    // un piano visto di taglio sparisce: lo si gira attorno allo sguardo quel che basta
    v.copy(VISTA).addScaledVector(f, -VISTA.dot(f));
    const vl = v.length();
    if (vl > 0.05) {
      v.divideScalar(vl);
      // seno dell'angolo fra il piano e chi guarda
      const s = l.dot(v), lim = 0.8;
      if (Math.abs(s) > lim) {
        const w = this.tmp.crossVectors(f, v).normalize();
        const segno = l.dot(w) >= 0 ? 1 : -1;
        l.copy(v).multiplyScalar(Math.sign(s) * lim).addScaledVector(w, segno * Math.sqrt(1 - lim * lim));
      }
    }
    const arco = o.arco ?? T.arco, centro = (o.centro ?? 0) + T.centro;
    const da = centro - (senso * arco) / 2;
    const forma = tipo === 'artigli' ? FORMA.solchi : FORMA.colpo;
    this.strato(forma, o.x, y, o.z, quota, f, l, r, senso * arco, da, rit, dur, erode, largo, peso, 1, 0.08, this.c1, this.c2);
    if (!this.leggero && tipo !== 'artigli') this.strato(FORMA.vento, o.x, y, o.z, quota, f, l, r, senso * arco, da, rit + 0.01, dur * 1.1, erode * 0.8, largo, peso, 0.4 + 0.12 * peso, 0, this.c3, this.c3);
    // faville: ci sono già quando la lama parte, e corrono nel suo verso
    const n = Math.round((3 + 7 * peso) * (this.leggero ? 0.5 : 1));
    for (let i = 0; i < n; i++) {
      const a = da + senso * arco * this.rnd(), q = r * (0.72 + this.rnd() * 0.5), ca = Math.cos(a), sa = Math.sin(a);
      v.set((-f.x * sa + l.x * ca) * senso, (-f.y * sa + l.y * ca) * senso, (-f.z * sa + l.z * ca) * senso);
      this.strato(FORMA.lente, o.x + (f.x * ca + l.x * sa) * q, y + (f.y * ca + l.y * sa) * q, o.z + (f.z * ca + l.z * sa) * q, quota, v, v, 0.05 + this.rnd() * 0.08, 0.2 + this.rnd() * 0.5, 0.6, Math.max(0, rit - 0.03 + this.rnd() * 0.05), 0.06, 0.2 + this.rnd() * 0.16, 0.013 + 0.006 * peso, 0, 1, 0.5, this.c1, this.c2);
    }
    if (o.muto) return;
    // linea d'impatto: tangente all'arco dove incontra il bersaglio, parte quando la testa ci passa
    const ac = tipo === 'verticale' ? -0.25 : tipo === 'montante' ? 0.15 : 0;
    const ca = Math.cos(ac), sa = Math.sin(ac), q = r * 0.93;
    v.set((-f.x * sa + l.x * ca) * senso, (-f.y * sa + l.y * ca) * senso, (-f.z * sa + l.z * ca) * senso);
    const passa = Math.min(1, Math.max(0, ((ac - da) * senso) / arco));
    this.c2.copy(BIANCO).multiplyScalar(1.9);
    this.strato(FORMA.lente, o.x + (f.x * ca + l.x * sa) * q, y + (f.y * ca + l.y * sa) * q, o.z + (f.z * ca + l.z * sa) * q, quota, v, v, r * (0.55 + 0.45 * peso), r * 0.6, 0, rit + dur * passa * 0.8, 0.055, 0.1, 0.028 + 0.022 * peso, 0, 1, 0.5, this.c2, this.c2);
  }
  private tmp = new THREE.Vector3();

  /** Il colpo che arriva: una stella spezzata, una linea lungo il colpo e schegge a cono. */
  impatto(o: Impatto) {
    const peso = Math.min(1, o.peso ?? 0.4), y = o.y ?? 0.8, rit = o.ritardo ?? 0;
    const { f, l, v } = this;
    this.colori(o.colore, !!o.critico);
    f.set(Math.sin(o.dir), 0, Math.cos(o.dir));
    l.set(0, 1, 0);
    const vita = 0.14 + 0.1 * peso;
    this.strato(FORMA.stella, o.x, y, o.z, 0, f, l, 0.45 + 0.5 * peso + (o.critico ? 0.25 : 0), 0, 0, rit, vita * 0.35, vita * 0.65, 0, peso, 1, 0.25, this.c1, this.c2);
    v.set(f.x, o.sale ?? (this.rnd() - 0.5) * 0.5, f.z).normalize();
    this.strato(FORMA.lente, o.x, y, o.z, 0, v, v, 0.5 + 0.8 * peso, 0.35, 0, rit, 0.045, 0.1, 0.03 + 0.03 * peso, 0, 1, 0.5, this.c1, this.c1);
    const n = Math.round((4 + 8 * peso) * (this.leggero ? 0.5 : 1));
    for (let i = 0; i < n; i++) {
      const a = o.dir + (this.rnd() - 0.5) * 2.2, su = this.rnd() * 0.9 - 0.15, vita2 = 0.16 + this.rnd() * 0.16;
      v.set(Math.sin(a), su, Math.cos(a)).normalize();
      this.strato(FORMA.lente, o.x + v.x * 0.15, y + v.y * 0.15, o.z + v.z * 0.15, 0, v, v, 0.08 + this.rnd() * 0.12 * (1 + peso), (0.6 + this.rnd() * 0.9) * (0.7 + peso * 0.7), 2.5, rit, vita2 * 0.3, vita2 * 0.7, 0.016 + 0.01 * peso, 0, 1, 0.5, this.c1, this.c2);
    }
  }
}
