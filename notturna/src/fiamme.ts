/** Il NOS: fiamme vere, calcolate dentro un volume dietro a ogni scarico, e le scie rosse dei fanali. */
import * as T from 'three'; import { COMUNE, RILIEVO, U } from './materia'; import type { Auto } from './fisica';
/** Dove stanno gli scarichi (x, y, z, raggio) e i fanali (x, y, z) di ogni auto. */
const SCARICHI: Record<string, { bocche: number[][]; fanali: number[] }> = {
  goblin: { bocche: [[0.27, 0.25, -2.02, 0.075], [-0.27, 0.25, -2.02, 0.075]], fanali: [0.25, 0.63, -2.1] },
  azura: { bocche: [[0.44, 0.3, -2.26, 0.1]], fanali: [0.62, 0.86, -2.2] },
  saba: { bocche: [[0.235, 0.44, -2.12, 0.085], [-0.235, 0.44, -2.12, 0.085]], fanali: [0.67, 0.8, -2.1] },
  tokii: { bocche: [[0.085, 0.63, -2.02, 0.075], [-0.085, 0.63, -2.02, 0.075]], fanali: [0.72, 0.6, -2.3] },
};
const SOMMA = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor } as const, LUNGA = 4.2, N = 26;
export class Fiamme {
  m: T.Mesh; nastri: T.Mesh; private u; private forza = 0; private era = 0; private caldo = 0; private s; private p = new Float32Array(N * 4 * 3); private d = new Float32Array(N * 4 * 3); private k = new Float32Array(N * 4); private storia: number[][] = []; private resto = 0;
  constructor(id: string) {
    this.s = SCARICHI[id]; const g = new T.BufferGeometry(), P: number[] = [], O: number[] = [], I: number[] = []; for (const b of this.s.bocche) { const c = new T.BoxGeometry(1.1, 1.1, LUNGA), q = c.getAttribute('position'), n = P.length / 3; for (let i = 0; i < q.count; i++) { P.push(q.getX(i), q.getY(i), q.getZ(i) - LUNGA / 2); O.push(...b); } for (const i of c.index!.array) I.push(i + n); }
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('bocca', new T.Float32BufferAttribute(O, 4)); g.setIndex(I); this.u = { ...U, uForza: { value: 0 }, uColpo: { value: 0 }, uCaldo: { value: 0 }, uPiega: { value: 0 }, uSeme: { value: Math.random() * 50 }, uOcchio: { value: new T.Vector3() } };
    this.m = new T.Mesh(g, new T.ShaderMaterial({ ...SOMMA, glslVersion: T.GLSL3, uniforms: this.u, vertexShader: RILIEVO + `in vec4 bocca; uniform vec3 uOcchio; out vec3 vL; flat out vec3 vO; flat out float vR; void main(){ vL = position; vO = uOcchio - bocca.xyz; vR = bocca.w; gl_Position = projectionMatrix * viewMatrix * vec4(alza((modelMatrix * vec4(position + bocca.xyz, 1.)).xyz), 1.); }`,
      fragmentShader: COMUNE + /* glsl */ `in vec3 vL; flat in vec3 vO; flat in float vR; uniform float uForza, uColpo, uCaldo, uPiega, uSeme; out vec4 fuori;
float soffio(vec3 p){ float z = floor(p.z), f = fract(p.z); f = f * f * (3. - 2. * f); return mix(grana(p.xy + z * 17.3), grana(p.xy + (z + 1.) * 17.3), f); }
void main(){
  vec3 d = normalize(vL - vO), i = 1. / (d + vec3(1e-5)), a = (vec3(-.55, -.55, -${LUNGA.toFixed(1)}) - vO) * i, b = (vec3(.55, .55, 0.) - vO) * i, lo = min(a, b), hi = max(a, b); float e = max(max(max(lo.x, lo.y), lo.z), 0.), u = min(min(hi.x, hi.y), hi.z); if (u <= e) discard;
  float batte = .88 + .12 * sin(uT * 71. + uSeme) + .1 * sin(uT * 43.), L = max(.12, (uForza * 3.1 + uColpo * .9) * batte), T0 = uT * 1.; int n = uFine > .5 ? 26 : 14; float passo = (u - e) / float(n), s = e + passo * caso(gl_FragCoord.xy + fract(uT) * 37.); vec3 c = vec3(0);
  for (int k = 0; k < n; k++, s += passo) {
    vec3 q = vO + d * s; float t = -q.z / L; if (t > 1.25 || t < 0.) continue; q.x += uPiega * t * t * L * .45; q.y -= t * t * .09;
    float r = length(q.xy), gonfia = vR * (1. + uColpo * .7) * (.8 + 2.5 * sqrt(t) * (1. - t * .5));
    vec3 w = vec3(q.xy * 9., q.z * 3.2 + T0 * 34. + uSeme); float tu = soffio(w) * .62 + soffio(w * 2.3 + 7.) * .38 - .5, strappo = smoothstep(.04, .7, t);
    float x = r / gonfia + tu * 2.1 * strappo + t * t * .75, corpo = smoothstep(1., .25, x), orlo = corpo * (1. - corpo) * 4.;
    float y = r / (vR * (.85 - t * .5)), cuore = exp(-y * y * 2.6) * smoothstep(.45, .0, t), nodi = .35 + 1.5 * pow(.5 + .5 * cos(q.z * 27. / (1. + t)), 5.);
    vec3 blu = mix(vec3(.06, .6, 3.9), vec3(.26, .2, 2.9), smoothstep(.3, 1., t)), bianco = vec3(1.7, 4.4, 7.5); blu = mix(blu, vec3(3.6, 1.1, .16), uCaldo); bianco = mix(bianco, vec3(7., 4.2, 1.6), uCaldo);
    c += (blu * (corpo * .5 + orlo * .5) * (1.15 - t * .6) + bianco * cuore * nodi * 1.7) * passo * 6.;
  }
  fuori = vec4(c * min(1., uForza * 1.6 + uColpo * 1.4), 0.); }` })); this.m.renderOrder = 5; this.m.visible = false; this.m.frustumCulled = false;
    this.m.onBeforeRender = () => { this.u.uOcchio.value.copy(U.uVista.value); this.m.worldToLocal(this.u.uOcchio.value); (this.m.material as T.ShaderMaterial).uniformsNeedUpdate = true; };
    const h = new T.BufferGeometry(), la: number[] = [], ix: number[] = []; for (let l = 0; l < 2; l++) for (let j = 0; j < N; j++) { la.push(-1, 1); const o = (l * N + j) * 2; if (j < N - 1) ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    h.setAttribute('position', new T.BufferAttribute(this.p, 3)); h.setAttribute('dir', new T.BufferAttribute(this.d, 3)); h.setAttribute('forza', new T.BufferAttribute(this.k, 1)); h.setAttribute('lato', new T.Float32BufferAttribute(la, 1)); h.setIndex(ix);
    this.nastri = new T.Mesh(h, new T.ShaderMaterial({ ...SOMMA, side: T.DoubleSide, glslVersion: T.GLSL3, uniforms: { ...U }, vertexShader: RILIEVO + `in vec3 dir; in float forza, lato; out float vF, vX; void main(){ vec3 v = uVista - position, s = normalize(cross(dir, v) + 1e-5); vX = lato; vF = forza * smoothstep(1.5, 5., length(v)); gl_Position = projectionMatrix * viewMatrix * vec4(alza(position + s * lato * (.05 + .05 * (1. - forza))), 1.); }`,
      fragmentShader: `in float vF, vX; out vec4 fuori; void main(){ float x = 1. - abs(vX); fuori = vec4((vec3(1.5, .05, .03) * x * x + vec3(1.6, .5, .4) * pow(x, 9.)) * vF * vF * .75, 0.); }` })); this.nastri.frustumCulled = false; this.nastri.renderOrder = 5; this.nastri.visible = false;
  }
  /** Una vampata: accensione, cambiata, ritorno di fiamma. */
  colpo(k: number, caldo = 0) { if (k > this.u.uColpo.value) { this.u.uColpo.value = k; this.caldo = caldo; } }
  passo(a: Auto, dt: number) {
    if (a.spinge > this.era && this.era < 0.05 && a.spinge > 0) this.colpo(1); if (a.spinge < this.era && this.era > 0.98) this.colpo(0.55, 0.75); this.era = a.spinge;
    const u = this.u, parte = a.premio > 0.05 ? Math.min(0.5, a.premio) : 0; this.forza += (Math.max(a.spinge, parte) - this.forza) * Math.min(1, dt * 14); u.uForza.value = this.forza; u.uColpo.value *= Math.exp(-dt * 6.5); this.caldo = a.spinge > 0.1 ? Math.max(0, this.caldo - dt * 6) : Math.max(this.caldo * Math.exp(-dt * 2), parte ? 0.8 : 0); u.uCaldo.value = this.caldo; u.uPiega.value += (Math.max(-0.7, Math.min(0.7, a.slitta + a.giraV * 0.12)) - u.uPiega.value) * Math.min(1, dt * 9); this.m.visible = this.forza > 0.02 || u.uColpo.value > 0.04;
    // scie dei fanali: una storia di posizioni ogni 1/60 s
    const [x, y, z] = this.s.fanali, S = Math.sin(a.g), C = Math.cos(a.g), punto = (l: number) => [a.x + C * x * l + S * z, y, a.z - S * x * l + C * z], ora = [...punto(1), ...punto(-1), a.spinge]; const H = this.storia; if (H.length && Math.hypot(H[0][0] - ora[0], H[0][2] - ora[2]) > 6) H.length = 0; this.resto += dt; if (!H.length || this.resto > 1 / 60) { this.resto = 0; H.unshift(ora); if (H.length > N) H.pop(); } else H[0] = ora;
    let vivo = false; for (let j = 0; j < N; j++) { const q = H[Math.min(j, H.length - 1)], w = H[Math.min(j + 1, H.length - 1)], v = H[Math.max(0, Math.min(j, H.length - 1) - 1)], f = j < H.length ? q[6] * (1 - j / (N - 1)) : 0; if (f > 0.02) vivo = true; for (let l = 0; l < 2; l++) for (let e = 0; e < 2; e++) { const o = (l * N + j) * 2 + e; for (let c = 0; c < 3; c++) { this.p[o * 3 + c] = q[l * 3 + c]; this.d[o * 3 + c] = v[l * 3 + c] - w[l * 3 + c]; } this.k[o] = f; } }
    this.nastri.visible = vivo; if (vivo) for (const n of ['position', 'dir', 'forza']) (this.nastri.geometry.getAttribute(n) as T.BufferAttribute).needsUpdate = true;
  }
  /** Quanta luce fa adesso, per la strada attorno. */
  get luce() { return this.u.uCaldo.value > 0.5 ? 0 : (this.forza + this.u.uColpo.value * 1.5) * (0.85 + Math.random() * 0.3); }
  via() { for (const m of [this.m, this.nastri]) { m.removeFromParent(); m.geometry.dispose(); (m.material as T.Material).dispose(); } }
}
