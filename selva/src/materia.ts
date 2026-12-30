/** I materiali veri: strati PBR (colore, rilievo, ruvidità, fessure) in due sole immagini a strati, scelti faccia per faccia. Finché non arrivano resta la pittura. */
import * as T from 'three';
import { CELLA, LATI, META } from './terreno';
/** L'ordine è quello delle immagini in public/t e dei numeri scritti nelle geometrie. */
export const STRATI = ['corteccia', 'roccia', 'erba', 'terra', 'bosco', 'sabbia', 'legno', 'taglio', 'metallo', 'corda', 'acciaio'] as const;
export type Strato = (typeof STRATI)[number];
const n = STRATI.length, vuota = () => { const t = new T.DataArrayTexture(new Uint8Array(4 * n), 1, 1, n); t.needsUpdate = true; return t; };
const bianca = () => { const t = new T.DataTexture(new Uint8Array([128, 128, 128, 0]), 1, 1); t.needsUpdate = true; return t; };
export const MAT = { uAlb: { value: vuota() as T.Texture }, uNor: { value: vuota() as T.Texture }, uMat: { value: 0 }, uMedia: { value: Array.from({ length: n }, () => new T.Vector3(1, 1, 1)) }, uCol: { value: bianca() as T.Texture }, uBagno: { value: 0 } };
export const stato = { pronto: false };
/** In grafica Bassa i materiali si compilano senza rilievo né riflessi: una lettura a punto. Cambiando livello si ricompilano. */
export const grana = { bassa: false }; const vive = new Set<WeakRef<T.Material>>();
export const segui = (m: T.Material) => { vive.add(new WeakRef(m)); };
export function cambiaGrana(bassa: boolean) { if (grana.bassa === bassa) return; grana.bassa = bassa; for (const w of vive) { const m = w.deref(); if (m) m.needsUpdate = true; else vive.delete(w); } }
/** Colori delle geometrie che dicono da soli di che cosa sono fatte. */
const DI: Record<number, Strato> = { 0x7a5a42: 'corteccia', 0x856248: 'corteccia', 0x7a5a3a: 'corteccia', 0x8a6a45: 'corteccia', 0x6b4e33: 'corteccia', 0x4c382a: 'corteccia', 0xc99a5f: 'taglio', 0xd2a262: 'taglio', 0x9b6f43: 'legno', 0x87603a: 'legno', 0x85888a: 'roccia', 0x72777b: 'roccia', 0x92918b: 'roccia', 0x7d8a63: 'roccia', 0x7f8d62: 'roccia', 0x92958f: 'roccia', 0x777b7c: 'roccia', 0x82868a: 'roccia', 0x7d8a90: 'metallo', 0x96583a: 'metallo', 0x6f7d84: 'metallo', 0x8d999e: 'acciaio', 0xdfe6e6: 'acciaio', 0x45474b: 'acciaio', 0x5b5e63: 'acciaio', 0x3b3a3d: 'acciaio', 0x9c5a34: 'metallo', 0xb06a3d: 'metallo', 0xb79a66: 'corda', 0x9b8253: 'corda', 0xc9502a: 'corda', 0xb04524: 'corda', 0xe9dfc4: 'corda', 0xb3271f: 'corda', 0x8f1f19: 'corda', 0xc93a2c: 'corda', 0x9c2820: 'corda' };
export const materiaDi = (col: number) => { const s = DI[col]; return s ? STRATI.indexOf(s) : -1; };

/** Carica gli strati al lato giusto per lo schermo e li accende tutti insieme. */
let giro = 0;
export async function carica(lato: 512 | 1024, aniso: number) {
  const io = ++giro; try {
    const A = new Uint8Array(lato * lato * 4 * n), B = new Uint8Array(lato * lato * 4 * n), base = import.meta.env.BASE_URL + (lato > 512 ? 't2/' : 't/'), c = document.createElement('canvas'); c.width = c.height = lato; const x = c.getContext('2d', { willReadFrequently: true })!; x.imageSmoothingQuality = 'high';
    const foto = async (nome: string) => { const r = await fetch(base + nome); if (!r.ok) throw new Error(nome); return createImageBitmap(await r.blob()); }, punti = (b: ImageBitmap) => { x.drawImage(b, 0, 0, lato, lato); b.close(); return x.getImageData(0, 0, lato, lato).data; };
    const lin = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    await Promise.all(STRATI.map(async (s, i) => { const [a, b, h] = await Promise.all([foto(s + '_c.webp'), foto(s + '_n.jpg'), foto(s + '_h.jpg')]), o = i * lato * lato * 4, m = [0, 0, 0]; let p = punti(a); for (let k = 0; k < p.length; k += 4) { A[o + k] = p[k]; A[o + k + 1] = p[k + 1]; A[o + k + 2] = p[k + 2]; if (k % 64 === 0) for (let j = 0; j < 3; j++) m[j] += lin(p[k + j]); } const q = p.length / 64; MAT.uMedia.value[i].set(m[0] / q, m[1] / q, m[2] / q); p = punti(b); for (let k = 0; k < p.length; k += 4) { B[o + k] = p[k]; B[o + k + 1] = p[k + 1]; B[o + k + 2] = p[k + 2]; } p = punti(h); for (let k = 0; k < p.length; k += 4) { A[o + k + 3] = p[k]; B[o + k + 3] = p[k + 1]; } }));
    const fa = (d: Uint8Array<ArrayBuffer>, srgb: boolean) => { const t = new T.DataArrayTexture(d, lato, lato, n); t.format = T.RGBAFormat; if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; };
    if (io !== giro) return; MAT.uAlb.value.dispose(); MAT.uNor.value.dispose(); MAT.uAlb.value = fa(A, true); MAT.uNor.value = fa(B, false); MAT.uMat.value = 1; stato.pronto = true;
  } catch (e) { console.info('Materiali non disponibili, resta la pittura', e); }
}

/** Quanto è grande un giro di grana, quanto rilievo, quanto conta la tinta della faccia, quanto è metallo. */
const DATI = `const vec4 dM[${n}] = vec4[${n}](vec4(1.0, 1.25, 0.75, 0.0), vec4(0.42, 1.1, 0.7, 0.0), vec4(0.5, 1.2, 0.7, 0.0), vec4(0.38, 1.0, 0.35, 0.0), vec4(0.38, 1.0, 0.35, 0.0), vec4(0.3, 0.8, 0.45, 0.0), vec4(1.0, 0.9, 0.5, 0.0), vec4(1.0, 0.7, 0.4, 0.0), vec4(0.7, 0.8, 0.8, 0.6), vec4(5.0, 1.0, 1.0, 0.0), vec4(4.0, 0.5, 0.9, 0.75));`;
export const MAT_P = `uniform highp sampler2DArray uAlb, uNor; uniform float uMat, uBagno; uniform vec3 uMedia[${n}]; ${DATI} float ruG = 1.0, meG = 0.0, aoG = 1.0, spG = 0.0, riG = 1.0; vec2 nmG = vec2(0.0), gxG = vec2(0.0), gyG = vec2(0.0);
void strato(int L, vec2 q, vec2 gx, vec2 gy, out vec4 a, out vec4 b) { a = textureGrad(uAlb, vec3(q, float(L)), gx, gy); b = textureGrad(uNor, vec3(q, float(L)), gx, gy); }
vec3 tinge(vec3 t, vec3 c, int L, float k) { return t * mix(vec3(1.0), clamp(c / uMedia[L], vec3(0.25), vec3(2.6)), k); }`;

/** Oggetti: la geometria dice lo strato (10+n facce libere, 30+n lungo la fibra); le pietre senza numero si riconoscono dal grigio. */
export const MATERIA = (fibra: number, pelo: boolean, bassa: boolean) => `{ int L = -1; bool lungo = false; if (vTes.z > 29.5) { L = int(vTes.z - 29.5); lungo = true; } else if (vTes.z > 9.5) L = int(vTes.z - 9.5);
  else if (vTes.z > 0.5 && vTes.z < 1.5) { vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), cr = (mx - min(c.r, min(c.g, c.b))) / (mx + 0.002); if (cr > 0.2 && c.r > c.g && c.g > c.b) { L = ${fibra}; lungo = true; } }${pelo ? '' : ` else if (vTes.z < 0.5) { vec3 c = diffuseColor.rgb; float mx = max(c.r, max(c.g, c.b)), cr = (mx - min(c.r, min(c.g, c.b))) / (mx + 0.002); if (cr < 0.24 && mx > 0.06 && mx < 0.42) L = 1; }`}
  if (L >= 0) { matG = true; vec4 d = dM[L]; vec3 X = dFdx(vPo), Y = dFdy(vPo), f = abs(cross(X, Y)); vec2 q; if (lungo) { q = vTes.xy * (L == 0 ? vec2(1.0, 0.5) : vec2(0.8, 0.4)); if (L == 7) q = vTes.xy; if (L >= 8) q = vTes.xy * d.x; gxG = dFdx(q); gyG = dFdy(q); if (L == 0 || L == 6) { gxG = clamp(gxG, -0.2, 0.2); gyG = clamp(gyG, -0.2, 0.2); } } else if (f.y > max(f.x, f.z)) { q = vPo.xz; gxG = X.xz; gyG = Y.xz; } else if (f.x > f.z) { q = vPo.zy; gxG = X.zy; gyG = Y.zy; } else { q = vPo.xy; gxG = X.xy; gyG = Y.xy; } if (!lungo) { q *= d.x; gxG *= d.x; gyG *= d.x; }
    vec3 c0 = diffuseColor.rgb; if (L == 10) c0 = min(c0, uMedia[L] * 1.45);
    ${bassa ? 'vec4 a = textureGrad(uAlb, vec3(q, float(L)), gxG, gyG); diffuseColor.rgb = mix(tinge(a.rgb, c0, L, d.z) * (0.75 + a.a * 0.5), c0, smoothstep(18.0, 30.0, vViewPosition.z)) * (1.0 - uBagno * 0.38);' : `vec4 a, b; strato(L, q, gxG, gyG, a, b); vec3 c = tinge(a.rgb, c0, L, d.z); float mac = (textureGrad(uAlb, vec3(q * 0.21 + 0.37, float(L)), gxG * 0.21, gyG * 0.21).a - 0.5); c *= 1.0 + mac * 0.5; nmG = (b.xy * vec2(2.0, -2.0) + vec2(-1.0, 1.0)) * d.y; ruG = b.z; aoG = mix(1.0, b.w, 0.75); meG = d.w; spG = 1.0;
    if (L == 10) { float ru = smoothstep(0.03, 0.14, a.r - a.b); meG *= 1.0 - ru; } else if (L == 8) { /* il ferro perde lucido dove è arrugginito */ float ru = smoothstep(0.02, 0.12, a.r - a.b); meG *= 1.0 - ru * 0.85; ruG = mix(ruG * 0.75, 0.85, ru); c = mix(c, a.rgb, ru * 0.7); }
    ${fibra === 0 ? 'if (L == 0) { /* muschio alla base, soprattutto da un lato */ float mu = smoothstep(2.4, 0.15, vPo.y + (0.5 - a.a) * 2.4 - vPo.z * 1.3) * smoothstep(0.25, 0.6, a.a + mac); c = mix(c, vec3(0.085, 0.15, 0.025) * (0.55 + a.a * 1.1), mu * 0.9); ruG = mix(ruG, 0.95, mu); }' : ''}
    if (L == 1) { c = mix(c, a.rgb * dot(c, vec3(0.33)) / max(0.02, dot(a.rgb, vec3(0.33))), 0.6); float su = f.y / (f.x + f.y + f.z); float li = smoothstep(0.92, 1.12, su * 0.8 + (0.5 - a.a) * 0.55 + mac * 1.5 + 0.12); c = mix(c, vec3(0.11, 0.15, 0.04) * (0.45 + a.a * 1.3), li * 0.85); }
    diffuseColor.rgb = c;`} } }`;

/** Terreno: fra sei suoli si scelgono i due che pesano di più, e il più alto dei due affiora. */
const TERRA_B = `if (uMat > 0.5 && vPo.y > -9.0 && vViewPosition.z < 32.0) { matG = true; vec4 uc = texture2D(uCol, (vPo.xz + ${META.toFixed(2)}) / ${CELLA.toFixed(4)} / ${(LATI + 1).toFixed(1)} + ${(0.5 / (LATI + 1)).toFixed(6)}); vec3 c0 = mix(diffuseColor.rgb, uc.rgb * uc.rgb, 0.85); float mx = max(c0.r, max(c0.g, c0.b)), cr = (mx - min(c0.r, min(c0.g, c0.b))) / (mx + 0.002);
  int S0 = vPo.y < 1.8 ? 5 : cr < 0.25 ? 1 : uc.a > 0.5 ? 4 : c0.r > c0.g + 0.012 ? 3 : 2; float k = dM[S0].x; vec3 X = dFdx(vPo), Y = dFdy(vPo); vec4 a = textureGrad(uAlb, vec3(vPo.xz * k, float(S0)), X.xz * k, Y.xz * k); diffuseColor.rgb = mix(tinge(a.rgb, c0, S0, dM[S0].z), diffuseColor.rgb, smoothstep(18.0, 32.0, vViewPosition.z)); if (uBagno > 0.01) diffuseColor.rgb *= 1.0 - uBagno * 0.38; }`;
const TERRA_A = `if (uMat > 0.5 && vPo.y > -9.0) { matG = true; vec4 uc = texture2D(uCol, (vPo.xz + ${META.toFixed(2)}) / ${CELLA.toFixed(4)} / ${(LATI + 1).toFixed(1)} + ${(0.5 / (LATI + 1)).toFixed(6)}); vec3 c0 = mix(diffuseColor.rgb, uc.rgb * uc.rgb, 0.85); float mx = max(c0.r, max(c0.g, c0.b)), cr = (mx - min(c0.r, min(c0.g, c0.b))) / (mx + 0.002);
  float r1 = texture2D(uRumT, vPo.xz / 9.0).g - 0.5, r2 = texture2D(uRumT, vPo.xz / 2.7).b - 0.5, ru = r1 * 0.7 + r2 * 0.5; vec3 X = dFdx(vPo), Y = dFdy(vPo), f = abs(cross(X, Y)); f /= f.x + f.y + f.z + 1e-9;
  float se = 0.0; if (vPo.y > 3.0) { float s = abs(sin(vPo.x * 0.041 + 1.7 * sin(vPo.z * 0.029)) + cos(vPo.z * 0.047 + 1.4 * sin(vPo.x * 0.024))); se = smoothstep(0.15, 0.05, s + ru * 0.09); }
  float W[6]; W[0] = 0.55 + ru * 0.35; W[4] = se * 1.7; W[1] = smoothstep(0.34, 0.12, cr + ru * 0.12) * 1.9 * step(vPo.y, 45.0) + smoothstep(0.55, 0.38, f.y) * 1.4; W[2] = smoothstep(0.12, 0.7, uc.a + ru * 0.55) * 1.35; W[3] = smoothstep(2.6, 1.3, vPo.y + ru * 1.6) * 2.4; W[5] = smoothstep(0.02, -0.02, c0.g - c0.r - 0.012 + ru * 0.03) * 0.75 * step(2.2, vPo.y);
  int i1 = 0, i2 = 0; float w1 = -1.0, w2 = -1.0; for (int i = 0; i < 6; i++) { if (W[i] > w1) { w2 = w1; i2 = i1; w1 = W[i]; i1 = i; } else if (W[i] > w2) { w2 = W[i]; i2 = i; } } int S1 = i1 == 0 ? 2 : i1 == 1 ? 1 : i1 == 2 ? 4 : i1 == 3 ? 5 : 3, S2 = i2 == 0 ? 2 : i2 == 1 ? 1 : i2 == 2 ? 4 : i2 == 3 ? 5 : 3;
  vec2 q = vPo.xz, gx = X.xz, gy = Y.xz; if (f.y < 0.42) { if (f.x > f.z) { q = vPo.zy; gx = X.zy; gy = Y.zy; } else { q = vPo.xy; gx = X.xy; gy = Y.xy; } }
  vec4 a, b, a2, b2; float k1 = dM[S1].x, k2 = dM[S2].x; strato(S1, q * k1, gx * k1, gy * k1, a, b); /* una seconda misura rompe la ripetizione */ vec4 g1 = textureGrad(uAlb, vec3(q.yx * k1 * 0.29 + 0.4, float(S1)), gx.yx * k1 * 0.29, gy.yx * k1 * 0.29); a.rgb = mix(a.rgb, g1.rgb, 0.35 + 0.3 * smoothstep(6.0, 30.0, vViewPosition.z)); vec3 c = tinge(a.rgb, c0, S1, dM[S1].z); nmG = (b.xy * vec2(2.0, -2.0) + vec2(-1.0, 1.0)) * dM[S1].y; ruG = b.z; aoG = b.w; float al = a.a;
  float t = clamp((w2 - w1 + (0.0)) * 2.2 + 0.5, 0.0, 0.5); if (t > 0.01 && S1 != S2) { strato(S2, q * k2, gx * k2, gy * k2, a2, b2); float m = smoothstep(-0.16, 0.16, (a2.a + t) - (a.a + 1.0 - t) + 0.0); m = t >= 0.499 ? 0.5 : min(m, 1.0); c = mix(c, tinge(a2.rgb, c0, S2, dM[S2].z), m); nmG = mix(nmG, (b2.xy * vec2(2.0, -2.0) + vec2(-1.0, 1.0)) * dM[S2].y, m); ruG = mix(ruG, b2.z, m); aoG = mix(aoG, b2.w, m); al = mix(al, a2.a, m); }
  c *= 1.0 + r1 * 0.35; gxG = gx; gyG = gy; spG = 1.0; if (vPo.y < 1.1) { /* battigia bagnata */ float ba = smoothstep(1.1, 0.3, vPo.y + ru * 0.4); c *= 1.0 - ba * 0.45; ruG = mix(ruG, 0.22, ba); }
  if (uBagno > 0.01) { /* le conche si riempiono */ float po = smoothstep(0.52, 0.34, al * 0.6 + r1 * 0.9 + 0.32 - uBagno * 0.12) * smoothstep(0.86, 0.95, f.y / length(f)) * uBagno; ruG = mix(ruG, 0.04, po); nmG *= 1.0 - po; c *= 1.0 - po * 0.45; }
  diffuseColor.rgb = c; }`;
export const MATERIA_T = (bassa: boolean) => (bassa ? TERRA_B : TERRA_A);

/** Dopo la normale di faccia: la piega con il rilievo e bagna la superficie. */
export const MATERIA_N = `if (matG) { float lo = 1.0 - smoothstep(28.0, 60.0, vViewPosition.z); vec3 e1 = dFdx(-vViewPosition), e2 = dFdy(-vViewPosition), p1 = cross(e2, normal), p2 = cross(normal, e1), tT = p1 * gxG.x + p2 * gyG.x, tB = p1 * gxG.y + p2 * gyG.y; float md = max(dot(tT, tT), dot(tB, tB)); if (md > 0.0 && lo > 0.0) { float sc = inversesqrt(md); normal = normalize(normal + (tT * nmG.x + tB * nmG.y) * sc * lo); }
  float ba = uBagno * (1.0 - meG); diffuseColor.rgb *= 1.0 - ba * 0.38; ruG = mix(ruG, ruG * 0.38, uBagno); ruG = clamp(ruG, 0.05, 1.0); }`;
/** Luce diretta con riflesso (GGX) sopra la diffusione di prima. */
const LUCIDO = `if (spG > 0.0 && dotNL > 0.0) { vec3 hh = normalize(directLight.direction + geometryViewDir); float nh = saturate(dot(geometryNormal, hh)), nv = saturate(dot(geometryNormal, geometryViewDir)) + 0.05, vh = saturate(dot(geometryViewDir, hh)), a2 = ruG * ruG; a2 *= a2; float dd = nh * nh * (a2 - 1.0) + 1.0, D = a2 / (PI * dd * dd + 1e-5), k = ruG * ruG * 0.5 + 0.02, G = 0.25 / ((dotNL * (1.0 - k) + k) * (nv * (1.0 - k) + k)); vec3 F0 = mix(vec3(0.04), material.diffuseColor, meG); reflectedLight.directSpecular += irradiance * min(D * G, 24.0) * (F0 + (1.0 - F0) * pow(1.0 - vh, 5.0)) * aoG; }`;
export const lucido = (chunk: string) => chunk.replace('vec3 irradiance = dotNL * directLight.color;', 'vec3 irradiance = dotNL * directLight.color; ' + LUCIDO);
export const LUCI_M = `if (matG) { reflectedLight.indirectDiffuse *= aoG * 1.12 * (1.0 - meG * 0.6); reflectedLight.directDiffuse *= mix(1.12, aoG, 0.35) * (1.0 - meG * 0.6); vec3 V = normalize(vViewPosition), rr = reflect(-V, normal); float fr = pow(1.0 - saturate(dot(normal, V)), 5.0) * (1.0 - ruG); vec3 F0 = mix(vec3(0.04), diffuseColor.rgb, meG);
  #if NUM_HEMI_LIGHTS > 0
  reflectedLight.indirectSpecular += getHemisphereLightIrradiance(hemisphereLights[0], rr) * mix(0.4, 0.75, meG) * (F0 + fr * 0.55) * aoG * (1.0 - ruG * 0.55);
  #endif
}`;
