// Gli eroi della squadra restano pronti: prima ogni cambio rifaceva il modello da capo, a metà della lotta.
// Chi esce torna in panchina e rientra com'era appena costruito (posa, colori, viso), senza strascichi della mossa lasciata a metà.
import * as THREE from 'three';
import { posaArmi } from './barca';
import type { Rig } from './models';

/** quanti modelli fermi si tengono: due squadre e un paio di cambi d'abito */
const PANCHINA = 8;

type Mat = THREE.MeshStandardMaterial;
interface Foto {
  chiave: string;
  altezza: number;
  asta?: { su: number; tot: number };
  nodi: { o: THREE.Object3D; padre: THREE.Object3D | null; p: THREE.Vector3; q: THREE.Quaternion; s: THREE.Vector3; ordine: THREE.EulerOrder; vis: boolean; dati: Record<string, unknown>; mat?: THREE.Material | THREE.Material[] }[];
  mat: { m: Mat; c?: THREE.Color; e?: THREE.Color; ei: number; op: number; tr: boolean; dw: boolean }[];
}

function fotografa(chiave: string, rig: Rig): Foto {
  const f: Foto = { chiave, altezza: rig.height, asta: rig.asta && { su: rig.asta.su, tot: rig.asta.tot }, nodi: [], mat: [] };
  const visti = new Set<THREE.Material>();
  rig.root.traverse((o) => {
    const mat = (o as THREE.Mesh).material;
    f.nodi.push({ o, padre: o === rig.root ? null : o.parent, p: o.position.clone(), q: o.quaternion.clone(), s: o.scale.clone(), ordine: o.rotation.order, vis: o.visible, dati: { ...o.userData }, mat });
    for (const x of mat ? (Array.isArray(mat) ? mat : [mat]) : []) {
      if (visti.has(x)) continue;
      visti.add(x);
      const m = x as Mat;
      f.mat.push({ m, c: m.color?.clone(), e: m.emissive?.clone(), ei: m.emissiveIntensity, op: m.opacity, tr: m.transparent, dw: m.depthWrite });
    }
  });
  return f;
}

function rimetti(rig: Rig, f: Foto) {
  posaArmi(rig, false);
  const suoi = new Set(f.nodi.map((n) => n.o));
  const estranei: THREE.Object3D[] = [];
  rig.root.traverse((o) => void (suoi.has(o) || estranei.push(o)));
  for (const o of estranei) o.removeFromParent();
  for (const n of f.nodi) {
    if (n.padre && n.o.parent !== n.padre) n.padre.add(n.o);
    n.o.rotation.order = n.ordine;
    n.o.position.copy(n.p);
    n.o.quaternion.copy(n.q);
    n.o.scale.copy(n.s);
    n.o.visible = n.vis;
    // passo, inclinazione e molle della camminata stanno qui: si riparte da fermi
    n.o.userData = { ...n.dati };
    if (n.mat) (n.o as THREE.Mesh).material = n.mat;
  }
  for (const { m, c, e, ei, op, tr, dw } of f.mat) {
    if (c) m.color.copy(c);
    if (e) m.emissive.copy(e);
    m.emissiveIntensity = ei;
    m.opacity = op;
    m.transparent = tr;
    m.depthWrite = dw;
  }
  rig.height = f.altezza;
  if (rig.asta && f.asta) Object.assign(rig.asta, f.asta);
  rig.att = undefined;
  if (rig.viso) Object.assign(rig.viso, { umore: 'neutra', lampo: null, lampoT: 0, guarda: null, parla: 0, stanco: 0, fermo: false });
}

export class Riserva {
  private foto = new WeakMap<Rig, Foto>();
  private ferme: { chiave: string; rig: Rig }[] = [];
  /** quanti modelli esistono di ognuno, in scena o in panchina */
  private vivi = new Map<string, number>();

  constructor(private butta: (rig: Rig) => void) {}

  /** dalla panchina, o costruito adesso */
  prendi(chiave: string, fai: () => Rig): Rig {
    const i = this.ferme.findIndex((f) => f.chiave === chiave);
    if (i >= 0) {
      const { rig } = this.ferme.splice(i, 1)[0];
      rimetti(rig, this.foto.get(rig)!);
      return rig;
    }
    const rig = fai();
    this.foto.set(rig, fotografa(chiave, rig));
    this.vivi.set(chiave, (this.vivi.get(chiave) ?? 0) + 1);
    return rig;
  }

  /** torna in panchina; falso = non è un eroe, chi chiama lo butta */
  riponi(rig: Rig): boolean {
    const f = this.foto.get(rig);
    if (!f) return false;
    rig.root.removeFromParent();
    this.ferme.push({ chiave: f.chiave, rig });
    if (this.ferme.length > PANCHINA) {
      const via = this.ferme.shift()!;
      const n = (this.vivi.get(via.chiave) ?? 1) - 1;
      if (n) this.vivi.set(via.chiave, n);
      else this.vivi.delete(via.chiave);
      this.foto.delete(via.rig);
      this.butta(via.rig);
    }
    return true;
  }

  /** costruisce in anticipo chi non c'è ancora; vero = ne ha fatto uno (basta per questo fotogramma) */
  prepara(chiave: string, fai: () => Rig): boolean {
    if (this.vivi.has(chiave)) return false;
    this.riponi(this.prendi(chiave, fai));
    return true;
  }
}
