// Avrà Aura, il Gigante del Tramonto: il secondo boss errante delle Terre di Pietranera.
//
// Cammina come Barrù (barru.ts), ma non gira il mondo: va avanti e indietro sul prato appena fuori
// dal villaggio, a sud, così lo si trova subito. Porta con sé un pallone di luce, un pezzo di sole che non è tramontato:
// ci palleggia, lo tira, lo schiaccia. Tre fasi, ogni colpo avvisato a terra, e un giorno dopo ogni
// vittoria torna più forte (rematch.ts). Qui solo regole e numeri.
import { VILLAGE, VILLAGE_R, type OverworldData } from './overworld';
import { ROAM_SPEED, VILLAGE_KEEP, barruPhase, giroErrante, routeAt, trailOn, type BarruCtx, type Route } from './barru';

export const AURA = 'boss-aura';
export const AURA_NAME = 'Avrà Aura, il Gigante del Tramonto';
/** oro del pallone, viola della felpa e dell'ora blu */
export const ORO = '#ffc52e';
export const VIOLA = '#8d62d8';

/** il suo prato: a sud del villaggio, e quanto se ne allontana */
export const PRATO = { x: VILLAGE.x, z: VILLAGE.y + VILLAGE_R + 17, r: 30 };
let fatto: { d: OverworldData; r: Route } | null = null;
/** La sua passeggiata (calcolata una volta sola): il tratto a sud di un anello stretto attorno al villaggio, andata e ritorno. */
export function auraRoute(d0: OverworldData): Route {
  const d = d0.mare?.terra ?? d0;
  if (fatto?.d === d) return fatto.r;
  const anello = giroErrante(d, AURA, VILLAGE_R + 20, 0.2).pts;
  const qui = ([x, z]: [number, number]) => Math.hypot(x - PRATO.x, z - PRATO.z) < PRATO.r && Math.hypot(x - VILLAGE.x - 0.5, z - VILLAGE.y - 0.5) > VILLAGE_KEEP + 1;
  // il tratto continuo più lungo (l'anello va e torna: basta la prima metà)
  let tratto: [number, number][] = [], ora: [number, number][] = [];
  for (const p of anello.slice(0, (anello.length >> 1) + 1)) {
    if (qui(p)) ora.push(p);
    else ora = [];
    if (ora.length > tratto.length) tratto = ora;
  }
  const pts = tratto.length > 2 ? [...tratto, ...tratto.slice(1, -1).reverse()] : anello;
  const cum = [0];
  for (let i = 1; i <= pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i % pts.length][0] - pts[i - 1][0], pts[i % pts.length][1] - pts[i - 1][1]));
  const r: Route = { pts, cum, len: cum[pts.length] };
  fatto = { d, r };
  return r;
}

/** Dove si trova a quest'ora del mondo. */
export function auraAt(d: OverworldData, tempo: number) {
  const r = auraRoute(d);
  return routeAt(r, tempo * ROAM_SPEED);
}
/** Le orme dietro di sé, dalla più vecchia alla più fresca. */
export function auraTrail(d: OverworldData, tempo: number, n = 8, every = 9) {
  const r = auraRoute(d);
  return trailOn(r, tempo * ROAM_SPEED, n, every);
}

export const AURA_LINES: Record<1 | 2 | 3, string> = {
  1: 'Senti che aura.',
  2: 'Più mi colpisci, più ho aura!',
  3: 'AURA INFINITA!',
};
const BATTUTE = ['Più mille aura!', 'Meno cento aura per te!', 'Guarda che aura!', 'Palla mia!', 'Questa la prendi?'];

const seen = new Map<number, number>();
/** Per i test: dimentica le fasi viste. */
export const resetAura = () => seen.clear();

type Colpo = [x: number, z: number, t: number];

/** Le mosse speciali: come per Barrù, una ogni 4,5-6 secondi, `move` 0 o 1. */
export function auraSpecial(c: BarruCtx): void {
  const { u, t, atk, rng } = c;
  const ph = barruPhase(u.hp, u.maxHp);
  /** il pallone tocca terra in questi punti, uno dopo l'altro: la scena lo fa volare con gli stessi tempi */
  const palla = (pts: Colpo[], r: number, k: number, stun = 0) => {
    c.palla?.(pts);
    for (const [x, z, delay] of pts) c.zone({ kind: 'salto', x, z, r, delay, t: 0.05, dmg: atk * k, stun, once: true, color: ORO, style: 'sacro' });
  };
  const posa = (s: number) => {
    c.aimAt(t.x, t.z);
    u.state = 'gesto';
    u.stateT = s;
  };
  if (seen.get(u.id) !== ph) {
    seen.set(u.id, ph);
    c.text(AURA_LINES[ph], ORO);
    c.shake(0.45 + ph * 0.1);
    c.fx('fase', ph);
    // ogni fase si apre con una vampata di tramonto attorno a lui, avvisata
    const r = 3.5 + ph * 0.5;
    c.zone({ kind: 'avviso', x: u.x, z: u.z, r, delay: 1.25, t: 0.01, once: true, color: '#ff5555' });
    c.zone({ kind: 'onda', x: u.x, z: u.z, r, delay: 1.3, t: 0.05, dmg: atk * 1.1, once: true, color: ORO, style: 'sacro' });
    u.state = 'gesto';
    u.stateT = 1.2;
    return;
  }
  const battuta = BATTUTE[Math.floor(rng.next() * BATTUTE.length)];
  if (ph === 1) {
    if (c.move === 0) {
      // il palleggio: il pallone rimbalza verso di te, sempre più lontano (spostati di lato)
      posa(1.5);
      c.fx('gesto', ph);
      c.text(battuta, ORO);
      const n = c.enraged ? 6 : 5;
      palla(Array.from({ length: n }, (_, i): Colpo => [u.x + u.dirX * (2 + i * 2), u.z + u.dirZ * (2 + i * 2), 1 + i * 0.36]), 1.45, 1.25);
    } else {
      // il passaggio: tre rimbalzi a triangolo attorno a te, l'ultimo dove sei
      posa(1.2);
      c.text('Passaggio!', ORO);
      const a = rng.range(0, Math.PI * 2);
      palla([0, 1, 2].map((i): Colpo => [t.x + Math.cos(a + i * 2.1) * (i === 2 ? 0 : 2.7), t.z + Math.sin(a + i * 2.1) * (i === 2 ? 0 : 2.7), 1 + i * 0.5]), 1.6, 1.2);
    }
    return;
  }
  if (ph === 2) {
    if (c.move === 0) {
      // il tiro da lontano: parabola altissima, poi il pallone scoppia in raggi
      posa(1.1);
      c.text(battuta, ORO);
      palla([[t.x, t.z, 1.6]], 2.4, 1.8, 0.5);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + rng.range(0, 1);
        c.zone({ kind: 'esplosione', x: t.x + Math.cos(a) * 3.6, z: t.z + Math.sin(a) * 3.6, r: 0.95, delay: 1.95 + (i % 2) * 0.2, t: 0.05, dmg: atk * 0.75, once: true, color: VIOLA, style: 'stelle' });
      }
    } else {
      // le ombre lunghe della sera: tre file a ventaglio (si passa in mezzo)
      posa(1.1);
      c.fx('pestone', ph);
      c.text('Occhio alle ombre!', VIOLA);
      const a0 = Math.atan2(u.dirX, u.dirZ);
      for (const da of [-0.5, 0, 0.5])
        for (let i = 1; i <= 6; i++) {
          const d = 0.8 + i * 1.35;
          c.zone({ kind: 'esplosione', x: u.x + Math.sin(a0 + da) * d, z: u.z + Math.cos(a0 + da) * d, r: 0.95, delay: 1.05 + i * 0.1, t: 0.05, dmg: atk * 1.1, once: true, color: VIOLA, style: 'ombra' });
        }
    }
    return;
  }
  if (c.move === 0) {
    // la schiacciata: salta dove sei e pianta il pallone a terra; poi due onde
    u.state = 'salto';
    u.stateT = 1.3;
    u.face = Math.atan2(t.x - u.x, t.z - u.z);
    u.dirX = t.x;
    u.dirZ = t.z;
    c.text('SCHIACCIATA!', ORO);
    c.zone({ kind: 'salto', x: t.x, z: t.z, r: 2.7, delay: 1.3, t: 0.05, dmg: atk * 2, stun: 0.6, once: true, color: ORO, style: 'sacro' });
    for (let k = 1; k <= 2; k++) c.zone({ kind: 'onda', x: t.x, z: t.z, r: 2.7 + k * 1.5, delay: 1.3 + k * 0.4, t: 0.05, dmg: atk * 0.9, once: true, color: k === 1 ? ORO : VIOLA, style: 'stelle' });
  } else {
    // l'ultimo sole: il pallone rimbalza tutto attorno a te, poi una raggiera
    posa(1.4);
    c.fx('pestone', ph);
    c.text(battuta.toUpperCase(), ORO);
    const a = rng.range(0, Math.PI * 2), n = c.enraged ? 7 : 6;
    palla(Array.from({ length: n }, (_, i): Colpo => { const q = a + i * 2.4, d = i === n - 1 ? 0 : 1.4 + (i % 3) * 1.1; return [t.x + Math.cos(q) * d, t.z + Math.sin(q) * d, 1 + i * 0.34]; }), 1.55, 1.3, 0.2);
    c.later(1.2, () => c.ring(c.enraged ? 16 : 12, 'magia', 4.6, ORO, 0.6));
  }
}
