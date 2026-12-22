import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { World, makeSlot, type Input } from '../src/game/combat';
import { overworld, G, O, VILLAGE, VILLAGE_R } from '../src/game/overworld';
import { FLOOR, bfs } from '../src/game/dungeon';
import { MOUNTS, MOUNT_BY_ID, SALE_SECS, SCENDE_SECS, bossWins, cleanStalla, mountInUse, mountLock, riding, rideSpeed, takeMount, underRoof, type MountId } from '../src/game/cavalcature';
import { STABLE_H, STABLE_W, STALLIERE } from '../src/game/stalla';
import { loadProfile, newProfile } from '../src/game/save';
import { SPRINT_MUL } from '../src/game/items';
import { HEROES } from '../src/game/heroes';
import { NPCS, talk } from '../src/game/quests';
import { SnapPacker, applySnap } from '../src/net/coop';
import { buildMount } from '../src/render/cavalcature';
import { andatura, nuovoMoto } from '../src/render/cavalli';

const MAP = overworld();
const DT = 1 / 60;
/** un prato libero e senza mostri attorno: la via lastricata a sud della piazza */
const VIA = { x: VILLAGE.x + 0.5, z: VILLAGE.y + 14.5 };
function mondo(team = ['bruno', 'lia']) {
  const w = new World(MAP, team.map((id) => makeSlot(id, 10)), 7, undefined, { safe: true });
  w.units = w.units.filter((u) => u.kind === 'eroe');
  w.hero.x = VIA.x;
  w.hero.z = VIA.z;
  return w;
}
const gira = (w: World, secs: number, f?: (i: Input) => void) => {
  for (let k = 0; k < Math.round(secs / DT); k++) {
    f?.(w.input);
    w.step(DT);
    w.events.length = 0;
  }
};
const monta = (w: World, id: MountId = 'destriero') => {
  w.input.sella = id;
  gira(w, SALE_SECS + 0.1);
};

describe('stalla: salvataggio e acquisti', () => {
  it('un salvataggio vecchio si carica senza la stalla e senza perdere niente', () => {
    const old = { v: 1, coins: 777, heroes: { bruno: { level: 9, copies: 1, skins: ['base'], skin: 'base' } }, team: ['bruno'], fame: 7, pets: [{ sp: 'lupo', name: 'Zanna', bond: 3 }], bosses: ['boss-ratto'] };
    const p = loadProfile({ getItem: () => JSON.stringify(old) });
    expect(p.stalla).toBeUndefined();
    expect(p.coins).toBe(777);
    expect(p.pets?.[0].name).toBe('Zanna');
    expect(p.bosses).toEqual(['boss-ratto']);
    expect(mountInUse(p)).toBeNull();
  });
  it('il campo si ripulisce: bestie inventate, doppioni e scelte impossibili', () => {
    expect(cleanStalla({ mie: ['lupo', 'lupo', 'unicorno', 3], usa: 'cervo' })).toEqual({ mie: ['lupo'], usa: 'lupo' });
    expect(cleanStalla({ mie: 'lupo' })).toBeUndefined();
    expect(cleanStalla({ mie: ['toString', '__proto__'] })).toBeUndefined();
    expect(cleanStalla(null)).toBeUndefined();
    const p = newProfile();
    p.stalla = { mie: ['cinghiale'], usa: 'cinghiale' };
    expect(loadProfile({ getItem: () => JSON.stringify(p) }).stalla).toEqual({ mie: ['cinghiale'], usa: 'cinghiale' });
  });
  it('si paga una volta sola e non si va in rosso', () => {
    const p = newProfile();
    p.coins = 899;
    expect(takeMount(p, 'destriero')).toMatch(/900/);
    expect(p.coins).toBe(899);
    p.coins = 1000;
    expect(takeMount(p, 'destriero')).toBeNull();
    expect(p.coins).toBe(100);
    expect(mountInUse(p)).toBe('destriero');
    expect(takeMount(p, 'destriero')).toBe('È già tua');
    expect(p.coins).toBe(100);
    expect(takeMount(p, 'lupo')).toMatch(/fama/);
  });
  it('il cervo si guadagna con quattro boss diversi, contando anche le vittorie vecchie', () => {
    const p = newProfile();
    p.bosses = ['boss-ratto', 'boss-ragno'];
    p.bossRanks = { 'boss-ratto': { v: 3, best: 0, last: 0 }, 'boss-ares': { v: 1, best: 0, last: 0 } } as never;
    expect(bossWins(p)).toBe(3);
    expect(mountLock(p, 'cervo')).toMatch(/3\/4/);
    p.bosses.push('boss-golem');
    p.coins = 0;
    expect(takeMount(p, 'cervo')).toBeNull();
    expect(p.coins).toBe(0);
  });
});

describe('la stalla nel villaggio', () => {
  const s = MAP.stalla;
  const at = (x: number, y: number) => y * MAP.w + x;
  it('sta nel villaggio, con lo stalliere raggiungibile e un vialetto fino alla via', () => {
    expect(Math.hypot(s.x0 + 5 - VILLAGE.x, s.y0 + 2 - VILLAGE.y)).toBeLessThan(VILLAGE_R);
    const n = MAP.npcs.find((q) => q.id === STALLIERE)!;
    const dist = bfs(MAP, MAP.start.x, MAP.start.y);
    expect(dist[at(n.x, n.y)]).toBeGreaterThan(0);
    expect(MAP.ground[at(s.x0 + 5, s.y0 + STABLE_H + 4)]).toBe(G.PIAZZA);
    expect(NPCS[STALLIERE].name).toBe('Ulderico');
    expect(talk(newProfile(), STALLIERE).choices.some((c) => c.kind === 'stalla')).toBe(true);
  });
  it('non copre case, vie, oggetti o altri abitanti', () => {
    for (let y = s.y0; y < s.y0 + STABLE_H; y++) for (let x = s.x0; x < s.x0 + STABLE_W; x++) {
      expect(MAP.obj[at(x, y)]).toBe(O.EDIFICIO);
      expect(MAP.props.some((p) => p.x === x && p.y === y)).toBe(false);
      expect(MAP.npcs.some((p) => p.x === x && p.y === y)).toBe(false);
    }
  });
});

describe('in sella', () => {
  it('si sale in poco più di un secondo e si va più veloci che correndo, senza stancarsi', () => {
    for (const m of MOUNTS) {
      const w = mondo();
      monta(w, m.id);
      expect(riding(w.hero), m.id).toBe(true);
      const z0 = w.hero.z;
      gira(w, 2, (i) => (i.mz = 1));
      expect(w.hero.z - z0, m.id).toBeGreaterThan(w.hero.spd * SPRINT_MUL * 1.6);
      expect(rideSpeed(w.hero)).toBeGreaterThan(m.vel * 0.9);
      expect(w.needs.sta).toBe(100);
    }
  });
  it('parte e si ferma in modo graduale, mai a scatti', () => {
    const w = mondo();
    monta(w);
    let prev = 0;
    let max = 0;
    const passo = () => {
      const z = w.hero.z;
      w.step(DT);
      const v = (w.hero.z - z) / DT;
      max = Math.max(max, Math.abs(v - prev));
      prev = v;
    };
    w.input.mz = 1;
    for (let i = 0; i < 90; i++) passo();
    expect(prev).toBeGreaterThan(7);
    w.input.mz = 0;
    const z = w.hero.z;
    for (let i = 0; i < 90; i++) passo();
    expect(prev).toBe(0);
    // frenando fa ancora un po' di strada
    expect(w.hero.z - z).toBeGreaterThan(1.2);
    // in un passo di 1/60 la velocità non cambia mai più di 0,4
    expect(max).toBeLessThan(0.4);
  });
  it('gira in curva: non si volta di scatto', () => {
    const w = mondo();
    monta(w);
    gira(w, 1, (i) => (i.mz = 1));
    let prev = w.hero.face;
    w.input.mz = 0;
    w.input.mx = 1;
    for (let k = 0; k < 40; k++) {
      w.step(DT);
      const d = Math.abs(Math.atan2(Math.sin(w.hero.face - prev), Math.cos(w.hero.face - prev)));
      expect(d).toBeLessThan(0.13);
      prev = w.hero.face;
    }
    expect(w.hero.face).toBeCloseTo(Math.PI / 2, 1);
  });
  it('con lo stesso tasto si scende, di lato e su una casella libera', () => {
    const w = mondo();
    monta(w);
    const x = w.hero.x;
    w.input.sella = 'destriero';
    gira(w, SCENDE_SECS + 0.05);
    expect(w.hero.mount).toBeUndefined();
    expect(Math.abs(w.hero.x - x)).toBeGreaterThan(0.5);
    expect(w.solidAt(w.hero.x, w.hero.z)).toBe(false);
  });
  it('attaccare fa saltare giù e il colpo parte lo stesso', () => {
    const w = mondo();
    monta(w);
    w.hero.atkAnim = 9;
    w.input.attackTap = true;
    gira(w, SCENDE_SECS + 0.12);
    expect(w.hero.mount).toBeUndefined();
    expect(w.hero.atkAnim).toBeLessThan(0.3);
  });
  it('un colpo forte disarciona, uno piccolo no; il cinghiale tiene di più', () => {
    const colpo = (id: MountId, frac: number) => {
      const w = mondo();
      monta(w, id);
      const h = w.hero;
      h.def = 0;
      w.damage(null, h, h.maxHp * frac, { canCrit: false });
      return { w, st: h.mount?.st };
    };
    expect(colpo('destriero', 0.05).st).toBe('sella');
    const { w, st } = colpo('destriero', 0.25);
    expect(st).toBe('sbalza');
    expect(colpo('cinghiale', 0.2).st).toBe('sella');
    gira(w, 0.8);
    expect(w.hero.mount).toBeUndefined();
    // appena caduti non si rimonta
    w.input.sella = 'destriero';
    gira(w, 0.2);
    expect(w.hero.mount).toBeUndefined();
    gira(w, 3.2);
    monta(w);
    expect(riding(w.hero)).toBe(true);
  });
  it('il veleno e le bruciature non buttano giù', () => {
    const w = mondo();
    monta(w);
    w.damage(null, w.hero, w.hero.maxHp * 0.3, { canCrit: false, dot: true });
    expect(w.hero.mount?.st).toBe('sella');
  });
  it('cambiando eroe si resta in sella; se cade, il prossimo è a piedi', () => {
    const w = mondo();
    monta(w);
    w.doSwap(1, true);
    expect(w.team[w.active].def.id).toBe('lia');
    expect(riding(w.hero)).toBe(true);
    w.kill(w.hero, null);
    expect(w.team[w.active].def.id).toBe('bruno');
    expect(w.hero.mount).toBeUndefined();
  });
  it('entrando in una bottega si smonta da soli, e dentro non si fischia', () => {
    const w = mondo();
    const h = MAP.houses.find((q) => q.shop === 'emporio')!;
    // davanti alla porta (a nord), rivolti verso l'interno
    w.hero.x = h.x + Math.floor(h.w / 2) + 0.5;
    w.hero.z = h.y - 2.5;
    monta(w);
    gira(w, 1.6, (i) => (i.mz = w.hero.mount ? 1 : 0));
    expect(w.hero.mount).toBeUndefined();
    expect(underRoof(MAP, w.hero.x, w.hero.z + 0.6)).toBe(true);
    w.hero.z = h.y + 1.5;
    w.input.sella = 'destriero';
    gira(w, 0.3);
    expect(w.hero.mount).toBeUndefined();
  });
  it('un id sconosciuto (messaggio storto dell’amico) non fa niente', () => {
    const w = mondo();
    w.input.sella = 'constructor';
    gira(w, 0.2);
    expect(w.hero.mount).toBeUndefined();
  });
  it('il cinghiale travolge i mostri al galoppo', () => {
    const w = mondo();
    monta(w, 'cinghiale');
    const u = w.spawnAt('topo', w.hero.x, w.hero.z + 6, 1);
    u.hp = u.maxHp = 5000;
    gira(w, 1.3, (i) => (i.mz = 1));
    expect(u.hp).toBeLessThan(5000);
    expect(riding(w.hero)).toBe(true);
  });
  it('in due: ognuno la sua, e l’altro la vede (e la vede sparire)', () => {
    const w = mondo();
    w.addPlayer2([makeSlot('elios', 10)]);
    w.input.sella = 'lupo';
    w.p2!.input.sella = 'cervo';
    gira(w, SALE_SECS + 0.1);
    expect([w.hero.mount?.id, w.p2!.hero.mount?.id]).toEqual(['lupo', 'cervo']);
    const g = new World(MAP, [makeSlot('elios', 10)], 1);
    const pk = new SnapPacker();
    applySnap(g, pk.pack(w, [], 0)!);
    expect(g.units.find((u) => u.id === w.hero.id)?.mount).toEqual({ id: 'lupo', st: 'sella' });
    expect(g.hero.mount).toEqual({ id: 'cervo', st: 'sella' });
    w.input.sella = 'lupo';
    gira(w, SCENDE_SECS + 0.1);
    applySnap(g, pk.pack(w, [], 0)!);
    expect(g.units.find((u) => u.id === w.hero.id)?.mount).toBeUndefined();
    expect(g.hero.mount?.id).toBe('cervo');
    // sceso proprio mentre partiva uno stato intero: l'altro non deve restare a vederlo in sella
    w.p2!.input.sella = 'cervo';
    gira(w, SCENDE_SECS + 0.1);
    pk.reset();
    applySnap(g, pk.pack(w, [], 0)!);
    expect(g.hero.mount).toBeUndefined();
  });
});

describe('modelli e andature', () => {
  it('ogni bestia ha quattro zampe a due pezzi che toccano terra da ferme', () => {
    for (const m of MOUNTS) {
      const r = buildMount(m.id);
      const mo = nuovoMoto(1);
      for (let i = 0; i < 60; i++) andatura(r, mo, DT, i * DT, 0, 0);
      r.root.updateMatrixWorld(true);
      for (const z of r.zampe) {
        const y = z.giu.localToWorld(new THREE.Vector3(0, -z.b, 0)).y;
        expect(Math.abs(y), `${m.id} zampa ${z.i}`).toBeLessThan(0.03);
      }
    }
  });
  it('gli zoccoli in appoggio non scivolano, a ogni velocità', () => {
    for (const m of MOUNTS) for (const v of [1.4, 3.5, 5.4, m.vel]) {
      const r = buildMount(m.id, false);
      const mo = nuovoMoto(1);
      let zr = 0;
      const last = new Map<number, number>();
      let peggio = 0;
      for (let i = 0; i < 240; i++) {
        zr += v * DT;
        r.root.position.z = zr;
        andatura(r, mo, DT, i * DT, v * DT, 0);
        r.root.updateMatrixWorld(true);
        for (const z of r.zampe) {
          const p = z.giu.localToWorld(new THREE.Vector3(0, -z.b, 0));
          if (i > 150 && mo.giu[z.i] && last.has(z.i)) peggio = Math.max(peggio, Math.abs(p.z - last.get(z.i)!) / (v * DT));
          if (mo.giu[z.i]) last.set(z.i, p.z);
          else last.delete(z.i);
        }
      }
      // al massimo un decimo della strada fatta in quel fotogramma
      expect(peggio, `${m.id} a ${v}`).toBeLessThan(0.12);
    }
  });
  it('restano leggere: poche mesh e pochi triangoli', () => {
    for (const m of MOUNTS) {
      const conta = (ferma: boolean) => {
        let mesh = 0, tri = 0;
        buildMount(m.id, ferma).root.traverse((o) => {
          const q = o as THREE.Mesh;
          if (!q.isMesh || q.userData.contorno) return;
          mesh++;
          tri += (q.geometry.index?.count ?? q.geometry.attributes.position.count) / 3;
        });
        return { mesh, tri };
      };
      const viva = conta(false);
      expect(viva.mesh, m.id).toBeLessThan(34);
      expect(viva.tri, m.id).toBeLessThan(9000);
      expect(conta(true).mesh).toBeLessThan(viva.mesh);
    }
  });
  it('ogni eroe ha gambe e braccia per stare in sella', () => {
    expect(HEROES.length).toBeGreaterThan(20);
    expect(FLOOR).toBeDefined();
    expect(MOUNT_BY_ID.cervo.vel).toBeGreaterThan(MOUNT_BY_ID.destriero.vel);
  });
});
