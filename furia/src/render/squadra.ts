import type { Look, Wardrobe } from './body';
import type { Luce } from './pixbody';
import type { Chi as Combattente } from '../game/fighters';
import type { Risposta } from './pittore';

/** 0 non ancora pronto, 1 al lavoro, -1 non disponibile su questo dispositivo (si dipinge come prima, nella pagina) */
export let stato = 0;
type Chi = { arrivo(i: number, n: number, px: ArrayBuffer, box: number[]): void };
let w: Worker | null = null, n = 0, per: Chi | null = null;
export function avvia() {
  if (w || stato < 0) return;
  if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') { stato = -1; return; }
  try {
    w = new Worker(new URL('./pittore.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent<Risposta | 'pronto' | 'no'>) => { if (e.data === 'pronto') stato = 1; else if (e.data === 'no') stato = -1; else per?.arrivo(e.data.chi, e.data.n, e.data.px, e.data.box); };
    w.onerror = () => { stato = -1; w?.terminate(); };
  } catch { stato = -1; }
}
export function chiedi(chi: number, chiede: Chi, L: Look, W: Wardrobe, q: Combattente, ox: number, oy: number, cy: number, dir: number, luce: Luce): number {
  per = chiede; let k = 0; for (const h of W.chains) k += h.c.p.length * 2;
  const stoffe = new Float32Array(k); k = 0; for (const h of W.chains) for (const q of h.c.p) { stoffe[k++] = q.x; stoffe[k++] = q.y; }
  const { def: _d, s: _s, ...look } = L; void _s; void _d;
  w!.postMessage({ chi, n: ++n, q, look, stoffe, ox, oy, cy, dir, luce: { rim: luce.rim, side: luce.side, amb: luce.amb, k: luce.k } }, [stoffe.buffer]); return n;
}
