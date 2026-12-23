// Gli occhi dell'eroe: dove guarda, la camera all'altezza della testa, la mira che segue il nemico.
import * as THREE from 'three';
import type { Unit, World } from '../game/combat';

const OCCHI_Y = 1.42;
/** entro questa distanza un nemico sveglio accende il combattimento, oltre l'altra si spegne */
const FOV = 68;
const VICINO = 9, LONTANO = 13;
const giro = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const morbido = (k: number) => k * k * (3 - 2 * k);

class Occhi {
  /** come `face`: 0 = sud, π = nord */
  yaw = Math.PI;
  pitch = 0;
  /** nemico tenuto al centro mentre si disegnano i segni */
  mira: Unit | null = null;
  /** vero quando il dito a destra disegna invece di girare la testa */
  segni = false;
  /** da quanto il dito non gira la testa: dopo un poco lo sguardo torna a seguire il nemico */
  private fermo = 9;
  private inLotta = false;
  private tranquillo = 0;
  /** passi percorsi: muovono la testa e le mani insieme */
  passi = 0;
  cammina = 0;
  private lastX = 0;
  private lastZ = 0;
  private colpito = 0;
  private rollio = 0;
  /** il dito sta girando la testa */
  tocca = false;
  /** le scene: quanto scende la testa, quanto si inclina, e il campo visivo */
  giu = 0;
  storta = 0;
  fov = 68;
  /** colpo di zoom della suprema (0..1), si spegne da solo */
  spinta = 0;
  /** l'eroe è caduto: secondi da quando è a terra */
  caduto = 0;
  /** rallenta il mondo mentre si traccia un segno (1 = normale) */
  tempo = 1;

  /** chi sta parlando: lo sguardo va sul suo viso e l'inquadratura si stringe piano */
  volto: { x: number; z: number; y: number } | null = null;
  /** passo indietro quando si parla da troppo vicino */
  arretra = 0;
  segui(h: Unit, dt: number, calma: boolean) {
    const v = this.volto, k = 1 - Math.exp(-dt * 3.2);
    this.arretra += ((v ? Math.max(0, 2.7 - Math.hypot(v.x - h.x, v.z - h.z)) : 0) - this.arretra) * k;
    if (v) {
      const d = Math.max(0.6, Math.hypot(v.x - h.x, v.z - h.z));
      this.yaw = giro(this.yaw + giro(Math.atan2(v.x - h.x, v.z - h.z) - this.yaw) * k);
      // il viso sta nella metà alta: sotto c'è il riquadro delle parole
      this.pitch += (Math.atan2(v.y - OCCHI_Y, d) - 0.2 - this.pitch) * k;
    }
    const f = v && !calma ? FOV - 14 : FOV;
    this.fov += (f - this.fov) * k;
    if (Math.abs(this.fov - f) < 0.05) this.fov = f;
  }

  gira(dx: number, dy: number) {
    this.yaw = giro(this.yaw - dx);
    this.pitch = Math.max(-1.1, Math.min(1.1, this.pitch - dy));
  }
  alterna() {
    this.segni = !this.segni;
  }
  /** Il joystick in direzioni del mondo: avanti è dove si guarda. */
  versoMondo(mx: number, mz: number): [number, number] {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    return [-c * mx - s * mz, s * mx - c * mz];
  }

  /** Prima dei passi del mondo: chi si ha davanti e dove guarda l'eroe. */
  guarda(w: World, dt: number) {
    const h = w.hero;
    let best: Unit | null = null, bs = Infinity;
    for (const u of w.units) {
      if (u.dead || u.team === h.team || !u.awake) continue;
      const d = Math.hypot(u.x - h.x, u.z - h.z);
      if (d > (u === this.mira ? LONTANO : VICINO) || !w.los(h.x, h.z, u.x, u.z)) continue;
      const lato = Math.abs(giro(Math.atan2(u.x - h.x, u.z - h.z) - this.yaw));
      const voto = d + lato * 1.5 - (u === this.mira ? 2.5 : 0);
      if (voto < bs) (bs = voto), (best = u);
    }
    this.mira = best;
    this.tranquillo = best ? 0 : this.tranquillo + dt;
    const lotta = !!best || (this.inLotta && this.tranquillo < 3);
    this.inLotta = lotta;
    this.fermo = this.tocca ? 0 : this.fermo + dt;
    if (best && (this.segni || this.fermo > 1.2)) {
      const d = Math.hypot(best.x - h.x, best.z - h.z);
      const k = 1 - Math.exp(-dt * (this.segni ? 13 : 7));
      this.yaw = giro(this.yaw + giro(Math.atan2(best.x - h.x, best.z - h.z) - this.yaw) * k);
      this.pitch += (Math.atan2(0.95 * best.scale - OCCHI_Y, Math.max(1, d)) - this.pitch) * k;
    }
    // camminando lo sguardo torna piano all'altezza dell'orizzonte
    else if (h.moving && !this.tocca) this.pitch *= Math.exp(-dt * 1.1);
    w.input.look = this.yaw;
  }

  private cam: THREE.PerspectiveCamera | null = null;
  private v = new THREE.Vector3();
  /** Dove si vede un nemico: x, y in pixel e grandezza; null se è alle spalle. */
  schermo(u: Unit): [number, number, number] | null {
    if (!this.cam) return null;
    const v = this.v.set(u.x, 0.95 * u.scale, u.z), d = v.distanceTo(this.cam.position);
    v.project(this.cam);
    if (v.z > 1) return null;
    return [((v.x + 1) / 2) * window.innerWidth, ((1 - v.y) / 2) * window.innerHeight, Math.max(0.6, Math.min(1.5, (3.6 * u.scale) / d))];
  }
  /** Mette la camera negli occhi. `alto` = quota del terreno o della sella, `scossa` 0..1 circa. */
  camera(c: THREE.PerspectiveCamera, h: Unit, alto: number, dt: number, t: number, scossa: number, calma: boolean) {
    this.cam = c;
    this.spinta = Math.max(0, this.spinta - dt / 0.8);
    const fov = this.fov + (calma ? 0 : Math.sin(Math.min(1, this.spinta) * Math.PI) * 13);
    if (c.near !== 0.05 || Math.abs(c.fov - fov) > 0.01) {
      c.fov = fov;
      c.near = 0.05;
      c.updateProjectionMatrix();
    }
    const v = dt > 0 ? Math.min(8, Math.hypot(h.x - this.lastX, h.z - this.lastZ) / dt) : 0;
    this.lastX = h.x;
    this.lastZ = h.z;
    const piedi = h.moving && !h.roll && !h.leap && !h.mount;
    this.cammina += ((piedi ? Math.min(1, v / 4) : 0) - this.cammina) * Math.min(1, dt * 9);
    this.passi += dt * (5.5 + v * 0.9) * (this.cammina > 0.05 ? 1 : 0);
    const onda = calma ? 0 : this.cammina;
    let y = OCCHI_Y * (h.scale > 1 ? h.scale : 1) + alto + Math.abs(Math.sin(this.passi)) * 0.045 * onda;
    let giu = 0, storta = Math.sin(this.passi) * 0.006 * onda;
    if (h.roll) {
      // capriola: la testa scende, si inclina di lato e risale (niente giro completo: darebbe nausea)
      const k = Math.sin(Math.PI * Math.min(1, h.roll.t / h.roll.max));
      const lato = -(h.roll.vx * Math.cos(this.yaw) - h.roll.vz * Math.sin(this.yaw)) * 0.05;
      y -= 0.62 * k;
      if (!calma) (giu = -0.16 * k), (storta += -Math.max(-0.3, Math.min(0.3, lato)) * k);
    }
    if (h.leap) y += Math.sin(Math.PI * Math.min(1, h.leap.t / h.leap.max)) * 1.9;
    if (h.hitFlash > 0.1 && this.colpito <= 0) this.colpito = 0.3;
    this.colpito = Math.max(0, this.colpito - dt);
    if (!calma) (giu += morbido(this.colpito / 0.3) * 0.045), (storta += morbido(this.colpito / 0.3) * 0.03);
    // caduto: la vista crolla di lato fino a terra
    if (h.dead) {
      this.caduto += dt;
      const k = Math.min(1, this.caduto / 0.75), e = calma ? 1 : k * k * (1 + 0.12 * Math.sin(k * Math.PI));
      y -= (y - alto - 0.24) * Math.min(1, e);
      if (!calma) (storta += 1.15 * e), (giu -= 0.12 * e);
    } else this.caduto = 0;
    y -= this.giu;
    storta += this.storta;
    this.rollio += (storta - this.rollio) * Math.min(1, dt * 18);
    const st = t * 34;
    c.position.set(h.x - Math.sin(this.yaw) * this.arretra, y, h.z - Math.cos(this.yaw) * this.arretra);
    c.rotation.set(
      this.pitch + giu + Math.sin(st * 2.3) * scossa * 0.05,
      this.yaw + Math.PI + Math.sin(st * 1.7) * scossa * 0.05,
      this.rollio + Math.sin(st * 1.3) * scossa * 0.03,
      'YXZ',
    );
    c.updateMatrixWorld(true);
  }
}
export const occhi = new Occhi();
