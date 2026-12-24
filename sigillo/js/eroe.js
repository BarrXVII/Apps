// Il mago visto da fuori e la mano vista in prima persona.
import * as THREE from 'three';
import { posa, OSSA } from './mani.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), L = (c, o) => new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide, ...o });

export class Eroe {
  constructor() {
    const g = this.g = new THREE.Group(), B = this.busto = new THREE.Group(); g.add(B);
    const blu = L(0x3a3f74), scuro = L(0x26243c), cuoio = L(0x6a4a42), pelle = L(0xb07a60), sciarpa = L(0x2f8f8c), M = (geo, m, x, y, z, p = B) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
    this.luce = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 1.6, 1.7) }); this.occhi = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 1.6, 1.8) });
    // cappotto con lo spacco davanti, fluttua piano
    const pr = [[0.44, 0.04], [0.37, 0.3], [0.27, 0.7], [0.2, 0.98], [0.225, 1.2], [0.235, 1.33], [0.16, 1.43], [0.09, 1.48]].map(a => new THREE.Vector2(...a));
    this.cappotto = M(new THREE.LatheGeometry(pr, 28), blu, 0, 0, 0); this.cappotto.scale.z = 0.78; this.orlo = this.cappotto.geometry.attributes.position.array.slice();
    M(new THREE.CylinderGeometry(0.212, 0.212, 0.07, 20), cuoio, 0, 1, 0).scale.z = 0.8;
    for (const s of [-1, 1]) { M(new THREE.SphereGeometry(0.115, 14, 10), blu, s * 0.235, 1.34, 0); M(new THREE.CapsuleGeometry(0.07, 0.3, 4, 8), scuro, s * 0.12, 0.12, -0.02); M(new THREE.BoxGeometry(0.018, 0.62, 0.012), this.luce, s * 0.075, 0.72, -0.222).rotation.x = -0.2; }
    M(new THREE.CylinderGeometry(0.035, 0.035, 0.02, 14).rotateX(Math.PI / 2), this.luce, 0, 1.2, -0.182);
    // testa: cappuccio aperto davanti (-z), viso in ombra, sciarpa, ciuffi
    const T = this.testa = new THREE.Group(); T.position.set(0, 1.6, 0); B.add(T);
    const cp = M(new THREE.SphereGeometry(0.2, 28, 20, 1.5 * Math.PI + 0.62, 2 * Math.PI - 1.24), blu, 0, 0.02, 0.01, T); cp.scale.set(0.9, 1.12, 1);
    M(new THREE.ConeGeometry(0.13, 0.24, 14).rotateX(2.1), blu, 0, 0.09, 0.15, T);
    M(new THREE.SphereGeometry(0.146, 20, 16), pelle, 0, 0, -0.015, T).scale.set(0.93, 1.12, 0.98);
    M(new THREE.SphereGeometry(0.155, 20, 12, 0, 6.3, 1.72, 1.3), sciarpa, 0, 0.01, -0.02, T).scale.set(1, 1.2, 1.06);
    M(new THREE.CylinderGeometry(0.11, 0.155, 0.15, 18), sciarpa, 0, -0.17, 0, T);
    for (const s of [-1, 1]) { const o = M(new THREE.SphereGeometry(0.023, 12, 8), this.occhi, s * 0.052, 0.022, -0.146, T); o.scale.set(1.3, 0.55, 0.5); o.rotation.z = s * 0.2; const c = M(new THREE.BoxGeometry(0.062, 0.012, 0.02), scuro, s * 0.054, 0.052, -0.15, T); c.rotation.z = s * 0.28; }
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.3, c = M(new THREE.ConeGeometry(0.026, 0.12, 6), scuro, Math.sin(a) * 0.125, 0.1, -Math.cos(a) * 0.137 - 0.004, T); c.rotation.set(-0.3 + Math.PI, 0, a * 0.6); }
    // braccia a due ossa
    const cl = new THREE.CylinderGeometry(1, 1, 1, 12).translate(0, 0.5, 0);
    this.br = [-1, 1].map(s => {
      const a = { s, su: M(cl, blu, 0, 0, 0), giu: M(cl, scuro, 0, 0, 0), go: M(new THREE.SphereGeometry(0.068, 10, 8), blu, 0, 0, 0), mano: new THREE.Group(), anelli: [0, 1, 2].map(() => M(new THREE.TorusGeometry(0.062, 0.0065, 6, 20).rotateX(Math.PI / 2), this.luce, 0, 0, 0)), ora: V(s * 0.3, 0.86, -0.05) };
      B.add(a.mano); M(new THREE.SphereGeometry(0.052, 12, 10), cuoio, 0, 0.03, 0, a.mano).scale.set(0.9, 1.1, 0.6);
      a.dita = [-1, 1].map(k => { const d = M(new THREE.CapsuleGeometry(0.0135, 0.1, 4, 8), cuoio, k * 0.011, 0.115, -0.01, a.mano); d.rotation.z = k * 0.13; return d; });
      return a;
    });
    // spada
    const S = this.spada = new THREE.Group(), lama = new THREE.MeshLambertMaterial({ color: 0xc8d4ee, emissive: 0x3a4a70 });
    M(new THREE.BoxGeometry(0.045, 0.95, 0.012), lama, 0, 0.62, 0, S); M(new THREE.ConeGeometry(0.032, 0.12, 4), lama, 0, 1.15, 0, S).scale.z = 0.35; M(new THREE.BoxGeometry(0.2, 0.03, 0.035), cuoio, 0, 0.14, 0, S); M(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 8), scuro, 0, 0.03, 0, S);
    this.br[1].mano.add(S); S.visible = false; this.posa = 'fermo'; this.t = 0; this.passi = 0;
  }
  passo(dt, vel = 0) {
    this.t += dt; const t = this.t, r = Math.sin(t * 1.7) * 0.012, w = Math.sin(t * 9) * 0.12 * Math.min(1, vel);
    const P = {
      fermo: [[-0.3, 0.86 + r, -0.04 + w], [0.3, 0.86 + r, -0.04 - w]],
      vuoto: [[-0.2, 1.02, -0.3], [0.1, 1.46, -0.31]],
      alza: [[-0.31, 0.9, 0.05], [0.24, 1.88 + r, -0.2]],
      lancia: [[-0.32, 1.38, 0.02], [0.13, 1.36, -0.52]],
    }[this.posa], k = 1 - Math.exp(-dt * (this.posa === 'lancia' ? 22 : 9));
    this.br.forEach((a, i) => {
      a.ora.lerp(V(...P[i]), k); const S = V(a.s * 0.235, 1.35, 0), D = a.ora.clone().sub(S), l = Math.min(D.length(), 0.6), u = D.clone().normalize(), h = Math.sqrt(Math.max(0, 0.31 * 0.31 - l * l / 4));
      const fuori = V(a.s * 0.8, -0.7, 0.35); fuori.addScaledVector(u, -fuori.dot(u)).normalize(); const E = S.clone().addScaledVector(u, l / 2).addScaledVector(fuori, h), H = S.clone().addScaledVector(u, l);
      const os = (m, A, C, r1) => { const d = C.clone().sub(A), n = d.length(); m.position.copy(A); m.scale.set(r1, n, r1); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); };
      os(a.su, S, E, 0.068); os(a.giu, E, H, 0.052); a.go.position.copy(E); a.mano.position.copy(H); a.mano.quaternion.copy(a.giu.quaternion);
      if (this.posa === 'vuoto' && i) a.mano.rotation.set(0, 0, 0.12); if (this.posa === 'alza' && i) a.mano.rotation.set(-0.12, 0, 0.1);
      a.anelli.forEach((o, j) => { o.position.lerpVectors(E, H, 0.3 + j * 0.24); o.quaternion.copy(a.giu.quaternion); });
      a.dita.forEach(d => d.visible = !i || !this.spada.visible);
    });
    const p = this.cappotto.geometry.attributes.position, o = this.orlo;
    for (let i = 0; i < p.count; i++) { const y = o[i * 3 + 1], f = Math.max(0, 0.9 - y), a = Math.atan2(o[i * 3], o[i * 3 + 2]), q = 1 + f * 0.16 * Math.sin(a * 6 + t * 2.2) + f * 0.08 * Math.sin(a * 2 - t * 3); p.setXYZ(i, o[i * 3] * q, y, o[i * 3 + 2] * q + f * f * 0.12 * (1 + Math.sin(t * 1.9))); }
    p.needsUpdate = true;
  }
}

/** Mano e avambraccio in prima persona: capsule rastremate, una per osso, deformate nella scheda grafica. */
export class ManoFP {
  constructor() {
    const D = [0.0125, 0.0106, 0.0098, 0.0086], cat = this.cat = [[0, 1, 0.02, 0.0185], [1, 2, 0.0185, 0.0145], [2, 3, 0.0145, 0.0118], [3, 4, 0.0118, 0.0096], [2, 5, 0.0135, 0.0135], [1, 5, 0.017, 0.0145], [0, 21, 0.0225, 0.046], [5, 17, 0.0135, 0.0125]];
    for (const b of [5, 9, 13, 17]) { cat.push([0, b, 0.0225, 0.0155]); for (let k = 0; k < 3; k++) cat.push([b + k, b + k + 1, k ? D[k] : 0.0148, D[k + 1]]); }
    const n = cat.length, c = new THREE.CapsuleGeometry(1, 1, 10, 22), g = new THREE.InstancedBufferGeometry(); g.index = c.index; g.setAttribute('position', c.attributes.position); g.setAttribute('normal', c.attributes.normal); g.instanceCount = n;
    this.A = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); this.B = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    g.setAttribute('aA', this.A); g.setAttribute('aB', this.B); g.setAttribute('aF', new THREE.InstancedBufferAttribute(new Float32Array(cat.map(x => +(x[1] === 21))), 1));
    this.u = { uPunta: { value: V(0, 0, 0) }, uAcc: { value: 0 } };
    this.o = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.u,
      vertexShader: `attribute vec4 aA,aB;attribute float aF;varying float vB;varying vec3 vN,vP;
      void main(){vec3 d=aB.xyz-aA.xyz;float l=max(length(d),1e-4);vec3 y=d/l,x=normalize(cross(y,vec3(.12,.2,1.))),z=cross(x,y);
      float t=step(0.,position.y);float r=mix(aA.w,aB.w,t);vec3 q=position;q.y-=t-.5;vec3 p=mix(aA.xyz,aB.xyz,t)+(x*q.x+y*q.y+z*q.z)*r;
      vB=aF*t;vN=normalize(x*normal.x+y*normal.y+z*normal.z);vP=p;gl_Position=projectionMatrix*vec4(p,1.);}`,
      fragmentShader: `varying float vB;varying vec3 vN,vP;uniform vec3 uPunta;uniform float uAcc;
      void main(){vec3 n=normalize(vN),v=normalize(-vP);float l=dot(n,normalize(vec3(-.45,.8,.45)))*.5+.5;float r=pow(1.-max(dot(n,v),0.),2.6);
      vec3 mano=mix(vec3(.05,.018,.09),vec3(.44,.2,.3),l*l),br=mix(vec3(.17,.07,.07),vec3(.85,.56,.42),l*l);
      float f=abs(fract(vB*9.)-.5);br*=.8+.2*smoothstep(.5,.36,f);
      vec3 c=mix(mano,br,smoothstep(.04,.2,vB));float d=distance(vP,uPunta);
      c+=vec3(1.,.55,.18)*uAcc*(.5*exp(-d*14.)*(.4+l)+r*.7*exp(-d*7.));c+=vec3(.45,.3,.75)*r*.3;gl_FragColor=vec4(c,1.);}`,
    }));
    this.o.frustumCulled = false;
  }
  /** p: 21 punti; la punta finisce in T (spazio della camera) */
  aggiorna(p, T, scala, pizzico, meta) {
    const c = pizzico ? [0, 1, 2].map(k => (p[4][k] + p[8][k]) / 2) : p[8], Q = p.map(a => [T.x + (a[0] - c[0]) * scala, T.y + (a[1] - c[1]) * scala, T.z + (a[2] - c[2]) * scala]);
    const w = Q[0], lato = T.x >= -0.02 ? 1 : -1; Q[21] = [w[0] * 0.55 + lato * meta.x * 0.75, Math.min(w[1] - 0.24, -meta.y - 0.12), w[2] + 0.1];
    this.cat.forEach(([a, b, ra, rb], i) => { this.A.setXYZW(i, ...Q[a], ra * scala); this.B.setXYZW(i, ...Q[b], rb * scala); }); this.A.needsUpdate = this.B.needsUpdate = true;
  }
}
/** Disegnino del segno per i pulsanti. */
export function icona(nome) {
  const p = posa(nome), T = a => `${(32 + a[0] * 260).toFixed(1)} ${(56 - (a[1] + a[2] * -0.25) * 260).toFixed(1)}`;
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="${OSSA.map(([a, b]) => `M${T(p[a])}L${T(p[b])}`).join('')}"/></svg>`;
}
