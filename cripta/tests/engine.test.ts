import { describe, expect, it } from 'vitest';
import { Rng } from '../src/game/rng';
import { HEROES, RARITIES, MAX_LEVEL, effectiveStats, heroById } from '../src/game/heroes';
import { PACKS, openPack, PITY_LEGENDARY } from '../src/game/packs';
import { newProfile, fixTeam, claimDaily, migrateHero, type OwnedHero } from '../src/game/save';
import { generateFloor, bfs, FLOOR, allFloorReachable } from '../src/game/dungeon';
import { World, makeSlot, restBetweenFloors, type HeroSlot } from '../src/game/combat';

describe('eroi', () => {
  it('hanno id unici, 3 skin e abilità', () => {
    const ids = new Set(HEROES.map((h) => h.id));
    expect(ids.size).toBe(HEROES.length);
    for (const h of HEROES) {
      expect(h.skins.length).toBe(3);
      expect(h.skins[0].id).toBe('base');
      expect(h.skill.cost).toBeGreaterThan(0);
    }
    const skills = new Set(HEROES.map((h) => h.skill.id));
    const ults = new Set(HEROES.map((h) => h.ultimate.id));
    const passives = new Set(HEROES.map((h) => h.passive.id));
    expect(skills.size).toBe(HEROES.length);
    expect(ults.size).toBe(HEROES.length);
    expect(passives.size).toBe(HEROES.length);
    for (const r of RARITIES) expect(HEROES.some((h) => h.rarity === r)).toBe(true);
  });
});

describe('buste', () => {
  it('la busta di benvenuto dà la prima squadra', () => {
    const p = newProfile();
    const cards = openPack(p, 'benvenuto', new Rng(1));
    expect(cards.map((c) => c.kind === 'eroe' && c.heroId)).toEqual(['bruno', 'lia', 'nina']);
    fixTeam(p);
    expect(p.team).toEqual(['bruno', 'lia', 'nina']);
  });

  it('rispettano numero di carte e garanzie', () => {
    const rng = new Rng(7);
    for (const id of ['bronzo', 'argento', 'oro'] as const) {
      for (let i = 0; i < 300; i++) {
        const p = newProfile();
        openPack(p, 'benvenuto', rng);
        const cards = openPack(p, id, rng);
        expect(cards.length).toBe(PACKS[id].cards);
        const g = PACKS[id].guarantee;
        if (g) {
          const best = Math.max(...cards.map((c) => RARITIES.indexOf(c.rarity)));
          expect(best).toBeGreaterThanOrEqual(RARITIES.indexOf(g));
        }
      }
    }
  });

  it('la pietà garantisce una leggendaria', () => {
    const rng = new Rng(3);
    const p = newProfile();
    openPack(p, 'benvenuto', rng);
    let maxGap = 0;
    let gap = 0;
    for (let i = 0; i < 2000; i++) {
      const cards = openPack(p, 'bronzo', rng);
      gap++;
      if (cards.some((c) => c.rarity === 'leggendaria')) {
        maxGap = Math.max(maxGap, gap);
        gap = 0;
      }
    }
    expect(maxGap).toBeLessThanOrEqual(PITY_LEGENDARY);
  });

  it('le carte uguali fanno salire di livello e poi diventano monete', () => {
    const rng = new Rng(11);
    const p = newProfile();
    openPack(p, 'benvenuto', rng);
    for (let i = 0; i < 400; i++) openPack(p, 'oro', rng);
    for (const h of Object.values(p.heroes)) {
      expect(h.level).toBeGreaterThanOrEqual(1);
      expect(h.level).toBeLessThanOrEqual(MAX_LEVEL);
      expect(new Set(h.skins).size).toBe(h.skins.length);
    }
    expect(Object.keys(p.heroes).length).toBe(HEROES.length);
  });

  it('ogni livello alza vita, attacco e difesa', () => {
    const def = heroById('bruno');
    for (let l = 1; l < MAX_LEVEL; l++) {
      const a = effectiveStats(def, l);
      const b = effectiveStats(def, l + 1);
      expect(b.hp).toBeGreaterThan(a.hp);
      expect(b.atk).toBeGreaterThan(a.atk);
      expect(b.def).toBeGreaterThanOrEqual(a.def);
    }
  });

  it('i vecchi salvataggi con le stelle passano ai livelli senza perdere carte', () => {
    const old = { stars: 5, copies: 2, skins: ['base'], skin: 'base' } as unknown as OwnedHero & { stars?: number };
    migrateHero(old);
    // 5★ = 11 copie spese, più 2 in corso = 13 copie: livelli 1→2→…→7 costano 1+1+2+2+3+3 = 12, ne resta 1
    expect(old.level).toBe(7);
    expect(old.copies).toBe(1);
    expect(old.stars).toBeUndefined();
  });

  it('la busta del giorno arriva una volta al giorno', () => {
    const p = newProfile();
    openPack(p, 'benvenuto', new Rng(1));
    p.freePacks = [];
    const d = new Date(2026, 11, 18, 10);
    expect(claimDaily(p, d)).toBe(true);
    expect(claimDaily(p, d)).toBe(false);
    expect(claimDaily(p, new Date(2026, 11, 19, 9))).toBe(true);
    expect(p.freePacks).toEqual(['bronzo', 'bronzo']);
  });
});

describe('piani', () => {
  it('sono collegati e le scale sono raggiungibili', () => {
    for (let floor = 1; floor <= 25; floor++) {
      for (let seed = 0; seed < 20; seed++) {
        const d = generateFloor(floor, seed * 7919 + 1);
        expect(d.tiles[d.start.y * d.w + d.start.x]).toBe(FLOOR);
        expect(allFloorReachable(d, d.start.x, d.start.y)).toBe(true);
        const dist = bfs(d, d.start.x, d.start.y);
        expect(dist[d.stairs.y * d.w + d.stairs.x]).toBeGreaterThan(0);
        for (const s of d.spawns) expect(dist[s.y * d.w + s.x]).toBeGreaterThan(0);
        if (floor % 5 === 0) expect(d.boss).toBe(true);
        else expect(d.spawns.length).toBeGreaterThan(5);
      }
    }
  });

  it('lo stesso seme dà lo stesso piano', () => {
    const a = generateFloor(3, 1234);
    const b = generateFloor(3, 1234);
    expect(Array.from(a.tiles)).toEqual(Array.from(b.tiles));
    expect(a.spawns).toEqual(b.spawns);
  });
});

/** Un giocatore automatico: va verso le scale, combatte, usa abilità e suprema, cambia eroe se ferito. */
export function botRun(teamIds: string[], level: number, floors: number, seed: number) {
  const team: HeroSlot[] = teamIds.map((id) => makeSlot(id, level, 'base'));
  let reached = 0;
  let coins = 0;
  const rng = new Rng(seed);
  for (let floor = 1; floor <= floors; floor++) {
    const d = generateFloor(floor, rng.int(0, 1e9));
    const w = new World(d, team, rng.int(0, 1e9));
    const toStairs = bfs(d, d.stairs.x, d.stairs.y);
    let t = 0;
    while (w.state === 'gioco' && t < 240) {
      const h = w.hero;
      // Prima ripulisci ciò che vedi, poi cammina verso le scale.
      const foe = w.units.find((u) => u.team === 'mostri' && !u.dead && u.awake && Math.hypot(u.x - h.x, u.z - h.z) < 7 && w.los(h.x, h.z, u.x, u.z));
      let mx = 0;
      let mz = 0;
      if (foe) {
        const dd = Math.hypot(foe.x - h.x, foe.z - h.z);
        if (dd > h.range * 0.8) {
          mx = (foe.x - h.x) / dd;
          mz = (foe.z - h.z) / dd;
        }
      } else if (w.stairsOpen) {
        const cx = Math.floor(h.x);
        const cz = Math.floor(h.z);
        let best = toStairs[cz * d.w + cx];
        let bx = cx;
        let bz = cz;
        for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const v = toStairs[(cz + oz) * d.w + cx + ox];
          if (v >= 0 && v < best) (best = v), (bx = cx + ox), (bz = cz + oz);
        }
        mx = bx + 0.5 - h.x;
        mz = bz + 0.5 - h.z;
      } else {
        const b = w.boss();
        if (b) (mx = b.x - h.x), (mz = b.z - h.z);
      }
      const ml = Math.hypot(mx, mz);
      w.input.mx = ml > 0 ? mx / ml : 0;
      w.input.mz = ml > 0 ? mz / ml : 0;
      if (foe) w.input.skill = true;
      if (foe) w.input.ult = true;
      if (h.hp < h.maxHp * 0.3) {
        const other = w.team.findIndex((s, i) => i !== w.active && s.alive && s.hp > s.stats.hp * 0.5);
        if (other >= 0) w.input.swap = other;
      }
      w.step(1 / 30);
      w.events.length = 0;
      t += 1 / 30;
      for (const u of w.units) {
        if (!isFinite(u.x) || !isFinite(u.z) || !isFinite(u.hp)) throw new Error(`stato non valido ${u.defId}`);
      }
    }
    coins += w.coins;
    if (w.state !== 'scale') break;
    reached = floor;
    restBetweenFloors(team);
  }
  return { reached, coins };
}

describe('combattimento', () => {
  it('ogni eroe sopravvive a una discesa automatica senza errori', () => {
    for (const h of HEROES) {
      const r = botRun([h.id, 'bruno', 'nina'], 1, 3, 42);
      expect(r.reached).toBeGreaterThanOrEqual(0);
    }
  });

  it('la squadra iniziale supera i primi piani', () => {
    let total = 0;
    for (let s = 0; s < 6; s++) total += botRun(['bruno', 'lia', 'nina'], 1, 6, s + 100).reached;
    expect(total / 6).toBeGreaterThanOrEqual(2);
  });
});
