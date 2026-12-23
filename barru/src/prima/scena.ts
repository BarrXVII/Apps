// Mostra le scene del copione: muove la camera, fa recitare eroe e rivale, mette bande, titoli e
// "Salta". Le regole (ordine, tempi, posizioni) stanno in regia.ts. Si parte dagli occhi e ci si torna.
import * as THREE from 'three';
import type { GameEvent, Unit, World } from '../game/combat';
import type { GameView } from '../render/view';
import type { Rig } from '../render/models';
import { buildWeapon } from '../render/models';
import { play, playGiant, setMusicDuck } from '../audio';
import { O, isOverworld } from '../game/overworld';
import { h } from '../ui/dom';
import { mani } from './mani';
import { occhi } from './occhi';
import { segni } from './segni';
import { FOV_OCCHI, Proiezione, angolo, curva, libera, posto, sguardoFinale, type Campo, type Inquadratura, type P3, type Scena } from './regia';

export interface Palco {
  view: GameView;
  ui: HTMLElement;
  world(): World | null;
  setModal(on: boolean): void;
  freezeInput(): void;
}
interface Opz {
  rivale?: Unit | null;
  meta?: { x: number; z: number; y?: number };
  /** direzione "avanti" se non c'è un rivale */
  asse?: number;
  fine?: () => void;
  /** qualcosa che l'eroe tiene in mano per tutta la scena */
  oggetto?: THREE.Object3D;
}
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const c01 = (k: number) => Math.max(0, Math.min(1, k));
const tra = (k: number, a: number, b: number) => curva((k - a) / (b - a));

class Regista {
  private palco: Palco | null = null;
  private pr: Proiezione | null = null;
  private opz: Opz = {};
  private campo: Campo = { eroe: [0, 0, 0], asse: 0 };
  private q: Inquadratura | null = null;
  private k = 0;
  /** dov'erano gli occhi quando la scena è partita */
  private yaw0 = 0;
  private pitch0 = 0;
  private el: HTMLElement | null = null;
  private strato: { buio: HTMLElement; su: HTMLElement; giu: HTMLElement; testo: HTMLElement; velo: HTMLElement } | null = null;
  private ultima = { pos: V(0, 0, 0), q: new THREE.Quaternion(), fov: 50 };
  private daQui: { pos: THREE.Vector3; q: THREE.Quaternion; fov: number } | null = null;
  private terra: THREE.Object3D | null = null;
  private lato = 1;
  /** il rivale morto che recita ancora: il suo modello non sparisce finché non serve più */
  private corpo: { id: number; rig: Rig; x: number; z: number; scala: number; face: number } | null = null;
  private via: { rig: Rig; t: number }[] = [];
  private passoB: { x: number; z: number } | null = null;
  private eroeHp = 0;
  private tasti = (e: KeyboardEvent) => {
    if (e.key === 'Escape') this.salta();
    e.preventDefault();
    e.stopPropagation();
  };

  monta(p: Palco) {
    this.palco = p;
  }
  get attiva() {
    return !!this.pr;
  }
  get id() {
    return this.pr?.scena.id ?? null;
  }
  get inquadratura() {
    return this.q?.id ?? null;
  }
  /** la scena ferma il mondo (tranne nelle inquadrature vive) */
  get ferma() {
    return !!this.pr && !this.q?.vivo;
  }
  get tempo() {
    return this.pr ? this.q?.tempo ?? 1 : 1;
  }
  /** si vede dagli occhi: null = nessuna scena */
  get occhi(): boolean | null {
    if (!this.pr) return null;
    return this.q?.vista === 'prima' && !this.daQui;
  }
  /** il corpo sparisce solo quando la camera è ormai nella testa */
  get corpoVisibile() {
    if (!this.pr) return false;
    if (this.q?.vista !== 'prima') return true;
    return !!this.daQui && this.k < 0.72;
  }

  parti(s: Scena, o: Opz = {}): boolean {
    const p = this.palco, w = p?.world();
    if (!p || !w || this.pr) return false;
    const u = w.hero, b = o.rivale ?? null;
    this.opz = o;
    this.yaw0 = occhi.yaw;
    this.pitch0 = occhi.pitch;
    const asse = b ? Math.atan2(b.x - u.x, b.z - u.z) : o.meta ? Math.atan2(o.meta.x - u.x, o.meta.z - u.z) : o.asse ?? occhi.yaw;
    this.campo = { eroe: [u.x, 0, u.z], rivale: b ? [b.x, 0, b.z] : undefined, meta: o.meta ? [o.meta.x, o.meta.y ?? 0, o.meta.z] : undefined, asse, mole: b ? Math.max(1, (p.view.altezza(b.id) ?? 1.6) / 1.6) : 1 };
    segni.lascia();
    segni.fermi = true;
    this.pr = new Proiezione(s);
    this.q = s.inq[0];
    this.k = 0;
    this.daQui = null;
    this.lato = 1;
    this.eroeHp = u.hp;
    u.moving = false;
    p.freezeInput();
    p.setModal(true);
    document.body.classList.add('cine');
    this.sipario(s);
    window.addEventListener('keydown', this.tasti, true);
    if (s.id === 'risveglio') this.posaArma(w);
    this.passo(0);
    return true;
  }
  salta() {
    if (!this.pr?.salta()) return;
    this.chiudi();
  }

  private sipario(s: Scena) {
    const buio = h('div', { class: 'sc-buio' }), su = h('div', { class: 'sc-palpebra su' }), giu = h('div', { class: 'sc-palpebra giu' });
    const testo = h('div', { class: 'sc-testo' }), velo = h('div', { class: 'sc-velo' });
    const salta = h('button', { class: 'btn tiny cine-skip', type: 'button' }, 'Salta ›');
    salta.addEventListener('click', (e) => (e.stopPropagation(), this.salta()));
    this.el = h('div', { class: 'sc', role: 'dialog', 'aria-label': 'Scena' }, buio, su, giu, velo, s.bande ? h('div', { class: 'cine-bar top' }) : null, s.bande ? h('div', { class: 'cine-bar bottom' }) : null, testo, salta);
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.strato = { buio, su, giu, testo, velo };
    this.palco!.ui.append(this.el);
  }

  private chiudi() {
    const p = this.palco!, w = p.world(), s = this.pr!.scena, o = this.opz;
    if (this.passoB && o.rivale) (o.rivale.x = this.passoB.x), (o.rivale.z = this.passoB.z), (o.rivale.moving = false);
    this.passoB = null;
    occhi.yaw = sguardoFinale(s, this.campo, this.yaw0);
    occhi.pitch = s.fine === 'dovera' ? this.pitch0 : 0;
    occhi.giu = occhi.storta = 0;
    occhi.fov = FOV_OCCHI;
    if (w) {
      w.hero.face = occhi.yaw;
      w.input.look = occhi.yaw;
      w.hero.hp = Math.max(w.hero.hp, this.eroeHp);
    }
    mani.posa(null, 0);
    this.togliArma();
    o.oggetto?.removeFromParent();
    if (this.corpo) this.via.push({ rig: this.corpo.rig, t: 0 }), (this.corpo = null);
    p.view.sfoca(0);
    setMusicDuck(1);
    this.pr = null;
    this.q = null;
    this.daQui = null;
    segni.fermi = false;
    segni.lascia();
    p.freezeInput();
    p.setModal(false);
    document.body.classList.remove('cine');
    window.removeEventListener('keydown', this.tasti, true);
    const el = this.el!;
    el.classList.add('out');
    this.el = this.strato = null;
    setTimeout(() => el.remove(), 420);
    this.opz = {};
    o.fine?.();
  }

  /** Una volta per fotogramma, prima del disegno. */
  passo(dt: number) {
    if (this.via.length) this.sprofonda(dt);
    const p = this.pr, w = this.palco?.world();
    if (!p) return;
    if (!w) return this.salta();
    const r = p.passo(dt);
    for (const c of r.colpi) this.colpo(c, w);
    if (r.finita) return this.chiudi();
    const o = p.ora!;
    this.k = o.k;
    if (r.nuova) this.cambia(r.nuova, w);
    if (this.q?.vivo) this.palco!.freezeInput(), (w.hero.hp = Math.max(w.hero.hp, this.eroeHp));
    this.recita(w, dt);
    this.veli(o.t);
  }
  private cambia(q: Inquadratura, w: World) {
    const prima = this.q, calma = this.palco!.view.calm;
    this.q = q;
    this.daQui = q.modo === 'continuo' && prima && prima !== q && !calma ? { pos: this.ultima.pos.clone(), q: this.ultima.q.clone(), fov: this.ultima.fov } : null;
    this.palco!.setModal(!q.vivo);
    const st = this.strato!;
    // con meno movimento gli stacchi diventano dissolvenze
    if (calma && prima !== q) st.velo.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' });
    st.testo.textContent = '';
    if (q.titolo) {
      const t = q.titolo, box = h('div', { class: 'sc-titolo' }, t.sopra ? h('small', null, t.sopra) : null, h('b', null, t.testo), h('i', { 'aria-hidden': 'true' }), t.sotto ? h('em', null, t.sotto) : null);
      if (t.colore) box.style.setProperty('--tc', t.colore);
      st.testo.append(box);
    } else if (q.scheda) {
      const s = q.scheda, box = h('div', { class: 'sc-scheda', style: { '--tc': s.colore } }, h('small', null, s.sopra), h('b', null, s.nome), s.misura ? h('strong', null, s.misura) : null, h('p', null, s.testo), s.sotto ? h('em', null, s.sotto) : null);
      st.testo.append(box);
    } else if (q.voce) st.testo.append(h('p', { class: 'sc-voce' }, q.voce));
    void w;
  }

  // ───────── suoni ed effetti ─────────
  private colpo(n: string, w: World) {
    const v = this.palco!.view, b = this.corpo ?? this.opz.rivale, u = w.hero, bx = b?.x ?? u.x, bz = b?.z ?? u.z, m = this.campo.mole ?? 1;
    const ev = (...e: GameEvent[]) => v.consume(e);
    switch (n) {
      case 'silenzio': return setMusicDuck(0.05);
      case 'cuore': return playGiant('passo', 0.35);
      case 'respiro': return play('sforzo');
      case 'corvo': case 'squittio': return play('fischio');
      case 'tamburo': return playGiant('passo', 0.8);
      case 'passo': return play('passo');
      case 'ferro': return play('equip');
      case 'campana': return play('campana');
      case 'pescato': return play('pescato');
      case 'festa': return play('vittoria');
      case 'arrivo': return setMusicDuck(1), play('arrivo');
      case 'boss': return play('boss');
      case 'incanto': return play('runa');
      case 'passo-pesante': playGiant('passo', 1); v.polvere(bx, bz, 0.7 * m, 10); return ev({ k: 'scuoti', amount: 0.22 });
      case 'polvere': return v.polvere(bx, bz, 1.1 * m, 34);
      case 'scossa': return v.polvere(bx, bz, 1.3 * m, 26), ev({ k: 'scuoti', amount: 0.75 });
      case 'ruggito': return setMusicDuck(1), play('ruggito');
      case 'impatto': play('finale'); v.schegge(bx, 0.9 * m, bz, 26); return ev({ k: 'scuoti', amount: 0.55 });
      case 'scricchiolio': return playGiant('richiamo', 0.5);
      case 'schianto': playGiant('caduta'); v.schegge(bx, 0.3, bz, 40); return ev({ k: 'detonazione', kind: 'onda', x: bx, z: bz, r: 2.2 * m, color: '#c8a878', team: 'mostri' } as GameEvent, { k: 'scuoti', amount: 0.8 });
      case 'braci': return v.braci(u.x, u.z, 26);
      case 'scatena': return setMusicDuck(1), ev({ k: 'scuoti', amount: 0.6 });
    }
  }

  // ───────── palpebre, buio, sfocatura ─────────
  private veli(t: number) {
    const st = this.strato, q = this.q!, id = this.pr!.scena.id;
    if (!st) return;
    let aperto = 1, blur = 0, buio = 0;
    if (id === 'risveglio' && q.id === 'buio') {
      // due battiti di palpebra prima di aprire davvero gli occhi
      aperto = t < 1.3 ? 0 : t < 2 ? 0.34 * Math.sin(((t - 1.3) / 0.7) * Math.PI) : t < 2.5 ? 0 : t < 3.4 ? 0.6 * tra(t, 2.5, 3.1) * (1 - 0.75 * tra(t, 3.1, 3.4)) : 0.15 + 0.85 * tra(t, 3.4, 4.6);
      blur = 9 * (1 - tra(t, 2.8, 5));
    } else if (id === 'risveglio' && q.id === 'mani') blur = 2.5 * (1 - tra(this.k, 0, 0.5));
    if (q.rivale === 'ombra') buio = 0.86 - 0.3 * tra(this.k, 0.55, 1);
    if (q.id === 'segno-brucia') buio = 0.35;
    const calma = this.palco!.view.calm;
    st.su.style.transform = `translateY(${(-aperto * 104).toFixed(1)}%)`;
    st.giu.style.transform = `translateY(${(aperto * 104).toFixed(1)}%)`;
    st.su.hidden = st.giu.hidden = aperto >= 1;
    st.buio.style.opacity = buio.toFixed(2);
    this.palco!.view.sfoca(calma ? 0 : blur);
  }

  // ───────── camera ─────────
  private muro = (w: World) => (x: number, z: number, y: number) => {
    const d = w.d, X = Math.floor(x), Z = Math.floor(z);
    if (X < 0 || Z < 0 || X >= d.w || Z >= d.h) return true;
    if (!isOverworld(d)) return !w.d.tiles[Z * d.w + X] && y < 3;
    const o = d.obj[Z * d.w + X];
    if (o === O.CASA || o === O.EDIFICIO) return y < 4.6;
    if (o === O.QUERCIA || o === O.ABETE || o === O.SECCO) return y < 5;
    if (o === O.ROVINA || o === O.RUPE || o === O.ROCCIA) return y < 2.2;
    return false;
  };
  /** Mette la camera da fuori (o la fa rientrare); false = la mettono gli occhi. */
  camera(c: THREE.PerspectiveCamera, w: World, scossa: number, t: number, calma: boolean, occhiCam: () => void): boolean {
    const q = this.q;
    if (!this.pr || !q) return false;
    if (q.vista === 'prima') {
      occhiCam();
      if (this.daQui) {
        // la camera rientra dalla nuca: arco morbido fino agli occhi, senza stacchi
        const k = curva(this.k), a = this.daQui;
        const fp = c.position.clone(), fq = c.quaternion.clone(), dietro = V(-Math.sin(occhi.yaw), 0.25, -Math.cos(occhi.yaw)).multiplyScalar(2.2).add(fp);
        const u = 1 - k;
        c.position.set(0, 0, 0).addScaledVector(a.pos, u * u).addScaledVector(dietro, 2 * u * k).addScaledVector(fp, k * k);
        c.quaternion.slerpQuaternions(a.q, fq, curva(c01(this.k * 1.25)));
        c.fov = a.fov + (occhi.fov - a.fov) * k;
        c.updateProjectionMatrix();
        c.updateMatrixWorld(true);
      }
      this.salva(c);
      return true;
    }
    const m = posto(q, this.k, this.campo, calma), muro = this.muro(w);
    let pos = libera(m, muro);
    const lungo = Math.hypot(m.pos[0] - m.mira[0], m.pos[2] - m.mira[2]), ora = Math.hypot(pos[0] - m.mira[0], pos[2] - m.mira[2]);
    // da soli la camera può passare dall'altro lato; in un faccia a faccia resta dal suo e si avvicina
    if (!this.campo.rivale && ora < lungo * 0.6 && q.cam) {
      const sp: Inquadratura = { ...q, cam: q.cam.map((z) => ({ ...z, p: [-z.p[0], z.p[1], z.p[2]] as P3 })) as typeof q.cam };
      const m2 = posto(sp, this.k, this.campo, calma), p2 = libera(m2, muro);
      if (this.k < 0.05 && Math.hypot(p2[0] - m.mira[0], p2[2] - m.mira[2]) > ora * 1.2) this.lato = -1;
      if (this.lato < 0) pos = p2;
    }
    const st = t * 34;
    c.near = 0.08;
    c.fov = m.fov;
    c.updateProjectionMatrix();
    c.position.set(pos[0] + Math.sin(st * 1.7) * scossa * 0.22, pos[1] + Math.sin(st * 2.3) * scossa * 0.22, pos[2]);
    c.lookAt(m.mira[0], m.mira[1], m.mira[2]);
    c.updateMatrixWorld(true);
    this.salva(c);
    return true;
  }
  private salva(c: THREE.PerspectiveCamera) {
    this.ultima.pos.copy(c.position);
    this.ultima.q.copy(c.quaternion);
    this.ultima.fov = c.fov;
  }
  /** Attorno a cosa tenere accesi i modelli del mondo. */
  get centro(): [number, number] | null {
    if (!this.pr) return null;
    const c = this.campo, m = this.q?.mira?.[0].di;
    const a = m === 'rivale' && c.rivale ? c.rivale : m === 'meta' && c.meta ? c.meta : c.eroe;
    // mai così lontano da spegnere l'eroe
    const dx = a[0] - c.eroe[0], dz = a[2] - c.eroe[2], l = Math.hypot(dx, dz), f = Math.min(1, 14 / (l || 1));
    return [c.eroe[0] + dx * f, c.eroe[2] + dz * f];
  }

  // ───────── recitazione ─────────
  private recita(w: World, dt: number) {
    const q = this.q!, u = w.hero, c = this.campo, calma = this.palco!.view.calm, k = this.k;
    const e = calma ? 1 : curva(k, q.curva);
    if (q.sguardo && q.vista === 'prima') {
      const g = q.sguardo, L = (a?: [number, number]) => (a ? a[0] + (a[1] - a[0]) * e : 0);
      const fine = sguardoFinale(this.pr!.scena, c, this.yaw0), i = this.pr!.ora?.i ?? 0;
      // all'inizio lo sguardo parte da dov'era davvero; dopo, dalle misure del copione
      const base = this.pr!.scena.fine === 'dovera' ? this.yaw0 : fine;
      let y = base + L(g.yaw);
      if (i === 0 && this.pr!.scena.id === 'ingresso') y = this.yaw0 + angolo(base - this.yaw0) * tra(calma ? 1 : k, 0.3, 0.86);
      occhi.yaw = angolo(y);
      occhi.pitch = this.pr!.scena.fine === 'dovera' && i === 0 ? this.pitch0 + (g.pitch[1] - this.pitch0) * e : L(g.pitch);
      occhi.giu = L(g.giu);
      occhi.storta = calma ? 0 : L(g.rollio);
    } else occhi.giu = occhi.storta = 0;
    if (q.vista === 'prima') {
      const f = q.fov ?? [FOV_OCCHI, FOV_OCCHI];
      occhi.fov = calma ? FOV_OCCHI : f[0] + (f[1] - f[0]) * e;
    }
    u.face = q.vista === 'prima' ? occhi.yaw : c.asse;
    u.moving = false;
    mani.posa(q.posa ?? null, k);
    // la suprema si carica dentro la scena e parte quando il mondo si riaccende
    if (this.pr!.scena.id === 'suprema' && u.cast && !q.vivo) u.cast.t = u.cast.max * Math.min(0.96, q.id === 'segno-brucia' ? 0.25 * k : 0.25 + 0.71 * k);
    const b = this.opz.rivale;
    if (b && !b.dead) {
      this.passoB ??= { x: b.x, z: b.z };
      const p = this.passoB, dx = Math.sin(c.asse), dz = Math.cos(c.asse);
      let ind = 0;
      if (q.rivale === 'ombra') ind = 3.4 + Math.sin(k * 9) * 0.35;
      else if (q.rivale === 'entra') ind = 3 * (1 - tra(k, 0, 0.5));
      while (ind > 0.2 && !w.los(p.x, p.z, p.x + dx * ind, p.z + dz * ind)) ind -= 0.4;
      b.x = p.x + dx * Math.max(0, ind);
      b.z = p.z + dz * Math.max(0, ind);
      b.moving = q.rivale === 'entra' && k < 0.5;
      b.face = c.asse + Math.PI;
      b.atkAnim = 9;
      b.castAnim = q.rivale === 'ruggisce' ? k * 0.5 : q.rivale === 'entra' && k > 0.55 ? (k - 0.55) * 0.8 : 9;
    }
    void dt;
  }

  /** Dopo la posa normale: la recitazione sopra il modello. */
  posa(u: Unit, rig: Rig, t: number) {
    const q = this.q;
    if (!this.pr || !q) return;
    if (u.id === this.opz.rivale?.id) return this.posaRivale(rig, t);
    const w = this.palco!.world();
    if (u !== w?.hero || q.vista === 'prima' && !this.daQui) return;
    const k = this.k, B = rig.body, A = rig.armL, D = rig.armR, L = rig.legL, R = rig.legR, T = rig.head, vs = rig.viso;
    const respiro = Math.sin(t * 2.1), g = (o: THREE.Object3D | undefined, x: number, z = 0, y = 0) => o?.rotation.set(x, y, z);
    rig.root.rotation.y = this.campo.asse;
    if (vs) vs.guarda = { a: 0, su: 0 };
    switch (q.posa) {
      case 'si-alza': {
        // carponi, un ginocchio, prende il martello, poi in piedi spingendo sul manico
        const gin = tra(k, 0.08, 0.36), prende = tra(k, 0.36, 0.56), su = tra(k, 0.6, 0.97), barcolla = Math.sin(t * 5) * 0.05 * (1 - su);
        B.position.y = -0.5 + 0.17 * gin + 0.33 * su;
        B.rotation.set(1.05 - 0.45 * gin + 0.25 * prende - 0.85 * su, 0.3 * prende * (1 - su), barcolla);
        g(L, -1.75 + 0.2 * gin + 1.55 * su);
        g(R, 0.55 * gin + 0.35 - (0.9 * gin) * su * 0.0 - (0.35 + 0.55 * gin) * su);
        g(A, -1.15 + 0.5 * gin + 0.6 * su, -0.12 * (1 - su));
        g(D, -1.15 - 0.15 * prende + 1.2 * su, -0.25 * prende * (1 - su));
        if (T) T.rotation.x = -0.35 + 0.3 * prende - 0.2 * su;
        if (vs) vs.umore = k < 0.6 ? 'dolore' : 'stanca';
        const preso = k > 0.55;
        for (const m of rig.mani ?? []) m.visible = preso;
        if (this.terra) this.terra.visible = !preso;
        break;
      }
      case 'guarda-lontano':
        B.rotation.set(0.02 + respiro * 0.012, 0, 0);
        g(A, 0.12 + respiro * 0.02, -0.1);
        g(D, 0.05 + respiro * 0.02, 0.1);
        if (T) T.rotation.set(-0.12, 0.28 * Math.sin(tra(k, 0.1, 0.8) * Math.PI), 0);
        if (vs) vs.umore = 'triste';
        break;
      case 'guardia':
        B.rotation.set(0.12 + respiro * 0.02, -0.25, 0);
        B.position.y = -0.05;
        g(L, -0.35);
        g(R, 0.35);
        g(A, -0.7 + respiro * 0.03, 0.35);
        g(D, -0.85 + respiro * 0.03, -0.25);
        if (vs) vs.umore = 'concentrata';
        break;
      case 'sguaina': {
        // indietreggia di un passo, la mano va all'arma, poi la porta davanti con uno scatto
        const ind = tra(k, 0, 0.25), tira = tra(k, 0.28, 0.5), posa2 = tra(k, 0.5, 0.75);
        rig.root.position.x -= Math.sin(this.campo.asse) * 0.28 * ind;
        rig.root.position.z -= Math.cos(this.campo.asse) * 0.28 * ind;
        B.rotation.set(0.02 + 0.14 * posa2, 0.35 * tira - 0.6 * posa2, 0);
        B.position.y = -0.06 * posa2;
        g(L, -0.3 * ind - 0.12 * posa2);
        g(R, 0.32 * ind);
        g(A, -0.2 * ind - 0.6 * posa2, 0.3 * posa2);
        g(D, 0.35 * ind - 2.3 * tira + 1.05 * posa2, -0.35 * tira);
        if (T) T.rotation.x -= 0.18;
        if (vs) vs.umore = k < 0.3 ? 'sorpresa' : 'severa';
        break;
      }
      case 'suprema': {
        // si raccoglie, alza il martello al cielo, tutto trema
        const giu = tra(k, 0, 0.28) * (1 - tra(k, 0.32, 0.55)), su = tra(k, 0.34, 0.6), tr = Math.sin(t * 46) * 0.022 * su;
        B.position.y = -0.18 * giu + 0.12 * su;
        B.rotation.set(0.42 * giu - 0.22 * su + tr, 0, tr);
        g(L, -0.5 * giu - 0.14 * su, 0, 0);
        g(R, 0.45 * giu + 0.14 * su, 0, 0);
        g(A, -0.5 * giu - 2.2 * su + tr, -0.55 * su);
        g(D, 0.4 * giu - 2.95 * su + tr, 0.15 * su);
        if (T) T.rotation.x = 0.2 * giu - 0.5 * su;
        if (vs) (vs.umore = 'sforzo'), (vs.parla = su);
        break;
      }
      case 'mostra-pesce': {
        // lo alza con due mani davanti al petto, lo guarda, poi lo mostra fiero
        const su = tra(k, 0.02, 0.14), o = this.opz.oggetto, sob = Math.sin(t * 9) * 0.03 * (1 - tra(k, 0.2, 0.5));
        B.rotation.set(-0.06 * su + respiro * 0.01, 0, respiro * 0.01);
        g(A, -0.5 - 0.72 * su + sob, 0.3 * su);
        g(D, -0.5 - 0.72 * su - sob, -0.3 * su);
        if (T) T.rotation.set(0.28 * (1 - tra(k, 0.3, 0.42)) - 0.06, 0, 0.07 * Math.sin(t * 1.4));
        if (vs) vs.umore = 'sorriso';
        for (const m of rig.mani ?? []) m.visible = false;
        if (o) {
          if (o.parent !== rig.root) rig.root.add(o);
          o.position.set(0, 0.82 + 0.2 * su + respiro * 0.008, 0.5);
          o.rotation.set(Math.sin(t * 13) * 0.12 * (1 - tra(k, 0.3, 0.7)), 0, sob * 2 + 0.05);
        }
        break;
      }
      case 'siede': {
        const giu = tra(k, 0, 0.16) * (1 - tra(k, 0.9, 1));
        B.position.y = -0.34 * giu;
        B.rotation.set(-0.08 * giu + respiro * 0.012, 0, 0);
        g(L, -1.5 * giu, 0.05);
        g(R, -1.5 * giu, -0.05);
        g(A, -0.55 * giu, -0.08);
        g(D, -0.55 * giu, 0.08);
        if (T) T.rotation.set(-0.1, 0.3 * Math.sin(t * 0.5), 0);
        if (vs) vs.umore = 'triste';
        for (const m of rig.mani ?? []) m.visible = false;
        break;
      }
      case 'riprende-fiato': {
        const f = Math.sin(t * 5.2), giu = tra(k, 0.25, 0.75);
        B.rotation.set(0.34 - 0.18 * giu + f * 0.035, 0.12, 0);
        B.position.y = -0.05 + f * 0.012;
        g(L, -0.22);
        g(R, 0.25);
        g(A, -0.35 + f * 0.05, -0.14);
        g(D, -0.95 + 1.0 * giu, 0.05);
        if (T) T.rotation.x = 0.12 - 0.25 * giu;
        if (vs) (vs.umore = 'stanca'), (vs.parla = 0.3 + 0.3 * f);
        break;
      }
    }
  }
  private posaRivale(rig: Rig, t: number) {
    const q = this.q!, k = this.k;
    if (q.rivale === 'ruggisce' || (q.rivale === 'entra' && k > 0.55)) {
      const f = q.rivale === 'ruggisce' ? Math.sin(c01(k * 1.15) * Math.PI) : tra(k, 0.55, 0.72);
      rig.body.rotation.x -= 0.28 * f;
      rig.body.scale.multiplyScalar(1 + 0.07 * f + Math.sin(t * 40) * 0.008 * f);
      if (rig.jaw) rig.jaw.rotation.x += 0.5 * f;
      if (rig.head) (rig.head.rotation.x -= 0.2 * f), (rig.head.rotation.z += Math.sin(t * 31) * 0.05 * f);
    }
  }

  // ───────── il rivale che cade ─────────
  /** La vista ci offre il modello di chi è morto: se recita ancora lo teniamo noi. */
  prendi(id: number, rig: Rig): boolean {
    const b = this.opz.rivale;
    if (!this.pr || !b || b.id !== id || !this.pr.scena.id.startsWith('morte')) return false;
    this.corpo = { id, rig, x: b.x, z: b.z, scala: rig.root.scale.x, face: rig.root.rotation.y };
    return true;
  }
  /** Il corpo che crolla, a ogni fotogramma. */
  cade(t: number) {
    const c = this.corpo, q = this.q;
    if (!c || !q) return;
    const r = c.rig, k = q.rivale === 'crolla' ? this.k : q.rivale === 'colpito' ? 0 : 1;
    const barcolla = q.rivale === 'colpito' ? curva(this.k, 'esce') : 1 - tra(k, 0.2, 0.45), ginocchia = tra(k, 0.16, 0.36), giu = curva((k - 0.34) / 0.2, 'entra'), balzo = k > 0.54 && k < 0.7 ? Math.sin(((k - 0.54) / 0.16) * Math.PI) * 0.06 : 0;
    r.root.position.set(c.x, -0.12 * ginocchia * c.scala + balzo * c.scala, c.z);
    r.root.rotation.set(0, c.face + 0.25 * giu, 1.38 * giu - balzo);
    r.body.rotation.x = -0.28 * barcolla * (q.rivale === 'colpito' ? 1 : 0.6) + 0.3 * ginocchia * (1 - giu);
    r.body.rotation.z = Math.sin(t * 6) * 0.09 * barcolla * (q.rivale === 'colpito' ? 0.3 : 1);
    for (const [o, a] of [[r.legL, -0.5], [r.legR, 0.6], [r.armL, -0.9], [r.armR, 0.8]] as const) if (o) o.rotation.x += (a * giu - o.rotation.x) * 0.2;
    if (r.head) r.head.rotation.x = -0.35 * barcolla + 0.35 * giu;
    if (r.viso) (r.viso.umore = 'dolore'), r.viso.passo(1 / 60);
  }
  private sprofonda(dt: number) {
    for (const c of this.via) {
      c.t += dt;
      c.rig.root.position.y -= dt * 0.55;
      if (Math.random() < 0.35) this.palco!.view.polvere(c.rig.root.position.x, c.rig.root.position.z, 1, 2);
    }
    this.via = this.via.filter((c) => c.t < 2.4 || (this.palco!.view.butta(c.rig), false));
  }

  // ───────── il martello a terra ─────────
  private posaArma(w: World) {
    const a = w.team[w.active], look = a.arma ?? { look: a.def.weapon };
    const g = new THREE.Group(), o = buildWeapon(look).obj;
    o.rotation.set(Math.PI / 2, 0, 0.5);
    g.add(o);
    const [x, , z] = this.campo.eroe, s = Math.sin(this.campo.asse), c = Math.cos(this.campo.asse);
    g.position.set(x - c * 0.45 + s * 0.75, 0.14, z + s * 0.45 + c * 0.75);
    g.rotation.y = this.campo.asse;
    g.scale.setScalar(1.15);
    this.palco!.view.scene.add((this.terra = g));
  }
  private togliArma() {
    this.terra?.removeFromParent();
    this.terra = null;
    const v = this.palco!.view, w = this.palco!.world();
    if (w) v.mostraArma(w.hero.id);
  }
}
export const scena = new Regista();
