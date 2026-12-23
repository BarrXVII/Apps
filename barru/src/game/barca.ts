// La barca di Nerina: come si muove sull'acqua, come si sale e si scende, chi sta al timone in due.
//
// Tutto sta in un solo campo dell'eroe, `u.nave`, che in due viaggia da sé nello stato del mondo:
// chi è al timone porta la barca (la sua posizione È quella della barca), chi è ospite la segue.
// Si comanda con `input.barca`, una parola sola letta una volta:
//   "sali:x:z:faccia:nebbia"  sale sulla propria barca, che sta in quel punto
//   "ospite"                  sale con l'amico
//   "ormeggia:x:z:faccia"     la corrente porta lì la propria barca vuota (campana)
//   "scendi"                  sbarca sulla terra più vicina
//   "timone"                  l'ospite prende il timone (se l'amico è fermo)
// Solo regole, niente grafica.
import type { Unit, World } from './combat';
import { BANCO, largo, rivaAt, type Mare } from './mare';

export interface Nave {
  /** sale (0→1), a bordo, scende (0→1) */
  st: 'sale' | 'bordo' | 'scende';
  t: number;
  /** giocatore al timone (0 chi ospita, 1 chi si è unito) e di chi è la barca */
  cap: 0 | 1;
  di: 0 | 1;
  /** velocità lungo la prua, giro (rad/s), vela aperta (0-1), forza ai remi (0-1) */
  v: number;
  giro: number;
  vela: number;
  remi: number;
  /** deriva: dove sta andando davvero (la barca scivola nelle curve) */
  gx: number;
  gz: number;
  /** dov'è la barca mentre si sale o si scende */
  bx: number;
  bz: number;
  bf: number;
  /** salto: da dove a dove */
  ax: number;
  az: number;
  /** chi è al timone vede oltre il banco di nebbia (il suo faro è acceso) */
  neb: boolean;
  /** secondi da fermo al timone (l'ospite può prenderlo) */
  fermo: number;
}

/** Una barca lasciata a riva. */
export interface Ormeggio {
  x: number;
  z: number;
  f: number;
}

export const SALTO = 0.75;
/** solo remi, e in più con la vela piena */
export const V_REMI = 4.1;
export const V_VELA = 3.9;
/** mezza larghezza della chiglia: quanto resta lontana dalla riva */
export const CHIGLIA = 1.0;
/** entro quanto si sbarca, e da quanto si sale */
export const SBARCO = 3.6;
export const IMBARCO = 3.8;

type W = World;

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const io = (w: W): 0 | 1 => (w.flipped ? 1 : 0);

/** L'altro giocatore, se c'è (dal punto di vista di chi si muove adesso). */
const altro = (w: W): Unit | null => (w.p2 && !w.p2.hero.dead ? w.p2.hero : null);
/** Chi tiene il timone della barca su cui sta `h`: lui stesso o l'amico (null: non c'è più). */
function capitano(w: W, h: Unit): Unit | null {
  if (h.nave!.cap === io(w)) return h;
  const a = altro(w);
  return a?.nave && a.nave.cap === h.nave!.cap ? a : null;
}

/** Posizione della barca di chi sta a bordo (per disegno e distanze). */
export function barcaDi(u: Unit): { x: number; z: number; f: number } {
  const n = u.nave!;
  return n.st === 'bordo' ? { x: u.x, z: u.z, f: u.face } : { x: n.bx, z: n.bz, f: n.bf };
}

/** La terra su cui si può mettere piede da qui (la casella libera più vicina), oppure null. */
export function approdo(w: Pick<World, 'walkable'>, x: number, z: number, max = SBARCO): { x: number; z: number } | null {
  let best: { x: number; z: number } | null = null;
  let bd = max;
  for (let ty = Math.floor(z - max); ty <= z + max; ty++)
    for (let tx = Math.floor(x - max); tx <= x + max; tx++) {
      const cx = tx + 0.5, cz = ty + 0.5;
      const d = Math.hypot(cx - x, cz - z);
      if (d < bd && w.walkable(cx, cz, 0.42)) ((bd = d), (best = { x: cx, z: cz }));
    }
  return best;
}

function nuova(w: W, h: Unit, x: number, z: number, f: number, neb: boolean): Nave {
  return { st: 'sale', t: 0, cap: io(w), di: io(w), v: 0, giro: 0, vela: 0, remi: 0, gx: 0, gz: 0, bx: x, bz: z, bf: f, ax: h.x, az: h.z, neb, fermo: 0 };
}

/** Mentre si naviga niente colpi, abilità, parate o capriole: le mani sono sui remi. */
export function naveInput(w: W) {
  const i = w.input;
  i.attack = i.attackTap = i.skill = i.skill2 = i.ult = i.block = i.dodge = false;
  // chiedere la cavalcatura in mare non la fa comparire appena si tocca terra
  i.sella = undefined;
}

/** Cambio d'eroe o di armi a bordo: chi entra prende il posto di chi esce. */
export function carryNave(old: Unit, u: Unit) {
  if (old.nave) u.nave = old.nave;
}

/** Chi arriva o si rialza accanto a un amico che è in mare compare a bordo, non in acqua. */
export function accantoABordo(amico: Unit, u: Unit) {
  const n = amico.nave;
  if (!n) return;
  const b = barcaDi(amico);
  u.x = b.x;
  u.z = b.z;
  u.face = b.f;
  u.nave = { ...n, st: 'bordo', t: 0, v: 0, giro: 0, vela: 0, remi: 0, fermo: 0 };
}

function comando(w: W, h: Unit, cmd: string) {
  const m = w.open ? (w.d as { mare?: Mare }).mare : undefined;
  if (!m || h.dead || h.cast || h.leap || h.dash) return;
  const [k, ...a] = cmd.split(':');
  const mio = io(w);
  if (k === 'sali' && !h.nave) {
    const [x, z, f] = a.map(Number);
    if (![x, z, f].every(Number.isFinite) || Math.hypot(x - h.x, z - h.z) > IMBARCO + 3 || rivaAt(m, x, z) > -0.7) return;
    if (w.seat) w.standUp();
    h.roll = null;
    delete h.mount;
    h.channel = null;
    h.nave = nuova(w, h, x, z, f, a[3] === '1');
    w.ormeggi[mio] = null;
    w.events.push({ k: 'barca', what: 'sale', x, z });
  } else if (k === 'ormeggia') {
    const [x, z, f] = a.map(Number);
    if (![x, z, f].every(Number.isFinite) || rivaAt(m, x, z) > -0.7 || w.units.some((u) => u.nave?.di === mio)) return;
    w.ormeggi[mio] = { x, z, f };
  } else if (k === 'ospite' && !h.nave) {
    const c = altro(w);
    if (!c?.nave || c.nave.cap === mio || c.nave.st === 'scende') return;
    const b = barcaDi(c);
    if (Math.hypot(b.x - h.x, b.z - h.z) > IMBARCO + 1.5) return;
    if (w.seat) w.standUp();
    h.roll = null;
    delete h.mount;
    h.channel = null;
    h.nave = { ...nuova(w, h, b.x, b.z, b.f, c.nave.neb), cap: c.nave.cap, di: c.nave.di };
    w.events.push({ k: 'barca', what: 'sale', x: b.x, z: b.z });
  } else if (k === 'scendi' && h.nave?.st === 'bordo') {
    sbarca(w, h);
  } else if (k === 'timone' && h.nave?.st === 'bordo' && h.nave.cap !== mio) {
    const c = capitano(w, h);
    if (c && c !== h && c.nave!.fermo < 2) return;
    const n = h.nave;
    if (c && c !== h) {
      Object.assign(n, { v: c.nave!.v, giro: 0, vela: 0, gx: c.nave!.gx, gz: c.nave!.gz });
      c.nave!.cap = mio;
      c.nave!.fermo = 0;
    }
    n.cap = mio;
    n.fermo = 0;
    w.events.push({ k: 'barca', what: 'timone', x: h.x, z: h.z });
  }
}

/** Si salta a terra; se si era al timone scende anche l'ospite e la barca resta qui. */
function sbarca(w: W, h: Unit): boolean {
  const at = approdo(w, h.x, h.z);
  if (!at) return false;
  const n = h.nave!;
  const guida = n.cap === io(w);
  n.st = 'scende';
  n.t = 0;
  n.bx = h.x;
  n.bz = h.z;
  n.bf = h.face;
  n.ax = at.x;
  n.az = at.z;
  n.v = n.gx = n.gz = n.giro = n.vela = n.remi = 0;
  if (guida) {
    const o = altro(w);
    if (o?.nave && o.nave.cap === n.cap && o.nave.st !== 'scende') {
      // un posto accanto, se c'è
      const b = approdo(w, at.x + (at.x > h.x ? 0.4 : -0.4), at.z + 1.1, 1.3) ?? at;
      Object.assign(o.nave, { st: 'scende', t: 0, bx: h.x, bz: h.z, bf: h.face, ax: b.x, az: b.z, v: 0, gx: 0, gz: 0 });
    }
    w.ormeggi[n.di] = { x: h.x, z: h.z, f: h.face };
  }
  w.events.push({ k: 'barca', what: 'scende', x: h.x, z: h.z });
  return true;
}

/**
 * Un passo dell'eroe quando c'è di mezzo la barca. Vero se ha già fatto tutto lui (niente camminata).
 */
export function naveStep(w: W, h: Unit, dt: number): boolean {
  const cmd = w.input.barca;
  if (cmd) {
    w.input.barca = undefined;
    comando(w, h, cmd);
  }
  const n = h.nave;
  if (!n) return false;
  const m = w.open ? (w.d as { mare?: Mare }).mare : undefined;
  if (!m) {
    delete h.nave;
    return false;
  }
  h.moving = false;
  h.guard = 0;
  w.tickNave(dt);
  if (n.st === 'sale') {
    n.t += dt / SALTO;
    const c = capitano(w, h);
    if (c && c !== h) {
      // la barca dell'amico può muoversi mentre si salta
      const b = barcaDi(c);
      n.bx = b.x;
      n.bz = b.z;
      n.bf = b.f;
    }
    const k = Math.min(1, n.t);
    const e = k * k * (3 - 2 * k);
    h.x = n.ax + (n.bx - n.ax) * e;
    h.z = n.az + (n.bz - n.az) * e;
    h.face = Math.atan2(n.bx - n.ax, n.bz - n.az) + wrap(n.bf - Math.atan2(n.bx - n.ax, n.bz - n.az)) * e;
    if (k >= 1) {
      n.st = 'bordo';
      n.t = 0;
      h.x = n.bx;
      h.z = n.bz;
      h.face = n.bf;
    }
    return true;
  }
  if (n.st === 'scende') {
    n.t += dt / SALTO;
    const k = Math.min(1, n.t);
    const e = k * k * (3 - 2 * k);
    h.x = n.bx + (n.ax - n.bx) * e;
    h.z = n.bz + (n.az - n.bz) * e;
    h.face = Math.atan2(n.ax - n.bx, n.az - n.bz);
    if (k >= 1) {
      h.x = n.ax;
      h.z = n.az;
      delete h.nave;
      w.events.push({ k: 'atterraggio', x: h.x, z: h.z, r: 0.5 });
    }
    return true;
  }
  const c = capitano(w, h);
  if (!c) {
    // l'amico non c'è più (caduto, viaggiato, scollegato): il timone passa a chi è rimasto
    n.cap = io(w);
    n.v = n.giro = n.vela = n.gx = n.gz = 0;
  } else if (c !== h) {
    const b = barcaDi(c);
    h.x = b.x;
    h.z = b.z;
    h.face = b.f;
    return true;
  }
  naviga(w, m, h, n, dt);
  return true;
}

/** La fisica: la prua gira piano, la spinta segue la prua, l'acqua frena e la barca scivola di lato. */
export function naviga(w: W, m: Mare, h: Unit, n: Nave, dt: number) {
  const ix = w.input.mx, iz = w.input.mz;
  const ml = Math.min(1, Math.hypot(ix, iz));
  const vuole = ml > 0.12;
  const diff = vuole ? wrap(Math.atan2(ix, iz) - h.face) : 0;
  const dritto = Math.max(0, Math.cos(diff));
  // il timone morde di più quando la barca corre, ma coi remi si gira anche da fermi
  const presa = 0.55 + 0.45 * Math.min(1, n.v / 4);
  const giro = vuole ? Math.max(-1.75, Math.min(1.75, diff * 2.4)) * presa : 0;
  n.giro += (giro - n.giro) * Math.min(1, dt * 2.8);
  h.face = wrap(h.face + n.giro * dt);
  // la vela si gonfia da sola quando si tiene la rotta; in curva e da fermi si sgonfia
  const inRotta = vuole && dritto > 0.88 && ml > 0.6 && n.v > 2.2;
  n.vela = Math.max(0, Math.min(1, n.vela + (inRotta ? dt * (w.input.sprint ? 1 : 0.55) : -dt * 0.7)));
  n.remi += ((vuole ? ml : 0) - n.remi) * Math.min(1, dt * 4);
  const meta = vuole ? ml * dritto * dritto * (V_REMI + V_VELA * n.vela) : 0;
  // pesa: prende velocità piano e se la tiene quando si smette
  n.v += (meta - n.v) * Math.min(1, dt * (meta > n.v ? 0.95 : 0.6));
  if (n.v < 0.02) n.v = 0;
  const fx = Math.sin(h.face), fz = Math.cos(h.face);
  const k = Math.min(1, dt * 2.4);
  n.gx += (fx * n.v - n.gx) * k;
  n.gz += (fz * n.v - n.gz) * k;
  let x = h.x + n.gx * dt;
  let z = h.z + n.gz * dt;
  let urto = 0;
  const spingi = (nx: number, nz: number, fuori: number) => {
    x += nx * fuori;
    z += nz * fuori;
    const vn = n.gx * nx + n.gz * nz;
    if (vn < 0) {
      urto = Math.max(urto, -vn);
      n.gx -= nx * vn * 1.25;
      n.gz -= nz * vn * 1.25;
      n.v = Math.max(0, n.v + vn * 0.7);
      n.vela *= 0.6;
    }
  };
  // la riva: si resta a una chiglia di distanza, scivolando lungo la costa. Prua e poppa contano
  for (const o of [0, 1.05, -1.05]) {
    const px = x + fx * o, pz = z + fz * o;
    const s = rivaAt(m, px, pz) + (o ? CHIGLIA * 0.72 : CHIGLIA);
    if (s <= 0) continue;
    const e = 0.35;
    const dx = rivaAt(m, px + e, pz) - rivaAt(m, px - e, pz);
    const dz = rivaAt(m, px, pz + e) - rivaAt(m, px, pz - e);
    const l = Math.hypot(dx, dz) || 1;
    spingi(-dx / l, -dz / l, Math.min(0.5, s));
  }
  for (const q of m.scogli) {
    const dx = x - q.x, dz = z - q.z, l = Math.hypot(dx, dz) || 1;
    const s = q.r + CHIGLIA + 0.15 - l;
    if (s > 0) spingi(dx / l, dz / l, s);
  }
  // il pontile (una scatola)
  {
    const p = m.molo;
    const qx = Math.max(p.x0, Math.min(p.x1 + 1, x)), qz = Math.max(p.y0, Math.min(p.y1 + 1, z));
    const dx = x - qx, dz = z - qz, l = Math.hypot(dx, dz);
    if (l < CHIGLIA) spingi(l > 0.01 ? dx / l : 0, l > 0.01 ? dz / l : 1, CHIGLIA - l);
  }
  // oltre il largo la nebbia gira la prua verso casa; lo stesso attorno all'isola nascosta
  const L = largo(x, z);
  if (L > 1) {
    const e = 0.5;
    const dx = largo(x + e, z) - largo(x - e, z), dz = largo(x, z + e) - largo(x, z - e), l = Math.hypot(dx, dz) || 1;
    respingi(w, h, n, -dx / l, -dz / l, Math.min(1, (L - 1) * 2.5), dt, 'largo');
    if (L > 1.25) spingi(-dx / l, -dz / l, 0.05);
  }
  if (!n.neb) {
    const dx = x - BANCO.x, dz = z - BANCO.z, l = Math.hypot(dx, dz) || 1;
    if (l < BANCO.r) {
      respingi(w, h, n, dx / l, dz / l, Math.min(1, (BANCO.r - l) / 2.5), dt, 'banco');
      if (l < BANCO.r - 3) spingi(dx / l, dz / l, Math.min(0.4, BANCO.r - 3 - l));
    }
  }
  h.x = x;
  h.z = z;
  n.fermo = vuole || n.v > 0.7 ? 0 : Math.min(9, n.fermo + dt);
  if (urto > 1.5 && w.time - (urti.get(h.id) ?? -9) > 0.6) {
    urti.set(h.id, w.time);
    if (urti.size > 40) urti.clear();
    w.events.push({ k: 'barca', what: 'urto', x: h.x + fx, z: h.z + fz, f: Math.min(1, urto / 6) });
    w.events.push({ k: 'scuoti', amount: Math.min(0.32, 0.07 + urto * 0.035) });
  }
}
const urti = new Map<number, number>();
const avvisi = new Map<number, number>();

function respingi(w: W, h: Unit, n: Nave, nx: number, nz: number, k: number, dt: number, dove: 'largo' | 'banco') {
  n.gx += nx * k * 9 * dt;
  n.gz += nz * k * 9 * dt;
  n.v *= 1 - k * dt * 1.4;
  n.vela = Math.max(0, n.vela - k * dt * 2);
  if (w.time - (avvisi.get(h.id) ?? -99) > 9) {
    avvisi.set(h.id, w.time);
    if (avvisi.size > 40) avvisi.clear();
    w.events.push({ k: 'barca', what: dove, x: h.x, z: h.z });
  }
}

/** Il compagno sta sulla prua: segue la barca e non fa altro. Vero se è a bordo. */
export function petABordo(leader: Unit, u: Unit): boolean {
  if (!leader.nave) return false;
  const b = barcaDi(leader);
  if (Math.hypot(b.x - leader.x, b.z - leader.z) > 6) return false;
  u.x = b.x + Math.sin(b.f) * 1.35;
  u.z = b.z + Math.cos(b.f) * 1.35;
  u.face = b.f;
  u.moving = false;
  return true;
}
