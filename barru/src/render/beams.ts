// Fasci di luce sopra forzieri, altari delle armi e oggetti di missione: un nucleo bianco,
// un cono di raggi che salgono, due nastri a spirale, anelli che si allargano a terra
// e scintille che salgono. Tutto additivo, senza ombre, e svanisce verso l'alto.
import * as THREE from 'three';

let streakTex: THREE.CanvasTexture | null = null;
let fadeTex: THREE.CanvasTexture | null = null;

/** raggi verticali di luce, più o meno luminosi, che svaniscono verso l'alto */
function streaks() {
  if (streakTex) return streakTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const g = c.getContext('2d')!;
  for (let x = 0; x < 64; x += 2) {
    const a = 0.15 + Math.random() * 0.85;
    // ogni raggio ha tratti più forti e buchi, così salendo "scorre"
    for (let y = 0; y < 128; y += 4) {
      const k = a * (0.4 + Math.random() * 0.6);
      g.fillStyle = `rgba(255,255,255,${k.toFixed(3)})`;
      g.fillRect(x, y, 2, 4);
    }
  }
  streakTex = new THREE.CanvasTexture(c);
  streakTex.wrapS = streakTex.wrapT = THREE.RepeatWrapping;
  streakTex.magFilter = THREE.NearestFilter;
  streakTex.minFilter = THREE.NearestFilter;
  return streakTex;
}

/** sfumatura verticale: piena in basso, nulla in cima (alphaMap) */
function fade() {
  if (fadeTex) return fadeTex;
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 64;
  const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 64, 0, 0);
  gr.addColorStop(0, '#fff');
  gr.addColorStop(0.35, '#bbb');
  gr.addColorStop(1, '#000');
  g.fillStyle = gr;
  g.fillRect(0, 0, 4, 64);
  fadeTex = new THREE.CanvasTexture(c);
  return fadeTex;
}

const glowMat = (color: THREE.ColorRepresentation, opacity: number, map?: THREE.Texture, alpha?: THREE.Texture) => {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, map, alphaMap: alpha });
  m.userData.steady = true;
  m.userData.base = opacity;
  return m;
};

/** nastro a spirale attorno all'asse del fascio */
function helix(r: number, h: number, turns: number, phase: number) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 48; i++) {
    const k = i / 48;
    const a = phase + k * turns * Math.PI * 2;
    const rr = r * (1 - k * 0.55);
    pts.push(new THREE.Vector3(Math.cos(a) * rr, k * h, Math.sin(a) * rr));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.025, 4, false);
}

export interface BeamOpts {
  color: string;
  /** altezza del fascio */
  h: number;
  /** raggio alla base */
  r: number;
  /** 0 semplice (oggetti di missione), 1 forziere, 2 leggendaria */
  tier: 0 | 1 | 2;
}

export function buildBeam(o: BeamOpts): THREE.Group {
  const g = new THREE.Group();
  const col = new THREE.Color(o.color);
  const white = col.clone().lerp(new THREE.Color('#ffffff'), 0.7);
  const tex = streaks();
  const fd = fade();
  // nucleo bianco e sottile
  const core = new THREE.Mesh(new THREE.CylinderGeometry(o.r * 0.18, o.r * 0.28, o.h, 8, 1, true), glowMat(white, 0.75, undefined, fd));
  core.position.y = o.h / 2;
  // cono di raggi che salgono, appena più largo in basso
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(o.r * 0.7, o.r, o.h, 16, 1, true), glowMat(col, 0.55, tex, fd));
  shaft.position.y = o.h / 2;
  // alone largo e tenue
  const halo = new THREE.Mesh(new THREE.CylinderGeometry(o.r * 1.5, o.r * 1.9, o.h * 0.55, 16, 1, true), glowMat(col, 0.14, undefined, fd));
  halo.position.y = o.h * 0.275;
  g.add(core, shaft, halo);
  // nastri a spirale
  const spin = new THREE.Group();
  if (o.tier > 0) {
    const n = o.tier === 2 ? 3 : 2;
    for (let i = 0; i < n; i++) spin.add(new THREE.Mesh(helix(o.r * 1.15, o.h * 0.75, 1.6, (i / n) * Math.PI * 2), glowMat(i ? col : white, 0.7, undefined, fd)));
  }
  g.add(spin);
  // a terra: un disco luminoso e anelli che si allargano
  const disc = new THREE.Mesh(new THREE.CircleGeometry(o.r * 1.4, 24), glowMat(col, 0.35));
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.03;
  g.add(disc);
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < (o.tier ? 3 : 2); i++) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 32), glowMat(i % 2 ? white : col, 0.8));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    rings.push(ring);
    g.add(ring);
  }
  // corona di rune sulla leggendaria
  let crown: THREE.Mesh | null = null;
  if (o.tier === 2) {
    crown = new THREE.Mesh(new THREE.RingGeometry(o.r * 1.6, o.r * 1.75, 6), glowMat(white, 0.6));
    crown.rotation.x = -Math.PI / 2;
    crown.position.y = 0.05;
    g.add(crown);
  }
  // in cima una stella che pulsa
  const star = new THREE.Group();
  const sm = glowMat(white, 0.9);
  const s1 = new THREE.Mesh(new THREE.PlaneGeometry(o.r * 1.6, o.r * 0.18), sm);
  const s2 = new THREE.Mesh(new THREE.PlaneGeometry(o.r * 0.18, o.r * 1.6), sm);
  star.add(s1, s2);
  star.position.y = o.tier === 0 ? o.h * 0.55 : o.h * 0.45;
  if (o.tier > 0) g.add(star);
  g.userData.beam = { core, shaft, halo, spin, disc, rings, crown, star, r: o.r, h: o.h, seed: Math.random() * 10 };
  g.renderOrder = 3;
  return g;
}

interface BeamParts {
  core: THREE.Mesh;
  shaft: THREE.Mesh;
  halo: THREE.Mesh;
  spin: THREE.Group;
  disc: THREE.Mesh;
  rings: THREE.Mesh[];
  crown: THREE.Mesh | null;
  star: THREE.Group;
  r: number;
  h: number;
  seed: number;
}

const tq = new THREE.Quaternion();
const op = (m: THREE.Mesh, k: number) => {
  const mat = m.material as THREE.MeshBasicMaterial;
  mat.opacity = (mat.userData.base as number) * k;
};

/** Ogni fotogramma: raggi che salgono, spirale che gira, anelli che si allargano, respiro. */
export function animateBeam(g: THREE.Object3D, time: number, camera?: THREE.Camera) {
  const b = g.userData.beam as BeamParts | undefined;
  if (!b) return;
  const t = time + b.seed;
  const breathe = 0.82 + Math.sin(t * 2.2) * 0.18;
  if (streakTex) streakTex.offset.y = -time * 0.35;
  op(b.core, breathe);
  op(b.shaft, 0.75 + Math.sin(t * 3.1) * 0.25);
  op(b.halo, breathe);
  b.shaft.rotation.y = time * 0.25;
  b.spin.rotation.y = -time * 1.6;
  b.spin.position.y = Math.sin(t * 1.3) * 0.08;
  op(b.disc, 0.7 + Math.sin(t * 4) * 0.3);
  b.rings.forEach((ring, i) => {
    const k = (t * 0.6 + i / b.rings.length) % 1;
    const e = 1 - (1 - k) * (1 - k);
    ring.scale.setScalar(b.r * (0.4 + e * 1.8));
    op(ring, 1 - k);
  });
  if (b.crown) b.crown.rotation.z = time * 0.8;
  b.star.scale.setScalar(0.7 + Math.max(0, Math.sin(t * 2.6)) * 0.6);
  if (camera && b.star.parent) {
    // la stella guarda sempre la camera, anche se il forziere è girato
    b.star.parent.getWorldQuaternion(tq);
    b.star.quaternion.copy(tq.invert().multiply(camera.quaternion));
  }
  b.star.rotateZ(time * 0.7);
}
