import type { Ev } from '../game/fight';
import type { Partita } from '../game/partita';
import { ELEM, FINALI, nomeAb, supDi, type Chi } from '../game/fighters';
import { viso } from '../render/pixbody';

/** vita, energia, tempo, combo e annunci: tutto fuori dalla tela, così il testo resta nitido */
export class Hud {
  private q: Record<string, HTMLElement> = {}; private rit = [1, 1, 1]; private prima: Record<string, string | number> = {}; private avT = 0; private nT = 0; private mT = [0, 0];
  private chi: number[];
  constructor(private el: HTMLElement, private p: Partita, pausa: () => void) {
    const f = p.f, mio = p.o.me ?? 0, B = !!f.boss; this.chi = B ? [mio, 1 - mio, 2] : [0, 1];
    // contro un gigante i due compagni stanno a sinistra, uno sotto l'altro
    const lato = (i: number) => { const c = i === 2 ? 'l1 suo capo' : B ? `l0 ${i === mio ? 'mio' : 'amico'}` : `l${i} ${i === mio ? 'mio' : 'suo'}`, sq = !B && f.squadra, ai = i < 2 && !!f.aiuti[i] && !f.squadra; return `<div class="lato ${c}" data-i="${i}"><div class="volto"></div><div class="barre"><div class="nome"><span class="chi"></span><em>${B ? '' : Array.from({ length: p.o.need }, () => '<u></u>').join('')}</em></div><div class="vita"><s></s><i></i></div><div class="sotto">${i === 2 ? '' : '<div class="ener"><i></i><b></b><b></b><b></b></div>'}<div class="guar"><i></i></div></div>${B && i !== mio && i !== 2 ? '' : '<div class="mossa"></div>'}</div>${sq || ai ? `<div class="spalla ${sq ? 'sq' : ''}"><div class="v2"></div><i></i></div>` : ''}</div>`; };
    el.innerHTML = `<div class="alto ${B ? 'boss' : ''}">${B ? `<div class="coppia">${lato(mio)}${lato(1 - mio)}</div>` : lato(0)}<div class="centro"><div class="tempo"></div><button class="pausa" aria-label="Pausa"><i></i><i></i></button></div>${lato(B ? 2 : 1)}</div><div class="annuncio"></div><div class="nomesup"></div><div class="nota"></div><div class="finisci"></div><div class="attesa">L’altro giocatore è fermo… aspetto</div>${p.o.guida ? '<div class="guida"><em></em><b></b><span></span><button data-s="salta">Salta</button></div>' : ''}`;
    for (const i of this.chi) { const s = el.querySelector(`[data-i="${i}"]`)!; for (const [k, c] of [['v', '.vita i'], ['r', '.vita s'], ['e', '.ener'], ['ei', '.ener i'], ['g', '.guar i'], ['m', '.mossa'], ['c', '.chi'], ['vo', '.volto'], ['sp', '.spalla'], ['sv', '.spalla .v2'], ['si', '.spalla i']]) this.q[k + i] = s.querySelector(c)!; this.q['l' + i] = s as HTMLElement; this.volto(i); }
    for (const k of ['tempo', 'annuncio', 'nomesup', 'nota', 'attesa', 'finisci', 'guida']) this.q[k] = el.querySelector('.' + k)!;
    el.querySelector<HTMLElement>('.pausa')!.addEventListener('click', pausa); el.querySelector<HTMLElement>('.guida button')?.addEventListener('click', () => p.o.guida!.salta()); if (p.o.nota) this.q.nota.textContent = p.o.nota;
  }
  private chiE(i: number, m: number): Chi { return this.p.o.squadre[i][m]; }
  private col(e: HTMLElement, T: readonly string[]) { T.forEach((c, k) => e.style.setProperty('--c' + k, c)); }
  /** faccia, nome e colori di chi è dentro adesso */
  private volto(i: number) {
    const f = this.p.f, d = f.def(i), l = this.q['l' + i], mio = this.p.o.me ?? 0; this.col(l, i === 2 ? ELEM[f.boss!.elem] : ELEM[d.elem]);
    this.q['c' + i].innerHTML = `${d.name}${this.p.o.modo === 'due' ? `<small>G${i + 1}</small>` : i === mio ? '<small>TU</small>' : ''}`; if (i === 2) { this.q['vo2'].remove(); return; }
    this.q['vo' + i].replaceChildren(this.faccia('g', this.chiE(i, f.s.f[i].m), i && !f.boss ? -1 : 1)); if (!this.q['sp' + i]) return;
    const q = f.squadra ? this.chiE(i, 1 - f.s.f[i].m) : this.p.o.aiuti![i]!; this.q['sv' + i].replaceChildren(this.faccia('p', q, i && !f.boss ? -1 : 1));
  }
  private facce = new Map<string, HTMLCanvasElement>();
  private faccia(p: string, q: Chi, dir: number) { const k = p + dir + JSON.stringify(q); let v = this.facce.get(k); if (!v) this.facce.set(k, (v = viso(q, 0, 44, 44, dir))); return v; }
  private set(k: string, v: string | number, f: () => void) { if (this.prima[k] !== v) { this.prima[k] = v; f(); } }
  annuncia(t: string, cls = '', n = 80) { const a = this.q.annuncio; a.className = 'annuncio'; void a.offsetWidth; a.innerHTML = t; a.className = 'annuncio su ' + cls; this.avT = n; this.p.stage.sotto = cls === 'poco' || cls === 'via' ? 0.33 : 0.54; }
  /** il nome della mossa appena usata, sotto le barre di chi la fa */
  private mossa(i: number, t: string) { const m = this.q['m' + i]; if (!m) return; m.className = 'mossa'; void m.offsetWidth; m.textContent = t; m.className = 'mossa su'; this.mT[i] = 100; }
  fase(x: Extract<Ev, { t: 'fase' }>) {
    const s = this.p.f.s;
    if (x.f === 'entra') { this.rit = [1, 1, 1]; if (x.round === 1) this.nT = 1; else this.annuncia(s.wins[0] === s.wins[1] && s.wins[0] === this.p.o.need - 1 ? 'ULTIMO ROUND' : `ROUND ${x.round}`, '', 74); }
    if (x.f === 'lotta') { this.nT = 0; if (this.p.o.guida) this.q.annuncio.className = 'annuncio'; else this.annuncia(this.p.o.modo === 'allena' ? 'ALLENATI!' : 'COMBATTI!', 'via', 62); }
    if (x.f === 'ko' && x.win < 0) this.annuncia('PARITÀ', '', 110); else if (x.f === 'ko' && s.time <= 0) this.annuncia('TEMPO!', 'ko', 110);
  }
  evento(x: Ev) {
    const F = this.p.f;
    if (x.t === 'fase') this.fase(x);
    if (x.t === 'ko') { const w = F.boss ? null : F.s.f[1 - x.who]; this.annuncia(F.boss ? (x.who === 2 ? 'ABBATTUTO!' : 'K.O.') : w && F.vita(w.i) >= 1 ? 'K.O.<small>PERFETTO</small>' : 'K.O.', F.boss && x.who === 2 ? 'gig' : 'ko', 130); }
    if (x.t === 'fuori') this.annuncia(`${F.def(x.who).name} è fuori!`, 'poco', 90);
    if (x.t === 'cambio') { this.volto(x.who); this.mossa(x.who, 'Entra ' + F.def(x.who).name); }
    if (x.t === 'zona') this.annuncia(F.arena.oltre, 'poco', 130);
    if (x.t === 'cast' && x.n === 0) this.mossa(x.who, x.ab === 'getta' ? 'Cassa!' : nomeAb(F.def(x.who), x.ab)); if (x.t === 'grab') this.mossa(x.who, 'Presa'); if (x.t === 'libero') this.mossa(x.who, 'Contromossa'); if (x.t === 'furia') this.mossa(x.who, 'Furia finale');
    if (x.t === 'fin' && x.n === -1) { const d = F.def(x.who); this.grande(x.who, d.name, FINALI[supDi(d)].nome); }
    // danni e parate li scrive la scena, accanto a chi li prende
    if (this.avT > 0 && !this.q.annuncio.classList.contains('poco') && (x.t === 'hit' || x.t === 'superhit' || x.t === 'block' || x.t === 'parry' || x.t === 'break' || x.t === 'bhit')) { this.avT = 0; this.q.annuncio.className = 'annuncio'; }
    if (x.t === 'hit' || x.t === 'superhit') { const l = this.q['l' + (x.t === 'hit' ? x.who : F.boss ? 2 : 1 - x.who)]; if (l) { l.classList.remove('colpo'); void l.offsetWidth; l.classList.add('colpo'); } }
    if (x.t === 'super') { const d = F.def(x.who); this.grande(x.who, d.name, d.supName); }
    if ((x.t === 'superhit' && x.n === 9) || x.t === 'superend' || (x.t === 'fin' && x.n === 9)) this.q.nomesup.className = 'nomesup';
  }
  private grande(i: number, chi: string, t: string) { const n = this.q.nomesup, T = ELEM[this.p.f.def(i).elem]; this.avT = 0; this.q.annuncio.className = 'annuncio'; n.className = 'nomesup'; void n.offsetWidth; n.innerHTML = `<small>${chi}</small>${t}`; n.style.setProperty('--c1', T[1]); n.style.setProperty('--c2', T[2]); n.className = 'nomesup su ' + (i && !this.p.f.boss ? 'dx' : 'sx'); }
  attesa(v: boolean) { this.set('att', +v, () => this.q.attesa.classList.toggle('su', v)); }
  replay(v: boolean) { this.el.classList.toggle('rep', v); this.q.nota.textContent = v ? 'REPLAY · tocca per saltare' : this.p.o.nota ?? ''; this.q.annuncio.className = 'annuncio'; this.q.nomesup.className = 'nomesup'; }
  disegna() {
    const F = this.p.f, s = F.s;
    if (this.avT > 0 && --this.avT === 0) this.q.annuncio.className = 'annuncio';
    if (this.avT <= 0) this.p.stage.sotto = 0;
    const giu = !!s.fin?.go || (!!s.sup && s.sup.t >= 0); this.q.nomesup.classList.toggle('basso', giu); this.set('scena', +F.scena, () => this.el.parentElement!.classList.toggle('scena', F.scena));
    if (this.nT > 0 && s.phase === 'entra' && s.round === 1) { const i = s.pt < 62 ? 0 : s.pt < 124 ? 1 : 2; this.set('pres', i, () => { if (i !== 2) { const d = i && F.boss ? F.boss : F.defs[i]; this.q.annuncio.className = 'annuncio'; void this.q.annuncio.offsetWidth; this.q.annuncio.innerHTML = `${d.name}<small>${d.title}</small>`; this.q.annuncio.className = `annuncio su pres p${i}`; this.avT = 0; } else if (!F.boss && !this.p.o.guida) this.annuncia('ROUND 1', '', 30); else this.q.annuncio.className = 'annuncio'; }); }
    // chi ha vinto vede come chiudere
    const w = s.fin && !s.fin.go ? s.fin.own : -1; this.set('fin', w, () => { const mio = w === (this.p.o.me ?? 0) || this.p.o.modo === 'due'; this.q.finisci.className = 'finisci' + (w >= 0 ? ' su' : ''); if (w >= 0) this.q.finisci.innerHTML = mio ? `FINISCILO!<small>Premi <b>${this.p.tastoFine(w)}</b> per il colpo finale</small>` : `SEI AL LIMITE!<small>Sta per arrivare il colpo finale</small>`; });
    for (const i of this.chi) {
      const f = i === 2 ? s.b! : s.f[i], k = Math.max(0, f.hp / F.maxHp(i)), v = Math.ceil(k * 100); if (this.rit[i] < k) this.rit[i] = k; else if (f.st !== 'hit' && f.st !== 'volo' && f.st !== 'tenuto') this.rit[i] = Math.max(k, this.rit[i] - 0.008);
      this.set('v' + i, v, () => { this.q['v' + i].style.transform = `scaleX(${v / 100})`; this.q['v' + i].className = v < 25 ? 'poca' : ''; }); const r = Math.ceil(this.rit[i] * 100); this.set('r' + i, r, () => (this.q['r' + i].style.transform = `scaleX(${r / 100})`));
      const g = Math.round((i === 2 ? s.bo!.eq : f.gd) / 4); this.set('g' + i, g, () => { this.q['g' + i].style.transform = `scaleX(${Math.max(0, g) / 25})`; this.q['g' + i].className = g < 9 ? 'poca' : ''; }); if (i === 2) continue;
      const en = Math.floor(f.en); this.set('e' + i, en, () => { this.q['ei' + i].style.transform = `scaleX(${en / 100})`; this.q['e' + i].classList.toggle('piena', en >= 100); });
      this.set('w' + i, s.wins[i], () => this.q['l' + i].querySelectorAll('u').forEach((u, n) => u.classList.toggle('si', n < s.wins[i]))); this.set('fu' + i, +(f.fuT > 0), () => this.q['l' + i].classList.toggle('furia', f.fuT > 0)); this.set('ko' + i, +(f.hp <= 0), () => this.q['l' + i].classList.toggle('andato', f.hp <= 0 && !!F.boss));
      if (this.q['sp' + i]) { const m = 1 - f.m, q = F.squadra ? Math.max(0, f.hps[m] / F.rose[i][m].hp) : 1 - f.aC / 660, z = Math.round(q * 20); this.set('sq' + i, z, () => { this.q['si' + i].style.transform = `scaleX(${z / 20})`; this.q['sp' + i].classList.toggle('no', F.squadra ? z === 0 : z < 20); }); }
      if (this.mT[i] > 0 && --this.mT[i] === 0) this.q['m' + i].className = 'mossa';
    }
    const t = this.p.o.modo === 'allena' ? '∞' : String(Math.max(0, Math.ceil(s.time / 60))); this.set('t', t, () => { this.q.tempo.textContent = t; this.q.tempo.classList.toggle('poco', t !== '∞' && Number(t) <= 10); });
    const G = this.p.o.guida; if (G) { const r = G.riga; this.set('gu', `${r.i}${r.fatto}`, () => { const [e, b, sp] = this.q.guida.children as unknown as HTMLElement[]; e.textContent = `${r.i + 1} di ${G.quanti}`; b.innerHTML = r.fatto || `${r.t}: <kbd>${r.k}</kbd>`; sp.textContent = r.fatto ? '' : r.d; this.q.guida.classList.toggle('fatto', !!r.fatto); this.q.guida.classList.toggle('su', s.phase === 'lotta'); }); this.set('gv', +(s.phase === 'lotta'), () => this.q.guida.classList.toggle('su', s.phase === 'lotta')); this.set('gq', Math.round(r.q * 20), () => this.q.guida.style.setProperty('--q', String(r.fatto ? 1 : r.q))); }
  }
}
