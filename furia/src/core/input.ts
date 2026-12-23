import { IN } from '../game/fight';
import { sal } from './save';
import { sveglia } from './audio';

const T = matchMedia('(pointer: coarse)');
export const tocco = () => T.matches;
type Mappa = Record<string, number>;
/** chi gioca da solo usa WASD o le frecce, indifferentemente */
const UNO: Mappa = { KeyA: IN.L, KeyD: IN.R, KeyW: IN.U, KeyS: IN.D, Space: IN.U, KeyF: IN.P, KeyG: IN.K, KeyH: IN.S, KeyR: IN.G, KeyT: IN.X, KeyE: IN.G | IN.P, KeyQ: IN.A, ShiftLeft: IN.F };
const DUE: Mappa = { ArrowLeft: IN.L, ArrowRight: IN.R, ArrowUp: IN.U, ArrowDown: IN.D, KeyJ: IN.P, KeyK: IN.K, KeyL: IN.S, KeyI: IN.G, KeyO: IN.X, KeyU: IN.G | IN.P, KeyP: IN.A, ShiftRight: IN.F };
const giu = new Set<string>();
let dito = 0;
export const tasti = { esc: () => {} };
addEventListener('keydown', (e) => { sveglia(); if (e.target instanceof HTMLInputElement) return; if (e.code === 'Escape' && !e.repeat) tasti.esc(); if (attivo && (e.code in UNO || e.code in DUE)) e.preventDefault(); giu.add(e.code); });
addEventListener('keyup', (e) => giu.delete(e.code));
addEventListener('blur', () => { giu.clear(); dito = 0; });
let attivo = false;
const legge = (m: Mappa) => { let b = 0; for (const k in m) if (giu.has(k)) b |= m[k]; return b; };
function pad(i: number) {
  const p = [...(navigator.getGamepads?.() ?? [])].filter((g): g is Gamepad => !!g && g.connected)[i]; if (!p) return 0;
  const B = (n: number) => !!p.buttons[n]?.pressed, x = p.axes[0] ?? 0, y = p.axes[1] ?? 0; let b = 0;
  if (x < -0.45 || B(14)) b |= IN.L; if (x > 0.45 || B(15)) b |= IN.R; if (y > 0.55 || B(13)) b |= IN.D; if (B(0) || B(12)) b |= IN.U; if (B(2)) b |= IN.P; if (B(3)) b |= IN.K; if (B(1)) b |= IN.S; if (B(5)) b |= IN.G; if (B(4)) b |= IN.G | IN.P; if (B(7)) b |= IN.X; if (B(6)) b |= IN.A; if (B(10)) b |= IN.F; return b;
}
export const gamepads = () => [...(navigator.getGamepads?.() ?? [])].filter((g) => g && g.connected).length;
/** comandi di questo fotogramma; `due`: due giocatori sullo stesso dispositivo */
export function comandi(due: boolean): [number, number] {
  if (due) return gamepads() > 1 ? [legge(UNO) | dito | pad(0), legge(DUE) | pad(1)] : [legge(UNO) | dito, legge(DUE) | pad(0)];
  return [legge(UNO) | legge(DUE) | dito | pad(0), 0];
}

// ------------------------------------------------------------------ dita
export const PULSANTI: [string, number, string][] = [['pugno', IN.P, 'Pugno'], ['calcio', IN.K, 'Calcio'], ['salto', IN.U, 'Salto'], ['para', IN.G, 'Para'], ['spec', IN.S, 'Magia'], ['suprema', IN.X, 'Suprema'], ['presa', IN.G | IN.P, 'Presa'], ['aiuto', IN.A, 'Aiuto']];
export class Dita {
  private stick = 0; private bott = new Map<number, number>(); private sid = -1; private ox = 0; private oy = 0;
  private base: HTMLElement; private pomo: HTMLElement; private off: (() => void)[] = [];
  constructor(private el: HTMLElement, squadra = false) {
    el.innerHTML = `<div class="zona-stick"><div class="base"><i></i></div></div><div class="tasti">${PULSANTI.map(([k, , n]) => `<b class="t-${k}" data-k="${k}"><span>${k === 'aiuto' && squadra ? 'Cambio' : n}</span></b>`).join('')}</div>`;
    el.classList.toggle('mancino', sal.mancino); el.style.setProperty('--g', String(sal.grandi));
    this.base = el.querySelector('.base')!; this.pomo = this.base.querySelector('i')!;
    const zona = el.querySelector<HTMLElement>('.zona-stick')!, tas = el.querySelector<HTMLElement>('.tasti')!;
    const on = <K extends keyof HTMLElementEventMap>(n: HTMLElement, k: K, f: (e: HTMLElementEventMap[K]) => void) => { n.addEventListener(k, f, { passive: false }); this.off.push(() => n.removeEventListener(k, f)); };
    on(zona, 'pointerdown', (e) => { e.preventDefault(); sveglia(); if (this.sid >= 0) return; this.sid = e.pointerId; zona.setPointerCapture(e.pointerId); const r = zona.getBoundingClientRect(), b = this.base.offsetWidth / 2; this.ox = Math.min(r.right - b, Math.max(r.left + b, e.clientX)); this.oy = Math.min(r.bottom - b, Math.max(r.top + b, e.clientY)); this.base.style.left = `${this.ox - r.left - b}px`; this.base.style.top = `${this.oy - r.top - b}px`; this.base.style.bottom = 'auto'; this.base.classList.add('su'); this.muovi(e); });
    on(zona, 'pointermove', (e) => { if (e.pointerId === this.sid) this.muovi(e); });
    const via = (e: PointerEvent) => { if (e.pointerId !== this.sid) return; this.sid = -1; this.stick = 0; this.base.classList.remove('su'); this.base.style.cssText = ''; this.pomo.style.transform = ''; this.fine(); };
    on(zona, 'pointerup', via); on(zona, 'pointercancel', via); on(zona, 'lostpointercapture', via);
    // il dito può scivolare da un tasto all'altro
    const quale = (e: PointerEvent) => { let best = 0, d = 1e9; for (const [k, b] of PULSANTI) { const r = tas.querySelector(`.t-${k}`)!.getBoundingClientRect(); if (!r.width) continue; const q = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) - r.width / 2; if (q < d) { d = q; best = b; } } return d < 16 ? best : 0; };
    on(tas, 'pointerdown', (e) => { e.preventDefault(); sveglia(); tas.setPointerCapture(e.pointerId); this.bott.set(e.pointerId, quale(e)); this.fine(); });
    on(tas, 'pointermove', (e) => { if (this.bott.has(e.pointerId)) { this.bott.set(e.pointerId, quale(e)); this.fine(); } });
    const su = (e: PointerEvent) => { this.bott.delete(e.pointerId); this.fine(); };
    on(tas, 'pointerup', su); on(tas, 'pointercancel', su); on(tas, 'lostpointercapture', su);
    on(el, 'contextmenu', (e) => e.preventDefault());
  }
  private muovi(e: PointerEvent) {
    const R = this.base.offsetWidth / 2; let dx = e.clientX - this.ox, dy = e.clientY - this.oy; const d = Math.hypot(dx, dy); if (d > R) { dx *= R / d; dy *= R / d; }
    this.pomo.style.transform = `translate(${dx}px,${dy}px)`; const m = R * 0.34; let b = 0; if (dx < -m) b |= IN.L; if (dx > m) b |= IN.R; if (dy > R * 0.5) b |= IN.D; if (dy < -R * 0.72) b |= IN.U; this.stick = b; this.fine();
  }
  private fine() { let b = this.stick; for (const v of this.bott.values()) b |= v; dito = b; for (const [k, v] of PULSANTI) this.el.querySelector(`.t-${k}`)?.classList.toggle('giu', !!([...this.bott.values()].some((q) => q === v))); }
  private ora = '';
  /** accende i tasti quando si possono usare; `fin`: è il momento del colpo finale */
  energia(en: number, c1: number, aiuto: boolean, pronto: boolean, fin: boolean) {
    const k = `${en < c1}${en >= 100}${aiuto}${pronto}${fin}`; if (k === this.ora) return; this.ora = k; const q = (n: string) => this.el.querySelector('.t-' + n)!.classList;
    q('spec').toggle('no', en < c1 && !fin); q('suprema').toggle('pronta', en >= 100 || fin); q('aiuto').toggle('via', !aiuto); q('aiuto').toggle('no', !pronto);
  }
  chiudi() { for (const f of this.off) f(); this.el.innerHTML = ''; dito = 0; }
}
export function inGioco(v: boolean) { attivo = v; if (!v) { dito = 0; giu.clear(); } }
