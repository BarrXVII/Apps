// La città sepolta sotto il villaggio: quattro piani di muratura e bronzo lasciati dai Fondatori.
// Si scende dal pozzo dei Fondatori; ogni piano si apre con la storia (quante Ombre sono cadute) e col
// sigillo del campione che tiene la discesa del piano sopra. La pianta cambia ogni tre giorni del
// mondo: il giro sta nel numero dell'edificio, così in due basta quel numero per avere la stessa
// stanza. Solo dati e regole, niente grafica (render/sotterranei.ts disegna).
import { dayIndex } from './calendar';
import { FLOOR, WALL, type PropSpot, type Spawn } from './dungeon';
import type { HouseData } from './house';
import type { Building, OverworldData } from './overworld';
import { Rng } from './rng';
import { CHAINS } from './story';
import type { EliteTrait } from './elites';

export const SOTTO_ID = 9100;
/** quanti giri di piante prima di ricominciare */
export const GIRI = 500;
export const GIORNI_GIRO = 3;
export const PIANI = 4;
export const CUSTODE = 'boss-custode';
/** stanza del campione che tiene il sigillo (e sala del boss al quarto piano) */
export const SALA_SIGILLO = 77;

export interface Piano {
  n: 1 | 2 | 3 | 4;
  id: 'cisterna' | 'ossario' | 'fucine' | 'soglia';
  name: string;
  /** Ombre da battere nel mondo di sopra perché il piano si apra */
  ombre: number;
  tier: number;
  desc: string;
  pool: string[];
  /** il campione che tiene la scala; `di`: il nome con la preposizione */
  guardia: { enemy: string; name: string; di: string; trait: EliteTrait; /** quante volte la vita di un mostro della sua razza */ forza: number } | null;
  color: string;
}

export const SOTTO: Piano[] = [
  { n: 1, id: 'cisterna', name: 'Cisterna Vecchia', ombre: 1, tier: 8, desc: 'L’acqua dei Fondatori scorre ancora nei canali di mattoni.', pool: ['salamandra', 'salamandra', 'annegato', 'topo', 'melma'], guardia: { enemy: 'salamandra', name: 'Madre Pallida', di: 'della Madre Pallida', trait: 'vampiro', forza: 5.5 }, color: '#6adcc8' },
  { n: 2, id: 'ossario', name: 'Ossario dei Fondatori', ombre: 3, tier: 10, desc: 'Trecento anni di nomi, uno per loculo. Le candele si accendono da sole.', pool: ['ossario', 'lanterna', 'scheletro', 'arciere', 'lanterna'], guardia: { enemy: 'ossario', name: 'Il Senzanome', di: 'del Senzanome', trait: 'corazzato', forza: 3.5 }, color: '#ffd9a0' },
  { n: 3, id: 'fucine', name: 'Fucine di Bronzo', ombre: 5, tier: 11, desc: 'I crogioli non si sono mai spenti. Qualcuno, o qualcosa, li tiene accesi.', pool: ['automa', 'automa', 'lanterna', 'diavoletto'], guardia: { enemy: 'automa', name: 'Capofucina', di: 'del Capofucina', trait: 'esplosivo', forza: 3.2 }, color: '#ffa04a' },
  { n: 4, id: 'soglia', name: 'Soglia del Custode', ombre: 7, tier: 13, desc: 'L’ultima porta. Chi la guarda ha perso la chiave trecento anni fa.', pool: [], guardia: null, color: '#9fe8ff' },
];

/** Il ricordo delle discese nel profilo di ognuno. */
export interface SottoRec {
  /** piani di cui si ha il sigillo (1-3) */
  sigilli: number[];
  /** il piano più basso raggiunto */
  fondo: number;
}
export function cleanSotto(v: unknown): SottoRec | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const o = v as Record<string, unknown>;
  const sigilli = [...new Set((Array.isArray(o.sigilli) ? o.sigilli : []).filter((n): n is number => n === 1 || n === 2 || n === 3))].sort();
  const fondo = typeof o.fondo === 'number' && isFinite(o.fondo) ? Math.max(0, Math.min(PIANI, Math.floor(o.fondo))) : 0;
  return sigilli.length || fondo ? { sigilli, fondo } : undefined;
}

interface Chi {
  bosses: string[];
  sotto?: SottoRec;
}
export const ombreCadute = (p: Chi) => CHAINS.filter((b) => p.bosses.includes(b)).length;

/** Cosa manca per scendere al piano n (null: è aperto). */
export function chiuso(p: Chi, n: number): string | null {
  const s = SOTTO[n - 1];
  if (!s) return 'Non c’è altro, sotto';
  if (n > 1 && !p.sotto?.sigilli.includes(n - 1)) return `Serve il sigillo ${SOTTO[n - 2].guardia!.di}, al piano ${n - 1}`;
  const k = ombreCadute(p);
  if (k < s.ombre) return s.ombre === 1 ? 'Si apre quando cade la prima Ombra' : `Si apre quando cadono ${s.ombre} Ombre (${k} su ${s.ombre})`;
  return null;
}

/** Il campione di un piano è caduto: il sigillo resta per sempre. Vero se è nuovo. */
export function prendiSigillo(p: { sotto?: SottoRec }, n: number): boolean {
  if (n < 1 || n > 3) return false;
  const s = (p.sotto ??= { sigilli: [], fondo: n });
  if (s.sigilli.includes(n)) return false;
  s.sigilli = [...s.sigilli, n].sort();
  return true;
}
export function segnaFondo(p: { sotto?: SottoRec }, n: number) {
  const s = (p.sotto ??= { sigilli: [], fondo: 0 });
  s.fondo = Math.max(s.fondo, Math.min(PIANI, n));
}

// ───────────────────────── numeri ─────────────────────────

export const giroDi = (tempo: number) => Math.floor(dayIndex(tempo) / GIORNI_GIRO) % GIRI;
export const sottoId = (giro: number, n: number) => SOTTO_ID + (((giro % GIRI) + GIRI) % GIRI) * 10 + n;
/** Il piano e il giro di un numero d'edificio, o null se non è dei sotterranei. */
export function pianoDi(id: number | undefined | null): { giro: number; p: Piano } | null {
  if (id === undefined || id === null || !Number.isInteger(id)) return null;
  const k = id - SOTTO_ID;
  const n = k % 10;
  if (k < 0 || k >= GIRI * 10 || n < 1 || n > PIANI) return null;
  return { giro: Math.floor(k / 10), p: SOTTO[n - 1] };
}

/** Chiavi di bauli e stanze ripulite dei giri passati: via dal salvataggio. */
export function scordaGiri(p: { bauli: Record<string, number>; edifici: Record<string, number> }, giro: number) {
  const vecchio = (id: number) => {
    const s = pianoDi(id);
    return !!s && s.giro !== giro;
  };
  for (const k of Object.keys(p.edifici)) if (vecchio(Number(k))) delete p.edifici[k];
  for (const k of Object.keys(p.bauli)) {
    const m = /^b(\d+)-/.exec(k);
    if (m && vecchio(Number(m[1]))) delete p.bauli[k];
  }
}

// ───────────────────────── il pozzo nel villaggio ─────────────────────────

/** Il pozzo dei Fondatori: 3×3 caselle piene, si scende dal lato sud. */
export interface Pozzo {
  x: number;
  y: number;
}
export const pozzoOf = (d: unknown): Pozzo | undefined => (d as { pozzo?: Pozzo }).pozzo;

/** Un piano dei sotterranei come edificio "finto": la porta dà sempre davanti al pozzo. */
export function sottoBuilding(d: OverworldData, id: number): Building | undefined {
  const s = pianoDi(id);
  const w = pozzoOf(d);
  if (!s || !w) return undefined;
  return { id, kind: 'grotta', name: s.p.name, x: w.x - 1, y: w.y - 1, w: 3, h: 3, door: { x: w.x, y: w.y + 1 }, region: 'cimitero', tier: s.p.tier, boss: s.p.n === 4 ? CUSTODE : undefined };
}

// ───────────────────────── le piante ─────────────────────────

/** Cose ferme e piene (caselle bloccate) o contro la parete: le disegna render/sotterranei.ts. */
export interface Pezzo {
  k: 'vasca' | 'colonna' | 'sarcofago' | 'crogiolo' | 'canale' | 'statua' | 'incudine' | 'pila';
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Stanza {
  x: number;
  y: number;
  w: number;
  h: number;
  ruolo: 'ingresso' | 'lotta' | 'tesoro' | 'sigillo' | 'quiete' | 'boss';
}
export interface SottoData {
  piano: number;
  pezzi: Pezzo[];
  stanze: Stanza[];
}

const COL = 14;
const RIG = 13;

type Bozza = { w: number; h: number; tiles: Uint8Array; walls: Uint8Array; start: { x: number; y: number }; door: { x: number; y: number }; props: PropSpot[]; spawns: Spawn[]; sotto: SottoData };

/** Caselle raggiungibili a piedi dalla partenza (quattro direzioni). */
export function raggiungibili(d: { w: number; h: number; tiles: Uint8Array; start: { x: number; y: number } }): Uint8Array {
  const seen = new Uint8Array(d.w * d.h);
  const coda = [d.start.y * d.w + d.start.x];
  if (d.tiles[coda[0]] !== FLOOR) return seen;
  seen[coda[0]] = 1;
  while (coda.length) {
    const i = coda.pop()!;
    const x = i % d.w;
    for (const [j, ok] of [[i - 1, x > 0], [i + 1, x < d.w - 1], [i - d.w, i >= d.w], [i + d.w, i < d.w * (d.h - 1)]] as const)
      if (ok && !seen[j] && d.tiles[j] === FLOOR) (seen[j] = 1), coda.push(j);
  }
  return seen;
}

/** Controlla una pianta: tutto raggiungibile, porta e discesa comprese. Torna i difetti (vuoto: va bene). */
export function difetti(d: Pick<HouseData, 'w' | 'h' | 'tiles' | 'start' | 'door' | 'props' | 'spawns'>): string[] {
  const out: string[] = [];
  const seen = raggiungibili(d);
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < d.w && y < d.h && seen[y * d.w + x] === 1;
  let isole = 0;
  for (let i = 0; i < d.tiles.length; i++) if (d.tiles[i] === FLOOR && !seen[i]) isole++;
  if (isole) out.push(`${isole} caselle isolate`);
  for (const x of [d.door.x, d.door.x + 1]) if (!at(x, d.door.y)) out.push('uscita chiusa');
  if (!d.props.some((p) => p.kind === 'uscita')) out.push('manca la porta');
  for (const p of d.props) if (!at(p.x, p.y)) out.push(`${p.kind} irraggiungibile`);
  for (const s of d.spawns) if (!at(s.x, s.y)) out.push(`mostro ${s.enemyId} nel muro`);
  for (const s of d.spawns) if (Math.hypot(s.x - d.start.x, s.y - d.start.y) < 6) out.push('mostro addosso alla porta');
  // passaggi larghi due: il grande campione ci passa (nessuna strettoia di una casella fra due muri)
  for (let y = 1; y < d.h - 1; y++)
    for (let x = 1; x < d.w - 1; x++) {
      if (!at(x, y)) continue;
      const m = (ox: number, oy: number) => d.tiles[(y + oy) * d.w + x + ox] !== FLOOR;
      if ((m(-1, 0) && m(1, 0)) || (m(0, -1) && m(0, 1))) {
        out.push(`strettoia in ${x},${y}`);
        return out;
      }
    }
  return out;
}

/** Una prova di pianta per i primi tre piani: stanze su una griglia 3×3, corridoi larghi due, qualche anello. */
function piantaStanze(rng: Rng, s: Piano, key: (i: number) => string, mostri: boolean): Bozza {
  const W = COL * 3 + 2;
  const H = RIG * 3 + 4;
  const tiles = new Uint8Array(W * H).fill(WALL);
  const walls = new Uint8Array(W * H).fill(1);
  const scava = (x0: number, y0: number, w: number, h: number) => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) (tiles[y * W + x] = FLOOR), (walls[y * W + x] = 0);
  };
  // le celle: si parte in basso al centro e si cresce a caso; gli archi della crescita bastano a unirle tutte
  const quante = rng.int(6, 8);
  const celle: number[] = [7];
  const archi: [number, number][] = [];
  const vicini = (c: number) => [c % 3 ? c - 1 : -1, c % 3 < 2 ? c + 1 : -1, c - 3, c + 3 < 9 ? c + 3 : -1].filter((q) => q >= 0);
  while (celle.length < quante) {
    const da = rng.pick(celle);
    const v = vicini(da).filter((q) => !celle.includes(q));
    if (!v.length) continue;
    const a = rng.pick(v);
    celle.push(a);
    archi.push([da, a]);
  }
  // uno o due anelli: si può sempre girare attorno a un pericolo
  const altri = celle.flatMap((a) => vicini(a).filter((b) => b > a && celle.includes(b) && !archi.some(([p, q]) => (p === a && q === b) || (p === b && q === a))).map((b): [number, number] => [a, b]));
  for (const e of rng.shuffle(altri).slice(0, rng.int(1, 2))) archi.push(e);
  const passi = new Map<number, number>([[7, 0]]);
  for (const q = [7]; q.length; ) {
    const c = q.shift()!;
    for (const [a, b] of archi) for (const [u, v] of [[a, b], [b, a]]) if (u === c && !passi.has(v)) passi.set(v, passi.get(c)! + 1), q.push(v);
  }
  const grado = (c: number) => archi.filter((e) => e.includes(c)).length;
  // il sigillo sta nella stanza più lontana, il tesoro nei vicoli ciechi, un angolo di quiete a metà
  const ordine = celle.filter((c) => c !== 7).sort((a, b) => passi.get(b)! - passi.get(a)! || a - b);
  const sigillo = ordine[0];
  const resto = ordine.slice(1).sort((a, b) => grado(a) - grado(b) || passi.get(b)! - passi.get(a)! || a - b);
  const tesori = resto.slice(0, 2);
  const quiete = resto.slice(2).find((c) => passi.get(c)! >= 1 && passi.get(c)! < passi.get(sigillo)!);
  const stanze = new Map<number, Stanza>();
  for (const c of celle) {
    const grande = c === sigillo;
    const w = c === 7 ? 10 : grande ? 12 : rng.int(8, 11);
    const h = c === 7 ? 7 : grande ? 8 : rng.int(6, 8);
    const x = 1 + (c % 3) * COL + (c === 7 ? 2 : rng.int(1, COL - 1 - w));
    const y = 1 + Math.floor(c / 3) * RIG + (c === 7 ? RIG - h : rng.int(4, RIG - h));
    stanze.set(c, { x, y, w, h, ruolo: c === 7 ? 'ingresso' : grande ? 'sigillo' : tesori.includes(c) ? 'tesoro' : c === quiete ? 'quiete' : 'lotta' });
  }
  for (const r of stanze.values()) scava(r.x, r.y, r.w, r.h);
  const corr: { x: number; y: number; w: number; h: number }[] = [];
  for (const [a, b] of archi) {
    const [p, q] = [stanze.get(Math.min(a, b))!, stanze.get(Math.max(a, b))!];
    if (Math.abs(a - b) === 1) {
      const y0 = Math.max(p.y, q.y), y1 = Math.min(p.y + p.h, q.y + q.h) - 2;
      const y = rng.int(y0, Math.max(y0, y1));
      corr.push({ x: p.x + p.w, y, w: q.x - p.x - p.w, h: 2 });
    } else {
      const x0 = Math.max(p.x, q.x) + 1, x1 = Math.min(p.x + p.w, q.x + q.w) - 3;
      const x = rng.int(x0, Math.max(x0, x1));
      corr.push({ x, y: p.y + p.h, w: 2, h: q.y - p.y - p.h });
    }
  }
  for (const c of corr) scava(c.x, c.y, c.w, c.h);
  const st = stanze.get(7)!;
  const door = { x: st.x + 4, y: H - 1 };
  scava(door.x, st.y + st.h, 2, H - st.y - st.h);
  const start = { x: door.x + 1, y: st.y + st.h - 2 };

  // il pezzo forte di ogni stanza, sempre con due caselle di giro attorno
  const pezzi: Pezzo[] = [];
  const posa = (k: Pezzo['k'], x: number, y: number, w: number, h: number) => {
    pezzi.push({ k, x, y, w, h });
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) tiles[j * W + i] = WALL;
  };
  for (const r of stanze.values()) {
    if (r.ruolo === 'ingresso') continue;
    if (r.ruolo === 'sigillo') {
      for (const x of [r.x + 2, r.x + r.w - 3]) for (const y of [r.y + 2, r.y + r.h - 3]) posa('colonna', x, y, 1, 1);
      continue;
    }
    const mw = r.w - 4, mh = r.h - 4;
    if (s.id === 'cisterna') {
      if (rng.chance(0.7)) posa('vasca', r.x + 2, r.y + 2, mw, mh);
      else for (const x of [r.x + 2, r.x + r.w - 3]) posa('colonna', x, r.y + Math.floor(r.h / 2), 1, 1);
    } else if (s.id === 'ossario') {
      if (r.ruolo === 'quiete' || rng.chance(0.3)) posa('pila', r.x + Math.floor(r.w / 2) - 1, r.y + 2, 2, 2);
      else for (let x = r.x + 2; x + 2 <= r.x + r.w - 2; x += 4) posa('sarcofago', x, r.y + 2, 2, 1);
    } else if (rng.chance(0.45)) posa('crogiolo', r.x + Math.floor(r.w / 2) - 1, r.y + 2, Math.min(3, mw), Math.min(3, mh));
    else if (rng.chance(0.6)) posa('canale', r.x + 2, r.y + Math.floor(r.h / 2) - 1, mw, 1);
    else {
      posa('statua', r.x + 2, r.y + 2, 1, 1);
      posa('incudine', r.x + r.w - 4, r.y + 2, 2, 1);
    }
  }

  const props: PropSpot[] = [{ x: door.x + 1, y: H - 2, kind: 'uscita' }];
  /** la casella libera più vicina a un punto, addosso al muro di fondo della stanza */
  const libera = (r: Stanza, wx: number, wy: number) => {
    let best = { x: r.x, y: r.y }, bd = 1e9;
    for (let y = r.y; y < r.y + r.h; y++)
      for (let x = r.x; x < r.x + r.w; x++) {
        // mai davanti a un corridoio
        if (tiles[y * W + x] !== FLOOR || props.some((p) => Math.abs(p.x - x) + Math.abs(p.y - y) < 2)) continue;
        if (corr.some((c) => x >= c.x - 1 && x <= c.x + c.w && y >= c.y - 1 && y <= c.y + c.h)) continue;
        const q = Math.hypot(x - wx, y - wy);
        if (q < bd) (bd = q), (best = { x, y });
      }
    return best;
  };
  const sig = stanze.get(sigillo)!;
  const giu = libera(sig, sig.x + sig.w / 2 - 0.5, sig.y);
  props.push({ ...giu, kind: 'discesa', key: `giu:${s.n + 1}`, name: SOTTO[s.n].name });
  tesori.forEach((c, i) => {
    const r = stanze.get(c)!;
    props.push({ ...libera(r, r.x + (i ? r.w - 2 : 1), r.y), kind: 'scrigno', key: key(i), tier: s.tier, rich: false, name: 'Cofano dei Fondatori' });
  });
  props.push({ ...libera(sig, sig.x + sig.w - 1, sig.y), kind: 'scrigno', key: key(2), tier: s.tier, rich: true, name: 'Forziere del sigillo' });
  if (quiete !== undefined) {
    const r = stanze.get(quiete)!;
    props.push({ ...libera(r, r.x + r.w / 2 - 0.5, r.y), kind: 'fonte', name: 'Fonte sepolta' });
  }

  const spawns: Spawn[] = [];
  if (mostri) {
    const metti = (r: Stanza, enemyId: string, room: number) => {
      for (let t = 0; t < 60; t++) {
        const x = rng.int(r.x + 1, r.x + r.w - 2), y = rng.int(r.y + 1, r.y + r.h - 2);
        if (tiles[y * W + x] !== FLOOR || spawns.some((q) => Math.abs(q.x - x) + Math.abs(q.y - y) < 2) || props.some((q) => Math.abs(q.x - x) + Math.abs(q.y - y) < 2)) continue;
        if (Math.hypot(x - start.x, y - start.y) < 7) continue;
        spawns.push({ x, y, enemyId, room });
        return;
      }
    };
    let ri = 0;
    for (const [c, r] of stanze) {
      if (r.ruolo === 'ingresso' || r.ruolo === 'quiete') continue;
      if (r.ruolo === 'sigillo') {
        spawns.push({ x: r.x + Math.floor(r.w / 2), y: r.y + Math.floor(r.h / 2), enemyId: s.guardia!.enemy, room: SALA_SIGILLO });
        for (let i = 0; i < 2; i++) metti(r, rng.pick(s.pool), ri);
      } else for (let i = 0, n = passi.get(c)! > 1 ? rng.int(2, 3) : 2; i < n; i++) metti(r, rng.pick(s.pool), ri);
      ri++;
    }
  }
  return { w: W, h: H, tiles, walls, start, door, props, spawns, sotto: { piano: s.n, pezzi, stanze: [...stanze.values()] } };
}

/** Il quarto piano non cambia: un'anticamera quieta con la fonte, poi la sala rotonda del Custode. */
function piantaSoglia(s: Piano, key: (i: number) => string, boss: boolean): Bozza {
  const W = 30, H = 42;
  const tiles = new Uint8Array(W * H).fill(WALL);
  const walls = new Uint8Array(W * H).fill(1);
  const apri = (x: number, y: number) => ((tiles[y * W + x] = FLOOR), (walls[y * W + x] = 0));
  const scava = (x0: number, y0: number, w: number, h: number) => {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) apri(x, y);
  };
  // la sala è rotonda (raggio 10), con otto colonne in cerchio lontane dalle pareti
  const cx = 15, cy = 14.5;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= 10.1) apri(x, y);
  scava(13, 24, 4, 5); // il corridoio dei Fondatori
  scava(9, 28, 12, 8); // anticamera
  scava(14, 36, 2, H - 36);
  const pezzi: Pezzo[] = [];
  const posa = (k: Pezzo['k'], x: number, y: number, w = 1, h = 1) => {
    pezzi.push({ k, x, y, w, h });
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) tiles[j * W + i] = WALL;
  };
  for (const [x, y] of [[9, 9], [20, 9], [9, 19], [20, 19]]) posa('colonna', x, y);
  for (const x of [11, 18]) for (const y of [30, 33]) posa('statua', x, y);
  const props: PropSpot[] = [
    { x: 15, y: H - 2, kind: 'uscita' },
    { x: 19, y: 28, kind: 'fonte', name: 'Fonte sepolta' },
    { x: 15, y: 5, kind: 'scrigno', key: key(0), tier: s.tier, rich: true, name: 'Tesoro dei Fondatori' },
  ];
  const spawns: Spawn[] = boss ? [{ x: 15, y: 12, enemyId: CUSTODE, room: 9 }] : [];
  return {
    w: W, h: H, tiles, walls, start: { x: 15, y: 34 }, door: { x: 14, y: H - 1 }, props, spawns,
    sotto: { piano: 4, pezzi, stanze: [{ x: 9, y: 28, w: 12, h: 8, ruolo: 'ingresso' }, { x: 5, y: 4, w: 20, h: 21, ruolo: 'boss' }] },
  };
}

/** Quante prove servono al massimo per una pianta buona (i test guardano che non si arrivi mai in fondo). */
export const PROVE = 24;

/** La pianta di un piano: ogni prova usa un seme derivato, si tiene la prima senza difetti. */
export function generaSotto(b: Building, mostri: boolean, bossDown = false): HouseData {
  const s = pianoDi(b.id)!;
  const key = (i: number) => `b${b.id}-${i}`;
  let q: Bozza | null = null;
  for (let t = 0; t < PROVE; t++) {
    q = s.p.n === 4 ? piantaSoglia(s.p, key, !bossDown) : piantaStanze(new Rng(Math.imul(b.id, 0x9e3779b1) ^ (t * 0x85ebca6b)), s.p, key, mostri);
    if (!difetti(q).length) break;
  }
  const d = q!;
  return {
    house: true,
    style: 'sotterraneo',
    name: b.name,
    bld: b.id,
    floor: b.tier,
    w: d.w,
    h: d.h,
    tiles: d.tiles,
    walls: d.walls,
    rooms: [{ x: 1, y: 1, w: d.w - 2, h: d.h - 2 }],
    start: d.start,
    stairs: { x: -50, y: -50 },
    torches: [],
    chests: [],
    props: d.props,
    spawns: d.spawns,
    boss: d.spawns.some((x) => x.enemyId === CUSTODE),
    theme: { id: 'sotterraneo', name: b.name, floor: '#5a5148', floor2: '#4e463e', wall: '#3a332c', wallTop: '#6e6256', fog: '#07080b', light: '#ffc27a' },
    furniture: [],
    decor: [],
    door: d.door,
    sotto: d.sotto,
  };
}
