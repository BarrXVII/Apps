import * as THREE from 'three';
import { blocco, masso, rifinisci, tornito } from './forme';

/**
 * Cerchio runico attorno alle scale per il piano successivo.
 * Due anelli di rune che girano in senso opposto, una stella a sette punte,
 * quattro obelischi con cristalli sospesi e una colonna di luce quando è aperto.
 * Sui piani del boss è sigillato: rosso, lento, con catene sopra il passaggio.
 */

const OPEN = new THREE.Color('#7cf7ff');
const SEALED = new THREE.Color('#ff2a48');

function canvasTex(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  // pixel netti come il resto del gioco
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  return t;
}

/** Disegna una runa fatta di tratti: ogni indice dà sempre la stessa forma. */
function rune(g: CanvasRenderingContext2D, x: number, y: number, s: number, seed: number) {
  let r = seed * 9301 + 49297;
  const next = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  g.beginPath();
  g.moveTo(x, y - s);
  g.lineTo(x, y + s);
  const n = 2 + Math.floor(next() * 3);
  for (let i = 0; i < n; i++) {
    const yy = y - s + next() * s * 2;
    const dir = next() < 0.5 ? -1 : 1;
    g.moveTo(x, yy);
    g.lineTo(x + dir * s * (0.5 + next() * 0.6), yy + (next() - 0.5) * s * 1.2);
  }
  g.stroke();
}

let outerTex: THREE.CanvasTexture | null = null;
let innerTex: THREE.CanvasTexture | null = null;
let columnTex: THREE.CanvasTexture | null = null;

function textures() {
  if (outerTex && innerTex && columnTex) return { outerTex, innerTex, columnTex };
  outerTex = canvasTex(256, (g, s) => {
    const c = s / 2;
    g.strokeStyle = '#ffffff';
    g.fillStyle = '#ffffff';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(c, c, 124, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 2;
    g.beginPath();
    g.arc(c, c, 116, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(c, c, 92, 0, Math.PI * 2);
    g.stroke();
    // anello di rune tra i due cerchi
    g.lineWidth = 2;
    const n = 18;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      g.save();
      g.translate(c + Math.cos(a) * 104, c + Math.sin(a) * 104);
      g.rotate(a + Math.PI / 2);
      rune(g, 0, 0, 7, i + 3);
      g.restore();
      // tacche fra le rune
      const b = a + Math.PI / n;
      g.fillRect(c + Math.cos(b) * 120 - 2, c + Math.sin(b) * 120 - 2, 4, 4);
    }
  });
  innerTex = canvasTex(256, (g, s) => {
    const c = s / 2;
    g.strokeStyle = '#ffffff';
    g.fillStyle = '#ffffff';
    g.lineWidth = 3;
    // stella a sette punte
    const pts = 7;
    g.beginPath();
    for (let i = 0; i <= pts; i++) {
      const a = ((i * 3) / pts) * Math.PI * 2 - Math.PI / 2;
      const x = c + Math.cos(a) * 112;
      const y = c + Math.sin(a) * 112;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
    g.lineWidth = 2;
    g.beginPath();
    g.arc(c, c, 112, 0, Math.PI * 2);
    g.stroke();
    g.beginPath();
    g.arc(c, c, 66, 0, Math.PI * 2);
    g.stroke();
    // occhi sulle punte
    for (let i = 0; i < pts; i++) {
      const a = (i / pts) * Math.PI * 2 - Math.PI / 2;
      g.beginPath();
      g.arc(c + Math.cos(a) * 112, c + Math.sin(a) * 112, 7, 0, Math.PI * 2);
      g.fill();
    }
  });
  columnTex = canvasTex(32, (g, s) => {
    // gradiente verticale a gradini: luminoso alla base, sparisce in alto
    for (let y = 0; y < s; y++) {
      const k = Math.floor((y / s) * 8) / 8;
      g.fillStyle = `rgba(255,255,255,${(k * k).toFixed(3)})`;
      g.fillRect(0, y, s, 1);
    }
  });
  columnTex.magFilter = THREE.LinearFilter;
  return { outerTex, innerTex, columnTex };
}

export class StairsPortal {
  root = new THREE.Group();
  private outer: THREE.Mesh;
  private inner: THREE.Mesh;
  private glowDisk: THREE.Mesh;
  private column: THREE.Mesh;
  private crystals: THREE.Mesh[] = [];
  private chains: THREE.Group;
  private color = new THREE.Color();
  private open = false;
  /** lampo quando il sigillo si spezza */
  private flare = 0;
  /** accelerazione durante la discesa (0-1) */
  power = 0;

  constructor(wallTop: string, sealed: boolean) {
    const { outerTex, innerTex, columnTex } = textures();
    const add = (m: THREE.Material) => {
      (m as THREE.MeshBasicMaterial).blending = THREE.AdditiveBlending;
      m.transparent = true;
      m.depthWrite = false;
      return m;
    };
    this.outer = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), add(new THREE.MeshBasicMaterial({ map: outerTex, color: OPEN, toneMapped: false })));
    this.outer.rotation.x = -Math.PI / 2;
    this.outer.position.y = 0.04;
    this.inner = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), add(new THREE.MeshBasicMaterial({ map: innerTex, color: OPEN, toneMapped: false, opacity: 0.8 })));
    this.inner.rotation.x = -Math.PI / 2;
    this.inner.position.y = 0.045;
    this.glowDisk = new THREE.Mesh(new THREE.CircleGeometry(1.6, 24), add(new THREE.MeshBasicMaterial({ color: OPEN, opacity: 0.12, toneMapped: false })));
    this.glowDisk.rotation.x = -Math.PI / 2;
    this.glowDisk.position.y = 0.03;
    this.column = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 3.4, 20, 1, true), add(new THREE.MeshBasicMaterial({ map: columnTex, color: OPEN, side: THREE.DoubleSide, toneMapped: false, opacity: 0.5 })));
    this.column.position.y = 1.7;
    this.root.add(this.glowDisk, this.outer, this.inner, this.column);

    // quattro obelischi sulle diagonali, con un cristallo che fluttua
    const stone = new THREE.MeshStandardMaterial({ color: wallTop, flatShading: true, roughness: 0.9 });
    for (let i = 0; i < 4; i++) {
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      const x = Math.cos(a) * 1.75;
      const z = Math.sin(a) * 1.75;
      // obelisco con lo zoccolo a gradini, il fusto che si stringe e gli artigli che reggono il cristallo
      const ob = new THREE.Group();
      const pz = (geo: THREE.BufferGeometry, y: number, m = stone) => {
        const o = new THREE.Mesh(geo, m);
        o.position.y = y;
        o.castShadow = o.receiveShadow = true;
        ob.add(o);
        return o;
      };
      pz(blocco(0.42, 0.1, 0.42, 0.025), 0.05);
      pz(blocco(0.32, 0.1, 0.32, 0.025), 0.14);
      pz(tornito([[0, 0], [0.19, 0], [0.13, 0.55], [0.17, 0.6], [0.17, 0.68], [0.1, 0.72], [0, 0.72]], 4), 0.18);
      for (let k = 0; k < 4; k++) {
        const c = pz(tornito([[0.035, 0], [0.028, 0.12], [0, 0.24]], 4), 0.88);
        c.position.x = Math.cos((k * Math.PI) / 2) * 0.11;
        c.position.z = Math.sin((k * Math.PI) / 2) * 0.11;
      }
      const sasso = pz(masso(i + 2, 0.16, 0.1, 0.13, 11), 0.05);
      sasso.position.x = 0.26;
      ob.position.set(x, 0, z);
      ob.rotation.y = -a;
      rifinisci(ob, new Set());
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), new THREE.MeshStandardMaterial({ color: OPEN, emissive: OPEN, emissiveIntensity: 1, flatShading: true }));
      crystal.scale.y = 1.6;
      crystal.position.set(x, 1.25, z);
      crystal.userData.y = 1.25;
      this.crystals.push(crystal);
      this.root.add(ob, crystal);
    }

    // catene del sigillo: due sbarre incrociate sopra il passaggio
    this.chains = new THREE.Group();
    const chainMat = new THREE.MeshBasicMaterial({ color: SEALED, toneMapped: false });
    for (const r of [Math.PI / 4, -Math.PI / 4]) {
      const bar = new THREE.Group();
      for (let k = -3; k <= 3; k++) {
        const link = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 4, 6), chainMat);
        link.position.x = k * 0.2;
        link.rotation.x = k % 2 ? Math.PI / 2 : 0;
        link.rotation.y = Math.PI / 2;
        bar.add(link);
      }
      bar.rotation.y = r;
      bar.position.y = 0.16;
      this.chains.add(bar);
    }
    const lock = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshStandardMaterial({ color: '#3a0a12', emissive: SEALED, emissiveIntensity: 0.9, flatShading: true }));
    lock.position.y = 0.22;
    this.chains.add(lock);
    this.root.add(this.chains);

    this.open = !sealed;
    this.color.copy(sealed ? SEALED : OPEN);
    this.chains.visible = sealed;
  }

  update(t: number, dt: number, open: boolean) {
    if (open && !this.open) this.flare = 1;
    this.open = open;
    this.chains.visible = !open && this.flare <= 0;
    this.flare = Math.max(0, this.flare - dt * 0.8);
    // il colore passa dal rosso al ciano quando il sigillo si spezza
    this.color.lerp(open ? OPEN : SEALED, Math.min(1, dt * 3));
    const p = this.power;
    const spin = open ? 0.35 + p * 9 : 0.08;
    this.outer.rotation.z += dt * spin;
    this.inner.rotation.z -= dt * spin * 1.6;
    const pulse = 0.75 + Math.sin(t * 2.6) * 0.25;
    const bright = (open ? pulse : 0.5 + Math.sin(t * 1.3) * 0.15) + this.flare * 1.5 + p * 1.2;
    for (const m of [this.outer, this.inner, this.glowDisk, this.column]) {
      const mat = m.material as THREE.MeshBasicMaterial;
      mat.color.copy(this.color).multiplyScalar(Math.min(2.5, bright));
    }
    (this.inner.material as THREE.MeshBasicMaterial).opacity = 0.55 + p * 0.45;
    (this.glowDisk.material as THREE.MeshBasicMaterial).opacity = 0.1 + p * 0.35 + this.flare * 0.3;
    this.column.visible = open;
    const colMat = this.column.material as THREE.MeshBasicMaterial;
    colMat.opacity = 0.32 + Math.sin(t * 3.4) * 0.08 + p * 0.6 + this.flare * 0.6;
    this.column.scale.set(1 - p * 0.35, 1 + p * 1.4 + this.flare, 1 - p * 0.35);
    this.column.position.y = 1.7 * this.column.scale.y;
    this.column.rotation.y += dt * (0.5 + p * 6);
    this.crystals.forEach((c, i) => {
      const y = c.userData.y as number;
      c.position.y = y + Math.sin(t * 2 + i * 1.7) * 0.08 + p * 0.6;
      c.rotation.y += dt * (1.5 + p * 10);
      const m = c.material as THREE.MeshStandardMaterial;
      m.color.copy(this.color);
      m.emissive.copy(this.color);
      m.emissiveIntensity = (open ? 0.8 + pulse * 0.4 : 0.4) + p * 1.5;
    });
    const lock = this.chains.children[2] as THREE.Mesh | undefined;
    if (lock) lock.rotation.y = t * 1.5;
  }

  /** punti dei cristalli: da lì partono i raggi verso il centro durante la discesa */
  crystalPoints(): THREE.Vector3[] {
    return this.crystals.map((c) => c.getWorldPosition(new THREE.Vector3()));
  }

  get isOpen() {
    return this.open;
  }
}
