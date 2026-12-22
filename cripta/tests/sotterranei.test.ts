// I sotterranei: ogni pianta si può percorrere tutta e si può sempre uscire; i piani si aprono con la
// storia e coi sigilli; i salvataggi vecchi e quelli guasti si caricano; Ottone gioca pulito.
import { describe, expect, it } from 'vitest';
import { FLOOR } from '../src/game/dungeon';
import { ENEMY_BY_ID } from '../src/game/enemies';
import { generateInterior } from '../src/game/interiors';
import { overworld, G, VILLAGE } from '../src/game/overworld';
import { loadProfile, newProfile } from '../src/game/save';
import { storyBuilding } from '../src/game/storymap';
import { CUSTODE, GIRI, GIORNI_GIRO, SALA_SIGILLO, SOTTO, SOTTO_ID, chiuso, cleanSotto, difetti, giroDi, pianoDi, prendiSigillo, raggiungibili, scordaGiri, segnaFondo, sottoId } from '../src/game/sotterranei';
import { CHAINS } from '../src/game/story';
import { DAY_SECS } from '../src/game/calendar';
import { custodeFase, custodeSpecial } from '../src/game/custode';
import { Rng } from '../src/game/rng';
import type { Unit, Zone } from '../src/game/combat';

const MAP = overworld();
const pianta = (giro: number, n: number, mostri = true, giu = false) => generateInterior(storyBuilding(MAP, sottoId(giro, n))!, mostri, giu);
const disk = (raw: unknown) => ({ getItem: () => JSON.stringify(raw), setItem: () => {} });

describe('le piante', () => {
  it('tutti i 500 giri di ogni piano: niente di irraggiungibile, porta, scala e bauli compresi', () => {
    const diverse = new Set<string>();
    for (const s of SOTTO)
      for (let g = 0; g < (s.n === 4 ? 2 : GIRI); g++) {
        const d = pianta(g, s.n);
        expect(difetti(d), `piano ${s.n}, giro ${g}`).toEqual([]);
        const seen = raggiungibili(d);
        for (let i = 0; i < d.tiles.length; i++) if (d.tiles[i] === FLOOR) expect(seen[i]).toBe(1);
        const c = d.props.filter((p) => p.kind === 'scrigno');
        expect(c.length).toBe(s.n === 4 ? 1 : 3);
        expect(d.props.filter((p) => p.kind === 'discesa').length).toBe(s.n === 4 ? 0 : 1);
        expect(new Set(d.props.map((p) => `${p.x},${p.y}`)).size).toBe(d.props.length);
        for (const q of d.spawns) expect(ENEMY_BY_ID[q.enemyId], q.enemyId).toBeTruthy();
        expect(d.spawns.filter((q) => q.room === SALA_SIGILLO).length).toBe(s.n === 4 ? 0 : 1);
        if (s.n < 4) {
          expect(d.spawns.length).toBeGreaterThanOrEqual(7);
          expect(d.spawns.length).toBeLessThanOrEqual(20);
          diverse.add(`${s.n}${d.tiles.join('')}`);
        }
      }
    expect(diverse.size).toBeGreaterThan(GIRI * 3 * 0.99);
  });

  it('stesso numero, stessa pianta; senza mostri le stanze restano uguali', () => {
    for (const n of [1, 2, 3]) {
      const a = pianta(17, n), b = pianta(17, n), c = pianta(17, n, false);
      expect(b).toEqual(a);
      expect([...c.tiles]).toEqual([...a.tiles]);
      expect(c.props).toEqual(a.props);
      expect(c.spawns).toEqual([]);
    }
  });

  it('la scala, il tesoro ricco e il campione stanno insieme, lontani dalla porta', () => {
    for (let g = 0; g < 60; g++) {
      const d = pianta(g, 1 + (g % 3));
      const giu = d.props.find((p) => p.kind === 'discesa')!, re = d.spawns.find((q) => q.room === SALA_SIGILLO)!;
      const st = d.sotto!.stanze.find((r) => r.ruolo === 'sigillo')!;
      for (const q of [giu, re]) expect(q.x >= st.x && q.x < st.x + st.w && q.y >= st.y && q.y < st.y + st.h).toBe(true);
      expect(Math.hypot(giu.x - d.start.x, giu.y - d.start.y)).toBeGreaterThan(9);
    }
  });

  it('il quarto piano: prima la quiete, poi il Custode; battuto da poco non c’è', () => {
    const d = pianta(3, 4), v = pianta(3, 4, true, true);
    expect(d.spawns.map((s) => s.enemyId)).toEqual([CUSTODE]);
    expect(d.boss).toBe(true);
    expect(v.spawns).toEqual([]);
    expect(v.boss).toBe(false);
    expect(d.props.some((p) => p.kind === 'fonte')).toBe(true);
  });
});

describe('il pozzo nel villaggio', () => {
  it('sta su un prato, mai su una via, con la scala raggiungibile a piedi', () => {
    const w = MAP.pozzo!;
    expect(w).toBeTruthy();
    expect(Math.hypot(w.x - VILLAGE.x, w.y - VILLAGE.y)).toBeLessThan(40);
    for (let y = w.y - 2; y <= w.y + 3; y++)
      for (let x = w.x - 2; x <= w.x + 2; x++) {
        const g = MAP.ground[y * MAP.w + x];
        expect([G.PIAZZA, G.SENTIERO, G.PONTE, G.ACQUA, G.PIETRA].includes(g as never), `${x},${y}`).toBe(false);
      }
    const seen = raggiungibili(MAP);
    expect(seen[(w.y + 2) * MAP.w + w.x]).toBe(1);
    const p = MAP.props.find((q) => q.kind === 'fondatori')!;
    expect(p.y).toBe(w.y + 2);
    // si esce davanti al pozzo, su una casella libera
    const b = storyBuilding(MAP, sottoId(0, 1))!;
    expect(MAP.tiles[Math.floor(b.door.y + 1.4) * MAP.w + b.door.x]).toBe(FLOOR);
  });
});

describe('la storia apre i piani', () => {
  it('Ombre e sigilli, uno dopo l’altro', () => {
    const p = newProfile();
    expect(chiuso(p, 1)).toMatch(/prima Ombra/);
    p.bosses = CHAINS.slice(0, 1);
    expect(chiuso(p, 1)).toBeNull();
    expect(chiuso(p, 2)).toMatch(/Madre Pallida/);
    expect(prendiSigillo(p, 1)).toBe(true);
    expect(prendiSigillo(p, 1)).toBe(false);
    expect(chiuso(p, 2)).toMatch(/3 Ombre \(1 su 3\)/);
    p.bosses = CHAINS.slice(0, 3);
    expect(chiuso(p, 2)).toBeNull();
    prendiSigillo(p, 2);
    prendiSigillo(p, 3);
    expect(chiuso(p, 4)).toMatch(/7 Ombre/);
    p.bosses = [...CHAINS];
    for (const n of [1, 2, 3, 4]) expect(chiuso(p, n)).toBeNull();
    expect(chiuso(p, 5)).toBeTruthy();
    expect(prendiSigillo(p, 4)).toBe(false);
    segnaFondo(p, 4);
    segnaFondo(p, 2);
    expect(p.sotto).toEqual({ sigilli: [1, 2, 3], fondo: 4 });
  });

  it('salvataggi vecchi e guasti', () => {
    const v = newProfile() as unknown as Record<string, unknown>;
    expect(loadProfile(disk(v)).sotto).toBeUndefined();
    expect(loadProfile(disk({ ...v, sotto: { sigilli: [2, 2, 9, 'x', 1], fondo: 77 } })).sotto).toEqual({ sigilli: [1, 2], fondo: 4 });
    for (const s of [null, 4, 'x', [], { sigilli: 3 }, { fondo: NaN }]) expect(cleanSotto(s)).toBeUndefined();
  });

  it('i numeri dei piani vanno e tornano; i giri passati si dimenticano, il resto no', () => {
    for (const g of [0, 1, 499]) for (const n of [1, 2, 3, 4]) expect(pianoDi(sottoId(g, n))).toMatchObject({ giro: g, p: { n } });
    for (const x of [undefined, null, 0, 12, 9000, SOTTO_ID, SOTTO_ID + 5, SOTTO_ID + GIRI * 10 + 1, 9101.5]) expect(pianoDi(x)).toBeNull();
    expect(giroDi(0)).toBe(0);
    expect(giroDi(DAY_SECS * GIORNI_GIRO)).toBe(1);
    const a = sottoId(4, 1), b = sottoId(5, 2);
    const p = { bauli: { [`b${a}-0`]: 1, [`b${b}-1`]: 2, 'b12-0': 3, w1: 4 }, edifici: { [a]: 1, [b]: 2, 9000: 3, 12: 4 } };
    scordaGiri(p, 5);
    expect(p).toEqual({ bauli: { [`b${b}-1`]: 2, 'b12-0': 3, w1: 4 }, edifici: { [b]: 2, 9000: 3, 12: 4 } });
  });
});

describe('Ottone, il Guardiano senza Chiave', () => {
  const mosse = (hpK: number, move: number, seed: number, u = { x: 15, z: 12, hp: 1000 * hpK, maxHp: 1000, dirX: 0, dirZ: 1, state: 'idle', stateT: 0 } as unknown as Unit) => {
    const z: (Partial<Zone> & Pick<Zone, 'x' | 'z' | 'r'>)[] = [];
    let chiamati = 0;
    const c = { atk: 100, u, t: { x: 15, z: 18 }, move, enraged: false, rng: new Rng(seed), aiutanti: 0, zone: (q: never) => void z.push(q), minion: (_: string, n: number) => void (chiamati += n), aimAt: (x: number, y: number) => { const l = Math.hypot(x - u.x, y - u.z); u.dirX = (x - u.x) / l; u.dirZ = (y - u.z) / l; }, text: () => {}, shake: () => {} };
    custodeSpecial(c);
    z.length = 0;
    const primi = chiamati;
    custodeSpecial(c);
    return { z, primi, u };
  };
  it('tre fasi, nell’ordine', () => {
    expect([1, 0.63, 0.62, 0.31, 0.3, 0.01].map((k) => custodeFase(k * 100, 100))).toEqual([1, 1, 2, 2, 3, 3]);
  });
  it('ogni colpo è avvisato e lascia sempre un posto sicuro vicino all’eroe', () => {
    for (const k of [1, 0.5, 0.2])
      for (const m of [0, 1])
        for (let s = 1; s < 25; s++) {
          const { z } = mosse(k, m, s);
          const danno = z.filter((q) => (q.dmg ?? 0) > 0);
          for (const q of danno) expect(q.delay ?? 0).toBeGreaterThanOrEqual(0.8);
          // in 0,8 secondi l'eroe fa almeno 3 caselle: lì attorno ce n'è una senza colpi
          let salvo = false;
          for (let a = 0; a < 32 && !salvo; a++)
            for (const q of [0, 1.2, 2, 2.8]) if (!danno.some((d) => Math.hypot(d.x - 15 - Math.cos(a / 5.09) * q, d.z - 18 - Math.sin(a / 5.09) * q) < d.r + 0.38)) salvo = true;
          expect(salvo, `vita ${k}, mossa ${m}, seme ${s}`).toBe(true);
        }
  });
  it('chiama pochi automi, e solo cambiando fase', () => {
    expect(mosse(1, 0, 3).primi).toBe(0);
    expect(mosse(0.5, 0, 3).primi).toBe(1);
    expect(mosse(0.2, 0, 3).primi).toBe(2);
  });
});
