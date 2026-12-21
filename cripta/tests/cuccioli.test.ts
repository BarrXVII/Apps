import { describe, expect, it } from 'vitest';
import { CAVE_BOSSES, LAIRS, generateOverworld } from '../src/game/overworld';
import { ENEMY_BY_ID, BOSSES } from '../src/game/enemies';
import { World, makeSlot, newRunState, type GameEvent } from '../src/game/combat';
import { loadProfile, newProfile } from '../src/game/save';
import {
  BOND_PER_LVL,
  BOSS_CUB,
  EVO_ATK,
  EVO_HP,
  EVO_TIME,
  PETS,
  PET_BY_ID,
  PET_MAX_LVL,
  activePetSpec,
  bossStaysDefeated,
  buyPetOffer,
  cubReceived,
  evolveOwnedPet,
  giveBossCub,
  petOffers,
  petReadyToEvolve,
  petResting,
  spawnPet,
} from '../src/game/pets';
import { applySnap, SnapPacker } from '../src/net/coop';
import { PET_ICON_SHAPES } from '../src/ui/peticons';

const d = generateOverworld();
const storage = (obj: unknown) => ({ getItem: () => JSON.stringify(obj) });

const world = () => {
  const w = new World(d, [makeSlot('bruno', 5, 'base')], 1, newRunState());
  w.units = w.units.filter((u) => u.team !== 'mostri');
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

describe('cuccioli dei boss', () => {
  it('ogni boss delle grotte e delle tane ha il suo cucciolo, diverso da tutti gli altri', () => {
    const bosses = [...Object.keys(LAIRS), ...Object.keys(CAVE_BOSSES)];
    for (const b of bosses) {
      const sp = BOSS_CUB[b];
      expect(sp, b).toBeTruthy();
      const def = PET_BY_ID[sp];
      expect(def.gift && def.boss === b, b).toBe(true);
      // colori e potere propri, diversi dal genitore
      expect(def.color.toLowerCase(), b).not.toBe(ENEMY_BY_ID[b].color.toLowerCase());
    }
    expect(new Set(bosses.map((b) => BOSS_CUB[b])).size).toBe(bosses.length);
    expect(new Set(PETS.map((p) => p.fx)).size).toBe(PETS.length);
    // Vigilio, il re dei morti, non ha cuccioli
    expect(BOSS_CUB['boss-vigilio']).toBeUndefined();
    for (const e of BOSSES.filter((x) => x.id !== 'boss-vigilio')) expect(BOSS_CUB[e.id], e.id).toBeTruthy();
  });

  it('i cuccioli non si comprano da Ottavia', () => {
    const p = newProfile();
    p.fame = 99;
    const offers = petOffers(p).map((o) => o.id);
    for (const sp of PETS.filter((x) => x.gift)) {
      expect(offers).not.toContain(`pet:${sp.id}`);
      expect(buyPetOffer(`pet:${sp.id}`, p)).toBe('Non c’è più');
    }
  });

  it('ognuno arriva una volta sola, e resta così dopo il salvataggio', () => {
    const p = newProfile();
    const o = giveBossCub(p, 'boss-ragno')!;
    expect(o.sp).toBe('ragnetta');
    expect(activePetSpec(p)?.sp).toBe('ragnetta');
    expect(giveBossCub(p, 'boss-ragno')).toBeNull();
    expect(giveBossCub(p, 'boss-wyrm')!.sp).toBe('wyrm');
    expect(p.pets!.length).toBe(2);
    const back = loadProfile(storage(p) as unknown as Storage);
    expect(back.cubs!.sort()).toEqual(['boss-ragno', 'boss-wyrm']);
    expect(giveBossCub(back, 'boss-ragno')).toBeNull();
    expect(giveBossCub(back, 'boss-vigilio')).toBeNull();
    expect(back.pets!.length).toBe(2);
  });

  it('salvataggi vecchi: il segno di Ares diventa la lista dei cuccioli, senza perdere niente', () => {
    const p = newProfile();
    const old = { ...p, aresCub: true, pets: [{ sp: 'lupo', name: 'Zanna', bond: 120 }, { sp: 'ares', name: 'Fiammetta', bond: 300 }, { sp: 'ares', name: 'Doppio', bond: 0 }], activePet: 1 };
    const back = loadProfile(storage(old) as unknown as Storage);
    expect(back.aresCub).toBeUndefined();
    expect(back.cubs).toEqual(['boss-ares']);
    expect(back.pets!.map((x) => x.name)).toEqual(['Zanna', 'Fiammetta']);
    expect(back.pets![back.activePet!].name).toBe('Fiammetta');
    expect(cubReceived(back, 'boss-ares')).toBe(true);
    // un Aresino senza il segno (salvataggio di mezzo) segna lo stesso il dono come ricevuto
    const mid = loadProfile(storage({ ...p, pets: [{ sp: 'ares', name: 'Aresino', bond: 0 }] }) as unknown as Storage);
    expect(mid.cubs).toEqual(['boss-ares']);
    // un profilo senza compagni resta pulito
    const none = loadProfile(storage(p) as unknown as Storage);
    expect(none.cubs).toBeUndefined();
    // spazzatura nella lista
    const bad = loadProfile(storage({ ...p, cubs: ['boss-ratto', 7, 'boss-finto', null] }) as unknown as Storage);
    expect(bad.cubs).toEqual(['boss-ratto']);
  });

  it('chi aveva già battuto un boss lo ritrova una volta, e il cucciolo arriva alla vittoria', () => {
    const p = newProfile();
    p.bosses = ['boss-ratto', 'boss-troll'];
    // battuti prima dell'aggiornamento: tornano
    expect(bossStaysDefeated(p, 'boss-ratto')).toBe(false);
    expect(bossStaysDefeated(p, 'boss-troll')).toBe(false);
    giveBossCub(p, 'boss-ratto');
    expect(bossStaysDefeated(p, 'boss-ratto')).toBe(true);
    // mai battuto: non è giù
    expect(bossStaysDefeated(p, 'boss-ragno')).toBe(false);
    // Vigilio non ha cuccioli: battuto, resta giù
    p.bosses.push('boss-vigilio');
    expect(bossStaysDefeated(p, 'boss-vigilio')).toBe(true);
    // il mondo fa ricomparire la tana del boss che deve ancora lasciare il cucciolo
    const w = new World(d, [makeSlot('bruno', 5, 'base')], 1, newRunState(), { bossesDown: p.bosses.filter((b) => bossStaysDefeated(p, b)) });
    const ids = new Set(w.units.filter((u) => u.boss).map((u) => u.defId));
    if (LAIRS['boss-troll']) expect(ids.has('boss-troll')).toBe(true);
    expect(ids.has('boss-ratto')).toBe(false);
  });

  it('ogni cucciolo usa il suo dono, col suo effetto, e da evoluto è più forte', () => {
    for (const def of PETS.filter((x) => x.gift)) {
      const dealt: number[] = [];
      for (const evo of [false, true]) {
        const w = world();
        spawnPet(w, w.team, { sp: def.id, name: def.defaultName, lvl: PET_MAX_LVL, evo });
        const h = w.hero;
        const foes = [0, 1, 2].map((i) => {
          const f = w.spawnEnemy(ENEMY_BY_ID.lupo, h.x + 2, h.z + (i - 1) * 0.7);
          f.awake = true;
          f.spd = 0;
          f.attackCd = 999;
          f.maxHp = f.hp = 99999;
          return f;
        });
        const fx: GameEvent[] = [];
        for (let i = 0; i < 360; i++) {
          w.step(1 / 60);
          for (const e of w.events) if (e.k === 'dono-compagno') fx.push(e);
          w.events.length = 0;
        }
        expect(fx.length, `${def.id} evo=${evo}`).toBeGreaterThan(0);
        expect(fx.every((e) => e.k === 'dono-compagno' && e.fx === def.fx), def.id).toBe(true);
        dealt.push(foes.reduce((s, f) => s + (99999 - f.hp), 0));
      }
      expect(dealt[1], def.id).toBeGreaterThan(dealt[0]);
    }
  });
});

describe('evoluzione dei compagni', () => {
  it('evolve solo al livello massimo, una volta, e lo ricorda nel salvataggio', () => {
    const p = newProfile();
    p.pets = [{ sp: 'lupo', name: 'Zanna', bond: BOND_PER_LVL * 3 }];
    p.activePet = 0;
    expect(petReadyToEvolve(p)).toBe(false);
    expect(evolveOwnedPet(p)).toBeNull();
    p.pets[0].bond = BOND_PER_LVL * PET_MAX_LVL;
    expect(petReadyToEvolve(p)).toBe(true);
    expect(evolveOwnedPet(p)!.evo).toBe(true);
    expect(evolveOwnedPet(p)).toBeNull();
    expect(activePetSpec(p)!.evo).toBe(true);
    const back = loadProfile(storage(p) as unknown as Storage);
    expect(back.pets![0].evo).toBe(true);
    // un segno di evoluzione su un compagno basso (salvataggio rovinato) non conta
    const bad = loadProfile(storage({ ...p, pets: [{ sp: 'gatto', name: 'Ombra', bond: 10, evo: true }] }) as unknown as Storage);
    expect(bad.pets![0].evo).toBeUndefined();
  });

  it('la luce lo avvolge, non combatte né si fa colpire, poi il lampo: più vita e attacco', () => {
    const w = world();
    const before = spawnPet(w, w.team, { sp: 'gufo', name: 'Saggio', lvl: PET_MAX_LVL })!;
    const hp0 = before.maxHp;
    const atk0 = before.atk;
    w.events.length = 0;
    const u = spawnPet(w, w.team, { sp: 'gufo', name: 'Saggio', lvl: PET_MAX_LVL, evo: true })!;
    expect(u.pet!.evoT).toBe(EVO_TIME);
    expect(u.pet!.evo).toBeUndefined();
    expect(w.events.some((e) => e.k === 'evoluzione' && e.phase === 'carica')).toBe(true);
    expect(petResting(u)).toBe(true);
    let lampo = 0;
    for (let i = 0; i < Math.ceil(EVO_TIME * 60) + 5; i++) {
      w.step(1 / 60);
      lampo += w.events.filter((e) => e.k === 'evoluzione' && e.phase === 'lampo').length;
      w.events.length = 0;
    }
    expect(lampo).toBe(1);
    expect(u.pet!.evo).toBe(1);
    expect(u.pet!.evoT).toBeUndefined();
    expect(petResting(u)).toBe(false);
    expect(u.maxHp).toBe(Math.round(hp0 * EVO_HP));
    expect(u.atk).toBeCloseTo(atk0 * EVO_ATK, 5);
    // ricomparso già evoluto (porta, viaggio): niente seconda evoluzione
    const again = spawnPet(w, w.team, { sp: 'gufo', name: 'Saggio', lvl: PET_MAX_LVL, evo: true })!;
    expect(again.pet!.evoT).toBeUndefined();
    expect(again.pet!.evo).toBe(1);
  });

  it('in due: l’altro vede la luce e poi la forma evoluta', () => {
    const w = world();
    spawnPet(w, w.team, { sp: 'lupo', name: 'Zanna', lvl: PET_MAX_LVL });
    w.addPlayer2([makeSlot('lia', 3, 'base')]);
    const pk = new SnapPacker();
    const mirror = new World(d, [makeSlot('lia', 3, 'base')], 2, newRunState());
    mirror.units = mirror.units.filter((u) => u.kind === 'eroe');
    applySnap(mirror, pk.pack(w, [], 0, undefined, false, 'o', 100)!);
    spawnPet(w, w.team, { sp: 'lupo', name: 'Zanna', lvl: PET_MAX_LVL, evo: true });
    w.step(1 / 60);
    applySnap(mirror, pk.pack(w, [], 0, undefined, false, 'o', 101)!);
    const seen = () => mirror.units.find((x) => x.kind === 'compagno')!;
    expect(seen().pet!.evoT).toBeGreaterThan(0);
    for (let i = 0; i < Math.ceil(EVO_TIME * 60) + 5; i++) w.step(1 / 60);
    applySnap(mirror, pk.pack(w, [], 0, undefined, false, 'o', 102)!);
    expect(seen().pet!.evo).toBe(1);
    expect(seen().pet!.evoT).toBeUndefined();
  });
});

describe('icone dei compagni', () => {
  it('griglie 12×12 fatte solo di colori della tavolozza', () => {
    for (const [name, rows] of Object.entries(PET_ICON_SHAPES)) {
      expect(rows.length, name).toBe(12);
      for (const r of rows) expect(r, name).toMatch(/^[kabcewf.]{12}$/);
    }
  });
});
