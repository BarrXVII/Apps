// L'interfaccia di Barrù: niente targa e niente minimappa. In alto una bussola che si legge girando la testa,
// a sinistra vita e fiato come due pennellate, a destra solo il Taccuino, la mappa e la pausa.
import type { World } from '../game/combat';
import type { Profile } from '../game/save';
import { FAME_CAP, xpToNext } from '../game/quests';
import { trophiesReady } from '../game/bestiary';
import { ULT_MAX } from '../game/combat';
import { h } from '../ui/dom';
import { occhi } from './occhi';

export interface CruscottoHooks { taccuino(): void; mappa(): void; pausa(): void }
interface Tacca { el: HTMLElement; a: number }
const S = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const LIBRO = S('M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6'), CARTA = S('M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14'), PAUSA = S('M8 5v14M16 5v14');
const APERTURA = 1.05;

export class Cruscotto {
  readonly el: HTMLElement;
  private vita = h('i');
  private resta = h('i', { class: 'resta' });
  private num = h('span');
  private fiato = h('i');
  private liv = h('b');
  private esp = h('i');
  private monete = h('b');
  private nastro = h('div', { class: 'bx-nastro' });
  private meta = h('div', { class: 'bx-meta', hidden: true });
  private quanto = h('small');
  private titolo = h('b');
  private passo = h('span');
  private missione = h('button', { class: 'bx-missione', type: 'button' }, this.titolo, this.passo);
  private libro: HTMLButtonElement;
  private tacche: Tacca[] = [];
  private t = 0;
  private ultima = '';
  constructor(hud: HTMLElement, k: CruscottoHooks) {
    const b = (svg: string, n: string, f: () => void) => {
      const e = h('button', { class: 'bx-tasto', type: 'button', 'aria-label': n, html: svg, onclick: f });
      e.addEventListener('pointerdown', (v) => v.stopPropagation());
      return e;
    };
    this.libro = b(LIBRO, 'Taccuino', k.taccuino);
    ['S', '', 'SE', '', 'E', '', 'NE', '', 'N', '', 'NO', '', 'O', '', 'SO', ''].forEach((n, i) => {
      const el = h('span', { class: n.length === 1 ? 'punto' : n ? 'mezzo' : 'tacca' }, n);
      this.nastro.append(el);
      this.tacche.push({ el, a: (i / 16) * Math.PI * 2 });
    });
    this.meta.append(h('i'), this.quanto);
    this.nastro.append(this.meta);
    this.missione.addEventListener('click', k.taccuino);
    this.missione.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el = h('div', { class: 'bx' },
      h('div', { class: 'bx-corpo' }, h('div', { class: 'bx-liv' }, this.liv, h('div', null, this.esp)), h('div', { class: 'bx-barre' }, h('div', { class: 'bx-vita' }, this.resta, this.vita, this.num), h('div', { class: 'bx-fiato' }, this.fiato)), h('div', { class: 'bx-monete' }, h('i', { 'aria-hidden': 'true' }), this.monete)),
      h('div', { class: 'bx-bussola' }, this.nastro, this.missione),
      h('div', { class: 'bx-tasti' }, this.libro, b(CARTA, 'Mappa', k.mappa), b(PAUSA, 'Pausa', k.pausa)));
    hud.classList.add('barru');
    hud.append(this.el);
  }
  aggiorna(dt: number, w: World, p: Profile, q: { title: string; label: string; ready: boolean; dist: number } | null, target: { x: number; z: number } | null) {
    const u = w.hero, v = Math.max(0, Math.min(1, u.hp / u.maxHp));
    this.vita.style.transform = this.resta.style.transform = `scaleX(${v.toFixed(3)})`;
    this.fiato.style.transform = `scaleX(${Math.max(0, Math.min(1, w.needs.sta / 100)).toFixed(3)})`;
    this.el.classList.toggle('male', v < 0.3 && v > 0);
    this.el.classList.toggle('carica', w.team[w.active].ult >= ULT_MAX);
    const W = this.nastro.clientWidth || 300, x = (a: number) => {
      // l'angolo cresce verso sinistra: a destra dello sguardo sta quello più piccolo
      const d = Math.atan2(Math.sin(occhi.yaw - a), Math.cos(occhi.yaw - a));
      return [d, W / 2 + (d / APERTURA) * (W / 2)] as const;
    };
    for (const t of this.tacche) {
      const [d, px] = x(t.a), ok = Math.abs(d) < APERTURA;
      t.el.style.opacity = ok ? String(1 - (Math.abs(d) / APERTURA) ** 3) : '0';
      if (ok) t.el.style.transform = `translateX(${px.toFixed(1)}px) translateX(-50%)`;
    }
    this.meta.hidden = !target || !q || q.dist < 2.5;
    if (target) {
      const [, px] = x(Math.atan2(target.x - u.x, target.z - u.z));
      this.meta.style.transform = `translateX(${Math.max(12, Math.min(W - 12, px)).toFixed(1)}px)`;
      this.meta.classList.toggle('lato', px < 12 || px > W - 12);
    }
    if ((this.t -= dt) > 0) return;
    this.t = 0.15;
    this.num.textContent = String(Math.ceil(Math.max(0, u.hp)));
    this.esp.style.transform = `scaleX(${p.fame >= FAME_CAP ? 1 : Math.min(1, p.xp / xpToNext(p.fame))})`;
    this.liv.textContent = String(p.fame);
    this.monete.textContent = String(p.coins + w.coins);
    this.quanto.textContent = q ? `${Math.round(q.dist)} m` : '';
    const k = q ? `${q.title}|${q.label}|${q.ready}` : '';
    if (k !== this.ultima) {
      this.ultima = k;
      this.missione.hidden = !q;
      if (q) (this.titolo.textContent = q.title), (this.passo.textContent = q.label), this.missione.classList.toggle('pronta', q.ready);
    }
    this.libro.classList.toggle('nuovo', p.points > 0 || trophiesReady(p).length > 0);
  }
}
