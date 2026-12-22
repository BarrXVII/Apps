// La stanza, le mani e gli effetti. Modelli e trame vengono da Cripta.
import * as THREE from 'three';
import { THEMES, type DungeonData } from '../../../cripta/src/game/dungeon';
import { muraCripta } from '../../../cripta/src/render/cripta';
import { creaFiamma } from '../../../cripta/src/render/fiamma';
import { Forme, blocco, condivisiMat, masso, ramo, tornito } from '../../../cripta/src/render/forme';
import { glowTex, puffTex } from '../../../cripta/src/render/fxtex';
import { Kit, buildWeapon } from '../../../cripta/src/render/models';

export const META = 8; // mezza stanza
export const ALTO = 4.6;
export const COLONNE: [number, number][] = [[-4, -4], [4, -4], [-4, 4], [4, 4]];
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const caso = (a: number, b: number) => a + Math.random() * (b - a);

// ───────── stanza ─────────
export function stanza(scene: THREE.Scene) {
  const tiles = new Uint8Array(9);
  tiles[4] = 1;
  const parti = muraCripta({ floor: 1, w: 3, h: 3, tiles } as unknown as DungeonData, THEMES[0]) as THREE.Mesh[];
  const trama = (i: number) => (parti[i].material as THREE.MeshStandardMaterial).map!;
  const suolo = trama(0), muro = trama(1);
  const piano = (w: number, h: number, map: THREE.Texture, col: string, luce: (x: number, y: number) => number) => {
    const g = new THREE.PlaneGeometry(w, h, 32, Math.ceil(h * 2)), p = g.attributes.position, uv = g.attributes.uv, c: number[] = [];
    const base = new THREE.Color(col);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), k = luce(x, y) * (0.92 + Math.random() * 0.16);
      uv.setXY(i, x / 3, y / 3);
      c.push(base.r * k, base.g * k, base.b * k);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.9 }));
  };
  const L = META * 2;
  const bordo = (x: number, y: number) => Math.min(1, 0.35 + (META - Math.max(Math.abs(x), Math.abs(y))) * 0.6);
  const vicinoColonna = (x: number, y: number) => Math.min(1, ...COLONNE.map(([a, b]) => 0.3 + Math.max(0, Math.hypot(x - a, y - b) - 0.6) * 0.9));
  const terra = piano(L, L, suolo, '#9a9184', (x, y) => bordo(x, y) * vicinoColonna(x, y) * 1.15);
  terra.rotation.x = -Math.PI / 2;
  const volta = piano(L, L, suolo, '#5d5a66', bordo);
  volta.rotation.x = Math.PI / 2;
  volta.position.y = ALTO;
  scene.add(terra, volta);
  for (let i = 0; i < 4; i++) {
    const m = piano(L, ALTO, muro, '#a39a98', (_, y) => 0.45 + Math.min(1, (y + ALTO / 2) / 1.2) * 0.55 - Math.max(0, y - 1) * 0.25);
    const a = (i * Math.PI) / 2;
    m.position.set(-Math.sin(a) * META, ALTO / 2, -Math.cos(a) * META);
    m.rotation.y = a;
    scene.add(m);
  }
  const F = new Forme();
  const PI = '#8d8790', SC = '#5f5b66', FE = '#3b3e48';
  const giro = (f: (lato: (s: number, d: number) => [number, number], ry: number) => void) => {
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2, sx = -Math.sin(a), sz = -Math.cos(a);
      f((s, d) => [sx * (META - d) + Math.cos(a) * s, sz * (META - d) - Math.sin(a) * s], a);
    }
  };
  giro((q, ry) => {
    for (const s of [-6, -2, 2, 6]) {
      // paraste a conci, mensola e peduccio
      for (let k = 0; k < 6; k++) {
        const [x, z] = q(s, 0.14);
        F.sasso(0.72 + (k % 2) * 0.14, 0.58, 0.36, x, 0.3 + k * 0.6, z, k % 2 ? PI : SC, { ry });
      }
      const [x, z] = q(s, 0.25);
      F.sasso(1.05, 0.26, 0.62, x, 3.75, z, PI, { ry });
      F.sasso(1.05, 0.3, 0.55, x, 0.15, z, SC, { ry });
    }
    const [x, z] = q(0, 0.08);
    F.pezzo(blocco(L, 0.22, 0.2), x, 0.11, z, SC, { ry, f: 'pietra' });
    F.pezzo(blocco(L, 0.3, 0.34), x, 4.02, z, SC, { ry, f: 'pietra' });
  });
  // travi della volta e colonne
  for (const s of [-6, -2, 2, 6]) {
    F.asse(L, 0.34, 0.36, 0, ALTO - 0.17, s, '#4a3424');
    F.asse(0.3, 0.26, L, s, ALTO - 0.4, 0, '#3e2b1e');
  }
  for (const [x, z] of COLONNE) {
    F.sasso(1.35, 0.3, 1.35, x, 0.15, z, SC);
    F.pezzo(tornito([[0.62, 0.3], [0.6, 0.45], [0.48, 0.6], [0.45, 2], [0.43, 3.3], [0.52, 3.45], [0.66, 3.75]], 12), x, 0, z, PI, { f: 'pietra' });
    F.sasso(1.4, 0.3, 1.4, x, 3.9, z, SC);
  }
  // il cancello da cui si è entrati
  for (let k = -5; k <= 5; k++) F.pezzo(ramo([[0, 0, 0], [0, 1.6, 0], [0, 3.2, 0]], [0.045, 0.04, 0.045], 6), k * 0.24, 0, META - 0.12, FE);
  for (const y of [0.6, 1.6, 2.6]) F.pezzo(blocco(2.7, 0.1, 0.08), 0, y, META - 0.14, FE);
  // macerie contro i muri
  for (let i = 0; i < 26; i++) {
    const lato = Math.floor(Math.random() * 4), a = (lato * Math.PI) / 2, s = caso(-7, 7), d = caso(0.3, 0.9), r = caso(0.08, 0.26);
    F.pezzo(masso(i + 3, r, r * 0.7, r), Math.sin(a) * (META - d) + Math.cos(a) * s, r * 0.4, Math.cos(a) * (META - d) - Math.sin(a) * s, i % 3 ? PI : SC, { f: 'pietra', ry: i });
  }
  // torce
  const fuochi: THREE.Vector3[] = [], fiamme: THREE.Mesh[] = [];
  giro((q, ry) => {
    for (const s of [-4, 4]) {
      const [x, z] = q(s, 0.3), [bx, bz] = q(s, 0.05);
      F.pezzo(blocco(0.22, 0.5, 0.08), bx, 2, bz, FE, { ry });
      F.pezzo(tornito([[0.02, -0.35], [0.05, -0.3], [0.07, 0], [0.13, 0.12], [0.1, 0.13]], 8), x, 2.1, z, FE);
      const f = creaFiamma('#ff9a3c', 1.5);
      f.position.set(x, 2.38, z);
      fiamme.push(f);
      scene.add(f);
      fuochi.push(f.position);
    }
  });
  for (const m of F.riquadri(condivisiMat().solido, 40)) {
    m.castShadow = false;
    scene.add(m);
  }
  // una luce per parete, un filo staccata dal muro
  const luci = [0, 3, 4, 7].map((i) => {
    const l = new THREE.PointLight('#ff9a4a', 34, 15, 1.7);
    l.position.copy(fuochi[i]).multiplyScalar(0.86).setY(2.7);
    scene.add(l);
    return l;
  });
  scene.add(new THREE.HemisphereLight('#7f8fc0', '#3a2a22', 1.1));
  return { luci, fiamme };
}

// ───────── mani e martello (scena a parte: non entrano mai nei muri) ─────────
export function mani() {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#a7b2dc', '#4a2f20', 1.5));
  const sole = new THREE.DirectionalLight('#ffc38a', 2.6);
  sole.position.set(-1, 2, 1.2);
  const lampo = new THREE.PointLight('#ff9a4a', 0, 5, 1.6);
  lampo.position.set(0, 0, -1);
  scene.add(sole, lampo);
  const k = new Kit(), FERRO = '#7d8494', CUOIO = '#5b3a25', ORO = '#c9a227', M = { metal: 0.55, rough: 0.42 };
  const avambraccio = () => {
    const g = new THREE.Group();
    // dal polso (0) al gomito (+z): bracciale di ferro, bordi d'oro, manica
    g.add(k.loft([{ p: [0, 0, 0.04], w: 0.058, d: 0.05 }, { p: [0, 0, 0.1], w: 0.066, d: 0.058, l: 1.15 }, { p: [0, 0, 0.36], w: 0.092, d: 0.084, l: 0.95 }], FERRO, M, { seg: 10 }));
    for (const [z, r] of [[0.07, 0.07], [0.35, 0.098]]) g.add(k.loft([{ p: [0, 0, z - 0.016], w: r }, { p: [0, 0, z], w: r * 1.07, l: 1.2 }, { p: [0, 0, z + 0.016], w: r }], ORO, M, { seg: 10 }));
    g.add(k.loft([{ p: [0, 0, 0.34], w: 0.088 }, { p: [0, 0, 0.6], w: 0.11, l: 0.85 }, { p: [0, 0, 1.2], w: 0.12, l: 0.6 }], '#6b2226', undefined, { seg: 9 }));
    return g;
  };
  /** pugno chiuso attorno a un manico lungo y */
  const pugno = (q: number) => {
    const g = new THREE.Group();
    g.add(k.loft([{ p: [0, -0.06, 0.035], w: 0.045, d: 0.036, n: 3 }, { p: [0, 0, 0.042], w: 0.056, d: 0.045, n: 3, l: 1.1 }, { p: [0, 0.062, 0.036], w: 0.047, d: 0.036, n: 3 }], FERRO, M, { seg: 9 }));
    for (let i = 0; i < 4; i++) {
      const y = 0.05 - i * 0.034;
      g.add(k.loft([{ p: [q * 0.052, y, 0.03], w: 0.018 }, { p: [q * 0.056, y, -0.018], w: 0.02, l: 1.2 }, { p: [q * 0.018, y, -0.05], w: 0.019, l: 1.1 }, { p: [-q * 0.026, y, -0.038], w: 0.016 }], CUOIO, undefined, { seg: 7 }));
    }
    g.add(k.loft([{ p: [-q * 0.045, 0.02, 0.03], w: 0.02 }, { p: [-q * 0.05, 0.05, -0.015], w: 0.021, l: 1.15 }, { p: [-q * 0.012, 0.066, -0.05], w: 0.016 }], CUOIO, undefined, { seg: 7 }));
    return g;
  };
  /** mano aperta: palmo verso l'alto, dita in avanti */
  const palmo = () => {
    const g = new THREE.Group();
    g.add(k.loft([{ p: [0, 0, 0.05], w: 0.045, d: 0.026, n: 3 }, { p: [0, -0.006, -0.01], w: 0.06, d: 0.028, n: 3, l: 1.1 }, { p: [0, 0, -0.06], w: 0.057, d: 0.02, n: 3 }], CUOIO, undefined, { seg: 9 }));
    for (let i = 0; i < 4; i++) {
      const x = -0.043 + i * 0.029, l = [0.8, 1, 0.95, 0.75][i];
      g.add(k.loft([{ p: [x, 0, -0.055], w: 0.014 }, { p: [x * 1.25, 0.004, -0.055 - 0.05 * l], w: 0.0145, l: 1.15 }, { p: [x * 1.35, 0.045, -0.055 - 0.085 * l], w: 0.01 }], CUOIO, undefined, { seg: 7 }));
    }
    g.add(k.loft([{ p: [0.045, 0, 0.02], w: 0.018 }, { p: [0.085, 0.016, -0.015], w: 0.017, l: 1.15 }, { p: [0.09, 0.05, -0.04], w: 0.011 }], CUOIO, undefined, { seg: 7 }));
    return g;
  };
  const arma = buildWeapon({ look: 'martello', trim: '#ffb35a', glow: '#ff6a1a' });
  arma.obj.rotation.x = Math.PI; // la testa del modello guarda in basso: qui sta in su
  const destra = new THREE.Group();
  destra.add(arma.obj, pugno(1));
  const bracD = avambraccio(), bracS = avambraccio(), sinistra = new THREE.Group(), aperta = palmo(), chiusa = pugno(-1);
  sinistra.add(aperta, chiusa);
  chiusa.visible = false;
  const fuoco = creaFiamma('#ff8a2a', 0.5);
  fuoco.position.y = 0.07;
  sinistra.add(fuoco);
  scene.add(destra, sinistra, bracD, bracS);
  scene.traverse((o) => ((o.castShadow = false), (o.frustumCulled = false)));
  const metalli = arma.mats.filter((m) => m.metalness > 0.2);
  return { scene, destra, sinistra, bracD, bracS, aperta, chiusa, fuoco, lampo, metalli };
}

// ───────── particelle ─────────
export interface Grano { x: number; y: number; z: number; vx?: number; vy?: number; vz?: number; r: number; r2?: number; col: string; vita: number; g?: number; freno?: number; a?: number; verso?: THREE.Vector3 }
type Vivo = Required<Omit<Grano, 'verso' | 'col'>> & { t: number; c: THREE.Color; verso?: THREE.Vector3 };
export class Polvere {
  private v: Vivo[] = [];
  private geo = new THREE.BufferGeometry();
  readonly pts: THREE.Points;
  readonly scala = { value: 400 };
  constructor(private n: number, luce: boolean) {
    for (const [k, s] of [['position', 3], ['tinta', 4], ['misura', 1]] as const) this.geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage));
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: luce ? glowTex() : puffTex() }, scala: this.scala },
      vertexShader: 'attribute vec4 tinta;attribute float misura;uniform float scala;varying vec4 c;void main(){c=tinta;vec4 m=modelViewMatrix*vec4(position,1.);c.a*=smoothstep(.15,.7,-m.z);gl_PointSize=min(360.,misura*scala/max(.1,-m.z));gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform sampler2D map;varying vec4 c;void main(){gl_FragColor=vec4(c.rgb,c.a*texture2D(map,gl_PointCoord).a);\n#include <colorspace_fragment>\n}',
      transparent: true, depthWrite: false, blending: luce ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    this.pts = new THREE.Points(this.geo, mat);
    this.pts.frustumCulled = false;
    this.pts.renderOrder = luce ? 6 : 5;
  }
  get vivi() { return this.v.length; }
  metti(g: Grano) {
    if (this.v.length >= this.n) this.v.shift();
    this.v.push({ vx: 0, vy: 0, vz: 0, r2: 0, g: 0, freno: 0, a: 1, ...g, t: 0, c: new THREE.Color(g.col) });
  }
  passo(dt: number) {
    const p = this.geo.attributes.position.array as Float32Array, c = this.geo.attributes.tinta.array as Float32Array, m = this.geo.attributes.misura.array as Float32Array;
    let j = 0;
    for (const q of this.v) {
      q.t += dt;
      if (q.t >= q.vita) continue;
      const f = Math.exp(-q.freno * dt), k = q.t / q.vita;
      if (q.verso) {
        // risucchiate verso un punto, sempre più in fretta
        const s = 1 - Math.exp(-dt * (2 + k * 14));
        q.x += (q.verso.x - q.x) * s;
        q.y += (q.verso.y - q.y) * s;
        q.z += (q.verso.z - q.z) * s;
      }
      q.vy -= q.g * dt;
      q.vx *= f; q.vy *= f; q.vz *= f;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      if (q.y < 0.03 && q.vy < 0) (q.y = 0.03), (q.vy *= -0.4), (q.vx *= 0.6), (q.vz *= 0.6);
      p.set([q.x, q.y, q.z], j * 3);
      c.set([q.c.r, q.c.g, q.c.b, q.a * Math.min(1, k * 8) * (1 - k * k)], j * 4);
      m[j] = q.r + (q.r2 - q.r) * k;
      this.v[j++] = q;
    }
    this.v.length = j;
    this.geo.setDrawRange(0, j);
    for (const a of Object.values(this.geo.attributes)) (a as THREE.BufferAttribute).needsUpdate = true;
  }
}

// ───────── nastri di luce (scie e fulmini) ─────────
const matNastro = (col: string) => {
  const m = new THREE.ShaderMaterial({
    uniforms: { col: { value: new THREE.Color(col) }, a: { value: 1 } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 col;uniform float a;varying vec2 u;void main(){float s=1.-abs(u.y*2.-1.);float k=s*s;gl_FragColor=vec4(mix(col,vec3(1.),smoothstep(.55,1.,s)),k*a*u.x);\n#include <colorspace_fragment>\n}',
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  });
  return m;
};
export class Nastro {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  constructor(col: string, private max: number) {
    const g = new THREE.BufferGeometry(), idx: number[] = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max * 6), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(max * 4), 2));
    for (let i = 0; i < max - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, matNastro(col));
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 7;
  }
  /** coppie di bordi già pronte (scia) */
  bordi(l: [THREE.Vector3, THREE.Vector3][]) {
    const p = this.mesh.geometry.attributes.position, u = this.mesh.geometry.attributes.uv, n = Math.min(this.max, l.length);
    for (let i = 0; i < n; i++) {
      p.setXYZ(i * 2, ...l[i][0].toArray());
      p.setXYZ(i * 2 + 1, ...l[i][1].toArray());
      u.setXY(i * 2, i / Math.max(1, n - 1), 0);
      u.setXY(i * 2 + 1, i / Math.max(1, n - 1), 1);
    }
    this.mesh.geometry.setDrawRange(0, Math.max(0, n - 1) * 6);
    p.needsUpdate = u.needsUpdate = true;
  }
  /** una linea spessa rivolta all'occhio */
  linea(pts: THREE.Vector3[], largo: number, occhio: THREE.Vector3) {
    const t = V(), o = V();
    this.bordi(pts.map((q, i) => {
      t.copy(pts[Math.min(pts.length - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]);
      o.copy(occhio).sub(q).cross(t).normalize().multiplyScalar(largo / 2);
      return [q.clone().add(o), q.clone().sub(o)];
    }));
    const u = this.mesh.geometry.attributes.uv;
    for (let i = 0; i < pts.length * 2; i++) u.setX(i, 1);
  }
}

// ───────── crepe di lava ─────────
let tramaCrepe: THREE.Texture | null = null;
/** punti in cui sgorga il fuoco, in unità del raggio */
export const SFOGHI: [number, number][] = [];
function crepe() {
  if (tramaCrepe) return tramaCrepe;
  const c = document.createElement('canvas'), N = 1024;
  c.width = c.height = N;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, N, N);
  g.lineCap = 'round';
  const tratto = (x: number, y: number, a: number, l: number, w: number, prof: number) => {
    const n = Math.ceil(l / 22);
    for (let i = 0; i < n; i++) {
      const k = 1 - i / n, b = a + caso(-0.55, 0.55), X = x + Math.cos(b) * 22, Y = y + Math.sin(b) * 22, s = Math.max(1.5, w * k);
      // rosso: orlo bruciato; verde: lava
      for (const [col, m] of [['rgba(255,0,0,.12)', 6], ['rgba(255,0,0,.5)', 2.6], ['rgb(255,255,0)', 1]] as const) {
        g.strokeStyle = col;
        g.lineWidth = s * m;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(X, Y);
        g.stroke();
      }
      x = X; y = Y;
      a += caso(-0.12, 0.12);
      if (prof === 0 && i % 6 === 4) SFOGHI.push([(x / N) * 2 - 1, (y / N) * 2 - 1]);
      if (prof < 2 && Math.random() < 0.2) tratto(x, y, a + (Math.random() < 0.5 ? 1 : -1) * caso(0.5, 1.1), l * k * 0.45, s * 0.6, prof + 1);
    }
  };
  g.globalCompositeOperation = 'lighten';
  for (let i = 0; i < 9; i++) tratto(N / 2, N / 2, (i / 9) * 6.283 + caso(-0.2, 0.2), N * caso(0.36, 0.46), caso(9, 15), 0);
  return (tramaCrepe = new THREE.CanvasTexture(c));
}
export function pianoCrepe(raggio: number) {
  const m = new THREE.ShaderMaterial({
    uniforms: { map: { value: crepe() }, r: { value: 0 }, caldo: { value: 1 }, a: { value: 1 }, t: { value: 0 } },
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D map;uniform float r,caldo,a,t;varying vec2 u;
      void main(){vec2 q=texture2D(map,u).rg;float d=length(u-.5)*2.;float v=1.-smoothstep(r-.08,r,d);
      float fronte=smoothstep(r-.25,r,d)*step(r,1.05);
      vec3 lava=mix(vec3(1.,.16,.01),vec3(1.,.78,.3),.5+.5*sin(t*4.-d*14.))*(caldo*1.5+fronte);
      vec3 c=mix(vec3(.02,.012,.01),lava,q.g*min(1.,caldo+.02))+vec3(1.,.2,.02)*q.r*(1.-q.g)*caldo*.55;
      gl_FragColor=vec4(c,max(q.g,q.r*.8)*v*a);
      #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  const o = new THREE.Mesh(new THREE.PlaneGeometry(raggio * 2, raggio * 2), m);
  o.rotation.x = -Math.PI / 2;
  o.renderOrder = 1;
  return o;
}
