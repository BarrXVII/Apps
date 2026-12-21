// Il villaggio che cambia e i segni dei luoghi della storia, disegnati sopra il mondo.
// Un gruppo a sé nella scena: si ricostruisce solo quando cambia lo stadio del villaggio,
// e ogni fotogramma muove solo poche cose (rune che fluttuano, fiamme, stendardi).
import * as THREE from 'three';
import { blocco, masso, ramo, rifinisci, tornito } from './forme';
import { walkable } from '../game/dungeon';
import { G, type OverworldData } from '../game/overworld';
import type { VillageStage } from '../game/story';

const BANNER_COLORS = ['#ffd166', '#ff0054', '#ff4d4d', '#ff6b00', '#ffd23f', '#bfe8ff', '#7dffb0'];

function glowTex(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, '#ffffffff');
  gr.addColorStop(0.35, '#ffffff88');
  gr.addColorStop(1, '#ffffff00');
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  return t;
}

/** Runa disegnata a pixel: un cerchio spezzato con un segno dentro, come le incisioni delle pietre. */
function runeTex(): THREE.Texture {
  const N = 24;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ffffff';
  for (let a = 0; a < 40; a++) {
    if (a % 10 > 7) continue;
    const an = (a / 40) * Math.PI * 2;
    g.fillRect(Math.round(12 + Math.cos(an) * 9), Math.round(12 + Math.sin(an) * 9), 1, 1);
  }
  // segno: una corona rovesciata stilizzata
  g.fillRect(11, 6, 2, 12);
  g.fillRect(7, 10, 10, 1);
  g.fillRect(7, 10, 1, 4);
  g.fillRect(16, 10, 1, 4);
  g.fillRect(9, 16, 6, 1);
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  return t;
}

interface Mark {
  id: string;
  g: THREE.Group;
  rune: THREE.Sprite;
  glow: THREE.Sprite;
  motes: THREE.Sprite[];
  phase: number;
}

export class StoryLayer {
  readonly group = new THREE.Group();
  private village = new THREE.Group();
  private marks = new THREE.Group();
  private markList: Mark[] = [];
  private flames: THREE.Mesh[] = [];
  private cloths: THREE.Mesh[] = [];
  private seepers: THREE.Sprite[] = [];
  private stageKey = '';
  private spotKey = '';
  private glow = glowTex();
  private rune = runeTex();

  constructor() {
    this.group.add(this.village, this.marks);
    this.group.name = 'storia';
  }

  /** Posti liberi attorno alla fontana per tende e bancarelle: erba calpestabile, lontano dalle vie. */
  private freeSpots(d: OverworldData, cx: number, cy: number, rMin: number, rMax: number, n: number, seed: number): { x: number; y: number }[] {
    const out: { x: number; y: number }[] = [];
    const taken = (x: number, y: number) => out.some((o) => Math.abs(o.x - x) < 4 && Math.abs(o.y - y) < 4) || d.npcs.some((m) => Math.abs(m.x - x) < 3 && Math.abs(m.y - y) < 3);
    for (let k = 0; k < 400 && out.length < n; k++) {
      const an = seed + k * 2.39996;
      const r = rMin + ((k * 7) % (rMax - rMin + 1));
      const x = Math.round(cx + Math.cos(an) * r);
      const y = Math.round(cy + Math.sin(an) * r);
      let ok = true;
      for (let oy = -1; oy <= 1 && ok; oy++)
        for (let ox = -1; ox <= 1 && ok; ox++) {
          const i = (y + oy) * d.w + x + ox;
          if (!walkable(d, x + ox, y + oy) || (d.ground[i] !== G.ERBA && d.ground[i] !== G.PIAZZA) || d.obj[i]) ok = false;
        }
      if (ok && !taken(x, y)) out.push({ x, y });
    }
    return out;
  }

  /** Ricostruisce gli oggetti del villaggio per lo stadio della storia (solo se è cambiato). */
  setVillage(d: OverworldData, st: VillageStage) {
    const key = JSON.stringify(st);
    if (key === this.stageKey) return;
    this.stageKey = key;
    this.village.clear();
    this.flames = [];
    this.cloths = [];
    this.seepers = [];
    const f = d.props.find((p) => p.kind === 'fontana');
    if (!f) return;
    const fx = f.x + 0.5;
    const fz = f.y + 0.5;
    const mat = (c: string, e?: string, ei = 1) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, flatShading: true, emissive: e ?? '#000', emissiveIntensity: e ? ei : 0 });

    // crepe nel selciato attorno alla fontana: strisce scure spezzate, e da quelle più larghe sale un bagliore verde
    if (st.crack > 0) {
      const crackMat = new THREE.MeshBasicMaterial({ color: '#0c0a10' });
      const glowMat = new THREE.MeshBasicMaterial({ color: '#7dffcf', transparent: true, opacity: 0.55 });
      const n = st.crack * 4;
      for (let i = 0; i < n; i++) {
        const an = (i / n) * Math.PI * 2 + i * 0.37;
        let x = fx + Math.cos(an) * 1.3;
        let z = fz + Math.sin(an) * 1.3;
        let dir = an;
        for (let s = 0; s < 2 + st.crack; s++) {
          const len = 0.35 + ((i * 13 + s * 7) % 5) * 0.08;
          const seg = new THREE.Mesh(new THREE.PlaneGeometry(0.07 + st.crack * 0.02, len), st.crack >= 3 && s === 0 ? glowMat : crackMat);
          seg.rotation.x = -Math.PI / 2;
          seg.rotation.z = -dir + Math.PI / 2;
          seg.position.set(x + Math.cos(dir) * len * 0.5, 0.025, z + Math.sin(dir) * len * 0.5);
          this.village.add(seg);
          x += Math.cos(dir) * len;
          z += Math.sin(dir) * len;
          dir += ((i + s) % 2 ? 0.5 : -0.45);
        }
      }
      if (st.crack >= 2) {
        // fiammelle d'anima che salgono dalle crepe
        for (let i = 0; i < 6 + st.crack * 3; i++) {
          const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: '#7dffcf', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
          const an = (i / 9) * Math.PI * 2;
          sp.position.set(fx + Math.cos(an) * (1.2 + (i % 3) * 0.4), 0.2, fz + Math.sin(an) * (1.2 + (i % 3) * 0.4));
          sp.scale.setScalar(0.18);
          sp.userData.phase = i * 0.73;
          sp.userData.bx = sp.position.x;
          sp.userData.bz = sp.position.z;
          this.seepers.push(sp);
          this.village.add(sp);
        }
      }
    }
    // la scala che scende nella Cripta, davanti alla fontana
    if (st.stairs) {
      const pit = new THREE.Mesh(new THREE.CircleGeometry(1.0, 10), new THREE.MeshBasicMaterial({ color: '#030305' }));
      pit.rotation.x = -Math.PI / 2;
      pit.position.set(fx, 0.03, fz + 1.9);
      this.village.add(pit);
      for (let i = 0; i < 4; i++) {
        const step = new THREE.Mesh(blocco(1.1 - i * 0.12, 0.07, 0.24, 0.015), mat(i % 2 ? '#5e5966' : '#4a4650'));
        step.position.set(fx, 0.04 - i * 0.002, fz + 1.4 + i * 0.25);
        step.scale.y = 1 - i * 0.2;
        this.village.add(step);
      }
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: '#7dffcf', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.6 }));
      halo.position.set(fx, 0.5, fz + 1.9);
      halo.scale.setScalar(2.4);
      halo.userData.phase = 0;
      halo.userData.pulse = true;
      this.seepers.push(halo);
      this.village.add(halo);
    }
    // stendardi della vittoria: uno per Ombra caduta, in cerchio attorno alla piazza
    const nb = st.dark ? 4 : st.banners;
    for (let i = 0; i < nb; i++) {
      const an = (i / 7) * Math.PI * 2 - Math.PI / 2;
      const x = fx + Math.cos(an) * 4.6;
      const z = fz + Math.sin(an) * 4.6;
      if (!walkable(d, Math.floor(x), Math.floor(z))) continue;
      const pole = new THREE.Mesh(ramo([[0, -1.2, 0], [0, 0, 0], [0, 1.2, 0]], [0.07, 0.05, 0.04], 6), mat('#5a4028'));
      pole.position.set(x, 1.2, z);
      const top = new THREE.Mesh(tornito([[0, -0.08], [0.06, -0.05], [0.09, 0.02], [0.04, 0.09], [0, 0.22]], 6), mat('#d8ac3a'));
      top.position.set(x, 2.48, z);
      const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.9, 1, 4), new THREE.MeshStandardMaterial({ color: st.dark ? '#141016' : BANNER_COLORS[i], side: THREE.DoubleSide, roughness: 0.9, flatShading: true }));
      cloth.position.set(x + 0.3, 1.85, z);
      cloth.userData.phase = i;
      this.cloths.push(cloth);
      this.village.add(pole, top, cloth);
    }
    // ghirlande e lanterne della festa fra gli stendardi
    if (st.festa) {
      const cols = ['#ffd166', '#ff6b6b', '#7dff9a', '#7fd6ff'];
      for (let i = 0; i < 7; i++) {
        const a0 = (i / 7) * Math.PI * 2 - Math.PI / 2;
        const a1 = ((i + 1) / 7) * Math.PI * 2 - Math.PI / 2;
        for (let k = 1; k < 6; k++) {
          const t = k / 6;
          const an = a0 + (a1 - a0) * t;
          const b = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), mat(cols[(i + k) % 4], cols[(i + k) % 4], 1.2));
          b.position.set(fx + Math.cos(an) * 4.6, 2.3 - Math.sin(t * Math.PI) * 0.35, fz + Math.sin(an) * 4.6);
          this.village.add(b);
        }
      }
    }
    // tende dei profughi
    if (st.tents) {
      const spots = this.freeSpots(d, f.x, f.y, 9, 15, 4, 0.7);
      const canv = ['#c8b48a', '#a89070', '#b8a078', '#9a8a6a'];
      spots.forEach((p, i) => {
        // tenda da campo: due falde di tela che si gonfiano, pali incrociati, ingresso buio, tiranti e bagagli
        const T = new THREE.Group();
        const c = canv[i % 4];
        const pz = (geo: THREE.BufferGeometry, col: string, x = 0, y = 0, z = 0) => {
          const o = new THREE.Mesh(geo, mat(col));
          o.position.set(x, y, z);
          T.add(o);
          return o;
        };
        for (const sx of [-1, 1])
          for (let k = 0; k < 4; k++) {
            const t = pz(blocco(0.05, 0.92, 0.46, 0.012), k % 2 ? c : '#' + new THREE.Color(c).multiplyScalar(0.86).getHexString(), sx * 0.36, 0.55, -0.62 + k * 0.44);
            t.rotation.z = sx * 0.62;
            const o = pz(blocco(0.05, 0.38, 0.46, 0.012), c, sx * 0.72, 0.12, -0.62 + k * 0.44);
            o.rotation.z = sx * 0.95;
          }
        const buio = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 0.86)]);
        for (const z of [0.66, -0.78]) pz(new THREE.ExtrudeGeometry(buio, { depth: 0.08, bevelEnabled: false }), z > 0 ? '#1c1510' : c, 0, 0, z);
        const lembo = pz(blocco(0.36, 0.62, 0.035, 0.01), c, 0.27, 0.32, 0.86);
        lembo.rotation.set(0, 0.5, 0.42);
        for (const z of [0.86, -0.86]) for (const sx of [-1, 1]) pz(ramo([[sx * 0.62, 0, z], [0, 0.9, z], [-sx * 0.12, 1.12, z]], [0.04, 0.035, 0.03], 5), '#6a4a2c');
        pz(ramo([[0, 0.95, -0.98], [0, 0.93, 0], [0, 0.95, 0.98]], [0.035, 0.035, 0.035], 5), '#6a4a2c');
        pz(masso(i + 3, 0.24, 0.17, 0.2, 13), '#8a6a44', 0.95, 0.12, 0.6);
        pz(tornito([[0, -0.25], [0.11, -0.25], [0.13, 0], [0.11, 0.25], [0, 0.25]], 8), '#a04a3a', 0.9, 0.12, 0.1).rotation.x = Math.PI / 2;
        T.position.set(p.x + 0.5, 0, p.y + 0.5);
        T.rotation.y = (i % 2 ? -1 : 1) * 0.35;
        this.village.add(T);
      });
    }
    // bancarelle nuove: banco e tettoia a strisce
    if (st.stalls && !st.dark) {
      const spots = this.freeSpots(d, f.x, f.y, 6, 10, 2, 2.1);
      spots.forEach((p, i) => {
        const T = new THREE.Group();
        const col = i ? '#2f6a8a' : '#a83a2a';
        const pz = (geo: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0, rx = 0) => {
          const o = new THREE.Mesh(geo, mat(c));
          o.position.set(x, y, z);
          o.rotation.x = rx;
          T.add(o);
          return o;
        };
        // banco di assi col drappo, pali, tettoia a strisce con l'orlo a festoni
        for (let k = 0; k < 4; k++) pz(blocco(1.36, 0.07, 0.17, 0.018), k % 2 ? '#8a5c36' : '#744a2a', 0, 0.76, -0.27 + k * 0.18);
        for (let k = 0; k < 5; k++) pz(blocco(0.25, 0.68, 0.06, 0.018), k % 2 ? '#7a5030' : '#68432a', -0.52 + k * 0.26, 0.37, 0.24);
        for (const sx of [-0.62, 0.62]) for (const sz of [-0.32, 0.32]) pz(ramo([[sx, 0, sz], [sx, 1.7 - (sz > 0 ? 0.2 : 0), sz]], [0.05, 0.04], 6), '#5a3a20');
        for (let k = 0; k < 6; k++) {
          const x = -0.625 + k * 0.25, c = k % 2 ? '#efe4c8' : col;
          pz(blocco(0.255, 0.045, 0.98, 0.012), c, x, 1.62, 0.03, 0.25);
          pz(tornito([[0, -0.02], [0.115, -0.02], [0.115, 0.02], [0, 0.02]], 8), c, x, 1.48, 0.52, Math.PI / 2);
        }
        // ceste di frutta
        for (let k = 0; k < 4; k++) {
          const x = -0.45 + k * 0.3;
          pz(tornito([[0, 0], [0.1, 0], [0.14, 0.09], [0.11, 0.09], [0, 0.05]], 8), '#b98a4c', x, 0.8, 0);
          for (let q = 0; q < 4; q++) pz(new THREE.IcosahedronGeometry(0.055, 0), ['#c83a2a', '#e8c050', '#7a9a3a', '#c87a2a'][k], x + Math.cos(q * 1.57) * 0.05, 0.9 + (q % 2) * 0.02, Math.sin(q * 1.57) * 0.05);
        }
        T.position.set(p.x + 0.5, 0, p.y + 0.5);
        this.village.add(T);
      });
    }
    // il braciere col nucleo del Cuore di Lava
    if (st.brazier) {
      const bx = fx + 3;
      const bz = fz - 2.5;
      const bowl = new THREE.Mesh(tornito([[0, -0.2], [0.2, -0.18], [0.42, -0.02], [0.5, 0.14], [0.55, 0.16], [0.53, 0.23], [0.44, 0.21], [0.38, 0.1], [0, 0.1]], 10), mat('#4a4248'));
      bowl.position.set(bx, 0.8, bz);
      const stand = new THREE.Mesh(tornito([[0, -0.32], [0.34, -0.32], [0.3, -0.24], [0.1, -0.14], [0.08, 0.05], [0.14, 0.12], [0.08, 0.18], [0.12, 0.32], [0, 0.32]], 8), mat('#3a3438'));
      stand.position.set(bx, 0.32, bz);
      this.village.add(bowl, stand);
      for (let k = 0; k < 3; k++) {
        const fl = new THREE.Mesh(new THREE.ConeGeometry(0.28 - k * 0.07, 0.7 - k * 0.15, 5), new THREE.MeshBasicMaterial({ color: ['#ff6a1a', '#ffb347', '#fff2a8'][k], transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending }));
        fl.position.set(bx, 1.25 - k * 0.05, bz);
        fl.userData.phase = k;
        this.flames.push(fl);
        this.village.add(fl);
      }
      const light = new THREE.PointLight('#ff8a3c', 6, 6, 1.5);
      light.position.set(bx, 1.6, bz);
      this.village.add(light);
    }
    // finale della corona: macerie e lapidi annerite in piazza
    if (st.dark) {
      for (let i = 0; i < 9; i++) {
        const an = i * 0.7 + 0.3;
        const r = 3 + (i % 3) * 1.4;
        const x = fx + Math.cos(an) * r;
        const z = fz + Math.sin(an) * r;
        if (!walkable(d, Math.floor(x), Math.floor(z))) continue;
        const rock = new THREE.Mesh(masso(i, 0.3 + (i % 3) * 0.1, 0.2 + (i % 2) * 0.1, 0.27, 14), mat('#4a4246'));
        rock.position.set(x, 0.12, z);
        rock.rotation.y = i * 2;
        this.village.add(rock);
      }
    }
    // smussi, luci e ombre dipinte; le parti ferme in una mesh
    rifinisci(this.village, new Set<THREE.Object3D>([...this.flames, ...this.cloths, ...this.seepers]));
    this.village.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).castShadow = false;
    });
  }

  /** Segni dei luoghi della storia da toccare: una runa che fluttua e un bagliore. */
  setSpots(list: { id: string; x: number; z: number; color: string }[]) {
    const key = list.map((s) => s.id).join('|');
    if (key === this.spotKey) return;
    this.spotKey = key;
    this.marks.clear();
    this.markList = list.map((s, i) => {
      const g = new THREE.Group();
      g.position.set(s.x, 0, s.z);
      const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: s.color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.7 }));
      glow.scale.set(1.6, 1.6, 1);
      glow.position.y = 0.9;
      const rune = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.rune, color: s.color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      rune.scale.set(0.7, 0.7, 1);
      rune.position.y = 1.1;
      const motes: THREE.Sprite[] = [];
      for (let k = 0; k < 6; k++) {
        const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glow, color: s.color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        m.scale.setScalar(0.12);
        motes.push(m);
        g.add(m);
      }
      g.add(glow, rune);
      this.marks.add(g);
      return { id: s.id, g, rune, glow, motes, phase: i * 1.3 };
    });
  }

  update(t: number) {
    for (const m of this.markList) {
      const p = t * 1.6 + m.phase;
      m.rune.position.y = 1.1 + Math.sin(p) * 0.12;
      m.rune.material.rotation = Math.sin(p * 0.5) * 0.3;
      m.glow.material.opacity = 0.45 + Math.sin(p * 1.7) * 0.2;
      m.motes.forEach((s, k) => {
        const life = (t * 0.5 + k / m.motes.length + m.phase) % 1;
        const an = k * 1.05 + t * 0.6;
        s.position.set(Math.cos(an) * 0.45 * (1 - life * 0.5), 0.2 + life * 1.8, Math.sin(an) * 0.45 * (1 - life * 0.5));
        s.material.opacity = Math.sin(life * Math.PI) * 0.9;
      });
    }
    for (const f of this.flames) {
      const k = 1 + Math.sin(t * 13 + f.userData.phase * 2) * 0.15 + Math.sin(t * 7.3 + f.userData.phase) * 0.1;
      f.scale.set(k, k * 1.15, k);
    }
    for (const c of this.cloths) {
      c.rotation.y = Math.sin(t * 1.5 + c.userData.phase) * 0.25;
    }
    for (const s of this.seepers) {
      if (s.userData.pulse) {
        s.material.opacity = 0.45 + Math.sin(t * 2) * 0.2;
        continue;
      }
      const life = (t * 0.35 + s.userData.phase) % 1;
      s.position.set(s.userData.bx + Math.sin(t + s.userData.phase) * 0.1, 0.1 + life * 1.6, s.userData.bz);
      s.material.opacity = Math.sin(life * Math.PI) * 0.8;
    }
  }
}
