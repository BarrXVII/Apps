// Le mosse nuove: Drago di fulmini, Meteora, Gelo. Ognuna ha inizia() e passo(t, dt) → true quando è finita.
import * as THREE from 'three';
import { alt, base, comuni, fossi, MAXB, RUMORE } from './terra.js';
import { standard } from './luce.js';
import { Mano } from './eroe.js';
import { posa } from './mani.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), R = () => Math.random() - 0.5, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };

/** Saette e raggi low poly: un'asta spezzata a quattro facce, appuntita, con un alone morbido intorno. */
export class Saette {
  constructor(scene, cam) {
    const N = 13, vs = 'attribute vec3 aO;varying vec3 vP;varying vec2 vU;uniform float uK;void main(){vU=uv;vec4 p=viewMatrix*vec4(position+aO*uK,1.);vP=p.xyz;gl_Position=projectionMatrix*p;}';
    this.cam = cam; this.N = N; this.i = 0; this.s = Array.from({ length: 18 }, () => {
      const geo = (lati, chiuso) => { const g = new THREE.BufferGeometry(), ix = [], uv = []; for (let i = 0; i < N; i++) for (let k = 0; k < lati; k++) uv.push(i / (N - 1), k * 2 - 1); for (let i = 0; i < N - 1; i++) for (let k = 0; k < (chiuso ? lati : 1); k++) { const a = i * lati + k, b = i * lati + (k + 1) % lati; ix.push(a, b, a + lati, a + lati, b, b + lati); } for (const n of ['position', 'aO']) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(N * lati * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; };
      const u = { uK: { value: 0 }, uC: { value: new THREE.Color() } }, mesh = (g, o) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: u, vertexShader: vs, ...o })); m.frustumCulled = false; m.visible = false; scene.add(m); return m; };
      const asta = mesh(geo(4, true), { fragmentShader: 'varying vec3 vP;uniform vec3 uC;void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));if(n.z<0.)n=-n;float l=clamp(.45+.4*n.y-.45*n.x,0.,1.)*smoothstep(.05,.35,n.z);gl_FragColor=vec4(mix(uC*.75,uC*.55+vec3(1.7),l*l),1.);}' });
      const alone = mesh(geo(2, false), { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fragmentShader: 'varying vec2 vU;uniform float uK;uniform vec3 uC;void main(){float y=1.-abs(vU.y);gl_FragColor=vec4(uC*y*y*y*.75*uK*smoothstep(0.,.08,vU.x)*smoothstep(1.,.92,vU.x),1.);}' }); alone.renderOrder = 7;
      return { asta, alone, u, vita: 0 }; });
  }
  lancia(a, b, w = 0.5, vita = 0.3, c = [0.3, 0.75, 2], rami = 2, sp = 0.13) {
    const N = this.N, s = this.s[this.i = (this.i + 1) % this.s.length], p = [], l = a.distanceTo(b), d = b.clone().sub(a), u = V(0, 0, 0), k = V(0, 0, 0), h = V(0, 0, 0);
    for (let i = 0; i < N; i++) { const t = i / (N - 1), f = l * sp * Math.sin(Math.PI * t) * 0.8; p.push(a.clone().addScaledVector(d, t).add(V(R() * f, R() * f * 0.5, R() * f))); }
    const A = s.asta.geometry.attributes, B = s.alone.geometry.attributes;
    p.forEach((o, i) => { const t = i / (N - 1), punta = Math.min(1, t * 5, (1 - t) * 9), r = w * 0.3 * punta * (0.75 + Math.random() * 0.5);
      u.copy(p[Math.min(N - 1, i + 1)]).sub(p[Math.max(0, i - 1)]).normalize(); k.copy(this.cam.position).sub(o).cross(u); if (k.lengthSq() < 1e-8) k.set(1, 0, 0); k.normalize(); h.crossVectors(u, k);
      for (let q = 0; q < 4; q++) { const n = q * Math.PI / 2 + 0.5, x = Math.cos(n) * r, y = Math.sin(n) * r, j = i * 4 + q; A.position.setXYZ(j, o.x, o.y, o.z); A.aO.setXYZ(j, k.x * x + h.x * y, k.y * x + h.y * y, k.z * x + h.z * y); }
      for (const q of [0, 1]) { const x = (q * 2 - 1) * w * 1.15, j = i * 2 + q; B.position.setXYZ(j, o.x, o.y, o.z); B.aO.setXYZ(j, k.x * x, k.y * x, k.z * x); } });
    for (const g of [A, B]) g.position.needsUpdate = g.aO.needsUpdate = true;
    s.vita = s.tot = vita; s.asta.visible = s.alone.visible = true; s.u.uC.value.setRGB(...c); s.u.uK.value = 1;
    for (let i = 0; i < rami; i++) { const o = p[2 + Math.random() * (N - 6) | 0]; this.lancia(o, o.clone().add(V(R() * l * 0.5, -Math.random() * l * 0.28, R() * l * 0.5)), w * 0.55, vita * 0.8, c, 0, 0.2); }
  }
  /** Si assottigliano fino a sparire, invece di sbiadire. */
  passo(dt) { for (const s of this.s) if (s.vita > 0) { s.vita -= dt; const k = Math.max(0, s.vita / s.tot); s.u.uK.value = Math.min(1, k * 1.8) * (0.85 + 0.15 * Math.sin(s.vita * 70)); s.asta.visible = s.alone.visible = s.vita > 0; } }
}

export function creaPoteri(X) {
  const { scene, fumo, suono, ogg, gente, io, eroe, P, um, saette, onda, scuoti, avanti, destra, dici, forza, leggero } = X, SD = {}, SM = {}, SG = {}; // ogni mossa ha il suo stato: due possono andare insieme
  const bersaglio = d => { const p = V(io.x, 0, io.z).addScaledVector(avanti(), d); p.y = base(p.x, p.z); return p; };
  const bianco = (q, c) => { P.uBN.value = q; if (c) P.uTieni.value.set(...c, 1); };
  const lampo = (r, g, b, a) => P.uLampo.value.set(r, g, b, a * forza);

  /* ---------------- Drago ---------------- */
  const N = 78, K = 14, drago = new THREE.Group(); drago.visible = false; scene.add(drago);
  const cg = new THREE.BufferGeometry(); { const ix = [], uv = []; for (let i = 0; i < N; i++) for (let j = 0; j <= K; j++) { uv.push(j / K, i / N); if (i < N - 1 && j < K) { const a = i * (K + 1) + j; ix.push(a, a + 1, a + K + 1, a + 1, a + K + 2, a + K + 1); } } cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * (K + 1) * 3), 3)); cg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * (K + 1) * 3), 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); cg.setIndex(ix); }
  const uOr = { value: 0 }, pelleD = (corpo) => new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { uT: comuni.uT, uOr: uOr }, vertexShader: `varying vec2 vU;varying vec3 vN,vP,vO;void main(){vU=uv;vO=position;vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec2 vU;varying vec3 vN,vP,vO;uniform float uT,uOr;${RUMORE}
    void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float f=pow(1.-max(dot(n,normalize(-vP)),0.),2.2),l=n.y*.5+.5;
    ${corpo ? `vec2 q=vec2(vU.x*18.,vU.y*150.);q.x+=.5*mod(floor(q.y),2.);vec2 g=fract(q)-vec2(.5,0.);float sq=length(g*vec2(1.,.75));float o=smoothstep(.62,.45,sq);float ve=smoothstep(.32,.2,abs(vU.x-.75));
    vec3 c=mix(vec3(.02,.05,.13),vec3(.07,.3,.55),o*l);c=mix(c,vec3(.62,.42,.13)*(.35+.65*step(.18,fract(vU.y*75.)))*(.4+l),ve);
    float e=1.-smoothstep(0.,.1,abs(fbm(vec2(vU.x*7.,vU.y*34.-uT*3.))-.48));c+=vec3(.12,.6,1.5)*e*(1.-ve*.6);` : `vec3 c=mix(vec3(.02,.06,.15),vec3(.1,.38,.62),l*(.6+.6*vn(vO.xy*9.+vO.z*7.)));float e=1.-smoothstep(0.,.08,abs(fbm(vO.xz*2.4+vO.y*3.-uT*1.4)-.48));c+=vec3(.12,.6,1.5)*e;`}
    c+=vec3(.1,.42,.95)*f*.8;c=mix(c,vec3(c.b*1.15+c.r*.4,c.b*.62+c.r*.3,c.r*.35+c.g*.12),uOr);gl_FragColor=vec4(c,1.);}` });
  const corpo = new THREE.Mesh(cg, pelleD(true)); corpo.frustumCulled = false; drago.add(corpo);
  const oro = new THREE.MeshLambertMaterial({ color: 0xf2c860, emissive: 0x7a5418 }), luceB = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 2.4, 3.6) }), pe = pelleD(false), testa = new THREE.Group(), masc = new THREE.Group(); drago.add(testa);
  { const m = (g, ma, x, y, z, p = testa, r = [0, 0, 0], s = [1, 1, 1]) => { const o = new THREE.Mesh(g, ma); o.position.set(x, y, z); o.rotation.set(...r); o.scale.set(...s); o.frustumCulled = false; p.add(o); return o; }, sf = new THREE.SphereGeometry(1, 20, 14), cn = new THREE.ConeGeometry(1, 1, 8).translate(0, 0.5, 0);
    m(sf, pe, 0, 0.1, 0, testa, [0, 0, 0], [0.95, 0.82, 1.15]); m(sf, pe, 0, 0.12, 1.25, testa, [0.08, 0, 0], [0.56, 0.42, 1.15]); m(sf, pe, 0, 0.3, 2.15, testa, [0, 0, 0], [0.46, 0.3, 0.36]); testa.add(masc); masc.position.set(0, -0.25, 0.35); m(sf, pe, 0, -0.12, 0.85, masc, [0, 0, 0], [0.48, 0.22, 1.1]); m(sf, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 1.8, 3) }), 0, 0.02, 0.6, masc, [0, 0, 0], [0.3, 0.1, 0.8]);
    for (const s of [-1, 1]) { m(sf, luceB, s * 0.62, 0.44, 0.72, testa, [0, s * 0.5, s * 0.35], [0.2, 0.12, 0.26]); m(cn, pe, s * 0.62, 0.62, 0.35, testa, [1.25, 0, s * 0.3], [0.2, 0.95, 0.14]); let q = V(s * 0.45, 0.7, -0.35), a = -0.75; for (let i = 0; i < 5; i++) { const w = 0.2 - i * 0.032, h = 0.62; m(new THREE.CylinderGeometry(w * 0.82, w, h, 8).translate(0, h / 2, 0), oro, q.x, q.y, q.z, testa, [a, 0, -s * 0.3]); q = q.clone().add(V(s * 0.18, Math.cos(a) * h * 0.93, Math.sin(a) * h * 0.93)); a -= i < 3 ? 0.22 : -0.4; } m(cn, oro, s * 0.62 + s * 0.35, 1.35, -1.1, testa, [-0.4, 0, -s * 0.7], [0.09, 0.7, 0.09]);
      for (let i = 0; i < 5; i++) { m(cn, oro, s * (0.42 - i * 0.02), -0.12, 1.05 + i * 0.27, testa, [Math.PI, 0, 0], [0.06, 0.24 + (i === 3 ? 0.22 : 0), 0.06]); m(cn, oro, s * (0.36 - i * 0.02), 0.02, 0.7 + i * 0.26, masc, [0, 0, 0], [0.05, 0.2 + (i === 4 ? 0.18 : 0), 0.05]); }
      for (let i = 0; i < 9; i++) m(cn, i % 2 ? luceB : oro, s * (0.55 + (i % 3) * 0.16), 0.5 - i * 0.14, -0.35 - (i % 3) * 0.2, testa, [-1.75 - (i % 3) * 0.12, 0, -s * (0.25 + i * 0.05)], [0.13, 1.5 + (i % 3) * 0.45, 0.07]);
      const c = new THREE.CatmullRomCurve3([V(s * 0.35, 0.2, 2.2), V(s * 1.1, 0.5, 2.6), V(s * 1.9, 0.1, 1.6), V(s * 2.1, 0.6, 0), V(s * 2.7, 0.2, -1.7)]); m(new THREE.TubeGeometry(c, 26, 0.045, 6), luceB, 0, 0, 0); }
    testa.scale.setScalar(2.9); }
  const pinne = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1, 5).scale(0.36, 1, 1.25).translate(0, 0.5, 0), oro, N); pinne.frustumCulled = false; drago.add(pinne);
  const raggioD = u => 2.3 * (u < 0.07 ? 0.78 + u * 3.2 : 1) * Math.pow(1 - u, 0.55) + 0.03;
  function posaDrago(s) { // s: metri percorsi dalla testa
    const T = SD.tab, L = SD.lun, at = (d, o) => { const x = cl(d / L) * (T.length - 1), i = Math.min(T.length - 2, x | 0); return o.lerpVectors(T[i], T[i + 1], x - i); }, a = V(0, 0, 0), b = V(0, 0, 0), t = V(0, 0, 0), l = V(0, 0, 0), u = V(0, 0, 0), M = new THREE.Matrix4(), p = cg.attributes.position, n = cg.attributes.normal, passo = 1.02;
    for (let i = 0; i < N; i++) { const d = s - i * passo; at(d, a); at(d + 0.6, b); t.copy(b).sub(a); if (t.lengthSq() < 1e-6) t.set(0, -1, 0.01); t.normalize(); l.crossVectors(V(0, 1, 0.02), t).normalize(); u.crossVectors(t, l); const w = Math.sin(i * 0.33 - comuni.uT.value * 5) * 0.35 * Math.min(1, i / 8); a.addScaledVector(l, w); const r = d <= 0 || d >= L ? 0.001 : raggioD(i / N);
      for (let j = 0; j <= K; j++) { const q = j / K * 6.2832, x = Math.cos(q), y = Math.sin(q), k = i * (K + 1) + j; p.setXYZ(k, a.x + (l.x * x + u.x * y) * r, a.y + (l.y * x + u.y * y) * r, a.z + (l.z * x + u.z * y) * r); n.setXYZ(k, l.x * x + u.x * y, l.y * x + u.y * y, l.z * x + u.z * y); }
      const z = u.clone().addScaledVector(t, -0.75).normalize(), h = r < 0.01 ? 0.0001 : 0.55 + r * 0.75; M.makeBasis(l, z, V(0, 0, 0).crossVectors(l, z)).scale(V(h * 0.8, h, h * 0.8)).setPosition(a.x + u.x * r * 0.85, a.y + u.y * r * 0.85, a.z + u.z * r * 0.85); pinne.setMatrixAt(i, M);
      if (i === 0) { testa.position.copy(a).addScaledVector(t, 1.4); testa.up.copy(u); testa.lookAt(a.clone().addScaledVector(t, 10)); testa.visible = d > 1 && d < L; } }
    p.needsUpdate = n.needsUpdate = pinne.instanceMatrix.needsUpdate = true;
  }
  const mDrago = {
    inizia(o = {}) {
      uOr.value = o.oro ? 1 : 0; SD.b = bersaglio(34); SD.f = 0; SD.pross = 0.5; SD.colpi = 0; SD.colp = false; eroe.posa = 'alza'; suono.tuono(0.5); um.y = 1; const f = avanti(), d = destra(), q = (r, u, w) => V(io.x, base(io.x, io.z) + u, io.z).addScaledVector(d, r).addScaledVector(f, w), b = SD.b;
      const c = new THREE.CatmullRomCurve3([q(-16, 74, 58), q(-20, 44, 46), q(-14, 24, 33), q(3, 14, 21), q(17, 17, 29), q(17, 24, 46), q(0, 27, 54), q(-15, 21, 42), q(-11, 13, 27), q(4, 17, 19), q(12, 30, 27), q(5, 40, 36), b.clone().add(V(0, 24, 0)).addScaledVector(f, 1), b.clone().add(V(0, -7, 0))], false, 'centripetal');
      SD.tab = c.getSpacedPoints(420); SD.lun = c.getLength(); X.mira(q(0, 22, 40), 0.7);
    },
    passo(t, dt) {
      comuni.uFl.value = Math.max(0, comuni.uFl.value - dt * 4.5); const v = SD.v || (SD.v = V(0, 0, 0));
      if (t > SD.pross && t < 5.6) { // fulmini intorno
        SD.pross = t + 0.32 + Math.random() * 0.45; const a = Math.random() * 6.28, r = 9 + Math.random() * 17, p = SD.b.clone().add(V(Math.cos(a) * r, 0, Math.sin(a) * r)); p.y = alt(p.x, p.z); saette.lancia(p.clone().add(V(R() * 22, 62, R() * 22)), p, 0.75, 0.34, undefined, 2); comuni.uFl.value = 0.8 * forza + 0.2; fumo.scintille(p, 26, 9, [0.6, 1.3, 2.4], 0.2); fumo.polvere(p, 4, 0.8, [0.4, 0.42, 0.5]); suono.tuono(0.35 + Math.random() * 0.3); scuoti(0.22); if (SD.colpi++ % 2 === 0) { ogg.travolgi(p, 1.2); gente.spavento(p, 22); }
      }
      if (t > 1) { if (!SD.f) { SD.f = 1; drago.visible = true; suono.ruggito(); bianco(1, [0.25, 0.65, 0.9]); lampo(0.75, 0.9, 1, 0.8); gente.spavento(SD.b, 60); }
        const q = cl((t - 1) / 4.35), s = SD.lun * (q * 0.72 + 0.28 * q * q * q * q) + (t > 5.35 ? (t - 5.35) * 60 : 0); posaDrago(Math.min(s, SD.lun + 60)); masc.rotation.x = 0.28 + 0.3 * Math.sin(t * 2.4) ** 2 + 0.4 * ss(4.2, 4.8, t); v.copy(testa.position); X.mira(v, t < 5.3 ? 0.82 : 0.35);
        if (t > 1.7 && !SD.colp) bianco(1 - ss(1.7, 2.3, t));
        if (testa.visible) { if (Math.random() < 0.75) fumo.scintille(v, 2, 3, [0.5, 1.4, 2.6], 0.26); if (Math.random() < dt * 14) { const k = SD.tab[Math.max(0, (cl(s / SD.lun) * 419 | 0) - (Math.random() * 60 | 0))]; saette.lancia(k, k.clone().add(V(R() * 9, R() * 9, R() * 9)), 0.16, 0.22, undefined, 0, 0.3); } } }
      if (t > 3.1 && SD.f === 1) { SD.f = 2; suono.ruggito(1.25); }
      if (t > 5.35 && !SD.colp) { SD.colp = true; X.ferma(0.16); bianco(1, [0.25, 0.65, 0.9]); P.uNeg.value = calmo(1); lampo(0.8, 0.95, 1, 0); suono.impatto(); scuoti(1); eroe.posa = 'fermo'; onda(SD.b, 1); ogg.travolgi(SD.b, 11); gente.travolgi(SD.b, 15, 11); gente.spavento(SD.b, 70); X.anello(SD.b, [0.6, 1.5, 3], 42); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; saette.lancia(SD.b.clone().add(V(0, 26, 0)), SD.b.clone().add(V(Math.cos(a) * 13, 0, Math.sin(a) * 13)), 0.6, 0.75, undefined, 0); } fumo.scintille(SD.b, leggero ? 180 : 320, 30, [0.6, 1.5, 3], 0.42); for (let i = 0; i < 34; i++) { const a = Math.random() * 6.28; fumo.nasci(SD.b.x, SD.b.y + 1, SD.b.z, V(Math.cos(a) * 15, 2 + Math.random() * 7, Math.sin(a) * 15), [0.42, 0.5, 0.65], 2.8, 3, 9, 0, 0.7, -0.2, 1.5); } fossa(SD.b, 7, 1.7, 0); }
      if (SD.colp) { const s = t - 5.35; if (s > 0.12) P.uNeg.value = 0; bianco(1 - ss(0.7, 1.3, s)); if (s < 2 && Math.random() < dt * 16) { const a = Math.random() * 6.28, r = Math.random() * 10, p = SD.b.clone().add(V(Math.cos(a) * r, 0.2, Math.sin(a) * r)); p.y = alt(p.x, p.z) + 0.2; saette.lancia(p, p.clone().add(V(R() * 5, Math.random() * 3, R() * 5)), 0.12, 0.25, undefined, 0, 0.35); } if (s > 1.5) { um.y = 0; X.mira(null); } if (s > 1.6) drago.visible = false; }
      return t > 7.6;
    }, fine() { drago.visible = false; uOr.value = 0; um.y = 0; comuni.uFl.value = 0; }
  };
  const calmo = x => forza < 1 ? 0 : x;
  let nf = 0; function fossa(p, r, d, caldo) { fossi.uCr.value[nf++ % MAXB].set(p.x, p.z, r, d); comuni.uBr.value = caldo; }

  /* ---------------- Meteora ---------------- */
  const met = new THREE.Group(); met.visible = false; scene.add(met);
  const mg = new THREE.IcosahedronGeometry(1, 5); { const p = mg.attributes.position, v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const h = 1 + 0.1 * Math.sin(v.x * 5 + v.y * 3) * Math.cos(v.z * 6) + 0.06 * Math.sin(v.y * 13 + v.x * 7) * Math.sin(v.z * 11) - 0.09 * Math.max(0, Math.sin(v.x * 7.3 + 2) * Math.sin(v.y * 6.1) * Math.sin(v.z * 7.7)); v.multiplyScalar(h); p.setXYZ(i, v.x, v.y, v.z); } mg.computeVertexNormals(); }
  const uFr = { value: 0 }, roccia = new THREE.Mesh(mg, new THREE.ShaderMaterial({ uniforms: { uT: comuni.uT, uFr }, vertexShader: 'varying vec3 vN,vP,vO;void main(){vO=position;vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*p;}', fragmentShader: `varying vec3 vN,vP,vO;uniform float uT,uFr;${RUMORE}
    void main(){vec3 n=normalize(vN);vec2 a=vO.xy*1.25+vO.z*.8,b=vO.zy*1.25-vO.x*.7;float r=fbm(a*2.),k=abs(fbm(a+fbm(b)*1.3)-.49),j=abs(fbm(b*2.1+3.)-.49);float cr=1.-smoothstep(0.,.075,k),c2=1.-smoothstep(0.,.045,j);float l=max(dot(n,normalize(vec3(.3,.8,.4))),0.);
    vec3 c=mix(vec3(.035,.02,.025),vec3(.24,.13,.1),r*l+.1);c+=vec3(2.6,.75,.09)*cr*(.7+.5*sin(uT*4.+r*12.))+vec3(2.4,.5,.05)*c2*.8;c+=vec3(1.1,.24,.03)*pow(1.-max(dot(n,normalize(-vP)),0.),3.);c=mix(c,vec3(c.b*.6+c.r*.28,c.r*.7+.05,c.r*1.05+.12+l*.2),uFr);gl_FragColor=vec4(c,1.);}` })); met.add(roccia);
  const fiamma = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 40), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: comuni.uT, uFr }, vertexShader: `varying vec3 vN,vP;varying float vC;varying vec2 vU;uniform float uT;void main(){vec3 p=position;float c=max(0.,-p.z);vC=c;vU=uv;float k=c*c;p.xy*=1.16+c*.25-k*.55+.09*sin(uT*19.+p.z*9.+p.x*5.)*c;p.z=p.z*(1.15+k*4.6);vec4 q=modelViewMatrix*vec4(p,1.);vP=q.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*q;}`, fragmentShader: `varying vec3 vN,vP;varying float vC;varying vec2 vU;uniform float uT,uFr;${RUMORE} void main(){float f=abs(dot(normalize(vN),normalize(-vP)));float n=fbm(vec2(vU.x*14.,vC*4.-uT*6.));float a=smoothstep(.25,.75,n+.35-vC*.35)*smoothstep(0.,.5,f);vec3 c=mix(vec3(2.6,1.7,.6),vec3(1.7,.3,.03),smoothstep(0.,.8,vC));c=mix(c,vec3(c.b*.8+.2,c.g*.9+.3,c.r*.95),uFr);gl_FragColor=vec4(c*a*.7*(.05+.95*smoothstep(0.,.45,vC)),1.);}` })); fiamma.renderOrder = 4; met.add(fiamma);
  const tinta = c => SM.gh ? (c[0] < 0.4 ? [0.6, 0.78, 0.9] : [c[2] * 0.6 + 0.25, c[0] * 0.5 + 0.15, c[0] * 0.85]) : c;
  const mMet = {
    inizia(o = {}) { SM.gh = !!o.ghiaccio; uFr.value = SM.gh ? 1 : 0; SM.b = bersaglio(38); SM.da = SM.b.clone().add(V(0, 118, 0)).addScaledVector(destra(), 46).addScaledVector(avanti(), 74); SM.colp = false; SM.pross = 0.9; SM.f = 0; if (SM.gh) um.w = 1; else um.z = 1; eroe.posa = 'alza'; suono.minaccia(4.3); met.visible = true; met.position.copy(SM.da); X.mira(SM.b.clone().add(V(0, 34, 0)), 0.8); gente.spavento(SM.b, 90); },
    passo(t, dt) {
      const q = cl((t - 0.8) / 3.5), k = q * q * (0.55 + 0.45 * q), R0 = 12, g = met.position.lerpVectors(SM.da, SM.b, k); comuni.uDir.value.copy(g).sub(V(io.x, io.y + 2, io.z)).normalize();
      if (!SM.colp) {
        met.scale.setScalar(R0 * (0.5 + 0.5 * ss(0, 1.4, t))); met.lookAt(SM.b); roccia.rotation.x += dt * 1.5; roccia.rotation.y += dt; X.mira(g.clone().lerp(SM.b, 0.22), 0.85); scuoti(dt * (0.25 + q * 2.2)); P.uLinee.value = ss(0.55, 1, q) * 0.5;
        for (let i = 0; i < 3; i++) fumo.nasci(g.x + R() * 7, g.y + R() * 7, g.z + R() * 7, SM.da.clone().sub(SM.b).normalize().multiplyScalar(9).add(V(R() * 5, R() * 5, R() * 5)), i ? tinta([2, 0.6, 0.08]) : tinta([0.12, 0.08, 0.08]), 1.7, 3, 8, i ? 1 : 0, 0.5, 0, 0.5);
        if (Math.random() < dt * 24) { const o = V(io.x + R() * 34, 0, io.z).addScaledVector(avanti(), Math.random() * 30); o.y = base(o.x, o.z) + Math.random() * 7; fumo.nasci(o.x, o.y, o.z, V(R() * 2, 1.5 + Math.random() * 2, R() * 2), tinta([2.2, 0.8, 0.12]), 2, 0.13, 0.03, 1, 1, 0, 0.3); }
        if (t > SM.pross && t < 3.9) { SM.pross = t + 0.42; const a = Math.random() * 6.28, r = 12 + Math.random() * 18, p = SM.b.clone().add(V(Math.cos(a) * r, 0, Math.sin(a) * r)); p.y = alt(p.x, p.z); saette.lancia(p.clone().add(V(16, 44, 26)), p, 0.9, 0.42, tinta([2.4, 0.7, 0.08]), 0, 0.012); fumo.scintille(p, 34, 11, tinta([2.6, 1, 0.15]), 0.3); for (let i = 0; i < 6; i++) fumo.nasci(p.x, p.y + 0.5, p.z, V(R() * 6, 2 + Math.random() * 5, R() * 6), i < 3 ? tinta([2.4, 0.8, 0.1]) : tinta([0.2, 0.16, 0.15]), 1.3, 1.2, 4, +(i < 3), 0.7, 0, 1.4); ogg.travolgi(p, 1.4); gente.travolgi(p, 3, 7); suono.crollo(0.6); scuoti(0.25); }
        if (t > 3.55) { X.lento(0.42); bianco(ss(3.55, 3.7, t), SM.gh ? [0.25, 0.62, 0.95] : [0.95, 0.35, 0.07]); }
        if (q >= 1) { SM.colp = true; SM.ti = t; X.ferma(0.22); X.lento(1); P.uNeg.value = calmo(1); P.uLinee.value = 0; suono.impatto(1.3); scuoti(1); met.visible = false; onda(SM.b, 1.4); fossa(SM.b, 12.5, SM.gh ? 2.6 : 4.3, SM.gh ? 0 : 1); X.anello(SM.b, tinta([3, 1.1, 0.25]), 62); X.anello(SM.b, tinta([2.4, 0.5, 0.1]), 38); ogg.travolgi(SM.b, 15); gente.travolgi(SM.b, 24, 14); fumo.scintille(SM.b.clone().add(V(0, 1, 0)), leggero ? 220 : 420, 36, tinta([3, 1.2, 0.2]), 0.55); eroe.posa = 'lancia';
          for (let i = 0; i < (leggero ? 60 : 110); i++) { const a = Math.random() * 6.28, c = i < 45, h = Math.random(); fumo.nasci(SM.b.x + R() * 6, SM.b.y + 1 + h * 4, SM.b.z + R() * 6, c ? V(Math.cos(a) * (18 + h * 8), 1.5 + h * 3, Math.sin(a) * (18 + h * 8)) : V(Math.cos(a) * 3.5, 9 + h * 17, Math.sin(a) * 3.5), i % 3 === 0 ? tinta([1.7, 0.5, 0.08]) : tinta([0.2, 0.14, 0.13]), 3 + h * 2.4, 3, 11, i % 3 === 0 ? 1 : 0, 0.75, -0.3, c ? 1.5 : 0.9); } } }
      else { const s = t - SM.ti; if (s > 0.1) P.uNeg.value = 0; if (SM.f === 0 && s > 0.05) { SM.f = 1; lampo(...(SM.gh ? [0.8, 0.95, 1] : [1, 0.86, 0.62]), 1); } bianco(1 - ss(0.35, 1.1, s)); X.mira(SM.b.clone().add(V(0, 9 * ss(0, 1.4, s), 0)), 0.55 * (1 - ss(2, 3, s))); if (!SM.gh) comuni.uBr.value = 1.25 * (1 - s * 0.05); if (s > 1.4) eroe.posa = 'fermo'; if (s < 3.4 && Math.random() < dt * 26) { const a = Math.random() * 6.28, r = Math.random() * 9; fumo.nasci(SM.b.x + Math.cos(a) * r, SM.b.y - 2 + Math.random(), SM.b.z + Math.sin(a) * r, V(R(), 3 + Math.random() * 4, R()), Math.random() < 0.6 ? tinta([2.2, 0.7, 0.09]) : tinta([0.18, 0.14, 0.14]), 1.9, 0.8, 3.4, +(Math.random() < 0.6), 0.55, 0, 0.4); } if (s > 2.2) { um.z = 0; X.mira(null); } return s > 3.6; }
      return false;
    }, fine() { met.visible = false; um.z = 0; P.uLinee.value = 0; X.lento(1); }
  };

  /* ---------------- Gelo ---------------- */
  const NC = leggero ? 130 : 210, cr = new THREE.InstancedMesh(new THREE.LatheGeometry([[1, 0], [0.86, 0.66], [0, 1]].map(a => new THREE.Vector2(...a)), 6).toNonIndexed(), new THREE.ShaderMaterial({ transparent: true, side: THREE.FrontSide, uniforms: { uT: comuni.uT }, vertexShader: 'varying vec3 vP,vO;varying float vH;void main(){vO=position;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vH=position.y;vP=(viewMatrix*w).xyz;gl_Position=projectionMatrix*vec4(vP,1.);}', fragmentShader: `varying vec3 vP,vO;varying float vH;uniform float uT;${RUMORE}
    void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP))),v=normalize(-vP);float f=pow(1.-max(dot(n,v),0.),1.6);vec3 r=reflect(-v,n);float l=.5+.5*n.y;float in1=fbm(vO.xz*3.+vO.y*vec2(2.,5.)-v.xy*1.4);
    vec3 c=mix(vec3(.03,.2,.42),vec3(.35,.82,1.),l*.7+in1*.35);c+=vec3(.75,1.05,1.2)*f*.9+vec3(1.6)*pow(max(dot(r,normalize(vec3(.4,.75,.4))),0.),22.);c+=vec3(.5,.9,1.1)*(1.-smoothstep(0.,.05,abs(in1-.5)))*.45;c+=vec3(.6,.75,.8)*smoothstep(.62,1.,vH)*.5;gl_FragColor=vec4(c,.82+.18*f);}` }), NC); cr.frustumCulled = false; cr.visible = false; scene.add(cr);
  const mGelo = {
    inizia(o = {}) {
      const f = avanti(), d = destra(), D = o.d || 30; SG.f0 = f; SG.d0 = d; SG.b = bersaglio(D); SG.colp = false; SG.fio = false; SG.c = []; um.w = 1; eroe.posa = 'lancia'; suono.gelo(); X.mira(SG.b.clone().add(V(0, 9, 0)), 0.35); bianco(1, [0.25, 0.62, 0.95]); lampo(0.8, 0.95, 1, 0.7);
      const pt = (fw, lt, h, r, incl, dir, t0) => { const p = V(io.x, 0, io.z).addScaledVector(f, fw).addScaledVector(d, lt); p.y = alt(p.x, p.z) - 0.4; SG.c.push({ p, h, r, q: new THREE.Quaternion().setFromAxisAngle(V(dir.z, 0, -dir.x).normalize(), incl).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.random() * 6)), t0 }); };
      for (let i = 0; i < 26; i++) { const g = i < 5 ? 0 : i < 13 ? 1 : 2, a = i * 2.4, dir = f.clone().multiplyScalar(Math.cos(a)).addScaledVector(d, Math.sin(a)), r = [0.6, 2.4, 4.6][g]; pt(D + Math.cos(a) * r, Math.sin(a) * r, [22, 16, 10][g] * (0.8 + Math.random() * 0.4), [1.7, 1.25, 0.95][g], [0.06, 0.36, 0.78][g], dir, 2.15 + g * 0.13 + Math.random() * 0.1); }
      while (SG.c.length < NC) { const fw = 4.5 + Math.pow(Math.random(), 0.75) * 32, w = 2.2 + fw * 0.3, l = R() * 2 * w, e = Math.abs(l) / w, dir = d.clone().multiplyScalar(l < 0 ? -1 : 1).addScaledVector(f, 0.7).normalize(); pt(fw, l, (0.8 + Math.random() * 1.5 + e * 1.9) * (0.7 + fw * 0.022), 0.2 + Math.random() * 0.32 + e * 0.15, 0.2 + e * 0.5 + Math.random() * 0.2, dir, 0.55 + fw * 0.045 + Math.random() * 0.12); }
      cr.visible = true; SG.fatti = 0;
    },
    passo(t, dt) {
      const g = comuni.uGh.value, M = new THREE.Matrix4(), s = V(0, 0, 0); if (!SG.colp) { g.set(io.x + SG.f0.x * 14, io.z + SG.f0.z * 14, 3 + 52 * ss(0.1, 2.6, t), Math.min(1, t * 4)); bianco(1 - ss(0.75, 1.5, t)); }
      if (!SG.colp) { SG.c.forEach((c, i) => { const q = t - c.t0; let k = q <= 0 ? 0 : 1 - Math.exp(-q * 11) * Math.cos(q * 17); if (q > 0 && !c.via) { c.via = true; if (i % 3 === 0) { fumo.scintille(c.p.clone().add(V(0, 0.6, 0)), 5, 5, [0.8, 1.5, 1.9], 0.15); suono.cric(Math.min(1, c.h / 9)); } if (i % 5 === 0) fumo.nasci(c.p.x, c.p.y + 0.6, c.p.z, V(R() * 3, 1.4, R() * 3), [0.75, 0.92, 1], 1.5, 0.9, 3.2, 0, 0.5, -0.1, 1); if (c.h > 9) scuoti(0.16); } M.compose(c.p, c.q, s.set(c.r * Math.max(0.0001, Math.min(k, 1.1)), c.h * Math.max(0.0001, k), c.r * Math.max(0.0001, Math.min(k, 1.1)))); cr.setMatrixAt(i, M); }); cr.instanceMatrix.needsUpdate = true; }
      const od = 4 + (t - 0.55) / 0.045; while (SG.fatti < 5 && od > 8 + SG.fatti * 7) { const p = V(io.x, 0, io.z).addScaledVector(SG.f0, 8 + SG.fatti * 7); p.y = base(p.x, p.z); gente.travolgi(p, 3 + SG.fatti, 5); SG.fatti++; scuoti(0.2); }
      if (Math.random() < dt * 55 && t < 6) { const o = V(io.x + R() * 30, 0, io.z + R() * 30).addScaledVector(SG.f0, 12); o.y = base(o.x, o.z) + 3 + Math.random() * 11; fumo.nasci(o.x, o.y, o.z, V(R() * 2 + 1, -1.2, R() * 2), [0.9, 1.1, 1.2], 3.4, 0.1, 0.09, 1, 0.9, 0.05, 0.1); }
      if (t > 2.15 && !SG.fio) { SG.fio = true; suono.fiore(); scuoti(0.55); X.mira(SG.b.clone().add(V(0, 10, 0)), 0.72); X.anello(SG.b, [0.6, 1.6, 2.2], 30); gente.travolgi(SG.b, 8, 8); }
      if (t > 3.7 && !SG.colp) { X.lento(0.25); bianco(ss(3.7, 3.85, t), [0.25, 0.62, 0.95]); }
      if (t > 4.15 && !SG.colp) { SG.colp = true; SG.ti = t; X.lento(1); X.ferma(0.14); suono.vetro(); suono.impatto(0.6); scuoti(0.95); lampo(0.85, 0.97, 1, 0.9); onda(SG.b.clone().add(V(0, 6, 0)), 1); cr.visible = false; eroe.posa = 'fermo'; X.anello(SG.b, [0.8, 1.8, 2.4], 46);
        for (let i = 0; i < 5; i++) { const p = V(io.x, 0, io.z).addScaledVector(SG.f0, 9 + i * 7); ogg.travolgi(p, 3 + i * 1.2); } SG.c.forEach((c, i) => { const u = V(0, 1, 0).applyQuaternion(c.q), n = c.h > 6 ? 13 : 3; for (let k = 0; k < n; k++) { const o = c.p.clone().addScaledVector(u, c.h * Math.random()); fumo.nasci(o.x, o.y, o.z, V(R() * 13, Math.random() * 9, R() * 13), k % 3 ? [0.75, 0.95, 1.05] : [0.8, 1.7, 2.3], 1.2 + Math.random() * 1.3, k % 3 ? 0.32 : 0.24, 0.04, +(k % 3 === 0), 1, 9, 0.5); } }); }
      if (SG.colp) { const q = t - SG.ti; bianco(1 - ss(0.25, 0.9, q)); g.w = 1 - ss(1.4, 3.6, q); if (q > 1.2) { um.w = 0; X.mira(null); } return q > 3.6; }
      return false;
    }, fine() { cr.visible = false; um.w = 0; comuni.uGh.value.w = 0; X.lento(1); }
  };
  /* ---------------- Vortice: un tornado che strappa le case da terra ---------------- */
  const ALTO = 42, SV = { c: V(0, 0, 0) }, imbuto = new THREE.Group(); imbuto.visible = false; scene.add(imbuto);
  const largoV = h => 1.4 + Math.pow(cl(h / ALTO), 1.5) * 15, uVi = { value: 0 };
  for (const [k, vel, op] of [[1, 1, 0.75], [0.72, 1.6, 0.6], [1.35, 0.6, 0.32]]) { const g = new THREE.CylinderGeometry(1, 1, 1, 28, 30, true).translate(0, 0.5, 0), m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: comuni.uT, uVi, uK: { value: V(k, vel, op) } }, vertexShader: `varying vec3 vP,vN;varying vec2 vU;uniform float uT,uVi;uniform vec3 uK;void main(){float h=position.y;vU=vec2(uv.x,h);float r=(1.4+pow(h,1.5)*15.)*uK.x*(.25+.75*uVi);r*=1.+.12*sin(h*18.-uT*7.+uv.x*6.283*2.);vec3 p=vec3(position.x*r,h*${ALTO}.*uVi,position.z*r);p.x+=sin(uT*1.7+h*4.)*3.2*h;p.z+=cos(uT*1.3+h*3.4)*2.6*h;vec4 q=modelViewMatrix*vec4(p,1.);vP=q.xyz;vN=normalMatrix*vec3(position.x,.1,position.z);gl_Position=projectionMatrix*q;}`,
      fragmentShader: `varying vec3 vP,vN;varying vec2 vU;uniform float uT,uVi;uniform vec3 uK;${RUMORE} float gira(float o){float a=(vU.x+o)*6.2832;vec2 c=vec2(cos(a),sin(a));return fbm(c*2.2+vec2(vU.y*9.-uT*1.2,vU.y*3.));}
      void main(){float s=vU.x-uT*.55*uK.y+vU.y*1.6;float a=s*6.2832;vec2 c=vec2(cos(a),sin(a));float n=fbm(c*2.6+vU.y*7.)*.6+fbm(c*7.+vec2(vU.y*24.,-vU.y*11.))*.5;float f=abs(dot(normalize(vN),normalize(-vP)));float l=.5+.5*normalize(vN).y+.3*n;
      vec3 k=mix(vec3(.13,.13,.17),vec3(.62,.6,.62),n*1.05)*(.6+.6*l);k+=vec3(.25,.5,1.)*smoothstep(.72,.95,n)*(.3+.7*step(.93,fract(sin(floor(uT*9.))*43.7)))*1.6;float al=uK.z*smoothstep(.32,.68,n)*smoothstep(0.,.35,f)*smoothstep(1.,.8,vU.y)*uVi;gl_FragColor=vec4(k,al);}` })); m.frustumCulled = false; m.renderOrder = 3; imbuto.add(m); }
  const mVort = {
    inizia(o = {}) { SV.fermo = o.fermo; SV.f0 = avanti(); SV.d0 = destra(); SV.o = V(io.x, 0, io.z); SV.via = false; SV.pross = 0.6; SV.dura = o.dura || 6.4; um.y = 1; imbuto.visible = true; uVi.value = 0; SV.c.copy(bersaglio(o.d || 17)); ogg.vento = { c: SV.c, r: largoV, alto: 30 }; eroe.posa = 'alza'; suono.vento(SV.dura + 0.6); X.mira(SV.c.clone().add(V(0, 11, 0)), 0.45); gente.spavento(SV.c, 60); },
    passo(t, dt) {
      const c = SV.c, vivo = 1 - ss(SV.dura, SV.dura + 0.8, t); uVi.value = ss(0, 1.4, t) * vivo;
      if (!SV.fermo) { const d = 17 + 34 * ss(0.8, SV.dura, t), l = Math.sin(t * 1.5) * 13 * ss(0.8, 2.4, t); c.copy(SV.o).addScaledVector(SV.f0, d).addScaledVector(SV.d0, l); c.y = base(c.x, c.z); } imbuto.position.copy(c);
      if (!SV.via) { if (Math.random() < dt * 14) ogg.rapisci(c, 5.5, 1); X.mira(c.clone().add(V(0, 12, 0)), 0.5); scuoti(dt * (0.7 + uVi.value * 0.8));
        for (let i = 0; i < (leggero ? 4 : 7); i++) { const a = Math.random() * 6.28, r = 2 + Math.random() * 6; fumo.nasci(c.x + Math.cos(a) * r, c.y + 0.4 + Math.random() * 1.6, c.z + Math.sin(a) * r, V(-Math.sin(a) * 13 - Math.cos(a) * 3, 2 + Math.random() * 6, Math.cos(a) * 13 - Math.sin(a) * 3), i % 3 ? [0.5, 0.46, 0.42] : [0.24, 0.42, 0.14], 1.1, i % 3 ? 1.5 : 0.18, i % 3 ? 4.5 : 0.14, 0, 0.5, 0, 0.5); }
        if (t > SV.pross) { SV.pross = t + 0.5 + Math.random() * 0.5; const p = c.clone().add(V(R() * 6, 26 + R() * 10, R() * 6)); saette.lancia(p, p.clone().add(V(R() * 16, -14, R() * 16)), 0.3, 0.3, [0.4, 0.6, 2], 1); comuni.uFl.value = 0.5 * forza; suono.tuono(0.3); gente.travolgi(c, 9, 13); } }
      comuni.uFl.value = Math.max(0, comuni.uFl.value - dt * 3);
      if (t > SV.dura && !SV.via) { SV.via = true; ogg.lascia(15); suono.impatto(0.8); scuoti(0.8); X.anello(c, [1.2, 1.4, 1.8], 44); onda(c.clone().add(V(0, 14, 0)), 1); fumo.polvere(c, 26, 4, [0.6, 0.56, 0.5]); eroe.posa = 'spinge'; }
      if (t > SV.dura + 1.2) { um.y = 0; X.mira(null); eroe.posa = 'fermo'; }
      return t > SV.dura + 3;
    }, fine() { if (!SV.via) ogg.lascia(4); imbuto.visible = false; um.y = 0; comuni.uFl.value = 0; }
  };

  /* ---------------- Fenice: un uccello di fuoco fatto di piume a facce ---------------- */
  const SF = {}, fenice = new THREE.Group(), uAli = { value: 0 }, uFe = { value: 1 }; fenice.visible = false; scene.add(fenice);
  { const pos = [], col = [], ala = [], tri = (a, b, c, k, w) => { for (const p of [a, b, c]) { pos.push(p.x, p.y, p.z); ala.push(w); } col.push(k[0], k[0], k[1]); }, piuma = (b, d, l, w, k0, k1, al, su = V(0, 1, 0)) => { const n = V(0, 0, 0).crossVectors(d, su).normalize().multiplyScalar(w), m = b.clone().addScaledVector(d, l * 0.45), e = b.clone().addScaledVector(d, l), c = m.clone().addScaledVector(su, w * 0.35); const q = (k0 + k1) / 2; tri(b, m.clone().add(n), c, [k0, q], al); tri(m.clone().add(n), e, c, [q, k1], al); tri(e, m.clone().sub(n), c, [q, k1], al); tri(m.clone().sub(n), b, c, [q, k0], al); };
    // guarda verso +z
    const solido = (g, k0, k1) => { const q = g.toNonIndexed ? (g.index ? g.toNonIndexed() : g) : g, a = q.attributes.position; for (let i = 0; i < a.count; i++) { pos.push(a.getX(i), a.getY(i), a.getZ(i)); ala.push(0); col.push(i % 3 ? k0 : k1); } };
    solido(new THREE.IcosahedronGeometry(0.5, 1).scale(0.8, 0.8, 1.9), 0.25, 0.05); solido(new THREE.ConeGeometry(0.3, 1.1, 7).rotateX(1.1).translate(0, 0.32, 1.05), 0.2, 0); solido(new THREE.IcosahedronGeometry(0.27, 1).scale(0.9, 1, 1.15).translate(0, 0.62, 1.5), 0.1, 0); solido(new THREE.ConeGeometry(0.11, 0.42, 4).rotateX(1.85).translate(0, 0.55, 1.95), 0.75, 0.5);
    for (let i = 0; i < 5; i++) piuma(V((i - 2) * 0.05, 0.82, 1.4), V((i - 2) * 0.22, 1, -0.55).normalize(), 0.75 - Math.abs(i - 2) * 0.12, 0.06, 0.1, 0.9, 0, V(1, 0, 0));
    for (const s of [-1, 1]) { for (let i = 0; i < 15; i++) { const u = i / 14, x = 0.3 + u * 3.5; piuma(V(s * x, 0.12 + 0.1 * Math.sin(u * 3), 0.45 - u * 0.25), V(s * (0.12 + u * u * 1.5), 0, -1).normalize(), 1.35 + Math.sin(u * 2.6) * 1.5, 0.2, 0.2, 1, x); if (i < 13) piuma(V(s * x, 0.2, 0.62 - u * 0.2), V(s * (0.1 + u * 0.8), 0, -1).normalize(), 0.75 + Math.sin(u * 2.6) * 0.5, 0.17, 0.02, 0.5, x); } }
    for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.13; piuma(V(a * 0.5, 0.02, -0.75), V(a * 1.2, -0.05 - Math.abs(a) * 0.1, -1).normalize(), 4.6 - Math.abs(i - 4) * 0.55, 0.16, 0.15, 1, 0); if (i % 2 === 0) piuma(V(a * 1.7, -0.2 - Math.abs(a) * 0.3, -4.2 + Math.abs(i - 4) * 0.4), V(a, 0, -1).normalize(), 0.8, 0.28, 0, 0.5, 0); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(col, 1)); g.setAttribute('aW', new THREE.Float32BufferAttribute(ala, 1));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { uT: comuni.uT, uAli, uFe }, vertexShader: `attribute float aK,aW;varying float vK;varying vec3 vP;uniform float uT,uAli;void main(){vK=aK;vec3 p=position;float w=max(0.,aW-.25),s=sign(p.x),b=sin(uAli-w*.42)*.62+.12;float x=.25+w*cos(b);p.y+=w*sin(b)*(1.+w*.08);p.x=mix(p.x,s*(abs(p.x)-aW+x),step(.001,aW));float c=max(0.,-p.z-.7);p.x+=sin(uT*5.+p.z*1.3)*c*.08;p.y+=sin(uAli*.5+p.z*.9)*c*.12;vec4 q=modelViewMatrix*vec4(p,1.);vP=q.xyz;gl_Position=projectionMatrix*q;}`,
      fragmentShader: `varying float vK;varying vec3 vP;uniform float uT,uFe;${RUMORE} void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP)));float l=.62+.38*abs(n.y)+.2*n.x;float f=fbm(vec2(vK*5.-uT*3.,vP.x*1.4+vP.y));vec3 c=mix(vec3(2.5,1.75,.7),vec3(2.1,.62,.08),smoothstep(0.,.55,vK));c=mix(c,vec3(1.15,.08,.05),smoothstep(.5,1.,vK));c*=l*(.7+.6*f);float a=1.-smoothstep(.55,1.05,vK+(f-.5)*.6)*.75;gl_FragColor=vec4(c,a*uFe);}` })); m.frustumCulled = false; m.renderOrder = 4; fenice.add(m); }
  const mFen = {
    inizia(o = {}) { SF.o = o; const s = o.specchio ? -1 : 1, q = (r, u, w) => V(io.x, base(io.x, io.z) + u, io.z).addScaledVector(destra(), r * s).addScaledVector(avanti(), w); SF.b = bersaglio(34); SF.t = [q(0, -3, 16), q(0, 9, 17), q(-9, 19, 24), q(-22, 20, 40), q(-14, 13, 58), q(10, 5.5, 54), q(9, 4.6, 34), q(-5, 6, 20), q(-15, 15, 26), q(-3, 31, 38), SF.b.clone().add(V(0, 30, 0)), SF.b.clone().add(V(0, 2, 0))]; SF.c = new THREE.CatmullRomCurve3(SF.t, false, 'centripetal'); SF.l = SF.c.getLength(); SF.n = 0; SF.colp = false; um.z = o.oro ? 0.55 : 0.8; eroe.posa = 'alza'; suono.fuoco(); X.mira(SF.t[0].clone().add(V(0, 5, 0)), 0.5); scuoti(0.3); gente.spavento(SF.b, 40); },
    passo(t, dt) {
      const nato = 0.9; if (t < nato) { const p = SF.t[0]; for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28, r = 3.4 * (1 - t); fumo.nasci(p.x + Math.cos(a) * r, p.y + 3.2, p.z + Math.sin(a) * r, V(-Math.sin(a) * 7, 4 + Math.random() * 7, Math.cos(a) * 7), i % 2 ? [2.6, 0.9, 0.12] : [2.8, 1.9, 0.7], 0.9, 1.1, 0.1, 1, 0.8, 0, 0.6); } return false; }
      if (!fenice.visible && !SF.colp) { fenice.visible = true; suono.strido(); lampo(1, 0.8, 0.45, 0.75); bianco(1, [1, 0.55, 0.15]); X.anello(SF.t[0].clone().add(V(0, 3, 0)), [3, 1.3, 0.3], 26); scuoti(0.5); }
      const T = 5.3, k = cl((t - nato) / T), u = k < 0.85 ? k * 1.02 : 0.867 + (k - 0.85) ** 1.6 * 2.77, e = Math.min(0.999, u);
      if (!SF.colp) { const p = SF.c.getPointAt(e), d = SF.c.getTangentAt(e), d2 = SF.c.getTangentAt(Math.min(1, e + 0.03)), cu = V(0, 0, 0).crossVectors(d, d2).y; fenice.position.copy(p); fenice.up.set(0, 1, 0); fenice.lookAt(p.clone().add(d)); fenice.rotateZ(-cl(cu * 5, -0.9, 0.9)); fenice.scale.setScalar(3.1 * ss(nato, nato + 0.45, t)); uAli.value += dt * (k > 0.8 ? 3 : 8.5); X.mira(p, 0.7); bianco(1 - ss(nato + 0.35, nato + 0.9, t));
        for (let i = 0; i < (leggero ? 4 : 7); i++) { const o = p.clone().addScaledVector(d, -4 - Math.random() * 9).add(V(R() * 10, R() * 3, R() * 10)); fumo.nasci(o.x, o.y, o.z, V(R() * 2, -1 + R() * 2, R() * 2), i % 3 ? [2.4, 0.75, 0.1] : [2.8, 1.8, 0.6], 1.3 + Math.random(), i % 3 ? 0.75 : 0.22, 0.05, 1, 0.8, 0.8, 0.4); }
        const g = alt(p.x, p.z); if (p.y - g < 10 && t > SF.n) { SF.n = t + 0.16; const o = V(p.x, g, p.z); ogg.travolgi(o, 2.2); gente.travolgi(o, 5, 9); for (let i = 0; i < 9; i++) fumo.nasci(o.x + R() * 6, g + 0.3, o.z + R() * 6, V(R() * 2, 3 + Math.random() * 4, R() * 2), i % 3 ? [2.5, 0.7, 0.08] : [0.2, 0.15, 0.13], 1.6, 1, 2.8, i % 3 ? 1 : 0, 0.7, 0, 0.7); scuoti(0.12); suono.crollo(0.3); } }
      if (k > 0.93 && !SF.colp) P.uLinee.value = 0.4;
      if (k >= 1 && !SF.colp) { SF.colp = true; SF.ti = t; fenice.visible = false; X.ferma(0.16); P.uLinee.value = 0; bianco(1, [1, 0.55, 0.15]); lampo(1, 0.85, 0.5, 0.95); suono.impatto(1); scuoti(1); onda(SF.b, 1.2); fossa(SF.b, 8, 1.2, 1); ogg.travolgi(SF.b, 10); gente.travolgi(SF.b, 16, 12); X.anello(SF.b, [3, 1.2, 0.25], 52); eroe.posa = 'lancia';
        for (let i = 0; i < (leggero ? 130 : 240); i++) { const a = Math.random() * 6.28, h = Math.random(), r = i % 2 ? 1 : 0; fumo.nasci(SF.b.x, SF.b.y + 1, SF.b.z, V(Math.cos(a) * (r ? 17 : 6) * (0.5 + h), 3 + h * (r ? 9 : 25), Math.sin(a) * (r ? 17 : 6) * (0.5 + h)), i % 4 ? [2.6, 0.85, 0.1] : [2.9, 2, 0.8], 1.8 + h * 1.9, i % 4 ? 1.5 : 0.35, 0.1, 1, 0.85, i % 4 ? -0.4 : 1.5, 1.2); } }
      if (SF.colp) { const s = t - SF.ti; bianco(1 - ss(0.4, 1.1, s)); if (s < 2.4 && Math.random() < dt * 30) { const a = Math.random() * 6.28, r = Math.random() * 9; fumo.nasci(SF.b.x + Math.cos(a) * r, SF.b.y + 0.3, SF.b.z + Math.sin(a) * r, V(R(), 2 + Math.random() * 3, R()), [2.4, 0.75, 0.1], 1.5, 0.9, 0.1, 1, 0.7, 0, 0.4); } if (s > 1.4) { um.z = 0; X.mira(null); eroe.posa = 'fermo'; } return s > 2.8; }
      return false;
    }, fine() { fenice.visible = false; um.z = 0; P.uLinee.value = 0; }
  };

  /* ---------------- Titano: una mano di pietra grande come una torre ---------------- */
  const ST = {}, tit = new THREE.Group(), perno = new THREE.Group(), pietra = standard(0x8d93a6, { ruv: 0.92, flatShading: true }), rune = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 1.9, 1.5) }), gig = new Mano(pietra, pietra, 78); tit.visible = false; scene.add(tit); tit.add(perno); perno.add(gig.o); gig.o.position.y = 15;
  { const av = new THREE.Mesh(new THREE.CylinderGeometry(3, 4.3, 17, 9), pietra); av.position.y = 7.4; av.castShadow = true; perno.add(av); for (const [y, r] of [[13.6, 3.35], [9.4, 3.75]]) { const a = new THREE.Mesh(new THREE.TorusGeometry(r, 0.24, 4, 9).rotateX(Math.PI / 2), rune); a.position.y = y; perno.add(a); }
    const nocche = ST.nocche = [5, 9, 13, 17, 6, 10, 14, 18].map((j, i) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(i < 4 ? 0.0165 : 0.0125, 0), i < 4 ? rune : pietra); gig.o.add(m); return [m, j]; }); void nocche; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28, m = new THREE.Mesh(new THREE.DodecahedronGeometry(1.7, 0).scale(1, 0.8, 1), pietra); m.position.set(Math.cos(a) * 5.2, -0.2, Math.sin(a) * 5.2); m.rotation.set(a, a * 2, 0); m.castShadow = true; tit.add(m); } }
  const mTit = {
    inizia() { ST.d = 25; ST.f0 = avanti(); ST.p = bersaglio(ST.d); ST.b = bersaglio(ST.d + 21); ST.p.y = Math.min(ST.p.y, base(ST.p.x, ST.p.z)); ST.colp = 0; tit.position.copy(ST.p); tit.rotation.set(0, io.yaw, 0); perno.rotation.set(0, 0, 0); perno.position.y = -42; gig.verso(posa('palmo'), 1); tit.visible = true; rune.color.setRGB(0.35, 1.9, 1.5); eroe.posa = 'alza'; suono.minaccia(2); suono.titano(); gente.spavento(ST.b, 60); X.mira(ST.p.clone().add(V(0, 9, 0)), 0.55); ST.rotto = false; },
    passo(t, dt) {
      const su = ss(0.3, 2.1, t), giu = ss(6.1, 7.6, t); perno.position.y = -42 * (1 - su) - 44 * giu + Math.sin(t * 9) * 0.12 * (1 - su); tit.visible = t < 7.7;
      if (t < 2.2) { scuoti(dt * 1.7); if (!ST.rotto && t > 0.35) { ST.rotto = true; ogg.travolgi(ST.p, 5); gente.travolgi(ST.p, 8, 9); suono.impatto(0.6); X.anello(ST.p, [0.7, 2, 1.6], 26); bianco(1, [0.3, 0.9, 0.72]); } bianco(1 - ss(0.7, 1.2, t)); for (let i = 0; i < 4; i++) { const a = Math.random() * 6.28; fumo.nasci(ST.p.x + Math.cos(a) * 5, ST.p.y + 0.4, ST.p.z + Math.sin(a) * 5, V(Math.cos(a) * 5, 2 + Math.random() * 7, Math.sin(a) * 5), i % 2 ? [0.55, 0.5, 0.46] : [0.3, 0.22, 0.15], 1.6, i % 2 ? 1.8 : 0.4, i % 2 ? 5.5 : 0.3, 0, 0.7, i % 2 ? 0 : 9, 0.9); } }
      // si chiude a pugno, si carica indietro, schianta in avanti
      const pugno = t > 2.35 && t < 5.2; gig.verso(posa(pugno ? 'pugno' : 'palmo'), 1 - Math.exp(-dt * (pugno ? 9 : 4))); for (const [m, j] of ST.nocche) m.position.set(gig.p[j][0], gig.p[j][1], gig.p[j][2] + 0.004);
      if (t > 2.35 && !ST.s1) { ST.s1 = true; suono.crollo(0.9); scuoti(0.35); eroe.segno = 'pugno'; } rune.color.setRGB(0.35 + ss(2.4, 3.4, t) * 1.6, 1.9 + ss(2.4, 3.4, t) * 0.9, 1.5 + ss(2.4, 3.4, t));
      const car = ss(2.7, 3.55, t), col = cl((t - 3.62) / 0.36), rit = ss(4.7, 5.9, t); perno.rotation.x = 0.42 * car * (1 - col) - 1.36 * col * col * (1 - rit); X.mira(ST.p.clone().addScaledVector(ST.f0, 10 * col).add(V(0, 18 - 12 * col, 0)), 0.65);
      if (t > 3.5 && !ST.colp) { P.uLinee.value = 0.5; eroe.posa = 'schianto'; }
      if (col >= 1 && !ST.colp) { ST.colp = 1; ST.s1 = false; X.ferma(0.2); P.uLinee.value = 0; P.uNeg.value = forza < 1 ? 0 : 1; bianco(1, [0.3, 0.9, 0.72]); suono.impatto(1.2); scuoti(1); onda(ST.b, 1.3); X.anello(ST.b, [0.8, 2.4, 1.9], 58); X.anello(ST.b, [1.4, 1.4, 1.2], 36); fossa(ST.b, 10, 2.6, 0); ogg.travolgi(ST.b, 12.5); for (let i = 1; i < 4; i++) ogg.travolgi(ST.p.clone().addScaledVector(ST.f0, i * 6), 4); gente.travolgi(ST.b, 22, 13);
        for (let i = 0; i < (leggero ? 60 : 110); i++) { const a = Math.random() * 6.28, h = Math.random(); fumo.nasci(ST.b.x + Math.cos(a) * 5, ST.b.y + 1, ST.b.z + Math.sin(a) * 5, V(Math.cos(a) * (8 + h * 14), 2 + h * 12, Math.sin(a) * (8 + h * 14)), i % 3 ? [0.62, 0.57, 0.5] : [0.34, 0.24, 0.16], 1.8 + h * 1.4, i % 3 ? 2 : 0.55, i % 3 ? 8 : 0.4, 0, 0.75, i % 3 ? 0 : 11, i % 3 ? 1.3 : 0.2); }
        for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, o = ST.b.clone().add(V(0, 0.6, 0)); saette.lancia(o, o.clone().add(V(Math.cos(a) * 17, 0.3, Math.sin(a) * 17)), 0.32, 0.8, [0.3, 1.8, 1.3], 0, 0.16); } }
      if (ST.colp) { const s = t - 3.98; if (s > 0.15) P.uNeg.value = 0; bianco(1 - ss(0.5, 1.2, s)); if (s > 1.9) { X.mira(null); eroe.posa = 'fermo'; } }
      return t > 7.8;
    }, fine() { tit.visible = false; ST.s1 = false; P.uLinee.value = P.uNeg.value = 0; }
  };

  /* ---------------- Tempo: tutto torna indietro ---------------- */
  const SK = {}, oro2 = [1, 0.72, 0.28];
  const mTem = {
    inizia() { SK.fatto = false; SK.b = bersaglio(46); SK.b.y = base(io.x, io.z) + 21; X.orologio(SK.b, 0); eroe.posa = 'spinge'; suono.orologio(); bianco(1, oro2); lampo(1, 0.92, 0.7, 0.8); X.mira(SK.b, 0.45); X.lento(0.9); P.uTieni.value.set(...oro2, 1); SK.r = []; SK.tac = 0; },
    passo(t, dt) {
      const giri = -(t * 1.2 + t * t * t * 0.55); X.orologio(SK.b, ss(0, 0.7, t) * (1 - ss(4.3, 5, t)), giri);
      if (t > SK.tac && t < 2.6) { SK.tac = t + Math.max(0.09, 0.42 - t * 0.14); suono.tac(); }
      if (!SK.fatto) { bianco(1, oro2); ogg.solleva(dt * ss(0.5, 1.4, t)); X.indietro(1 - ss(0.8, 2.4, t)); P.uAb.value = 0.5 * ss(1, 2.4, t); scuoti(dt * t * 0.5);
        for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, r = 4 + Math.random() * 26, x = io.x + Math.cos(a) * r, z = io.z + Math.sin(a) * r; fumo.nasci(x, base(x, z) + Math.random(), z, V(0, 3 + Math.random() * 6, 0), [2.2, 1.5, 0.5], 1.6, 0.16, 0.02, 1, 1, -1, 0); }
        if (t > 2.5) { SK.fatto = true; SK.ti = t; P.uAb.value = 0; lampo(1, 0.95, 0.8, 1); X.azzera(); ogg.ricostruisci(); SK.r = ogg.nasconde(V(io.x, 0, io.z)); suono.rinasce(); scuoti(0.6); X.anello(V(io.x, base(io.x, io.z), io.z), [2.6, 1.8, 0.6], 80); } }
      else { const s = t - SK.ti; P.uBN.value = s < 1.6 ? 1 : 0; P.uRiv.value = s < 1.6 ? 0.02 + ss(0.1, 1.6, s) * 2.8 : 0; ogg.rinasce(SK.r, s, o => { fumo.scintille(o, 4, 4, [2.2, 1.5, 0.5], 0.16); }); if (s > 2) { X.mira(null); eroe.posa = 'fermo'; } return s > 3.1; }
      return false;
    }, fine() { X.orologio(SK.b, 0); ogg.rinasce(SK.r, 99); P.uRiv.value = P.uAb.value = P.uBN.value = 0; X.lento(1); if (!SK.fatto) X.indietro(1); }
  };

  /* ================= Combinazioni segrete ================= */
  /** Più mosse sovrapposte: [mossa, quando parte, opzioni] */
  const insieme = (parti, extra) => { let st; return { inizia() { st = parti.map(() => 0); extra?.inizia?.(); this.passo(0, 0); }, passo(t, dt) { let finite = true; parti.forEach(([m, t0, o], i) => { if (t >= t0 && !st[i]) { st[i] = 1; m.inizia(o); } if (st[i] === 1 && m.passo(t - t0, dt)) { st[i] = 2; m.fine(); } if (st[i] < 2) finite = false; }); const e = extra ? extra.passo(t, dt) : true; return finite && e !== false; }, fine() { parti.forEach(([m], i) => { if (st[i] === 1) m.fine(); }); extra?.fine?.(); } }; };

  /* Apocalisse: la fenice apre il cielo, poi piovono meteore */
  const pioggia = Array.from({ length: 5 }, () => { const g = new THREE.Group(); g.add(new THREE.Mesh(mg, roccia.material), new THREE.Mesh(fiamma.geometry, fiamma.material)); g.children[1].renderOrder = 4; g.visible = false; scene.add(g); return { g, t: -1 }; }), SA = {};
  const piove = { inizia() { SA.p = 1.6; for (const m of pioggia) m.t = -1; }, passo(t, dt) { um.z = t < 9.4 ? 1 : 0;
    if (t > SA.p && t < 7.6) { const m = pioggia.find(x => x.t < 0); SA.p = t + 0.42; if (m) { const a = Math.random() * 6.28, r = 7 + Math.random() * 25; m.b = bersaglio(32).add(V(Math.cos(a) * r, 0, Math.sin(a) * r)); m.b.y = alt(m.b.x, m.b.z); m.da = m.b.clone().add(V(0, 62, 0)).addScaledVector(destra(), 26).addScaledVector(avanti(), 24); m.t = 0; m.g.visible = true; m.g.scale.setScalar(1.7 + Math.random() * 1.6); } }
    for (const m of pioggia) if (m.t >= 0) { m.t += dt * 0.95; const k = Math.min(1, m.t); m.g.position.lerpVectors(m.da, m.b, k * k * 0.5 + k * 0.5); m.g.lookAt(m.b); m.g.children[0].rotation.x += dt * 4; const p = m.g.position; for (let i = 0; i < 2; i++) fumo.nasci(p.x + R() * 2, p.y + R() * 2, p.z + R() * 2, V(R(), 4, R()), i ? [2.3, 0.7, 0.1] : [0.16, 0.12, 0.12], 1.1, 1.6, 3.4, i, 0.6, 0, 0.6); if (k >= 1) { m.t = -1; m.g.visible = false; ogg.travolgi(m.b, 4); gente.travolgi(m.b, 8, 11); X.anello(m.b, [2.8, 1, 0.2], 17); fumo.scintille(m.b, 50, 17, [2.8, 1.1, 0.2], 0.4); fumo.polvere(m.b, 7, 2, [0.3, 0.24, 0.22]); suono.crollo(0.9); scuoti(0.4); } }
    return t > 8.8 && pioggia.every(m => m.t < 0); }, fine() { for (const m of pioggia) { m.g.visible = false; m.t = -1; } } };

  /* Singolarità: il buco nero scende nel mondo */
  const SB = { b: V(0, 0, 0) }, bn = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uT: comuni.uT, uK: { value: 0 } }, vertexShader: 'varying vec2 vU;void main(){vU=uv*2.-1.;vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.);c.xy+=position.xy*length(modelMatrix[0].xyz);gl_Position=projectionMatrix*c;}', fragmentShader: `varying vec2 vU;uniform float uT,uK;${RUMORE}
    void main(){vec2 p=vU*mat2(.94,-.34,.34,.94);float r=length(p);if(r>1.)discard;vec3 c=vec3(0.);float a=0.;
    vec2 d=vec2(p.x,p.y*4.6);float rd=length(d),t=atan(d.y,d.x);float s=t+log(max(rd,.02))*2.6+uT*2.2;float n=fbm(vec2(cos(s),sin(s))*3.+rd*4.)*.65+fbm(vec2(cos(s),sin(s))*8.-rd*7.)*.5;
    float disco=smoothstep(.27,.36,rd)*smoothstep(1.,.5,rd);vec3 k=mix(vec3(1.9,.5,2.6),vec3(2.7,2.,1.4),smoothstep(.62,.32,rd))*pow(n,1.4)*(1.25+.5*p.x)*1.5;
    float al=exp(-abs(r-.315)*26.);vec3 lente=vec3(2.1,1.,2.6)*al*(.7+.5*fbm(vec2(t*2.+uT,r*9.)));float buio=smoothstep(.29,.275,r);float davanti=step(p.y,0.);
    c=lente;a=al*.6;c=mix(c,vec3(0.),buio);a=max(a,buio);c+=k*disco*max(davanti,1.-buio);a=max(a,disco*min(1.,n)*.75*max(davanti,1.-buio));c+=vec3(.35,.08,.6)*pow(1.-r,2.4)*.7*(1.-buio);a=max(a,.55*smoothstep(1.,.3,r));gl_FragColor=vec4(c,a)*uK;}` })); bn.visible = false; bn.frustumCulled = false; bn.renderOrder = 6; scene.add(bn);
  const mSing = {
    inizia() { SB.b.copy(bersaglio(38)); SB.b.y += 21; SB.colp = false; SB.n = 0; bn.visible = true; bn.position.copy(SB.b); um.x = 1; eroe.posa = 'alza'; eroe.segno = 'due'; suono.entra(); bianco(1, [0.62, 0.22, 0.9]); lampo(0.6, 0.3, 0.9, 0.7); X.mira(SB.b, 0.55); ogg.vento = { c: SB.b, buco: true }; gente.spavento(SB.b, 80); },
    passo(t, dt) {
      const g = ss(0.2, 2, t), fine = ss(5.6, 6.1, t); bn.scale.setScalar(Math.max(0.01, 42 * g * (1 - fine) * (1 + Math.sin(t * 5) * 0.012))); bn.material.uniforms.uK.value = Math.min(1, t * 3); const o = V(SB.b.x, 0, SB.b.z);
      if (!SB.colp) { bianco(1 - ss(0.8, 1.4, t)); if (t > SB.n && t > 0.9 && t < 5) { SB.n = t + 0.1; ogg.rapisci(o, 3 + ss(0.9, 4.6, t) * 21, 1); } if (Math.random() < dt * 3) gente.travolgi(o, 6 + t * 4, 13); scuoti(dt * (0.8 + g)); P.uAb.value = 0.35 * g; P.uLinee.value = 0.32 * ss(4.4, 5.6, t);
        for (let i = 0; i < (leggero ? 5 : 9); i++) { const a = Math.random() * 6.28, r = 9 + Math.random() * 20, x = SB.b.x + Math.cos(a) * r, z = SB.b.z + Math.sin(a) * r, y = base(x, z) + 0.4 + Math.random() * 6; fumo.nasci(x, y, z, V(SB.b.x - x - Math.sin(a) * r * 0.9, SB.b.y - y, SB.b.z - z + Math.cos(a) * r * 0.9).multiplyScalar(0.75), i % 3 ? [1.4, 0.45, 2.2] : [0.42, 0.36, 0.44], 1.35, i % 3 ? 0.32 : 1.4, 0.04, i % 3 ? 1 : 0, 0.8, 0, 0); } if (Math.random() < dt * 6) { const a = Math.random() * 6.28; saette.lancia(SB.b.clone(), SB.b.clone().add(V(Math.cos(a) * 20, -19 + Math.random() * 8, Math.sin(a) * 20)), 0.3, 0.3, [1.4, 0.35, 2.3], 1); } }
      if (t > 6.1 && !SB.colp) { SB.colp = true; bn.visible = false; X.ferma(0.24); ogg.lascia(24); P.uAb.value = 0; P.uLinee.value = 0; P.uNeg.value = forza < 1 ? 0 : 1; bianco(1, [0.62, 0.22, 0.9]); suono.impatto(1.4); suono.fusione(); scuoti(1); onda(SB.b, 1.6); o.y = base(o.x, o.z); fossa(o, 12, 4.4, 0); ogg.travolgi(o, 15); gente.travolgi(o, 30, 15); X.anello(o, [2, 0.6, 3], 70); X.anello(o, [2.8, 1.6, 2.8], 44); fumo.scintille(SB.b, leggero ? 220 : 420, 42, [1.8, 0.6, 2.8], 0.6); }
      if (SB.colp) { const s = t - 6.1; if (s > 0.15) P.uNeg.value = 0; if (s > 0.1 && !SB.l) { SB.l = true; lampo(0.85, 0.6, 1, 1); } bianco(1 - ss(0.6, 1.4, s)); if (s > 1.6) { um.x = 0; X.mira(null); eroe.posa = 'fermo'; } if (s > 3.4) return true; }
      return false;
    }, fine() { bn.visible = false; SB.l = false; um.x = 0; if (ogg.vento?.buco) ogg.lascia(5); P.uAb.value = P.uLinee.value = P.uNeg.value = 0; }
  };

  /* Mille tagli: il tempo si ferma, i tagli arrivano, poi tutto cade insieme */
  const SL = {}, SCATTO = 3.1, mMille = {
    inizia() { SL.t = 0; SL.n = 0; SL.p = 0.55; SL.scatto = false; bianco(1, oro2); lampo(1, 0.95, 0.8, 0.8); eroe.posa = 'spada'; eroe.spada.visible = true; suono.sciabola(); X.lento(0.12); gente.spavento(V(io.x, 0, io.z), 80); SL.q = 0; },
    passo(t0, dt) { const t = SL.t += (SL.scatto ? dt : dt / 0.12); // il mondo è quasi fermo, i tagli no
      if (!SL.scatto) { bianco(1, oro2); if (t > SL.p && SL.n < 15) { SL.n++; SL.p = t + Math.max(0.06, 0.34 - SL.n * 0.026); const a = SL.n * 2.4 + R() * 0.7, r = 1.15, cx = R() * 0.7, cy = R() * 0.55, p = { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.75 }, q = { x: cx - Math.cos(a) * r, y: cy - Math.sin(a) * r * 0.75 }, da = X.verso(p), db = X.verso(q), o = X.cam.position, D = 5 + Math.random() * 7; saette.lancia(o.clone().addScaledVector(da, D), o.clone().addScaledVector(db, D), 0.1 + D * 0.012, 0.45, [2.2, 1.3, 0.3], 0, 0); suono.sciabola(); scuoti(0.16); eroe.posa = SL.n & 1 ? 'lancia' : 'spada'; P.uLinee.value = 0.25; if (SL.n % 2 === 0) { ogg.attesa = 9; SL.q += ogg.fendi(o, da, db); ogg.attesa = 0; } } }
      if (t > SCATTO && !SL.scatto) { SL.scatto = true; X.lento(1); X.ferma(0.2); ogg.scatta(); suono.fendente(); suono.vetro(); scuoti(1); lampo(1, 0.95, 0.8, 0.9); X.caldo(3.4); P.uLinee.value = 0; P.uOnda.value.set(0, 0, 0.05, 1.2); eroe.posa = 'schianto'; for (let i = 0; i < 70; i++) { const w = X.verso({ x: R() * 1.8, y: R() * 1.6 }), o = X.cam.position.clone().addScaledVector(w, 6 + Math.random() * 14); fumo.scintille(o, 2, 5, [2.2, 1.6, 0.7], 0.16); } }
      if (SL.scatto) { const s = t - SCATTO; P.uRiv.value = s < 0.8 ? 0.02 + s * 4 : 0; P.uBN.value = s < 0.8 ? 1 : 0; if (s > 1.2) eroe.posa = 'fermo'; return s > 3.2; }
      return false;
    }, fine() { X.lento(1); eroe.spada.visible = false; ogg.scatta(); P.uRiv.value = P.uBN.value = P.uLinee.value = 0; }
  };

  return {
    drago: mDrago, meteora: mMet, gelo: mGelo, vortice: mVort, fenice: mFen, titano: mTit, tempo: mTem,
    cometa: insieme([[mMet, 0, { ghiaccio: true }], [mGelo, 2.35, { d: 38 }]]),
    tempesta: insieme([[mVort, 0, { d: 34, fermo: true, dura: 6.5 }], [mDrago, 1.1]]),
    apocalisse: insieme([[mFen, 0], [mMet, 3.6]], piove),
    singolarita: mSing, mille: mMille,
    danza: insieme([[mDrago, 0, { oro: true }], [mFen, 0.35, { specchio: true, oro: true }]]),
  };
}
