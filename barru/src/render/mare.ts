// Il Mare delle Nebbie disegnato: l'acqua (onde vere, trasparente a riva e profonda al largo, col
// cielo e il sole che ci si specchiano, la schiuma che va e viene sulla spiaggia), il fondale e il
// terreno delle isole, i banchi di nebbia, i gabbiani e i pesci sotto di loro.
// L'altezza delle onde è la stessa di game/mare.ts, così barca e cose che galleggiano ci stanno sopra.
import * as THREE from 'three';
import { G, type OverworldData } from '../game/overworld';
import { ACQUA_Y, BANCO, MARE_W, MOLO_Y, ONDE, RIVA_X, forzaOnde, largo, onda, quotaFondo, rivaAt, spiaggia, type Mare } from '../game/mare';
import { BANCHI } from '../game/isole';
import { caso, dipingi, ramo, unisci } from './forme';
import { seeded, valueNoise } from './pixel';
import { puffTex } from './fxtex';

const X0 = RIVA_X - 5;

/** altezza dell'acqua in un punto, adesso */
export const pelo = (m: Mare, x: number, z: number, t: number) => ACQUA_Y + onda(x, z, t, forzaOnde(rivaAt(m, x, z)));

// ───────────────────────── texture ─────────────────────────

let rum: THREE.DataTexture | null = null;
/** rumore che si ripete: R largo, G medio, B fine, A schiuma (cellule) */
function rumoreTex(): THREE.DataTexture {
  if (rum) return rum;
  const N = 128;
  const r = seeded(911);
  const a = valueNoise(r, 8), b = valueNoise(r, 16), c = valueNoise(r, 32);
  // cellule: i bordi fanno la rete della schiuma e le lame di luce sul fondo
  const S = 9;
  const P = Array.from({ length: S * S }, () => [r(), r()]);
  const D = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const X = (x / N) * S, Y = (y / N) * S, ix = Math.floor(X), iy = Math.floor(Y);
      let d1 = 9, d2 = 9;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const q = P[((iy + j + S) % S) * S + ((ix + i + S) % S)];
          const d = Math.hypot(ix + i + q[0] - X, iy + j + q[1] - Y);
          if (d < d1) ((d2 = d1), (d1 = d));
          else if (d < d2) d2 = d;
        }
      const k = (y * N + x) * 4;
      D[k] = a((x / N) * 8, (y / N) * 8) * 255;
      D[k + 1] = b((x / N) * 16, (y / N) * 16) * 255;
      D[k + 2] = c((x / N) * 32, (y / N) * 32) * 255;
      D[k + 3] = Math.max(0, 1 - (d2 - d1) * 2.2) * 255;
    }
  rum = new THREE.DataTexture(D, N, N, THREE.RGBAFormat);
  rum.wrapS = rum.wrapT = THREE.RepeatWrapping;
  rum.magFilter = THREE.LinearFilter;
  rum.minFilter = THREE.LinearMipmapLinearFilter;
  rum.generateMipmaps = true;
  rum.needsUpdate = true;
  return rum;
}

/** toni dei suoli delle isole, 32 pixel per casella: R sabbia, G erba, B muschio, A roccia */
function suoliTex(): THREE.DataTexture {
  const N = 256;
  const D = new Uint8Array(N * N * 4);
  const r = seeded(477);
  const n8 = valueNoise(r, 8), n16 = valueNoise(r, 16), n64 = valueNoise(r, 64);
  const at = (x: number, y: number) => ((((y % N) + N) % N) * N + (((x % N) + N) % N)) * 4;
  const px = (x: number, y: number, ch: number, v: number) => (D[at(Math.floor(x), Math.floor(y)) + ch] = Math.max(0, Math.min(255, v * 170)));
  const get = (x: number, y: number, ch: number) => D[at(Math.floor(x), Math.floor(y)) + ch] / 170;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const a = n8(x / 32, y / 32), b = n16(x / 16, y / 16), c = n64(x / 4, y / 4);
      // sabbia: increspature del vento morbide e granelli
      const rip = Math.sin((y / N) * Math.PI * 2 * 22 + b * 5 + a * 3);
      px(x, y, 0, 0.97 + rip * 0.045 + (c - 0.5) * 0.08 + (r() < 0.02 ? 0.16 : r() < 0.02 ? -0.16 : 0));
      px(x, y, 1, 0.78 + b * 0.16 + (c - 0.5) * 0.08);
      px(x, y, 2, 0.76 + Math.round(b * 5) * 0.045 + (c - 0.5) * 0.1);
      px(x, y, 3, 0.8 + Math.round((a * 0.5 + b * 0.5) * 6) * 0.05 + (c - 0.5) * 0.1);
    }
  // fili d'erba dal più lontano al più vicino, con la punta chiara e l'ombra accanto
  for (let i = 0; i < 3300; i++) {
    const x = r() * N, y = (i / 3300) * N, h = 3 + r() * 4, p = (r() - 0.5) * 1.1, t = 0.84 + r() * 0.2;
    for (let q = 0; q < h; q++) px(x + p * q * 0.5, y - q, 1, t * (0.8 + (q / h) * 0.44));
    px(x + 1, y + 1, 1, get(x + 1, y + 1, 1) * 0.84);
  }
  // cuscinetti di muschio
  for (let i = 0; i < 420; i++) {
    const x = r() * N, y = (i / 420) * N, q = 2 + r() * 4;
    for (let dy = -q; dy <= q; dy++) for (let dx = -q; dx <= q; dx++) {
      const e = (dx / q) ** 2 + (dy / (q * 0.8)) ** 2;
      if (e <= 1) px(x + dx, y + dy, 2, 0.98 - (dx + dy) / q * 0.14 + (r() - 0.5) * 0.08);
      else if (e < 1.5 && dy > 0) px(x + dx, y + dy, 2, 0.66);
    }
  }
  // conchiglie e sassolini nella sabbia, ognuno con la sua ombra
  for (let i = 0; i < 150; i++) {
    const x = r() * N, y = r() * N, q = 0.8 + r() * 1.6, t = r() < 0.5 ? 1.32 : 0.78;
    for (let dy = -2; dy <= 3; dy++) for (let dx = -2; dx <= 3; dx++) {
      if ((dx / q) ** 2 + (dy / q) ** 2 <= 1) px(x + dx, y + dy, 0, t * (1 - (dx + dy) * 0.05));
      else if (((dx - 1) / q) ** 2 + ((dy - 1) / q) ** 2 <= 1) px(x + dx, y + dy, 0, 0.76);
    }
  }
  const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

// ───────────────────────── terreno e fondale ─────────────────────────

/** oltre questa distanza dalla riva l'acqua è opaca (con un margine: la camera guarda di sbieco) */
const BUIO = -8;
const tempoMare = { value: 0 };

/** Il suolo delle isole e della costa, che scende sott'acqua: si disegna solo dove il fondo si vede. */
function buildTerra(d: OverworldData, m: Mare, group: THREE.Object3D): THREE.Material {
  // Lambert: sabbia e fondale sono opachi e coprono mezzo schermo, il riflesso fisico non si vede e costa
  const mat = new THREE.MeshLambertMaterial();
  mat.userData.steady = true;
  const suoli = suoliTex();
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uSuoli = { value: suoli };
    sh.uniforms.uRum = { value: rumoreTex() };
    sh.uniforms.uT = tempoMare;
    sh.vertexShader = 'attribute float aS;\nattribute vec3 aT;\nvarying float vS;\nvarying vec3 vT;\nvarying vec2 vP;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vS = aS; vT = aT; vP = (modelMatrix * vec4(position, 1.0)).xz;');
    sh.fragmentShader =
      'uniform sampler2D uSuoli;\nuniform sampler2D uRum;\nuniform float uT;\nvarying float vS;\nvarying vec3 vT;\nvarying vec2 vP;\n' +
      sh.fragmentShader.replace(
        '#include <map_fragment>',
        /* glsl */ `{
          vec4 tono = texture2D(uSuoli, vP / 8.0) * 1.5;
          vec3 r1 = texture2D(uRum, vP / 23.0).rgb;
          vec3 r2 = texture2D(uRum, vP / 7.0).rgb;
          float s = vS + (r2.g - 0.5) * 0.45 + (r1.r - 0.5) * 0.4;
          // sabbia: asciutta in alto, scura e lucida dove l'onda è appena passata
          vec3 col = mix(vec3(0.70, 0.52, 0.28), vec3(0.64, 0.44, 0.21), r1.g) * tono.r;
          float bagnata = 1.0 - smoothstep(0.1, 1.05, s);
          col *= mix(vec3(1.0), vec3(0.56, 0.55, 0.60), bagnata);
          // la riga di alghe e conchiglie lasciata dalla marea
          float riga = smoothstep(0.12, 0.0, abs(s - 1.15 - (r2.b - 0.5) * 0.5)) * step(0.5, r2.r);
          col = mix(col, vec3(0.13, 0.12, 0.06), riga * 0.55);
          // erba, muschio, roccia: il bordo è frastagliato e fa ombra sulla sabbia
          float bordo = (r2.g - 0.5) * 0.55 + (r2.b - 0.5) * 0.35;
          if (vT.z < -1.0 && vT.z + 10.0 + bordo * 1.6 < 0.0) discard;
          float ge = vT.x + bordo, gm = vT.y + bordo, gr = vT.z + bordo;
          col *= 1.0 - 0.35 * smoothstep(0.3, 0.5, max(ge, gm)) * step(max(ge, gm), 0.5);
          vec3 erba = mix(vec3(0.155, 0.235, 0.055), vec3(0.235, 0.29, 0.075), r1.r) * tono.g;
          vec3 mus = mix(vec3(0.06, 0.15, 0.17), vec3(0.11, 0.235, 0.16), r1.r) * tono.b;
          vec3 roc = vec3(0.165, 0.155, 0.14) * tono.a;
          col = mix(col, erba, step(0.5, ge));
          col = mix(col, mus, step(0.5, gm));
          col = mix(col, roc, step(0.5, gr) * (1.0 - bagnata * 0.35));
          // sott'acqua: chiazze di alghe e roccia, più scuro scendendo; lame di luce che ballano
          float sotto = smoothstep(-0.2, -1.4, s);
          float alghe = smoothstep(0.50, 0.60, r1.g * 0.6 + r2.r * 0.4) * smoothstep(-1.0, -2.6, s);
          col = mix(col, vec3(0.045, 0.085, 0.055) * (0.7 + tono.b * 0.6), alghe * 0.85);
          if (sotto > 0.0) {
            float c1 = min(texture2DLodEXT(uRum, vP / 5.2 + vec2(uT * 0.021, uT * 0.013), 0.0).a, texture2DLodEXT(uRum, vP / 6.1 - vec2(uT * 0.017, -uT * 0.019), 0.0).a);
            col *= 1.0 + sotto * c1 * c1 * 2.4;
          }
          diffuseColor.rgb *= col;
        }`,
      );
  };
  mat.customProgramCacheKey = () => 'terra-isole';

  // la cala del pontile: la stessa sabbia sale sulla terraferma e finisce a frange nell'erba
  {
    const x0 = RIVA_X - 9, z0 = MOLO_Y - 11, nw = 9, nh = 24;
    const pos: number[] = [], s: number[] = [], t: number[] = [], idx: number[] = [];
    for (let z = 0; z <= nh; z++)
      for (let x = 0; x <= nw; x++) {
        const X = x0 + x, Z = z0 + z;
        const e = spiaggia(X, Z);
        pos.push(X, 0.012, Z);
        s.push(3);
        // sotto lo zero non c'è sabbia: il materiale lo scarta (peso negativo)
        t.push(0, 0, x === nw && e > -1 ? 0 : -10 + Math.max(-1, Math.min(1, e)));
      }
    for (let z = 0; z < nh; z++) for (let x = 0; x < nw; x++) {
      const a = z * (nw + 1) + x, c = a + nw + 1;
      idx.push(a, c, a + 1, a + 1, c, c + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 1));
    g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const me = new THREE.Mesh(g, mat);
    me.userData.season = 'isola';
    me.receiveShadow = true;
    // prima del terreno: quello che copre non si calcola due volte
    me.renderOrder = -1;
    group.add(me);
  }

  // riquadri di 24 caselle: solo quelli dove c'è terra o fondo basso
  const LATO = 24;
  const tipo = (x: number, y: number): number => (x < 0 || y < 0 || x >= d.w || y >= d.h ? G.MARE : d.ground[y * d.w + x]);
  for (let z0 = 0; z0 < d.h; z0 += LATO)
    for (let x0 = RIVA_X; x0 < MARE_W; x0 += LATO) {
      const nw = Math.min(LATO, MARE_W - x0), nh = Math.min(LATO, d.h - z0);
      let alto = -99;
      for (let z = 0; z <= nh; z += 2) for (let x = 0; x <= nw; x += 2) alto = Math.max(alto, rivaAt(m, x0 + x, z0 + z));
      if (alto < -9) continue;
      const pos: number[] = [], s: number[] = [], t: number[] = [], idx: number[] = [];
      for (let z = 0; z <= nh; z++)
        for (let x = 0; x <= nw; x++) {
          const X = x0 + x, Z = z0 + z;
          const q = X <= RIVA_X ? Math.max(0.6, rivaAt(m, X, Z)) : rivaAt(m, X, Z);
          // sulla giunta con la terraferma sta appena sopra il terreno, come la sabbia della cala
          pos.push(X, X <= RIVA_X ? 0.012 : quotaFondo(q), Z);
          s.push(q);
          const w = [0, 0, 0];
          for (const [ox, oy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) {
            const g = tipo(X + ox, Z + oy);
            const gg = X + ox < RIVA_X ? (Math.abs(Z - MOLO_Y) <= 12 ? G.SABBIA : G.PIETRA) : g;
            if (gg === G.ERBA) w[0] += 0.25;
            else if (gg === G.MUSCHIO) w[1] += 0.25;
            else if (gg === G.PIETRA) w[2] += 0.25;
          }
          t.push(...w);
        }
      for (let z = 0; z < nh; z++)
        for (let x = 0; x < nw; x++) {
          const a = z * (nw + 1) + x, b = a + 1, c = a + nw + 1, e = c + 1;
          // sotto l'acqua profonda il fondo non si vede: non si disegna
          if (Math.max(s[a], s[b], s[c], s[e]) < BUIO && !m.scogli.some((q) => Math.hypot(q.x - x0 - x, q.z - z0 - z) < q.r + 7)) continue;
          // la diagonale segue la pendenza: la spiaggia non fa dentini
          if (Math.abs(s[a] - s[e]) < Math.abs(s[b] - s[c])) idx.push(a, c, e, a, e, b);
          else idx.push(a, c, b, b, c, e);
        }
      if (!idx.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 1));
      g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      const me = new THREE.Mesh(g, mat);
      me.userData.season = 'isola';
      me.receiveShadow = true;
      group.add(me);
    }
  return mat;
}

// ───────────────────────── acqua ─────────────────────────

const V = (n: number) => n.toFixed(4);
const ONDE_GLSL = ONDE.map(([dx, dz, f, v, a]) => `  { float q = (p.x * ${V(dx)} + p.y * ${V(dz)}) * ${V(f)} + t * ${V(v)}; h.x += sin(q) * ${V(a)}; h.yz += cos(q) * ${V(a * f)} * vec2(${V(dx)}, ${V(dz)}); }`).join('\n');

const MARE_VERT = /* glsl */ `
uniform float time;
uniform sampler2D tRiva;
uniform vec4 uRiva;
varying vec3 vW;
varying vec3 vO;
varying float vS;
#include <fog_pars_vertex>
vec3 onde(vec2 p, float t) {
  vec3 h = vec3(0.0);
${ONDE_GLSL}
  return h;
}
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  float s = 2.0 - texture2D(tRiva, (w.xz - uRiva.xy) / uRiva.zw).r * 16.0;
  float k = clamp((-s - 0.2) / 7.0, 0.0, 1.0);
  float forza = 0.22 + 0.78 * k * k * (3.0 - 2.0 * k);
  vO = onde(w.xz, time) * forza;
  w.y += vO.x;
  vW = w.xyz;
  vS = s;
  vec4 mvPosition = viewMatrix * w;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const MARE_FRAG = /* glsl */ `
uniform float time;
uniform sampler2D tRiva;
uniform vec4 uRiva;
uniform sampler2D tRum;
uniform vec3 lDir;
uniform vec3 lCol;
uniform vec3 skyCol;
uniform float freddo;
uniform float glint;
uniform float glintPow;
uniform float pioggia;
varying vec3 vW;
varying vec3 vO;
varying float vS;
#include <fog_pars_fragment>

void main() {
  vec2 p = vW.xz;
  float s = 2.0 - texture2D(tRiva, (p - uRiva.xy) / uRiva.zw).r * 16.0;
  float prof = -s;
  // increspature fini sopra le onde grosse: due strati di rumore che scorrono in versi diversi
  vec4 a = texture2D(tRum, p / 9.0 + vec2(time * 0.018, time * 0.011));
  vec4 b = texture2D(tRum, p.yx / 6.3 + vec2(-time * 0.015, time * 0.021));
  vec4 c = texture2D(tRum, p / 27.0 + vec2(time * 0.004, -time * 0.006));
  vec4 e = texture2D(tRum, p * mat2(0.8, 0.6, -0.6, 0.8) / 3.7 + vec2(time * 0.05, -time * 0.035));
  vec2 inc = vec2(a.g - b.r, b.g - a.r) * 0.7 + (vec2(a.b, b.b) - 0.5) * 0.5 + (e.rg - 0.5) * 0.9;
  float calmo = smoothstep(-0.3, 3.0, prof);
  vec3 N = normalize(vec3(-vO.y * 2.2 - inc.x * 0.34 * calmo, 1.0, -vO.z * 2.2 - inc.y * 0.34 * calmo));
  vec3 Vd = normalize(cameraPosition - vW);
  float nv = max(dot(N, Vd), 0.0);
  // luce del giorno: di notte il mare è scuro, al tramonto prende l'oro
  float sole = max(lDir.y, 0.15);
  vec3 luce = skyCol * 0.62 + lCol * sole * 0.36;
  // corpo: turchese a riva, verde acqua, poi blu profondo; le creste lasciano passare la luce
  vec3 riva = vec3(0.16, 0.52, 0.46), mezzo = vec3(0.022, 0.215, 0.255), fondo = vec3(0.006, 0.060, 0.115);
  vec3 col = mix(riva, mezzo, smoothstep(0.0, 3.6, prof));
  col = mix(col, fondo, smoothstep(2.6, 9.5, prof + (c.r - 0.5) * 3.0));
  float cresta = clamp(vO.x * 3.6 + (a.r - 0.5) * 0.7, -1.0, 1.0);
  // la faccia dell'onda verso chi guarda è chiara, il dorso è in ombra: così si legge che si muove
  float faccia = clamp(vO.z * 3.4 + vO.y * 1.4 + (e.g - 0.5) * 0.9 + (a.g - b.r) * 0.55, -1.0, 1.0);
  col *= 1.0 + cresta * 0.30 + faccia * 0.52;
  col += vec3(0.02, 0.16, 0.14) * smoothstep(0.25, 0.9, cresta) * (1.0 - smoothstep(6.0, 14.0, prof) * 0.5);
  col *= luce;
  // cielo riflesso: più forte dove l'onda si inclina, rotto dalle nuvole
  float fres = 0.05 + 0.62 * pow(1.0 - nv, 2.6);
  float nuvole = smoothstep(0.42, 0.80, c.g * 0.6 + a.r * 0.4);
  col = mix(col, skyCol * (0.36 + 0.2 * nuvole), clamp(fres * (0.55 + 0.4 * nuvole), 0.0, 0.55));
  // riflesso del sole o della luna, spezzato dalle increspature
  vec3 R = reflect(-Vd, N);
  vec3 L = normalize(vec3(lDir.x * 0.55, 0.62 + 0.25 * lDir.y, -0.62));
  float rl = max(dot(R, L), 0.0);
  float lum = pow(rl, glintPow * 0.9) * glint * 0.8;
  float scint = smoothstep(0.66, 0.86, e.b * 0.62 + b.b * 0.5) * pow(rl, 24.0) * glint * 0.2;
  // schiuma di riva: tre lingue che salgono sulla spiaggia e si ritirano, coi buchi della schiuma vera
  float rete = max(a.a * 0.75 + b.a * 0.45 - 0.25, 0.0);
  float onda1 = 0.55 + 0.42 * sin(time * 0.75 + c.r * 9.0 + p.x * 0.11 + p.y * 0.07);
  float fr = prof + (a.g - 0.5) * 0.5 + (c.b - 0.5) * 0.5;
  float orlo = smoothstep(0.10, 0.0, abs(fr - 0.12 - onda1 * 0.55)) + smoothstep(0.55, 0.0, fr - onda1 * 0.55) * rete * 0.9;
  float f2 = fract(prof * 0.42 + time * 0.12 + c.g * 1.4);
  float bande = smoothstep(0.80, 0.98, f2) * smoothstep(4.4, 0.9, prof) * (0.25 + rete);
  // creste che si rompono al largo
  float rotta = 0.0;
  if (prof > 3.0) {
    float filo = max(texture2DLodEXT(tRum, p * vec2(1.0, 0.6) / 4.4 + vec2(time * 0.02, 0.0), 0.0).a * 0.7 + e.a * 0.5 - 0.2, 0.0);
    rotta = smoothstep(0.09, 0.19, vO.x + (a.r - 0.5) * 0.12) * smoothstep(0.30, 0.66, filo + (c.r - 0.5) * 0.7) * smoothstep(3.0, 7.0, prof);
  }
  float sch = clamp(max(orlo, max(bande, rotta * 0.45)), 0.0, 1.0);
  // pioggia: gocce che punteggiano la superficie
  vec2 cel = floor(p * 5.0);
  float go = fract(sin(dot(cel, vec2(41.3, 289.1)) + floor(time * 7.0 + fract(cel.x * 0.37) * 9.0)) * 43758.5);
  sch = max(sch, step(0.986 - pioggia * 0.03, go) * pioggia * 0.55 * smoothstep(0.32, 0.18, length(fract(p * 5.0) - 0.5)));
  vec3 schiuma = (skyCol * 0.62 + lCol * sole * 0.5) * vec3(0.94, 1.0, 0.98);
  // trasparenza: a riva si vede il fondo, al largo no
  float alfa = mix(0.30, 0.90, smoothstep(0.0, 3.2, prof));
  alfa = mix(alfa, 1.0, smoothstep(3.0, 6.0, prof));
  alfa *= smoothstep(-0.55, -0.05, prof);
  alfa = max(alfa, sch * 0.92);
  col = mix(col, schiuma, sch) + mix(lCol, vec3(dot(lCol, vec3(0.34))), 0.45) * (lum + scint) * 0.48 * (1.0 - sch * 0.7);
  float ff = 0.0;
  #ifdef USE_FOG
    ff = smoothstep(fogNear, fogFar, vFogDepth);
    col = mix(col, fogColor, ff);
  #endif
  // d'inverno il mare è di piombo: meno turchese, più grigio e scuro
  col = mix(col, vec3(dot(col, vec3(0.3, 0.5, 0.2))) * vec3(0.72, 0.86, 1.0), freddo * 0.62);
  gl_FragColor = vec4(col, alfa);
}`;

// ───────────────────────── gabbiani e pesci ─────────────────────────

function gabbiano(): { corpo: THREE.BufferGeometry; ala: THREE.BufferGeometry } {
  const c = [dipingi(ramo([[0, 0, -0.26], [0, 0.02, -0.08], [0, 0.03, 0.12], [0, 0.05, 0.22]], [0.012, 0.075, 0.07, 0.045], 6), '#eef2f4', { giu: 0.72, su: 1.1 }), dipingi(ramo([[0, 0.05, 0.2], [0, 0.04, 0.32]], [0.024, 0.005], 4), '#f0a030')];
  // ala: spalla, gomito e punta nera, con lo spessore
  const pos: number[] = [];
  const A = [[0, 0, 0.08], [0.3, 0.07, 0.12], [0.68, 0.02, -0.02]], B = [[0, 0, -0.09], [0.3, 0.06, -0.06], [0.6, 0.01, -0.1]];
  for (let i = 0; i < 2; i++) for (const y of [0.012, -0.012]) {
    const q = [A[i], A[i + 1], B[i + 1], B[i]].map(([x, h, z]) => [x, h + y, z]);
    const f = y > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (const k of f) pos.push(...q[k]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  dipingi(g, '#e2e8ec', { giu: 0.9, su: 1.1 });
  const col = g.getAttribute('color') as THREE.BufferAttribute;
  for (let i = 0; i < col.count; i++) if (g.getAttribute('position').getX(i) > 0.55) col.setXYZ(i, 0.03, 0.03, 0.04);
  return { corpo: unisci(c), ala: unisci([g]) };
}

/** sagoma di pesce vista dall'alto: si intravede sotto il pelo dell'acqua */
function sagomaPesce(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.42);
  s.bezierCurveTo(0.13, 0.3, 0.13, -0.02, 0.03, -0.24);
  s.lineTo(0.13, -0.42);
  s.lineTo(0, -0.35);
  s.lineTo(-0.13, -0.42);
  s.lineTo(-0.03, -0.24);
  s.bezierCurveTo(-0.13, -0.02, -0.13, 0.3, 0, 0.42);
  return new THREE.ShapeGeometry(s, 5).rotateX(Math.PI / 2);
}

// ───────────────────────── insieme ─────────────────────────

export interface LuceMare {
  dir: THREE.Vector3;
  key: THREE.Color;
  sky: THREE.Color;
  glint: number;
  glintPow: number;
  pioggia: number;
}

export class MareVista {
  /** parti che si muovono: stanno fuori dal gruppo del mondo fermo */
  readonly vivo = new THREE.Group();
  readonly mare: Mare;
  private acqua: THREE.Mesh;
  private mat: THREE.ShaderMaterial;
  private terraMat: THREE.Material;
  private nebbie: { mesh: THREE.InstancedMesh; p: { x: number; y: number; z: number; s: number; f: number }[]; k: number; vuole: number }[] = [];
  private uccelli: { corpi: THREE.InstancedMesh; ali: THREE.InstancedMesh; p: { x: number; z: number; r: number; h: number; v: number; f: number; banco: string | null }[] };
  private pesci: THREE.InstancedMesh;
  /** banchi di pesci non esauriti (li dice src/isole.ts) */
  banchi = new Set<string>(BANCHI.map((b) => b.id));
  time = 0;
  vicino = false;
  /** quanto è inverno (0-1): lo dice la vista */
  freddo = 0;

  constructor(d: OverworldData, statico: THREE.Object3D) {
    const m = d.mare!;
    this.mare = m;
    const g = new THREE.Group();
    statico.add(g);
    this.terraMat = buildTerra(d, m, g);

    // profondità in una texture piccola: 1 pixel per casella, sfumata
    const w = MARE_W - X0 + 1, h = d.h + 1;
    const D = new Uint8Array(w * h);
    for (let i = 0; i < D.length; i++) {
      const x = X0 + (i % w), z = Math.floor(i / w);
      let s = m.riva[i];
      // attorno agli scogli l'acqua è bassa: si schiarisce e fa schiuma
      for (const q of m.scogli) {
        const dd = Math.hypot(q.x - x, q.z - z);
        if (dd < q.r + 3) s = Math.max(s, (q.r - dd) * 1.7);
      }
      D[i] = Math.round(Math.max(0, Math.min(1, (2 - s) / 16)) * 255);
    }
    const tRiva = new THREE.DataTexture(D, w, h, THREE.RedFormat);
    tRiva.magFilter = tRiva.minFilter = THREE.LinearFilter;
    tRiva.unpackAlignment = 1;
    tRiva.needsUpdate = true;
    this.mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        { time: { value: 0 }, tRiva: { value: null }, uRiva: { value: new THREE.Vector4(X0 - 0.5, -0.5, w, h) }, tRum: { value: null }, lDir: { value: new THREE.Vector3(0, 1, 0) }, lCol: { value: new THREE.Color() }, skyCol: { value: new THREE.Color('#a4c0ff') }, glint: { value: 2 }, glintPow: { value: 200 }, pioggia: { value: 0 }, freddo: { value: 0 } },
      ]),
      vertexShader: MARE_VERT,
      fragmentShader: MARE_FRAG,
      transparent: true,
      depthWrite: false,
      fog: true,
    });
    this.mat.uniforms.tRiva.value = tRiva;
    this.mat.uniforms.tRum.value = rumoreTex();
    this.mat.userData.steady = true;
    const pg = new THREE.PlaneGeometry(92, 74, 92, 74).rotateX(-Math.PI / 2);
    this.acqua = new THREE.Mesh(pg, this.mat);
    this.acqua.position.y = ACQUA_Y;
    this.acqua.frustumCulled = false;
    this.acqua.visible = false;
    // prima delle ombre morbide e degli effetti a terra
    this.acqua.renderOrder = -1;
    this.vivo.add(this.acqua);

    this.buildNebbie();
    // gabbiani: tre sopra ogni banco di pesci, uno o due per isola
    const { corpo, ala } = gabbiano();
    const gm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
    gm.userData.steady = true;
    const P: MareVista['uccelli']['p'] = [];
    for (const b of BANCHI) for (let i = 0; i < 3; i++) P.push({ x: b.x, z: b.z, r: 2 + i * 0.9, h: 2.6 + i * 0.5, v: 0.55 - i * 0.07, f: i * 2.1, banco: b.id });
    for (const i of m.isole) if (i.id !== 'senzanome') for (let k = 0; k < 2; k++) P.push({ x: i.x + (k ? 4 : -4), z: i.y + (k ? 2 : -4), r: 7 + k * 2, h: 4.6 + k * 0.7, v: 0.3, f: k * 3 + i.x, banco: null });
    P.push({ x: m.molo.x1, z: m.molo.y0, r: 5, h: 3.6, v: 0.36, f: 1, banco: null });
    this.uccelli = { corpi: new THREE.InstancedMesh(corpo, gm, P.length), ali: new THREE.InstancedMesh(ala, gm, P.length * 2), p: P };
    for (const x of [this.uccelli.corpi, this.uccelli.ali]) {
      x.frustumCulled = false;
      x.count = 0;
      this.vivo.add(x);
    }
    const pm = new THREE.MeshBasicMaterial({ color: '#04202c', transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide });
    pm.userData.steady = true;
    this.pesci = new THREE.InstancedMesh(sagomaPesce(), pm, 16);
    this.pesci.frustumCulled = false;
    this.pesci.count = 0;
    this.vivo.add(this.pesci);
  }

  /** Banchi di nebbia: sbuffi grandi che scorrono piano, sul confine del mare e attorno all'isola nascosta. */
  private buildNebbie() {
    const bordo: { x: number; y: number; z: number; s: number; f: number }[] = [];
    for (let i = 0; i < 250; i++) {
      const a = (i / 250) * Math.PI * 2;
      const cx = Math.cos(a), cz = Math.sin(a);
      // il punto del confine in questa direzione
      let r = 40;
      while (largo(496 + cx * r, 283 + cz * r) < 1 && r < 170) r += 0.5;
      const k = caso(i, 3);
      const x = 496 + cx * (r + 1.5 + k * 9), z = 283 + cz * (r + 1.5 + k * 9);
      if (x < RIVA_X + 14) continue;
      bordo.push({ x, y: 1.2 + caso(i, 5) * 1.6, z, s: 7 + caso(i, 7) * 6, f: i * 1.7 });
    }
    const banco: typeof bordo = [];
    for (let i = 0; i < 130; i++) {
      const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 130) * (BANCO.r + 1.5);
      banco.push({ x: BANCO.x + Math.cos(a) * r, y: 1.6 + caso(i, 9) * 2, z: BANCO.z + Math.sin(a) * r, s: 8 + caso(i, 11) * 6, f: i * 2.3 });
    }
    const geo = new THREE.PlaneGeometry(1, 0.9).rotateX(-Math.PI / 2 + 0.12);
    for (const [p, op] of [[bordo, 0.5], [banco, 0.62]] as const) {
      const mat = new THREE.MeshBasicMaterial({ map: puffTex(), transparent: true, opacity: op, depthWrite: false, fog: false });
      mat.userData.steady = true;
      const mesh = new THREE.InstancedMesh(geo, mat, p.length);
      mesh.frustumCulled = false;
      mesh.count = 0;
      mesh.renderOrder = 6;
      this.vivo.add(mesh);
      this.nebbie.push({ mesh, p, k: op, vuole: op });
    }
  }

  /** il faro è acceso (per chi gioca su questo telefono): il banco attorno all'isola si dirada */
  dirada(on: boolean, subito = false) {
    this.nebbie[1].vuole = on ? 0 : 0.62;
    if (subito) this.nebbie[1].k = this.nebbie[1].vuole;
  }

  private o = new THREE.Object3D();
  private c = new THREE.Color();

  frame(dt: number, t: number, cx: number, cz: number, L: LuceMare, nebbia: THREE.Color) {
    this.time = t;
    this.vicino = cx > RIVA_X - 34;
    this.vivo.visible = this.vicino;
    if (!this.vicino) return;
    tempoMare.value = t;
    this.acqua.visible = true;
    // la griglia segue la camera a passi interi: i vertici restano sempre negli stessi punti del mondo
    this.acqua.position.x = Math.round(cx);
    this.acqua.position.z = Math.round(cz) - 6;
    const u = this.mat.uniforms;
    u.time.value = t;
    u.lDir.value.copy(L.dir);
    u.lCol.value.copy(L.key);
    u.skyCol.value.copy(L.sky);
    u.glint.value = L.glint;
    u.glintPow.value = L.glintPow;
    u.pioggia.value = L.pioggia;
    u.freddo.value = this.freddo;
    const o = this.o;
    // nebbia: solo gli sbuffi vicini, del colore dell'aria
    for (const n of this.nebbie) {
      n.k += (n.vuole - n.k) * Math.min(1, dt * 0.45);
      const mat = n.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = n.k;
      mat.color.copy(nebbia).lerp(this.c.set('#ffffff'), 0.28);
      let c = 0;
      if (n.k > 0.01)
        for (const q of n.p) {
          if (Math.abs(q.x - cx) > 34 || Math.abs(q.z - cz) > 30) continue;
          const s = q.s * (1 + Math.sin(t * 0.23 + q.f) * 0.12);
          o.position.set(q.x + Math.sin(t * 0.11 + q.f) * 2.2, q.y + Math.sin(t * 0.17 + q.f * 2) * 0.3, q.z + Math.cos(t * 0.09 + q.f) * 1.2);
          o.rotation.set(0, 0, 0);
          o.scale.set(s, s, s);
          o.updateMatrix();
          n.mesh.setMatrixAt(c++, o.matrix);
        }
      n.mesh.count = c;
      n.mesh.visible = c > 0;
      if (c) n.mesh.instanceMatrix.needsUpdate = true;
    }
    // gabbiani: planano in tondo, ogni tanto due colpi d'ala
    let c = 0;
    const U = this.uccelli;
    for (const q of U.p) {
      if (q.banco && !this.banchi.has(q.banco)) continue;
      if (Math.abs(q.x - cx) > 30 || Math.abs(q.z - cz) > 26) continue;
      const a = t * q.v + q.f;
      const x = q.x + Math.cos(a) * q.r, z = q.z + Math.sin(a) * q.r * 0.8, y = q.h + Math.sin(t * 0.6 + q.f) * 0.35;
      const batte = Math.max(0, Math.sin(t * 0.5 + q.f * 1.3) - 0.35);
      const ala = 0.12 + Math.sin(t * 9 + q.f) * batte * 0.9;
      const dir = -a;
      o.scale.setScalar(0.85);
      o.rotation.order = 'YXZ';
      o.position.set(x, y, z);
      o.rotation.set(0, dir, 0.32);
      o.updateMatrix();
      U.corpi.setMatrixAt(c, o.matrix);
      for (const s of [1, -1]) {
        o.rotation.set(0, dir + (s < 0 ? Math.PI : 0), s * 0.32 + ala);
        o.updateMatrix();
        U.ali.setMatrixAt(c * 2 + (s > 0 ? 0 : 1), o.matrix);
      }
      c++;
    }
    U.corpi.count = c;
    U.ali.count = c * 2;
    U.corpi.visible = U.ali.visible = c > 0;
    if (c) U.corpi.instanceMatrix.needsUpdate = U.ali.instanceMatrix.needsUpdate = true;
    // pesci del banco più vicino: ombre che girano appena sotto il pelo dell'acqua
    let f = 0;
    for (const b of BANCHI) {
      if (!this.banchi.has(b.id) || Math.abs(b.x - cx) > 22 || Math.abs(b.z - cz) > 18) continue;
      for (let i = 0; i < 16; i++) {
        const r = 0.8 + (i % 5) * 0.62, v = (i % 2 ? 1 : -1) * (0.7 - r * 0.09), a = t * v + i * 1.7;
        o.position.set(b.x + Math.cos(a) * r * 1.2, 0, b.z + Math.sin(a) * r);
        o.position.y = pelo(this.mare, o.position.x, o.position.z, t) + 0.03;
        o.rotation.set(0, -a + (v > 0 ? 0 : Math.PI) + Math.sin(t * 5 + i) * 0.18, 0);
        o.scale.setScalar(0.8 + (i % 4) * 0.22);
        o.updateMatrix();
        this.pesci.setMatrixAt(f++, o.matrix);
      }
      break;
    }
    this.pesci.count = f;
    this.pesci.visible = f > 0;
    if (f) this.pesci.instanceMatrix.needsUpdate = true;
  }

  /** Un pezzetto di ogni materiale, per compilare tutto prima di giocare. */
  campioni(): THREE.Object3D[] {
    const tri = new THREE.BufferGeometry();
    tri.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 1, 1, 0, 0], 3));
    tri.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    tri.setAttribute('aS', new THREE.Float32BufferAttribute([1, 1, 1], 1));
    tri.setAttribute('aT', new THREE.Float32BufferAttribute(new Array(9).fill(0), 3));
    const terra = new THREE.Mesh(tri, this.terraMat);
    terra.receiveShadow = true;
    terra.userData.season = 'isola';
    const ist = (m: THREE.InstancedMesh) => {
      const x = new THREE.InstancedMesh(m.geometry, m.material, 1);
      x.setMatrixAt(0, new THREE.Matrix4());
      return x;
    };
    return [terra, new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat), ...this.nebbie.map((n) => ist(n.mesh)), ist(this.uccelli.corpi), ist(this.pesci)];
  }
}
