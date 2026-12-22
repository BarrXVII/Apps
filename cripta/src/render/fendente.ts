/**
 * FENDENTE A STRATI: l'effetto condiviso di ogni colpo di lama, artiglio, mazza, frusta o affondo.
 *
 * Aspetto da pixel art (ricetta della mezzaluna, del raffreddamento a gradini, della traccia a puntini e
 * delle faville adattata da pixelfx, Copyright (c) 2026 Patch, e dallo slash di Sprite Fusion,
 * Copyright (c) 2026 Hugo Duprez, licenza MIT):
 *   1. la MEZZALUNA: gira in due fotogrammi, bianca sul filo esterno, a gradini fino allo scuro dentro;
 *   2. l'ECO, più stretta e più scura, appena dentro e un attimo dopo;
 *   3. un fermo, poi la coda la raggiunge: si assottiglia, si raffredda e si sbriciola a retino;
 *   4. dove è passata resta un attimo una traccia di puntini sul filo;
 *   5. FAVILLE: righe di un pixel che corrono nel verso della lama;
 *   6. l'IMPATTO sul bersaglio (`impatto`): lampo bianco, raggi a gradini, schegge.
 * Niente trasparenze: quel che svanisce lo fa a pixel. La geometria sta nel mondo, così segue arma e
 * prospettiva; i quadretti sono quelli dello schermo (grana.ts).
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
 *   fendenti.anello(x, z, r, colore);                       // onda a terra che arriva al raggio vero
 *   fendenti.saetta(ax, ay, az, bx, by, bz, colore, { largo: 0.06, rami: 3 });             // fulmine
 *   fendenti.scarica(x, z, r, colore, 6);                   // archi elettrici che strisciano a terra
 *
 * `dir` è lo sguardo (come Unit.face: 0 = +z). `incl` inclina il piano attorno allo sguardo: 0 = orizzontale,
 * +PI/2 = verticale (positivo = più alto dal lato dell'arma). `senso` -1 = dal lato dell'arma attraverso il corpo
 * (il diritto; dall'alto in basso se verticale), 1 = il rovescio (o dal basso in alto).
 * `critico: true` lo fa d'oro. `ritardo` in secondi: per farlo cadere sul contatto della posa (recita.ts).
 */
import * as THREE from 'three';
import { PX, RETINO } from './grana';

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

const N = 360;
const PASSO = 28;
const FORMA = { colpo: 0, lente: 2, filo: 3, affondo: 4, anello: 5, frusta: 6, stella: 7, solchi: 8 } as const;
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
uniform vec2 uPx;      // pixel dell'effetto: lato in punti dello schermo, e in frazione d'altezza
varying vec2 vUv;
varying vec4 vForma;
varying vec4 vTempo;
varying vec4 vAltro;
varying vec3 vMis;     // mezza larghezza del foglio e lato di un pixel, nel mondo; vita passata
varying vec3 vTinta;
void main() {
  float t = uOra - iTempo.x, f = iForma.x;
  vUv = uv;
  vForma = iForma;
  vTempo = vec4(t, iTempo.y, iTempo.z, iTempo.w);
  vAltro = iAltro;
  vTinta = iTinta;
  vMis = vec3(1.0);
  // posto libero, o non ancora partito: un punto fuori campo
  if (t < 0.0 || t > iTempo.y + iTempo.z) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  vec3 p = iPos.xyz;
  vec3 occhio = normalize(cameraPosition - iPos.xyz);
  float pm = uPx.y * 2.0 * -(viewMatrix * vec4(p, 1.0)).z / projectionMatrix[1][1];
  float k = clamp(t / (iTempo.y + iTempo.z), 0.0, 1.0);
  float avanti = 0.18;
  if (f > 4.5 && f < 5.5) {
    // anello a terra: il fronte corre fino al raggio vero e lì si spezza
    float a = iForma.w + iForma.z * uv.x;
    float r = iForma.y * (0.25 + 0.75 * (1.0 - pow(1.0 - min(1.0, k * 1.5), 3.0)));
    float w = iAltro.x + pm;
    p += (iAx * cos(a) + iAy * sin(a)) * (r - iAltro.x * 0.5 + (uv.y - 0.5) * 2.0 * w);
    vMis = vec3(w, pm, k);
  } else if (f > 2.5 && f < 3.5) {
    // filo: un pezzo di saetta, fermo dove è nato
    vec3 lato = normalize(cross(iAx, occhio));
    float w = iAltro.x + pm;
    p += iAx * ((uv.x * 2.0 - 1.0) * (iForma.y + pm * 0.3)) + lato * w * (uv.y * 2.0 - 1.0);
    vMis = vec3(w, pm, k);
    avanti = 0.6;
  } else if (f < 0.5 || f > 7.5) {
    // arco: anello attorno al centro, appena a scodella; un pixel di margine per lato
    float a = iForma.w + iForma.z * uv.x;
    float orlo = 1.5 * pm / (iAltro.x * iForma.y);
    vUv.y = mix(-orlo, 1.0 + orlo, uv.y);
    float r = iForma.y * mix(1.0 - iAltro.x, 1.0, vUv.y) * (1.0 + 0.05 * min(1.0, t / 0.25));
    p += (iAx * cos(a) + iAy * sin(a)) * r + cross(iAx, iAy) * 0.05 * iForma.y * (vUv.y - 0.5);
    vMis = vec3(iAltro.x * iForma.y, pm, k);
  } else if (f < 2.5) {
    // lente: scatta lungo iAx e si accorcia (linea d'impatto, faville, schegge)
    float cresce = min(1.0, t / max(0.001, iTempo.y));
    float lungo = iForma.y * (0.15 + 0.85 * cresce) * (1.0 - 0.6 * k) + pm * 0.5;
    vec3 lato = normalize(cross(iAx, occhio));
    float w = iAltro.x + pm;
    p += iAx * ((uv.x * 2.0 - 1.0) * lungo + iForma.z * (1.0 - (1.0 - k) * (1.0 - k))) + lato * w * (uv.y * 2.0 - 1.0);
    p.y -= iForma.w * t * t;
    vMis = vec3(w, pm, k);
    avanti = 0.9;
  } else if (f < 5.5) {
    // affondo: un fascio di strisce dalla mano alla punta
    vec3 lato = normalize(cross(iAx, occhio));
    float w = iAltro.x + pm;
    p += iAx * iForma.y * uv.x + lato * (uv.y * 2.0 - 1.0) * w;
    vMis = vec3(w, pm, k);
  } else if (f < 6.5) {
    // frusta: una curva a S che si srotola; la punta arriva per ultima e schiocca
    float s = min(1.0, t / iTempo.y), u = uv.x;
    float onda = sin(u * 7.0 - s * 6.0) * (1.0 - s) * 0.34 + sin(u * 3.1) * 0.12 * (1.0 - s * 0.6);
    float allunga = u * mix(0.35, 1.0, 1.0 - (1.0 - s) * (1.0 - s));
    vec3 lato = normalize(cross(iAx, occhio));
    float w = iAltro.x * iForma.y + pm;
    p += (iAx * allunga + iAy * onda * iForma.z) * iForma.y + lato * (uv.y * 2.0 - 1.0) * w;
    vMis = vec3(w, pm, k);
  } else {
    // stella d'impatto: un foglio sempre rivolto a chi guarda
    vec3 dx = normalize(cross(vec3(0.0, 1.0, 0.0), occhio));
    vec3 dy = cross(occhio, dx);
    p += (dx * (uv.x * 2.0 - 1.0) + dy * (uv.y * 2.0 - 1.0)) * iForma.y;
    vMis = vec3(iForma.y, pm, k);
    avanti = 0.9;
  }
  p.y = max(p.y, iPos.w + 0.05 + 0.03 * uv.y);
  vec4 mv = viewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  // un filo davanti ai corpi, senza cambiare posto sullo schermo
  vec4 q = projectionMatrix * vec4(mv.xy, mv.z + avanti, 1.0);
  gl_Position.z = q.z / q.w * gl_Position.w;
}`;

// Pixel netti: ogni frammento si calcola al centro del suo quadretto, il colore è uno dei sette gradini
// della tavolozza (dal bianco caldo allo scuro) e quel che svanisce lo fa a retino, mai in trasparenza.
const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uRumore;
uniform vec2 uPx;
varying vec2 vUv;
varying vec4 vForma;
varying vec4 vTempo;
varying vec4 vAltro;
varying vec3 vMis;
varying vec3 vTinta;
float caso(float n) { return fract(sin(n * 91.7 + vTempo.w * 311.3) * 43758.5453); }
${RETINO}
// i sette gradini: 6 bianco caldo, 3 il colore pieno, 0 quasi nero ma sporco del colore
vec3 gradino(float i) {
  vec3 c = vTinta;
  if (i > 5.5) return vec3(1.3, 1.24, 1.14);
  if (i > 4.5) return mix(c, vec3(1.0), 0.66) * 1.1;
  if (i > 3.5) return mix(c, vec3(1.0), 0.24) * 1.05;
  if (i > 2.5) return c * 0.85;
  if (i > 1.5) return c * vec3(0.46, 0.36, 0.44);
  if (i > 0.5) return c * vec3(0.2, 0.13, 0.2) + vec3(0.006, 0.0, 0.016);
  return c * 0.06 + vec3(0.008, 0.003, 0.02);
}
void main() {
  vec2 cella = floor(gl_FragCoord.xy / uPx.x);
  vec2 salto = (cella + 0.5) * uPx.x - gl_FragCoord.xy;
  vec2 q = vUv + dFdx(vUv) * salto.x + dFdy(vUv) * salto.y;
  float retino = retino4(cella);
  float f = vForma.x, t = vTempo.x, u = q.x, v = q.y, pm = vMis.y, k = vMis.z;
  float s = clamp(t / vTempo.y, 0.0, 1.0);
  float testa = 1.0 - (1.0 - s) * sqrt(1.0 - s + 1e-4);
  // la coda parte dopo un attimo di fermo e raggiunge la testa
  float coda = smoothstep(vTempo.y + vTempo.z * 0.16, vTempo.y + vTempo.z * 0.82, t);
  float a = 1.0, g = 0.0;
  if (f > 1.5 && f < 2.5) {
    // favilla: una riga di pixel, bianca in testa e più scura in coda, che si raffredda
    float x = u * 2.0 - 1.0, y = abs(v * 2.0 - 1.0) * vMis.x;
    if (abs(x) > 1.0 || y > max(vAltro.x * (1.0 - x * x) * (1.0 - k), pm * 0.55)) discard;
    g = 6.0 - floor((1.0 - u) * 2.6 + k * 3.2);
    a = 1.5 - k * k * 1.3;
  } else if (f > 6.5 && f < 7.5) {
    // stella: raggi di pixel di lunghezza diversa, a gradini dal bianco; poi si svuota
    vec2 c = q * 2.0 - 1.0;
    float r = length(c), giro = (atan(c.y, c.x) / 6.2831853 + caso(1.0)) * 11.0, i = floor(mod(giro, 11.0));
    float lungo = (0.34 + 0.62 * caso(i + 3.0) * caso(i + 3.0)) * (k < 0.09 ? 0.75 : 1.0 + 0.12 * k);
    float largo = (0.13 + 0.08 * caso(i + 20.0)) * (1.0 - smoothstep(0.2, 1.0, k) * 0.85);
    float d = abs(fract(giro) - 0.5) / 11.0 * 6.2831853 * r;
    float punta = 1.0 - r / lungo;
    float nocciolo = 0.24 * (1.0 - smoothstep(0.15, 0.6, k));
    if (!(d < max(largo * punta, punta > 0.0 ? pm / vMis.x * 0.5 : -1.0) || abs(c.x) + abs(c.y) < nocciolo)) discard;
    if (r < smoothstep(0.3, 1.0, k) * lungo) discard;
    g = k < 0.09 ? 6.0 : 6.0 - floor((1.0 - punta) * 3.6 + k * 2.6 + 0.4);
    a = 1.35 - smoothstep(0.55, 1.0, k);
  } else if (f > 2.5 && f < 3.5) {
    // saetta: nucleo bianco, orlo del colore; sfarfalla a scatti e muore tutta insieme
    float y = abs(v * 2.0 - 1.0) * vMis.x, w = vAltro.x * (1.0 - 0.6 * k);
    if (y > max(w, pm * 0.55) || (k > 0.2 && caso(floor(t * 30.0)) < 0.3)) discard;
    g = (y < max(w * 0.4, pm * 0.55) ? 6.0 : 3.0) - floor(k * 2.4);
    a = 1.6 - k;
  } else if (f > 4.5 && f < 5.5) {
    // anello: fascia di pixel che si assottiglia e si rompe in archi
    float y = (v * 2.0 - 1.0) * vMis.x, w = max(pm * 0.55, vAltro.x * pow(1.0 - k, 1.3));
    if (abs(y) > w) discard;
    float n = texture2D(uRumore, vec2(floor(u * 64.0) / 64.0 * 2.0, vTempo.w)).r;
    if (n < smoothstep(0.15, 1.0, k) * 0.95) discard;
    g = 6.0 - floor((0.5 - y / w * 0.5) * 2.2 + k * 3.6);
    a = 1.5 - k;
  } else if (f > 3.5 && f < 4.5) {
    // affondo: strisce parallele, ognuna con la sua partenza; la più lunga è bianca e fa la punta
    float y = (v * 2.0 - 1.0) * vMis.x, riga = floor(y / pm + 0.5), n = caso(riga);
    float lato = abs(y) / vAltro.x;
    float fine = testa * (1.0 - lato * lato * 0.55 - 0.1 * n), inizio = mix(0.3 * n * lato, 1.0, coda * (0.75 + 0.35 * n));
    if (u > fine || u < inizio || (lato > 0.28 && n < 0.34)) discard;
    g = 6.0 - floor(lato * 3.6 + k * 2.6 + (1.0 - u) * 1.2);
    a = 1.3 - (1.0 - (u - inizio) / max(0.05, fine - inizio)) * 0.9;
  } else if (f > 5.5 && f < 6.5) {
    // frusta: una riga di pixel; l'ultima parte sbianca allo schiocco
    float y = abs(v * 2.0 - 1.0) * vMis.x;
    if (y > max(vAltro.x * vForma.y * (1.0 - u * 0.7), pm * 0.55)) discard;
    if (u < coda) discard;
    g = 4.0 + floor(u * 1.9 + s * 0.8 - k * 2.0);
  } else if (f > 7.5) {
    // tre solchi, uno dopo l'altro: bianchi, poi si raffreddano e si richiudono dai due capi
    float c = clamp(v, 0.0, 0.999) * 3.0, i = floor(c), w = abs(fract(c) * 2.0 - 1.0);
    float uu = (u - 0.06 * i) / 0.86, qui = testa * 1.15 - 0.1 * i;
    if (v < 0.0 || v > 1.0 || uu < 0.0 || uu > min(1.0, qui)) discard;
    float largo = pow(max(0.0, sin(3.14159 * pow(uu, 1.5))), 0.6) * (1.0 - coda) * 0.86;
    if (w > max(largo, coda < 0.999 ? pm / vMis.x * 1.4 : 0.0)) discard;
    float eta = clamp((t - vTempo.y * 0.6) / vTempo.z, 0.0, 1.0);
    g = 6.0 - floor(w / max(0.05, largo) * 2.0 + eta * 5.0);
    a = 1.4 - eta;
  } else {
    // mezzaluna: più larga appena dietro la testa, un capello in coda; bianca sul filo esterno
    float eta = clamp(t / (vTempo.y + vTempo.z), 0.0, 1.0), fuori = 1.0 - v;
    if (fuori < 0.0 || u > testa) discard;
    if (u < coda) {
      // dove è già passata resta una traccia di puntini sul filo
      if (fuori * vMis.x > pm * 0.95) discard;
      g = 3.0;
      a = 0.62 * (1.0 - k) * (0.4 + 0.6 * u);
    } else {
      float w2 = clamp((u - coda) / max(0.02, testa - coda), 0.0, 1.0);
      float largo = pow(max(0.0, sin(3.14159 * pow(w2, 2.2))), 0.6) * (1.0 - coda * 0.55);
      if (largo * vMis.x < pm * 0.5) discard;
      float z = fuori / largo;
      if (z > 1.0) discard;
      // colpo pesante: appena arriva sbianca quasi tutta per un attimo
      float lampo = vAltro.y > 0.75 && s >= 1.0 ? 1.0 - smoothstep(0.0, 0.05, t - vTempo.y) : 0.0;
      // strappi lungo il verso della lama: la fascia scura si apre, il filo resta intero
      float n = texture2D(uRumore, vec2(u * abs(vForma.z) * 0.3 + vTempo.w, v * 0.5 + vTempo.w * 1.7)).r;
      if (n < (z - 0.35) * 0.62 + eta * 0.2 - lampo) discard;
      g = (z < 0.22 && eta < 0.5) || z < lampo * 0.7 ? 6.0 : 6.0 - floor(z * 4.5 + eta * 2.4 - w2 * 0.8 + 0.9 - lampo * 3.0);
      a = w2 / 0.4;
      // l'eco interna non arriva mai al bianco
      if (vAltro.w > 0.5) g = min(g - 1.0, 4.0);
    }
  }
  if (a * vAltro.z <= retino) discard;
  gl_FragColor = vec4(gradino(clamp(g, 0.0, 6.0)), 1.0);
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

const ORO = new THREE.Color('#ffa81c');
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
      uniforms: { uOra: { value: 0 }, uRumore: { value: rumore() }, uPx: PX },
      // opaco (il retino buca), ma in coda agli altri oggetti trasparenti
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      forceSinglePass: true,
      blending: THREE.NoBlending,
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
    return o;
  }

  /** la tinta della tavolozza: satura e di chiarezza media, i sette gradini li fa lo shader */
  private tinta(in_: THREE.Color, colore: THREE.ColorRepresentation) {
    in_.set(colore).getHSL(this.hsl);
    return in_.setHSL(this.hsl.h, this.hsl.s < 0.12 ? this.hsl.s : Math.min(1, this.hsl.s * 1.25 + 0.12), Math.min(0.6, Math.max(0.46, this.hsl.l)));
  }
  private hsl = { h: 0, s: 0, l: 0 };

  private colori(colore: string, critico: boolean) {
    this.tinta(this.c2, critico ? ORO : colore);
    this.c1.copy(this.c2);
  }

  /** Onda a terra di raggio vero r: un fronte di pixel che corre fuori, si raffredda e si rompe in archi. */
  anello(x: number, z: number, r: number, colore: string, vita = 0.42, largo = 0.1 + Math.min(0.14, r * 0.05), quota = 0, ritardo = 0) {
    this.colori(colore, false);
    this.f.set(0, 0, 1);
    this.l.set(1, 0, 0);
    this.strato(FORMA.anello, x, quota + 0.06, z, quota, this.f, this.l, r, Math.PI * 2, this.rnd() * 6.28, ritardo, vita * 0.3, vita * 0.7, largo, 0, 1, 0, this.c1, this.c2);
  }

  private filo(ax: number, ay: number, az: number, bx: number, by: number, bz: number, largo: number, vita: number, ritardo: number, seme: number) {
    this.v.set(bx - ax, by - ay, bz - az);
    const l = this.v.length() || 1e-3;
    this.v.divideScalar(l);
    const o = this.strato(FORMA.filo, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, -9, this.v, this.v, l / 2, 0, 0, ritardo, vita * 0.3, vita * 0.7, largo, 0, 1, 0, this.c1, this.c2);
    this.dati[o + 17] = seme;
  }

  /**
   * Saetta spezzata da un punto all'altro, con rami. Ricade una seconda volta su un'altra strada.
   * largo = mezza larghezza in mondo del canale; rami = quanti se ne staccano; vita in secondi.
   */
  saetta(ax: number, ay: number, az: number, bx: number, by: number, bz: number, colore: THREE.ColorRepresentation, o: { largo?: number; rami?: number; vita?: number } = {}) {
    this.tinta(this.c2, colore);
    this.c1.copy(this.c2);
    const L = Math.hypot(bx - ax, by - ay, bz - az), n = Math.max(3, Math.min(14, Math.round(L * 2.2))), largo = o.largo ?? 0.05, vita = o.vita ?? 0.2;
    const rami = o.rami ?? 2, q = Math.min(0.34, L * 0.09), r = this.rnd;
    for (let volta = 0; volta < (this.leggero ? 1 : 2); volta++) {
      const seme = r(), rit = volta * vita * 0.55;
      let px = ax, py = ay, pz = az;
      for (let i = 1; i <= n; i++) {
        const k = i / n, j = i < n ? q : 0;
        const nx = ax + (bx - ax) * k + (r() - 0.5) * 2 * j, ny = ay + (by - ay) * k + (r() - 0.5) * j, nz = az + (bz - az) * k + (r() - 0.5) * 2 * j;
        this.filo(px, py, pz, nx, ny, nz, largo * (volta ? 0.6 : 1), vita, rit, seme);
        if (i < n && r() < rami / n) {
          // un ramo di due pezzi, sempre più sottile
          let ex = nx, ey = ny, ez = nz;
          for (let b = 0; b < 2; b++) {
            const gx = ex + (r() - 0.5) * L * 0.28 + (bx - ax) * 0.08, gy = Math.max(0.1, ey + (r() - 0.6) * L * 0.12 + (by - ay) * 0.08), gz = ez + (r() - 0.5) * L * 0.28 + (bz - az) * 0.08;
            this.filo(ex, ey, ez, gx, gy, gz, largo * 0.35 * (1 - b * 0.5), vita * 0.7, rit, seme);
            ex = gx; ey = gy; ez = gz;
          }
        }
        px = nx; py = ny; pz = nz;
      }
    }
  }

  /** Scariche che strisciano a terra attorno a un punto: archi spezzati, uno diverso dall'altro. */
  scarica(x: number, z: number, r: number, colore: THREE.ColorRepresentation, quante = 5) {
    const giro = this.rnd() * 6.28;
    this.tinta(this.c2, colore);
    this.c1.copy(this.c2);
    for (let i = 0; i < quante; i++) {
      const seme = this.rnd();
      let a = giro + (i / quante) * 6.28 + (this.rnd() - 0.5) * 0.7, px = x + Math.sin(a) * 0.15, pz = z + Math.cos(a) * 0.15;
      const passo = (r / 4) * (0.7 + this.rnd() * 0.6), inizio = this.rnd() * 0.08;
      for (let k = 0; k < 4; k++) {
        a += (this.rnd() - 0.5) * 1.7;
        const sx = Math.sin(a), sz = Math.cos(a);
        this.filo(px, 0.1, pz, px + sx * passo, 0.1, pz + sz * passo, 0.05 - k * 0.012, 0.2, inizio + k * 0.022, seme);
        px += sx * passo;
        pz += sz * passo;
      }
    }
  }

  /** Una scheggia di luce: dove, verso dove (vettore qualsiasi), quanto lunga, larga e veloce. */
  scheggia(x: number, y: number, z: number, vx: number, vy: number, vz: number, lunga: number, larga: number, vita: number, colore: THREE.ColorRepresentation, ritardo = 0, cade = 0) {
    this.v.set(vx, vy, vz);
    const sp = this.v.length() || 1;
    this.v.divideScalar(sp);
    this.tinta(this.c2, colore);
    this.c1.copy(this.c2);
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
      } else this.strato(FORMA.frusta, o.x, y, o.z, quota, f, l, r, senso, 0, rit, dur, erode, largo, peso, 1, 0.15, this.c1, this.c2);
      const n = Math.round((3 + 6 * peso) * (this.leggero ? 0.5 : 1));
      for (let i = 0; i < n; i++) {
        const d = r * (0.3 + this.rnd() * 0.7), k = (this.rnd() - 0.5) * largo * 5;
        this.strato(FORMA.lente, o.x + f.x * d + l.x * k, y + (this.rnd() - 0.5) * 0.3, o.z + f.z * d + l.z * k, quota, f, l, 0.05 + this.rnd() * 0.1, 0.3 + this.rnd() * 0.5, 0, rit + this.rnd() * 0.04, 0.05, 0.16 + this.rnd() * 0.12, 0.014, 0, 1, 0.5, this.c1, this.c2);
      }
      if (!o.muto) {
        // in punta: la linea corre avanti e, per la frusta, lo schiocco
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
    // l'eco: più stretta e più scura, appena dentro e un attimo dopo
    if (!this.leggero && tipo !== 'artigli') this.strato(FORMA.colpo, o.x, y, o.z, quota, f, l, r * 0.76, senso * arco * 0.86, da + senso * arco * 0.08, rit + 0.02, dur * 1.05, erode * 0.8, largo * 0.32, 0, 1, 1, this.c1, this.c2);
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

/** Materiale a pixel per le particelle: luce = dischetti a due gradini, sbuffo = nuvola con ombra e retino. */
export function materialePixel(sbuffo: boolean): THREE.ShaderMaterial {
  const m = new THREE.ShaderMaterial({
    uniforms: { uPx: PX },
    vertexShader: /* glsl */ `
      uniform vec2 uPx;
      varying vec2 vUv;
      varying vec3 vCol;
      varying float vVivo;
      void main() {
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float lato = length(instanceMatrix[0].xyz) * ${sbuffo ? '1.0' : '0.62'};
        // mai più piccola di un pixel dell'effetto, o sparirebbe a tratti
        lato = max(lato, uPx.y * 2.0 * -mv.z / projectionMatrix[1][1] * 1.05);
        vUv = position.xy * 2.0;
        vCol = instanceColor;
        vVivo = length(instanceMatrix[2].xyz);
        mv.xy += position.xy * lato * 1.3;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec2 uPx;
      varying vec2 vUv;
      varying vec3 vCol;
      varying float vVivo;
      ${RETINO}
      void main() {
        vec2 cella = floor(gl_FragCoord.xy / uPx.x), salto = (cella + 0.5) * uPx.x - gl_FragCoord.xy;
        vec2 q = (vUv + dFdx(vUv) * salto.x + dFdy(vUv) * salto.y) * 1.3;
        float r = length(q);
        if (r > 1.0) discard;
        ${
          sbuffo
            ? `if (vVivo * 1.05 - r * 0.45 <= retino4(cella)) discard;
        gl_FragColor = vec4(vCol * (q.y - q.x * 0.5 > 0.15 ? 1.1 : 0.62), 1.0);`
            : `gl_FragColor = vec4(r < 0.5 ? mix(vCol, vec3(dot(vCol, vec3(0.5))), 0.35) * 1.35 : vCol, 1.0);`
        }
      }`,
    transparent: true,
    blending: THREE.NoBlending,
    depthWrite: false,
    toneMapped: false,
  });
  m.userData.steady = true;
  return m;
}
