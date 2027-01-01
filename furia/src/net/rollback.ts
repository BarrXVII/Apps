import { cloneState, type Ev, type Fight, type State } from '../game/fight';

/**
 * Partita online: la stessa simulazione gira sui due dispositivi e in rete viaggiano solo i tasti.
 * Il proprio colpo parte dopo DELAY fotogrammi; se i tasti dell'altro arrivano tardi si tira a
 * indovinare (tiene premuto quello che premeva) e, se era sbagliato, si torna indietro e si rifà.
 * Ogni secondo chi ospita manda anche lo stato intero di un fotogramma già certo: se per qualche
 * motivo i due non coincidono, chi si è unito si riallinea.
 */
export const DELAY = 3;
export const MAX_BACK = 14;
const KEEP = 180;

export type NetMsg =
  | { t: 'i'; f: number; a: number[]; k: number; g: number; p?: number }
  | { t: 'st'; f: number; s: State; p?: number };

export class Rollback {
  /** prossimo fotogramma da simulare */
  frame = 0;
  private mine = new Map<number, number>();
  private theirs = new Map<number, number>();
  /** ultimo fotogramma dell'altro ricevuto senza buchi */
  private got = -1;
  /** ultimo dei miei confermato dall'altro */
  private acked = -1;
  private used = new Map<number, number>();
  private saves = new Map<number, State>();
  private evs = new Map<number, Ev[]>();
  private redo = -1;
  private pendingState: { f: number; s: State } | null = null;
  /** di quanto l'altro è avanti (stima), per non far correre troppo uno dei due */
  private remoteFrame = 0;
  private remoteAhead = 0;
  fixes = 0; rollbacks = 0;
  /** si spedisce un fotogramma ogni tanti: sul server di riserva se ne mandano meno (i tasti viaggiano comunque tutti) */
  ogni = 1; private giro = 0;

  constructor(public fight: Fight, private me: 0 | 1, private send: (m: NetMsg) => void) {
    for (let i = 0; i < DELAY; i++) { this.mine.set(i, 0); this.theirs.set(i, 0); }
    this.got = DELAY - 1;
    this.acked = DELAY - 1;
    this.saves.set(0, cloneState(fight.s));
  }

  receive(m: NetMsg) {
    if (m.t === 'i') {
      for (let i = 0; i < m.a.length; i++) {
        const f = m.f + i;
        if (f <= this.got || this.theirs.has(f)) continue;
        this.theirs.set(f, m.a[i]);
        if (f < this.frame && this.used.get(f) !== m.a[i]) this.redo = this.redo < 0 ? f : Math.min(this.redo, f);
      }
      while (this.theirs.has(this.got + 1)) this.got++;
      this.acked = Math.max(this.acked, m.k);
      if (m.g >= this.remoteFrame) { this.remoteFrame = m.g; this.remoteAhead = m.g - (m.k - DELAY); }
    } else if (this.me === 1) this.pendingState = { f: m.f, s: m.s };
  }

  /** true se siamo troppo avanti e conviene aspettare l'altro */
  get stalled() { return this.frame - this.got > MAX_BACK; }
  get ahead() { return this.frame - this.remoteFrame; }
  /** di quanti fotogrammi siamo davvero avanti, tolto il ritardo della rete che pesa uguale su tutti e due */
  get lead() { return (this.ahead - this.remoteAhead) / 2; }

  private guess(f: number) {
    const v = this.theirs.get(f);
    return v !== undefined ? v : this.theirs.get(this.got) ?? 0;
  }
  private sim(f: number): Ev[] {
    const a = this.mine.get(f) ?? 0, b = this.guess(f);
    this.used.set(f, b);
    const ev = this.me === 0 ? this.fight.step(a, b) : this.fight.step(b, a);
    this.saves.set(f + 1, cloneState(this.fight.s));
    return ev;
  }
  /** eventi nuovi rispetto a quelli già mostrati per quel fotogramma */
  private fresh(f: number, ev: Ev[]): Ev[] {
    const old = this.evs.get(f) ?? [];
    const key = (e: Ev) => e.t + ('who' in e ? e.who : '') + ('k' in e ? e.k + e.what : '') + ('n' in e ? e.n : '') + ('f' in e ? e.f : '');
    // lo stesso effetto spostato di qualche fotogramma non si ripete
    const near = new Set(old.map(key));
    for (let i = 1; i <= 6; i++) for (const m of [f - i, f + i]) for (const e of this.evs.get(m) ?? []) near.add(key(e));
    const out = ev.filter((e) => !near.has(key(e)));
    this.evs.set(f, [...old, ...out]);
    return out;
  }

  /** Avanza di un fotogramma coi miei tasti. Restituisce gli eventi da mostrare, o null se si aspetta. */
  advance(input: number): Ev[] | null {
    const out: Ev[] = [];
    this.fix(out);
    if (this.redo >= 0) {
      const from = this.redo; this.redo = -1;
      const s = this.saves.get(from);
      if (s) {
        this.rollbacks++;
        this.fight.s = cloneState(s);
        for (let f = from; f < this.frame; f++) out.push(...this.fresh(f, this.sim(f)));
      }
    }
    if (this.stalled) { this.flush(); return out.length ? out : null; }
    // un fotogramma già spedito non si riscrive
    if (!this.mine.has(this.frame + DELAY)) this.mine.set(this.frame + DELAY, input);
    this.flush();
    const ev = this.sim(this.frame);
    this.evs.set(this.frame, ev);
    out.push(...ev);
    this.frame++;
    if (this.me === 0 && this.frame % (this.ogni > 1 ? 240 : 60) === 0) {
      const sure = Math.min(this.got + 1, this.frame), s = this.saves.get(sure);
      if (s && this.redo < 0) this.send({ t: 'st', f: sure, s });
    }
    for (const m of [this.used, this.saves, this.evs, this.theirs] as Map<number, unknown>[]) m.delete(this.frame - KEEP);
    this.mine.delete(this.frame - KEEP);
    return out;
  }
  /** rimanda anche i tasti non ancora confermati: un messaggio perso non ferma niente */
  flush() {
    if (++this.giro % this.ogni) return;
    const a: number[] = [], from = this.acked + 1;
    for (let f = from; this.mine.has(f) && a.length < 90; f++) a.push(this.mine.get(f)!);
    this.send({ t: 'i', f: from, a, k: this.got, g: this.frame });
  }
  private fix(out: Ev[]) {
    const p = this.pendingState;
    // si confronta solo quando anche qui quel fotogramma è certo e già simulato
    if (!p || p.f > this.frame || this.got + 1 < p.f || (this.redo >= 0 && this.redo < p.f)) return;
    this.pendingState = null;
    const mine = this.saves.get(p.f);
    if (mine && same(mine, p.s)) return;
    this.fixes++;
    this.saves.set(p.f, p.s);
    this.fight.s = cloneState(p.s);
    for (let f = p.f; f < this.frame; f++) out.push(...this.fresh(f, this.sim(f)));
    this.redo = -1;
  }
}
/** uguali a meno di differenze di calcolo invisibili */
export function same(a: unknown, b: unknown): boolean {
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) < 0.05;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return a === b;
  const A = a as Record<string, unknown>, B = b as Record<string, unknown>, k = Object.keys(A);
  return k.length === Object.keys(B).length && k.every((x) => same(A[x], B[x]));
}
