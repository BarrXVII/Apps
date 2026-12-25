/** Le salite. Il gioco si muove su un piano: a disegnarlo, ogni punto sale o scende di quanto è alto il terreno lì sotto.
 *  Così pugni, corpi e percorsi restano gli stessi, e tu vedi le pendenze vere. */
import * as T from 'three';
import { HX, HZ, PX, PZ, QUOTE, quota } from './tollo';

/** x, z di chi guarda (non serve allo shader), quota di chi guarda, acceso. Oggetto semplice: tutti i materiali leggono lo stesso. */
const terr = { x: 0, y: 0, z: 0, w: 0 };
export const terreno = { acceso: false, base: 0, x: 0, z: 0 };
const tex = new T.DataTexture(QUOTE, HX, HZ, T.RedFormat, T.FloatType); tex.minFilter = tex.magFilter = T.NearestFilter; tex.needsUpdate = true; tex.clone = () => tex;
const C = T.ShaderChunk as Record<string, string>;
C.common += `
#ifndef FERMO
uniform vec4 terr; uniform sampler2D quoteT;
float disliv(vec2 p){ if (terr.w < .5) return 0.; vec2 q = clamp(p + vec2(${PX}., ${PZ}.), vec2(0.), vec2(${HX - 1}.001, ${HZ - 1}.001) - 1.01), f = fract(q); ivec2 i = ivec2(q);
 return mix(mix(texelFetch(quoteT, i, 0).r, texelFetch(quoteT, i + ivec2(1, 0), 0).r, f.x), mix(texelFetch(quoteT, i + ivec2(0, 1), 0).r, texelFetch(quoteT, i + ivec2(1, 1), 0).r, f.x), f.y) - terr.z + .03; }
#endif
`;
const ISTANZE = '\n#ifdef USE_INSTANCING\n qT = instanceMatrix * qT;\n#endif\n';
const era = C.project_vertex; C.project_vertex = era.replace('gl_Position = projectionMatrix * mvPosition;', `#ifndef FERMO
 if (terr.w > .5) { vec4 qT = vec4(transformed, 1.);${ISTANZE} mvPosition.xyz += viewMatrix[1].xyz * disliv((modelMatrix * qT).xz); }
#endif
gl_Position = projectionMatrix * mvPosition;`);
const era2 = C.worldpos_vertex; C.worldpos_vertex = era2.replace('worldPosition = modelMatrix * worldPosition;', 'worldPosition = modelMatrix * worldPosition;\n#ifndef FERMO\n worldPosition.y += disliv(worldPosition.xz);\n#endif');
if (era === C.project_vertex || era2 === C.worldpos_vertex) console.error('terreno: shader di three cambiati');
for (const s of Object.values(T.ShaderLib) as { uniforms: Record<string, unknown>; vertexShader: string }[]) { s.uniforms.terr = { value: terr }; s.uniforms.quoteT = { value: tex }; }
T.ShaderLib.sprite.vertexShader = T.ShaderLib.sprite.vertexShader.replace('gl_Position = projectionMatrix * mvPosition;', '#ifndef FERMO\n mvPosition.xyz += viewMatrix[1].xyz * disliv(modelMatrix[3].xz);\n#endif\n gl_Position = projectionMatrix * mvPosition;');

/** Quanto sta più in alto un punto rispetto a dove sei tu. Al chiuso è zero. */
export const salto = (x: number, z: number) => (terreno.acceso ? quota(x, z) - terreno.base : 0);
/** Pendenza nella direzione (dx, dz): 0.1 vuol dire che sale di un metro ogni dieci. */
export const pendenza = (x: number, z: number, dx: number, dz: number) => (terreno.acceso ? (quota(x + dx, z + dz) - quota(x - dx, z - dz)) / 2 : 0);
/** Un'occhiata lungo la vista: il punto del piano di gioco a `l` metri. */
export function piano(da: T.Vector3, d: T.Vector3, l: number, out = new T.Vector3()) { out.copy(da).addScaledVector(d, l); out.y -= salto(out.x, out.z) - salto(da.x, da.z); return out; }
let fermi: T.Object3D | null = null;
export function guardaDa(x: number, z: number) { terreno.x = x; terreno.z = z; terreno.base = quota(x, z); terr.x = x; terr.y = z; terr.z = terreno.base; if (fermi) fermi.position.y = -terreno.base; }
export function accendi(g: T.Object3D | null) { terreno.acceso = !!g; fermi = g; }
/** Disegna una scena mettendo ogni cosa alla sua quota. */
export function conSalite(sc: T.Scene, f: () => void) {
  if (!terreno.acceso) return f(); terr.w = 1;
  sc.onBeforeRender = () => { sc.traverseVisible((o) => { if ((o as T.PointLight).isPointLight || (o as T.SpotLight).isSpotLight) { const e = o.matrixWorld.elements; e[13] += salto(e[12], e[14]); } }); };
  try { f(); } finally { terr.w = 0; sc.onBeforeRender = () => {}; }
}
// chi sta in salita non deve sparire perché la telecamera lo cerca sul piano
const fr = T.Frustum.prototype, vede = fr.intersectsSphere, sf = new T.Sphere(), oggetto = fr.intersectsObject, folletto = fr.intersectsSprite;
let ora: T.Object3D | null = null;
fr.intersectsObject = function (o) { ora = o; try { return oggetto.call(this, o); } finally { ora = null; } };
fr.intersectsSprite = function (o) { ora = o; try { return folletto.call(this, o); } finally { ora = null; } };
fr.intersectsSphere = function (s) { if (terr.w > 0.5 && ora && !ora.userData.fermo) { sf.copy(s); sf.center.y += salto(s.center.x, s.center.z); sf.radius += 0.6; return vede.call(this, sf); } return vede.call(this, s); };
