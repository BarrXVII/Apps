// Le mosse nuove: Drago di fulmini, Meteora, Gelo. Ognuna ha inizia() e passo(t, dt) → true quando è finita.
import * as THREE from 'three';
import { alt, base, comuni, fossi, MAXB, RUMORE } from './terra.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), R = () => Math.random() - 0.5, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };

/** Saette: strisce spezzate rivolte alla camera. */
export class Saette {
  constructor(scene, cam) {
    this.cam = cam; this.s = Array.from({ length: 16 }, () => { const N = 26, g = new THREE.BufferGeometry(), ix = [], uv = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); for (let i = 0; i < N; i++) { uv.push(i / N, -1, i / N, 1); if (i < N - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); } g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color() } }, vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 vU;uniform float uK;uniform vec3 uC;void main(){float y=abs(vU.y);gl_FragColor=vec4((vec3(3.)*smoothstep(.16,.05,y)+uC*pow(1.-y,2.6)*1.6)*uK,1.);}' })); m.frustumCulled = false; m.visible = false; m.renderOrder = 7; scene.add(m); return { m, N, vita: 0 }; }); this.i = 0;
  }
  lancia(a, b, w = 0.5, vita = 0.3, c = [0.3, 0.75, 2], rami = 2, sp = 0.13) {
    const s = this.s[this.i = (this.i + 1) % 16], p = [], d = b.clone().sub(a), l = d.length(), u = V(0, 0, 0), k = V(0, 0, 0);
    for (let i = 0; i < s.N; i++) { const t = i / (s.N - 1), f = l * sp * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.03)) * 0.55; p.push(a.clone().addScaledVector(d, t).add(V(R() * f, R() * f * 0.5, R() * f))); }
    const q = s.m.geometry.attributes.position; p.forEach((o, i) => { u.copy(p[Math.min(s.N - 1, i + 1)]).sub(p[Math.max(0, i - 1)]); k.copy(this.cam.position).sub(o).cross(u).normalize().multiplyScalar(w * (1 - i / s.N * 0.35)); q.setXYZ(i * 2, o.x + k.x, o.y + k.y, o.z + k.z); q.setXYZ(i * 2 + 1, o.x - k.x, o.y - k.y, o.z - k.z); }); q.needsUpdate = true;
    s.vita = s.tot = vita; s.m.visible = true; s.m.material.uniforms.uC.value.setRGB(...c);
    for (let i = 0; i < rami; i++) { const o = p[5 + Math.random() * (s.N - 12) | 0]; this.lancia(o, o.clone().add(V(R() * l * 0.5, -Math.random() * l * 0.28, R() * l * 0.5)), w * 0.45, vita * 0.8, c, 0, 0.2); }
  }
  passo(dt) { for (const s of this.s) if (s.vita > 0) { s.vita -= dt; const k = Math.max(0, s.vita / s.tot); s.m.material.uniforms.uK.value = k * (0.65 + 0.35 * Math.sin(s.vita * 90)); s.m.visible = s.vita > 0; } }
}

export function creaPoteri(X) {
  const { scene, fumo, suono, ogg, gente, io, eroe, P, um, saette, onda, scuoti, avanti, destra, dici, forza, leggero } = X, S = {};
  const bersaglio = d => { const p = V(io.x, 0, io.z).addScaledVector(avanti(), d); p.y = base(p.x, p.z); return p; };
  const bianco = (q, c) => { P.uBN.value = q; if (c) P.uTieni.value.set(...c, 1); };
  const lampo = (r, g, b, a) => P.uLampo.value.set(r, g, b, a * forza);

  /* ---------------- Drago ---------------- */
  const N = 78, K = 14, drago = new THREE.Group(); drago.visible = false; scene.add(drago);
  const cg = new THREE.BufferGeometry(); { const ix = [], uv = []; for (let i = 0; i < N; i++) for (let j = 0; j <= K; j++) { uv.push(j / K, i / N); if (i < N - 1 && j < K) { const a = i * (K + 1) + j; ix.push(a, a + 1, a + K + 1, a + 1, a + K + 2, a + K + 1); } } cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * (K + 1) * 3), 3)); cg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N * (K + 1) * 3), 3)); cg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); cg.setIndex(ix); }
  const pelleD = (corpo) => new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { uT: comuni.uT }, vertexShader: `varying vec2 vU;varying vec3 vN,vP,vO;void main(){vU=uv;vO=position;vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `varying vec2 vU;varying vec3 vN,vP,vO;uniform float uT;${RUMORE}
    void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float f=pow(1.-max(dot(n,normalize(-vP)),0.),2.2),l=n.y*.5+.5;
    ${corpo ? `vec2 q=vec2(vU.x*18.,vU.y*150.);q.x+=.5*mod(floor(q.y),2.);vec2 g=fract(q)-vec2(.5,0.);float sq=length(g*vec2(1.,.75));float o=smoothstep(.62,.45,sq);float ve=smoothstep(.32,.2,abs(vU.x-.75));
    vec3 c=mix(vec3(.02,.05,.13),vec3(.07,.3,.55),o*l);c=mix(c,vec3(.62,.42,.13)*(.35+.65*step(.18,fract(vU.y*75.)))*(.4+l),ve);
    float e=1.-smoothstep(0.,.1,abs(fbm(vec2(vU.x*7.,vU.y*34.-uT*3.))-.48));c+=vec3(.12,.6,1.5)*e*(1.-ve*.6);` : `vec3 c=mix(vec3(.02,.06,.15),vec3(.1,.38,.62),l*(.6+.6*vn(vO.xy*9.+vO.z*7.)));float e=1.-smoothstep(0.,.08,abs(fbm(vO.xz*2.4+vO.y*3.-uT*1.4)-.48));c+=vec3(.12,.6,1.5)*e;`}
    c+=vec3(.1,.42,.95)*f*.8;gl_FragColor=vec4(c,1.);}` });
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
    const T = S.tab, L = S.lun, at = (d, o) => { const x = cl(d / L) * (T.length - 1), i = Math.min(T.length - 2, x | 0); return o.lerpVectors(T[i], T[i + 1], x - i); }, a = V(0, 0, 0), b = V(0, 0, 0), t = V(0, 0, 0), l = V(0, 0, 0), u = V(0, 0, 0), M = new THREE.Matrix4(), p = cg.attributes.position, n = cg.attributes.normal, passo = 1.02;
    for (let i = 0; i < N; i++) { const d = s - i * passo; at(d, a); at(d + 0.6, b); t.copy(b).sub(a); if (t.lengthSq() < 1e-6) t.set(0, -1, 0.01); t.normalize(); l.crossVectors(V(0, 1, 0.02), t).normalize(); u.crossVectors(t, l); const w = Math.sin(i * 0.33 - comuni.uT.value * 5) * 0.35 * Math.min(1, i / 8); a.addScaledVector(l, w); const r = d <= 0 || d >= L ? 0.001 : raggioD(i / N);
      for (let j = 0; j <= K; j++) { const q = j / K * 6.2832, x = Math.cos(q), y = Math.sin(q), k = i * (K + 1) + j; p.setXYZ(k, a.x + (l.x * x + u.x * y) * r, a.y + (l.y * x + u.y * y) * r, a.z + (l.z * x + u.z * y) * r); n.setXYZ(k, l.x * x + u.x * y, l.y * x + u.y * y, l.z * x + u.z * y); }
      const z = u.clone().addScaledVector(t, -0.75).normalize(), h = r < 0.01 ? 0.0001 : 0.55 + r * 0.75; M.makeBasis(l, z, V(0, 0, 0).crossVectors(l, z)).scale(V(h * 0.8, h, h * 0.8)).setPosition(a.x + u.x * r * 0.85, a.y + u.y * r * 0.85, a.z + u.z * r * 0.85); pinne.setMatrixAt(i, M);
      if (i === 0) { testa.position.copy(a).addScaledVector(t, 1.4); testa.up.copy(u); testa.lookAt(a.clone().addScaledVector(t, 10)); testa.visible = d > 1 && d < L; } }
    p.needsUpdate = n.needsUpdate = pinne.instanceMatrix.needsUpdate = true;
  }
  const mDrago = {
    inizia() {
      S.b = bersaglio(34); S.f = 0; S.pross = 0.5; S.colpi = 0; S.colp = false; eroe.posa = 'alza'; suono.tuono(0.5); um.y = 1; const f = avanti(), d = destra(), q = (r, u, w) => V(io.x, base(io.x, io.z) + u, io.z).addScaledVector(d, r).addScaledVector(f, w), b = S.b;
      const c = new THREE.CatmullRomCurve3([q(-16, 74, 58), q(-20, 44, 46), q(-14, 24, 33), q(3, 14, 21), q(17, 17, 29), q(17, 24, 46), q(0, 27, 54), q(-15, 21, 42), q(-11, 13, 27), q(4, 17, 19), q(12, 30, 27), q(5, 40, 36), b.clone().add(V(0, 24, 0)).addScaledVector(f, 1), b.clone().add(V(0, -7, 0))], false, 'centripetal');
      S.tab = c.getSpacedPoints(420); S.lun = c.getLength(); X.mira(q(0, 22, 40), 0.7);
    },
    passo(t, dt) {
      comuni.uFl.value = Math.max(0, comuni.uFl.value - dt * 4.5); const v = S.v || (S.v = V(0, 0, 0));
      if (t > S.pross && t < 5.6) { // fulmini intorno
        S.pross = t + 0.32 + Math.random() * 0.45; const a = Math.random() * 6.28, r = 9 + Math.random() * 17, p = S.b.clone().add(V(Math.cos(a) * r, 0, Math.sin(a) * r)); p.y = alt(p.x, p.z); saette.lancia(p.clone().add(V(R() * 22, 62, R() * 22)), p, 0.75, 0.34, undefined, 2); comuni.uFl.value = 0.8 * forza + 0.2; fumo.scintille(p, 26, 9, [0.6, 1.3, 2.4], 0.2); fumo.polvere(p, 4, 0.8, [0.4, 0.42, 0.5]); suono.tuono(0.35 + Math.random() * 0.3); scuoti(0.22); if (S.colpi++ % 2 === 0) { ogg.travolgi(p, 1.2); gente.spavento(p, 22); }
      }
      if (t > 1) { if (!S.f) { S.f = 1; drago.visible = true; suono.ruggito(); bianco(1, [0.25, 0.65, 0.9]); lampo(0.75, 0.9, 1, 0.8); gente.spavento(S.b, 60); }
        const q = cl((t - 1) / 4.35), s = S.lun * (q * 0.72 + 0.28 * q * q * q * q) + (t > 5.35 ? (t - 5.35) * 60 : 0); posaDrago(Math.min(s, S.lun + 60)); masc.rotation.x = 0.28 + 0.3 * Math.sin(t * 2.4) ** 2 + 0.4 * ss(4.2, 4.8, t); v.copy(testa.position); X.mira(v, t < 5.3 ? 0.82 : 0.35);
        if (t > 1.7 && !S.colp) bianco(1 - ss(1.7, 2.3, t));
        if (testa.visible) { if (Math.random() < 0.75) fumo.scintille(v, 2, 3, [0.5, 1.4, 2.6], 0.26); if (Math.random() < dt * 14) { const k = S.tab[Math.max(0, (cl(s / S.lun) * 419 | 0) - (Math.random() * 60 | 0))]; saette.lancia(k, k.clone().add(V(R() * 9, R() * 9, R() * 9)), 0.16, 0.22, undefined, 0, 0.3); } } }
      if (t > 3.1 && S.f === 1) { S.f = 2; suono.ruggito(1.25); }
      if (t > 5.35 && !S.colp) { S.colp = true; X.ferma(0.16); bianco(1, [0.25, 0.65, 0.9]); P.uNeg.value = calmo(1); lampo(0.8, 0.95, 1, 0); suono.impatto(); scuoti(1); eroe.posa = 'fermo'; onda(S.b, 1); ogg.travolgi(S.b, 11); gente.travolgi(S.b, 15, 11); gente.spavento(S.b, 70); X.anello(S.b, [0.6, 1.5, 3], 42); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; saette.lancia(S.b.clone().add(V(0, 26, 0)), S.b.clone().add(V(Math.cos(a) * 13, 0, Math.sin(a) * 13)), 0.6, 0.75, undefined, 0); } fumo.scintille(S.b, leggero ? 180 : 320, 30, [0.6, 1.5, 3], 0.42); for (let i = 0; i < 34; i++) { const a = Math.random() * 6.28; fumo.nasci(S.b.x, S.b.y + 1, S.b.z, V(Math.cos(a) * 15, 2 + Math.random() * 7, Math.sin(a) * 15), [0.42, 0.5, 0.65], 2.8, 3, 9, 0, 0.7, -0.2, 1.5); } fossa(S.b, 7, 1.7, 0); }
      if (S.colp) { const s = t - 5.35; if (s > 0.12) P.uNeg.value = 0; bianco(1 - ss(0.7, 1.3, s)); if (s < 2 && Math.random() < dt * 16) { const a = Math.random() * 6.28, r = Math.random() * 10, p = S.b.clone().add(V(Math.cos(a) * r, 0.2, Math.sin(a) * r)); p.y = alt(p.x, p.z) + 0.2; saette.lancia(p, p.clone().add(V(R() * 5, Math.random() * 3, R() * 5)), 0.12, 0.25, undefined, 0, 0.35); } if (s > 1.5) { um.y = 0; X.mira(null); } if (s > 1.6) drago.visible = false; }
      return t > 7.6;
    }, fine() { drago.visible = false; um.y = 0; comuni.uFl.value = 0; }
  };
  const calmo = x => forza < 1 ? 0 : x;
  let nf = 0; function fossa(p, r, d, caldo) { fossi.uCr.value[nf++ % MAXB].set(p.x, p.z, r, d); comuni.uBr.value = caldo; }

  /* ---------------- Meteora ---------------- */
  const met = new THREE.Group(); met.visible = false; scene.add(met);
  const mg = new THREE.IcosahedronGeometry(1, 5); { const p = mg.attributes.position, v = V(0, 0, 0); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const h = 1 + 0.1 * Math.sin(v.x * 5 + v.y * 3) * Math.cos(v.z * 6) + 0.06 * Math.sin(v.y * 13 + v.x * 7) * Math.sin(v.z * 11) - 0.09 * Math.max(0, Math.sin(v.x * 7.3 + 2) * Math.sin(v.y * 6.1) * Math.sin(v.z * 7.7)); v.multiplyScalar(h); p.setXYZ(i, v.x, v.y, v.z); } mg.computeVertexNormals(); }
  const roccia = new THREE.Mesh(mg, new THREE.ShaderMaterial({ uniforms: { uT: comuni.uT }, vertexShader: 'varying vec3 vN,vP,vO;void main(){vO=position;vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*p;}', fragmentShader: `varying vec3 vN,vP,vO;uniform float uT;${RUMORE}
    void main(){vec3 n=normalize(vN);vec2 a=vO.xy*1.25+vO.z*.8,b=vO.zy*1.25-vO.x*.7;float r=fbm(a*2.),k=abs(fbm(a+fbm(b)*1.3)-.49),j=abs(fbm(b*2.1+3.)-.49);float cr=1.-smoothstep(0.,.075,k),c2=1.-smoothstep(0.,.045,j);float l=max(dot(n,normalize(vec3(.3,.8,.4))),0.);
    vec3 c=mix(vec3(.035,.02,.025),vec3(.24,.13,.1),r*l+.1);c+=vec3(2.6,.75,.09)*cr*(.7+.5*sin(uT*4.+r*12.))+vec3(2.4,.5,.05)*c2*.8;c+=vec3(1.1,.24,.03)*pow(1.-max(dot(n,normalize(-vP)),0.),3.);gl_FragColor=vec4(c,1.);}` })); met.add(roccia);
  const fiamma = new THREE.Mesh(new THREE.SphereGeometry(1, 36, 40), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uT: comuni.uT }, vertexShader: `varying vec3 vN,vP;varying float vC;varying vec2 vU;uniform float uT;void main(){vec3 p=position;float c=max(0.,-p.z);vC=c;vU=uv;float k=c*c;p.xy*=1.16+c*.25-k*.55+.09*sin(uT*19.+p.z*9.+p.x*5.)*c;p.z=p.z*(1.15+k*4.6);vec4 q=modelViewMatrix*vec4(p,1.);vP=q.xyz;vN=normalMatrix*normal;gl_Position=projectionMatrix*q;}`, fragmentShader: `varying vec3 vN,vP;varying float vC;varying vec2 vU;uniform float uT;${RUMORE} void main(){float f=abs(dot(normalize(vN),normalize(-vP)));float n=fbm(vec2(vU.x*14.,vC*4.-uT*6.));float a=smoothstep(.25,.75,n+.35-vC*.35)*smoothstep(0.,.5,f);vec3 c=mix(vec3(2.6,1.7,.6),vec3(1.7,.3,.03),smoothstep(0.,.8,vC));gl_FragColor=vec4(c*a*.7*(.05+.95*smoothstep(0.,.45,vC)),1.);}` })); fiamma.renderOrder = 4; met.add(fiamma);
  const mMet = {
    inizia() { S.b = bersaglio(38); S.da = S.b.clone().add(V(0, 118, 0)).addScaledVector(destra(), 46).addScaledVector(avanti(), 74); S.colp = false; S.pross = 0.9; S.f = 0; um.z = 1; eroe.posa = 'alza'; suono.minaccia(4.3); met.visible = true; met.position.copy(S.da); X.mira(S.b.clone().add(V(0, 34, 0)), 0.8); gente.spavento(S.b, 90); },
    passo(t, dt) {
      const q = cl((t - 0.8) / 3.5), k = q * q * (0.55 + 0.45 * q), R0 = 12, g = met.position.lerpVectors(S.da, S.b, k); comuni.uDir.value.copy(g).sub(V(io.x, io.y + 2, io.z)).normalize();
      if (!S.colp) {
        met.scale.setScalar(R0 * (0.5 + 0.5 * ss(0, 1.4, t))); met.lookAt(S.b); roccia.rotation.x += dt * 1.5; roccia.rotation.y += dt; X.mira(g.clone().lerp(S.b, 0.22), 0.85); scuoti(dt * (0.25 + q * 2.2)); P.uLinee.value = ss(0.55, 1, q) * 0.5;
        for (let i = 0; i < 3; i++) fumo.nasci(g.x + R() * 7, g.y + R() * 7, g.z + R() * 7, S.da.clone().sub(S.b).normalize().multiplyScalar(9).add(V(R() * 5, R() * 5, R() * 5)), i ? [2, 0.6, 0.08] : [0.12, 0.08, 0.08], 1.7, 3, 8, i ? 1 : 0, 0.5, 0, 0.5);
        if (Math.random() < dt * 24) { const o = V(io.x + R() * 34, 0, io.z).addScaledVector(avanti(), Math.random() * 30); o.y = base(o.x, o.z) + Math.random() * 7; fumo.nasci(o.x, o.y, o.z, V(R() * 2, 1.5 + Math.random() * 2, R() * 2), [2.2, 0.8, 0.12], 2, 0.13, 0.03, 1, 1, 0, 0.3); }
        if (t > S.pross && t < 3.9) { S.pross = t + 0.42; const a = Math.random() * 6.28, r = 12 + Math.random() * 18, p = S.b.clone().add(V(Math.cos(a) * r, 0, Math.sin(a) * r)); p.y = alt(p.x, p.z); saette.lancia(p.clone().add(V(16, 44, 26)), p, 0.9, 0.42, [2.4, 0.7, 0.08], 0, 0.012); fumo.scintille(p, 34, 11, [2.6, 1, 0.15], 0.3); for (let i = 0; i < 6; i++) fumo.nasci(p.x, p.y + 0.5, p.z, V(R() * 6, 2 + Math.random() * 5, R() * 6), i < 3 ? [2.4, 0.8, 0.1] : [0.2, 0.16, 0.15], 1.3, 1.2, 4, +(i < 3), 0.7, 0, 1.4); ogg.travolgi(p, 1.4); gente.travolgi(p, 3, 7); suono.crollo(0.6); scuoti(0.25); }
        if (t > 3.55) { X.lento(0.42); bianco(ss(3.55, 3.7, t), [0.95, 0.35, 0.07]); }
        if (q >= 1) { S.colp = true; S.ti = t; X.ferma(0.22); X.lento(1); P.uNeg.value = calmo(1); P.uLinee.value = 0; suono.impatto(1.3); scuoti(1); met.visible = false; onda(S.b, 1.4); fossa(S.b, 12.5, 4.3, 1); X.anello(S.b, [3, 1.1, 0.25], 62); X.anello(S.b, [2.4, 0.5, 0.1], 38); ogg.travolgi(S.b, 15); gente.travolgi(S.b, 24, 14); fumo.scintille(S.b.clone().add(V(0, 1, 0)), leggero ? 220 : 420, 36, [3, 1.2, 0.2], 0.55); eroe.posa = 'lancia';
          for (let i = 0; i < (leggero ? 60 : 110); i++) { const a = Math.random() * 6.28, c = i < 45, h = Math.random(); fumo.nasci(S.b.x + R() * 6, S.b.y + 1 + h * 4, S.b.z + R() * 6, c ? V(Math.cos(a) * (18 + h * 8), 1.5 + h * 3, Math.sin(a) * (18 + h * 8)) : V(Math.cos(a) * 3.5, 9 + h * 17, Math.sin(a) * 3.5), i % 3 === 0 ? [1.7, 0.5, 0.08] : [0.2, 0.14, 0.13], 3 + h * 2.4, 3, 11, i % 3 === 0 ? 1 : 0, 0.75, -0.3, c ? 1.5 : 0.9); } } }
      else { const s = t - S.ti; if (s > 0.1) P.uNeg.value = 0; if (S.f === 0 && s > 0.05) { S.f = 1; lampo(1, 0.86, 0.62, 1); } bianco(1 - ss(0.35, 1.1, s)); X.mira(S.b.clone().add(V(0, 9 * ss(0, 1.4, s), 0)), 0.55 * (1 - ss(2, 3, s))); comuni.uBr.value = 1.25 * (1 - s * 0.05); if (s > 1.4) eroe.posa = 'fermo'; if (s < 3.4 && Math.random() < dt * 26) { const a = Math.random() * 6.28, r = Math.random() * 9; fumo.nasci(S.b.x + Math.cos(a) * r, S.b.y - 2 + Math.random(), S.b.z + Math.sin(a) * r, V(R(), 3 + Math.random() * 4, R()), Math.random() < 0.6 ? [2.2, 0.7, 0.09] : [0.18, 0.14, 0.14], 1.9, 0.8, 3.4, +(Math.random() < 0.6), 0.55, 0, 0.4); } if (s > 2.2) { um.z = 0; X.mira(null); } return s > 3.6; }
      return false;
    }, fine() { met.visible = false; um.z = 0; P.uLinee.value = 0; X.lento(1); }
  };

  /* ---------------- Gelo ---------------- */
  const NC = leggero ? 130 : 210, cr = new THREE.InstancedMesh(new THREE.LatheGeometry([[1, 0], [0.86, 0.66], [0, 1]].map(a => new THREE.Vector2(...a)), 6).toNonIndexed(), new THREE.ShaderMaterial({ transparent: true, side: THREE.FrontSide, uniforms: { uT: comuni.uT }, vertexShader: 'varying vec3 vP,vO;varying float vH;void main(){vO=position;vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vH=position.y;vP=(viewMatrix*w).xyz;gl_Position=projectionMatrix*vec4(vP,1.);}', fragmentShader: `varying vec3 vP,vO;varying float vH;uniform float uT;${RUMORE}
    void main(){vec3 n=normalize(cross(dFdx(vP),dFdy(vP))),v=normalize(-vP);float f=pow(1.-max(dot(n,v),0.),1.6);vec3 r=reflect(-v,n);float l=.5+.5*n.y;float in1=fbm(vO.xz*3.+vO.y*vec2(2.,5.)-v.xy*1.4);
    vec3 c=mix(vec3(.03,.2,.42),vec3(.35,.82,1.),l*.7+in1*.35);c+=vec3(.75,1.05,1.2)*f*.9+vec3(1.6)*pow(max(dot(r,normalize(vec3(.4,.75,.4))),0.),22.);c+=vec3(.5,.9,1.1)*(1.-smoothstep(0.,.05,abs(in1-.5)))*.45;c+=vec3(.6,.75,.8)*smoothstep(.62,1.,vH)*.5;gl_FragColor=vec4(c,.82+.18*f);}` }), NC); cr.frustumCulled = false; cr.visible = false; scene.add(cr);
  const mGelo = {
    inizia() {
      const f = avanti(), d = destra(); S.f0 = f; S.d0 = d; S.b = bersaglio(30); S.colp = false; S.fio = false; S.c = []; um.w = 1; eroe.posa = 'lancia'; suono.gelo(); X.mira(S.b.clone().add(V(0, 9, 0)), 0.35); bianco(1, [0.25, 0.62, 0.95]); lampo(0.8, 0.95, 1, 0.7);
      const pt = (fw, lt, h, r, incl, dir, t0) => { const p = V(io.x, 0, io.z).addScaledVector(f, fw).addScaledVector(d, lt); p.y = alt(p.x, p.z) - 0.4; S.c.push({ p, h, r, q: new THREE.Quaternion().setFromAxisAngle(V(dir.z, 0, -dir.x).normalize(), incl).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), Math.random() * 6)), t0 }); };
      for (let i = 0; i < 26; i++) { const g = i < 5 ? 0 : i < 13 ? 1 : 2, a = i * 2.4, dir = f.clone().multiplyScalar(Math.cos(a)).addScaledVector(d, Math.sin(a)), r = [0.6, 2.4, 4.6][g]; pt(30 + Math.cos(a) * r, Math.sin(a) * r, [22, 16, 10][g] * (0.8 + Math.random() * 0.4), [1.7, 1.25, 0.95][g], [0.06, 0.36, 0.78][g], dir, 2.15 + g * 0.13 + Math.random() * 0.1); }
      while (S.c.length < NC) { const fw = 4.5 + Math.pow(Math.random(), 0.75) * 32, w = 2.2 + fw * 0.3, l = R() * 2 * w, e = Math.abs(l) / w, dir = d.clone().multiplyScalar(l < 0 ? -1 : 1).addScaledVector(f, 0.7).normalize(); pt(fw, l, (0.8 + Math.random() * 1.5 + e * 1.9) * (0.7 + fw * 0.022), 0.2 + Math.random() * 0.32 + e * 0.15, 0.2 + e * 0.5 + Math.random() * 0.2, dir, 0.55 + fw * 0.045 + Math.random() * 0.12); }
      cr.visible = true; S.fatti = 0;
    },
    passo(t, dt) {
      const g = comuni.uGh.value, M = new THREE.Matrix4(), s = V(0, 0, 0); if (!S.colp) { g.set(io.x + S.f0.x * 14, io.z + S.f0.z * 14, 3 + 52 * ss(0.1, 2.6, t), Math.min(1, t * 4)); bianco(1 - ss(0.75, 1.5, t)); }
      if (!S.colp) { S.c.forEach((c, i) => { const q = t - c.t0; let k = q <= 0 ? 0 : 1 - Math.exp(-q * 11) * Math.cos(q * 17); if (q > 0 && !c.via) { c.via = true; if (i % 3 === 0) { fumo.scintille(c.p.clone().add(V(0, 0.6, 0)), 5, 5, [0.8, 1.5, 1.9], 0.15); suono.cric(Math.min(1, c.h / 9)); } if (i % 5 === 0) fumo.nasci(c.p.x, c.p.y + 0.6, c.p.z, V(R() * 3, 1.4, R() * 3), [0.75, 0.92, 1], 1.5, 0.9, 3.2, 0, 0.5, -0.1, 1); if (c.h > 9) scuoti(0.16); } M.compose(c.p, c.q, s.set(c.r * Math.max(0.0001, Math.min(k, 1.1)), c.h * Math.max(0.0001, k), c.r * Math.max(0.0001, Math.min(k, 1.1)))); cr.setMatrixAt(i, M); }); cr.instanceMatrix.needsUpdate = true; }
      const od = 4 + (t - 0.55) / 0.045; while (S.fatti < 5 && od > 8 + S.fatti * 7) { const p = V(io.x, 0, io.z).addScaledVector(S.f0, 8 + S.fatti * 7); p.y = base(p.x, p.z); gente.travolgi(p, 3 + S.fatti, 5); S.fatti++; scuoti(0.2); }
      if (Math.random() < dt * 55 && t < 6) { const o = V(io.x + R() * 30, 0, io.z + R() * 30).addScaledVector(S.f0, 12); o.y = base(o.x, o.z) + 3 + Math.random() * 11; fumo.nasci(o.x, o.y, o.z, V(R() * 2 + 1, -1.2, R() * 2), [0.9, 1.1, 1.2], 3.4, 0.1, 0.09, 1, 0.9, 0.05, 0.1); }
      if (t > 2.15 && !S.fio) { S.fio = true; suono.fiore(); scuoti(0.55); X.mira(S.b.clone().add(V(0, 10, 0)), 0.72); X.anello(S.b, [0.6, 1.6, 2.2], 30); gente.travolgi(S.b, 8, 8); }
      if (t > 3.7 && !S.colp) { X.lento(0.25); bianco(ss(3.7, 3.85, t), [0.25, 0.62, 0.95]); }
      if (t > 4.15 && !S.colp) { S.colp = true; S.ti = t; X.lento(1); X.ferma(0.14); suono.vetro(); suono.impatto(0.6); scuoti(0.95); lampo(0.85, 0.97, 1, 0.9); onda(S.b.clone().add(V(0, 6, 0)), 1); cr.visible = false; eroe.posa = 'fermo'; X.anello(S.b, [0.8, 1.8, 2.4], 46);
        for (let i = 0; i < 5; i++) { const p = V(io.x, 0, io.z).addScaledVector(S.f0, 9 + i * 7); ogg.travolgi(p, 3 + i * 1.2); } S.c.forEach((c, i) => { const u = V(0, 1, 0).applyQuaternion(c.q), n = c.h > 6 ? 13 : 3; for (let k = 0; k < n; k++) { const o = c.p.clone().addScaledVector(u, c.h * Math.random()); fumo.nasci(o.x, o.y, o.z, V(R() * 13, Math.random() * 9, R() * 13), k % 3 ? [0.75, 0.95, 1.05] : [0.8, 1.7, 2.3], 1.2 + Math.random() * 1.3, k % 3 ? 0.32 : 0.24, 0.04, +(k % 3 === 0), 1, 9, 0.5); } }); }
      if (S.colp) { const q = t - S.ti; bianco(1 - ss(0.25, 0.9, q)); g.w = 1 - ss(1.4, 3.6, q); if (q > 1.2) { um.w = 0; X.mira(null); } return q > 3.6; }
      return false;
    }, fine() { cr.visible = false; um.w = 0; comuni.uGh.value.w = 0; X.lento(1); }
  };
  return { drago: mDrago, meteora: mMet, gelo: mGelo };
}
