import type { Ev } from '../game/fight';
import type { Partita } from '../game/partita';
import { viso } from '../render/pixbody';

/** vita, energia, tempo, combo e annunci: tutto fuori dalla tela, così il testo resta nitido */
export class Hud {
  private q: Record<string, HTMLElement> = {}; private rit = [1, 1]; private prima: Record<string, string | number> = {}; private avT = 0; private nT = 0;
  constructor(private el: HTMLElement, private p: Partita, pausa: () => void) {
    const f = p.f, mio = p.o.me ?? 0, lato = (i: number) => `<div class="lato l${i} ${i === mio ? 'mio' : 'suo'}" style="--c0:${p.colori[i][0]};--c1:${p.colori[i][1]};--c2:${p.colori[i][2]}"><div class="volto"></div><div class="barre"><div class="nome"><span>${f.defs[i].name}${p.o.modo === 'due' ? `<small>G${i + 1}</small>` : i === mio ? '<small>TU</small>' : ''}</span><em>${Array.from({ length: p.o.need }, () => '<u></u>').join('')}</em></div><div class="vita"><s></s><i></i></div><div class="sotto"><div class="ener"><i></i><b></b><b></b><b></b></div><div class="guar"><i></i></div></div></div></div>`;
    el.innerHTML = `<div class="alto">${lato(0)}<div class="centro"><div class="tempo"></div><button class="pausa" aria-label="Pausa"><i></i><i></i></button></div>${lato(1)}</div><div class="annuncio"></div><div class="nomesup"></div><div class="nota"></div><div class="attesa">L’altro giocatore è fermo… aspetto</div>`;
    for (const i of [0, 1]) { const s = el.querySelector(`.l${i}`)!; for (const [k, c] of [['v', '.vita i'], ['r', '.vita s'], ['e', '.ener'], ['ei', '.ener i'], ['g', '.guar i']]) this.q[k + i] = s.querySelector(c)!; const r = viso(f.defs[i].id, p.o.skins[i], 44, 44, i ? -1 : 1); s.querySelector('.volto')!.append(r); this.q['l' + i] = s as HTMLElement; }
    for (const k of ['tempo', 'annuncio', 'nomesup', 'nota', 'attesa']) this.q[k] = el.querySelector('.' + k)!;
    el.querySelector<HTMLElement>('.pausa')!.addEventListener('click', pausa); if (p.o.nota) this.q.nota.textContent = p.o.nota;
  }
  private set(k: string, v: string | number, f: () => void) { if (this.prima[k] !== v) { this.prima[k] = v; f(); } }
  annuncia(t: string, cls = '', n = 80) { const a = this.q.annuncio; a.className = 'annuncio'; void a.offsetWidth; a.innerHTML = t; a.className = 'annuncio su ' + cls; this.avT = n; }
  fase(x: Extract<Ev, { t: 'fase' }>) {
    const s = this.p.f.s;
    if (x.f === 'entra') { this.rit = [1, 1]; if (x.round === 1) this.nT = 1; else this.annuncia(s.wins[0] === s.wins[1] && s.wins[0] === this.p.o.need - 1 ? 'ULTIMO ROUND' : `ROUND ${x.round}`, '', 74); }
    if (x.f === 'lotta') { this.nT = 0; this.annuncia(this.p.o.modo === 'allena' ? 'ALLENATI!' : 'COMBATTI!', 'via', 62); }
    if (x.f === 'ko' && x.win < 0) this.annuncia('PARITÀ', '', 110); else if (x.f === 'ko' && s.time <= 0) this.annuncia('TEMPO!', 'ko', 110);
  }
  evento(x: Ev) {
    if (x.t === 'fase') this.fase(x);
    if (x.t === 'ko') { const w = this.p.f.s.f[1 - x.who]; this.annuncia(w.hp >= this.p.f.maxHp(w.i) ? 'K.O.<small>PERFETTO</small>' : 'K.O.', 'ko', 130); }
    // danni e parate li scrive la scena, accanto a chi li prende
    if (this.avT > 0 && (x.t === 'hit' || x.t === 'superhit' || x.t === 'block' || x.t === 'parry' || x.t === 'break')) { this.avT = 0; this.q.annuncio.className = 'annuncio'; }
    if (x.t === 'hit' || x.t === 'superhit') { const l = this.q['l' + (x.t === 'hit' ? x.who : 1 - x.who)]; l.classList.remove('colpo'); void l.offsetWidth; l.classList.add('colpo'); }
    if (x.t === 'super') { const d = this.p.f.defs[x.who], n = this.q.nomesup; n.className = 'nomesup'; void n.offsetWidth; n.innerHTML = `<small>${d.name}</small>${d.supName}`; n.style.setProperty('--c1', this.p.colori[x.who][1]); n.style.setProperty('--c2', this.p.colori[x.who][2]); n.className = 'nomesup su ' + (x.who ? 'dx' : 'sx'); }
    if (x.t === 'superhit' && x.n === 9 || x.t === 'superend') this.q.nomesup.className = 'nomesup';
  }
  attesa(v: boolean) { this.set('att', +v, () => this.q.attesa.classList.toggle('su', v)); }
  replay(v: boolean) { this.el.classList.toggle('rep', v); this.q.nota.textContent = v ? 'REPLAY · tocca per saltare' : this.p.o.nota ?? ''; this.q.annuncio.className = 'annuncio'; }
  disegna() {
    const F = this.p.f, s = F.s;
    if (this.avT > 0 && --this.avT === 0) this.q.annuncio.className = 'annuncio';
    if (this.nT > 0 && s.phase === 'entra' && s.round === 1) { const i = s.pt < 62 ? 0 : s.pt < 124 ? 1 : 2; this.set('pres', i, () => { if (i !== 2) { const d = F.defs[i]; this.q.annuncio.className = 'annuncio'; void this.q.annuncio.offsetWidth; this.q.annuncio.innerHTML = `${d.name}<small>${d.title}</small>`; this.q.annuncio.className = `annuncio su pres p${i}`; this.avT = 0; } else this.annuncia('ROUND 1', '', 30); }); }
    for (const i of [0, 1]) {
      const f = s.f[i], k = Math.max(0, f.hp / F.maxHp(i)), v = Math.ceil(k * 100); if (this.rit[i] < k) this.rit[i] = k; else if (f.st !== 'hit' && f.st !== 'volo' && f.st !== 'tenuto') this.rit[i] = Math.max(k, this.rit[i] - 0.008);
      this.set('v' + i, v, () => { this.q['v' + i].style.transform = `scaleX(${v / 100})`; this.q['v' + i].className = v < 25 ? 'poca' : ''; }); const r = Math.ceil(this.rit[i] * 100); this.set('r' + i, r, () => (this.q['r' + i].style.transform = `scaleX(${r / 100})`));
      const en = Math.floor(f.en); this.set('e' + i, en, () => { this.q['ei' + i].style.transform = `scaleX(${en / 100})`; this.q['e' + i].classList.toggle('piena', en >= 100); }); const g = Math.round(f.gd / 4); this.set('g' + i, g, () => { this.q['g' + i].style.transform = `scaleX(${g / 25})`; this.q['g' + i].className = g < 9 ? 'poca' : ''; });
      this.set('w' + i, s.wins[i], () => this.el.querySelectorAll(`.l${i} u`).forEach((u, n) => u.classList.toggle('si', n < s.wins[i])));
    }
    const t = this.p.o.modo === 'allena' ? '∞' : String(Math.max(0, Math.ceil(s.time / 60))); this.set('t', t, () => { this.q.tempo.textContent = t; this.q.tempo.classList.toggle('poco', t !== '∞' && Number(t) <= 10); });
  }
}
