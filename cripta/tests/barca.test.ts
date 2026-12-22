import { describe, expect, it } from 'vitest';
import { World, makeSlot } from '../src/game/combat';
import { overworld } from '../src/game/overworld';
import { FLOOR, tileAt } from '../src/game/dungeon';
import { BANCO, largo, rivaAt } from '../src/game/mare';
import { approdo, CHIGLIA } from '../src/game/barca';
import { applySnap, SnapPacker } from '../src/net/coop';
import { rideBlock } from '../src/game/cavalcature';
import { spawnPet } from '../src/game/pets';

const d = overworld();
const m = d.mare!;
const squadra = () => [makeSlot('bruno', 10, 'base'), makeSlot('lia', 10, 'base')];
function mondo(x = m.molo.bx, z = m.molo.y1 + 0.4) {
  const w = new World(d, squadra(), 7);
  w.units = w.units.filter((u) => u.kind === 'eroe');
  w.hero.x = x;
  w.hero.z = z;
  return w;
}
const gira = (w: World, s: number, mx = 0, mz = 0) => {
  for (let i = 0; i < s * 60; i++) {
    w.input.mx = mx;
    w.input.mz = mz;
    w.step(1 / 60);
  }
};
const sali = (w: World, neb = 0) => {
  w.input.barca = `sali:${m.molo.bx}:${m.molo.bz}:${m.molo.face}:${neb}`;
  gira(w, 1);
};
/** porta la barca verso un punto tenendo la rotta; vero se ci arriva */
function rotta(w: World, x: number, z: number, max = 60, r = 2) {
  for (let i = 0; i < max * 60; i++) {
    const h = w.hero, dx = x - h.x, dz = z - h.z, l = Math.hypot(dx, dz);
    if (l < r) return true;
    w.input.mx = dx / l;
    w.input.mz = dz / l;
    w.step(1 / 60);
    if (!h.nave) return false;
    if (rivaAt(m, h.x, h.z) > -CHIGLIA + 0.35) throw new Error(`in secca a ${h.x.toFixed(1)},${h.z.toFixed(1)}`);
  }
  return false;
}

describe('la barca', () => {
  it('in barca non si cavalca, e chi arriva in sella smonta salendo', () => {
    const w = mondo();
    w.input.sella = 'destriero';
    gira(w, 2);
    expect(w.hero.mount?.st).toBe('sella');
    sali(w);
    expect(w.hero.nave?.st).toBe('bordo');
    expect(w.hero.mount).toBeUndefined();
    expect(rideBlock(w, w.hero)).toMatch(/barca/);
    w.input.sella = 'destriero';
    gira(w, 1);
    expect(w.hero.mount).toBeUndefined();
    // la richiesta fatta in mare non resta in sospeso fino a riva
    w.input.barca = 'scendi';
    gira(w, 2);
    expect(w.hero.nave).toBeUndefined();
    expect(w.hero.mount).toBeUndefined();
  });

  it('si sale dal pontile, si voga con peso e si sbarca sulla terra', () => {
    const w = mondo();
    sali(w);
    expect(w.hero.nave?.st).toBe('bordo');
    gira(w, 0.5, 1, 0);
    const v1 = w.hero.nave!.v;
    gira(w, 3, 1, 0);
    expect(v1).toBeGreaterThan(0.3);
    expect(v1).toBeLessThan(w.hero.nave!.v);
    expect(w.hero.nave!.vela).toBeGreaterThan(0.5);
    // lasciata andare continua per inerzia, poi si ferma
    const x = w.hero.x;
    gira(w, 1);
    expect(w.hero.x).toBeGreaterThan(x + 1.5);
    gira(w, 12);
    expect(w.hero.nave!.v).toBeLessThan(0.1);
    // al largo non si scende
    w.input.barca = 'scendi';
    gira(w, 1);
    expect(w.hero.nave?.st).toBe('bordo');
    expect(rotta(w, m.molo.bx + 1, m.molo.bz + 0.4, 40, 1.2)).toBe(true);
    w.input.barca = 'scendi';
    gira(w, 1.2);
    expect(w.hero.nave).toBeUndefined();
    expect(tileAt(d, Math.floor(w.hero.x), Math.floor(w.hero.z))).toBe(FLOOR);
    expect(w.ormeggi[0]).toBeTruthy();
  });
  it('a bordo non si combatte e non ci si stanca', () => {
    const w = mondo();
    sali(w);
    w.needs.sta = 40;
    w.input.attack = w.input.attackTap = w.input.dodge = w.input.block = w.input.sprint = true;
    gira(w, 1, 1, 0);
    expect(w.hero.atkAnim).toBeGreaterThan(0.9);
    expect(w.hero.roll ?? null).toBeNull();
    expect(w.needs.sta).toBeGreaterThan(40);
  });
  it('arriva a ogni ormeggio e lì si sbarca; contro la costa non passa mai', () => {
    const vie: Record<string, [number, number][]> = {
      faro: [[438, 262]],
      galeone: [[440, 290], [470, 318]],
      atollo: [[445, 285], [500, 285], [540, 255]],
      senzanome: [[440, 290], [470, 345], [500, 360]],
    };
    for (const i of m.isole) {
      const w = mondo();
      sali(w, 1);
      for (const [x, z] of vie[i.id]) expect(rotta(w, x, z, 60, 4), `${i.id} ${x},${z} fermo a ${w.hero.x.toFixed(0)},${w.hero.z.toFixed(0)}`).toBe(true);
      expect(rotta(w, i.ormeggio.bx, i.ormeggio.bz, 40, 0.8), i.id).toBe(true);
      expect(approdo(w, w.hero.x, w.hero.z), i.id).toBeTruthy();
      w.input.barca = 'scendi';
      gira(w, 1.2);
      expect(w.hero.nave, i.id).toBeUndefined();
      expect(w.walkable(w.hero.x, w.hero.z, 0.3), i.id).toBe(true);
    }
  });
  it('senza il faro la nebbia non lascia passare, e oltre il largo si torna indietro', () => {
    const w = mondo();
    sali(w);
    rotta(w, 470, 345, 60, 4);
    rotta(w, BANCO.x, BANCO.z, 40, 6);
    expect(Math.hypot(w.hero.x - BANCO.x, w.hero.z - BANCO.z)).toBeGreaterThan(BANCO.r - 5);
    gira(w, 40, 0, 1);
    expect(largo(w.hero.x, w.hero.z)).toBeLessThan(1.6);
  });
  it('cambiando eroe o equipaggiamento si resta a bordo; il compagno sta sulla prua', () => {
    const w = mondo();
    sali(w);
    w.swapCd = 0;
    w.input.swap = 1;
    gira(w, 0.2);
    expect(w.active).toBe(1);
    expect(w.hero.nave?.st).toBe('bordo');
    w.refreshTeam(squadra());
    expect(w.hero.nave?.st).toBe('bordo');
    spawnPet(w, w.team, { sp: 'gatto', name: 'Micio', lvl: 3 } as never);
    gira(w, 2, 1, 0);
    const p = w.units.find((u) => u.kind === 'compagno');
    if (p) expect(Math.hypot(p.x - w.hero.x, p.z - w.hero.z)).toBeLessThan(1.8);
  });
  it('comandi strani o fuori posto non fanno niente', () => {
    const w = mondo(m.molo.nerina.x + 0.5, m.molo.nerina.y + 1.5);
    for (const c of ['sali:NaN:1:0:0', 'sali:500:300:0:0', 'sali:415:270:0:1', 'ospite', 'timone', 'scendi', 'boh', '']) {
      w.input.barca = c;
      gira(w, 0.1);
      expect(w.hero.nave, c).toBeUndefined();
    }
  });
});

describe('in due', () => {
  const coppia = () => {
    const w = mondo();
    w.addPlayer2(squadra());
    const g = w.p2!.hero;
    g.x = m.molo.bx + 0.8;
    g.z = m.molo.y1 + 0.4;
    return w;
  };
  const cmd2 = (w: World, c: string) => (w.p2!.input.barca = c);
  it('l’amico sale con te, ti segue e scende con te', () => {
    const w = coppia();
    sali(w);
    cmd2(w, 'ospite');
    gira(w, 1.2);
    expect(w.p2!.hero.nave?.st).toBe('bordo');
    gira(w, 4, 1, 0);
    expect(Math.hypot(w.p2!.hero.x - w.hero.x, w.p2!.hero.z - w.hero.z)).toBeLessThan(0.3);
    expect(rotta(w, m.molo.bx + 1, m.molo.bz + 0.4, 40, 1.2)).toBe(true);
    w.input.barca = 'scendi';
    gira(w, 1.4);
    expect(w.hero.nave).toBeUndefined();
    expect(w.p2!.hero.nave).toBeUndefined();
    expect(w.walkable(w.p2!.hero.x, w.p2!.hero.z, 0.3)).toBe(true);
  });
  it('se chi guida sparisce, l’ospite prende il timone e può tornare a riva', () => {
    const w = coppia();
    sali(w);
    cmd2(w, 'ospite');
    gira(w, 1.2);
    gira(w, 4, 1, 0);
    w.rejoin(0, 211.5, 243.5);
    w.input.mx = 0;
    gira(w, 0.3);
    expect(w.p2!.hero.nave!.cap).toBe(1);
    const x = w.p2!.hero.x;
    for (let i = 0; i < 420; i++) {
      w.p2!.input.mx = -1;
      w.step(1 / 60);
    }
    expect(w.p2!.hero.x).toBeLessThan(x - 3);
  });
  it('se chi guida è fermo, l’ospite può chiedere il timone; se si muove no', () => {
    const w = coppia();
    sali(w);
    cmd2(w, 'ospite');
    gira(w, 1.2);
    gira(w, 1, 1, 0);
    cmd2(w, 'timone');
    gira(w, 0.1, 1, 0);
    expect(w.p2!.hero.nave!.cap).toBe(0);
    gira(w, 8);
    cmd2(w, 'timone');
    gira(w, 0.1);
    expect(w.p2!.hero.nave!.cap).toBe(1);
    expect(w.hero.nave!.cap).toBe(1);
  });
  it('ognuno con la sua barca, ognuno per conto suo', () => {
    const w = coppia();
    sali(w);
    w.p2!.hero.z = m.molo.y0 + 0.4;
    cmd2(w, `sali:${m.molo.bx}:${m.molo.y0 - 1.15}:1.57:0`);
    gira(w, 1);
    expect(w.p2!.hero.nave).toMatchObject({ cap: 1, di: 1, st: 'bordo' });
    for (let i = 0; i < 240; i++) {
      w.input.mx = 1;
      w.p2!.input.mx = 1;
      w.p2!.input.mz = -1;
      w.step(1 / 60);
    }
    expect(Math.hypot(w.p2!.hero.x - w.hero.x, w.p2!.hero.z - w.hero.z)).toBeGreaterThan(5);
  });
  it('chi si unisce o si rialza mentre l’amico è in mare compare a bordo, non in acqua', () => {
    const w = mondo();
    sali(w);
    gira(w, 4, 1, 0);
    w.addPlayer2(squadra());
    expect(w.p2!.hero.nave).toMatchObject({ st: 'bordo', cap: 0 });
    gira(w, 1, 1, 0);
    expect(Math.hypot(w.p2!.hero.x - w.hero.x, w.p2!.hero.z - w.hero.z)).toBeLessThan(0.4);
    w.p2!.hero.dead = true;
    w.p2Respawn = 0.1;
    gira(w, 0.5, 1, 0);
    expect(w.p2!.hero.dead).toBe(false);
    expect(w.p2!.hero.nave?.st).toBe('bordo');
  });
  it('la campana riporta la barca vuota, non quella su cui c’è qualcuno', () => {
    const w = coppia();
    const o = m.isole[0].ormeggio;
    cmd2(w, `ormeggia:${o.bx}:${o.bz}:0`);
    gira(w, 0.1);
    expect(w.ormeggi[1]).toMatchObject({ x: o.bx, z: o.bz });
    expect(w.ormeggi[0]).toBeNull();
    sali(w);
    w.input.barca = `ormeggia:${o.bx}:${o.bz}:0`;
    gira(w, 0.1);
    expect(w.ormeggi[0]).toBeNull();
    cmd2(w, 'ormeggia:463:243:0');
    gira(w, 0.1);
    expect(w.ormeggi[1]).toMatchObject({ x: o.bx });
  });
  it('lo stato di rete porta barca e ormeggi, e toglie la barca quando si sbarca', () => {
    const w = coppia();
    sali(w);
    const P = new SnapPacker();
    const g = new World(d, squadra(), 7);
    applySnap(g, P.pack(w, [], 0, undefined, false, 'o', 1)!);
    const h = () => g.units.find((u) => u.id === w.hero.id)!;
    expect(h().nave?.st).toBe('bordo');
    w.input.barca = 'scendi';
    gira(w, 1.4);
    applySnap(g, P.pack(w, [], 0, undefined, false, 'o', 2)!);
    expect(h().nave).toBeUndefined();
    expect(g.ormeggi[0]).toBeTruthy();
  });
});
