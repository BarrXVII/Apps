/**
 * PIXFX: gli effetti a pixel di pixelfx dentro il gioco 3D.
 *
 * Effetti e ricette: pixelfx, Copyright (c) 2026 Patch, Copyright (c) 2026 Hugo Duprez, licenza MIT
 * (cripta/pixelfx/LICENSE e NOTICE.md). I fogli si rifanno con `node pixelfx/prepara.mjs`; l'elenco e'
 * in pixelfx/elenco.mjs, dove si aggiunge un effetto con una riga.
 *
 * COME SI USA
 *   pixfx.suona('lightning/lightning-strike', { x, z });                       un colpo, poi finisce da solo
 *   pixfx.suona('nature/tornado', { x, z, durata: 3, scala: 1.2 });            un ciclo, per 3 secondi
 *   const v = pixfx.suona('fire/fireball', { x, y: 0.8, z, dir, segue: p });   segue un oggetto {x, z, y?}: v.stop()
 *   pixfx.aTerra('fire/fire-ring', x, z, raggio, { tinta: 'ghiaccio' });       nel mondo, col fronte sul raggio vero
 *   pixfx.info('holy/smite')  ->  { durata, contatto, ciclo }                  in secondi
 *   pixfx.prepara(['fire/meteor', ...])                                        carica le pagine che servono (senza fermare)
 *
 * OPZIONI di suona
 *   y         altezza dell'ancora (0 = a terra, dove l'effetto poggia i piedi; 0,8 = petto); negativa: abbassa il
 *             disegno (sfere e buchi neri stanno alti nel loro foglio) ma l'ancora resta a terra
 *   dir       verso nel mondo, come `face` degli eroi (sin -> x, cos -> z). Gli effetti guardano a destra:
 *             `gira` true li ruota lungo il verso (proiettili, fendenti), altrimenti si specchiano soltanto
 *   scala     1 = un pixel dell'effetto e' 4,6 cm (un eroe e' alto 38 pixel). Meglio restare fra 0,7 e 1,4
 *   tinta     una tavolozza di TAVOLOZZE, un colore '#rrggbb' o una scala di colori scuro -> chiaro. Fumo e pietre
 *             restano grigi; col punto esclamativo ('!sabbia') si tingono anche quelli
 *   ritardo   secondi prima di partire
 *   contatto  fra quanti secondi deve cadere il colpo dell'effetto (0 = adesso): si salta la carica o si aspetta
 *   velocita  1 = tempi originali
 *   durata    solo per i cicli: quanto restano (senza, finche' non si chiama stop)
 *   strato    'dietro' | 'davanti' a chi sta nel punto; gli effetti a due strati lo fanno da soli
 *   vx vy vz  l'effetto si sposta (metri al secondo)
 *
 * COME FUNZIONA. Un solo disegno a istanze e un solo shader per tutto (cartelli verso la camera, decalcomanie a
 * terra, fronti che corrono). Le pagine sono indici di tavolozza da un byte; la tavolozza e' una riga di una piccola
 * texture, quindi cambiare tinta non costa memoria. Le pagine si scompattano fuori dal filo del gioco e salgono
 * sulla scheda video una per fotogramma; ne restano al massimo POSTI (1 MB l'una), le meno usate lasciano il posto.
 * Se una pagina non c'e' ancora l'effetto si salta e la pagina si carica per la volta dopo: mai un'attesa in lotta.
 */
import * as THREE from 'three';
import { PX, PXO, RETINO } from './grana';
import { INDICE_FX, LATO_FX, PAGINE_FX, type RigaFx } from './pixelfx-indice';

export type NomeFx = keyof typeof INDICE_FX;

/** scale di colore, scuro -> chiaro (da src/core/color.js di pixelfx) */
export const TAVOLOZZE = {
  fuoco: ['#1f0b10', '#4a1118', '#8c1d1c', '#cc3a1a', '#f2701f', '#ffae35', '#ffe27a', '#fff8d6'],
  brace: ['#1a0a0e', '#3d1012', '#701a14', '#a8301a', '#e0561e', '#ff8a2a', '#ffc46a'],
  ghiaccio: ['#0c1430', '#162c5c', '#1f4f94', '#2f7fcc', '#58b4ec', '#9bdcff', '#d8f4ff', '#ffffff'],
  acqua: ['#081830', '#0e2e5a', '#14508c', '#1c76bc', '#36a2e0', '#78ccf4', '#c4ecff', '#ffffff'],
  fulmine: ['#0a0f2e', '#172a78', '#2550d0', '#3f8cff', '#7cc8ff', '#c8f0ff', '#ffffff'],
  volt: ['#24160a', '#5e3a0c', '#a8680f', '#e8a218', '#ffd23c', '#fff08a', '#ffffff'],
  veleno: ['#0d1a0c', '#173a14', '#265e18', '#3f8a1e', '#6cb82a', '#a8e04a', '#e0ff8a'],
  sacro: ['#2a1c08', '#5a3e10', '#9a6c18', '#d8a428', '#ffd84a', '#fff09a', '#fffbe6', '#ffffff'],
  cura: ['#08201a', '#0f3f2c', '#17663e', '#24924e', '#3ec466', '#7ee88a', '#c8ffc4', '#ffffff'],
  arcano: ['#140a26', '#2b1252', '#481c88', '#6b2cc0', '#9a48ec', '#c684ff', '#ecc8ff', '#ffffff'],
  ombra: ['#050308', '#0f0a18', '#1c1230', '#2c1a4a', '#4a2478', '#7a3cc0', '#b886f0', '#f2e2ff'],
  sangue: ['#14040a', '#3a0a14', '#6a101c', '#a01824', '#d42a30', '#ff5040', '#ffb49a', '#fff0e0'],
  terra: ['#140e0a', '#2a1e14', '#47321e', '#69492a', '#8e6638', '#b88a52', '#dcb47c'],
  pietra: ['#0e0e12', '#1c1c24', '#2c2c38', '#42424f', '#5c5c6b', '#7d7d8c', '#a4a4b2', '#d0d0da'],
  oro: ['#1e1206', '#4a2c08', '#86520c', '#c48412', '#f0b424', '#ffe066', '#fff6c4', '#ffffff'],
  foglia: ['#0c1a0e', '#163418', '#225224', '#357530', '#4f9a3a', '#7cc048', '#b4e070', '#e4ffb0'],
  metallo: ['#0c0e14', '#1c2230', '#2e3648', '#4a5468', '#6e7a90', '#9aa6ba', '#d0d8e6', '#ffffff'],
  osso: ['#1a1814', '#3a352c', '#5e5648', '#8a806c', '#b8ad96', '#e4dcc8', '#fffaf0'],
  rosa: ['#1a0516', '#3d0a33', '#701560', '#b0228f', '#f53cd1', '#ff86e6', '#ffd2f6', '#ffffff'],
  mare: ['#041418', '#08303a', '#0c5260', '#108088', '#18b4b0', '#4ce8d8', '#b4fff0', '#ffffff'],
  notte: ['#07060d', '#131026', '#241f44', '#3c3470', '#5f55a8', '#9288dc', '#ccc6ff', '#ffffff'],
  sabbia: ['#1c1610', '#33281c', '#4f3f2c', '#7a6040', '#a88450', '#d8b070', '#f4dca4', '#fff6dc'],
} as const satisfies Record<string, readonly string[]>;
export type Tinta = keyof typeof TAVOLOZZE | (string & {}) | readonly string[];

/** metri per pixel dell'effetto a scala 1 */
export const PASSO = 0.046;
const MAX = 1400;
const VALORI = 20;
/** pagine tenute insieme sulla scheda video (1 MB l'una) */
export const POSTI = 28;
const RIGHE = 256;
const COLONNE = 64;

const MODO = { cartello: 0, terra: 1, fronte: 2, brucia: 3 } as const;

const VERT = /* glsl */ `
uniform vec2 uPxO; // dove comincia la griglia (grana.ts)
uniform vec2 uPx; // lato del quadretto comune: punti, frazione dell'altezza
attribute vec4 iP; // punto, spinta verso la camera
attribute vec4 iR; // riquadro nel foglio
attribute vec4 iO; // scostamento, passo, rotazione
attribute vec4 iQ; // posto, riga di tavolozza, modo, specchio
attribute vec4 iX; // resta 0-1, e tre valori liberi
varying vec2 vT;
flat varying vec4 vR;
flat varying vec4 vQ;
flat varying vec4 vX;
flat varying vec2 vO;
varying vec2 vL;
void main() {
  vec2 c = position.xy;
  vQ = iQ; vX = iX; vR = iR; vO = iP.xz;
  float passo = iO.z, cr = cos(iO.w), sr = sin(iO.w);
  if (iQ.z > 0.5) {
    // sul terreno: il foglio e' visto dall'alto, il basso del foglio viene verso la camera
    vec2 q;
    if (iQ.z < 1.5) { q = (iO.xy + c * iR.zw) * passo; vT = iR.xy + c * iR.zw; }
    else { q = (c * 2.0 - 1.0) * iX.y; vT = q; }
    if (iQ.w > 0.5) q.x = -q.x;
    q = vec2(q.x * cr + q.y * sr, -q.x * sr + q.y * cr);
    vL = q;
    vec4 mv = viewMatrix * vec4(iP.x + q.x, iP.y + 0.03, iP.z + q.y, 1.0);
    gl_Position = projectionMatrix * mv;
    vec4 b = projectionMatrix * vec4(mv.xy, mv.z + 0.1 + iP.w, 1.0);
    gl_Position.z = b.z / b.w * gl_Position.w;
    return;
  }
  // la riga di mezzo cade sul punto a terra: sopra il cartello sta "in piedi", sotto "sdraiato"
  float meta = clamp(-iO.y / max(iR.w, 1.0), 0.0, 1.0);
  float v = c.y < 0.25 ? 0.0 : c.y > 0.75 ? 1.0 : meta;
  vT = iR.xy + vec2(c.x, v) * iR.zw;
  vL = vT;
  vec2 q = vec2(iO.x + c.x * iR.z, -(iO.y + v * iR.w)) * passo;
  if (iQ.w > 0.5) q.x = -q.x;
  q = vec2(q.x * cr - q.y * sr, q.x * sr + q.y * cr);
  vec4 mv = viewMatrix * vec4(iP.xyz, 1.0);
  // un pixel dell'effetto = un quadretto del gioco, quando la misura e' gia' quasi quella
  float cella = uPx.y * 2.0 * -mv.z / projectionMatrix[1][1], rap = passo / cella, giusto = max(1.0, floor(rap + 0.5));
  bool dritto = abs(rap / giusto - 1.0) < 0.16;
  if (dritto) q *= giusto / rap;
  mv.xy += q;
  // profondita' come se fosse dritto in piedi nel mondo: davanti copre, dietro e' coperto
  vec3 su = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
  float dz = q.y > 0.0 ? q.y * su.z / max(su.y, 0.2) : -q.y * su.y / max(su.z, 0.2);
  gl_Position = projectionMatrix * mv;
  vec4 b = projectionMatrix * vec4(mv.xy, min(mv.z + dz + iP.w, -0.6), 1.0);
  gl_Position.z = b.z / b.w * gl_Position.w;
  if (dritto && abs(sr) < 0.001) {
    // e l'ancora cade sullo spigolo di un quadretto
    vec4 o = projectionMatrix * viewMatrix * vec4(iP.xyz, 1.0);
    vec2 passi = vec2(uPx.y * 2.0 * projectionMatrix[0][0] / projectionMatrix[1][1], uPx.y * 2.0);
    vec2 ndc = (o.xy / o.w + 1.0) / passi - uPxO / uPx.x;
    gl_Position.xy += (floor(ndc + 0.5) - ndc) * passi * gl_Position.w;
  }
}`;

const FRAG = /* glsl */ `
precision highp float;
precision highp sampler2DArray;
uniform sampler2DArray uFogli;
uniform sampler2D uTav;
varying vec2 vT;
flat varying vec4 vR;
flat varying vec4 vQ;
flat varying vec4 vX;
flat varying vec2 vO;
varying vec2 vL;
${RETINO}
float cas(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  // tutto si legge al centro del quadretto comune: i pixel hanno la stessa grandezza ovunque
  vec2 cella = quadretto(), salto = alCentro(cella);
  vec2 T = vT + dFdx(vT) * salto.x + dFdy(vT) * salto.y, L = vL + dFdx(vL) * salto.x + dFdy(vL) * salto.y;
  if (vQ.z < 1.5) {
    if (T.x < vR.x || T.y < vR.y || T.x >= vR.x + vR.z || T.y >= vR.y + vR.w) discard;
    ivec2 t = ivec2(floor(T));
    float i = floor(texelFetch(uFogli, ivec3(t, int(vQ.x + 0.5)), 0).r * 255.0 + 0.5);
    if (i < 0.5) discard;
    if (vX.x < 0.999 && vX.x <= retino4(cella)) discard;
    gl_FragColor = texelFetch(uTav, ivec2(int(i), int(vQ.y + 0.5)), 0);
    return;
  }
  // disegnati qui; la grana della fuliggine e' ferma nel mondo
  float passo = ${PASSO.toFixed(4)};
  vec2 g = floor((vO + L) / passo), p = L;
  float d = length(p), b = retino4(cella), r = vX.y;
  float an = atan(p.x, p.y);
  // arco: vX.w > 0 = mezza apertura in radianti attorno al davanti del foglio
  if (vX.w > 0.0) { vec2 q = T; if (abs(atan(q.x, q.y)) > vX.w) discard; }
  float col, a;
  if (vQ.z < 2.5) {
    // fronte: filo bianco, poi tre gradini che si spengono verso l'interno
    float sega = (cas(vec2(floor(an * 11.0 * max(r, 0.6)), 3.0)) - 0.5) * 2.4 + (cas(vec2(floor(an * 4.0 * max(r, 0.6)), 7.0)) - 0.5) * 2.0;
    float u = (r - passo * 2.5 - d + sega * passo) / (vX.z * passo);
    if (u < 0.0 || u > 1.0) discard;
    col = u < 0.15 ? 7.0 : u < 0.4 ? 6.0 : u < 0.7 ? 5.0 : 3.0;
    a = vX.x * (u < 0.4 ? 1.2 : 1.15 - u);
    if (a <= b) discard;
  } else {
    // bruciatura: fuliggine a grana, qualche brace, poi si sgretola
    float n = cas(g), q = d / max(r, 0.01);
    if (q > 1.0 - n * 0.12) discard;
    a = vX.x * (0.62 - q * 0.3) + (cas(floor(g / 5.0)) - 0.5) * 0.3 * vX.x;
    float brace = vX.z;
    if (n < 0.05 * brace) { col = brace > 0.6 ? 6.0 : brace > 0.3 ? 5.0 : 4.0; }
    else { if (a <= b) discard; col = 0.0; }
  }
  gl_FragColor = texelFetch(uTav, ivec2(int(col), int(vQ.y + 0.5)), 0);
}`;

interface Pronto {
  nome: string;
  pagina: number;
  strati: number;
  ciclo: boolean;
  terra: boolean;
  durata: number;
  contatto: number;
  tempi: Float32Array;
  q: Int16Array;
  pal: Uint8Array;
  grigio: boolean;
}
const byte = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const pronti = new Map<string, Pronto>();
function leggi(nome: string): Pronto | null {
  let e = pronti.get(nome);
  if (e) return e;
  const r = (INDICE_FX as Record<string, RigaFx>)[nome];
  if (!r) return null;
  const t = new Uint16Array(byte(r[6]).buffer), pal = byte(r[8]);
  let g = 0;
  for (let i = 0; i < pal.length; i += 4) {
    const M = Math.max(pal[i], pal[i + 1], pal[i + 2]), m = Math.min(pal[i], pal[i + 1], pal[i + 2]);
    if (M - m < M * 0.22) g++;
  }
  e = { nome, pagina: r[0], strati: r[1], ciclo: !!r[2], terra: !!r[3], durata: r[4] / 1000, contatto: r[5] / 1000, tempi: Float32Array.from(t, (v) => v / 1000), q: new Int16Array(byte(r[7]).buffer), pal, grigio: g > pal.length / 8 };
  pronti.set(nome, e);
  return e;
}

// ───────────── colori: quello che si vede dev'essere quello della tavolozza ─────────────
// L'ultimo passaggio schiaccia le luci (ACES, esposizione 1,15): qui si fa il conto al contrario.
const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const OUT = new THREE.Matrix3().set(1.60475, -0.53108, -0.07367, -0.10208, 1.10813, -0.00605, -0.00327, -0.07276, 1.07602).invert();
const IN = new THREE.Matrix3().set(0.59719, 0.35458, 0.04823, 0.076, 0.90834, 0.01566, 0.0284, 0.13383, 0.83777).invert();
const v3 = new THREE.Vector3();
/** colore a schermo (0-1, sRGB) -> luce di scena che lo produce */
function scena(r: number, g: number, b: number): THREE.Vector3 {
  v3.set(lin(r), lin(g), lin(b)).applyMatrix3(OUT);
  const f = (y: number) => {
    const v = Math.min(0.85, Math.max(0, y)), A = 1 - 0.983729 * v, B = 0.0245786 - 0.432951 * v, C = -(0.000090537 + 0.238081 * v);
    return (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A);
  };
  v3.set(f(v3.x), f(v3.y), f(v3.z)).applyMatrix3(IN).multiplyScalar(0.6 / 1.15);
  return v3.set(Math.max(0, v3.x), Math.max(0, v3.y), Math.max(0, v3.z));
}
const luma = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;

/** da una tinta qualsiasi a otto gradini scuro -> chiaro (0-1) */
function scala8(t: Tinta): number[][] {
  let s: readonly string[];
  if (typeof t !== 'string') s = t;
  else if (t in TAVOLOZZE) s = TAVOLOZZE[t as keyof typeof TAVOLOZZE];
  else {
    const c = new THREE.Color(t).convertLinearToSRGB(), h = { h: 0, s: 0, l: 0 };
    c.getHSL(h);
    return [0.07, 0.15, 0.27, 0.41, 0.56, 0.71, 0.87, 1].map((l, i) => { c.setHSL((h.h + (i - 4) * 0.008 + 1) % 1, Math.min(1, h.s * (i > 5 ? 0.9 : 1)), l); return [c.r, c.g, c.b]; });
  }
  const n = s.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255));
  return Array.from({ length: 8 }, (_, i) => n[Math.round((i * (n.length - 1)) / 7)]);
}
/** il colore della scala con la stessa luminosita' */
function sullaScala(s: number[][], L: number): number[] {
  for (let i = 0; i < 7; i++) {
    const a = luma(s[i][0], s[i][1], s[i][2]), b = luma(s[i + 1][0], s[i + 1][1], s[i + 1][2]);
    if (L <= b || i === 6) {
      const k = Math.min(1, Math.max(0, (L - a) / Math.max(1e-3, b - a)));
      return [0, 1, 2].map((j) => s[i][j] + (s[i + 1][j] - s[i][j]) * k);
    }
  }
  return s[7];
}

export interface OpzioniFx {
  x: number;
  z: number;
  y?: number;
  dir?: number;
  gira?: boolean;
  scala?: number;
  tinta?: Tinta;
  ritardo?: number;
  contatto?: number;
  velocita?: number;
  durata?: number;
  strato?: 'dietro' | 'davanti';
  specchia?: boolean;
  /** rotazione in piu', in radianti (antiorario a schermo; per le decalcomanie attorno alla verticale) */
  ruota?: number;
  vx?: number;
  vy?: number;
  vz?: number;
  segue?: { x: number; z: number; y?: number };
  /** centra il disegno sul punto dato: quanti pixel sta il suo cuore sopra l'origine */
  cuore?: number;
  /** si ferma prima della fine (secondi dell'effetto) */
  fino?: number;
}
export interface OpzioniTerra {
  y?: number;
  durata?: number;
  tinta?: Tinta;
  ritardo?: number;
  /** solo uno spicchio: verso e apertura in radianti */
  dir?: number;
  arco?: number;
  velocita?: number;
  contatto?: number;
}

/** Un effetto in corso. */
export class Voce {
  viva = false;
  fx: Pronto | null = null;
  modo = 0;
  x = 0; y = 0; z = 0;
  vx = 0; vy = 0; vz = 0;
  rot = 0;
  spec = false;
  passo = PASSO;
  riga = 0;
  t = 0;
  vel = 1;
  fine = 0;
  spinta = 0;
  strato = 0;
  cuore = 0;
  resta = 1;
  /** quando si e' chiesto di finire (secondi della voce), -1 = no */
  ferma = -1;
  segue: { x: number; z: number; y?: number } | null = null;
  dy = 0;
  /** disegno abbassato, in pixel dell'effetto */
  giu = 0;
  quadro = -1;
  // fronti e bruciature
  r0 = 0; r1 = 0; corsa = 0; spesso = 0; arco = 0;
  chiave = 0;
  /** la voce che completa questa (l'altro strato) */
  altra: Voce | null = null;
  /** finisce sgretolandosi, invece di sparire */
  stop(subito = false) {
    if (this.ferma < 0) this.ferma = subito ? -2 : this.t;
    if (subito) this.fine = 0;
    this.altra?.stop(subito);
  }
  /** gira il disegno verso `dir` (per chi segue un oggetto che curva) */
  verso(dir: number) {
    const dx = Math.sin(dir), a = Math.atan2(-Math.cos(dir) * 0.82, dx);
    this.spec = dx < 0;
    this.rot = dx < 0 ? a - Math.PI : a;
    this.altra?.verso(dir);
  }
  sposta(x: number, z: number, y = this.y) {
    this.x = x; this.z = z; this.y = y;
    this.altra?.sposta(x, z, y);
  }
}

type Ricetta = (px: PixFx, x: number, z: number, r: number, o: OpzioniTerra) => void;
const RICETTE = new Map<string, { fa: Ricetta; durata: number; contatto: number; usa: readonly NomeFx[] }>();
/** Aggiunge un effetto a terra. `usa`: i fogli che gli servono (per caricarli prima). */
export function ricetta(nome: string, durata: number, contatto: number, usa: readonly NomeFx[], fa: Ricetta) {
  RICETTE.set(nome, { fa, durata, contatto, usa });
}

export class PixFx {
  readonly mesh: THREE.Mesh;
  /** qualita' bassa: meta' dei pezzi */
  leggero = false;
  private geo = new THREE.InstancedBufferGeometry();
  private dati = new Float32Array(MAX * VALORI);
  private buf = new THREE.InstancedInterleavedBuffer(this.dati, VALORI);
  private mat: THREE.ShaderMaterial;
  private fogli: THREE.DataArrayTexture;
  private tav: THREE.DataTexture;
  private tavD = new Uint16Array(RIGHE * COLONNE * 4);
  private righe = new Map<string, number>();
  private righeUso = new Float64Array(RIGHE);
  private righeChi: string[] = [];
  /** pagina -> posto (-1 non c'e'), e quando e' servita l'ultima volta */
  private posto = new Int16Array(PAGINE_FX).fill(-1);
  private chi = new Int16Array(POSTI).fill(-1);
  private uso = new Float64Array(PAGINE_FX);
  private attese = new Map<number, Promise<void>>();
  private arrivate: { n: number; d: Uint8Array<ArrayBuffer> }[] = [];
  private renderer: THREE.WebGLRenderer | null = null;
  private vive: Voce[] = [];
  private riserva: Voce[] = [];
  private ora = 0;
  private seme = 7;
  /** effetti chiesti e saltati perche' la pagina non c'era (per le prove) */
  mancati = 0;

  constructor(scena3: THREE.Object3D) {
    const g = this.geo;
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 0.5, 0, 1, 0.5, 0, 0, 1, 0, 1, 1, 0], 3));
    g.setIndex([0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5]);
    this.buf.setUsage(THREE.DynamicDrawUsage);
    ['iP', 'iR', 'iO', 'iQ', 'iX'].forEach((n, i) => g.setAttribute(n, new THREE.InterleavedBufferAttribute(this.buf, 4, i * 4)));
    g.instanceCount = 0;
    this.fogli = new THREE.DataArrayTexture(null, LATO_FX, LATO_FX, Math.min(POSTI, Math.max(1, PAGINE_FX)));
    this.fogli.format = THREE.RedFormat;
    this.fogli.type = THREE.UnsignedByteType;
    this.fogli.minFilter = this.fogli.magFilter = THREE.NearestFilter;
    this.fogli.unpackAlignment = 1;
    this.fogli.source.dataReady = false;
    this.fogli.needsUpdate = true;
    this.tav = new THREE.DataTexture(this.tavD, COLONNE, RIGHE, THREE.RGBAFormat, THREE.HalfFloatType);
    this.tav.minFilter = this.tav.magFilter = THREE.NearestFilter;
    this.tav.needsUpdate = true;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG,
      uniforms: { uFogli: { value: this.fogli }, uTav: { value: this.tav }, uPx: PX, uPxO: PXO },
      transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, toneMapped: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });
    this.mat.userData.steady = true;
    this.mat.userData.shared = true;
    this.mesh = new THREE.Mesh(g, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 18;
    this.mesh.name = 'pixfx';
    scena3.add(this.mesh);
  }

  warmObjects(): THREE.Object3D[] {
    const g = this.geo.clone();
    g.instanceCount = 1;
    const m = new THREE.Mesh(g, this.mat);
    m.frustumCulled = false;
    return [m];
  }

  /** Da chiamare una volta col renderer: comincia a caricare le pagine (tutte, se ci stanno). */
  avvia(renderer: THREE.WebGLRenderer) {
    this.renderer = renderer;
    renderer.initTexture(this.fogli);
    renderer.initTexture(this.tav);
    if (PAGINE_FX <= POSTI) for (let i = 0; i < PAGINE_FX; i++) void this.pagina(i);
  }

  info(nome: string): { durata: number; contatto: number; ciclo: boolean } | null {
    const r = RICETTE.get(nome);
    if (r) return { durata: r.durata, contatto: r.contatto, ciclo: false };
    const e = leggi(nome);
    return e && { durata: e.durata, contatto: e.contatto, ciclo: e.ciclo };
  }
  haATerra(nome: string) {
    return RICETTE.has(nome);
  }

  /** Carica le pagine di questi effetti. La promessa finisce quando sono pronte da mostrare. */
  prepara(nomi: Iterable<string>): Promise<unknown> {
    const p = new Set<number>();
    for (const n of nomi) for (const k of RICETTE.get(n)?.usa ?? [n]) {
      const e = leggi(k);
      if (e) p.add(e.pagina), (this.uso[e.pagina] = this.ora);
    }
    return Promise.all([...p].map((n) => this.pagina(n)));
  }
  /** Tutte le pagine chieste finora sono sulla scheda video? */
  get pronto() {
    return this.attese.size === 0 && this.arrivate.length === 0;
  }

  private pagina(n: number): Promise<void> {
    if (this.posto[n] >= 0) return Promise.resolve();
    let p = this.attese.get(n);
    if (!p) {
      p = (async () => {
        const r = await fetch(`${import.meta.env.BASE_URL}fx/${String(n).padStart(2, '0')}.bin`);
        if (!r.ok) throw new Error(String(r.status));
        let d: Uint8Array;
        if (typeof DecompressionStream === 'function') d = new Uint8Array(await new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
        else d = (await import('three/examples/jsm/libs/fflate.module.js')).gunzipSync(new Uint8Array(await r.arrayBuffer()));
        if (d.length !== LATO_FX * LATO_FX) throw new Error('pagina guasta');
        this.arrivate.push({ n, d: d as Uint8Array<ArrayBuffer> });
      })()
        // senza rete e senza copia salvata: si gioca lo stesso, si riprova alla prossima richiesta
        .catch(() => undefined)
        .finally(() => this.attese.delete(n));
      this.attese.set(n, p);
    }
    return p;
  }

  /** Porta sulla scheda video una pagina arrivata (una per volta). */
  private sali() {
    const a = this.arrivate[0];
    if (!a || !this.renderer) return;
    let k = this.chi.indexOf(-1);
    const n = this.fogli.image.depth;
    if (k < 0 || k >= n) {
      k = -1;
      const inUso = new Set(this.vive.map((v) => v.fx?.pagina));
      for (let i = 0; i < n; i++) if (!inUso.has(this.chi[i]) && (k < 0 || this.uso[this.chi[i]] < this.uso[this.chi[k]])) k = i;
      if (k < 0) return;
      this.posto[this.chi[k]] = -1;
    }
    this.arrivate.shift();
    const t = new THREE.DataTexture(a.d, LATO_FX, LATO_FX, THREE.RedFormat, THREE.UnsignedByteType);
    t.unpackAlignment = 1;
    this.renderer.copyTextureToTexture(t, this.fogli, null, new THREE.Vector3(0, 0, k));
    this.chi[k] = a.n;
    this.posto[a.n] = k;
  }
  /** Nelle attese (schermate di caricamento) le porta su tutte insieme. */
  caricaTutto() {
    for (let i = this.arrivate.length; i > 0; i--) this.sali();
  }

  /** la riga di tavolozza per un effetto e una tinta */
  private rigaDi(e: Pronto | null, tinta?: Tinta): number {
    const k = `${e?.nome ?? ''}|${typeof tinta === 'object' ? tinta.join() : (tinta ?? '')}`;
    let r = this.righe.get(k);
    if (r === undefined) {
      r = this.righeChi.length;
      if (r >= RIGHE) {
        r = 0;
        for (let i = 1; i < RIGHE; i++) if (this.righeUso[i] < this.righeUso[r]) r = i;
        this.righe.delete(this.righeChi[r]);
      }
      this.righeChi[r] = k;
      this.righe.set(k, r);
      const tutto = typeof tinta === 'string' && tinta[0] === '!', s = tinta === undefined ? null : scala8(tutto ? (tinta as string).slice(1) : tinta), h = THREE.DataUtils.toHalfFloat;
      const scrivi = (i: number, c: THREE.Vector3, m: number, a: number) => this.tavD.set([h(c.x * m), h(c.y * m), h(c.z * m), h(a)], (r! * COLONNE + i) * 4);
      if (!e) (s ?? scala8('fuoco')).forEach((c, i) => scrivi(i, scena(c[0], c[1], c[2]), 1, 1));
      else
        for (let i = 0; i < e.pal.length / 4; i++) {
          const a = e.pal[i * 4 + 3] / 255;
          let R = e.pal[i * 4] / 255, G = e.pal[i * 4 + 1] / 255, B = e.pal[i * 4 + 2] / 255;
          const M = Math.max(R, G, B), div = a > 0 ? Math.max(a, M) : Math.max(M, 1e-3);
          R /= div; G /= div; B /= div;
          const sat = Math.max(R, G, B) - Math.min(R, G, B);
          // fumo e pietre restano grigi, il resto prende la tinta
          if (s && (tutto || e.grigio || a < 0.001 || sat > 0.16 || luma(R, G, B) > 0.72)) [R, G, B] = sullaScala(s, a > 0 ? luma(R, G, B) : 0.45 + 0.4 * luma(R, G, B));
          if (a > 0) scrivi(i + 1, scena(R, G, B), Math.max(a, M), a);
          else scrivi(i + 1, v3.set(lin(R), lin(G), lin(B)), 1.1 * M * M, 0);
        }
      this.tav.needsUpdate = true;
    }
    this.righeUso[r] = this.ora;
    return r;
  }

  private nuova(): Voce {
    const v = this.riserva.pop() ?? new Voce();
    v.viva = true;
    v.vx = v.vy = v.vz = v.rot = v.dy = v.spinta = v.arco = v.strato = 0;
    v.passo = PASSO;
    v.vel = v.resta = 1;
    v.ferma = v.quadro = -1;
    v.segue = v.altra = null;
    v.spec = false;
    if (this.vive.length >= MAX) this.togli(0);
    this.vive.push(v);
    return v;
  }
  private togli(i: number) {
    const v = this.vive[i];
    v.viva = false;
    v.fx = null;
    v.altra = null;
    this.vive.splice(i, 1);
    // un attimo di riposo: chi l'ha chiesta puo' ancora chiamare stop
    if (this.riserva.length < MAX) this.riserva.unshift(v);
  }

  /** Fa partire un effetto. Se la sua pagina non e' ancora caricata torna null (e la carica). */
  suona(nome: NomeFx | (string & {}), o: OpzioniFx): Voce | null {
    const e = leggi(nome);
    if (!e) return null;
    this.uso[e.pagina] = this.ora;
    if (this.posto[e.pagina] < 0) {
      void this.pagina(e.pagina);
      this.mancati++;
      return null;
    }
    const vel = o.velocita ?? 1;
    let t = -(o.ritardo ?? 0);
    if (o.contatto !== undefined) t += e.contatto / vel - o.contatto;
    const rit = Math.max(0, -t), salta = Math.max(0, t) * vel, riga = this.rigaDi(e, o.tinta);
    let prima: Voce | null = null;
    for (let s = 0; s < e.strati; s++) {
      const v = this.nuova();
      v.fx = e;
      v.modo = e.terra ? MODO.terra : MODO.cartello;
      v.x = o.x; v.z = o.z; v.y = o.y ?? 0;
      v.vx = o.vx ?? 0; v.vy = o.vy ?? 0; v.vz = o.vz ?? 0;
      v.vel = vel;
      v.t = salta - rit * vel;
      v.fine = e.ciclo ? (o.durata ?? Infinity) * vel : Math.min(e.durata, o.fino ?? Infinity);
      v.strato = s;
      v.passo = PASSO * (o.scala ?? 1);
      v.riga = riga;
      v.segue = o.segue ?? null;
      v.dy = o.y ?? 0;
      v.giu = 0;
      if (v.dy < 0 && !o.gira && !e.terra) (v.giu = -v.dy / v.passo), (v.y = v.dy = 0);
      v.rot = o.ruota ?? 0;
      v.spec = !!o.specchia;
      v.cuore = o.cuore ?? 0;
      if (o.dir !== undefined) {
        const dx = Math.sin(o.dir), dz = Math.cos(o.dir);
        if (e.terra) v.rot += o.dir - Math.PI / 2;
        else if (o.gira) {
          // a schermo la profondita' e' schiacciata dall'inclinazione della camera
          const a = Math.atan2(-dz * 0.82, dx);
          if (dx < 0) (v.spec = !v.spec), (v.rot += a - Math.PI);
          else v.rot += a;
        } else if (dx < -0.05) v.spec = !v.spec;
      }
      v.spinta = e.strati === 2 ? (s ? 0.45 : -0.45) : o.strato === 'dietro' ? -0.5 : o.strato === 'davanti' ? 0.6 : 0.12;
      if (prima) prima.altra = v;
      else prima = v;
    }
    return prima;
  }

  /** Un fronte che corre sul terreno da r0 a r1 (filo acceso, gradini dietro). */
  fronte(x: number, z: number, r0: number, r1: number, o: { y?: number; tinta?: Tinta; corsa?: number; spesso?: number; ritardo?: number; dir?: number; arco?: number } = {}) {
    const v = this.nuova();
    v.modo = MODO.fronte;
    v.x = x; v.z = z; v.y = o.y ?? 0;
    v.r0 = r0; v.r1 = r1;
    v.corsa = o.corsa ?? 0.4;
    v.fine = v.corsa * 1.12;
    v.spesso = o.spesso ?? 8;
    v.t = -(o.ritardo ?? 0);
    v.riga = this.rigaDi(null, o.tinta ?? 'fuoco');
    v.arco = (o.arco ?? 0) / 2;
    v.rot = o.dir ?? 0;
    v.spinta = 0.03;
    return v;
  }
  /** Bruciatura a pixel che segue il fronte, con braci; si sgretola da sola. */
  brucia(x: number, z: number, r: number, o: { y?: number; tinta?: Tinta; corsa?: number; durata?: number; ritardo?: number; dir?: number; arco?: number } = {}) {
    const v = this.nuova();
    v.modo = MODO.brucia;
    v.x = x; v.z = z; v.y = o.y ?? 0;
    v.r0 = 0.2; v.r1 = r;
    v.corsa = o.corsa ?? 0.4;
    v.fine = o.durata ?? 1.2;
    v.t = -(o.ritardo ?? 0);
    v.riga = this.rigaDi(null, o.tinta ?? 'fuoco');
    v.arco = (o.arco ?? 0) / 2;
    v.rot = o.dir ?? 0;
    return v;
  }

  /** Un effetto disegnato sul terreno, nella prospettiva vera: il fronte arriva a `raggio` e non oltre. */
  aTerra(nome: string, x: number, z: number, raggio: number, o: OpzioniTerra = {}): boolean {
    const r = RICETTE.get(nome);
    if (!r) return !!this.suona(nome, { x, z, y: o.y, tinta: o.tinta, ritardo: o.ritardo, contatto: o.contatto, velocita: o.velocita, dir: o.dir });
    r.fa(this, x, z, raggio, o);
    return true;
  }

  /** numero a caso ripetibile, 0-1 */
  rnd() {
    return (this.seme = (this.seme * 16807) % 2147483647) / 2147483647;
  }
  get quante() {
    return this.vive.length;
  }
  get pagineSu() {
    let n = 0;
    for (const c of this.chi) if (c >= 0) n++;
    return n;
  }

  pulisci() {
    while (this.vive.length) this.togli(this.vive.length - 1);
    this.geo.instanceCount = 0;
    this.mesh.visible = false;
  }

  tick(dt: number) {
    this.ora += dt;
    if (this.arrivate.length) this.sali();
    const V = this.vive;
    if (!V.length) {
      if (this.mesh.visible) (this.mesh.visible = false), (this.geo.instanceCount = 0);
      return;
    }
    for (let i = V.length - 1; i >= 0; i--) {
      const v = V[i];
      v.t += dt * v.vel;
      if (v.t >= v.fine || v.ferma === -2 || (v.ferma >= 0 && v.t - v.ferma > 0.22 * v.vel)) {
        this.togli(i);
        continue;
      }
      if (v.t < 0) continue;
      if (v.segue) (v.x = v.segue.x), (v.z = v.segue.z), (v.y = (v.segue.y ?? 0) + v.dy);
      else (v.x += v.vx * dt), (v.y += v.vy * dt), (v.z += v.vz * dt);
      const m = v.modo;
      v.chiave = m === MODO.brucia ? -3e4 : m === MODO.fronte ? -2e4 : m === MODO.terra ? -1e4 : v.z + v.spinta;
    }
    // da lontano a vicino: quasi in ordine da un fotogramma all'altro
    for (let i = 1; i < V.length; i++) {
      const v = V[i];
      let j = i - 1;
      if (V[j].chiave <= v.chiave) continue;
      while (j >= 0 && V[j].chiave > v.chiave) (V[j + 1] = V[j]), j--;
      V[j + 1] = v;
    }
    const D = this.dati;
    let n = 0;
    for (const v of V) {
      if (v.t < 0 || n >= MAX) continue;
      const k = n * VALORI;
      let resta = v.resta;
      if (v.ferma >= 0) resta *= 1 - (v.t - v.ferma) / (0.22 * v.vel);
      D[k] = v.x; D[k + 1] = v.y; D[k + 2] = v.z; D[k + 3] = v.spinta;
      D[k + 11] = v.rot;
      D[k + 13] = v.riga; D[k + 14] = v.modo; D[k + 15] = v.spec ? 1 : 0;
      this.righeUso[v.riga] = this.ora;
      const e = v.fx;
      if (e) {
        const p = this.posto[e.pagina];
        if (p < 0) continue;
        const t = e.ciclo ? v.t % e.durata : v.t, T = e.tempi;
        let f = v.quadro < 0 || v.quadro >= T.length || T[v.quadro] > t ? 0 : v.quadro;
        while (f + 1 < T.length && T[f + 1] <= t) f++;
        v.quadro = f;
        const q = (f * e.strati + v.strato) * 6, Q = e.q;
        if (!Q[q + 2]) continue;
        D[k + 4] = Q[q]; D[k + 5] = Q[q + 1]; D[k + 6] = Q[q + 2]; D[k + 7] = Q[q + 3];
        D[k + 8] = Q[q + 4]; D[k + 9] = Q[q + 5] + v.giu + v.cuore; D[k + 10] = v.passo;
        D[k + 12] = p;
        D[k + 16] = resta; D[k + 17] = D[k + 18] = D[k + 19] = 0;
      } else {
        const u = Math.min(1, v.t / v.corsa), r = v.r0 + (v.r1 - v.r0) * (1 - (1 - u) ** 3);
        if (v.modo === MODO.fronte) {
          D[k + 16] = resta * (u < 0.7 ? 1 : 1 - (v.t / v.corsa - 0.7) / 0.42);
          D[k + 18] = Math.max(2, v.spesso * (1 - u * 0.75));
        } else {
          const c = v.t / v.fine;
          D[k + 16] = resta * (c < 0.45 ? 1 : 1 - (c - 0.45) / 0.55);
          D[k + 18] = Math.max(0, 1 - c * 1.25);
        }
        D[k + 17] = r;
        D[k + 19] = v.arco;
        D[k + 10] = PASSO;
        D[k + 12] = 0;
      }
      n++;
    }
    this.geo.instanceCount = n;
    this.mesh.visible = n > 0;
    if (n) {
      this.buf.clearUpdateRanges();
      this.buf.addUpdateRange(0, n * VALORI);
      this.buf.needsUpdate = true;
    }
  }
}
