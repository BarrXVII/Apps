import { TAU, clamp, lerp } from '../core/util';
import { Ragdoll, solve, type Joints } from '../anim/rig';
import { ELEM, FINALI, SUPERS, SUPER_INTRO, defDi, supDi, type Chi, type FighterDef, type FighterId } from '../game/fighters';
import { BMAX, BX, TEMPI } from '../game/boss';
import { sample } from '../anim/poses';
import type { Ent, Ev, Fight, Fr } from '../game/fight';
import { MOVES } from '../game/moves';
import { WALL } from '../game/arenas';
import { tocco } from '../core/input';
import { Wardrobe, pelle, type Look, type Skin } from './body';
import { U, disegnaFx, foglio, linea, saetta, tela, type Ctx, type FxName } from './pix';
import { PixBody, ritratto } from './pixbody';
import * as pittore from './squadra';
import { FX_ARENA, FX_DI } from './scorta';
import * as P from './props';
import { drawBack, drawFront, drawGround, sceneOf, type Scene } from './scenery';

type Tinta = readonly [string, string, string];
interface Fx { n: FxName; x: number; y: number; dir: number; t: number; at: number; vel: number; tinta?: Tinta; mid: boolean; back: boolean; loop: number; seg?: () => [number, number]; via: number; av: number }
/** numero del danno (o parola) accanto a chi è stato colpito */
interface Segno { x?: number; y?: number; who: number; n: number; colpi: number; txt: string; sub: string; c: [string, string]; t: number; via: number }
interface Px { x: number; y: number; vx: number; vy: number; g: number; dr: number; t: number; l: number; s: number; c: readonly string[]; b: boolean; rim: boolean }
interface Corpo { q: Chi; d: FighterDef; s: Skin; m: number; dir: number; P: PixBody; W: Wardrobe; j: Joints; ox: number; oy: number; n: number; chi: string; rag: Ragdoll | null; lampo: number; lc: string; lb: number; tr: { x: number; y: number }[]; tk: string; tf: number; ombre: { cv: HTMLCanvasElement; x: number; y: number; t: number; l: number }[]; via: number; vivo: boolean; kp: string; kl: string; att: number; dal: number }
const N = PixBody.N, R = Math.random, rr = (a: number, b: number) => a + (b - a) * R();
const BLU = ['#4fc0ff', '#1c5fb8'], ROSSO = ['#ff4d62', '#96142c'], VERDE = ['#7af0a0', '#1f7a48'];
/** la tela del gioco è piccola e fissa: la ingrandisce la pagina, senza costare nulla al disegno */
const LW = 560, LH = 300;
/** effetti piccoli che per un attimo stanno davanti ai corpi: il punto esatto del colpo */
const DAVANTI = new Set<string>(['impacts/hit-spark', 'impacts/blunt-hit', 'impacts/crit-hit', 'impacts/shield-block', 'impacts/parry']);
/** una sciabolata che resta nell'aria: punti di mondo, spessore, età, seme, lama */
interface Taglio { p: { x: number; y: number }[]; cx: number; cy: number; w: number; t: number; l: number; n: number; k: FighterId; el: Tinta; lama: boolean; i: number }
/** la forma della scia: spessore, lunghezza delle punte, passo fra le punte */
const SCIA: Record<FighterId, [number, number, number]> = { kael: [1.1, 5, 6], nyx: [0.8, 8, 5], boro: [1.5, 5, 11], vesna: [0.75, 7, 9], volt: [0.8, 9, 7], oryn: [1.2, 2, 13], mirta: [0.9, 6, 4], kenji: [0.8, 3, 12], marea: [1.35, 3, 9], toro: [1.4, 4, 8], azrak: [1.3, 9, 10], zaira: [0.85, 5, 8], fosco: [0.6, 6, 3], sahir: [1.25, 3, 4], dissa: [1, 9, 8], ora: [0.9, 4, 12] };
const caso = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const POLVERE = ['#e8dcc8', '#b8a690', '#7d6d62'];
export interface Gusti { scossa: number; lampi: boolean }

/** Tutto quello che si vede della lotta. Disegna su una tela piccola, ingrandita senza sfumare. */
export class Stage {
  private c: Ctx; private et: HTMLElement; private pitt: (Corpo | undefined)[] = []; private extra = new Map<number, Corpo>(); private caduti: Corpo[] = []; private detriti: { im: HTMLCanvasElement; x: number; y: number; vx: number; vy: number; t: number }[] = [];
  private zona = 0; private buco = 0; private tenda = 0; private finT = -999; private bl = [0, 0]; private btr = 0; private lw = 1; private lh = 1; private etT = '';
  scene: Scene; t = 0;
  private fx: Fx[] = []; private px: Px[] = []; private corpi: [Corpo, Corpo];
  private cam = { x: 0, y: 0, h: 170 }; private vw = 390; private vh = 180;
  private trauma = 0; private botta = 0; private nero = 0; private neroC = '#0a0612'; private bianco = 0; private supT = -999; private buio = 0;
  private bande: HTMLCanvasElement | null = null; private bandaDi = -1; private tagli: Taglio[] = []; private fessure: { x: number; y: number; a: number; t: number; c: Tinta }[] = []; private saette: { a: [number, number, number, number]; t: number; c: Tinta; w: number }[] = [];
  /** la lente segue solo questo giocatore (primo piano a fine lotta) */
  /** a fine lotta il vincitore sta a sinistra, il pannello del risultato a destra */
  /** riquadro dell'ultima scritta, in frazioni di schermo: lo leggono le prove */
  occupa: number[] | null = null; private segno: Segno | null = null; private hp0 = 0; private inSup = false; private mano = tocco();
  /** quale lottatore è di chi guarda (-1: nessuno) e quanto schermo in alto è già occupato */
  io = 0; cima = 0.18;
  /** quanto scende la scritta al centro, finché c'è */
  sotto = 0; menu = false; guida = false;
  /** riquadro dei tasti a schermo (frazioni): le scritte ci girano attorno */
  tasti: number[] | null = null;
  zoomSu = -1; lato = false; fermo = false;
  constructor(private cv: HTMLCanvasElement, public f: Fight, public gusti: Gusti) {
    if (cv.width !== LW || cv.height !== LH) { cv.width = LW; cv.height = LH; cv.style.cssText = `width:${LW}px;height:${LH}px;right:auto;bottom:auto;transform-origin:0 0`; }
    this.c = cv.getContext('2d', { alpha: false })!; this.c.imageSmoothingEnabled = false;
    this.et = cv.parentElement!.querySelector<HTMLElement>('.danno') ?? cv.insertAdjacentElement('afterend', Object.assign(document.createElement('div'), { className: 'danno', innerHTML: '<b></b><small></small>' })) as HTMLElement; this.et.style.opacity = '0';
    this.scene = sceneOf(f.o.arena, f.boss ? 1 : 0); this.corpi = [this.corpo(0), this.corpo(1)];
    const tutti = [0, 1].flatMap((i) => [...this.f.rose[i].map((_, m) => this.chiE(i, m)), ...(f.o.aiuti?.[i] ? [f.o.aiuti[i]!] : [])]);
    this.coda = [...new Set([...(FX_ARENA[f.o.arena] ?? []), ...tutti.flatMap((q) => FX_DI[q.id] ?? [])])];
    // le stanze oltre la parete e le tavolozze di chi entrerà si preparano mentre i lottatori si presentano
    for (const i of [0, 1]) this.f.rose[i].forEach((_, m) => this.compiti.push(() => { this.fascia(i, m); }));
    const luci = f.boss ? [1] : [0, 1]; if (!f.boss) this.compiti.push(() => sceneOf(f.o.arena, 1)); for (const z of luci) for (const q of tutti) this.compiti.push(() => { const C = this.corpo(0, q), d = C.d, L = this.aspetto(C, {}); C.j = solve(sample('entra', d.style, 0), d.build); L.j = C.j; if (pittore.stato === 1) pittore.chiedi(9, this, L, C.W, q, 0, 0, -110, 1, sceneOf(f.o.arena, z as 0)); C.P.tavola(L, sceneOf(f.o.arena, z as 0)); });
  }
  private compiti: (() => void)[] = [];
  private chiE(i: number, m = 0): Chi { return this.f.o.squadre?.[i][m] ?? { id: this.f.rose[i][m].id, sk: 0 }; }
  private corpo(i: 0 | 1, q?: Chi): Corpo { const m = this.f.s.f[i].m, k = q ?? this.chiE(i, m), d = defDi(k); return { q: k, d, s: pelle(k.id, k.sk, k.cr?.tinte), m, dir: 1, P: new PixBody(), W: new Wardrobe(d.id), j: this.f.joints(this.f.s.f[i]), ox: 0, oy: 0, n: -99, chi: '', rag: null, lampo: 0, lc: '#ffffff', lb: 0, tr: [], tk: '', tf: -1, ombre: [], via: 0, vivo: false, kp: '', kl: '', att: 0, dal: 0 }; }
  private aspetto(C: Corpo, o: Partial<Look>): Look { return { def: C.d, s: C.s, j: C.j, wk: C.d.blade ?? '', open: false, mood: 'atk', head: this.f.o.mods.testone ? 2.1 : 1.2, stone: 0, ice: 0, t: this.t, ...o }; }
  /** arriva una sagoma dal pittore: vale solo l'ultima chiesta */
  arrivo(i: number, n: number, px: ArrayBuffer, box: number[]) { const C = this.pitt[i]; if (!C || C.att !== n) return; C.att = 0; C.P.nudo = new Uint8ClampedArray(px); C.P.box = box; C.kl = ''; }
  /** ridipinge solo quando cambia la posa (`kp`) o la luce */
  private dipingi(C: Corpo, idx: number, L: Look, cy: number, dir: number, kp: string, lam: number, chi: string, orlo: string) {
    if (C.kp !== kp) {
      if (!C.kp || pittore.stato !== 1) { C.kp = kp; C.att = 0; C.P.posa(L, C.W, C.ox, C.oy, C.ox, cy, dir, this.scene); C.kl = ''; }
      else if (!C.att || this.t - C.dal > 30) { C.kp = kp; C.att = pittore.chiedi(idx, this, L, C.W, C.q, C.ox, C.oy, cy, dir, this.scene); this.pitt[idx] = C; C.dal = this.t; }
    }
    const kl = `${kp}|${lam}|${chi}|${orlo}`; if (C.kl !== kl) { C.kl = kl; C.P.finisci(lam, chi, orlo); }
  }
  azzera() { this.segno = null; this.extra.clear(); this.caduti = []; this.detriti = []; this.finT = -999; this.fx = []; this.px = []; this.saette = []; this.tagli = []; this.fessure = []; this.corpi = [this.corpo(0), this.corpo(1)]; this.nero = this.bianco = this.trauma = 0; this.supT = -999; this.buio = 0; }

  // ---------------------------------------------------------------- effetti
  play(n: FxName, x: number, y: number, o: { dir?: number; tinta?: Tinta; mid?: boolean; back?: boolean; at?: number; tra?: number; vel?: number; loop?: number; seg?: () => [number, number] } = {}) {
    if (this.fx.length > (this.inSup ? 60 : 24)) this.fx.shift();
    this.fx.push({ n, x, y, dir: o.dir ?? 1, t: -(o.tra ?? 0), at: o.at ?? 0, vel: o.vel ?? 1, tinta: o.tinta, mid: !!o.mid, back: !!o.back, loop: o.loop ?? 0, seg: o.seg, via: 0, av: this.inSup || o.seg ? 1e9 : DAVANTI.has(n) ? 9 : 0 });
  }
  /** colpo che deve cadere fra `tra` fotogrammi: l'effetto parte prima quanto serve */
  private cade(n: FxName, x: number, y: number, tra: number, o: { dir?: number; tinta?: Tinta; back?: boolean } = {}) {
    const f = foglio(n, o.tinta), con = f ? (f.con / 1000) * 60 : 0;
    if (con > tra) this.play(n, x, y, { ...o, at: ((con - tra) / 60) * 1000 }); else this.play(n, x, y, { ...o, tra: tra - con });
  }
  spruzzo(x: number, y: number, n: number, cs: readonly string[], v: number, o: { a?: number; ap?: number; g?: number; l?: number; s?: number; up?: number; b?: boolean; dr?: number; r?: number; rim?: boolean } = {}) {
    if (this.px.length > 520) n = Math.ceil(n / 3);
    for (let i = 0; i < n; i++) { const a = (o.a ?? 0) + (R() - 0.5) * (o.ap ?? TAU), q = v * (0.3 + R() * 0.9); this.px.push({ x: x + (R() - 0.5) * (o.r ?? 8), y: y + (R() - 0.5) * (o.r ?? 8), vx: Math.cos(a) * q, vy: Math.sin(a) * q - (o.up ?? 0), g: o.g ?? 0.35, dr: o.dr ?? 0.96, t: 0, l: (o.l ?? 26) * rr(0.6, 1.3), s: (o.s ?? 1) + (R() < 0.3 ? 1 : 0), c: cs, b: !!o.b, rim: o.rim !== false }); }
  }
  private polvere(x: number, y: number, n: number, v = 2.4, dir = 0) { const c = this.scene.dust; this.spruzzo(x, y - 4, n, ['#ffffff', c, POLVERE[2]], v, { a: dir ? (dir > 0 ? -0.3 : Math.PI + 0.3) : -Math.PI / 2, ap: dir ? 0.9 : 3, g: -0.02, dr: 0.9, l: 24, s: 2, r: 26 }); }
  scossa(k: number) { this.trauma = Math.min(1, this.trauma + k); }
  private lampo(k: number) { if (this.gusti.lampi) this.bianco = Math.max(this.bianco, k); }

  evento(e: Ev) {
    const s = this.f.s;
    switch (e.t) {
      case 'hit': {
        const cs = e.el ? ELEM[e.el] : (['#ffffff', '#ffe26b', '#ff8a2a'] as Tinta), b = this.corpi[e.who];
        this.ferita(b, e.w === 'l' ? 9 : e.w === 'm' ? 12 : 16); this.danno(e.who, e.dmg);
        // un solo effetto per colpo, tanto più grande quanto fa male
        this.play(e.w === 'h' ? 'impacts/crit-hit' : e.w === 'm' ? 'impacts/blunt-hit' : 'impacts/hit-spark', e.x, e.y, { dir: e.dir, mid: true, tinta: e.el && e.w === 'h' ? cs : undefined });
        this.spruzzo(e.x, e.y, e.w === 'l' ? 3 : e.w === 'm' ? 6 : 11, cs, e.w === 'h' ? 9 : 6, { a: e.dir > 0 ? -0.35 : Math.PI + 0.35, ap: 1.4 });
        { const g = s.f[1 - e.who]; if (e.who < 2 && e.w !== 'l' && g.mv && MOVES[g.mv].limb === 'arma' && !this.f.boss) { this.fessure.push({ x: e.x, y: e.y, a: g.mv === 'risalita' ? -0.9 * e.dir : g.mv === 'fendente' ? 0.7 * e.dir : 0.08 * e.dir, t: 0, c: ELEM[this.f.def(g.i).elem] }); if (this.fessure.length > 3) this.fessure.shift(); } }
        if (e.el && e.big) this.scoppio(e.el, e.x, e.y, s.f[e.who].y, e.dir, true);
        this.scossa(e.big ? 0.62 : e.w === 'h' ? 0.45 : e.w === 'm' ? 0.24 : 0.12); if (e.w === 'h') this.botta = Math.max(this.botta, e.big ? 7 : 4);
        break;
      }
      case 'block': { const b = this.corpi[e.who]; b.lampo = 9; b.lb = 0; b.lc = '#4fb0ff'; this.parola(e.who, 'PARATO', '', ['#9adcff', '#1c5fb8']); } this.play('impacts/shield-block', e.x + e.dir * -4, e.y, { dir: -e.dir, mid: true }); this.spruzzo(e.x, e.y, 6, ['#ffffff', '#8fd8ff', '#2b6ad0'], 5, { a: e.dir > 0 ? Math.PI : 0, ap: 2 }); this.scossa(0.12); break;
      case 'parry': this.parola(e.who, 'PERFETTA', 'parata', ['#ffe26b', '#b0480f']); this.play('impacts/parry', e.x, e.y, { mid: true }); this.play('arcane/mana-burst', e.x, e.y, { mid: true, tinta: ['#ffffff', '#ffe26b', '#e08a1a'] }); this.spruzzo(e.x, e.y, 26, ['#ffffff', '#ffe26b', '#ff9a2a'], 9); this.scossa(0.35); this.lampo(0.35); this.botta = 6; break;
      case 'break': this.parola(e.who, 'ROTTA', 'guardia', ['#ff8a7a', '#96142c']); this.play('lightning/thunderclap', e.x, 0, { mid: false, tinta: ['#ffffff', '#ff6a5a', '#8a1030'] }); this.spruzzo(e.x, e.y, 30, ['#ffffff', '#8fd8ff', '#2b6ad0'], 9, { s: 2 }); this.scossa(0.6); break;
      case 'jump': this.polvere(e.x, e.y, 7); break;
      case 'land': this.polvere(e.x - 14, e.y, 5, 3, -1); this.polvere(e.x + 14, e.y, 5, 3, 1); break;
      case 'dash': { const d = s.f[e.who]; this.polvere(e.x, e.y, 10, 4, -Math.sign(d.vx) || -d.dir); this.corpi[e.who].via = 16; break; }
      case 'step': this.polvere(e.x, e.y, 2, 1.2); break;
      case 'slam': this.play('impacts/heavy-landing', e.x, e.y); this.spruzzo(e.x, e.y - 4, 14, ['#ffffff', this.scene.dust, '#4a3a44'], 7, { a: -Math.PI / 2, ap: 2.4, s: 1 }); this.scossa(0.42); break;
      case 'wall': { const d = Math.sign(e.x); this.play('impacts/ground-slam', e.x, 0); this.play('impacts/crit-hit', e.x, e.y, { mid: true, dir: -d }); this.spruzzo(e.x, e.y, 26, ['#ffffff', this.scene.dust, '#3a2c44'], 9, { a: d > 0 ? Math.PI : 0, ap: 2.2, s: 2 }); this.scossa(0.6); break; }
      case 'getup': this.polvere(e.x, e.y, 6); break;
      case 'pick': this.play('pickups/power-star', e.x, e.y + 60, { loop: 30 }); this.spruzzo(e.x, e.y, 14, ELEM.oro, 5, { up: 2 }); break;
      case 'spezza': this.spruzzo(e.x, e.y, 26, ['#ffffff', '#c3ccda', '#7a5230'], 8, { s: 2 }); this.scossa(0.2); break;
      case 'freeze': this.play('ice/frost-nova', e.x, e.y); this.play('ice/snowflake-burst', e.x, e.y - 100, { mid: true }); this.scossa(0.35); break;
      case 'shatter': this.play('ice/ice-shatter', e.x, e.y + 90, { at: 780 }); this.play('ice/snowflake-burst', e.x, e.y, { mid: true }); this.spruzzo(e.x, e.y, 34, ELEM.ghiaccio, 9, { s: 2, r: 60 }); this.scossa(0.3); break;
      case 'armor': this.play('impacts/shield-block', e.x, e.y, { mid: true, tinta: ELEM.pietra }); this.spruzzo(e.x, e.y, 14, ELEM.pietra, 7, { s: 2 }); break;
      case 'cast': this.magia(e); break;
      case 'ent': this.cosa(e); break;
      case 'super': { this.hp0 = this.f.nem(e.who).hp; this.segno = null; this.bandaDi = e.who; this.bande = null; this.supT = -999; const el = ELEM[this.f.def(e.who).elem]; this.play('lightning/charge-up', e.x, 0, { tinta: el, vel: 1.4 }); this.play('arcane/mana-burst', e.x, -110, { mid: true, tinta: el }); this.scossa(0.4); break; }
      case 'superhit': {
        const el = this.f.def(e.who).elem, cs = ELEM[el], v = this.f.nem(e.who), b = this.corpi[1 - e.who]; if (v.i === 2) this.bl = [6, 6]; else this.ferita(b, e.n === 9 ? 16 : 7); if (e.n === 9) this.danno(v.i, this.hp0 - v.hp, v.cb, e.x, e.y - 60);
        const x = e.x + rr(-24, 24), y = e.y + rr(-34, 34); this.play('impacts/crit-hit', x, y, { mid: true, tinta: cs, dir: R() < 0.5 ? 1 : -1 }); this.spruzzo(x, y, e.n === 9 ? 46 : 12, cs, e.n === 9 ? 13 : 7, { s: e.n === 9 ? 2 : 1 }); this.scossa(e.n === 9 ? 1 : 0.28); if (e.n === 9) { this.botta = 12; this.lampo(0.7); }
        break;
      }
      case 'ko': {
        const f = s.f[e.who], b = this.corpi[e.who], k = e.pow, el = this.f.boss?.elem ?? this.f.def(1 - e.who).elem;
        b.rag = new Ragdoll(b.j, f.x, f.y, f.dir, e.dir * 9 * k, -9 * k, 0.05 * k); this.ferita(b, 18); this.segno = null;
        this.nero = this.gusti.lampi ? 12 : 0; this.neroC = ELEM[el][2]; this.scossa(1); this.botta = 14;
        this.play('impacts/crit-hit', e.x, e.y, { mid: true }); this.play('impacts/ground-slam', f.x, 0); this.scoppio(el, e.x, e.y, f.y, e.dir, true); this.spruzzo(e.x, e.y, 50, ['#ffffff', '#ffe26b', '#ff5a2a'], 14, { s: 2 });
        break;
      }
      case 'fuori': { // cade uno della squadra: il suo corpo resta mentre entra il compagno
        const f = s.f[e.who], C = this.corpi[e.who]; C.rag = new Ragdoll(C.j, f.x, f.y, f.dir, e.dir * 10 * e.pow, -9 * e.pow, 0.05); C.dir = f.dir; C.kp = ''; this.caduti = [...this.caduti.slice(-1), C]; this.corpi[e.who] = this.corpo(e.who as 0);
        this.ferita(C, 18); this.play('impacts/crit-hit', e.x, e.y, { mid: true }); this.play('impacts/ground-slam', f.x, 0); this.spruzzo(e.x, e.y, 30, ['#ffffff', '#ffe26b', '#ff5a2a'], 12, { s: 2 }); this.scossa(0.8); this.botta = 10; this.segno = null; break;
      }
      case 'cambio': { const f = s.f[e.who], C = this.corpi[e.who]; if (!C.rag && C.vivo) { this.play('spawn/poof', e.x, e.y - 90, { mid: true }); this.ombra(e.who as 0); const om = C.ombre; this.corpi[e.who] = this.corpo(e.who as 0); this.corpi[e.who].ombre = om; } else this.corpi[e.who] = this.corpo(e.who as 0); this.play('arcane/magic-circle-cast', f.x, 0, { tinta: ELEM[this.f.def(e.who).elem], back: true, vel: 1.4 }); this.corpi[e.who].via = 26; this.scossa(0.2); break; }
      case 'grab': this.play('impacts/parry', e.x, e.y, { mid: true, tinta: ['#ffffff', '#ffb04a', '#b0480f'] }); this.parola(1 - e.who, 'PRESO', '', ['#ffb04a', '#7a2a0a']); this.scossa(0.15); break;
      case 'lancio': this.play('melee/spin-slash', e.x, e.y, { mid: true, dir: e.dir, tinta: ['#ffffff', '#ffe9b0', '#c98a4b'] }); this.polvere(e.x, 0, 12, 5, e.dir); this.scossa(0.35); break;
      case 'libero': this.parola(e.who, 'LIBERO!', 'presa spezzata', ['#9adcff', '#1c5fb8']); this.play('impacts/parry', e.x, e.y, { mid: true, tinta: ['#ffffff', '#8fd8ff', '#2b6ad0'] }); this.spruzzo(e.x, e.y, 16, ['#ffffff', '#8fd8ff', '#2b6ad0'], 8); this.scossa(0.3); break;
      case 'furia': { const T: Tinta = ['#fff1b8', '#ff5a2a', '#96101c'], C = this.corpi[e.who]; this.parola(e.who, 'FURIA!', 'più forte per qualche secondo', ['#ff8a4a', '#96101c']); this.play('explosions/plasma-explosion', e.x, e.y - 90, { mid: true, back: true, tinta: T }); this.play('impacts/ground-slam', e.x, e.y); this.play('lightning/thunderclap', e.x, e.y, { tinta: T }); this.spruzzo(e.x, e.y - 60, 40, T, 10, { s: 2, up: 3 }); this.scossa(0.7); this.lampo(0.35); this.botta = 8; C.via = 30; break; }
      case 'crepa': this.play('explosions/dirt-explosion', e.x, 0); this.frana(e.x, e.y, 7, -e.dir); this.scossa(0.55); break;
      case 'rimbalzo': this.play('impacts/heavy-landing', e.x, e.y + 60); this.polvere(e.x, e.y, 12, 5, e.dir); this.corpi[e.who].via = 18; this.scossa(0.12); break;
      case 'zona': this.buco = -e.dir; this.play('explosions/big-explosion', e.x, 0, { tinta: ['#ffffff', this.scene.dust, '#4a3a44'] }); this.play('explosions/dirt-explosion', e.x - 60, 0); this.play('impacts/crit-hit', e.x, e.y, { mid: true, dir: e.dir }); this.frana(e.x, -140, 34, e.dir); this.scossa(1); this.lampo(0.5); this.botta = 12; break;
      case 'finisci': this.segno = null; this.scossa(0.6); this.play('lightning/thunderclap', e.x, 0, { tinta: ['#ffffff', '#ff4d62', '#7d0a22'] }); this.nero = this.gusti.lampi ? 6 : 0; this.neroC = '#7d0a22'; break;
      case 'fin': this.colpoFinale(e); break;
      case 'bhit': {
        const cs = e.el ? ELEM[e.el] : (['#ffffff', '#ffe26b', '#ff8a2a'] as Tinta), q = s.bo!; this.bl[Math.hypot(e.x - q.kx, e.y - q.ky) < 190 ? 0 : 1] = e.crit ? 7 : 3; this.btr = e.crit ? 8 : 3;
        this.play(!e.crit ? 'impacts/shield-block' : e.w === 'h' ? 'impacts/crit-hit' : e.w === 'm' ? 'impacts/blunt-hit' : 'impacts/hit-spark', e.x, e.y, { dir: e.dir, mid: true }); this.spruzzo(e.x, e.y, e.crit ? 10 : 4, cs, 8, { a: e.dir > 0 ? Math.PI : 0, ap: 1.8 }); if (!s.sup) this.danno(2, e.dmg, 0, e.x, e.y - 50, e.crit); this.scossa(e.w === 'h' ? 0.3 : 0.14); break;
      }
      case 'boss': {
        const T = ELEM[this.f.boss!.elem], id = this.f.boss!.id;
        if (e.f === 'urto') { this.play('impacts/ground-slam', e.x, 0); this.play('explosions/dirt-explosion', e.x, 0); this.scoppio(this.f.boss!.elem, e.x, -40, 0, 1, true); this.spruzzo(e.x, -10, 26, ['#ffffff', this.scene.dust, '#4a3a44'], 11, { a: -Math.PI / 2, ap: 2.6, s: 2 }); this.scossa(0.85); this.botta = 8; }
        if (e.f === 'spazza') { this.polvere(e.x, 0, 20, 8, 1); this.scossa(0.4); }
        if (e.f === 'raggio') { this.play(id === 'colosso' ? 'fire/fire-ring' : 'arcane/mana-burst', e.x - 60, e.y + 40, { mid: true, tinta: T }); this.scossa(0.6); this.lampo(0.3); }
        if (e.f === 'crollo') { this.play('lightning/thunderclap', e.x - 60, 0, { tinta: ['#ffffff', '#ffe26b', '#b0480f'] }); this.spruzzo(e.x, e.y, 40, T, 12, { s: 2 }); this.scossa(1); this.botta = 12; this.lampo(0.5); this.bl = [16, 16]; }
        if (e.f === 'su') { this.play('explosions/dirt-explosion', e.x, 0); this.scossa(0.5); }
        break;
      }
      case 'fase': if (e.f === 'entra') this.azzera(); if (e.f === 'entra' || (e.f === 'lotta' && e.round === 1)) this.zoomSu = -1; break;
      case 'crowd': break;
    }
  }
  /** chi è colpito diventa bianco per un attimo, poi rosso */
  private ferita(b: Corpo, n: number) { b.lampo = n; b.lb = this.gusti.lampi ? n - 4 : 99; b.lc = '#ff2440'; }
  /** pezzi veri della parete, che volano e rimbalzano */
  private frana(x: number, y: number, n: number, dir: number) { for (let i = 0; i < n; i++) this.detriti.push({ im: P.pezzo(this.f.o.arena, i), x: x + rr(-30, 30), y: y + rr(-130, 110), vx: dir * rr(2, 15), vy: rr(-13, 2), t: 0 }); }
  private danno(who: number, d: number, colpi = 0, x?: number, y?: number, forte = true) {
    const f = who === 2 ? this.f.s.b! : this.f.s.f[who], g = this.segno, segue = g && g.who === who && g.n > 0 && f.cb > 1 && !colpi, mio = who === this.io;
    const n = (segue ? g.n : 0) + d, k = colpi || (segue ? g.colpi + 1 : 1);
    this.segno = { who, n, colpi: k, txt: String(Math.max(1, Math.round(n))), sub: k > 1 ? `${k} colpi${k >= 10 ? ' · FURIA!' : k >= 6 ? ' · grande!' : ''}` : '', c: mio || (this.f.boss && who !== 2) ? ['#ff6a78', '#96142c'] : forte ? ['#ffe26b', '#b0480f'] : ['#b8c0d0', '#4a5068'], t: 0, via: 80, x, y }; if (who === 2 && !forte) this.segno.sub = 'corazza';
  }
  private parola(who: number, txt: string, sub: string, c: [string, string]) { this.segno = { who, n: 0, colpi: 0, txt, sub, c, t: 0, via: 60 }; }
  /** esplosione dell'elemento sul bersaglio */
  private scoppio(el: string, x: number, y: number, fy: number, dir: number, big: boolean) {
    const E = ELEM as Record<string, Tinta>;
    switch (el) {
      case 'fuoco': this.play(big ? 'explosions/big-explosion' : 'fire/fire-ring', x, big ? y + 70 : y, { mid: !big }); break;
      case 'ombra': this.play('shadow/dark-explosion', x, y + 80, { at: 380 }); if (big) this.play('melee/claw-swipe', x, y, { mid: true, dir, tinta: E.ombra }); break;
      case 'pietra': this.play('explosions/dirt-explosion', x, fy); break;
      case 'ghiaccio': this.play('ice/snowflake-burst', x, y, { mid: true }); if (big) this.play('ice/frost-nova', x, fy); break;
      case 'fulmine': this.play('lightning/zap-hit', x, y, { mid: true, dir }); if (big) this.play('lightning/thunderclap', x, fy, { tinta: E.fulmine }); break;
      case 'vento': this.play('arcane/mana-burst', x, y, { mid: true, tinta: E.vento }); if (big) this.play('melee/spin-slash', x, y, { mid: true, tinta: E.vento }); break;
      case 'veleno': this.play('nature/acid-splash', x, fy, { at: 150 }); this.spruzzo(x, y, 14, E.veleno, 6, { s: 2 }); break;
      case 'lama': this.play('melee/double-slash', x, y, { mid: true, dir }); if (big) this.play('melee/heavy-cleave', x - dir * 16, fy, { dir, tinta: E.lama }); break;
      case 'acqua': this.play('water/splash', x, fy); this.spruzzo(x, y, 18, E.acqua, 7, { s: 2 }); break;
      case 'oro': this.play('explosions/firework-burst', x, y + 60, { tinta: E.oro, at: 120 }); break;
      case 'vuoto': this.play('explosions/plasma-explosion', x, y, { mid: true, tinta: E.vuoto }); break;
      case 'bestia': this.play('melee/claw-swipe', x, y, { mid: true, dir, tinta: E.bestia }); if (big) this.play('melee/claw-swipe', x + dir * 20, y + 30, { mid: true, dir: -dir, tinta: E.bestia }); break;
      case 'filo': for (let i = 0; i < 4; i++) this.saette.push({ a: [x - 130, y + rr(-90, 90), x + 130, y + rr(-90, 90)], t: 9 + i * 2, c: E.filo, w: -1.5 }); this.play('melee/dagger-flurry', x, y, { mid: true, dir, tinta: E.filo }); break;
      case 'sabbia': this.play('explosions/dirt-explosion', x, fy, { tinta: E.sabbia }); this.spruzzo(x, y, 20, E.sabbia, 9, { s: 2, a: dir > 0 ? 0 : Math.PI, ap: 1.6 }); break;
      case 'suono': this.play('explosions/plasma-explosion', x, y, { mid: true, tinta: E.suono }); this.onde.push({ x, y, t: 0, l: 18, r: 90, T: E.suono }); break;
      case 'tempo': this.play('arcane/magic-circle-cast', x, fy, { tinta: E.tempo, vel: 1.5 }); this.play('arcane/mana-burst', x, y, { mid: true, tinta: E.tempo }); break;
    }
  }
  private magia(e: Extract<Ev, { t: 'cast' }>) {
    const f = this.f.s.f[e.who], o = this.f.nem(e.who), d = f.dir, C = this.corpi[e.who], el = this.f.def(e.who).elem, T = ELEM[el], x = e.x, y = e.y;
    const mano = (): [number, number] => [f.x + C.j.haN.x * f.dir, f.y + C.j.haN.y];
    if (e.n === 0) this.spruzzo(x, y - 90, 16, T, 5, { r: 90, g: -0.1, l: 30 });
    switch (e.ab + e.n) {
      case 'pugnodrago0': this.play('fire/fire-ring', x, y); this.play('lightning/charge-up', x, y, { tinta: T, vel: 2.2 }); this.play('fire/spirit-flame', x, y, { seg: mano, loop: 22, tinta: T, mid: true }); break;
      case 'pugnodrago1': C.via = 26; this.play('fire/fireball', x, y, { dir: d, loop: 18, mid: true, seg: () => [f.x + d * 50, f.y - 116] }); this.play('explosions/dirt-explosion', x, y); this.scossa(0.4); break;
      case 'fenice1': C.via = 26; this.play('fire/flame-pillar', x + d * 30, y, { at: 160 }); this.play('fire/fire-tornado', x, y, { loop: 40, seg: () => [f.x, f.y + 30] }); this.scossa(0.35); break;
      case 'passo1': this.play('spawn/poof', x, y - 90, { mid: true, tinta: ['#cdb4ff', '#5a2f9a', '#1a0d38'] }); this.play('shadow/shadow-flames', x, y, { loop: 26 }); break;
      case 'passo2': this.play('spawn/poof', x, y - 90, { mid: true, tinta: ['#cdb4ff', '#5a2f9a', '#1a0d38'] }); this.play('arcane/portal', x, y - 90, { mid: true, loop: 24, back: true }); break;
      case 'kunai0': case 'lance0': break;
      case 'spaccaterra1': this.play('impacts/ground-slam', x, 0); this.play('nature/quake', x, 0); this.scossa(0.8); break;
      case 'pietra1': this.play('impacts/heavy-landing', x, y); this.play('nature/earth-spike', x, y, { back: true }); this.spruzzo(x, y - 90, 30, T, 6, { s: 2, r: 60 }); this.scossa(0.35); break;
      case 'scarica0': this.play('lightning/ball-lightning', x, y, { mid: true, seg: mano, loop: 22, tinta: T }); break;
      case 'scarica1': this.saette.push({ a: [x, y, e.x2, e.y2], t: 16, c: T, w: 2 }); this.play('lightning/thunderclap', x, 0, { tinta: T }); this.play('lightning/zap-hit', e.x2, e.y2, { mid: true, dir: d }); this.scossa(0.4); this.lampo(0.25); break;
      case 'fulmineo1': C.via = 16; this.play('lightning/thunderclap', x, y, { tinta: T }); this.saette.push({ a: [x, y - 100, x + d * 380, y - 100], t: 12, c: T, w: 2 }); this.scossa(0.4); break;
      case 'fulmineo2': this.play('lightning/zap-hit', x, y - 100, { mid: true, dir: d }); break;
      case 'tornado0': this.play('nature/leaf-storm', x, y, { loop: 30, tinta: T }); break;
      case 'mantra0': this.play('lightning/charge-up', x, y, { tinta: T, vel: 2.4 }); break;
      case 'mantra1': this.play('scifi/force-field', x, y, { loop: 26, tinta: T }); this.play('arcane/mana-burst', x, y - 90, { mid: true, tinta: T }); this.play('melee/spin-slash', x, y - 60, { mid: true, tinta: T }); this.scossa(0.5); this.polvere(x - 30, y, 14, 6, -1); this.polvere(x + 30, y, 14, 6, 1); break;
      case 'liana1': this.saette.push({ a: [x, y, e.x2, e.y2], t: 20, c: T, w: -1 }); this.play('nature/vine-whip', x, 0, { dir: d, at: 400 }); this.play('nature/root-snare', e.x2, 0); break;
      case 'mezzaluna0': this.play('melee/scythe-reap', x + d * 30, y - 40, { mid: true, dir: d, tinta: T, tra: 9 }); break;
      case 'iai1': this.play('arcane/mana-burst', x, y - 90, { mid: true, tinta: T, vel: 1.4 }); break;
      case 'iai2': C.via = 20; this.play('melee/spin-slash', e.x2, e.y2 - 80, { mid: true, tinta: T }); this.play('melee/heavy-cleave', e.x2, e.y2, { dir: d, tinta: T }); this.nero = this.gusti.lampi ? 6 : 0; this.neroC = T[2]; this.scossa(0.6); break;
      case 'onda0': this.play('water/geyser', x + d * 40, 0, { at: 150 }); break;
      case 'presa1': this.play('impacts/shield-block', o.x, o.y - 100, { mid: true, tinta: T }); break;
      case 'presa2': this.play('impacts/ground-slam', x, 0); this.play('explosions/big-explosion', x, 0); this.play('explosions/dirt-explosion', x, 0); this.scossa(1); this.botta = 9; break;
      case 'carica1': C.via = 44; this.play('status/rage', x, y, { loop: 40, seg: () => [f.x, f.y], tinta: T }); this.play('explosions/dirt-explosion', x - d * 30, y); break;
      case 'artiglio1': this.play('shadow/black-hole', x, y, { mid: true, loop: 28, tinta: T, seg: () => [f.x + d * 84, f.y - 112] }); break;
      case 'artiglio2': this.play('explosions/plasma-explosion', x, y, { mid: true, tinta: T }); this.play('shadow/dark-explosion', x, y + 90, { at: 380, tinta: T }); this.scossa(0.6); break;
      case 'meteore0': this.play('shadow/void-orb', x, y - 190, { mid: true, loop: 40, tinta: T }); break;
      case 'lupo0': case 'falco0': this.play('spawn/soul-rise', x, y, { tinta: T, back: true }); break;
      case 'lupo1': this.play('spawn/poof', x, y - 40, { mid: true, tinta: T }); this.play('explosions/dirt-explosion', x, 0); this.scossa(0.25); break;
      case 'fili0': case 'marionetta0': this.play('arcane/magic-circle-cast', x, y, { tinta: T, back: true, vel: 1.4 }); break;
      case 'fili1': for (const q of [-34, -12, 12, 34]) this.saette.push({ a: [x, y, e.x2, e.y2 + q], t: 28, c: T, w: -1.4 }); this.play('nature/root-snare', e.x2, e.y2 + 110, { tinta: T }); break;
      case 'fili2': this.saette.push({ a: [x - 20, -560, x, y - 60], t: 12, c: T, w: -2 }, { a: [x + 20, -560, x, y - 60], t: 12, c: T, w: -2 }); this.play('impacts/ground-slam', x, 0); this.scossa(0.5); break;
      case 'pugnosabbia1': this.play('nature/quake', x, 0, { tinta: T }); this.polvere(x, 0, 14, 5, d); this.scossa(0.3); break;
      case 'miraggio1': this.play('nature/tornado', x, y, { tinta: T, loop: 22, back: true }); this.polvere(x, y, 16, 6, d); C.via = 20; break;
      case 'accordo0': this.play('lightning/charge-up', x, y, { tinta: T, vel: 2.2 }); break;
      case 'assolo1': case 'assolo2': this.onde.push({ x, y: y - 100, t: 0, l: 20, r: 170, T }); this.play('arcane/mana-burst', x, y - 100, { mid: true, tinta: T }); this.scossa(0.3); break;
      case 'assolo3': for (const q of [0, 6, 12]) this.onde.push({ x, y: y - 100, t: -q, l: 24, r: 230, T }); this.play('explosions/plasma-explosion', x, y - 100, { mid: true, tinta: T }); this.play('lightning/thunderclap', x, y, { tinta: T }); this.scossa(0.7); this.botta = 6; break;
      case 'rallenta0': case 'riavvolgi1': this.play('arcane/magic-circle-cast', x, y, { tinta: T, back: true }); if (e.n) C.via = 24; break;
      case 'riavvolgi2': this.play('arcane/portal', x, y - 90, { mid: true, loop: 24, back: true, tinta: T }); this.play('arcane/mana-burst', x, y - 90, { mid: true, tinta: T }); this.onde.push({ x, y: y - 90, t: 0, l: 22, r: 190, T }); break;
      case 'raffica1': C.via = 40; this.play('status/rage', x, y, { loop: 40, seg: () => [f.x, f.y], tinta: T }); break;
      case 'pestata1': C.via = 40; this.play('impacts/heavy-landing', x, y); break;
      case 'pestata2': this.play('impacts/ground-slam', x, 0); this.scoppio(el, x, y - 30, 0, d, true); this.polvere(x, 0, 24, 8); this.scossa(0.8); this.botta = 7; break;
      case 'sfera0': this.play('arcane/mana-burst', x, y, { mid: true, seg: mano, tinta: T }); break;
      case 'scia1': C.via = 22; this.polvere(x, y, 14, 6, -d); this.play('spawn/poof', x, y - 80, { mid: true, tinta: T }); break;
      case 'scia2': this.saette.push({ a: [x - 190, y - 40, x + 190, y - 150], t: 16, c: T, w: -3 }); this.scoppio(el, x, y - 90, y, d, true); this.scossa(0.5); break;
      case 'muro0': this.play('lightning/charge-up', x, y, { tinta: T, vel: 2 }); break;
      case 'muro1': this.play('explosions/dirt-explosion', x, 0, { tinta: T }); this.scossa(0.4); break;
    }
  }
  private cosa(e: Extract<Ev, { t: 'ent' }>) {
    const T = ELEM[e.el], k = e.k + '-' + e.what;
    switch (k) {
      case 'lancia-via': case 'lanciona-via': case 'kunai-via': this.play('impacts/hit-spark', e.x, e.y, { mid: true, tinta: T }); break;
      case 'kunai-fine': this.spruzzo(e.x, e.y, 6, ['#ffffff', '#c3ccda', '#5d5470'], 5); break;
      case 'lancia-fine': case 'lanciona-fine': this.play('ice/snowflake-burst', e.x, e.y, { mid: true }); this.spruzzo(e.x, e.y, 16, T, 6, { s: 2 }); break;
      case 'mezzaluna-fine': this.play('melee/double-slash', e.x, e.y, { mid: true }); break;
      case 'roccia-fine': this.play('explosions/dirt-explosion', e.x, 0); break;
      case 'onda-fine': this.play('water/splash', e.x, 0); break;
      case 'tornado-fine': this.play('spawn/poof', e.x, e.y - 90, { mid: true, tinta: T }); break;
      case 'bolla-fine': this.play('water/splash', e.x, e.y + 40); break;
      case 'fiore-via': this.play('ice/frost-nova', e.x, 0); break;
      case 'fiore-fine': this.play('ice/ice-spikes', e.x, 0, { at: 250 }); this.play('ice/ice-spikes', e.x, 0, { at: 250, dir: -1 }); this.scossa(0.4); break;
      case 'spore-colpo': this.play('nature/spore-burst', e.x, 0, { at: 480 }); break;
      case 'nera-fine': this.play('explosions/plasma-explosion', e.x, e.y - 30, { mid: true, tinta: T }); this.play('explosions/dirt-explosion', e.x, 0); this.scossa(0.5); break;
      case 'meteora-fine': this.play('explosions/big-explosion', e.x, 0); this.spruzzo(e.x, -10, 26, ELEM.fuoco, 10, { a: -Math.PI / 2, ap: 2.6, s: 2 }); this.scossa(0.6); break;
      case 'ghiacciolo-fine': this.play('ice/ice-shatter', e.x, 0, { at: 780 }); this.spruzzo(e.x, -20, 14, T, 7, { s: 2, a: -Math.PI / 2, ap: 2.4 }); this.scossa(0.25); break;
      case 'a_fulmine-via': this.cade('lightning/lightning-strike', e.x, 0, 66); this.play('lightning/storm-cloud', e.x, -250, { loop: 100, back: true }); break;
      case 'a_fulmine-colpo': this.play('lightning/thunderclap', e.x, 0); this.scossa(0.6); this.lampo(0.4); break;
      case 'a_geyser-via': this.cade('fire/flame-pillar', e.x, 0, 62); break;
      case 'a_geyser-colpo': this.play('explosions/big-explosion', e.x, 0, { back: true }); this.spruzzo(e.x, -20, 40, ELEM.fuoco, 13, { a: -Math.PI / 2, ap: 0.8, s: 2, l: 46 }); this.scossa(0.6); break;
      case 'a_fauci-via': this.cade('nature/thorns', e.x - 34, 0, 62); this.cade('nature/thorns', e.x + 34, 0, 62, { dir: -1 }); break;
      case 'a_fauci-colpo': this.play('nature/root-snare', e.x, 0, { at: 500 }); this.spruzzo(e.x, -20, 26, ELEM.veleno, 8, { a: -Math.PI / 2, ap: 2, s: 2 }); this.scossa(0.4); break;
      case 'a_trave-colpo': this.scossa(0.3); break;
      case 'lupo-fine': case 'falco-fine': this.play('spawn/disintegrate', e.x, e.y - 30, { mid: true, tinta: T }); break;
      case 'falco-colpo': this.play('melee/thrust', e.x, e.y, { mid: true, tinta: T }); break;
      case 'marionetta-via': break;
      case 'marionetta-colpo': this.play('impacts/heavy-landing', e.x, 0); this.play('melee/spin-slash', e.x, -90, { mid: true, tinta: T }); this.scossa(0.3); break;
      case 'marionetta-fine': this.play('spawn/poof', e.x, -100, { mid: true, tinta: T }); break;
      case 'sabbione-colpo': this.play('explosions/dirt-explosion', e.x, 0, { tinta: T }); this.play('impacts/ground-slam', e.x, 0); this.spruzzo(e.x, -20, 26, T, 12, { a: -Math.PI / 2, ap: 1.2, s: 2 }); this.scossa(0.6); break;
      case 'miraggio-fine': this.play('explosions/dirt-explosion', e.x, e.y, { tinta: T }); this.spruzzo(e.x, e.y - 90, 40, T, 9, { s: 2, r: 90 }); this.scossa(0.35); break;
      case 'suono-fine': this.scoppio('suono', e.x, e.y, 0, 1, false); break;
      case 'sfera-fine': this.scoppio(e.el, e.x, e.y, 0, 1, true); this.scossa(0.35); break;
      case 'lancetta-fine': this.scoppio('tempo', e.x, e.y, 0, 1, false); break;
      case 'muro-fine': this.play('ice/ice-shatter', e.x, 0, { at: 780, tinta: T }); this.spruzzo(e.x, -90, 22, T, 7, { s: 2, r: 60 }); break;
      case 'getto-fine': this.frana(e.x, e.y, 9, Math.sign(-e.x) || 1); this.play('explosions/dirt-explosion', e.x, 0); this.scossa(0.4); break;
      case 'aiuto-via': this.play('spawn/poof', e.x, -80, { mid: true, tinta: T }); break;
      case 'ogg-colpo': this.polvere(e.x, 0, 14, 4); this.scossa(0.15); break;
      case 'masso-fine': this.play('explosions/dirt-explosion', e.x, 0); this.scoppio(e.el, e.x, -30, 0, 1, false); this.scossa(0.4); break;
      case 'arma-via': break;
      case 'arma-colpo': this.polvere(e.x, e.y, 8); this.spruzzo(e.x, e.y - 6, 8, ELEM.oro, 5, { up: 2 }); break;
    }
  }
  /** la messa in scena di ogni suprema, fotogramma per fotogramma */
  private suprema(id: FighterId, t: number, f: Fr, o: Fr) {
    const T = ELEM[this.f.def(f.i).elem], x = o.x, d = f.dir, H = SUPERS[id].hits, ultimo = H[H.length - 1][0], ogni = (a: number, b: number, n: number) => t >= a && t < b && (t - a) % n === 0;
    switch (id) {
      case 'kael':
        if (t === 4) this.play('fire/fire-tornado', f.x, 0, { loop: 44 }); if (t === 40) { this.play('explosions/big-explosion', f.x, 0, { back: true }); this.scossa(0.5); }
        if (ogni(62, 110, 12)) this.play('explosions/big-explosion', x + rr(-50, 50), rr(-60, 0)); this.cadeA(t, ultimo, 'fire/meteor', x, T, true); if (t === ultimo) { this.play('explosions/nuke', x, 0, { at: 260 }); this.play('fire/flame-pillar', x - 80, 0, { at: 200 }); this.play('fire/flame-pillar', x + 80, 0, { at: 200 }); } break;
      case 'nyx':
        if (t === 10) { this.play('explosions/smoke-bomb', f.x, 0); this.play('shadow/shadow-tendrils', x, 0); } if (ogni(26, 92, 5)) { const k = R(); this.play(k < 0.4 ? 'melee/claw-swipe' : k < 0.7 ? 'melee/double-slash' : 'melee/dagger-flurry', x + rr(-40, 40), -100 + rr(-50, 40), { mid: true, dir: R() < 0.5 ? 1 : -1, tinta: T }); this.saette.push({ a: [x - 150, rr(-190, -20), x + 150, rr(-190, -20)], t: 6, c: T, w: -2 }); }
        if (t === 96) this.play('spawn/poof', f.x, -90, { mid: true, tinta: ['#cdb4ff', '#5a2f9a', '#1a0d38'] }); if (t === ultimo) { this.play('shadow/dark-explosion', x, 0, { at: 400 }); this.play('melee/scythe-reap', x, -80, { mid: true, tinta: T }); this.nero = this.gusti.lampi ? 8 : 0; this.neroC = '#33106b'; } break;
      case 'boro':
        if (t === 22) { this.play('impacts/ground-slam', f.x, 0); this.play('nature/quake', f.x, 0); this.scossa(0.8); } if (ogni(30, 90, 6)) { this.spruzzo(x + rr(-160, 160), -4, 4, T, 4, { up: 4, s: 2 }); this.scossa(0.08); }
        if (t === ultimo) { this.play('impacts/ground-slam', x, 0); this.play('explosions/dirt-explosion', x, 0); for (const q of [-110, -56, 56, 110]) this.play('nature/earth-spike', x + q, 0, { at: 260, dir: Math.sign(q) }); this.play('nature/quake', x, 0); } break;
      case 'vesna':
        if (t === 6) { this.play('ice/blizzard-vortex', x, 0, { loop: 134 }); this.play('ice/blizzard-vortex', x - 90, 0, { loop: 130, dir: -1 }); this.play('ice/blizzard-vortex', x + 90, 0, { loop: 130 }); } if (ogni(20, 120, 12)) this.cade('ice/icicle-fall', x + rr(-150, 150), 0, 26); if (ogni(40, 90, 12)) this.play('ice/ice-spikes', x + rr(-30, 30), 0, { dir: R() < 0.5 ? 1 : -1 });
        if (t === 96) { this.play('ice/frost-nova', x, 0); this.play('ice/ice-crystal', x, 0, { loop: 44 }); } if (t === ultimo) { this.play('ice/ice-shatter', x, 0, { at: 780 }); this.play('ice/frost-nova', x, 0); for (const q of [-90, 90]) this.play('ice/ice-spikes', x + q, 0, { dir: Math.sign(q), at: 200 }); } break;
      case 'volt':
        if (t === 2) { this.play('lightning/storm-cloud', x, -300, { loop: 150, back: true }); this.play('lightning/storm-cloud', x - 190, -330, { loop: 150, back: true }); this.play('lightning/storm-cloud', x + 190, -330, { loop: 150, back: true }); this.play('lightning/ball-lightning', f.x, -230, { loop: 120, mid: true, tinta: T }); }
        for (const [h] of H) if (t === h - 24) this.cade('lightning/lightning-strike', x + (h === ultimo ? 0 : rr(-50, 50)), 0, 24, { tinta: h === ultimo ? undefined : T }); if (H.some(([h]) => h === t)) { this.saette.push({ a: [x + rr(-60, 60), -560, x, -60], t: 8, c: T, w: t === ultimo ? 4 : 2 }); this.lampo(t === ultimo ? 0.7 : 0); this.play('lightning/zap-hit', x, -90, { mid: true }); }
        if (t === ultimo) { this.play('lightning/thunderclap', x, 0, { tinta: T }); for (const q of [-120, 120]) this.saette.push({ a: [x + q, -560, x + q * 0.6, 0], t: 12, c: T, w: 3 }); this.play('scifi/emp-blast', x, 0, { at: 700, tinta: T }); } break;
      case 'oryn':
        if (t === 4) { this.play('nature/leaf-storm', f.x, 0, { loop: 80, tinta: T }); this.play('holy/sunburst', f.x, -100, { loop: 60, mid: true, back: true, tinta: ['#ffffff', '#ffe9a0', '#e0a030'] }); } if (t === 62) { this.play('nature/tornado', x, 0, { loop: 60, tinta: T }); } if (H.some(([h]) => h === t)) { this.play('melee/spin-slash', x, -90, { mid: true, tinta: T }); this.play('arcane/mana-burst', x, -100, { mid: true, tinta: T }); } if (t === ultimo) { this.play('explosions/plasma-explosion', x, -100, { mid: true, tinta: T }); this.polvere(x, 0, 40, 9); } break;
      case 'mirta':
        if (t === 18) { this.play('nature/quake', x, 0, { tinta: T }); this.play('nature/leaf-storm', x, 0, { loop: 120 }); } if (ogni(30, 96, 11)) this.play('nature/thorns', x + rr(-90, 90), 0, { dir: R() < 0.5 ? 1 : -1, at: 200 }); if (t === 34) { this.play('nature/root-snare', x, 0, { vel: 0.7 }); } if (ogni(40, 100, 16)) this.play('nature/vine-whip', x + (R() < 0.5 ? -90 : 90), 0, { dir: R() < 0.5 ? 1 : -1, at: 300 }); this.cadeA(t, ultimo, 'nature/spore-burst', x, undefined, false); if (t === ultimo) { this.play('nature/earth-spike', x, 0, { at: 300, tinta: T }); this.play('nature/acid-splash', x, 0); this.play('nature/poison-cloud', x, 0, { loop: 70 }); } break;
      case 'kenji':
        if (H.slice(0, 3).some(([h]) => h === t)) { this.play('melee/spin-slash', x, -90, { mid: true, tinta: T }); this.play('melee/double-slash', x, -100, { mid: true, dir: t % 4 ? 1 : -1 }); this.saette.push({ a: [x - 260, rr(-170, -40), x + 260, rr(-170, -40)], t: 10, c: T, w: -2 }); } if (t === ultimo) { this.nero = this.gusti.lampi ? 14 : 0; this.neroC = '#7d0a22'; this.play('melee/scythe-reap', x, -90, { mid: true, dir: d, tinta: T }); this.play('melee/heavy-cleave', x, 0, { dir: d, tinta: T }); this.saette.push({ a: [x - 420, -20, x + 420, -200], t: 22, c: T, w: -4 }); this.spruzzo(x, -100, 60, T, 14, { s: 2, a: -0.5, ap: 1 }); } break;
      case 'marea':
        if (t === 8) this.play('water/water-orb', f.x, -190, { mid: true, loop: 50 }); if (ogni(30, 100, 10)) this.play('water/splash', x + rr(-140, 140), 0); if (t === 48 || t === 62 || t === 76) this.play('water/geyser', x + (t - 62) * 6, 0, { at: 150 }); this.cadeA(t, ultimo, 'water/wave-crash', x - 40 * d, undefined, false, d); if (t === ultimo) { this.play('water/geyser', x, 0, { at: 250 }); for (const q of [-90, 90]) this.play('water/geyser', x + q, 0, { at: 200 }); this.spruzzo(x, -60, 70, T, 13, { s: 2, a: -Math.PI / 2, ap: 2.6, l: 50 }); } break;
      case 'toro':
        if (t === 4) { this.play('holy/holy-pillar', f.x, 0, { tinta: T }); this.play('status/rage', f.x, 0, { loop: 40, tinta: T }); } if (t === 40) this.corpi[f.i as 0].via = 24; if (H.slice(0, 2).some(([h]) => h === t)) this.play('explosions/big-explosion', x, 0, { tinta: T }); if (t === 90) this.play('holy/sunburst', x, -230, { mid: true, loop: 36, back: true, tinta: T }); if (t === ultimo) { this.play('explosions/nuke', x, 0, { at: 260, tinta: T }); this.play('impacts/ground-slam', x, 0); for (const q of [-130, 130]) this.play('explosions/firework-burst', x + q, -60, { tinta: T }); } break;
      case 'azrak':
        if (t === 4) { this.play('shadow/eclipse', x, -330, { mid: true, loop: 180, back: true, tinta: T }); this.play('shadow/grasping-hands', x, 0); } if (t === 40) this.play('shadow/black-hole', x, -170, { mid: true, loop: 100, back: true, tinta: T }); if (ogni(60, 118, 14)) { this.play('explosions/plasma-explosion', x + rr(-60, 60), -150 + rr(-50, 50), { mid: true, tinta: T }); this.play('shadow/necro-skulls', x, 0, { loop: 20 }); } if (t === ultimo - 60) this.play('explosions/implosion', x, -150, { mid: true }); if (t === ultimo) { this.play('explosions/nuke', x, 0, { at: 260, tinta: T }); this.play('shadow/dark-explosion', x, 0, { at: 400, tinta: T }); } break;
      case 'zaira':
        if (t === 4) { this.play('arcane/magic-circle-cast', f.x, 0, { tinta: T, back: true }); this.play('spawn/soul-rise', f.x, 0, { tinta: T }); this.play('spawn/soul-rise', f.x - 90 * d, 0, { tinta: T, tra: 8 }); }
        if (H.slice(0, 4).some(([h]) => h === t)) { this.play('melee/claw-swipe', x, -100, { mid: true, dir: t % 4 ? 1 : -1, tinta: T }); this.polvere(x, 0, 12, 7, d); } if (ogni(30, 120, 5)) this.polvere(x + rr(-240, 240), 0, 3, 5, d);
        if (t === 112) { this.play('explosions/implosion', x, -110, { mid: true, tinta: T }); this.scossa(0.4); } if (t === ultimo) { this.play('melee/claw-swipe', x - 40, -150, { mid: true, dir: 1, tinta: T }); this.play('melee/claw-swipe', x + 40, -80, { mid: true, dir: -1, tinta: T }); this.play('explosions/nuke', x, 0, { at: 260, tinta: T }); this.play('impacts/ground-slam', x, 0); } break;
      case 'fosco':
        if (t === 6) { this.play('shadow/grasping-hands', x, 0, { tinta: T }); this.play('arcane/magic-circle-cast', x, 0, { tinta: T, back: true }); }
        if (ogni(26, 118, 5)) this.saette.push({ a: [x + rr(-240, 240), -560, x + rr(-26, 26), o.y - rr(20, 170)], t: 24, c: T, w: -1.2 }); if (H.slice(0, 5).some(([h]) => h === t)) { this.play('melee/dagger-flurry', x, o.y - 100, { mid: true, dir: t % 4 ? 1 : -1, tinta: T }); this.saette.push({ a: [x - 260, rr(-210, -40), x + 260, rr(-210, -40)], t: 9, c: T, w: -2 }); }
        if (t === ultimo) { this.nero = this.gusti.lampi ? 8 : 0; this.neroC = T[2]; for (let i = 0; i < 6; i++) this.saette.push({ a: [x + (i - 2.5) * 90, -560, x, -80], t: 14, c: T, w: -2.4 }); this.play('melee/scythe-reap', x, -90, { mid: true, dir: d, tinta: T }); this.play('shadow/dark-explosion', x, 0, { at: 400, tinta: T }); } break;
      case 'sahir':
        if (t === 4) { this.play('nature/quake', f.x, 0, { tinta: T }); this.play('nature/tornado', f.x, 0, { loop: 40, tinta: T }); } if (t === 34) { for (const q of [-150, 0, 150]) this.play('nature/tornado', x + q, 0, { loop: 92, tinta: T, dir: Math.sign(q) || 1, back: q !== 0 }); }
        if (ogni(20, 128, 2)) this.spruzzo(x - 460 * d, rr(-330, -10), 3, T, 17, { a: d > 0 ? 0 : Math.PI, ap: 0.2, g: 0, dr: 0.99, l: 46, s: 2, rim: false }); if (H.slice(0, 5).some(([h]) => h === t)) this.play('explosions/dirt-explosion', x + rr(-50, 50), 0, { tinta: T });
        if (t === ultimo) { this.play('explosions/nuke', x, 0, { at: 260, tinta: T }); for (const q of [-100, 100]) this.play('nature/earth-spike', x + q, 0, { at: 260, dir: Math.sign(q), tinta: T }); this.play('impacts/ground-slam', x, 0); } break;
      case 'dissa':
        if (t === 2) { this.play('lightning/ball-lightning', f.x, -120, { mid: true, loop: 40, tinta: T }); for (const q of [-260, 260]) this.play('holy/holy-pillar', x + q, 0, { tinta: q < 0 ? T : ELEM.fulmine, back: true }); }
        if (ogni(24, 130, 14)) { const q = rr(-220, 220); this.play('explosions/firework-burst', x + q, -190, { back: true, tinta: [T, ELEM.fulmine, ELEM.vento][(t >> 2) % 3] }); } if (H.some(([h]) => h === t)) { for (const q of [0, 5]) this.onde.push({ x: f.x + 60 * d, y: -110, t: -q, l: 22, r: 380, T }); this.play('arcane/mana-burst', x, -100, { mid: true, tinta: T }); }
        if (t === ultimo) { this.play('explosions/nuke', x, 0, { at: 260, tinta: T }); for (const q of [0, 5, 10, 15]) this.onde.push({ x, y: -110, t: -q, l: 30, r: 460, T }); this.play('lightning/thunderclap', x, 0, { tinta: T }); } break;
      case 'ora':
        if (t === 4) { this.play('arcane/magic-circle-cast', x, 0, { tinta: T, back: true }); this.play('arcane/portal', f.x, -110, { mid: true, loop: 60, back: true, tinta: T }); } if (ogni(40, 130, 6)) { const a = R() * TAU; this.saette.push({ a: [x + Math.cos(a) * 280, -130 + Math.sin(a) * 180, x - Math.cos(a) * 60, -130 - Math.sin(a) * 60], t: 9, c: T, w: -1.6 }); }
        if (H.slice(0, 5).some(([h]) => h === t)) this.onde.push({ x, y: -120, t: 0, l: 18, r: 170, T }); if (t === 126) this.play('explosions/implosion', x, -120, { mid: true, tinta: T }); if (t === ultimo) { this.play('ice/ice-shatter', x, 0, { at: 780, tinta: T }); this.play('explosions/plasma-explosion', x, -110, { mid: true, tinta: T }); for (const q of [0, 6, 12]) this.onde.push({ x, y: -120, t: -q, l: 26, r: 330, T }); this.play('scifi/emp-blast', x, 0, { at: 700, tinta: T }); } break;
    }
  }
  private onde: { x: number; y: number; t: number; l: number; r: number; T: Tinta }[] = [];
  /** i colpi del finale: ogni botta ha il suo effetto, l'ultima è la firma del lottatore */
  private colpoFinale(e: Extract<Ev, { t: 'fin' }>) {
    const s = this.f.s, f = s.f[e.who], o = s.f[1 - e.who], d = this.f.def(e.who), T = ELEM[d.elem], x = e.x, y = e.y, id = supDi(d), C = this.corpi[e.who]; this.inSup = true;
    const p = (n: FxName, X = x, Y = 0, q: Parameters<Stage['play']>[3] = {}) => this.play(n, X, Y, { tinta: T, ...q });
    if (e.n === -1) { p('lightning/charge-up', f.x, 0, { vel: 1.5 }); p('arcane/mana-burst', f.x, -110, { mid: true, back: true }); this.scossa(0.4); this.botta = 6; }
    else if (e.n === 20) { this.ombra(e.who as 0); this.play('spawn/poof', x, y - 90, { mid: true, tinta: T }); }
    else if (e.n === 21) { C.via = 26; this.polvere(x, y, 16, 7, -f.dir); }
    else if (e.n === 9) {
      this.nero = this.gusti.lampi ? 10 : 0; this.neroC = T[2]; this.scossa(1); this.botta = 14; this.ferita(this.corpi[o.i as 0], 18); this.spruzzo(x, y, 54, T, 14, { s: 2 }); p('impacts/crit-hit', x, y, { mid: true });
      switch (id) {
        case 'kael': p('explosions/nuke', x, 0, { at: 260, tinta: undefined }); for (const q of [-90, 90]) p('fire/flame-pillar', x + q, 0, { at: 200, tinta: undefined }); break;
        case 'nyx': for (let i = 0; i < 7; i++) this.saette.push({ a: [x - 240, rr(-230, 0), x + 240, rr(-230, 0)], t: 10 + i * 2, c: T, w: -2.4 }); p('shadow/dark-explosion', x, 0, { at: 400 }); break;
        case 'boro': p('impacts/ground-slam', x, 0, { tinta: undefined }); for (const q of [-120, -60, 60, 120]) p('nature/earth-spike', x + q, 0, { at: 260, dir: Math.sign(q) }); p('explosions/dirt-explosion'); break;
        case 'vesna': p('ice/ice-shatter', x, 0, { at: 780, tinta: undefined }); p('ice/frost-nova', x, 0, { tinta: undefined }); for (const q of [-90, 90]) p('ice/ice-spikes', x + q, 0, { at: 200, dir: Math.sign(q), tinta: undefined }); break;
        case 'volt': for (const q of [-130, 0, 130]) this.saette.push({ a: [x + q, -600, x + q * 0.2, -40], t: 16, c: T, w: 4 }); p('lightning/thunderclap'); p('scifi/emp-blast', x, 0, { at: 700 }); break;
        case 'oryn': p('nature/tornado', x, 0, { loop: 40 }); p('explosions/plasma-explosion', x, -100, { mid: true }); for (const q of [0, 6]) this.onde.push({ x, y: -100, t: -q, l: 26, r: 320, T }); break;
        case 'mirta': p('nature/thorns', x - 60, 0, { at: 200 }); p('nature/thorns', x + 60, 0, { at: 200, dir: -1 }); p('nature/spore-burst', x, 0, { at: 480 }); p('nature/earth-spike', x, 0, { at: 260 }); break;
        case 'kenji': this.saette.push({ a: [x - 460, -30, x + 460, -210], t: 26, c: T, w: -5 }); p('melee/heavy-cleave', x, 0, { dir: f.dir }); p('melee/scythe-reap', x, -90, { mid: true, dir: f.dir }); break;
        case 'marea': p('water/wave-crash', x - 60 * f.dir, 0, { dir: f.dir, tinta: undefined }); for (const q of [-90, 0, 90]) p('water/geyser', x + q, 0, { at: 220, tinta: undefined }); break;
        case 'toro': p('explosions/nuke', x, 0, { at: 260 }); for (const q of [-140, 140]) p('explosions/firework-burst', x + q, -60); p('impacts/ground-slam', x, 0, { tinta: undefined }); break;
        case 'azrak': p('explosions/plasma-explosion', x, -110, { mid: true }); p('explosions/nuke', x, 0, { at: 260 }); p('shadow/necro-skulls', x, 0, { loop: 30 }); break;
        case 'zaira': for (const q of [-1, 1]) { p('melee/claw-swipe', x + q * 34, -110 + q * 30, { mid: true, dir: q }); p('spawn/soul-rise', x + q * 90, 0); } p('impacts/ground-slam', x, 0, { tinta: undefined }); break;
        case 'fosco': for (let i = 0; i < 6; i++) this.saette.push({ a: [x + (i - 2.5) * 80, -600, x, -70], t: 16, c: T, w: -2.4 }); p('melee/scythe-reap', x, -90, { mid: true }); p('impacts/ground-slam', x, 0, { tinta: undefined }); break;
        case 'sahir': p('explosions/dirt-explosion', x - 40); p('explosions/dirt-explosion', x + 40, 0, { dir: -1 }); p('nature/quake'); for (const q of [-70, 70]) p('nature/earth-spike', x + q, 0, { at: 260, dir: Math.sign(q) }); break;
        case 'dissa': for (const q of [0, 5, 10, 15]) this.onde.push({ x, y: -100, t: -q, l: 28, r: 400, T }); p('explosions/nuke', x, 0, { at: 260 }); for (const q of [-130, 130]) p('explosions/firework-burst', x + q, -90, { tinta: ELEM.fulmine }); break;
        case 'ora': p('ice/ice-shatter', x, 0, { at: 780 }); p('explosions/plasma-explosion', x, -110, { mid: true }); for (const q of [0, 7, 14]) this.onde.push({ x, y: -110, t: -q, l: 24, r: 300, T }); break;
      }
    } else { this.ferita(this.corpi[o.i as 0], 8); this.scoppio(d.elem, x, y, o.y, f.dir, e.n % 2 === 0); p('impacts/crit-hit', x + rr(-20, 20), y + rr(-30, 30), { mid: true }); this.spruzzo(x, y, 14, T, 8); this.scossa(0.4); this.botta = 4; }
    this.inSup = false;
  }
  /** quello che accompagna il finale fra un colpo e l'altro */
  private finale(id: FighterId, t: number, f: Fr, o: Fr) {
    const T = ELEM[this.f.def(f.i).elem], x = o.x, ultimo = FINALI[id].colpi.at(-1)!, ogni = (a: number, b: number, n: number) => t >= a && t < b && (t - a) % n === 0; this.inSup = true;
    if (t === 2 && !['nyx', 'kenji'].includes(id)) this.play('status/rage', f.x, f.y, { loop: 40, seg: () => [f.x, f.y], tinta: T });
    switch (id) {
      case 'kael': if (t === 50) this.play('fire/fire-tornado', x, 0, { loop: 44 }); if (t === 80) this.play('fire/fireball', f.x, f.y, { dir: 1, loop: 20, mid: true, seg: () => [f.x, f.y - 40] }); break;
      case 'nyx': case 'kenji': if (ogni(ultimo - 34, ultimo, 9)) this.saette.push({ a: [x - 260, rr(-200, -20), x + 260, rr(-200, -20)], t: 7, c: T, w: -2 }); break;
      case 'boro': if (t === 62) this.play('nature/quake', x, 0); break;
      case 'vesna': if (t === 12) this.play('ice/blizzard-vortex', x, 0, { loop: 80 }); if (t === 44) this.play('ice/ice-crystal', x, 0, { loop: 52 }); break;
      case 'volt': if (t === 6) this.play('lightning/storm-cloud', x, -330, { loop: 100, back: true }); if (ogni(34, 96, 8)) this.saette.push({ a: [x + rr(-90, 90), -560, x, o.y - 80], t: 6, c: T, w: 2 }); break;
      case 'oryn': if (t === 6) this.play('nature/leaf-storm', x, 0, { loop: 90, tinta: T }); break;
      case 'mirta': if (t === 30) this.play('nature/root-snare', x, 0, { vel: 0.6 }); if (ogni(24, 96, 12)) this.play('nature/vine-whip', x + (t % 24 ? -90 : 90), 0, { dir: t % 24 ? 1 : -1, at: 300 }); break;
      case 'marea': if (t === 22) this.play('water/water-orb', x, o.y - 90, { mid: true, loop: 76, seg: () => [o.x, o.y - 90] }); break;
      case 'azrak': if (t === 26) this.play('shadow/black-hole', x, -230, { mid: true, loop: 80, back: true, tinta: T }); if (t === 6) this.play('shadow/grasping-hands', x, 0); break;
      case 'zaira': if (t === 20) for (const q of [-120, 120]) this.play('spawn/soul-rise', x + q, 0, { tinta: T }); break;
      case 'fosco': if (ogni(14, 92, 7)) this.saette.push({ a: [x + rr(-160, 160), -560, x + rr(-24, 24), o.y - rr(30, 160)], t: 26, c: T, w: -1.2 }); break;
      case 'sahir': if (t === 60) this.play('nature/tornado', x, 0, { loop: 40, tinta: T }); break;
      case 'dissa': if (ogni(10, 96, 12)) this.onde.push({ x: f.x, y: f.y - 100, t: 0, l: 22, r: 260, T }); break;
      case 'ora': if (t === 10) this.play('arcane/magic-circle-cast', x, 0, { tinta: T, back: true, vel: 0.6 }); if (ogni(20, 96, 9)) this.onde.push({ x, y: -110, t: 0, l: 16, r: 150, T }); break;
      default: if (ogni(20, ultimo, 10)) this.spruzzo(x, o.y - 90, 8, T, 6, { s: 2 });
    }
    this.inSup = false;
  }
  private cadeA(t: number, colpo: number, n: FxName, x: number, tinta: Tinta | undefined, naturale: boolean, dir = 1) { const f = foglio(n, naturale ? undefined : tinta); if (f && t === Math.round(colpo - (f.con / 1000) * 60)) this.play(n, x, 0, { dir, tinta: naturale ? undefined : tinta }); }

  // ---------------------------------------------------------------- passo visivo (60 al secondo)
  passo(rate = 1) {
    const s = this.f.s; this.t++;
    this.trauma = Math.max(0, this.trauma - 0.028); if (this.botta > 0) this.botta--; if (this.nero > 0) this.nero--; this.bianco = Math.max(0, this.bianco - 0.07);
    for (const e of this.fx) { const pre = e.t; e.t += rate; if (e.t >= 0 && pre < 0) e.t = 0; }
    if (this.segno && ++this.segno.t > this.segno.via) this.segno = null;
    this.fx = this.fx.filter((e) => { if (e.t < 0) return true; if (e.loop) return e.t < e.loop; const g = foglio(e.n, e.tinta); return g ? e.at + ((e.t * e.vel) / 60) * 1000 < g.dur : e.t < 10; });
    for (const p of this.px) { p.t += rate; p.vx *= p.dr ** rate; p.vy = p.vy * p.dr ** rate + p.g * rate; p.x += p.vx * rate; p.y += p.vy * rate; if (p.rim && p.y > -2 && p.vy > 0) { p.y = -2; p.vy *= -0.45; p.vx *= 0.7; } }
    this.px = this.px.filter((p) => p.t < p.l);
    for (const z of this.tagli) if (this.f.s.stop <= 0 || z.t < 3) z.t += rate; this.tagli = this.tagli.filter((z) => z.t < z.l); for (const z of this.fessure) z.t += rate; this.fessure = this.fessure.filter((z) => z.t < 12);
    for (const q of this.saette) q.t -= rate; this.saette = this.saette.filter((q) => q.t > 0);
    if (s.sup) { if (s.sup.t !== this.supT) { this.supT = s.sup.t; if (s.sup.t >= 0) { this.inSup = true; this.suprema(supDi(this.f.def(s.sup.own)), s.sup.t, s.f[s.sup.own], this.f.nem(s.sup.own)); this.inSup = false; } } } else this.supT = -999;
    if (s.fin?.go) { if (s.fin.t !== this.finT) { this.finT = s.fin.t; this.finale(supDi(this.f.def(s.fin.own)), s.fin.t, s.f[s.fin.own], s.f[1 - s.fin.own]); } } else this.finT = -999;
    if (s.zona !== this.zona) { this.zona = s.zona; this.scene = sceneOf(this.f.o.arena, s.zona); this.fx = []; this.px = []; this.saette = []; this.detriti = []; this.extra.clear(); this.caduti = []; this.tenda = s.zona ? 18 : 0; if (s.zona) { this.cam.x = -this.buco * -300; this.scossa(0.6); } for (const C of this.corpi) { C.kp = ''; C.ombre = []; } }
    if (this.tenda > 0) this.tenda--; for (const k of [0, 1]) if (this.bl[k] > 0) this.bl[k]--; if (this.btr > 0) this.btr--;
    for (const o of this.onde) o.t += rate; this.onde = this.onde.filter((o) => o.t < o.l);
    for (const q of this.detriti) { q.t += rate; q.vy += 0.6 * rate; q.x += q.vx * rate; q.y += q.vy * rate; if (q.y > -12 && q.vy > 0) { q.y = -12; q.vy *= -0.4; q.vx *= 0.6; } } this.detriti = this.detriti.filter((q) => q.t < 70);
    for (const C of this.caduti) { C.rag!.step((x, y) => this.f.floorAt(x, y), -WALL + 8, WALL - 8, 0.62 * rate); C.via++; if (C.lampo > 0) C.lampo--; } this.caduti = this.caduti.filter((C) => C.via < 170);
    this.buio = lerp(this.buio, s.sup || s.fin?.go ? 0.62 : s.fin ? 0.4 : 0, 0.12);
    for (const i of [0, 1] as const) this.vesti(i, rate);
    for (const e of s.e) this.scia(e);
    // camera
    const [a, b] = s.f, ka = this.corpi[0].rag?.p.hip ?? a, kb = this.corpi[1].rag?.p.hip ?? b, asp = this.vw / this.vh;
    let need = (Math.abs(ka.x - kb.x) / U + (this.mano ? 160 : 132)) / asp, mx = (ka.x + kb.x) / 2, my = Math.min(ka.y, kb.y) * 0.45;
    need = Math.max(need, 148 + (-Math.min(a.y, b.y) / U) * 0.66);
    if (s.sup) { if (s.sup.t < 0) { need = 118; mx = s.f[s.sup.own].x; my = 0; } else need = Math.max(need, 190); }
    if (s.fin) { need = s.fin.go ? 158 : 164; mx = (a.x + b.x) / 2 + (this.mano && this.tasti && !s.fin.go ? (this.tasti[0] > 0.4 ? 1 : -1) * this.vw * U * 0.1 : 0); my = Math.min(a.y, b.y) * 0.5; }
    if (s.tr) { need = 170; mx = s.f[s.tr.who].x; }
    if (s.b && !(s.sup && s.sup.t < 0)) { const v = s.f.filter((q) => q.hp > 0), l = Math.min(...(v.length ? v : s.f).map((q) => q.x)) - 200, r = BX + 210 + (this.mano && this.tasti && this.tasti[0] > 0.4 ? 175 : 0); need = clamp((r - l) / U / asp, 218, 250); mx = r - (need * asp * U) / 2; my = 0; }
    if (this.zoomSu >= 0) { need = 116; mx = s.f[this.zoomSu].x + (this.lato ? this.cam.h * asp * U * 0.27 : 0); my = s.f[this.zoomSu].y * 0.8; }
    if (s.phase === 'entra' && s.round === 1 && s.pt < 130 && this.zoomSu < 0 && !s.b) { const c0 = s.pt < 62 ? a : b; need = 138; mx = c0.x; }
    if (this.guida && !s.sup && this.zoomSu < 0) need = Math.max(need, 196); // il riquadro della lezione sta sopra le teste
    if (this.mano && !s.sup && this.zoomSu < 0 && s.phase === 'lotta' && this.tasti && !s.b && !s.fin && !s.tr) mx += (this.tasti[0] > 0.4 ? 1 : -1) * this.vw * U * (this.guida ? 0.18 : 0.13); // i tasti coprono la destra
    need = clamp(need, 116, s.b ? 250 : 224); const v = (s.sup && s.sup.t < 0) || need > this.cam.h + 6 ? 0.15 : 0.075;
    this.cam.h = lerp(this.cam.h, need, v); this.cam.x = lerp(this.cam.x, mx, v * 1.4); this.cam.y = lerp(this.cam.y, my, v);
  }
  private vesti(i: 0 | 1, rate: number) {
    const f = this.f.s.f[i], s = this.f.s, d = this.f.def(i); if (this.corpi[i].m !== f.m) { this.corpi[i] = this.corpo(i); this.corpi[i].via = 20; } const C = this.corpi[i];
    if (C.lampo > 0) C.lampo--;
    if (C.rag && f.st !== 'ko') C.rag = null;
    if (C.rag) { C.rag.step((x, y) => this.f.floorAt(x, y), -WALL + 8, WALL - 8, 0.62 * rate); C.ox = C.rag.p.hip.x; C.oy = Math.min(0, C.rag.p.hip.y); }
    const tm = (f.st === 'atk' || f.st === 'airatk') && f.mv ? MOVES[f.mv].a : null, chi = f.st + f.clip + f.dir + f.mv + (tm ? (f.t >= tm[0] ? 'c' : f.t >= tm[0] - 3 ? 'b' : 'a') : ''), svelto = f.st === 'atk' || f.st === 'airatk' || f.st === 'cast' || f.st === 'dash' || f.st === 'volo' ? 3 + (this.lento >> 1) : 5 + this.lento, altro = this.corpi[1 - i];
    // la posa cambia a scatti, come i fotogrammi di uno sprite
    if (C.rag ? this.t - C.n >= 3 : chi !== C.chi || (this.t - C.n >= svelto && (altro.n !== this.t || this.t - C.n > svelto + 1))) { C.j = C.rag ? C.rag.joints(C.ox, C.oy) : this.f.joints(f); C.n = this.t; C.chi = chi; C.vivo = true; }
    if (!C.rag) { C.ox = f.x; C.oy = f.y; }
    const jj = C.j; C.W.step(jj, C.ox, C.oy, f.dir, this.scene.wind * 0.8, 0);
    // scie dei colpi e delle lame
    const m = f.mv ? MOVES[f.mv] : null, key = f.st + f.mv + f.chain;
    if (m && tm) {
      if (C.tk !== key || f.t < 2) { C.tr = []; C.tk = key; C.tf = -1; }
      if (f.t !== C.tf && f.t >= tm[0] - 4 && f.t <= tm[0] + 3) {
        C.tf = f.t; C.tr.push(this.f.tip(f, m.limb));
        if (f.t === tm[0]) { const calcio = m.limb[1] === 'n', g = f.y + C.j[calcio ? 'hip' : 'chest'].y; this.tagli.push({ p: C.tr, cx: f.x + C.j[calcio ? 'hip' : 'chest'].x * f.dir, cy: g, w: (m.limb === 'arma' ? (m.w === 'h' ? 17 : 13) : m.w === 'h' ? 25 : m.w === 'm' ? 19 : 12) * SCIA[d.id][0], t: 0, l: m.w === 'h' ? 22 : 16, n: s.n % 997, k: d.id, el: ELEM[d.elem], lama: m.limb === 'arma', i }); if (this.tagli.length > 3) this.tagli.shift(); if (f.y > -4 && m.w !== 'l') this.polvere(f.x - f.dir * 24, f.y, m.w === 'h' ? 5 : 3, 2.6, -f.dir); }
        if (f.t === tm[0] && m.w === 'h' && C.vivo) { this.ombra(i); C.ombre[C.ombre.length - 1].l = 6; }
      }
      // mentre si carica un colpo pesante, piccole scariche attorno ai piedi
      if (m.w === 'h' && f.t < tm[0] - 2 && f.t % 3 === 0) { const x = f.x + rr(-34, 34); this.spruzzo(x, f.y - 3, 1, ELEM[d.elem], 1.6, { r: 10, g: -0.16, l: 16, s: 1, rim: false, b: true }); }
    }
    if (C.via > 0 && --C.via % 4 === 0 && C.vivo) this.ombra(i);
    for (const o of C.ombre) o.t += rate; C.ombre = C.ombre.filter((o) => o.t < o.l);
    // stati che si vedono addosso
    const E = ELEM[d.elem], y = f.y - 90;
    if (f.burn > 0 && this.t % 2 === 0) this.spruzzo(f.x, y, 1, ELEM.fuoco, 1.4, { r: 110, g: -0.12, l: 24, s: 2, rim: false });
    if (f.poi > 0 && this.t % 5 === 0) this.spruzzo(f.x, y, 1, ELEM.veleno, 1, { r: 100, g: -0.06, l: 32, s: 1, rim: false });
    if (f.chill > 0 && this.t % 6 === 0) this.spruzzo(f.x, y, 1, ELEM.ghiaccio, 0.8, { r: 100, g: 0.03, l: 36, rim: false });
    if (f.arm > 0 && this.t % 6 === 0) this.spruzzo(f.x, y, 1, E, 1.2, { r: 100, g: 0.1, l: 26, s: 2 });
    if (f.fuT > 0 && this.t % 2 === 0) this.spruzzo(f.x, f.y - 60, 1, ['#fff1b8', '#ff5a2a', '#96101c'], 1.6, { r: 110, g: -0.2, l: 30, s: 2, rim: false, b: true }); if (f.fuT > 0 && this.t % 44 === 0) this.play('status/rage', f.x, f.y, { loop: 44, back: true, seg: () => [f.x, f.y], tinta: ['#fff1b8', '#ff5a2a', '#96101c'] });
    if (f.en >= 100 && s.phase === 'lotta' && this.t % 4 === 0) this.spruzzo(f.x, f.y - 10, 1, E, 0.8, { r: 80, g: -0.13, l: 40, s: 1, rim: false, b: true });
    if (f.st === 'cast' && this.t % 2 === 0 && f.t < 24) { const a = R() * TAU, q = 90; this.px.push({ x: f.x + Math.cos(a) * q, y: y + Math.sin(a) * q, vx: -Math.cos(a) * 5, vy: -Math.sin(a) * 5, g: 0, dr: 0.97, t: 0, l: 16, s: 1, c: E, b: false, rim: false }); }
    if (s.sup && s.sup.own === i && s.sup.t < 0) { const a = R() * TAU, q = 170; for (let n = 0; n < 2; n++) this.px.push({ x: f.x + Math.cos(a + n) * q, y: y + Math.sin(a + n) * q, vx: -Math.cos(a + n) * 8, vy: -Math.sin(a + n) * 8, g: 0, dr: 0.98, t: 0, l: 19, s: 2, c: E, b: false, rim: false }); }
  }
  private ombra(i: 0 | 1) {
    const C = this.corpi[i], [cv, c] = tela(N, N); c.drawImage(C.P.cv, 0, 0); c.globalCompositeOperation = 'source-in'; c.fillStyle = ELEM[C.d.elem][1]; c.fillRect(0, 0, N, N);
    C.ombre.push({ cv, x: C.ox, y: C.oy, t: 0, l: 18 });
  }
  private scia(e: Ent) {
    const T = ELEM[e.el]; if (this.f.s.stop > 0) return;
    if ((e.k === 'lupo' || e.k === 'falco') && e.t % 2 === 0) this.spruzzo(e.x - Math.sign(e.vx) * 50, e.y - 30, 2, T, 2, { l: 20, g: -0.05, r: 40, s: 2 });
    if (e.k === 'sfera' || e.k === 'lancetta') this.spruzzo(e.x, e.y, 1, T, 2, { l: 20, g: 0, r: 30, s: 2 });
    if (e.k === 'suono' && e.t % 9 === 0) this.onde.push({ x: e.x, y: e.y, t: 0, l: 12, r: e.r * 1.2, T });
    if (e.k === 'sabbione' && e.t < 26 && e.t % 2 === 0) this.spruzzo(e.x, -4, 3, T, 5, { a: -Math.PI / 2, ap: 1.2, r: 90, l: 26, s: 2 });
    if (e.k === 'masso') this.spruzzo(e.x, e.y - 20, 1, T, 2, { l: 24, g: -0.1, s: 2, rim: false });
    if (e.k === 'scossa' && e.t % 5 === 1) { this.play('nature/earth-spike', e.x, 0, { at: 220, dir: Math.sign(e.vx), vel: 1.4, tinta: T }); this.spruzzo(e.x, -6, 5, T, 6, { a: -Math.PI / 2, ap: 1.3, s: 2 }); }
    if (e.k === 'roccia' && e.t % 6 === 1) { this.play('nature/earth-spike', e.x, 0, { at: 200, dir: Math.sign(e.vx), vel: 1.3 }); this.spruzzo(e.x, -6, 7, T, 7, { a: -Math.PI / 2, ap: 1.4, s: 2 }); this.scossa(0.07); }
    if ((e.k === 'lancia' || e.k === 'lanciona') && e.t % 2 === 0) this.spruzzo(e.x, e.y, 1, T, 1.2, { l: 20, g: 0.05 });
    if (e.k === 'mezzaluna') this.spruzzo(e.x, e.y + rr(-50, 50), 1, T, 1.4, { l: 18, g: 0 });
    if (e.k === 'onda') this.spruzzo(e.x + rr(-40, 40), -40, 2, T, 3, { up: 2, l: 24 });
    if (e.k === 'tornado' && e.t % 2 === 0) this.polvere(e.x, 0, 1, 4);
    if (e.k === 'spore' && e.vx) this.spruzzo(e.x, e.y, 1, T, 1, { l: 20, s: 2 });
    if (e.k === 'nera') this.spruzzo(e.x, e.y - 20, 2, T, 2, { l: 26, g: -0.1, s: 2, rim: false });
    if (e.k === 'meteora') this.spruzzo(e.x, e.y - 14, 3, ELEM.fuoco, 2.4, { l: 26, g: -0.1, s: 2, rim: false });
    if (e.k === 'a_geyser' && e.t < 62 && e.t % 3 === 0) this.spruzzo(e.x, -4, 2, ELEM.fuoco, 4, { a: -Math.PI / 2, ap: 0.8, r: 60, l: 26 });
    if (e.k === 'a_fauci' && e.t < 62 && e.t % 4 === 0) this.spruzzo(e.x, -4, 2, ELEM.veleno, 3, { a: -Math.PI / 2, ap: 1.4, r: 90, l: 22 });
    if (e.k === 'a_fulmine' && e.t < 66 && e.t % 5 === 0) this.spruzzo(e.x, -4, 2, ELEM.fulmine, 3, { a: -Math.PI / 2, ap: 1, r: 80, l: 18 });
  }

  // ---------------------------------------------------------------- disegno
  private misura() { const e = document.documentElement; this.lw = e.clientWidth; this.lh = e.clientHeight; }
  /** Un telefono che non sta al passo alleggerisce da solo: corpi ridisegnati un po' meno spesso. */
  ritmo(ms: number) {
    if (ms > 120) return; this.somma += ms; if (++this.conta < 90) return;
    const m = this.somma / this.conta; this.somma = this.conta = 0; if (m > 19.5 && this.lento < 2) this.lento++;
  }
  /** Prepara in anticipo gli effetti dei due lottatori, pochi per fotogramma: così il primo colpo non fa scattare il gioco. */
  private scalda() {
    const t0 = performance.now(); if (this.compiti.length && this.t > 4 && this.t % 6 === 0) this.compiti.shift()!(); while (this.coda.length && performance.now() - t0 < 2.5) { const k = this.coda.pop()!, i = k.indexOf('#'), t = i < 0 ? undefined : [k.slice(i, i + 7), k.slice(i + 7, i + 14), k.slice(i + 14)] as [string, string, string]; const g = foglio((i < 0 ? k : k.slice(0, i)) as FxName, t); if (g) { this.c.drawImage(g.a, 0, 0); if (g.b) this.c.drawImage(g.b, 0, 0); } }
  }
  private coda: string[] = [];
  private lento = 0; private somma = 0; private conta = 0;
  disegna() {
    this.misura(); this.scalda(); const W = this.lw, H = this.lh, asp = clamp(W / H, 0.6, 2.5), c = this.c, s = this.f.s;
    const punch = this.botta > 0 ? 1 - this.botta * 0.006 : 1; let h = Math.round((this.cam.h * punch) / 2) * 2, w = Math.round(h * asp);
    if (w > 556) { w = 556; h = Math.round(w / asp); } if (h > 296) { h = 296; w = Math.round(h * asp); } this.vw = w; this.vh = h;
    const lim = Math.max(0, (WALL + 150) / U - w / 2), q = this.trauma ** 2 * this.gusti.scossa * 9, sx = Math.round(Math.sin(this.t * 1.7) * q), sy = Math.round(Math.sin(this.t * 2.3 + 1) * q * 0.8);
    const px = Math.round(clamp(this.cam.x / U, -lim - (this.tasti && this.tasti[0] < 0.4 ? 84 : 0), lim + (this.tasti && this.tasti[0] > 0.4 ? 84 : 0)) - w / 2) + sx, py = Math.max(-262, Math.round(this.cam.y / U + 34 - h)) + sy;
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    const X = (x: number) => Math.round(x / U) - px, Y = (y: number) => Math.round(y / U) - py;
    if (this.nero > 0) this.impatto(c, w, h, X, Y);
    else {
      drawBack(c, this.scene, px, py, w, h, this.t); drawGround(c, this.scene, px, py);
      // lo sfondo arretra: i lottatori sono la cosa più luminosa
      c.globalAlpha = 0.42; c.fillStyle = '#140b2a'; c.fillRect(0, 0, w, h); c.globalAlpha = 1;
      if (this.buio > 0.02) this.retino(c, w, h, s.sup ? ELEM[this.f.def(s.sup.own).elem][2] : s.fin ? '#5a0a1c' : '#0a0612', this.buio);
      this.pareti(c, X, Y); if (s.b) this.gigante(c, X, Y, false);
    }
    this.fondoSuprema(c, w, h, X, Y);
    for (const e of s.e) this.ente(c, e, X, Y, true);
    this.effetti(c, X, Y, 0); for (const z of this.fessure) this.fessura(c, z, X, Y);
    // chi lancia la suprema o sta colpendo sta davanti
    const primo = s.sup ? s.sup.own : s.f[0].st === 'atk' || s.f[0].st === 'airatk' ? 0 : 1;
    for (const C of this.caduti) this.caduto(c, C, X, Y);
    for (const e of s.e) if (e.k === 'aiuto' || e.k === 'miraggio') this.comparsa(c, e, X, Y);
    // la scia passa davanti a chi subisce e dietro a chi colpisce
    for (const z of this.tagli) if (z.i !== primo) this.mezzaluna(c, z, X, Y);
    this.lottatore(c, (1 - primo) as 0 | 1, X, Y); for (const z of this.tagli) if (z.i === primo) this.mezzaluna(c, z, X, Y); this.lottatore(c, primo as 0 | 1, X, Y);
    if (s.b && this.nero <= 0) this.gigante(c, X, Y, true);
    for (const e of s.e) this.ente(c, e, X, Y, false);
    this.effetti(c, X, Y, 1); this.davantiSuprema(c, X, Y);
    for (const z of this.saette) {
      const [a, b, a2, b2] = z.a;
      if (z.w === -1) { const k = clamp((20 - z.t) / 5, 0, 1); let ox = X(a), oy = Y(b); for (let n = 1; n <= 14; n++) { const u = (n / 14) * k, nx = X(lerp(a, a2, u)), ny = Y(lerp(b, b2, u)) + Math.round(Math.sin(n * 1.3 + this.t * 0.5) * 4 * (1 - u * 0.5)); linea(c, ox, oy, nx, ny, 4, '#1a3a14'); linea(c, ox, oy, nx, ny, 2, z.c[1]); if (n % 3 === 0) linea(c, nx, ny, nx + 2, ny - 4, 2, z.c[0]); ox = nx; oy = ny; } }
      else if (z.w < 0) { const k = z.t / 22, ww = Math.max(1, Math.round(-z.w * Math.min(1, z.t / 8))); linea(c, X(a), Y(b), X(a2), Y(b2), ww + 2, z.c[1]); linea(c, X(a), Y(b), X(a2), Y(b2), ww, '#ffffff'); void k; }
      else if (this.t % 2 === 0 || z.t > 8) saetta(c, X(a), Y(b), X(a2), Y(b2), 9, z.c, Math.max(1, Math.round((z.w * z.t) / 12)), 3);
    }
    for (const o of this.onde) this.onda(c, o, X, Y);
    for (const p of this.px) if (!p.b) this.punto(c, p, X, Y);
    for (const q of this.detriti) { const im = q.t > 60 && (this.t & 2) ? null : q.im; if (im) c.drawImage(im, X(q.x) - 9, Y(q.y) - 9); }
    if (this.nero <= 0) drawFront(c, this.scene, px, py, w, h, this.t);
    if (this.bianco > 0) { c.globalAlpha = this.bianco * 0.7; c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
    if (s.sup && s.sup.t < 0) this.primoPiano(c, w, h, s.sup.own, SUPER_INTRO + s.sup.t);
    this.tendina(c, w, h); this.cv.style.transform = `scale(${W / w},${H / h})`; this.scrivi(W, H, H / h, X, Y);
  }
  private punto(c: Ctx, p: Px, X: (n: number) => number, Y: (n: number) => number) { const k = p.t / p.l; c.fillStyle = k < 0.35 ? p.c[0] : k < 0.72 ? p.c[1] : p.c[2]; const z = k > 0.7 ? 1 : p.s; c.fillRect(X(p.x), Y(p.y), z, z); }
  /** la scena si spegne e prende il colore dell'elemento, a scatti di luce come un cambio di tavolozza */
  private retino(c: Ctx, w: number, h: number, col: string, k: number) {
    const q = Math.round(k * 8) / 8; c.globalAlpha = Math.min(0.62, q * 0.7); c.fillStyle = '#07040f'; c.fillRect(0, 0, w, h); c.globalAlpha = q * 0.42; c.fillStyle = col; c.fillRect(0, 0, w, h); c.globalAlpha = 1;
  }
  /** fotogramma d'impatto: fondo piatto e raggi, i corpi restano sagome */
  private impatto(c: Ctx, w: number, h: number, X: (n: number) => number, Y: (n: number) => number) {
    c.fillStyle = this.neroC; c.fillRect(0, 0, w, h); const f = this.f.s.f, x = X((f[0].x + this.f.nem(0).x) / 2), y = Y(-100);
    for (let i = 0; i < 34; i++) { const a = (i / 34) * TAU + ((this.nero >> 1) % 3) * 0.07, r0 = 46 + ((i * 37) % 30), c1 = i % 3 ? '#ffffff' : '#0a0612'; linea(c, x + Math.cos(a) * r0, y + Math.sin(a) * r0, x + Math.cos(a) * 420, y + Math.sin(a) * 420, 1 + (i % 3) * 2, c1); }
    c.fillStyle = '#0a0612'; c.fillRect(0, Y(-8), w, h);
  }
  private effetti(c: Ctx, X: (n: number) => number, Y: (n: number) => number, piano: 0 | 1) {
    const back = piano === 0; for (const p of this.px) if (p.b && back) this.punto(c, p, X, Y);
    for (const e of this.fx) {
      if (e.t < 0) continue; const g = foglio(e.n, e.tinta); if (!g) continue; const su = !e.back && e.t < e.av; if (!back && !su) continue; if (back && su && g.strati === 1) continue;
      let { x, y } = e; if (e.seg) [x, y] = e.seg(); const ms = e.at + ((e.t * e.vel) / 60) * 1000;
      disegnaFx(c, g, ms, X(x), Y(y) - (e.mid ? Math.round(g.my) : 0), e.dir, g.strati === 2 ? (su ? (back ? 0 : 1) : -1) : 0, e.loop && e.loop - e.t < 8 ? Math.ceil((e.loop - e.t) / 2) / 4 : 1);
    }
  }
  /** la scia del colpo: mezzaluna dal cuore scuro e l'orlo a punte, poi si spezza in schegge. */
  private mezzaluna(c: Ctx, z: Taglio, X: (n: number) => number, Y: (n: number) => number) {
    const n = z.p.length; if (n < 2 || this.nero > 0) return;
    const [, denti, passo] = SCIA[z.k], P: [number, number][] = [];
    // punti fitti lungo la curva
    for (let i = 0; i < n - 1; i++) { const a = z.p[Math.max(0, i - 1)], b = z.p[i], d = z.p[i + 1], e = z.p[Math.min(n - 1, i + 2)], m = Math.max(2, Math.ceil(Math.hypot(d.x - b.x, d.y - b.y) / (U * 1.6)));
      for (let q = 0; q < m; q++) { const t = q / m, h = (p0: number, p1: number, p2: number, p3: number) => 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t); P.push([h(a.x, b.x, d.x, e.x), h(a.y, b.y, d.y, e.y)]); } }
    const N0 = P.length; if (N0 < 6) return; const rotto = clamp((z.t - 5) / (z.l - 5), 0, 1), da = Math.floor(N0 * Math.min(0.75, z.t * 0.05)), cx = X(z.cx), cy = Y(z.cy);
    const bordo = z.lama ? '#ffffff' : z.el[1], cuore = z.lama ? z.el[1] : '#170a1c', orlo = z.lama ? z.el[2] : z.el[2];
    for (let pass = 0; pass < 3; pass++) for (let i = da; i < N0; i++) {
      const u = (i - da) / Math.max(1, N0 - 1 - da), g = Math.floor(i / passo), r = caso(g + z.n); if (rotto > 0 && r < rotto * 1.05) continue;
      const A = P[Math.max(0, i - 2)], B = P[Math.min(N0 - 1, i + 2)], x = X(P[i][0]), y = Y(P[i][1]); let nx = -(B[1] - A[1]), ny = B[0] - A[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; if (nx * (cx - x) + ny * (cy - y) < 0) { nx = -nx; ny = -ny; }
      const w = z.w * Math.sin(Math.PI * Math.min(1, 0.06 + u * 0.88)) ** 0.8 * (0.45 + 0.75 * u) * (1 - rotto * 0.7), dente = (1 - (i % passo) / passo) * denti * (0.5 + r) * (w / z.w), via = rotto * rotto * (6 + r * 12);
      const base = z.lama ? 0 : w * 0.42, fuori = base + (pass === 0 ? dente + 1.5 : pass === 1 ? dente * 0.6 : -1.8), dentro = (z.lama ? w : w * 0.58) + (pass === 0 ? 1.5 : pass === 1 ? 0 : -1.8); if (dentro + fuori <= 0.4) continue;
      c.fillStyle = pass === 0 ? orlo : pass === 1 ? bordo : cuore; const ox = x - nx * via, oy = y - ny * via + rotto * rotto * r * 7;
      for (let q = -fuori; q <= dentro; q += 1.6) c.fillRect(Math.round(ox + nx * q), Math.round(oy + ny * q), 2, 2);
    }
    // il filo bianco in testa, solo appena parte
    if (z.t < 4) { c.fillStyle = '#ffffff'; for (let i = Math.floor(N0 * 0.55); i < N0; i++) c.fillRect(Math.round(X(P[i][0])), Math.round(Y(P[i][1])), 2, 1); }
  }
  /** taglio dritto e sottile che attraversa lo schermo per un attimo */
  private fessura(c: Ctx, z: { x: number; y: number; a: number; t: number; c: Tinta }, X: (n: number) => number, Y: (n: number) => number) {
    const k = z.t < 3 ? 1 : 1 - (z.t - 3) / 9, L = 190, x = X(z.x), y = Y(z.y), dx = Math.cos(z.a), dy = Math.sin(z.a);
    for (let q = -L; q <= L; q++) { const w = (1 - Math.abs(q) / L) * 4 * k; if (w < 0.5 && (q + z.t) % 3) continue; const h = Math.max(1, Math.round(w)); c.fillStyle = z.c[1]; c.fillRect(Math.round(x + dx * q), Math.round(y + dy * q) - (h >> 1) - 1, 1, h + 2); c.fillStyle = '#ffffff'; c.fillRect(Math.round(x + dx * q), Math.round(y + dy * q) - (h >> 1), 1, h); }
  }
  /** cerchio a terra e freccia: azzurro chi guarda, rosso l'avversario */
  private cerchio(c: Ctx, i: 0 | 1, x: number, y: number, r: number) {
    if (this.io < 0 || this.f.s.phase === 'fine' || this.f.s.phase === 'ko') return; const [a, b] = this.tono(i);
    for (const [k, col] of [[1, b], [0, a]] as [number, string][]) { c.fillStyle = col; for (let q = 0; q < 44; q++) { const w = (q / 44) * TAU; c.fillRect(Math.round(x + Math.cos(w) * (r + 5)), Math.round(y + k + Math.sin(w) * 4), 2, 1); } }
  }
  /** colori di parte: azzurro chi guarda, verde il compagno, rosso l'avversario */
  private tono(i: number) { return i === this.io ? BLU : this.f.boss ? VERDE : ROSSO; }
  private freccia(c: Ctx, x: number, y: number) { const q = (this.t >> 4) & 1; for (let k = 0; k < 4; k++) { c.fillStyle = '#0e0a16'; c.fillRect(x - 5 + k, y - 1 + k + q, 10 - k * 2, 3); } for (let k = 0; k < 4; k++) { c.fillStyle = k ? BLU[0] : '#ffffff'; c.fillRect(x - 4 + k, y + k + q, 8 - k * 2, 1); } }
  /** il danno, nitido, dalla parte libera di chi l'ha preso: mai sopra ai due corpi */
  private scrivi(W: number, H: number, k: number, X: (n: number) => number, Y: (n: number) => number) {
    const g = this.segno, s = this.f.s, et = this.et; this.occupa = null;
    if (!g || this.io < 0 || s.phase !== 'lotta' || this.nero > 0 || ((s.sup || s.fin) && g.n === 0)) { if (this.etT) { this.etT = ''; et.style.opacity = '0'; } return; }
    const f = s.f[g.who === 2 ? this.io : g.who], o = g.who === 2 ? s.b! : s.f[1 - g.who], C = this.corpi[f.i as 0], lato = g.who === 2 ? -1 : f.x >= (s.b ?? o).x ? 1 : -1, urto = g.t < 3 ? 1.5 : g.t < 6 ? 1.2 : 1;
    const z = Math.round((g.n > 0 ? 11 + Math.min(9, g.n / 26) : 9) * k), z2 = Math.round(11 * k), p = Math.max(1, Math.round(k)), m = 8 * k, key = `${g.txt}|${g.sub}|${z}|${lato}|${g.c[0]}`;
    if (key !== this.etT) {
      this.etT = key; const [b, q] = et.children as unknown as HTMLElement[], om = (a: string) => `-${p}px 0 #0b0716,${p}px 0 #0b0716,0 -${p}px #0b0716,0 ${p}px ${a},0 ${2 * p}px #0b0716,-${p}px ${p}px #0b0716,${p}px ${p}px #0b0716,-${p}px -${p}px #0b0716,${p}px -${p}px #0b0716`;
      b.textContent = g.txt; b.style.cssText = `font-size:${z}px;color:${g.c[0]};text-shadow:${om(g.c[1])}`; q.textContent = g.sub; q.style.cssText = `font-size:${z2}px;text-shadow:${om('#5a4a80')}`; et.style.textAlign = lato < 0 ? 'right' : 'left'; et.style.transformOrigin = lato < 0 ? '100% 50%' : '0 50%'; this.etW = et.offsetWidth; this.etH = et.offsetHeight;
    }
    const w = this.etW, hh = this.etH, hx = f.x + C.j.head.x * f.dir, fuori = g.x ?? (lato > 0 ? Math.max(hx, f.x + 20) : Math.min(hx, f.x - 20));
    let x = X(fuori) * k + lato * 19 * k - (lato < 0 ? w : 0), y = (Y(g.y ?? f.y + C.j.head.y) - 8 - Math.min(8, g.t)) * k; const alto = H * Math.max(this.cima, this.sotto, this.menu ? 0.44 : 0);
    if (x < m || x + w > W - m) { x = clamp(x, m, W - m - w); y -= 24 * k; } // al bordo passa sopra la testa
    y = clamp(y, alto, H * 0.6);
    const T = this.tasti;
    if (T && x + w > T[0] * W - m && x < T[2] * W + m && y + hh > T[1] * H - 3 * k) { y = T[1] * H - 3 * k - hh; if (y < alto) { y = alto; x = T[0] > 0.4 ? T[0] * W - m - w : T[2] * W + m; } }
    this.occupa = [x / W, y / H, (x + w) / W, (y + hh) / H]; et.style.opacity = String(g.via - g.t < 10 ? (g.via - g.t) / 10 : 1); et.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px) scale(${urto})`;
  }
  private etW = 0; private etH = 0;
  /** chi entra ad aiutare e la copia di sabbia: lottatori veri, dipinti a parte */
  private comparsa(c: Ctx, e: Ent, X: (n: number) => number, Y: (n: number) => number) {
    const ai = e.k === 'aiuto', q = ai ? this.f.o.aiuti?.[e.own] : this.corpi[e.own].q; if (!q) return; let C = this.extra.get(e.id);
    if (!C) { this.extra.set(e.id, (C = this.corpo(e.own as 0, q))); if (this.extra.size > 4) this.extra.delete(this.extra.keys().next().value!); }
    const d = C.d, dir = ai ? (e.m === 1 ? e.d : Math.sign(e.vx) * (e.m === 2 ? -1 : 1) || e.d) : e.m;
    if (this.t - C.n >= 4 || C.n < 0) { C.n = this.t; const st = d.style; C.j = solve(ai ? (e.m === 0 ? sample('scatto', st, 8 + (e.mt % 12), d.id) : e.m === 1 ? sample(MOVES[d.k[2]].clip, st, e.mt, d.id) : sample('capriola', st, e.mt)) : sample('alcielo', st, 20 + e.t), d.build); }
    C.ox = e.x; C.oy = e.y; C.W.step(C.j, e.x, e.y, dir, 0, 0); const cy = e.y - 110;
    this.dipingi(C, (ai ? 2 : 4) + e.own, this.aspetto(C, {}), cy, dir, `${C.n}|${dir}`, this.nero > 0 ? 1 : ai ? 0 : 0.55, this.nero > 0 ? '#0a0612' : ELEM[e.el][1], ai ? this.tono(e.own)[0] : ELEM[e.el][2]);
    const ax = X(e.x); c.fillStyle = '#07040f'; c.globalAlpha = 0.45; c.fillRect(ax - 15, Y(0), 30, 2); c.globalAlpha = 1; c.drawImage(C.P.cv, ax - (N >> 1), Y(cy) - (N >> 1)); if (ai && e.t % 3 === 0) this.polvere(e.x, e.y, 1, 2);
  }
  private caduto(c: Ctx, C: Corpo, X: (n: number) => number, Y: (n: number) => number) {
    if (C.via > 140 && (this.t & 4)) return; if (this.t - C.n >= 4) { C.ox = C.rag!.p.hip.x; C.oy = Math.min(0, C.rag!.p.hip.y); C.j = C.rag!.joints(C.ox, C.oy); C.n = this.t; }
    this.dipingi(C, 6 + (this.caduti.indexOf(C) & 1), this.aspetto(C, { mood: 'ko' }), C.oy, C.dir, 'k' + C.n, C.lampo > 0 ? 0.6 : 0, '#ff2440', '#0e0a16'); c.drawImage(C.P.cv, X(C.ox) - (N >> 1), Y(C.oy) - (N >> 1));
  }
  /** anello d'onda a tratti: bassi, tempo, urti */
  private onda(c: Ctx, o: { x: number; y: number; t: number; l: number; r: number; T: Tinta }, X: (n: number) => number, Y: (n: number) => number) {
    if (o.t < 0) return; const k = o.t / o.l, r = (o.r / U) * (1 - (1 - k) ** 2), n = Math.max(20, Math.round(r * 2.6)), x = X(o.x), y = Y(o.y), w = k < 0.4 ? 3 : k < 0.75 ? 2 : 1;
    for (let i = 0; i < n; i++) { if (i % 9 > 6 - k * 4) continue; const a = (i / n) * TAU + o.t * 0.04, q = r + (i % 3 === 0 ? 2 : 0); c.fillStyle = i % 9 < 2 ? o.T[0] : k < 0.6 ? o.T[1] : o.T[2]; c.fillRect(Math.round(x + Math.cos(a) * q), Math.round(y + Math.sin(a) * q), w, w); }
  }
  private pareti(c: Ctx, X: (n: number) => number, Y: (n: number) => number) {
    if (this.f.boss || this.f.o.training) return; const s = this.f.s, id = this.f.o.arena;
    for (const l of [-1, 1]) { if (this.zona && l !== this.buco) continue; const rotta = this.zona || (s.tr && s.tr.lato === l), im = P.parete(id, rotta ? 3 : s.muro[l < 0 ? 0 : 1] ? 2 : 0); c.drawImage(im, X(l * (WALL + 62)) - 23, Y(0) - 117); }
  }
  /** mattoni che chiudono e riaprono lo schermo quando si sfonda la parete */
  private tendina(c: Ctx, w: number, h: number) {
    const q = this.f.s.tr, k = this.tenda > 0 ? this.tenda / 18 : q && q.t >= 20 && !this.zona ? (q.t - 19) / 14 : 0; if (k <= 0) return; const im = P.tessera(this.f.o.arena), l = q?.lato ?? -this.buco, chiude = !this.tenda;
    for (let y = 0; y < h; y += 26) for (let x = 0; x < w; x += 26) { const u = (chiude ? (l > 0 ? w - x : x) : l > 0 ? x : w - x) / w, j = ((x * 7 + y * 13) % 26) / 90; if (u + j < k * 1.35) c.drawImage(im, x, y); }
  }
  /** Il gigante: busto dietro, testa e mani legate da anelli; la mano che piomba passa davanti ai lottatori. */
  private gigante(c: Ctx, X: (n: number) => number, Y: (n: number) => number, davanti: boolean) {
    const s = this.f.s, q = s.bo!, id = this.f.boss!.id, T = P.TINTE_BOSS[id], E = ELEM[this.f.boss!.elem], tr = this.btr > 0 ? (this.t & 1 ? 1 : -1) : 0, giu = q.st === 'crollo' || q.st === 'ko', resp = Math.round(Math.sin(this.t * 0.04) * 2), cade = q.st === 'ko' ? Math.min(60, q.t * 0.5) : 0;
    const catena = (x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, n: number, su: number) => { for (let i = 0; i < n; i++) { const u = i / (n - 1), x = lerp(x0, x1, u), y = lerp(y0, y1, u) - Math.sin(u * Math.PI) * su, im = P.anello(T, Math.round(lerp(r0, r1, u))); c.drawImage(im, X(x) - (im.width >> 1), Y(y) - (im.height >> 1)); } };
    const pezzo = (im: HTMLCanvasElement, x: number, y: number, l: number) => { const X0 = X(x) - (im.width >> 1) + tr, Y0 = Y(y) - (im.height >> 1); c.drawImage(im, X0, Y0); if (l > 3 && this.gusti.lampi) { c.globalAlpha = 0.8; c.drawImage(P.bianca(im), X0, Y0); c.globalAlpha = 1; } };
    const colpisce = (q.st === 'pugno' || q.st === 'doppio') && q.t < TEMPI.pugno.giu + 10 || q.st === 'spazza', mano = () => { catena(BX + 20, -330, q.hx + 50, q.hy - 20, 13, 9, 10, q.hy > -120 ? 110 : 40); pezzo(P.manoBoss(id, q.st === 'spazza' || q.st === 'crollo' ? 1 : 0), q.hx, q.hy - 60, this.bl[1]); };
    if (!davanti) {
      const L = TEMPI; c.globalAlpha = 1;
      if ((q.st === 'pugno' || q.st === 'doppio') && q.t > 14 && q.t < L.pugno.giu + 2) this.avviso(c, X(q.tx), Y(0), 40, ['#ffffff', '#ff4d62', '#96142c'], q.t / L.pugno.giu);
      if (q.st === 'spazza' && q.t < L.spazza.via) for (let x = -WALL + 60; x < BMAX; x += 74) if (((x / 74 - this.t / 7) | 0) % 3 === 0) { c.fillStyle = '#ff4d62'; for (let k = 0; k < 5; k++) c.fillRect(X(x) + k * 2, Y(0) + 4 - k, 2, 1 + k * 2 - Math.max(0, k - 5)); }
      if (q.st === 'raggio' && q.t < L.raggio.via) this.avviso(c, X(q.tx), Y(0), 24, ['#ffffff', '#ff4d62', '#96142c'], q.t / L.raggio.via);
      const b = P.bustoBoss(id); c.drawImage(b, X(BX + 130) - (b.width >> 1) + tr, Y(-225) - (b.height >> 1) + resp + Math.round(cade));
      catena(BX + 150, -330, q.ox, q.oy, 13, 9, 7, 20); pezzo(P.manoBoss(id, 0), q.ox, q.oy - 50, 0);
      catena(BX + 70, -400 + cade * 3, q.kx + 40, q.ky + 20, 17, 13, 7, giu ? 60 : 0); pezzo(P.testaBoss(id, giu ? 2 : q.st === 'raggio' && q.t > 14 && q.t < L.raggio.stop ? 1 : 0), q.kx, q.ky - 20, this.bl[0]);
      if (!colpisce) mano();
      // dove conviene colpire
      if (s.phase === 'lotta') { if (q.st === 'crollo' && q.t > L.crollo.giu) this.mirino(c, X(q.kx - 20), Y(q.ky - 20), 46); else if (q.hy > -80 && !colpisce) this.mirino(c, X(q.hx), Y(q.hy - 50), 34); }
      return;
    }
    if (colpisce) mano();
    if (q.st === 'raggio') {
      const bx = q.kx - 70, by = q.ky + 34; if (q.t < TEMPI.raggio.via) { if (q.t % 2 === 0) for (let n = 0; n < 2; n++) { const a = R() * TAU; this.px.push({ x: bx + Math.cos(a) * 150, y: by + Math.sin(a) * 150, vx: -Math.cos(a) * 8, vy: -Math.sin(a) * 8, g: 0, dr: 0.98, t: 0, l: 18, s: 2, c: E, b: false, rim: false }); } }
      else if (q.t < TEMPI.raggio.stop) { const x0 = X(bx), y0 = Y(by), x1 = X(q.tx), y1 = Y(0), p = this.t & 1; for (const [w, col] of [[13 + p * 2, E[2]], [9 + p, E[1]], [4, E[0]], [2, '#ffffff']] as [number, string][]) linea(c, x0, y0, x1, y1, w, col); saetta(c, x0, y0, x1, y1, 8, E, 1, 2); saetta(c, x0, y0, x1, y1, 12, E, 1, 2); if (q.t % 6 === 0) { this.play('explosions/plasma-explosion', q.tx, -30, { mid: true, tinta: E }); this.scossa(0.2); } this.spruzzo(q.tx, -6, 4, E, 10, { a: -Math.PI / 2, ap: 2, s: 2 }); }
    }
  }
  private mirino(c: Ctx, x: number, y: number, r: number) {
    const q = r + ((this.t >> 3) & 1) * 2; for (const [col, o] of [['#0e0a16', 1], ['#ffe26b', 0]] as const) { c.fillStyle = col; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { c.fillRect(x + a * q - (a > 0 ? 8 : 0), y + b * q + o, 9, 2); c.fillRect(x + a * q + (a > 0 ? 0 : 0) - o, y + b * q - (b > 0 ? 8 : 0), 2, 9); } }
  }
  private lottatore(c: Ctx, i: 0 | 1, X: (n: number) => number, Y: (n: number) => number) {
    const s = this.f.s, f = s.f[i], C = this.corpi[i], d = this.f.def(i), sup = SUPERS[supDi(d)], mio = s.sup?.own === i;
    if (mio && sup.hide && s.sup!.t >= sup.hide[0] && s.sup!.t < sup.hide[1]) return;
    if (f.hp <= 0 && f.st === 'ko' && !C.rag) return; // caduto fuori: il suo corpo è già a parte
    if (f.st === 'cast' && f.ab === 'passo' && f.t >= 9 && f.t < 14) return;
    const el = ELEM[d.elem];
    for (const o of C.ombre) { c.globalAlpha = o.t < 6 ? 0.7 : o.t < 12 ? 0.45 : 0.22; c.drawImage(o.cv, X(o.x) - (N >> 1), Y(o.y - 110) - (N >> 1)); } c.globalAlpha = 1;
    // ombra a terra, a gradini
    const fl = this.f.floorAt(C.ox, C.oy), k = clamp(1 + (C.oy - fl) / 420, 0.3, 1), r = Math.round((C.rag ? 24 : 17 * d.build.bulk + 3) * k), ax = X(C.ox), ay = Y(fl);
    c.fillStyle = '#07040f'; c.globalAlpha = this.scene.shadow * 0.9; c.fillRect(ax - r, ay, r * 2, 2); c.fillRect(ax - r + 4, ay - 1, r * 2 - 8, 4); c.globalAlpha = 1; if (!s.sup && this.nero <= 0) this.cerchio(c, i, ax, ay, r);
    const ferito = f.st === 'hit' || f.st === 'volo' || f.st === 'stord' || f.st === 'tenuto' || f.st === 'terra' || f.st === 'barcolla' || f.st === 'prende', atk = f.st === 'atk' || f.st === 'airatk' || f.st === 'cast' || f.st === 'sup' || f.st === 'furia' || f.st === 'grab' || f.fuT > 0;
    const L: Look = { def: d, s: C.s, j: C.j, wk: f.wk, open: f.st === 'cast', mood: f.st === 'ko' ? 'ko' : ferito ? 'hurt' : atk ? 'atk' : 'calm', head: this.f.o.mods.testone ? 2.1 : 1.2, stone: f.arm > 60 && f.st !== 'sup' && d.id === 'boro' ? 0.8 : 0, ice: f.st === 'gelo' ? 1 : 0, t: this.t };
    const nero = this.nero > 0, lam = nero ? 1 : C.lampo > C.lb && C.lb > 0 ? 1 : C.lampo > 0 ? 0.55 : f.st === 'cast' && f.t < 6 ? 0.4 : mio && s.sup!.t < 0 && (this.t >> 2) % 2 === 0 ? 0.35 : f.fuT > 0 ? ((this.t >> 3) & 1 ? 0.3 : 0.16) : 0, chi = nero ? '#0a0612' : C.lampo > C.lb && C.lb > 0 ? '#ffffff' : C.lampo > 0 ? C.lc : f.fuT > 0 ? '#ff3a14' : el[0];
    const orlo = f.en >= 100 && s.phase === 'lotta' && (this.t >> 3) % 3 === 0 ? el[1] : mio ? el[1] : f.arm > 0 && f.st !== 'sup' ? el[0] : this.io < 0 || nero || s.phase !== 'lotta' ? '#0e0a16' : f.fuT > 0 ? '#ffb03a' : this.tono(i)[1];
    const cy = C.rag ? C.oy : C.oy - 110;
    this.dipingi(C, i, L, cy, f.dir, `${C.n}|${L.mood}|${L.ice}|${L.stone}|${f.wk}|${f.dir}`, lam, chi, orlo);
    const tre = f.st === 'gelo' || (f.st === 'stord' && f.t < 12) || (C.lampo > 0 && s.stop > 0) ? (this.t & 2 ? 1 : -1) * (s.stop > 0 && f.st !== 'gelo' ? 2 : 1) : 0, gx = X(C.ox) - (N >> 1) + tre, gy = Y(cy) - (N >> 1);
    if (f.inv > 0 && f.inv < 200 && f.st !== 'cast' && f.st !== 'sup' && (this.t >> 2) % 2 && s.phase === 'lotta') c.globalAlpha = 0.55;
    if (this.scene.mirror > 0 && !nero) { c.save(); c.globalAlpha *= this.scene.mirror; c.translate(gx, 2 * Y(fl) - gy + 1); c.scale(1, -1); c.beginPath(); c.rect(0, 0, N, Y(fl) - gy); c.clip(); c.drawImage(C.P.cv, 0, 0); c.restore(); }
    c.drawImage(C.P.cv, gx, gy); c.globalAlpha = 1;
    if (i === this.io && !s.sup && s.phase === 'lotta' && !nero) this.freccia(c, X(C.ox + C.j.head.x * f.dir), Math.max(Math.ceil(this.cima * this.vh) , Y(C.oy + C.j.head.y) - 27));
    // colpo pesante, magia o presa in arrivo: un punto esclamativo dà il tempo di parare
    if (this.io >= 0 && i !== this.io && !this.f.boss && !this.f.scena && s.phase === 'lotta' && f.t < 16 && (f.st === 'cast' || f.st === 'grab' || ((f.st === 'atk' || f.st === 'airatk') && f.mv && MOVES[f.mv].w === 'h' && f.t < MOVES[f.mv].a[0]))) { const ex = X(C.ox + C.j.head.x * f.dir), ey = Math.max(Math.ceil(this.cima * this.vh) + 2, Y(C.oy + C.j.head.y) - 34), col = f.st === 'grab' ? '#ffb04a' : '#ff4d62'; c.fillStyle = '#0e0a16'; c.fillRect(ex - 3, ey - 1, 6, 15); c.fillStyle = f.t & 2 ? '#ffffff' : col; c.fillRect(ex - 2, ey, 4, 8); c.fillRect(ex - 2, ey + 10, 4, 3); }
    if (mio && s.sup!.t >= 0 && this.t % 3 === 0) this.spruzzo(f.x, f.y - 90, 1, el, 2, { r: 100, g: -0.1, s: 2, rim: false });
    if (f.st === 'stord') { const hx = X(f.x + C.j.head.x * f.dir), hy = Y(f.y + C.j.head.y) - 10; for (let q = 0; q < 3; q++) { const a = this.t * 0.12 + (q * TAU) / 3, sx = Math.round(hx + Math.cos(a) * 11), sy = Math.round(hy + Math.sin(a) * 3); c.fillStyle = '#7a4a10'; c.fillRect(sx - 2, sy - 1, 5, 3); c.fillRect(sx - 1, sy - 2, 3, 5); c.fillStyle = '#ffe26b'; c.fillRect(sx - 1, sy, 3, 1); c.fillRect(sx, sy - 1, 1, 3); } }
    if (f.st === 'tenuto' && !s.sup && !s.fin && s.f[1 - i].ab !== 'presa' && this.f.def(1 - i).elem === 'acqua') this.bolla(c, X(f.x), Y(f.y - 92), 40, ELEM.acqua);
    if (f.st === 'gelo') { const [gx0, gy0] = [X(f.x), Y(f.y)], h = Math.round(this.f.height(f) / U) + 6; for (const [ox, w, hh] of [[-15, 7, 0.5], [-8, 9, 0.8], [1, 10, 0.95], [10, 8, 0.62], [16, 5, 0.36]]) for (let y = 0; y < h * hh; y++) { const ww = Math.max(1, Math.round((w * (1 - y / (h * hh))) ** 0.8 * 1.5)); if (((y + ox) & 1) === 0 || y < 3) { c.fillStyle = y % 9 < 2 ? '#ffffff' : '#7fdcff'; c.fillRect(gx0 + ox - (ww >> 1), gy0 - y, 1, 1); } c.fillStyle = '#dff8ff'; c.fillRect(gx0 + ox + (ww >> 1), gy0 - y, 1, 1); } }
  }
  private bolla(c: Ctx, x: number, y: number, r: number, T: Tinta) {
    for (let i = 0; i < 110; i++) { const a = (i / 110) * TAU, w = 1 + Math.sin(this.t * 0.12 + a * 3) * 0.03, X = Math.round(x + Math.cos(a) * r * w), Y = Math.round(y + Math.sin(a) * r * (2 - w)); c.fillStyle = i % 9 < 6 ? T[1] : T[0]; c.fillRect(X, Y, i % 9 < 6 ? 1 : 2, 1); }
    c.fillStyle = '#ffffff'; c.fillRect(x - (r * 0.55 | 0), y - (r * 0.6 | 0), 5, 2); c.fillRect(x - (r * 0.66 | 0), y - (r * 0.46 | 0), 2, 4);
  }
  private ente(c: Ctx, e: Ent, X: (n: number) => number, Y: (n: number) => number, dietro: boolean) {
    const x = X(e.x), y = Y(e.y), T = ELEM[e.el], d = Math.sign(e.vx) || 1, ms = (e.t / 60) * 1000;
    const giro = (n: FxName, yy = y, tinta?: Tinta, mid = false, vel = 1) => { const g = foglio(n, tinta); if (g && (g.strati === 2 || !dietro)) disegnaFx(c, g, ms * vel, x, yy - (mid ? Math.round(g.my) : 0), d, g.strati === 2 ? (dietro ? 0 : 1) : 0); };
    switch (e.k) {
      case 'tornado': giro('nature/tornado', Y(0), T); return;
      case 'onda': { const g = foglio('water/wave-crash'); if (g && !dietro) disegnaFx(c, g, Math.min(g.con - 90, 240 + ms * 0.8), x - d * 6, Y(0), d, 0); return; }
      case 'bolla': giro('water/water-orb', y, undefined, true); return;
      case 'fiore': if (e.t > 14) giro('ice/ice-crystal', Y(0)); return;
      case 'lancia': case 'lanciona': giro('ice/ice-lance', y, undefined, true); if (e.k === 'lanciona' && !dietro) giro('ice/ice-lance', y + 3, undefined, true, 1.3); return;
      case 'nera': giro('shadow/void-orb', y, T, true); return;
      case 'sfera': giro(e.el === 'fuoco' ? 'fire/spirit-flame' : e.el === 'acqua' ? 'water/water-orb' : e.el === 'fulmine' ? 'lightning/ball-lightning' : 'shadow/void-orb', y, e.el === 'acqua' ? undefined : T, true, 1.3); return;
      case 'aiuto': case 'miraggio': return;
      case 'spore': if (!e.vx) giro('nature/poison-cloud', Y(0)); else if (!dietro) { c.fillStyle = '#1c3a12'; c.fillRect(x - 4, y - 4, 8, 8); c.fillStyle = T[1]; c.fillRect(x - 3, y - 3, 6, 6); c.fillStyle = T[0]; c.fillRect(x - 2, y - 3, 2, 2); } return;
    }
    if (dietro) {
      if (e.k === 'ogg') { const im = e.wk === 'palo' ? P.lampione() : P.cassa(e.y < 0 ? this.t >> 3 : 0); c.drawImage(im, x - (im.width >> 1), y - im.height + (e.wk === 'palo' ? 1 : 2)); if (e.wk === 'palo') { for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, q = 17 + ((this.t >> 4) & 1); if (i % 3) { c.fillStyle = '#ffe9a0'; c.fillRect(Math.round(x + Math.cos(a) * q), Math.round(y - 66 + Math.sin(a) * q), 1, 1); } } } return; }
      if (e.k === 'sabbione') { if (e.t < 26) this.avviso(c, x, Y(0), 20, T, e.t / 26); else { const k = e.t < 32 ? (e.t - 25) / 7 : e.t > 58 ? 1 - (e.t - 58) / 16 : 1, im = P.pugno(true), h = Math.round(im.height * k); c.save(); c.translate(x, Y(0)); c.scale(1, -1); if (h > 0) c.drawImage(im, 0, im.height - h, im.width, h, -(im.width >> 1), 0, im.width, h); c.restore(); } return; }
      if (e.k === 'marionetta') { if (e.t < 34) this.avviso(c, x, Y(0), 22, T, e.t / 34); return; }
      if (e.k === 'masso') { this.avviso(c, x, Y(0), 22, ['#ffffff', '#ff4d62', '#96142c'], clamp((e.y + 760) / 760, 0, 1)); return; }
      if (e.k === 'muro') { const k = e.t < 8 ? e.t / 8 : 1, im = P.barriera(T), h = Math.round(im.height * k); if (e.life - e.t > 24 || (this.t >> 1) % 2) c.drawImage(im, 0, 0, im.width, h, x - (im.width >> 1), Y(0) - h + 2, im.width, h); return; }
      if (e.k === 'a_fulmine' || e.k === 'a_geyser' || e.k === 'a_fauci') { const at = e.k === 'a_fulmine' ? 66 : 62; if (e.t < at) this.avviso(c, x, Y(0), Math.round(e.r / U), T, e.t / at); }
      return;
    }
    switch (e.k) {
      case 'kunai': { linea(c, x - d * 9, y, x + d * 4, y, 1, '#241a33'); linea(c, x - d * 4, y - 1, x + d * 3, y - 1, 1, '#e8ecf8'); linea(c, x - d * 4, y, x + d * 7, y, 1, '#aab4cc'); linea(c, x - d * 4, y + 1, x + d * 3, y + 1, 1, '#5d5470'); for (let i = 0; i < 9; i++) if ((i + this.t) % 3) { c.fillStyle = i < 4 ? T[1] : T[2]; c.fillRect(x - d * (10 + i * 2), y, 2, 1); } break; }
      case 'lupo': { const im = P.lupo(T, (e.t >> 2) & 1); c.save(); c.translate(x, y - 22 - (e.t % 8 < 4 ? 3 : 0)); if (d < 0) c.scale(-1, 1); c.drawImage(im, -im.width >> 1, -im.height >> 1); c.restore(); break; }
      case 'falco': { const im = P.falco(T, e.t >= 36 && !e.hits ? 2 : (e.t >> 3) & 1); c.save(); c.translate(x, y); if (d < 0) c.scale(-1, 1); c.drawImage(im, -im.width >> 1, -im.height >> 1); c.restore(); break; }
      case 'marionetta': { const im = P.burattino(T, e.t > 38 && e.t < 86 ? (e.t >> 1) % 4 : 0), y0 = y - (im.height >> 1) - 2; for (const q of [-28, -10, 10, 28]) linea(c, x + q * 0.6, 0, x + q, y0 - 10, 1, T[1]); c.drawImage(im, x - (im.width >> 1), y0 - (im.height >> 1)); if (e.t > 40 && e.t < 84 && e.t % 7 === 0) this.play('melee/spin-slash', e.x, -90, { mid: true, tinta: T }); break; }
      case 'lancetta': { const im = P.lancetta(T, e.t >> 1); c.drawImage(im, x - (im.width >> 1), y - (im.height >> 1)); break; }
      case 'suono': { const r = e.r / U; for (const [o, col] of [[0, '#ffffff'], [-4, T[1]], [-9, T[1]], [-14, T[2]]] as [number, string][]) for (let i = -10; i <= 10; i++) { const a = (i / 10) * 1.1, q = r * 1.25, z = i % 2 && this.t & 2 ? 2 : 0; c.fillStyle = col; c.fillRect(Math.round(x + d * (Math.cos(a) * q - q * 0.6 + o - z)), Math.round(y + Math.sin(a) * q), 2, 3); } break; }
      case 'getto': { const im = P.cassa(e.t >> 2); c.drawImage(im, x - (im.width >> 1), y - (im.height >> 1)); break; }
      case 'masso': { const im = P.masso(14); c.drawImage(im, x - (im.width >> 1), y - (im.height >> 1)); break; }
      case 'mezzaluna': for (let i = -24; i <= 24; i++) { const k = 1 - (i / 24) ** 2, X0 = x + d * Math.round(k * 13), w = Math.round(k * 9) + 1; c.fillStyle = T[2]; c.fillRect(d > 0 ? X0 - w - 3 : X0 + 3, y + i, w + 1, 1); c.fillStyle = T[1]; c.fillRect(d > 0 ? X0 - w + 1 : X0, y + i, w, 1); c.fillStyle = '#ffffff'; c.fillRect(d > 0 ? X0 - 1 : X0, y + i, 1 + Math.round(k * 2), 1); } break;
      case 'meteora': { const im = P.masso(11); c.drawImage(im, x - (im.width >> 1), y - (im.height >> 1)); break; }
      case 'ghiacciolo': { const im = P.ghiacciolo(); c.drawImage(im, x - (im.width >> 1), y - im.height + 4); if (e.y < -330) this.avviso(c, x, Y(0), 11, T, 0.6); break; }
      case 'a_trave': {
        if (e.t < 84) { if ((e.t >> 3) % 2 === 0) { const ex = Math.min(this.vw - 14, x), ey = Y(-170); c.fillStyle = '#0e0a16'; c.fillRect(ex - 6, ey - 12, 12, 24); c.fillStyle = '#ffd23d'; c.fillRect(ex - 4, ey - 10, 8, 20); c.fillStyle = '#0e0a16'; c.fillRect(ex - 1, ey - 7, 3, 8); c.fillRect(ex - 1, ey + 4, 3, 3); for (let q = 0; q < this.vw; q += 14) { c.fillStyle = '#ffd23d'; c.fillRect(q, ey, 7, 1); } } }
        else { const im = P.trave(); c.drawImage(im, x - (im.width >> 1), Y(-170) - (im.height >> 1)); c.fillStyle = '#1c1420'; c.fillRect(x - 24, 0, 1, Y(-170) - 10); c.fillRect(x + 24, 0, 1, Y(-170) - 10); }
        break;
      }
      case 'arma': { const aria = e.y < 0 && e.vy > 0, im = P.arma(e.wk as 'katana', aria ? this.t / 4 : 4); if (e.life - e.t > 120 || (this.t >> 2) % 2) c.drawImage(im, x - 48, y - 48 - (aria ? 0 : 3)); if (!aria) { const b = Math.round(Math.sin(this.t * 0.1) * 2); c.fillStyle = '#7a4a10'; c.fillRect(x - 3, y - 20 + b, 7, 2); c.fillRect(x - 2, y - 18 + b, 5, 1); c.fillRect(x - 1, y - 17 + b, 3, 1); c.fillStyle = '#ffe26b'; c.fillRect(x - 3, y - 21 + b, 7, 2); c.fillRect(x - 2, y - 19 + b, 5, 1); c.fillRect(x, y - 18 + b, 1, 1); } break; }
    }
  }
  /** segno a terra prima di una trappola */
  private avviso(c: Ctx, x: number, y: number, r: number, T: Tinta, k: number) {
    const on = (this.t >> (k > 0.7 ? 1 : 3)) % 2 === 0; for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU + this.t * 0.03; if (i % 4 === 3) continue; c.fillStyle = on ? T[0] : T[1]; c.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + 3 + Math.sin(a) * r * 0.26), 2, 1); }
    for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4, l = r * k; linea(c, x, y + 3, x + Math.cos(a) * l, y + 3 + Math.sin(a) * l * 0.3, 1, on ? T[0] : T[1]); }
  }

  // ---------------------------------------------------------------- supreme
  private serpe(c: Ctx, testa: HTMLCanvasElement, T: Tinta, via: (k: number) => [number, number], k: number, n: number, r: number) {
    for (let i = n; i > 0; i--) { const q = k - i * 0.03; if (q < 0) continue; const [x, y] = via(q), im = P.anello(T, Math.max(3, Math.round(r * (1 - (i / n) * 0.7)))); c.drawImage(im, Math.round(x) - (im.width >> 1), Math.round(y) - (im.height >> 1)); }
    if (k < 0) return; const [x, y] = via(k), [x1] = via(k + 0.01); c.save(); c.translate(Math.round(x), Math.round(y)); if (x1 < x) c.scale(-1, 1); c.drawImage(testa, -testa.width >> 1, -testa.height >> 1); c.restore();
  }
  private fondoSuprema(c: Ctx, w: number, h: number, X: (n: number) => number, Y: (n: number) => number) {
    const u = this.f.s.sup; if (!u || u.t < 0) return; const id = supDi(this.f.def(u.own)), t = u.t, o = this.f.nem(u.own), T = ELEM[this.f.def(u.own).elem];
    if (id === 'kenji') { // luna cremisi enorme
      const r = Math.round(Math.min(1, t / 26) * 58), x = w >> 1, y = Math.round(h * 0.4); for (let q = -r; q <= r; q++) { const l = Math.round(Math.sqrt(r * r - q * q)); c.fillStyle = '#ff3f5a'; c.fillRect(x - l, y + q, l * 2, 1); c.fillStyle = '#c81e3a'; if (l > 6) c.fillRect(x + Math.round(l * 0.3), y + q, Math.round(l * 0.7), 1); } c.fillStyle = '#ffd0d0'; for (const [a, b, z] of [[-26, -18, 9], [-8, 14, 6], [-34, 10, 5], [6, -30, 5]]) if (r > 50) c.fillRect(x + a, y + b, z, z - 2); }
    if (id === 'marea' && t > 30) { const k = (t - 34) / 100; this.serpe(c, P.testaSerpe(T), T, (q) => [X(o.x) - 170 + q * 420, Y(0) + 20 - Math.abs(Math.sin(q * 5.4)) * 96], k, 22, 13); }
  }
  private davantiSuprema(c: Ctx, X: (n: number) => number, Y: (n: number) => number) {
    const u = this.f.s.sup; if (!u || u.t < 0) return; const id = supDi(this.f.def(u.own)), t = u.t, f = this.f.s.f[u.own], o = this.f.nem(u.own), T = ELEM[this.f.def(u.own).elem], d = f.dir;
    const spr = (im: HTMLCanvasElement, x: number, y: number, k = 1, l = d) => { c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(l < 0 ? -k : k, k); c.drawImage(im, -im.width >> 1, -im.height >> 1); c.restore(); };
    if (id === 'zaira' && t > 34 && t < 148) { // il branco passa, poi il capobranco enorme
      for (let i = 0; i < 4; i++) { const q = (t - 38 - i * 14) / 26; if (q > 0 && q < 1.4) spr(P.lupo(T, (t >> 2) & 1), X(o.x - d * 460 + d * 700 * q), Y(-60 - Math.abs(Math.sin(q * 6)) * 50)); }
      if (t > 112) { const q = clamp((t - 112) / 26, 0, 1); spr(P.lupo(T, 1), X(o.x - d * 420 * (1 - q * q)), Y(-170), 2.4); } }
    if (id === 'fosco' && t > 20 && t < 150) { // due mani enormi muovono i fili
      const k = clamp((t - 20) / 16, 0, 1), im = P.palmo(T); for (const l of [-1, 1]) { const w = Math.sin(t * 0.18 + l) * 8; c.save(); c.translate(Math.round(X(o.x) + l * (62 - 6 * k)), Math.round(lerp(-60, Y(-430), k) + w)); c.scale(l, 1); c.rotate(Math.PI / 2); c.drawImage(im, -im.width >> 1, -im.height >> 1); c.restore(); } for (const q of [-30, -10, 10, 30]) linea(c, X(o.x) + q * 1.9, Y(-400), X(o.x + q), Y(o.y - 120), 1, T[1]); }
    if (id === 'sahir' && t > 104 && t < 160) { const im = P.pugno(true), k = t < 134 ? ((t - 104) / 30) ** 3 : 1; c.save(); c.translate(X(o.x), Y(0)); c.scale(1.5, -1.5); c.drawImage(im, -im.width >> 1, Math.round(lerp(-im.height, -6, k))); c.restore(); }
    if (id === 'ora' && t > 10 && t < 150) { const x = X(o.x), y = Y(-150), r = 62 * clamp((t - 10) / 20, 0, 1), giro = t < 126 ? t * 0.16 : 126 * 0.16 - (t - 126) * 0.5; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; linea(c, x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a) * (r - (i % 3 ? 5 : 10)), y + Math.sin(a) * (r - (i % 3 ? 5 : 10)), i % 3 ? 2 : 3, i % 3 ? T[1] : T[0]); } for (let i = 0; i < 130; i++) { const a = (i / 130) * TAU; c.fillStyle = i % 5 ? T[1] : T[0]; c.fillRect(Math.round(x + Math.cos(a) * (r + 4)), Math.round(y + Math.sin(a) * (r + 4)), 2, 2); } for (const [l, v, w] of [[0.86, 1, 2], [0.55, 0.13, 4]]) { const a = giro * v - Math.PI / 2; linea(c, x, y, x + Math.cos(a) * r * l, y + Math.sin(a) * r * l, w + 2, T[2]); linea(c, x, y, x + Math.cos(a) * r * l, y + Math.sin(a) * r * l, w, '#ffffff'); } }
    if (id === 'dissa' && t > 6 && t < 160) for (const l of [-1, 1]) this.amplificatore(c, X(o.x) + l * 104, Y(0), T);
    if (id === 'kael' && t > 42 && t < 134) { const k = (t - 42) / 74, x0 = X(f.x), x1 = X(o.x); this.serpe(c, P.drago(T), T, (q) => q < 0.3 ? [lerp(x0, x1, q / 0.3), Y(-110) - Math.sin((q / 0.3) * 3.14) * 34] : [x1 + Math.cos((q - 0.3) * 14) * 46 * d, Y(-60) - (q - 0.3) * 110 + Math.sin((q - 0.3) * 14) * 14], k, 20, 9); if (t % 2 === 0) this.spruzzo(o.x, o.y - 90, 2, T, 4, { r: 140, g: -0.1, s: 2, rim: false }); }
    if (id === 'boro' && t >= 60 && t < 134) { const im = P.pugno(), y = t < 82 ? lerp(-900, -620, (t - 60) / 22) : t < 92 ? lerp(-620, 0, ((t - 82) / 10) ** 2) : t < 116 ? 0 : (t - 116) * -30; c.drawImage(im, X(o.x) - 42, Y(y) - 80); if (t < 92) this.avviso(c, X(o.x), Y(0), 46, T, 0.9); }
    if (id === 'oryn' && t >= 62 && t < 134) { const im = P.palmo(T), k = clamp((t - 62) / 22, 0, 1), x = lerp(X(f.x) - 40 * d, X(o.x) - 26 * d, k * k); c.save(); c.globalAlpha = t < 120 ? 0.92 : clamp((134 - t) / 14, 0, 1); c.translate(Math.round(x), Y(-120)); if (d < 0) c.scale(-1, 1); c.drawImage(im, -38, -46); c.restore(); if (t % 2 === 0) this.spruzzo(o.x - d * 80, -120 + rr(-110, 110), 2, T, 5, { a: d > 0 ? Math.PI : 0, ap: 0.6, g: 0, s: 1 }); }
    if (id === 'azrak' && t > 40 && t < 146) this.bolla(c, X(o.x), Y(o.y - 92), 44, T);
  }
  /** muro di casse da concerto: i coni pulsano */
  private amplificatore(c: Ctx, x: number, y: number, T: Tinta) {
    for (let k = 0; k < 3; k++) { const y0 = y - 38 * (k + 1), p = ((this.t >> 2) + k) % 3; c.fillStyle = '#0e0a16'; c.fillRect(x - 21, y0, 42, 38); c.fillStyle = '#2c1f46'; c.fillRect(x - 19, y0 + 2, 38, 34); c.fillStyle = '#4a3478'; c.fillRect(x - 19, y0 + 2, 38, 2); for (const [r, col] of [[14, '#0e0a16'], [11 + (p ? 1 : 0), T[2]], [7, T[1]], [3 + p, T[0]]] as [number, string][]) for (let q = -r; q <= r; q++) { const w = Math.round(Math.sqrt(r * r - q * q)); c.fillStyle = col; c.fillRect(x - w, y0 + 19 + q, w * 2, 1); } }
  }
  /** il volto grande è pesante da dipingere: si prepara durante la presentazione */
  private volti = new Map<string, HTMLCanvasElement>();
  private fascia(i: number, m: number) { const k = `${i}${m}`; let v = this.volti.get(k); if (!v) this.volti.set(k, (v = ritratto(this.chiE(i, m), 0, 270, 104, 1.4, 'cross', 9, 2, i ? -1 : 1, 10))); return v; }
  /** la fascia col volto prima della suprema */
  private primoPiano(c: Ctx, w: number, h: number, i: 0 | 1, t: number) {
    const d = this.f.def(i), T = ELEM[d.elem], dx = i ? -1 : 1, hh = 104;
    if (!this.bande || this.bandaDi !== i) { this.bande = this.fascia(i, this.f.s.f[i].m); this.bandaDi = i; }
    const k = t < 10 ? 1 - (1 - t / 10) ** 3 : t > 46 ? 1 - ((t - 46) / 12) ** 2 : 1, y0 = Math.round(h * 0.5 - hh / 2), off = Math.round((1 - k) * (w + 60)) * -dx;
    if (k <= 0.02) return;
    for (let y = 0; y < hh; y++) { // fascia inclinata con righe di velocità
      const sk = Math.round((y - hh / 2) * 0.35), a = off + sk - 30, l = w + 60; c.fillStyle = y < 3 || y > hh - 4 ? '#ffffff' : y < 6 || y > hh - 7 ? T[1] : T[2]; c.fillRect(a, y0 + y, l, 1);
      if (y > 7 && y < hh - 8) { const s = (y * 7919) % 97; c.fillStyle = s % 3 ? T[1] : T[0]; const v = 5 + (s % 5) * 2, p = (((s * 31 - t * v * dx) % (w + 80)) + w + 80) % (w + 80); if (s % 4 < 2) c.fillRect(off + p - 40, y0 + y, 18 + (s % 40), 1); }
    }
    const slow = Math.round(t * 0.35) * dx, x = (dx > 0 ? Math.round(w * 0.3) : Math.round(w * 0.7)) - 135 + off + slow;
    c.save(); c.beginPath(); c.rect(0, y0 + 3, w, hh - 6); c.clip(); c.drawImage(this.bande, x, y0); c.restore();
  }
}
