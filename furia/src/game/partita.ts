import type { ArenaId } from './arenas';
import { Ai } from './ai';
import { ABILITY, ELEM, type Chi } from './fighters';
import type { BossId } from './boss';
import { Fight, cloneState, type Ev, type Mods, type State } from './fight';
import { MAX_BACK, Rollback } from '../net/rollback';
import type { Link } from '../net/link';
import { Stage } from '../render/stage';
import { Dita, comandi, gamepads, inGioco, tocco } from '../core/input';
import { gong, musica, suona, tensione } from '../core/audio';
import { sal } from '../core/save';
import { Hud } from '../ui/hud';
import type { Guida } from './tutorial';

export type Modo = 'cpu' | 'due' | 'online' | 'demo' | 'allena';
export interface Scelte { modo: Modo; squadre: [Chi[], Chi[]]; aiuti?: [Chi | null, Chi | null]; boss?: BossId; arena: ArenaId; seed: number; need: number; time: number; armi: boolean; trappole: boolean; mods: Mods; liv?: number; hp0?: number; mul1?: number; me?: 0 | 1; link?: Link; gara?: number; nota?: string; guida?: Guida }
export interface Esito { win: number; dealt: number; tempo: number; hp: number; hpK: number; best: number; parate: number; suprema: boolean; ko: boolean; intatto: boolean; round: number; prese: number; finale: boolean; zona: boolean }

export class Partita {
  f: Fight; stage: Stage; hud: Hud | null = null; roll: Rollback | null = null;
  private dita: Dita | null = null; private ai: Ai[] = []; private raf = 0; private prima = 0; private acc = 0; private simAcc = 0; private n = 0;
  private rec: { s: State; ev: Ev[] }[] = []; private ko = -1; private clip: { s: State; ev: Ev[] }[] | null = null; private rep = -1; private repT = 0; private vera: State | null = null;
  private finita = false; private fineT = 0; private ferma = 0; private viva = true; private supKo = false; private conKo = false; private intatto = true; private certa = 0; private durata = 0; private conFin = false; private oltre = false;
  pausa = false; manichino: 'fermo' | 'para' | 'attacca' = 'fermo';
  constructor(cv: HTMLCanvasElement, private box: HTMLElement, public o: Scelte, private fine: (e: Esito) => void, private pausaBtn: () => void = () => {}) {
    this.f = new Fight({ squadre: o.squadre, aiuti: o.aiuti, boss: o.boss, finali: o.modo !== 'demo' && o.modo !== 'allena', arena: o.arena, seed: o.seed, need: o.need, time: o.time, armi: o.armi, trappole: o.trappole, mods: o.mods, training: o.modo === 'allena', hp0: o.hp0, mul1: o.mul1 });
    this.stage = new Stage(cv, this.f, { scossa: o.modo === 'demo' ? 0.4 : sal.scossa, lampi: sal.lampi && o.modo !== 'demo' });
    this.stage.io = o.modo === 'demo' ? -1 : o.me ?? 0; this.stage.guida = !!o.guida; this.stage.cima = o.guida ? 0.36 : o.boss ? 0.33 : o.nota ? 0.29 : 0.24;
    if (o.modo === 'cpu' || o.modo === 'allena') this.ai[1] = new Ai(1, o.liv ?? 0.5, o.seed);
    if (o.modo === 'demo') this.ai = [new Ai(0, 0.7, o.seed), new Ai(1, 0.7, o.seed + 1)];
    if (o.link) this.roll = new Rollback(this.f, o.me ?? 0, (m) => o.link!.send({ ...m, p: o.gara ?? 0 }));
    if (o.modo !== 'demo') {
      box.innerHTML = '<div class="hud"></div><div class="dita"></div>'; this.hud = new Hud(box.querySelector('.hud')!, this, () => this.pausaBtn());
      if (tocco()) { this.dita = new Dita(box.querySelector('.dita')!, this.f.squadra); let l = 1, t = 1, r = 0; box.querySelectorAll('.tasti b').forEach((b) => { const q = b.getBoundingClientRect(); l = Math.min(l, q.left / innerWidth); t = Math.min(t, q.top / innerHeight); r = Math.max(r, q.right / innerWidth); }); this.stage.tasti = [l, t, r]; } else box.querySelector('.dita')!.remove();
      inGioco(true); musica(o.arena); tensione(0); this.hud.fase({ t: 'fase', f: 'entra', round: 1, win: -1 });
    }
    this.raf = requestAnimationFrame(this.giro);
  }
  private giro = (t: number) => {
    if (!this.viva) return; this.raf = requestAnimationFrame(this.giro);
    let dt = this.prima ? (t - this.prima) / (1000 / 60) : 1; if (this.prima) this.stage.ritmo(t - this.prima); this.prima = t; if (dt > 6) dt = this.roll ? 6 : 1; if (Math.abs(dt - 1) < 0.06) dt = 1;
    this.acc += dt; let g = 0; while (this.acc >= 0.999 && g < 7) { this.acc -= 1; g++; this.tick(); } if (g === 7) this.acc = 0;
    if (g) { this.stage.disegna(); this.hud?.disegna(); }
  };
  private tick() {
    if (this.pausa && !this.roll) return; this.n++;
    if (this.finita && this.roll && this.n % 10 === 0) this.roll.flush(); // l'altro può essere un poco indietro: gli servono ancora i nostri tasti
    if (this.rep >= 0) return this.replay();
    const rate = this.f.rate; this.simAcc += rate;
    if (this.roll) {
      this.roll.ogni = this.o.link?.lento ? 3 : 1;
      // chi è avanti rallenta un poco, chi è rimasto indietro recupera
      const l = this.roll.lead; if (l > 1.5 && this.n % 6 === 0) this.simAcc -= 1; else if (l < -3 && this.n % 3 === 0) this.simAcc += 1;
    }
    let giri = 0; while (this.simAcc >= 1 && giri++ < 4) { this.simAcc -= 1; this.passo(); }
    this.stage.passo(rate);
    if (this.finita && ++this.fineT === (this.clip ? 1 : 30)) { if (this.clip) this.parteReplay(); else this.chiude(); }
  }
  private passo() {
    if (this.finita && this.fineT >= 1000) return;
    const [a, b] = comandi(this.o.modo === 'due'); let ev: Ev[] | null;
    if (this.o.modo === 'demo') ev = this.f.step(this.ai[0].think(this.f), this.ai[1].think(this.f));
    else if (this.roll) { ev = this.finita ? [] : this.roll.advance(a); this.ferma = ev ? 0 : this.ferma + 1; this.hud?.attesa(this.ferma > 40); if (!ev) { this.simAcc = Math.min(this.simAcc, 1); return; } }
    else if (this.o.modo === 'due') ev = this.f.step(a, b);
    else if (this.o.guida) ev = this.f.step(a, this.o.guida.tasti(this.f));
    else if (this.o.modo === 'allena' && this.manichino !== 'attacca') ev = this.f.step(a, this.manichino === 'para' ? 64 : 0);
    else ev = this.f.step(a, this.ai[1].think(this.f));
    this.mostra(ev, true); if (this.f.s.phase === 'lotta') this.durata++; this.o.guida?.passo(ev, this.f);
    if (this.o.modo !== 'demo') {
      this.rec.push({ s: cloneState(this.f.s), ev: ev.filter((e) => e.t !== 'fase') }); if (this.rec.length > 230) { this.rec.shift(); if (this.ko >= 0) this.ko--; }
      if (ev.some((e) => e.t === 'ko')) this.ko = this.rec.length - 1;
      if (this.ko >= 0 && this.rec.length - this.ko === 60 && this.f.s.wins.some((w) => w >= this.o.need)) this.clip = this.rec.slice(Math.max(0, this.ko - 70), this.ko + 58);
      if (this.f.s.f[this.o.me ?? 0].hp < this.f.maxHp(this.o.me ?? 0)) this.intatto = false;
      const s = this.f.s; if (this.n % 6 === 0) { const v = s.b ? Math.min(s.b.hp / this.f.maxHp(2), this.f.vita(0), this.f.vita(1)) : Math.min(this.f.vita(0), this.f.vita(1)); tensione(s.phase !== 'lotta' ? 0 : s.sup || s.fin ? 3 : s.f.some((q) => q.fuT > 0) || v < 0.22 ? 2 : v < 0.55 ? 1 : 0); }
      if (this.dita) { const f = s.f[this.o.me ?? 0]; this.dita.energia(f.en, ABILITY[this.f.def(f.i).s1].cost, this.f.squadra ? f.hps.some((h, m) => m !== f.m && h > 0) : !!this.f.aiuti[f.i], f.aC === 0, !!s.fin && s.fin.own === f.i && !s.fin.go); }
    }
    this.certa = this.f.s.phase === 'fine' ? this.certa + 1 : 0;
    if (this.certa > (this.roll ? MAX_BACK + 4 : 0)) { // online si aspetta che il finale non sia più una previsione
      if (this.o.modo === 'demo') this.fine(this.esito()); else if (!this.finita) { this.finita = true; if (!sal.replay || !this.conKo) this.clip = null; } }
  }
  private mostra(ev: Ev[], suoni: boolean) {
    for (const e of ev) {
      this.stage.evento(e); if (this.o.modo === 'demo') continue;
      if (suoni) suona(e, (i) => this.f.def(i).elem);
      if (e.t === 'fin' && e.n === 9) this.conFin = e.who === (this.o.me ?? 0); if (e.t === 'zona') this.oltre = true;
      if (e.t === 'ko') { this.conKo = true; this.supKo = !!this.f.s.sup || this.supKo; }
      if (e.t === 'fase') { if (e.f === 'lotta') gong('lotta'); if (e.f === 'entra') { this.ko = -1; this.rec = []; this.conKo = this.supKo = false; } }
      this.hud?.evento(e);
    }
  }
  private parteReplay() { this.vera = this.f.s; this.rep = 0; this.repT = 0; this.stage.azzera(); this.hud!.replay(true); this.box.addEventListener('pointerdown', this.salta); addEventListener('keydown', this.salta); }
  private salta = () => { if (this.rep >= 0 && this.n > 0) this.rep = 9999; };
  private replay() {
    const c = this.clip!, r = this.rep > 56 && this.rep < 100 ? 0.3 : 0.62; this.repT += r;
    while (this.repT >= 1 && this.rep < c.length) { this.repT -= 1; const q = c[this.rep++]; this.f.s = q.s; for (const e of q.ev) { this.stage.evento(e); if (e.t === 'ko' || e.t === 'hit' || e.t === 'superhit') suona(e, (i) => this.f.def(i).elem); } }
    this.stage.passo(r);
    if (this.rep >= c.length) { this.rep = -1; this.clip = null; this.f.s = this.vera!; this.box.removeEventListener('pointerdown', this.salta); removeEventListener('keydown', this.salta); this.hud!.replay(false); this.stage.zoomSu = this.f.s.win; this.chiude(); }
  }
  private chiude() { this.clip = null; this.fineT = 1000; if (this.f.s.win >= 0) this.stage.zoomSu = this.f.s.win; this.stage.lato = true; inGioco(false); this.box.innerHTML = ''; this.dita?.chiudi(); this.dita = null; this.hud = null; if (this.o.modo !== 'demo') gong('vince'); this.fine(this.esito()); }
  esito(): Esito { const s = this.f.s, f = s.f[this.o.me ?? 0]; return { win: s.win, dealt: Math.round(f.dealt), tempo: Math.round(this.durata / 60), hp: f.hp, hpK: this.f.vita(f.i), best: f.best, parate: f.parries, suprema: this.supKo, ko: this.conKo, intatto: this.intatto, round: s.round, prese: f.prese, finale: this.conFin, zona: this.oltre }; }
  /** il tasto del colpo finale, scritto come lo vede chi gioca */
  tastoFine(i: number) { return tocco() && !gamepads() ? 'Suprema' : this.o.modo === 'due' && i ? 'O' : 'T'; }
  get colori() { return [...this.f.defs, ...(this.f.boss ? [this.f.boss] : [])].map((d) => ELEM[d.elem]); }
  chiudi() { this.viva = false; cancelAnimationFrame(this.raf); this.dita?.chiudi(); this.box.innerHTML = ''; this.box.removeEventListener('pointerdown', this.salta); removeEventListener('keydown', this.salta); if (this.o.modo !== 'demo') inGioco(false); }
}
