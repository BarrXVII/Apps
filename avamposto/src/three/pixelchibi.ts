import * as THREE from 'three';
import { mulberry32 } from '../core/util';

/**
 * Personaggio 3D nello stile "sprite chibi": testa enorme (quasi metà dell'altezza),
 * corpo piccolo, gambe corte; luce a 3 toni netti (luce calda, tono medio, ombra fredda)
 * e texture a pixel grandi quanto i pixel dello schermo. Il contorno nero lo aggiunge
 * il passaggio finale di StileView. Avanti = +Z, piedi a y = 0, altezza ~1.
 */

/** materiale a 3 toni: i colori dell'ombra virano verso il blu-viola come nella pixel art */
export function tri(color: string | THREE.Texture): THREE.ShaderMaterial {
  const isTex = typeof color !== 'string';
  return new THREE.ShaderMaterial({
    uniforms: {
      col: { value: new THREE.Color(isTex ? '#ffffff' : color) },
      map: { value: isTex ? color : null },
      L: { value: new THREE.Vector3(-0.55, 0.75, 0.45).normalize() },
      flash: { value: 0 },
      fade: { value: 1 },
    },
    defines: isTex ? { USE_MAP: '' } : {},
    transparent: false,
    vertexShader: `
      varying vec3 vN; varying vec2 vUv;
      void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform vec3 col; uniform vec3 L; uniform float flash; uniform float fade;
      #ifdef USE_MAP
      uniform sampler2D map;
      #endif
      varying vec3 vN; varying vec2 vUv;
      void main(){
        vec3 c = col;
        #ifdef USE_MAP
        c *= texture2D(map, vUv).rgb;
        #endif
        float d = dot(normalize(vN), L);
        vec3 o;
        if (d > 0.5) o = c * vec3(1.12, 1.1, 1.02) + vec3(0.03, 0.03, 0.0);  // luce calda
        else if (d > -0.05) o = c;                                          // tono medio
        else o = c * vec3(0.56, 0.58, 0.74);                                // ombra fredda
        o = mix(o, vec3(1.0), flash);
        if (fade < 0.99 && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) > fade) discard;
        gl_FragColor = vec4(o, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

class PixCanvas {
  c = document.createElement('canvas'); x: CanvasRenderingContext2D;
  constructor(w: number, h: number) { this.c.width = w; this.c.height = h; this.x = this.c.getContext('2d')!; }
  f(col: string, x: number, y: number, w = 1, h = 1) { this.x.fillStyle = col; this.x.fillRect(x, y, w, h); return this; }
  tex() {
    const t = new THREE.CanvasTexture(this.c);
    t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
}

const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeIn = (t: number) => t * t * t;
const easeOutBack = (t: number) => { const c = 1.9; const u = t - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
const damp = (k: number, dt: number) => 1 - Math.exp(-k * dt);

class Spring {
  x = 0; v = 0; target = 0; acc = 0;
  constructor(public k = 120, public c = 10) {}
  step(dt: number) {
    this.acc += Math.min(dt, 0.1);
    while (this.acc >= 1 / 120) { this.v += (-this.k * (this.x - this.target) - this.c * this.v) / 120; this.x += this.v / 120; this.acc -= 1 / 120; }
    return this.x;
  }
}

export class PixelZombie {
  readonly root = new THREE.Group();
  readonly body = new THREE.Group();
  readonly head = new THREE.Group();
  readonly armL = new THREE.Group(); readonly armR = new THREE.Group();
  readonly legL = new THREE.Group(); readonly legR = new THREE.Group();
  private mats: THREE.ShaderMaterial[] = [];
  speed = 0;          // velocità attuale (unità al secondo), decide la camminata
  private walkW = 0; private phase = 0; private t = 0;
  private attackT = -1;
  private headLag = new Spring(110, 5); private armLag = new Spring(70, 5);
  private lastYaw = 0;

  constructor(seed = 7) {
    const r = mulberry32(seed);
    const M = (c: string | THREE.Texture) => { const m = tri(c); this.mats.push(m); return m; };
    const ball = (rad: number, m: THREE.Material, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, seg = 16) => {
      const o = new THREE.Mesh(new THREE.SphereGeometry(rad, seg, Math.round(seg * 0.75)), m);
      o.position.set(x, y, z); o.scale.set(sx, sy, sz); return o;
    };
    const capsule = (rad: number, len: number, m: THREE.Material, y: number) => {
      const o = new THREE.Mesh(new THREE.CapsuleGeometry(rad, len, 4, 10), m); o.position.y = y; return o;
    };

    const skin = '#93b562', skinD = '#6f8f47', hair = '#2c2a26';
    const shirt = '#4e6680', shirtD = '#3a4c62', pants = '#5a4632', shoe = '#2a2420';
    const blood = '#9e2222', bloodD = '#5e1418', eye = '#f2cf3a', mouth = '#3a0f14', mouthR = '#a3201a', tooth = '#ece2bf';

    // ---- testa: texture che gira intorno, viso al centro (u = 0.5) ----
    const K = '#120e16';
    const ht = new PixCanvas(64, 32).f(skin, 0, 0, 64, 32);
    for (let i = 0; i < 70; i++) ht.f(r() < 0.5 ? skinD : '#a3c470', Math.floor(r() * 64), Math.floor(r() * 32));
    // capelli radi in cima e sulla nuca (la nuca è ai bordi della texture)
    ht.f(hair, 0, 0, 64, 2);
    for (let i = 0; i < 40; i++) { const x = (Math.floor(r() * 30) + 49) % 64, y = Math.floor(r() * 11); ht.f(hair, x, y, 2, 1); }
    for (let i = 0; i < 10; i++) ht.f(hair, 20 + Math.floor(r() * 24), 2 + Math.floor(r() * 2));
    ht.x.translate(0, -2); // viso un po' più in alto, così la bocca non finisce dietro al busto
    // occhi gialli squadrati con bordo nero e pupilla, uno più piccolo dell'altro
    ht.f(K, 23, 13, 7, 7).f(eye, 24, 14, 5, 5).f(K, 25, 15, 2, 2).f('#fff6c8', 24, 14);
    ht.f(K, 34, 14, 6, 6).f(eye, 35, 15, 4, 4).f(K, 36, 16, 2, 2);
    ht.f(skinD, 23, 12, 7, 1).f(skinD, 34, 13, 6, 1);              // arcate incavate
    ht.f(skinD, 32, 19).f(skinD, 31, 20);                          // naso
    // bocca aperta rossa e scura con denti
    ht.f(K, 27, 21, 10, 6).f(mouthR, 28, 22, 8, 4).f(mouth, 29, 23, 6, 3);
    ht.f(tooth, 28, 22).f(tooth, 30, 22).f(tooth, 34, 22).f(tooth, 35, 22).f(tooth, 31, 25).f(tooth, 33, 25);
    ht.f(blood, 35, 27, 1, 3).f(bloodD, 29, 27);                   // sangue che cola
    ht.x.setTransform(1, 0, 0, 1, 0, 0);
    ht.f(blood, 15, 7, 4, 3).f(bloodD, 16, 8, 2, 1);               // ferita sulla tempia
    const headG = new THREE.SphereGeometry(0.25, 26, 18, -Math.PI / 2);
    const pa = headG.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pa.count; i++) { // cranio tondo, mascella un po' più stretta, viso appena piatto
      const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i);
      const j = Math.max(0, -y / 0.25);
      pa.setXYZ(i, x * (1 - 0.12 * j * j), y * 0.92, z > 0.17 ? 0.17 + (z - 0.17) * 0.6 : z);
    }
    headG.computeVertexNormals();
    this.head.add(new THREE.Mesh(headG, M(ht.tex())));
    this.head.add(ball(0.05, M(skin), 0.24, 0.0, -0.02, 0.45, 1, 0.8, 10));   // orecchio
    this.head.add(ball(0.05, M(skin), -0.24, 0.0, -0.02, 0.45, 1, 0.8, 10));
    for (let i = 0; i < 4; i++) this.head.add(ball(0.045, M(hair), (r() - 0.5) * 0.28, 0.19 + r() * 0.03, -0.06 - r() * 0.12, 1.3, 0.6, 1, 8)); // ciuffi
    this.head.position.set(0, 0.57, 0.05);
    this.body.add(this.head);

    // ---- busto piccolo con camicia strappata ----
    const st = new PixCanvas(24, 12).f(shirt, 0, 0, 24, 12);
    for (let i = 0; i < 14; i++) st.f(shirtD, Math.floor(r() * 24), Math.floor(r() * 12));
    st.f(shirtD, 0, 10, 24, 2);
    for (let x = 0; x < 24; x += 3) st.f(skin, x + 1, 11);          // orlo strappato
    st.f(skin, 15, 4, 2, 2).f('#120e16', 15, 6, 2, 1);             // strappo con la pelle
    st.f(blood, 10, 3, 2, 3).f(bloodD, 11, 6).f(blood, 4, 7, 2, 1);
    const torso = ball(0.19, M(st.tex()), 0, 0.2, 0, 1, 1.0, 0.8);
    this.body.add(torso);
    this.body.add(ball(0.15, M(pants), 0, 0.06, 0, 1.02, 0.55, 0.85)); // fianchi
    this.body.position.y = 0.16;
    this.root.add(this.body);

    // ---- gambe corte con scarpe ----
    for (const [leg, sx] of [[this.legL, 1], [this.legR, -1]] as const) {
      leg.position.set(0.085 * sx, 0.18, 0);
      leg.add(capsule(0.058, 0.05, M(pants), -0.07));
      if (sx < 0) leg.add(ball(0.045, M(skin), 0, -0.1, 0.0, 1, 0.8, 1, 10)); // gamba scoperta dallo strappo
      leg.add(ball(0.055, M(shoe), 0, -0.145, 0.025, 1, 0.6, 1.45, 12));
      this.root.add(leg);
    }

    // ---- braccia corte tese in avanti ----
    for (const [arm, sx] of [[this.armL, 1], [this.armR, -1]] as const) {
      arm.position.set(0.19 * sx, 0.3, 0);
      arm.add(ball(0.06, M(shirt), 0, -0.01, 0, 1, 1, 1, 12));       // spalla
      arm.add(capsule(0.042, 0.1, M(sx > 0 ? skin : shirt), -0.09));
      arm.add(ball(0.05, M(skin), 0, -0.19, 0.0, 1, 1.1, 0.9, 12));  // mano
      if (sx > 0) arm.add(ball(0.025, M(blood), 0.02, -0.12, 0.035, 1, 1, 0.6, 8));
      this.body.add(arm);
    }
  }

  attack() { if (this.attackT < 0) this.attackT = 0; }
  get attacking() { return this.attackT >= 0; }
  hitFlash(v: number) { for (const m of this.mats) m.uniforms.flash.value = v; }

  update(dt: number) {
    this.t += dt;
    const w = Math.min(1, this.speed / 0.6);
    this.walkW += (w - this.walkW) * damp(8, dt);
    this.phase += this.speed * dt / 0.42 * Math.PI;   // passo lungo 0.42: i piedi non scivolano
    const ww = this.walkW, s = Math.sin(this.phase), c = Math.cos(this.phase);
    const breath = Math.sin(this.t * 2.1);

    // gambe che si alternano; il busto dondola e barcolla (zombie: zoppia e sbilanciamento)
    this.legL.rotation.x = s * 0.7 * ww; this.legR.rotation.x = -s * 0.62 * ww;
    const bob = Math.abs(c) * 0.035 * ww;
    this.body.position.y = 0.16 + bob - 0.01 * (1 - ww) * (breath * 0.5 + 0.5);
    this.body.rotation.z = s * 0.1 * ww + Math.sin(this.t * 0.9) * 0.03;
    this.body.rotation.x = 0.12 + 0.06 * ww + 0.02 * breath;

    // le braccia tese seguono il corpo con ritardo
    const yaw = this.root.rotation.y; let dy = yaw - this.lastYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.lastYaw = yaw;
    this.armLag.target = -s * 0.25 * ww - dy * 6; const la = this.armLag.step(dt);
    this.headLag.target = s * 0.12 * ww + dy * 4; const hl = this.headLag.step(dt);
    this.armL.rotation.set(-1.35 + la + Math.sin(this.t * 1.3) * 0.06, 0, 0.1);
    this.armR.rotation.set(-1.25 - la * 0.8 + Math.sin(this.t * 1.1 + 1) * 0.06, 0, -0.12);
    // testa che ciondola
    this.head.rotation.set(0.08 + Math.sin(this.t * 1.7) * 0.05, hl * 0.5, hl + Math.sin(this.t * 0.8) * 0.08);
    this.head.position.y = 0.57 + 0.008 * breath;

    // attacco in tre fasi: carica (indietro, schiacciato), colpo (avanti, allungato), recupero
    let sq = 1 + 0.02 * breath * (1 - ww);
    if (this.attackT >= 0) {
      this.attackT += dt;
      const a = this.attackT / 0.7;
      if (a >= 1) this.attackT = -1;
      else if (a < 0.42) { const u = easeOutBack(a / 0.42); this.body.rotation.x -= 0.4 * u; this.armL.rotation.x -= 1.2 * u; this.armR.rotation.x -= 1.0 * u; sq = 1 - 0.1 * u; this.head.rotation.x -= 0.2 * u; }
      else if (a < 0.56) { const u = easeIn((a - 0.42) / 0.14); this.body.rotation.x += -0.4 + 0.95 * u; this.armL.rotation.x += -1.2 + 1.9 * u; this.armR.rotation.x += -1.0 + 1.8 * u; sq = 0.9 + 0.22 * u; this.body.position.z = 0.08 * u; this.hitFlash(0); }
      else { const u = easeOut((a - 0.56) / 0.44); this.body.rotation.x += 0.55 * (1 - u); this.armL.rotation.x += 0.7 * (1 - u); this.armR.rotation.x += 0.8 * (1 - u); sq = 1.12 - 0.12 * u; this.body.position.z = 0.08 * (1 - u); }
    } else this.body.position.z = 0;
    const inv = 1 / Math.sqrt(sq);                 // squash & stretch a volume costante
    this.body.scale.set(inv, sq, inv);
  }
}
