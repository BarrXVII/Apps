// Il dito a destra: gira la testa quando si esplora, disegna i segni quando si combatte.
// Cerchio e V = le due abilità, saetta = suprema. Colpo, parata e schivata sono tasti normali.
import { FINESTRA, seguiti, trovaCombo, type Combo } from './combo';
import type { World } from '../game/combat';
import { play } from '../audio';
import { h } from '../ui/dom';
import { mani } from './mani';
import { arti } from './arti';
import { ARTI } from './albero';
import { occhi } from './occhi';
import { FORMA, riconosci, type P, type Segno } from './rune';

const COL: Record<Segno, [string, string]> = {
  linea: ['#fff3d0', '#ffb35a'], cerchio: ['#e8f6ff', '#5ab4ff'], vu: ['#eafff4', '#3fe0b0'], tetto: ['#f4faff', '#9fc0e0'], saetta: ['#fff0ff', '#c46aff'],
  ...(Object.fromEntries(ARTI.map((a) => [a.segno, ['#ffffff', a.color]])) as Record<'triangolo' | 'spirale' | 'enne' | 'emme' | 'cappio', [string, string]>),
};
type Brace = { x: number; y: number; vx: number; vy: number; t: number; max: number; r: number; c: string };

/** Icona di un segno per i tasti. */
export function iconaSegno(s: Segno) {
  // la forma, centrata nel riquadro
  const xs = FORMA[s].map((a) => a[0]), ys = FORMA[s].map((a) => a[1]), mx = (Math.min(...xs) + Math.max(...xs)) / 2, my = (Math.min(...ys) + Math.max(...ys)) / 2;
  const d = FORMA[s].map(([x, y], i) => `${i ? 'L' : 'M'}${(16 + (x - mx) * 24).toFixed(1)} ${(16 + (y - my) * 24).toFixed(1)}`).join('');
  return `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="${d}" fill="none" stroke="#000a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${COL[s][1]}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${COL[s][0]}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}

class Segni {
  readonly tela = h('canvas', { class: 'segni-tela', 'aria-hidden': 'true' });
  private voce = h('div', { class: 'segni-voce', hidden: true });
  readonly tasto = h('button', { class: 'segni-tasto', type: 'button', 'aria-label': 'Disegna i segni delle magie' }, h('span', { class: 'segni-ic' }), h('span', { class: 'ab-label' }, 'Segni'));
  private mirino = h('div', { class: 'segni-mirino', hidden: true, 'aria-hidden': 'true' });
  private g = this.tela.getContext('2d')!;
  private dito: { id: number; x: number; y: number; t: number; guarda: boolean; mouse: boolean; p: P[] } | null = null;
  private lampo: { p: P[]; s: Segno | null; t: number; x: number; y: number; r: number } | null = null;
  private braci: Brace[] = [];
  private mondo: World | null = null;
  private voceT = 0;
  private pulita = true;
  private stato = '';
  /** durante una scena nessun dito vale, nemmeno quello già appoggiato */
  fermi = false;
  /** segni riusciti, per l'aiuto dei primi minuti e per le prove */
  conta: Record<string, number> = {};
  /** avvisa quando un segno riesce davvero */
  riuscito: (s: Segno) => void = () => {};
  /** l'ultimo segno riuscito: per qualche secondo il prossimo può fondercisi */
  private ultimo: { s: Segno; t: number } | null = null;
  /** una riga dritta: un ordine per Ares (null = non c'è) */
  ordine: () => string | null = () => null;
  combinato: (c: Combo) => void = () => {};
  /** perché adesso non si può (mani occupate) */
  vietato: () => string | null = () => null;
  private fila = h('div', { class: 'arti-fila', 'aria-hidden': 'true' });
  private chip: { id: string; el: HTMLElement; cd: HTMLElement }[] = [];

  monta(hud: HTMLElement) {
    this.mirino.innerHTML = '<svg viewBox="0 0 100 100"><g fill="none" stroke-linecap="round"><path d="M50 6A44 44 0 0 1 88 28M94 50A44 44 0 0 1 72 88M50 94A44 44 0 0 1 12 72M6 50A44 44 0 0 1 28 12"/><path d="M50 0v13M100 50H87M50 100V87M0 50h13"/></g></svg>';
    hud.append(this.tela, this.mirino, this.voce, this.fila, this.ecoEl);
    this.tasto.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      const no = this.vietato();
      if (no) return this.di(no, '#c8d0d8');
      occhi.alterna();
      play('tap');
    });
    hud.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  collega(w: World | null) {
    this.mondo = w;
    this.lascia();
  }
  lascia() {
    this.dito = null;
    occhi.tempo = 1;
    occhi.segni = false;
    mani.smetti();
    this.mirino.hidden = true;
  }

  // ───────── dito ─────────
  /** Vero se il tocco è per la mano destra (guardare o disegnare): il joystick non lo prende. */
  giu(e: PointerEvent): boolean {
    if (this.fermi) return true;
    const mouse = e.pointerType === 'mouse';
    if (!mouse && e.clientX < window.innerWidth * (occhi.segni ? 0.16 : 0.42)) return false;
    if (this.dito) return true;
    this.dito = { id: e.pointerId, x: e.clientX, y: e.clientY, t: 0, guarda: !occhi.segni || e.button === 2, mouse, p: [[e.clientX, e.clientY]] };
    return true;
  }
  muovi(e: PointerEvent) {
    const d = this.dito;
    if (!d || d.id !== e.pointerId) return;
    // tutti i punti fra un fotogramma e l'altro: i cerchi veloci restano tondi
    const tutti = e.getCoalescedEvents?.() ?? [];
    for (const q of tutti.length ? tutti : [e]) {
      const u = d.p[d.p.length - 1];
      if (Math.hypot(q.clientX - u[0], q.clientY - u[1]) >= 3) d.p.push([q.clientX, q.clientY]);
    }
    if (d.guarda) {
      const k = 0.0052 * Math.min(1.4, 844 / Math.max(500, window.innerWidth) + 0.1);
      occhi.gira((e.clientX - d.x) * k, (e.clientY - d.y) * k * 0.85);
    } else if (Math.random() < 0.7) this.brace(e.clientX, e.clientY, 'linea', 1);
    d.x = e.clientX;
    d.y = e.clientY;
  }
  su(e: PointerEvent, annulla = false) {
    const d = this.dito;
    if (!d || d.id !== e.pointerId) return;
    this.dito = null;
    occhi.tempo = 1;
    const w = this.mondo;
    if (!w || annulla) return;
    const lungo = this.misura(d.p);
    if (lungo < 14) return;
    if (d.guarda) return;
    this.esegui(riconosci(d.p), d.p);
  }
  private misura(p: P[]) {
    const xs = p.map((a) => a[0]), ys = p.map((a) => a[1]);
    return Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  }

  private esegui(s: Segno | null, p: P[]) {
    const w = this.mondo!;
    if (mani.occupate) return;
    const xs = p.map((a) => a[0]), ys = p.map((a) => a[1]);
    this.lampo = { p, s, t: 0, x: (Math.max(...xs) + Math.min(...xs)) / 2, y: (Math.max(...ys) + Math.min(...ys)) / 2, r: Math.max(60, Math.min(150, this.misura(p) * 0.72)) };
    // una riga dritta non è un segno: se c'è Ares, è un ordine
    if (s === 'linea') {
      const r = this.ordine();
      if (r) this.di(r, '#9fd0ff'), (occhi.segni = r.startsWith('Ares,') ? false : occhi.segni);
      return;
    }
    const arte = s && arti.di(s);
    if (!s || (!arte && s !== 'cerchio' && s !== 'vu' && s !== 'saetta')) return (this.lampo.s = null), this.di('Segno non riuscito', '#ff9a8a');
    this.conta[s] = (this.conta[s] ?? 0) + 1;
    for (const q of p) this.brace(q[0], q[1], s, s === 'saetta' ? 3 : 1);
    const slot = w.team[w.active];
    const c = trovaCombo(this.ultimo?.s ?? null, s);
    if (c && !arti.resta(`combo:${c.id}`)) {
      return this.lancia(s, () => {
        if (!arti.combo(w, c)) return;
        this.ultimo = null;
        this.combinato(c);
      });
    }
    if (arte) {
      const r = arti.resta(arte.id);
      if (r > 0) return this.di(`${arte.name}: ancora ${Math.ceil(r)} s`, '#c8d0d8');
      return this.lancia(s, () => void arti.lancia(w, arte));
    }
    if (s === 'saetta') {
      if (!w.canUseUlt()) return this.di('La suprema non è ancora carica', '#d8b0ff');
      return this.lancia(s, () => (w.input.ult = true));
    }
    const quale = s === 'cerchio' ? 0 : 1, ab = quale ? slot.skill2 : slot.skill;
    if (!ab) return this.di('Seconda abilità da sbloccare', '#c8d0d8');
    const cd = quale ? slot.skillCd2 : slot.skillCd;
    if (cd > 0) return this.di(`${ab.name}: ancora ${Math.ceil(cd)} s`, '#c8d0d8');
    this.lancia(s, () => (quale ? (w.input.skill2 = true) : (w.input.skill = true)));
  }
  /** Segno riuscito: il tempo riparte, tornano i tasti, l'eroe lo traccia con la mano e poi lancia. */
  private lancia(s: Segno, via: () => void) {
    occhi.segni = false;
    mani.traccia(s, COL[s][1], via);
    this.ultimo = { s, t: FINESTRA };
    this.riuscito(s);
  }
  private di(t: string, c: string) {
    this.voce.textContent = t;
    this.voce.style.color = c;
    this.voce.hidden = false;
    this.voce.style.animation = 'none';
    void this.voce.offsetWidth;
    this.voce.style.animation = '';
    this.voceT = 2.2;
  }

  // ───────── ogni fotogramma ─────────
  aggiorna(dt: number) {
    const w = this.mondo;
    if (this.voceT > 0 && (this.voceT -= dt) <= 0) this.voce.hidden = true;
    if (this.ultimo && (this.ultimo.t -= dt) <= 0) this.ultimo = null;
    const seme = this.ultimo && seguiti(this.ultimo.s).length ? this.ultimo.s : null;
    if (seme !== this.eco) this.mostraEco(seme);
    if (w) {
      const d = this.dito;
      if (d) {
        d.t += dt;
      }
    }
    // coi segni aperti il mondo rallenta, e riparte appena il segno è fatto
    occhi.tempo += ((occhi.segni ? 0.18 : 1) - occhi.tempo) * Math.min(1, dt * (occhi.segni ? 10 : 14));
    this.punta();
    if (occhi.segni) this.aggiornaFila();
    occhi.tocca = !!this.dito?.guarda;
    const st = `${occhi.segni}`;
    if (st !== this.stato) {
      this.stato = st;
      this.tasto.classList.toggle('segna', occhi.segni);
      this.tasto.lastElementChild!.textContent = occhi.segni ? 'Chiudi' : 'Segni';
      this.tasto.parentElement?.parentElement?.classList.toggle('modo-segni', occhi.segni);
      if (occhi.segni) this.rifaiFila();
    }
    this.disegna(dt);
  }

  private eco: Segno | null = null;
  private ecoEl = h('div', { class: 'segno-eco', hidden: true, 'aria-hidden': 'true' });
  /** Il primo segno resta nell'aria, piccolo, finché il prossimo può fondersi con lui. */
  private mostraEco(s: Segno | null) {
    this.eco = s;
    this.ecoEl.hidden = !s;
    if (!s) return;
    this.ecoEl.innerHTML = iconaSegno(s) + '<b>+</b>';
    this.ecoEl.style.color = COL[s][0];
  }
  /** Le magie dell'albero: una fila in basso, col segno, il nome corto e i secondi che mancano. */
  private rifaiFila() {
    this.fila.textContent = '';
    this.chip = arti.sapute.map((a) => {
      const ic = h('span', { class: 'arte-ic' }), cd = h('b', { class: 'arte-cd' });
      ic.innerHTML = iconaSegno(a.segno);
      const el = h('div', { class: 'arte-chip', style: { '--ac': a.color } }, ic, cd, h('small', null, a.breve));
      this.fila.append(el);
      return { id: a.id, el, cd };
    });
  }
  private aggiornaFila() {
    for (const c of this.chip) {
      const r = arti.resta(c.id), v = r > 0 ? String(Math.ceil(r)) : '';
      if (c.cd.textContent !== v) (c.cd.textContent = v), c.el.classList.toggle('riposa', r > 0);
    }
  }
  /** Il mirino si stringe sul nemico agganciato finché il segno non è lanciato. */
  private punta() {
    const p = (occhi.segni || mani.occupate) && occhi.mira ? occhi.schermo(occhi.mira) : null;
    this.mirino.hidden = !p;
    if (p) this.mirino.style.transform = `translate(${p[0].toFixed(1)}px, ${p[1].toFixed(1)}px) scale(${p[2].toFixed(3)})`;
  }
  private brace(x: number, y: number, s: Segno, n: number) {
    for (let i = 0; i < n && this.braci.length < 160; i++) {
      const a = Math.random() * 6.28, v = 20 + Math.random() * 90;
      this.braci.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: 0, max: 0.35 + Math.random() * 0.45, r: 1 + Math.random() * 2, c: COL[s][Math.random() < 0.4 ? 0 : 1] });
    }
  }
  /** Tratto a pennello: più sottile alle punte, alone colorato e anima chiara. */
  private tratto(p: P[], [chiaro, scuro]: [string, string], forza: number, op: number) {
    const g = this.g, n = p.length;
    if (n < 2) return;
    for (const [c, l, o] of [[scuro, 20, 0.16], [scuro, 10, 0.4], [chiaro, 4.5, 0.95]] as const) {
      g.strokeStyle = c;
      g.globalAlpha = o * op;
      for (let i = 1; i < n; i++) {
        const k = i / (n - 1);
        g.lineWidth = Math.max(0.8, l * forza * (0.35 + 0.65 * Math.min(1, k * 4)) * (0.55 + 0.45 * Math.min(1, (1 - k) * 6 + 0.3)));
        g.beginPath();
        g.moveTo(p[i - 1][0], p[i - 1][1]);
        g.lineTo(p[i][0], p[i][1]);
        g.stroke();
      }
    }
    g.globalAlpha = 1;
  }
  private disegna(dt: number) {
    const d = this.dito, vivo = (d && !d.guarda && d.p.length > 1) || this.lampo || this.braci.length;
    if (!vivo && this.pulita) return;
    const k = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight, g = this.g;
    if (this.tela.width !== Math.round(W * k) || this.tela.height !== Math.round(H * k)) (this.tela.width = Math.round(W * k)), (this.tela.height = Math.round(H * k));
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, W, H);
    this.pulita = !vivo;
    if (!vivo) return;
    g.lineCap = g.lineJoin = 'round';
    g.globalCompositeOperation = 'lighter';
    if (d && !d.guarda) this.tratto(d.p, COL.linea, 1, 1);
    const l = this.lampo;
    if (l) {
      l.t += dt;
      const D = l.s === 'linea' ? 0.18 : 0.32, q = l.t / D;
      if (q >= 1) this.lampo = null;
      else if (!l.s) this.tratto(l.p.map(([x, y]): P => [x + Math.sin(l.t * 70) * 5 * (1 - q), y]), ['#ffd0c8', '#c03a2a'], 0.8, 1 - q);
      else if (l.s === 'linea') this.tratto(l.p, COL.linea, 1 - q * 0.6, 1 - q);
      else {
        // il segno storto si raddrizza nella runa perfetta, brucia e si allarga svanendo
        const e = Math.min(1, q / 0.3), f = FORMA[l.s], R = l.r * (1 + Math.max(0, q - 0.3) * 0.9);
        this.tratto(l.p, COL[l.s], 1, Math.max(0, 1 - q * 3));
        this.tratto(f.map(([x, y]): P => [l.x + (x - 0.5) * R * 1.5, l.y + (y - 0.5) * R * 1.5]), COL[l.s], 1.5 + e * 0.6, e * Math.min(1, (1 - q) * 1.8));
      }
    }
    for (const b of this.braci) {
      b.t += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 120 * dt;
      const a = 1 - b.t / b.max;
      if (a <= 0) continue;
      g.globalAlpha = a;
      g.strokeStyle = b.c;
      g.lineWidth = b.r * a;
      g.beginPath();
      g.moveTo(b.x, b.y);
      g.lineTo(b.x - b.vx * 0.03, b.y - b.vy * 0.03);
      g.stroke();
    }
    this.braci = this.braci.filter((b) => b.t < b.max);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
}
export const segni = new Segni();
