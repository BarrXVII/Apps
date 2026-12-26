/** Pallidi, Radici, cervi e lepri: come guardano, girano, caricano e scappano. */
import * as T from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { BESTIE } from './modelli';
import { piatto } from './scena';
import { quota, inLago } from './terreno';
import type { Gioco } from './gioco';
export type Genere = 'pallido' | 'radice' | 'cervo' | 'lepre';
interface Scheda { k: number; vita: number; r: number; h: number; passo: number; corsa: number; danno: number; portata: number; urto: number; durata: number; rottura: number; vp: number; vc: number }
export const SCHEDE: Record<Genere, Scheda> = {
  pallido: { k: 0.79, vita: 75, r: 0.38, h: 1.85, passo: 1.5, corsa: 5.1, danno: 10, portata: 1.75, urto: 0.45, durata: 1.2, rottura: 15, vp: 1.2, vc: 1.75 }, radice: { k: 1.75, vita: 460, r: 1.05, h: 4.6, passo: 1.9, corsa: 3.6, danno: 34, portata: 3.6, urto: 0.55, durata: 1.7, rottura: 85, vp: 1.1, vc: 1.9 },
  cervo: { k: 0.95, vita: 60, r: 0.6, h: 1.9, passo: 1.1, corsa: 8.4, danno: 0, portata: 0, urto: 0, durata: 1, rottura: 0, vp: 0.9, vc: 1.1 }, lepre: { k: 0.24, vita: 12, r: 0.2, h: 0.4, passo: 1, corsa: 6.6, danno: 0, portata: 0, urto: 0, durata: 1, rottura: 0, vp: 1.2, vc: 2.6 },
};
type Stato = 'gira' | 'osserva' | 'accerchia' | 'carica' | 'colpisce' | 'fugge' | 'morto';
const ruota = (a: number, b: number, k: number) => { let d = (b - a) % 6.28318; if (d > Math.PI) d -= 6.28318; if (d < -Math.PI) d += 6.28318; return a + d * k; };
let num = 1;
const Z = new T.Vector3(0, 0, 1), QA = new T.Quaternion(), QB = new T.Quaternion(), QC = new T.Quaternion();
export class Creatura {
  id = num++; g: T.Object3D; private mx: T.AnimationMixer; private az = new Map<string, T.AnimationAction>(); private ora = ''; private mat = piatto(); x = 0; y = 0; z = 0; a = 0; vita: number; stato: Stato = 'gira'; t = 0; private tx = 0; private tz = 0; private lato = Math.random() < 0.5 ? 1 : -1; private vx = 0; private vz = 0; private colpito = false; private bloccato = 0; private versoT = Math.random() * 6; frugato = false; assale = false; S: Scheda; private lampo = 0; pauraFuoco = 0; private sale = 1; vy = 0; private rag = 0;
  constructor(public tipo: Genere, sc: T.Scene, x: number, z: number, forza = 1) {
    this.S = SCHEDE[tipo]; this.vita = this.S.vita * forza; const q = BESTIE[tipo]; this.g = clone(q.scene); this.g.traverse((o) => { const m = o as T.SkinnedMesh; if (m.isMesh) { m.material = this.mat; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; } }); this.g.scale.multiplyScalar(this.S.k); const w = new T.Group(); w.add(this.g); this.g = w; this.mx = new T.AnimationMixer(w); for (const c of q.animations) this.az.set(c.name, this.mx.clipAction(c, w.children[0])); for (const n of ['colpo', 'morte']) { const a = this.az.get(n); if (a) { a.setLoop(T.LoopOnce, 1); a.clampWhenFinished = true; } }
    if (tipo === 'pallido') w.traverse((o) => { if (/L_UpperArm/.test(o.name)) this.braccia.push({ o, s: 1 }); if (/R_UpperArm/.test(o.name)) this.braccia.push({ o, s: -1 }); }); this.x = x; this.z = z; this.y = quota(x, z); this.a = Math.random() * 6.28; sc.add(w); this.meta(x, z, 8); this.anima('fermo'); if (tipo === 'radice') { this.sale = 0; }
  }
  private braccia: { o: T.Object3D; s: number }[] = []; private bk = 0;
  /** Il modello tiene le braccia larghe: fuori dai colpi le lasciamo pendere. */
  private pendono(dt: number) { if (!this.braccia.length) return; const v = this.ora === 'corsa' ? 0.55 : this.ora === 'colpo' || this.ora === 'morte' ? 0 : 0.8; this.bk += (v - this.bk) * Math.min(1, dt * 8); if (this.bk < 0.01) return; this.g.getWorldQuaternion(QC); for (const { o, s } of this.braccia) { o.parent!.updateWorldMatrix(true, false); o.parent!.getWorldQuaternion(QA).premultiply(QB.copy(QC).invert()); QB.setFromAxisAngle(Z, s * this.bk); o.quaternion.premultiply(QA.clone().invert().multiply(QB).multiply(QA)); } }
  get viva() { return this.stato !== 'morto'; } get ostile() { return this.tipo === 'pallido' || this.tipo === 'radice'; }
  private anima(n: string, v = 1, sf = 0.22) { const a = this.az.get(n) ?? this.az.get('fermo')!; a.timeScale = v; if (this.ora === n) return; const p = this.az.get(this.ora); this.ora = n; a.reset(); a.timeScale = v; a.fadeIn(sf).play(); p?.fadeOut(sf); }
  private meta(x: number, z: number, r: number) { for (let i = 0; i < 12; i++) { const g = Math.random() * 6.28, d = r * (0.4 + Math.random() * 0.7); this.tx = x + Math.cos(g) * d; this.tz = z + Math.sin(g) * d; if (quota(this.tx, this.tz) > 1.4 && !inLago(this.tx, this.tz)) return; } this.tx = x; this.tz = z; }
  va(s: Stato) { this.stato = s; this.t = 0; this.colpito = false; }
  /** Va verso un punto scansando alberi e muri. Dice contro cosa si è fermata. */
  private muovi(G: Gioco, tx: number, tz: number, v: number, dt: number) {
    let dx = tx - this.x, dz = tz - this.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d; for (const q of G.alberiVicini(this.x + dx * 1.6, this.z + dz * 1.6, 2.2)) { const ax = this.x - q.x, az = this.z - q.z, e = Math.hypot(ax, az) || 1; if (e < 2.4 && ax * dx + az * dz < 0) { const l = Math.sign(ax * dz - az * dx) || this.lato; dx += (dz * l * 1.1) / e; dz += (-dx * l * 1.1) / e; } } for (const c of G.creature) if (c !== this && c.viva && c.ostile === this.ostile) { const ax = this.x - c.x, az = this.z - c.z, e = ax * ax + az * az, m = this.S.r + c.S.r + 0.35; if (e < m * m && e > 0.001) { const q = Math.sqrt(e); dx += (ax / q) * 0.8; dz += (az / q) * 0.8; } }
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; const k = 1 - Math.exp(-dt * 6); this.vx += (dx * v - this.vx) * k; this.vz += (dz * v - this.vz) * k; const nx = this.x + this.vx * dt, nz = this.z + this.vz * dt; if (this.ostile || (quota(nx, nz) > 0.6 && !inLago(nx, nz))) { this.x = nx; this.z = nz; } else this.meta(this.x, this.z, 20); if (v > 0.1) this.a = ruota(this.a, Math.atan2(this.vx, this.vz), 1 - Math.exp(-dt * 8));
  }
  soffre(G: Gioco, n: number, dx: number, dz: number, f = 1, fuoco = false) {
    if (!this.viva) return; if (this.tipo === 'radice' && fuoco) n *= 2; this.vita -= n; this.lampo = 1; const k = (this.tipo === 'radice' ? 0.6 : 4.4) * f; this.vx += dx * k; this.vz += dz * k; const y = this.y + this.S.h * 0.6, c = this.tipo === 'radice' ? [0x4a3626, 0x6b7a35, 0x2b1d14] : this.tipo === 'pallido' ? [0xd8cfb8, 0x7c1f1b, 0x9c2a22] : [0x8c2a20, 0x7a4c2c]; G.ef.schegge(this.x - dx * this.S.r, y, this.z - dz * this.S.r, c, 16, 3.6, dx * 0.5, dz * 0.5, this.tipo === 'radice' ? 0.12 : 0.06);
    if (this.vita <= 0) { this.va('morto'); this.anima('morte', this.tipo === 'radice' ? 3 : 1, 0.1); if (this.ostile) G.au.suona(this.tipo === 'radice' ? 'ruggito' : 'muore', this, { vol: 1 }); G.morto(this); return; }
    if (this.tipo === 'pallido') { G.au.suona('ferito', this, { vol: 0.8 }); if (n > 25 && this.stato === 'colpisce' && !this.colpito) this.va('carica'); if (this.vita < 24 && Math.random() < 0.4 && !this.assale) this.va('fugge'); else if (this.stato !== 'colpisce') this.va('carica'); } else if (this.tipo === 'radice') { if (this.stato !== 'colpisce') this.va('carica'); } else this.scappa(G);
  }
  scappa(G: Gioco) { const io = G.io, dx = this.x - io.x, dz = this.z - io.z, d = Math.hypot(dx, dz) || 1; this.meta(this.x + (dx / d) * 40, this.z + (dz / d) * 40, 12); this.va('fugge'); }
  passo(dt: number, G: Gioco) {
    const S = this.S, io = G.io, dx = io.x - this.x, dz = io.z - this.z, d = Math.hypot(dx, dz); this.t += dt; this.lampo = Math.max(0, this.lampo - dt * 5); this.mat.emissive.setRGB(this.lampo * 0.6, this.lampo * 0.35, this.lampo * 0.25); this.pauraFuoco = Math.max(0, this.pauraFuoco - dt);
    if (!this.viva) { this.mx.update(dt); if (this.t > 25 || (this.frugato && this.t > 4)) this.sale -= dt * 0.35; this.y = quota(this.x, this.z); this.g.position.set(this.x, this.y - (1 - this.sale) * 1.4, this.z); return this.sale > 0; }
    if (this.sale < 1) { this.sale = Math.min(1, this.sale + dt / 2.6); G.terremoto(this.x, this.z, 0.25); if (Math.random() < dt * 30) G.ef.polvere(this.x, this.y, this.z, 2, 1.2, 0x5b4a38, 0.4); if (Math.random() < dt * 30) G.ef.schegge(this.x, this.y + 0.2, this.z, [0x4a3626, 0x5d5138], 3, 4, 0, 0, 0.13); this.anima('fermo'); this.a = Math.atan2(dx, dz); this.pos(dt, G); return true; }
    this.versoT -= dt; if (this.versoT < 0) { this.versoT = 4 + Math.random() * 8; if (this.ostile && d < 60 && this.stato !== 'osserva') G.au.suona(this.tipo === 'radice' ? 'ruggito' : 'verso', { x: this.x, y: this.y + 1.5, z: this.z }, { vol: this.tipo === 'radice' ? 0.9 : 0.55, rag: this.tipo === 'radice' ? 26 : 10 }); }
    if (!this.ostile) this.bestia(dt, G, d); else this.nemico(dt, G, d, dx, dz); this.pos(dt, G); return true;
    void S;
  }
  private bestia(dt: number, G: Gioco, d: number) {
    const S = this.S, sente = (G.io.chino ? 7 : G.io.v > 4 ? 22 : 14) * (this.tipo === 'lepre' ? 0.7 : 1); if (this.stato === 'fugge') { this.muovi(G, this.tx, this.tz, S.corsa, dt); this.anima('corsa', S.vc); if (Math.hypot(this.tx - this.x, this.tz - this.z) < 3 || this.t > 9) { if (d < 30) this.scappa(G); else { this.va('gira'); this.meta(this.x, this.z, 14); } } return; }
    if (d < sente && !G.morto_) { this.scappa(G); if (this.tipo === 'cervo') G.au.suona('cervo', this, { vol: 0.35 }); return; } const q = Math.hypot(this.tx - this.x, this.tz - this.z); if (q < 1.2) { this.anima(this.tipo === 'cervo' && this.id % 2 ? 'mangia' : 'fermo'); this.vx *= 0.9; this.vz *= 0.9; if (this.t > 5 + (this.id % 5)) { this.meta(this.x, this.z, 16); this.va('gira'); } } else { this.muovi(G, this.tx, this.tz, S.passo, dt); this.anima('passo', S.vp); if (this.t > 20) this.meta(this.x, this.z, 10); }
  }
  private nemico(dt: number, G: Gioco, d: number, dx: number, dz: number) {
    const S = this.S, io = G.io, vede = !G.morto_ && (d < (io.chino ? 12 : 26) || (G.notte && d < 38) || this.assale), gira = () => (this.a = ruota(this.a, Math.atan2(dx, dz), 1 - Math.exp(-dt * 9)));
    // il fuoco li tiene a distanza, le Radici no
    const fu = this.tipo === 'pallido' ? G.fuocoVicino(this.x, this.z, 4.2) : null; if (fu && this.stato !== 'colpisce' && this.pauraFuoco <= 0 && Math.random() < dt * 1.2) this.pauraFuoco = 1.6;
    switch (this.stato) {
      case 'gira': { const q = Math.hypot(this.tx - this.x, this.tz - this.z); if (q < 1.5) { this.anima('fermo'); this.vx = this.vz = 0; if (this.t > 4) { this.va('gira'); this.meta(this.x, this.z, 14); } } else { this.muovi(G, this.tx, this.tz, S.passo, dt); this.anima('passo', S.vp); if (this.t > 14) this.meta(this.x, this.z, 10); } if (vede) { const subito = this.assale || this.tipo === 'radice'; this.va(subito ? 'carica' : 'osserva'); if (!subito) G.visto(this); } break; }
      case 'osserva': { gira(); this.vx *= 0.85; this.vz *= 0.85; this.anima('fermo'); if (d < 9) this.va(Math.random() < 0.7 || G.notte ? 'carica' : 'fugge'); else if (this.t > 3.5 + (this.id % 4)) this.va(G.notte || Math.random() < 0.5 ? 'accerchia' : 'fugge'); if (d > 60) this.va('gira'); break; }
      case 'accerchia': { const r = 10 + (this.id % 4) * 1.6, g = Math.atan2(-dz, -dx) + this.lato * 0.5; this.muovi(G, io.x + Math.cos(g) * r, io.z + Math.sin(g) * r, S.corsa * 0.62, dt); this.anima('corsa', S.vc * 0.7); if (this.t > 2.5 + (this.id % 3) && G.gettoni(this)) { this.va('carica'); G.au.suona('urlo', this, { vol: 0.75 }); } if (d > 60) this.va('gira'); break; }
      case 'carica': {
        // chi assale una base punta la costruzione più vicina se il giocatore è irraggiungibile
        const ob = this.assale ? G.bersaglio(this) : null, tx = ob ? ob.x : io.x, tz = ob ? ob.z : io.z, q = Math.hypot(tx - this.x, tz - this.z); if (this.pauraFuoco > 0 && fu) { this.muovi(G, this.x + (this.x - fu.x) * 3, this.z + (this.z - fu.z) * 3, S.corsa * 0.5, dt); this.anima('passo', S.vp * 1.6); break; } this.muovi(G, tx, tz, S.corsa, dt); this.anima('corsa', S.vc); if ((!G.morto_ && d < S.portata * 0.85 && Math.abs(io.y - this.y) < S.h * 0.8 + 0.6) || (ob && q < S.portata * 0.8 + (ob.r ?? 0))) { this.va('colpisce'); } if (this.bloccato > 0.35) { this.va('colpisce'); } if (d > 70 && !this.assale) this.va('gira'); if (G.morto_ && !ob) this.va('gira'); if (this.t > 7 && this.tipo === 'pallido' && !this.assale && Math.random() < dt * 0.4) this.va('accerchia'); break; }
      case 'colpisce': { if (!this.colpito && !this.bloccato) gira(); this.vx *= Math.exp(-dt * 6); this.vz *= Math.exp(-dt * 6); const v = (this.az.get('colpo')?.getClip().duration ?? 1) / S.durata; if (this.t < 0.03 + dt) { this.az.get('colpo')?.stop(); this.ora = ''; } this.anima('colpo', v, 0.1); if (this.tipo === 'radice' && this.t < S.durata * S.urto && Math.random() < dt * 20) G.ef.foglie(this.x, this.y + 3.6, this.z, [0x6b7a35, 0x4a3626], 1, 1); if (!this.colpito && this.t > S.durata * S.urto) { this.colpito = true; G.zampata(this, d); } if (this.t > S.durata) { this.bloccato = 0; this.va(this.assale || this.tipo === 'radice' || Math.random() < 0.55 ? 'carica' : 'accerchia'); } break; }
      case 'fugge': { const g = Math.atan2(-dz, -dx); this.muovi(G, this.x + Math.cos(g) * 10, this.z + Math.sin(g) * 10, S.corsa * 0.95, dt); this.anima('corsa', S.vc); if (this.t > 6) { this.va('gira'); this.meta(this.x, this.z, 12); } break; }
    }
  }
  private pos(dt: number, G: Gioco) {
    const p = { x: this.x, z: this.z }, urto = G.urta(p, this.y, this.S.h, this.S.r, this.tipo === 'radice'); this.x = p.x; this.z = p.z; if (this.ostile) { if (urto && (this.stato === 'carica' || this.stato === 'accerchia')) { this.bloccato += dt; if (this.stato === 'accerchia') this.lato *= Math.random() < dt ? -1 : 1; } else if (this.stato !== 'colpisce') this.bloccato = Math.max(0, this.bloccato - dt * 2); }
    const s = G.suolo(this.x, this.z, this.y); if (this.y > s + 0.05) { this.vy -= 18 * dt; this.y = Math.max(s, this.y + this.vy * dt); } else { this.vy = 0; this.y += (s - this.y) * Math.min(1, dt * 14); } if (this.ostile) { const w = quota(this.x, this.z); if (w < -0.6) this.y = Math.max(this.y, -0.9); }
    this.g.position.set(this.x, this.y - (1 - this.sale) * this.S.h, this.z); this.rag += (this.a - this.rag) * 1; this.g.rotation.y = this.a; const lontana = Math.hypot(this.x - G.io.x, this.z - G.io.z); this.g.visible = lontana < 150; if (lontana < 90) { this.mx.update(dt); this.pendono(dt); }
  }
  via(sc: T.Scene) { sc.remove(this.g); this.mx.stopAllAction(); this.mat.dispose(); }
}
