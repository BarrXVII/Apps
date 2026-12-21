import { describe, expect, it } from 'vitest';
import { BARRU } from '../src/game/barru';
import { walkable } from '../src/game/dungeon';
import { FURNITURE, SPOTS, furnishedHouse } from '../src/game/furniture';
import { generateHouse } from '../src/game/house';
import { CHIAVE_SALA, POSTI_SALA, SALA_X, bossDellaSala, contaCimeli, leggiSala, salaDi, salaInPosti, targa, targhe, totaleCimeli } from '../src/game/sala';
import { World, makeSlot, newRunState } from '../src/game/combat';
import { loadProfile, newProfile, type Profile } from '../src/game/save';

const disk = (p: unknown) => ({ getItem: () => JSON.stringify(p) });
const team = () => ['bruno', 'lia', 'nina'].map((id) => makeSlot(id, 3, 'base'));

describe('sala dei trofei', () => {
  it('si raggiunge dalla porta di casa, con tutti i mobili sistemati, e ogni targa si legge', () => {
    const d = furnishedHouse(Object.fromEntries(SPOTS.map((s, i) => [s.id, FURNITURE[i % FURNITURE.length].id])));
    const seen = new Set<number>();
    const q = [[d.start.x, d.start.y]];
    while (q.length) {
      const [x, y] = q.pop()!;
      const k = y * d.w + x;
      if (seen.has(k) || !walkable(d, x, y)) continue;
      seen.add(k);
      q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    const t = d.props.filter((p) => p.kind === 'targa');
    expect(t).toHaveLength(POSTI_SALA.length);
    for (const p of t) expect(seen.has(p.y * d.w + p.x), p.key).toBe(true);
    // i posti dei mobili sono rimasti nella casa, e nessuno si sovrappone
    for (const s of SPOTS) expect(s.x + s.w).toBeLessThan(SALA_X);
    const occ = new Set<string>();
    for (const f of [...generateHouse().furniture, ...SPOTS, ...POSTI_SALA])
      for (let y = f.y; y < f.y + f.h; y++)
        for (let x = f.x; x < f.x + f.w; x++) {
          expect(occ.has(`${x},${y}`), `${x},${y}`).toBe(false);
          occ.add(`${x},${y}`);
        }
  });

  it('un posto per ogni boss che esiste', () => {
    const posti = POSTI_SALA.filter((p) => p.key.startsWith('boss:')).map((p) => p.key.slice(5)).sort();
    expect(posti).toEqual(bossDellaSala().sort());
    expect(posti).toContain(BARRU);
  });

  it('un salvataggio vecchio, senza gradi né pesi, trova i suoi cimeli', () => {
    const old = newProfile() as Partial<Profile>;
    old.bosses = ['boss-ratto', 'boss-ares'];
    old.bestiario = { 'boss-golem': 1, topo: 40 };
    old.pesca = { 'carpa-dorata': 1, carpa: 9 };
    old.armi = ['arco-seta'];
    old.trofei = ['kill-50', 'impresa-tolta'];
    old.stat = { elite: 11 };
    delete old.recordPesci;
    delete old.bossRanks;
    const s = salaDi(loadProfile(disk(old)));
    expect(Object.keys(s.boss).sort()).toEqual(['boss-ares', 'boss-golem', 'boss-ratto']);
    expect(s.pesci).toEqual({ 'carpa-dorata': 0 });
    expect([s.armi, s.campioni, s.imprese]).toEqual([['arco-seta'], 11, 1]);
    expect(contaCimeli(s)).toBe(7);
    expect(contaCimeli(salaDi(newProfile()))).toBe(0);
    for (const t of targhe(s)) expect(`${t.titolo} ${t.righe.join()} ${t.testo}`, t.key).not.toMatch(/undefined|NaN|null/);
    for (const t of targhe(undefined)) expect(t.c, t.key).toBe(false);
  });

  it('gradi, tempo e peso finiscono sulla targa', () => {
    const p = newProfile();
    p.bosses = ['boss-ratto'];
    p.bossRanks = { 'boss-ratto': { v: 3, best: 75 } };
    p.recordPesci = { 'pesce-drago': 101.5, storione: 60 };
    p.pesca = { 'pesce-drago': 1, storione: 2 };
    const s = salaDi(p);
    expect(targa('boss:boss-ratto', s).righe.join(' ')).toMatch(/3 volte.*Grado II.*1:15/);
    expect(targa('pesci:pesce-drago', s).righe[0]).toContain('101,5 kg');
    expect(s.grosso).toEqual({ id: 'storione', kg: 60 });
    expect(contaCimeli(s)).toBeLessThanOrEqual(totaleCimeli());
  });

  it('in due i cimeli viaggiano coi mobili, senza finire nel salvataggio; roba storta si scarta', () => {
    const p = newProfile();
    p.bosses = [BARRU];
    p.casa = { visite: 1, mobili: ['pianta'], posti: { centro: 'pianta' } };
    const posti = salaInPosti(p);
    expect(p.casa.posti).toEqual({ centro: 'pianta' });
    const d = furnishedHouse(JSON.parse(JSON.stringify(posti)));
    expect(d.sala?.boss[BARRU]).toBeTruthy();
    expect(d.props.find((x) => x.key === `boss:${BARRU}`)?.name).toMatch(/Barrù/);
    expect(d.furniture.length).toBe(generateHouse().furniture.length + 1);
    expect(leggiSala({ [CHIAVE_SALA]: '{rotto' })).toBeUndefined();
    expect(leggiSala({ [CHIAVE_SALA]: JSON.stringify({ boss: { topo: { v: 3 }, 'boss-ratto': { v: -1 } }, armi: ['x'], campioni: 'tanti' }) })).toEqual({ boss: {}, pesci: {}, armi: [], campioni: 0, imprese: 0 });
    // la casa di base resta senza cimeli
    expect(generateHouse().sala).toBeUndefined();
  });

  it('leggere la targa apre la finestra giusta', () => {
    const w = new World(furnishedHouse(salaInPosti(newProfile())), team(), 1, newRunState(), { safe: true });
    const t = w.props.find((p) => p.key === 'imprese')!;
    w.useProp(t);
    expect(w.events.find((e) => e.k === 'mobile')).toMatchObject({ what: 'targa', name: 'imprese' });
    expect(t.used).toBe(false);
  });
});
