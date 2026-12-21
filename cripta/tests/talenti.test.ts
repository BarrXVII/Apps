import { describe, expect, it } from 'vitest';
import { generateOverworld, VILLAGE_R } from '../src/game/overworld';
import { ENEMY_BY_ID } from '../src/game/enemies';
import { World, makeSlot, newRunState } from '../src/game/combat';
import { loadProfile, newProfile } from '../src/game/save';
import { HEROES, heroById } from '../src/game/heroes';
import { NPCS } from '../src/game/quests';
import { buy, stock } from '../src/game/shops';
import {
  applyTalentStats,
  branchesOf,
  cleanTalents,
  learnTalent,
  resetPrice,
  resetTalents,
  spentPoints,
  talentFx,
  talentPoints,
  talentTree,
  whyNot,
} from '../src/game/talents';
import { PETS, PET_REST, activePetSpec, buyPetOffer, dirName, feedPet, giveAresCub, petLevel, petOf, petOffers, spawnPet } from '../src/game/pets';
import { generateInterior } from '../src/game/interiors';

const d = generateOverworld();

const storage = (obj: unknown) => ({ getItem: () => JSON.stringify(obj) });

describe('talenti degli eroi', () => {
  it('ogni eroe ha 3 rami × 4 gradini, con nomi della sua categoria', () => {
    for (const h of HEROES) {
      const t = talentTree(h.id);
      expect(t.length, h.id).toBe(12);
      expect(new Set(t.map((n) => n.id)).size).toBe(12);
      for (const n of t) expect(n.name.length && n.desc.length, `${h.id} ${n.id}`).toBeTruthy();
      expect(branchesOf(h.id).map((b) => b.name).every((x) => x.length > 0)).toBe(true);
    }
  });

  it('i leggendari hanno un talento finale tutto loro', () => {
    for (const h of HEROES) {
      const cap = talentTree(h.id).find((n) => n.id === 'offesa4')!;
      expect(!!cap.unique, h.id).toBe(h.rarity === 'leggendaria');
    }
    expect(talentTree('corvo').find((n) => n.id === 'offesa4')!.name).not.toBe(talentTree('astra').find((n) => n.id === 'offesa4')!.name);
  });

  it('i punti vengono da livello e fama; si impara dal basso verso l’alto', () => {
    expect(talentPoints(1, 1)).toBe(0);
    expect(talentPoints(3, 1)).toBe(2);
    expect(talentPoints(10, 20)).toBe(14);
    const p = newProfile();
    p.heroes.bruno = { level: 4, copies: 0, skins: ['base'], skin: 'base' };
    p.fame = 1;
    // 3 punti
    expect(learnTalent(p, 'bruno', 'offesa2')).toMatch(/Prima impara/);
    expect(learnTalent(p, 'bruno', 'offesa1')).toBeNull();
    expect(learnTalent(p, 'bruno', 'offesa1')).toBe('Già imparato');
    expect(learnTalent(p, 'bruno', 'offesa2')).toBeNull();
    expect(learnTalent(p, 'bruno', 'difesa1')).toBeNull();
    expect(spentPoints('bruno', p.heroes.bruno.talents!)).toBe(3);
    expect(whyNot('bruno', p.heroes.bruno.talents!, 'arcano1', 4, 1)).toMatch(/punto/);
  });

  it('azzerare costa monete e restituisce i punti', () => {
    const p = newProfile();
    p.heroes.bruno = { level: 6, copies: 0, skins: ['base'], skin: 'base', talents: ['offesa1', 'offesa2', 'offesa3'] };
    const price = resetPrice('bruno', p.heroes.bruno.talents!);
    expect(price).toBeGreaterThan(0);
    p.coins = price - 1;
    expect(resetTalents(p, 'bruno')).toBe('Monete insufficienti');
    p.coins = price;
    expect(resetTalents(p, 'bruno')).toBeNull();
    expect(p.coins).toBe(0);
    expect(p.heroes.bruno.talents).toEqual([]);
  });

  it('i salvataggi sporchi si ripuliscono (nodi orfani, sconosciuti, troppi punti)', () => {
    expect(cleanTalents('bruno', ['offesa2', 'boh', 'difesa1', 'difesa1'], 5, 1)).toEqual(['difesa1']);
    expect(cleanTalents('bruno', 'x', 5, 1)).toEqual([]);
    const tooMany = cleanTalents('bruno', ['offesa1', 'offesa2', 'offesa3', 'offesa4'], 3, 1);
    expect(spentPoints('bruno', tooMany)).toBeLessThanOrEqual(talentPoints(3, 1));
  });

  it('le statistiche salgono davvero nella squadra in campo', () => {
    const base = makeSlot('bruno', 5, 'base');
    const tal = makeSlot('bruno', 5, 'base', undefined, { talents: ['offesa1', 'difesa1'] });
    expect(tal.stats.atk).toBeGreaterThan(base.stats.atk);
    expect(tal.stats.hp).toBeGreaterThan(base.stats.hp);
    const fx = talentFx('bruno', ['offesa1', 'offesa2']);
    expect(applyTalentStats(base.stats, fx).crit).toBeCloseTo(base.stats.crit + 0.06);
  });

  it('meno ricarica sulle abilità e il terzo colpo stordisce', () => {
    const w0 = new World(d, [makeSlot('bruno', 5, 'base')], 1, newRunState());
    const w1 = new World(d, [makeSlot('bruno', 5, 'base', undefined, { talents: ['arcano1'] })], 1, newRunState());
    expect(w1.skillCooldown(0)).toBeLessThan(w0.skillCooldown(0));

    const w = new World(d, [makeSlot('bruno', 5, 'base', undefined, { talents: ['offesa1', 'offesa2', 'offesa3'] })], 1, newRunState());
    w.units = w.units.filter((u) => u.team !== 'mostri');
    const h = w.hero;
    h.face = 0;
    const f = w.spawnEnemy(ENEMY_BY_ID.lupo, h.x, h.z + 1.1);
    f.awake = true;
    f.spd = 0;
    f.maxHp = f.hp = 999999;
    f.attackCd = 999;
    let stunned = false;
    for (let i = 0; i < 240; i++) {
      w.input.attackTap = i % 10 === 0;
      w.step(1 / 60);
      w.events.length = 0;
      if (f.stun > 0) stunned = true;
    }
    expect(stunned).toBe(true);
  });

  it('una parata perfetta cura col talento giusto', () => {
    const w = new World(d, [makeSlot('tobia', 5, 'base', undefined, { talents: ['difesa1', 'difesa2', 'difesa3'] })], 1, newRunState());
    w.units = w.units.filter((u) => u.team !== 'mostri');
    const h = w.hero;
    const f = w.spawnEnemy(ENEMY_BY_ID.lupo, h.x, h.z + 1.1);
    h.hp = h.maxHp * 0.5;
    h.guard = 0.05;
    h.parryT = 0.2;
    const before = h.hp;
    w.damage(f, h, 50);
    expect(h.hp).toBeGreaterThan(before);
  });
});

describe('salvataggi vecchi', () => {
  it('un profilo senza talenti né compagni si carica', () => {
    const old = { v: 1, coins: 321, heroes: { bruno: { level: 3, copies: 0, skins: ['base'], skin: 'base' } }, team: ['bruno'], fame: 4 };
    const p = loadProfile(storage(old));
    expect(p.coins).toBe(321);
    expect(p.heroes.bruno.talents).toBeUndefined();
    expect(p.pets).toEqual([]);
    expect(p.activePet).toBeUndefined();
    expect(p.petFood).toBe(0);
    expect(activePetSpec(p)).toBeNull();
  });

  it('compagni e talenti sporchi si ripuliscono', () => {
    const raw = {
      v: 1,
      coins: 10,
      fame: 1,
      heroes: { bruno: { level: 2, copies: 0, skins: ['base'], skin: 'base', talents: ['offesa1', 'offesa4', 7] } },
      team: ['bruno'],
      pets: [{ sp: 'lupo', name: '<b>Fido</b>', bond: 250, acc: 'collare' }, { sp: 'unicorno', name: 'X', bond: 0 }, null],
      activePet: 5,
      petFood: -3,
      petAccs: ['collare', 'collare', 'cappello'],
    };
    const p = loadProfile(storage(raw));
    expect(p.heroes.bruno.talents).toEqual(['offesa1']);
    expect(p.pets).toHaveLength(1);
    expect(p.pets![0].name).toBe('bFido/b');
    expect(p.activePet).toBe(0);
    expect(p.petFood).toBe(0);
    expect(p.petAccs).toEqual(['collare']);
    expect(activePetSpec(p)).toEqual({ sp: 'lupo', name: 'bFido/b', acc: 'collare', lvl: petLevel(250) });
  });
});

describe('compagni animali', () => {
  it('Ottavia sta nel villaggio e vende compagni, bocconcini e accessori', () => {
    expect(NPCS.serraglista.shop).toBe('serraglio');
    const n = d.npcs.find((x) => x.id === 'serraglista')!;
    expect(n).toBeTruthy();
    expect(Math.hypot(n.x - d.start.x, n.y - d.start.y)).toBeLessThan(VILLAGE_R);
    const p = newProfile();
    p.coins = 5000;
    p.fame = 10;
    const offers = stock('serraglio', p, { potions: 0 });
    expect(offers.filter((o) => o.id.startsWith('pet:')).length).toBeGreaterThanOrEqual(5);
    const r = buy('serraglio', 'pet:lupo', p, { potions: 0 });
    expect(typeof r).toBe('object');
    expect(p.pets).toHaveLength(1);
    expect(p.activePet).toBe(0);
    expect(buy('serraglio', 'pet:lupo', p, { potions: 0 })).toBe('Ce l’hai già');
    buy('serraglio', 'pet-food', p, { potions: 0 });
    buy('serraglio', 'acc:collare', p, { potions: 0 });
    expect(p.pets![0].acc).toBe('collare');
    expect(feedPet(p)).toBeNull();
    expect(p.pets![0].bond).toBeGreaterThan(0);
    expect(p.petFood).toBe(0);
  });

  it('almeno 5 specie con un dono diverso', () => {
    expect(PETS.length).toBeGreaterThanOrEqual(5);
    expect(new Set(PETS.map((x) => x.perk)).size).toBe(PETS.length);
  });

  const world = () => {
    const w = new World(d, [makeSlot('bruno', 5, 'base')], 1, newRunState());
    w.units = w.units.filter((u) => u.team !== 'mostri');
    // fuori dal villaggio (lì i mostri smettono di combattere), su un prato libero accanto a un campo
    const c = d.camps.find((x) => !x.boss && x.region === 'prati')!;
    for (let r = 0; r < 8; r++) {
      const x = c.x + 0.5 + r;
      const z = c.y + 0.5;
      if (![[0, 0], [3, 0], [2, 0], [2, 0.6], [2, -0.6], [-1, 0], [1, 0]].some(([dx, dz]) => w.solidAt(x + dx, z + dz))) {
        w.hero.x = x;
        w.hero.z = z;
        break;
      }
    }
    return w;
  };

  it('segue l’eroe come una molla, senza spingerlo, e torna se resta troppo indietro', () => {
    const w = world();
    const pet = spawnPet(w, w.team, { sp: 'lupo', name: 'Zanna', lvl: 1 })!;
    expect(pet).toBeTruthy();
    expect(petOf(w, w.team)).toBe(pet);
    const h = w.hero;
    // l'eroe cammina verso est
    for (let i = 0; i < 180; i++) {
      w.input.mx = 1;
      w.input.mz = 0;
      w.step(1 / 60);
      w.events.length = 0;
    }
    w.input.mx = 0;
    for (let i = 0; i < 120; i++) w.step(1 / 60);
    expect(Math.hypot(pet.x - h.x, pet.z - h.z)).toBeLessThan(3);
    // il compagno non sposta l'eroe stando addosso
    pet.x = h.x + 0.05;
    pet.z = h.z;
    const hx = h.x;
    w.step(1 / 60);
    expect(h.x).toBeCloseTo(hx, 5);
    // lontano: ricompare accanto
    pet.x = h.x + 30;
    w.step(1 / 60);
    expect(Math.hypot(pet.x - h.x, pet.z - h.z)).toBeLessThan(3);
  });

  it('attacca i nemici in battaglia, non muore mai e torna dopo il riposo', () => {
    const w = world();
    const pet = spawnPet(w, w.team, { sp: 'lupo', name: 'Zanna', lvl: 1 })!;
    const h = w.hero;
    const f = w.spawnEnemy(ENEMY_BY_ID.lupo, h.x + 2, h.z);
    f.awake = true;
    f.spd = 0;
    f.attackCd = 999;
    f.maxHp = f.hp = 99999;
    for (let i = 0; i < 300; i++) {
      w.step(1 / 60);
      w.events.length = 0;
    }
    expect(f.hp).toBeLessThan(99999);
    expect(f.slow).toBeGreaterThan(0);
    // abbattuto: si riposa, è intoccabile e poi torna in piedi
    w.damage(f, pet, 999999);
    expect(pet.dead).toBe(false);
    expect(pet.pet!.rest).toBe(PET_REST);
    expect(w.damage(f, pet, 10)).toBe(0);
    for (let i = 0; i < (PET_REST + 1) * 30; i++) w.step(1 / 30);
    expect(pet.pet!.rest).toBe(0);
    expect(pet.hp).toBe(pet.maxHp);
    expect(w.units.includes(pet)).toBe(true);
  });

  it('non sveglia i mostri tranquilli', () => {
    const w = world();
    spawnPet(w, w.team, { sp: 'gatto', name: 'Ombra', lvl: 1 });
    const h = w.hero;
    const f = w.spawnEnemy(ENEMY_BY_ID.lupo, h.x + 2.5, h.z);
    f.maxHp = f.hp = 500;
    f.spd = 0;
    // il mostro resta tranquillo (l'eroe non lo provoca): il compagno non lo attacca
    for (let i = 0; i < 120; i++) {
      f.awake = false;
      w.step(1 / 60);
    }
    expect(f.hp).toBe(500);
  });

  it('ogni specie compare e fa qualcosa in battaglia', () => {
    for (const sp of PETS) {
      const w = world();
      const pet = spawnPet(w, w.team, { sp: sp.id, name: sp.defaultName, lvl: 3 })!;
      const h = w.hero;
      const f = w.spawnEnemy(ENEMY_BY_ID.lupo, h.x + 2, h.z);
      f.awake = true;
      f.spd = 0;
      f.attackCd = 999;
      f.maxHp = f.hp = 99999;
      for (let i = 0; i < 360; i++) {
        w.step(1 / 60);
        w.events.length = 0;
      }
      expect(f.hp, sp.id).toBeLessThan(99999);
      expect(pet.pet!.name).toBe(sp.defaultName);
    }
  });

  it('cambiare o togliere il compagno', () => {
    const w = world();
    spawnPet(w, w.team, { sp: 'lupo', name: 'A', lvl: 1 });
    spawnPet(w, w.team, { sp: 'corvo', name: 'B', lvl: 1 });
    expect(w.units.filter((u) => u.kind === 'compagno')).toHaveLength(1);
    expect(petOf(w, w.team)!.pet!.sp).toBe('corvo');
    spawnPet(w, w.team, null);
    expect(petOf(w, w.team)).toBeNull();
  });

  it('i punti cardinali del gufo', () => {
    expect(dirName(0, -5)).toBe('nord');
    expect(dirName(5, 0)).toBe('est');
    expect(dirName(-3, 3)).toBe('sud-ovest');
  });

  it('nomi degli eroi non cambiano', () => {
    expect(heroById('bruno').name).toBe('Bruno');
  });
});

import { applySnap, SnapPacker, slotFromSpec } from '../src/net/coop';

describe('compagni in due', () => {
  it('chi ospita fa vivere anche il compagno dell’altro, e l’altro li vede tutti e due', () => {
    const w = new World(d, [makeSlot('bruno', 3, 'base')], 1, newRunState());
    w.units = w.units.filter((u) => u.team !== 'mostri');
    w.addPlayer2([slotFromSpec({ id: 'lia', level: 3, skin: 'base', grimoire: [], fame: 1, talents: ['offesa1'] })]);
    expect(w.p2!.team[0].tal?.atk).toBeGreaterThan(0);
    const mine = spawnPet(w, w.team, { sp: 'lupo', name: 'Zanna', lvl: 1 })!;
    const his = spawnPet(w, w.p2!.team, { sp: 'gufo', name: 'Saggio', lvl: 2, acc: 'bandana-rossa' })!;
    expect(mine && his).toBeTruthy();
    // il compagno dell'altro segue il suo eroe
    const h2 = w.p2!.hero;
    for (let i = 0; i < 120; i++) w.step(1 / 60);
    expect(Math.hypot(his.x - h2.x, his.z - h2.z)).toBeLessThan(3.5);
    const mirror = new World(d, [makeSlot('lia', 3, 'base')], 2, newRunState());
    mirror.units = mirror.units.filter((u) => u.kind === 'eroe');
    const pk = new SnapPacker();
    applySnap(mirror, pk.pack(w, [], 0, undefined, false, 'o', 100)!);
    const pets = mirror.units.filter((u) => u.kind === 'compagno');
    expect(pets.map((u) => u.pet!.name).sort()).toEqual(['Saggio', 'Zanna']);
    expect(pets.find((u) => u.pet!.sp === 'gufo')!.pet!.acc).toBe('bandana-rossa');
    // se l'altro se ne va, il suo compagno se ne va con lui
    w.removePlayer2(true);
    w.step(1 / 60);
    expect(w.units.includes(his)).toBe(false);
    expect(w.units.includes(mine)).toBe(true);
  });
});

describe('Ares e il suo cucciolo', () => {
  it('il cucciolo non si compra e arriva una volta sola', () => {
    const p = newProfile();
    expect(petOffers(p).some((o) => o.id === 'pet:ares')).toBe(false);
    expect(buyPetOffer('pet:ares', p)).toBe('Non c’è più');
    expect(giveAresCub(p)).toBe('Aresino');
    expect(p.pets!.filter((o) => o.sp === 'ares').length).toBe(1);
    expect(activePetSpec(p)?.sp).toBe('ares');
    expect(giveAresCub(p)).toBeNull();
    expect(p.pets!.filter((o) => o.sp === 'ares').length).toBe(1);
    // e resta così dopo il salvataggio
    const back = loadProfile(storage(p) as unknown as Storage);
    expect(back.cubs).toContain('boss-ares');
    expect(giveAresCub(back)).toBeNull();
  });

  it('Ares torna nella sua grotta anche dopo essere stato sconfitto', () => {
    const cave = d.buildings.find((b) => b.boss === 'boss-ares')!;
    expect(cave).toBeTruthy();
    const inside = generateInterior(cave, false, false);
    expect(inside.spawns.some((s) => s.enemyId === 'boss-ares')).toBe(true);
  });

  it('la zampata di brace incendia il bersaglio e chi gli sta attorno', () => {
    const w = new World(d, [makeSlot('bruno', 5, 'base')], 1, newRunState());
    w.units = w.units.filter((u) => u.team !== 'mostri');
    const c = d.camps.find((x) => !x.boss && x.region === 'prati')!;
    for (let r = 0; r < 8; r++) {
      const x = c.x + 0.5 + r;
      const z = c.y + 0.5;
      if (![[0, 0], [3, 0], [2, 0], [2, 0.6], [2, 0.8], [2, 1.4], [-1, 0], [1, 0]].some(([dx, dz]) => w.solidAt(x + dx, z + dz))) {
        w.hero.x = x;
        w.hero.z = z;
        break;
      }
    }
    const pet = spawnPet(w, w.team, { sp: 'ares', name: 'Aresino', lvl: 1 })!;
    expect(pet).toBeTruthy();
    const h = w.hero;
    const foes = [0, 1].map((i) => {
      const f = w.spawnEnemy(ENEMY_BY_ID.lupo, h.x + 2, h.z + i * 0.8);
      f.awake = true;
      f.spd = 0;
      f.attackCd = 999;
      f.maxHp = f.hp = 99999;
      return f;
    });
    for (let i = 0; i < 300; i++) {
      w.step(1 / 60);
      w.events.length = 0;
    }
    expect(foes.every((f) => f.hp < 99999)).toBe(true);
  });
});
