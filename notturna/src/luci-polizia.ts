/** La barra blu e bianca sul tetto delle volanti. */
import * as T from 'three'; import { COMUNE, RILIEVO, U } from './materia';
/** Quanto è acceso il lampo, 0-1. */ export const lampeggia = (t: number, seme = 0) => { const k = (t * 1.9 + seme) % 1; return k < 0.09 || (k > 0.17 && k < 0.26) ? 1 : 0.06; };
export function barra(tetto: number, seme: number) {
  const g = new T.BufferGeometry(), P: number[] = [], L: number[] = [], I: number[] = []; for (const l of [-1, 1]) { const b = new T.BoxGeometry(0.46, 0.11, 0.2), q = b.getAttribute('position'), n = P.length / 3; for (let i = 0; i < q.count; i++) { P.push(q.getX(i) + l * 0.27, q.getY(i) + tetto + 0.05, q.getZ(i) - 0.1); L.push(l); } for (const i of b.index!.array) I.push(i + n); }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('lato', new T.Float32BufferAttribute(L, 1)); g.setIndex(I);
  const m = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...U, uSeme: { value: seme } }, vertexShader: RILIEVO + 'in float lato; flat out float vL; void main(){ vL = lato; gl_Position = projectionMatrix * viewMatrix * vec4(alza((modelMatrix * vec4(position, 1.)).xyz), 1.); }', fragmentShader: COMUNE + 'flat in float vL; uniform float uSeme; out vec4 fuori; void main(){ float k = fract(uT * 1.9 + uSeme + (vL > 0. ? .5 : 0.)); float a = k < .09 || (k > .17 && k < .26) ? 1. : .05; fuori = vec4(vec3(.5, 2.2, 14.) * a, 1.); }' })); m.frustumCulled = false; return m;
}
