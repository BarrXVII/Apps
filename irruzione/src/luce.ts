/** Luci precalcolate: una traccia per lampada, sommate nel momento in cui si disegna. Spegnere una lampada vuol dire azzerare il suo colore. */
import * as T from 'three';
import { SONDE } from './geometria';
export const CANALI = 9;
export const colori = { value: Array.from({ length: CANALI }, () => new T.Color(0, 0, 0)) };
const tracce = [{ value: null as T.Texture | null }, { value: null as T.Texture | null }, { value: null as T.Texture | null }];
export const metti = (t: T.Texture[]) => t.forEach((x, i) => (tracce[i].value = x));
const SOMMA = 'vec3 somma(vec3 a, vec3 b, vec3 c) { a *= a; b *= b; c *= c; return (a.r * uC[0] + a.g * uC[1] + a.b * uC[2] + b.r * uC[3] + b.g * uC[4] + b.b * uC[5] + c.r * uC[6] + c.g * uC[7] + c.b * uC[8]) * 4.0; }';
type Modo = 'mappa' | 'vertici' | 'sonde' | 'istanze';
/** Aggancia la luce cotta a un materiale normale di three. Il riflesso d'ambiente si spegne dove è buio. */
export function illumina<M extends T.MeshStandardMaterial>(m: M, modo: Modo, cubo?: { value: T.Color[] }): M {
  m.onBeforeCompile = (s) => {
    s.uniforms.uC = colori; if (modo === 'mappa') tracce.forEach((t, i) => (s.uniforms['uL' + i] = t)); if (cubo) s.uniforms.uCubo = cubo;
    if (modo === 'mappa') { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 uvL; varying vec2 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = uvL;'); }
    if (modo === 'vertici') s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 lA; attribute vec3 lB; attribute vec3 lC; varying vec3 vL; uniform vec3 uC[9];\n${SOMMA}`).replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = somma(lA, lB, lC);');
    if (modo === 'istanze') s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 iLuce; varying vec3 vL;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvL = iLuce;');
    const test = modo === 'mappa' ? `varying vec2 vL; uniform vec3 uC[9]; uniform sampler2D uL0; uniform sampler2D uL1; uniform sampler2D uL2;\n${SOMMA}` : modo === 'vertici' || modo === 'istanze' ? 'varying vec3 vL;' : 'uniform vec3 uCubo[6];';
    const calc = modo === 'mappa' ? 'vec3 cotta = somma(texture2D(uL0, vL).rgb, texture2D(uL1, vL).rgb, texture2D(uL2, vL).rgb);' : modo === 'vertici' || modo === 'istanze' ? 'vec3 cotta = vL;' : 'vec3 nW = inverseTransformDirection(normal, viewMatrix), n2 = nW * nW; vec3 cotta = n2.x * uCubo[nW.x > 0.0 ? 0 : 1] + n2.y * uCubo[nW.y > 0.0 ? 2 : 3] + n2.z * uCubo[nW.z > 0.0 ? 4 : 5];';
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${test}`).replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>\n${calc}\nirradiance = cotta * PI;\n#ifdef USE_ENVMAP\niblIrradiance = vec3(0.0); radiance *= cotta * 1.6;\n#endif`);
  };
  m.customProgramCacheKey = () => 'cotta-' + modo; return m;
}
/** La luce nell'aria: sei direzioni per punto, letta e sfumata per chi si muove. */
export class Sonde {
  constructor(private d: Uint8Array, private g: { x0: number; z0: number; nx: number; nz: number; ny: number }) {}
  private t = Array.from({ length: 6 }, () => new T.Color());
  leggi(x: number, y: number, z: number, o = this.t) {
    const { x0, z0, nx, nz, ny } = this.g, fx = Math.max(0, Math.min(nx - 1.001, (x - x0) / SONDE.passo)), fz = Math.max(0, Math.min(nz - 1.001, (z - z0) / SONDE.passo)); let j = 0; while (j < ny - 2 && y > SONDE.y[j + 1]) j++; const fy = Math.max(0, Math.min(1, (y - SONDE.y[j]) / (SONDE.y[j + 1] - SONDE.y[j]))), i = Math.floor(fx), k = Math.floor(fz), a = fx - i, b = fz - k, C = colori.value;
    for (let q = 0; q < 6; q++) { let r = 0, g = 0, bl = 0; for (let v = 0; v < 8; v++) { const p = (v & 1 ? a : 1 - a) * (v & 2 ? b : 1 - b) * (v & 4 ? fy : 1 - fy); if (p < 0.01) continue; const e = ((((j + (v >> 2)) * nz + k + ((v >> 1) & 1)) * nx + i + (v & 1)) * 6 + q) * CANALI; for (let c = 0; c < CANALI; c++) { const l = this.d[e + c]; if (!l) continue; const w = (l / 255) * (l / 255) * 4 * p; r += C[c].r * w; g += C[c].g * w; bl += C[c].b * w; } } o[q].setRGB(r, g, bl); }
    // un po' di luce rimbalza ovunque: nessun lato resta nero
    let R = 0, G = 0, B = 0; for (let q = 0; q < 6; q++) { R += o[q].r / 6; G += o[q].g / 6; B += o[q].b / 6; } for (let q = 0; q < 6; q++) o[q].setRGB(o[q].r * 0.66 + R * 0.34, o[q].g * 0.66 + G * 0.34, o[q].b * 0.66 + B * 0.34);
    return o;
  }
  /** Luce media in un punto, per polvere, schegge e buchi. */
  media(x: number, y: number, z: number, o = new T.Color()) { o.setRGB(0, 0, 0); for (const c of this.leggi(x, y, z)) { o.r += c.r / 6; o.g += c.g / 6; o.b += c.b / 6; } return o; }
  /** Quanto è illuminato un punto, da 0 (buio pesto) in su. */
  quanto(x: number, y: number, z: number) { let s = 0; for (const c of this.leggi(x, y, z)) s += c.r * 0.3 + c.g * 0.55 + c.b * 0.15; return s / 6; }
}
export const cuboNuovo = () => ({ value: Array.from({ length: 6 }, () => new T.Color(0.2, 0.2, 0.2)) });
