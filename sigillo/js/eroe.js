// Il mago, low poly: corpo animato (fermo, passo, corsa, aria, atterraggio) e mani con le dita vere, che fanno i segni.
import * as THREE from 'three';
import { posa, OSSA } from './mani.js';
import { standard } from './luce.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), L = (c, o) => standard(c, { ruv: 0.86, flatShading: true, ...o }), cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;

/** Mano fatta di blocchi, una per osso. Spazio: polso all'origine, dita +y, dorso verso +z, pollice verso -x (è una destra). */
export class Mano {
  constructor(mat, polso, scala = 1) {
    this.o = new THREE.Group(); this.o.scale.setScalar(scala); this.p = posa('riposo'); this.ossa = [];
    const g = (a, b) => new THREE.CylinderGeometry(b, a, 1, 6).translate(0, 0.5, 0), W = [[0.0135, 0.012], [0.012, 0.0105], [0.0105, 0.0085]];
    const m = (geo, ma) => { const x = new THREE.Mesh(geo, ma); x.castShadow = true; this.o.add(x); return x; };
    for (const b of [5, 9, 13, 17]) for (let k = 0; k < 3; k++) this.ossa.push([m(g(...W[k].map(x => x * (b === 17 ? 0.86 : 1))), mat), b + k, b + k + 1]);
    [[1, 2, 0.017, 0.0155], [2, 3, 0.0155, 0.013], [3, 4, 0.013, 0.0095]].forEach(([a, b, r, s]) => this.ossa.push([m(g(r, s), mat), a, b]));
    // palmo: un solo blocco, più largo verso le dita
    const pg = new THREE.BoxGeometry(1, 1, 1), q = pg.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) < 0) { q.setX(i, q.getX(i) * 0.7); q.setZ(i, q.getZ(i) * 0.95); } this.palmo = m(pg, mat); this.palmo.scale.set(0.09, 0.098, 0.031);
    this.polso = m(new THREE.CylinderGeometry(0.031, 0.038, 0.05, 7), polso);
    this.metti(this.p);
  }
  metti(p) {
    const a = V(0, 0, 0), d = V(0, 0, 0), Y = V(0, 1, 0), P = i => V(p[i][0], p[i][1], p[i][2]);
    for (const [m, i, j] of this.ossa) { a.set(...p[i]); d.set(...p[j]).sub(a); const l = d.length() || 1e-4; m.position.copy(a); m.scale.set(1, l * 1.12, 1); m.quaternion.setFromUnitVectors(Y, d.divideScalar(l)); }
    const o = P(0), y = P(9).add(P(13)).multiplyScalar(0.5).sub(o), l = y.length() || 1e-4; y.divideScalar(l); const x = P(17).sub(P(5)); x.addScaledVector(y, -x.dot(y)).normalize(); const z = V(0, 0, 0).crossVectors(x, y), M = new THREE.Matrix4().makeBasis(x, y, z);
    this.palmo.quaternion.setFromRotationMatrix(M); this.palmo.position.copy(o).addScaledVector(y, l * 0.55); this.palmo.scale.y = l * 1.06; this.polso.quaternion.copy(this.palmo.quaternion); this.polso.position.copy(o).addScaledVector(y, 0.002);
  }
  verso(p, k) { this.p = this.p.map((a, i) => [mix(a[0], p[i][0], k), mix(a[1], p[i][1], k), mix(a[2], p[i][2], k)]); this.metti(this.p); }
}
/** Rotazione che porta le dita verso F e il palmo verso N. */
export function giraMano(F, N) { const y = V(...F).normalize(), z = V(...N).negate(); z.addScaledVector(y, -z.dot(y)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, 0).crossVectors(y, z), y, z)); }

// Pose nel corpo del mago: davanti è -z, destra +x. Per ogni mano: posizione, dita, palmo, segno.
const SU = [0, 1, 0], AVANTI = [0, 0, -1], POSE = {
  fermo: [[[-0.31, 0.87, -0.03], [-0.08, -1, -0.12], [1, 0, 0.1], 'riposo'], [[0.31, 0.87, -0.03], [0.08, -1, -0.12], [-1, 0, 0.1], 'riposo']],
  vuoto: [[[-0.19, 1.05, -0.3], [0.8, 0.5, -0.2], [0, -0.3, 1], 'riposo'], [[0.11, 1.45, -0.33], SU, [-1, 0, -0.35], 'due']],
  alza: [[[-0.34, 0.95, 0.02], [-0.3, -1, -0.2], [1, 0, -0.2], 'palmo'], [[0.27, 1.82, -0.2], SU, AVANTI, 'palmo']],
  spada: [[[-0.36, 0.98, -0.05], [-0.4, -0.7, -0.5], [0.4, -0.5, -0.6], 'palmo'], [[0.27, 1.78, -0.16], AVANTI, [-1, 0, 0], 'pugno']],
  lancia: [[[-0.34, 1.2, 0.16], [-0.6, -0.5, 0.4], [0, -0.6, 0.6], 'palmo'], [[0.14, 1.38, -0.55], SU, AVANTI, 'palmo']],
  punta: [[[-0.34, 1.05, 0.14], [-0.4, -0.8, 0.2], [0, -0.3, 0.8], 'pugno'], [[0.14, 1.4, -0.56], AVANTI, [0, -1, 0], 'punta']],
  spinge: [[[-0.16, 1.32, -0.5], [-0.2, 1, 0], AVANTI, 'palmo'], [[0.16, 1.32, -0.5], [0.2, 1, 0], AVANTI, 'palmo']],
  schianto: [[[-0.3, 0.95, 0.1], [-0.2, -1, 0.1], [1, 0, 0], 'pugno'], [[0.2, 0.98, -0.48], [0, -0.35, -1], [0, -1, 0.35], 'pugno']],
};

export class Eroe {
  constructor() {
    const g = this.g = new THREE.Group(), C = this.corpo = new THREE.Group(), B = this.busto = new THREE.Group(); g.add(C); C.add(B);
    const blu = L(0x3d4690), blu2 = L(0x2c3270), scuro = L(0x25243e), cuoio = L(0x7c5240, { ruv: 0.5 }), pelle = L(0xd09a78, { ruv: 0.6 }), sciarpa = L(0x35b0a4, { pas: 0.6 }), oro = L(0xf0c25a, { ruv: 0.3, met: 0.9 }), M = (geo, m, x, y, z, p = B) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; p.add(o); return o; };
    const luce = this.luce = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 1.6, 1.7) }), cn = (r, h, n) => new THREE.ConeGeometry(r, h, n), pr = a => a.map(q => new THREE.Vector2(...q));
    // giacca, mantellina, cintura
    M(new THREE.LatheGeometry(pr([[0.2, 0.86], [0.185, 1.0], [0.235, 1.2], [0.25, 1.33], [0.16, 1.44], [0.08, 1.5]]), 9), blu, 0, 0, 0).scale.z = 0.74;
    M(new THREE.CylinderGeometry(0.205, 0.215, 0.075, 9), cuoio, 0, 0.98, 0).scale.z = 0.8; M(new THREE.BoxGeometry(0.085, 0.085, 0.03), oro, 0, 0.98, -0.175); M(new THREE.OctahedronGeometry(0.045), luce, 0, 1.24, -0.185).scale.z = 0.5;
    for (const s of [-1, 1]) { const l = M(new THREE.BoxGeometry(0.075, 0.36, 0.025), scuro, s * 0.075, 1.22, -0.168); l.rotation.set(-0.1, 0, s * 0.2); const sp = M(cn(0.145, 0.17, 6), blu2, s * 0.235, 1.38, 0); sp.rotation.z = -s * 0.5; sp.scale.z = 0.95; M(new THREE.CylinderGeometry(0.148, 0.15, 0.025, 6), oro, s * 0.258, 1.315, 0).rotation.z = -s * 0.5; }
    M(new THREE.BoxGeometry(0.1, 0.12, 0.07), cuoio, 0.2, 0.92, -0.06); M(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 6), cuoio, -0.21, 0.9, -0.04).rotation.z = 0.2;
    // falda del cappotto: aperta davanti, si muove col passo
    this.falda = M(new THREE.LatheGeometry(pr([[0.4, 0.3], [0.345, 0.5], [0.28, 0.72], [0.215, 0.98]]), 11, Math.PI + 0.36, 2 * Math.PI - 0.72), blu, 0, 0, 0); this.orlo = this.falda.geometry.attributes.position.array.slice();
    // testa: cappuccio a punta, viso, sciarpa con due code
    const T = this.testa = new THREE.Group(); T.position.set(0, 1.62, 0); B.add(T);
    const vg = new THREE.IcosahedronGeometry(0.155, 1); { const q = vg.attributes.position; for (let i = 0; i < q.count; i++) if (q.getY(i) < 0) q.setX(i, q.getX(i) * (1 + q.getY(i) * 1.6)); } M(vg, pelle, 0, 0.01, -0.02, T).scale.y = 1.1;
    const cp = M(new THREE.SphereGeometry(0.215, 10, 7, 1.5 * Math.PI + 0.68, 2 * Math.PI - 1.36), blu, 0, 0.025, 0.012, T); cp.scale.set(0.95, 1.12, 1.02); const pt = M(cn(0.15, 0.34, 6), blu2, 0, 0.11, 0.19, T); pt.rotation.x = 2.05; for (const s of [-1, 1]) M(new THREE.BoxGeometry(0.03, 0.27, 0.05), oro, s * 0.128, 0.03, -0.155, T).rotation.set(0.05, 0, s * 0.12);
    M(new THREE.BoxGeometry(0.22, 0.03, 0.05), oro, 0, 0.19, -0.11, T);
    M(new THREE.CylinderGeometry(0.115, 0.15, 0.085, 8), sciarpa, 0, -0.085, -0.02, T); M(new THREE.CylinderGeometry(0.13, 0.175, 0.13, 8), sciarpa, 0, -0.18, 0, T);
    this.occhi = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 1.6, 1.8) }); for (const s of [-1, 1]) { const o = M(new THREE.BoxGeometry(0.045, 0.026, 0.02), this.occhi, s * 0.055, 0.02, -0.162, T); o.rotation.set(0, s * -0.3, s * 0.2); M(new THREE.BoxGeometry(0.07, 0.018, 0.025), scuro, s * 0.056, 0.055, -0.165, T).rotation.z = s * 0.3; }
    for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 0.36, c = M(cn(0.036, 0.13, 4), scuro, Math.sin(a) * 0.13, 0.115, -Math.cos(a) * 0.14 - 0.02, T); c.rotation.set(2.7, 0, a * 0.7); }
    this.code = [-1, 1].map(s => { const n = 7, gg = new THREE.PlaneGeometry(0.13, 1, 1, n - 1), m = new THREE.Mesh(gg, sciarpa); m.castShadow = true; m.frustumCulled = false; B.add(m); return { m, s, n }; });
    // gambe: coscia, stinco, stivale
    this.gambe = [-1, 1].map(s => { const c = new THREE.Group(), k = new THREE.Group(), p = new THREE.Group(); c.position.set(s * 0.105, 0.88, 0); C.add(c); M(new THREE.CylinderGeometry(0.095, 0.075, 0.42, 7), scuro, 0, -0.2, 0, c); k.position.y = -0.41; c.add(k); M(new THREE.CylinderGeometry(0.085, 0.066, 0.36, 7), cuoio, 0, -0.19, 0, k); M(new THREE.CylinderGeometry(0.1, 0.095, 0.05, 7), oro, 0, -0.04, 0, k); p.position.y = -0.39; k.add(p); const st = new THREE.BoxGeometry(0.125, 0.11, 0.29), q = st.attributes.position; for (let i = 0; i < q.count; i++) if (q.getZ(i) < 0 && q.getY(i) > 0) q.setY(i, 0.005); M(st, cuoio, 0, -0.02, -0.055, p); return { c, k, p, s }; });
    // braccia a due ossa e mani
    const cil = (a, b) => new THREE.CylinderGeometry(b, a, 1, 7).translate(0, 0.5, 0);
    this.br = [-1, 1].map((s, i) => { const a = { s, su: M(cil(0.082, 0.066), blu, 0, 0, 0), giu: M(cil(0.058, 0.05), scuro, 0, 0, 0), polsino: M(cil(0.085, 0.07), blu2, 0, 0, 0), anello: M(new THREE.TorusGeometry(0.082, 0.01, 4, 7).rotateX(Math.PI / 2), luce, 0, 0, 0), mano: new Mano(pelle, cuoio, 1.32), ora: V(...POSE.fermo[i][0]), q: giraMano(POSE.fermo[i][1], POSE.fermo[i][2]) }; B.add(a.mano.o); return a; });
    // la spada sta nel pugno destro: la lama esce dalla parte del pollice
    const S = this.spada = new THREE.Group(), lama = standard(0xdfe6f6, { ruv: 0.14, met: 1, emissive: 0x1a2440, flatShading: true }); S.position.set(0.004, 0.078, -0.03); S.rotation.z = Math.PI / 2; S.scale.setScalar(0.8); this.br[1].mano.o.add(S);
    const lg = new THREE.CylinderGeometry(0.026, 0.036, 0.9, 4); lg.scale(1, 1, 0.34); M(lg, lama, 0, 0.6, 0, S); M(cn(0.026, 0.13, 4), lama, 0, 1.115, 0, S).scale.z = 0.34; const gd = M(new THREE.CylinderGeometry(0.02, 0.035, 0.24, 5), oro, 0, 0.13, 0, S); gd.rotation.z = Math.PI / 2; M(new THREE.OctahedronGeometry(0.03), luce, 0, 0.13, 0, S); M(new THREE.CylinderGeometry(0.017, 0.017, 0.2, 6), cuoio, 0, 0.02, 0, S); M(new THREE.OctahedronGeometry(0.03), oro, 0, -0.1, 0, S);
    S.visible = false; this.posa = 'fermo'; this.segno = null; this.viva = null; this.t = 0; this.fase = 0; this.corsa = 0; this.volo = 0; this.botta = 0; this.piega = 0; this.stato = 'fermo';
  }
  /**
   * Il codice guida velocità e rotazione; l'animazione segue (nessun root motion).
   * m: { vel (m/s), aria, vy, curva } · viva: mano vera davanti alla webcam { p, punto, sinistra }
   */
  passo(dt, m = { vel: 0 }) {
    this.t += dt; const t = this.t, ex = k => 1 - Math.exp(-dt * k), v = m.vel || 0;
    // stati espliciti: aria → atterra → fermo / passo / corsa
    const prima = this.stato; this.stato = m.aria ? 'aria' : prima === 'aria' ? 'atterra' : prima === 'atterra' && this.botta > 0.35 ? 'atterra' : v > 6 ? 'corsa' : v > 0.3 ? 'passo' : 'fermo';
    if (this.stato === 'atterra' && prima === 'aria') this.botta = 1; this.botta = Math.max(0, this.botta - dt * 4.5);
    this.volo += ((this.stato === 'aria' ? 1 : 0) - this.volo) * ex(14); this.corsa += (cl(v / 8.2) - this.corsa) * ex(9); this.piega += (cl(m.curva || 0, -1, 1) - this.piega) * ex(6);
    const k = this.corsa, muove = cl(this.corsa * 5) * (1 - this.volo), falcata = mix(1.5, 3.4, k); this.fase += dt * v / falcata * Math.PI * 2; const f = this.fase, A = mix(0.42, 0.98, k) * muove, giu = Math.sin(this.botta * Math.PI) * 0.13;
    this.gambe.forEach((q, i) => {
      const a = f + i * Math.PI, sw = Math.sin(a), al = Math.max(0, Math.sin(a + 1.9)); let c = sw * A + 0.1 * k * muove, g = -(0.12 + al * mix(0.75, 1.75, k)) * muove; // rotazione +x: gamba avanti (davanti è -z)
      c = mix(c, i ? 1.05 : -0.25, this.volo); g = mix(g, i ? -1.35 : -0.75, this.volo); c += giu * 5; g -= giu * 10; q.c.rotation.set(c, 0, 0); q.k.rotation.x = g; q.p.rotation.x = -(c + g) * 0.6 * (1 - this.volo * 0.5);
    });
    const re = Math.sin(t * 1.8) * 0.008; this.corpo.position.y = Math.abs(Math.cos(f)) * mix(0.02, 0.06, k) * muove - 0.02 * muove - giu; this.corpo.rotation.set(-(k * 0.24 * muove + this.volo * cl(-(m.vy || 0) * 0.02, -0.12, 0.16)), 0, this.piega * k * 0.2);
    this.busto.rotation.y = Math.sin(f) * 0.16 * muove; this.testa.rotation.set(k * 0.2 * muove + re, -this.busto.rotation.y * 0.8, 0);
    const P = POSE[this.posa] || POSE.fermo, riposo = this.posa === 'fermo', veloce = ex(this.posa === 'lancia' || this.posa === 'schianto' ? 22 : riposo ? 16 : 11), vm = this.viva;
    this.br.forEach((a, i) => {
      let [p, F, N, s] = P[i], q = giraMano(F, N), dita = null, spec = i ? 1 : -1; p = V(...p);
      if (riposo) { const sw = -Math.sin(f + i * Math.PI), c = k * muove; p.add(V(-a.s * 0.09 * c, c * 0.2 + re + Math.max(0, sw) * 0.2 * c, -sw * mix(0.17, 0.3, k) * muove - 0.05 * c)); if (c > 0.35) s = 'pugno'; q = giraMano([F[0], mix(F[1], -0.15, c), mix(F[2], -1, c)], N); if (this.volo > 0.05) p.lerp(V(a.s * 0.56, 1.22 + (i ? 0.1 : 0), -0.12), this.volo * 0.85); }
      else if (i && this.segno && !['spada', 'punta', 'schianto'].includes(this.posa)) s = this.segno;
      if (vm && (vm.sinistra ? 0 : 1) === i) { p = V(a.s * 0.12 + vm.punto.x * 0.42, 1.42 + vm.punto.y * 0.32, -0.42); q = new THREE.Quaternion(); dita = vm.p; spec = 1; } // la mano vera: stessa vista di chi gioca, quindi niente rotazioni
      a.ora.lerp(p, veloce); a.q.slerp(q, veloce); a.mano.o.scale.x = Math.abs(a.mano.o.scale.y) * spec; a.mano.verso(dita || posa(s), dita ? 0.6 : ex(16));
      const S = V(a.s * 0.235, 1.35, 0), D = a.ora.clone().sub(S), l = Math.min(D.length(), 0.6), u = D.clone().normalize(), h = Math.sqrt(Math.max(0, 0.31 * 0.31 - l * l / 4)), fuori = V(a.s * 0.75, -0.75, 0.55); fuori.addScaledVector(u, -fuori.dot(u)).normalize();
      const E = S.clone().addScaledVector(u, l / 2).addScaledVector(fuori, h), H = S.clone().addScaledVector(u, l), os = (m, A, C, da = 0, w = 1) => { const d = C.clone().sub(A), n = d.length(); m.position.copy(A).addScaledVector(d, da); m.scale.set(w, n * (1 - da), w); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.divideScalar(n || 1)); };
      os(a.su, S, E); os(a.giu, E, H); os(a.polsino, H, E); a.polsino.scale.y = 0.13; a.polsino.position.lerpVectors(H, E, 0.12); a.anello.position.lerpVectors(H, E, 0.17); a.anello.quaternion.copy(a.giu.quaternion); a.mano.o.position.copy(H); a.mano.o.quaternion.copy(a.q);
    });
    // stoffa: la falda segue le gambe e resta indietro quando si corre
    const p = this.falda.geometry.attributes.position, o = this.orlo; for (let i = 0; i < p.count; i++) { const y = o[i * 3 + 1], c = Math.max(0, 0.98 - y) / 0.68, a = Math.atan2(o[i * 3], o[i * 3 + 2]), q = 1 + c * (0.05 * Math.sin(a * 5 + t * 2.2) + 0.05 * k + this.volo * 0.32); p.setXYZ(i, o[i * 3] * q + Math.sin(f) * 0.05 * c * muove * Math.sign(o[i * 3]) * Math.sin(a), y + c * (this.volo * 0.13 + k * 0.05 * Math.sin(f * 2 + a)), o[i * 3 + 2] * q * 0.86 + c * c * (k * 0.3 + 0.03 * Math.sin(t * 1.7))); } p.needsUpdate = true;
    for (const { m: r, s, n } of this.code) { const q = r.geometry.attributes.position; for (let i = 0; i < n; i++) { const u = i / (n - 1), w = 0.055 * (1 - u * 0.25), vl = cl(k + this.volo * 0.5), x = s * 0.07 + s * u * 0.05 + Math.sin(t * 2.6 + u * 4 + s) * 0.05 * u, y = 1.46 - u * mix(0.56, 0.16, vl) + Math.sin(t * 7 - u * 6 + s) * 0.07 * u * vl + this.volo * u * 0.2, z = 0.15 + u * mix(0.1, 0.66, vl) + 0.02 * Math.sin(t * 2 + u * 3); q.setXYZ(i * 2, x - w, y, z); q.setXYZ(i * 2 + 1, x + w, y, z + 0.02); } q.needsUpdate = true; }
  }
}
/** Disegnino del segno per i pulsanti. */
export function icona(nome) {
  const p = posa(nome), T = a => `${(32 + a[0] * 260).toFixed(1)} ${(56 - (a[1] + a[2] * -0.25) * 260).toFixed(1)}`;
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="${OSSA.map(([a, b]) => `M${T(p[a])}L${T(p[b])}`).join('')}"/></svg>`;
}
