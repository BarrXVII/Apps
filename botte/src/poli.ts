/** Low poly: niente immagini, solo facce. Qui si costruiscono assi, pietre, tegole e intonaci, e si dà a ogni faccia il suo tono. */
import * as T from 'three';
import { caso } from './tex';

const fra = (a: number, b: number) => a + (b - a) * caso();
/** Tempo che passa per foglie e acqua. */
export const vento = { value: 0 };
type V = [number, number, number];
/** `tinta` è uno scarto dal colore del materiale: 0 = uguale. Chi non ce l'ha resta del colore base. */
const FRAG = 'varying vec3 vTinta;\n', VERT = 'attribute vec3 tinta; varying vec3 vTinta;\n';
/** Grana dei materiali: calcolata nello shader dalla posizione, così non si ripete mai e non pesa in memoria. */
export type Grana = 'intonaco' | 'legno' | 'pietra' | 'terra' | 'stoffa';
export const FUN = `float gH(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float gN(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(gH(i),gH(i+vec3(1,0,0)),f.x),mix(gH(i+vec3(0,1,0)),gH(i+vec3(1,1,0)),f.x),f.y),mix(mix(gH(i+vec3(0,0,1)),gH(i+vec3(1,0,1)),f.x),mix(gH(i+vec3(0,1,1)),gH(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;
export const DISEGNO: Record<Grana, string> = {
  intonaco: 'gr=(gN(vG*1.1)-.5)*.17+(gN(vG*9.)-.5)*.1*vic+(gN(vG*46.)-.5)*.13*vic2; gr-=smoothstep(.62,.8,gN(vG*vec3(2.6,.55,2.6)))*.1; gr-=(1.-smoothstep(.0,1.3,vG.y))*.13*gN(vG*3.);',
  legno: 'vec3 q=gO.x>gO.z&&gO.x>gO.y?vG.zyx:gO.y>gO.z?vG.xzy:vG; float ve=gN(vec3(q.x*2.2,q.y*2.2,q.z*2.2)); gr=(gN(vec3(q.x*52.,q.y*3.4,q.z*52.)+ve*2.)-.5)*.3*vic+(ve-.5)*.12; gr-=smoothstep(.72,.8,gN(vec3(q.x*21.,q.y*1.3,q.z*21.)))*.2*vic;',
  pietra: 'gr=(gN(vG*2.3)-.5)*.2+(gN(vG*13.)-.5)*.2*vic+(gN(vG*58.)-.5)*.24*vic2; gr-=smoothstep(.7,.78,gN(vG*7.))*.17*vic;',
  terra: 'gr=(gN(vG*.45)-.5)*.3+(gN(vG*3.1)-.5)*.2+(gN(vG*34.)-.5)*.24*vic;',
  stoffa: 'gr=(sin(vG.x*420.)*sin((vG.y+vG.z)*420.))*.05*vic2+(gN(vG*7.)-.5)*.14;',
};
/** Materiale sfaccettato: toni per faccia e un filo di luce sui bordi. */
export function facce<M extends T.Material>(m: M, o: { bordo?: number; mosso?: 'foglie' | 'acqua'; grana?: Grana } = {}): M {
  const bordo = (o.bordo ?? 0.04).toFixed(3), mosso = o.mosso ?? '', gr = o.grana;
  m.onBeforeCompile = (x) => {
    x.uniforms.vento = vento; let muovi = '';
    if (mosso === 'foglie') muovi = '\n { float a = max(0., transformed.y - .5) * .02; transformed.x += sin(vento * 1.5 + position.x * .6 + position.y * .9) * a; transformed.z += cos(vento * 1.2 + position.z * .7) * a; }';
    if (mosso === 'acqua') muovi = '\n transformed.y += sin(vento * 2.6 + position.x * 3.1) * .022 + sin(vento * 2.1 + position.z * 3.7 + position.x) * .022;';
    x.vertexShader = VERT + 'uniform float vento;\n' + x.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vTinta = tinta;' + (gr ? '\n vG = (modelMatrix * vec4(transformed, 1.)).xyz; gO = abs(mat3(modelMatrix) * normal);' : '') + muovi); if (gr) x.vertexShader = 'varying vec3 vG; varying vec3 gO;\n' + x.vertexShader;
    x.fragmentShader = FRAG + x.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb *= max(vec3(0.), 1. + vTinta);' + (gr ? ` { float gd = length(vViewPosition), vic = 1. - smoothstep(9., 24., gd), vic2 = 1. - smoothstep(3., 9., gd), gr = 0.; ${DISEGNO[gr]} diffuseColor.rgb *= 1. + gr * 1.15; }` : ''))
      .replace('#include <opaque_fragment>', ` { vec3 nb = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); float fb = 1. - abs(dot(nb, normalize(vViewPosition))); fb *= fb * fb; outgoingLight = outgoingLight * (1. + fb * .9) + diffuseColor.rgb * fb * ${bordo}; }\n#include <opaque_fragment>`);
  };
  const base = m.onBeforeCompile; if (gr) m.onBeforeCompile = (x, r) => { base.call(m, x, r); x.fragmentShader = 'varying vec3 vG; varying vec3 gO;\n' + FUN + x.fragmentShader; };
  m.customProgramCacheKey = () => 'facce' + bordo + mosso + (gr ?? ''); return m;
}

/** Raccoglie triangoli col loro tono. */
export class Facce {
  p: number[] = []; t: number[] = [];
  tri(a: V, b: V, c: V, k: V) { this.p.push(...a, ...b, ...c); this.t.push(...k, ...k, ...k); }
  quad(a: V, b: V, c: V, d: V, k: V, k2: V = k) { this.tri(a, b, c, k); this.tri(a, c, d, k2); }
  geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('tinta', new T.Float32BufferAttribute(this.t, 3)); g.computeVertexNormals(); return g; }
}
export const tono = (k: number, caldo = 0): V => [k + caldo * 0.5, k, k - caldo * 0.5];
const sfaso = (v: number, caldo = 0.05): V => tono(fra(-v, v), fra(-caldo, caldo));
/** Colore pieno su un materiale bianco. */
export const dipinto = (hex: number, v = 0.06): V => { const c = new T.Color(hex), k = 1 + fra(-v, v); return [c.r * k - 1, c.g * k - 1, c.b * k - 1]; };

/** Dà un tono a ogni faccia di una forma qualsiasi e la rende compatibile con le altre. */
export function sfaccetta(g: T.BufferGeometry, v = 0.08, su = 0): T.BufferGeometry {
  const n = g.index ? g.toNonIndexed() : g.clone(), p = n.attributes.position; if (n.attributes.tinta) return n; const t = new Float32Array(p.count * 3), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3();
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); const ny = b.cross(c).normalize().y, k = sfaso(v); for (let j = 0; j < 3; j++) t.set([k[0] + ny * su, k[1] + ny * su, k[2] + ny * su * 0.6], (i + j) * 3); }
  const r = new T.BufferGeometry(); r.setAttribute('position', p); r.setAttribute('tinta', new T.BufferAttribute(t, 3)); r.computeVertexNormals(); return r;
}
/** Sasso, chioma, cespuglio: una palla con i vertici spostati. */
export function sasso(r: number, k = 0.22, det = 1, su = 0.2, v = 0.09) {
  const g = new T.IcosahedronGeometry(r, det), p = g.attributes.position, m = new Map<string, number>();
  for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join(); if (!m.has(q)) m.set(q, 1 + fra(-k, k * 0.6)); const s = m.get(q)!; p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); }
  return sfaccetta(g, v, su);
}

/** Scatola con gli spigoli smussati: la luce prende il bordo e ogni mobile si legge da lontano. */
export function smussata(s: number[], b = Math.min(0.022, Math.min(...s) * 0.22), v = 0.07) {
  const f = new Facce(), h = s.map((x) => x / 2), k0 = fra(-v, v) * 0.6;
  const P = (x: number, y: number, z: number, asse: number): V => { const q = [x * h[0], y * h[1], z * h[2]] as V, d = [x, y, z]; for (let i = 0; i < 3; i++) if (i !== asse) q[i] -= d[i] * b; return q; };
  const luce: V = tono(k0 + 0.2, 0.04);
  for (let a = 0; a < 3; a++) for (const d of [-1, 1]) {
    const u = (a + 1) % 3, w = (a + 2) % 3, q = (x: number, y: number) => { const e = [0, 0, 0]; e[a] = d; e[u] = x; e[w] = y; return P(e[0], e[1], e[2], a); };
    const g = tono(k0 + fra(-v, v) * 0.6 + (a === 1 ? d * 0.05 : 0)), l = [q(-1, -1), q(1, -1), q(1, 1), q(-1, 1)]; if (d < 0) l.reverse(); f.quad(l[0], l[1], l[2], l[3], g, tono(g[1] + fra(-0.025, 0.025)));
    for (const e of [-1, 1]) { // spigoli lungo l'asse w
      const p = (as: number, y: number) => { const o = [0, 0, 0]; o[a] = d; o[u] = e; o[w] = y; return P(o[0], o[1], o[2], as); }; const m = [p(a, -1), p(u, -1), p(u, 1), p(a, 1)]; if (d * e < 0) m.reverse(); f.quad(m[0], m[1], m[2], m[3], luce); }
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const t = [P(x, y, z, 0), P(x, y, z, 1), P(x, y, z, 2)]; if (x * y * z < 0) t.reverse(); f.tri(t[0], t[1], t[2], luce); }
  return f.geo();
}
/** Cilindro con pochi lati e un anello smussato sopra e sotto. */
export function tondo(s: number[]) {
  const a = s[0] / 2, b = s[2] / 2, h = s[1], n = Math.max(a, b) > 0.16 ? 10 : 7, c = Math.min(0.018, h * 0.25, Math.min(a, b) * 0.3);
  return sfaccetta(new T.LatheGeometry([[0, -h / 2], [b - c, -h / 2], [b, -h / 2 + c], [a, h / 2 - c], [a - c, h / 2], [0, h / 2]].map(([x, y]) => new T.Vector2(Math.max(0, x), y)), n), 0.07);
}

export type Stile = 'assi' | 'doghe' | 'listoni' | 'facce' | 'righe' | 'pieghe' | 'blocchi' | 'mattoni' | 'piastrelle' | 'scacchi' | 'moquette' | 'prato' | 'damasco';
/** Una faccia piana di `w` per `h`: `pos(u, v, fuori)` la porta nello spazio. */
export function piano(f: Facce, w: number, h: number, st: Stile, pos: (u: number, v: number, n: number) => V) {
  const lastra = (u0: number, v0: number, u1: number, v1: number, n: number, sm: number, k: V, gap = 0.006, giu = -0.012) => { // un pezzo in rilievo: sopra piano, bordi inclinati
    u0 += gap; v0 += gap; u1 -= gap; v1 -= gap; if (u1 - u0 < sm * 2.2 || v1 - v0 < sm * 2.2) return; const a = pos(u0 + sm, v0 + sm, n), b = pos(u1 - sm, v0 + sm, n), c = pos(u1 - sm, v1 - sm, n), d = pos(u0 + sm, v1 - sm, n), A = pos(u0, v0, giu), B = pos(u1, v0, giu), C = pos(u1, v1, giu), D = pos(u0, v1, giu);
    f.quad(a, b, c, d, k, tono(k[1] + fra(-0.02, 0.02), k[0] - k[1])); const e = tono(k[1] - 0.1, k[0] - k[1]); f.quad(A, B, b, a, e); f.quad(B, C, c, b, e); f.quad(C, D, d, c, e); f.quad(D, A, a, d, e); };
  const fondo = (k = -0.72, n = -0.012) => f.quad(pos(0, 0, n), pos(w, 0, n), pos(w, h, n), pos(0, h, n), tono(k));
  const fila = (lung: number, passo: number, da: (x: number, y: number, l: number, i: number) => void, largo: number, a = 0.6, b = 1.5) => { const n = Math.max(1, Math.round(largo / passo)), p = largo / n; for (let i = 0; i < n; i++) { let y = a < 0 ? 0 : -fra(0, b * 0.8); while (y < lung - 0.02) { const l = a < 0 ? lung : fra(a, b), y0 = Math.max(0, y), y1 = Math.min(lung, y + l); if (y1 - y0 > 0.05) da(i * p, y0, y1 - y0, i); y += l; } } return p; };
  const griglia = (passo: number, storto: number, k: (i: number, j: number) => V, rilievo = 0) => { const nx = Math.max(1, Math.round(w / passo)), ny = Math.max(1, Math.round(h / passo)), g: V[][] = []; for (let j = 0; j <= ny; j++) { g.push([]); for (let i = 0; i <= nx; i++) { const bx = i && i < nx, by = j && j < ny; g[j].push(pos(((i + (bx ? fra(-storto, storto) : 0)) / nx) * w, ((j + (by ? fra(-storto, storto) : 0)) / ny) * h, bx && by ? fra(-rilievo, 0) : 0)); } } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const [a, b, c, d] = [g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]]; if (caso() < 0.5) f.quad(a, b, c, d, k(i, j), k(i, j)); else { f.tri(b, c, d, k(i, j)); f.tri(b, d, a, k(i, j)); } } };
  if (st === 'assi') { fondo(); const p = w / Math.max(1, Math.round(w / 0.21)); fila(h, 0.21, (x, y, l) => lastra(x, y, x + p, y + l, 0, 0.007, caso() < 0.13 ? tono(-0.34, 0.03) : sfaso(0.17, 0.09), 0.003), w, 0.7, 1.9); }
  else if (st === 'doghe') { fondo(); const p = w / Math.max(1, Math.round(w / 0.17)); fila(h, 0.17, (x, y, l) => lastra(x, y, x + p, y + l, 0.004, 0.014, sfaso(0.13, 0.06), 0.003), w, -1); }
  else if (st === 'listoni') { fondo(); const p = h / Math.max(1, Math.round(h / 0.34)); fila(w, 0.34, (y, x, l) => lastra(x, y, x + l, y + p, 0, 0.012, sfaso(0.14, 0.06), 0.004), h, 1.4, 3.6); }
  else if (st === 'facce') griglia(0.62, 0.3, () => sfaso(0.065, 0.04), 0.02);
  else if (st === 'righe') { const n = Math.max(1, Math.round(w / 0.24)), p = w / n; for (let i = 0; i < n; i++) { const scura = i % 2, m = Math.max(1, Math.round(h / 0.7)); for (let j = 0; j < m; j++) { const y0 = (j / m) * h, y1 = ((j + 1) / m) * h, k = () => (scura ? tono(-0.17 + fra(-0.04, 0.04), 0.06) : sfaso(0.04, 0.03)); f.quad(pos(i * p, y0, 0), pos((i + 1) * p, y0, 0), pos((i + 1) * p, y1, 0), pos(i * p, y1, 0), k(), k()); if (!scura) { const cx = (i + 0.5) * p, cy = (y0 + y1) / 2 + (i % 4 ? 0.17 : -0.17), r = 0.036; if (cy > r * 2 && cy < h - r * 2) f.quad(pos(cx - r, cy, 0.004), pos(cx, cy - r * 1.7, 0.004), pos(cx + r, cy, 0.004), pos(cx, cy + r * 1.7, 0.004), tono(-0.42, 0.2)); } } } }
  else if (st === 'damasco') { griglia(0.6, 0.28, () => sfaso(0.08, 0.03)); for (let j = 0, y = 0.3; y < h - 0.2; y += 0.42, j++) for (let x = j % 2 ? 0.25 : 0.55; x < w - 0.15; x += 0.6) { const k = tono(0.55, 0.5), r = 0.07; f.quad(pos(x - r, y, 0.005), pos(x, y - r * 1.8, 0.005), pos(x + r, y, 0.005), pos(x, y + r * 1.8, 0.005), k, tono(0.35, 0.4)); } }
  else if (st === 'pieghe') { const n = Math.max(2, Math.round(w / 0.13)), p = w / n; for (let i = 0; i < n; i++) { const a = i % 2 ? 0 : -0.05, b = i % 2 ? -0.05 : 0; f.quad(pos(i * p, 0, a), pos((i + 1) * p, 0, b), pos((i + 1) * p, h, b), pos(i * p, h, a), tono((i % 2 ? 0.14 : -0.22) + fra(-0.05, 0.05))); } }
  else if (st === 'blocchi' || st === 'mattoni') { const gr = st === 'blocchi', rh = gr ? 0.27 : 0.15, rw = gr ? 0.5 : 0.34; fondo(-0.62, -0.02); const n = Math.max(1, Math.round(h / rh)), ph = h / n; for (let j = 0; j < n; j++) { let x = -fra(0, rw * 0.8); while (x < w - 0.02) { const l = rw * (gr ? fra(0.65, 1.35) : 1), a = Math.max(0, x), b = Math.min(w, x + l); if (b - a > 0.05) lastra(a, j * ph, b, (j + 1) * ph, gr ? fra(-0.004, 0.028) : fra(0, 0.012), gr ? 0.022 : 0.01, sfaso(gr ? 0.17 : 0.22, 0.09), 0.005, -0.02); x += l; } } }
  else if (st === 'piastrelle' || st === 'scacchi') { fondo(-0.6); const q = st === 'scacchi' ? 0.36 : 0.42, nx = Math.max(1, Math.round(w / q)), ny = Math.max(1, Math.round(h / q)); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) lastra((i / nx) * w, (j / ny) * h, ((i + 1) / nx) * w, ((j + 1) / ny) * h, 0, 0.007, st === 'scacchi' ? dipinto((i + j) % 2 ? 0xd8ccb0 : 0x4e7470, 0.07) : sfaso(0.15, 0.07), 0.003); }
  else if (st === 'moquette') { const q = 0.55, nx = Math.max(1, Math.round(w / q)), ny = Math.max(1, Math.round(h / q)), a = w / nx, b = h / ny; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = (i + 0.5) * a, y = (j + 0.5) * b, r = [pos(i * a, j * b, 0), pos((i + 1) * a, j * b, 0), pos((i + 1) * a, (j + 1) * b, 0), pos(i * a, (j + 1) * b, 0)]; f.quad(r[0], r[1], r[2], r[3], dipinto(0x5a1c30), dipinto(0x5a1c30)); const d = (s: number, n: number, c: number) => f.quad(pos(x - a * s, y, n), pos(x, y - b * s, n), pos(x + a * s, y, n), pos(x, y + b * s, n), dipinto(c), dipinto(c)); d(0.4, 0.002, 0xb8823a); d(0.27, 0.004, 0x2c4468); d(0.1, 0.006, 0xe0b860); } }
  else griglia(1.7, 0.32, () => sfaso(0.13, 0.12), 0.05);
}
/** Scatola rivestita: ogni lato grande prende il suo stile, quelli piccoli restano lisci. `vede` scarta i lati nascosti. */
export function rivestita(s: number[], st: Stile, k = 1, vede: (n: V) => boolean = () => true) {
  const f = new Facce(), [x, y, z] = s, a = x / 2, b = y / 2, c = z / 2, min = 0.3;
  const lato = (w: number, h: number, nor: V, pos: (u: number, v: number, n: number) => V) => { if (!vede(nor)) return; if (w < min || h < min) { const k = sfaso(0.05); f.quad(pos(0, 0, 0), pos(w, 0, 0), pos(w, h, 0), pos(0, h, 0), k); } else piano(f, w / k, h / k, st, (u, v, n) => pos(u * k, v * k, n)); };
  lato(x, z, [0, 1, 0], (u, v, n) => [u - a, b + n, c - v]); lato(x, z, [0, -1, 0], (u, v, n) => [u - a, -b - n, v - c]);
  lato(x, y, [0, 0, 1], (u, v, n) => [u - a, v - b, c + n]); lato(x, y, [0, 0, -1], (u, v, n) => [a - u, v - b, -c - n]);
  lato(z, y, [1, 0, 0], (u, v, n) => [a + n, v - b, c - u]); lato(z, y, [-1, 0, 0], (u, v, n) => [-a - n, v - b, u - c]);
  return f.geo();
}
/** Tetto a quattro falde fatto di file di tegole sovrapposte. */
export function tetto(w: number, d: number, h: number, passo = 0.42) {
  const f = new Facce(), n = Math.max(5, Math.round(Math.hypot(Math.min(w, d) / 2, h) / passo)), A: [number, number][] = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]];
  for (let l = 0; l < 4; l++) { const p = A[l], q = A[(l + 1) % 4], lung = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (p[0] + q[0]) / lung, nz = (p[1] + q[1]) / lung;
    f.tri([p[0], -0.05, p[1]], [q[0], -0.05, q[1]], [0, h - 0.05, 0], tono(-0.4));
    for (let j = 0; j < n; j++) { const t0 = j / n, t1 = Math.min(1, (j + 1.12) / n), m = Math.max(1, Math.round((lung * (1 - t0)) / (passo * 1.48))); for (let i = 0; i < m; i++) { const pt = (u: number, t: number, su: number): V => [(p[0] + (q[0] - p[0]) * u) * (1 - t) + nx * su * 0.5, h * t + su, (p[1] + (q[1] - p[1]) * u) * (1 - t) + nz * su * 0.5]; const u0 = i / m, u1 = (i + 1) / m, um = (u0 + u1) / 2, k = sfaso(0.17, 0.08), a = 0.1; const fr = tono(k[1] - 0.3, k[0] - k[1]); f.tri(pt(u0, t0, 0.05), pt(u1, t0, 0.05), pt(um, t0, a + 0.05), fr); f.quad(pt(u0, t0, -0.17), pt(u1, t0, -0.17), pt(u1, t0, 0.05), pt(u0, t0, 0.05), fr); f.quad(pt(u0, t0, 0.05), pt(um, t0, a + 0.05), pt(um, t1, 0.05), pt(u0, t1, 0), k); f.quad(pt(um, t0, a + 0.05), pt(u1, t0, 0.05), pt(u1, t1, 0), pt(um, t1, 0.05), tono(k[1] - 0.06, k[0] - k[1])); } } }
  return f.geo();
}
/** Selciato irregolare dentro una o più zone rettangolari `[x, z, larghezza, profondità]`. */
export function selciato(zone: V2[], passo = 0.95) {
  const f = new Facce(), den = (x: number, z: number) => zone.some(([a, b, w, d]) => Math.abs(x - a) < w / 2 && Math.abs(z - b) < d / 2), R = 44, n = Math.ceil((R * 2) / passo), nodo = new Map<string, [number, number]>();
  const N = (i: number, j: number) => { const k = i + ',' + j; if (!nodo.has(k)) nodo.set(k, [(i - n / 2 + (j % 2 ? 0.5 : 0) + fra(-0.2, 0.2)) * passo, (j - n / 2 + fra(-0.2, 0.2)) * passo]); return nodo.get(k)!; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const q = [N(i, j), N(i + 1, j), N(i + 1, j + 1), N(i, j + 1)], cx = q.reduce((s, v) => s + v[0], 0) / 4, cz = q.reduce((s, v) => s + v[1], 0) / 4; if (!den(cx, cz)) continue; const y = fra(0.0, 0.018), k = sfaso(0.14, 0.09), P = (v: [number, number], s: number, yy: number): V => [cx + (v[0] - cx) * s, yy, cz + (v[1] - cz) * s], a = q.map((v) => P(v, 0.86, y)), b = q.map((v) => P(v, 0.97, -0.03)); f.quad(a[3], a[2], a[1], a[0], k, tono(k[1] + fra(-0.04, 0.04), k[0] - k[1])); for (let e = 0; e < 4; e++) { const g = (e + 1) % 4; f.quad(b[g], b[e], a[e], a[g], tono(k[1] - 0.22)); } }
  return f.geo();
}
type V2 = [number, number, number, number];
/** Tappeto a disegni geometrici, tutto di facce. */
export function tappeto(w: number, d: number, tondoF: boolean, col: number[]) {
  const f = new Facce(), an = (k: number, c: number, y: number) => { if (tondoF) for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.2832, b = ((i + 1) / 16) * 6.2832; f.tri([0, y, 0], [Math.sin(a) * w * k * 0.5, y, Math.cos(a) * w * k * 0.5], [Math.sin(b) * w * k * 0.5, y, Math.cos(b) * w * k * 0.5], dipinto(c)); } else { const g = (1 - k) * Math.min(w, d) * 0.5, a = w / 2 - g, b = d / 2 - g; f.quad([-a, y, b], [a, y, b], [a, y, -b], [-a, y, -b], dipinto(c, 0.03), dipinto(c, 0.03)); } };
  an(1, col[0], 0.002); an(0.9, col[1], 0.004); an(0.76, col[2], 0.006); an(0.7, col[1], 0.008);
  const rombo = (x: number, z: number, r: number, c: number, y: number) => { for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2, b = a + Math.PI / 2; f.tri([x, y, z], [x + Math.sin(a) * r, y, z + Math.cos(a) * r], [x + Math.sin(b) * r, y, z + Math.cos(b) * r], dipinto(c, 0.12)); } };
  const m = Math.min(w, d); if (tondoF) { for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832; rombo(Math.sin(a) * m * 0.25, Math.cos(a) * m * 0.25, m * 0.055, col[2], 0.01); } } else { const n = Math.round(w / 0.42); for (let i = 0; i < n; i++) for (const v of [-1, 1]) rombo(((i + 0.5) / n - 0.5) * w * 0.8, v * d * 0.3, 0.075, col[3], 0.01); for (const v of [-1, 1]) rombo(v * w * 0.26, 0, m * 0.13, col[2], 0.01); }
  rombo(0, 0, m * 0.2, col[2], 0.011); rombo(0, 0, m * 0.14, col[3], 0.013); rombo(0, 0, m * 0.07, col[0], 0.015);
  if (!tondoF) for (const v of [-1, 1]) for (let i = 0; i < d / 0.09; i++) { const z = -d / 2 + (i + 0.5) * 0.09; f.tri([v * w * 0.5, 0.003, z + v * 0.03], [v * (w * 0.5 + 0.09), 0.003, z], [v * w * 0.5, 0.003, z - v * 0.03], dipinto(col[2])); }
  return f.geo();
}
/** Un pezzo di mobile: smussato se si vede bene, semplice se è minuscolo. */
export function pezzo(s: number[], giro = false) { if (giro) return tondo(s); return Math.max(...s) < 0.13 || Math.min(...s) < 0.012 ? sfaccetta(new T.BoxGeometry(s[0], s[1], s[2]), 0.05, 0.05) : smussata(s); }
/** Scheggia di roba rotta: una scatola con gli angoli storti. */
export function scheggia(s: number[], k = 0.3) { const g = new T.BoxGeometry(s[0], s[1], s[2]), p = g.attributes.position, m = new Map<string, V>(); for (let i = 0; i < p.count; i++) { const q = [p.getX(i), p.getY(i), p.getZ(i)].map(Math.sign).join(); if (!m.has(q)) m.set(q, [1 - caso() * k, 1 - caso() * k, 1 - caso() * k]); const j = m.get(q)!; p.setXYZ(i, p.getX(i) * j[0], p.getY(i) * j[1], p.getZ(i) * j[2]); } return sfaccetta(g, 0.14); }
/** Abete a palchi, ognuno un po' storto. */
export function abete(h: number, r: number) {
  const l: T.BufferGeometry[] = [], n = 4; for (let i = 0; i < n; i++) { const k = 1 - i * 0.2, g = new T.ConeGeometry(r * k, h * 0.42, 7), p = g.attributes.position; for (let j = 0; j < p.count; j++) if (p.getY(j) < 0) { const a = Math.atan2(p.getX(j), p.getZ(j)), f = 1 + 0.16 * Math.sin(a * 3 + i * 2); p.setXYZ(j, p.getX(j) * f, p.getY(j) + 0.09 * h * 0.3 * Math.sin(a * 4 + i), p.getZ(j) * f); } g.rotateY(i * 0.7); g.translate(fra(-0.05, 0.05) * r, h * (0.21 + i * 0.195), fra(-0.05, 0.05) * r); l.push(sfaccetta(g, 0.1, 0.22)); }
  return unisci(l);
}
export function unisci(l: T.BufferGeometry[]) { const p: number[] = [], t: number[] = []; for (const g of l) { const q = sfaccetta(g); p.push(...(q.attributes.position.array as Float32Array)); t.push(...(q.attributes.tinta.array as Float32Array)); } const f = new Facce(); f.p = p; f.t = t; return f.geo(); }
/** Specchio d'acqua a spicchi, abbastanza fitto da incresparsi. */
export function pozza(r: number, anelli = 4, n = 14) { const f = new Facce(), P = (j: number, i: number): V => { const a = ((i + (j % 2) * 0.5) / n) * 6.2832, k = (j / anelli) * r; return [Math.sin(a) * k, 0, Math.cos(a) * k]; }; for (let j = 0; j < anelli; j++) for (let i = 0; i < n; i++) { const q = j % 2; f.tri(P(j, i), P(j + 1, i), P(j + 1, i + 1), sfaso(0.16)); if (j) f.tri(P(j, i), q ? P(j + 1, i + 1) : P(j + 1, i + 1), P(j, i + 1), sfaso(0.16)); } return f.geo(); }
