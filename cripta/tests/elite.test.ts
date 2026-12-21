import { describe, expect, it } from 'vitest';
import { generateOverworld } from '../src/game/overworld';
import { ENEMY_BY_ID } from '../src/game/enemies';
import { World, makeSlot, newRunState, type GameEvent, type Unit } from '../src/game/combat';
import { ARMOR_DR, SUMMON_MAX, TRAITS, TRAIT_IDS, eliteBonus, eliteName, pickTrait, type EliteTrait } from '../src/game/elites';
import { applySnap, SnapPacker } from '../src/net/coop';
import { MAT_BY_ID } from '../src/game/materials';

const d = generateOverworld();

/** un mondo vuoto con l'eroe in un prato libero e un lupo lì vicino */
function arena(trait?: EliteTrait) {
  const w = new World(d, [makeSlot('bruno', 5, 'base')], 7, newRunState());
  w.units = w.units.filter((u) => u.team !== 'mostri');
  const c = d.camps.find((x) => !x.boss && x.region === 'bosco')!;
  w.hero.x = c.x + 0.5;
  w.hero.z = c.y + 0.5;
  const p = w.spotNear(c.x + 2.5, c.y + 0.5);
  const u = w.spawnEnemy(ENEMY_BY_ID.lupo, p.x, p.z, { hp: 1, atk: 1 }, false, 4);
  if (trait) w.makeElite(u, 2.6, trait);
  return { w, u };
}

describe('nemici d’élite', () => {
  it('cinque tratti, ognuno col suo colore, nome e materiale vero', () => {
    expect(TRAIT_IDS.length).toBe(5);
    expect(new Set(TRAIT_IDS.map((t) => TRAITS[t].color)).size).toBe(5);
    for (const t of TRAIT_IDS) expect(MAT_BY_ID[TRAITS[t].drop], t).toBeTruthy();
  });

  it('nomi propri, sempre uguali con lo stesso seme', () => {
    let s = 1;
    const r1 = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    const a = eliteName('corazzato', r1);
    s = 1;
    expect(eliteName('corazzato', r1)).toBe(a);
    expect(a).toMatch(/Pelle di Ferro$/);
  });

  it('le melme non evocano, i volanti non portano corazza', () => {
    for (let i = 0; i < 200; i++) {
      const r = () => (i * 0.137) % 1;
      expect(pickTrait(ENEMY_BY_ID.melma, r)).not.toBe('evocatore');
      expect(pickTrait(ENEMY_BY_ID.pipistrello, r)).not.toBe('corazzato');
    }
  });

  it('un campione è più forte, più grande, con nome e tratto', () => {
    const { u: base } = arena();
    const { u } = arena('veloce');
    expect(u.elite && u.trait === 'veloce' && !!u.ename).toBe(true);
    expect(u.maxHp).toBeGreaterThan(base.maxHp * 2);
    expect(u.spd).toBeGreaterThan(base.spd * 1.3);
    expect(u.scale).toBeGreaterThan(1.3);
    expect(u.coins).toBeGreaterThan(base.coins);
  });

  it('corazzato: i colpi lo graffiano appena', () => {
    const hit = (t?: EliteTrait) => {
      const { w, u } = arena(t);
      u.hp = u.maxHp = 1e6;
      let tot = 0;
      for (let i = 0; i < 40; i++) {
        const before = u.hp;
        w.damage(w.hero, u, 100, { canCrit: false });
        tot += before - u.hp;
      }
      return tot;
    };
    const plain = hit('veloce');
    const armored = hit('corazzato');
    expect(armored).toBeLessThan(plain * (1 - ARMOR_DR + 0.08));
  });

  it('sanguinario: ogni colpo che dà lo cura', () => {
    const { w, u } = arena('vampiro');
    u.hp = u.maxHp * 0.5;
    const before = u.hp;
    w.damage(u, w.hero, 60, { canCrit: false });
    expect(u.hp).toBeGreaterThan(before);
  });

  it('evocatore: chiama piccoli della sua razza, mai più di SUMMON_MAX', () => {
    const { w, u } = arena('evocatore');
    w.hero.hp = w.hero.maxHp = 1e7;
    u.awake = true;
    for (let i = 0; i < 30 * 40; i++) {
      w.step(1 / 30);
      w.hero.hp = w.hero.maxHp;
      if (u.dead) break;
    }
    const kids = w.units.filter((o: Unit) => o.team === 'mostri' && o.small && !o.dead);
    expect(kids.length).toBeGreaterThan(0);
    expect(kids.length).toBeLessThanOrEqual(SUMMON_MAX);
    expect(kids.every((k) => k.defId === 'lupo' && k.coins === 0)).toBe(true);
  });

  it('ardente: quando cade esplode, con l’avviso prima del botto', () => {
    const { w, u } = arena('esplosivo');
    w.kill(u, w.hero);
    const z = w.zones.find((x) => x.team === 'mostri' && x.kind === 'esplosione');
    expect(z).toBeTruthy();
    expect(z!.delay).toBeGreaterThanOrEqual(1);
  });

  it('la caduta porta élite, tratto, nome e livello: il bottino personale parte da lì', () => {
    const { w, u } = arena('corazzato');
    w.events.length = 0;
    w.kill(u, w.hero);
    const e = w.events.find((x) => x.k === 'uccisione') as Extract<GameEvent, { k: 'uccisione' }>;
    expect(e.elite).toBe(true);
    expect(e.trait).toBe('corazzato');
    expect(e.ename).toBe(u.ename);
    expect(e.tier).toBe(4);
    let s = 3;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    expect(eliteBonus(e.trait, 4, r)).toEqual([{ id: 'ferro-nero', n: 1 }]);
    expect(eliteBonus(undefined, 4, r)).toEqual([]);
  });

  it('nei campi del mondo aperto ci sono campioni con tratto (campi d’élite)', () => {
    const w = new World(d, [makeSlot('bruno', 5, 'base')], 11, newRunState());
    const elites = w.units.filter((u) => u.elite);
    expect(elites.length).toBeGreaterThan(5);
    expect(elites.every((u) => u.trait && u.ename)).toBe(true);
    expect(elites.some((u) => u.boss)).toBe(false);
    expect(w.units.filter((u) => u.boss).every((u) => !u.elite)).toBe(true);
  });

  it('in due: l’altro giocatore riceve tratto e nome (aura e barra uguali)', () => {
    const { w, u } = arena('evocatore');
    w.addPlayer2([makeSlot('lia', 3, 'base')]);
    const mirror = new World(d, [makeSlot('lia', 3, 'base')], 2, newRunState());
    mirror.units = mirror.units.filter((x) => x.kind === 'eroe');
    applySnap(mirror, new SnapPacker().pack(w, [], 0, undefined, false, 'o', 100)!);
    const seen = mirror.units.find((x) => x.id === u.id)!;
    expect(seen.trait).toBe('evocatore');
    expect(seen.ename).toBe(u.ename);
    expect(seen.elite).toBe(true);
  });
});
