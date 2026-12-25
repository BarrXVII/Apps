import type { Rete } from './pianta';
import type { IdFerro } from './ferri';
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { R, mondo, strato, CASA, MOBILE, PEZZO, IO, NEMICO, BAMBOLA, FORI, TUTTO, v3, q4 } from './fisica';
import { caso, crepa, quadro, scritta, type Texture } from './tex';
import type { IdSostanza } from './dati';
import { ARREDO, type IdTrappola, type PezzoCasa, type Posto } from './mondo';
import { abete, facce, pezzo, rivestita, scheggia, sfaccetta, tappeto, type Stile, type Grana } from './poli';
import { cielo, pulviscolo, raggio } from './atmosfera';
import { ALTRI, costruisci } from './locali';
import { costruisciPaese } from './paese';
import { accendi } from './terreno';

export type Mat = keyof Texture | 'luce' | 'bottiglia' | 'bianco' | 'schermo' | 'oro' | 'verdefoglia' | 'arancio' | 'bverde' | 'rossovivo' | 'specchio' | 'birra' | 'feltro' | 'neon' | 'schermoc' | 'sugo' | 'crosta' | 'acqua' | 'brace' | 'vetroc' | 'mais' | 'ombra' | 'fac1' | 'fac2' | 'fac3' | 'fac4' | 'fac5' | 'fac6' | 'fac7' | 'fac8' | 'fogliame' | 'lampione' | 'accesa' | 'cielo' | 'olio' | 'sabbia';
export interface Parte { s: [number, number, number]; p: [number, number, number]; r?: [number, number, number]; m: Mat; tondo?: boolean }
export interface Def { nome: string; massa: number; rompi: number; euro: number; parti: Parte[]; luce?: { y: number; col: number; i: number }; fermo?: boolean }

export interface Cosa {
  nome: string; corpo: R.RigidBody; vista: T.Group; def: Def; massa: number; euro: number;
  vel: T.Vector3; dim: T.Vector3; viva: boolean; luce?: T.PointLight;
  lanciata: number; daMe: boolean; presa: boolean; sostanza?: IdSostanza; alone?: T.Sprite; nata: number; posto?: PezzoCasa; /** banconote */ valore?: number; /** scatola di munizioni */ colpi?: IdFerro;
}
interface Pezzo { corpo: R.RigidBody; vista: T.Mesh; vita: number }

export const LX = 8, LZ = 5.5, H = 3, DIV = 3.6, ARCO = 1.7;
const g = (x: number) => (caso() - 0.5) * 2 * x;

/** `giorno`: luce dalla finestra. `arredo`: i mobili scelti dal giocatore. `ora`: 0-24, conta solo all'aperto. */
export interface Opzioni { giorno?: boolean; arredo?: PezzoCasa[]; muri?: string; terra?: string; ora?: number }
export interface Porta { a: Posto; x: number; z: number; nx: number; nz: number }
const GRANA: Record<string, Grana> = { pavimento: 'legno', boiserie: 'legno', soffitto: 'legno', legno: 'legno', scuro: 'legno', chiaro: 'legno', pietra: 'pietra', ciottoli: 'pietra', tegole: 'pietra', mattoni: 'pietra', cotto: 'pietra', maiolica: 'pietra', intonaco: 'intonaco', parati: 'intonaco', damasco: 'intonaco', erba: 'terra', colle: 'terra', velluto: 'stoffa', tenda: 'stoffa', tovaglia: 'stoffa', moquette: 'stoffa', sacco: 'stoffa' };
export class Casa {
  gruppo = new T.Group();
  cose: Cosa[] = [];
  pezzi: Pezzo[] = [];
  mat: Record<Mat, T.Material>;
  danni = 0;
  luci: { l: T.PointLight; base: number; tremolio: number }[] = [];
  libere: T.PointLight[] = [];
  spot!: T.SpotLight;
  buio = 0;
  /** Colori e altezza dei muri; `anima` muove quello che c'è di vivo nel locale. */
  muri: { su: Mat; giu: Mat; alt: number } = { su: 'parati', giu: 'boiserie', alt: H };
  occhio = new T.Vector3();
  /** mentre si costruisce una casa dei vicoli: quali facciate dà la pena disegnare */
  aVista: ((n: number[]) => boolean) | null = null;
  anima: ((t: number) => void) | null = null; forzaSpot = 24;
  private pianta: { c: Cosa; x: number; y: number; z: number; ry: number }[] = [];
  /** mezza misura dello spazio dove si cammina, porte da usare, punti per passeggiare */
  /** il paese già costruito, da non buttare quando si esce */ fermo?: T.Group; /** insegne e targhe */ fissi?: T.Group;
  rete?: Rete; lx = LX; lz = LZ; porte: Porta[] = []; passi: [number, number][] = []; sole?: T.DirectionalLight; hemi!: T.HemisphereLight;
  private blocco: Map<Mat, T.BufferGeometry[]> | null = null;
  grata?: Cosa; muro?: Cosa; porta?: Cosa; porta2?: Cosa; finestra?: Cosa;
  fuoco!: T.PointLight; luna!: T.PointLight; fiamme: T.Mesh<T.BufferGeometry, T.MeshBasicMaterial>[] = [];
  private crepe: T.Mesh[] = []; private tCrepa = crepa(); private nCrepa = 0;
  private geoPezzi = new Map<string, T.BufferGeometry>();
  suRotto: (c: Cosa, p: T.Vector3, forza: number) => void = () => {};
  suBotto: (c: Cosa, p: T.Vector3, forza: number) => void = () => {};
  tempo = 0;

  constructor(public tex: Texture, public scena: T.Scene, notteScritta: string, public luogo: Posto = 'casa', public o: Opzioni = {}) {
    const m = {} as Record<Mat, T.Material>;
    for (const [k, t] of Object.entries(tex)) m[k as Mat] = facce(k === 'metallo' ? new T.MeshPhongMaterial({ color: t, shininess: 50, specular: 0x8899a0, flatShading: true }) : new T.MeshLambertMaterial({ color: t, flatShading: true }), { mosso: k === 'cipresso' ? 'foglie' : undefined, grana: GRANA[k] });
    m.luce = new T.MeshBasicMaterial({ color: new T.Color(3.2, 1.75, 0.7) });
    m.bottiglia = facce(new T.MeshPhongMaterial({ color: 0x7a3e14, shininess: 90, specular: 0xffb066, flatShading: true }), { bordo: 0.25 });
    m.bianco = facce(new T.MeshLambertMaterial({ color: 0xf0eadc, flatShading: true }));
    m.oro = facce(new T.MeshPhongMaterial({ color: 0xd09a3a, shininess: 60, specular: 0xffcc77, flatShading: true }));
    m.verdefoglia = facce(new T.MeshLambertMaterial({ color: 0x5f9a44, flatShading: true }), { mosso: 'foglie' });
    m.arancio = facce(new T.MeshLambertMaterial({ color: 0xe0562e, flatShading: true }));
    m.schermo = new T.MeshBasicMaterial({ color: new T.Color(0.1, 0.17, 0.22) });
    const tinto = (c: number, o: T.MeshLambertMaterialParameters = {}, grana?: Grana) => facce(new T.MeshLambertMaterial({ color: c, flatShading: true, ...o }), { grana }), lucido = (c: number) => facce(new T.MeshPhongMaterial({ color: c, shininess: 80, specular: 0x998877, flatShading: true }), { bordo: 0.2 });
    m.bverde = lucido(0x3a7a34); m.rossovivo = tinto(0xd03a2a); m.specchio = lucido(0x6a7a8a); m.birra = lucido(0xe09a28); m.feltro = tinto(0x2f8a54); m.sugo = tinto(0xd0482a); m.crosta = tinto(0xd08e4a); m.mais = tinto(0xe8cf86, { emissive: 0x4a3a10 });
    m.neon = new T.MeshBasicMaterial({ color: new T.Color(3, 0.5, 1.1) }); m.schermoc = new T.MeshBasicMaterial({ color: new T.Color(0.35, 0.6, 1.9) }); m.brace = new T.MeshBasicMaterial({ color: new T.Color(2.6, 0.7, 0.2) }); m.acqua = facce(new T.MeshPhongMaterial({ color: 0x3aa8d0, emissive: 0x0c4a6a, shininess: 120, specular: 0xffffff, flatShading: true }), { mosso: 'acqua', bordo: 0.4 }); m.vetroc = new T.MeshPhongMaterial({ color: 0xcfe0e8, transparent: true, opacity: 0.22, depthWrite: false, shininess: 90 }); m.ombra = tinto(0x2a1a14, { side: T.DoubleSide });
m.fac1 = tinto(0xf0d8ac, {}, 'intonaco'); m.fac2 = tinto(0xe89a78, {}, 'intonaco'); m.fac3 = tinto(0xe8cc7a, {}, 'intonaco'); m.fac4 = tinto(0x9ab8c8, {}, 'intonaco'); m.fac5 = tinto(0xd9908a, {}, 'intonaco'); m.fac6 = tinto(0xc4714a, {}, 'intonaco'); m.fac7 = tinto(0xeee6d8, {}, 'intonaco'); m.fac8 = tinto(0xa9b88c, {}, 'intonaco'); m.fogliame = facce(new T.MeshLambertMaterial({ color: 0x6aa046, flatShading: true }), { mosso: 'foglie' }); m.lampione = new T.MeshBasicMaterial({ color: new T.Color(1.45, 0.86, 0.34) }); m.accesa = new T.MeshBasicMaterial({ color: new T.Color(0.95, 0.55, 0.2) }); m.cielo = new T.MeshBasicMaterial({ color: 0xffffff });
    m.sabbia = tinto(0x7c6a54, {}, 'terra'); m.olio = new T.MeshPhongMaterial({ color: 0x4a3a10, shininess: 160, specular: 0xffe0a0, transparent: true, opacity: 0.75, depthWrite: false });
    this.mat = m;
    scena.add(this.gruppo);
    this.luciFisse();
    if (luogo === 'casa') { this.muri.su = (o.muri as Mat) ?? 'parati'; this.guscio(notteScritta); this.arreda(); } else if (luogo === 'paese') costruisciPaese(this); else costruisci(this, luogo);
    this.pianta = this.cose.filter((c) => !c.def.fermo).map((c) => { const p = c.corpo.translation(), q = q4(c.corpo.rotation()); return { c, x: p.x, y: p.y, z: p.z, ry: new T.Euler().setFromQuaternion(q, 'YXZ').y }; });
  }

  // ---------- muri ----------
  scatola(s: [number, number, number], p: [number, number, number], m: Mat, solido = true, ombra = true) {
    const st = STILI[m], paese = this.luogo === 'paese', ord = [...s].sort((a, b) => a - b), dentro = Math.max(Math.abs(p[0]) - this.lx, Math.abs(p[2]) - this.lz) < 0.5;
    // i lati che danno verso l'esterno della stanza non li vede nessuno: non si disegnano
    const vede = (n: number[]) => (paese ? n[1] === 0 && (!this.aVista || this.aVista(n)) || s[1] < 1.2 && n[1] > 0 : n[1] < 0 ? p[1] > 1 : n[1] > 0 ? p[1] < 1.5 : p[0] * n[0] < this.lx * 0.9 && p[2] * n[2] < this.lz * 0.9);
    const ge = st && ord[1] > 0.6 ? rivestita(s, st, paese ? (m === 'mattoni' ? 2.2 : 1.7) * (this.aVista ? 1.5 : 1) : 1, dentro && !(s[1] < 0.03) ? vede : (n) => n[1] >= 0) : paese && ord[0] < 0.3 ? sfaccettaBox(s) : pezzo(s);
    const mesh = new T.Mesh(ge, this.mat[m]);
    mesh.position.set(...p); mesh.receiveShadow = ombra; if (this.blocco) this.statico(mesh.geometry.translate(...p), m); else this.gruppo.add(mesh);
    if (solido) mondo.createCollider(R.ColliderDesc.cuboid(s[0] / 2, s[1] / 2, s[2] / 2).setTranslation(...p).setCollisionGroups(strato(CASA, TUTTO)).setFriction(0.8));
    return mesh;
  }
  /** Dentro `fondi` tutto quello che è fermo finisce in una maglia sola per materiale: il paese intero costa come una stanza. */
  fondi(f: () => void, ombra = true) {
    this.blocco = new Map(); f(); const pezzi = new Map<string, { m: T.Material; l: T.BufferGeometry[] }>(), unico = facce(new T.MeshLambertMaterial({ color: 0xffffff, flatShading: true }));
    for (const [k, l] of this.blocco) {
      // i colori pieni finiscono nei vertici: un materiale solo per quasi tutto il paese, diviso a quartieri
      const mat = this.mat[k], pieno = mat instanceof T.MeshLambertMaterial && !mat.map && !mat.transparent && mat.side === T.FrontSide && mat.emissive.getHex() === 0 && mat.customProgramCacheKey() === unico.customProgramCacheKey(), q = pieno ? (mat as T.MeshLambertMaterial).color : null;
      for (const g of l) { if (q) { const t = g.getAttribute('tinta') as T.BufferAttribute | undefined, n = g.getAttribute('position').count, v = new Float32Array(n * 3), c = [q.r, q.g, q.b]; for (let i = 0; i < n * 3; i++) v[i] = c[i % 3] * Math.max(0, 1 + (t ? (t.array[i] as number) : 0)) - 1; g.setAttribute('tinta', new T.BufferAttribute(v, 3)); g.deleteAttribute('uv'); }
        g.computeBoundingBox(); const b = g.boundingBox!, z = b.max.x - b.min.x > 60 ? 'x' : `${Math.floor((b.min.x + b.max.x) / 2 / 26)},${Math.floor((b.min.z + b.max.z) / 2 / 26)}`, id = (q ? 'unico' : k) + z; if (!pezzi.has(id)) pezzi.set(id, { m: q ? unico : mat, l: [] }); pezzi.get(id)!.l.push(g); }
    }
    for (const { m, l } of pezzi.values()) { if (!l.every((g) => g.hasAttribute('uv'))) l.forEach((g) => g.deleteAttribute('uv')); if (!l.every((g) => g.hasAttribute('tinta'))) l.forEach((g) => g.deleteAttribute('tinta')); const x = new T.Mesh(mergeGeometries(l), m); x.castShadow = ombra; x.receiveShadow = true; this.gruppo.add(x); } this.blocco = null;
  }
  statico(g: T.BufferGeometry, m: Mat) { const l = this.blocco!; if (!l.has(m)) l.set(m, []); l.get(m)!.push(g); }
  /** Tratto di muro lungo x (z fisso) o lungo z (x fisso), con la fascia di legno sotto. */
  tratto(asse: 'x' | 'z', a: number, b: number, fisso: number, verso: number, y0 = 0, y1 = this.muri.alt) {
    const sp = 0.6, c = (a + b) / 2, l = b - a, f = fisso + (sp / 2) * verso, { su, giu, alt } = this.muri;
    const pezzo = (ya: number, yb: number, m: Mat, sporge: number) => {
      if (yb - ya < 0.02) return;
      const s: [number, number, number] = asse === 'x' ? [l, yb - ya, sp + sporge] : [sp + sporge, yb - ya, l];
      const p: [number, number, number] = asse === 'x' ? [c, (ya + yb) / 2, f] : [f, (ya + yb) / 2, c];
      this.scatola(s, p, m, sporge === 0);
    };
    pezzo(y0, y1, su, 0);
    if (y0 < 1) { pezzo(y0, Math.min(1.05, y1), giu, 0.05); if (y1 > 1.1) pezzo(1.05, 1.13, 'scuro', 0.12); }
    if (y0 === 0) pezzo(0, 0.14, 'scuro', 0.09);
    if (y1 === alt) pezzo(alt - 0.1, alt, 'scuro', 0.1);
  }
  private guscio(testo: string) {
    this.scatola([2 * LX, 0.2, 2 * LZ], [0, -0.1, 0], (this.o.terra as Mat) ?? 'pavimento', false);
    mondo.createCollider(R.ColliderDesc.cuboid(30, 1, 30).setTranslation(0, -1, 0).setCollisionGroups(strato(CASA, TUTTO)).setFriction(0.85));
    this.scatola([LX - DIV, 0.02, 2 * LZ], [(LX + DIV) / 2, 0.018, 0], 'maiolica', false);
    this.scatola([2 * LX, 0.2, 2 * LZ], [0, H + 0.1, 0], 'soffitto');
    for (let x = -7; x < LX; x += 2) this.scatola([0.18, 0.2, 2 * LZ], [x, H - 0.1, 0], 'scuro', false);
    const tratto = this.tratto.bind(this);
    // sinistra: porta di casa
    tratto('z', -LZ - 0.6, -0.65, -LX, -1); tratto('z', 0.65, LZ + 0.6, -LX, -1); tratto('z', -0.65, 0.65, -LX, -1, 2.25);
    // dietro: finestra e muro che può cedere
    tratto('x', -LX, -5.6, -LZ, -1); tratto('x', -5.6, -4, -LZ, -1, 0, 0.95); tratto('x', -5.6, -4, -LZ, -1, 2.3);
    tratto('x', -4, -1.7, -LZ, -1); tratto('x', -1.7, 1.1, -LZ, -1, 2.75); tratto('x', 1.1, LX, -LZ, -1);
    tratto('x', -LX, LX, LZ, 1); tratto('z', -LZ - 0.6, LZ + 0.6, LX, 1);
    // divisorio con arco
    for (const v of [-1, 1]) {
      const z = (v * (LZ + ARCO)) / 2, l = LZ - ARCO;
      this.scatola([0.24, H, l], [DIV, H / 2, z], this.muri.su); this.scatola([0.3, 1.05, l], [DIV, 0.52, z], 'boiserie', false); this.scatola([0.36, 0.08, l], [DIV, 1.09, z], 'scuro', false);
      this.scatola([0.36, H, 0.16], [DIV, H / 2, v * ARCO], 'legno', false);
    }
    this.scatola([0.24, 0.55, 2 * ARCO], [DIV, H - 0.27, 0], this.muri.su); this.scatola([0.38, 0.14, 2 * ARCO], [DIV, H - 0.6, 0], 'legno', false);
    // stipiti
    for (const z of [-0.7, 0.7]) this.scatola([0.14, 2.3, 0.12], [-LX + 0.02, 1.15, z], 'scuro', false);
    this.scatola([0.14, 0.12, 1.5], [-LX + 0.02, 2.31, 0], 'scuro', false);
    for (const x of [-5.62, -3.98]) this.scatola([0.12, 1.5, 0.14], [x, 1.62, -LZ + 0.02], 'scuro', false);
    this.scatola([1.8, 0.1, 0.24], [-4.8, 0.95, -LZ + 0.06], 'scuro', false); this.scatola([1.8, 0.1, 0.14], [-4.8, 2.33, -LZ + 0.02], 'scuro', false);
    // camino
    for (const x of [-2.6, -1]) this.scatola([0.35, 1.2, 0.7], [x, 0.6, LZ - 0.35], 'pietra');
    this.scatola([1.95, 0.3, 0.75], [-1.8, 1.3, LZ - 0.37], 'pietra'); this.scatola([2.2, 0.1, 0.9], [-1.8, 1.5, LZ - 0.42], 'legno');
    this.scatola([1.3, 1.5, 0.4], [-1.8, 2.28, LZ - 0.2], 'pietra'); this.scatola([1.3, 1.2, 0.1], [-1.8, 0.6, LZ - 0.04], 'nero', false);
    for (const [x, r] of [[-2, 0.3], [-1.6, -0.35], [-1.8, 0.05]]) { const l = this.scatola([0.7, 0.13, 0.13], [x, 0.1 + Math.abs(r) * 0.25, LZ - 0.35], 'scuro', false); l.rotation.y = r; }
    for (let i = 0; i < 16; i++) { const m = new T.Mesh(LINGUA, new T.MeshBasicMaterial({ transparent: true })); this.gruppo.add(m); this.fiamme.push(m); }
    this.fuoco = this.lampada(0xff7a2a, 9, 0.35); this.fuoco.position.set(-1.8, 0.7, LZ - 0.9); this.gruppo.add(this.fuoco);
    // barriere invisibili: io non esco, i corpi non finiscono nel bosco
    const muroFori = (hx: number, hy: number, hz: number, x: number, y: number, z: number, con: number) =>
      mondo.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setCollisionGroups(strato(FORI, con)));
    muroFori(1.5, 1.5, 0.9, -LX - 1.5, 1.5, 0, IO); muroFori(1.6, 1.5, 1.5, -0.3, 1.5, -LZ - 1.5, IO);
    muroFori(3, 5, 14, -LX - 5.4, 5, 0, TUTTO); muroFori(14, 5, 3, 0, 5, -LZ - 5.6, TUTTO);
    muroFori(3, 5, 14, LX + 7.8, 5, 0, TUTTO); muroFori(14, 5, 3, 0, 5, LZ + 7.8, TUTTO);
    muroFori(14, 0.2, 14, 0, 3.6, 0, TUTTO);
    if (this.o.giorno) this.porte.push({ a: 'paese', x: -LX, z: 0, nx: 1, nz: 0 });
    // bosco
    const er = new T.Mesh(rivestita([44, 0.1, 44], 'prato', 1, (n) => n[1] > 0), this.mat.erba); er.position.y = -0.16; er.receiveShadow = true; this.gruppo.add(er);
    const chioma = facce(new T.MeshLambertMaterial({ color: this.o.giorno ? 0x5a8a4a : 0x2f5a50, flatShading: true }), { mosso: 'foglie' });
    this.mat.erba = facce(new T.MeshLambertMaterial({ color: this.o.giorno ? 0x7fa648 : 0x2c4a40, flatShading: true })); er.material = this.mat.erba;
    for (let i = 0; i < 30; i++) {
      const lato = i % 2, x = lato ? -LX - 3.4 - caso() * 9 : -9 + caso() * 16, z = lato ? -6 + caso() * 12 : -LZ - 3.4 - caso() * 9;
      const h = 4 + caso() * 4, t = new T.Mesh(abete(h, 1.1 + caso() * 0.6), chioma); t.position.set(x, 0.6, z); t.rotation.y = caso() * 6; this.gruppo.add(t);
      const tr = new T.Mesh(pezzo([0.26, 1.2, 0.36], true), this.mat.scuro); tr.position.set(x, 0.4, z); this.gruppo.add(tr);
    }
    const ci = cielo(this.o.giorno ? 0x4a9ad8 : 0x0b1230, this.o.giorno ? 0xf0d8b0 : 0x2a3a6a, 40, this.o.giorno ? 0 : 90); this.gruppo.add(ci);
    if (!this.o.giorno) { const lu = new T.Mesh(new T.IcosahedronGeometry(1.5, 1), new T.MeshBasicMaterial({ color: new T.Color(1.5, 1.6, 1.8), fog: false })); lu.position.set(-9, 13, -30); this.gruppo.add(lu); }
    this.gruppo.add(raggio([-4.8, 1.65, -LZ + 0.02], [1.5, 1.3], [0.9, -1.55, 3.4], this.o.giorno ? 0xffe4b8 : 0x7aa0ff, this.o.giorno ? 0.07 : 0.07));
    const gi = this.o.giorno, luna = (this.luna = new T.PointLight(gi ? 0xffe8c0 : 0x6f9cff, gi ? 40 : 15, gi ? 18 : 14, 1.6)); luna.position.set(-5.6, 3.4, -LZ - 2.6); this.gruppo.add(luna);
    // quadri e scritte
    const appeso = (t: T.Texture, w: number, h: number, x: number, y: number, z: number, ry: number, cornice: boolean, rz = 0) => {
      const o = new T.Group();
      const m = new T.Mesh(new T.PlaneGeometry(w, h), cornice ? new T.MeshLambertMaterial({ map: t }) : new T.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, emissive: 0x5a0603, emissiveMap: t }));
      m.position.z = cornice ? 0.032 : 0; o.add(m);
      if (cornice) { const c = new T.Mesh(new T.BoxGeometry(w + 0.1, h + 0.1, 0.05), this.mat.scuro); o.add(c); }
      o.position.set(x, y, z); o.rotation.set(0, ry, rz); this.gruppo.add(o); return o;
    };
    appeso(quadro(0), 0.5, 0.66, -3.2, 1.95, -LZ + 0.05, 0, true, 0.12); appeso(quadro(2), 0.8, 0.6, 2.2, 1.95, -LZ + 0.05, 0, true, -0.06);
    appeso(quadro(1), 0.5, 0.66, -5.4, 1.95, LZ - 0.05, Math.PI, true, -0.18); appeso(quadro(0), 0.42, 0.55, 0.3, 2, LZ - 0.05, Math.PI, true, 0.08);
    if (testo) appeso(scritta(testo), 2.6, 1.3, 1.9, 1.75, LZ - 0.075, Math.PI, false);
    // tappeti
    const tap = (tondo: boolean, w: number, d: number, x: number, z: number, r: number, col: number[]) => { const m = new T.Mesh(tappeto(w, d, tondo, col), facce(new T.MeshLambertMaterial({ flatShading: true }))); m.rotation.y = r; m.position.set(x, 0.008 + caso() * 0.004, z); m.receiveShadow = true; this.gruppo.add(m); };
    tap(false, 4.2, 2.9, -4.9, 1.9, 0, [0x7a2028, 0xb83a34, 0xe8bc6a, 0x2c5a6a]); tap(true, 2.6, 2.6, 0.6, -2.6, 0.4, [0x24485a, 0x3a7a86, 0xf0d090, 0xc84a34]); tap(false, 2.4, 1.3, -6.6, -2.6, 1.2, [0x3a5a40, 0x5a8a58, 0xf0d8a0, 0xb8482e]);
    this.gruppo.add(pulviscolo(110, [LX, 1.4, LZ], [0, 1.5, 0], this.o.giorno ? 0xffe8c0 : 0xffb878, 0.03));
  }

  // ---------- luci ----------
  lampada(col: number, i: number, tremolio: number) {
    const l = new T.PointLight(new T.Color(col).lerp(new T.Color(0xfff4e6), 0.42), i * 0.72, 8.5, 1.7); i *= 0.72; this.luci.push({ l, base: i, tremolio }); return l;
  }
  private luciFisse() {
    const gi = this.o.giorno && this.luogo === 'casa'; this.hemi = new T.HemisphereLight(gi ? 0xe4e6ea : 0x8a86a8, gi ? 0x7a6450 : 0x3a2a30, gi ? 1.35 : 0.8); this.gruppo.add(this.hemi);
    const s = (this.spot = new T.SpotLight(0xffd2a4, 34, 13, 1.16, 0.7, 1.5));
    s.position.set(-2.4, 2.85, 0.4); s.target.position.set(-2.4, 0, 0.3); s.castShadow = true;
    s.shadow.mapSize.set(768, 768); s.shadow.camera.near = 0.2; s.shadow.camera.far = 6; s.shadow.bias = -0.004; s.shadow.normalBias = 0.03;
    this.gruppo.add(s, s.target);
  }

  // ---------- mobili ----------
  crea(d: Def, x: number, y: number, z: number, ry = 0, rx = 0): Cosa {
    const vista = new T.Group();
    const perMat = new Map<Mat, T.BufferGeometry[]>();
    const box = new T.Box3();
    const q = new T.Quaternion().setFromEuler(new T.Euler(rx, ry, 0));
    const corpo = mondo.createRigidBody((d.fermo ? R.RigidBodyDesc.fixed() : R.RigidBodyDesc.dynamic()).setTranslation(x, y, z).setRotation(q).setLinearDamping(0.12).setAngularDamping(0.5));
    let vol = 0; for (const p of d.parti) vol += p.s[0] * p.s[1] * p.s[2];
    for (const p of d.parti) {
      const ge = d.nome.startsWith('mur') ? sfaccettaBox(p.s) : pezzo(p.s, p.tondo);
      const mq = new T.Quaternion().setFromEuler(new T.Euler(...(p.r ?? [0, 0, 0])));
      ge.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p.p), mq, new T.Vector3(1, 1, 1)));
      ge.computeBoundingBox(); box.union(ge.boundingBox!);
      if (!perMat.has(p.m)) perMat.set(p.m, []); perMat.get(p.m)!.push(ge);
      const cd = p.tondo ? R.ColliderDesc.cylinder(p.s[1] / 2, Math.max(p.s[0], p.s[2]) / 2) : R.ColliderDesc.cuboid(p.s[0] / 2, p.s[1] / 2, p.s[2] / 2);
      const st = d.fermo ? strato(CASA, TUTTO) : d.massa < 3 ? strato(PEZZO, CASA | MOBILE | PEZZO | BAMBOLA) : strato(MOBILE, TUTTO);
      cd.setTranslation(...p.p).setRotation(mq).setMass((d.massa * p.s[0] * p.s[1] * p.s[2]) / vol).setCollisionGroups(st).setFriction(0.65).setRestitution(0.12);
      mondo.createCollider(cd, corpo);
    }
    for (const [k, l] of perMat) { const m = new T.Mesh(l.length > 1 ? mergeGeometries(l) : l[0], this.mat[k]); m.castShadow = k !== 'luce' && k !== 'vetroc' && d.massa > 1; m.receiveShadow = true; vista.add(m); }
    vista.position.set(x, y, z); vista.quaternion.copy(q); this.gruppo.add(vista);
    const c: Cosa = { nome: d.nome, corpo, vista, def: d, massa: d.massa, euro: d.euro, vel: new T.Vector3(), dim: box.getSize(new T.Vector3()), viva: true, lanciata: 0, daMe: false, presa: false, nata: this.tempo };
    if (d.luce) { const l = this.lampada(d.luce.col, d.luce.i, 0.06); l.position.y = d.luce.y; vista.add(l); c.luce = l; }
    if (d.massa < 1.2 && !d.fermo) corpo.enableCcd(true);
    this.cose.push(c);
    return c;
  }

  private arreda() {
    const C = (d: Def, x: number, z: number, ry = 0, y = 0) => this.crea(d, x, y, z, ry);
    for (const p of this.o.arredo ?? ARREDO) if (!p.rotto) this.piazza(p);
    const su = (x: number, z: number) => this.cose.some((c) => c.nome.startsWith('tavol') && Math.hypot(v3(c.corpo.translation()).x - x, v3(c.corpo.translation()).z - z) < 0.8) || this.cose.some((c) => (c.nome === 'credenza' || c.nome === 'mobiletto') && Math.hypot(v3(c.corpo.translation()).x - x, v3(c.corpo.translation()).z - z) < 0.5);
    // cianfrusaglie da lanciare
    for (const [x, y, z] of [[0.5, 0.85, -2.6], [1.3, 0.85, -2.3], [-4.6, 0.5, 2.2], [6.1, 1, -5], [5.6, 0.8, 0.8], [-7.3, 0.76, -1.2]]) if (su(x, z)) C(vuota, x, z, 0, y);
    for (const [x, y, z] of [[0.9, 0.85, -2.7], [-4.4, 0.5, 1.8], [6.6, 1, -5.1], [0.4, 0.85, -2.1]]) if (su(x, z)) C(libro, x, z, caso() * 3, y);
    if (su(-5.45, 2.05)) C(abat, -5.45, 2.05, 0, 0.47); if (su(-7.35, -1.6)) C(abat, -7.35, -1.6, 0, 0.72);
    // lampadine appese
    for (const [x, z] of [[-2.4, 0.4], [5.8, -0.6], [0.9, -2]]) {
      const f = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.5, 4), this.mat.nero); f.position.set(x, H - 0.25, z); const b = new T.Mesh(new T.IcosahedronGeometry(0.07, 1), this.mat.luce); b.position.set(x, H - 0.53, z); this.gruppo.add(f, b);
    }
    const cu = this.lampada(0xffc27a, 9, 0.05); cu.position.set(5.8, 2.3, -0.6); this.gruppo.add(cu); const pr = this.lampada(0xffae5a, 10, 0.12); pr.position.set(0.9, 2.3, -2); this.gruppo.add(pr);
    // porta, finestra, muro fragile
    this.porta = this.crea(portaDef, -LX - 0.05, 0, 0, Math.PI / 2);
    this.finestra = this.crea(finestraDef, -4.8, 1.62, -LZ - 0.05);
    this.muro = this.crea(muroDef(), -0.3, 0, -LZ - 0.12);
  }

  /** Mette in casa un mobile del giocatore. */
  piazza(p: PezzoCasa) { const c = this.crea(DEF[p.m] ?? scatolone, p.x, p.y ?? 0, p.z, p.ry); c.posto = p; return c; }
  // ---------- trappole ----------
  trappole: { id: IdTrappola; x: number; z: number; usi: number; vista: T.Group; t: number }[] = [];
  tendi(id: IdTrappola, x: number, z: number, usi = 1) { const vista = modelloDef(TRAPPOLE_DEF[id], this.mat); vista.position.set(x, id === 'lampadario' ? this.muri.alt - 0.95 : 0.012, z); if (id === 'assi') vista.position.set(-this.lx + 0.13, 0, 0); else vista.rotation.y = x * 3; this.gruppo.add(vista); const t = { id, x, z, usi, vista, t: 0 }; this.trappole.push(t); return t; }
  disarma(t: Casa['trappole'][number]) { this.gruppo.remove(t.vista); const i = this.trappole.indexOf(t); if (i >= 0) this.trappole.splice(i, 1); }

  soldi(n: number, x: number, y: number, z: number) { const c = this.crea(SOLDI, x, y, z, caso() * 6); c.valore = n; c.corpo.setLinvel({ x: g(1.6), y: 2.6, z: g(1.6) }, true); const s = new T.Sprite(new T.SpriteMaterial({ map: alone(), color: 0xa8f08a, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.5 })); s.scale.setScalar(0.5); this.gruppo.add(s); c.alone = s; return c; }
  lascia(id: IdFerro, x: number, y: number, z: number, cosa = false) { const c = this.crea(DEF[cosa ? id : 'munizioni'], x, y, z, caso() * 6); if (!cosa) c.colpi = id; c.corpo.setLinvel({ x: g(1.4), y: 2.6, z: g(1.4) }, true); const s = new T.Sprite(new T.SpriteMaterial({ map: alone(), color: cosa ? 0xffa040 : 0xff6a4a, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.5 })); s.scale.setScalar(0.55); this.gruppo.add(s); c.alone = s; return c; }
  /** Buco di proiettile in un muro o in un mobile fermo: cratere scuro con le crepe attorno. */
  private buchi: T.InstancedMesh | null = null; private nBuchi = 0;
  foro(p: T.Vector3, n: T.Vector3, r: number) {
    if (!this.buchi) { const v: number[] = [], c: number[] = [], k = [new T.Color(0x080504), new T.Color(0x2a1c14), new T.Color(0x8a745c)], N = 9, pt = (i: number, q: number) => { const a = (i / N) * 6.2832, j = 1 + 0.35 * Math.sin(i * 12.9 + q * 4); return [Math.cos(a) * q * j, Math.sin(a) * q * j, 0]; }, t = (a: number[], b: number[], d: number[], x: T.Color, y: T.Color) => { v.push(...a, ...b, ...d); c.push(x.r, x.g, x.b, y.r, y.g, y.b, y.r, y.g, y.b); }; for (let i = 0; i < N; i++) { t([0, 0, 0], pt(i, 0.45), pt((i + 1) % N, 0.45), k[0], k[0]); t(pt(i, 0.45), pt(i, 1), pt((i + 1) % N, 1), k[1], k[2]); t(pt(i, 0.45), pt((i + 1) % N, 1), pt((i + 1) % N, 0.45), k[1], k[1]); } const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(v, 3)); ge.setAttribute('color', new T.Float32BufferAttribute(c, 3)); ge.computeVertexNormals(); this.buchi = new T.InstancedMesh(ge, new T.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3 }), 90); this.buchi.count = 0; this.buchi.frustumCulled = false; this.gruppo.add(this.buchi); }
    const o = new T.Object3D(); o.position.copy(p).addScaledVector(n, 0.012); o.lookAt(o.position.clone().add(n)); o.rotateZ(caso() * 6); o.scale.setScalar(r); o.updateMatrix(); this.buchi.setMatrixAt(this.nBuchi++ % 90, o.matrix); this.buchi.count = Math.min(90, this.nBuchi); this.buchi.instanceMatrix.needsUpdate = true;
  }
  posa(id: IdSostanza, x: number, y: number, z: number) {
    const c = this.crea(OGGETTI[id], x, y, z, caso() * 6); c.sostanza = id;
    const s = new T.Sprite(new T.SpriteMaterial({ map: alone(), color: 0xffd98a, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.5 }));
    s.scale.setScalar(0.62); this.gruppo.add(s); c.alone = s;
    return c;
  }

  // ---------- rompere ----------
  rompi(c: Cosa, verso: T.Vector3, forza = 4) {
    if (!c.viva) return;
    c.viva = false; if (c.posto) c.posto.rotto = true;
    const p0 = v3(c.corpo.translation()), q0 = q4(c.corpo.rotation()), v0 = v3(c.corpo.linvel());
    this.danni += c.euro;
    for (const p of c.def.parti) {
      if (p.m === 'luce' || p.m === 'vetroc') continue;
      const s = [...p.s] as [number, number, number]; const L = s.indexOf(Math.max(...s)); const n = s[L] > 0.75 ? 3 : s[L] > 0.4 ? 2 : 1;
      const mq = new T.Quaternion().setFromEuler(new T.Euler(...(p.r ?? [0, 0, 0])));
      s[L] /= n;
      for (let i = 0; i < n; i++) {
        const o = new T.Vector3(); o.setComponent(L, (i - (n - 1) / 2) * s[L]);
        const loc = o.applyQuaternion(mq).add(new T.Vector3(...p.p)); const w = loc.clone().applyQuaternion(q0).add(p0);
        const vel = v0.clone().multiplyScalar(0.7).addScaledVector(verso, forza * (0.4 + caso() * 0.8)).add(new T.Vector3(g(1.6), caso() * forza * 0.45, g(1.6)));
        this.pezzo(s, w, q0.clone().multiply(mq), p.m, vel);
      }
    }
    this.togli(c);
    this.suRotto(c, p0.add(new T.Vector3(0, c.dim.y / 2, 0)), forza);
  }
  pezzo(s: [number, number, number], p: T.Vector3, q: T.Quaternion, m: Mat, vel: T.Vector3) {
    const k = s.map((v) => v.toFixed(2)).join() + (caso() < 0.5 ? 'a' : 'b');
    let ge = this.geoPezzi.get(k);
    if (!ge) { ge = scheggia(s); this.geoPezzi.set(k, ge); }
    const vista = new T.Mesh(ge, this.mat[m]); vista.receiveShadow = true; vista.castShadow = Math.max(...s) > 0.5;
    const corpo = mondo.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation(q).setLinvel(vel.x, vel.y, vel.z).setAngvel({ x: g(7), y: g(7), z: g(7) }).setLinearDamping(0.15).setAngularDamping(0.7));
    mondo.createCollider(R.ColliderDesc.cuboid(Math.max(0.012, s[0] * 0.43), Math.max(0.012, s[1] * 0.43), Math.max(0.012, s[2] * 0.43)).setDensity(420).setFriction(0.7).setRestitution(0.18).setCollisionGroups(strato(PEZZO, CASA | MOBILE | PEZZO | BAMBOLA)), corpo);
    this.gruppo.add(vista); this.pezzi.push({ corpo, vista, vita: 0 });
    if (this.pezzi.length > 130) { const o = this.pezzi.shift()!; mondo.removeRigidBody(o.corpo); this.gruppo.remove(o.vista); }
  }
  togli(c: Cosa) {
    c.viva = false; mondo.removeRigidBody(c.corpo); this.gruppo.remove(c.vista);
    if (c.alone) this.gruppo.remove(c.alone);
    if (c.luce) { const l = this.luci.find((x) => x.l === c.luce); if (l) { l.base = 0; l.l.intensity = 0; } this.gruppo.add(c.luce); }
    this.cose.splice(this.cose.indexOf(c), 1);
    c.vista.traverse((o) => { if (o instanceof T.Mesh) o.geometry.dispose(); });
  }
  /** Fra un'ondata e l'altra: via le macerie e di nuovo in piedi quello che è stato sfasciato, dove c'è posto. */
  riordina(io: T.Vector3) {
    for (const o of this.pezzi) { mondo.removeRigidBody(o.corpo); this.gruppo.remove(o.vista); } this.pezzi = [];
    for (const o of this.pianta) {
      if (o.c.viva || Math.hypot(o.x - io.x, o.z - io.z) < 1.3 + o.c.dim.x / 2) continue;
      if (this.cose.some((c) => { if (c.def.fermo) return false; const p = c.corpo.translation(); return Math.hypot(p.x - o.x, p.z - o.z) < (Math.max(c.dim.x, c.dim.z) + Math.min(o.c.dim.x, o.c.dim.z)) * 0.42 && p.y + c.dim.y > o.y + 0.03 && p.y < o.y + o.c.dim.y; })) continue;
      o.c = this.crea(o.c.def, o.x, o.y + 0.01, o.z, o.ry);
    }
  }
  /** Una crepa sul muro o sul pavimento dove qualcosa ha sbattuto forte. */
  crepa(p: T.Vector3, n: T.Vector3, r: number) {
    let m = this.crepe[this.nCrepa % 14];
    if (!m) { m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshLambertMaterial({ map: this.tCrepa, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); this.crepe.push(m); this.gruppo.add(m); }
    this.nCrepa++; m.position.copy(p).addScaledVector(n, 0.035); m.lookAt(m.position.clone().add(n)); m.rotateZ(caso() * 6); m.scale.setScalar(r);
  }
  /** Spinta a tutto quello che c'è intorno; quello troppo vicino si spacca. */
  onda(p: T.Vector3, raggio: number, forza: number, su = 0.6, rompe = 0) {
    for (const c of [...this.cose]) {
      if (c.def.fermo || c.presa) continue;
      const d = v3(c.corpo.translation()).sub(p); d.y = 0; const l = d.length(); if (l > raggio) continue;
      d.normalize(); const k = 1 - l / raggio;
      if (l < rompe && c.def.rompi < 90) { this.rompi(c, d, forza); continue; }
      const f = (forza * k) / Math.max(1, Math.sqrt(c.massa) / 4); const v = c.corpo.linvel();
      c.corpo.setLinvel({ x: v.x + d.x * f, y: v.y + f * su, z: v.z + d.z * f }, true); c.corpo.setAngvel({ x: g(f * 0.6), y: g(f * 0.4), z: g(f * 0.6) }, true);
      c.vel.copy(v3(c.corpo.linvel()));
    }
    for (const c of this.pezzi) { const d = v3(c.corpo.translation()).sub(p); d.y = 0; const l = d.length(); if (l > raggio) continue; d.normalize(); const f = forza * (1 - l / raggio); const v = c.corpo.linvel(); c.corpo.setLinvel({ x: v.x + d.x * f, y: v.y + f * su, z: v.z + d.z * f }, true); }
  }

  /** Dopo ogni passo di fisica: sposta i modelli e guarda chi ha preso una botta. */
  aggiorna(dt: number, tReale: number) {
    this.tempo += dt;
    const nv = new T.Vector3();
    for (const c of [...this.cose]) {
      if (c.def.fermo) continue;
      const t = c.corpo.translation(); c.vista.position.set(t.x, t.y, t.z); q4(c.corpo.rotation(), c.vista.quaternion);
      if (c.alone) { c.alone.position.set(t.x, t.y + 0.12, t.z); c.alone.material.opacity = 0.3 + 0.2 * Math.sin(this.tempo * 4 + t.x); }
      if (t.y < -3) { c.corpo.setTranslation({ x: 0, y: 1, z: 2 }, true); c.corpo.setLinvel({ x: 0, y: 0, z: 0 }, true); }
      if (c.lanciata > 0) c.lanciata -= dt;
      if (c.corpo.isSleeping()) { c.vel.set(0, 0, 0); continue; }
      v3(c.corpo.linvel(), nv); const urto = nv.distanceTo(c.vel) - 9.81 * dt; c.vel.copy(nv);
      if (c.presa || dt <= 0 || this.tempo < 1.2) continue;
      if (urto > c.def.rompi) this.rompi(c, nv.clone().normalize(), Math.min(5, urto * 0.4));
      else if (urto > 1.6) this.suBotto(c, c.vista.position, urto);
    }
    for (const p of this.pezzi) { if (p.corpo.isSleeping()) continue; const t = p.corpo.translation(); p.vista.position.set(t.x, t.y, t.z); q4(p.corpo.rotation(), p.vista.quaternion); }
    const k = 1 - this.buio;
    for (const l of this.luci) l.l.intensity = l.base * k * (1 - l.tremolio * (0.5 + 0.5 * Math.sin(tReale * 11 + l.base * 7) * Math.sin(tReale * 7.3)));
    if (this.sole) { const p = this.sole.userData.da as T.Vector3; const q = this.occhio, k = 54 / 2048 * 8; this.sole.target.position.set(Math.round(q.x / k) * k, 0, Math.round(q.z / k) * k); this.sole.position.copy(this.sole.target.position).add(p); }
    this.spot.intensity = this.forzaSpot * k; this.anima?.(this.tempo);
    // ogni lingua di fuoco sale, si stringe e si scurisce, poi ricomincia
    this.fiamme.forEach((f, i) => { const u = (this.tempo * (0.9 + (i % 5) * 0.13) + i * 0.37) % 1; f.position.set(-1.8 + Math.sin(i * 2.4) * 0.3 * (1 - u * 0.5) + Math.sin(this.tempo * 6 + i) * 0.03, 0.18 + u * 0.68, LZ - 0.36); f.scale.set(0.13 * (1 - u * 0.8), 0.3 * (1 - u * 0.55), 0.13 * (1 - u * 0.8)); f.rotation.y = this.tempo * 3 + i; f.material.color.setRGB(2.6 * (1 - u * 0.5), 1.15 * (1 - u) ** 1.4, 0.3 * (1 - u) ** 3); f.material.opacity = Math.min(1, u * 8) * (1 - u * u); });
  }
  smonta() { if (this.fermo) { this.gruppo.remove(this.fermo); if (this.fissi) this.gruppo.add(this.fissi); accendi(null); } this.scena.remove(this.gruppo); this.gruppo.traverse((o) => { if (o instanceof T.Mesh) o.geometry.dispose(); }); this.spot.shadow.map?.dispose(); }
}

let _alone: T.Texture;
export function alone() {
  if (_alone) return _alone;
  const k = document.createElement('canvas'); k.width = k.height = 64; const c = k.getContext('2d')!; const r = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,.75)'); r.addColorStop(0.3, 'rgba(255,255,255,.22)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64);
  return (_alone = new T.CanvasTexture(k));
}

/** Come sono fatte le superfici grandi di ogni materiale. */
const STILI: Partial<Record<Mat, Stile>> = { pavimento: 'assi', parati: 'righe', damasco: 'damasco', boiserie: 'doghe', soffitto: 'listoni', maiolica: 'scacchi', cotto: 'piastrelle', moquette: 'moquette', pietra: 'blocchi', mattoni: 'mattoni', velluto: 'pieghe', tenda: 'pieghe', intonaco: 'facce', fac1: 'facce', fac2: 'facce', fac3: 'facce', fac4: 'facce', fac5: 'facce', fac6: 'facce', fac7: 'facce', fac8: 'facce', erba: 'prato' };
const sfaccettaBox = (s: number[]) => sfaccetta(new T.BoxGeometry(s[0], s[1], s[2]), 0.05, 0.05);
/** Lingua di fuoco: una goccia sfaccettata. */
const LINGUA = new T.LatheGeometry([[0, -0.5], [0.6, -0.2], [0.8, 0.15], [0.35, 0.75], [0, 1.4]].map(([x, y]) => new T.Vector2(x, y)), 5);

const gamba = (x: number, z: number, h: number, m: Mat = 'scuro', l = 0.07): Parte => ({ s: [l, h, l], p: [x, h / 2, z], m });
const quattro = (x: number, z: number, h: number, m: Mat = 'scuro', l = 0.07) => [gamba(x, z, h, m, l), gamba(-x, z, h, m, l), gamba(x, -z, h, m, l), gamba(-x, -z, h, m, l)];
const divano: Def = { nome: 'divano', massa: 46, rompi: 8, euro: 640, parti: [
  { s: [2, 0.26, 0.85], p: [0, 0.27, 0], m: 'rosso' }, { s: [2, 0.55, 0.22], p: [0, 0.62, -0.34], r: [-0.14, 0, 0], m: 'rosso' }, { s: [0.2, 0.42, 0.85], p: [1, 0.42, 0], m: 'scuro' }, { s: [0.2, 0.42, 0.85], p: [-1, 0.42, 0], m: 'scuro' },
  { s: [0.88, 0.13, 0.6], p: [0.45, 0.46, 0.08], m: 'rosso' }, { s: [0.88, 0.13, 0.6], p: [-0.45, 0.46, 0.08], m: 'rosso' }, ...quattro(0.9, 0.35, 0.14)] };
const poltrona: Def = { nome: 'poltrona', massa: 24, rompi: 7.5, euro: 320, parti: [
  { s: [0.85, 0.26, 0.8], p: [0, 0.28, 0], m: 'verde' }, { s: [0.85, 0.65, 0.2], p: [0, 0.68, -0.33], r: [-0.16, 0, 0], m: 'verde' }, { s: [0.15, 0.4, 0.8], p: [0.42, 0.45, 0], m: 'verde' }, { s: [0.15, 0.4, 0.8], p: [-0.42, 0.45, 0], m: 'verde' }, ...quattro(0.34, 0.32, 0.15)] };
const tavolino: Def = { nome: 'tavolino', massa: 13, rompi: 6, euro: 150, parti: [{ s: [1.15, 0.07, 0.65], p: [0, 0.43, 0], m: 'legno' }, { s: [1.05, 0.08, 0.55], p: [0, 0.36, 0], m: 'scuro' }, ...quattro(0.5, 0.25, 0.36, 'scuro', 0.08)] };
const tavolino2: Def = { nome: 'tavolo da cucina', massa: 17, rompi: 6, euro: 180, parti: [{ s: [1.05, 0.06, 0.85], p: [0, 0.75, 0], m: 'chiaro' }, ...quattro(0.45, 0.35, 0.72, 'chiaro', 0.07)] };
const tavolo: Def = { nome: 'tavolo', massa: 34, rompi: 7, euro: 420, parti: [{ s: [2.1, 0.08, 1.05], p: [0, 0.78, 0], m: 'legno' }, { s: [1.9, 0.1, 0.05], p: [0, 0.69, 0.42], m: 'scuro' }, { s: [1.9, 0.1, 0.05], p: [0, 0.69, -0.42], m: 'scuro' }, ...quattro(0.94, 0.42, 0.74, 'scuro', 0.1)] };
const sedia: Def = { nome: 'sedia', massa: 6, rompi: 6.5, euro: 60, parti: [{ s: [0.44, 0.05, 0.44], p: [0, 0.46, 0], m: 'legno' }, ...quattro(0.18, 0.18, 0.44, 'scuro', 0.05), { s: [0.05, 0.56, 0.05], p: [0.19, 0.76, -0.19], m: 'scuro' }, { s: [0.05, 0.56, 0.05], p: [-0.19, 0.76, -0.19], m: 'scuro' }, { s: [0.42, 0.1, 0.04], p: [0, 0.98, -0.19], m: 'legno' }, { s: [0.05, 0.4, 0.03], p: [0, 0.73, -0.19], m: 'scuro' }, { s: [0.05, 0.4, 0.03], p: [0.1, 0.73, -0.19], m: 'scuro' }, { s: [0.05, 0.4, 0.03], p: [-0.1, 0.73, -0.19], m: 'scuro' }] };
const sgabello: Def = { nome: 'sgabello', massa: 4, rompi: 7, euro: 40, parti: [{ s: [0.6, 0.1, 0.36], p: [0, 0.48, 0], m: 'rosso' }, ...quattro(0.24, 0.12, 0.44, 'scuro', 0.05)] };
const mobiletto: Def = { nome: 'mobiletto', massa: 16, rompi: 6.5, euro: 130, parti: [{ s: [0.8, 0.05, 0.45], p: [0, 0.69, 0], m: 'legno' }, { s: [0.72, 0.5, 0.4], p: [0, 0.42, 0], m: 'scuro' }, { s: [0.62, 0.18, 0.03], p: [0, 0.52, 0.21], m: 'legno' }, ...quattro(0.32, 0.17, 0.17)] };
const abat: Def = { nome: 'lampada', massa: 1.6, rompi: 4.5, euro: 45, luce: { y: 0.42, col: 0xff9a3c, i: 7.5 }, parti: [{ s: [0.14, 0.04, 0.16], p: [0, 0.02, 0], m: 'oro', tondo: true }, { s: [0.04, 0.24, 0.07], p: [0, 0.15, 0], m: 'oro', tondo: true }, { s: [0.17, 0.2, 0.3], p: [0, 0.34, 0], m: 'luce', tondo: true }] };
const piantana: Def = { nome: 'piantana', massa: 5, rompi: 5.5, euro: 90, luce: { y: 1.5, col: 0xffa04a, i: 12 }, parti: [{ s: [0.28, 0.04, 0.3], p: [0, 0.02, 0], m: 'oro', tondo: true }, { s: [0.035, 1.4, 0.035], p: [0, 0.72, 0], m: 'nero' }, { s: [0.24, 0.26, 0.42], p: [0, 1.52, 0], m: 'luce', tondo: true }] };
const tv: Def = { nome: 'televisore', massa: 19, rompi: 6, euro: 400, parti: [{ s: [1.2, 0.5, 0.45], p: [0, 0.25, 0], m: 'scuro' }, { s: [0.75, 0.58, 0.45], p: [0, 0.8, 0], m: 'nero' }, { s: [0.55, 0.42, 0.02], p: [-0.06, 0.81, 0.235], m: 'schermo' }, { s: [0.02, 0.5, 0.02], p: [0.12, 1.3, 0], r: [0, 0, -0.4], m: 'metallo' }, { s: [0.02, 0.5, 0.02], p: [-0.12, 1.3, 0], r: [0, 0, 0.4], m: 'metallo' }] };
const libreria: Def = { nome: 'libreria', massa: 40, rompi: 6.5, euro: 380, parti: [{ s: [0.06, 2.1, 0.36], p: [0.6, 1.05, 0], m: 'scuro' }, { s: [0.06, 2.1, 0.36], p: [-0.6, 1.05, 0], m: 'scuro' }, { s: [1.2, 2.1, 0.03], p: [0, 1.05, -0.17], m: 'scuro' }, ...[0.08, 0.72, 1.36, 2.06].map((y): Parte => ({ s: [1.16, 0.05, 0.34], p: [0, y, 0], m: 'legno' })), ...[0.38, 1.02, 1.66].flatMap((y): Parte[] => [-0.38, 0, 0.38].map((x) => ({ s: [0.37, 0.5, 0.24], p: [x, y, -0.02], m: 'libri' })))] };
const pianoforte: Def = { nome: 'pianoforte', massa: 95, rompi: 9, euro: 1800, parti: [{ s: [1.5, 1.2, 0.34], p: [0, 0.62, -0.12], m: 'scuro' }, { s: [1.56, 0.06, 0.42], p: [0, 1.25, -0.1], m: 'legno' }, { s: [1.5, 0.1, 0.3], p: [0, 0.72, 0.2], m: 'scuro' }, { s: [1.36, 0.03, 0.17], p: [0, 0.785, 0.24], m: 'bianco' }, { s: [0.08, 0.68, 0.08], p: [0.68, 0.34, 0.28], m: 'scuro' }, { s: [0.08, 0.68, 0.08], p: [-0.68, 0.34, 0.28], m: 'scuro' }] };
const orologio: Def = { nome: 'pendola', massa: 27, rompi: 6, euro: 520, parti: [{ s: [0.46, 0.4, 0.32], p: [0, 0.2, 0], m: 'scuro' }, { s: [0.36, 1.1, 0.26], p: [0, 0.95, 0], m: 'legno' }, { s: [0.48, 0.46, 0.32], p: [0, 1.73, 0], m: 'scuro' }, { s: [0.32, 0.32, 0.02], p: [0, 1.74, 0.17], m: 'panna' }, { s: [0.12, 0.7, 0.02], p: [0, 0.95, 0.14], m: 'oro' }] };
const sacco: Def = { nome: 'sacco', massa: 5, rompi: 99, euro: 0, parti: [{ s: [0.55, 0.42, 0.5], p: [0, 0.21, 0], r: [0.05, 0.3, 0.06], m: 'sacco' }, { s: [0.38, 0.24, 0.36], p: [0.03, 0.46, 0], r: [0.2, 0.8, 0.1], m: 'sacco' }, { s: [0.1, 0.14, 0.1], p: [0.04, 0.63, 0], r: [0.1, 0.4, 0.3], m: 'sacco' }] };
const scatolone: Def = { nome: 'scatolone', massa: 4, rompi: 8, euro: 15, parti: [{ s: [0.6, 0.48, 0.5], p: [0, 0.24, 0], m: 'chiaro' }, { s: [0.62, 0.02, 0.1], p: [0, 0.485, 0], m: 'panna' }] };
const credenza: Def = { nome: 'credenza', massa: 42, rompi: 7.5, euro: 350, parti: [{ s: [1.5, 0.84, 0.55], p: [0, 0.44, 0], m: 'verde' }, { s: [1.56, 0.07, 0.62], p: [0, 0.9, 0], m: 'panna' }, { s: [0.62, 0.6, 0.03], p: [0.36, 0.44, 0.285], m: 'legno' }, { s: [0.62, 0.6, 0.03], p: [-0.36, 0.44, 0.285], m: 'legno' }] };
const frigo: Def = { nome: 'frigorifero', massa: 58, rompi: 10, euro: 700, parti: [{ s: [0.7, 1.75, 0.62], p: [0, 0.89, 0], m: 'panna' }, { s: [0.66, 1.1, 0.05], p: [0, 0.6, 0.33], m: 'bianco' }, { s: [0.66, 0.5, 0.05], p: [0, 1.45, 0.33], m: 'bianco' }, { s: [0.03, 0.4, 0.05], p: [0.26, 0.9, 0.37], m: 'metallo' }] };
const vuota: Def = { nome: 'bottiglia', massa: 0.8, rompi: 4.5, euro: 2, parti: [{ s: [0.08, 0.19, 0.085], p: [0, 0.095, 0], m: 'bottiglia', tondo: true }, { s: [0.03, 0.12, 0.055], p: [0, 0.25, 0], m: 'bottiglia', tondo: true }] };
const libro: Def = { nome: 'libro', massa: 0.7, rompi: 99, euro: 0, parti: [{ s: [0.19, 0.045, 0.26], p: [0, 0.022, 0], m: 'panna' }, { s: [0.2, 0.012, 0.27], p: [0, 0.05, 0], m: 'rosso' }] };
const portaDef: Def = { nome: 'porta', massa: 30, rompi: 99, euro: 450, fermo: true, parti: [...[-0.44, -0.15, 0.15, 0.44].map((x): Parte => ({ s: [0.29, 2.22, 0.07], p: [x, 1.11, 0], m: 'legno' })), { s: [1.18, 0.16, 0.04], p: [0, 0.5, 0.05], m: 'scuro' }, { s: [1.18, 0.16, 0.04], p: [0, 1.75, 0.05], m: 'scuro' }, { s: [0.07, 0.07, 0.1], p: [0.45, 1.05, 0.08], m: 'oro' }] };
const finestraDef: Def = { nome: 'finestra', massa: 12, rompi: 99, euro: 160, fermo: true, parti: [...[-0.4, 0.4].flatMap((x): Parte[] => [-0.33, 0.33].map((y) => ({ s: [0.74, 0.62, 0.015], p: [x, y, 0], m: 'vetro' }))), { s: [0.06, 1.35, 0.06], p: [0, 0, 0], m: 'scuro' }, { s: [1.6, 0.06, 0.06], p: [0, 0, 0], m: 'scuro' }] };
const muroDef = (): Def => { const parti: Parte[] = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) parti.push({ s: [0.56, 0.55, 0.2], p: [-1.12 + i * 0.56, 0.275 + j * 0.55, 0], m: j < 2 ? 'boiserie' : 'parati' }); parti.push({ s: [2.8, 0.08, 0.27], p: [0, 1.12, 0.02], m: 'scuro' }); return { nome: 'muro', massa: 200, rompi: 99, euro: 3800, fermo: true, parti }; };

/** Le stesse forme servono sul pavimento, in mano e nelle icone. */
export const OGGETTI: Record<IdSostanza, Def> = {
  whisky: { nome: 'whisky', massa: 1, rompi: 99, euro: 0, parti: [{ s: [0.1, 0.2, 0.105], p: [0, 0.1, 0], m: 'bottiglia', tondo: true }, { s: [0.045, 0.11, 0.09], p: [0, 0.25, 0], m: 'bottiglia', tondo: true }, { s: [0.05, 0.05, 0.05], p: [0, 0.32, 0], m: 'oro', tondo: true }, { s: [0.108, 0.055, 0.111], p: [0, 0.075, 0], m: 'panna', tondo: true }] },
  sigaretta: { nome: 'sigarette', massa: 0.6, rompi: 99, euro: 0, parti: [{ s: [0.11, 0.14, 0.05], p: [0, 0.07, 0], m: 'arancio' }, { s: [0.112, 0.05, 0.052], p: [0, 0.145, 0], m: 'bianco' }, { s: [0.018, 0.08, 0.018], p: [0.03, 0.2, 0], m: 'bianco' }, { s: [0.018, 0.06, 0.018], p: [0, 0.19, 0], m: 'bianco' }] },
  polvere: { nome: 'polverina', massa: 0.6, rompi: 99, euro: 0, parti: [{ s: [0.24, 0.02, 0.18], p: [0, 0.01, 0], m: 'metallo' }, { s: [0.13, 0.012, 0.018], p: [0, 0.026, 0.03], r: [0, 0.2, 0], m: 'bianco' }, { s: [0.13, 0.012, 0.018], p: [0, 0.026, -0.02], r: [0, 0.12, 0], m: 'bianco' }, { s: [0.05, 0.03, 0.05], p: [0.07, 0.03, -0.055], r: [0, 0.6, 0], m: 'bianco' }] },
  canna: { nome: 'canna', massa: 0.6, rompi: 99, euro: 0, parti: [{ s: [0.05, 0.24, 0.022], p: [0, 0.03, 0], r: [0, 0, 1.45], m: 'panna', tondo: true }, { s: [0.052, 0.03, 0.05], p: [-0.125, 0.045, 0], r: [0, 0, 1.45], m: 'verdefoglia', tondo: true }] },
  funghi: { nome: 'funghetti', massa: 0.6, rompi: 99, euro: 0, parti: [{ s: [0.035, 0.1, 0.05], p: [0, 0.05, 0], m: 'panna', tondo: true }, { s: [0.04, 0.06, 0.15], p: [0, 0.12, 0], m: 'arancio', tondo: true }, { s: [0.025, 0.07, 0.035], p: [0.08, 0.035, 0.02], m: 'panna', tondo: true }, { s: [0.03, 0.045, 0.1], p: [0.08, 0.085, 0.02], m: 'arancio', tondo: true }] },
  moka: { nome: 'moka', massa: 1, rompi: 99, euro: 0, parti: [{ s: [0.09, 0.09, 0.13], p: [0, 0.045, 0], m: 'metallo', tondo: true }, { s: [0.13, 0.11, 0.09], p: [0, 0.145, 0], m: 'metallo', tondo: true }, { s: [0.04, 0.03, 0.12], p: [0, 0.215, 0], m: 'metallo', tondo: true }, { s: [0.025, 0.1, 0.03], p: [0.1, 0.15, 0], m: 'nero' }, { s: [0.05, 0.025, 0.03], p: [0.08, 0.2, 0], m: 'nero' }] },
};
const letto: Def = { nome: 'letto', massa: 62, rompi: 9.5, euro: 300, parti: [
  { s: [1.5, 0.22, 2.05], p: [0, 0.3, 0], m: 'legno' }, { s: [1.42, 0.2, 1.95], p: [0, 0.5, 0.02], m: 'panna' }, { s: [1.48, 0.12, 1.25], p: [0, 0.59, 0.36], m: 'blu' }, { s: [1.48, 0.13, 0.2], p: [0, 0.6, -0.3], m: 'panna' }, { s: [0.95, 0.14, 0.4], p: [0, 0.65, -0.72], r: [-0.12, 0, 0], m: 'bianco' }, { s: [1.6, 1, 0.09], p: [0, 0.6, -1.03], m: 'scuro' }, { s: [1.6, 0.5, 0.08], p: [0, 0.4, 1.04], m: 'scuro' }, ...quattro(0.72, 0.98, 0.2, 'scuro', 0.09)] };
const SOLDI: Def = { nome: 'soldi', massa: 0.4, rompi: 99, euro: 0, parti: [{ s: [0.2, 0.025, 0.1], p: [0, 0.013, 0], m: 'verdefoglia' }, { s: [0.05, 0.03, 0.102], p: [0, 0.015, 0], m: 'panna' }, { s: [0.19, 0.02, 0.1], p: [0.02, 0.036, 0.01], r: [0, 0.4, 0], m: 'verdefoglia' }] };
const lanciabili: Record<string, Def> = {
  torta: { nome: 'torta', massa: 0.8, rompi: 3, euro: 0, parti: [{ s: [0.32, 0.05, 0.26], p: [0, 0.025, 0], m: 'metallo', tondo: true }, { s: [0.28, 0.08, 0.3], p: [0, 0.08, 0], m: 'bianco', tondo: true }, { s: [0.05, 0.06, 0.07], p: [0, 0.14, 0], m: 'rossovivo', tondo: true }] },
  regalo: { nome: 'regalo', massa: 2.4, rompi: 5, euro: 0, parti: [{ s: [0.34, 0.28, 0.34], p: [0, 0.14, 0], m: 'rossovivo' }, { s: [0.35, 0.285, 0.06], p: [0, 0.14, 0], m: 'oro' }, { s: [0.06, 0.285, 0.35], p: [0, 0.14, 0], m: 'oro' }, { s: [0.14, 0.07, 0.05], p: [0, 0.31, 0], r: [0, 0.6, 0.3], m: 'oro' }] },
  ciabatta: { nome: 'ciabatta', massa: 0.7, rompi: 99, euro: 0, parti: [{ s: [0.1, 0.03, 0.28], p: [0, 0.015, 0], m: 'panna' }, { s: [0.11, 0.07, 0.12], p: [0, 0.05, 0.07], m: 'blu' }] },
};
const attrezzi: Record<string, Def> = {
  rotta: { nome: 'coccio', massa: 0.6, rompi: 4, euro: 0, parti: [{ s: [0.03, 0.12, 0.055], p: [0, 0.06, 0], m: 'bottiglia', tondo: true }, { s: [0.075, 0.07, 0.03], p: [0, 0.14, 0], m: 'bottiglia', tondo: true }] },
  padella: { nome: 'padella', massa: 2.2, rompi: 99, euro: 0, parti: [{ s: [0.34, 0.05, 0.3], p: [0, 0.03, 0], m: 'nero', tondo: true }, { s: [0.04, 0.03, 0.26], p: [0, 0.045, 0.27], m: 'legno' }] },
  braccio: { nome: 'braccio', massa: 2.2, rompi: 99, euro: 0, parti: [{ s: [0.09, 0.09, 0.3], p: [0, 0.05, -0.16], m: 'rossovivo', tondo: false }, { s: [0.07, 0.07, 0.28], p: [0, 0.05, 0.13], m: 'crosta' }, { s: [0.08, 0.04, 0.13], p: [0, 0.05, 0.33], m: 'crosta' }] },
  mannaia: { nome: 'mannaia', massa: 1.3, rompi: 99, euro: 0, parti: [{ s: [0.035, 0.035, 0.17], p: [0, 0.02, -0.14], m: 'legno' }, { s: [0.13, 0.012, 0.24], p: [0.04, 0.02, 0.06], m: 'metallo' }] },
  pistola: { nome: 'pistola', massa: 1, rompi: 99, euro: 0, parti: [{ s: [0.03, 0.035, 0.18], p: [0, 0.03, 0], m: 'metallo' }, { s: [0.028, 0.035, 0.1], p: [0.04, 0.025, -0.06], r: [0, 1.4, 0], m: 'nero' }] },
  revolver: { nome: 'revolver', massa: 1.2, rompi: 99, euro: 0, parti: [{ s: [0.025, 0.025, 0.2], p: [0, 0.03, 0.05], m: 'metallo' }, { s: [0.05, 0.05, 0.05], p: [0, 0.03, -0.05], m: 'metallo' }, { s: [0.03, 0.03, 0.1], p: [0.04, 0.025, -0.1], r: [0, 1.3, 0], m: 'legno' }] },
  mitraglietta: { nome: 'mitraglietta', massa: 2, rompi: 99, euro: 0, parti: [{ s: [0.04, 0.05, 0.28], p: [0, 0.03, 0], m: 'nero' }, { s: [0.17, 0.03, 0.03], p: [0.09, 0.025, -0.03], m: 'metallo' }] },
  canne: { nome: 'canne', massa: 2, rompi: 99, euro: 0, parti: [{ s: [0.05, 0.035, 0.34], p: [0, 0.03, 0.05], m: 'nero' }, { s: [0.05, 0.03, 0.12], p: [0, 0.02, 0], m: 'legno' }, { s: [0.035, 0.035, 0.14], p: [0.04, 0.025, -0.16], r: [0, 1.1, 0], m: 'legno' }] },
  pompa: { nome: 'pompa', massa: 3.4, rompi: 99, euro: 0, parti: [{ s: [0.045, 0.045, 0.62], p: [0, 0.03, 0.14], m: 'nero' }, { s: [0.055, 0.055, 0.14], p: [0, 0.03, 0.2], m: 'legno' }, { s: [0.08, 0.04, 0.24], p: [0.02, 0.025, -0.3], m: 'legno' }] },
  assalto: { nome: 'assalto', massa: 3.6, rompi: 99, euro: 0, parti: [{ s: [0.05, 0.05, 0.6], p: [0, 0.03, 0.12], m: 'nero' }, { s: [0.06, 0.055, 0.14], p: [0, 0.03, 0.18], m: 'legno' }, { s: [0.16, 0.03, 0.045], p: [0.09, 0.025, 0.04], r: [0, 0.3, 0], m: 'metallo' }, { s: [0.08, 0.04, 0.22], p: [0.02, 0.025, -0.28], m: 'legno' }] },
  carabina: { nome: 'carabina', massa: 3.8, rompi: 99, euro: 0, parti: [{ s: [0.035, 0.035, 0.7], p: [0, 0.03, 0.18], m: 'metallo' }, { s: [0.045, 0.045, 0.62], p: [0, 0.022, -0.05], m: 'legno' }, { s: [0.035, 0.035, 0.2], p: [-0.05, 0.03, -0.04], m: 'nero' }] },
  coltello: { nome: 'coltello', massa: 0.5, rompi: 99, euro: 0, parti: [{ s: [0.03, 0.025, 0.12], p: [0, 0.015, -0.08], m: 'legno' }, { s: [0.035, 0.008, 0.19], p: [0, 0.015, 0.07], m: 'metallo' }] },
  machete: { nome: 'machete', massa: 0.9, rompi: 99, euro: 0, parti: [{ s: [0.035, 0.028, 0.14], p: [0, 0.015, -0.24], m: 'nero' }, { s: [0.06, 0.008, 0.44], p: [0.01, 0.015, 0.05], m: 'metallo' }] },
  katana: { nome: 'katana', massa: 1.2, rompi: 99, euro: 0, parti: [{ s: [0.03, 0.03, 0.24], p: [0, 0.02, -0.36], m: 'nero' }, { s: [0.08, 0.05, 0.014], p: [0, 0.025, -0.235], m: 'oro' }, { s: [0.03, 0.009, 0.72], p: [0, 0.02, 0.13], m: 'metallo' }] },
  ascia: { nome: 'ascia', massa: 2.4, rompi: 99, euro: 0, parti: [{ s: [0.035, 0.03, 0.7], p: [0, 0.02, 0], m: 'chiaro' }, { s: [0.2, 0.03, 0.12], p: [0.05, 0.02, 0.3], m: 'rossovivo' }, { s: [0.04, 0.02, 0.17], p: [0.155, 0.02, 0.3], m: 'metallo' }] },
  martello: { nome: 'martello', massa: 1.5, rompi: 99, euro: 0, parti: [{ s: [0.03, 0.028, 0.32], p: [0, 0.02, -0.02], m: 'chiaro' }, { s: [0.14, 0.04, 0.042], p: [0, 0.022, 0.15], m: 'metallo' }] },
  chiave: { nome: 'chiave', massa: 3, rompi: 99, euro: 0, parti: [{ s: [0.05, 0.03, 0.62], p: [0, 0.02, 0], m: 'metallo' }, { s: [0.17, 0.035, 0.08], p: [0, 0.022, 0.34], m: 'metallo' }, { s: [0.055, 0.036, 0.2], p: [0, 0.02, -0.2], m: 'rosso' }] },
  mattarello: { nome: 'mattarello', massa: 1.4, rompi: 99, euro: 0, parti: [{ s: [0.08, 0.08, 0.4], p: [0, 0.04, 0], m: 'chiaro' }, { s: [0.035, 0.035, 0.62], p: [0, 0.04, 0], m: 'legno' }] },
  statuetta: { nome: 'statuetta', massa: 2.4, rompi: 99, euro: 0, parti: [{ s: [0.12, 0.08, 0.12], p: [0, 0.04, 0], m: 'nero' }, { s: [0.08, 0.22, 0.06], p: [0, 0.19, 0], m: 'arancio' }, { s: [0.07, 0.07, 0.07], p: [0, 0.34, 0], m: 'arancio' }] },
  spranga: { nome: 'spranga', massa: 2.2, rompi: 99, euro: 0, parti: [{ s: [0.028, 0.028, 0.78], p: [0, 0.018, 0], m: 'metallo' }, { s: [0.07, 0.028, 0.028], p: [0.025, 0.018, 0.39], m: 'metallo' }] },
  munizioni: { nome: 'munizioni', massa: 0.9, rompi: 99, euro: 0, parti: [{ s: [0.16, 0.08, 0.1], p: [0, 0.04, 0], m: 'rossovivo' }, { s: [0.162, 0.03, 0.102], p: [0, 0.05, 0], m: 'oro' }] },
  mazza: { nome: 'mazza', massa: 2, rompi: 99, euro: 0, parti: [{ s: [0.04, 0.5, 0.05], p: [0, 0.25, 0], m: 'chiaro', tondo: true }, { s: [0.075, 0.36, 0.055], p: [0, 0.62, 0], m: 'chiaro', tondo: true }] },
};
/** Tutto quello che si può mettere, comprare o tirare, per nome. */
export const DEF: Record<string, Def> = { letto, divano, poltrona, tavolino, tavolino2, tavolo, sedia, sgabello, mobiletto, abat, piantana, tv, libreria, pianoforte, orologio, sacco, scatolone, credenza, frigo, bottiglia: vuota, ...lanciabili, ...attrezzi, ...ALTRI };
const TRAPPOLE_DEF: Record<IdTrappola, Parte[]> = {
  olio: [{ s: [0.95, 0.008, 0.85], p: [0, 0, 0], m: 'olio', tondo: true }, { s: [0.5, 0.009, 0.6], p: [0.42, 0.001, 0.25], m: 'olio', tondo: true }, { s: [0.12, 0.26, 0.12], p: [0.75, 0.06, -0.4], r: [0, 0.4, 1.5], m: 'bverde', tondo: true }],
  tagliola: [{ s: [0.5, 0.02, 0.5], p: [0, 0.012, 0], m: 'nero', tondo: true }, { s: [0.2, 0.03, 0.2], p: [0, 0.03, 0], m: 'oro', tondo: true }, ...Array.from({ length: 14 }, (_, i): Parte => { const a = (i / 14) * 6.283; return { s: [0.02, 0.13, 0.035], p: [Math.cos(a) * 0.27, 0.07, Math.sin(a) * 0.27], r: [Math.sin(a) * 0.5, 0, -Math.cos(a) * -0.5], m: 'metallo' }; }), { s: [0.5, 0.02, 0.03], p: [0.5, 0.012, 0], m: 'metallo' }],
  lampadario: [{ s: [0.03, 0.5, 0.03], p: [0, 0.7, 0], m: 'nero' }, { s: [0.1, 0.3, 0.16], p: [0, 0.35, 0], m: 'oro', tondo: true }, { s: [1.1, 0.05, 0.05], p: [0, 0.25, 0], m: 'oro' }, { s: [0.05, 0.05, 1.1], p: [0, 0.25, 0], m: 'oro' }, ...[[0.53, 0], [-0.53, 0], [0, 0.53], [0, -0.53]].flatMap(([x, z]): Parte[] => [{ s: [0.05, 0.14, 0.05], p: [x, 0.34, z], m: 'panna' }, { s: [0.02, 0.07, 0.045], p: [x, 0.45, z], m: 'luce', tondo: true }])],
  assi: [[0.55, 0.12], [1.15, -0.1], [1.75, 0.07]].map(([y, r]): Parte => ({ s: [0.06, 0.2, 1.75], p: [0, y, 0], r: [r, 0, 0], m: 'chiaro' })),
};
export function modelloDef(parti: Parte[], mat: Record<Mat, T.Material>) { const o = new T.Group(); for (const p of parti) { const m = new T.Mesh(pezzo(p.s, p.tondo), mat[p.m]); m.position.set(...p.p); if (p.r) m.rotation.set(...p.r); m.receiveShadow = true; o.add(m); } return o; }
export const mobili = { vuota, abat, sedia, sgabello, pianoforte, credenza, frigo, scatolone, sacco, porta: portaDef };
export function modello(id: IdSostanza, mat: Record<Mat, T.Material>) {
  const o = new T.Group();
  for (const p of OGGETTI[id].parti) { const m = new T.Mesh(pezzo(p.s, p.tondo), mat[p.m]); m.position.set(...p.p); if (p.r) m.rotation.set(...p.r); o.add(m); }
  return o;
}
void NEMICO;
