// Modelli low-poly costruiti con forme semplici: eroi (con skin), mostri, boss ed evocazioni.
import { sagomaArma } from './armi-avamposti';
import type { Sagoma } from '../game/armi-avamposti';
import * as THREE from 'three';
import { buildGranchio } from './granchio';
import { morbida, retroSnap } from './retro';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { METAL, buildHuman } from './umani';
import { creatura } from './mostri';
import { batti, type Viso } from './viso';
import { berretto } from './berretto';
import { offhand, weapon } from './armi';
import { buildDragon, buildGolem } from './bestie';
import { torretta } from './mostri3';
import { loft, onProfile, sheet, type LoftOpts, type Profile, type Ring, type V3 } from './forme-corpi';
import type { HeroDef, Skin, Weapon } from '../game/heroes';
import type { EnemyDef } from '../game/enemies';
import type { GearDef } from '../game/gear';
import { canale, passoAttore, type Attore } from './recita';
import { swing, recoilCurve, easeOutCubic, easeOutQuad, easeInQuad, easeInOutSine, backOut, clamp01 } from './motion';

export interface Rig {
  root: THREE.Group;
  body: THREE.Group;
  legL?: THREE.Object3D;
  legR?: THREE.Object3D;
  armL?: THREE.Object3D;
  armR?: THREE.Object3D;
  head?: THREE.Object3D;
  wings?: THREE.Object3D[];
  extraLegs?: THREE.Object3D[];
  mats: THREE.MeshStandardMaterial[];
  height: number;
  hover: number;
  kind: 'umano' | 'quadrupede' | 'melma' | 'volante' | 'ragno' | 'torretta' | 'fantasma';
  /** mandibola che si apre (morso, risata, ringhio) */
  jaw?: THREE.Object3D;
  /** mantelli, stracci e catene che ondeggiano col movimento */
  sway?: THREE.Object3D[];
  /** segmenti di coda che scodinzolano */
  wag?: THREE.Object3D[];
  /** gruppi che ruotano su sé stessi (rune, bolle, braci) */
  spin?: THREE.Object3D[];
  /** materiali luminosi che pulsano */
  pulse?: THREE.MeshStandardMaterial[];
  /** stile dell'attacco */
  style?: AttackStyle;
  /** punta dell'arma nello spazio del braccio destro: da qui parte la scia dei colpi */
  tip?: THREE.Vector3;
  /**
   * armi lunghe (bastoni, lance, falci): l'oggetto in mano, quanto è lungo il calcio, la punta nelle
   * sue coordinate e l'altezza della spalla. `su` 1 = testa in alto, 0 = puntata al bersaglio;
   * `tot` = angolo dell'arma rispetto al busto (-π in piedi, -π/2 dritta davanti).
   */
  asta?: { o: THREE.Object3D; calcio: number; punta: THREE.Vector3; spalla: number; su: number; tot: number };
  /** quello che ha in mano e che si può posare (non guanti e artigli): in barca sta sul fondo */
  mani?: THREE.Object3D[];
  /** peso (1 = un eroe): chi pesa parte e si ferma piano, chi è leggero scatta */
  mass?: number;
  /** faccia di dolore (occhi strizzati, bocca aperta): si vede per un attimo quando viene colpito */
  pain?: THREE.Object3D;
  /** il viso che si muove: palpebre, sguardo, sopracciglia, bocca (render/viso.ts) */
  viso?: Viso;
  /** chi recita una mossa a chiavi o torna a molla da un colpo (render/recita.ts) */
  att?: Attore;
  /** i suoi colpi base sono tutti mosse a chiavi */
  recitaColpi?: boolean;
  /** in partita la camera sta in alto: la testa si alza di tanto così e il viso si vede dritto (radianti) */
  insu?: number;
}

export type AttackStyle = 'fendente' | 'affondo' | 'tiro' | 'incanto' | 'schianto' | 'morso' | 'artiglio';

/**
 * Scatola con gli spigoli smussati: 24 vertici, 44 triangoli. Con l'ombreggiatura piatta lo
 * smusso dà ai pezzi un bordo di luce (non sembrano più mattoncini incollati) e le normali
 * morbide fanno gonfiare il contorno scuro senza crepe sugli angoli.
 */
function chamferBox(w: number, h: number, d: number, c: number): THREE.BufferGeometry {
  const hx = w / 2, hy = h / 2, hz = d / 2;
  const pos: number[] = [];
  // per ogni angolo tre vertici: sulla faccia x, sulla faccia y e sulla faccia z
  const vi = (sx: number, sy: number, sz: number, axis: number) => ((((sx > 0 ? 1 : 0) * 2 + (sy > 0 ? 1 : 0)) * 2 + (sz > 0 ? 1 : 0)) * 3 + axis);
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      for (const sz of [-1, 1]) {
        pos.push(sx * hx, sy * (hy - c), sz * (hz - c));
        pos.push(sx * (hx - c), sy * hy, sz * (hz - c));
        pos.push(sx * (hx - c), sy * (hy - c), sz * hz);
      }
  const polys: number[][] = [];
  const S = [-1, 1];
  const corner = (a: number, sa: number, b: number, sb: number, cc: number, sc: number, axis: number) => {
    const v = [0, 0, 0];
    v[a] = sa;
    v[b] = sb;
    v[cc] = sc;
    return vi(v[0], v[1], v[2], axis);
  };
  for (let a = 0; a < 3; a++) {
    const b = (a + 1) % 3, cc = (a + 2) % 3;
    for (const sa of S) polys.push([corner(a, sa, b, -1, cc, -1, a), corner(a, sa, b, 1, cc, -1, a), corner(a, sa, b, 1, cc, 1, a), corner(a, sa, b, -1, cc, 1, a)]);
    // spigoli paralleli all'asse a
    for (const sb of S) for (const sc of S) polys.push([corner(a, -1, b, sb, cc, sc, b), corner(a, -1, b, sb, cc, sc, cc), corner(a, 1, b, sb, cc, sc, cc), corner(a, 1, b, sb, cc, sc, b)]);
  }
  for (const sx of S) for (const sy of S) for (const sz of S) polys.push([vi(sx, sy, sz, 0), vi(sx, sy, sz, 1), vi(sx, sy, sz, 2)]);
  const idx: number[] = [];
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (const p of polys)
    for (let i = 1; i < p.length - 1; i++) {
      let t = [p[0], p[i], p[i + 1]];
      A.fromArray(pos, t[0] * 3);
      B.fromArray(pos, t[1] * 3);
      C.fromArray(pos, t[2] * 3);
      const n = B.clone().sub(A).cross(C.clone().sub(A));
      // solido convesso centrato nell'origine: la normale deve puntare verso l'esterno
      if (n.dot(A.add(B).add(C)) < 0) t = [t[0], t[2], t[1]];
      idx.push(...t);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

class Kit {
  mats: THREE.MeshStandardMaterial[] = [];
  private cache = new Map<string, THREE.MeshStandardMaterial>();
  mat(color: string, o: { emissive?: string; ei?: number; opacity?: number; rough?: number; metal?: number; vc?: boolean; /** pelle morbida: niente facce piatte (vedi `morbida` in retro.ts) */ liscio?: boolean } = {}) {
    const key = `${color}|${o.emissive ?? ''}|${o.ei ?? 0}|${o.opacity ?? 1}|${o.rough ?? 0.8}|${o.metal ?? 0}|${o.vc ? 1 : 0}`;
    let m = this.cache.get(key);
    if (!m) {
      m = new THREE.MeshStandardMaterial({
        color,
        roughness: o.rough ?? 0.8,
        metalness: o.metal ?? 0,
        flatShading: true,
        emissive: new THREE.Color(o.emissive ?? '#000000'),
        emissiveIntensity: o.ei ?? 1,
        transparent: (o.opacity ?? 1) < 1,
        opacity: o.opacity ?? 1,
        vertexColors: !!o.vc,
      });
      m.userData.baseEmissive = m.emissive.clone();
      m.userData.baseEI = m.emissiveIntensity;
      this.cache.set(key, m);
      this.mats.push(m);
    }
    return m;
  }
  mesh(geo: THREE.BufferGeometry, color: string, o?: Parameters<Kit['mat']>[1]) {
    const m = new THREE.Mesh(geo, this.mat(color, o));
    if (o?.liscio) morbida(geo);
    m.castShadow = true;
    return m;
  }
  /** una forma scolpita (render/forme.ts): i colori stanno nei vertici */
  geo(g: THREE.BufferGeometry, o?: Parameters<Kit['mat']>[1]) {
    return this.mesh(g, '#ffffff', { ...o, vc: true });
  }
  /** volume continuo e rastremato che passa per una serie di anelli */
  loft(rings: readonly Ring[], color: string, o?: Parameters<Kit['mat']>[1], l?: LoftOpts) {
    return this.geo(loft(rings, color, l), o);
  }
  /** contatore dei pezzi: dà a ognuno uno spessore appena diverso (vedi `box`) */
  private nBox = 0;
  box(w: number, h: number, d: number, color: string, o?: Parameters<Kit['mat']>[1]) {
    // due pezzi con una faccia sullo stesso piano tremolano (z-fighting) mentre l'eroe si muove:
    // ognuno è più grosso di 0,6–3 mm, a turno, così le facce non coincidono mai esattamente
    const e = 0.0006 * (((this.nBox++ * 3) % 5) + 1);
    // i pezzi grandi hanno gli spigoli smussati; i dettagli minuti restano scatole semplici
    const m = Math.min(w, h, d);
    const geo = m >= 0.045 ? chamferBox(w + e, h + e, d + e, Math.min(0.03, m * 0.2)) : new THREE.BoxGeometry(w + e, h + e, d + e);
    return this.mesh(geo, color, o);
  }
  sph(r: number, color: string, o?: Parameters<Kit['mat']>[1], seg = 12) {
    return this.mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)), color, o);
  }
  cyl(rt: number, rb: number, h: number, color: string, o?: Parameters<Kit['mat']>[1], seg = 8) {
    return this.mesh(new THREE.CylinderGeometry(rt, rb, h, seg), color, o);
  }
  cone(r: number, h: number, color: string, o?: Parameters<Kit['mat']>[1], seg = 8) {
    return this.mesh(new THREE.ConeGeometry(r, h, seg), color, o);
  }
}

function at<T extends THREE.Object3D>(o: T, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): T {
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  return o;
}

function group(...children: THREE.Object3D[]) {
  const g = new THREE.Group();
  for (const c of children) g.add(c);
  return g;
}

// ───────────────────────── colori ─────────────────────────

export function shade(c: string, f: number) {
  const col = new THREE.Color(c);
  col.multiplyScalar(f);
  return '#' + col.getHexString();
}


// ───────────────────────── eroi ─────────────────────────

const WEAPON_STYLE: Record<Weapon, AttackStyle> = {
  martello: 'schianto',
  serratura: 'schianto',
  arco: 'tiro',
  'spada-scudo': 'fendente',
  'bastone-fiori': 'incanto',
  pugnali: 'artiglio',
  'bastone-vento': 'incanto',
  pugni: 'artiglio',
  lancia: 'affondo',
  chiave: 'fendente',
  'mazza-sacra': 'schianto',
  falce: 'fendente',
  'bastone-ghiaccio': 'incanto',
  katana: 'fendente',
  padella: 'schianto',
  'scettro-ossa': 'incanto',
  globo: 'incanto',
  artigli: 'artiglio',
  tridente: 'affondo',
  ascia: 'schianto',
  liuto: 'incanto',
  balestra: 'tiro',
  ventaglio: 'fendente',
  nessuna: 'artiglio',
};

/** armi lunghe: ferme e in cammino si tengono in piedi, con la testa in alto */
const ASTE = new Set<Weapon>(['bastone-fiori', 'bastone-vento', 'bastone-ghiaccio', 'scettro-ossa', 'lancia', 'tridente', 'falce']);

/**
 * Tiene l'arma lunga all'angolo voluto qualunque cosa faccia il braccio: a riposo sta in piedi col
 * calcio vicino a terra, negli attacchi la testa va verso il bersaglio. Si richiama dopo ogni posa
 * che muove il braccio destro (seduto, scatto, capriola).
 */
export function tieniAsta(rig: Rig, giu = 0) {
  const a = rig.asta;
  if (!a || !rig.armR) return;
  const rx = rig.armR.rotation.x;
  const su = a.su;
  a.o.rotation.x = a.tot - rx;
  // la testa pende un poco in fuori: non passa mai dentro il cappello
  a.o.rotation.z = su * (0.2 + rig.armR.rotation.z);
  // la mano scorre sull'asta: in piedi il calcio non entra nel terreno
  const mano = a.spalla - giu - 0.38 * Math.cos(rx);
  const s = Math.max(0, a.calcio * Math.cos(a.tot + Math.PI) - mano + 0.035) * su;
  const r = a.o.rotation.x;
  a.o.position.set(0, -0.38 - Math.cos(r) * s, 0.05 - Math.sin(r) * s);
  a.o.updateMatrix();
  rig.tip?.copy(a.punta).applyMatrix4(a.o.matrix);
}

/** Aspetto di un'arma trovata nel mondo: quale modello e di che colore brilla. */
export interface WeaponLook {
  look: Weapon;
  /** modello tutto suo (armi degli avamposti) */
  sagoma?: Sagoma;
  glow?: string;
  trim?: string;
  /** grado ed elemento dati alla forgia */
  forge?: { lv: number; el?: string };
}

/** colore di ogni elemento della forgia (lo stesso di ELEM_INFO in game/forge.ts) */
export const ELEM_GLOW: Record<string, string> = { fuoco: '#ff6a1a', ghiaccio: '#7cd0ff', fulmine: '#ffe14a', veleno: '#7dff5a' };

/**
 * L'arma forgiata si vede: a ogni grado il metallo è più lucido e la luce più accesa; dal +1
 * le rune le girano attorno (una in più a ogni grado), e con un elemento nell'elsa brilla
 * il suo nucleo. Restituisce l'anello di rune da far girare (va in `rig.spin`).
 */
function forgeDeco(k: Kit, w: THREE.Object3D, look: WeaponLook | undefined): THREE.Object3D | null {
  const f = look?.forge;
  if (!f || (f.lv <= 0 && !f.el)) return null;
  const lv = Math.max(0, Math.min(5, f.lv));
  const elc = f.el ? ELEM_GLOW[f.el] : undefined;
  if (lv > 0) {
    // metallo più lucido e luce più forte: ogni materiale dell'arma diventa una copia ritoccata
    const swap = new Map<THREE.Material, THREE.MeshStandardMaterial>();
    w.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const src = m.material as THREE.MeshStandardMaterial;
      if (!src.isMeshStandardMaterial) return;
      let c = swap.get(src);
      if (!c) {
        c = src.clone();
        c.roughness = Math.max(0.15, src.roughness - 0.06 * lv);
        c.metalness = Math.min(1, src.metalness + 0.05 * lv);
        if (src.emissive.getHex() !== 0) c.emissiveIntensity = src.emissiveIntensity * (1 + 0.22 * lv);
        else if (lv >= 3) {
          // dal +3 anche il ferro si scalda: un riflesso del colore della forgia
          c.emissive.set(elc ?? '#ffcf8a');
          c.emissiveIntensity = 0.06 * (lv - 2);
        }
        c.userData.baseEmissive = c.emissive.clone();
        c.userData.baseEI = c.emissiveIntensity;
        k.mats.push(c);
        swap.set(src, c);
      }
      m.material = c;
    });
  }
  // dove sta la lama: il centro e la lunghezza dell'arma (costruita lungo -y)
  w.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const inv = new THREE.Matrix4().copy(w.matrixWorld).invert();
  const v = new THREE.Vector3();
  w.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const pos = m.geometry.attributes.position;
    const mw = new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld);
    for (let i = 0; i < pos.count; i++) box.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(mw));
  });
  const minY = box.min.y;
  const runeCol = elc ?? '#ffe9a0';
  if (f.el && elc) {
    // nucleo dell'elemento nell'elsa: una gemma accesa con un alone del suo colore
    w.add(at(k.mesh(new THREE.OctahedronGeometry(0.05, 0), elc, { emissive: elc, ei: 2.4 }), 0, -0.06, 0.035));
    w.add(at(k.mesh(new THREE.OctahedronGeometry(0.03, 0), '#ffffff', { emissive: elc, ei: 3 }), 0, -0.06, -0.035));
  }
  if (lv <= 0) return null;
  const ring = new THREE.Group();
  const n = Math.min(6, lv + 1);
  const rr = 0.11 + 0.01 * lv;
  const geo = new THREE.OctahedronGeometry(0.04, 0);
  geo.scale(0.6, 1.3, 0.35);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = k.mesh(geo, runeCol, { emissive: runeCol, ei: 2.2 });
    // ogni runa a un'altezza un po' diversa: girando disegnano una spirale lungo la lama
    r.position.set(Math.cos(a) * rr, (i % 2 ? 0.05 : -0.05) * (lv >= 3 ? 1 : 0), Math.sin(a) * rr);
    r.rotation.y = -a;
    ring.add(r);
  }
  ring.position.y = minY * 0.62;
  w.add(ring);
  return ring;
}

/** Solo l'arma, per gli altari e le schede. */
export function buildWeapon(w: WeaponLook): { obj: THREE.Object3D; mats: THREE.MeshStandardMaterial[]; runes: THREE.Object3D | null } {
  const k = new Kit();
  const s: Skin = { id: 'arma', name: '', rarity: 'comune', main: '#3a2a1e', second: '#5a4030', trim: w.trim ?? '#c9a227', skin: '#000', glow: w.glow };
  const g = new THREE.Group();
  const wp = w.sagoma ? sagomaArma(k, w.sagoma, s) : weapon(k, w.look, s);
  g.add(wp);
  const runes = forgeDeco(k, wp, w);
  const off = w.sagoma ? null : offhand(k, w.look, s);
  if (off && w.look === 'spada-scudo') g.add(at(off, 0.3, 0, -0.1));
  return { obj: g, mats: k.mats, runes };
}

function buildHeroRaw(def: HeroDef, skin: Skin, arma?: WeaponLook, gear: readonly GearDef[] = []): Rig {
  const k = new Kit();
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const s = skin;
  const hatKind = s.hat ?? def.hat;
  if (def.build === 'drago' || def.build === 'golem') {
    const worn = new Map(gear.map((g) => [g.slot, g]));
    return dressBeast(k, worn, def.build === 'drago' ? buildDragon(k, root, body, s, hatKind) : buildGolem(k, root, body, s));
  }
  // un'arma trovata nel mondo prende il posto di quella di serie
  const wKind = arma?.look ?? def.weapon;
  const ws: Skin = arma ? { ...s, glow: arma.glow, trim: arma.trim ?? s.trim } : s;
  const mani: THREE.Object3D[] = [];
  const rig = buildHuman(k, def, s, gear, root, body, {
    weapon(kk) {
      const main = arma?.sagoma ? sagomaArma(kk, arma.sagoma, ws) : weapon(kk, wKind, ws);
      const off = arma?.sagoma ? null : offhand(kk, wKind, ws);
      if (wKind !== 'pugni' && wKind !== 'artigli' && wKind !== 'nessuna')
        for (const o of [main, off]) if (o) (o.userData.unito = true), mani.push(o);
      // lo scudo resta dritto con la faccia in avanti; pugnale e artigli seguono la mano come l'arma
      return { main, runes: forgeDeco(kk, main, arma), off, offPose: wKind === 'spada-scudo' ? 0 : -Math.PI / 2.4, asta: ASTE.has(wKind) };
    },
  });
  rig.style = WEAPON_STYLE[wKind];
  if (mani.length) rig.mani = mani;
  return rig;
}

/** Golem e drago non hanno il corpo umano: i pezzi si adattano alla forma delle loro parti. */
function dressBeast(k: Kit, worn: Map<string, GearDef>, rig: Rig): Rig {
  if (!worn.size) return rig;
  rig.root.updateMatrixWorld(true);
  // scatola di una parte nelle sue coordinate
  // scatola di una parte nelle sue coordinate; con main=true solo il suo pezzo più grande
  // (senza corna, ali o braccia attaccate)
  const boxOf = (o: THREE.Object3D, main = false) => {
    const inv = new THREE.Matrix4().copy(o.matrixWorld).invert();
    const all = new THREE.Box3().setFromObject(o).applyMatrix4(inv);
    if (!main) return all;
    let best: THREE.Box3 | null = null;
    let vol = 0;
    for (const c of o.children) {
      if (!(c as THREE.Mesh).isMesh) continue;
      const b = new THREE.Box3().setFromObject(c).applyMatrix4(inv);
      const s = b.getSize(new THREE.Vector3());
      if (s.x * s.y * s.z > vol) (vol = s.x * s.y * s.z), (best = b);
    }
    return best ?? all;
  };
  const glow = (g: GearDef) => (g.rarity === 'epica' || g.rarity === 'leggendaria' ? { ...METAL, emissive: g.trim, ei: 1 } : METAL);
  const elmo = worn.get('elmo');
  const head = rig.head;
  if (elmo && head) {
    const b = boxOf(head, true);
    const sz = b.getSize(new THREE.Vector3());
    const c = b.getCenter(new THREE.Vector3());
    const r = Math.max(sz.x, sz.z) * 0.5;
    const top = b.max.y;
    if (elmo.id === 'berretto-nebbie') head.add(at(berretto(k, r * 0.8, 1.1, 0.5), c.x, top - r * 0.62, c.z - r * 0.1, -0.35, 0, 0));
    else if (elmo.id.startsWith('corona')) {
      // corona: cerchio svasato con le punte che nascono dal bordo
      const n = 7;
      head.add(k.geo(sheet((u, v) => { const t = -u * Math.PI * 2; const pk = Math.pow(Math.abs(Math.cos(u * n * Math.PI)), 1.6); const q = r * (0.7 + v * 0.14); return [c.x + Math.sin(t) * q, top - r * 0.12 + v * r * (0.28 + pk * 0.42), c.z + Math.cos(t) * q]; }, n * 4, 2, r * 0.06, elmo.color, (_u, v) => 0.75 + v * 0.5), METAL));
      head.add(at(k.mesh(new THREE.OctahedronGeometry(r * 0.16), elmo.trim, { emissive: elmo.trim, ei: 1.3 }), c.x, top + r * 0.04, c.z + r * 0.78));
    } else {
      // calotta battuta con la tesa e la cresta, sopra la sua testa vera
      head.add(k.loft([{ p: [c.x, top - r * 0.42, c.z], w: r * 1.05, l: 0.75 }, { p: [c.x, top - r * 0.1, c.z], w: r * 0.99, l: 1 }, { p: [c.x, top + r * 0.18, c.z], w: r * 0.68, l: 1.15 }, { p: [c.x, top + r * 0.32, c.z], w: r * 0.3, l: 1.3 }], elmo.color, METAL, { seg: 12, a: 0.001 }));
      head.add(k.loft([{ p: [c.x, top - r * 0.46, c.z], w: r * 1.1 }, { p: [c.x, top - r * 0.32, c.z], w: r * 1.11, l: 1.2 }], elmo.trim, glow(elmo), { seg: 12, a: 0.001, b: 0.001 }));
      head.add(k.loft([{ p: [c.x, top - r * 0.1, c.z + r * 0.9], w: r * 0.07, d: r * 0.08 }, { p: [c.x, top + r * 0.36, c.z + r * 0.2], w: r * 0.08, d: r * 0.16 }, { p: [c.x, top + r * 0.2, c.z - r * 0.65], w: r * 0.07, d: r * 0.12 }], elmo.trim, glow(elmo), { seg: 6 }));
    }
  }
  const arm = worn.get('armatura');
  const petto = rig.body.userData.petto as { P: Profile; y0: number; y1: number; w: number; lift: number } | undefined;
  if (arm && petto) {
    // pettorale sagomato sul torace: bordo, spigolo e gemma; più gli spallacci
    const { P, y0, y1, w, lift } = petto;
    const S = (u: number, v: number, l: number): V3 => { const a = (u - 0.5) * 2; const ww = w * (0.72 + Math.sin(v * 2.4) * 0.3); const y = y0 + (y1 - y0) * v - (v < 0.5 ? (1 - Math.abs(a)) * 0.05 * (1 - v * 2) : 0); return onProfile(P, Math.max(-P.at(y).w * 0.97, Math.min(P.at(y).w * 0.97, a * ww)), y, lift + l); };
    rig.body.add(k.geo(sheet((u, v) => S(u, v, 0), 8, 6, 0.03, arm.color, (u, v) => (v < 0.1 || v > 0.93 || u < 0.07 || u > 0.93 ? arm.trim : 0.78 + v * 0.42)), METAL));
    rig.body.add(k.loft([0.1, 0.4, 0.7, 0.92].map((v, i) => ({ p: S(0.5, v, 0.004), w: [0.012, 0.026, 0.024, 0.012][i], d: 0.018, l: 1.2 })), arm.color, METAL, { seg: 6 }));
    rig.body.add(at(k.mesh(new THREE.OctahedronGeometry(0.05), arm.trim, { emissive: arm.trim, ei: 1.2 }), ...S(0.5, 0.62, 0.03)));
    for (const [o, side] of [[rig.armL, -1], [rig.armR, 1]] as const) {
      if (!o) continue;
      const b = boxOf(o, true);
      const r = Math.min(b.max.x - b.min.x, b.max.z - b.min.z) * 0.5;
      const g = new THREE.Group();
      g.add(k.loft([{ p: [0, -r * 0.35, 0], w: r * 1.22, l: 0.75 }, { p: [0, r * 0.15, 0], w: r * 1.28 }, { p: [0, r * 0.7, 0], w: r * 0.95, l: 1.15 }, { p: [0, r * 1.02, 0], w: r * 0.45, l: 1.3 }], arm.color, METAL, { seg: 9, a: 0.001 }), k.loft([{ p: [0, -r * 0.45, 0], w: r * 1.27 }, { p: [0, -r * 0.25, 0], w: r * 1.3, l: 1.2 }], arm.trim, glow(arm), { seg: 9, a: 0.001, b: 0.001 }));
      o.add(at(g, side * r * 0.1, r * 0.2, 0, 0, 0, -side * 0.3));
    }
  }
  // manicotti e schinieri: fasce che girano attorno alla parte, col bordo del colore della tempra
  const band = (g: GearDef, parts: THREE.Object3D[], low: number) => {
    for (const o of parts) {
      const b = boxOf(o);
      const sz = b.getSize(new THREE.Vector3());
      const c = b.getCenter(new THREE.Vector3());
      const y = b.min.y + sz.y * low;
      const h = Math.max(0.06, sz.y * 0.2);
      const R = (e: number, dy: number, l: number) => ({ p: [c.x, y + dy, c.z] as V3, w: sz.x * 0.5 * e, d: sz.z * 0.5 * e, n: 3.2, l });
      o.add(k.loft([R(1.0, -h / 2, 0.75), R(1.05, 0, 1), R(1.04, h / 2, 1.2)], g.color, METAL, { seg: 10, a: 0.001, b: 0.001 }));
      o.add(k.loft([R(1.08, h / 2 - 0.012, 1), R(1.09, h / 2 + 0.02, 1.2)], g.trim, glow(g), { seg: 10, a: 0.001, b: 0.001 }));
    }
  };
  const gl = worn.get('guanti');
  if (gl) band(gl, [rig.armL, rig.armR].filter((o): o is THREE.Object3D => !!o), 0.26);
  const st = worn.get('stivali');
  if (st) band(st, [rig.legL, rig.legR].filter((o): o is THREE.Object3D => !!o), 0.42);
  const ring = worn.get('anello');
  const hand = rig.armR;
  if (ring && hand) {
    const b = boxOf(hand);
    const c = b.getCenter(new THREE.Vector3());
    hand.add(at(k.sph(0.045, ring.trim, { emissive: ring.trim, ei: 1.6 }, 6), c.x, b.min.y + 0.12, b.max.z));
  }
  rig.mats = k.mats;
  rig.pulse = k.mats.filter((m) => m.emissiveIntensity >= 1.5 && m.emissive.getHex() !== 0);
  return rig;
}

// ───────────────────────── mostri ─────────────────────────

/** Modelli dei mostri che stanno in un file loro (Barrù: render/barru.ts): la forma → chi lo costruisce. */
export const ENEMY_BUILDERS: Record<string, (def: EnemyDef) => Rig> = {};

function buildEnemyRaw(def: EnemyDef): Rig {
  if (def.shape === 'granchio') return buildGranchio(def);
  const extra = ENEMY_BUILDERS[def.shape];
  if (extra) return extra(def);
  const k = new Kit();
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const c = def.color;
  const a = def.accent;
  const sway: THREE.Object3D[] = [];
  const wag: THREE.Object3D[] = [];
  const spin: THREE.Object3D[] = [];
  const pulse: THREE.MeshStandardMaterial[] = [];
  /** materiale luminoso che pulsa (occhi, rune, lava) */
  const P = (col: string, ei = 2.2) => {
    const o = { emissive: col, ei };
    pulse.push(k.mat(col, o));
    return o;
  };
  const done = (r: Omit<Rig, 'root' | 'body' | 'mats'>): Rig => ({
    root,
    body,
    mats: k.mats,
    sway,
    wag,
    spin,
    pulse: [...new Set(pulse)],
    ...r,
  });

  // ogni forma ha la sua creatura (render/mostri*.ts)
  return creatura({ k, def, root, body, c, a, sway, wag, spin, P, done });
}

// ───────────────────────── evocazioni ─────────────────────────

function buildSummonRaw(kind: string): Rig {
  const k = new Kit();
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  if (kind === 'torretta') return torretta(k, root, body);
  if (kind === 'scheletro') {
    const r = buildEnemyRaw({ id: 'alleato', name: '', ai: 'mischia', hp: 1, atk: 1, def: 0, spd: 1, rate: 1, range: 1, radius: 0.3, coins: 0, from: 1, weight: 0, color: '#d9c8ff', accent: '#9b5de5', shape: 'scheletro' });
    for (const m of r.mats)
      if (m.emissive.getHex() === 0) {
        m.emissive.set('#3c1f66');
        m.userData.baseEmissive = m.emissive.clone();
      }
    return r;
  }
  // il lupo evocato è un lupo vero, di fumo argentato con gli occhi di luce; feroce: nero e più grosso
  const feroce = kind === 'lupo-feroce';
  const r = buildEnemyRaw({ id: 'alleato', name: '', ai: 'mischia', hp: 1, atk: 1, def: 0, spd: 1, rate: 1, range: 1, radius: 0.3, coins: 0, from: 1, weight: 0, color: feroce ? '#4a4a5c' : '#9aa5b1', accent: feroce ? '#ff3355' : '#7cf7ff', shape: 'lupo' });
  r.body.scale.setScalar(feroce ? 1.05 : 0.84);
  return r;
}

/** Stato del movimento di un modello tra un fotogramma e l'altro (molle, fase del passo). */
interface MotionState {
  lt: number;
  dt: number;
  /** fase del passo (radianti), avanza con la strada fatta */
  ph: number;
  /** 0 fermo → 1 in cammino, morbido */
  mv: number;
  /** 0 camminata → 1 corsa */
  stride: number;
  lean: number;
  leanV: number;
  /** ritardo dopo una curva (mantelli, code, inclinazione) */
  turn: number;
  turnV: number;
  yaw: number;
  px: number;
  pz: number;
  wasMoving: boolean;
  /** secondi di smorfia di dolore rimasti */
  pain: number;
  hop: number;
  sq: number;
  sqV: number;
}

/** Peso del modello: dalla taglia, il martello pesa di più, chi vola è leggero. */
function massOf(rig: Rig): number {
  if (rig.mass) return rig.mass;
  let m = rig.kind === 'volante' || rig.kind === 'fantasma' ? 0.6 : Math.min(3, Math.max(0.6, rig.height / 1.3));
  if (rig.style === 'schianto') m *= 1.25;
  return (rig.mass = m);
}

/** Molla a passo fisso (1/120 s): si comporta uguale a 30 o a 120 fps. */
function springStep(x: number, v: number, target: number, k: number, c: number, dt: number): [number, number] {
  const n = Math.ceil(dt / (1 / 120));
  for (let i = 0; i < n; i++) {
    const h = dt / n;
    v += (k * (target - x) - c * v) * h;
    x += v * h;
  }
  return [x, v];
}

function motionState(rig: Rig, t: number, moving: boolean, speed: number): MotionState {
  const ud = rig.body.userData as { ms?: MotionState };
  const r = rig.root;
  let s = ud.ms;
  if (!s) s = ud.ms = { lt: t, dt: 0, ph: 0, mv: moving ? 1 : 0, stride: 0, lean: 0, leanV: 0, turn: 0, turnV: 0, yaw: r.rotation.y, px: r.position.x, pz: r.position.z, wasMoving: moving, pain: 0, hop: 0, sq: 0, sqV: 0 };
  const dt = Math.min(0.05, Math.max(0, t - s.lt));
  s.lt = t;
  s.dt = dt;
  const mass = massOf(rig);
  // velocità vera (dalla posizione); dove il modello non si sposta (anteprime) si usa quella nominale
  const moved = Math.hypot(r.position.x - s.px, r.position.z - s.pz);
  s.px = r.position.x;
  s.pz = r.position.z;
  const real = dt > 0 && moved < 1.5 ? moved / dt : 0;
  const v = moving ? (real > 0.2 ? real : 3.2 * speed) : 0;
  // chi pesa accelera e frena piano, chi è leggero scatta (avvicinamento esponenziale, non dipende dagli fps)
  const lam = 11 / mass;
  s.mv += ((moving ? 1 : 0) - s.mv) * (1 - Math.exp(-lam * dt));
  s.stride += (Math.min(1, v / 6) - s.stride) * (1 - Math.exp(-6 * dt));
  // un ciclo (due passi) ogni ~1.6 altezze di strada: il piede resta dove tocca
  const cycle = Math.max(0.9, rig.height * 1.6);
  const vEff = moving ? v : 3.2 * speed * s.mv;
  s.ph += (vEff / cycle) * Math.PI * 2 * dt;
  if (s.ph > 1e4) s.ph -= Math.PI * 2 * 1000;
  // frenata: il busto va avanti per inerzia e poi si assesta oltre la posa
  if (s.wasMoving && !moving) s.leanV += 1.6 / Math.sqrt(mass);
  // partenza: un attimo indietro, poi in avanti
  if (!s.wasMoving && moving) s.leanV -= 0.7 / Math.sqrt(mass);
  s.wasMoving = moving;
  [s.lean, s.leanV] = springStep(s.lean, s.leanV, s.mv * (0.06 + 0.07 * s.stride), 150 / mass, 11 / Math.sqrt(mass), dt);
  // curva: mantelli e code restano indietro, il corpo si inclina verso l'interno
  let dy = r.rotation.y - s.yaw;
  dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  s.yaw = r.rotation.y;
  const yawRate = dt > 0 ? Math.max(-12, Math.min(12, dy / dt)) : 0;
  [s.turn, s.turnV] = springStep(s.turn, s.turnV, yawRate * 0.022, 90, 9, dt);
  s.turn = Math.max(-0.35, Math.min(0.35, s.turn));
  return s;
}

/** Schiacciamento all'atterraggio: positivo per un attimo quando si tocca terra dopo un salto. */
function landing(s: MotionState, hop: number, dt: number): number {
  const fall = dt > 0 ? (s.hop - hop) / dt : 0;
  if (s.hop > 0.03 && hop <= 0.005 && fall > 0) s.sqV += Math.min(3, fall * 1.1);
  s.hop = hop;
  [s.sq, s.sqV] = springStep(s.sq, s.sqV, 0, 260, 13, dt);
  return Math.max(-0.08, Math.min(0.2, s.sq));
}

type Base = { px: number; py: number; pz: number; rx: number; ry: number; rz: number; s: number };
/** posa di riposo, salvata la prima volta che il modello viene animato */
function base(o: THREE.Object3D): Base {
  return (o.userData.b ??= { px: o.position.x, py: o.position.y, pz: o.position.z, rx: o.rotation.x, ry: o.rotation.y, rz: o.rotation.z, s: o.scale.x }) as Base;
}

/**
 * Aggiorna la posa del modello: respiro, camminata, attacco (diverso per arma o mostro),
 * incantesimo, contraccolpo quando viene colpito, mantelli e code, luci che pulsano.
 */
/**
 * `castPose` e `charge` guidano le abilità: charge va da 0 a 1 mentre l'eroe si carica
 * (-1 se non sta caricando); dopo il rilascio castAnim conta i secondi del movimento che segue.
 */
export function animateRig(rig: Rig, t: number, moving: boolean, atkAnim: number, castAnim: number, speed = 1, hit = 0, combo = 1, castPose: string | null = null, charge = -1, tell = -1) {
  // il colpo finale della combo dura di più; il martello è più lento perché pesa
  const style = rig.style ?? 'fendente';
  const heavy = style === 'schianto';
  const atkLen = (combo === 3 ? 0.6 : 0.42) * (heavy ? 1.12 : 1);
  const ms = motionState(rig, t, moving, speed);
  const dt = ms.dt;
  // mossa a chiavi (recita.ts): quando comanda lei, i vecchi colpi per stile tacciono
  const att = rig.att;
  const rec = att ? passoAttore(rig, dt, charge >= 0 || (!!castPose && castAnim < 0.55)) : 0;
  if (att && (att.m || rig.recitaColpi)) atkAnim = 9;
  // il passo segue la strada fatta davvero (piedi che non scivolano); mv sale e scende morbido
  const mv = ms.mv;
  const walk = Math.sin(ms.ph) * mv;
  const stride = ms.stride;
  const ap = atkAnim < atkLen ? atkAnim / atkLen : 1;
  // Il danno arriva quando premi: la carica è un guizzo di pochi fotogrammi, poi il colpo
  // parte di scatto e la posa torna a riposo con calma (follow-through).
  const windup = heavy ? 0.18 : 0.12;
  const strikeLen = 0.24;
  const { antic, atk, snap } = swing(ap, windup, strikeLen);
  // env: quanto la posa d'attacco pesa sulla posa di riposo (sale subito, scende piano)
  const env = ap >= 1 ? 0 : ap < windup ? easeInOutSine(ap / windup) : ap < windup + strikeLen ? 1 : 1 - easeInOutSine((ap - windup - strikeLen) / (1 - windup - strikeLen));
  // sw: avanzamento della traiettoria dell'arma, da inizio a fine colpo
  const sw = ap < windup ? 0 : ap < windup + strikeLen ? easeOutQuad((ap - windup) / strikeLen) : 1;
  /** valore che va da `a` (carica) a `b` (fine colpo) e poi torna a riposo */
  const arc = (a: number, b: number) => env * (a + (b - a) * sw);
  // salto dei colpi finali: sale durante la carica, atterra col colpo
  const jump = (h: number, until = 0.5) => (ap < until ? Math.sin((ap / until) * Math.PI) * h : 0);
  const cp = castAnim / 0.4;
  // incantesimo: le braccia scattano in alto con un rimbalzo, poi si abbassano piano
  const cast = castPose || charge >= 0 ? 0 : cp < 1 ? (cp < 0.22 ? backOut(cp / 0.22, 1.4) : 1 - easeInOutSine((cp - 0.22) / 0.78)) : 0;
  const breath = Math.sin(t * 2.4);
  // scatto all'indietro e piccolo rimbalzo oltre la posa di riposo
  // (chi ha già preso un sobbalzo a molla si piega con quello)
  const recoil = hit > 0 && !(att && (att.px || att.pz)) ? recoilCurve(1 - hit / 0.15) : 0;
  // il colpo resta in faccia un po' più del contraccolpo: abbastanza da leggerlo
  if (hit > 0) ms.pain = 0.5;
  else ms.pain = Math.max(0, ms.pain - ms.dt);
  const hurt = ms.pain > 0 ? Math.min(1, ms.pain / 0.15) : 0;
  if (rig.pain) rig.pain.visible = ms.pain > 0;
  if (rig.head) batti(rig.head, dt);
  const vs = rig.viso;
  if (vs) {
    // l'espressione segue quello che succede: colpo, carica, attacco; passato quello torna l'umore di fondo
    if (ms.pain > 0) (vs.lampo = 'dolore'), (vs.lampoT = 0.1);
    else if (charge >= 0) (vs.lampo = castPose === 'guardia' ? 'concentrata' : 'sforzo'), (vs.lampoT = 0.12);
    else if (ap < 1 || (castPose && castAnim < 0.5)) (vs.lampo = 'concentrata'), (vs.lampoT = 0.25);
    vs.passo(dt);
  }
  // tempo trascorso dall'ultimo fotogramma di questo modello (per le molle)
  const ud = rig.body.userData as { cape?: number; capeV?: number };

  // gamba avanti dritta, quella dietro spinge: l'ampiezza cresce con la velocità (camminata → corsa)
  const legAmp = 0.5 + 0.28 * stride;
  if (rig.legL) rig.legL.rotation.x = walk * legAmp;
  if (rig.legR) rig.legR.rotation.x = -walk * legAmp;

  // braccia: oscillano camminando, a riposo si muovono col respiro
  // le braccia seguono le gambe in ritardo (overlap) e si allargano un po' correndo
  const armWalk = Math.sin(ms.ph - 0.35) * mv * (0.4 + 0.25 * stride);
  const still = 1 - mv;
  let lx = -armWalk - cast * 2.3 + ms.lean * 1.2;
  let rx = armWalk - cast * 2.3 + ms.lean * 1.2;
  let lz = still * (0.06 + breath * 0.035) + mv * 0.05 * stride + cast * 0.35;
  let rz = -still * (0.06 + breath * 0.035) - mv * 0.05 * stride - cast * 0.35;
  // busto in avanti correndo; fermandosi oscilla (molla), girandosi si inclina nella curva
  let lean = -cast * 0.12 + ms.lean;
  // spalle che ruotano contro le anche a ogni passo
  let twist = rig.kind === 'umano' ? Math.sin(ms.ph) * mv * 0.09 : 0;
  let push = 0;
  let hop = cast > 0 ? Math.max(0, cast) * 0.06 : 0;
  let side = 0;
  let roll = 0;
  let headLunge = 0;
  let headShake = 0;
  let jawOpen = 0;
  // gambe in affondo: il piede avanti si piega quando il colpo arriva
  let stance = 0;
  if (ap < 1) {
    switch (style) {
      case 'fendente': {
        if (combo === 3) {
          // giravolta completa con la lama tesa, con un saltello e un passo avanti
          const e = ap < 0.08 ? 0 : easeOutCubic((ap - 0.08) / 0.62);
          rx += arc(-1.2, -1.5);
          rz += arc(-0.2, -1.2);
          lx += arc(-0.4, -0.9);
          twist = ap < 0.08 ? -(ap / 0.08) * 0.4 : -0.4 + e * (Math.PI * 2 + 0.4);
          hop = jump(0.22, 0.6);
          push = env * 0.24;
          lean = env * 0.22;
          stance = env;
        } else if (combo === 2) {
          // rovescio orizzontale: la lama passa da sinistra a destra davanti al petto
          rx += arc(-1.5, -1.3);
          rz += arc(1.3, -1.2);
          lx += arc(-0.3, 0.3);
          twist = arc(0.55, -0.65);
          side = arc(-0.06, 0.08);
          lean = env * 0.12;
          push = env * 0.08;
        } else {
          // fendente dall'alto in diagonale: dalla spalla destra al fianco sinistro
          rx += arc(-2.1, 0.55);
          rz += arc(-0.35, 0.45);
          lx += arc(0.2, -0.4);
          twist = arc(-0.35, 0.45);
          lean = arc(-0.08, 0.2);
          push = env * 0.1;
          stance = env * 0.6;
        }
        break;
      }
      case 'affondo': {
        // la lancia arretra appena e poi si distende tutta in avanti
        const reach = combo === 3 ? 0.55 : combo === 2 ? 0.34 : 0.26;
        rx += arc(-0.7, -1.65);
        lx += arc(-0.5, -1.2);
        rz += combo === 2 ? arc(0.4, -0.2) : 0;
        push = arc(-0.1, reach);
        lean = arc(-0.12, combo === 3 ? 0.5 : 0.32);
        twist = combo === 2 ? arc(-0.4, 0.45) : combo === 3 ? arc(0.3, -0.25) : arc(0.2, -0.15);
        hop = combo === 3 ? jump(0.32, 0.55) : 0;
        stance = env;
        break;
      }
      case 'tiro': {
        // tende l'arco (il braccio destro tira la corda) e lo rilascia con uno scatto
        const draw = ap < windup + strikeLen * 0.6 ? 1 : 0;
        lx += env * -1.6;
        rx += env * (draw ? -1.35 : -1.05);
        rz += env * (draw ? 0.75 : 0.2);
        lean = -snap * 0.12 + env * 0.04;
        twist = env * 0.35;
        if (combo === 2) side = arc(0, 0.14) * (1 - sw * 0.3);
        if (combo === 3) {
          // salto all'indietro e tre frecce a ventaglio
          hop = jump(0.3, 0.6);
          push = arc(0, -0.25);
          lean = -env * 0.2;
          lx += env * -0.3;
          rx += env * -0.3;
        }
        break;
      }
      case 'incanto': {
        if (combo === 3) {
          // alza entrambe le braccia, poi le spinge avanti: un'esplosione di luce
          rx += arc(-2.4, -1.3);
          lx += arc(-2.4, -1.3);
          lz += arc(0.6, 0.1);
          rz += arc(-0.6, -0.1);
          lean = arc(-0.25, 0.22);
          hop = jump(0.18, 0.5);
          push = env * 0.1;
        } else if (combo === 2) {
          // il bastone disegna un arco orizzontale
          rx += arc(-1.4, -1.6);
          rz += arc(0.9, -0.9);
          lx += env * -0.6;
          twist = arc(0.45, -0.5);
          lean = env * 0.08;
        } else {
          // punta il bastone avanti di scatto
          rx += arc(-1.0, -2.0);
          lx += arc(-0.4, -0.9);
          lean = arc(-0.12, 0.14);
          push = env * 0.06;
        }
        break;
      }
      case 'schianto': {
        if (combo === 2) {
          // colpo di lato a due mani: tutto il corpo gira con l'arma
          rx += arc(-1.3, -1.1);
          lx += arc(-1.1, -0.9);
          rz += arc(1.1, -1.0);
          twist = arc(0.8, -0.7);
          lean = env * 0.16;
          side = arc(-0.08, 0.08);
          stance = env * 0.7;
        } else {
          // dall'alto, con tutto il peso; il finale salta e schianta il suolo
          const big = combo === 3;
          rx += arc(-2.6, big ? 0.7 : 0.45);
          lx += arc(-2.4, big ? 0.6 : 0.35);
          lean = arc(-0.2, big ? 0.42 : 0.3);
          push = env * (big ? 0.2 : 0.12);
          hop = big ? jump(0.4, windup + strikeLen) : jump(0.06, windup + strikeLen);
          stance = env;
        }
        break;
      }
      case 'morso': {
        if (combo === 2) {
          // morde e scuote la testa
          headLunge = env * 0.9 - antic * 0.5;
          jawOpen = Math.max(env, antic);
          headShake = env * Math.sin(ap * 40) * 0.35;
          lean = env * 0.2;
          push = env * 0.14;
        } else {
          // la testa arretra a bocca aperta, poi scatta (il finale è un balzo)
          headLunge = atk - antic * 0.6;
          jawOpen = Math.max(atk, antic);
          lean = atk * 0.25;
          push = atk * (combo === 3 ? 0.4 : 0.18);
          hop = combo === 3 ? jump(0.3, 0.55) : 0;
        }
        break;
      }
      case 'artiglio': {
        // due graffi incrociati; il finale li fa insieme con una piroetta
        const r = combo === 2 ? 0 : 1;
        const both = combo === 3;
        if (r || both) {
          rx += arc(-2.0, 0.2);
          rz += arc(-0.5, 0.6);
        }
        if (!r || both) {
          lx += arc(-2.0, 0.2);
          lz += arc(0.5, -0.6);
        }
        twist = both ? (ap < 0.08 ? 0 : easeOutCubic((ap - 0.08) / 0.6) * Math.PI * 2) : arc(r ? -0.4 : 0.4, r ? 0.45 : -0.45);
        lean = env * 0.22;
        push = env * (both ? 0.25 : 0.12);
        hop = both ? jump(0.2, 0.55) : 0;
        roll = both ? 0 : arc(r ? 0.08 : -0.08, r ? -0.1 : 0.1);
        break;
      }
    }
  }
  // ── abilità: carica lenta e leggibile, poi il rilascio di scatto e un ritorno morbido ──
  /** schiacciato (<0) o allungato (>0) per la carica, a volume costante */
  let castSq = 0;
  const REL = 0.55;
  if (charge >= 0 || (castPose && castAnim < REL)) {
    const c = charge >= 0 ? clamp01(charge) : 1;
    const r = charge >= 0 ? -1 : castAnim / REL;
    // rel: 1 appena rilasciato, poi scende piano a 0 (follow-through)
    const rel = r < 0 ? 0 : 1 - easeInOutSine(r);
    // tremito che cresce verso la fine della carica: l'energia sta per esplodere
    const quiver = charge >= 0 ? Math.sin(t * 70) * c * c * 0.05 : 0;
    const k = (a: number, b: number) => clamp01((c - a) / (b - a));
    switch (castPose) {
      case 'schianto': {
        if (r < 0) {
          // 1) si china a prendere l'incudine  2) la solleva sopra la testa  3) salta  4) ricade
          const grab = easeInOutSine(k(0, 0.22));
          const lift = backOut(k(0.22, 0.55), 1.2);
          const air = k(0.6, 1);
          lx = rx = -0.5 * grab * (1 - lift) - 3.05 * lift + quiver;
          lz = 0.25 * lift;
          rz = -0.25 * lift;
          lean = 0.45 * grab * (1 - lift) - 0.3 * lift + 0.2 * easeInQuad(air);
          stance = grab * (1 - lift);
          castSq = -0.16 * grab * (1 - lift) + 0.1 * lift * (1 - air) - (c > 0.5 && c < 0.6 ? 0.08 : 0);
          // sale veloce e ricade accelerando: tocca terra proprio al rilascio
          hop = air < 0.55 ? easeOutQuad(air / 0.55) * 0.8 : (1 - easeInQuad((air - 0.55) / 0.45)) * 0.8;
          twist = -0.15 * lift;
        } else {
          // schianto: braccia giù di colpo davanti, corpo piegato e schiacciato, poi si rialza
          lx = rx = -0.85 * rel - 0.1;
          lz = 0.15 * rel;
          rz = -0.15 * rel;
          lean = 0.55 * rel;
          stance = rel;
          castSq = -0.22 * (r < 0.25 ? 1 - r / 0.25 : 0) + 0.04 * Math.sin(clamp01(r) * Math.PI) * (r > 0.25 ? 1 : 0);
          hop = 0;
        }
        break;
      }
      case 'tiro': {
        if (r < 0) {
          // tende l'arco: un braccio avanti, l'altro tira indietro fino alla guancia
          const draw = easeInOutSine(k(0, 0.8));
          lx = -1.55 * draw + quiver;
          rx = -1.5 * draw;
          rz = -0.5 * draw;
          twist = -0.55 * draw;
          lean = -0.1 * draw;
          stance = draw * 0.8;
          castSq = -0.06 * draw;
        } else {
          // scocca: il busto scatta in avanti, la mano vola indietro per il rinculo
          lx = -1.5 * rel;
          rx = -0.9 * rel;
          rz = 0.4 * rel;
          twist = 0.3 * rel;
          lean = -0.18 * rel;
          push = -0.12 * rel;
          stance = rel * 0.7;
          castSq = 0.06 * rel;
        }
        break;
      }
      case 'invoca': {
        if (r < 0) {
          // braccia lente al cielo, il corpo si solleva e galleggia
          const up = easeInOutSine(k(0, 0.75));
          lx = rx = -2.9 * up + quiver;
          lz = 0.55 * up;
          rz = -0.55 * up;
          lean = -0.22 * up;
          hop = 0.28 * easeInOutSine(k(0.2, 1)) + Math.sin(t * 5) * 0.03 * up;
          castSq = 0.06 * up;
          twist = Math.sin(t * 3) * 0.06 * up;
        } else {
          // spinge l'incantesimo in avanti con tutte e due le mani
          lx = rx = -1.65 * rel;
          lz = 0.2 * rel;
          rz = -0.2 * rel;
          lean = 0.28 * rel;
          push = 0.16 * rel;
          hop = 0.28 * (1 - easeOutQuad(clamp01(r * 2.5)));
          stance = rel * 0.8;
          castSq = r < 0.2 ? 0.1 * (1 - r / 0.2) : 0;
        }
        break;
      }
      case 'scatto': {
        if (r < 0) {
          // si comprime come una molla, braccia indietro
          const crouch = easeInOutSine(k(0, 0.7));
          lx = rx = 0.95 * crouch;
          lean = 0.6 * crouch;
          stance = crouch;
          castSq = -0.2 * crouch + quiver * 0.5;
          hop = -0.08 * crouch;
        } else {
          castSq = 0.1 * rel;
          lean = 0.3 * rel;
        }
        break;
      }
      case 'soffio': {
        if (r < 0) {
          // prende fiato: petto in fuori, testa e busto all'indietro
          const inhale = easeInOutSine(k(0, 0.85));
          lean = -0.4 * inhale;
          lx = rx = -0.6 * inhale;
          lz = 0.9 * inhale;
          rz = -0.9 * inhale;
          castSq = 0.09 * inhale + quiver * 0.4;
        } else {
          lean = 0.35 * rel;
          push = 0.12 * rel;
          lx = rx = -0.4 * rel;
          castSq = -0.08 * rel;
        }
        break;
      }
      case 'ruggito': {
        if (r < 0) {
          // si raccoglie, pugni stretti al petto
          const hunch = easeInOutSine(k(0, 0.8));
          lean = 0.45 * hunch;
          lx = rx = -0.5 * hunch;
          lz = -0.35 * hunch;
          rz = 0.35 * hunch;
          stance = hunch * 0.6;
          castSq = -0.14 * hunch + quiver * 0.6;
        } else {
          // esplode verso il cielo a braccia larghe
          lean = -0.35 * rel;
          lx = rx = -1.9 * rel;
          lz = 1.2 * rel;
          rz = -1.2 * rel;
          hop = 0.2 * Math.sin(clamp01(r * 2) * Math.PI);
          castSq = 0.12 * rel;
          headShake = Math.sin(t * 45) * 0.12 * rel;
        }
        break;
      }
      case 'lancio': {
        if (r < 0) {
          // il braccio fa girare il colpo dietro la spalla, sempre più veloce
          const spin = easeInQuad(c) * Math.PI * 3;
          rx = -1.6 - Math.sin(spin) * 1.3;
          rz = -0.4 - Math.cos(spin) * 0.3;
          lx = -0.9 * easeInOutSine(k(0, 0.4));
          twist = -0.6 * easeInOutSine(k(0, 0.6));
          lean = -0.12 * c;
          stance = c * 0.7;
          castSq = -0.05 * c;
        } else {
          // lancia: braccio teso avanti, busto che segue
          rx = -1.6 * rel;
          rz = 0.3 * rel;
          lx = 0.4 * rel;
          twist = 0.5 * rel;
          lean = 0.3 * rel;
          push = 0.18 * rel;
          stance = rel;
          castSq = 0.07 * rel;
        }
        break;
      }
      case 'guardia': {
        if (r < 0) {
          const g = easeInOutSine(k(0, 0.6));
          lx = rx = -1.4 * g;
          lz = -0.6 * g;
          rz = 0.6 * g;
          lean = 0.2 * g;
          stance = g;
          castSq = -0.12 * g + quiver * 0.4;
        } else {
          lx = rx = -1.4 * rel;
          lz = 0.8 * rel;
          rz = -0.8 * rel;
          push = 0.1 * rel;
          castSq = 0.08 * rel;
        }
        break;
      }
      case 'turbine': {
        if (r < 0) {
          // si attorciglia all'indietro: la molla si carica
          const coil = easeInOutSine(k(0, 0.85));
          twist = -1.3 * coil;
          rx = -1.2 * coil;
          rz = -1 * coil;
          lx = -0.6 * coil;
          lean = 0.25 * coil;
          stance = coil;
          castSq = -0.12 * coil;
        } else {
          twist = -1.3 + easeOutCubic(clamp01(r * 1.4)) * (Math.PI * 2 + 1.3);
          rx = -1.2 * rel;
          rz = -1.3 * rel;
          hop = 0.18 * Math.sin(clamp01(r * 1.6) * Math.PI);
          castSq = 0.05 * rel;
        }
        break;
      }
    }
  }
  // affondo delle gambe: la destra avanti piegata, la sinistra indietro tesa
  // ── mostri: la carica prima del colpo si vede (anticipazione) e trema quando sta per partire ──
  if (tell >= 0 && ap >= 1) {
    const e = easeInOutSine(clamp01(tell / 0.75));
    const q = Math.sin(t * 62) * clamp01((tell - 0.55) / 0.45) ** 2 * 0.06;
    switch (style) {
      case 'morso':
        // si abbassa e tira indietro la testa, bocca spalancata
        headLunge = -0.7 * e;
        jawOpen = e;
        lean = -0.16 * e + q;
        push = -0.08 * e;
        castSq = -0.14 * e;
        stance = e;
        break;
      case 'artiglio':
        lx = -2.0 * e + q;
        rx = -2.0 * e - q;
        lz = 0.5 * e;
        rz = -0.5 * e;
        lean = -0.12 * e;
        castSq = -0.08 * e;
        stance = e;
        break;
      case 'affondo':
        rx = -0.7 * e + q;
        lx = -0.5 * e;
        push = -0.12 * e;
        lean = -0.14 * e;
        twist = 0.25 * e;
        stance = e;
        break;
      case 'tiro':
      case 'incanto':
        lx = -1.3 * e + q;
        rx = -1.4 * e;
        rz = 0.5 * e;
        lean = -0.1 * e;
        twist = 0.3 * e;
        break;
      case 'schianto':
        // l'arma sale sopra la testa con tutto il peso spostato indietro
        rx = -2.6 * e + q;
        lx = -2.4 * e + q;
        lean = -0.24 * e;
        twist = -0.2 * e;
        castSq = 0.06 * e;
        stance = e;
        break;
      default:
        rx = -2.1 * e + q;
        lx = 0.2 * e;
        rz = -0.35 * e;
        lean = -0.1 * e;
        twist = -0.4 * e;
        stance = e * 0.6;
    }
    if (rig.kind === 'quadrupede') {
      // a quattro zampe: si acquatta sulle zampe dietro
      lean = -0.2 * e + q;
      castSq = -0.16 * e;
    }
  }
  if (stance > 0 && !moving) {
    if (rig.legL) rig.legL.rotation.x += stance * 0.45;
    if (rig.legR) rig.legR.rotation.x -= stance * 0.55;
  }
  // la mossa a chiavi copre quanto pesa: braccia, busto, piedi
  let cala = 0;
  if (att && rec > 0) {
    const P = (a: number, n: Parameters<typeof canale>[1], k = rec) => a + (canale(att, n) - a) * k;
    // il busto chino porterebbe braccia e lama sotto terra: le spalle le tengono su
    const chino = Math.max(0, canale(att, 'china') - 0.15) * 0.95 * rec;
    lx = P(lx, 'ax') - chino;
    lz = P(lz, 'az');
    rx = P(rx, 'bx') - chino;
    rz = P(rz, 'bz');
    lean = P(lean, 'china');
    twist = P(twist, 'giro');
    push = P(push, 'avanti');
    side = P(side, 'lato');
    hop = P(hop, 'su');
    roll = P(roll, 'fianco');
    castSq = castSq * (1 - rec) - canale(att, 'tozzo') * rec;
    // camminando le gambe restano al passo
    const g = rec * (1 - mv * 0.9), apre = canale(att, 'apre') * g, ruota = -twist * canale(att, 'anche') * g;
    let alto = 0;
    for (const [o, n, segno] of [[rig.legL, 'gs', 1], [rig.legR, 'gd', -1]] as const) {
      if (!o) continue;
      o.rotation.x = P(o.rotation.x, n, g);
      o.rotation.y = ruota;
      o.rotation.z = -segno * apre;
      alto = Math.max(alto, Math.cos(o.rotation.x) * Math.cos(o.rotation.z));
    }
    // piedi larghi: il bacino scende quanto serve perché restino a terra
    if (rig.legL && alto > 0) cala = base(rig.legL).py * (1 - alto) * g;
  } else if (rig.recitaColpi) for (const o of [rig.legL, rig.legR]) if (o) o.rotation.y = o.rotation.z = 0;
  if (rig.armL) {
    rig.armL.rotation.x = lx;
    rig.armL.rotation.z = lz;
  }
  if (rig.asta) {
    // quanto conta il colpo (sale di scatto, scende piano) e dove deve guardare la testa dell'arma
    const inCast = charge >= 0 || (!!castPose && castAnim < 0.55);
    const rel = castPose && charge < 0 && inCast ? 1 - easeInOutSine(castAnim / 0.55) : 0;
    const punta = charge >= 0 && (castPose === 'tiro' || castPose === 'scatto' || castPose === 'turbine' || castPose === 'lancio');
    const vuole = Math.max(env, rel, punta ? clamp01(charge * 3) : 0);
    const a = rig.asta;
    const w = 1 - a.su;
    const nw = w + (vuole - w) * Math.min(1, dt * (vuole > w ? 26 : 9));
    a.su = 1 - nw;
    let mira = -1.5;
    if (ap < 1) {
      if (style === 'affondo') mira = combo === 3 ? -1.9 + 0.58 * sw : -1.6 + 0.1 * sw;
      else if (style === 'incanto') mira = combo === 2 ? -1.55 : -(1.45 + (combo === 3 ? 1.35 : 0.9) * (1 - sw));
      else mira = rx - 1.31; // la falce segue il braccio, come le spade
    } else if (castPose === 'turbine') mira = -1.5;
    a.tot = -2.88 + Math.sin(ms.ph) * mv * 0.05 + ms.lean * -0.5 + (mira + 2.88) * nw;
    // la mano che regge l'asta sta un po' avanti e in fuori, e camminando quasi non dondola
    const fermo = 1 - Math.max(nw, inCast ? 1 : 0, cast);
    rx += fermo * (-0.36 - armWalk * 0.72);
    rz += fermo * 0.3;
  }
  if (rig.armR) {
    rig.armR.rotation.x = rx;
    rig.armR.rotation.z = rz;
  }
  if (rig.armL) rig.armL.rotation.y = att && rec > 0 ? canale(att, 'ay') * rec : 0;
  if (rig.armR) rig.armR.rotation.y = att && rec > 0 ? canale(att, 'by') * rec : 0;
  tieniAsta(rig);
  if (rig.recitaColpi) posaLame(rig, rec);
  if (rig.extraLegs) {
    const quad = rig.kind === 'quadrupede';
    rig.extraLegs.forEach((l, i) => {
      const ph = quad ? (i === 0 || i === 3 ? 0 : Math.PI) : i * 1.7;
      const idle = rig.kind === 'ragno' ? Math.sin(t * 3 + i * 2.1) * 0.06 : 0;
      const gait = rig.kind === 'ragno' ? ms.ph * 1.3 + ph : ms.ph + ph;
      l.rotation.x = Math.sin(gait) * mv * (0.45 + 0.2 * stride) + idle * still + (rig.kind === 'ragno' ? atk * 0.25 * (i % 4 < 2 ? -1 : 0) : 0);
    });
  }
  if (rig.wings) {
    const fly = rig.kind === 'volante';
    const flap = Math.sin(t * (fly ? 18 : 5)) * (fly ? 0.85 : 0.22) + (fly ? atk * 0.6 : cast * 0.5);
    rig.wings[0].rotation.z = flap;
    rig.wings[1].rotation.z = -flap;
  }
  // testa: si guarda attorno da ferma, scatta in avanti per mordere
  if (rig.head) {
    const b = base(rig.head);
    // la testa guarda dove va: compensa il dondolio delle spalle, da ferma si guarda attorno
    rig.head.rotation.y = b.ry + still * Math.sin(t * 0.7) * 0.22 - twist * 0.6 * mv + headShake - ms.turn * 0.5 + hurt * Math.sin(t * 38) * 0.08;
    // recitando gli occhi restano sul bersaglio anche se il busto gira (le piroette no)
    if (att && rec > 0) rig.head.rotation.y += rec * (canale(att, 'testa') - (Math.abs(twist) < 1.6 ? twist * 0.7 : 0));
    rig.head.rotation.x = b.rx - (rig.insu ?? 0) + mv * (0.05 - ms.lean * 0.6) + still * Math.sin(t * 1.1) * 0.05 - cast * 0.25 + recoil * -0.3 + (att && rec > 0 ? rec * (canale(att, 'mento') - lean * 0.45) : 0);
    rig.head.position.z = b.pz + headLunge * 0.14;
  }
  if (rig.jaw) {
    const b = base(rig.jaw);
    const chatter = Math.max(0, Math.sin(t * 3.3)) * 0.12 + (moving ? Math.max(0, Math.sin(t * 9)) * 0.1 : 0);
    rig.jaw.rotation.x = b.rx + chatter + Math.max(jawOpen, hurt) * 0.7 + atk * 0.25;
  }
  if (rig.sway) {
    // follow-through: mantelli e code inseguono il corpo con una molla e oltrepassano un po' la posa
    // nelle abilità il mantello vola: indietro quando l'eroe spinge in avanti, su quando salta,
    // e freme mentre l'energia si accumula
    const target = mv * (0.2 + 0.18 * stride) + atk * 0.3 + Math.max(0, recoil) * 0.4 + ms.lean * 1.4 + Math.abs(push) * 1.8 + Math.abs(hop) * 0.6 + (charge >= 0 ? Math.sin(t * 22) * 0.1 * clamp01(charge) + 0.15 * clamp01(charge) : 0);
    let x = ud.cape ?? target;
    let v = ud.capeV ?? 0;
    for (let s = 0, n = Math.ceil(dt / (1 / 120)); s < n; s++) {
      const h = dt / n;
      v += (140 * (target - x) - 9 * v) * h;
      x += v * h;
    }
    ud.cape = x;
    ud.capeV = v;
    rig.sway.forEach((o, i) => {
      const b = base(o);
      const flutter = mv * Math.sin(t * 13 + i * 1.3) * 0.12 + still * Math.sin(t * 2.1 + i * 0.8) * 0.07;
      // le parti più lontane arrivano un po' dopo (overlap)
      // (i capelli sciolti pesano di più: si muovono meno, e quelli davanti non entrano mai nel petto)
      const g = (o.userData.sway as number | undefined) ?? 1;
      o.rotation.x = b.rx + (flutter + x * (1 + i * 0.15)) * g;
      // girandosi il mantello resta indietro e poi raggiunge il corpo
      o.rotation.z = b.rz - ms.turn * (0.5 + i * 0.12) * Math.min(1, Math.abs(g) * 1.6);
    });
  }
  if (rig.wag) {
    rig.wag.forEach((o, i) => {
      const b = base(o);
      // ogni segmento della coda arriva un po' dopo il precedente
      o.rotation.z = b.rz + Math.sin(t * (3 + 7 * mv) - i * 0.7) * (0.14 + 0.14 * mv) - ms.turn * (0.6 + i * 0.35);
    });
  }
  if (rig.spin) rig.spin.forEach((o, i) => (o.rotation.y = t * (1.4 + i * 0.5)));
  if (rig.pulse) {
    const k = 0.7 + 0.5 * (0.5 + 0.5 * Math.sin(t * 4.2));
    for (const m of rig.pulse) if (m.emissive.equals(m.userData.baseEmissive as THREE.Color)) m.emissiveIntensity = (m.userData.baseEI as number) * k;
  }

  // corpo: respiro, saltello del passo, fluttuazione, inclinazione d'attacco e contraccolpo
  const bb = base(rig.body);
  // il corpo sale a metà passo e scende quando il piede tocca: due volte per ciclo
  const bob = rig.kind === 'melma' ? Math.abs(Math.sin(t * 6)) * 0.12 : Math.abs(Math.sin(ms.ph)) * mv * (0.035 + 0.04 * stride) * (rig.kind === 'quadrupede' ? 0.7 : 1);
  // atterraggio: quando il salto finisce il corpo si schiaccia e rimbalza (molla, volume costante)
  const land = landing(ms, hop, dt);
  rig.body.position.y = rig.hover + bob + (rig.hover ? Math.sin(t * 3) * 0.08 : 0) + hop - cala;
  rig.body.position.z = push - recoil * 0.12;
  // da fermo il peso passa piano da un piede all'altro
  rig.body.position.x = side + still * Math.sin(t * 0.9) * 0.012;
  if (rig.kind === 'melma') {
    const sq = 1 + Math.sin(t * 6) * 0.08 + atk * 0.15;
    rig.body.scale.set(bb.s / sq, bb.s * sq, bb.s / sq);
  } else {
    // squash & stretch col volume conservato: si accuccia caricando, si allunga nel colpo,
    // si schiaccia quando viene colpito e appena appoggia il piede camminando
    const br = 1 + breath * (moving ? 0.008 : 0.02);
    const footfall = (1 - Math.abs(Math.sin(ms.ph))) ** 4 * 0.035 * mv;
    const sy = br * (1 - antic * 0.07 + snap * 0.08 - Math.max(0, recoil) * 0.08 - footfall + castSq - land - (att ? Math.max(-0.12, Math.min(0.2, att.sq)) : 0));
    const sxz = 1 / Math.sqrt(sy / br);
    rig.body.scale.set(bb.s * sxz, bb.s * sy, bb.s * sxz);
  }
  // a quattro zampe il galoppo fa beccheggiare il corpo
  const gallop = rig.kind === 'quadrupede' ? Math.sin(ms.ph * 2) * 0.05 * mv * stride : 0;
  rig.body.rotation.x = lean - recoil * 0.35 + gallop;
  rig.body.rotation.y = twist;
  // anche che dondolano a ogni passo; in curva ci si inclina verso l'interno
  rig.body.rotation.z = (rig.kind === 'fantasma' ? Math.sin(t * 1.3) * 0.08 : rig.kind === 'umano' ? Math.sin(ms.ph) * 0.045 * mv : 0) + roll + ms.turn * 0.35 + still * Math.sin(t * 0.9 + 1) * 0.012;
  // colpito: si piega nel verso del colpo e torna oltre la posa, a molla
  if (att && (att.px || att.pz)) {
    rig.body.rotation.x += Math.max(-0.6, Math.min(0.6, att.px));
    rig.body.rotation.z += Math.max(-0.5, Math.min(0.5, att.pz));
    rig.body.position.z += att.px * 0.3;
    rig.body.position.x -= att.pz * 0.3;
  }
}

/** Le lame in mano durante una mossa a chiavi: il polso le stende in fila col braccio o le tira indietro. */
function posaLame(rig: Rig, k: number) {
  const m = rig.mani, a = rig.att;
  if (!m) return;

  for (let i = 0; i < m.length; i++) {
    const o = m[i];
    if (!o.userData.unito || (o.parent !== rig.armR && o.parent !== rig.armL)) continue;
    const b = base(o);
    if (rig.asta?.o === o) {
      if (!a || k <= 0) continue;
      o.rotation.x += (canale(a, 'polso') - 1.309 - o.rotation.x) * k;
      o.rotation.z += (canale(a, 'polsoZ') - o.rotation.z) * k;
      o.position.y += (-0.38 - o.position.y) * k;
      o.position.z += (0.05 - o.position.z) * k;
      o.updateMatrix();
      rig.tip?.copy(rig.asta.punta).applyMatrix4(o.matrix);
      continue;
    }
    const main = o.parent === rig.armR;
    o.rotation.x = b.rx + (a && k > 0 ? canale(a, main ? 'polso' : 'polsoA') * k : 0);
    o.rotation.z = b.rz + (a && k > 0 && main ? canale(a, 'polsoZ') * k : 0);
  }
}

/**
 * Contorno scuro di un pixel attorno ai personaggi (tecnica "inverted hull"): una copia del
 * modello gonfiata lungo le normali e vista dal dietro. Stacca eroi e mostri dal terreno e
 * rende le sagome ordinate. Aggancia i vertici alla stessa griglia del modello, così il bordo
 * non scivola rispetto al corpo.
 */
const outlineMat = (() => {
  const m = new THREE.MeshBasicMaterial({ color: '#140c0a', side: THREE.BackSide });
  m.userData.steady = true;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.retroSnap = retroSnap;
    sh.vertexShader =
      'uniform vec2 retroSnap;\n' +
      sh.vertexShader
        .replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 0.014;')
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          {
            vec2 ndc = gl_Position.xy / gl_Position.w;
            ndc = floor(ndc * retroSnap + 0.5) / retroSnap;
            gl_Position.xy = ndc * gl_Position.w;
            // un filo più indietro del corpo: dove il guscio sfiorava la superficie spuntava a puntini scuri
            vec4 dietro = projectionMatrix * vec4(mvPosition.xy, mvPosition.z - 0.055 * max(1.0, length(modelViewMatrix[0].xyz)), 1.0);
            gl_Position.z = dietro.z / dietro.w * gl_Position.w;
          }`,
        );
  };
  m.customProgramCacheKey = () => 'contorno';
  return m;
})();

/**
 * Guscio del contorno per una parte del corpo: una forma sola per tutti i suoi pezzi, coi vertici
 * vicini (e rivolti dalla stessa parte) uniti. Del guscio si vede solo il bordo, quindi i dettagli
 * del modello non servono: stessa linea scura con molti meno triangoli e meno disegni.
 */
function guscio(pezzi: { g: THREE.BufferGeometry; n: number; m: THREE.Matrix4 }[]): THREE.BufferGeometry | null {
  const CELLA = 0.026;
  // chiavi numeriche (12 bit per asse, 27 direzioni; 17 bit per vertice): le stringhe costavano un terzo del modello
  const celle = new Map<number, number>();
  const pos: number[] = [], nor: number[] = [], peso: number[] = [], idx: number[] = [];
  const p = new THREE.Vector3(), q = new THREE.Vector3(), nm = new THREE.Matrix3();
  const visti = new Set<number>();
  for (const { g, n, m } of pezzi) {
    const P = g.attributes.position, N = g.attributes.normal, I = g.index;
    nm.getNormalMatrix(m);
    const gira = m.determinant() < 0;
    const di = new Int32Array(P.count).fill(-1);
    const vert = (i: number) => {
      if (di[i] >= 0) return di[i];
      p.fromBufferAttribute(P, i).applyMatrix4(m);
      q.fromBufferAttribute(N, i).applyMatrix3(nm).normalize();
      // la direzione fa parte della cella: le due facce di una lama sottile restano due
      const k = (((Math.round(p.x / CELLA) + 2048) * 4096 + Math.round(p.y / CELLA) + 2048) * 4096 + Math.round(p.z / CELLA) + 2048) * 27 + (Math.round(q.x * 0.75) + 1) * 9 + (Math.round(q.y * 0.75) + 1) * 3 + Math.round(q.z * 0.75) + 1;
      let v = celle.get(k);
      if (v === undefined) {
        celle.set(k, (v = peso.length));
        pos.push(0, 0, 0);
        nor.push(0, 0, 0);
        peso.push(0);
      }
      pos[v * 3] += p.x;
      pos[v * 3 + 1] += p.y;
      pos[v * 3 + 2] += p.z;
      nor[v * 3] += q.x;
      nor[v * 3 + 1] += q.y;
      nor[v * 3 + 2] += q.z;
      peso[v]++;
      return (di[i] = v);
    };
    for (let t = 0; t + 2 < n; t += 3) {
      const a = vert(I ? I.getX(t) : t);
      let b = vert(I ? I.getX(t + 1) : t + 1), c = vert(I ? I.getX(t + 2) : t + 2);
      if (gira) [b, c] = [c, b];
      if (a === b || b === c || a === c) continue;
      const lo = Math.min(a, b, c);
      const k = lo === a ? (a * 131072 + b) * 131072 + c : lo === b ? (b * 131072 + c) * 131072 + a : (c * 131072 + a) * 131072 + b;
      if (visti.has(k)) continue;
      visti.add(k);
      idx.push(a, b, c);
    }
  }
  if (!idx.length) return null;
  for (let v = 0; v < peso.length; v++) for (let k = 0; k < 3; k++) pos[v * 3 + k] /= peso[v];
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setIndex(idx);
  return out;
}

function outline(rig: Rig): Rig {
  // le parti che si animano da sole tengono il loro guscio; il resto si unisce a quello della parte
  const mosse = new Set<unknown>([...(rig.sway ?? []), ...(rig.spin ?? []), ...(rig.wag ?? []), rig.jaw]);
  const add = new Map<THREE.Object3D, { g: THREE.BufferGeometry; n: number; m: THREE.Matrix4 }[]>();
  rig.root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || m.userData.contorno) return;
    const mat = m.material as THREE.MeshStandardMaterial;
    // solo i pezzi pieni: niente vetri, ali trasparenti, aure e luci
    if (Array.isArray(mat) || !mat.isMeshStandardMaterial || mat.transparent || mat.side === THREE.DoubleSide || m.geometry.morphAttributes.position) return;
    const total = m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count;
    // occhi, bocca, stemmi e crepe sono ritagli senza spessore: il contorno non li ridisegna
    const pieno = m.geometry.userData.piatto ? 0 : ((m.geometry.userData.pieno as number | undefined) ?? total);
    if (!pieno) return;
    const solo = !m.parent || mosse.has(m) || !m.visible || m.children.length > 0;
    const dove = solo ? m : m.parent!;
    if (!solo) m.updateMatrix();
    const l = add.get(dove) ?? add.set(dove, []).get(dove)!;
    l.push({ g: m.geometry, n: pieno, m: solo ? new THREE.Matrix4() : m.matrix.clone() });
  });
  for (const [dove, l] of add) {
    const geo = guscio(l);
    if (!geo) continue;
    const hull = new THREE.Mesh(geo, outlineMat);
    hull.userData.contorno = true;
    hull.castShadow = false;
    hull.receiveShadow = false;
    dove.add(hull);
  }
  return rig;
}

export function buildHero(def: HeroDef, skin: Skin, arma?: WeaponLook, gear?: readonly GearDef[]): Rig {
  return outline(compactRig(buildHeroRaw(def, skin, arma, gear), true));
}
export function buildEnemy(def: EnemyDef): Rig {
  return outline(compactRig(buildEnemyRaw(def), true));
}
export function buildSummon(kind: string): Rig {
  return outline(compactRig(buildSummonRaw(kind), true));
}

/**
 * Un personaggio è fatto di un centinaio di pezzi (occhi, pupille, sopracciglia, fibbie...):
 * su telefono ogni pezzo è una chiamata di disegno. Qui i pezzi fermi attaccati alla stessa
 * parte del corpo si fondono in una mesh sola, con il colore nei vertici. Le parti che si
 * animano (braccia, gambe, testa, mantello, coda, rune) restano separate e si muovono come prima.
 */
function compactRig(rig: Rig, hoist = false): Rig {
  if ((globalThis as { __noCompact?: boolean }).__noCompact) return rig;
  const keep = new Set<THREE.Object3D>([rig.root, rig.body]);
  for (const o of [rig.legL, rig.legR, rig.armL, rig.armR, rig.head, rig.jaw, rig.pain, ...(rig.wings ?? []), ...(rig.extraLegs ?? []), ...(rig.sway ?? []), ...(rig.wag ?? []), ...(rig.spin ?? [])]) if (o) keep.add(o);
  const pulse = new Set(rig.pulse ?? []);
  const own = new Set(rig.mats);
  const vcMats = new Map<string, THREE.MeshStandardMaterial>();
  // (un gruppo segnato `unito` si muove da solo e resta intero: fiammelle, faville in orbita)
  // i gruppi che nessuno anima (fibbie, teschi, code di stoffa cucite addosso) si sciolgono: i loro
  // pezzi salgono fino alla parte del corpo che si muove davvero e lì si fondono in una mesh sola
  if (hoist) {
    const lift = (part: THREE.Object3D, node: THREE.Object3D, m: THREE.Matrix4) => {
      for (const c of [...node.children]) {
        if (keep.has(c) || c.userData.unito) {
          if (node !== part) {
            c.updateMatrix();
            c.matrix.premultiply(m).decompose(c.position, c.quaternion, c.scale);
            part.add(c);
          }
          lift(c, c, new THREE.Matrix4());
          continue;
        }
        c.updateMatrix();
        const w = new THREE.Matrix4().multiplyMatrices(m, c.matrix);
        if ((c as THREE.Mesh).isMesh && !c.children.length) {
          if (node === part) continue;
          // la forma si porta nelle coordinate della parte (anche se il gruppo era storto o schiacciato)
          const mesh = c as THREE.Mesh;
          mesh.geometry = mesh.geometry.clone().applyMatrix4(w);
          if (mesh.geometry.userData.liscio) morbida(mesh.geometry);
          if (w.determinant() < 0) flipWinding(mesh.geometry);
          mesh.position.set(0, 0, 0);
          mesh.quaternion.identity();
          mesh.scale.set(1, 1, 1);
          part.add(mesh);
        } else if (!(c as THREE.Mesh).isMesh) {
          lift(part, c, w);
          if (!c.children.length) c.parent?.remove(c);
        }
      }
    };
    lift(rig.root, rig.root, new THREE.Matrix4());
  }
  const parents: THREE.Object3D[] = [];
  rig.root.traverse((o) => parents.push(o));
  for (const parent of parents) {
    const groups = new Map<string, THREE.Mesh[]>();
    for (const c of parent.children) {
      const m = c as THREE.Mesh;
      if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || m.children.length || keep.has(m) || !m.visible) continue;
      const mat = m.material as THREE.MeshStandardMaterial;
      if (Array.isArray(mat) || !mat.isMeshStandardMaterial || mat.map || m.geometry.morphAttributes.position) continue;
      const vc = own.has(mat) && !pulse.has(mat);
      const key = vc ? `vc|${mat.emissive.getHex()}|${mat.emissiveIntensity}|${mat.opacity}|${mat.roughness}|${mat.metalness}|${mat.side}|${mat.flatShading}` : mat.uuid;
      let list = groups.get(key);
      if (!list) groups.set(key, (list = []));
      list.push(m);
    }
    for (const [key, list] of groups) {
      if (list.length < 2) continue;
      // prima i pezzi pieni, poi i ritagli piatti: il contorno disegna solo la prima parte
      const flat = (m: THREE.Mesh) => !!m.geometry.userData.piatto;
      list.sort((x, y) => Number(flat(x)) - Number(flat(y)));
      const vc = key.startsWith('vc|');
      const allIndexed = list.every((m) => m.geometry.index);
      const geos = list.map((m) => {
        m.updateMatrix();
        let g = m.geometry.clone();
        for (const a of Object.keys(g.attributes)) if (a !== 'position' && a !== 'normal' && !(vc && a === 'color')) g.deleteAttribute(a);
        if (!allIndexed && g.index) g = g.toNonIndexed();
        g.clearGroups();
        g.applyMatrix4(m.matrix);
        // un pezzo specchiato (scala negativa) ha i triangoli girati: si rimettono nel verso giusto
        if (m.matrix.determinant() < 0) flipWinding(g);
        if (vc) {
          const col = (m.material as THREE.MeshStandardMaterial).color;
          const n = g.attributes.position.count;
          const arr = new Float32Array(n * 3);
          // le forme scolpite hanno già il colore anello per anello; a tutti i pezzi si aggiunge
          // un filo di luce dove guardano in su e d'ombra dove guardano in giù (dipinto, non calcolato)
          const own = g.attributes.color as THREE.BufferAttribute | undefined;
          const nrm = g.attributes.normal;
          for (let i = 0; i < n; i++) {
            const t = nrm ? 1 + 0.16 * nrm.getY(i) : 1;
            arr[i * 3] = col.r * t * (own ? own.getX(i) : 1);
            arr[i * 3 + 1] = col.g * t * (own ? own.getY(i) : 1);
            arr[i * 3 + 2] = col.b * t * (own ? own.getZ(i) : 1);
          }
          g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
        }
        // applyMatrix4 riporta le normali a uno: la pelle morbida si segna di nuovo
        if (m.geometry.userData.liscio) morbida(g);
        return g;
      });
      const merged = mergeGeometries(geos, false);
      if (!merged) continue;
      merged.userData = { pieno: geos.reduce((n, g, i) => (flat(list[i]) ? n : n + (g.index ? g.index.count : g.attributes.position.count)), 0) };
      let mat: THREE.MeshStandardMaterial;
      if (vc) {
        const src = list[0].material as THREE.MeshStandardMaterial;
        let vm = vcMats.get(key);
        if (!vm) {
          vm = src.clone();
          vm.color.set('#ffffff');
          vm.vertexColors = true;
          vm.userData = { baseEmissive: src.emissive.clone(), baseEI: src.emissiveIntensity };
          vcMats.set(key, vm);
        }
        mat = vm;
      } else mat = list[0].material as THREE.MeshStandardMaterial;
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = true;
      mesh.renderOrder = list[0].renderOrder;
      for (const m of list) parent.remove(m);
      parent.add(mesh);
    }
  }
  // l'elenco dei materiali (per lampi, bagliori e tinte) diventa quello davvero in uso
  const used = new Set<THREE.MeshStandardMaterial>();
  rig.root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
    if (m && !Array.isArray(m) && (own.has(m) || [...vcMats.values()].includes(m))) used.add(m);
  });
  rig.mats = [...used];
  return rig;
}

/**
 * Chi sta in mezzo alla folla (gli abitanti alle feste: venti persone, una ventina di disegni l'una):
 * i pezzi dello stesso materiale delle varie parti del corpo diventano una mesh sola, con le parti come
 * ossa. Ognuna si muove esattamente come prima; il viso, le trasparenze e le parti nascoste restano a sé.
 */
export function unisciFolla(rig: Rig): Rig {
  const gruppi = new Map<string, THREE.Mesh[]>();
  const visita = (o: THREE.Object3D) => {
    if (o === rig.viso?.gruppo || o === rig.pain || !o.visible) return;
    const m = o as THREE.Mesh;
    if (m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh && !Array.isArray(m.material) && !m.material.transparent && !m.geometry.morphAttributes.position && m.renderOrder === 0) {
      const k = [m.material.uuid, !!m.geometry.attributes.color, !!m.geometry.attributes.uv].join();
      const l = gruppi.get(k);
      if (l) l.push(m);
      else gruppi.set(k, [m]);
    }
    for (const c of o.children) visita(c);
  };
  visita(rig.root);
  const liste = [...gruppi.values()].filter((l) => l.length > 1);
  if (!liste.length) return rig;
  rig.root.updateMatrixWorld(true);
  const ossa: THREE.Bone[] = [];
  const osso = new Map<THREE.Object3D, number>();
  const nuove: [THREE.BufferGeometry, THREE.Mesh][] = [];
  for (const l of liste) {
    const geos = l.map((m) => {
      let i = osso.get(m);
      if (i === undefined) osso.set(m, (i = ossa.push(m as unknown as THREE.Bone) - 1));
      const g = new THREE.BufferGeometry();
      const src = m.geometry;
      for (const a of ['position', 'normal', 'uv', 'color']) if (src.attributes[a]) g.setAttribute(a, src.attributes[a].clone());
      const n = src.attributes.position.count;
      g.setIndex(src.index ? src.index.clone() : Array.from({ length: n }, (_, q) => q));
      if (m.matrixWorld.determinant() < 0) flipWinding(g);
      const si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
      for (let v = 0; v < n; v++) (si[v * 4] = i!), (sw[v * 4] = 255);
      g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
      return g;
    });
    const uno = mergeGeometries(geos, false);
    if (uno) nuove.push([uno, l[0]]);
    else return rig;
  }
  const scheletro = new THREE.Skeleton(ossa, ossa.map(() => new THREE.Matrix4()));
  const sfera = new THREE.Sphere(new THREE.Vector3(0, rig.height * 0.5, 0), Math.max(1.6, rig.height));
  // le parti restano solo come ossa: la loro forma ora sta nel pezzo unito, tenerla doppia è memoria persa
  const niente = new THREE.BufferGeometry();
  for (const l of liste)
    for (const m of l) {
      m.layers.disableAll();
      m.geometry = niente;
    }
  for (const [g, m] of nuove) {
    const pelle = new THREE.SkinnedMesh(g, m.material);
    pelle.userData.contorno = m.userData.contorno;
    pelle.bind(scheletro, new THREE.Matrix4());
    // una volta per tutte: il contatore di three.js rifarebbe il conto su ogni vertice
    pelle.boundingSphere = sfera;
    rig.root.add(pelle);
  }
  return rig;
}

function flipWinding(g: THREE.BufferGeometry) {
  if (g.index) {
    const ix = g.index.array as Uint16Array | Uint32Array;
    for (let i = 0; i < ix.length; i += 3) {
      const t = ix[i + 1];
      ix[i + 1] = ix[i + 2];
      ix[i + 2] = t;
    }
    g.index.needsUpdate = true;
    return;
  }
  for (const name of Object.keys(g.attributes)) {
    const a = g.attributes[name] as THREE.BufferAttribute;
    const s = a.itemSize;
    const arr = a.array as Float32Array;
    for (let i = 0; i < a.count; i += 3) {
      for (let k = 0; k < s; k++) {
        const t = arr[(i + 1) * s + k];
        arr[(i + 1) * s + k] = arr[(i + 2) * s + k];
        arr[(i + 2) * s + k] = t;
      }
    }
    a.needsUpdate = true;
  }
}

// --- talenti e compagni ---
// I compagni animali (render/pets.ts) si costruiscono con gli stessi attrezzi dei mostri.
export { Kit, at, group, outline, compactRig, flipWinding };
