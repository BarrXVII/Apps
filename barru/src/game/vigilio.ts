// Il boss finale: Vigilio, il Re Senza Sepolcro. Tre fasi, ogni colpo avvisato prima
// (cerchi d'avviso, onde che si caricano, salti col bersaglio a terra).
//  1. Le catene (vita > 66%): catene che si piantano in fila verso di te, raggiera di ossa, scheletri.
//  2. L'eco delle Ombre (33-66%): richiama a turno i poteri delle sette Ombre che ha divorato.
//  3. Il re senza volto (< 33%): balza su di te, onde enormi e una corona di anime.
// Il mondo gli passa solo quello che serve: si testa e si legge senza toccare combat.ts.
import type { Zone, Projectile } from './combat';

type ZoneIn = Partial<Zone> & Pick<Zone, 'kind' | 'x' | 'z' | 'r'>;

export interface BossCtx {
  atk: number;
  u: { id: number; x: number; z: number; hp: number; maxHp: number; dirX: number; dirZ: number; face: number; state: string; stateT: number };
  t: { x: number; z: number };
  move: number;
  enraged: boolean;
  rng: { range(a: number, b: number): number };
  zone(z: ZoneIn): void;
  ring(n: number, kind: Projectile['kind'], speed: number, color: string, k?: number): void;
  minion(id: string, n: number): void;
  aimAt(x: number, z: number): void;
  text(s: string, color: string): void;
  shake(a: number): void;
}

export const VIGILIO_COLOR = '#7dffcf';
const SOUL = '#7dffcf';
const CHAIN = '#9ab8b0';

/** Fase del re dalla vita che gli resta. */
export function vigilioPhase(hp: number, maxHp: number): 1 | 2 | 3 {
  const k = hp / Math.max(1, maxHp);
  return k > 0.66 ? 1 : k > 0.33 ? 2 : 3;
}

const seen = new Map<number, number>();
const echo = new Map<number, number>();

/** Frase detta entrando in una fase nuova (una volta sola per unità). */
export const PHASE_LINES: Record<1 | 2 | 3, string> = {
  1: 'Le mie catene… le avete spezzate per me.',
  2: 'Sentite? Le vostre Ombre urlano dentro di me!',
  3: 'Non ho volto. Non ho tomba. Non ho FINE!',
};

export function vigilioSpecial(c: BossCtx): void {
  const { u, t, atk, rng } = c;
  const ph = vigilioPhase(u.hp, u.maxHp);
  if (seen.get(u.id) !== ph) {
    seen.set(u.id, ph);
    c.text(PHASE_LINES[ph], SOUL);
    c.shake(0.5);
    // ogni fase nuova si apre con un'onda d'anime avvisata
    c.zone({ kind: 'onda', x: u.x, z: u.z, r: 3.4 + ph * 0.6, delay: 1.2, t: 0.05, dmg: atk * 1.2, stun: 0.4, once: true, color: SOUL });
    return;
  }
  if (ph === 1) {
    if (c.move === 0) {
      // catene che si piantano in fila verso di te, una dopo l'altra
      c.aimAt(t.x, t.z);
      const n = c.enraged ? 7 : 5;
      for (let side = -1; side <= 1; side += 2)
        for (let i = 1; i <= n; i++) {
          const d = 1 + i * 1.2;
          const sx = -u.dirZ * side * 0.9 * (i / n);
          const sz = u.dirX * side * 0.9 * (i / n);
          c.zone({ kind: 'esplosione', x: u.x + u.dirX * d + sx, z: u.z + u.dirZ * d + sz, r: 1.1, delay: 0.75 + i * 0.12, t: 0.05, dmg: atk * 1.2, stun: 0.3, once: true, color: CHAIN });
        }
      c.text('Catene!', CHAIN);
    } else {
      c.ring(c.enraged ? 14 : 10, 'osso', 5.5, '#e8e2d0', 0.7);
      c.minion('scheletro', 2);
    }
    return;
  }
  if (ph === 2) {
    // l'eco di un'Ombra caduta, a giro
    const k = ((echo.get(u.id) ?? -1) + 1) % 5;
    echo.set(u.id, k);
    if (k === 0) {
      c.minion('topo', 4);
      c.text('Il Re dei Ratti chiama i suoi figli…', '#ffd166');
    } else if (k === 1) {
      for (let i = 0; i < 3; i++) c.zone({ kind: 'ragnatela', x: t.x + rng.range(-2, 2), z: t.z + rng.range(-2, 2), r: 1.6, delay: 0.6, t: 5, tick: 0.25, slow: 0.55, dmg: atk * 0.1, color: '#e0e0ff' });
      c.text('La tela della Regina…', '#ff0054');
    } else if (k === 2) {
      for (let i = 0; i < 4; i++) c.zone({ kind: 'lava', x: t.x + rng.range(-2.6, 2.6), z: t.z + rng.range(-2.6, 2.6), r: 1.4, delay: 1.0, t: 4, tick: 0.5, dmg: atk * 0.35, color: '#ff6b00' });
      c.text('Il fuoco del Cuore di Lava…', '#ff6b00');
    } else if (k === 3) {
      c.aimAt(t.x, t.z);
      c.ring(c.enraged ? 12 : 9, 'gelo', 6, '#bfe8ff', 0.6);
      c.zone({ kind: 'onda', x: u.x, z: u.z, r: 3.6, delay: 1.0, t: 0.05, dmg: atk * 1.4, slow: 0.4, once: true, color: '#9fe7ff', style: 'gelo' });
      c.text('Il gelo del Wyrm…', '#bfe8ff');
    } else {
      for (let i = 0; i < 3; i++) c.zone({ kind: 'lava', x: t.x + rng.range(-2.4, 2.4), z: t.z + rng.range(-2.4, 2.4), r: 1.6, delay: 0.9, t: 5, tick: 0.5, slow: 0.4, dmg: atk * 0.3, color: '#7dffb0' });
      c.minion('fungo', 1);
      c.text('Le spore della Madre…', '#7dffb0');
    }
    return;
  }
  // fase 3: il re senza volto
  if (c.move === 0) {
    // balzo: il bersaglio si accende a terra, poi la corona d'anime esplode attorno
    u.state = 'salto';
    u.stateT = 1.15;
    u.face = Math.atan2(t.x - u.x, t.z - u.z);
    u.dirX = t.x;
    u.dirZ = t.z;
    c.zone({ kind: 'salto', x: t.x, z: t.z, r: 2.4, delay: 1.15, t: 0.05, dmg: atk * 1.9, stun: 0.5, once: true, color: SOUL });
    const n = c.enraged ? 8 : 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      c.zone({ kind: 'esplosione', x: t.x + Math.cos(a) * 3, z: t.z + Math.sin(a) * 3, r: 1.0, delay: 1.6, t: 0.05, dmg: atk, once: true, color: SOUL });
    }
    c.text('Inginocchiati!', SOUL);
  } else {
    // grande onda che si carica a lungo (scappa!), poi una raggiera d'anime e due spettri
    c.zone({ kind: 'avviso', x: u.x, z: u.z, r: 5, delay: 1.4, t: 0.01, once: true, color: '#ff5555' });
    c.zone({ kind: 'onda', x: u.x, z: u.z, r: 5, delay: 1.45, t: 0.05, dmg: atk * 2, stun: 0.6, once: true, color: SOUL });
    c.ring(c.enraged ? 16 : 12, 'magia', 5, SOUL, 0.7);
    c.minion('fantasma', 2);
    c.shake(0.35);
  }
}
