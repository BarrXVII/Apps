import * as THREE from 'three';
import { REGION_IDS, type OverworldData, type RegionId } from '../game/overworld';
import type { Semina } from './semina';
import { isTemperate, type SeasonId } from '../game/calendar';

/**
 * Le stagioni sul mondo, a poco prezzo:
 * - il terreno: un ritocco nello shader del suo materiale (tinta dell'erba, fiori o foglie
 *   cadute a puntini, chiazze di neve), con una maschera delle regioni "temperate";
 * - alberi, cespugli e ciuffi d'erba: si ricolorano le istanze una volta sola al cambio di stagione;
 * - i tetti del villaggio: imbiancati d'inverno;
 * - poche particelle attorno alla camera: petali in primavera, lucciole nelle notti d'estate,
 *   foglie che cadono in autunno.
 */

interface Look {
  /** moltiplicatore dell'erba (spazio lineare) */
  tint: [number, number, number];
  /** puntini colorati sull'erba (fiori, foglie cadute): quantità e due colori */
  dots: number;
  dotA: string;
  dotB: string;
}

const LOOKS: Record<SeasonId, Look> = {
  primavera: { tint: [0.92, 1.12, 0.82], dots: 1, dotA: '#ff9ad0', dotB: '#fff27a' },
  estate: { tint: [1.12, 1.04, 0.62], dots: 0.3, dotA: '#ffe04a', dotB: '#ffffff' },
  autunno: { tint: [1.55, 0.92, 0.42], dots: 1.3, dotA: '#d8501a', dotB: '#f0a020' },
  inverno: { tint: [0.86, 0.92, 0.98], dots: 0, dotA: '#ffffff', dotB: '#ffffff' },
};

const SNOW = new THREE.Color('#eef3fa');
const AUTUMN = ['#d8541e', '#e8901e', '#c0301e', '#e8b82a', '#a8401a'].map((c) => new THREE.Color(c));
const BLOSSOM = new THREE.Color('#e2a8be');

interface Foliage {
  /** colori di tutte le istanze del tipo, da ritoccare */
  colori: Float32Array;
  base: Float32Array;
  kind: string;
  /** l'istanza sta in una regione temperata */
  mask: Uint8Array;
}

const PARTS = 140;

export class SeasonFx {
  group = new THREE.Group();
  private root: THREE.Object3D | null = null;
  private uni = {
    uSeasonTint: { value: new THREE.Vector3(1, 1, 1) },
    uSeasonDots: { value: 0 },
    uSeasonDotA: { value: new THREE.Color('#ffffff') },
    uSeasonDotB: { value: new THREE.Color('#ffffff') },
    uSeasonSnow: { value: 0 },
    uSeasonFoglia: { value: 0 },
    uSeasonMask: { value: null as THREE.Texture | null },
    uSeasonSize: { value: new THREE.Vector2(1, 1) },
  };
  private want = { tint: new THREE.Vector3(1, 1, 1), dots: 0, snow: 0, a: new THREE.Color(), b: new THREE.Color() };
  private foliage: Foliage[] = [];
  private natura: Semina | null = null;
  private roofs: { mat: THREE.MeshStandardMaterial; base: THREE.Color }[] = [];
  private season: SeasonId | null = null;
  private snow = -1;
  private painted = '';
  // particelle
  private pts: THREE.Points;
  private pos = new Float32Array(PARTS * 3);
  private col = new Float32Array(PARTS * 3);
  private vel = new Float32Array(PARTS * 3);
  private seed = new Float32Array(PARTS);
  private mat: THREE.PointsMaterial;
  private mode: 'none' | 'petali' | 'lucciole' | 'foglie' = 'none';

  constructor() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.mat = new THREE.PointsMaterial({ size: 0.12, vertexColors: true, transparent: true, depthWrite: false, map: dotTex(), toneMapped: false });
    this.pts = new THREE.Points(g, this.mat);
    this.pts.frustumCulled = false;
    this.group.add(this.pts);
    for (let i = 0; i < PARTS; i++) {
      this.seed[i] = Math.random() * 100;
      this.pos[i * 3 + 1] = -50;
    }
  }

  /** Stagione e neve (0-1) da mostrare. */
  set(season: SeasonId, snow: number) {
    const L = LOOKS[season];
    this.want.tint.set(...L.tint);
    this.want.dots = L.dots;
    this.want.snow = snow;
    this.want.a.set(L.dotA);
    this.want.b.set(L.dotB);
    this.uni.uSeasonFoglia.value = season === 'autunno' ? 1 : 0;
    if (season !== this.season || Math.abs(snow - this.snow) > 0.01) {
      this.season = season;
      this.snow = snow;
      this.repaint();
    }
  }

  /** Il mondo disegnato: si cercano terreno, chiome, ciuffi e tetti (una volta per mondo). */
  private attach(root: THREE.Object3D, d: OverworldData) {
    this.root = root;
    this.foliage = [];
    this.roofs = [];
    this.painted = '';
    // maschera delle regioni temperate (1 = la stagione si vede), sfumata ai bordi
    const mask = new Uint8Array(d.w * d.h);
    for (let i = 0; i < mask.length; i++) mask[i] = isTemperate((REGION_IDS[d.region[i]] ?? 'prati') as RegionId) ? 255 : 0;
    const tex = new THREE.DataTexture(mask, d.w, d.h, THREE.RedFormat, THREE.UnsignedByteType);
    tex.magFilter = tex.minFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    this.uni.uSeasonMask.value = tex;
    this.uni.uSeasonSize.value.set(d.w, d.h);
    const inMask = (x: number, z: number) => {
      const tx = Math.floor(x);
      const tz = Math.floor(z);
      return tx >= 0 && tz >= 0 && tx < d.w && tz < d.h && mask[tz * d.w + tx] > 0;
    };
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const m = mesh.material as THREE.MeshStandardMaterial;
      if (o.userData.season === 'terreno') this.patchGround(m);
      else if (o.userData.season === 'tetto' && m.color) this.roofs.push({ mat: m, base: m.color.clone() });
    });
    this.natura = (root.userData.natura as Semina | undefined) ?? null;
    for (const t of this.natura?.tipi ?? []) {
      if (!['chioma', 'cono', 'ciuffo', 'cespuglio', 'corolla', 'stelo'].includes(t.kind)) continue;
      const maskI = new Uint8Array(t.n);
      let any = false;
      for (let i = 0; i < t.n; i++) {
        maskI[i] = inMask(t.M[i * 16 + 12], t.M[i * 16 + 14]) ? 1 : 0;
        any ||= !!maskI[i];
      }
      if (any) this.foliage.push({ colori: t.C, base: t.C.slice(), kind: t.kind, mask: maskI });
    }
    this.repaint();
  }

  private patchGround(m: THREE.MeshStandardMaterial) {
    if (m.userData.seasonPatched) return;
    m.userData.seasonPatched = true;
    const prev = m.onBeforeCompile;
    const uni = this.uni;
    m.onBeforeCompile = (sh, r) => {
      prev.call(m, sh, r);
      Object.assign(sh.uniforms, uni);
      sh.vertexShader = 'varying vec2 vSeasonXZ;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vSeasonXZ = (modelMatrix * vec4(transformed, 1.0)).xz;');
      sh.fragmentShader =
        `varying vec2 vSeasonXZ;
uniform vec3 uSeasonTint;
uniform float uSeasonDots;
uniform vec3 uSeasonDotA;
uniform vec3 uSeasonDotB;
uniform float uSeasonSnow;
uniform float uSeasonFoglia;
uniform sampler2D uSeasonMask;
uniform vec2 uSeasonSize;
` +
        sh.fragmentShader.replace(
          '/*STAGIONI*/',
          `
  {
    vec3 c = diffuseColor.rgb;
    float region = texture2D(uSeasonMask, vSeasonXZ / uSeasonSize).r;
    float water = smoothstep(0.01, 0.05, c.b - max(c.r, c.g));
    float green = smoothstep(0.0, 0.035, c.g - max(c.r, c.b) * 0.95) * (1.0 - water) * region;
    c = mix(c, c * uSeasonTint, green);
    // fiorellini e foglie cadute, disegnati a pixel (32 per casella): a mazzi, mai a tappeto
    float lontano = max(length(dFdx(vSeasonXZ)), length(dFdy(vSeasonXZ))) * 32.0;
    if (uSeasonDots * region * suErba > 0.01 && lontano < 2.4) {
      vec2 cella = floor(vSeasonXZ * 2.0);
      vec4 h = fract(sin(vec4(dot(cella, vec2(12.9898, 78.233)), dot(cella, vec2(39.346, 11.135)), dot(cella, vec2(73.156, 52.235)), dot(cella, vec2(26.651, 91.417)))) * 43758.5453);
      float mazzo = texture2D(uRumore, vSeasonXZ / 13.0).g;
      if (h.x < uSeasonDots * (0.02 + 0.6 * smoothstep(0.45, 0.75, mazzo))) {
        vec2 p = floor(vSeasonXZ * 32.0 - (cella * 16.0 + 4.0 + floor(h.yz * 8.0)));
        vec3 col = mix(uSeasonDotA, uSeasonDotB, step(0.62, h.w));
        float vivo = 1.0 - smoothstep(1.2, 2.4, lontano);
        float forma, cuore = 0.0;
        if (uSeasonFoglia > 0.5) {
          // foglia: una losanga storta con la nervatura
          vec2 q = h.w > 0.5 ? p : p.yx;
          forma = step(abs(q.x + q.y), 2.0) * step(abs(q.x - q.y), 4.0);
          col *= q.x == q.y ? 0.72 : 0.8 + 0.25 * step(q.x, q.y);
        } else {
          // quattro petali attorno a un cuore giallo
          vec2 a = abs(p);
          // quattro petali tondi con l'intaccatura tra l'uno e l'altro; i piccoli sono una croce di tre pixel
          forma = h.w > 0.4 ? step(max(a.x, a.y), 2.0) * step(a.x + a.y, 3.0) * (1.0 - step(1.5, max(a.x, a.y)) * step(min(a.x, a.y), 0.5)) : step(a.x + a.y, 1.0);
          col *= 1.0 - 0.22 * step(a.x, 0.5) * step(0.5, a.y);
          cuore = step(abs(p.x) + abs(p.y), 0.5);
          col *= 0.84 + 0.16 * step(p.y, 0.0);
        }
        // l'ombra di sotto stacca il fiore dall'erba
        float ombra = step(abs(p.x - 1.0) + abs(p.y - 2.0), 2.0);
        c *= 1.0 - 0.38 * ombra * vivo;
        c = mix(c, mix(col * 0.8, vec3(0.75, 0.42, 0.04), cuore), clamp(forma, 0.0, 1.0) * vivo);
      }
    }
    // neve: chiazze che si allargano col freddo, più fitta sui prati che sulle strade
    if (uSeasonSnow > 0.0) {
      vec2 ps = floor(vSeasonXZ * 32.0) / 32.0;
      float n = texture2D(uRumore, ps / 13.0).r * 0.6 + texture2D(uRumore, ps / 3.4).g * 0.4;
      float snow = uSeasonSnow * region * (1.0 - water) * (1.0 - smoothstep(0.52, 0.56, n + 0.25 - uSeasonSnow * 0.6 - green * 0.1));
      c = mix(c, vec3(0.82, 0.86, 0.93) * (0.86 + 0.18 * texture2D(uRumore, ps / 2.0).b), snow);
    }
    diffuseColor.rgb = c;
  }`,
        );
    };
    const key = m.customProgramCacheKey.bind(m);
    m.customProgramCacheKey = () => key() + '|stagioni';
    m.needsUpdate = true;
  }

  /** Ricolora alberi, cespugli, ciuffi e tetti per la stagione (una volta al cambio). */
  private repaint() {
    if (!this.root || !this.season) return;
    const key = `${this.season}:${this.snow.toFixed(2)}`;
    if (key === this.painted) return;
    this.painted = key;
    const s = this.season;
    const snow = this.snow;
    const c = new THREE.Color();
    for (const f of this.foliage) {
      const arr = f.colori;
      for (let i = 0; i < f.mask.length; i++) {
        const o = i * 3;
        c.setRGB(f.base[o], f.base[o + 1], f.base[o + 2]);
        if (f.mask[i]) {
          const r = ((i * 2654435761) >>> 0) / 4294967296;
          const leafy = f.kind === 'chioma' || f.kind === 'cespuglio';
          if (s === 'primavera') {
            if (leafy) c.multiply(TMP.setRGB(0.92, 1.15, 0.85));
            if (f.kind === 'chioma' && r < 0.18) c.lerp(BLOSSOM, 0.7);
            if (f.kind === 'ciuffo') c.multiply(TMP.setRGB(0.92, 1.12, 0.82));
          } else if (s === 'estate') {
            if (leafy || f.kind === 'ciuffo') c.multiply(TMP.setRGB(1.1, 1.04, 0.7));
          } else if (s === 'autunno') {
            if (leafy) c.lerp(AUTUMN[Math.floor(r * AUTUMN.length)], 0.78);
            if (f.kind === 'ciuffo') c.multiply(TMP.setRGB(1.5, 0.95, 0.45));
          }
          if (snow > 0) c.lerp(SNOW, snow * (f.kind === 'ciuffo' || f.kind === 'corolla' || f.kind === 'stelo' ? 0.75 : f.kind === 'cono' ? 0.45 : 0.55));
        }
        arr[o] = c.r;
        arr[o + 1] = c.g;
        arr[o + 2] = c.b;
      }
    }
    this.natura?.ricolora();
    for (const r of this.roofs) r.mat.color.copy(r.base).lerp(SNOW, snow * 0.72);
  }

  /** Ogni fotogramma: aggancia il mondo nuovo, sfuma lo shader, muove le particelle. */
  frame(scene: THREE.Scene, root: THREE.Object3D | null, d: OverworldData | null, dt: number, hx: number, hz: number, t: number, night: number) {
    if (this.group.parent !== scene) scene.add(this.group);
    this.group.visible = !!root;
    if (!root || !d) return;
    if (root !== this.root) this.attach(root, d);
    const k = Math.min(1, dt * 0.8);
    const u = this.uni;
    u.uSeasonTint.value.lerp(this.want.tint, k);
    u.uSeasonDots.value += (this.want.dots - u.uSeasonDots.value) * k;
    u.uSeasonSnow.value += (this.want.snow - u.uSeasonSnow.value) * k;
    u.uSeasonDotA.value.lerp(this.want.a, k);
    u.uSeasonDotB.value.lerp(this.want.b, k);
    // particelle della stagione, solo dove la stagione si vede
    const tx = Math.floor(hx);
    const tz = Math.floor(hz);
    const temperate = tx >= 0 && tz >= 0 && tx < d.w && tz < d.h && isTemperate((REGION_IDS[d.region[tz * d.w + tx]] ?? 'prati') as RegionId);
    const mode = !temperate ? 'none' : this.season === 'primavera' && night < 0.5 ? 'petali' : this.season === 'estate' && night > 0.55 ? 'lucciole' : this.season === 'autunno' ? 'foglie' : 'none';
    this.particles(mode, dt, hx, hz, t);
  }

  private particles(mode: SeasonFx['mode'], dt: number, hx: number, hz: number, t: number) {
    if (mode !== this.mode) {
      this.mode = mode;
      this.mat.blending = mode === 'lucciole' ? THREE.AdditiveBlending : THREE.NormalBlending;
      this.mat.size = mode === 'lucciole' ? 0.16 : mode === 'foglie' ? 0.15 : 0.1;
      this.mat.needsUpdate = true;
      for (let i = 0; i < PARTS; i++) this.respawn(i, hx, hz, true);
    }
    this.pts.visible = mode !== 'none';
    if (mode === 'none') return;
    const n = mode === 'lucciole' ? 90 : mode === 'foglie' ? 110 : 70;
    const P = this.pos;
    for (let i = 0; i < PARTS; i++) {
      const o = i * 3;
      if (i >= n) {
        P[o + 1] = -50;
        continue;
      }
      const s = this.seed[i];
      if (mode === 'lucciole') {
        // le lucciole vagano piano a mezz'aria e si accendono a intermittenza
        P[o] += Math.sin(t * 0.7 + s) * dt * 0.35;
        P[o + 2] += Math.cos(t * 0.6 + s * 1.3) * dt * 0.35;
        P[o + 1] = 0.35 + (s % 1.4) + Math.sin(t * 1.1 + s) * 0.25;
        const blink = Math.max(0, Math.sin(t * (1.3 + (s % 1)) + s * 7));
        const b = blink * blink;
        this.col[o] = 0.75 * b;
        this.col[o + 1] = 1.0 * b;
        this.col[o + 2] = 0.3 * b;
      } else {
        // petali e foglie: cadono ondeggiando, girando su se stessi (il colore "lampeggia" col giro)
        const v = this.vel;
        P[o] += (v[o] + Math.sin(t * 1.7 + s) * 0.6) * dt;
        P[o + 1] += v[o + 1] * dt;
        P[o + 2] += (v[o + 2] + Math.cos(t * 1.3 + s) * 0.4) * dt;
        const flip = 0.65 + 0.35 * Math.abs(Math.sin(t * 3 + s));
        const base = mode === 'foglie' ? AUTUMN[Math.floor(s) % AUTUMN.length] : s % 2 < 1 ? BLOSSOM : TMP2.set('#ffffff');
        this.col[o] = base.r * flip;
        this.col[o + 1] = base.g * flip;
        this.col[o + 2] = base.b * flip;
        if (P[o + 1] < 0.02) this.respawn(i, hx, hz, false);
      }
      if (Math.abs(P[o] - hx) > 16 || Math.abs(P[o + 2] - hz) > 13) this.respawn(i, hx, hz, mode === 'lucciole');
    }
    (this.pts.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.pts.geometry.attributes.color as THREE.BufferAttribute).needsUpdate = true;
  }

  private respawn(i: number, hx: number, hz: number, anyHeight: boolean) {
    const o = i * 3;
    this.pos[o] = hx + (Math.random() - 0.5) * 28;
    this.pos[o + 2] = hz + (Math.random() - 0.5) * 22;
    this.pos[o + 1] = anyHeight ? Math.random() * 5 : 4 + Math.random() * 2.5;
    this.vel[o] = 0.3 + Math.random() * 0.4;
    this.vel[o + 1] = -(0.45 + Math.random() * 0.5);
    this.vel[o + 2] = (Math.random() - 0.5) * 0.3;
  }
}

const TMP = new THREE.Color();
const TMP2 = new THREE.Color();

function dotTex(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 16;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(8, 8, 0, 8, 8, 8);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.45, 'rgba(255,255,255,0.85)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 16, 16);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
