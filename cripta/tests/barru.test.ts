import { describe, expect, it } from 'vitest';
import { VILLAGE, VILLAGE_R, generateOverworld, regionOf } from '../src/game/overworld';
import { ENEMY_BY_ID, BOSSES, WANDERERS } from '../src/game/enemies';
import { World, makeSlot, newRunState, type GameEvent, type Unit } from '../src/game/combat';
import { BARRU, barruAt, barruPhase, barruRoute, barruSpecial, barruTrail, nearVillage, resetBarru, routeAt, VILLAGE_KEEP, type BarruCtx } from '../src/game/barru';
import { tileAt, FLOOR } from '../src/game/dungeon';
import { materialDrops } from '../src/game/materials';
import { bossGear } from '../src/game/gear';
import { newProfile } from '../src/game/save';
import { bossAway, rematchIn, recordBossWin, REMATCH_SECS } from '../src/game/rematch';
import { BOSS_INTROS } from '../src/game/story';

const d = generateOverworld();

/** un mondo con Barrù a spasso: tempo del mondo regolabile */
function world(tempo = 0) {
  const w = new World(d, [makeSlot('bruno', 30, 'base')], 7, newRunState());
  w.units = w.units.filter((u) => u.team !== 'mostri');
  const clock = { t: tempo };
  w.roamClock = () => clock.t;
  w.erranteBack = () => true;
  return { w, clock };
}
const barru = (w: World) => w.units.find((u) => u.defId === BARRU && !u.dead) as Unit | undefined;

describe('Barrù: il giro', () => {
  const r = barruRoute(d);

  it('il giro è continuo e passa per tante regioni', () => {
    expect(r.pts.length).toBeGreaterThan(100);
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1];
      const [bx, bz] = r.pts[i];
      expect(Math.hypot(bx - ax, bz - az)).toBeLessThan(4.5);
    }
    const regions = new Set(r.pts.map(([x, z]) => regionOf(d, x, z)));
    expect(regions.size).toBeGreaterThanOrEqual(6);
  });

  it('non mette mai piede nel villaggio (e cammina solo su terra libera)', () => {
    for (const [x, z] of r.pts) {
      expect(Math.hypot(x - VILLAGE.x - 0.5, z - VILLAGE.y - 0.5)).toBeGreaterThan(VILLAGE_R + 4);
      expect(tileAt(d, Math.floor(x), Math.floor(z))).toBe(FLOOR);
    }
    // anche i punti fra un passo e l'altro
    for (let s = 0; s < r.len; s += 0.7) {
      const p = routeAt(r, s);
      expect(Math.hypot(p.x - VILLAGE.x - 0.5, p.z - VILLAGE.y - 0.5)).toBeGreaterThan(VILLAGE_R + 4);
    }
  });

  it('col passare del tempo si sposta, e le orme stanno dietro di lui', () => {
    const a = barruAt(d, 1000);
    const b = barruAt(d, 1100);
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(10);
    const tr = barruTrail(d, 1100, 6, 5);
    expect(tr.length).toBe(6);
    const last = tr[tr.length - 1];
    expect(Math.hypot(last.x - b.x, last.z - b.z)).toBeLessThan(5);
  });
});

describe('Barrù: nel mondo', () => {
  it('è un boss errante, fuori dall’elenco dei custodi, con presentazione, bottino e berretto suoi', () => {
    expect(BOSSES.some((b) => b.id === BARRU)).toBe(false);
    expect(WANDERERS.map((b) => b.id)).toContain(BARRU);
    expect(ENEMY_BY_ID[BARRU].boss).toBe(true);
    expect(BOSS_INTROS[BARRU]).toBeTruthy();
    const drops = materialDrops('barru', 9, () => 0.5);
    expect(drops.find((x) => x.id === 'cuore-titano')?.n).toBeGreaterThanOrEqual(2);
    const g = bossGear(BARRU);
    expect(g?.slot).toBe('elmo');
    expect(g?.rarity).toBe('leggendaria');
  });

  it('compare sul giro lontano dagli eroi, enorme e di grado alto', () => {
    const { w } = world(500);
    const p = barruAt(d, 500);
    w.hero.x = p.x + 60;
    w.hero.z = p.z;
    w.step(1.1);
    const u = barru(w)!;
    expect(u).toBeTruthy();
    expect(Math.hypot(u.x - p.x, u.z - p.z)).toBeLessThan(3);
    expect(u.tier).toBeGreaterThanOrEqual(World.BARRU_TIER);
    expect(u.r).toBeGreaterThan(1.2);
  });

  it('non compare se un eroe è lì davanti, né se è stato battuto da poco', () => {
    const { w } = world(500);
    const p = barruAt(d, 500);
    w.hero.x = p.x + 5;
    w.hero.z = p.z;
    w.step(1.1);
    expect(barru(w)).toBeFalsy();
    const b = world(500);
    b.w.erranteBack = () => false;
    b.w.hero.x = p.x + 60;
    b.w.step(1.1);
    expect(barru(b.w)).toBeFalsy();
  });

  it('si annuncia coi passi e col richiamo, poi si sveglia con l’entrata', () => {
    const { w, clock } = world(500);
    const p = barruAt(d, 500);
    w.hero.x = p.x + 60;
    w.hero.z = p.z;
    w.step(1.1);
    const u = barru(w)!;
    const ev: GameEvent[] = [];
    // l'eroe si avvicina piano: prima i passi, poi il richiamo, poi l'entrata
    for (let i = 0; i < 400 && !u.awake; i++) {
      clock.t += 0.1;
      const dd = Math.hypot(u.x - w.hero.x, u.z - w.hero.z);
      if (dd > 6) {
        w.hero.x += ((u.x - w.hero.x) / dd) * 0.25;
        w.hero.z += ((u.z - w.hero.z) / dd) * 0.25;
      }
      w.step(0.1);
      ev.push(...w.events);
      w.events.length = 0;
    }
    const what = ev.filter((e): e is Extract<GameEvent, { k: 'gigante' }> => e.k === 'gigante').map((e) => e.what);
    expect(what).toContain('passo');
    expect(what).toContain('richiamo');
    expect(what).toContain('entrata');
    expect(what.indexOf('richiamo')).toBeLessThan(what.indexOf('entrata'));
    expect(u.awake).toBe(true);
  });

  it('non entra mai nel villaggio: se ti rifugi lì, lascia perdere', () => {
    const { w, clock } = world(500);
    const p = barruAt(d, 500);
    w.hero.x = p.x + 60;
    w.hero.z = p.z;
    w.step(1.1);
    const u = barru(w)!;
    // Barrù messo appena fuori dal limite, l'eroe in piazza
    const a = Math.atan2(u.z - VILLAGE.y, u.x - VILLAGE.x);
    u.x = VILLAGE.x + 0.5 + Math.cos(a) * (VILLAGE_KEEP + 0.5);
    u.z = VILLAGE.y + 0.5 + Math.sin(a) * (VILLAGE_KEEP + 0.5);
    w.wake(u);
    w.hero.x = VILLAGE.x + 0.5;
    w.hero.z = VILLAGE.y + 0.5;
    for (let i = 0; i < 300; i++) {
      clock.t += 0.05;
      w.step(0.05);
      expect(nearVillage(u.x, u.z) && Math.hypot(u.x - VILLAGE.x - 0.5, u.z - VILLAGE.y - 0.5) < VILLAGE_KEEP - 0.6).toBe(false);
    }
    expect(u.awake).toBe(false);
  });

  it('dopo la vittoria resta via un giorno, poi torna più forte', () => {
    const p = newProfile();
    p.tempo = 9000;
    p.bosses.push(BARRU);
    recordBossWin(p, BARRU, 120, 0);
    expect(bossAway(p, BARRU)).toBe(true);
    expect(rematchIn(p, BARRU)).toBe(REMATCH_SECS);
    p.tempo += REMATCH_SECS + 1;
    expect(bossAway(p, BARRU)).toBe(false);
  });
});

describe('Barrù: le tre fasi', () => {
  function ctx(hpK: number, move: number) {
    const zones: { kind: string; delay?: number; dmg?: number }[] = [];
    const fx: string[] = [];
    const c: BarruCtx = {
      atk: 60,
      u: { id: 77, x: 0, z: 0, hp: 1000 * hpK, maxHp: 1000, dirX: 1, dirZ: 0, face: 0, state: 'idle', stateT: 0 },
      t: { x: 4, z: 0 },
      move,
      enraged: false,
      rng: { range: (a, b) => (a + b) / 2, next: () => 0.3 },
      zone: (z) => zones.push(z),
      ring: () => {},
      minion: () => {},
      aimAt: () => {},
      text: () => {},
      shake: () => {},
      fx: (w) => fx.push(w),
      later: () => {},
    };
    return { c, zones, fx };
  }

  it('la fase va con la vita', () => {
    expect(barruPhase(900, 1000)).toBe(1);
    expect(barruPhase(500, 1000)).toBe(2);
    expect(barruPhase(100, 1000)).toBe(3);
  });

  it('ogni fase si apre col gesto e un’onda avvisata', () => {
    resetBarru();
    for (const k of [0.9, 0.5, 0.2]) {
      const { c, zones, fx } = ctx(k, 0);
      barruSpecial(c);
      expect(fx).toContain('fase');
      expect(c.u.state).toBe('gesto');
      expect(zones.some((z) => z.kind === 'avviso')).toBe(true);
    }
  });

  it('nessun colpo arriva senza preavviso: il danno parte almeno 0,8 s dopo', () => {
    resetBarru();
    for (const k of [0.9, 0.5, 0.2])
      for (const m of [0, 1, 0, 1]) {
        const { c, zones } = ctx(k, m);
        barruSpecial(c);
        for (const z of zones) if (z.dmg && z.kind !== 'ragnatela') expect(z.delay ?? 0, `${k} ${m} ${z.kind}`).toBeGreaterThanOrEqual(0.8);
      }
  });
});
