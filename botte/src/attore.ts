/** Le mosse finali viste da fuori: il tuo personaggio, che segue le mani della scena, e la regia che sceglie le inquadrature. */
import * as T from 'three';
import { Corpo } from './rig';
import { R, mondo, strato, CASA, MOBILE, IO } from './fisica';
import type { Look } from './gente';
import type { Texture } from './tex';
import type { IdFinale } from './finali';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), cl = T.MathUtils.clamp;
/** Sempre tu: maglia bianca della notte, jeans e scarpe rosse, come le gambe che si vedono quando calci. */
export const TU: Look = { s: 1, pancia: 1.02, spalle: 0.215, pelle: 0xd6925f, cap: 'ciuffo', colCap: 0x2c1a10, colTesta: 0, barba: true, baffi: false, maglia: 0xcfc4ac, riga: 0xcfc4ac, giacca: 0, gambe: 0x2f4468, scarpe: 0x9c2a1c, maniche: 1, petto: [] };
export interface Passo { io: T.Vector3; yaw: number; dx: T.Vector3; sx: T.Vector3; /** caviglia che calcia */ piede: T.Vector3 | null; guarda: T.Vector3 }
export class Attore {
  c: Corpo; private piedi = [V(), V()]; private pronto = false; private yaw = 0; private avanti = 0; private oggetto: T.Object3D | null = null; private idOgg = ''; mano = V();
  constructor(private scena: T.Scene, tex: Texture) { this.c = new Corpo('gente', tex, 75, 0, TU); this.c.radice.visible = false; scena.add(this.c.radice); }
  entra() { this.pronto = false; this.c.radice.visible = true; }
  esci() { this.c.radice.visible = false; if (this.oggetto) this.oggetto.visible = false; }
  passo(dt: number, q: Passo) {
    const c = this.c, primo = !this.pronto; if (primo) { this.pronto = true; this.yaw = q.yaw; this.avanti = 0; } const k = primo ? 1 : 1 - Math.exp(-9 * dt); let dy = ((q.yaw - this.yaw + Math.PI) % (2 * Math.PI)) - Math.PI; if (dy < -Math.PI) dy += 2 * Math.PI; this.yaw += dy * k;
    const F = V(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)), D = V(-F.z, 0, F.x), piano = (p: T.Vector3) => p.clone().sub(q.io).setY(0).dot(F); const basso = Math.min(q.dx.y, q.sx.y), lungo = Math.max(piano(q.dx), piano(q.sx));
    // se le mani vanno in basso si piega, se vanno lontano fa mezzo passo
    const giu = cl((0.95 - basso) * 0.75, 0, 0.42), chino = cl((1.25 - basso) * 0.75, 0.06, 0.95) + (q.piede ? -0.28 : 0); this.avanti += (cl(lungo - 0.5 - chino * 0.3, -0.12, 0.45) * (q.piede ? 0 : 1) - this.avanti) * k;
    c.radice.position.copy(q.io).setY(0).addScaledVector(F, this.avanti); c.radice.rotation.y = this.yaw + Math.PI; const g = q.guarda.clone().sub(c.radice.position), pi = Math.atan2(1.55 - giu * 0.7 - g.y, Math.max(0.3, Math.hypot(g.x, g.z)));
    const torce = cl((q.dx.clone().sub(q.sx).dot(F)) * 0.9, -0.7, 0.7); c.verso({ bacino: [chino * 0.25, 0, 0], petto: [chino * 0.75, torce, 0], testa: [cl(pi * 0.75 - chino * 0.55, -0.6, 0.7), -torce * 0.8, 0], giu }, dt, primo ? 1000 : 14); c.anima(dt); c.radice.updateMatrixWorld(true);
    // piedi piantati: si spostano solo se il corpo se ne va
    [1, -1].forEach((l, i) => { const id = q.io.clone().addScaledVector(D, -l * 0.15).addScaledVector(F, l * 0.16 + this.avanti * 0.6).setY(0.085), f = this.piedi[i]; if (primo) f.copy(id); else { const d = f.distanceTo(id); if (d > 0.2) f.lerp(id, 1 - Math.exp(-10 * dt)); } c.raggiungi(i ? 11 : 9, i === 1 && q.piede ? q.piede : f, F.clone().add(V(0, 0.25, 0))); });
    const polo = (l: number) => D.clone().multiplyScalar(l * 0.55).addScaledVector(F, -0.35).add(V(0, -1, 0)); c.raggiungi(6, q.dx, polo(1)); c.raggiungi(3, q.sx, polo(-1)); c.radice.updateMatrixWorld(true); c.puntoOsso('maR', this.mano);
  }
  /** L'arma in mano, copiata da quella che si vede in prima persona. */
  impugna(id: string, o: T.Object3D | null, m: T.Matrix4 | null) { if (id !== this.idOgg) { if (this.oggetto) this.scena.remove(this.oggetto); this.oggetto = null; this.idOgg = id; if (o) { this.oggetto = o.clone(true); this.oggetto.matrixAutoUpdate = false; this.oggetto.traverse((x) => { x.visible = true; if (x instanceof T.Mesh) x.castShadow = true; }); this.scena.add(this.oggetto); } } if (this.oggetto) { this.oggetto.visible = !!m; if (m) { this.oggetto.matrix.copy(m); this.oggetto.matrixWorldNeedsUpdate = true; } } }
}

/** `az`: 0 = dietro la vittima, 90 = di lato, 180 = alle tue spalle. `giro` in gradi al secondo, `stringe` in metri al secondo. */
interface Taglio { t: number; az: number; d: number; h: number; su: 'mezzo' | 'testa' | 'tu' | 'mani' | 'terra'; fov: number; giro?: number; stringe?: number; storto?: number }
const lato = (t: number, o: Partial<Taglio> = {}): Taglio => ({ t, az: 82, d: 2.7, h: 1.25, su: 'mezzo', fov: 40, giro: 6, ...o });
const spalla = (t: number, o: Partial<Taglio> = {}): Taglio => ({ t, az: 142, d: 1.75, h: 1.75, su: 'testa', fov: 42, stringe: 0.12, ...o });
const primo = (t: number, o: Partial<Taglio> = {}): Taglio => ({ t, az: 112, d: 1.3, h: 1.5, su: 'testa', fov: 38, stringe: 0.1, ...o });
const eroe = (t: number, o: Partial<Taglio> = {}): Taglio => ({ t, az: 34, d: 2.0, h: 0.55, su: 'tu', fov: 46, giro: -5, storto: 0.06, ...o });
const fine = (t: number, o: Partial<Taglio> = {}): Taglio => ({ t, az: 60, d: 3, h: 1.75, su: 'mezzo', fov: 44, giro: 16, ...o });
export const TAGLI: Record<IdFinale, Taglio[]> = {
  braccio: [lato(0), primo(0.75, { su: 'mani', az: 125 }), eroe(1.28), lato(1.95, { d: 2.2, az: 95 }), primo(2.7, { d: 1.6 }), fine(3.2)],
  testa: [spalla(0), primo(0.65, { az: 80 }), eroe(1.62, { su: 'mani', h: 0.8 }), primo(2.35, { su: 'mani', az: 60, d: 1.6 }), lato(2.95, { d: 3.2, h: 0.9 })],
  due: [lato(0), primo(0.75, { su: 'mani', az: 65, d: 1.4 }), eroe(1.8, { d: 2.4, h: 0.7, su: 'mezzo' }), fine(2.65)],
  gamba: [lato(0, { h: 0.8 }), spalla(0.45, { su: 'mani', h: 1.4 }), lato(1.55, { h: 0.7, d: 2.4, az: 70 }), eroe(2.3), lato(2.8, { su: 'terra', h: 0.5, d: 1.9 }), fine(3.35)],
  bottiglia: [lato(0, { d: 2.2 }), eroe(0.95, { su: 'mezzo', d: 1.9 }), primo(1.5, { su: 'mani', az: 70 }), primo(2.1, { az: 95, d: 1.25 }), fine(3.05)],
  spigolo: [spalla(0), lato(0.75, { d: 2.1, h: 1 }), eroe(1.45, { d: 1.8 }), lato(2.2, { h: 0.7, d: 1.8, az: 100 }), fine(2.85)],
  lama: [eroe(0), lato(0.4, { d: 2.3 }), primo(1.0, { az: 130, d: 1.7 }), lato(1.65, { h: 0.8, d: 2.3, az: 72 }), fine(2.6)],
  fuoricampo: [lato(0, { h: 0.7 }), spalla(0.75), eroe(1.25, { h: 0.7 }), lato(1.72, { d: 3.1, az: 100, h: 1 }), fine(2.75)],
  pestone: [eroe(0, { h: 0.4, d: 1.9 }), lato(0.5, { su: 'terra', h: 0.35, d: 1.6 }), eroe(0.95, { h: 0.3, d: 1.5, az: 20 }), fine(1.75)],
  colpo: [lato(0, { d: 2.3 }), primo(0.7, { az: 105, d: 1.25 }), eroe(1.25, { d: 1.9, h: 1 }), lato(1.72, { d: 2.4, az: 78, h: 1.3 }), fine(2.6, { d: 3.2 })],
  lancio: [spalla(0), lato(0.36, { d: 3.2, h: 1, giro: 0 }), fine(1.45, { az: 150, d: 3, h: 1.5, giro: 0 })],
};
export class Regia {
  cam = new T.PerspectiveCamera(42, 1, 0.05, 60); private i = -1; private s = 1; private az = 0; private d = 0; private T0: Taglio | null = null; private base = V(); private mira = V(); private pos = V(); private quando = 0;
  via(l: Taglio[]) { this.l = l; this.i = -1; this.s = Math.random() < 0.5 ? 1 : -1; } private l: Taglio[] = [];
  /** Quanto spazio c'è prima di un muro o di un mobile. */
  private libero(da: T.Vector3, a: T.Vector3) { const v = a.clone().sub(da), l = v.length(); v.normalize(); const h = mondo.castRay(new R.Ray(da, v), l + 0.3, false, undefined, strato(IO, CASA | MOBILE)); return h ? Math.max(0, h.timeOfImpact - 0.3) : l; }
  passo(dt: number, t: number, aspetto: number, p: Record<Taglio['su'], T.Vector3>, F: T.Vector3, scossa: number, tempo: number) {
    while (this.i < this.l.length - 1 && this.l[this.i + 1].t <= t) { this.i++; const q = (this.T0 = this.l[this.i]); this.base.copy(p[q.su]); this.quando = t; let b = -1; // tra i lati possibili vince quello con più aria
      for (const [s, da] of [[this.s, 0], [-this.s, 0], [this.s, 28], [-this.s, 28], [this.s, -28], [-this.s, -28], [this.s, 60], [-this.s, 60]]) { const az = (q.az + da) * s, pp = this.dove(q, az, F, q.d), l = this.libero(this.base, pp); const k = Math.min(1, l / q.d) - (s === this.s ? 0 : 0.12) - Math.abs(da) * 0.002; if (k > b + 0.01) { b = k; this.az = az; this.d = Math.max(0.75, l); } } if (this.i === 0) this.s = Math.sign(this.az) || 1; this.mira.copy(this.base); }
    const q = this.T0; if (!q) return; const e = t - this.quando, verso = Math.sign(this.az) || 1; this.mira.lerp(p[q.su], 1 - Math.exp(-7 * dt)); const largo = aspetto < 1 ? 1.35 : 1, d = this.d * (this.d < q.d * 0.8 ? 1 : 1) - (q.stringe ?? 0) * e, az = this.az + (q.giro ?? 0) * e * verso; this.base.lerp(p[q.su], 1 - Math.exp(-2.2 * dt)); const pp = this.dove(q, az, F, Math.max(0.7, d)), l = this.libero(this.base, pp); if (l < pp.distanceTo(this.base) - 0.02) pp.sub(this.base).setLength(Math.max(0.55, l)).add(this.base); this.pos.copy(pp);
    const c = this.cam, m = 0.006; c.position.copy(this.pos).add(V(Math.sin(tempo * 1.7) * m + Math.sin(tempo * 47) * scossa * 0.05, Math.sin(tempo * 2.3) * m + Math.sin(tempo * 39) * scossa * 0.05, 0)); c.up.set(Math.sin((q.storto ?? 0) * verso), 1, 0); c.lookAt(this.mira); c.aspect = aspetto; c.fov = Math.min(80, q.fov * largo + Math.max(0, (q.d - this.d) * 9)); c.updateProjectionMatrix(); c.updateMatrixWorld();
  }
  private dove(q: Taglio, az: number, F: T.Vector3, d: number) { const a = (az * Math.PI) / 180, D = V(-F.z, 0, F.x), dy = cl(q.h - this.base.y, -d * 0.7, d * 0.7), o = Math.sqrt(Math.max(0.05, d * d - dy * dy)); return this.base.clone().addScaledVector(F, Math.cos(a) * o).addScaledVector(D, Math.sin(a) * o).setY(this.base.y + dy); }
}
