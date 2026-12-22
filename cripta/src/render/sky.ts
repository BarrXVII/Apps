import * as THREE from 'three';

/**
 * Cielo del mondo aperto: ciclo del giorno (luce, colore della nebbia, lanterna dell'eroe) e meteo
 * fatto di particelle che seguono la camera. Niente forme piene: la pioggia sono righe sottili che
 * cadono di sbieco, neve, sabbia, spore e cenere sono fiocchi morbidi (uno sprite tondo sfumato).
 */
export type WeatherKind = 'sereno' | 'pioggia' | 'temporale' | 'neve' | 'tormenta' | 'sabbia' | 'spore' | 'cenere' | 'nebbia';

export const WEATHER_LABEL: Record<WeatherKind, string> = {
  sereno: 'sereno',
  pioggia: 'pioggia',
  temporale: 'temporale',
  neve: 'neve',
  tormenta: 'tormenta',
  sabbia: 'tempesta di sabbia',
  spore: 'pioggia di spore',
  cenere: 'cenere',
  nebbia: 'nebbia',
};

export const WEATHER_ICON: Record<WeatherKind, string> = {
  sereno: '',
  pioggia: '☂',
  temporale: '⚡',
  neve: '❄',
  tormenta: '❄',
  sabbia: '≋',
  spore: '✺',
  cenere: '♨',
  nebbia: '≈',
};

/** Quanta luce c'è (0 notte fonda, 1 pieno giorno) in un momento del giorno (0-1, 0 = mezzanotte). */
export function daylight(phase: number): number {
  const p = ((phase % 1) + 1) % 1;
  const s = (a: number, b: number, x: number) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  if (p < 0.5) return s(0.21, 0.3, p);
  return 1 - s(0.72, 0.81, p);
}

/**
 * Tutta la luce del mondo aperto in un momento del giorno: sole che fa il suo arco da est a ovest
 * (giallo e caldo, arancio e oro basso sull'orizzonte, quasi bianco a mezzogiorno), poi la luna
 * fredda, azzurra e argentata. Il cielo (luce ambiente) è sempre un po' blu, così le ombre del
 * sole caldo si leggono bluastre. Di notte il buio non arriva mai al nero: `lift` è il pavimento
 * di luce blu aggiunto nell'ultimo passaggio.
 * Pura e senza oggetti nuovi: riusa `out` a ogni fotogramma.
 */
export interface LightRig {
  /** verso la sorgente (sole o luna), già a piccoli passi così le ombre non strisciano */
  dir: THREE.Vector3;
  key: THREE.Color;
  keyI: number;
  sky: THREE.Color;
  ground: THREE.Color;
  hemiI: number;
  /** 0 = il sole, 1 = la luna */
  moon: number;
  /** 0..1 quanto è alba o tramonto */
  golden: number;
  /** forza dei raggi di luce nell'aria */
  rays: number;
  grade: THREE.Color;
  lift: THREE.Color;
  bloomThr: number;
  bloom: number;
  /** luccichio sull'acqua e sulle pozzanghere */
  glint: number;
  glintPow: number;
}

const K = {
  noon: new THREE.Color('#fff3dc'),
  warm: new THREE.Color('#ffd98a'),
  gold: new THREE.Color('#ff9a45'),
  moon: new THREE.Color('#a9c2ff'),
  skyD: new THREE.Color('#b2caff'),
  skyG: new THREE.Color('#dcb2c4'),
  skyN: new THREE.Color('#6f86d4'),
  grD: new THREE.Color('#5c4c3a'),
  grN: new THREE.Color('#283258'),
  gradeD: new THREE.Color(1.02, 1.0, 0.97),
  gradeG: new THREE.Color(1.12, 0.97, 0.8),
  gradeN: new THREE.Color(0.84, 0.93, 1.14),
  liftN: new THREE.Color(0.011, 0.018, 0.045),
  black: new THREE.Color(0, 0, 0),
};
const ss = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function newLightRig(): LightRig {
  return {
    dir: new THREE.Vector3(0, 1, 0), key: new THREE.Color(), keyI: 1, sky: new THREE.Color(), ground: new THREE.Color(), hemiI: 1,
    moon: 0, golden: 0, rays: 0, grade: new THREE.Color(1, 1, 1), lift: new THREE.Color(), bloomThr: 1, bloom: 0, glint: 0, glintPow: 200,
  };
}

/** Passi dell'arco del sole e della luna: ~2,5 secondi veri l'uno, un salto d'ombra quasi invisibile. */
const ARC_STEPS = 480;

export function lightAt(phase: number, out: LightRig = newLightRig()): LightRig {
  const p = ((phase % 1) + 1) % 1;
  const q = Math.round(p * ARC_STEPS) / ARC_STEPS;
  const day = daylight(p);
  // arco del sole: sorge a est (+x), a mezzogiorno è a sud (verso la camera), tramonta a ovest
  const ts = Math.max(0, Math.min(1, (q - 0.215) / 0.59));
  const up = Math.sin(Math.PI * ts);
  // arco della luna: da est a ovest passando un po' a nord, più bassa e morbida
  const tm = Math.max(0, Math.min(1, (((q - 0.785 + 1) % 1)) / 0.45));
  const upM = Math.sin(Math.PI * tm);
  const sunW = ss(0.42, 0.85, day);
  const moonW = 1 - ss(0.15, 0.58, day);
  const useMoon = moonW > sunW;
  out.moon = useMoon ? 1 : 0;
  {
    const e = useMoon ? ((26 + 26 * upM) * Math.PI) / 180 : ((13 + 47 * up) * Math.PI) / 180;
    const a = useMoon ? Math.PI * tm : Math.PI * ts;
    let hx = Math.cos(a);
    let hz = useMoon ? -0.35 : 0.25 + 0.5 * Math.sin(a);
    const hl = Math.hypot(hx, hz) || 1;
    hx /= hl;
    hz /= hl;
    out.dir.set(hx * Math.cos(e), Math.sin(e), hz * Math.cos(e)).normalize();
  }
  // alba e tramonto: il sole basso si fa arancio e oro
  const golden = day > 0.02 ? (1 - ss(0.06, 0.5, up)) * ss(0.15, 0.55, day) : 0;
  out.golden = golden;
  if (useMoon) {
    out.key.copy(K.moon);
    out.keyI = 0.95 * moonW;
  } else {
    // mezzogiorno quasi bianco, mattina e pomeriggio gialli e caldi, poi oro e arancio
    out.key.copy(K.warm).lerp(K.noon, ss(0.55, 0.95, up)).lerp(K.gold, golden);
    out.keyI = (1.1 + 0.65 * up) * sunW;
  }
  const n = 1 - day;
  out.sky.copy(K.skyD).lerp(K.skyG, golden * 0.55).lerp(K.skyN, n);
  out.ground.copy(K.grD).lerp(K.grN, n);
  // al crepuscolo né sole né luna: il cielo chiaro tiene su la luce
  out.hemiI = 1.08 + 0.3 * Math.max(0, 1 - Math.abs(day - 0.5) * 2.5);
  out.grade.copy(K.gradeD).lerp(K.gradeG, golden).lerp(K.gradeN, n);
  out.lift.copy(K.black).lerp(K.liftN, n);
  // raggi: forti con il sole basso, deboli a mezzogiorno, un filo d'argento con la luna
  // i raggi restano finché il sole non tocca l'orizzonte: è lì che sono più belli
  out.rays = useMoon ? 0.14 * moonW : ss(0.2, 0.6, day) * (0.3 + 0.75 * golden);
  out.bloomThr = 0.95 - 0.4 * n;
  out.bloom = 0.55 + 0.45 * n;
  out.glint = useMoon ? 2.2 * moonW : 3.0 * sunW;
  out.glintPow = useMoon ? 420 : 600;
  return out;
}

/**
 * Luminosità che il terreno più scuro (erba scura in ombra, albedo ~0,18) raggiunge dopo
 * la luce e il pavimento della notte, in scala 0-1 dopo l'esposizione: serve al controllo
 * che la notte più buia resti leggibile.
 */
export function darkGroundLuma(r: LightRig, dim = 0, albedo = 0.18, exposure = 1.15): number {
  const lum = (c: THREE.Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  // in ombra arriva solo il cielo: per una superficie piana conta la luce dall'alto
  const hemi = lum(r.sky) * r.hemiI * (1 - dim * 0.5);
  const lin = (albedo / Math.PI) * hemi * lum(r.grade) + lum(r.lift);
  // ACES approssimata, poi sRGB
  const x = lin * exposure;
  const t = Math.min(1, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14));
  return t <= 0.0031308 ? t * 12.92 : 1.055 * Math.pow(t, 1 / 2.4) - 0.055;
}

/** Ora del giorno come "hh:mm". */
export function clockText(phase: number): string {
  const m = Math.floor((((phase % 1) + 1) % 1) * 24 * 60);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor((m % 60) / 10) * 10).padStart(2, '0')}`;
}

function softDot(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.35, 'rgba(255,255,255,0.75)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const BOX = { w: 44, h: 16, d: 36 };
const RAIN = 700;
const FLAKES = 650;

interface Look {
  rain: number;
  flakes: number;
  color: string;
  size: number;
  /** velocità di caduta (negativa = salgono) e vento laterale */
  fall: number;
  wind: number;
  sway: number;
  additive?: boolean;
  /** nebbia: più vicina e quanto scurisce/schiarisce la luce */
  fogNear: number;
  fogFar: number;
  fogTint?: string;
  fogMix: number;
  dim: number;
}

const LOOKS: Record<WeatherKind, Look> = {
  sereno: { rain: 0, flakes: 0, color: '#ffffff', size: 0.1, fall: 0, wind: 0, sway: 0, fogNear: 20, fogFar: 44, fogMix: 0, dim: 0 },
  pioggia: { rain: 0.75, flakes: 0, color: '#a8c4e8', size: 0.1, fall: 22, wind: 3, sway: 0, fogNear: 14, fogFar: 36, fogTint: '#5a6a7a', fogMix: 0.35, dim: 0.22 },
  temporale: { rain: 1, flakes: 0, color: '#b8d0f0', size: 0.1, fall: 28, wind: 6, sway: 0, fogNear: 10, fogFar: 30, fogTint: '#3a4452', fogMix: 0.55, dim: 0.4 },
  neve: { rain: 0, flakes: 0.8, color: '#ffffff', size: 0.16, fall: 1.6, wind: 0.8, sway: 0.8, fogNear: 16, fogFar: 38, fogTint: '#d8e4f0', fogMix: 0.35, dim: 0.05 },
  tormenta: { rain: 0, flakes: 1, color: '#f4f8ff', size: 0.14, fall: 3.5, wind: 11, sway: 1.2, fogNear: 8, fogFar: 27, fogTint: '#e0e8f2', fogMix: 0.6, dim: 0.15 },
  sabbia: { rain: 0, flakes: 1, color: '#e8c88a', size: 0.12, fall: 0.6, wind: 13, sway: 0.6, fogNear: 8, fogFar: 28, fogTint: '#c8a060', fogMix: 0.55, dim: 0.18 },
  spore: { rain: 0, flakes: 0.6, color: '#c8ff7a', size: 0.13, fall: -0.5, wind: 0.4, sway: 0.9, additive: true, fogNear: 14, fogFar: 36, fogTint: '#3a2a5a', fogMix: 0.3, dim: 0.1 },
  cenere: { rain: 0, flakes: 0.7, color: '#c8b8b0', size: 0.11, fall: 1.0, wind: 1.6, sway: 0.7, fogNear: 12, fogFar: 34, fogTint: '#4a3830', fogMix: 0.4, dim: 0.2 },
  nebbia: { rain: 0, flakes: 0, color: '#ffffff', size: 0.1, fall: 0, wind: 0, sway: 0, fogNear: 9, fogFar: 30, fogTint: '#a8b0b8', fogMix: 0.4, dim: 0.1 },
};

/** larghezza di una goccia di pioggia (in caselle) */
const GOCCIA = 0.028;

export class Sky {
  group = new THREE.Group();
  kind: WeatherKind = 'sereno';
  /** 0..1 quanto il meteo attuale è "entrato" (sfumatura quando cambia) */
  private mix = 0;
  private prev: WeatherKind = 'sereno';
  private rain: THREE.Mesh;
  private rainPos: Float32Array;
  private flakes: THREE.Points;
  private flakePos: Float32Array;
  private seeds: Float32Array;
  private rainMat: THREE.MeshBasicMaterial;
  private flakeMat: THREE.PointsMaterial;
  /** lampo del temporale (0-1) */
  flash = 0;
  private nextBolt = 6;
  onThunder: (() => void) | null = null;

  constructor() {
    this.rainPos = new Float32Array(RAIN * 9);
    const rg = new THREE.BufferGeometry();
    rg.setAttribute('position', new THREE.BufferAttribute(this.rainPos, 3));
    // gocce a triangolo, larghe in fondo e sottili in coda: una linea è sempre larga un pixel e in
    // alta risoluzione la pioggia spariva
    this.rainMat = new THREE.MeshBasicMaterial({ color: '#a8c4e8', transparent: true, opacity: 0, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    this.rainMat.userData.steady = true;
    this.rain = new THREE.Mesh(rg, this.rainMat);
    this.rain.frustumCulled = false;
    this.flakePos = new Float32Array(FLAKES * 3);
    this.seeds = new Float32Array(FLAKES);
    for (let i = 0; i < FLAKES; i++) {
      this.flakePos[i * 3] = (Math.random() - 0.5) * BOX.w;
      this.flakePos[i * 3 + 1] = Math.random() * BOX.h;
      this.flakePos[i * 3 + 2] = (Math.random() - 0.5) * BOX.d;
      this.seeds[i] = Math.random() * 100;
    }
    for (let i = 0; i < RAIN; i++) {
      const x = (Math.random() - 0.5) * BOX.w;
      const y = Math.random() * BOX.h;
      const z = (Math.random() - 0.5) * BOX.d;
      this.rainPos.set([x, y, z, x + GOCCIA, y, z, x, y + 0.6, z], i * 9);
    }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.BufferAttribute(this.flakePos, 3));
    this.flakeMat = new THREE.PointsMaterial({ color: '#ffffff', size: 0.14, map: softDot(), transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
    this.flakes = new THREE.Points(fg, this.flakeMat);
    this.flakes.frustumCulled = false;
    this.group.add(this.rain, this.flakes);
    this.group.renderOrder = 5;
  }

  set(kind: WeatherKind) {
    if (kind === this.kind) return;
    // si parte da com'è il cielo adesso (anche a metà di un altro cambio): niente salti
    this.from = this.look();
    this.prev = this.kind;
    this.kind = kind;
    this.mix = 0;
  }

  private from: Look = { ...LOOKS.sereno };
  private tintA = new THREE.Color();
  private tintB = new THREE.Color();

  /** Aspetto mescolato fra il meteo di prima e quello nuovo. */
  look(): Look {
    const a = this.from;
    const b = LOOKS[this.kind];
    const m = this.mix;
    const l = (x: number, y: number) => x + (y - x) * m;
    const fa = !b.flakes ? a : !a.flakes ? b : m < 0.5 ? a : b;
    return {
      ...b,
      rain: l(a.rain, b.rain),
      flakes: l(a.flakes, b.flakes),
      fogNear: l(a.fogNear, b.fogNear),
      fogFar: l(a.fogFar, b.fogFar),
      fogMix: l(a.fogMix, b.fogMix),
      dim: l(a.dim, b.dim),
      // i fiocchi che stanno sparendo continuano a muoversi come prima (non restano sospesi a mezz'aria)
      color: fa.color,
      size: fa.size,
      fall: fa.fall,
      wind: fa.wind,
      sway: fa.sway,
      additive: fa.additive,
      // anche il colore della nebbia sfuma, invece di cambiare di colpo
      fogTint: '#' + this.tintA.set(a.fogTint ?? b.fogTint ?? '#ffffff').lerp(this.tintB.set(b.fogTint ?? a.fogTint ?? '#ffffff'), m).getHexString(),
    };
  }

  update(dt: number, cx: number, cz: number, t: number, indoors: boolean) {
    this.mix = Math.min(1, this.mix + dt / 4);
    const L = this.look();
    this.group.visible = !indoors;
    this.group.position.set(cx, 0, cz);
    // pioggia: righe che cadono di sbieco col vento
    this.rainMat.opacity = 0.5 * L.rain;
    this.rainMat.color.set(LOOKS[this.kind].rain ? LOOKS[this.kind].color : LOOKS[this.prev].color);
    if (L.rain > 0.01) {
      const fall = Math.max(LOOKS[this.kind].fall, 18);
      const wind = LOOKS[this.kind].rain ? LOOKS[this.kind].wind : 3;
      const p = this.rainPos;
      const n = Math.floor(RAIN * L.rain);
      for (let i = 0; i < RAIN; i++) {
        const o = i * 9;
        if (i >= n) {
          p[o + 1] = p[o + 4] = p[o + 7] = -50;
          continue;
        }
        let y = p[o + 1] - fall * dt;
        let x = p[o] + wind * dt;
        if (y < 0 || p[o + 1] < -10) {
          y = BOX.h * (0.7 + Math.random() * 0.3);
          x = (Math.random() - 0.5) * BOX.w;
          p[o + 2] = (Math.random() - 0.5) * BOX.d;
        }
        if (x > BOX.w / 2) x -= BOX.w;
        p[o] = x;
        p[o + 1] = y;
        // la scia è inclinata come la caduta
        // più sottile in alto: lassù è vicina alla camera e pareva un palo
        const g = GOCCIA * Math.max(0.12, 1 - (1.15 * y) / BOX.h);
        p[o + 3] = x + g;
        p[o + 4] = y;
        p[o + 6] = x + g / 2 - wind * 0.035;
        p[o + 7] = y + 0.55;
        p[o + 5] = p[o + 8] = p[o + 2];
      }
      (this.rain.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
    // fiocchi: neve, sabbia, spore, cenere
    this.flakeMat.opacity = (L.additive ? 0.9 : 0.8) * L.flakes;
    this.flakeMat.size = L.size;
    this.flakeMat.color.set(L.color);
    this.flakeMat.blending = L.additive ? THREE.AdditiveBlending : THREE.NormalBlending;
    if (L.flakes > 0.01) {
      const p = this.flakePos;
      const n = Math.floor(FLAKES * Math.min(1, L.flakes));
      for (let i = 0; i < FLAKES; i++) {
        const o = i * 3;
        if (i >= n) {
          p[o + 1] = -50;
          continue;
        }
        const s = this.seeds[i];
        let y = p[o + 1] - L.fall * dt * (0.7 + (s % 1) * 0.6);
        let x = p[o] + (L.wind * (0.8 + (s % 0.5)) + Math.sin(t * 1.3 + s) * L.sway) * dt;
        let z = p[o + 2] + Math.cos(t * 1.1 + s) * L.sway * 0.5 * dt;
        if (y < 0 || y > BOX.h || p[o + 1] < -10) {
          y = L.fall >= 0 ? BOX.h * (0.6 + Math.random() * 0.4) : Math.random() * 1.5;
          x = (Math.random() - 0.5) * BOX.w;
          z = (Math.random() - 0.5) * BOX.d;
        }
        if (x > BOX.w / 2) x -= BOX.w;
        if (x < -BOX.w / 2) x += BOX.w;
        if (z > BOX.d / 2) z -= BOX.d;
        if (z < -BOX.d / 2) z += BOX.d;
        p[o] = x;
        p[o + 1] = y;
        p[o + 2] = z;
      }
      (this.flakes.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
    // fulmini nel temporale
    this.flash = Math.max(0, this.flash - dt * 3.2);
    if (this.kind === 'temporale' && !indoors && this.mix > 0.6) {
      this.nextBolt -= dt;
      if (this.nextBolt <= 0) {
        this.nextBolt = 5 + Math.random() * 9;
        this.flash = 1;
        // doppio lampo, come quelli veri
        setTimeout(() => (this.flash = Math.max(this.flash, 0.7)), 140);
        if (this.onThunder) setTimeout(this.onThunder, 400 + Math.random() * 900);
      }
    }
  }
}
