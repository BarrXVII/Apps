// Vene di minerale e di cristallo nel mondo aperto: un masso basso a più toni con pepite di
// metallo o ciuffi di cristalli che brillano. Tutte le vene stanno in poche mesh a istanze
// (un masso per tutte, un tipo di pepita o cristallo per tipo): 6 chiamate di disegno in tutto.
// Una vena picconata resta un mucchio di sassi senza luce finché non torna piena.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { cristallo, masso } from './forme';
import type { Vein, VeinKind } from '../game/veins';
import type { RegionId } from '../game/overworld';

const KINDS: VeinKind[] = ['ferro-grezzo', 'argento-lunare', 'ferro-nero', 'quarzo', 'cristallo-runico'];
const ORE: Record<VeinKind, { color: string; emissive: string; ei: number; metal: number; rough: number; crystal: boolean }> = {
  'ferro-grezzo': { color: '#b07a52', emissive: '#ff9a5a', ei: 0.18, metal: 0.7, rough: 0.45, crystal: false },
  'argento-lunare': { color: '#e2ecff', emissive: '#bcd4ff', ei: 0.55, metal: 0.85, rough: 0.3, crystal: false },
  'ferro-nero': { color: '#3a3446', emissive: '#ff6a2a', ei: 0.9, metal: 0.8, rough: 0.35, crystal: false },
  quarzo: { color: '#e8f6ff', emissive: '#9fdcff', ei: 0.75, metal: 0.1, rough: 0.2, crystal: true },
  'cristallo-runico': { color: '#c49cff', emissive: '#9a6aff', ei: 1.2, metal: 0.1, rough: 0.2, crystal: true },
};
/** colore della roccia di ogni regione (si fonde col terreno) */
const ROCK_TINT: Partial<Record<RegionId, string>> = {
  prati: '#9a9284', bosco: '#7e7a6c', palude: '#727464', cimitero: '#86868e', cenere: '#6a5a52', dune: '#d0b080', gelo: '#d4dee8', selva: '#6e5e80',
};

let mats: { rock: THREE.MeshStandardMaterial; ore: Record<VeinKind, THREE.MeshStandardMaterial> } | null = null;
let geos: { rock: THREE.BufferGeometry; nugget: THREE.BufferGeometry; crystal: THREE.BufferGeometry } | null = null;

function materials() {
  if (mats) return mats;
  const rock = new THREE.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.95, flatShading: true });
  rock.userData.steady = true;
  const ore = {} as Record<VeinKind, THREE.MeshStandardMaterial>;
  for (const k of KINDS) {
    const o = ORE[k];
    const m = new THREE.MeshStandardMaterial({ color: o.color, emissive: new THREE.Color(o.emissive), emissiveIntensity: o.ei, metalness: o.metal, roughness: o.rough, flatShading: true });
    m.userData.steady = true;
    m.userData.baseEI = o.ei;
    ore[k] = m;
  }
  mats = { rock, ore };
  return mats;
}

/** colora una geometria con due toni: chiaro in alto, scuro alla base (come la luce di allora) */
function twoTone(g: THREE.BufferGeometry, top: string, bottom: string, y0: number, y1: number) {
  const pos = g.attributes.position;
  const a = new THREE.Color(top), b = new THREE.Color(bottom), c = new THREE.Color();
  const col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const k = Math.max(0, Math.min(1, (pos.getY(i) - y0) / (y1 - y0)));
    c.copy(b).lerp(a, k);
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

function geometries() {
  if (geos) return geos;
  // masso: tre sassi sfaccettati appoggiati, più larghi che alti (non uno sopra l'altro)
  const parts: THREE.BufferGeometry[] = [];
  const stone = (seed: number, rx: number, ry: number, rz: number, x: number, z: number, rot: number) => {
    const g = masso(seed, rx, ry, rz, 15);
    g.deleteAttribute('tono');
    g.rotateY(rot);
    g.translate(x, ry * 0.55, z);
    parts.push(twoTone(g, '#ffffff', '#5a5a5a', 0, ry * 1.5));
  };
  // lastra spaccata al centro, spalle più basse e detriti ai piedi
  stone(3, 0.36, 0.34, 0.27, -0.02, -0.03, 0.4);
  stone(8, 0.25, 0.2, 0.22, 0.31, 0.12, 1.1);
  stone(5, 0.22, 0.22, 0.19, -0.29, 0.14, 2.2);
  stone(11, 0.13, 0.09, 0.12, 0.1, 0.36, 0.7);
  stone(14, 0.09, 0.07, 0.09, -0.12, 0.4, 0.2);
  stone(15, 0.08, 0.06, 0.07, 0.42, 0.34, 0.9);
  const rock = mergeGeometries(parts)!;
  rock.computeVertexNormals();
  // pepite: grumi incastrati nel masso, che spuntano dalla superficie
  const nug: THREE.BufferGeometry[] = [];
  for (const [x, y, z, r] of [[0.06, 0.4, 0.16, 0.085], [-0.14, 0.33, 0.2, 0.065], [0.3, 0.25, 0.26, 0.065], [-0.3, 0.27, 0.24, 0.06], [0.16, 0.42, 0.02, 0.06], [0.0, 0.2, 0.3, 0.055], [0.38, 0.2, 0.08, 0.05]] as const) {
    // grumi sfaccettati di forma diversa, a filo della roccia, come una vena che la attraversa
    const g = masso(Math.round(x * 50 + y * 30), r * 1.25, r, r, 11);
    g.deleteAttribute('tono');
    g.translate(x, y, z);
    nug.push(g);
  }
  const nugget = mergeGeometries(nug)!;
  // cristalli: prismi esagonali con la punta, che escono dal masso a raggiera
  const cr: THREE.BufferGeometry[] = [];
  for (const [x, z, len, r, tx, tz] of [[0.02, 0.04, 0.62, 0.07, 0.1, -0.05], [0.16, 0.12, 0.44, 0.055, -0.45, -0.5], [-0.14, 0.1, 0.48, 0.06, -0.35, 0.45], [0.1, -0.12, 0.36, 0.045, 0.55, 0.2], [-0.04, 0.24, 0.3, 0.04, -0.6, 0.1]] as const) {
    const g = cristallo(r * 1.25, len * 1.1, Math.round(x * 40), 6);
    g.deleteAttribute('tono');
    g.rotateZ(tz);
    g.rotateX(tx);
    g.translate(x, 0.18, z);
    cr.push(g);
  }
  const crystal = mergeGeometries(cr)!;
  crystal.computeVertexNormals();
  geos = { rock, nugget, crystal };
  return geos;
}

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

export class VeinLayer {
  group = new THREE.Group();
  private rock: THREE.InstancedMesh;
  private ore = new Map<VeinKind, { mesh: THREE.InstancedMesh; idx: number[] }>();
  /** per ogni vena: in che mesh di pepite sta e a che indice */
  private slot: { kind: VeinKind; k: number; m: THREE.Matrix4; rubble: THREE.Matrix4 }[] = [];
  private mined: boolean[] = [];
  private t = 0;

  constructor(private veins: readonly Vein[]) {
    const M = materials();
    const G = geometries();
    this.rock = new THREE.InstancedMesh(G.rock, M.rock, Math.max(1, veins.length));
    this.rock.count = veins.length;
    const counts = new Map<VeinKind, number>();
    for (const v of veins) counts.set(v.kind, (counts.get(v.kind) ?? 0) + 1);
    for (const k of KINDS) {
      const n = counts.get(k) ?? 0;
      if (!n) continue;
      const mesh = new THREE.InstancedMesh(ORE[k].crystal ? G.crystal : G.nugget, M.ore[k], n);
      this.ore.set(k, { mesh, idx: [] });
    }
    const q = new THREE.Quaternion();
    const tint = new THREE.Color();
    const used = new Map<VeinKind, number>();
    veins.forEach((v, i) => {
      const s = 0.9 + ((v.i * 37) % 7) * 0.04;
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), v.rot);
      const m = new THREE.Matrix4().compose(new THREE.Vector3(v.x + 0.5 + v.ox, 0, v.y + 0.5 + v.oz), q, new THREE.Vector3(s, s, s));
      const rubble = new THREE.Matrix4().compose(new THREE.Vector3(v.x + 0.5 + v.ox, -0.06, v.y + 0.5 + v.oz), q, new THREE.Vector3(s * 0.85, s * 0.55, s * 0.85));
      this.rock.setMatrixAt(i, m);
      this.rock.setColorAt(i, tint.set(ROCK_TINT[v.region] ?? '#8a8478'));
      const k = used.get(v.kind) ?? 0;
      used.set(v.kind, k + 1);
      this.ore.get(v.kind)!.mesh.setMatrixAt(k, m);
      this.slot.push({ kind: v.kind, k, m, rubble });
      this.mined.push(false);
    });
    this.rock.instanceMatrix.needsUpdate = true;
    if (this.rock.instanceColor) this.rock.instanceColor.needsUpdate = true;
    this.group.add(this.rock);
    for (const o of this.ore.values()) {
      o.mesh.instanceMatrix.needsUpdate = true;
      this.group.add(o.mesh);
    }
    // il mondo è fermo: le matrici si calcolano una volta
    for (const c of this.group.children) {
      c.castShadow = false;
      c.receiveShadow = false;
    }
  }

  /** La vena è stata picconata (true) o è tornata piena (false). */
  setMined(i: number, mined: boolean) {
    if (this.mined[i] === mined || !this.slot[i]) return;
    this.mined[i] = mined;
    const s = this.slot[i];
    this.rock.setMatrixAt(i, mined ? s.rubble : s.m);
    this.rock.instanceMatrix.needsUpdate = true;
    const o = this.ore.get(s.kind)!;
    o.mesh.setMatrixAt(s.k, mined ? ZERO : s.m);
    o.mesh.instanceMatrix.needsUpdate = true;
  }

  isMined(i: number) {
    return !!this.mined[i];
  }

  /** i cristalli respirano piano di luce (un valore per tipo, niente per istanza) */
  tick(dt: number) {
    this.t += dt;
    const M = materials();
    const k = 0.75 + 0.25 * Math.sin(this.t * 2.2);
    for (const kind of ['quarzo', 'cristallo-runico', 'ferro-nero'] as const) M.ore[kind].emissiveIntensity = (M.ore[kind].userData.baseEI as number) * k;
  }

  get count() {
    return this.veins.length;
  }

  /** Per warmUp: una vena per tipo, con gli stessi materiali (programmi compilati prima di giocare). */
  static warmObjects(): THREE.Object3D[] {
    const M = materials();
    const G = geometries();
    const out: THREE.Object3D[] = [];
    const rock = new THREE.InstancedMesh(G.rock, M.rock, 1);
    rock.setMatrixAt(0, new THREE.Matrix4());
    rock.setColorAt(0, new THREE.Color('#888888'));
    out.push(rock);
    for (const k of KINDS) {
      const m = new THREE.InstancedMesh(ORE[k].crystal ? G.crystal : G.nugget, M.ore[k], 1);
      m.setMatrixAt(0, new THREE.Matrix4());
      out.push(m);
    }
    return out;
  }
}
