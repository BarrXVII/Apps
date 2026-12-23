// La valle che si tocca: carichi, gente da scortare, armi nascoste, stranezze, panchine e Ares.
import * as THREE from 'three';
import type { GameEvent, Unit, World } from '../game/combat';
import { walkable } from '../game/dungeon';
import { G, type OverworldData } from '../game/overworld';
import { avanza, conPasso, onEvento, type Evento, type Passo, type QuestDef } from '../game/quests';
import type { Profile } from '../game/save';
import { addItem, ITEM_BY_ID } from '../game/items';
import { BORGHI } from '../game/valle';
import { play, playWorld } from '../audio';
import { h } from '../ui/dom';
import type { GameView } from '../render/view';
import { armaSegreta } from './armi';
import { pesca as gingillo } from './gingilli';
import { PERSONA } from './gente';
import * as M from './modelli';
import { occhi } from './occhi';
import { scena } from './scena';
import { Trasporto, NOME, type Cosa } from './trasporto';
import type { Scena } from './regia';
import type { Secondo } from './secondo';
import { muta } from './fama';
import { regionOf } from '../game/overworld';

export interface VitaHost {
  profile: Profile;
  map: OverworldData;
  view: GameView;
  ui: HTMLElement;
  world(): World | null;
  luogo(id: string): { x: number; z: number } | null;
  news(l: QuestDef[]): void;
  flash(t: string, c?: string): void;
  toast(t: string, s?: number, c?: string): void;
  arma(id: string): void;
  salva(): void;
  compagno(): void;
  /** il secondo atto (gesti, posti e mete in più) */
  due(): Secondo;
}
interface Atto { label: string; name: string; kind: string; fai(w: World): void }
interface Punto { x: number; z: number; r: number; atto(): Omit<Atto, 'fai'> | null; fai(w: World): void }
interface Scorta { q: string; npc: string; x: number; z: number; face: number; scia: { x: number; z: number }[]; parte: boolean; tot: number; agguato: number; nemici: Unit[]; muove: boolean; avviso: number }
export const STRANEZZE: Record<string, { name: string; desc: string }> = {
  fenicottero: { name: 'Il fenicottero', desc: 'Rosa, di plastica, con più vita di un orco. Dentro c’era farina. È farina.' },
  gnomo: { name: 'Lo gnomo che non si muove', desc: 'Non si muove mai. Mai quando lo guardi, almeno.' },
  porta: { name: 'Una porta senza casa', desc: 'Bussi e rispondono «occupato». Dietro la porta non c’è niente. Hai controllato.' },
  papera: { name: 'La papera', desc: 'Grande come un vitello, gialla, galleggia. Duilio giura che non è sua.' },
  lapide: { name: 'La versione 1.0', desc: '«Funzionava. Poi qualcuno ha detto: solo un’ultima cosa.»' },
  cono: { name: 'Lavori in corso', desc: 'Un cono arancione. I lavori sono iniziati prima della strada.' },
};
export const BELVEDERI = [
  { id: 'mulino', name: 'Sotto il mulino', vicino: 'colle-vento', d: [5, 5], pensa: 'Il vento qui gira le pale anche se non c’è più niente da macinare. Mi sembra una buona testardaggine.' },
  { id: 'stagno', name: 'Riva dello stagno', vicino: 'stagno', d: [-8, -3], pensa: 'Duilio dice che la Contessa ti giudica. Ha ragione. Ma lo fa con calma.' },
  { id: 'camposanto', name: 'Muro del camposanto', vicino: 'cimitero', d: [6, 6], pensa: 'Leggo i nomi piano, uno per uno. È il minimo che si possa fare con un nome.' },
  { id: 'quercia', name: 'Ombra della quercia', vicino: 'quercia', d: [4, 5], pensa: 'Una volta qui si giurava. Io ho giurato di tornare. Non avevo detto come.' },
] as const;
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const seduto = (pensa: string): Scena => ({
  id: 'panchina', bande: true, fine: 'dovera',
  inq: [
    { id: 'siede', vista: 'terza', dur: 3.2, posa: 'siede', curva: 'morbida', fov: [46, 44], cam: [{ di: 'eroe', p: [2.2, 1.1, 2.2] }, { di: 'eroe', p: [1.5, 1.2, 2.5] }], mira: [{ di: 'eroe', p: [0, 0.9, 0] }, { di: 'eroe', p: [0.1, 0.95, 0] }] },
    { id: 'panorama', vista: 'cinema', dur: 5.4, posa: 'siede', curva: 'morbida', fov: [52, 58], cam: [{ di: 'eroe', p: [-1.6, 1.7, -2.6] }, { di: 'eroe', p: [-2.6, 4.6, -5] }], mira: [{ di: 'eroe', p: [0, 1.3, 6] }, { di: 'eroe', p: [0, 1.6, 9] }], voce: pensa, colpi: [[0.1, 'arrivo']] },
    { id: 'rientra', vista: 'prima', dur: 0.8, modo: 'continuo', posa: 'arma', sguardo: { yaw: [0, 0], pitch: [0, 0] } },
  ],
});

export class Vita {
  readonly carichi: Trasporto;
  private punti: Punto[] = [];
  /** il mondo per cui è già tutto al suo posto */
  private fatto: World | null = null;
  private scorta: Scorta | null = null;
  /** chi è arrivato con te resta lì finché non ti allontani */
  private arrivati = new Map<string, { x: number; z: number; face: number }>();
  private ora: Atto | null = null;
  /** quanto dista la cosa da toccare */
  vicinoA = Infinity;
  private t = 0;
  private tick0 = 0;
  // il fenicottero
  private feni = { ...M.fenicottero(), x: 0, z: 0, hp: 0, scossa: 0, giu: false, vicino: false };
  private barra = h('i');
  private barraEl = h('div', { class: 'feni-barra', hidden: true }, h('b', null, 'Fenicottero da giardino'), h('small', null, 'Terrore dei prati, plastica, livello 99'), h('div', null, this.barra));
  // lo gnomo
  private gn = { g: M.gnomo(), x: 0, z: 0, passi: 0, via: false, cd: 0 };
  private pap = { g: M.paperella(), x: 0, z: 0, su: 0 };
  private por = { ...M.porta(), x: 0, z: 0, n: 0, apri: 0 };
  private voli: { g: THREE.Object3D; v: THREE.Vector3; t: number }[] = [];
  private respawn: { tipo: Cosa['tipo']; x: number; z: number; t: number }[] = [];

  constructor(private host: VitaHost) {
    this.carichi = new Trasporto({
      view: host.view, map: host.map,
      rotto: (c) => {
        const b = BORGHI.find((q) => Math.hypot(q.x - c.x, q.y - c.z) < q.r + 3);
        if (b) muta(host.profile, b.id, -3);
        if (c.casa) this.respawn.push({ tipo: c.tipo, x: c.casa[0], z: c.casa[1], t: 90 });
        if (Math.random() < 0.3) this.trova(gingillo(Math.random));
      },
      colpito: () => this.conta('lanci'),
      posato: (c) => this.posato(c),
    });
    host.ui.append(this.barraEl);
  }
  private conta(k: string, n = 1) {
    this.host.profile.stat[k] = (this.host.profile.stat[k] ?? 0) + n;
  }
  trova(id: string, n = 1) {
    if (addItem(this.host.profile.inv, id, n)) this.host.toast(`${ITEM_BY_ID[id].name}${n > 1 ? ` ×${n}` : ''} nello zaino`, 3, '#ffd98a');
    else this.host.toast('Lo zaino è pieno');
  }
  evento(t: Evento, id?: string) {
    const l = onEvento(this.host.profile, t, id);
    if (l.length) this.host.news(l);
  }
  private libero(x: number, z: number): [number, number] {
    const d = this.host.map;
    for (let r = 0; r < 9; r += 0.7) for (let i = 0; i < 12; i++) {
      const a = (i / 12) * 6.283, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r;
      let ok = true;
      for (const [ox, oz] of [[0, 0], [0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) {
        const X = Math.floor(px + ox), Z = Math.floor(pz + oz);
        if (!walkable(d, X, Z) || d.ground[Z * d.w + X] === G.ACQUA) ok = false;
      }
      if (ok) return [px, pz];
    }
    return [x, z];
  }
  private metti(g: THREE.Object3D, x: number, z: number, ry = 0) {
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    g.traverse((o) => ((o.castShadow = true), (o.receiveShadow = true)));
    this.host.view.sparsi.add(g);
  }
  private scopri(id: string) {
    const p = this.host.profile, l = (p.sorprese ??= []);
    if (l.includes(id)) return false;
    l.push(id);
    this.host.toast(`Stranezza ${l.length} di 6: ${STRANEZZE[id].name}`, 4, '#ff9acb');
    playWorld('segreto');
    this.host.salva();
    return true;
  }

  /** Si monta una volta sola, quando il mondo c'è. */
  private monta(w: World) {
    // un mondo nuovo (si rientra dal menù): si sgombra e si rimette tutto
    if (this.fatto) {
      this.carichi.svuota();
      this.punti = [];
      this.scorta = null;
      this.arrivati.clear();
      this.respawn = [];
      this.voli = [];
      this.host.view.sparsi.clear();
    }
    this.fatto = w;
    const { map, profile: p } = this.host, L = (id: string) => map.landmarks.find((m) => m.id === id)!;
    // carichi sparsi: tre per borgo, accanto alla piazza
    BORGHI.forEach((b, i) => {
      for (let k = 0; k < 3; k++) {
        const a = i * 1.3 + k * 0.32 + 0.6, r = b.r * 0.52, [x, z] = this.libero(b.x + Math.sin(a) * r, b.y + Math.cos(a) * r);
        this.carichi.metti((['barile', 'cassa', 'barile'] as const)[k], x, z);
      }
    });
    // armi segrete
    w.addWeaponAltars(['sasso-stagno', 'altalena', 'campanile', 'cerchio-funghi'].flatMap((id) => {
      const a = armaSegreta(id), l = L(id);
      if (!a || !l || p.armi.includes(a.id)) return [];
      const [x, z] = this.libero(l.x + 0.5, l.y + 0.5);
      return [{ arma: a.id, x: x - 0.5, y: z - 0.5 }];
    }));
    // panchine
    for (const b of BELVEDERI) {
      const l = L(b.vicino), [x, z] = this.libero(l.x + b.d[0], l.y + b.d[1]), f = Math.atan2(l.x - x, l.y - z);
      this.metti(M.panchina(), x, z, f);
      this.punti.push({ x, z, r: 1.9, atto: () => ({ label: 'Siediti', name: b.name, kind: 'sedia' }), fai: (w) => this.siedi(w, b, x, z, f) });
    }
    // stranezze
    const F = this.feni, lf = L('fenicottero');
    [F.x, F.z] = this.libero(lf.x + 0.5, lf.y + 0.5);
    F.hp = 100;
    F.giu = !!p.sorprese?.includes('fenicottero');
    if (!F.giu) this.metti(F.g, F.x, F.z, 0.6);
    const gn = this.gn, lg = L('sosta');
    [gn.x, gn.z] = this.libero(lg.x + 7, lg.y + 3);
    gn.via = !!p.sorprese?.includes('gnomo');
    if (!gn.via) this.metti(gn.g, gn.x, gn.z);
    const po = this.por, lp = L('scatola');
    [po.x, po.z] = this.libero(lp.x + 0.5, lp.y + 0.5);
    this.metti(po.g, po.x, po.z);
    this.punti.push({ x: po.x, z: po.z + 0.6, r: 2.1, atto: () => ({ label: po.n >= 3 ? 'Guarda dietro' : 'Bussa', name: 'Porta', kind: 'porta' }), fai: () => this.bussa() });
    this.papera(L('stagno'));
    const ll = L('cimitero'), [x, z] = this.libero(ll.x - 6, ll.y + 5);
    this.metti(M.lapide(), x, z, 0.3);
    this.punti.push({ x, z, r: 2, atto: () => ({ label: 'Leggi', name: 'Lapide storta', kind: 'targa' }), fai: () => {
      this.host.toast('«Qui giace la versione 1.0. Funzionava. Poi qualcuno ha detto: solo un’ultima cosa.»', 6, '#cfd8e3');
      this.scopri('lapide');
    } });
    const lc = L('guado'), [cx, cz] = this.libero(lc.x + 5, lc.y - 3);
    const cono = M.cono();
    this.metti(cono, cx, cz);
    this.punti.push({ x: cx, z: cz, r: 1.8, atto: () => ({ label: 'Guarda', name: 'Cono arancione', kind: 'targa' }), fai: () => {
      this.host.toast('«Lavori in corso. Ci scusiamo per il disagio. Fine prevista: ieri.»', 5, '#ffb35a');
      if (this.scopri('cono')) this.host.profile.coins += 30;
    } });
  }
  private papera(l: { x: number; y: number }) {
    const d = this.host.map, acqua = (x: number, z: number) => d.ground[Math.floor(z) * d.w + Math.floor(x)] === G.ACQUA;
    let x = l.x + 0.5, z = l.y + 0.5;
    // dal centro verso est, finché c'è acqua attorno
    while (acqua(x + 2.4, z) && x < l.x + 9) x += 0.5;
    Object.assign(this.pap, { x, z });
    this.metti(this.pap.g, x, z, -1.2);
    this.punti.push({ x, z, r: 4, atto: () => ({ label: 'Schiaccia', name: 'Papera enorme', kind: 'compagno' }), fai: () => {
      this.pap.su = 1;
      play('fischio');
      this.host.view.spruzzo(this.pap.x, 0.1, this.pap.z, '#cfeaf8', 18, 2.4);
      this.host.toast('«Squiiiiiik.»', 3, '#ffd23a');
      this.scopri('papera');
    } });
  }
  private bussa() {
    const p = this.por;
    if (p.n >= 3) {
      this.host.toast('Dietro la porta c’è il prato. E un biglietto: «torno subito».', 5, '#cfd8e3');
      return;
    }
    p.n++;
    play('passo');
    this.host.toast(['«Occupato.»', '«Ho detto occupato.»', '«…va bene, esco.»'][p.n - 1], 3, '#ffd98a');
    if (p.n === 3) {
      p.apri = 0.001;
      if (this.scopri('porta')) this.trova('uovo-smalto');
    }
  }
  private siedi(w: World, b: (typeof BELVEDERI)[number], x: number, z: number, f: number) {
    const u = w.hero;
    u.x = x + Math.sin(f) * 0.12;
    u.z = z + Math.cos(f) * 0.12;
    occhi.yaw = f;
    scena.parti(seduto(b.pensa), { asse: f, fine: () => {
      const s = w.spotNear(x + Math.sin(f) * 1.2, z + Math.cos(f) * 1.2);
      u.x = s.x;
      u.z = s.z;
      u.hp = u.maxHp;
      const l = (this.host.profile.belvedere ??= []);
      if (!l.includes(b.id)) l.push(b.id);
      this.host.toast('Hai ripreso fiato: vita piena', 3, '#8fe0a0');
      this.host.salva();
    } });
  }

  // ───────────── carichi delle missioni ─────────────
  private passiPorta() {
    return conPasso(this.host.profile, (s) => s.k === 'porta') as { q: QuestDef; s: Extract<Passo, { k: 'porta' }> }[];
  }
  private sincronizza() {
    const l = this.passiPorta(), vive = new Set(l.map(({ q }) => `${q.id}:${this.host.profile.quests[q.id].passo ?? 0}`));
    for (const c of [...this.carichi.cose]) if (c.missione && !vive.has(c.missione)) this.carichi.togli(c);
    for (const { q, s } of l) {
      const id = `${q.id}:${this.host.profile.quests[q.id].passo ?? 0}`, mancano = s.n - this.host.profile.quests[q.id].n - this.carichi.cose.filter((c) => c.missione === id).length, da = this.host.luogo(s.da);
      for (let i = 0; i < mancano && da; i++) {
        const [x, z] = this.libero(da.x + 1.8 + i * 1.1, da.z + 1.6);
        this.carichi.metti(s.oggetto, x, z, id);
      }
    }
  }
  private posato(c: Cosa) {
    if (!c.missione) return void this.host.due().posato(c);
    const v = this.passiPorta().find(({ q }) => c.missione!.startsWith(q.id + ':'));
    const a = v && this.host.luogo(v.s.a);
    if (!v || !a || Math.hypot(a.x - c.x, a.z - c.z) > 4.6) return;
    this.carichi.togli(c);
    // consegnato: resta lì, ma adesso è una cosa qualunque
    const m = this.carichi.metti(c.tipo, c.x, c.z);
    m.casa = undefined;
    this.host.view.polvere(c.x, c.z, 0.7, 12);
    this.conta('carichi');
    muta(this.host.profile, regionOf(this.host.map, c.x, c.z), 4);
    play('campana');
    avanza(this.host.profile, v.q);
    this.host.news([v.q]);
  }
  /** Dove va la freccia per i passi che questo modulo conosce. */
  meta(s: Passo): { x: number; z: number } | null | undefined {
    const due = this.host.due().meta(s);
    if (due !== undefined) return due;
    if (s.k === 'porta') {
      if (this.carichi.mano?.missione) return this.host.luogo(s.a);
      const u = this.host.world()?.hero, l = this.carichi.cose.filter((c) => c.missione);
      return (u && l.sort((a, b) => Math.hypot(a.x - u.x, a.z - u.z) - Math.hypot(b.x - u.x, b.z - u.z))[0]) || this.host.luogo(s.da);
    }
    if (s.k === 'scorta') {
      const o = this.scorta, u = this.host.world()?.hero;
      if (o && u && (!o.parte || Math.hypot(o.x - u.x, o.z - u.z) > 9)) return { x: o.x, z: o.z };
      return this.host.luogo(s.a);
    }
    if (s.k !== 'evento') return undefined;
    if (s.tipo === 'pietra') return this.host.map.props.filter((p) => p.kind === 'pietra' && p.name === s.id).map((p) => ({ x: p.x + 0.5, z: p.y + 0.5 }))[0] ?? null;
    if (s.tipo === 'pesca') return this.host.luogo('stagno');
    if (s.tipo === 'vendi' || s.tipo === 'compra') return this.host.luogo('banco-rocco');
    if (s.tipo === 'accarezza') return this.host.luogo('collare');
    return null;
  }

  // ───────────── scorta ─────────────
  /** Dove sta adesso un abitante, se non è al suo posto. */
  posto(id: string): { x: number; z: number; face: number; moving: boolean } | null {
    const o = this.scorta;
    const due = o?.npc === id ? null : this.host.due().posto(id);
    if (due) return due;
    if (o?.npc === id) return { x: o.x, z: o.z, face: o.face, moving: o.muove };
    const a = this.arrivati.get(id);
    return a ? { ...a, moving: false } : null;
  }
  private accompagna(w: World, dt: number) {
    const c = conPasso(this.host.profile, (s) => s.k === 'scorta')[0], u = w.hero;
    for (const [id, a] of this.arrivati) if (Math.hypot(a.x - u.x, a.z - u.z) > 45) this.arrivati.delete(id);
    if (!c || c.s.k !== 'scorta') return void (this.scorta = null);
    const s = c.s, meta = this.host.luogo(s.a);
    if (!meta) return;
    let o = this.scorta;
    if (!o || o.q !== c.q.id) {
      const n = this.host.map.npcs.find((v) => v.id === s.npc);
      if (!n) return;
      const x = n.x + 0.5, z = n.y + 0.5;
      o = this.scorta = { q: c.q.id, npc: s.npc, x, z, face: n.face ?? 0, scia: [], parte: false, tot: Math.hypot(meta.x - x, meta.z - z), agguato: 0, nemici: [], muove: false, avviso: 0 };
    }
    const nome = PERSONA[o.npc].name, d = Math.hypot(u.x - o.x, u.z - o.z);
    o.avviso -= dt;
    o.muove = false;
    if (!o.parte) {
      if (d < 5) {
        o.parte = true;
        this.host.toast(`${nome}: «Io sto dietro di te.»`, 3.5, '#ffe9b0');
      }
      return;
    }
    if (u.dead) return void (o.scia = []);
    const vicini = o.nemici.some((m) => !m.dead) || w.units.some((m) => m.team === 'mostri' && !m.dead && m.awake && Math.hypot(m.x - o!.x, m.z - o!.z) < 7);
    if (vicini) {
      // chi ha paura resta fermo e guarda chi combatte
      o.face = Math.atan2(u.x - o.x, u.z - o.z);
      if (!o.nemici.some((m) => !m.dead)) o.nemici = [];
      return;
    }
    if (o.nemici.length) (o.nemici = []), this.host.toast(`${nome}: «Via libera. Andiamo.»`, 3, '#ffe9b0');
    if (d > 20) {
      if (o.avviso <= 0) (o.avviso = 9), this.host.toast(`${nome} non ce la fa a starti dietro: rallenta`, 3.5, '#ffb35a');
    }
    const ult = o.scia[o.scia.length - 1];
    if (d < 26 && (!ult || Math.hypot(ult.x - u.x, ult.z - u.z) > 0.7)) o.scia.push({ x: u.x, z: u.z });
    if (d > 2 && o.scia.length) {
      const t = o.scia[0], dx = t.x - o.x, dz = t.z - o.z, l = Math.hypot(dx, dz), v = Math.min(l, dt * (d > 6 ? 6.4 : 4.3));
      if (l > 0.05) (o.x += (dx / l) * v), (o.z += (dz / l) * v), (o.face = Math.atan2(dx, dz));
      if (l < 0.5) o.scia.shift();
      o.muove = true;
    } else o.face = Math.atan2(u.x - o.x, u.z - o.z);
    const manca = Math.hypot(meta.x - o.x, meta.z - o.z);
    if (o.agguato < s.agguati.length && 1 - manca / o.tot > [0.3, 0.68, 0.85][o.agguato]) {
      const a = Math.atan2(meta.x - o.x, meta.z - o.z), lista = s.agguati[o.agguato++];
      o.nemici = lista.map((id, i) => {
        const g = a + (i - (lista.length - 1) / 2) * 0.5, p = w.spotNear(u.x + Math.sin(g) * 10, u.z + Math.cos(g) * 10), m = w.spawnAt(id, p.x, p.z, Math.max(1, c.q.level));
        m.awake = true;
        this.host.view.polvere(p.x, p.z, 1, 14);
        return m;
      });
      this.host.flash('Agguato!', 'bad');
      this.host.toast(`${nome}: «Attento! Davanti!»`, 3, '#ff9a8a');
      play('evento');
      return;
    }
    if (manca < 6) {
      this.arrivati.set(o.npc, { x: o.x, z: o.z, face: Math.atan2(u.x - o.x, u.z - o.z) });
      this.scorta = null;
      this.conta('scortati');
      play('campana');
      avanza(this.host.profile, c.q);
      this.host.news([c.q]);
    }
  }

  // ───────────── ogni fotogramma ─────────────
  /** Quello che il tasto "usa" farebbe adesso. */
  get atto() {
    return this.ora;
  }
  get pieneMani() {
    return !!this.carichi.mano;
  }
  usa(w: World) {
    const a = this.ora;
    if (!a) return false;
    play('tap');
    a.fai(w);
    return true;
  }
  tick(w: World, dt: number) {
    if (this.fatto !== w) this.monta(w);
    this.t += dt;
    const u = w.hero, C = this.carichi;
    document.body.classList.toggle('a-carico', !!C.mano);
    if (C.mano && w.input.use) (w.input.use = false), C.posa();
    C.passo(w, dt);
    this.accompagna(w, dt);
    this.strane(w, dt);
    this.voli = this.voli.filter((v) => {
      v.t += dt;
      v.v.y -= 9 * dt;
      v.g.position.addScaledVector(v.v, dt);
      v.g.rotation.x += dt * 6;
      if (v.g.position.y < 0.05) (v.g.position.y = 0.05), v.v.set(0, 0, 0);
      if (v.t > 6) v.g.removeFromParent();
      return v.t <= 6;
    });
    this.respawn = this.respawn.filter((r) => {
      if ((r.t -= dt) > 0 || Math.hypot(r.x - u.x, r.z - u.z) < 20) return true;
      C.metti(r.tipo, r.x, r.z);
      return false;
    });
    this.ora = null;
    this.vicinoA = Infinity;
    if (C.mano) this.ora = { label: 'Posa', name: NOME[C.mano.tipo], kind: 'carico', fai: () => C.posa() };
    else if (!u.dead && !u.mount) {
      let bd = 9;
      for (const p of this.punti) {
        const d = Math.hypot(p.x - u.x, p.z - u.z);
        if (d > p.r || d > bd) continue;
        const a = p.atto();
        if (a) (bd = d), (this.ora = { ...a, fai: (w) => p.fai(w) });
      }
      const c = C.vicina(w);
      if (c && Math.hypot(c.x - u.x, c.z - u.z) < bd) (bd = Math.hypot(c.x - u.x, c.z - u.z)), this.ora = { label: 'Afferra', name: NOME[c.tipo], kind: 'carico', fai: () => C.prendi(c) };
      const g = this.host.due().gesto(w);
      if (g && g.d < bd) (bd = g.d), (this.ora = g);
      if (this.ora) this.vicinoA = bd;
    }
    if ((this.tick0 -= dt) > 0) return;
    this.tick0 = 0.4;
    this.sincronizza();
    this.host.due().controlla();
    // Ares: quando gli tendi la mano, resta
    const p = this.host.profile;
    if (!p.ares && (conPasso(p, (s) => s.k === 'evento' && s.tipo === 'accarezza').length || p.quests.cenere?.s === 'fatta' || p.quests.cenere?.s === 'pronta')) {
      p.ares = true;
      p.pets = [{ sp: 'ares', name: 'Ares', bond: 0 }];
      p.activePet = 0;
      this.host.compagno();
      this.host.flash('Ares ti ha ritrovato', 'ult');
      play('vittoria');
    }
  }
  private strane(w: World, dt: number) {
    const u = w.hero, F = this.feni, g = this.gn;
    if (!F.giu) {
      F.scossa = Math.max(0, F.scossa - dt * 1.7);
      const k = F.scossa * F.scossa;
      F.corpo.rotation.set(Math.sin(this.t * 21) * 0.5 * k, 0, Math.cos(this.t * 17) * 0.45 * k);
      const vic = Math.hypot(u.x - F.x, u.z - F.z) < 9;
      if (vic !== F.vicino) (F.vicino = vic), (this.barraEl.hidden = !vic);
    }
    if (!g.via) {
      // si avvicina solo quando gli dai le spalle
      const d = Math.hypot(u.x - g.x, u.z - g.z), a = Math.atan2(g.x - u.x, g.z - u.z) - occhi.yaw, visto = Math.cos(a) > 0.25;
      g.cd -= dt;
      if (d < 16 && !visto && g.cd <= 0 && d > 1.9) {
        const b = occhi.yaw + Math.PI, r = Math.max(1.6, d - 3), [x, z] = this.libero(u.x + Math.sin(b) * r, u.z + Math.cos(b) * r);
        g.x = x;
        g.z = z;
        g.cd = 2.2;
        g.passi++;
        g.g.position.set(x, 0, z);
        play('passo');
      }
      g.g.rotation.y = visto ? g.g.rotation.y : Math.atan2(u.x - g.x, u.z - g.z);
      if (visto && d < 2.8 && g.passi >= 3) {
        g.via = true;
        this.host.view.polvere(g.x, g.z, 0.9, 20);
        g.g.removeFromParent();
        this.host.toast('Lo gnomo ti guarda. Poi non c’è più. Al suo posto, un soldatino.', 5, '#ff9a8a');
        this.scopri('gnomo');
        this.trova('soldatino');
      }
    }
    const p = this.pap;
    p.su = Math.max(0, p.su - dt * 1.6);
    p.g.position.y = -0.12 + Math.sin(this.t * 1.3) * 0.07 - Math.sin(p.su * 9) * 0.1 * p.su;
    p.g.rotation.z = Math.sin(this.t * 0.9) * 0.05;
    p.g.scale.set(1 + 0.16 * Math.sin(p.su * 3.1), 1 - 0.24 * Math.sin(p.su * 3.1), 1 + 0.16 * Math.sin(p.su * 3.1));
    if (this.por.apri && this.por.apri < 1) {
      this.por.apri = Math.min(1, this.por.apri + dt * 0.9);
      const k = this.por.apri;
      this.por.anta.rotation.y = -1.9 * (1 - (1 - k) ** 3);
    }
  }
  /** I colpi dell'eroe, letti dagli eventi del motore. */
  sente(e: GameEvent, w: World) {
    const F = this.feni, u = w.hero;
    if (F.giu || !F.vicino) return;
    let danno = 0;
    if (e.k === 'fendente' && Math.hypot(e.x - u.x, e.z - u.z) < 1.2) {
      const a = Math.atan2(F.x - e.x, F.z - e.z) - e.face;
      if (Math.hypot(F.x - e.x, F.z - e.z) < e.r + 0.7 && Math.cos(a) > 0.3) danno = e.big ? 11 : 7;
    } else if (e.k === 'detonazione' && e.team === u.team && Math.hypot(F.x - e.x, F.z - e.z) < e.r + 0.5) danno = 18;
    if (danno) this.colpisci(danno);
  }
  private colpisci(n: number) {
    const F = this.feni, p = this.host.profile;
    F.hp -= n;
    F.scossa = 1;
    this.barra.style.transform = `scaleX(${Math.max(0, F.hp / 100)})`;
    this.host.view.spruzzo(F.x, 1.1, F.z, '#ff8ac4', 10, 2.4);
    play('melma');
    if (F.hp > 0) return;
    F.giu = true;
    this.barraEl.hidden = true;
    F.g.removeFromParent();
    // scoppia in una nuvola di farina, e le bustine cadono tutto attorno
    this.host.view.spruzzo(F.x, 1, F.z, '#ffffff', 60, 4);
    this.host.view.spruzzo(F.x, 1, F.z, '#ff6ab0', 34, 5);
    this.host.view.polvere(F.x, F.z, 2, 30);
    for (let i = 0; i < 6; i++) {
      const b = M.bustina(), a = (i / 6) * 6.283;
      this.metti(b, F.x, F.z);
      b.position.y = 1;
      this.voli.push({ g: b, v: V3(Math.sin(a) * 1.8, 3.4 + Math.random(), Math.cos(a) * 1.8), t: 0 });
    }
    play('esplosione');
    play('vittoria');
    this.scopri('fenicottero');
    this.trova('bustina', 6);
    this.trova('piuma-rosa');
    const a = armaSegreta('fenicottero');
    if (a && !p.armi.includes(a.id)) setTimeout(() => this.host.arma(a.id), 1600);
  }
}
