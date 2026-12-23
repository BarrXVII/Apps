// Il secondo atto che si gioca: il Gigante, la Notte rivissuta, il disastro, le case da rifare,
// le notti di nebbia coi fuochi, e la gente che si ricorda. Le regole stanno in fama/tollo/notti.regole.
import * as THREE from 'three';
import type { Unit, World } from '../game/combat';
import { tempoAlle } from '../game/calendar';
import { WALL, walkable } from '../game/dungeon';
import { regionOf, type OverworldData } from '../game/overworld';
import { avanza, conPasso, type Passo, type QuestDef } from '../game/quests';
import type { Profile } from '../game/save';
import { spotPos } from '../game/storymap';
import { BORGHI } from '../game/valle';
import { play, playGiant, playWorld } from '../audio';
import { creaFiamma } from '../render/fiamma';
import type { GameView } from '../render/view';
import { h } from '../ui/dom';
import { ARTE } from './albero';
import { arti } from './arti';
import { SCELTE, type Fine } from './atto2';
import { ALBA, FINE_RICORDO, PATTO, SONNO, risposta } from './copione';
import { fama, muta, saluto } from './fama';
import { PERSONA, PERSONE } from './gente';
import { pesca as gingillo } from './gingilli';
import * as M from './modelli';
import { consumo, DURATA, notteDiNebbia } from './notti.regole';
import { occhi } from './occhi';
import { scena } from './scena';
import { segni } from './segni';
import { aggiungi, caseTollo, crolla, davanti, rifatte, RITORNI, SERVE } from './tollo';
import type { Cosa } from './trasporto';
import type { Vita } from './vita';

export interface SecondoHost {
  profile: Profile;
  map: OverworldData;
  view: GameView;
  ui: HTMLElement;
  vita(): Vita;
  world(): World | null;
  luogo(id: string): { x: number; z: number } | null;
  news(l: QuestDef[]): void;
  flash(t: string, c?: string): void;
  toast(t: string, s?: number, c?: string): void;
  salva(): void;
  /** Ares torna a camminare accanto */
  ares(): void;
  /** cambia l'ora del mondo */
  tempo(v: number): void;
  giorno(): number;
  notte(): boolean;
  /** il mondo si ricostruisce sotto la schermata di caricamento (le case sono cambiate) */
  rifai(voce: string, dopo: () => void): void;
  /** finestra con due risposte */
  chiedi(titolo: string, testo: string, scelte: { id: string; label: string; nota: string }[], fatto: (id: string) => void): void;
  /** le magie imparate tornano quelle del profilo */
  arti(): void;
  /** in due il tempo e il mondo sono di tutti: niente ricordi né Gigante per chi è ospite */
  ospite(): boolean;
}
type P2 = { x: number; z: number };
interface Fuoco extends P2 { borgo: string; fiamma: THREE.Object3D; vivo: number }
export interface Gesto { label: string; name: string; kind: string; d: number; fai(w: World): void }

const LARGHI = { 'statua-liscia': [0.9, 0.7], 'letto-enorme': [1.2, 2.8], 'nomi-malanome': [1.2, 0.1], lavagna: [0.8, 0.1] };
const ALTO = 5, PASSO = 2.3;
const VEGLIE = ['tollo', 'mulini', 'cadelponte', 'villaggio'];
const PIANTI = ['«Mettimi giù! METTIMI GIÙ!»', '«È lui! È il Gigante!»', '«Ti prego, non mangiarmi.»', '«…Barrù?»'];
const SUSSURRI = ['«Piano, piano. Così li svegli.»', '«Guarda com’è piccolo, tutto questo.»', '«Hanno paura di te quanto di me.»', '«Ti do ragione, sai? Sempre.»', '«Ecco. Adesso sei solo. Come me.»'];

export class Secondo {
  private mondo: World | null = null;
  private t = 0;
  // ── Gigante ──
  /** 0 = Barrù, 1 = tutto il Gigante */
  private k = 0;
  private resta = 0;
  private riposo = 0;
  private forzato = false;
  private vita0 = 0;
  private strada = 0;
  private lx = 0;
  private lz = 0;
  private colpoCd = 0;
  private fuga = new Map<string, { x: number; z: number; face: number; t: number; corre: boolean }>();
  private tasto = h('button', { class: 'gig', type: 'button', hidden: true, 'aria-label': 'Diventa il Gigante', html: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle class="gig-fondo" cx="24" cy="24" r="21"/><circle class="gig-anello" cx="24" cy="24" r="21" pathLength="100"/><path d="M24 9c3.2 0 5.200 2.300 5.200 5.100S27.200 19 24 19s-5.200-2.100-5.200-4.900S20.800 9 24 9zM13 23c3-2.600 7-3.400 11-3.400S32 20.400 35 23l2.500 9-3.600 1.200-2.400-5.400-.6 11.200h-5.200L24 33l-1.700 6h-5.200l-.6-11.200-2.400 5.400L10.500 32z"/></svg>' });
  private anello: SVGCircleElement;
  private sella = h('button', { class: 'ares-sella', type: 'button', hidden: true }, 'Sali su Ares');
  private inSella = false;
  // ── ricordi ──
  private ric: { quale: 'notte' | 'disastro'; q: QuestDef; fase: number; t: number; x: number; z: number; tempo: number; mostri: Unit[]; onda: number; gente: { id: string; x: number; z: number }[]; case: (P2 & { h: ReturnType<typeof caseTollo>[number] })[]; detto: number; attesa: number } | null = null;
  // ── notti ──
  private fuochi: Fuoco[] = [];
  private veglia: { borgo: string; t: number; cd: number; persi: number } | null = null;
  private pannello = h('div', { class: 'veglia', hidden: true });
  private rari = 0;
  // ── gente ──
  private salutoCd = 6;
  private nSaluti = 0;
  private cataste: (P2 & { che: 'legna' | 'pietre' })[] = [];
  private ordineCd = 0;
  private voceT = 0;

  constructor(private host: SecondoHost) {
    host.view.scenaAttiva = () => scena.attiva;
    this.anello = this.tasto.querySelector('.gig-anello')!;
    this.tasto.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.tocca();
    });
    this.sella.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const w = this.mondo;
      if (!w || w.hero.dead || scena.attiva || this.gigante) return;
      if (this.host.vita().pieneMani) return this.host.toast('Posa quello che porti');
      w.input.sella = 'ares';
      play('tap');
    });
    host.ui.append(this.tasto, this.sella, this.pannello);
  }

  // ───────────── stato visto da fuori ─────────────
  get gigante() {
    return this.resta > 0 || this.forzato;
  }
  get ricordo() {
    return this.ric?.quale ?? null;
  }
  /** La riga della missione, quando la scrive chi racconta. */
  get riga(): { title: string; label: string } | null {
    const r = this.ric;
    if (r?.quale === 'notte') return { title: 'La Notte della Nebbia', label: r.fase === 1 ? `Difendi Tollo · ondata ${Math.min(3, r.onda)} di 3` : `Portali via dalla nebbia · ${4 - r.gente.length} di 4` };
    if (r?.quale === 'disastro') return { title: 'Fermati', label: 'Fermati. Fermati. Fermati.' };
    return null;
  }
  get arrivo(): P2 | null | undefined {
    const r = this.ric, u = this.mondo?.hero;
    if (!r || !u) return undefined;
    if (r.quale === 'notte' && r.fase === 3) return this.vicino(r.gente, u);
    return null;
  }
  /** Il cielo comanda: nebbia nelle notti giuste e nei ricordi. */
  get nebbia(): boolean {
    return !!this.ric || (this.host.notte() && notteDiNebbia(this.host.profile, this.host.giorno()) && !this.fatta());
  }
  private fatta() {
    return this.host.profile.veglia === this.host.giorno();
  }
  private vicino<T extends P2>(l: T[], u: P2): T | null {
    return l.length ? l.reduce((a, b) => (Math.hypot(b.x - u.x, b.z - u.z) < Math.hypot(a.x - u.x, a.z - u.z) ? b : a)) : null;
  }
  private attivo(k: 'vivi' | 'scelta') {
    return conPasso(this.host.profile, (s) => s.k === k)[0] ?? null;
  }

  /** Dove porta un passo che conosce solo questo modulo. */
  meta(s: Passo): P2 | null | undefined {
    const L = this.host.luogo;
    if (s.k === 'vivi') return L(s.ricordo === 'notte' ? 'isotta' : 'berta');
    if (s.k === 'scelta') return L('menhir');
    if (s.k !== 'evento') return undefined;
    if (s.tipo === 'casa') return this.metaCasa();
    if (s.tipo === 'notte') return L('tollo');
    if (s.tipo === 'gigante' || s.tipo === 'combo' || s.tipo === 'ares') return null;
    return undefined;
  }
  private metaCasa(): P2 | null {
    const p = this.host.profile, u = this.mondo?.hero, m = this.host.vita().carichi.mano;
    if (!u) return null;
    if (m?.tipo === 'legna' || m?.tipo === 'pietre') {
      const k = m.tipo === 'legna' ? 'l' : 'p';
      return this.vicino(caseTollo(this.host.map).filter((_, i) => p.tollo?.[i] && !p.tollo[i].ok && p.tollo[i][k] < SERVE).map(davanti), u);
    }
    const manca = p.tollo?.some((c) => !c.ok && c.l < SERVE);
    return this.cataste.find((c) => c.che === (manca ? 'legna' : 'pietre')) ?? null;
  }

  /** Posti di chi scappa, di chi è nel ricordo e di chi è tornato a casa. */
  posto(id: string): { x: number; z: number; face: number; moving: boolean } | null {
    const u = this.mondo?.hero, g = this.ric?.gente.find((v) => v.id === id);
    if (g && u) return { x: g.x, z: g.z, face: Math.atan2(u.x - g.x, u.z - g.z), moving: false };
    const f = this.fuga.get(id);
    if (f) return { x: f.x, z: f.z, face: f.face, moving: f.corre };
    const i = (RITORNI as readonly string[]).indexOf(id), p = this.host.profile;
    if (i < 0 || !p.tollo?.[i]?.ok) return null;
    // Amelia torna solo accompagnata
    const amelia = p.quests.perdono;
    if (id === 'amelia' && amelia?.s !== 'fatta' && amelia?.s !== 'pronta') return null;
    const c = caseTollo(this.host.map)[i];
    if (!c) return null;
    const d = davanti(c);
    return { x: d.x + 0.9, z: d.z, face: c.door ? Math.PI : 0, moving: false };
  }

  // ───────────── montaggio ─────────────
  private monta(w: World) {
    this.mondo = w;
    this.fuga.clear();
    this.veglia = null;
    this.ric = null;
    this.forzato = false;
    this.resta = this.k = 0;
    this.cataste = [];
    const v = this.host.view, d = this.host.map;
    const metti = (g: THREE.Object3D, x: number, z: number, ry = 0) => {
      g.position.set(x, 0, z);
      g.rotation.y = ry;
      g.traverse((o) => ((o.castShadow = true), (o.receiveShadow = true)));
      v.sparsi.add(g);
    };
    // le cose di chi c'era prima, e la lavagna della scuola
    for (const [id, m, dz, ry] of [['statua-liscia', M.statua, -1.6, 0], ['letto-enorme', M.lettone, 0, 0], ['nomi-malanome', () => M.scritta('muro'), -0.8, 0], ['lavagna', () => M.scritta('lavagna'), -0.8, 0]] as const) {
      const s = spotPos(d, id);
      if (!s) continue;
      const x = id === 'letto-enorme' ? s.x - 2.6 : s.x, z = s.z + dz, [lx, lz] = LARGHI[id];
      metti(m(), x, z, ry);
      // non ci si passa attraverso
      for (let a = Math.floor(x - lx); a <= Math.floor(x + lx); a++) for (let c = Math.floor(z - lz); c <= Math.floor(z + lz); c++) d.tiles[c * d.w + a] = WALL;
    }
    this.fuochi = VEGLIE.flatMap((id) => {
      const l = d.landmarks.find((m) => m.id === id) ?? { x: d.start.x, y: d.start.y }, b = BORGHI.find((q) => q.id === id), r = b ? b.r * 0.62 : 11;
      return [0, 1, 2].map((i) => {
        const a = i * 2.094 + 0.35, s = w.spotNear(l.x + 0.5 + Math.sin(a) * r, l.y + 0.5 + Math.cos(a) * r, 0.7);
        metti(M.braciere(), s.x, s.z, a);
        const f = creaFiamma('#ff9a3a', 0.9);
        f.position.set(s.x, 1.25, s.z);
        f.visible = false;
        v.sparsi.add(f);
        return { borgo: id, x: s.x, z: s.z, fiamma: f, vivo: 0 };
      });
    });
    if (this.host.profile.tollo && rifatte(this.host.profile) < RITORNI.length) {
      const b = BORGHI.find((q) => q.id === 'tollo')!;
      (['legna', 'pietre'] as const).forEach((che, i) => {
        // lontane da chi parla, sennò il tasto prende la persona
        const libero = (x: number, z: number) => !d.npcs.some((n) => Math.hypot(n.x + 0.5 - x, n.y + 0.5 - z) < 4) && !caseTollo(d).some((h) => Math.hypot(davanti(h).x - x, davanti(h).z - z) < 5.5);
        let s = w.spotNear(b.x + (i ? 4 : -4), b.y + 6.5, 1);
        for (let n = 0; n < 40 && !libero(s.x, s.z); n++) {
          const a = n * 2.4 + i * 3.14, q = 4.5 + n * 0.22;
          s = w.spotNear(b.x + Math.sin(a) * q, b.y + Math.cos(a) * q, 1);
        }
        this.cataste.push({ che, x: s.x, z: s.z });
        metti(M.catasta(che), s.x, s.z, 0.2 - i * 0.5);
      });
    }
  }

  // ───────────── il Gigante ─────────────
  private puo() {
    const p = this.host.profile;
    return p.quests.gigante?.s === 'fatta' || p.quests.gigante?.s === 'pronta' || (p.quests.gigante?.s === 'attiva' && (p.quests.gigante.passo ?? 0) >= 2);
  }
  private durata() {
    const s = this.host.profile.scelta;
    return s === 'tieni' ? 22 : s === 'libera' ? 9 : 14;
  }
  private tocca() {
    const w = this.mondo, p = this.host.profile;
    if (!w || w.hero.dead || scena.attiva || this.forzato) return;
    if (this.resta > 0) return void (this.resta = 0.01);
    if (this.riposo > 0) return this.host.toast(`Il Gigante riposa: ancora ${Math.ceil(this.riposo)} s`, 2);
    if (w.hero.mount) return this.host.toast('Scendi di sella, prima');
    if (this.host.vita().pieneMani) return this.host.toast('Posa quello che porti');
    this.cresci(w);
    this.resta = this.durata();
    if (p.scelta !== 'tieni') {
      const g = (p.gigante ??= { nebbia: 0 });
      g.nebbia = Math.min(100, g.nebbia + 22);
      if (g.nebbia >= 100) this.host.toast('La Nebbia ti ha sentito. Stanotte scende.', 5, '#a8b8d8');
    }
    const reg = regionOf(this.host.map, w.hero.x, w.hero.z), b = BORGHI.find((v) => v.id === reg);
    if (b && Math.hypot(b.x - w.hero.x, b.y - w.hero.z) < b.r + 4 && p.scelta !== 'tieni' && muta(p, reg, -6)) this.host.toast('La gente scappa. Se ne ricorderà.', 4, '#ff9a8a');
    p.stat.gigante = (p.stat.gigante ?? 0) + 1;
    this.host.vita().evento('gigante');
    this.host.salva();
  }
  private cresci(w: World) {
    const u = w.hero;
    segni.lascia();
    this.vita0 = u.hp;
    this.strada = 0;
    this.lx = u.x;
    this.lz = u.z;
    this.colpoCd = 0.5;
    playGiant('entrata');
    this.host.view.polvere(u.x, u.z, 2.2, 40);
    this.host.view.consume([{ k: 'scuoti', amount: 0.7 }]);
    this.host.flash('GIGANTE', 'ult');
  }
  /** Il pugno in terra: chi è davanti vola via. */
  private pugno(w: World) {
    const u = w.hero, a = occhi.yaw, x = u.x + Math.sin(a) * 4.2, z = u.z + Math.cos(a) * 4.2;
    this.colpoCd = 0.85;
    u.atkAnim = 0;
    u.combo = (u.combo % 3) + 1;
    playGiant('pestone');
    this.host.view.polvere(x, z, 2.6, 46);
    this.host.view.schegge(x, 0.4, z, 30);
    this.host.view.consume([{ k: 'detonazione', kind: 'onda', x, z, r: 5, color: '#c8b890', team: 'eroi' } as never, { k: 'scuoti', amount: 0.75 }]);
    this.travolgi(w, x, z, 5, 3.2);
    navigator.vibrate?.(40);
  }
  private travolgi(w: World, x: number, z: number, r: number, forza: number) {
    const u = w.hero, api = w.petApi;
    for (const m of [...w.units]) {
      if (m.team === u.team || m.dead || Math.hypot(m.x - x, m.z - z) > r + m.r) continue;
      w.damage(u, m, w.team[w.active].stats.atk * forza, { canCrit: false });
      if (!m.dead && !m.boss) api.push({ ...u, x, z } as Unit, m, 5), api.stun(m, 0.9);
    }
  }
  private passoGigante(w: World, dt: number) {
    const u = w.hero, vuole = this.gigante && !u.dead ? 1 : 0;
    this.k += (vuole - this.k) * (1 - Math.exp(-dt * (vuole ? 2.6 : 4)));
    if (!vuole && this.k < 0.02) this.k = 0;
    u.scale = 1 + (ALTO - 1) * this.k;
    if (this.k) u.grande = u.scale;
    else delete u.grande;
    if (!vuole) {
      this.riposo = Math.max(0, this.riposo - dt);
      return;
    }
    u.hp = Math.max(u.hp, this.vita0);
    this.colpoCd -= dt;
    // falcate: il terreno scorre più in fretta
    const dx = u.x - this.lx, dz = u.z - this.lz, l = Math.hypot(dx, dz);
    if (l > 0.001 && l < 1.5) w.petApi.move(u, dx * 0.75, dz * 0.75);
    this.strada += Math.min(1.5, Math.hypot(u.x - this.lx, u.z - this.lz));
    this.lx = u.x;
    this.lz = u.z;
    if (this.strada > PASSO) {
      this.strada = 0;
      playGiant('passo', 1);
      this.host.view.polvere(u.x, u.z, 1.6, 16);
      this.host.view.consume([{ k: 'scuoti', amount: 0.3 }]);
      if (!this.ric) this.travolgi(w, u.x, u.z, 3, 1);
    }
    const i = w.input;
    if (i.attack || i.attackTap) {
      i.attack = i.attackTap = false;
      if (this.colpoCd <= 0 && this.ric?.quale !== 'disastro') this.pugno(w);
    }
    i.skill = i.skill2 = i.ult = i.dodge = i.block = i.use = false;
    if (this.forzato) return;
    this.resta -= dt;
    if (this.resta <= 0) {
      this.resta = 0;
      this.riposo = 55;
      this.host.view.polvere(u.x, u.z, 2, 34);
      playGiant('richiamo', 0.6);
      // tornando piccolo non si resta dentro un muro
      const s = w.spotNear(u.x, u.z, 0.45);
      u.x = s.x;
      u.z = s.z;
    }
  }
  private scappano(w: World, dt: number) {
    const u = w.hero, grande = this.gigante && this.ric?.quale !== 'notte', d = this.host.map;
    if (grande)
      for (const n of d.npcs) {
        if (this.fuga.has(n.id) || !PERSONA[n.id] || n.id === 'ines' || n.id === 'lucia' || Math.hypot(n.x - u.x, n.y - u.z) > 15) continue;
        this.fuga.set(n.id, { x: n.x + 0.5, z: n.y + 0.5, face: 0, t: 6, corre: true });
      }
    for (const [id, f] of this.fuga) {
      const l = Math.hypot(f.x - u.x, f.z - u.z);
      f.corre = false;
      if (grande && l < 24) {
        f.t = 6;
        const a = Math.atan2(f.x - u.x, f.z - u.z);
        for (const g of [0, 0.7, -0.7, 1.4, -1.4]) {
          const x = f.x + Math.sin(a + g) * dt * 4.6, z = f.z + Math.cos(a + g) * dt * 4.6;
          if (!walkable(d, Math.floor(x + Math.sin(a + g) * 0.4), Math.floor(z + Math.cos(a + g) * 0.4))) continue;
          f.x = x;
          f.z = z;
          f.face = a + g;
          f.corre = true;
          break;
        }
      } else if (!grande && (f.t -= dt) <= 0) this.fuga.delete(id);
      else f.face = Math.atan2(u.x - f.x, u.z - f.z);
    }
  }

  // ───────────── i ricordi ─────────────
  private sposta(w: World, x: number, z: number, yaw?: number) {
    const s = w.spotNear(x, z, 0.5), u = w.hero;
    u.x = this.lx = s.x;
    u.z = this.lz = s.z;
    if (yaw !== undefined) occhi.yaw = yaw;
    this.host.view.snapCamera(s.x, s.z);
  }
  private comincia(w: World, quale: 'notte' | 'disastro', q: QuestDef) {
    const u = w.hero, p = this.host.profile, b = BORGHI.find((v) => v.id === 'tollo')!;
    this.resta = 0;
    this.k = 0;
    (u.scale = 1), delete u.grande;
    this.host.salva();
    this.ric = { quale, q, fase: 0, t: 0, x: u.x, z: u.z, tempo: p.tempo, mostri: [], onda: 0, gente: [], case: [], detto: 0, attesa: 0 };
    const r = this.ric;
    if (quale === 'notte') {
      this.host.tempo(tempoAlle(p.tempo, 23));
      this.sposta(w, b.x + 0.5, b.y + 3, Math.PI);
      arti.sapute = Object.values(ARTE);
      r.fase = 1;
      this.host.flash('Tre giorni prima', 'ult');
      this.host.toast('Sei il più forte della valle. Tutte le magie sono tue.', 5, '#ffe2a0');
      play('campana');
      return;
    }
    scena.parti(SONNO, { meta: { x: b.x + 0.5, z: b.y + 0.5 }, fine: () => {
      if (this.ric !== r) return;
      this.host.tempo(tempoAlle(p.tempo, 2));
      const inizio = { x: b.x + 0.5, z: b.y + b.r + 5 };
      r.case = caseTollo(this.host.map).map((h) => ({ x: h.x + h.w / 2, z: h.y + h.h / 2, h }));
      // una dopo l'altra, senza tornare indietro
      for (let i = 0, da: P2 = inizio; i < r.case.length; da = r.case[i++]) {
        const k = r.case.indexOf(this.vicino(r.case.slice(i), da)!);
        [r.case[i], r.case[k]] = [r.case[k], r.case[i]];
      }
      this.sposta(w, inizio.x, inizio.z, Math.PI);
      this.k = 0.9;
      this.forzato = true;
      this.cresci(w);
      r.fase = 1;
      r.t = 0;
    } });
  }
  private vivi(w: World, dt: number) {
    const r = this.ric;
    if (!r) return;
    r.t += dt;
    if (r.quale === 'notte') this.notte(w, r, dt);
    else if (r.fase === 1) this.disastro(w, r, dt);
  }
  private notte(w: World, r: NonNullable<Secondo['ric']>, _dt: number) {
    const u = w.hero, s = w.team[w.active];
    u.hp = Math.max(u.hp, u.maxHp * 0.6);
    if (r.fase === 1) {
      s.skillCd = Math.min(s.skillCd, 0.6);
      s.skillCd2 = Math.min(s.skillCd2, 0.6);
      s.ult = 100;
      arti.sveglia();
      if (r.mostri.some((m) => !m.dead) || r.t < 1.6) return;
      if (r.onda >= 3) {
        r.fase = 2;
        const m = this.host.luogo('menhir')!;
        this.sposta(w, m.x + 1, m.z + 6, Math.PI);
        scena.parti(PATTO, { meta: m, fine: () => {
          if (this.ric !== r) return;
          this.k = 0.5;
          this.forzato = true;
          this.cresci(w);
          r.fase = 3;
          r.gente = ['lucia', 'pina', 'dario', 'ezio'].map((id, i) => {
            const a = Math.PI + (i - 1.5) * 0.8, q = w.spotNear(u.x + Math.sin(a) * (17 + i * 3), u.z + Math.cos(a) * (17 + i * 3), 0.6);
            return { id, ...q };
          });
          this.host.toast('Sono persi nella nebbia. Raggiungili, piano.', 5, '#cfd8e3');
        } });
        return;
      }
      const lista = [['ghoul', 'ghoul', 'fantasma', 'scheletro', 'lupo', 'ghoul'], ['orco', 'orco', 'ghoul', 'fantasma', 'fantasma', 'scheletro', 'scheletro'], ['orco', 'orco', 'orco', 'fantasma', 'fantasma', 'ghoul', 'ghoul', 'ghoul', 'scheletro']][r.onda++], a0 = Math.random() * 6.28;
      r.t = 0;
      r.mostri = lista.map((id, i) => {
        const a = a0 + (i / lista.length) * 6.28, q = w.spotNear(u.x + Math.sin(a) * 9, u.z + Math.cos(a) * 9), m = w.spawnAt(id, q.x, q.z, 6);
        m.awake = true;
        m.maxHp = m.hp = Math.round(m.hp * 0.7);
        this.host.view.polvere(q.x, q.z, 1, 12);
        return m;
      });
      play('evento');
      return;
    }
    if (r.fase !== 3) return;
    const g = r.gente.find((v) => Math.hypot(v.x - u.x, v.z - u.z) < 4.2);
    if (g) {
      r.gente = r.gente.filter((v) => v !== g);
      playWorld('segreto');
      this.host.view.polvere(g.x, g.z, 1.2, 16);
      this.host.toast(`${PERSONA[g.id].name}: ${PIANTI[r.detto++ % 4]}`, 4, '#ffb0a0');
      r.t = 0;
    }
    if (!r.gente.length && r.t > 3) {
      r.fase = 4;
      this.forzato = false;
      this.k = 0;
      (u.scale = 1), delete u.grande;
      this.host.tempo(r.tempo);
      this.sposta(w, r.x, r.z);
      scena.parti(FINE_RICORDO, { fine: () => {
        this.ric = null;
        this.host.arti();
        avanza(this.host.profile, r.q);
        this.host.news([r.q]);
        this.host.salva();
      } });
    }
  }
  /** Le gambe vanno da sole: chi gioca può solo rallentarle un poco. */
  private disastro(w: World, r: NonNullable<Secondo['ric']>, dt: number) {
    const u = w.hero, i = w.input, c = r.case[0];
    if (!c) {
      if (r.t < 2.4) return void (i.mx = i.mz = 0);
      r.fase = 2;
      const p = this.host.profile, b = BORGHI.find((v) => v.id === 'tollo')!;
      crolla(p);
      for (const q of BORGHI) if (q.id !== 'malanome') muta(p, q.id, q.id === 'tollo' ? -60 - Math.max(0, fama(p, 'tollo')) : -25);
      muta(p, 'villaggio', -25);
      avanza(p, r.q);
      this.forzato = false;
      this.k = 0;
      (u.scale = 1), delete u.grande;
      const s = w.spotNear(b.x + 0.5, b.y + 5, 0.5);
      u.x = s.x;
      u.z = s.z;
      this.host.tempo(tempoAlle(p.tempo, 6.4));
      this.ric = null;
      this.host.rifai('La notte passa', () => {
        const w2 = this.host.world();
        if (w2) scena.parti(ALBA, { meta: { x: b.x + 0.5, z: b.y + 0.5 }, fine: () => (this.host.news([r.q]), this.host.salva()) });
      });
      return;
    }
    const dx = c.x - u.x, dz = c.z - u.z, l = Math.hypot(dx, dz) || 1;
    const freno = Math.hypot(i.mx, i.mz) > 0.3 && i.mx * dx + i.mz * dz < 0 ? 0.55 : 1;
    // le case non lo fermano: è questo il punto
    const fermo = l < 7 || r.attesa > 0;
    const v = fermo ? 0 : 5 * freno * Math.min(0.1, dt);
    u.x += (dx / l) * v;
    u.z += (dz / l) * v;
    i.mx = (dx / l) * 0.02;
    i.mz = (dz / l) * 0.02;
    // guarda la casa, alza la mano, e poi
    const giu = l < 11 ? -0.62 : -0.16;
    occhi.pitch += (giu - occhi.pitch) * (1 - Math.exp(-dt * 3));
    if (!occhi.tocca) occhi.yaw += Math.atan2(Math.sin(Math.atan2(dx, dz) - occhi.yaw), Math.cos(Math.atan2(dx, dz) - occhi.yaw)) * (1 - Math.exp(-dt * 4));
    if (!fermo) return;
    const prima = r.attesa;
    r.attesa += dt;
    if (r.attesa >= 0.75 && prima < 0.75) this.crollo(w, r, c.h);
    if (r.attesa < 2.5) return;
    r.attesa = 0;
    r.case.shift();
    r.t = 0;
  }
  private crollo(w: World, r: NonNullable<Secondo['ric']>, casaH: ReturnType<typeof caseTollo>[number]) {
    const c = { h: casaH };
    w.hero.atkAnim = 0;
    const casa = { x: c.h.x + c.h.w / 2, z: c.h.y + c.h.h / 2 };
    this.host.view.schiaccia(c.h.x, c.h.y, c.h.x + c.h.w, c.h.y + c.h.h);
    playGiant('caduta');
    playGiant('pestone');
    for (let n = 0; n < 4; n++) this.host.view.polvere(casa.x + (n % 2 ? 2 : -2), casa.z + (n > 1 ? 1.5 : -1.5), 3, 40), this.host.view.schegge(casa.x + (n % 2 ? 1.5 : -1.5), 2.5, casa.z, 26);
    this.host.view.consume([{ k: 'scuoti', amount: 1 }]);
    this.host.toast(SUSSURRI[r.detto++ % SUSSURRI.length], 3.6, '#a8b8d8');
    navigator.vibrate?.([60, 40, 90]);
  }

  // ───────────── le notti di nebbia ─────────────
  private vegliano(w: World, dt: number) {
    const u = w.hero, nebbia = this.nebbia && !this.ric, v = this.veglia;
    for (const f of this.fuochi) {
      if (!v || v.borgo !== f.borgo) f.vivo = Math.max(0, f.vivo - dt * 0.4);
      f.fiamma.visible = f.vivo > 0.02;
      if (f.fiamma.visible) f.fiamma.scale.setScalar((0.5 + 0.7 * f.vivo) * 0.9), (f.fiamma.position.y = 0.95 + 0.2 * f.vivo);
    }
    // fuori dai borghi, nella nebbia, ogni tanto qualcosa di raro
    if (nebbia && !v && (this.rari += dt) > 26) {
      this.rari = 0;
      const vicino = [...BORGHI, { x: this.host.map.start.x, y: this.host.map.start.y, r: 24 }].some((b) => Math.hypot(b.x - u.x, b.y - u.z) < b.r + 5);
      if (!vicino && !u.dead) this.arriva(w, 'fantasma', u, 12, 2.6);
    }
    if (!v) return;
    const f = this.fuochi.filter((q) => q.borgo === v.borgo), centro = { x: (f[0].x + f[1].x + f[2].x) / 3, z: (f[0].z + f[1].z + f[2].z) / 3 };
    v.t += dt;
    for (const q of f) {
      if (q.vivo <= 0) continue;
      const vicini = w.units.filter((m) => m.team === 'mostri' && !m.dead && Math.hypot(m.x - q.x, m.z - q.z) < 6).length;
      q.vivo = Math.max(0, q.vivo - consumo(dt, vicini));
      if (q.vivo <= 0) v.persi++, this.host.flash('Un fuoco si è spento!', 'bad'), play('melma');
    }
    const vivi = f.filter((q) => q.vivo > 0).length, lontano = Math.hypot(u.x - centro.x, u.z - centro.z) > 38;
    if ((v.cd -= dt) <= 0 && v.t < DURATA - 8) {
      v.cd = 8.5 - (v.t / DURATA) * 3;
      const vivo = w.units.filter((m) => m.team === 'mostri' && !m.dead && m.awake && Math.hypot(m.x - u.x, m.z - u.z) < 30).length;
      const b = f[Math.floor(Math.random() * 3)];
      if (vivo < 6) this.arriva(w, ['ghoul', 'lupo', 'fantasma', 'scheletro'][Math.floor(Math.random() * 4)], b, 9, v.t > 60 && Math.random() < 0.18 ? 2.2 : 1);
    }
    if (!vivi || u.dead || lontano) {
      this.veglia = null;
      f.forEach((q) => (q.vivo = 0));
      if (!u.dead) this.host.flash('La Nebbia è entrata in paese', 'bad'), this.host.toast('Puoi riaccendere e ricominciare la veglia.', 4);
      return;
    }
    if (v.t < DURATA) return;
    // l'alba
    const p = this.host.profile, tre = v.persi === 0;
    this.veglia = null;
    p.veglia = this.host.giorno();
    if (p.gigante) p.gigante.nebbia = 0;
    p.stat.veglie = (p.stat.veglie ?? 0) + 1;
    p.coins += 120 + (tre ? 100 : 0) + p.fame * 8;
    muta(p, v.borgo, 15);
    for (const m of w.units) if (m.team === 'mostri' && !m.boss && Math.hypot(m.x - u.x, m.z - u.z) < 34) this.host.view.polvere(m.x, m.z, 1, 12), (m.dead = true);
    w.units = w.units.filter((m) => m.team !== 'mostri' || !m.dead);
    this.host.tempo(tempoAlle(p.tempo, 6.2));
    p.veglia = this.host.giorno();
    this.host.flash(tre ? 'Alba: i fuochi hanno retto tutti' : 'Alba: il paese è salvo', 'ult');
    this.host.vita().trova(gingillo(Math.random, tre ? 1 : 0));
    play('vittoria');
    this.host.vita().evento('notte');
    this.host.salva();
  }
  private arriva(w: World, id: string, da: P2, r: number, mult: number) {
    const a = Math.random() * 6.28, q = w.spotNear(da.x + Math.sin(a) * r, da.z + Math.cos(a) * r), m = w.spawnAt(id, q.x, q.z, Math.max(1, Math.min(14, this.host.profile.fame)), mult);
    m.awake = true;
    this.host.view.polvere(q.x, q.z, 1, 14);
  }

  // ───────────── cose da toccare ─────────────
  gesto(w: World): Gesto | null {
    const u = w.hero, p = this.host.profile;
    if (this.gigante || this.ric || this.host.ospite()) return null;
    const D = (q: P2) => Math.hypot(q.x - u.x, q.z - u.z);
    const v = this.attivo('vivi');
    if (v?.s.k === 'vivi') {
      const s = v.s, m = this.meta(s);
      if (m && D(m) < 3) return { label: s.ricordo === 'notte' ? 'Chiudi gli occhi' : 'Dormi', name: s.ricordo === 'notte' ? 'Quella notte' : 'Una notte sola', kind: 'sedia', d: 0.1, fai: (w) => this.comincia(w, s.ricordo, v.q) };
    }
    const sc = this.attivo('scelta'), men = sc && this.host.luogo('menhir');
    if (sc && men && D(men) < 8) return { label: 'Rispondi', name: 'La Voce', kind: 'targa', d: 0.1, fai: () => this.scegli(sc.q) };
    const f = this.nebbia && this.vicino(this.fuochi, u);
    if (f && D(f) < 2.3) {
      const veg = this.veglia?.borgo === f.borgo;
      if (f.vivo < 0.85) return { label: f.vivo > 0 ? 'Ravviva' : 'Accendi', name: 'Braciere', kind: 'targa', d: D(f) * 0.5, fai: (w) => {
        f.vivo = 1;
        play('forziere');
        this.host.view.braci(f.x, f.z, 22);
        if (veg) return;
        // il primo acceso chiama gli altri due: hanno poco fuoco, ma ce l'hanno
        for (const q of this.fuochi) if (q.borgo === f.borgo) q.vivo = Math.max(q.vivo, 0.7);
        this.veglia = { borgo: f.borgo, t: 0, cd: 4, persi: 0 };
        this.host.flash('Veglia: tieni vivi i fuochi fino all’alba', 'ult');
        void w;
      } };
    }
    if (p.quests.rovine && rifatte(p) < RITORNI.length) {
      const c = this.vicino(this.cataste, u);
      if (c && D(c) < 2.6) return { label: c.che === 'legna' ? 'Prendi le travi' : 'Prendi le pietre', name: 'Catasta', kind: 'carico', d: D(c) * 0.6, fai: () => {
        const T = this.host.vita().carichi, l = T.cose.filter((q) => q.tipo === c.che);
        // non se ne lasciano in giro troppe
        if (l.length > 5) T.togli(l[0]);
        T.prendi(T.metti(c.che, c.x, c.z));
      } };
    }
    return null;
  }
  private scegli(q: QuestDef) {
    this.host.chiedi('La Voce', 'Di lei resta la nebbia bassa, all’altezza delle ginocchia, e la tua voce. «Battuta. Bravo. Adesso però dimmelo tu, cosa sono. Resto, o vado?»', (Object.keys(SCELTE) as Fine[]).map((id) => ({ id, label: SCELTE[id].nome, nota: SCELTE[id].effetto })), (id) => {
      const p = this.host.profile, s = id as Fine;
      p.scelta = s;
      if (p.gigante) p.gigante.nebbia = 0;
      for (const b of BORGHI) muta(p, b.id, s === 'libera' ? 25 : -5);
      avanza(p, q);
      this.host.salva();
      scena.parti(risposta(s), { meta: this.host.luogo('menhir') ?? undefined, fine: () => (this.host.news([q]), this.host.toast(SCELTE[s].effetto, 7, '#ffe2a0')) });
    });
  }
  /** Travi e pietre posate davanti a una casa rotta. Vero se era roba sua. */
  posato(c: Cosa): boolean {
    const p = this.host.profile;
    if ((c.tipo !== 'legna' && c.tipo !== 'pietre') || !p.tollo) return false;
    const case5 = caseTollo(this.host.map), i = case5.findIndex((h, n) => !p.tollo![n].ok && Math.hypot(davanti(h).x - c.x, davanti(h).z - c.z) < 4.8);
    if (i < 0) return false;
    const nome = PERSONA[RITORNI[i]].name, r = aggiungi(p, i, c.tipo);
    if (r === 'no') return this.host.toast(`Per la casa di ${nome} di ${c.tipo === 'legna' ? 'travi' : 'pietre'} ce n’è abbastanza`), true;
    this.host.vita().carichi.togli(c);
    this.host.view.polvere(c.x, c.z, 1, 16);
    play('campana');
    const q = p.tollo[i];
    if (r === 'ok') return this.host.toast(`Casa di ${nome}: travi ${q.l} di ${SERVE}, pietre ${q.p} di ${SERVE}`, 4, '#ffe2a0'), this.host.salva(), true;
    muta(p, 'tollo', 14);
    this.host.tempo(tempoAlle(p.tempo, 18));
    const v = this.host.vita();
    v.trova(gingillo(Math.random, 0));
    this.host.rifai('Si lavora fino a sera', () => {
      this.host.flash(`La casa di ${nome} è di nuovo in piedi`, 'ult');
      play('vittoria');
      this.contaCase();
    });
    return true;
  }
  /** Le case rifatte valgono anche se la missione arriva dopo. */
  private contaCase() {
    const p = this.host.profile, n = rifatte(p);
    for (const { q } of conPasso(p, (s) => s.k === 'evento' && s.tipo === 'casa')) {
      const st = p.quests[q.id], gia = q.id === 'rovine' ? (st.passo ? 1 + st.n : 0) : 3 + st.n;
      if (n > gia) avanza(p, q), this.host.news([q]);
    }
  }

  // ───────────── Ares ─────────────
  /** Una riga dritta coi segni: Ares va su chi hai davanti. */
  ordina(): string | null {
    const w = this.mondo, p = this.host.profile;
    if (!w || !p.ares) return null;
    const u = w.units.find((q) => q.pet?.sp === 'ares' && !q.dead), m = occhi.mira;
    if (!u) return 'Ares non è con te';
    if (!m || this.ordineCd > 0) return m ? null : 'Nessuno da indicargli';
    u.pet!.ordine = m.id;
    this.ordineCd = 3;
    w.events.push({ k: 'testo', x: u.x, z: u.z, text: 'Vai!', color: '#7fb8ff' });
    play('ruggito');
    p.stat.ordini = (p.stat.ordini ?? 0) + 1;
    this.host.vita().evento('ares');
    return 'Ares, vai!';
  }

  // ───────────── ogni fotogramma ─────────────
  tick(w: World, dt: number) {
    if (this.mondo !== w) this.monta(w);
    this.t += dt;
    const p = this.host.profile, u = w.hero;
    this.ordineCd -= dt;
    if (!this.host.ospite()) this.vivi(w, dt);
    if (this.mondo !== w || scena.attiva) return;
    this.passoGigante(w, dt);
    this.scappano(w, dt);
    this.vegliano(w, dt);
    if (u.dead && this.ric) this.ric = null, (this.forzato = false), this.host.arti();
    if (p.gigante && !this.gigante) p.gigante.nebbia = Math.max(0, p.gigante.nebbia - dt * 0.03);
    this.host.view.nebbione = this.ric ? 0.75 : this.nebbia ? 1 : regionOf(this.host.map, u.x, u.z) === 'malanome' ? 0.7 : ((p.gigante?.nebbia ?? 0) / 100) * 0.4;
    // la Voce esce dal Cerchio quando ti avvicini
    const b = conPasso(p, (s) => s.k === 'boss' && s.nemico === 'boss-voce')[0];
    if (b && !this.host.ospite()) {
      const m = this.host.luogo('menhir')!, l = Math.hypot(m.x - u.x, m.z - u.z) || 1;
      // appena caduta la missione non lo sa ancora: si aspetta, sennò ne nasce un'altra
      if (w.units.some((q) => q.defId === 'boss-voce')) this.voceT = 6;
      else if ((this.voceT -= dt) <= 0 && l < 9 && !u.dead) {
        const s = w.spotNear(m.x + ((m.x - u.x) / l) * 3, m.z + ((m.z - u.z) / l) * 3, 1.2), v = w.spawnAt('boss-voce', s.x, s.z, 12);
        // grande, ma con la faccia che si vede
        v.grande = 0.66;
        this.voceT = 6;
        v.awake = false;
        this.host.view.polvere(s.x, s.z, 2.4, 40);
      }
    }
    // saluti
    if ((this.salutoCd -= dt) <= 0 && !this.gigante && !this.ric && !u.dead) {
      this.salutoCd = 1;
      const chi = PERSONE.map((q) => ({ q, n: this.host.map.npcs.find((n) => n.id === q.id)! })).find(({ n }) => n && Math.hypot(n.x + 0.5 - u.x, n.y + 0.5 - u.z) < 4.6), t = chi && chi.q.id !== 'berta' && chi.q.id !== 'ines' ? saluto(p, chi.q.paese, this.nSaluti++) : null;
      if (t) this.host.toast(`${chi!.q.name}: «${t}»`, 3.4, '#ffe9b0'), (this.salutoCd = 34);
    }
    // sopra Ares c'è Barrù: il compagno che ti segue è lo stesso gatto, quindi sparisce
    const su = u.mount?.id === 'ares';
    if (su) w.units = w.units.filter((q) => q.pet?.sp !== 'ares' || (q.pteam ?? w.team) !== w.team);
    if (this.inSella && !su) this.host.ares();
    this.inSella = su;
    this.mostra(p);
  }
  /** Una volta al secondo circa: conti che non hanno fretta. */
  controlla() {
    if (this.host.profile.tollo) this.contaCase();
  }
  private mostra(p: Profile) {
    document.body.classList.toggle('gigante', this.gigante);
    const vedi = this.puo() && !this.ric && !this.host.ospite();
    if (this.tasto.hidden === vedi) this.tasto.hidden = !vedi;
    if (vedi) {
      const k = this.resta > 0 ? this.resta / this.durata() : 1 - this.riposo / 55;
      this.anello.style.strokeDasharray = `${(Math.max(0, Math.min(1, k)) * 100).toFixed(1)} 100`;
      this.tasto.classList.toggle('acceso', this.resta > 0);
      this.tasto.classList.toggle('pronto', this.resta <= 0 && this.riposo <= 0);
      this.tasto.classList.toggle('nebbioso', (p.gigante?.nebbia ?? 0) >= 60);
    }
    const w = this.mondo!, a = w.units.find((q) => q.pet?.sp === 'ares' && !q.dead), sella = !this.gigante && !this.ric && !this.host.ospite() && !this.host.vita().pieneMani && (this.inSella || (!!a && a.pet!.lvl >= 4 && Math.hypot(a.x - w.hero.x, a.z - w.hero.z) < 7 && !occhi.mira));
    if (this.sella.hidden === sella) this.sella.hidden = !sella;
    if (sella) this.sella.textContent = this.inSella ? 'Scendi' : 'Sali su Ares';
    const v = this.veglia;
    this.pannello.hidden = !v;
    if (!v) return;
    const s = Math.max(0, Math.ceil(DURATA - v.t)), f = this.fuochi.filter((q) => q.borgo === v.borgo);
    if (!this.pannello.childElementCount) this.pannello.append(h('b'), ...f.map(() => h('span', null, h('i'))));
    this.pannello.firstElementChild!.textContent = `Alba tra ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    f.forEach((q, i) => (((this.pannello.children[i + 1] as HTMLElement).firstElementChild as HTMLElement).style.transform = `scaleX(${q.vivo.toFixed(2)})`));
  }
  via() {
    document.body.classList.remove('gigante');
    this.tasto.hidden = this.pannello.hidden = this.sella.hidden = true;
    this.host.view.nebbione = 0;
  }
}
