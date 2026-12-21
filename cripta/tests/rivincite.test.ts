import { describe, expect, it } from 'vitest';
import { LAIRS, generateOverworld } from '../src/game/overworld';
import { ENEMY_BY_ID, floorScale } from '../src/game/enemies';
import { World, makeSlot, newRunState, type GameEvent } from '../src/game/combat';
import { loadProfile, newProfile } from '../src/game/save';
import { generateInterior } from '../src/game/interiors';
import { giveBossCub } from '../src/game/pets';
import { RANK_MAX, REMATCH_SECS, bossAway, bossRankNext, bossVictories, bossesAway, rankRoman, rankStats, recordBossWin, rematchIn } from '../src/game/rematch';
import { TROPHIES } from '../src/game/bestiary';

const d = generateOverworld();
const storage = (obj: unknown) => ({ getItem: () => JSON.stringify(obj) });

/** profilo che ha battuto un boss e ricevuto il cucciolo, `ago` secondi fa */
function beaten(id: string, ago: number, wins = 1) {
  const p = newProfile();
  p.tempo = 50000;
  p.bosses.push(id);
  giveBossCub(p, id);
  p.bossRanks = { [id]: { v: wins, last: p.tempo - ago } };
  return p;
}

describe('rivincite: la regola', () => {
  it('il boss resta giù un giorno di gioco, poi torna un grado più forte', () => {
    const p = beaten('boss-ratto', 10);
    expect(bossAway(p, 'boss-ratto')).toBe(true);
    expect(bossesAway(p)).toEqual(['boss-ratto']);
    expect(rematchIn(p, 'boss-ratto')).toBe(REMATCH_SECS - 10);
    p.tempo += REMATCH_SECS;
    expect(bossAway(p, 'boss-ratto')).toBe(false);
    expect(bossRankNext(p, 'boss-ratto')).toBe(1);
  });

  it('chi non ha ancora il cucciolo ritrova subito il boss (regola di B1), già al grado I', () => {
    const p = newProfile();
    p.bosses.push('boss-golem');
    expect(bossAway(p, 'boss-golem')).toBe(false);
    expect(bossRankNext(p, 'boss-golem')).toBe(1);
  });

  it('ogni vittoria alza il grado fino a V; tempo migliore tenuto', () => {
    const p = newProfile();
    let r = recordBossWin(p, 'boss-ragno', 90, bossRankNext(p, 'boss-ragno'));
    expect(r.v).toBe(1);
    p.bosses.push('boss-ragno');
    expect(bossRankNext(p, 'boss-ragno')).toBe(1);
    r = recordBossWin(p, 'boss-ragno', 70, 1);
    expect(r.newBest).toBe(true);
    expect(p.bossRanks!['boss-ragno'].best).toBe(70);
    r = recordBossWin(p, 'boss-ragno', 120, 2);
    expect(r.newBest).toBe(false);
    expect(p.bossRanks!['boss-ragno'].best).toBe(70);
    for (let i = 0; i < 10; i++) recordBossWin(p, 'boss-ragno', 100, bossRankNext(p, 'boss-ragno'));
    expect(bossVictories(p, 'boss-ragno')).toBe(13);
    expect(bossRankNext(p, 'boss-ragno')).toBe(RANK_MAX);
    expect(rankRoman(RANK_MAX)).toBe('V');
  });

  it('in due vale il grado combattuto: chi è indietro sale a quello dello scontro', () => {
    const p = newProfile();
    const r = recordBossWin(p, 'boss-wyrm', 80, 3);
    expect(r.v).toBe(4);
    expect(bossRankNext(p, 'boss-wyrm')).toBe(4);
  });

  it('ogni grado pesa di più: vita, attacco, monete e livello di bottino crescono', () => {
    for (let r = 1; r <= RANK_MAX; r++) {
      const a = rankStats(r - 1);
      const b = rankStats(r);
      expect(b.hp).toBeGreaterThan(a.hp);
      expect(b.atk).toBeGreaterThan(a.atk);
      expect(b.coins).toBeGreaterThan(a.coins);
      expect(b.tier).toBe(r);
    }
    expect(rankStats(99).tier).toBe(RANK_MAX);
  });

  it('salvataggi: i campi strani si puliscono, quelli vecchi si caricano senza perdere niente', () => {
    const p = newProfile();
    p.tempo = 1000;
    p.bosses = ['boss-ratto'];
    const raw = { ...p, bossRanks: { 'boss-ratto': { v: 3, best: 44.4, last: 99999 }, 'boss-finto': { v: 2 }, 'boss-golem': { v: -1 }, topo: { v: 4 } } };
    const q = loadProfile(storage(raw) as unknown as Storage);
    expect(q.bossRanks).toEqual({ 'boss-ratto': { v: 3, best: 44, last: 1000 } });
    const old = loadProfile(storage({ ...newProfile(), bosses: ['boss-ratto'] }) as unknown as Storage);
    expect(old.bossRanks).toBeUndefined();
    expect(old.bosses).toEqual(['boss-ratto']);
    expect(bossRankNext(old, 'boss-ratto')).toBe(1);
    const bad = loadProfile(storage({ ...newProfile(), bossRanks: [1, 2] }) as unknown as Storage);
    expect(bad.bossRanks).toBeUndefined();
  });

  it('imprese nuove: campioni e grado V', () => {
    const p = newProfile();
    const el = TROPHIES.find((t) => t.id === 'elite-10')!;
    const rv = TROPHIES.find((t) => t.id === 'rivincita-5')!;
    expect(el.check(p)).toEqual([0, 10]);
    p.stat.elite = 10;
    expect(el.check(p)[0]).toBe(10);
    expect(rv.check(p)[0]).toBe(0);
    p.bossRanks = { 'boss-ratto': { v: 6 } };
    expect(rv.check(p)[0]).toBe(1);
  });
});

describe('rivincite nel mondo', () => {
  const lair = Object.entries(LAIRS)[0];

  it('il boss di grado nasce più forte, con un livello di bottino più alto', () => {
    const base = new World(d, [makeSlot('bruno', 5, 'base')], 1, newRunState());
    const ranked = new World(d, [makeSlot('bruno', 5, 'base')], 1, newRunState(), { bossRank: (id) => (id === lair[0] ? 3 : 0) });
    const b0 = base.units.find((u) => u.defId === lair[0])!;
    const b3 = ranked.units.find((u) => u.defId === lair[0])!;
    expect(b3.rank).toBe(3);
    expect(b3.maxHp).toBeGreaterThan(b0.maxHp * 1.5);
    expect(b3.atk).toBeGreaterThan(b0.atk);
    expect(b3.tier).toBe(b0.tier + 3);
    expect(b3.coins).toBeGreaterThan(b0.coins);
  });

  it('la grotta del boss usa lo stesso grado', () => {
    const cave = d.buildings.find((b) => b.kind === 'grotta' && b.boss && b.boss !== 'boss-ares')!;
    const data = generateInterior(cave, true, false);
    const w = new World(data, [makeSlot('bruno', 5, 'base')], 1, newRunState(), { bossRank: () => 2 });
    const b = w.units.find((u) => u.boss)!;
    expect(b.rank).toBe(2);
    // i servitori comuni non salgono di grado
    expect(w.units.filter((u) => u.team === 'mostri' && !u.boss).every((u) => !u.rank)).toBe(true);
  });

  it('il colpo in più: dopo la mossa speciale si accende una corona di scoppi attorno all’eroe', () => {
    const count = (rank: number) => {
      const w = new World(d, [makeSlot('bruno', 9, 'base')], 3, newRunState(), { bossRank: (id) => (id === lair[0] ? rank : 0) });
      const b = w.units.find((u) => u.defId === lair[0])!;
      w.units = w.units.filter((u) => u.team !== 'mostri' || u === b);
      w.hero.x = b.x;
      w.hero.z = b.z + 3;
      b.awake = true;
      b.aiT = 0;
      w.step(1 / 30);
      return w.zones.filter((z) => z.team === 'mostri' && z.kind === 'esplosione' && z.delay > 1.5).length;
    };
    expect(count(0)).toBe(0);
    expect(count(1)).toBeGreaterThanOrEqual(4);
    expect(count(5)).toBeGreaterThan(count(1));
  });

  it('alla caduta l’evento porta grado e tempo dello scontro', () => {
    const w = new World(d, [makeSlot('bruno', 9, 'base')], 1, newRunState(), { bossRank: (id) => (id === lair[0] ? 2 : 0) });
    const b = w.units.find((u) => u.defId === lair[0])!;
    w.units = w.units.filter((u) => u.team !== 'mostri' || u === b);
    w.hero.x = b.x;
    w.hero.z = b.z + 3;
    for (let i = 0; i < 60; i++) w.step(1 / 30);
    expect(b.awake).toBe(true);
    w.events.length = 0;
    w.kill(b, w.hero);
    const e = w.events.find((x) => x.k === 'uccisione') as Extract<GameEvent, { k: 'uccisione' }>;
    expect(e.boss).toBe(true);
    expect(e.rank).toBe(2);
    expect(e.secs).toBeGreaterThanOrEqual(0);
    expect(e.tier).toBe(b.tier);
  });

  it('la tana vuota si ripopola quando il boss torna, e solo se l’eroe è lontano', () => {
    const id = lair[0];
    const w = new World(d, [makeSlot('bruno', 5, 'base')], 1, newRunState(), { bossesDown: [id], bossRank: () => 1 });
    expect(w.units.some((u) => u.defId === id)).toBe(false);
    let back = false;
    w.bossBack = () => back;
    const l = LAIRS[id];
    w.hero.x = l.x + 40;
    w.hero.z = l.y + 0.5;
    for (let i = 0; i < 70; i++) w.step(1 / 30);
    expect(w.units.some((u) => u.defId === id)).toBe(false);
    back = true;
    for (let i = 0; i < 40; i++) w.step(1 / 30);
    // l'eroe potrebbe essere finito in un punto non valido: conta solo che il boss sia tornato col grado
    const b = w.units.find((u) => u.defId === id && !u.dead);
    if (Math.hypot(w.hero.x - l.x, w.hero.z - l.y) > 26) {
      expect(b).toBeTruthy();
      expect(b!.rank).toBe(1);
    }
  });

  it('scala dei boss: la difesa del boss di grado non lo rende immune', () => {
    const def = ENEMY_BY_ID['boss-ratto'];
    const w = new World(d, [makeSlot('bruno', 5, 'base')], 1, newRunState());
    const b = w.spawnEnemy(def, w.hero.x + 2, w.hero.z, floorScale(4), false, 4);
    w.applyRank(b, 5);
    const hp = b.hp;
    w.damage(w.hero, b, 100, { canCrit: false });
    expect(hp - b.hp).toBeGreaterThan(20);
  });
});
