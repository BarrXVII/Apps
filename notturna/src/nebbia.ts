/** Nebbia vera: a bassa risoluzione si cammina nell'aria e si somma la luce di neon, fari e fiamme. Le auto la aprono e la fanno girare dietro di sé. */
import * as T from 'three'; import { COMUNE, MAX_AUTO, U } from './materia';
export const nebbia = () => new T.ShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms: { ...U, uProf: { value: null }, uInv: { value: new T.Matrix4() }, uCam: { value: new T.Vector3() }, uPassi: { value: 16 } }, vertexShader: 'out vec2 vU; void main(){ vU = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
  fragmentShader: COMUNE + /* glsl */ `in vec2 vU; out vec4 fuori; uniform sampler2D uProf; uniform mat4 uInv; uniform vec3 uCam; uniform float uPassi;
float densa(vec3 p){
  vec2 w = p.xz - uVento * uT * .32; float n = grana(w * .075 + p.y * .11) * .6 + grana(w * .24 - uT * .05 + p.y * .3) * .4, zona = .22 + banchi(p.xz), apre = 1., gira = 0.;
  for (int i = 0; i < ${MAX_AUTO}; i++) { float k = uAutoK[i].w; if (k < 1.05) continue; vec4 a = uAuto[i]; vec2 r = p.xz - a.xy; float av = -dot(r, a.zw), la = abs(r.x * a.w - r.y * a.z); if (av < -4. || av > 26. || la > 5.) continue;
    float v = min(1., (k - 1.) * 1.6), l = 1.1 + max(av, 0.) * .07, fine = smoothstep(-3.5, -.5, av) * smoothstep(26., 6., av) * v, cx = la - l - .5; apre *= 1. - .9 * exp(-la * la / (l * l)) * fine * exp(-p.y * .25); gira += exp(-cx * cx * 1.6) * fine * (.35 + 1.1 * grana(vec2(av * .9 - uT * 9. * v, la * 1.3 + p.y * 2.2 + float(i) * 7.))); }
  float basso = exp(-max(p.y, 0.) * .62) * smoothstep(.32, .74, n + zona * .16) * zona * .62 + .034 * exp(-max(p.y, 0.) * .07) * (.4 + n) * (.6 + uForte); return basso * apre + gira * .2 * (.35 + zona) * exp(-max(p.y, 0.) * .8);
}
void main(){
  float z = texture(uProf, vU).r; vec4 q = uInv * vec4(vU * 2. - 1., z * 2. - 1., 1.); vec3 d = q.xyz / q.w - uCam; float l = length(d); d /= l; l = min(l, 95.); if (d.y > 0.) l = min(l, 14. / d.y);
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))) + uT * 7.13), tr = 1., prima = 0.; vec3 c = vec3(0);
  for (float k = 0.; k < uPassi; k++) { float a = (k + j) / uPassi, s = l * a * a, h = l * ((k + 1.) / uPassi) * ((k + 1.) / uPassi), e = h - prima; prima = h; vec3 p = uCam + d * s; p.y = max(p.y - quota(p.xz), 0.); float de = densa(p) * .062 * uPioggia * smoothstep(.4, 3., s); if (de < .0004) continue;
    vec3 al = alone(p.xz), L = al * .42 * exp(-max(p.y, 0.) * .06) + luce(p.xz) * .05 + uNebbia * 1.5 + min(fari(p, vec3(0, 1, 0), 0.) * .3, vec3(.34)) + uLampo * vec3(.05, .06, .095); float a2 = 1. - exp(-de * e); c += tr * a2 * L; tr *= 1. - a2; if (tr < .03) break; }
  fuori = vec4(c, tr);
}` });
