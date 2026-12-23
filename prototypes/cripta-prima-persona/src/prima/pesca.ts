// La pesca vista dagli occhi: si carica la canna, si lancia, il galleggiante balla, qualcosa abbocca,
// si tira e si molla. Il pesce salta fuori e Barrù lo alza: niente finestre, solo una scena.
import * as THREE from 'three';
import type { World } from '../game/combat';
import { G, type OverworldData } from '../game/overworld';
import { FISH_DEF, fmtKg, sizeK, sizeLabel } from '../game/fish';
import { ITEM_BY_ID } from '../game/items';
import { play, playMare } from '../audio';
import { h } from '../ui/dom';
import type { GameView } from '../render/view';
import { galleggiante, pesce } from './modelli';
import { mani } from './mani';
import { occhi } from './occhi';
import { scena } from './scena';
import type { Scena } from './regia';

export interface PescaHost {
  view: GameView;
  map: OverworldData;
  ui: HTMLElement;
  /** che pesce capita, quanto pesa, quanto si aspetta */
  tira(): { id: string; kg: number; attesa: number; esca?: string };
  /** nella bisaccia; null se è piena */
  preso(id: string, kg: number): { record: boolean; primo: boolean } | null;
  dillo(t: string): void;
}
type Fase = 'carica' | 'volo' | 'attesa' | 'abbocca' | 'lotta' | 'salta' | 'ritira';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const NOMI = ['comune', 'raro', 'epico', 'leggendario'], COL = ['#e8dcc0', '#7fc4ff', '#d29bff', '#ffcf5a'];

/** La scena della cattura: la visuale gira verso Barrù, che mostra il pesce; la scheda gli sta accanto. */
export function pescato(id: string, kg: number, o: { record: boolean; primo: boolean }): Scena {
  const it = ITEM_BY_ID[id], r = it.rarity ?? 0;
  return {
    id: 'pescato', bande: true, fine: 'dovera',
    inq: [
      { id: 'mostra', vista: 'terza', dur: 6.5, posa: 'mostra-pesce', curva: 'esce', fov: [52, 42], cam: [{ di: 'eroe', p: [1.5, 1.0, 2.5] }, { di: 'eroe', p: [0.75, 1.35, 2.45] }], mira: [{ di: 'eroe', p: [-0.6, 1.0, 0] }, { di: 'eroe', p: [-0.78, 1.18, 0] }], colpi: [[0.15, 'pescato'], [0.8, 'festa']],
        scheda: { sopra: o.primo ? 'Specie nuova' : o.record ? 'Il più pesante di sempre' : `Pesce ${NOMI[r]}`, nome: it.name, misura: `${fmtKg(kg)} · ${sizeLabel(id, kg)}`, testo: it.desc, sotto: `Vive qui: ${FISH_DEF[id]?.where ?? 'acque ferme'}`, colore: COL[r] } },
      { id: 'rientra', vista: 'prima', dur: 0.8, modo: 'continuo', posa: 'arma', sguardo: { yaw: [0, 0], pitch: [0, 0] } },
    ],
  };
}

export class Pesca {
  private fase: Fase | null = null;
  private t = 0;
  private gal = galleggiante();
  private filo: THREE.Line;
  private p = V();
  private da = V();
  private meta = V();
  private pesce: THREE.Group | null = null;
  private cosa = { id: 'carpa', kg: 1, attesa: 5 } as ReturnType<PescaHost['tira']>;
  private aspetta = 5;
  private morsi = 0;
  private preso = 0;
  private tensione = 0;
  private strattone = 0;
  private lato = 0;
  private vita = 0;
  private arco = h('div', { class: 'lenza-arco', hidden: true, role: 'status' });
  private voce = h('p');
  private barra = h('i');
  private filoB = h('i');
  constructor(private h: PescaHost) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(24 * 3), 3));
    this.filo = new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#f4f0e0', transparent: true, opacity: 0.8 }));
    this.filo.frustumCulled = false;
    this.filo.visible = this.gal.visible = false;
    h.view.scene.add(this.filo, this.gal);
    this.gal.scale.setScalar(1.5);
    this.arco.append(this.voce, this.barraDi('Lenza', this.filoB, 'tesa'), this.barraDi('Pesce', this.barra, 'vicino'));
    h.ui.append(this.arco);
  }
  private barraDi(n: string, i: HTMLElement, c: string) {
    return h('div', { class: `lenza-riga ${c}` }, h('span', null, n), h('div', null, i));
  }
  get attiva() {
    return !!this.fase;
  }
  get azione(): string | null {
    return this.fase === 'attesa' ? 'Ritira la lenza' : this.fase === 'abbocca' ? 'Tira!' : null;
  }
  private acqua(x: number, z: number) {
    const d = this.h.map, X = Math.floor(x), Z = Math.floor(z);
    return X >= 0 && Z >= 0 && X < d.w && Z < d.h && d.ground[Z * d.w + X] === G.ACQUA;
  }
  /** Dove cade il galleggiante: il più lontano possibile dove si guarda, sennò l'acqua più vicina. */
  bersaglio(w: World): [number, number] | null {
    const u = w.hero;
    for (const da of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1]) for (let d = 5; d >= 1.6; d -= 0.4) {
      const a = occhi.yaw + da, x = u.x + Math.sin(a) * d, z = u.z + Math.cos(a) * d;
      if (this.acqua(x, z) && this.acqua(x + 0.4, z) && this.acqua(x - 0.4, z)) return [x, z];
    }
    for (let d = 1.2; d <= 5; d += 0.4) for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2, x = u.x + Math.sin(a) * d, z = u.z + Math.cos(a) * d;
      if (this.acqua(x, z)) return [x, z];
    }
    return null;
  }
  parti(w: World) {
    const b = this.bersaglio(w);
    if (!b) return this.h.dillo('Da qui la lenza non arriva all’acqua');
    this.meta.set(b[0], 0.06, b[1]);
    this.vita = w.hero.hp;
    this.vai('carica');
    play('sforzo');
  }
  private vai(f: Fase | null) {
    this.fase = f;
    this.t = 0;
    this.arco.hidden = f !== 'lotta' && f !== 'abbocca';
    this.arco.classList.toggle('solo', f === 'abbocca');
    document.body.classList.toggle('a-pesca', !!f);
    if (!f) {
      mani.lenza = null;
      this.filo.visible = this.gal.visible = false;
      this.pesce?.removeFromParent();
      this.pesce = null;
    }
  }
  /** Vero se il tocco su "usa" è stato preso. */
  usa() {
    if (this.fase === 'attesa') return this.vai('ritira'), true;
    if (this.fase === 'abbocca') return this.aggancia(), true;
    return !!this.fase;
  }
  private aggancia() {
    this.preso = 0.18;
    this.tensione = 0.3;
    this.strattone = 1;
    this.voce.textContent = 'Tieni premuto il colpo per tirare, lascia quando la lenza è rossa';
    this.vai('lotta');
    play('strappo');
    if (navigator.vibrate) navigator.vibrate(40);
  }
  passo(w: World, dt: number) {
    const f = this.fase;
    if (!f) return;
    const u = w.hero, i = w.input, tiene = i.attack || i.attackTap || i.use, muove = Math.hypot(i.mx, i.mz) > 0.55;
    if (u.dead || u.hp < this.vita - 0.5) return this.vai(null);
    this.vita = Math.max(this.vita, u.hp);
    this.t += dt;
    const t = this.t, volta = Math.atan2(this.meta.x - u.x, this.meta.z - u.z), dy = Math.atan2(Math.sin(volta - occhi.yaw), Math.cos(volta - occhi.yaw));
    occhi.yaw += dy * (1 - Math.exp(-dt * 5));
    occhi.pitch += (-0.12 - occhi.pitch) * (1 - Math.exp(-dt * 4));
    if (i.use && (f === 'attesa' || f === 'abbocca')) this.usa();
    if (f === 'attesa' && (i.attack || i.attackTap)) this.vai('ritira');
    if (f === 'abbocca' && (i.attack || i.attackTap)) this.aggancia();
    if (muove && f === 'attesa') this.vai('ritira');
    i.mx = i.mz = 0;
    i.attack = i.attackTap = i.use = i.dodge = i.skill = i.skill2 = i.ult = i.block = i.sprint = false;
    occhi.segni = false;
    const L = (mani.lenza ??= { gesto: 'fermo', k: 0, piega: 0, gira: false });
    let piega = 0;
    L.gira = false;
    if (f === 'carica') {
      L.gesto = t < 0.55 ? 'carica' : 'frusta';
      L.k = t < 0.55 ? t / 0.55 : (t - 0.55) / 0.3;
      if (t > 0.68) {
        this.punta(this.da);
        this.gal.visible = this.filo.visible = true;
        play('lancio-lenza');
        this.vai('volo');
      }
    } else if (f === 'volo') {
      const D = 0.62, k = Math.min(1, t / D);
      L.gesto = 'frusta';
      L.k = Math.min(1, 0.4 + t / 0.4);
      this.p.lerpVectors(this.da, this.meta, k);
      this.p.y += Math.sin(k * Math.PI) * 1.3;
      if (k >= 1) {
        this.spruzzo(9, 1.3);
        this.nuova();
        this.vai('attesa');
      }
    } else if (f === 'attesa') {
      L.gesto = 'fermo';
      this.p.copy(this.meta);
      this.p.y += Math.sin(t * 2.2) * 0.025;
      // qualche morsetto finto prima di quello vero
      const m = this.aspetta - t;
      if (this.morsi > 0 && m < this.morsi * 0.9) {
        this.morsi--;
        this.strattone = 0.55;
        play('goccia');
        this.spruzzo(3, 0.7);
      }
      this.p.y -= this.strattone * 0.09;
      if (t > this.aspetta) {
        this.voce.textContent = 'Ha abboccato! Tira!';
        this.vai('abbocca');
        this.strattone = 1;
        this.spruzzo(12, 1.8);
        play('abbocca');
        navigator.vibrate?.([30, 40, 60]);
      }
    } else if (f === 'abbocca') {
      L.gesto = 'fermo';
      this.p.copy(this.meta);
      this.p.y -= 0.14 + Math.sin(t * 24) * 0.05;
      piega = 0.35;
      if (t > 1.7) {
        this.h.dillo('Si è staccato. Aspetta il prossimo.');
        play('scappato');
        this.nuova();
        this.vai('attesa');
      }
    } else if (f === 'lotta') {
      const def = ITEM_BY_ID[this.cosa.id], dura = 1 + (def.rarity ?? 0) * 0.28 + sizeK(this.cosa.id, this.cosa.kg) * 0.4;
      // a tratti il pesce tira forte: allora si molla
      const scatto = Math.sin(t * 1.7 + this.morsi) + Math.sin(t * 2.9) * 0.6 > 0.75 ? 1 : 0;
      this.tensione += dt * (tiene ? 0.42 * dura + scatto * 0.6 : -0.95 + scatto * 0.25);
      this.tensione = Math.max(0, this.tensione);
      this.preso = Math.min(1, this.preso + dt * (tiene ? (scatto ? 0.13 : 0.32) / Math.sqrt(dura) : -0.05));
      if (scatto && Math.random() < dt * 9) this.spruzzo(5, 1.6), play('goccia');
      this.lato += (Math.sin(t * 1.3) * (0.9 - this.preso * 0.6) - this.lato) * dt * 3;
      const vic = this.preso * 0.55, dx = u.x - this.meta.x, dz = u.z - this.meta.z;
      this.p.set(this.meta.x + dx * vic - dz * 0.12 * this.lato, 0.0 + Math.sin(t * 17) * 0.03, this.meta.z + dz * vic + dx * 0.12 * this.lato);
      L.gesto = 'tira';
      L.gira = tiene;
      piega = 0.35 + Math.min(1, this.tensione) * 0.75 + (scatto ? 0.12 : 0);
      this.filoB.style.transform = `scaleX(${Math.min(1, this.tensione).toFixed(3)})`;
      this.barra.style.transform = `scaleX(${this.preso.toFixed(3)})`;
      this.arco.classList.toggle('rosso', this.tensione > 0.74);
      if (this.tensione >= 1) {
        this.h.dillo('La lenza si è spezzata');
        play('scappato');
        mani.lenza.piega = 0;
        return this.vai(null);
      }
      if (this.preso <= 0) {
        this.h.dillo('È scappato');
        play('scappato');
        return this.vai(null);
      }
      if (this.preso >= 1) {
        this.pesce = pesce(FISH_DEF[this.cosa.id]);
        this.pesce.scale.setScalar(this.misura());
        this.h.view.scene.add(this.pesce);
        this.da.copy(this.p);
        this.spruzzo(26, 3.2);
        playMare('tuffo');
        this.vai('salta');
      }
    } else if (f === 'salta') {
      const k = Math.min(1, t / 0.7), via = V(u.x + Math.sin(occhi.yaw) * 0.75, 1.15, u.z + Math.cos(occhi.yaw) * 0.75);
      this.p.lerpVectors(this.da, via, k);
      this.p.y += Math.sin(k * Math.PI) * 1.1;
      this.pesce!.position.copy(this.p);
      this.pesce!.rotation.set(Math.sin(t * 34) * 0.5, occhi.yaw + t * 5, 1.1 - k * 1.1 + Math.sin(t * 28) * 0.3);
      this.gal.visible = false;
      L.gesto = 'tira';
      piega = 0.5 * (1 - k);
      if (k >= 1) return this.fine();
    } else if (f === 'ritira') {
      const k = Math.min(1, t / 0.45);
      this.p.lerpVectors(this.meta, this.punta(V()), k * k);
      L.gesto = 'tira';
      L.gira = true;
      piega = 0.2;
      if (k >= 1) return this.vai(null);
    }
    this.strattone = Math.max(0, this.strattone - dt * 3.4);
    L.piega += (piega - L.piega) * (1 - Math.exp(-dt * 14));
    this.gal.position.copy(this.p);
    this.tende();
  }
  private misura() {
    return 0.42 + 0.5 * Math.sqrt(sizeK(this.cosa.id, this.cosa.kg)) + Math.min(0.25, this.cosa.kg / 160);
  }
  private nuova() {
    this.cosa = this.h.tira();
    this.aspetta = (2.2 + Math.random() * 3.4) * Math.max(0.35, this.cosa.attesa);
    this.morsi = Math.floor(Math.random() * 3);
  }
  private spruzzo(n: number, f: number) {
    this.h.view.spruzzo(this.meta.x + (this.p.x - this.meta.x), 0.08, this.p.z, '#cfeaf8', n, f);
  }
  private punta(v: THREE.Vector3) {
    return mani.punta3(v);
  }
  /** Il filo: teso quando si tira, con la pancia quando si aspetta. */
  private tende() {
    const a = this.punta(V()), b = this.p, q = this.filo.geometry.attributes.position as THREE.BufferAttribute, molle = this.fase === 'lotta' || this.fase === 'salta' ? 0.04 : 0.45;
    for (let i = 0; i < 24; i++) {
      const k = i / 23;
      q.setXYZ(i, a.x + (b.x - a.x) * k, a.y + (b.y + 0.08 - a.y) * k - Math.sin(k * Math.PI) * molle, a.z + (b.z - a.z) * k);
    }
    q.needsUpdate = true;
    (this.filo.material as THREE.LineBasicMaterial).color.set(this.fase === 'lotta' && this.tensione > 0.74 ? '#ff6a4a' : '#f4f0e0');
  }
  private fine() {
    const { id, kg } = this.cosa, r = this.h.preso(id, kg), m = this.pesce!, s = this.misura();
    this.pesce = null;
    m.removeFromParent();
    this.vai(null);
    if (!r) return this.h.dillo('La bisaccia è piena: il pesce torna in acqua');
    m.scale.setScalar(Math.min(1.15, s * 1.15));
    m.rotation.set(0, 0, 0);
    scena.parti(pescato(id, kg, r), { asse: occhi.yaw, oggetto: m });
  }
}
