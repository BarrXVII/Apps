/** Il lato crudo: gocce che volano e macchiano, pozze che si allargano, getti dai monconi, brandelli e lente sporca. */
import * as T from 'three';
import { R, mondo, strato, CASA, MOBILE, IO, v3 } from './fisica';
import { allunga, polso, portataGetto, raggioPozza, velocitaGetto } from './ferri';
import { caso } from './tex';

const tC = new T.Color(), NG = 640, NM = 900, NP = 240, NB = 90;
const fra = (a: number, b: number) => a + (b - a) * caso(), SU = new T.Vector3(0, 1, 0), AV = new T.Vector3(0, 0, 1);
/** `urto`: tra quanto sbatte, e su cosa. `prec`: la goccia uscita prima dallo stesso buco: finché sono vicine il getto è un filo solo. `l`: litri. */
interface Goccia { p: T.Vector3; v: T.Vector3; r: number; col: T.Color; viva: boolean; urto: number; n: T.Vector3 | null; q: T.Vector3 | null; fermo: boolean; prec: Goccia | null; eta: number; l: number }
interface Pozza { x: number; z: number; y: number; l: number; m: Macchia }
/** Un buco da cui esce sangue in pressione. `press`: 0-1, col battito dentro. `perso`: litri usciti in questo passo. */
export interface Vena { da: () => { p: T.Vector3; d: T.Vector3 } | null; press: () => number; r: number; col: number; perso?: (l: number) => void; /** secondi, per i getti che finiscono da soli */ t: number; f: number; ult: Goccia | null; a: number; chiude: number }
interface Macchia { p: T.Vector3; q: T.Quaternion; r: number; fin: number; vel: number; k: number; /** quanto è allungata */ e?: number }
interface Brandello { p: T.Vector3; v: T.Vector3; q: T.Quaternion; a: T.Vector3; s: T.Vector3; vita: number; muro: number; n: T.Vector3 | null; col: number; urti: number }
const MAX_VENE = 16, TRATTO = 0.15;

/** Carne tagliata: grumo irregolare. Il rumore dipende dal punto, così le facce restano attaccate. */
export function grumo(r: number, y = 1, det = 1, k = 0.25) {
  const g = new T.IcosahedronGeometry(r, det), p = g.getAttribute('position'), s = caso() * 50;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), a = p.getY(i), z = p.getZ(i), h = Math.sin(Math.round(x * 900) * 12.98 + Math.round(a * 900) * 78.2 + Math.round(z * 900) * 37.7 + s) * 43758.5; const f = 1 + (h - Math.floor(h) - 0.5) * 2 * k; p.setXYZ(i, x * f, a * f * y, z * f); }
  g.computeVertexNormals(); return g;
}
const mats = new Map<number, T.MeshPhongMaterial>();
/** Un materiale per tutta la carne: il colore sta nelle facce, così ogni moncone è un pezzo solo da disegnare. */
function carneMat(luce: number) {
  let m = mats.get(luce); if (!m) { m = new T.MeshPhongMaterial({ vertexColors: true, flatShading: true, shininess: 90, specular: 0x8a5a50, emissive: 0xffffff, emissiveIntensity: 0.12 + luce }); m.onBeforeCompile = (x) => { x.fragmentShader = x.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance *= vColor.rgb;'); }; mats.set(luce, m); } return m;
}
function fondi(l: [T.BufferGeometry, number, T.Matrix4][], luce: number) {
  const p: number[] = [], c: number[] = [], k = new T.Color(); for (const [ge, col, m] of l) { const g = ge.index ? ge.toNonIndexed() : ge; g.applyMatrix4(m); k.set(col); const a = g.getAttribute('position'); for (let i = 0; i < a.count; i++) { p.push(a.getX(i), a.getY(i), a.getZ(i)); c.push(k.r, k.g, k.b); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const o = new T.Mesh(g, carneMat(luce)); return o;
}
const M4 = (x: number, y: number, z: number, rx = 0, rz = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, 0, rz)).setPosition(x, y, z);
export interface Tinta { sangue: number; carne: number; osso: number; luce: number }
/** Un moncone: carne viva, bordo di pelle strappata, osso rotto che spunta e brandelli che penzolano. `verso`: da che parte guarda il taglio. */
export function moncone(r: number, verso: 1 | -1, t: Tinta) {
  const c = t.carne, scuro = new T.Color(c).multiplyScalar(0.45).getHex(), os = t.osso, l: [T.BufferGeometry, number, T.Matrix4][] = [], giro = verso < 0 ? Math.PI : 0;
  const m = (ge: T.BufferGeometry, col: number, y: number, x = 0, z = 0, rx = 0, rz = 0) => l.push([ge, col, M4(x, y * verso, z, rx, rz)]);
  m(grumo(r * 1.04, 0.55, 1, 0.2), scuro, 0); m(grumo(r * 0.8, 0.6, 1, 0.3), c, r * 0.22); m(new T.CylinderGeometry(r * 0.2, r * 0.26, r * 1.1, 5), os, r * 0.6, 0, 0, giro, 0.12);
  for (let i = 0; i < 3; i++) m(new T.ConeGeometry(r * 0.1, r * fra(0.3, 0.6), 3), os, r * 1.25, Math.cos(i * 2.1) * r * 0.13, Math.sin(i * 2.1) * r * 0.13, giro);
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + fra(-0.2, 0.2), h = r * fra(0.5, 1.4); m(new T.ConeGeometry(r * fra(0.12, 0.24), h, 3), i % 2 ? c : scuro, r * 0.1 + h * 0.35, Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, Math.sin(a) * 0.5 * verso + giro, -Math.cos(a) * 0.5); }
  return fondi(l, t.luce);
}
/** Ferita aperta, da appoggiare sul corpo. */
export function squarcio(r: number, t: Tinta) { const o = fondi([[grumo(r, 1, 1, 0.35), new T.Color(t.carne).multiplyScalar(0.4).getHex(), M4(0, 0, 0)], [grumo(r * 0.62, 1, 0, 0.3), t.sangue, M4(0, 0, r * 0.55)]], t.luce); o.scale.set(1, 1.5, 0.55); return o; }

/** Quello che stava dentro: due anse che pendono dal taglio. */
export function budella(r: number, t: Tinta) {
  const l: [T.BufferGeometry, number, T.Matrix4][] = [], c = new T.Color(t.carne).lerp(new T.Color(0xe89a8a), t.luce ? 0.1 : 0.55); for (let k = 0; k < 3; k++) { const a = k * 2.3 + fra(0, 1), pt: T.Vector3[] = []; for (let i = 0; i < 7; i++) { const f = i / 6; pt.push(new T.Vector3(Math.cos(a + i * 0.9) * r * (0.35 + f * 0.75), r * (0.35 - f * (1.6 + k * 0.7) + 0.25 * Math.sin(i * 2 + k)), Math.sin(a + i * 0.9) * r * (0.3 + f * 0.6) + r * 0.35)); } l.push([new T.TubeGeometry(new T.CatmullRomCurve3(pt), 14, r * 0.15, 5), c.clone().multiplyScalar(0.75 + k * 0.15).getHex(), new T.Matrix4()]); }
  return fondi(l, t.luce);
}

/** Sagoma schizzata sul piano XY. `cola`: con le colature verso il basso, per i muri. */
function sagoma(cola: boolean) {
  const p: number[] = [], tri = (...v: number[]) => { for (let i = 0; i < 6; i += 2) p.push(v[i], v[i + 1], 0); };
  const n = 18, b = Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283, r = 0.84 + 0.045 * Math.sin(i * 2.1) + 0.09 * Math.sin(i * 0.9 + 1) + (i === 4 || i === 11 ? 0.28 : 0); return [Math.cos(a) * r, Math.sin(a) * r]; });
  b.forEach((q, i) => { const s = b[(i + 1) % n]; tri(0, 0, q[0], q[1], s[0], s[1]); });
  for (let i = 0; i < 7; i++) { const a = fra(0, 6.28), d = fra(1.1, 1.7), r = fra(0.05, 0.11), x = Math.cos(a) * d, y = Math.sin(a) * d, dx = Math.cos(a) * r * 2, dy = Math.sin(a) * r * 2; tri(x - dx, y - dy, x + dy * 0.5, y - dx * 0.5, x + dx, y + dy); tri(x - dx, y - dy, x + dx, y + dy, x - dy * 0.5, y + dx * 0.5); }
  if (cola) for (const [x, l] of [[-0.42, 1.5], [-0.12, 2.5], [0.2, 1.8], [0.47, 1.15]]) { const w = 0.055; tri(x - w, -0.2, x - w * 0.7, -l, x + w, -0.2); tri(x + w, -0.2, x - w * 0.7, -l, x + w * 0.7, -l); tri(x - w * 1.3, -l + 0.02, x, -l - 0.17, x + w * 1.3, -l + 0.02); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(p.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); return g;
}

export class Sangue {
  private g: T.InstancedMesh; private gocce: Goccia[] = []; private terra: T.InstancedMesh; private muri: T.InstancedMesh; private lt: Macchia[] = []; private lm: Macchia[] = []; private it = 0; private im = 0; private br: T.InstancedMesh; private lb: Brandello[] = []; private vene: Vena[] = []; private pozze: Pozza[] = []; private gr = 1;
  private m4 = new T.Matrix4(); private s = new T.Vector3(); private q = new T.Quaternion(); private sporcoT = true; private sporcoM = true;
  constructor(private sc: T.Scene, public pieno: boolean) {
    const lucido = () => new T.MeshPhongMaterial({ color: 0xffffff, shininess: 70, specular: 0x4a3030, side: T.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const a = new T.OctahedronGeometry(1, 0); a.scale(0.5, 1.3, 0.5);
    this.g = new T.InstancedMesh(a, new T.MeshPhongMaterial({ flatShading: true, shininess: 80, specular: 0x886060 }), NG); this.terra = new T.InstancedMesh(sagoma(false), lucido(), NM); this.muri = new T.InstancedMesh(sagoma(true), lucido(), NP);
    this.br = new T.InstancedMesh(grumo(1, 0.7, 0, 0.35), new T.MeshPhongMaterial({ flatShading: true, shininess: 80, specular: 0x886060 }), NB);
    for (const m of [this.g, this.terra, this.muri, this.br]) { m.frustumCulled = false; m.count = 0; m.setColorAt(0, new T.Color()); sc.add(m); } this.terra.receiveShadow = this.muri.receiveShadow = true; this.br.castShadow = true;
  }
  /** Quando e dove, tirando dritto, si sbatte contro un muro. */
  private davanti(p: T.Vector3, v: T.Vector3): [number, T.Vector3 | null] {
    const l = Math.hypot(v.x, v.z); if (l < 0.6) return [1e9, null]; const h = mondo.castRayAndGetNormal(new R.Ray(p, { x: v.x / l, y: 0, z: v.z / l }), 6, true, undefined, strato(IO, CASA));
    return h ? [h.timeOfImpact / l, v3(h.normal)] : [1e9, null];
  }
  private col(c: number) { return new T.Color(c).multiplyScalar(fra(0.6, 1.1)); }
  schizza(p: T.Vector3, n: number, col: number, o: { dir?: T.Vector3; v?: number; r?: number; su?: number; apri?: number } = {}) {
    if (!this.pieno) return; const v = o.v ?? 3, ap = o.apri ?? 0.6;
    for (let i = 0; i < n; i++) {
      const vel = new T.Vector3(fra(-1, 1), fra(-0.5, 1), fra(-1, 1)).multiplyScalar(ap * v * fra(0.3, 1)); if (o.dir) vel.addScaledVector(o.dir, v * fra(0.35, 1.25)); vel.y += (o.su ?? 0.8) * fra(0.3, 1.2);
      this.goccia(p, vel, (o.r ?? 0.02) * fra(0.5, 1.6), this.col(col), 0);
    }
  }
  /** Mette in volo una goccia e calcola subito dove andrà a finire: pavimento, mobile, muro o soffitto. */
  private goccia(p: T.Vector3, vel: T.Vector3, r: number, col: T.Color, l: number, prec: Goccia | null = null) {
    const g: Goccia = { p: p.clone(), v: vel, r, col, viva: true, urto: 1e9, n: null, q: null, fermo: true, prec, eta: 0, l }; this.mira(g);
    let k = -1; for (let i = 0; i < this.gocce.length; i++) { const j = (this.cerca + i) % this.gocce.length; if (!this.gocce[j].viva) { k = j; break; } } if (k < 0) k = this.gocce.length < NG ? this.gocce.length : (caso() * NG) | 0; this.cerca = k + 1; this.gocce[k] = g; this.g.setColorAt(k, col); this.colG = true; return g;
  }
  private cerca = 0; private colG = false;
  /** Segue la parabola a tratti con dei raggi. */
  private mira(g: Goccia) {
    const a = g.p.clone(), v = g.v.clone(), b = new T.Vector3(), dt = TRATTO; for (let i = 0; i < 6; i++) {
      b.copy(a).addScaledVector(v, dt); b.y -= 4.9 * this.gr * dt * dt; const d = b.clone().sub(a), l = d.length(); if (l < 1e-4) return; d.multiplyScalar(1 / l);
      const h = mondo.castRayAndGetNormal(new R.Ray(a, d), l, false, undefined, strato(IO, CASA | MOBILE)); if (h) { g.urto = i * dt + (h.timeOfImpact / l) * dt; g.n = v3(h.normal); g.q = a.clone().addScaledVector(d, h.timeOfImpact); g.fermo = !!h.collider.parent()?.isFixed(); return; }
      a.copy(b); v.y -= 9.8 * this.gr * dt; if (a.y < 0) return;
    }
  }
  /** Sangue che arriva per terra: se c'è già una pozza ci finisce dentro e la allarga. */
  private atterra(g: Goccia, x: number, y: number, z: number) {
    if (g.l > 0) { let v0: Pozza | null = null, b = 1e9; for (const q of this.pozze) { if (Math.abs(q.y - y) > 0.05) continue; const d = Math.hypot(q.x - x, q.z - z) - q.m.r * 0.8; if (d < 0.1 && d < b) { b = d; v0 = q; } }
      if (v0 && this.lt.includes(v0.m)) { v0.l += g.l; v0.m.fin = Math.max(v0.m.fin, Math.min(1.5, raggioPozza(v0.l))); v0.m.vel = 1.6; this.sporcoT = true; if (caso() < 0.8) return; }
      else if (this.pozze.length < 40 && caso() < 0.3) { this.macchiaTerra(x, z, 0.03, g.col, 1.6, undefined, y); this.pozze.push({ x, z, y, l: g.l * 3, m: this.lt[(this.it - 1) % NM] }); return; } }
    this.macchiaTerra(x, z, g.r * fra(2.4, 4.6), g.col, 14, g.v, y);
  }
  macchiaTerra(x: number, z: number, r: number, col: T.Color, vel = 9, v?: T.Vector3, y = 0) {
    if (!this.pieno) return; const i = this.it++ % NM, q = new T.Quaternion().setFromUnitVectors(AV, SU).premultiply(new T.Quaternion().setFromAxisAngle(SU, v && Math.hypot(v.x, v.z) > 0.6 ? Math.atan2(-v.x, -v.z) : fra(0, 6.28)));
    this.lt[i] = { p: new T.Vector3(x, Math.max(0, y) + 0.028 + (i % 40) * 0.0002, z), q, r: r * 0.35, fin: r, vel, k: 1, e: v ? allunga(v.y, v.length()) : 1 }; this.terra.setColorAt(i, tC.copy(col).multiplyScalar(0.52)); this.terra.instanceColor!.needsUpdate = true; this.sporcoT = true;
  }
  private macchiaMuro(p: T.Vector3, n: T.Vector3, r: number, col: T.Color) {
    const alto = Math.abs(n.y) > 0.5, i = this.im++ % NP, x = alto ? new T.Vector3(1, 0, 0) : new T.Vector3().crossVectors(SU, n).normalize(); const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, alto ? new T.Vector3().crossVectors(n, x) : SU, n));
    this.lm[i] = { p: p.clone().addScaledVector(n, 0.03 + (i % 30) * 0.0003), q, r, fin: r, vel: 0, k: 0.15 }; this.muri.setColorAt(i, tC.copy(col).multiplyScalar(0.62)); this.muri.instanceColor!.needsUpdate = true; this.sporcoM = true;
  }
  /** Pozza che si allarga piano sotto un corpo. */
  pozza(x: number, z: number, r: number, col: number) { this.macchiaTerra(x, z, r, new T.Color(col).multiplyScalar(0.8), 0.28); }
  brandelli(p: T.Vector3, n: number, col: number, osso: number, o: { dir?: T.Vector3; v?: number; r?: number } = {}) {
    if (!this.pieno) return; const v = o.v ?? 4;
    for (let i = 0; i < n; i++) { const vel = new T.Vector3(fra(-1, 1), fra(0, 1.1), fra(-1, 1)).multiplyScalar(v * 0.7); if (o.dir) vel.addScaledVector(o.dir, v * fra(0.3, 1)); const [t, no] = this.davanti(p, vel), bi = i % 4 === 3, r = (o.r ?? 0.045) * fra(0.5, 1.3); const k = this.lb.length < NB ? this.lb.length : (caso() * NB) | 0;
      this.lb[k] = { p: p.clone(), v: vel, q: new T.Quaternion().setFromEuler(new T.Euler(fra(0, 6), fra(0, 6), 0)), a: new T.Vector3(fra(-1, 1), fra(-1, 1), fra(-1, 1)).multiplyScalar(14), s: new T.Vector3(r * (bi ? 0.35 : 1), r * (bi ? 0.35 : 0.8), r * (bi ? 1.5 : 1.2)), vita: 26, muro: t, n: no, col, urti: 0 }; this.br.setColorAt(k, bi ? new T.Color(osso) : this.col(col)); }
    this.br.instanceColor!.needsUpdate = true;
  }
  /** Getto da un moncone: la pressione cala da sola in `sec` secondi. */
  getto(da: Vena['da'], sec: number, col: number, forza = 3) { const x: Vena = { da, press: () => 0, r: 0.0042 + forza * 0.0011, col, t: sec, f: 0, ult: null, a: fra(0, 9), chiude: 0 }; let fase = fra(0, 1), pr = sec; x.press = () => { const dt = pr - x.t; pr = x.t; fase += Math.max(0, dt) * 2.3; const k = Math.max(0, x.t / sec); return Math.min(1.1, forza / 3.2) * (0.12 + 0.88 * polso(fase)) * Math.sqrt(k); }; this.vena(x); }
  /** Ferita viva, comandata da chi la porta addosso. */
  apri(da: Vena['da'], press: () => number, r: number, col: number, perso: (l: number) => void) { const x: Vena = { da, press, r, col, perso, t: 1e9, f: 0, ult: null, a: fra(0, 9), chiude: 0.022 }; this.vena(x); return x; }
  private vena(x: Vena) { if (!this.pieno) return; if (this.vene.length >= MAX_VENE) this.vene.shift(); this.vene.push(x); }
  /** Il sangue esce a pacchetti regolari, ognuno col suo volume vero: vicini fanno un filo, lontani si rompono in gocce. */
  private zampilla(dt: number) {
    const ritmo = Math.min(48, 420 / Math.max(1, this.vene.length)); this.vene = this.vene.filter((x) => {
      x.t -= dt; if (x.t <= 0) return false; const o = x.da(); if (!o) return false; const pr = x.press(), v = velocitaGetto(pr); x.r *= Math.exp(-x.chiude * dt); const q = portataGetto(pr, x.r); x.perso?.(q * dt); if (v < 0.12) { x.ult = null; return x.r > 0.0012; }
      x.f += dt * ritmo * Math.min(1, 0.3 + v * 0.4); x.a += dt; while (x.f >= 1) { x.f -= 1; const ind = (x.f / ritmo), w = 0.045 + 0.05 * (1 - Math.min(1, pr)); // il filo ondeggia piano, non trema a caso
        const d = o.d.clone(); d.x += Math.sin(x.a * 7.3) * w + fra(-0.02, 0.02); d.y += Math.sin(x.a * 9.1 + 1) * w * 0.7 + 0.1; d.z += Math.cos(x.a * 6.1) * w + fra(-0.02, 0.02); const vel = d.normalize().multiplyScalar(v * fra(0.94, 1.05)), l = q / ritmo, r = Math.min(0.034, Math.max(0.01, Math.cbrt((l / 1000) * 0.239) * 1.9)), p = o.p.clone().addScaledVector(vel, ind);
        x.ult = this.goccia(p, vel, r, this.col(x.col), l, x.ult?.viva ? x.ult : null); if (caso() < 0.32) this.goccia(p, vel.clone().multiplyScalar(fra(0.5, 0.9)).add(new T.Vector3(fra(-0.5, 0.5), fra(-0.2, 0.5), fra(-0.5, 0.5))), r * 0.45, this.col(x.col), 0); }
      return true;
    });
  }
  get getti() { return this.vene.length; }
  aggiorna(dt: number, gr: number) {
    if (dt <= 0) return; const { m4, s, q } = this;
    this.gr = gr; if (this.vene.length) this.zampilla(dt); if (this.colG && this.g.instanceColor) { this.g.instanceColor.needsUpdate = true; this.colG = false; } const dd = new T.Vector3();
    this.gocce.forEach((g, i) => {
      if (g.viva) { g.eta += dt; g.urto -= dt; g.v.y -= 9.8 * gr * dt; g.v.multiplyScalar(1 - Math.min(0.3, (0.0009 / g.r) * g.v.length() * dt)); g.p.addScaledVector(g.v, dt);
        if (g.urto <= 0 && g.n && g.q) {
          const n = g.n, q0 = g.q; if (!g.fermo) { g.p.copy(q0); g.v.reflect(n).multiplyScalar(0.14).add(dd.set(fra(-0.3, 0.3), 0.1, fra(-0.3, 0.3))); g.r *= 0.8; g.prec = null; g.n = null; g.urto = 1e9; } // su un mobile: schizza e cola giù
          else if (n.y > 0.5) { g.viva = false; this.atterra(g, q0.x, q0.y, q0.z); if (g.r > 0.011 && caso() < 0.16) this.goccia(q0.clone().addScaledVector(n, 0.03), new T.Vector3(g.v.x * 0.15 + fra(-0.6, 0.6), fra(0.5, 1.2), g.v.z * 0.15 + fra(-0.6, 0.6)), g.r * 0.35, g.col, 0); }
          else { if (caso() < 0.75) this.macchiaMuro(q0, n, g.r * fra(2.4, 5), g.col); if (n.y < -0.5 && caso() < 0.5) { g.p.copy(q0); g.p.y -= 0.03; g.v.set(0, 0, 0); g.r *= 0.7; g.prec = null; g.n = null; g.urto = 1e9; } else g.viva = false; }
        } else if (g.p.y < 0.03) { g.viva = false; if (g.l > 0 || caso() < 0.6) this.atterra(g, g.p.x, 0, g.p.z); } else if (g.p.y > 9) g.viva = false; }
      if (g.viva) { const c = g.prec; let fatto = false; if (c) { const d = dd.copy(c.p).sub(g.p), l = d.length(); if (!c.viva || g.eta > 0.42 || l > 0.34) g.prec = null; else { const w = g.r * (0.62 + 0.38 * Math.min(1, 0.08 / Math.max(0.01, l))) * (1 - g.eta * 0.7); q.setFromUnitVectors(SU, d.normalize()); m4.compose(s.copy(g.p).lerp(c.p, 0.5), q, s.set(w * 1.7, Math.max(g.r, l * 0.62), w * 1.7)); m4.setPosition((g.p.x + c.p.x) / 2, (g.p.y + c.p.y) / 2, (g.p.z + c.p.z) / 2); fatto = true; } }
        if (!fatto) { q.setFromUnitVectors(SU, s.copy(g.v).normalize()); m4.compose(g.p, q, s.set(g.r, g.r * (1 + g.v.length() * 0.16), g.r)); } } else { g.prec = null; m4.makeScale(0, 0, 0); } this.g.setMatrixAt(i, m4);
    }); this.g.count = this.gocce.length; this.g.instanceMatrix.needsUpdate = true;
    if (this.sporcoT) { this.sporcoT = false; this.lt.forEach((x, i) => { if (x.fin - x.r > 0.002) { x.r += (x.fin - x.r) * (1 - Math.exp(-x.vel * dt)); this.sporcoT = true; } this.terra.setMatrixAt(i, m4.compose(x.p, x.q, s.set(x.r, x.r * (x.e ?? 1), 1))); }); this.terra.count = this.lt.length; this.terra.instanceMatrix.needsUpdate = true; }
    if (this.sporcoM) { this.sporcoM = false; this.lm.forEach((x, i) => { if (x.k < 0.99) { x.k += (1 - x.k) * (1 - Math.exp(-0.7 * dt)); this.sporcoM = true; } this.muri.setMatrixAt(i, m4.compose(x.p, x.q, s.set(x.r, x.r * (0.7 + 0.6 * x.k), 1))); }); this.muri.count = this.lm.length; this.muri.instanceMatrix.needsUpdate = true; }
    this.lb.forEach((b, i) => {
      if (b.vita > 0) { b.vita -= dt; if (b.urti < 4) { b.v.y -= 9.8 * gr * dt; b.p.addScaledVector(b.v, dt); b.muro -= dt; q.setFromAxisAngle(s.copy(b.a).normalize(), b.a.length() * dt); b.q.premultiply(q); if (b.muro <= 0 && b.n) { this.macchiaMuro(b.p, b.n, fra(0.08, 0.16), this.col(b.col)); b.v.reflect(b.n).multiplyScalar(0.25); b.muro = 1e9; } if (b.p.y < b.s.y * 0.6 + 0.02 && b.v.y < 0) { b.p.y = b.s.y * 0.6 + 0.02; b.v.y *= -0.3; b.v.x *= 0.5; b.v.z *= 0.5; b.a.multiplyScalar(0.4); if (b.urti++ < 2) this.macchiaTerra(b.p.x, b.p.z, fra(0.06, 0.13), this.col(b.col)); } } }
      this.br.setMatrixAt(i, m4.compose(b.p, b.q, s.copy(b.s).multiplyScalar(Math.max(0, Math.min(1, b.vita)))));
    }); this.br.count = this.lb.length; this.br.instanceMatrix.needsUpdate = true;
  }
  get quanto() { return { terra: this.lt.length, muri: this.lm.length, gocce: this.gocce.filter((g) => g.viva).length }; }
  butta() { for (const m of [this.g, this.terra, this.muri, this.br]) { this.sc.remove(m); m.geometry.dispose(); m.dispose(); } }
}

/** Schizzi sull'obiettivo: colano e svaniscono. Stanno sotto le scritte e lontano dal centro. */
export class Lente {
  private l: { m: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>; t: number; tot: number; v: number }[] = []; private n = 0;
  constructor(private cam: T.PerspectiveCamera, sc: T.Object3D) { for (let i = 0; i < 12; i++) { const m = new T.Mesh(sagoma(i % 2 === 0), new T.MeshBasicMaterial({ transparent: true, depthTest: false, depthWrite: false, side: T.DoubleSide })); m.renderOrder = 50; m.visible = false; m.frustumCulled = false; sc.add(m); this.l.push({ m, t: 0, tot: 1, v: 0 }); } }
  sporca(k: number, col: number) {
    for (let i = 0; i < k; i++) { const x = this.l[this.n++ % 12], a = caso() * 6.28, d = fra(0.62, 0.95), h = Math.tan((this.cam.fov * Math.PI) / 360) * 0.3, w = h * this.cam.aspect; x.m.position.set(Math.cos(a) * d * w, Math.sin(a) * d * h, -0.3); x.m.scale.setScalar(h * fra(0.05, 0.15)); x.m.material.color.set(col).multiplyScalar(fra(0.4, 0.8)); x.t = x.tot = fra(1.6, 3.2); x.v = h * fra(0.02, 0.09); x.m.visible = true; }
  }
  aggiorna(dt: number) { for (const x of this.l) if (x.m.visible) { x.t -= dt; x.m.position.y -= x.v * dt; x.m.material.opacity = 0.82 * Math.min(1, (x.t / x.tot) * 1.8); if (x.t <= 0) x.m.visible = false; } }
  pulisci() { for (const x of this.l) x.m.visible = false; }
}
