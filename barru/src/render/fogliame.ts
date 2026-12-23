import * as THREE from 'three';
import type { SeasonView } from '../game/calendar';
import type { Passo } from './seasons';

/**
 * L'aria delle stagioni: foglie d'autunno che volteggiano, si posano e restano un po' a terra,
 * petali di primavera, farfalle di giorno, lucciole nelle notti d'estate, orme nella neve.
 * Forme vere e piccole (una foglia piegata sulla nervatura, un'ala, un piede), tutte a istanze:
 * quattro disegni al massimo, vettori fissi, niente allocazioni per fotogramma.
 */

const FOGLIE = 170;
const ALI = 20;
const LUCI = 90;
const ORME = 170;
const ORMA_VITA = 26;

const RAME = ['#d8541e', '#e8901e', '#c0301e', '#e8b82a', '#a8401a'].map((c) => new THREE.Color(c));
const ROSA = ['#f4a8c8', '#fbdce8', '#ffffff', '#f080b0'].map((c) => new THREE.Color(c));
const VOLI = ['#ffb030', '#f8f4e0', '#5a9ae8', '#e85a8a', '#ffe04a'].map((c) => new THREE.Color(c));
const LUMI = new THREE.Color('#bfff4a');

const steady = <T extends THREE.Material>(m: T): T => {
  m.userData.steady = true;
  return m;
};

/** Foglia: losanga allungata, piegata sulla nervatura, col picciolo. */
function fogliaGeo(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const p = [0, 0, -0.5, 0, 0, 0.5, -0.27, 0.11, 0.06, 0, 0, 0.5, 0, 0, -0.5, 0.27, 0.11, 0.06, -0.27, 0.11, 0.06, 0, 0, 0.5, -0.12, 0.05, 0.34, -0.03, 0, -0.5, 0.03, 0, -0.5, 0, 0.05, -0.72];
  // una metà è in ombra: si legge la piega
  const c = [0.82, 0.82, 0.82, 0.82, 0.82, 0.82, 0.7, 0.7, 0.7, 1, 1, 1, 1, 1, 1, 1.12, 1.12, 1.12, 0.7, 0.7, 0.7, 0.8, 0.8, 0.8, 0.75, 0.75, 0.75, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.5];
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
}

/** Mezza farfalla (ala grande e ala piccola), attaccata all'origine. */
function alaGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0.02);
  s.bezierCurveTo(0.1, 0.2, 0.3, 0.26, 0.34, 0.14);
  s.bezierCurveTo(0.35, 0.04, 0.22, 0, 0.12, -0.01);
  s.bezierCurveTo(0.24, -0.04, 0.24, -0.2, 0.12, -0.2);
  s.bezierCurveTo(0.05, -0.18, 0.02, -0.08, 0, -0.04);
  const g = new THREE.ShapeGeometry(s, 5).rotateX(-Math.PI / 2);
  const p = g.getAttribute('position');
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    // orlo scuro delle ali
    const k = Math.hypot(p.getX(i), p.getZ(i)) > 0.27 ? 0.35 : 1;
    c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  return g;
}

/** Orma: suola e tacco. */
function ormaGeo(): THREE.BufferGeometry {
  const suola = new THREE.CircleGeometry(0.075, 9).scale(0.85, 1.35, 1).translate(0, 0.07, 0);
  const tacco = new THREE.CircleGeometry(0.055, 8).translate(0, -0.085, 0);
  const pos: number[] = [];
  for (const g of [suola.toNonIndexed(), tacco.toNonIndexed()]) pos.push(...(g.getAttribute('position').array as Float32Array));
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g.rotateX(-Math.PI / 2);
}

type Modo = 'petali' | 'foglie' | null;

export class Fogliame {
  group = new THREE.Group();
  private foglie: THREE.InstancedMesh;
  private ali: THREE.InstancedMesh;
  private orme: THREE.InstancedMesh;
  private luci: THREE.Points;
  // foglie: posizione, velocità, giro, asse, vita a terra, grandezza
  private P = new Float32Array(FOGLIE * 3);
  private V = new Float32Array(FOGLIE * 3);
  private R = new Float32Array(FOGLIE * 3);
  private posa = new Float32Array(FOGLIE);
  private seme = new Float32Array(FOGLIE);
  private viva = new Uint8Array(FOGLIE);
  private prossima = 0;
  private modo: Modo = null;
  private quante = 0;
  private folata = 0;
  // farfalle: centro, meta
  private F = Array.from({ length: ALI / 2 }, (_, i) => ({ x: 0, y: 1, z: 0, a: i, mx: 0, mz: 0, s: i * 2.7, on: 0, posa: 0 }));
  private lx = new Float32Array(LUCI * 3);
  private lc = new Float32Array(LUCI * 3);
  // orme
  private oT = new Float32Array(ORME).fill(1e9);
  private oI = 0;
  private piedi = new Map<number | string, { x: number; z: number; lato: number }>();
  private o = new THREE.Object3D();
  private c = new THREE.Color();

  constructor() {
    const basic = () => steady(new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, side: THREE.DoubleSide, toneMapped: false }));
    this.foglie = new THREE.InstancedMesh(fogliaGeo(), basic(), FOGLIE);
    this.ali = new THREE.InstancedMesh(alaGeo(), basic(), ALI);
    // l'orma scurisce la neve moltiplicando: bianca = non si vede, così svanisce senza stacchi
    this.orme = new THREE.InstancedMesh(ormaGeo(), steady(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor })), ORME);
    this.orme.renderOrder = 1;
    for (const m of [this.foglie, this.ali, this.orme]) {
      m.frustumCulled = false;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.o.position.set(0, -60, 0);
      this.o.scale.setScalar(0.0001);
      this.o.updateMatrix();
      for (let i = 0; i < m.count; i++) {
        m.setMatrixAt(i, this.o.matrix);
        m.setColorAt(i, this.c.set('#ffffff'));
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.lx, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color', new THREE.BufferAttribute(this.lc, 3).setUsage(THREE.DynamicDrawUsage));
    this.luci = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.2, vertexColors: true, transparent: true, depthWrite: false, map: tondo(), toneMapped: false, blending: THREE.AdditiveBlending }));
    this.luci.frustumCulled = false;
    this.group.add(this.foglie, this.ali, this.orme, this.luci);
    for (let i = 0; i < FOGLIE; i++) this.seme[i] = Math.random();
  }

  /** Foglie (o petali, o neve) che saltano su da un punto: un mucchio attraversato di corsa. */
  sbuffo(x: number, z: number, n: number, colori: 'foglie' | 'neve' | 'petali') {
    for (let k = 0; k < n; k++) {
      const i = this.prossima;
      this.prossima = (this.prossima + 1) % FOGLIE;
      const a = Math.random() * Math.PI * 2;
      const v = 0.8 + Math.random() * 1.8;
      this.viva[i] = 1;
      this.posa[i] = 0;
      this.set3(this.P, i, x + Math.cos(a) * 0.3, 0.2 + Math.random() * 0.4, z + Math.sin(a) * 0.3);
      this.set3(this.V, i, Math.cos(a) * v, 1.8 + Math.random() * 1.8, Math.sin(a) * v);
      const C = colori === 'foglie' ? RAME : ROSA;
      this.foglie.setColorAt(i, colori === 'neve' ? this.c.set('#ffffff') : C[Math.floor(Math.random() * C.length)]);
    }
    this.foglie.instanceColor!.needsUpdate = true;
  }

  private set3(a: Float32Array, i: number, x: number, y: number, z: number) {
    a[i * 3] = x;
    a[i * 3 + 1] = y;
    a[i * 3 + 2] = z;
  }

  private nasci(i: number, hx: number, hz: number, ovunque: boolean) {
    this.viva[i] = 1;
    this.posa[i] = 0;
    // nascono anche controvento, così attraversano lo schermo
    this.set3(this.P, i, hx - 3 + (Math.random() - 0.5) * 30, ovunque ? Math.random() * 6 : 4.5 + Math.random() * 3, hz + (Math.random() - 0.5) * 24);
    this.set3(this.V, i, 0.5 + Math.random() * 0.5, -(0.6 + Math.random() * 0.5), (Math.random() - 0.5) * 0.3);
    this.set3(this.R, i, Math.random() * 6, Math.random() * 6, Math.random() * 6);
    const C = this.modo === 'foglie' ? RAME : ROSA;
    this.foglie.setColorAt(i, C[Math.floor(Math.random() * C.length)]);
  }

  frame(v: SeasonView | null, dt: number, hx: number, hz: number, t: number, night: number, neve: number, passi: readonly Passo[], leggero: boolean) {
    const s = v?.season ?? null;
    // quante in volo: arrivano col passaggio della stagione
    const modo: Modo = s === 'autunno' ? 'foglie' : s === 'primavera' ? 'petali' : v?.from === 'autunno' && v.k < 0.6 ? 'foglie' : null;
    const pieno = (modo === 'foglie' ? 120 : 64) * (leggero ? 0.4 : 1) * (s === v?.from || !v ? 1 : s === 'autunno' || s === 'primavera' ? 0.25 + 0.75 * v.k : 1 - v.k);
    if (modo !== this.modo) {
      this.modo = modo;
      this.quante = 0;
    }
    const prima = this.quante;
    this.quante = modo ? Math.min(FOGLIE - 30, Math.round(pieno)) : 0;
    for (let i = prima; i < this.quante; i++) this.nasci(i, hx, hz, true);
    this.volo(dt, hx, hz, t, night);
    this.farfalle(s === 'primavera' || s === 'estate' ? Math.max(0, 1 - night * 3) : 0, dt, hx, hz, t, leggero);
    this.lucciole(s === 'estate' || (s === 'primavera' && v!.from === 'primavera') ? Math.max(0, night * 2 - 0.9) * (s === 'estate' ? 1 : 0.25) : 0, dt, hx, hz, t);
    this.passi(neve, dt, passi, hx, hz);
  }

  private volo(dt: number, hx: number, hz: number, t: number, night: number) {
    // folate: ogni tanto il vento rinforza e le foglie da terra ripartono
    this.folata = Math.max(0, Math.sin(t * 0.21) * Math.sin(t * 0.093 + 1) * 1.6 - 0.5);
    const buio = 1 - night * 0.55;
    (this.foglie.material as THREE.MeshBasicMaterial).color.setRGB(buio, buio, Math.min(1, buio * 1.12));
    const { P, V, R, o } = this;
    let viste = 0;
    const petalo = this.modo === 'petali';
    for (let i = 0; i < FOGLIE; i++) {
      if (!this.viva[i]) continue;
      const q = i * 3;
      const sm = this.seme[i];
      const tra = i < this.quante;
      if (this.posa[i] > 0) {
        this.posa[i] -= dt;
        if (this.folata > 0.35 && sm > 0.75 && this.posa[i] < 5) {
          this.posa[i] = 0;
          V[q + 1] = 1.4 + sm;
          V[q] = 1.6;
        } else if (this.posa[i] <= 0) {
          if (tra) this.nasci(i, hx, hz, false);
          else this.viva[i] = 0;
        }
      } else {
        // cadono dondolando: più larga è l'oscillazione, più girano
        const w = Math.sin(t * (1.6 + sm) + sm * 40);
        V[q + 1] += (-(0.55 + sm * 0.5) - V[q + 1]) * Math.min(1, dt * 1.6);
        V[q] += (0.45 + this.folata * 2.4 - V[q]) * Math.min(1, dt * 0.9);
        V[q + 2] *= 1 - Math.min(1, dt * 1.2);
        P[q] += (V[q] + w * 0.9) * dt;
        P[q + 1] += (V[q + 1] + Math.abs(w) * 0.35) * dt;
        P[q + 2] += (V[q + 2] + Math.cos(t * 1.2 + sm * 30) * 0.45) * dt;
        R[q] += dt * (1.2 + sm * 2.4 + this.folata * 3);
        R[q + 1] += dt * w * 2;
        R[q + 2] += dt * (0.7 + sm);
        if (P[q + 1] < 0.03) {
          P[q + 1] = 0.025 + sm * 0.015;
          this.posa[i] = 3 + sm * 6;
          R[q] = (sm - 0.5) * 0.3;
          R[q + 2] = (sm * 7 % 1 - 0.5) * 0.3;
        }
      }
      if (tra && (Math.abs(P[q] - hx) > 19 || Math.abs(P[q + 2] - hz) > 15)) {
        P[q] = hx + (((P[q] - hx + 57) % 38) - 19) * 0.98;
        P[q + 2] = hz + (((P[q + 2] - hz + 45) % 30) - 15) * 0.98;
      }
      o.position.set(P[q], P[q + 1], P[q + 2]);
      o.rotation.set(R[q], R[q + 1], R[q + 2]);
      // appena posate e quando se ne vanno: rimpiccioliscono
      const k = (petalo ? 0.11 + sm * 0.05 : 0.2 + sm * 0.1) * Math.min(1, this.posa[i] > 0 ? this.posa[i] : 1);
      o.scale.set(petalo ? k * 1.5 : k, k, k);
      o.updateMatrix();
      this.foglie.setMatrixAt(i, o.matrix);
      if (!this.viva[i]) {
        o.position.y = -60;
        o.updateMatrix();
        this.foglie.setMatrixAt(i, o.matrix);
      }
      viste++;
    }
    this.foglie.visible = viste > 0;
    if (viste) this.foglie.instanceMatrix.needsUpdate = this.foglie.instanceColor!.needsUpdate = true;
  }

  private farfalle(k: number, dt: number, hx: number, hz: number, t: number, leggero: boolean) {
    let viste = false;
    const { o } = this;
    const n = leggero ? 3 : this.F.length;
    this.F.forEach((f, i) => {
      const vuole = i < n ? k : 0;
      f.on = Math.max(0, Math.min(1, f.on + (vuole > 0.2 ? dt : -dt)));
      if (Math.abs(f.x - hx) > 15 || Math.abs(f.z - hz) > 11) {
        f.x = hx + (Math.random() - 0.5) * 24;
        f.z = hz + (Math.random() - 0.5) * 17;
        f.mx = f.x;
        f.mz = f.z;
      }
      const dx = f.mx - f.x, dz = f.mz - f.z;
      const dd = Math.hypot(dx, dz);
      if (f.posa > 0) f.posa -= dt;
      else if (dd < 0.3) {
        // si posa un momento, poi sceglie un altro fiore
        f.posa = Math.random() < 0.4 ? 1.5 + Math.random() * 2 : 0;
        f.mx = f.x + (Math.random() - 0.5) * 7;
        f.mz = f.z + (Math.random() - 0.5) * 6;
      }
      const vola = f.posa <= 0;
      if (vola) {
        // volo a zig zag
        const want = Math.atan2(dx, dz) + Math.sin(t * 5 + f.s) * 0.9;
        f.a += Math.atan2(Math.sin(want - f.a), Math.cos(want - f.a)) * Math.min(1, dt * 5);
        f.x += Math.sin(f.a) * dt * 1.5;
        f.z += Math.cos(f.a) * dt * 1.5;
      }
      const y = vola ? 0.75 + Math.sin(t * 2.3 + f.s) * 0.25 + Math.sin(t * 7 + f.s) * 0.08 : 0.24;
      f.y += (y - f.y) * Math.min(1, dt * 4);
      const ap = vola ? 0.25 + Math.sin(t * 26 + f.s) * 0.95 : 0.9 + Math.sin(t * 3 + f.s) * 0.35;
      for (let w = 0; w < 2; w++) {
        o.position.set(f.x, f.on > 0 ? f.y : -60, f.z);
        o.rotation.set(0, f.a, 0);
        o.rotateZ(w ? ap : -ap);
        const g = 0.62 * f.on;
        o.scale.set(w ? g : -g, g, -g);
        o.updateMatrix();
        this.ali.setMatrixAt(i * 2 + w, o.matrix);
        this.ali.setColorAt(i * 2 + w, VOLI[i % VOLI.length]);
      }
      viste ||= f.on > 0;
    });
    this.ali.visible = viste;
    if (viste) this.ali.instanceMatrix.needsUpdate = this.ali.instanceColor!.needsUpdate = true;
  }

  private lucciole(k: number, dt: number, hx: number, hz: number, t: number) {
    this.luci.visible = k > 0.01;
    if (!this.luci.visible) return;
    const P = this.lx;
    for (let i = 0; i < LUCI; i++) {
      const q = i * 3;
      const s = i * 1.37;
      if (Math.abs(P[q] - hx) > 16 || Math.abs(P[q + 2] - hz) > 13 || P[q + 1] === 0) {
        P[q] = hx + (Math.random() - 0.5) * 30;
        P[q + 2] = hz + (Math.random() - 0.5) * 24;
      }
      P[q] += Math.sin(t * 0.7 + s) * dt * 0.35;
      P[q + 2] += Math.cos(t * 0.6 + s * 1.3) * dt * 0.35;
      P[q + 1] = 0.35 + (s % 1.4) + Math.sin(t * 1.1 + s) * 0.25;
      const b = Math.max(0, Math.sin(t * (1.3 + (s % 1)) + s * 7)) ** 2 * k * 1.4;
      this.lc[q] = LUMI.r * b;
      this.lc[q + 1] = LUMI.g * b;
      this.lc[q + 2] = LUMI.b * b;
    }
    this.luci.geometry.attributes.position.needsUpdate = true;
    this.luci.geometry.attributes.color.needsUpdate = true;
  }

  /** Orme: un piede alla volta, a sinistra e a destra, che la neve ricopre piano. */
  private passi(neve: number, dt: number, chi: readonly Passo[], hx: number, hz: number) {
    let vive = false;
    const { o, c } = this;
    for (let i = 0; i < ORME; i++) {
      if (this.oT[i] > ORMA_VITA) continue;
      this.oT[i] += dt;
      vive = true;
      const k = Math.max(0, 1 - this.oT[i] / ORMA_VITA) * Math.min(1, neve * 1.4);
      this.orme.setColorAt(i, c.setRGB(1 - 0.66 * k, 1 - 0.56 * k, 1 - 0.38 * k));
    }
    if (neve > 0.35)
      for (const u of chi) {
        if (Math.abs(u.x - hx) > 17 || Math.abs(u.z - hz) > 13) continue;
        const f = this.piedi.get(u.id);
        if (!f) {
          this.piedi.set(u.id, { x: u.x, z: u.z, lato: 1 });
          continue;
        }
        const dx = u.x - f.x, dz = u.z - f.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.42 * u.s) continue;
        f.x = u.x;
        f.z = u.z;
        if (d > 3) continue;
        f.lato = -f.lato;
        const i = this.oI;
        this.oI = (this.oI + 1) % ORME;
        this.oT[i] = 0;
        const a = Math.atan2(dx, dz);
        o.position.set(u.x + Math.cos(a) * 0.17 * u.s * f.lato, 0.014 + (i % 5) * 0.0008, u.z - Math.sin(a) * 0.17 * u.s * f.lato);
        o.rotation.set(0, a + Math.PI, 0);
        o.scale.setScalar(1.7 * u.s);
        o.updateMatrix();
        this.orme.setMatrixAt(i, o.matrix);
        this.orme.instanceMatrix.needsUpdate = true;
        vive = true;
      }
    if (this.piedi.size > 60) this.piedi.clear();
    this.orme.visible = vive;
    if (vive) this.orme.instanceColor!.needsUpdate = true;
  }

  warmObjects(): THREE.Object3D[] {
    return [this.foglie, this.ali, this.orme].map((m) => {
      const w = new THREE.InstancedMesh(m.geometry, m.material, 1);
      w.setMatrixAt(0, new THREE.Matrix4());
      w.setColorAt(0, new THREE.Color('#ffffff'));
      return w;
    });
  }
}

function tondo(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.3, 'rgba(255,255,255,0.7)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
