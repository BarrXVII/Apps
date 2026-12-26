/** Vento, nubi, acqua e folle di piante: quello che fa sembrare vivo un mondo a facce piatte. */
import * as T from 'three';
import { CELLA, LATI, META, LAGO } from './terreno';

/** Rumore che si ripete senza bordi. Non è una texture da vedere: guida vento, nubi e increspature con una sola lettura. */
function rumoreGpu() {
  const N = 128, d = new Uint8Array(N * N * 4), F = [4, 8, 16, 4];
  F.forEach((f0, ch) => {
    let s = 911 + ch * 77; const a = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 374761393 | 0) >>> 0) / 4294967296, v = new Float32Array(N * N); let am = 1;
    for (let f = f0; f <= 32; f *= 2, am *= 0.5) { const g = Array.from({ length: f * f }, a), l = (t: number) => t * t * (3 - 2 * t); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x / N) * f, w = (y / N) * f, i = Math.floor(u), j = Math.floor(w), p = l(u - i), q = l(w - j), G = (m: number, n: number) => g[(n % f) * f + (m % f)]; v[y * N + x] += am * ((G(i, j) * (1 - p) + G(i + 1, j) * p) * (1 - q) + (G(i, j + 1) * (1 - p) + G(i + 1, j + 1) * p) * q); } }
    let mi = 9, ma = -9; for (const q of v) { mi = Math.min(mi, q); ma = Math.max(ma, q); } v.forEach((q, i) => (d[i * 4 + ch] = ((q - mi) / (ma - mi)) * 255));
  });
  const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t;
}
/** Valori condivisi da tutti i materiali. */
export const U = { tempo: { value: 0 }, sole: { value: new T.Vector3(0, 1, 0) }, alto: { value: new T.Color() }, basso: { value: new T.Color() }, verso: { value: new T.Color() }, nebbia: { value: 0.0085 }, vento: { value: 1 }, notte: { value: 0 }, luna: { value: new T.Vector3(0, 1, 0) }, rum: { value: rumoreGpu() as T.Texture }, nubi: { value: 1 }, raggi: { value: 0 }, passi: { value: Array.from({ length: 5 }, () => new T.Vector4(0, 0, 0, 0)) }, prec: { value: null as T.Texture | null }, pv: { value: new T.Matrix4() }, spec: { value: 0 } };
export const legami = () => ({ uTempo: U.tempo, uSole: U.sole, uAlto: U.alto, uBasso: U.basso, uVerso: U.verso, uNebbia: U.nebbia, uVento: U.vento, uNotte: U.notte, uLuna: U.luna, uRum: U.rum, uNubi: U.nubi, uPassi: U.passi, uPrec: U.prec, uPV: U.pv, uSpec: U.spec });

/** Un vento solo per tutti: le raffiche attraversano prato, chiome e lago nello stesso momento. */
export const VENTO = `uniform highp sampler2D uRum; const vec2 VD = vec2(0.86, 0.51);
float raffica(vec2 p) { float a = textureLod(uRum, p / 95.0 - VD * uTempo * 0.055, 0.0).r, b = textureLod(uRum, p / 31.0 - VD * uTempo * 0.11, 0.0).g; return smoothstep(0.3, 0.78, a * 0.7 + b * 0.3); }`;
/** Ombre delle nubi che scorrono sul terreno. */
export const NUBI = `uniform float uNubi; float nubi(vec3 w) { vec2 p = w.xz + uSole.xz * (60.0 / max(uSole.y, 0.25)); float a = texture2D(uRum, p / 430.0 - vec2(0.0052, 0.003) * uTempo).r * 0.72 + texture2D(uRum, p / 150.0 - vec2(0.01, 0.006) * uTempo).g * 0.28; return 1.0 - 0.62 * uNubi * smoothstep(0.5, 0.64, a); }`;
/** Piega l'albero intero (lunghezza conservata), poi i rami, poi le punte. */
export const ALBERO_V = `{ vec3 b = instanceMatrix[3].xyz; float k2 = max(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), 1e-4); float ra = raffica(b.xz), fa = fract(b.x * 0.137 + b.z * 0.173) * 6.2832; float lu = length(transformed), h = max(position.y, 0.0), di = length(position.xz);
  float on = (0.25 + ra * 1.15 + sin(uTempo * 1.15 + fa) * (0.25 + ra * 0.45)) * uVento; vec2 dl = vec2(dot(instanceMatrix[0].xz, VD), dot(instanceMatrix[2].xz, VD)) / sqrt(k2); transformed.xz += dl * h * h * 0.0026 * on; transformed *= lu / max(length(transformed), 1e-3);
  float w = smoothstep(0.35, 2.2, di) * step(2.0, position.y); float fr = uTempo * 2.2 + fa + position.y * 1.35 + position.x * 0.7; transformed.y += (sin(fr) * 0.085 + sin(fr * 2.7 + position.z * 2.1) * 0.035) * w * (0.35 + ra * 1.2) * uVento; transformed.xz += vec2(sin(uTempo * 5.3 + position.x * 3.1 + position.z * 2.3), cos(uTempo * 4.7 + position.z * 3.7)) * 0.028 * w * ra * uVento; }`;
export const BASSE_V = `{ vec3 b = instanceMatrix[3].xyz; float ra = raffica(b.xz), h = max(position.y - 0.05, 0.0), fa = b.x + b.z * 1.7; vec2 d = VD * (0.1 + ra * 0.42 + sin(uTempo * 2.3 + fa + position.x * 2.0) * (0.06 + ra * 0.1)) * uVento; for (int i = 0; i < 5; i++) { vec2 q = b.xz - uPassi[i].xy; float l = length(q); d += q / max(l, 0.05) * 1.1 * (1.0 - smoothstep(0.35, 1.25, l)) * uPassi[i].z; } float k2 = max(dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), 1e-4); vec2 dl = vec2(dot(instanceMatrix[0].xz, d), dot(instanceMatrix[2].xz, d)) / sqrt(k2); transformed.xz += dl * h * 0.62; transformed.y -= dot(d, d) * h * 0.24; }`;
/** Altezza del terreno letta dalla mappa, sulla stessa faccia che si vede. */
export const TERRA = `uniform highp sampler2D uTerra; vec4 tt(ivec2 i) { return texelFetch(uTerra, clamp(i, ivec2(0), ivec2(${LATI})), 0); }
vec4 suolo(vec2 w, out vec4 dati) { vec2 uv2 = (w + ${META.toFixed(1)}) / ${CELLA.toFixed(1)}; ivec2 ii = ivec2(floor(uv2)); vec2 f = fract(uv2); vec4 A = tt(ii), B = tt(ii + ivec2(1, 0)), C = tt(ii + ivec2(0, 1)), D = tt(ii + ivec2(1, 1)); bool g = f.x + f.y < 1.0; float h = g ? A.x + (B.x - A.x) * f.x + (C.x - A.x) * f.y : D.x + (C.x - D.x) * (1.0 - f.x) + (B.x - D.x) * (1.0 - f.y); vec2 s = (g ? vec2(B.x - A.x, C.x - A.x) : vec2(D.x - C.x, D.x - B.x)) / ${CELLA.toFixed(1)}; dati = vec4(min(min(A.y, B.y), min(C.y, D.y)), mix(mix(A.z, B.z, f.x), mix(C.z, D.z, f.x), f.y), 0.0, 0.0); return vec4(normalize(vec3(-s.x, 1.0, -s.y)), h); }`;

/** Sulla sabbia bagnata e sul fondo: riva scura e reti di luce che si muovono. */
export const FONDO = `{ bool la = distance(wp.xz, vec2(${LAGO.x.toFixed(1)}, ${LAGO.z.toFixed(1)})) < ${(LAGO.r + 14).toFixed(1)}; float sm = (la ? ${LAGO.y.toFixed(1)} : 0.0) - wp.y; float ba = smoothstep(-0.42, -0.05, sm + sin(uTempo * 0.55 + wp.x * 0.02) * 0.05); reflectedLight.directDiffuse *= 1.0 - ba * 0.42; reflectedLight.indirectDiffuse *= 1.0 - ba * 0.36; if (sm > 0.0) { float a = texture2D(uRum, wp.xz * 0.062 + vec2(0.021, 0.013) * uTempo).b, b = texture2D(uRum, wp.xz * 0.055 - vec2(0.017, 0.022) * uTempo).b; reflectedLight.directDiffuse *= 1.0 + pow(clamp(1.0 - abs(a - b) * 3.0, 0.0, 1.0), 3.0) * 1.1 * smoothstep(0.0, 0.35, sm) * exp(-sm * 0.4) * (1.0 - uNotte); } }`;

const VOLTA = `vec3 volta(vec3 d) { float ss = max(dot(d, uSole), 0.0); vec3 o = mix(uBasso, uVerso, pow(ss, 5.0) * 0.85); return mix(uAlto, o, pow(clamp(1.0 - max(d.y, 0.0), 0.0, 1.0), 3.2)) + uVerso * pow(ss, 60.0) * 0.5 * smoothstep(-0.06, 0.02, uSole.y); }`;
/** Mare e lago: onde a facce calcolate per pixel, fondo che sparisce con la profondità, riflesso di cielo e sponde, schiuma a tessere. */
export const materialeAcqua = () => new T.ShaderMaterial({
  transparent: true, premultipliedAlpha: true, uniforms: legami() as unknown as Record<string, T.IUniform>,
  vertexShader: 'attribute float fondo; varying float vF; varying vec3 vP; uniform float uTempo; void main() { vec4 p = modelMatrix * vec4(position, 1.0); float m = sin(uTempo * 0.55 + p.x * 0.02) * 0.05; p.y += m; vF = fondo + m; vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
  fragmentShader: `varying float vF; varying vec3 vP; uniform vec3 uSole, uAlto, uBasso, uVerso, uLuna; uniform float uNebbia, uTempo, uVento, uNotte, uSpec; uniform sampler2D uPrec; uniform mat4 uPV; ${VENTO} ${NUBI} ${VOLTA}
  float onda(vec2 p) { float t = uTempo; return sin(dot(p, vec2(0.9, 0.42)) * 0.55 + t * 1.1) * 0.5 + sin(dot(p, vec2(-0.35, 0.94)) * 0.95 + t * 1.4) * 0.3 + sin(dot(p, vec2(0.62, -0.78)) * 1.9 + t * 2.0) * 0.17 + (textureLod(uRum, p * 0.05 + vec2(0.024, 0.015) * t, 0.0).b - 0.5) * 1.1; }
  vec2 cella; vec2 faccia(vec2 p, float s) { vec2 q = vec2(p.x - p.y * 0.57735, p.y * 1.1547) / s, i = floor(q), f = q - i; bool g = f.x + f.y < 1.0; vec2 a = g ? i : i + 1.0, b = g ? i + vec2(1.0, 0.0) : i + vec2(0.0, 1.0), c = g ? i + vec2(0.0, 1.0) : i + vec2(1.0, 0.0);
    #define MO(z) (vec2((z).x + (z).y * 0.5, (z).y * 0.866025) * s)
    cella = MO((a + b + c) / 3.0); float ha = onda(MO(a)); vec2 gq = vec2(onda(MO(b)) - ha, onda(MO(c)) - ha) * (g ? 1.0 : -1.0); return vec2(gq.x, -0.57735 * gq.x + 1.1547 * gq.y) / s; }
  void main() { vec3 v = vP - cameraPosition; float ds = length(v); v /= ds; vec2 p = vP.xz; float lago = step(3.0, vP.y), ra = raffica(p); float vic = 1.0 - smoothstep(8.0, 30.0, ds), lon = 1.0 - smoothstep(60.0, 230.0, ds); vec2 gr = vec2(0.0), ce = p; if (vic < 1.0) { gr = faccia(p, 2.1) * lon; ce = cella; } if (vic > 0.0) { gr = mix(gr, faccia(p, 0.95), vic); ce = cella; }
    float am = (lago > 0.5 ? 0.085 : 0.115) * (0.4 + ra * 0.9) * (0.65 + uVento * 0.4); vec3 n = normalize(vec3(-gr.x * am, 1.0, -gr.y * am));
    float d = max(vF, 0.0), pa = d * (1.0 + 0.55 / max(-v.y, 0.22)), lu = clamp(dot(uBasso, vec3(0.34)) * 1.45, 0.02, 1.0), nu = nubi(vP);
    vec3 co = mix(vec3(0.13, 0.50, 0.44), vec3(0.012, 0.115, 0.17), 1.0 - exp(-pa * 0.24)) * lu * (0.55 + 0.45 * nu); co += vec3(0.05, 0.26, 0.2) * lu * clamp(dot(gr, VD) * 0.35 + 0.1, 0.0, 0.5) * nu; float al = 1.0 - exp(-pa * 0.62);
    vec3 nr = normalize(mix(vec3(0.0, 1.0, 0.0), n, 0.75)), r = reflect(v, nr); r.y = abs(r.y); vec3 ri = volta(normalize(r));
    if (uSpec > 0.5 && ds < 150.0) { float t = 0.7, prima = 0.0; for (int i = 0; i < 15; i++) { vec4 c = uPV * vec4(vP + r * t, 1.0); vec2 uv = c.xy / c.w * 0.5 + 0.5; if (c.w <= 0.0 || uv.x < 0.0 || uv.x > 1.0 || uv.y > 1.0 || uv.y < 0.0) break; vec4 s = textureLod(uPrec, uv, 0.0); if (s.a < c.w && c.w - s.a < (t - prima) * 1.5 + 1.0) { vec2 e = smoothstep(vec2(0.0), vec2(0.08), uv) * smoothstep(vec2(0.0), vec2(0.08), 1.0 - uv); ri = mix(ri, min(s.rgb, vec3(4.0)), e.x * e.y * 0.92); break; } prima = t; t *= 1.42; } }
    float fr = 0.025 + 0.975 * pow(1.0 - clamp(dot(-v, n), 0.0, 1.0), 5.0); fr *= 0.92; vec3 col = co * al * (1.0 - fr) + ri * fr; al = al + (1.0 - al) * fr;
    float pu = fract(sin(dot(floor(ce * 3.0), vec2(12.9898, 78.233))) * 43758.5453); vec3 ng = normalize(n + (vec3(pu, 0.0, fract(pu * 57.0)) - vec3(0.5, 0.0, 0.5)) * 0.09); vec3 rg = reflect(v, ng); vec3 lc = uVerso * (pow(max(dot(rg, uSole), 0.0), 420.0) * 9.0 + pow(max(dot(rg, uSole), 0.0), 40.0) * 0.22) * nu * smoothstep(-0.02, 0.08, uSole.y) + vec3(0.5, 0.62, 0.85) * pow(max(dot(rg, uLuna), 0.0), 260.0) * 1.6 * uNotte; col += lc; al = min(1.0, al + lc.r * 0.3);
    float no = texture2D(uRum, ce * 0.06).g, ri2 = lago > 0.5 ? 0.35 : 1.0, fa = sin(d * 4.2 + uTempo * 0.95 + no * 5.0); float sc = smoothstep(0.72, 0.8, fa + (no - 0.5) * 0.7) * (1.0 - smoothstep(0.2, 1.3, d)) * ri2 * 0.8; sc = max(sc, step(d, 0.09 + 0.12 * no + 0.05 * sin(uTempo * 0.9 + no * 9.0)) * 0.95); sc = max(sc, step(1.0, no * 0.55 + ra * 0.45 + clamp(dot(gr, VD), 0.0, 1.0) * 0.12) * lon * (1.0 - lago) * 0.6); sc *= 1.0 - smoothstep(60.0, 140.0, ds); col = mix(col, vec3(0.93, 0.97, 0.97) * lu * (0.6 + 0.4 * nu), sc * 0.85); al = mix(al, 1.0, sc * 0.85);
    vec3 nc = mix(uBasso, uVerso, pow(max(dot(v, uSole), 0.0), 5.0) * 0.85); float nf = 1.0 - exp(-pow(ds * uNebbia, 1.6) * 1.3); gl_FragColor = vec4(mix(col, nc, nf), mix(al, 1.0, nf)); }`,
});

/** Foglie portate dal vento, polline di giorno, lucciole di notte. */
export function aria(n: number, terra: { value: T.Texture }, fo: { value: number }) {
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 0, 0.08, 0.5, 0, 0.08, -0.5, 1, 0, 0, 0, 0.08, -0.5, 0, 0.08, 0.5], 3)); const s = new Float32Array(n * 4).map(() => Math.random()); g.setAttribute('seme', new T.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
  const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...legami(), uTerra: terra, uFo: fo } as unknown as Record<string, T.IUniform>, vertexShader: `attribute vec4 seme; varying vec3 vC; uniform float uTempo, uVento, uNotte, uFo; uniform vec3 uBasso, uVerso; ${VENTO} ${TERRA}
    void main() { bool fg = seme.w < 0.55; float t = uTempo, f = seme.w * 90.0; vec3 S = fg ? vec3(30.0, 11.0, 30.0) : vec3(26.0, 2.6, 26.0), p = seme.xyz * S; if (fg) { p.xz += VD * t * (1.6 + seme.x) * uVento + vec2(sin(t * 1.3 + f), cos(t * 1.1 + f)) * 0.7; p.y -= t * (0.55 + seme.y * 0.4); } else p.xz += vec2(sin(t * 0.33 + f), cos(t * 0.27 + f * 1.3)) * 2.2 + VD * t * 0.25;
      p.xz = mod(p.xz - cameraPosition.xz + S.xz * 0.5, S.xz) - S.xz * 0.5 + cameraPosition.xz; vec4 da, su = suolo(p.xz, da); p.y = fg ? su.w + mod(p.y, S.y) : su.w + 0.35 + seme.y * 1.7 + sin(t * 0.8 + f) * 0.25; float di = distance(p, cameraPosition), k; vec3 q = position;
      if (fg) { k = step(seme.w / 0.55, uFo) * 0.075 * smoothstep(0.8, 2.2, di) * step(1.0, su.w); float a = t * (2.0 + seme.z * 2.0) + f, b = t * 1.7 + f; q.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * q.xy; q.yz = mat2(cos(b), sin(b), -sin(b), cos(b)) * q.yz; vC = mix(vec3(0.72, 0.30, 0.05), vec3(0.62, 0.42, 0.06), seme.x) * (uBasso * 0.9 + uVerso * 0.25 * (1.0 - uNotte)) * (0.75 + 0.35 * sin(a)); }
      else { float lam = max(0.0, sin(t * (0.9 + seme.x) + f)); k = mix(0.009, 0.026 * step(0.1, lam), uNotte) * smoothstep(0.7, 1.6, di) * step(0.2, da.x); vC = mix(uVerso * 0.9 + 0.15, vec3(1.5, 2.3, 0.35) * lam * 2.2, uNotte); }
      gl_Position = projectionMatrix * viewMatrix * vec4(p + q * k, 1.0); }`, fragmentShader: 'varying vec3 vC; void main() { gl_FragColor = vec4(vC, 1.0); }' })); m.frustumCulled = false; return m;
}

export interface Uno { x: number; y: number; z: number; m: T.Matrix4; su: boolean }
export interface Livello { geo: T.BufferGeometry; mat: T.Material; fino: number; ombra: boolean; max: number }
/** Tante copie della stessa cosa: disegna solo quelle davanti a chi guarda, con meno facce man mano che si allontanano. */
export class Folla {
  private mesh: T.InstancedMesh[];
  constructor(sc: T.Scene, public tutti: Uno[], private liv: Livello[], ombraMat?: T.Material) { this.mesh = liv.map((l) => { const m = new T.InstancedMesh(l.geo, l.mat, Math.max(1, Math.min(l.max, tutti.length))); m.count = 0; m.frustumCulled = false; m.castShadow = l.ombra; m.receiveShadow = true; if (ombraMat) m.customDepthMaterial = ombraMat; m.instanceMatrix.setUsage(T.DynamicDrawUsage); sc.add(m); return m; }); }
  riempi(cx: number, cz: number, fx: number, fz: number, cos: number, ombra: number) {
    const n = this.liv.map(() => 0), L = this.liv; for (const u of this.tutti) { if (!u.su) continue; const dx = u.x - cx, dz = u.z - cz, d2 = dx * dx + dz * dz; if (d2 > L[L.length - 1].fino ** 2) continue; const d = Math.sqrt(d2); if (d > ombra && dx * fx + dz * fz < cos * d - 7) continue; let i = 0; while (i < L.length && (d > L[i].fino || n[i] >= this.mesh[i].instanceMatrix.count)) i++; if (i < L.length) u.m.toArray(this.mesh[i].instanceMatrix.array, n[i]++ * 16); }
    this.mesh.forEach((m, i) => { m.count = n[i]; m.visible = n[i] > 0; const a = m.instanceMatrix; a.clearUpdateRanges(); if (n[i]) { a.addUpdateRange(0, n[i] * 16); a.needsUpdate = true; } });
  }
}
