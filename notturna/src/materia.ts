/** I materiali, scritti a mano. La luce della città non sono lampade vere: è una mappa vista dall'alto (chi illumina dove), letta da strada, muri e auto. */
import * as T from 'three'; import { seme } from './meteo';
export const MAX_AUTO = 6;
/** Valori in comune: ogni materiale vede gli stessi oggetti. */
export const U = {
  uGrana: { value: (() => { const a = new Uint8Array(65536); for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) a[j * 256 + i] = Math.round(seme(i, j) * 255); const t = new T.DataTexture(a, 256, 256, T.RedFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; })() }, uT: { value: 0 }, uLuci: { value: null as T.Texture | null }, uAlone: { value: null as T.Texture | null }, uArea: { value: new T.Vector4() }, uNebbia: { value: new T.Color(0.0085, 0.0135, 0.026) }, uFitta: { value: 0.0052 }, uLampo: { value: 0 },
  uAuto: { value: Array.from({ length: MAX_AUTO }, () => new T.Vector4(0, 0, 0, 1)) }, uAutoK: { value: Array.from({ length: MAX_AUTO }, () => new T.Vector4()) }, // x: fari, y: stop, z: turbo, w: presente
  uSpecchio: { value: null as T.Texture | null }, uSpecchioM: { value: new T.Matrix4() }, uCubo: { value: null as T.CubeTexture | null }, uSchermo: { value: new T.Vector2(1, 1) }, uFine: { value: 1 }, uCopia: { value: 0 }, uPioggia: { value: 1 },
  /** Il temporale: forza, vento, dove la nebbia ristagna (x, z, 1/raggio², quanta), dove è caduto il fulmine. */ uForte: { value: 0.5 }, uVento: { value: new T.Vector2(1.6, 0.8) }, uBanchi: { value: [] as T.Vector4[] }, uFulmine: { value: new T.Vector2() },
  /** Il rilievo: occhio come se tutto fosse piano, quote, dove stanno, e il verso (-1 nello specchio). */ uVista: { value: new T.Vector3() }, uAlto: { value: null as T.Texture | null }, uAltoA: { value: new T.Vector4(0, 0, 1, 1) }, uVerso: { value: 1 }, /** In paese le strisce stanno dove sono davvero. */ uStrisce: { value: Array.from({ length: 12 }, () => -999) }, uPaese: { value: 0 },
};
/** Il rilievo nel disegno. I conti (luce, pioggia, fari) restano in un mondo piatto, dove y è l'altezza da terra e uVista è l'occhio; solo all'ultimo ogni vertice sale di quanto è alta la terra lì. Nello specchio scende: ogni cosa si riflette nel pezzo di strada che ha sotto. */
export const RILIEVO = /* glsl */ `
#ifndef RILIEVO
#define RILIEVO
uniform vec3 uVista; uniform highp sampler2D uAlto; uniform vec4 uAltoA; uniform float uVerso;
float quota(vec2 p){ return textureLod(uAlto, (p - uAltoA.xy) * uAltoA.zw, 0.).r; }
vec3 alza(vec3 p){ return p + vec3(0, quota(p.xz) * uVerso, 0); }
vec3 posa(vec3 p, float b){ return p + vec3(0, b * uVerso, 0); }
#endif
`;
export const COMUNE = /* glsl */ `
precision highp float; precision highp sampler2D; precision highp samplerCube;
${RILIEVO}uniform float uT, uFitta, uLampo, uFine, uCopia, uPioggia, uForte; uniform vec2 uVento; uniform vec4 uBanchi[3]; uniform sampler2D uLuci, uAlone; uniform vec4 uArea; uniform vec3 uNebbia; uniform vec4 uAuto[${MAX_AUTO}]; uniform vec4 uAutoK[${MAX_AUTO}]; uniform samplerCube uCubo; uniform highp sampler2D uGrana;
float caso(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 caso2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float grana(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return textureLod(uGrana, (i + f + .5) / 256., 0.).r; }
vec2 mappa(vec2 p){ return (p - uArea.xy) * uArea.zw; }
vec3 luce(vec2 p){ return texture(uLuci, mappa(p)).rgb; }
vec3 alone(vec2 p){ return texture(uAlone, mappa(p)).rgb; }
float banchi(vec2 p){ float o = 0.; for (int i = 0; i < 3; i++) { vec2 r = p - uBanchi[i].xy; o += uBanchi[i].w * exp(-dot(r, r) * uBanchi[i].z); } return o; }
/** L'aria fra l'occhio e la cosa: umida, tinta dalle luci che attraversa. */
vec3 aria(vec3 c, vec3 p){ vec3 v = p - uVista; float l = length(v), banco = grana(p.xz * .021 + vec2(uT * .06, -uT * .035)) + .5 * grana(p.xz * .06 - uT * .05), f = 1. - exp(-l * uFitta * (.72 + .56 * uForte + (uFine < .5 ? banchi(p.xz) * .9 : 0.)) * (.45 + .75 * banco * (.6 + 1.1 * exp(-max(0., p.y) * .22)))); vec3 a = alone(p.xz) * .6 + alone(uVista.xz + v.xz * .5) * .5; a = mix(vec3(dot(a, vec3(.3, .5, .2))) * vec3(.8, .95, 1.2), a, .6); return mix(c, uNebbia + a * .17 * exp(-max(0., p.y - 6.) * .035) + uLampo * vec3(.05, .06, .1), f); }
/** Quanto la luce che va da a a b viene fermata da un'auto (un rettangolo visto dall'alto), col bordo morbido. */
float coperto(vec2 a, vec2 b, int salta){ float o = 1.; for (int j = 0; j < ${MAX_AUTO}; j++) { if (j == salta || uAutoK[j].w < .5) continue; vec4 k = uAuto[j]; vec2 m = b - a; float t = clamp(dot(k.xy - a, m) / dot(m, m), 0., 1.); vec2 r = a + m * t - k.xy; if (dot(r, r) > 9.) continue; vec2 la = vec2(k.w, -k.z), A = vec2(dot(a - k.xy, la), dot(a - k.xy, k.zw)), B = vec2(dot(b - k.xy, la), dot(b - k.xy, k.zw)), D = B - A; D += vec2(1e-4); float s = .12 + .2 * t; vec2 t1 = (-vec2(.86, 2.1) - A) / D, t2 = (vec2(.86, 2.1) - A) / D, lo = min(t1, t2), hi = max(t1, t2); float e = max(max(lo.x, lo.y), 0.), u = min(min(hi.x, hi.y), 1.); o *= 1. - smoothstep(0., s * 3. / length(D), u - e) * .93; } return o; }
/** Fari davanti e stop dietro, per ogni auto. h: quanto è alto il punto. */
vec3 fari(vec3 p, vec3 n, float muro){ vec3 o = vec3(0);
  for (int i = 0; i < ${MAX_AUTO}; i++) { vec4 a = uAuto[i], k = uAutoK[i]; if (k.w < .5) continue; vec2 r = p.xz - a.xy; float q = dot(r, r); if (q > 4600.) continue; float av = dot(r, a.zw), la = abs(r.x * a.w - r.y * a.z), d = av - 2.1; if (av < -32. || la > 3.3 + max(d * .9, -av * 1.5)) continue; // fuori dai coni non arriva niente
    if (d > 0.) { float w = 1.1 + d * .3, h = p.y / (.75 + d * .085), g = exp(-la * la / (w * w)) * exp(-h * h) * smoothstep(.2, 3.5, d) / (1. + d * d * .0045); float inc = mix(1., clamp(-dot(n.xz, a.zw), 0., 1.), muro); float lu = g * k.x * inc; if (lu > .012 && uFine > .5 && d > 3.) lu *= coperto(a.xy + a.zw * 2.2, p.xz, i); o += vec3(1., .95, .84) * lu * mix(1., 1.4, muro); }
    float b = -av - 1.9; if (b > -.6) { float w = 1. + max(b, 0.) * .5; o += vec3(1., .035, .015) * (k.y * .62 + .14) * exp(-la * la / (w * w)) * exp(-p.y * .7) * smoothstep(-.6, .3, b) / (1. + b * b * .28); }
    if (k.z > .01) { float b2 = -av - 2.; if (b2 > -.5) o += vec3(.12, .42, 1.25) * k.z * 1.5 * smoothstep(-.5, .8, b2) * exp(-la * la * .28) * exp(-p.y * .7) / (1. + b2 * b2 * .16); } }
  return o / (1. + .3 * max(o.r, max(o.g, o.b))); } // tanti fari nello stesso punto non diventano una palla bianca
`;
const inc = (s: string) => COMUNE + s, mat = (o: T.ShaderMaterialParameters & { nome: string }) => { const { nome, uniforms, ...r } = o; const m = new T.ShaderMaterial({ ...r, glslVersion: T.GLSL3, uniforms: { ...U, ...uniforms } }); m.name = nome; return m; };
const FUORI = 'out vec4 fuori;\n';
export function immagini() {
  const c = new T.TextureLoader(), g = (n: string, srgb: boolean) => new Promise<T.Texture>((ok, no) => c.load(`./t/${n}.webp`, (t) => { t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; ok(t); }, undefined, no));
  return Promise.all([g('asfalto', true), g('asfalto_n', false), g('granito', true), g('granito_n', false), g('intonaco', true), g('intonaco_n', false), g('cemento', true)]).then(([asfalto, asfaltoN, granito, granitoN, intonaco, intonacoN, cemento]) => ({ asfalto, asfaltoN, granito, granitoN, intonaco, intonacoN, cemento }));
}
export type Immagini = Awaited<ReturnType<typeof immagini>>;

/** A terra: asfalto, granito, mare. Lo specchio vero, sfocato in verticale quanto la superficie è ruvida, più pozze e cerchi delle gocce. */
export function terra(im: Immagini) {
  return mat({ nome: 'terra', uniforms: { uSpecchio: U.uSpecchio, uSpecchioM: U.uSpecchioM, uA: { value: im.asfalto }, uAN: { value: im.asfaltoN }, uG: { value: im.granito }, uGN: { value: im.granitoN } },
    vertexShader: RILIEVO + `in float base; in vec2 posto; in float tipo; uniform mat4 uSpecchioM; out vec3 vP; out vec4 vS; out vec2 vD; flat out float vTipo; out float vAsc; in float asciutto; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; vD = posto; vTipo = tipo; vAsc = asciutto; vS = uSpecchioM * vec4(vP.x, -base, vP.z, 1.); gl_Position = projectionMatrix * viewMatrix * vec4(posa(vP, base), 1.); }`,
    fragmentShader: inc(FUORI + /* glsl */ `in vec3 vP; in vec4 vS; in vec2 vD; flat in float vTipo; in float vAsc; uniform sampler2D uSpecchio, uA, uAN, uG, uGN; uniform float uStrisce[12], uPaese;
vec2 cerchi(vec2 p, float s){ vec2 c = floor(p * s), o = vec2(0); for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 q = c + vec2(x, y), h = caso2(q); float t = fract(uT * 1.15 + h.x * 7.); vec2 h2 = caso2(q + floor(uT * 1.15 + h.x * 7.) * 3.7), r = p * s - q - h2; float l = length(r), a = t * .75; o += r / (l + .001) * sin((l - a) * 34.) * smoothstep(.13, 0., abs(l - a)) * (1. - t); } return o; }
float fascia(float x, float a, float w){ float e = fwidth(x) + .004; return smoothstep(w + e, w - e, abs(x - a)); }
void main(){
  vec3 V = uVista - vP; float dist = length(V); V /= dist; vec2 p = vP.xz; float vicino = smoothstep(55., 12., dist) * uFine, asc = vAsc;
  float d = vD.x, s = vD.y; vec3 alb, nt; float ruv, acqua;
  float zone = grana(p * .085) * .6 + grana(p * .31 + 7.) * .28 + grana(p * 1.1) * .12;
  if (vTipo < .5) { // strada
    vec2 uv = p * .36; alb = texture(uA, uv).rgb * mix(.8, 1.15, grana(p * .05)); alb = mix(alb, texture(uA, uv.yx * .37 + .3).rgb, .35); vec3 t = texture(uAN, uv).rgb; nt = vec3(t.xy * 2. - 1., 0); ruv = t.b;
    float carreggiata = exp(-pow(abs(abs(abs(d) - 3.4) - .85), 2.) * 5.), cunetta = smoothstep(6.2, 7.6, abs(d)) * smoothstep(10., 8.8, abs(d)); float cresce = (uForte - .5) * .09; acqua = smoothstep(.5 - cresce, .66 - cresce, zone + carreggiata * .07 + cunetta * .16);
    float usura = .45 + .55 * smoothstep(.25, .6, grana(p * 2.3) * .6 + grana(p * 9.) * .4), riga = fascia(abs(d), 7.05, .075) + fascia(d, 0., .07) * step(fract(s / 9.), .5) * step(vTipo, .1) + step(9.95, abs(d)) * 0.;
    float zs = abs(mod(s + 60., 284.) - 142.); if (uPaese > .5) { zs = 99.; for (int i = 0; i < 12; i++) zs = min(zs, abs(s - uStrisce[i])); } riga += step(zs, 2.1) * step(abs(d), 6.9) * smoothstep(.02, .06, abs(fract(d / 1.1) - .5) - .22);
    float via = step(abs(s - 1.2), 1.2) * step(abs(d), 7.); if (via > 0.) { float q = mod(floor(d / .6) + floor(s / .6), 2.); alb = mix(alb, vec3(mix(.02, .7, q)), .85); }
    if (vTipo > .3) { vec2 q = vec2(s * 2.6, d * 3.4); q.x += .5 * mod(floor(q.y), 2.); vec2 e = fwidth(q) + .001, o = abs(fract(q) - .5); float fuga = max(smoothstep(.42, .48, o.x), smoothstep(.41, .47, o.y)) * smoothstep(1., .3, max(e.x, e.y)); alb = texture(uG, uv * 1.1).rgb * mix(.7, 1.25, caso(floor(q))) * (1. - fuga * .62); nt.xy += (fract(q) - .5) * smoothstep(.3, .5, max(o.x, o.y)) * 1.1; acqua = max(acqua * .8, fuga * .5); riga *= .7; }
    alb = mix(alb, vec3(.62, .62, .58), clamp(riga, 0., 1.) * usura * .85); alb *= .5;
  } else if (vTipo < 1.5) { vec2 uv = p * .42; alb = texture(uG, uv).rgb * .75; vec3 t = texture(uGN, uv).rgb; nt = vec3(t.xy * 2. - 1., 0); ruv = t.b; acqua = smoothstep(.56, .72, zone) * .8; }
  else if (vTipo > 2.5) { // fuori dalla strada: selciato fra le case, erba e terra nei campi
    float g = grana(p * .9) * .5 + grana(p * 3.7) * .3 + (dist < 60. ? grana(p * 11.) * .2 : .1), cit = smoothstep(.42, .58, d + (zone - .5) * .5 + (g - .5) * .25); vec3 t = texture(uAN, p * .3).rgb; vec3 erba = mix(vec3(.028, .042, .012), vec3(.075, .058, .034), smoothstep(.42, .62, zone + (g - .5) * .3)) * (.45 + 1.1 * g); alb = mix(erba, texture(uA, p * .3).rgb * .5, cit); nt = vec3(mix(vec2(g - .5, zone - .5) * 1.4, t.xy * 2. - 1., cit), 0); ruv = mix(1., t.b, cit); acqua = smoothstep(.55, .7, zone) * mix(.35, .9, cit); asc = 1. - cit * .9; }
  else { alb = vec3(.004, .008, .012); float w = uT * .55; vec2 g = vec2(0); for (int i = 0; i < 4; i++) { float f = float(i), k = .35 * pow(1.9, f); vec2 dir = vec2(cos(f * 2.1 + .4), sin(f * 2.1 + .4)); g += dir * cos(dot(p, dir) * k + w * sqrt(k) * 2.4 + grana(p * k * .4) * 5.) * .1; } nt = vec3(g * 1.4 * smoothstep(400., 30., dist), 0); ruv = .25; acqua = .75; }
  acqua *= 1. - asc * .85; float bagnato = mix(1., .42, asc);
  vec2 n2 = nt.xy * mix(.55, .03, acqua) * (vTipo > 1.5 && vTipo < 2.5 ? 6. : 1.);
  if (vicino > .01 && asc < .5 && uPioggia > .1) n2 += (cerchi(p, 2.9) + (uForte > .55 && dist < 22. ? cerchi(p + 5.3, 4.3) * (uForte - .55) * 1.8 : vec2(0))) * (.02 + .06 * acqua) * (.6 + .7 * uForte) * vicino * uPioggia;
  vec3 N = normalize(vec3(n2.x, 1., n2.y)); float nv = max(dot(vec3(0, 1, 0), V), 0.), fr = .022 + .978 * pow(1. - nv, 5.); alb *= mix(1., .5, bagnato * (.5 + .5 * acqua));
  vec3 E = luce(p), ff = dist < 130. ? fari(vP, N, 0.) : vec3(0); float ombra = 1.; bool sotto = false; for (int i = 0; i < ${MAX_AUTO}; i++) { vec2 r = p - uAuto[i].xy; if (uAutoK[i].w > .5 && dot(r, r) < 40.) sotto = true; }
  if (sotto) { const vec3 LU = vec3(.3, .6, .1); vec2 gr = vec2(dot(luce(p + vec2(1.6, 0)) - luce(p - vec2(1.6, 0)), LU), dot(luce(p + vec2(0, 1.6)) - luce(p - vec2(0, 1.6)), LU)); vec2 spinta = -gr / (dot(E, LU) + .06) * 1.5; float sl = length(spinta); spinta *= min(1., 1.1 / (sl + .001));
  for (int i = 0; i < ${MAX_AUTO}; i++) { if (uAutoK[i].w < .5) continue; vec2 r0 = p - uAuto[i].xy; if (dot(r0, r0) > 40.) continue; vec2 r = r0 - spinta * .6; vec2 q = vec2(abs(r.x * uAuto[i].w - r.y * uAuto[i].z), abs(dot(r, uAuto[i].zw))) - vec2(.72, 1.85); float l = length(max(q, 0.)) + min(max(q.x, q.y), 0.); ombra *= mix(.22, 1., smoothstep(-.35, .55, l)); q = vec2(abs(r0.x * uAuto[i].w - r0.y * uAuto[i].z), abs(dot(r0, uAuto[i].zw))) - vec2(.7, 1.8); l = length(max(q, 0.)) + min(max(q.x, q.y), 0.); ombra *= mix(.25, 1., smoothstep(-.4, .35, l)); } }
  vec3 c = alb * (E * ombra * 1.25 + ff * 5.5 + vec3(.012, .015, .024) + uLampo * vec3(.25, .3, .42) * (1. - asc));
  float ro = mix(mix(.34, .24, bagnato) + ruv * .12, .035, acqua); vec3 riflesso;
  if (uCopia > .5 || (vTipo > 2.5 && (asc > .5 || dist > 60.))) riflesso = alone(p) * .5; // nel cubo riflesso delle auto e nell'erba basta un'idea
  else { vec2 uv = vS.xy / vS.w, st = n2 * vec2(.32, .5) * clamp(9. / dist, .1, 1.3); float lung = ro * clamp(.62 - dist * .0022, .1, .62), lod = log2(1. + ro * 26.); riflesso = vec3(0); float tot = 0., j = caso(gl_FragCoord.xy) - .5;
    int giri = dist > 45. || asc > .5 || uFine < .5 ? 2 : 3; for (int i = -giri; i <= giri; i++) { float k = (float(i) + j) / float(giri), w = exp(-k * k * 1.6); vec3 r = textureLod(uSpecchio, uv + st + vec2(0, k * lung), lod).rgb; riflesso += min(r, vec3(14.)) * w; tot += w; } riflesso /= tot; }
  float forza = mix(mix(.3, .75, bagnato) * (1. - ruv * .3), 1., acqua); c = c * (1. - fr * forza) + riflesso * clamp(fr * 1.5 + .115 * bagnato + .03 * acqua, 0., 1.) * forza * mix(.75, 1., ombra);
  // luccichio dei fari sull'asfalto davanti
  fuori = vec4(aria(c, vP), 1.);
}`) });
}

/** I palazzi: intonaco, vetro o cemento. Dietro le finestre c'è una stanza, disegnata a raggi: cambia mentre ci passi davanti. */
export function facciata(im: Immagini) {
  return mat({ nome: 'facciata', uniforms: { uI: { value: im.intonaco }, uIN: { value: im.intonacoN }, uC: { value: im.cemento } },
    vertexShader: RILIEVO + `in float base; in vec4 muro; in vec3 tinta; in float tipo; out vec3 vP; out vec3 vN; out vec2 vU; flat out vec2 vSeme; flat out vec3 vTinta; flat out float vTipo; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; vN = normal; vU = muro.xy; vSeme = muro.zw; vTinta = tinta; vTipo = tipo; gl_Position = projectionMatrix * viewMatrix * vec4(posa(vP, base), 1.); }`,
    fragmentShader: inc(FUORI + /* glsl */ `in vec3 vP; in vec3 vN; in vec2 vU; flat in vec2 vSeme; flat in vec3 vTinta; flat in float vTipo; uniform sampler2D uI, uIN, uC;
/** Guarda dentro una stanza larga m, profonda pr. */
vec3 stanza(vec2 f, vec2 m, float pr, vec3 r, vec3 col, float h, float bottega){ vec3 o = vec3(f * m, 0.), a = (vec3(step(0., r.xy) * m, pr) - o) / (r + vec3(1e-5)); a.z = pr / max(r.z, 1e-4); float t = min(min(a.x, a.y), a.z); vec3 q = o + r * t; float pz = q.z / pr; vec3 c; vec2 g = q.xy / m;
  if (t == a.z) { c = vec3(.62, .58, .52); if (bottega > .5) { float n = 14. + floor(h * 4.) * 6., ri = floor(g.y * 6.); vec2 k = vec2(floor(g.x * n + caso(vec2(ri, h)) * 9.), ri); float hh = caso(k + h * 91.), alt = .35 + .55 * caso(k * 1.3 + 4.); vec3 merce = mix(vec3(.5, .42, .34), .5 + .4 * cos(6.28 * (hh * .6 + h + vec3(0, .33, .67))), .5) * (.3 + .7 * caso(k + 8.)); float fy = fract(g.y * 6.); c = mix(vec3(.16, .12, .09), merce, step(fy, alt) * step(.1, fract(g.x * n + caso(vec2(ri, h)) * 9.))) * smoothstep(1., .86, fy + .1); if (g.y > .82) c = vec3(.5, .46, .42); } else { c *= .8 + .3 * caso(floor(g * vec2(3, 1.) + h * 17.)); float mobile = step(g.y, .28 + .3 * caso(vec2(floor(g.x * 4.), h * 13.))); c *= mix(1., .3, mobile); vec2 u = abs(g - vec2(.3 + h * .4, .66)); if (max(u.x, u.y * .8) < .1) c = .3 + .4 * cos(6.28 * (h * 3. + vec3(0, .2, .5))); } }
  else if (t == a.y) c = r.y > 0. ? vec3(.8) : vec3(.3, .22, .16); else c = vec3(.55, .5, .45);
  vec2 lam = q.xz / vec2(m.x, pr) - vec2(.5); float l = .4 + .9 * exp(-dot(lam, lam) * 3.) * (.5 + g.y * .7); if (t == a.y && r.y > 0.) l += 2.5 * smoothstep(.16, .06, length(lam)); return c * l * col * (1. - pz * .35); }
void main(){
  vec3 V = normalize(vP - uVista), N = normalize(vN), Tg = normalize(cross(vec3(0, 1, 0), N) + vec3(1e-5, 0, 0)); float dist = length(vP - uVista), vert = step(abs(N.y), .5); vec2 u = vU; float y = vP.y;
  vec3 alb = texture(uI, u * .16).rgb, acceso = vec3(0); float vetro = 0., incavo = 1., seme = vSeme.x; vec2 nn = texture(uIN, u * .16).xy * 2. - 1.;
  if (vTipo > 1.5 && vTipo < 2.5) alb = texture(uC, u * .13).rgb * 1.6; alb = pow(alb / vec3(.36), vec3(.8)) * vTinta;
  if (vTipo > 2.5 && vTipo < 3.5) { vec2 k = u * vec2(3.2, 7.), e = fwidth(k); float fu = smoothstep(.04 + e.x, .03, abs(fract(k.x + .5 * mod(floor(k.y), 2.)) - .5) * -1. + .5) + smoothstep(.07 + e.y, .05, .5 - abs(fract(k.y) - .5)); alb = mix(vTinta * (.75 + .3 * caso(floor(vec2(k.x + .5 * mod(floor(k.y), 2.), k.y)))), vTinta * .4, clamp(fu, 0., 1.) * smoothstep(1., .3, e.y)); if (abs(u.y - 1.6) < .16 || abs(u.y - 1.15) < .05) alb = vec3(.32, .05, .02); vetro = .35; }
  bool casa = vTipo > 4.5 && vTipo < 5.5, pietra = vTipo < .5 || casa;
  if (vTipo > 5.5) { vec2 k = u * vec2(4.6, 2.3); float r0 = floor(k.y), f = abs(fract(k.x) - .5) * 2., e = clamp(fwidth(k.x) * 1.6, 0., 1.), h = caso(vec2(floor(k.x), r0) + vSeme.x * 50.); alb = vTinta * mix((.35 + .85 * f) * (.7 + .3 * fract(k.y)) * (.7 + .6 * h), .72, e); nn = vec2((fract(k.x) - .5) * 2.4 * (1. - e), 0.); vetro = .12; }
  if (casa && vTipo > 5.2) { vec2 k = u * vec2(3.6, 11.); k.x += .5 * mod(floor(k.y), 2.); vec2 e = fwidth(k), o = abs(fract(k) - .5); alb = vTinta * (.6 + .5 * caso(floor(k))) * (1. - .45 * max(smoothstep(.44, .48, o.x), smoothstep(.38, .46, o.y)) * smoothstep(1., .3, e.y)); }
  if (pietra && vert > .5 && u.y < .55) { vec2 k = u * vec2(1.6, 2.7); k.x += .5 * mod(floor(k.y), 2.); alb = mix(alb, vec3(.2, .185, .165) * (.65 + .6 * caso(floor(k))), smoothstep(.55, .5, u.y + (seme - .5) * .3)); }
  // colature di pioggia e sporco in basso
  float cola = grana(vec2(u.x * 1.7, u.y * .07 + seme)) * .6 + grana(vec2(u.x * 6., u.y * .2)) * .4; alb *= mix(.45, 1.05, smoothstep(.2, .75, cola)) * mix(.55, 1., smoothstep(0., 2.5, y));
  vec3 r = vec3(dot(V, Tg), V.y, -dot(V, N));
  if (vert > .5 && (vTipo < 2.5 || casa)) {
    bool terreno = u.y < 4.3 && vTipo < 2.5; vec2 cella, m; vec4 b; // b: bordo della finestra nella cella
    if (terreno) { m = vec2(5.2, 4.3); b = vec4(.08, .04, .92, .78); } else if (casa) { m = vec2(3.3, 3.4); b = vec4(.33, .3, .67, .82); } else if (vTipo < .5) { m = vec2(3.3, 3.7); b = vec4(.32, .2, .68, .8); } else if (vTipo < 1.5) { m = vec2(1.7, 3.5); b = vec4(.03, .05, .97, .95); } else { m = vec2(4.2, 3.4); b = vec4(.03, .3, .97, .86); }
    vec2 q = vec2(u.x / m.x + .5 * seme, (u.y - (terreno || casa ? 0. : 4.3)) / m.y); cella = floor(q); vec2 f = fract(q), e = fwidth(q) * .7 + .0015; vec4 h = vec4(caso2(cella + vSeme * 71.), caso2(cella * 1.7 + vSeme * 13. + 5.)); if (!terreno && !pietra) h.xy = vec2(caso(vec2(floor(cella.x / 3.), cella.y) + vSeme * 9.), h.y);
    bool porta = casa && cella.y < .5 && h.y < .36; if (porta) b = h.x < .4 ? vec4(.14, .0, .86, .78) : vec4(.3, .0, .7, .74);
    float dentro = smoothstep(b.x - e.x, b.x + e.x, f.x) * smoothstep(b.z + e.x, b.z - e.x, f.x) * smoothstep(b.y - e.y, b.y + e.y, f.y) * smoothstep(b.w + e.y, b.w - e.y, f.y);
    float giu = u.y > vSeme.y - 1.4 || u.y < 0. ? 0. : 1.; dentro *= giu;
    vec2 g = (f - b.xy) / (b.zw - b.xy); vec3 col; float acc;
    if (terreno) { acc = step(h.x, .62); col = h.z < .45 ? vec3(1., .78, .5) : h.z < .75 ? vec3(.8, .92, 1.) : h.z < .87 ? vec3(1., .5, .68) : vec3(.6, 1., .86); col *= .75 + .5 * h.y; }
    else { acc = step(h.x, casa ? .42 : vTipo < .5 ? .3 : vTipo < 1.5 ? .24 : .2); col = h.z < .62 ? vec3(1., .62, .3) : h.z < .85 ? vec3(1., .85, .66) : vec3(.35, .55, 1.) * (.75 + .25 * sin(uT * 7. + h.w * 40.) * sin(uT * 2.7 + h.w * 9.)); col *= mix(.35, 1.5, h.y * h.y); }
    if (dentro > .001) {
      vetro = dentro; if (porta) { vetro = 0.; float l = h.x < .4 ? fract(u.y * 7.) : step(.08, abs(g.x - .5)) * (.6 + .4 * step(.1, abs(fract(g.y * 3.) - .5) * 2. - .1)); alb = mix(alb, mix(vec3(.05, .025, .012), vec3(.03, .06, .05), step(.6, h.z)) * (.5 + .7 * l), dentro); } else if (terreno && acc < .5) { vetro = 0.; float l = fract(u.y * 9.); alb = mix(alb, vec3(.16, .17, .18) * (.55 + .5 * l), dentro); nn.y += (l - .5) * 1.2 * dentro; if (h.y > .55) { float z = smoothstep(.45, .5, grana(g * vec2(7., 4.) + h.zw * 50.)) * smoothstep(.72, .66, grana(g * vec2(9., 5.) + h.wz * 70.)); alb = mix(alb, .28 + .26 * cos(6.28 * (h.w + vec3(0, .33, .67))), z * .7 * step(.15, g.y) * step(g.y, .7)); } }
      else { float persiana = (!terreno && pietra) ? step(h.w, casa ? .42 : .28) : 0.; if (persiana > .5) { vetro = 0.; float l = fract(u.y * 11.); alb = mix(alb, mix(vec3(.02, .055, .04), vec3(.07, .035, .02), step(.5, vSeme.x)) * (.5 + l), dentro); }
        else { if (acc > .5 && dist < 150.) { acceso = stanza(clamp(g, 0., 1.), (b.zw - b.xy) * m, terreno ? 4.5 : 3.6, r, col, h.w, terreno ? 1. : 0.); if (!terreno) { float te = step(abs(g.x - .5), .5 - .22 * h.y); acceso = mix(col * vec3(.5, .42, .36) * (.6 + .4 * sin(g.x * 70.)), acceso, te); } } else acceso = col * acc * .42;
          float te2 = terreno ? step(fract(g.x * 2.), .03) + step(g.y, .035) : pietra ? step(abs(g.x - .5), .03) + step(abs(g.y - .66), .018) : 0.; acceso *= 1. - .92 * min(te2, 1.); acceso *= dentro; alb = mix(alb, vec3(.012), dentro * (1. - te2 * .5)); } } }
    // ombra e cornice attorno alla finestra
    if (pietra && !terreno) { vec2 z = max(b.xy - f, f - b.zw) * m; float o = max(z.x, z.y); alb *= mix(1., 1.35, smoothstep(.2, .17, o) * step(0., o) * giu); incavo *= mix(1., .6, smoothstep(.12, 0., b.y - f.y) * step(f.y, b.y) * giu); }
    if (terreno && vTipo < 2.5) { float ins = smoothstep(.81, .82, f.y) * smoothstep(.98, .97, f.y); alb = mix(alb, vec3(.02) + .018 * cos(6.28 * (h.y + vec3(0, .3, .6))), ins * .9); }
  }
  vec3 Nn = normalize(N + Tg * nn.x * .5 + vec3(0, nn.y * .5, 0)); vec2 pp = vP.xz + N.xz * 1.4; float su = exp(-max(0., y - 3.) * .2);
  vec3 E = (luce(pp) * .42 + alone(pp) * .22) * su * (.75 + .4 * Nn.y + .2) + alone(pp) * .045 + vec3(.005, .0065, .012) + uLampo * vec3(.2, .24, .34) * (.4 + .6 * max(0., Nn.y + Nn.x * .4)); E += fari(vP, Nn, 1.) * 1.2;
  if (vert < .5) E *= N.y > 0. ? 1. : .35; vec3 c = alb * E * incavo + acceso;
  float fr = .04 + .96 * pow(1. - abs(dot(V, N)), 5.); vec3 cielo = uNebbia * 1.6 + alone(pp + reflect(V, N).xz * 9.) * .55 * exp(-max(0., y - 9.) * .05) + uLampo * .2; c += cielo * (vetro * (fr * 1.3 + .05) + (1. - vetro) * fr * .35);
  fuori = vec4(aria(c, vP), 1.);
}`) });
}

/** Tutto il resto di fermo: pali, muretti, cavi, cornici. Colore e luce propria stanno nei vertici. */
export const cosa = () => mat({ nome: 'cosa', vertexColors: false, vertexShader: RILIEVO + `in float base; in vec3 tinta; in vec4 brilla; out vec3 vP; out vec3 vN; out vec3 vC; out vec4 vB; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; vN = normal; vC = tinta; vB = brilla; gl_Position = projectionMatrix * viewMatrix * vec4(posa(vP, base), 1.); }`,
  fragmentShader: inc(FUORI + `in vec3 vP; in vec3 vN; in vec3 vC; in vec4 vB; void main(){ vec3 N = normalize(vN), V = normalize(uVista - vP); vec2 pp = vP.xz + N.xz * .5; float su = exp(-max(0., vP.y - 7.) * .16); vec3 al = alone(pp); vec3 E = (luce(pp) * .4 * (.5 + .6 * max(N.y, 0.)) + al * .22) * su + al * .04 + vec3(.01, .012, .02) + uLampo * .2 + fari(vP, N, 1.); float fr = .04 + .6 * pow(1. - abs(dot(N, V)), 5.); vec3 b = vB.rgb; if (vB.a > .5) { float f = fract(vB.a - uT * 1.6); b *= .08 + smoothstep(.55, 1., f) * 1.6; } float macchia = .75 + .4 * grana(vP.xz * 2. + vP.y * 3.); fuori = vec4(aria(vC * macchia * E + (uNebbia * 2. + al * .5) * fr + b, vP), 1.); }`) });

/** Chiome, siepi e vigne: piani traforati da un disegno di foglie. */
export const verde = () => mat({ nome: 'verde', side: T.DoubleSide, vertexShader: RILIEVO + `in float base; in vec2 bordo; in vec3 tinta; out vec3 vP; out vec3 vN; out vec3 vC; out vec2 vU; out vec2 vQ; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; float m = smoothstep(.6, 3., vP.y) * .06; vP.xz += uVentoV * m * sin(uTV * 2.6 + vP.x * .7 + vP.z * .5); vN = normal; vC = tinta; vU = uv; vQ = bordo; gl_Position = projectionMatrix * viewMatrix * vec4(posa(vP, base), 1.); }`.replace('in vec2 bordo;', 'in vec2 bordo; uniform float uT; uniform vec2 uVento;').replaceAll('uVentoV', 'uVento').replaceAll('uTV', 'uT'),
  fragmentShader: inc(FUORI + `in vec3 vP; in vec3 vN; in vec3 vC; in vec2 vU; in vec2 vQ; void main(){ float dist = length(uVista - vP), f = grana(vU * 3.1) * .45 + grana(vU * 9.) * .55, l = length(vQ); if (f < .4 + .34 * smoothstep(.45, 1., l)) discard; vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; N = normalize(N + vec3(grana(vU * 9. + 3.) - .5, .5, grana(vU * 9. + 8.) - .5) * 1.4); vec2 pp = vP.xz; vec3 al = alone(pp); float su = exp(-max(0., vP.y - 7.) * .12); vec3 E = (luce(pp) * .45 + al * .3) * su * (.6 + .5 * abs(N.y)) + al * .05 + vec3(.01, .013, .02) + uLampo * .3 + fari(vP, N, .6); fuori = vec4(aria(vC * (.35 + 1.3 * f) * E * 1.5 + E * .02 * smoothstep(.66, .8, f), vP), 1.); }`) });

/** Insegne al neon: il disegno sta in un foglio unico. vB.w: come sfarfalla. */
export const insegna = (foglio: T.Texture) => mat({ nome: 'insegna', transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uF: { value: foglio } }, vertexShader: RILIEVO + `in float base; in vec4 brilla; out vec3 vP; out vec2 vU; out vec4 vB; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; vU = uv; vB = brilla; gl_Position = projectionMatrix * viewMatrix * vec4(posa(vP, base), 1.); }`,
  fragmentShader: inc(FUORI + `in vec3 vP; in vec2 vU; in vec4 vB; uniform sampler2D uF; void main(){ vec4 t = texture(uF, vU); float s = vB.w, f = 1.; if (s > .82) f = .35 + .65 * step(.12, caso(vec2(floor(uT * 11.), s * 99.))) * step(.25, caso(vec2(floor(uT * .9), s * 31.))); vec3 c = vB.rgb * (t.r * 3.4 + t.g * .55) * f + vec3(1.) * t.b * 3.2 * f; float a = max(t.a, t.g * .6); fuori = vec4(aria(c, vP) * step(.004, a), a); }`) });

/** Schermi pubblicitari: pubblicità finte che scorrono, fatte di puntini, coi nomi presi dal foglio delle insegne. */
export const schermo = (foglio: T.Texture) => mat({ nome: 'schermo', side: T.DoubleSide, uniforms: { uF: { value: foglio } }, vertexShader: RILIEVO + `in float base; in vec4 brilla; out vec3 vP; out vec2 vU; flat out float vS; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; vU = uv; vS = brilla.w; gl_Position = projectionMatrix * viewMatrix * vec4(posa(vP, base), 1.); }`,
  fragmentShader: inc(FUORI + `in vec3 vP; in vec2 vU; flat in float vS; uniform sampler2D uF;
void main(){ float t = uT * .13 + vS * 7., k = floor(t), e = fract(t), h = caso(vec2(k, floor(vS * 500.))), h2 = caso(vec2(k * 3.1, vS * 90.)); vec2 n = vec2(192., 112.), u = (floor(vU * n) + .5) / n, q = u - .5; q.x *= 1.7; float fam = floor(h2 * 5.); vec3 a = fam < 1. ? vec3(1., .12, .25) : fam < 2. ? vec3(.05, .5, 1.) : fam < 3. ? vec3(1., .5, .08) : fam < 4. ? vec3(.55, .12, 1.) : vec3(.05, .8, .65), b = a.brg * .5 + .1, c;
  if (h < .34) { float s = length(q - vec2(.38, .02)), w = q.y * 9. + sin(q.x * 5. + uT * .8) * 1.4; c = mix(a * .1, a * .5, u.y) + a * smoothstep(.3, .0, abs(fract(w * .5) - .5)) * .25; c = mix(c, mix(b * 2.2, a * 1.6, u.y), smoothstep(.31, .3, s) * step(.25, fract(u.y * 9. + .2) + step(.5, u.y))); }
  else if (h < .67) { float w = q.x * .8 + q.y; c = mix(a * .85, b * .5, smoothstep(-.05, .05, sin(w * 14. - uT * 1.1)) * .55); c *= .55 + .7 * u.y; }
  else { vec2 g = vec2(u.x * 26., u.y * 14.); float col = caso(vec2(floor(g.x), k)), al = .25 + .6 * col * (.75 + .25 * sin(uT * 2. + col * 30.)); c = mix(b * .12, mix(b, a, u.y) * 1.3, step(u.y, al) * step(.14, fract(g.x)) * step(.1, fract(g.y))); }
  float i = floor(h2 * 30.); vec2 z = vec2(q.x / 1.7 / .86 + .5, (q.y + .06) / .37 + .5); if (z.x > 0. && z.x < 1. && z.y > 0. && z.y < 1.) { vec4 s = texture(uF, vec2((mod(i, 4.) + z.x) / 4., 1. - (floor(i / 4.) + 1. - z.y) / 16.)); c = mix(c, vec3(1.), clamp(s.r * 1.3, 0., 1.)) * (1. + s.g * .15); c *= 1. - .4 * s.g * (1. - s.r); }
  c *= smoothstep(0., .05, e) * smoothstep(1., .95, e); vec2 g = fract(vU * n) - .5; float d = clamp(length(fwidth(vU * n)) * 1.2, 0., 1.); c *= mix(smoothstep(.55, .3, length(g)) * 1.7, 1., d); fuori = vec4(aria(c * 1.7, vP), 1.); }`) });

/** Carrozzerie. aC: colore e tipo di pezzo; aR: ruvidezza e metallo. Gocce ferme e rivoli che scorrono con la velocità. */
export function carrozzeria(o: { sosta?: boolean } = {}) {
  return mat({ nome: 'auto', defines: o.sosta ? { SOSTA: 1 } : {}, uniforms: { uVernice: { value: new T.Color(0.05, 0.3, 0.1) }, uLuciAuto: { value: new T.Vector4(1, 0, 0, 0) }, uVel: { value: 0 }, uChiaro: { value: new T.Vector3() }, uGocce: { value: 1 }, uVelo: { value: 1 } },
    vertexShader: RILIEVO + `in vec4 aC; in vec4 aR; out vec3 vP; out vec3 vL; out vec3 vN; out vec3 vNl; out vec4 vC; out vec2 vR; out vec3 vV;
#ifdef SOSTA
in vec3 vernice;
#endif
void main(){ mat4 m = modelMatrix; 
#ifdef SOSTA
m = m * instanceMatrix; vV = vernice;
#endif
vP = (m * vec4(position, 1.)).xyz; vL = position; vNl = normal; vN = mat3(m) * normal; vC = aC; vR = aR.xy; gl_Position = projectionMatrix * viewMatrix * vec4(alza(vP), 1.); }`,
    fragmentShader: inc(FUORI + /* glsl */ `in vec3 vP; in vec3 vL; in vec3 vN; in vec3 vNl; in vec4 vC; in vec2 vR; in vec3 vV; uniform vec3 uVernice, uChiaro; uniform vec4 uLuciAuto; uniform float uVel, uGocce, uVelo;
/** Puntini regolari: un'auto si dissolve senza dover essere trasparente. */
float retino(){ return fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))); }
vec3 cubo(vec3 r, float l){ return min(textureLod(uCubo, vec3(-r.x, r.yz), l).rgb, vec3(16.)); }
void main(){ if (uVelo < .99 && retino() >= uVelo) discard; vec3 N = normalize(vN), V = normalize(uVista - vP), L = normalize(vNl); if (!gl_FrontFacing) N = -N; float dist = length(uVista - vP), tipo = vC.a * 4.; bool ver = abs(tipo - 1.) < .3, faro = abs(tipo - 2.) < .3, fan = abs(tipo - 3.) < .3; vec3 alb = vC.rgb; float ru = vR.x, me = vR.y; vec3 v = uVernice;
#ifdef SOSTA
v = vV;
#endif
  if (ver) alb = v;
  float lucido = ver ? 1. : 0.; vec3 Nc = N;
  // acqua sulla carrozzeria: perle ferme sopra, rivoli sui fianchi
  if (uGocce > .01 && dist < 22. * uFine && (ver || vR.x < .1)) { vec2 g = abs(L.y) > .6 ? vL.xz : vL.zy; float k = (1. - smoothstep(9., 22., dist)) * uGocce; vec2 q = g * vec2(46.); if (abs(L.y) <= .6) q.y *= .55; q.x += uT * (.4 + uVel * .05) * step(.72, caso(vec2(floor(q.y), 3.))); vec2 c = floor(q), h = caso2(c), o = fract(q) - .5 - (h - .5) * .5; float ra = .12 + .22 * h.x * step(.35, h.y), l = length(o); float in_ = smoothstep(ra, ra * .6, l); vec3 tg = normalize(cross(N, vec3(.01, .02, 1.))), bt = cross(N, tg); Nc = normalize(N + (tg * o.x + bt * o.y) * in_ * 2.2 * k); float ri = vL.z * 15. + sin(vL.y * 21. + floor(vL.z * 15.) * 4.) * .3, id = floor(ri), hr = caso(vec2(id, 5.)), xr = fract(ri) - .5, co = smoothstep(.55, 1., fract(vL.y * 1.1 + uT * (.25 + .5 * hr) + hr * 7. - uVel * .002 * vL.z)); Nc = normalize(Nc + vec3(0, 0, 1) * xr * smoothstep(.2, .05, abs(xr)) * co * step(.45, hr) * step(abs(L.y), .75) * k * 5. * uForte); }
  vec2 pp = vP.xz; vec3 al = alone(pp), E = luce(pp) * (.12 + .6 * max(N.y, 0.)) + al * .2 + vec3(.012, .015, .024) + uLampo * .3 + fari(vP + N * .1, N, 1.) * .7 + uChiaro; E *= mix(.35, 1., smoothstep(.05, .55, vP.y)) * (N.y < -.3 ? .3 : 1.);
  vec3 F0 = mix(vec3(.04), alb, me * (ver ? .55 : .85)); float nv = max(dot(N, V), 0.), f5 = pow(1. - nv, 5.); vec3 R = reflect(-V, N), Rc = reflect(-V, Nc); float occ = smoothstep(-.35, .25, R.y) * .6 + .4;
  vec3 c = alb * (1. - me * .6) * E; c += (F0 + (max(vec3(1. - ru), F0) - F0) * f5) * cubo(R, ru * 6.) * occ * (ver ? 1.7 : 1.) * (uChiaro.x > 0. ? 1.1 : 1.);
  if (ver) { float sq = caso(floor(vL.xz * 900.) + floor(vL.y * 900.)); sq = sq * sq * smoothstep(6., 1.5, dist); c += v * sq * E * .7 * nv; }
  if (ver || vR.x < .1) { float fc = .07 + .93 * pow(1. - max(dot(Nc, V), 0.), 5.); c = c * (1. - fc) + cubo(Rc, .0) * fc * 1.35 * occ; }
  if (faro) c = c * .5 + vec3(1., .96, .88) * uLuciAuto.x * (3. + 9. * pow(max(dot(N, V), 0.), 3.)); if (fan) c = c * .3 + vec3(1., .0, .012) * (uLuciAuto.x * 1.5 + uLuciAuto.y * 5.); if (uLuciAuto.z > 0.) c = (vec3(.05, .34, .8) + vec3(.35, 1.5, 3.) * pow(1. - nv, 2.)) * (.8 + .2 * sin(vP.y * 60. - uT * 9.)) + alb * .1; // il fantasma
  fuori = vec4(aria(c, vP), 1.); }`) });
}
/** Vetri delle auto: scuri, lucidi, con le gocce tirate dal vento. */
export const vetri = () => mat({ nome: 'vetri', transparent: true, depthWrite: false, uniforms: { uVel: { value: 0 }, uVelo: { value: 1 } }, vertexShader: RILIEVO + `in vec4 aC; out vec3 vP; out vec3 vN; out vec3 vL; out vec4 vC; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; vL = position; vN = mat3(modelMatrix) * normal; vC = aC; gl_Position = projectionMatrix * viewMatrix * vec4(alza(vP), 1.); }`,
  fragmentShader: inc(FUORI + `in vec3 vP; in vec3 vN; in vec3 vL; in vec4 vC; uniform float uVel, uVelo; void main(){ vec3 N = normalize(vN), V = normalize(uVista - vP); if (!gl_FrontFacing) N = -N; vec2 q = vL.xz * 38.; q.y += uT * uVel * .25 * step(.6, caso(vec2(floor(q.x), 1.))); vec2 o = fract(q) - .5; float g = smoothstep(.3, .1, length(o)) * step(.55, caso(floor(q))) * uFine; vec3 Nc = normalize(N + vec3(o.x, 0, o.y) * g * 2.); float rx = vL.x * 17. + (grana(vec2(vL.z * 4., floor(vL.x * 17.))) - .5) * .9, hr = caso(vec2(floor(rx), 9.)), xr = fract(rx) - .5, co = smoothstep(.35, 1., fract(vL.z * .9 + uT * (.2 + hr * .4 + uVel * .035) + hr * 5.)); Nc = normalize(Nc + vec3(xr, 0, 0) * smoothstep(.22, .04, abs(xr)) * co * step(.35, hr) * 5. * uForte * uFine); float f = .06 + .94 * pow(1. - max(dot(Nc, V), 0.), 5.); vec3 r = reflect(-V, Nc), c = min(textureLod(uCubo, vec3(-r.x, r.yz), 0.).rgb, vec3(16.)) * f * 1.4; fuori = vec4(aria(c + alone(vP.xz) * .02, vP), clamp(.78 + f, 0., 1.) * uVelo); }`) });
