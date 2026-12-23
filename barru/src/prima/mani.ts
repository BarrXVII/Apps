// Le mani dell'eroe viste da lui: l'arma che impugna davvero, la sinistra che carica le magie,
// i colpi della combo. Stanno attaccate alla camera, piccole e vicine,
// così non entrano mai nei muri.
import * as THREE from 'three';
import type { HeroSlot, Unit } from '../game/combat';
import { heroById, skinOf } from '../game/heroes';
import { glowTex } from '../render/fxtex';
import { Kit, buildWeapon } from '../render/models';
import { POLSO, mano, puntaIndice, type Presa } from './mano';
import { occhi } from './occhi';
import { FORMA, type P, type Segno } from './rune';
import { canna, carico } from './modelli';
import type { Carico } from '../game/quests';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SU = V(0, 1, 0);
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const esci = (k: number) => 1 - (1 - k) ** 3;
const entra = (k: number) => k * k * k;
const morbido = (k: number) => k * k * (3 - 2 * k);
/** i tre colpi della combo: traverso, rovescio, dall'alto */
const COLPI: [number, number][] = [[-0.86, -0.5], [0.95, 0.2], [-0.12, -1]];
const SCIA = 14;
/** punti della scia lasciata dall'indice */
const RUNA = 72;
/** `n` punti a distanza uguale lungo una linea spezzata, fino a `fino` (0..1) */
function passo(p: P[], n: number, fino = 1): P[] {
  const l = [0];
  for (let i = 1; i < p.length; i++) l.push(l[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const tot = l[l.length - 1] * fino, out: P[] = [];
  for (let i = 0, j = 1; i < n; i++) {
    const d = (tot * i) / (n - 1);
    while (j < p.length - 1 && l[j] < d) j++;
    const a = p[j - 1], b = p[j] ?? a, k = b === a ? 0 : Math.min(1, (d - l[j - 1]) / (l[j] - l[j - 1] || 1));
    out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
  }
  return out;
}
/** quanta parte della forma è tracciata: `q` lati finiti più `k` del successivo */
function avanzata(s: Segno, lati: number, q: number, k: number) {
  if (lati === 1) return k;
  const f = FORMA[s], l = f.slice(1).map((a, i) => Math.hypot((a[0] - f[i][0]) * 0.6, (a[1] - f[i][1]) * 0.52)), tot = l.reduce((a, b) => a + b, 0);
  return (l.slice(0, q).reduce((a, b) => a + b, 0) + l[q] * k) / tot;
}
/** dove sta la mano rispetto al manico, e la mano che indica */
const IMPUGNA: [number, number, number] = [0.066, 0, 0.046];
const INDICA: Presa = { dita: [0.05, 0.8, 0.86, 0.9], pollice: 0.95 };
type Modo = 'taglio' | 'affondo' | 'arco' | 'magia' | 'pugni';
const MODO: Record<string, Modo> = { fendente: 'taglio', schianto: 'taglio', affondo: 'affondo', tiro: 'arco', incanto: 'magia', artiglio: 'pugni' };

export class Mani {
  readonly gruppo = new THREE.Group();
  private destra = new THREE.Group();
  private sinistra = new THREE.Group();
  private bracD = new THREE.Group();
  private bracS = new THREE.Group();
  private palla: THREE.Sprite;
  private nucleo: THREE.Sprite;
  private scia: THREE.Mesh;
  private tracce: { a: THREE.Vector3; b: THREE.Vector3; t: number }[] = [];
  private chiave = '';
  private armaG: THREE.Object3D | null = null;
  private modo: Modo = 'taglio';
  private lungo = 1;
  private prima = 99;
  private verso: [number, number] = COLPI[0];
  private colore = new THREE.Color('#ffb35a');
  private pos = V(0.3, -0.3, -0.6);
  private punta = V(-0.1, 1, -0.3).normalize();
  private posS = V(-0.3, -0.5, -0.5);
  private luceS = 0;
  /** la mano che indica, al posto del palmo mentre si traccia */
  private indice = new THREE.Group();
  /** il segno che l'eroe sta tracciando: poi vola in avanti e parte la magia (`fine`) */
  private runa: { p: P[]; s: Segno; colore: THREE.Color; t: number; fine: (() => void) | null } | null = null;
  private scrive = false;
  private nastro: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private oscilla = { x: 0, y: 0, yaw: occhi.yaw, pitch: 0 };

  constructor() {
    const alone = (c: string) => {
      const m = new THREE.SpriteMaterial({ map: glowTex(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
      m.userData.steady = true;
      return new THREE.Sprite(m);
    };
    this.palla = alone('#ffffff');
    this.nucleo = alone('#ffffff');
    const g = new THREE.BufferGeometry();
    for (const n of ['position', 'color']) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(SCIA * 6), 3).setUsage(THREE.DynamicDrawUsage));
    const idx: number[] = [];
    for (let i = 0; i < SCIA - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setIndex(idx);
    const m = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
    m.userData.steady = true;
    this.scia = new THREE.Mesh(g, m);
    this.scia.frustumCulled = false;
    this.scia.renderOrder = 8;
    const rg = new THREE.BufferGeometry(), ri: number[] = [], lato = new Float32Array(RUNA * 4);
    for (let i = 0; i < RUNA; i++) lato.set([i / (RUNA - 1), -1, i / (RUNA - 1), 1], i * 4);
    for (let i = 0; i < RUNA - 1; i++) ri.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RUNA * 6), 3).setUsage(THREE.DynamicDrawUsage));
    rg.setAttribute('lato', new THREE.BufferAttribute(lato, 2));
    rg.setIndex(ri);
    const rm = new THREE.ShaderMaterial({
      uniforms: { uC: { value: new THREE.Color() }, uO: { value: 1 }, uT: { value: 0 } },
      vertexShader: 'attribute vec2 lato; varying vec2 vL; void main(){ vL = lato; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // anima bianca, alone colorato e un guizzo che scorre lungo il tratto
      fragmentShader: 'varying vec2 vL; uniform vec3 uC; uniform float uO, uT; void main(){ float d = abs(vL.y); float capo = smoothstep(0.0, 0.04, vL.x) * smoothstep(1.0, 0.985, vL.x); float g = 0.75 + 0.25 * sin(vL.x * 38.0 - uT * 16.0); float alone = pow(1.0 - d, 2.2) * g; float anima = smoothstep(0.3, 0.1, d); gl_FragColor = vec4(uC * alone * 1.5 + mix(uC, vec3(1.0), 0.75) * anima, 1.0) * uO * capo; }',
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    });
    rm.userData.steady = true;
    this.nastro = new THREE.Mesh(rg, rm);
    this.nastro.frustumCulled = this.nastro.visible = false;
    this.nastro.renderOrder = 9;
    // tutto in piccolo e vicino: stessa grandezza a schermo, ma dentro lo spazio libero attorno all'eroe
    this.gruppo.scale.setScalar(0.42);
    this.gruppo.add(this.destra, this.sinistra, this.bracD, this.bracS, this.palla, this.nucleo, this.scia, this.indice, this.nastro, this.aperta, this.peso, this.canna.g);
    this.canna.g.visible = this.peso.visible = false;
  }

  /** L'eroe traccia il segno con l'indice; `fine` lancia la magia quando il segno è completo. */
  traccia(s: Segno, colore: string, fine: () => void) {
    this.runa = { p: passo(FORMA[s], RUNA).map(([x, y]): P => [-0.17 + (x - 0.5) * 0.6, 0.07 - (y - 0.5) * 0.52]), s, colore: new THREE.Color(colore), t: 0, fine };
  }
  /** Nelle scene le mani recitano: nome della posa e avanzamento. */
  posa(n: string | null, k: number) {
    this.scenaP = n;
    this.scenaK = k;
  }
  // ───────── carichi e canna da pesca ─────────
  private peso = new THREE.Group();
  private pesoT: Carico | null = null;
  private pesoK = 0;
  private pesoLargo = 0.4;
  private pesoSu = true;
  private lancioT = 9;
  /** Porta qualcosa con due mani: `k` 0 = l'arma va via, 1 = sollevato davanti al petto. */
  carica(t: Carico | null, k: number, su = true) {
    if (t && t !== this.pesoT) {
      this.svuota(this.peso);
      this.peso.add(carico(t));
      this.peso.traverse((o) => ((o.castShadow = false), (o.frustumCulled = false)));
      // le mani si appoggiano dove finisce davvero il carico
      const b = new THREE.Box3();
      this.peso.children[0].traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) m.updateMatrix(), m.geometry.computeBoundingBox(), b.union(m.geometry.boundingBox!.clone().applyMatrix4(m.matrix)); });
      this.pesoLargo = Math.max(Math.abs(b.min.x), b.max.x);
    }
    this.pesoT = t;
    this.pesoK = k;
    this.pesoSu = su;
  }
  lanciato() {
    this.lancioT = 0;
  }
  private canna = canna();
  /** la canna in mano: gesto (nome e avanzamento), quanto si piega, e se si gira il mulinello */
  lenza: { gesto: 'fermo' | 'carica' | 'frusta' | 'tira'; k: number; piega: number; gira: boolean } | null = null;
  /** la punta della canna nel mondo */
  punta3(v: THREE.Vector3) {
    this.canna.punta.updateWorldMatrix(true, false);
    return this.canna.punta.getWorldPosition(v);
  }
  private scenaP: string | null = null;
  private scenaK = 0;
  private aperta = new THREE.Group();
  get occupate() {
    return !!this.runa?.fine;
  }
  smetti() {
    this.runa = null;
  }
  /** Fa avanzare il segno; dà il punto dov'è la punta dell'indice finché la mano sta scrivendo. */
  private scrivi(dt: number, t: number): { dove: THREE.Vector3; sale: boolean } | null {
    const r = this.runa, Z = -0.92, ALZA = 0.15;
    this.nastro.visible = !!r;
    if (!r) return null;
    r.t += dt;
    if (r.t < ALZA) {
      this.nastro.visible = false;
      return { dove: V(r.p[0][0], r.p[0][1], Z), sale: true };
    }
    const lati = r.s === 'cerchio' ? 1 : FORMA[r.s].length - 1, D = r.s === 'cerchio' ? 0.46 : lati * 0.18;
    const u = clamp((r.t - ALZA) / D);
    // la mano rallenta agli angoli e corre nei tratti dritti
    const q = Math.min(lati - 1, Math.floor(u * lati)), k = u * lati - q, f = avanzata(r.s, lati, q, k * 0.35 + morbido(k) * 0.65);
    const pt = passo(r.p, RUNA, Math.max(0.002, f));
    const dopo = r.t - ALZA - D, v = clamp((dopo - 0.1) / 0.45);
    if (dopo > 0.05 && r.fine) {
      const via = r.fine;
      r.fine = null;
      via();
    }
    if (v >= 1) {
      this.runa = null;
      this.nastro.visible = false;
      return null;
    }
    let cx = 0, cy = 0;
    for (const a of pt) (cx += a[0] / RUNA), (cy += a[1] / RUNA);
    // completo: si gonfia, si accende e parte in avanti verso il nemico
    const z = Z - entra(v) * 7, gr = 1 + (dopo > 0 ? 0.13 * Math.sin(clamp(dopo / 0.14) * Math.PI) : 0) + entra(v) * 5, op = (dopo > 0 ? 1.9 : 1.15) * (1 - v);
    const pos = this.nastro.geometry.attributes.position as THREE.BufferAttribute, w = 0.042 * (1 + entra(v) * 3);
    for (let i = 0; i < RUNA; i++) {
      const a = pt[Math.max(0, i - 1)], b = pt[Math.min(RUNA - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (-(b[1] - a[1]) / l) * w, ny = ((b[0] - a[0]) / l) * w, x = cx + (pt[i][0] - cx) * gr, y = cy + (pt[i][1] - cy) * gr;
      pos.setXYZ(i * 2, x - nx, y - ny, z);
      pos.setXYZ(i * 2 + 1, x + nx, y + ny, z);
    }
    pos.needsUpdate = true;
    const un = this.nastro.material.uniforms;
    un.uC.value.copy(r.colore);
    un.uO.value = op;
    un.uT.value = t;
    const e = pt[RUNA - 1];
    return dopo > 0.05 ? null : { dove: V(e[0], e[1], Z), sale: false };
  }

  private svuota(g: THREE.Group) {
    g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      if (!m.geometry.userData.shared) m.geometry.dispose();
    });
    g.clear();
  }

  /** Rifà le mani quando cambia l'eroe, l'aspetto o l'arma. */
  private vesti(s: HeroSlot) {
    const def = heroById(s.def.id), skin = skinOf(def, s.skin), look = s.arma ?? { look: def.weapon, trim: skin.trim, glow: skin.glow };
    for (const g of [this.destra, this.sinistra, this.indice, this.bracD, this.bracS, this.aperta]) this.svuota(g);
    const k = new Kit(), PELLE = def.build === 'golem' || def.build === 'drago' ? skin.main : skin.skin, METALLO = { metal: 0.55, rough: 0.45 };
    const avambraccio = () => {
      const g = new THREE.Group();
      g.add(
        k.loft([{ p: [0, 0, -0.012], w: 0.034, d: 0.027 }, { p: [0, 0, 0.03], w: 0.037, d: 0.03 }, { p: [0, 0, 0.12], w: 0.05, d: 0.044, l: 1.1 }], PELLE, undefined, { seg: 9 }),
        k.loft([{ p: [0, 0, 0.09], w: 0.06, d: 0.054 }, { p: [0, 0, 0.2], w: 0.074, d: 0.066, l: 1.15 }, { p: [0, 0, 0.4], w: 0.086, d: 0.078, l: 0.95 }], skin.second, undefined, { seg: 10 }),
        k.loft([{ p: [0, 0, 0.36], w: 0.092 }, { p: [0, 0, 0.7], w: 0.108, l: 0.9 }, { p: [0, 0, 1.3], w: 0.12, l: 0.6 }], skin.main, undefined, { seg: 9 }),
      );
      for (const [z, r] of [[0.1, 0.066], [0.37, 0.095]]) g.add(k.loft([{ p: [0, 0, z - 0.014], w: r }, { p: [0, 0, z], w: r * 1.07, l: 1.2 }, { p: [0, 0, z + 0.014], w: r }], skin.trim, METALLO, { seg: 10 }));
      return g;
    };
    /** la destra chiusa sul manico (lungo y): il palmo guarda a sinistra, il pollice sta verso la testa dell'arma */
    const pugno = () => {
      const g = new THREE.Group(), m = mano(k, -1, { dita: [1, 1, 1, 1], pollice: 0.9, manico: true }, PELLE);
      m.rotation.z = -Math.PI / 2;
      m.position.set(...IMPUGNA);
      g.add(m);
      return g;
    };
    /** mano aperta col palmo in su, che regge la magia o un carico (il pollice sta all'esterno) */
    const palmo = (q: 1 | -1) => {
      const g = new THREE.Group(), m = mano(k, q, { dita: [0.13, 0.17, 0.21, 0.26], pollice: 0.12, apre: 0.5 }, PELLE);
      m.rotation.z = Math.PI;
      g.add(m);
      return g;
    };
    const stile = STILE[look.look] ?? 'fendente';
    this.modo = MODO[stile];
    const arma = buildWeapon(look);
    // nei modelli la mano è nell'origine e l'arma va verso il basso: qui la punta sta in su
    arma.obj.rotation.x = Math.PI;
    const giro = new THREE.Group();
    giro.add(arma.obj);
    giro.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(giro);
    // le armi lunghissime si accorciano un poco: devono stare nell'inquadratura
    const alta = Math.max(0.2, b.max.y);
    giro.scale.setScalar(Math.min(1, 0.95 / alta));
    this.lungo = Math.min(alta, 0.95);
    this.armaG = giro;
    this.destra.add(giro, pugno());
    this.sinistra.add(palmo(1));
    this.indice.add(mano(k, 1, INDICA, PELLE));
    this.aperta.add(palmo(-1));
    this.bracD.add(avambraccio());
    this.bracS.add(avambraccio());
    this.gruppo.traverse((o) => ((o.castShadow = false), (o.frustumCulled = false)));
  }

  /** `colore` = luce dell'eroe o dell'elemento dell'arma. */
  aggiorna(dt: number, t: number, h: Unit, s: HeroSlot, colore: string, vedi: boolean) {
    this.gruppo.visible = vedi && !h.dead;
    if (!this.gruppo.visible) {
      // mani nascoste (in sella, scene): la magia parte lo stesso
      const via = this.runa?.fine;
      this.runa = null;
      via?.();
      return;
    }
    const ch = `${s.def.id}:${s.skin}:${s.arma?.look ?? ''}:${s.arma?.sagoma ?? ''}:${s.arma?.forge?.lv ?? 0}:${s.arma?.forge?.el ?? ''}`;
    if (ch !== this.chiave) (this.chiave = ch), this.vesti(s);
    this.colore.set(colore);
    // un colpo nuovo: il suo verso è quello della strisciata, o quello solito della combo
    if (h.atkAnim < this.prima) {
      this.verso = COLPI[Math.max(0, (h.combo || 1) - 1) % 3];
      this.tracce = [];
    }
    this.prima = h.atkAnim;

    // riposo: arma in basso a destra; respiro, passi, e un ritardo morbido quando si gira la testa
    const o = this.oscilla, dy = Math.atan2(Math.sin(occhi.yaw - o.yaw), Math.cos(occhi.yaw - o.yaw));
    o.yaw = occhi.yaw;
    o.x += (Math.max(-0.12, Math.min(0.12, dy * 1.6)) - o.x) * Math.min(1, dt * 9);
    o.y += (Math.max(-0.08, Math.min(0.08, (o.pitch - occhi.pitch) * 1.6)) - o.y) * Math.min(1, dt * 9);
    o.pitch = occhi.pitch;
    const c = occhi.cammina, px = Math.sin(occhi.passi) * 0.028 * c + o.x, py = -Math.abs(Math.cos(occhi.passi)) * 0.03 * c + Math.sin(t * 1.7) * 0.006 + o.y;
    const arco = this.modo === 'arco';
    const P = arco ? V(0.2 + px, -0.24 + py, -0.62) : V(0.46 + px, -0.4 + py, -0.68);
    const T = arco ? V(-0.18, 1, -0.12) : V(-0.1, 0.8, -0.62);
    let S = V(-0.34 + px * 0.7, -0.62 + py, -0.6), scatto = 14, luce = 0, taglia = false;

    // ── attacco ──
    const a = h.atkAnim, finale = h.combo === 3, D = finale ? 0.5 : 0.36, W = finale ? 0.1 : 0.05, F = finale ? 0.2 : 0.15;
    if (a < D) {
      const [dx, dy2] = this.verso, forza = finale ? 1.25 : 1;
      if (this.modo === 'taglio' || this.modo === 'pugni') {
        const via = this.modo === 'pugni' ? 0.7 : 1;
        const da = V(0.1 - dx * 0.34 * forza, -0.1 - dy2 * 0.26 * forza, -0.56), al = V(0.06 + dx * 0.4 * forza * via, -0.16 + dy2 * 0.3 * forza * via, -0.62);
        const T0 = V(-dx, -dy2 + 0.25, 0.25), T1 = V(dx * 0.35, dy2 * 0.35 + 0.1, -1), T2 = V(dx, dy2, -0.35);
        if (a < W) P.lerp(da, esci(a / W)), T.lerp(T0, esci(a / W));
        else if (a < F) {
          const k = entra(clamp((a - W) / (F - W))) * 0.35 + clamp((a - W) / (F - W)) * 0.65;
          P.copy(da).lerp(al, k);
          P.z -= Math.sin(k * Math.PI) * 0.22;
          if (k < 0.5) T.copy(T0).lerp(T1, k * 2);
          else T.copy(T1).lerp(T2, k * 2 - 1);
        } else {
          const k = morbido(clamp((a - F) / (D - F)));
          P.lerpVectors(al, P.clone(), k);
          T.lerpVectors(T2, T.clone(), k);
        }
        taglia = a > W * 0.8 && a < F + 0.05;
      } else if (this.modo === 'affondo') {
        const k = a < W ? -esci(a / W) * 0.5 : a < F ? -0.5 + 1.5 * esci((a - W) / (F - W)) : 1 - morbido((a - F) / (D - F));
        T.lerp(V(-0.12, 0.12, -1), clamp(a / W) * (a > F ? 1 - clamp((a - F) / (D - F)) : 1));
        P.add(V(-0.16 * Math.max(0, k), 0.12 * Math.abs(k), -0.42 * k));
        taglia = a > W && a < F + 0.03;
      } else if (arco) {
        // l'arco sale al centro, la corda scatta e la mano sobbalza
        const su = a < F ? esci(a / F) : 1 - morbido((a - F) / (D - F)), colpo = a > W ? Math.exp(-(a - W) * 16) : 0;
        P.add(V(-0.12 * su, 0.14 * su, 0.1 * colpo - 0.06 * su));
        T.lerp(V(0.35, 1, 0.05), su * 0.7);
        S = V(-0.02 + 0.1 * colpo, -0.18 * su - 0.5 * (1 - su), -0.42 + 0.24 * colpo);
        luce = colpo;
      } else {
        const k = a < W ? -esci(a / W) * 0.4 : a < F ? -0.4 + 1.4 * esci((a - W) / (F - W)) : 1 - morbido((a - F) / (D - F));
        P.add(V(-0.14 * Math.max(0, k), 0.1 * k, -0.2 * k));
        T.lerp(V(-0.1, 0.55, -1), clamp(k));
        luce = clamp(k);
      }
      scatto = 60;
    }

    // ── abilità e suprema: la carica cresce nella mano, poi parte in avanti ──
    if (h.cast) {
      const k = clamp(h.cast.t / h.cast.max), sup = h.cast.which === 2;
      this.colore.set(h.cast.color);
      const tr = Math.sin(t * 47) * 0.006 * k;
      S = V(sup ? -0.2 + tr : -0.16 + tr, -0.42 + esci(clamp(k * 2.2)) * (sup ? 0.36 : 0.28), -0.58 + 0.08 * k);
      if (sup) P.lerp(V(0.26 - tr, 0.0, -0.6), esci(clamp(k * 2))), T.lerp(V(-0.75, 0.7, -0.2), esci(clamp(k * 2)));
      else P.add(V(0.06 * k, -0.08 * k, 0.05));
      luce = 0.25 + k * (sup ? 1.5 : 1);
      scatto = 26;
    } else if (h.castAnim < 0.45) {
      const k = h.castAnim / 0.45, via = k < 0.25 ? esci(k / 0.25) : 1 - morbido((k - 0.25) / 0.75);
      S = V(-0.16 + 0.08 * via, -0.3 + 0.16 * via - 0.3 * (1 - via), -0.56 - 0.42 * via);
      if (a >= D) P.add(V(-0.1 * via, 0.1 * via, -0.18 * via)), T.lerp(V(-0.1, 0.2, -1), via * 0.7);
      luce = 1.6 * (1 - k);
      scatto = 45;
    } else if (h.guard > 0) {
      // guardia: l'arma di traverso davanti al viso, la sinistra la sostiene
      P.set(0.24, -0.2 + py, -0.5);
      T.set(-1, 0.32, -0.12);
      S = V(-0.24, -0.16 + py, -0.52);
      scatto = 30;
    } else if (h.roll) {
      P.add(V(0.05, -0.2, 0.1));
      T.lerp(V(-0.9, 0.3, -0.4), 0.8);
      scatto = 24;
    }

    // ── il segno: la mano sinistra lo traccia con l'indice, il braccio intero la accompagna ──
    const dito = this.scrivi(dt, t);
    this.scrive = !!dito || (occhi.segni && !h.cast && h.castAnim >= 0.45 && !h.roll);
    if (this.scrive) {
      if (dito) (S = dito.dove), (scatto = dito.sale ? 24 : 160), (luce = 0.55), this.colore.copy(this.runa!.colore);
      else S = V(-0.27 + px * 0.5, -0.2 + py * 0.6, -0.86);
    }

    // ── scene: le mani recitano ──
    const sp = this.scenaP, sk = this.scenaK;
    let nude = false;
    if (sp === 'a-terra') {
      P.set(0.7, -1.3, -0.5);
      S.set(-0.7, -1.3, -0.5);
      nude = true;
      scatto = 200;
    } else if (sp === 'guarda-mani') {
      // salgono tremando davanti al viso, si girano, si chiudono appena, poi scendono
      const su = esci(clamp(sk * 3)) * (1 - entra(clamp((sk - 0.82) / 0.18))), tr = Math.sin(t * 23) * 0.008, gi = Math.sin(clamp((sk - 0.3) / 0.5) * Math.PI) * 0.05;
      P.set(0.2 + tr + gi, -1.1 + su * 0.98, -0.62);
      S.set(-0.2 - tr - gi, -1.1 + su * 1.0 + tr, -0.6);
      nude = true;
      scatto = 40;
    } else if (sp === 'colpo') {
      const via = clamp(sk / 0.3), dopo = morbido(clamp((sk - 0.45) / 0.55));
      P.set(0.34 - 0.42 * entra(via), 0.2 - 0.5 * entra(via) - 0.1 * dopo, -0.55 - 0.2 * Math.sin(via * Math.PI));
      T.set(-0.2 - 0.4 * via, 1 - 1.2 * entra(via), 0.4 - 1.5 * entra(via));
      taglia = via > 0.2 && via < 1;
      scatto = 70;
    }
    // ── un carico in braccio: prima l'arma va via, poi le due mani lo stringono ai fianchi e lo alzano ──
    this.lancioT += dt;
    const pt = this.pesoT, pk = this.pesoK;
    this.peso.visible = false;
    if (pt) {
      const via = this.pesoSu ? clamp(pk / 0.3) : 1, giu = clamp((pk - 0.3) / 0.22), alza = morbido(clamp((pk - 0.52) / 0.48));
      if (via < 1) P.lerp(V(0.75, -1.35, -0.4), entra(via)), T.lerp(V(0.5, 1, 0.4), via), (S = V(-0.4, -0.8, -0.6)), (scatto = 30);
      else {
        const lar = this.pesoLargo * (pt === 'botte' ? 1.02 : pt === 'pietre' ? 0.74 : 1.12) + (pt === 'cassa' ? 0.07 : pt === 'botte' ? 0.035 : -0.02) + 0.12 * (1 - giu), y = -1.25 + 0.72 * alza + py * 1.4 + Math.sin(alza * Math.PI) * 0.05, z = -1.02;
        const sopra = pt === 'cassa' ? 0.2 : 0.06;
        P.set(lar + px, y + sopra, z + 0.1);
        S.set(-lar + px, y + sopra, z + 0.1);
        nude = true;
        scatto = 45;
        this.peso.visible = pk >= 0.52 || !this.pesoSu;
        this.peso.scale.setScalar(pt === 'botte' ? 1.02 : 1.12);
        this.peso.position.set(px, y - 0.36, z - 0.04);
        this.peso.rotation.set(0.1 + py * 0.5, px * 0.6, px * 0.35);
      }
    } else if (this.lancioT < 0.42) {
      // dopo il lancio le due mani restano tese in avanti e poi tornano
      const k = this.lancioT / 0.42, f = k < 0.3 ? esci(k / 0.3) : 1 - morbido((k - 0.3) / 0.7);
      P.set(0.25, -0.5 + 0.35 * f, -0.75 - 0.35 * f);
      S.set(-0.25, -0.5 + 0.35 * f, -0.75 - 0.35 * f);
      nude = true;
      scatto = 50;
    }
    // ── la canna: carica dietro la spalla, frustata in avanti, poi si aspetta o si tira ──
    const ln = this.lenza;
    this.canna.g.visible = !!ln && !pt;
    if (ln) {
      const k = ln.k, g = ln.gesto;
      P.set(0.34 + px * 0.5, -0.4 + py * 0.6, -0.72);
      T.set(-0.12, 0.72, -0.8);
      S = V(-0.02, -0.52 + py * 0.6, -0.6);
      if (g === 'carica') P.lerp(V(0.5, -0.12, -0.42), esci(k)), T.lerp(V(0.35, 0.9, 0.55), esci(k)), (S = V(-0.3, -0.45, -0.62));
      else if (g === 'frusta') {
        const f = esci(clamp(k * 1.6));
        P.lerpVectors(V(0.5, -0.12, -0.42), V(0.3, -0.34, -0.86), f);
        T.lerpVectors(V(0.35, 0.9, 0.55), V(-0.1, 0.35, -1), f);
        scatto = 60;
      } else if (g === 'tira') P.add(V(-0.03 + Math.sin(t * 29) * 0.006 * ln.piega, 0.1 * ln.piega, 0.12 * ln.piega)), T.lerp(V(-0.05, 1, -0.32), 0.75 * ln.piega);
      if (ln.gira) S.add(V(Math.cos(t * 15) * 0.035, Math.sin(t * 15) * 0.045, 0)), (this.canna.mulinello.rotation.x = t * 15);
      this.canna.piega(ln.piega * 0.55 + (g === 'carica' ? 0.12 : g === 'frusta' ? -0.25 * Math.sin(clamp(k) * Math.PI) : 0), Math.sin(t * 9) * 0.05 * ln.piega);
      luce = 0;
    }
    this.aperta.visible = nude;
    this.destra.visible = !nude;

    const m = 1 - Math.exp(-dt * scatto);
    this.pos.lerp(P, m);
    this.punta.lerp(T.normalize(), m).normalize();
    this.posS.lerp(S, m);
    this.destra.position.copy(this.pos);
    this.destra.quaternion.setFromUnitVectors(SU, this.punta);
    if (this.armaG) this.armaG.visible = !ln;
    if (ln) this.canna.g.position.copy(this.destra.position), this.canna.g.quaternion.copy(this.destra.quaternion);
    this.indice.visible = this.scrive;
    this.sinistra.visible = !this.scrive;
    const gomito = V(-0.6, -1.05, 0.1);
    let polso = this.posS;
    if (this.scrive) {
      // la spalla è ferma, il gomito segue a metà strada, il polso si piega solo un poco
      gomito.set(-0.5 + this.posS.x * 0.3, -0.72 + this.posS.y * 0.42, -0.02);
      const asse = this.posS.clone().sub(gomito).normalize().multiplyScalar(0.75).add(V(0.06, 0, -0.7)).normalize();
      this.indice.quaternion.setFromUnitVectors(V(0, 0, -1), asse);
      this.indice.rotateZ(-0.25 - this.posS.x * 0.5);
      polso = this.posS.clone().sub(puntaIndice(INDICA).applyQuaternion(this.indice.quaternion));
      this.indice.position.copy(polso);
      polso.add(POLSO.clone().applyQuaternion(this.indice.quaternion));
    }
    this.sinistra.position.copy(this.posS);
    this.sinistra.rotation.set(0.35, -0.35, -0.2);
    if (nude) {
      // i palmi verso il viso, con le dita in su
      const g = 1.05 + Math.sin(sk * 9) * 0.12;
      this.sinistra.rotation.set(g, -0.25 + Math.sin(sk * 5) * 0.2, 0.18);
      this.aperta.rotation.set(g, 0.25 - Math.sin(sk * 5) * 0.2, -0.18);
      this.aperta.position.copy(this.pos);
      if (pt || this.lancioT < 0.42) {
        // i palmi stringono i fianchi del carico
        this.sinistra.rotation.set(0.42, -0.32, -1.02);
        this.aperta.rotation.set(0.42, 0.32, 1.02);
      }
    }
    // l'avambraccio parte dal polso, non dal centro della mano
    if (!this.scrive) polso = this.posS.clone().add(POLSO.clone().applyQuaternion(this.sinistra.quaternion));
    const polsoD = nude ? this.pos.clone().add(POLSO.clone().applyQuaternion(this.aperta.quaternion)) : this.pos.clone().add(V(...IMPUGNA).add(POLSO).applyQuaternion(this.destra.quaternion));
    this.braccio(this.bracD, polsoD, V(0.62, -0.95, 0.1));
    this.braccio(this.bracS, polso, nude ? (pt ? V(-0.6, -1.5, 0.1) : V(-0.4, -1.3, -0.3)) : gomito);
    if (nude) this.braccio(this.bracD, polsoD, pt ? V(0.6, -1.5, 0.1) : V(0.4, -1.3, -0.3));

    this.luceS += (luce - this.luceS) * Math.min(1, dt * 20);
    const base = arco || this.modo === 'magia' ? this.pos.clone().addScaledVector(this.punta, this.modo === 'magia' && !h.cast && h.castAnim > 0.45 ? this.lungo : 0) : null;
    const dove = dito ? this.posS.clone() : h.cast || h.castAnim < 0.45 || !base ? this.posS.clone().add(V(0, 0.13, -0.04)) : base;
    const r = this.luceS * (dito ? 0.24 : 1) * (0.34 + Math.sin(t * 31) * 0.03);
    for (const [sp, q, op] of [[this.palla, 1, 0.75], [this.nucleo, 0.42, 1]] as const) {
      sp.visible = this.luceS > 0.03;
      sp.position.copy(dove);
      sp.scale.setScalar(Math.max(0.001, r * q));
      sp.material.opacity = op * clamp(this.luceS);
      if (q === 1) sp.material.color.copy(this.colore);
    }
    this.striscia(dt, taglia);
  }

  private braccio(g: THREE.Group, mano: THREE.Vector3, gomito: THREE.Vector3) {
    g.position.copy(mano);
    // l'asse +z dell'avambraccio va verso il gomito
    g.quaternion.setFromUnitVectors(V(0, 0, 1), gomito.clone().sub(mano).normalize());
  }

  /** La scia della lama: un nastro acceso che segue la punta e si spegne. */
  private striscia(dt: number, taglia: boolean) {
    for (const q of this.tracce) q.t += dt;
    this.tracce = this.tracce.filter((q) => q.t < 0.16);
    if (taglia && dt > 0) {
      this.tracce.push({ a: this.pos.clone().addScaledVector(this.punta, this.lungo * 0.45), b: this.pos.clone().addScaledVector(this.punta, this.lungo * 1.08), t: 0 });
      if (this.tracce.length > SCIA) this.tracce.shift();
    }
    const n = this.tracce.length;
    this.scia.visible = n > 1;
    if (n < 2) return;
    const p = this.scia.geometry.attributes.position as THREE.BufferAttribute, c = this.scia.geometry.attributes.color as THREE.BufferAttribute;
    this.tracce.forEach((q, i) => {
      const k = (1 - q.t / 0.16) * (i / (n - 1));
      p.setXYZ(i * 2, q.a.x, q.a.y, q.a.z);
      p.setXYZ(i * 2 + 1, q.b.x, q.b.y, q.b.z);
      c.setXYZ(i * 2, this.colore.r * k * 0.15, this.colore.g * k * 0.15, this.colore.b * k * 0.15);
      c.setXYZ(i * 2 + 1, (this.colore.r + 0.4) * k, (this.colore.g + 0.4) * k, (this.colore.b + 0.4) * k);
    });
    p.needsUpdate = c.needsUpdate = true;
    this.scia.geometry.setDrawRange(0, (n - 1) * 6);
  }
}
const STILE: Record<string, string> = {
  martello: 'schianto', serratura: 'schianto', arco: 'tiro', 'spada-scudo': 'fendente', 'bastone-fiori': 'incanto', pugnali: 'artiglio', 'bastone-vento': 'incanto',
  pugni: 'artiglio', lancia: 'affondo', chiave: 'fendente', 'mazza-sacra': 'schianto', falce: 'fendente', 'bastone-ghiaccio': 'incanto', katana: 'fendente',
  padella: 'schianto', 'scettro-ossa': 'incanto', globo: 'incanto', artigli: 'artiglio', tridente: 'affondo', ascia: 'schianto', liuto: 'incanto', balestra: 'tiro', ventaglio: 'fendente', nessuna: 'artiglio',
};
export const mani = new Mani();
