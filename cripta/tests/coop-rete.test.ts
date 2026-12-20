import { describe, expect, it } from 'vitest';
import { World, makeSlot, newRunState } from '../src/game/combat';
import { generateOverworld } from '../src/game/overworld';
import { applySnap, packSnapshot, SnapPacker, type Snapshot } from '../src/net/coop';

const d = generateOverworld();
const team = (ids: string[]) => ids.map((id) => makeSlot(id, 3, 'base'));

function pair() {
  const w = new World(d, team(['bruno', 'lia']), 1, newRunState());
  w.units = w.units.filter((u) => u.team !== 'mostri');
  w.addPlayer2(team(['tobia', 'selene']));
  return w;
}

describe('in due: ognuno si siede per conto suo', () => {
  it('quando si siede chi ospita, il secondo giocatore resta in piedi e si muove', () => {
    const w = pair();
    const chair = w.props.find((p) => p.kind === 'sedia')!;
    w.hero.x = chair.x + 0.6;
    w.hero.z = chair.z;
    const h2 = w.p2!.hero;
    const s = w.spotNear(chair.x + 3, chair.z + 2, 0.4);
    h2.x = s.x;
    h2.z = s.z;
    w.input.use = true;
    w.step(1 / 30);
    expect(w.hero.sit).toBe(true);
    for (let i = 0; i < 20; i++) w.step(1 / 30);
    expect(h2.sit).toBeFalsy();
    // il secondo giocatore non viene trascinato sulla sedia
    expect(Math.hypot(h2.x - chair.x, h2.z - chair.z)).toBeGreaterThan(1);
    // e muovendosi non fa alzare chi ospita
    const x0 = h2.x;
    w.p2!.input.mx = 1;
    for (let i = 0; i < 20; i++) w.step(1 / 30);
    w.p2!.input.mx = 0;
    expect(Math.abs(h2.x - x0)).toBeGreaterThan(0.3);
    expect(w.hero.sit).toBe(true);
    expect(w.seat).toBeTruthy();
  });

  it('quando si siede il secondo giocatore, chi ospita resta libero', () => {
    const w = pair();
    const chairs = w.props.filter((p) => p.kind === 'sedia');
    const chair = chairs[0];
    const h2 = w.p2!.hero;
    h2.x = chair.x + 0.6;
    h2.z = chair.z;
    const s = w.spotNear(chair.x + 3, chair.z + 2, 0.4);
    w.hero.x = s.x;
    w.hero.z = s.z;
    w.p2!.input.use = true;
    w.step(1 / 30);
    expect(h2.sit).toBe(true);
    expect(w.seat).toBeNull();
    expect(w.hero.sit).toBeFalsy();
    const x0 = w.hero.x;
    w.input.mx = 1;
    for (let i = 0; i < 20; i++) w.step(1 / 30);
    w.input.mx = 0;
    expect(Math.abs(w.hero.x - x0)).toBeGreaterThan(0.3);
    expect(h2.sit).toBe(true);
    // la sua sedia è occupata: chi ospita non ci si siede sopra
    w.hero.x = chair.x + 0.6;
    w.hero.z = chair.z;
    w.useProp(chair);
    expect(w.hero.sit).toBeFalsy();
  });
});

describe('stato del mondo per il secondo giocatore', () => {
  it('dopo il primo invio manda solo i cambiamenti, e lo specchio resta uguale', () => {
    const w = new World(d, team(['bruno', 'lia']), 1, newRunState());
    w.addPlayer2(team(['tobia', 'selene']));
    const mirror = new World(d, team(['tobia', 'selene']), 2, newRunState());
    mirror.units = mirror.units.filter((u) => u.kind === 'eroe');
    const pk = new SnapPacker();
    let t = 100;
    const first = pk.pack(w, [], 0, undefined, false, 'o', t)!;
    applySnap(mirror, first);
    let deltas = 0;
    for (let i = 0; i < 20; i++) {
      for (let k = 0; k < 3; k++) w.step(1 / 60);
      t += 0.05;
      const s = pk.pack(w, [], 0, undefined, false, 'o', t)!;
      deltas += s.length;
      const r = applySnap(mirror, s);
      expect(r.missing).toBe(false);
    }
    // i cambiamenti pesano molto meno di uno stato intero
    expect(deltas / 20).toBeLessThan(first.length / 4);
    // stesse unità, stessa vita, posizioni finali (dove lo specchio sta scivolando)
    const ids = (ww: World, h: { x: number; z: number }) =>
      ww.units.filter((u) => Math.abs(u.x - h.x) < 30 && Math.abs(u.z - h.z) < 30 || u.kind === 'eroe').map((u) => u.id).sort();
    expect(mirror.units.map((u) => u.id).sort()).toEqual(ids(w, w.p2!.hero));
    for (const u of mirror.units) {
      const o = w.units.find((x) => x.id === u.id)!;
      expect(u.hp).toBeCloseTo(o.hp, 2);
      expect((u as unknown as { _tx: number })._tx).toBeCloseTo(o.x, 2);
    }
    expect(mirror.hero.id).toBe(w.p2!.hero.id);
  });

  it('se lo specchio non conosce un’unità chiede uno stato intero', () => {
    const w = new World(d, team(['bruno']), 1, newRunState());
    w.addPlayer2(team(['tobia']));
    const pk = new SnapPacker();
    pk.pack(w, [], 0, undefined, false, 'o', 1);
    w.hero.x += 1;
    const delta = pk.pack(w, [], 0, undefined, false, 'o', 1.05)!;
    const mirror = new World(d, team(['tobia']), 2, newRunState());
    mirror.units = [];
    expect(applySnap(mirror, delta).missing).toBe(true);
    // dopo un azzeramento arriva tutto intero
    pk.reset();
    const full = JSON.parse(pk.pack(w, [], 0, undefined, false, 'o', 1.1)!) as Snapshot;
    expect(full.key).toBe(true);
    expect(full.units.every((u) => u.kind !== undefined)).toBe(true);
    expect(applySnap(mirror, JSON.stringify(full)).missing).toBe(false);
  });

  it('i suoni ripetuti nello stesso invio arrivano una volta sola, e gli eventi sono al massimo 60', () => {
    const w = new World(d, team(['bruno']), 1, newRunState());
    w.addPlayer2(team(['tobia']));
    const evs = Array.from({ length: 200 }, (_, i) => (i % 2 ? { k: 'suono' as const, s: 'colpo' } : { k: 'boom' as const, x: w.p2!.hero.x, z: w.p2!.hero.z, r: 1, color: '#fff' }));
    const s = JSON.parse(packSnapshot(w, evs as never, 0)!) as Snapshot;
    expect(s.events.filter((e) => e.k === 'suono').length).toBeLessThanOrEqual(1);
    expect(s.events.length).toBeLessThanOrEqual(60);
  });

  it('nasconde l’eroe di chi ospita quando è altrove', () => {
    const w = new World(d, team(['bruno']), 1, newRunState());
    w.addPlayer2(team(['tobia']));
    const s = JSON.parse(packSnapshot(w, [], 0, undefined, true)!) as Snapshot;
    expect(s.units.some((u) => u.id === w.hero.id)).toBe(false);
    expect(s.units.some((u) => u.id === w.p2!.hero.id)).toBe(true);
  });
});
