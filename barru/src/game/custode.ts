// Ottone, il Guardiano senza Chiave: il boss in fondo ai sotterranei. È una serratura che cammina:
// i suoi colpi seguono i denti della chiave che ha perduto (raggi dritti con varchi fra l'uno e
// l'altro), la lanterna che ha nel petto cerca chi si muove, e più si rompe più bronzo fuso perde.
// Ogni colpo è avvisato a terra e ha sempre un posto sicuro. Stile di barru.ts e vigilio.ts.
import type { Rng } from './rng';
import type { Unit, Zone } from './combat';

export const LUCE = '#8fe8ff';
export const FUSO = '#ff9a3a';

export interface CustodeCtx {
  atk: number;
  u: Unit;
  t: { x: number; z: number };
  move: number;
  enraged: boolean;
  rng: Rng;
  zone(z: Partial<Zone> & Pick<Zone, 'kind' | 'x' | 'z' | 'r'>): void;
  /** quanti automi sono già in piedi */
  aiutanti: number;
  minion(id: string, n: number): void;
  aimAt(x: number, z: number): void;
  text(s: string, color: string): void;
  shake(a: number): void;
}

/** Fase da 1 a 3, dalla vita rimasta. */
export const custodeFase = (hp: number, max: number): 1 | 2 | 3 => (hp > max * 0.62 ? 1 : hp > max * 0.3 ? 2 : 3);
const RIGHE = ['', 'CHI VA LÀ. FORNIRE LA CHIAVE.', 'CHIAVE NON VALIDA. TUTTI A POSTO.', 'IO… AVEVO… UNA CHIAVE.'];
const viste = new WeakMap<Unit, number>();

export function custodeSpecial(c: CustodeCtx): void {
  const { u, t, atk, rng } = c;
  const f = custodeFase(u.hp, u.maxHp);
  if (viste.get(u) !== f) {
    viste.set(u, f);
    c.text(RIGHE[f], f === 3 ? FUSO : LUCE);
    c.shake(0.3 + f * 0.1);
    if (f === 1) return denti(c, 4);
    // fase nuova: scarica vapore tutto attorno, poi chiama la guardia
    c.zone({ kind: 'onda', x: u.x, z: u.z, r: 3.8, delay: 1.2, t: 0.05, dmg: atk * 1.2, once: true, color: LUCE, style: 'vento' });
    if (c.aiutanti < 2) c.minion('automa', f === 2 ? 1 : 2 - c.aiutanti);
    return;
  }
  if (f === 1) return c.move === 0 ? denti(c, 4) : lanterna(c, 1);
  if (f === 2) {
    if (c.move === 0) return rng.chance(0.5) ? denti(c, 6) : serratura(c);
    if (rng.chance(0.5)) return lanterna(c, 3);
    // la molla carica: si carica, poi corre dritto (contro una colonna resta stordito)
    c.aimAt(t.x, t.z);
    u.state = 'carica-mira';
    u.stateT = 0.95;
    c.text('MOLLA CARICA.', LUCE);
    for (const d of [2.5, 5, 7.5]) c.zone({ kind: 'avviso', x: u.x + u.dirX * d, z: u.z + u.dirZ * d, r: 1.3, delay: 0.95, t: 0.01, once: true, color: '#ff5555' });
    return;
  }
  if (c.move === 0) return rng.chance(0.5) ? serratura(c) : denti(c, 6);
  // il bronzo che cola: pozze a terra vicino a te, lasciano libero dove sta lui
  c.text('PERDITA. PERDITA.', FUSO);
  const off = rng.range(0, Math.PI * 2);
  for (let i = 0; i < (c.enraged ? 4 : 3); i++) {
    const a = off + i * 2.1, q = i ? 2.6 : 0;
    c.zone({ kind: 'lava', x: t.x + Math.cos(a) * q, z: t.z + Math.sin(a) * q, r: 1.25, delay: 1.1 + i * 0.15, t: 4, tick: 0.5, dmg: atk * 0.3, color: FUSO, style: 'fuoco' });
  }
  lanterna(c, 1);
}

/** I denti della chiave: raggi di scoppi che partono da lui e corrono verso le pareti. Fra un raggio e l'altro si sta. */
function denti(c: CustodeCtx, raggi: number) {
  const { u, t, atk } = c;
  c.aimAt(t.x, t.z);
  const a0 = Math.atan2(u.dirZ, u.dirX);
  for (let k = 0; k < raggi; k++) {
    const a = a0 + (k / raggi) * Math.PI * 2;
    for (let i = 0; i < 6; i++) {
      const d = 1.9 + i * 1.45;
      c.zone({ kind: 'esplosione', x: u.x + Math.cos(a) * d, z: u.z + Math.sin(a) * d, r: 0.85, delay: 0.95 + i * 0.12, t: 0.05, dmg: atk * 1.15, once: true, color: LUCE, style: 'stelle' });
    }
  }
}

/** La lanterna nel petto: una lama di luce verso di te, e nelle fasi dopo altre due di lato. */
function lanterna(c: CustodeCtx, lame: number) {
  const { u, t, atk } = c;
  c.aimAt(t.x, t.z);
  const a0 = Math.atan2(u.dirZ, u.dirX);
  for (let k = 0; k < lame; k++) {
    const a = a0 + (k - (lame - 1) / 2) * 0.62;
    for (let i = 0; i < 8; i++) c.zone({ kind: 'esplosione', x: u.x + Math.cos(a) * (1.8 + i * 1.2), z: u.z + Math.sin(a) * (1.8 + i * 1.2), r: 0.95, delay: 0.85 + i * 0.07, t: 0.05, dmg: atk * 1.2, once: true, color: '#ffd27a', style: 'fuoco' });
  }
}

/** La serratura: un cerchio di scoppi attorno a lui. Addosso o ben lontano si è al sicuro. */
function serratura(c: CustodeCtx) {
  const { u, atk, rng } = c;
  c.text('SERRATURA.', LUCE);
  const off = rng.range(0, 1);
  const n = 14;
  // un varco nel cerchio: la toppa
  const buco = rng.int(0, n - 1);
  for (let i = 0; i < n; i++) {
    if (i === buco) continue;
    const a = off + (i / n) * Math.PI * 2;
    c.zone({ kind: 'esplosione', x: u.x + Math.cos(a) * 4.6, z: u.z + Math.sin(a) * 4.6, r: 1.15, delay: 1.25, t: 0.05, dmg: atk * 1.3, stun: 0.3, once: true, color: LUCE, style: 'vuoto' });
  }
}
