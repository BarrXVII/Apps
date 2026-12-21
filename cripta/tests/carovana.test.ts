import { describe, expect, it } from 'vitest';
import { G, VILLAGE, VILLAGE_R, generateOverworld, regionOf } from '../src/game/overworld';
import { World, makeSlot, newRunState, type GameEvent } from '../src/game/combat';
import { CAR_STOP, STONE_GAP, caravanPay, caravanRoute, carView, legAt, newCaravan } from '../src/game/caravan';
import { VEDETTA_SIDE } from '../src/game/vedetta';
import { applySnap, SnapPacker } from '../src/net/coop';

const d = generateOverworld();

function world() {
  const w = new World(d, [makeSlot('bruno', 30, 'base')], 7, newRunState());
  w.units = w.units.filter((u) => u.team !== 'mostri');
  w.hero.hp = w.hero.maxHp = 1e9;
  w.car = w.carSim = newCaravan(d, 0);
  return w;
}

describe('carovana: le strade', () => {
  const r = caravanRoute(d);

  it('fa sosta alle pietre di tutte le regioni (non nel villaggio), lontano dalla pietra', () => {
    expect(r.stops.length).toBeGreaterThanOrEqual(7);
    expect(r.legs.length).toBe(r.stops.length);
    const stones = d.props.filter((p) => p.kind === 'pietra');
    for (const s of r.stops) {
      expect(s.region).not.toBe('villaggio');
      const st = stones.find((p) => p.name === s.region)!;
      expect(Math.hypot(s.x - 0.5 - st.x, s.z - 0.5 - st.y)).toBeGreaterThanOrEqual(STONE_GAP - 0.01);
    }
  });

  it('cammina sulle strade (quasi sempre), senza urtare oggetti né la Torre di Guardia', () => {
    let road = 0;
    let all = 0;
    const wt = d.watchtower;
    const solid = new Map<number, { kind: string; x: number; y: number }[]>();
    for (const q of d.props) {
      if (q.kind === 'pietra') continue;
      const k = q.y * d.w + q.x;
      solid.set(k, [...(solid.get(k) ?? []), q]);
    }
    for (const leg of r.legs)
      for (let s = 0; s < leg.len; s += 0.5) {
        const p = legAt(leg, s);
        const i = Math.floor(p.z) * d.w + Math.floor(p.x);
        all++;
        if (d.ground[i] === G.SENTIERO || d.ground[i] === G.PONTE) road++;
        expect(p.x >= wt.x0 - 2 && p.x < wt.x0 + VEDETTA_SIDE + 1 && p.z >= wt.y0 - 1 && p.z < wt.y0 + VEDETTA_SIDE + 1).toBe(false);
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++)
            for (const q of solid.get((Math.floor(p.z) + dy) * d.w + Math.floor(p.x) + dx) ?? []) expect(Math.hypot(p.x - q.x - 0.5, p.z - q.y - 0.5), `${q.kind} ${q.x},${q.y}`).toBeGreaterThan(0.9);
      }
    expect(road / all).toBeGreaterThan(0.9);
  });

  it('le tappe sono continue e si chiudono in giro', () => {
    for (let k = 0; k < r.legs.length; k++) {
      const leg = r.legs[k];
      for (let i = 1; i < leg.pts.length; i++) expect(Math.hypot(leg.pts[i][0] - leg.pts[i - 1][0], leg.pts[i][1] - leg.pts[i - 1][1])).toBeLessThan(3.1);
      const end = leg.pts[leg.pts.length - 1];
      const next = r.legs[(k + 1) % r.legs.length].pts[0];
      expect(Math.hypot(end[0] - next[0], end[1] - next[1])).toBeLessThan(1.5);
    }
  });
});

describe('carovana: il viaggio', () => {
  it('sta in sosta, poi riparte e si muove lungo la strada', () => {
    const w = world();
    const c = w.carSim!;
    expect(c.st).toBe('sosta');
    c.wait = 0.05;
    const x0 = c.x;
    const z0 = c.z;
    for (let i = 0; i < 100; i++) w.step(0.05);
    expect(c.st).toBe('viaggio');
    expect(Math.hypot(c.x - x0, c.z - z0)).toBeGreaterThan(3);
  });

  it('senza scorta niente imboscate né paga', () => {
    const w = world();
    const c = w.carSim!;
    c.wait = 0;
    w.hero.x = c.x + 80;
    w.hero.z = c.z;
    const ev: GameEvent[] = [];
    const leg0 = c.leg;
    for (let i = 0; i < 20000 && c.leg === leg0; i++) {
      w.step(0.1);
      ev.push(...w.events);
      w.events.length = 0;
    }
    expect(c.leg).not.toBe(leg0);
    expect(ev.some((e) => e.k === 'carovana' && (e.what === 'assalto' || e.what === 'paga'))).toBe(false);
    expect(c.st).toBe('sosta');
    expect(c.wait).toBeGreaterThan(CAR_STOP - 1);
  });

  it('chi la scorta subisce le imboscate (mai nel villaggio) e alla sosta viene pagato, ognuno per sé', () => {
    const w = world();
    w.addPlayer2([makeSlot('lia', 30, 'base')]);
    const h2 = w.p2!.hero;
    h2.hp = h2.maxHp = 1e9;
    const c = w.carSim!;
    c.wait = 0;
    const ev: GameEvent[] = [];
    const leg0 = c.leg;
    let ambushes = 0;
    for (let i = 0; i < 40000 && c.leg === leg0; i++) {
      // i due eroi camminano accanto al carro; i mostri dell'imboscata cadono subito
      w.hero.x = c.x + 1.5;
      w.hero.z = c.z + 1;
      h2.x = c.x - 1.5;
      h2.z = c.z - 1;
      w.step(0.1);
      for (const e of w.events) {
        ev.push(e);
        if (e.k === 'carovana' && e.what === 'assalto') {
          ambushes++;
          expect(regionOf(d, c.x, c.z)).not.toBe('villaggio');
          expect(Math.hypot(c.x - VILLAGE.x, c.z - VILLAGE.y)).toBeGreaterThan(VILLAGE_R);
          for (const id of c.foes) {
            const u = w.units.find((x) => x.id === id)!;
            expect(u.team).toBe('mostri');
            u.hp = 0;
            w.kill(u, w.hero);
          }
        }
      }
      w.events.length = 0;
    }
    expect(c.leg).not.toBe(leg0);
    const pay = ev.filter((e): e is Extract<GameEvent, { k: 'carovana' }> => e.k === 'carovana' && e.what === 'paga');
    expect(pay.length).toBe(2);
    expect(pay.filter((e) => e.p2).length).toBe(1);
    expect(pay[0].coins).toBeGreaterThan(40);
    expect(ev.filter((e) => e.k === 'carovana' && e.what === 'scorta').length).toBe(2);
    // le tappe che escono dal villaggio possono restarci vicine: almeno una imboscata in quasi tutte
    expect(ambushes).toBeLessThanOrEqual(2);
  });

  it('la paga cresce con la regione e le imboscate, e cala se il carro è rotto', () => {
    expect(caravanPay('selva', 1, 0)).toBeGreaterThan(caravanPay('prati', 1, 0));
    expect(caravanPay('bosco', 1, 2)).toBeGreaterThan(caravanPay('bosco', 1, 0));
    expect(caravanPay('bosco', 0.2, 2)).toBeLessThan(caravanPay('bosco', 1, 2));
  });

  it('arriva anche all’amico nello stato, e lui la vede dov’è', () => {
    const w = world();
    w.addPlayer2([makeSlot('lia', 30, 'base')]);
    const c = w.carSim!;
    w.p2!.hero.x = c.x + 3;
    w.p2!.hero.z = c.z;
    const raw = new SnapPacker().pack(w, [], 0)!;
    expect(JSON.parse(raw).car).toEqual(carView(c));
    const g = new World(d, [makeSlot('lia', 30, 'base')], 7, newRunState());
    applySnap(g, raw);
    expect(g.car?.x).toBeCloseTo(c.x, 1);
    expect(g.car?.st).toBe('sosta');
    expect(g.carSim).toBeNull();
  });
});
