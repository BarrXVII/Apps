// Barrù, il Gigante delle Nebbie: il boss errante delle Terre di Pietranera.
//
// Non ha una tana: cammina piano lungo un grande giro attorno al villaggio, da una regione all'altra,
// e non entra MAI nel villaggio (il giro gli resta lontano e, se insegue qualcuno fin lì, si ferma).
// Dove si trova dipende solo dal tempo del mondo (`tempo`): così chi ospita e chi si unisce lo vedono
// nello stesso posto, e la mappa può segnare le sue orme anche da lontano.
//
// Si annuncia da lontano (passi che scuotono la camera, un richiamo, la nebbia), combatte in tre fasi
// con colpi sempre avvisati (il gesto "ma che vuoi?" è l'anticipazione dei colpi forti) e, come gli
// altri boss, torna più forte un giorno di gioco dopo ogni vittoria (rematch.ts).
// Qui ci sono solo regole e numeri: il mondo (combat.ts) gli passa quello che serve.
import { tileAt, FLOOR } from './dungeon';
import { LAIRS, VILLAGE, VILLAGE_R, type OverworldData } from './overworld';
import { AVAMPOSTI, distanza } from './avamposti';
import type { Zone, Projectile } from './combat';

export const BARRU = 'boss-barru';
export const BARRU_NAME = 'Barrù, il Gigante delle Nebbie';
/** colore della sua nebbia e dei suoi colpi */
export const MIST = '#cfd8e3';
export const MIST_DARK = '#7a8696';
/** occhi che si accendono nelle fasi avanzate */
export const EYES = '#9fe7ff';

/** caselle al secondo lungo il giro quando nessuno lo disturba (un giro intero dura un giorno e mezzo circa) */
export const ROAM_SPEED = 0.5;
/** si sveglia (entrata epica) quando un eroe arriva a questa distanza */
export const WAKE_R = 11;
/** i passi si sentono e scuotono la camera fino a qui */
export const STEP_HEAR_R = 46;
/** il richiamo da lontano: una volta sola quando ci si avvicina */
export const CALL_R = 34;
/** lascia perdere se l'eroe scappa oltre questa distanza (e torna al suo giro) */
export const GIVE_UP_R = 24;
/** non mette mai piede a meno di questo dal centro del villaggio */
export const VILLAGE_KEEP = VILLAGE_R + 9;
/** il giro passa almeno a questa distanza dal centro del villaggio */
const ROUTE_KEEP = VILLAGE_R + 5;
/** e gira al largo dagli avamposti alleati */
const POST_KEEP = 6;

export interface Route {
  /** punti del giro (centro delle caselle), chiuso: dopo l'ultimo si torna al primo */
  pts: [number, number][];
  /** lunghezza percorsa fino a ogni punto */
  cum: number[];
  len: number;
}

/** I giri già calcolati: uno per ogni gigante errante, sulla stessa mappa. */
const cache = new Map<string, { d: OverworldData; r: Route }>();

/** Una casella dove il gigante sta in piedi: libera con tutte le vicine (è largo). */
function roomy(d: OverworldData, x: number, y: number): boolean {
  return tileAt(d, x, y) === FLOOR && tileAt(d, x - 1, y) === FLOOR && tileAt(d, x + 1, y) === FLOOR && tileAt(d, x, y - 1) === FLOOR && tileAt(d, x, y + 1) === FLOOR;
}

/** Il giro di Barrù sulla mappa (calcolato una volta: stessa mappa, stesso giro). */
export const barruRoute = (d: OverworldData): Route => giroErrante(d, BARRU, 118, 0.2);

/** Un giro attorno al villaggio, fuori dalle sue mura: `R` quanto sta largo, `a0` da che angolo parte. */
export function giroErrante(d: OverworldData, chi: string, R: number, a0: number): Route {
  // il giro resta quello di sempre: si calcola sulla terraferma di prima del mare
  d = d.mare?.terra ?? d;
  const fatto = cache.get(chi);
  if (fatto?.d === d) return fatto.r;
  const W = d.w;
  const H = d.h;
  const N = W * H;
  const ok = new Uint8Array(N);
  const cost = new Float32Array(N);
  const tw = d.tower;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (Math.hypot(x - VILLAGE.x, y - VILLAGE.y) < ROUTE_KEEP) continue;
      if (Math.hypot(x - tw.x, y - tw.y) < 14) continue;
      if (AVAMPOSTI.some((a) => Math.abs(x - a.x) < 28 && distanza(a, x + 0.5, y + 0.5) < POST_KEEP)) continue;
      if (!roomy(d, x, y)) continue;
      ok[i] = 1;
      // lontano dalle tane degli altri boss (due boss insieme sarebbero troppi)
      let c = 1;
      for (const l of Object.values(LAIRS)) if (Math.hypot(x - l.x, y - l.y) < 16) c += 6;
      cost[i] = c;
    }
  // solo la terra più grande tutta collegata (niente isole di caselle da cui non si esce)
  const comp = new Int32Array(N).fill(-1);
  let bigC = -1;
  let bigN = 0;
  const stack: number[] = [];
  for (let i = 0, c = 0; i < N; i++) {
    if (!ok[i] || comp[i] >= 0) continue;
    let n = 0;
    comp[i] = c;
    stack.push(i);
    while (stack.length) {
      const j = stack.pop()!;
      n++;
      const x = j % W;
      for (const k of [j - 1, j + 1, j - W, j + W]) {
        if (k < 0 || k >= N || !ok[k] || comp[k] >= 0) continue;
        if ((k === j - 1 && x === 0) || (k === j + 1 && x === W - 1)) continue;
        comp[k] = c;
        stack.push(k);
      }
    }
    if (n > bigN) ((bigN = n), (bigC = c));
    c++;
  }
  for (let i = 0; i < N; i++) if (comp[i] !== bigC) ok[i] = 0;
  // otto tappe attorno al villaggio: una per ogni regione che tocca
  const stops: [number, number][] = [];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + a0;
    const cx = Math.round(VILLAGE.x + Math.cos(a) * R);
    const cy = Math.round(VILLAGE.y + Math.sin(a) * R);
    let best = -1;
    let bd = Infinity;
    for (let y = Math.max(2, cy - 45); y < Math.min(H - 2, cy + 45); y++)
      for (let x = Math.max(2, cx - 45); x < Math.min(W - 2, cx + 45); x++) {
        const i = y * W + x;
        if (!ok[i]) continue;
        const dd = (x - cx) ** 2 + (y - cy) ** 2 + (cost[i] > 1 ? 4000 : 0);
        if (dd < bd) ((bd = dd), (best = i));
      }
    if (best >= 0) stops.push([best % W, Math.floor(best / W)]);
  }
  // le regioni si toccano quasi solo attraverso il villaggio: il giro non può chiudersi ad anello.
  // Barrù va avanti e indietro: dai ghiacci a ovest, per le dune e la selva, la palude, la cenere e
  // il cimitero, fino al bosco; poi torna sui suoi passi (l'ordine è quello col cammino più corto).
  const order = [3, 2, 1, 0, 7, 6, 5, 4].filter((i) => i < stops.length);
  const leg: number[] = [];
  const dist = new Float32Array(N);
  const prev = new Int32Array(N);
  for (let s = 0; s < order.length - 1; s++) {
    const [ax, ay] = stops[order[s]];
    const [bx, by] = stops[order[s + 1]];
    const path = dijkstra(W, H, ok, cost, ay * W + ax, by * W + bx, dist, prev);
    if (!path) continue;
    for (let j = leg.length ? 1 : 0; j < path.length; j++) leg.push(path[j]);
  }
  // andata e ritorno (senza ripetere i due capolinea)
  const full = leg.concat(leg.slice(1, -1).reverse());
  const pts: [number, number][] = full.map((i) => [(i % W) + 0.5, Math.floor(i / W) + 0.5]);
  // un punto ogni casella è troppo fitto per camminare dritto: si tiene un punto ogni 3
  const thin = pts.filter((_, i) => i % 3 === 0);
  const cum: number[] = [0];
  for (let i = 1; i <= thin.length; i++) {
    const a = thin[i - 1];
    const b = thin[i % thin.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const r: Route = { pts: thin, cum, len: cum[thin.length] };
  cache.set(chi, { d, r });
  return r;
}

export function dijkstra(W: number, H: number, ok: Uint8Array, cost: Float32Array, from: number, to: number, dist: Float32Array, prev: Int32Array): number[] | null {
  dist.fill(Infinity);
  prev.fill(-1);
  // mucchio binario di indici, ordinato per distanza
  const heap: number[] = [from];
  dist[from] = 0;
  const push = (i: number) => {
    heap.push(i);
    let c = heap.length - 1;
    while (c > 0) {
      const p = (c - 1) >> 1;
      if (dist[heap[p]] <= dist[heap[c]]) break;
      [heap[p], heap[c]] = [heap[c], heap[p]];
      c = p;
    }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      let c = 0;
      for (;;) {
        const l = c * 2 + 1;
        const r = l + 1;
        let m = c;
        if (l < heap.length && dist[heap[l]] < dist[heap[m]]) m = l;
        if (r < heap.length && dist[heap[r]] < dist[heap[m]]) m = r;
        if (m === c) break;
        [heap[m], heap[c]] = [heap[c], heap[m]];
        c = m;
      }
    }
    return top;
  };
  const done = new Uint8Array(W * H);
  while (heap.length) {
    const i = pop();
    if (done[i]) continue;
    done[i] = 1;
    if (i === to) break;
    const x = i % W;
    const y = (i - x) / W;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const j = ny * W + nx;
        if (!ok[j] || done[j]) continue;
        // in diagonale solo se le due caselle accanto sono libere (niente angoli tagliati)
        if (dx && dy && (!ok[y * W + nx] || !ok[ny * W + x])) continue;
        const nd = dist[i] + cost[j] * (dx && dy ? Math.SQRT2 : 1);
        if (nd < dist[j]) {
          dist[j] = nd;
          prev[j] = i;
          push(j);
        }
      }
  }
  if (!Number.isFinite(dist[to])) return null;
  const out: number[] = [];
  for (let i = to; i !== -1; i = prev[i]) out.push(i);
  return out.reverse();
}

/** Il punto del giro a `s` caselle dall'inizio (con la direzione in cui cammina). */
export function routeAt(r: Route, s: number): { x: number; z: number; face: number } {
  const L = r.len;
  let t = ((s % L) + L) % L;
  // ricerca binaria del tratto
  let lo = 0;
  let hi = r.pts.length - 1;
  while (lo < hi) {
    const m = (lo + hi + 1) >> 1;
    if (r.cum[m] <= t) lo = m;
    else hi = m - 1;
  }
  const a = r.pts[lo];
  const b = r.pts[(lo + 1) % r.pts.length];
  const seg = r.cum[lo + 1] - r.cum[lo] || 1;
  t = (t - r.cum[lo]) / seg;
  return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, face: Math.atan2(b[0] - a[0], b[1] - a[1]) };
}

/** Dove si trova Barrù sul suo giro a quest'ora del mondo. */
export function barruAt(d: OverworldData, tempo: number): { x: number; z: number; face: number } {
  return routeAt(barruRoute(d), tempo * ROAM_SPEED);
}

/** Le orme lasciate dietro di sé (dalla più vecchia alla più fresca), per la mappa. */
export function barruTrail(d: OverworldData, tempo: number, n = 8, every = 9): { x: number; z: number; face: number }[] {
  return trailOn(barruRoute(d), tempo * ROAM_SPEED, n, every);
}
/** Le orme dietro al punto `s` di un giro. */
export function trailOn(r: Route, s: number, n: number, every: number): { x: number; z: number; face: number }[] {
  const out: { x: number; z: number; face: number }[] = [];
  for (let i = n; i >= 1; i--) out.push(routeAt(r, s - i * every));
  return out;
}

/** Troppo vicino al villaggio per un gigante: qui non mette piede. */
export function nearVillage(x: number, z: number): boolean {
  return Math.hypot(x - VILLAGE.x - 0.5, z - VILLAGE.y - 0.5) < VILLAGE_KEEP;
}

// ───────────────────────── combattimento: tre fasi ─────────────────────────

/** Fase dalla vita che gli resta. */
export function barruPhase(hp: number, maxHp: number): 1 | 2 | 3 {
  const k = hp / Math.max(1, maxHp);
  return k > 0.66 ? 1 : k > 0.33 ? 2 : 3;
}

export const PHASE_LINES: Record<1 | 2 | 3, string> = {
  1: 'Ma che vuoi? Ma chi ti conosce?',
  2: 'Adesso mi hai stufato. Sale la nebbia!',
  3: 'BASTA! Vi schiaccio tutti!',
};

/** Le provocazioni del gesto "ma che vuoi?" (una a caso prima dei colpi forti). */
export const TAUNTS = ['Ma che vuoi?', 'Ma che stai a fa’?', 'Eh? Eh?!', 'Ma dove vai?', 'Ma va’ là!'];

type ZoneIn = Partial<Zone> & Pick<Zone, 'kind' | 'x' | 'z' | 'r'>;

export interface BarruCtx {
  atk: number;
  u: { id: number; x: number; z: number; hp: number; maxHp: number; dirX: number; dirZ: number; face: number; state: string; stateT: number };
  t: { x: number; z: number };
  move: number;
  enraged: boolean;
  rng: { range(a: number, b: number): number; next(): number };
  zone(z: ZoneIn): void;
  ring(n: number, kind: Projectile['kind'], speed: number, color: string, k?: number): void;
  minion(id: string, n: number): void;
  aimAt(x: number, z: number): void;
  text(s: string, color: string): void;
  shake(a: number): void;
  /** effetti della scena: fase nuova, gesto, pestone (grafica e suoni) */
  fx(what: 'fase' | 'gesto' | 'pestone' | 'masso', ph: number, tx?: number, tz?: number): void;
  /** il pallone di Avrà Aura: dove e quando tocca terra (solo grafica) */
  palla?(pts: [number, number, number][]): void;
  /** fa partire qualcosa fra `t` secondi (se Barrù è ancora in piedi) */
  later(t: number, fn: () => void): void;
}

const seen = new Map<number, number>();

/** Per i test: dimentica le fasi viste. */
export function resetBarru() {
  seen.clear();
}

/**
 * Le mosse speciali, una ogni 4,5-6 secondi (alternando `move` 0 e 1). Ogni colpo è avvisato: un
 * cerchio rosso o un bersaglio a terra che si accende PRIMA, e per i colpi forti il gesto
 * "ma che vuoi?" (stato 'gesto', in cui resta fermo e si vede bene).
 */
export function barruSpecial(c: BarruCtx): void {
  const { u, t, atk, rng } = c;
  const ph = barruPhase(u.hp, u.maxHp);
  if (seen.get(u.id) !== ph) {
    seen.set(u.id, ph);
    c.text(PHASE_LINES[ph], ph === 1 ? MIST : EYES);
    c.shake(0.45 + ph * 0.1);
    c.fx('fase', ph);
    // ogni fase si apre con un'onda di nebbia avvisata attorno a lui
    c.zone({ kind: 'avviso', x: u.x, z: u.z, r: 3.6 + ph * 0.5, delay: 1.25, t: 0.01, once: true, color: '#ff5555' });
    c.zone({ kind: 'onda', x: u.x, z: u.z, r: 3.6 + ph * 0.5, delay: 1.3, t: 0.05, dmg: atk * 1.1, slow: 0.4, once: true, color: MIST, style: 'vento' });
    u.state = 'gesto';
    u.stateT = 1.2;
    return;
  }
  const taunt = TAUNTS[Math.floor(rng.next() * TAUNTS.length)];
  if (ph === 1) {
    if (c.move === 0) {
      // il gesto, poi il pestone: un'onda tutto attorno (scappa fuori dal cerchio)
      c.aimAt(t.x, t.z);
      u.state = 'gesto';
      u.stateT = 1.15;
      c.text(taunt, MIST);
      c.fx('gesto', ph);
      c.zone({ kind: 'avviso', x: u.x, z: u.z, r: 4.2, delay: 1.2, t: 0.01, once: true, color: '#ff5555' });
      c.zone({ kind: 'onda', x: u.x, z: u.z, r: 4.2, delay: 1.25, t: 0.05, dmg: atk * 1.5, stun: 0.35, once: true, color: MIST, style: 'roccia' });
    } else {
      // calcio di nebbia: una fila di sbuffi che corre verso di te, uno dopo l'altro
      c.aimAt(t.x, t.z);
      const n = c.enraged ? 8 : 6;
      for (let i = 1; i <= n; i++) {
        const d = 0.8 + i * 1.25;
        c.zone({ kind: 'esplosione', x: u.x + u.dirX * d, z: u.z + u.dirZ * d, r: 1.15, delay: 0.85 + i * 0.11, t: 0.05, dmg: atk * 1.15, once: true, color: MIST, style: 'vento' });
      }
      c.text('Via di qua!', MIST);
    }
    return;
  }
  if (ph === 2) {
    if (c.move === 0) {
      // il masso: lo strappa da terra e lo lancia dove sei; il bersaglio si accende a terra
      c.aimAt(t.x, t.z);
      u.state = 'gesto';
      u.stateT = 1.0;
      c.fx('masso', ph, t.x, t.z);
      c.text(taunt, EYES);
      c.zone({ kind: 'salto', x: t.x, z: t.z, r: 2.2, delay: 1.5, t: 0.05, dmg: atk * 1.8, stun: 0.5, once: true, color: '#c8b89a', style: 'roccia' });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + rng.range(0, 1);
        c.zone({ kind: 'esplosione', x: t.x + Math.cos(a) * 2.9, z: t.z + Math.sin(a) * 2.9, r: 0.9, delay: 1.75 + i * 0.06, t: 0.05, dmg: atk * 0.7, once: true, color: '#c8b89a', style: 'roccia' });
      }
    } else {
      // banchi di nebbia che rallentano, e gli spettri della nebbia che escono dal fumo
      for (let i = 0; i < 3; i++) c.zone({ kind: 'ragnatela', x: t.x + rng.range(-2.6, 2.6), z: t.z + rng.range(-2.6, 2.6), r: 1.8, delay: 0.7, t: 5, tick: 0.3, slow: 0.5, dmg: atk * 0.12, color: MIST, style: 'spettro' });
      c.minion('fantasma', c.enraged ? 3 : 2);
      c.text('Nebbia, prendili!', EYES);
    }
    return;
  }
  // fase 3: la furia del gigante
  if (c.move === 0) {
    // il balzo: il bersaglio si accende dove sei, poi atterra con tre anelli di nebbia
    u.state = 'salto';
    u.stateT = 1.3;
    u.face = Math.atan2(t.x - u.x, t.z - u.z);
    u.dirX = t.x;
    u.dirZ = t.z;
    c.text('Eccomi!', EYES);
    c.zone({ kind: 'salto', x: t.x, z: t.z, r: 2.6, delay: 1.3, t: 0.05, dmg: atk * 2, stun: 0.6, once: true, color: EYES, style: 'roccia' });
    for (let k = 1; k <= 2; k++) c.zone({ kind: 'onda', x: t.x, z: t.z, r: 2.6 + k * 1.5, delay: 1.3 + k * 0.4, t: 0.05, dmg: atk * 0.9, once: true, color: MIST, style: 'vento' });
  } else {
    // il triplo pestone: tre onde sempre più larghe, avvisate, e una raggiera di nebbia
    u.state = 'gesto';
    u.stateT = 1.1;
    c.fx('pestone', ph);
    c.text(taunt.toUpperCase(), EYES);
    for (let k = 0; k < 3; k++) {
      const r = 3.2 + k * 1.3;
      c.zone({ kind: 'avviso', x: u.x, z: u.z, r, delay: 1.1 + k * 0.6, t: 0.01, once: true, color: '#ff5555' });
      c.zone({ kind: 'onda', x: u.x, z: u.z, r, delay: 1.15 + k * 0.6, t: 0.05, dmg: atk * (1.2 + k * 0.2), stun: 0.3, once: true, color: MIST, style: 'roccia' });
    }
    // la raggiera parte col primo pestone (dopo il gesto)
    c.later(1.15, () => c.ring(c.enraged ? 16 : 12, 'magia', 4.6, MIST, 0.6));
  }
}
