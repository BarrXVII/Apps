/** Come si muove un'auto. Il muso (g) e la direzione in cui si va davvero (v) sono due angoli: la differenza è la derapata. */
import { LIMITE, PISTA, dove, largo, punto, sotto } from './pista';
import { alto, pende, TERRENO } from './terreno';
import { METEO, pozza } from './meteo'; import type { Scheda } from './dati';
export interface Comando { gas: number; freno: number; sterzo: number; deriva: boolean; turbo: boolean } // sterzo: +1 = sinistra
export const FERMO: Comando = { gas: 0, freno: 0, sterzo: 0, deriva: false, turbo: false };
const T = Math.PI * 2, ang = (a: number) => { a = (a + Math.PI) % T; return (a < 0 ? a + T : a) - Math.PI; }, stringi = (x: number, a: number, b: number) => (x < a ? a : x > b ? b : x);
export class Auto {
  x = 0; z = 0; g = 0; dir = 0; vel = 0; i = 0; s = 0; d = 0; giri = -1;
  sterzo = 0; verso = 0; tDeriva = 0; slitta = 0; turbo = 0.35; spinge = 0; premio = 0; freno = false; scia = 0; /** Acqua sotto le ruote, a sinistra e a destra. */ acqua = [0, 0]; bagnata = 0;
  /** Altezza da terra quando un dosso la fa staccare, velocità verticale, e colpo dell'ultimo atterraggio. */ salto = 0; vy = 0; caduta = 0; /** Pendenza sotto le ruote. */ pendenza = 0; private terra = 0;
  /** Urti dell'ultimo passo, letti da suoni ed effetti. */
  botto = 0; bottoLato = 0; acc = 0; giraV = 0; fattore = 1; /** Appena rimessa in strada: per un po' non tocca nessuno. */ fantasma = 0;
  constructor(public scheda: Scheda, public id: number) {}
  metti(x: number, z: number, g: number) { this.x = x; this.z = z; this.g = this.dir = g; this.vel = 0; this.salto = this.vy = this.caduta = 0; this.terra = alto(x, z); const q = dove(x, z); this.i = q.i; this.s = q.s; this.d = q.d; }
  get avanti() { return this.giri * PISTA.lunga + this.s; }
  passo(c: Comando, dt: number) {
    const A = this.scheda, aria = this.salto > 0.06, presa = (aria ? 0.35 : 1) * A.tenuta * (1 - 0.13 * this.bagnata * METEO.forte), v0 = this.vel; this.botto = Math.max(0, this.botto - dt * 4); this.sterzo += (stringi(c.sterzo, -1, 1) - this.sterzo) * Math.min(1, dt * (Math.abs(c.sterzo) > 0.05 ? 7 : 11));
    // turbo: brucia finché si tiene premuto e ce n'è
    const brucia = c.turbo && this.turbo > (this.spinge > 0 ? 0 : 0.12) && c.gas > 0; this.pendenza = pende(this.x, this.z, Math.sin(this.dir), Math.cos(this.dir)); if (brucia) { this.turbo = Math.max(0, this.turbo - dt * 0.3 / (A.nos ?? 1)); this.spinge = Math.min(1, this.spinge + dt * 6); } else this.spinge = Math.max(0, this.spinge - dt * 2.5);
    this.premio = Math.max(0, this.premio - dt);
    // derapata: parte col pulsante e lo sterzo, finisce lasciando o andando piano
    if (!this.verso && c.deriva && Math.abs(c.sterzo) > 0.25 && this.vel > 17) { this.verso = Math.sign(c.sterzo); this.tDeriva = 0; }
    if (this.verso && (!c.deriva || this.vel < 13)) { if (this.tDeriva > 0.9) this.premio = Math.min(0.9, this.tDeriva * 0.35); this.verso = 0; }
    this.slitta = ang(this.g - this.dir);
    const vv = Math.max(this.vel, 6); let gira: number;
    if (this.verso) {
      this.tDeriva += dt; const dentro = this.sterzo * this.verso, meta = this.verso * stringi(0.34 + dentro * 0.3, 0.06, 0.64);
      this.slitta += (meta - this.slitta) * Math.min(1, dt * 4.2); gira = (this.slitta / 0.55) * presa * 1.42 / vv; this.dir = ang(this.dir + gira * dt); this.g = ang(this.dir + this.slitta);
      this.turbo = Math.min(1, this.turbo + dt * 0.2 * A.deriva * Math.abs(this.slitta) / 0.5);
    } else { gira = this.sterzo * Math.min(1.9, presa / vv) * Math.min(1, this.vel / 5); this.dir = ang(this.dir + gira * dt); this.slitta += (gira * 0.13 - this.slitta) * (1 - Math.exp(-dt * 6.5)); this.g = ang(this.dir + this.slitta); } // finita la derapata è il muso che si raddrizza, non la traiettoria che cambia
    this.giraV = gira;
    const vm = A.vmax * this.fattore * (1 + 0.24 * this.spinge + (this.premio > 0 ? 0.07 : 0) + 0.04 * this.scia), q = this.vel / vm;
    let a = q < 1 ? c.gas * (A.spinta + 11 * this.spinge + (this.premio > 0 ? 7 : 0)) * (1 - q ** 2.2) : -(this.vel - vm) * 1.4; a -= this.bagnata * METEO.forte * this.vel * 0.028 + c.freno * 34 + (1 - c.gas) * 3 + (this.verso ? Math.abs(this.slitta) * 5.5 : Math.abs(this.sterzo) * q * 2.2);
    if (aria) a *= 0.15; else if (this.vel > 1 || c.gas > 0) a -= 9.8 * this.pendenza;
    this.freno = c.freno > 0.1; this.vel = Math.max(0, this.vel + a * dt); this.x += Math.sin(this.dir) * this.vel * dt; this.z += Math.cos(this.dir) * this.vel * dt; this.acc += ((this.vel - v0) / dt - this.acc) * Math.min(1, dt * 9);
    this.bordo(); this.segna(); this.stacca(dt);
  }
  /** I dossi presi forte fanno volare: l'auto va dritta, la strada scende. */
  private stacca(dt: number) {
    this.caduta = 0; if (TERRENO.piano) return; const t = alto(this.x, this.z), sale = this.vel * pende(this.x, this.z, Math.sin(this.dir), Math.cos(this.dir)), y = this.terra + this.salto + (this.vy -= 13 * dt) * dt; this.terra = t;
    if (y > t) this.salto = Math.min(2.2, y - t); else { if (this.salto > 0.06) this.caduta = Math.max(0, sale - this.vy); this.salto = 0; this.vy = sale; }
  }
  /** Muretti: si struscia lungo il bordo, si perde velocità quanto più ci si va dritti. */
  bordo() {
    const q = dove(this.x, this.z, this.i), L = LIMITE - 0.95; this.i = q.i; if (Math.abs(q.d) <= L) return; const l = Math.sign(q.d), p = punto(q.s), over = Math.abs(q.d) - L; this.x -= p.tz * l * over; this.z += p.tx * l * over;
    const tg = Math.atan2(p.tx, p.tz), r = ang(this.dir - tg), fuori = Math.sin(r) * l; if (fuori <= 0) return; // il lato sinistro è a +90° dall'avanti
    const colpo = fuori * this.vel; if (colpo > 1) { this.botto = Math.max(this.botto, Math.min(1, colpo / 14)); this.bottoLato = l; } this.vel *= 1 - Math.min(0.5, 0.014 + fuori * 0.6); this.dir = ang(tg - l * Math.min(0.14, 0.02 + fuori * 0.32) + (Math.cos(r) < 0 ? Math.PI : 0)); const s = ang(this.g - tg); this.g = ang(tg + (Math.sign(s) === l ? s * 0.35 : s * 0.8)); if (colpo > 7) this.verso = 0;
  }
  segna() { const q = dove(this.x, this.z, this.i), prima = this.s; this.i = q.i; this.s = q.s; this.d = q.d; if (this.vel > 1) { const fx = Math.sin(this.g), fz = Math.cos(this.g), asciutto = sotto(q.s) > -6; for (let i = 0; i < 2; i++) { const l = i ? -0.8 : 0.8; this.acqua[i] = asciutto ? 0 : pozza(this.x + fx * 1.3 + fz * l, this.z + fz * 1.3 - fx * l, largo(q.d + l)); } this.bagnata += (Math.max(this.acqua[0], this.acqua[1]) - this.bagnata) * 0.08; } if (prima > PISTA.lunga * 0.75 && q.s < PISTA.lunga * 0.25) this.giri++; else if (prima < PISTA.lunga * 0.25 && q.s > PISTA.lunga * 0.75) this.giri--; }
}
/** Due auto si toccano: tre cerchi lungo ognuna, spinta alla pari, un po' di velocità passa dall'una all'altra. */
export function urto(a: Auto, b: Auto) {
  if ((a.x - b.x) ** 2 + (a.z - b.z) ** 2 > 30) return 0; let forte = 0;
  for (const p of [1.35, 0, -1.35]) for (const q of [1.35, 0, -1.35]) {
    const ax = a.x + Math.sin(a.g) * p, az = a.z + Math.cos(a.g) * p, dx = b.x + Math.sin(b.g) * q - ax, dz = b.z + Math.cos(b.g) * q - az, l = Math.hypot(dx, dz) || 0.01, o = 1.95 - l; if (o <= 0) continue; const nx = dx / l, nz = dz / l; a.x -= nx * o / 2; a.z -= nz * o / 2; b.x += nx * o / 2; b.z += nz * o / 2;
    const vax = Math.sin(a.dir) * a.vel, vaz = Math.cos(a.dir) * a.vel, vbx = Math.sin(b.dir) * b.vel, vbz = Math.cos(b.dir) * b.vel, r = (vax - vbx) * nx + (vaz - vbz) * nz; if (r <= 0) continue; const j = r * 0.62; forte = Math.max(forte, r); for (const [w, vx, vz, k] of [[a, vax - nx * j, vaz - nz * j, 1], [b, vbx + nx * j, vbz + nz * j, -1]] as const) { w.vel = Math.hypot(vx, vz); if (w.vel > 2) w.dir += ang(Math.atan2(vx, vz) - w.dir) * 0.45; // un tocco sposta, non manda in testacoda
      const m = Math.sin(w.g + Math.PI / 2) * nx * k + Math.cos(w.g + Math.PI / 2) * nz * k; w.bottoLato = Math.sign(m) || 1; w.botto = Math.max(w.botto, Math.min(1, r / 12)); }
  }
  return forte;
}
