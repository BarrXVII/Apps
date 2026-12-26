/** L'occhio della bodycam: lente, luce che si adatta, alone, grana, bordi scuri, e quello che succede a chi la porta. */
import * as T from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const V = 'varying vec2 u; void main() { u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export class Bodycam {
  rt: T.WebGLRenderTarget; private a: T.WebGLRenderTarget; private b: T.WebGLRenderTarget; private luce: T.ShaderMaterial; private sfoca: T.ShaderMaterial; m: T.ShaderMaterial; private q = new FullScreenQuad();
  constructor(private r: T.WebGLRenderer, campioni: number) {
    this.rt = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: campioni }); const o = { type: T.HalfFloatType, depthBuffer: false }; this.a = new T.WebGLRenderTarget(4, 4, o); this.b = new T.WebGLRenderTarget(4, 4, o);
    this.luce = new T.ShaderMaterial({ uniforms: { t: { value: null }, e: { value: 1 }, p: { value: new T.Vector2() } }, vertexShader: V, fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform float e; uniform vec2 p; void main() { vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) { vec2 d = vec2(i == 0 || i == 2 ? -1.0 : 1.0, i < 2 ? -1.0 : 1.0) * p; c += min(texture2D(t, u + d).rgb * e, vec3(12.0)); } c *= 0.25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.7, 2.4, l), 1.0); }' });
    this.sfoca = new T.ShaderMaterial({ uniforms: { t: { value: null }, d: { value: new T.Vector2() } }, vertexShader: V, fragmentShader: 'varying vec2 u; uniform sampler2D t; uniform vec2 d; void main() { vec3 c = texture2D(t, u).rgb * 0.2; c += (texture2D(t, u + d * 1.4).rgb + texture2D(t, u - d * 1.4).rgb) * 0.17; c += (texture2D(t, u + d * 3.3).rgb + texture2D(t, u - d * 3.3).rgb) * 0.12; c += (texture2D(t, u + d * 5.6).rgb + texture2D(t, u - d * 5.6).rgb) * 0.07; c += (texture2D(t, u + d * 9.0).rgb + texture2D(t, u - d * 9.0).rgb) * 0.04; gl_FragColor = vec4(c, 1.0); }' });
    this.m = new T.ShaderMaterial({ uniforms: { t: { value: null }, b: { value: null }, asp: { value: 1 }, espo: { value: 1 }, lente: { value: 1 }, tempo: { value: 0 }, grana: { value: 1 }, sotto: { value: 0 }, male: { value: 0 }, lampo: { value: 0 }, resto: { value: null }, scia: { value: 0 }, grigio: { value: 0 }, nero: { value: 0 }, px: { value: new T.Vector2() } }, vertexShader: V, fragmentShader: `
      varying vec2 u; uniform sampler2D t, b, resto; uniform float asp, espo, lente, tempo, grana, sotto, male, lampo, scia, grigio, nero; uniform vec2 px;
      float h(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
      vec2 storta(vec2 p, float k) { vec2 d = (p - 0.5) * vec2(asp, 1.0); float r = dot(d, d) / (asp * asp + 1.0) * 4.0; d *= (1.0 + k * r) / (1.0 + k); return d / vec2(asp, 1.0) + 0.5; }
      vec3 film(vec3 x) { x *= 0.82; return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
      void main() {
        float k = 0.34 * lente; vec2 p = storta(u, k); vec2 c = u - 0.5; float bordo = dot(c, c) * 4.0;
        float ab = (0.0012 + 0.004 * sotto + 0.005 * male) * lente * bordo; vec2 dd = c * ab * 2.0;
        vec3 col = vec3(texture2D(t, p + dd).r, texture2D(t, p).g, texture2D(t, p - dd).b);
        float sf = sotto * smoothstep(0.08, 0.6, bordo) + male * 0.5; if (sf > 0.02) { vec3 s = vec3(0.0); for (int i = 0; i < 8; i++) { float a = float(i) * 0.785 + h(u + tempo) * 0.7; s += texture2D(t, p + vec2(cos(a), sin(a) * asp) * 0.009 * sf).rgb; } col = mix(col, s / 8.0, min(1.0, sf * 1.4)); }
        col = col * espo + texture2D(b, p).rgb * 0.16;
        if (scia > 0.0) col = mix(col, texture2D(resto, u).rgb * 1.2, scia);
        col += vec3(1.0, 0.99, 0.95) * lampo * 6.0;
        float g = dot(col, vec3(0.3, 0.55, 0.15)); col = mix(col, vec3(g), clamp(grigio + 0.12, 0.0, 1.0));
        col = film(col); col = pow(col, vec3(0.4545)); col = mix(col, col * col * (3.0 - 2.0 * col), 0.22);
        float n = h(floor(u / px / 1.5) * 0.013 + fract(tempo) * 7.0) - 0.5, buio = 1.0 - dot(col, vec3(0.33)); col += n * (0.03 + 0.075 * buio * buio) * grana;
        col *= 1.0 - smoothstep(0.35, 1.9, bordo) * (0.55 + 0.5 * sotto) * (0.4 + 0.6 * lente);
        col.r += male * 0.10 * smoothstep(0.2, 1.4, bordo); col.gb *= 1.0 - male * 0.45 * smoothstep(0.15, 1.3, bordo);
        gl_FragColor = vec4(col * (1.0 - nero), 1.0);
      }` });
  }
  misura(w: number, h: number) { this.rt.setSize(w, h); const a = Math.max(2, w >> 2), b = Math.max(2, h >> 2); this.a.setSize(a, b); this.b.setSize(a, b); this.m.uniforms.asp.value = w / h; this.m.uniforms.px.value.set(1 / w, 1 / h); }
  /** Congela quello che si vede adesso: l'immagine che resta negli occhi dopo una granata stordente. */
  private rest?: T.WebGLRenderTarget; ferma() { this.rest ??= new T.WebGLRenderTarget(256, 144, { type: T.HalfFloatType, depthBuffer: false }); this.passo(this.rest, this.luce, { t: this.rt.texture, e: 1, p: new T.Vector2(0.004, 0.004) }); this.m.uniforms.resto.value = this.rest.texture; }
  private passo(d: T.WebGLRenderTarget | null, m: T.ShaderMaterial, u: Record<string, unknown>) { for (const k in u) m.uniforms[k].value = u[k]; this.q.material = m; this.r.setRenderTarget(d); this.q.render(this.r); }
  fine() { const w = 1 / this.a.width, h = 1 / this.a.height; this.passo(this.a, this.luce, { t: this.rt.texture, e: this.m.uniforms.espo.value, p: new T.Vector2(w * 0.5, h * 0.5) }); for (const s of [1, 2.2]) { this.passo(this.b, this.sfoca, { t: this.a.texture, d: new T.Vector2(w * s, 0) }); this.passo(this.a, this.sfoca, { t: this.b.texture, d: new T.Vector2(0, h * s) }); } this.passo(null, this.m, { t: this.rt.texture, b: this.a.texture }); }
}
