// Chi recita le mosse dei mostri (repertorio.ts): cinque tempi (carica nel verso opposto, scatto,
// contatto con un attimo di fermo, superamento, recupero), più comparsa, barcollamento e morte.
// Le regole stanno in combat.ts e non cambiano: qui si guarda solo lo stato del mostro, e il contatto
// cade sull'istante in cui parte il colpo vero. Per gli eroi (e le pose a due gambe) c'è recita.ts;
// qui servono anche zampe, ali, code e mandibole. Tagli e impatti sono quelli di fendente.ts.
import type { FxMostri } from './fxmostri';
import * as THREE from 'three';
import type { Unit } from '../game/combat';
import { ENEMY_BY_ID } from '../game/enemies';
import type { UniqueStyle } from '../game/uniques';
import type { Fendenti } from './fendente';
import type { Rig } from './models';
import { clamp01, easeInOutSine, easeInQuad, easeOutCubic, easeOutQuad } from './motion';
import { BASE, CARICA, SPECIALI, type MossaBestia, type Scia, type Segno, type TipoMossa } from './repertorio';

const CANALI = ['lean', 'twist', 'roll', 'push', 'side', 'hop', 'sq', 'headX', 'headY', 'headZ', 'jaw', 'aLx', 'aLz', 'aRx', 'aRz', 'legL', 'legR', 'avanti', 'dietro', 'ali', 'codaX', 'codaZ'] as const;
const N = CANALI.length;
const I = Object.fromEntries(CANALI.map((c, i) => [c, i])) as Record<(typeof CANALI)[number], number>;

const PESANTI = new Set(['orco', 'automa', 'golem-roccia', 'cinghiale', 'troll', 'yeti']);
/** colpi con attesa lunga nelle regole (combat.ts, `heavy`) */
const LENTI = new Set(['orco', 'automa', 'golem-roccia', 'cinghiale']);
/** quanto pesa: allunga fermo e recupero, smorza le scosse */
const pesoDi = (h: number, forma: string) => (PESANTI.has(forma) ? 1.6 : h > 2.2 ? 2.4 : h < 0.8 ? 0.6 : 1);

// ───────────────────────── i segni disegnati ─────────────────────────

const RIGHE = ['zanne', 'schizzo', 'carica'] as const;
const FOTO = 4;
const CEL = 48;
const caso = (n: number) => {
  const x = Math.sin(n * 91.7 + 47.3) * 43758.5453;
  return x - Math.floor(x);
};

/** Foglio di segni a pixel grossi, quattro fotogrammi per riga. Solo denti, gocce e unghie: niente forme piene. */
function foglio(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = CEL * FOTO;
  cv.height = CEL * RIGHE.length;
  const g = cv.getContext('2d')!;
  /** scheggia affusolata da un punto all'altro, larga w */
  const lama = (x0: number, y0: number, x1: number, y1: number, w: number, curva = 0) => {
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    for (let i = 0; i <= l; i++) {
      const u = i / l, c = Math.sin(Math.PI * u) * curva, s = Math.max(1, Math.round(Math.sin(Math.PI * Math.pow(u, 0.7)) * w));
      g.fillRect(Math.round(x0 + dx * u + nx * c - s / 2), Math.round(y0 + dy * u + ny * c - s / 2), s, s);
    }
  };
  const cella = (r: number, f: number, d: () => void) => {
    g.save();
    g.beginPath();
    g.rect(f * CEL, r * CEL, CEL, CEL);
    g.clip();
    g.translate(f * CEL + CEL / 2, r * CEL + CEL / 2);
    g.fillStyle = '#fff';
    d();
    g.restore();
  };
  for (let f = 0; f < FOTO; f++) {
    // due file di denti che si chiudono
    cella(0, f, () => {
      const a = [15, 8, 2, 5][f];
      g.globalAlpha = f === 3 ? 0.5 : 1;
      for (const s of [-1, 1])
        for (let i = -3; i <= 3; i++) {
          // la fila è curva: i denti di mezzo sono più lunghi e più avanti
          const su = s * (a + 8 - i * i * 0.9), l = [9, 13, 10, 15, 10, 13, 9][i + 3];
          lama(i * 6.2, su, i * 5.2, su - s * l, f === 3 ? 2 : 5);
        }
      if (f === 2) for (let i = 0; i < 6; i++) lama(Math.cos(i * 1.05) * 8, Math.sin(i * 1.05) * 3, Math.cos(i * 1.05) * 23, Math.sin(i * 1.05) * 8, 2);
    });
    // gocce allungate che scappano dal centro
    cella(1, f, () => {
      for (let i = 0; i < 12; i++) {
        const t = caso(i) * Math.PI * 2, r = (5 + f * 5) * (0.6 + caso(i + 20) * 0.6), l = [7, 8, 5, 2][f];
        lama(Math.cos(t) * r * 0.6, Math.sin(t) * r * 0.6, Math.cos(t) * (r + l), Math.sin(t) * (r + l), [6, 6, 4, 3][f]);
      }
    });
  }
  // il segno della carica: quattro unghie rotte attorno al mostro, puntate verso di lui
  cella(2, 0, () => {
    for (let i = 0; i < 4; i++) {
      const t = (i / 4) * Math.PI * 2 + Math.PI / 4;
      lama(Math.cos(t - 0.44) * 20, Math.sin(t - 0.44) * 20, Math.cos(t + 0.44) * 20, Math.sin(t + 0.44) * 20, 3, -2);
      lama(Math.cos(t) * 19, Math.sin(t) * 19, Math.cos(t) * 13, Math.sin(t) * 13, 3);
    }
  });
  const t = new THREE.CanvasTexture(cv);
  t.magFilter = t.minFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.userData.shared = true;
  return t;
}

let FOGLIO: THREE.CanvasTexture | null = null;
const celle: THREE.PlaneGeometry[] = [];
function cella(r: number, f: number): THREE.PlaneGeometry {
  const k = r * FOTO + f;
  if (!celle[k]) {
    const g = (celle[k] = new THREE.PlaneGeometry(1, 1));
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (f + uv.getX(i)) / FOTO, 1 - (r + 1 - uv.getY(i)) / RIGHE.length);
    g.userData.shared = true;
  }
  return celle[k];
}
const segnoMat = () => new THREE.MeshBasicMaterial({ map: (FOGLIO ??= foglio()), transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });

/** il segno rosso sotto chi sta per colpire (al posto dell'anello) */
export function segnoCarica(): THREE.Mesh {
  const m = new THREE.Mesh(cella(2, 0), segnoMat());
  (m.material as THREE.MeshBasicMaterial).color.set('#ff3a2a');
  m.rotation.x = -Math.PI / 2;
  return m;
}

// ───────────────────────── chi le recita ─────────────────────────

interface Stato {
  m: MossaBestia | null;
  /** la posa di carica e di contatto della mossa in corso, già in fila per canale */
  pc: Float32Array;
  ps: Float32Array;
  spec: boolean;
  /** secondi dall'inizio, durata della carica, secondi dal contatto (-1 = non ancora) */
  T: number;
  W: number;
  tt: number;
  n: number;
  prima: boolean;
  mira: boolean;
  tagliato: boolean;
  atk: number;
  /** quanto la posa conta: scende in fretta se la mossa viene interrotta */
  k: number;
  giro: number;
  arco: number;
  /** balzo lungo: da dove a dove */
  balzo: boolean;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  /** barcollamento: secondi da quando è iniziato */
  bar: number;
  peso: number;
  forma: string;
  visto: number;
}

export interface BelveHooks {
  /** effetti a pixel: vero se l'hanno disegnato loro */
  fx: FxMostri;
  spark(x: number, y: number, z: number, vx: number, vy: number, vz: number, max: number, size: number, color: THREE.Color, g?: number): void;
  tocco(style: UniqueStyle, color: string, x: number, z: number, fx: number, fz: number, big: boolean): void;
  tonfo(x: number, z: number, fx: number, fz: number, forza: number, color: string): void;
  shake(a: number): void;
  lowFx(): boolean;
  fendenti: Fendenti;
  camera(): THREE.Camera;
  scene: THREE.Scene;
}

const SCIE: Record<Scia, [string, string, number]> = {
  polvere: ['#a8987e', '#7a6c58', 0.8],
  fiato: ['#dff4ff', '#8ac8ff', -0.3],
  ombra: ['#4dffc0', '#1d4a44', -0.4],
  spore: ['#a8ffc8', '#b46aff', -0.3],
  brace: ['#ffb84a', '#ff5a1a', -1.2],
  gelo: ['#e8fbff', '#7cd0ff', 0.6],
};

export type Morte = { rig: Rig; t: number; vx: number; vz: number; spin: number; lift: number; def?: string; boss?: boolean; s0?: number; colpo?: boolean };

export class Belve {
  private stati = new Map<number, Stato>();
  private segni: { m: THREE.Mesh; t: number; max: number; riga: number; ang: number }[] = [];
  private col = new Map<string, THREE.Color>();
  private v = new Float32Array(N);
  private q = new THREE.Quaternion();
  private asse = new THREE.Vector3(0, 0, 1);
  private giro = 0;
  private potatura = 0;

  constructor(private h: BelveHooks) {
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(cella(0, 0), segnoMat());
      m.visible = false;
      m.renderOrder = 19;
      h.scene.add(m);
      this.segni.push({ m, t: 1, max: 1, riga: 0, ang: 0 });
    }
  }

  warmObjects(): THREE.Object3D[] {
    return [segnoCarica()];
  }

  private c(s: string): THREE.Color {
    let c = this.col.get(s);
    if (!c) this.col.set(s, (c = new THREE.Color(s)));
    return c;
  }

  /** questo mostro ha le sue mosse? (gli evocati e gli eroi no) */
  sua(u: Unit): boolean {
    return u.team === 'mostri' && !!BASE[u.defId] || (u.team === 'mostri' && !!BASE[ENEMY_BY_ID[u.defId]?.shape ?? '']);
  }

  /** sta recitando una mossa (le pose generiche tacciono) */
  recita(id: number): boolean {
    return !!this.stati.get(id)?.m;
  }

  /** è in volo in un balzo lungo */
  balza(id: number): boolean {
    const s = this.stati.get(id);
    return !!s?.m && s.balzo;
  }

  /** quanto è pesante (per il sobbalzo di chi viene colpito) */
  peso(id: number): number {
    return this.stati.get(id)?.peso ?? 1;
  }

  private di(u: Unit, h: number): Stato {
    let s = this.stati.get(u.id);
    if (!s) {
      const forma = ENEMY_BY_ID[u.defId]?.shape ?? '';
      this.stati.set(u.id, (s = { m: null, pc: new Float32Array(N), ps: new Float32Array(N), spec: false, T: 0, W: 0.4, tt: -1, n: u.id, prima: false, mira: false, tagliato: false, atk: u.atkAnim, k: 0, giro: 0, arco: 0, balzo: false, x0: 0, z0: 0, x1: 0, z1: 0, bar: 0, peso: pesoDi(h, forma), forma: BASE[u.defId] ? u.defId : forma, visto: 0 }));
    }
    return s;
  }

  /** comincia una mossa speciale (evento delle regole): `w` secondi al primo colpo */
  speciale(u: Unit, n: number, w: number, tipo: TipoMossa, x: number, z: number, h: number) {
    if (!this.sua(u)) return;
    const s = this.di(u, h), t = SPECIALI[s.forma];
    const m = t && (t[tipo] ?? (n ? t[1] : t[0]) ?? t.zona);
    if (!m) return;
    this.avvia(s, m, w, true);
    s.balzo = tipo === 'salto';
    s.x0 = u.x;
    s.z0 = u.z;
    s.x1 = x;
    s.z1 = z;
  }

  private avvia(s: Stato, m: MossaBestia, w: number, spec: boolean) {
    s.m = m;
    // chi è piccolo sullo schermo deve esagerare la carica, altrimenti non si legge
    const di = s.peso < 1 ? 1.4 : 1;
    for (let i = 0; i < N; i++) {
      s.pc[i] = (m.c[CANALI[i]] ?? 0) * di;
      s.ps[i] = m.s[CANALI[i]] ?? 0;
    }
    s.spec = spec;
    s.W = w;
    s.T = 0;
    s.tt = -1;
    s.k = 1;
    s.balzo = s.tagliato = false;
  }

  /** Dopo la posa di base: aggiunge la mossa in corso e il barcollamento. */
  posa(u: Unit, rig: Rig, face: number, dt: number, t: number) {
    const s = this.di(u, rig.height);
    s.visto = this.giro;
    const fermo = u.stun > 0 || u.freeze > 0;
    const inAtt = u.state === 'attacco';
    const colpoNuovo = u.atkAnim < s.atk - 1e-3;
    s.atk = u.atkAnim;
    const lista = BASE[s.forma];
    // ── quando comincia ──
    if (inAtt && !s.prima) this.avvia(s, lista[s.n++ % lista.length], u.boss ? 0.55 : u.elite || LENTI.has(s.forma) ? 0.62 : 0.38, false);
    else if (u.ranged && !u.boss) {
      // chi tira da lontano non ha attesa nelle regole: si prepara mentre il colpo si ricarica
      if (colpoNuovo) {
        if (!s.m || s.tt >= 0) this.avvia(s, lista[0], 0.4, false);
        s.tt = 0;
      } else if (!s.m && u.awake && !u.moving && !fermo && u.attackCd < 0.4 && u.attackCd > 0) {
        this.avvia(s, lista[0], 0.4, false);
        s.T = 0.4 - u.attackCd;
      }
    }
    const mira = u.state === 'carica-mira';
    if (mira && !s.mira && !u.boss) this.avvia(s, CARICA, 0.6, true);
    s.mira = mira;
    const uscito = s.prima && !inAtt;
    s.prima = inAtt;
    const m = s.m;
    if (m) {
      // ── a che punto è ──
      let c = 0, k = 0;
      if (s.tt < 0) {
        const d = Math.min(m.d ?? 0.09, s.W * 0.6 + 0.02);
        if (!fermo) s.T += dt;
        if (s.spec ? s.T >= s.W : !u.ranged && uscito) {
          if (fermo && !s.spec) this.interrompi(s);
          else this.tocca(u, s, face);
        } else if ((!s.spec && !inAtt && !u.ranged) || (u.ranged && u.moving)) this.interrompi(s);
        const a = s.W - d;
        if (s.T < a) {
          // carica: parte svelta, poi continua ad arretrare piano e trema
          const q = clamp01(s.T / Math.max(0.05, a));
          c = easeOutCubic(clamp01(q / 0.62)) * (0.88 + 0.12 * q) + Math.sin(t * 64) * 0.035 * q * q;
          s.arco = s.giro = 0;
        } else {
          if (!s.tagliato && !s.spec && s.k >= 1) this.taglia(u, s, face, d);
          s.tagliato = true;
          const q = clamp01((s.T - a) / d);
          k = easeInQuad(q) * 0.92;
          c = 1 - easeOutQuad(q);
          s.arco = Math.sin(q * Math.PI * 0.94);
          s.giro = easeInOutSine(q);
        }
      }
      if (s.tt >= 0) {
        c = 0;
        s.tt += dt;
        const f = (m.fermo ?? 0.07) * (s.spec ? 1 : 0.75 + s.peso * 0.25), o = 0.07, q = s.tt;
        s.arco *= Math.exp(-dt * 40);
        s.giro = 1;
        if (q < f) k = 1 + Math.sin(q * 95) * 0.05 * (1 - q / f);
        else if (q < f + o) k = 1 + Math.sin(((q - f) / o) * Math.PI * 0.5) * 0.14;
        else {
          // torna, passa appena oltre il riposo e si posa
          const e = clamp01((q - f - o) / (m.rec ?? 0.28));
          k = 1.14 * (1 - easeInOutSine(e * 1.25)) - Math.sin(clamp01(e * 1.25 - 0.25) * Math.PI) * 0.07;
          if (e >= 1) s.m = null;
        }
      }
      if (s.k < 1 && (s.k -= dt * 7) <= 0) s.m = null;
      if (s.m) {
        const v = this.v, w = s.k;
        for (let i = 0; i < N; i++) v[i] = (s.pc[i] * c + s.ps[i] * k) * w;
        v[I.hop] += (m.arco ?? 0) * s.arco * w;
        if (m.scia && k > 0.02 && s.tt < 0.12) this.scia(m.scia, u, rig, face, v[I.push]);
        if (s.balzo) this.vola(u, s, rig);
        this.applica(rig, v, Math.min(1, Math.max(c, Math.abs(k)) * w), (m.giro ?? 0) * s.giro * Math.PI * 2, c * w);
      }
    } else if (rig.wag) this.coda(rig, 0, 0);
    if ((u.stagger ?? 0) > 0 && !u.dead) {
      s.bar += dt;
      this.barcolla(rig, s, t + u.id);
    } else s.bar = 0;
  }

  private interrompi(s: Stato) {
    if (s.k >= 1) s.k = 0.999;
  }

  private punto = { x: 0, z: 0, col: '#ffffff', r: 1 };
  private dove(u: Unit, m: MossaBestia, face: number) {
    const p = this.punto, lon = u.range * 0.72 + u.r;
    p.x = u.x + Math.sin(face) * lon;
    p.z = u.z + Math.cos(face) * lon;
    p.r = lon * 1.15;
    p.col = m.colore ?? ENEMY_BY_ID[u.defId]!.accent;
    return p;
  }

  /** la pennellata parte con lo scatto, un attimo prima del contatto */
  private taglia(u: Unit, s: Stato, face: number, d: number) {
    const m = s.m!;
    if (!m.taglio) return;
    const p = this.dove(u, m, face), grande = u.boss || s.peso > 1.4;
    this.h.fendenti.taglia({ x: u.x, z: u.z, y: grande ? 0.95 : 0.65, dir: face, r: Math.max(1, p.r), tipo: m.taglio, senso: m.senso, colore: p.col, peso: u.boss ? 0.9 : grande ? 0.7 : 0.3, durata: Math.max(0.08, d) });
  }

  private tocca(u: Unit, s: Stato, face: number) {
    const m = s.m!;
    s.tt = 0;
    const fx = Math.sin(face), fz = Math.cos(face);
    if (s.spec) {
      if (s.peso > 1.4 && !s.balzo) this.h.tonfo(u.x + fx * u.r, u.z + fz * u.r, fx, fz, 0.5, ENEMY_BY_ID[u.defId]!.accent);
      return;
    }
    const grande = u.boss || s.peso > 1.4;
    const { x, z, col } = this.dove(u, m, face);
    const px = this.h.fx.colpo(u, Math.max(0, BASE[s.forma].indexOf(m)), x, z, face, !!m.terra);
    if (m.segno && !px) this.segna(m.segno, col, x, z, u.boss ? 2.6 : grande ? 1.7 : 1.15, s.n % 2 ? 1 : -1);
    if (m.stile) this.h.tocco(m.stile, col, x, z, fx, fz, grande);
    if (px) this.h.shake(u.boss ? 0.22 : grande ? 0.1 : 0);
    else if (m.terra) this.h.tonfo(x, z, fx, fz, u.boss ? 1 : grande ? 0.65 : 0.2, col);
    else this.h.fendenti.impatto({ x, y: grande ? 0.9 : 0.7, z, dir: face, colore: col, peso: u.boss ? 0.85 : grande ? 0.6 : 0.25, sale: m.taglio === 'montante' ? 0.9 : undefined });
  }

  private polvere(x: number, z: number, r: number, n: number) {
    if (this.h.lowFx()) n = Math.ceil(n / 2);
    const a = this.c('#a8987e'), b = this.c('#6a6058');
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2 + Math.random() * 0.4, v = 1.6 + Math.random() * 2.2;
      this.h.spark(x + Math.cos(t) * r * 0.5, 0.1, z + Math.sin(t) * r * 0.5, Math.cos(t) * v, 0.5 + Math.random() * 1.3, Math.sin(t) * v, 0.4 + Math.random() * 0.3, 0.07 + Math.random() * 0.08, i % 3 ? a : b, 3.5);
    }
  }

  private scia(tipo: Scia, u: Unit, rig: Rig, face: number, push: number) {
    if (this.h.lowFx() && Math.random() < 0.5) return;
    const [a, b, g] = SCIE[tipo], r = Math.random, basso = tipo === 'polvere', d = push * u.scale, p = rig.root.position;
    for (let i = 0; i < (u.boss ? 3 : 1); i++)
      this.h.spark(p.x + Math.sin(face) * d + (r() - 0.5) * u.r * 1.8, basso ? 0.08 : rig.hover + (0.25 + r() * 0.6) * rig.height * u.scale, p.z + Math.cos(face) * d + (r() - 0.5) * u.r * 1.8, (r() - 0.5) * 0.9, basso ? 0.6 + r() * 0.6 : (r() - 0.3) * 0.8, (r() - 0.5) * 0.9, 0.3 + r() * 0.35, (basso ? 0.09 : 0.06) + r() * 0.07, this.c(r() < 0.6 ? a : b), g);
  }

  /** balzo lungo: il modello vola davvero fino al bersaglio (le regole lo spostano solo all'arrivo) */
  private vola(u: Unit, s: Stato, rig: Rig) {
    const su = s.W * 0.4;
    if (s.tt >= 0 || s.T < su) return;
    const q = clamp01((s.T - su) / (s.W - su)), e = q * (0.6 + 0.4 * q), p = rig.root.position, v = this.v;
    // in due la posizione nuova può arrivare un attimo prima della fine: allora si è già là
    if (Math.hypot(u.x - s.x0, u.z - s.z0) < 0.6) {
      p.x += (s.x1 - s.x0) * e;
      p.z += (s.z1 - s.z0) * e;
    }
    p.y += Math.sin(Math.pow(q, 0.85) * Math.PI) * 2.6;
    v.fill(0);
    v[I.lean] = -0.35 + q * 0.75;
    v[I.sq] = 0.12;
    v[I.avanti] = -1.0 + q * 0.5;
    v[I.dietro] = 0.9 - q * 0.6;
    v[I.aLx] = v[I.aRx] = -2.6 + q * 0.6;
    v[I.jaw] = q;
  }

  private applica(rig: Rig, v: Float32Array, w: number, giro: number, carica: number) {
    const b = rig.body;
    b.rotation.x += v[I.lean];
    b.rotation.y += v[I.twist] + giro;
    b.rotation.z += v[I.roll];
    b.position.z += v[I.push];
    b.position.x += v[I.side];
    b.position.y += v[I.hop];
    const sy = Math.max(0.4, 1 + v[I.sq]), sl = 1 / Math.sqrt(sy);
    b.scale.set(b.scale.x * sl, b.scale.y * sy, b.scale.z * sl);
    if (rig.head) {
      rig.head.rotation.x += v[I.headX];
      rig.head.rotation.y = rig.head.rotation.y * (1 - w) + v[I.headY];
      rig.head.position.z += v[I.headZ];
    }
    if (rig.jaw) rig.jaw.rotation.x += v[I.jaw] * 0.75;
    if (rig.armL) {
      rig.armL.rotation.x = rig.armL.rotation.x * (1 - w) + v[I.aLx];
      rig.armL.rotation.z = rig.armL.rotation.z * (1 - w) - v[I.aLz];
    }
    if (rig.armR) {
      rig.armR.rotation.x = rig.armR.rotation.x * (1 - w) + v[I.aRx];
      rig.armR.rotation.z = rig.armR.rotation.z * (1 - w) + v[I.aRz];
    }
    if (rig.legL) rig.legL.rotation.x += v[I.legL];
    if (rig.legR) rig.legR.rotation.x += v[I.legR];
    if (rig.extraLegs) {
      const otto = rig.extraLegs.length > 4;
      for (let i = 0; i < rig.extraLegs.length; i++) {
        const davanti = otto ? i % 4 < 2 : i < 2;
        // sfalsate: non si muovono mai tutte insieme
        rig.extraLegs[i].rotation.x += (davanti ? v[I.avanti] : v[I.dietro]) * (1 - (i % 2) * 0.14);
      }
    }
    if (rig.wings) {
      // in carica le ali restano aperte in alto invece di battere
      const l = rig.wings[0], r = rig.wings[1];
      l.rotation.z = l.rotation.z * (1 - carica * 0.8) + v[I.ali];
      r.rotation.z = r.rotation.z * (1 - carica * 0.8) - v[I.ali];
    }
    this.coda(rig, v[I.codaX], v[I.codaZ]);
    if (rig.sway && v[I.codaX]) for (const o of rig.sway) o.rotation.x += Math.abs(v[I.codaX]) * 0.6;
  }

  private coda(rig: Rig, x: number, z: number) {
    if (!rig.wag || rig.wag[0] === rig.head) return;
    for (const o of rig.wag) {
      const b = (o.userData as { b?: { rx: number } }).b;
      if (b) o.rotation.x = b.rx + x;
      o.rotation.z += z;
    }
  }

  /** contraccolpo all'indietro, poi la testa gira e le gambe cedono a tratti */
  private barcolla(rig: Rig, s: Stato, t: number) {
    const b = rig.body;
    const e = s.bar < 0.12 ? easeOutQuad(s.bar / 0.12) : 1 - easeInOutSine((s.bar - 0.12) / 0.35) * 0.65;
    const g = clamp01((s.bar - 0.2) / 0.3), o = Math.sin(t * 5.2);
    b.rotation.x += -0.5 * e + g * 0.3;
    b.position.z -= 0.22 * e;
    b.rotation.z += o * 0.2 * g;
    b.position.x += Math.sin(t * 5.2 + 0.6) * 0.12 * g;
    b.scale.y *= 1 - g * Math.max(0, Math.sin(t * 5.2 + 1.2)) ** 3 * 0.14;
    if (rig.head) {
      rig.head.rotation.x += g * (0.35 + Math.cos(t * 4.1) * 0.25);
      rig.head.rotation.y += g * Math.sin(t * 4.1) * 0.5;
    }
    if (rig.jaw) rig.jaw.rotation.x += 0.4 * g;
    if (rig.armL) (rig.armL.rotation.x = -1.4 * e + 0.25 * g), (rig.armL.rotation.z = -0.9 * e - 0.1);
    if (rig.armR) (rig.armR.rotation.x = -1.2 * e + 0.2 * g), (rig.armR.rotation.z = 0.9 * e + 0.1);
    if (rig.legL) rig.legL.rotation.x += o * 0.35 * g + 0.4 * e;
    if (rig.legR) rig.legR.rotation.x -= o * 0.35 * g + 0.4 * e;
    if (rig.extraLegs) for (let i = 0; i < rig.extraLegs.length; i++) rig.extraLegs[i].rotation.x += Math.sin(t * 5.2 + i * 1.9) * 0.3 * g + (i % 2 ? 0.35 : -0.35) * e;
    if (rig.hover > 0.5) b.position.y -= g * (0.35 + Math.sin(t * 6) * 0.12);
  }

  // ───────────────────────── comparsa ─────────────────────────

  /** Come entra un mostro: chi vola cala dall'alto, gli spettri si addensano, le melme traboccano… */
  nasce(u: Unit, rig: Rig, born: number, dt: number, sc: number) {
    const D = ENEMY_BY_ID[u.defId]!, max = PESANTI.has(D.shape) ? 0.7 : 0.5;
    if (born > max + 0.1) return;
    if (born <= dt && dt > 0) this.h.fx.scena(D.id, false, 'comparsa', u.x, u.z);
    const q = clamp01(born / max), r = rig.root;
    if (rig.kind === 'volante') {
      const e = easeOutCubic(q);
      r.position.set(u.x - Math.sin(u.face) * (1 - e) * 1.6, (1 - e) * 2.8, u.z - Math.cos(u.face) * (1 - e) * 1.6);
      rig.body.rotation.x += (1 - e) * 0.9;
    } else if (rig.kind === 'fantasma') {
      const e = easeOutCubic(q), l = sc * (0.15 + 0.85 * e);
      r.position.y = (1 - e) * 0.9;
      r.scale.set(l, sc * (1.9 - 0.9 * e) * Math.min(1, 0.05 + q * 5), l);
      if (q < 0.8 && Math.random() < 0.5) this.h.spark(u.x + Math.random() - 0.5, 0.2 + Math.random(), u.z + Math.random() - 0.5, 0, 0.8, 0, 0.5, 0.07, this.c(D.color), -0.4);
    } else if (rig.kind === 'melma') {
      // una pozza che si gonfia, trabocca e si assesta
      const e = q < 0.6 ? easeOutQuad(q / 0.6) * 1.2 : 1 + 0.2 * Math.cos((q - 0.6) * 12) * (1 - q) * 2.5, l = sc * (1.5 - 0.5 * Math.min(1, e));
      r.position.y = 0;
      r.scale.set(l, sc * Math.max(0.05, e), l);
    } else if (rig.kind === 'quadrupede' || rig.kind === 'ragno') {
      // salta fuori da una buca
      r.position.y = q >= 1 ? 0 : q < 0.35 ? -rig.height * (1 - q / 0.35) : Math.sin(((q - 0.35) / 0.65) * Math.PI) * 0.75;
      if (q < 1) rig.body.rotation.x += (0.5 - q) * 1.1;
    } else {
      // si tira su dalla terra in due riprese, scrollandosi
      const e = q < 0.45 ? easeOutQuad(q / 0.45) * 0.55 : 0.55 + 0.45 * easeOutCubic((q - 0.45) / 0.55);
      r.position.y = -(1 - e) * rig.height;
      rig.body.rotation.z += Math.sin(q * 26) * 0.14 * (1 - q);
      if (rig.armL) rig.armL.rotation.x = rig.armL.rotation.x * q - 2.4 * (1 - q);
      if (rig.armR) rig.armR.rotation.x = rig.armR.rotation.x * q - 2.4 * (1 - q);
    }
    if (rig.kind !== 'volante' && rig.kind !== 'fantasma' && q < 0.7 && Math.random() < dt * (this.h.lowFx() ? 20 : 45)) {
      const a = Math.random() * Math.PI * 2;
      this.h.spark(u.x + Math.cos(a) * u.r, 0.08, u.z + Math.sin(a) * u.r, Math.cos(a) * 1.4, 1 + Math.random() * 1.6, Math.sin(a) * 1.4, 0.5, 0.08 + Math.random() * 0.06, this.c(rig.kind === 'melma' ? D.color : '#8a7a62'), 6);
    }
  }

  // ───────────────────────── morte ─────────────────────────

  durataMorte(d: Morte): number {
    return d.boss ? 2.1 : 0.95;
  }

  /** Ogni corpo cade a modo suo. Falso se questo corpo non è di un mostro del repertorio. */
  muore(d: Morte, dt: number): boolean {
    const D = d.def ? ENEMY_BY_ID[d.def] : undefined;
    if (!D || !(BASE[D.id] || BASE[D.shape])) return false;
    const r = d.rig, b = r.body, p = r.root.position, s0 = (d.s0 ??= r.root.scale.x), T = d.t;
    if (T <= dt * 1.5) {
      // via la mossa a metà: si cade dalla posa dritta
      b.rotation.set(0, 0, 0);
      b.position.set(0, r.hover, 0);
      const k = b.scale;
      b.scale.setScalar(Math.cbrt(k.x * k.y * k.z));
      if (!d.boss) this.h.fx.scena(D.id, false, 'morte', p.x, p.z);
    }
    if (d.boss) return this.muoreBoss(d, D.accent, dt);
    const via = Math.max(0, 1 - T / 0.45);
    p.x += d.vx * dt * via;
    p.z += d.vz * dt * via;
    const q = clamp01(T / 0.36), e = easeInQuad(q), giu = clamp01((T - 0.6) / 0.35), vs = Math.sign(d.spin || 1);
    const R = Math.random;
    switch (r.kind) {
      case 'melma': {
        // si gonfia e scoppia in una pozza
        const g = T < 0.14 ? 1 + 0.35 * easeOutQuad(T / 0.14) : 1.35 * (1 - easeOutCubic((T - 0.14) / 0.22) * 0.95);
        const l = (T < 0.14 ? 1 + 0.2 * (T / 0.14) : 1.2 + easeOutCubic((T - 0.14) / 0.25) * 0.2) * (1 - easeInQuad((T - 0.3) / 0.35)) + 0.001;
        r.root.scale.set(s0 * l, s0 * Math.max(0.03, g), s0 * l);
        if (T > 0.14 && !d.colpo) {
          d.colpo = true;
          this.segna('schizzo', D.color, p.x, p.z, 1.7, 1);
          for (let i = 0; i < (this.h.lowFx() ? 6 : 14); i++) {
            const a = R() * Math.PI * 2, v = 1.5 + R() * 2.5;
            this.h.spark(p.x, 0.3, p.z, Math.cos(a) * v, 2 + R() * 2.5, Math.sin(a) * v, 0.6, 0.09 + R() * 0.08, this.c(D.color), 10);
          }
        }
        return true;
      }
      case 'fantasma': {
        // si allunga verso l'alto e si sfila via
        const s = easeInOutSine(T / 0.7);
        p.y = s * 1.6;
        r.root.scale.set(s0 * (1 - s) + 0.001, s0 * (1 + s * 0.7), s0 * (1 - s) + 0.001);
        r.root.rotation.y += dt * 9 * s;
        if (R() < 0.6) this.h.spark(p.x + (R() - 0.5) * 0.6, 0.4 + R() * 1.2, p.z + (R() - 0.5) * 0.6, 0, 1.3, 0, 0.6, 0.06, this.c(D.color), -0.5);
        return true;
      }
      case 'volante':
        // perde quota avvitandosi, sbatte e rimbalza
        r.root.rotation.y += dt * 14 * (1 - q) * vs;
        b.position.y = Math.max(0.12, r.hover * (1 - e) + (q >= 1 ? Math.sin(clamp01((T - 0.36) / 0.2) * Math.PI) * 0.22 : 0));
        b.rotation.z = e * 2.4 * vs;
        if (r.wings) (r.wings[0].rotation.z = -0.9 * e + Math.sin(T * 40) * 0.5 * (1 - q)), (r.wings[1].rotation.z = 0.9 * e + Math.sin(T * 47) * 0.5 * (1 - q));
        break;
      case 'ragno':
        // si ribalta e le zampe si chiudono
        p.y = Math.sin(q * Math.PI) * (0.5 + d.lift);
        b.rotation.z = easeOutQuad(q) * Math.PI * vs;
        b.position.y = q * 0.55;
        if (r.extraLegs) for (let i = 0; i < r.extraLegs.length; i++) r.extraLegs[i].rotation.z = (i < 4 ? 1 : -1) * easeOutCubic((T - 0.2) / 0.3) * 0.9 + Math.sin(T * 50 + i) * 0.12 * (1 - giu);
        break;
      case 'quadrupede':
        // le zampe cedono e scivola su un fianco
        r.root.rotation.y += d.spin * 0.35 * dt * via;
        p.y = Math.sin(q * Math.PI) * d.lift;
        b.rotation.z = e * 1.5 * vs;
        b.position.y = e * r.height * 0.18;
        if (r.extraLegs) for (let i = 0; i < r.extraLegs.length; i++) r.extraLegs[i].rotation.x = (i < 2 ? -0.7 : 0.7) * e;
        if (r.jaw) r.jaw.rotation.x = 0.5 * e;
        break;
      default:
        if (PESANTI.has(D.shape)) {
          // cade in ginocchio, resta un istante, poi giù di faccia
          const a = easeOutQuad(T / 0.2), g = easeInQuad((T - 0.3) / 0.28);
          p.y = -a * r.height * 0.16 * s0;
          if (r.legL) r.legL.rotation.x = a * 1.1;
          if (r.legR) r.legR.rotation.x = a * 1.1;
          b.rotation.x = a * 0.18 + g * 1.25;
          if (r.armL) r.armL.rotation.x = 0.3 * a - g * 1.4;
          if (r.armR) r.armR.rotation.x = 0.3 * a - g * 1.1;
          if (g >= 1 && !d.colpo) {
            d.colpo = true;
            const fx = Math.sin(r.root.rotation.y), fz = Math.cos(r.root.rotation.y);
            this.h.tonfo(p.x + fx * 0.9, p.z + fz * 0.9, fx, fz, 0.5, D.accent);
          }
        } else {
          // scagliato via di schiena, rimbalza
          r.root.rotation.y += d.spin * 0.4 * dt * via;
          const rim = T > 0.36 && T < 0.54 ? Math.sin(((T - 0.36) / 0.18) * Math.PI) : 0;
          p.y = Math.sin(q * Math.PI) * d.lift + rim * 0.14;
          b.rotation.x = -e * 1.5 + rim * 0.2;
          if (r.legL) r.legL.rotation.x = -0.9 * Math.sin(q * Math.PI) - 0.2 * e;
          if (r.legR) r.legR.rotation.x = -0.5 * Math.sin(q * Math.PI);
          if (r.armL) (r.armL.rotation.x = -2.2 * e), (r.armL.rotation.z = -0.7 * e);
          if (r.armR) (r.armR.rotation.x = -1.7 * e), (r.armR.rotation.z = 0.8 * e);
        }
    }
    if (q >= 1 && !d.colpo && !PESANTI.has(D.shape)) (d.colpo = true), this.polvere(p.x, p.z, 0.4, 7);
    if (giu > 0) {
      p.y = Math.min(0, p.y) - dt * 1.1;
      r.root.scale.setScalar(Math.max(0.001, s0 * (1 - easeInQuad(giu))));
    }
    return true;
  }

  /** tre sussulti sempre più bassi con la testa al cielo, poi crolla, spacca il terreno e si spegne */
  private muoreBoss(d: Morte, colore: string, dt: number): boolean {
    const r = d.rig, b = r.body, p = r.root.position, T = d.t, R = Math.random, c = this.c(colore);
    const inPiedi = r.kind === 'umano';
    if (T < 0.9) {
      const q = T / 0.9, a = Math.abs(Math.sin(q * Math.PI * 3));
      b.rotation.x = -0.32 * a * (1 - q * 0.4);
      b.rotation.z = Math.sin(q * Math.PI * 6) * 0.12;
      if (r.head) r.head.rotation.x = -0.4 * a;
      if (r.jaw) r.jaw.rotation.x = 0.7 * a;
      if (r.armL) r.armL.rotation.x = -0.9 * a;
      if (r.armR) r.armR.rotation.x = -0.7 * a;
      if (R() < 0.5) this.h.spark(p.x + (R() - 0.5) * 1.6, 0.4 + R() * r.height * 0.8, p.z + (R() - 0.5) * 1.6, 0, 1.2 + R(), 0, 0.7, 0.09, c, -0.5);
      return true;
    }
    const q = clamp01((T - 0.9) / 0.42), e = easeInQuad(q);
    b.rotation.x = e * (inPiedi ? 1.35 : 0.15);
    b.rotation.z = e * (inPiedi ? 0.15 : 1.35);
    if (r.armL) r.armL.rotation.x = -1.5 * e;
    if (r.armR) r.armR.rotation.x = -1.2 * e;
    if (r.extraLegs) for (let i = 0; i < r.extraLegs.length; i++) r.extraLegs[i].rotation.x = e * (i % 2 ? 0.8 : -0.6);
    if (q >= 1 && !d.colpo) {
      d.colpo = true;
      const l = inPiedi ? 1.4 : 0.4, fx = Math.sin(r.root.rotation.y), fz = Math.cos(r.root.rotation.y);
      this.h.shake(0.3);
      this.h.fx.scena(d.def!, true, 'morte', p.x, p.z);
      this.h.tonfo(p.x + fx * l, p.z + fz * l, fx, fz, 1, colore);
      this.polvere(p.x + fx * l, p.z + fz * l, 1.6, 26);
    }
    if (T > 1.5) {
      p.y -= dt * 1.7;
      r.root.scale.setScalar(Math.max(0.001, d.s0! * (1 - easeInQuad((T - 1.5) / 0.6))));
      if (R() < 0.8) this.h.spark(p.x + (R() - 0.5) * 2, 0.2 + R(), p.z + (R() - 0.5) * 2, 0, 2 + R() * 1.5, 0, 0.7, 0.07 + R() * 0.06, c, -0.6);
    }
    return true;
  }

  // ───────────────────────── segni a schermo ─────────────────────────

  private segna(tipo: Segno, colore: string, x: number, z: number, r: number, verso: number) {
    let s = this.segni[0];
    for (const o of this.segni) if (o.t / o.max > s.t / s.max) s = o;
    s.riga = RIGHE.indexOf(tipo);
    s.t = 0;
    s.max = 0.26;
    s.ang = 0.14 * verso;
    (s.m.material as THREE.MeshBasicMaterial).color.set(colore);
    s.m.position.set(x, 0.75, z);
    s.m.scale.setScalar(r);
    s.m.visible = true;
  }

  frame(dt: number) {
    this.giro++;
    if (this.giro - this.potatura > 240) {
      this.potatura = this.giro;
      for (const [id, s] of this.stati) if (this.giro - s.visto > 200) this.stati.delete(id);
    }
    for (const s of this.segni) {
      if (!s.m.visible) continue;
      s.t += dt;
      const q = s.t / s.max;
      if (q >= 1) {
        s.m.visible = false;
        continue;
      }
      s.m.geometry = cella(s.riga, q < 0.16 ? 0 : q < 0.42 ? 1 : q < 0.74 ? 2 : 3);
      (s.m.material as THREE.MeshBasicMaterial).opacity = q < 0.7 ? 1 : 1 - (q - 0.7) / 0.3;
      s.m.quaternion.copy(this.h.camera().quaternion).multiply(this.q.setFromAxisAngle(this.asse, s.ang));
    }
  }
}
