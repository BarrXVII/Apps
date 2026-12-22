import { describe, expect, it } from 'vitest';
import { makeSlot } from '../src/game/combat';
import { GEAR, GEAR_BY_ID, bossGear, rollGear, withGear } from '../src/game/gear';
import { ITEM_BY_ID, RECIPES, RAW_FISH, FISH_BY_REGION, addItem, cook, countItem, recipeCost, rollFish, rollLoot, type Stack } from '../src/game/items';
import { dailyProgress, dailyTasks, ensureDaily } from '../src/game/daily';
import { BESTIARY, TROPHIES, knowledge, trophiesReady } from '../src/game/bestiary';
import { FURNITURE, SPOTS, furnishedHouse, houseBonus } from '../src/game/furniture';
import { generateHouse } from '../src/game/house';
import { LAIRS, REGIONS, overworld } from '../src/game/overworld';
import { loadProfile, newProfile } from '../src/game/save';
import { fishWindow } from '../src/game/fish';
import { bfs } from '../src/game/dungeon';

const seq = (xs: number[]) => {
  let i = 0;
  return () => xs[i++ % xs.length];
};

describe('armature e accessori', () => {
  it('indossare e togliere riporta esattamente le stesse statistiche', () => {
    const base = makeSlot('lia', 5, 'base', undefined, {}).stats;
    for (const g of GEAR) {
      const on = makeSlot('lia', 5, 'base', undefined, { gear: [g] }).stats;
      const off = makeSlot('lia', 5, 'base', undefined, { gear: [] }).stats;
      expect(off).toEqual(base);
      // ogni pezzo cambia qualcosa, e in meglio
      expect(on.hp >= base.hp && on.atk >= base.atk && on.def >= base.def).toBe(true);
      expect(JSON.stringify(on)).not.toBe(JSON.stringify(base));
    }
  });
  it('i bonus di più pezzi si sommano una volta sola', () => {
    const s = { hp: 1000, atk: 100, def: 20, spd: 4, rate: 1, crit: 0.05, range: 1 } as Parameters<typeof withGear>[0];
    const a = GEAR_BY_ID['anello-lava'];
    const two = withGear(s, [a, undefined, a]);
    const one = withGear(s, [a]);
    expect(two.atk - s.atk).toBeCloseTo(2 * (one.atk - s.atk), 5);
  });
  it('ogni boss lascia il suo pezzo e i bauli non ridanno quelli già presi', () => {
    for (const id of Object.keys(LAIRS)) expect(bossGear(id), id).toBeTruthy();
    const owned = GEAR.filter((g) => g.tier > 0 && g.tier <= 4).map((g) => g.id);
    for (let i = 0; i < 50; i++) {
      const g = rollGear(3, owned, Math.random, true);
      if (g) expect(owned).not.toContain(g.id);
    }
    expect(rollGear(3, [], seq([0.99]))).toBeNull();
  });
});

describe('pesca e cucina', () => {
  it('ogni regione con acqua ha i suoi pesci, e la carpa d’oro è rara', () => {
    for (const r of Object.keys(FISH_BY_REGION)) {
      const f = rollFish(r as keyof typeof REGIONS, Math.random);
      expect(RAW_FISH).toContain(f);
    }
    let gold = 0;
    for (let i = 0; i < 4000; i++) if (rollFish('prati', Math.random) === 'carpa-dorata') gold++;
    expect(gold / 4000).toBeLessThan(0.06);
    expect(fishWindow('carpa-dorata')).toBeLessThan(fishWindow('trota'));
  });
  it('cucinare è atomico: o tutto o niente', () => {
    const inv: Stack[] = [];
    addItem(inv, 'trota', 1);
    addItem(inv, 'carpa', 1);
    addItem(inv, 'acqua', 1);
    const zuppa = RECIPES.find((r) => r.id === 'zuppa-pesce')!;
    expect(recipeCost(inv, zuppa)).toBeTruthy();
    expect(cook(inv, zuppa)).toBe('ok');
    expect(countItem(inv, 'zuppa-pesce')).toBe(1);
    expect(countItem(inv, 'trota') + countItem(inv, 'carpa') + countItem(inv, 'acqua')).toBe(0);
    // senza ingredienti non si tocca nulla
    const before = JSON.stringify(inv);
    expect(cook(inv, zuppa)).toBe('mancano');
    expect(JSON.stringify(inv)).toBe(before);
  });
  it('a bisaccia piena il piatto non sparisce e gli ingredienti restano', () => {
    const inv: Stack[] = [];
    addItem(inv, 'luccio', 1);
    addItem(inv, 'funghi', 1);
    // riempie gli altri posti con oggetti diversi che non si impilano col piatto
    const fill = Object.keys(ITEM_BY_ID).filter((id) => !['luccio', 'funghi', 'luccio-erbe'].includes(id));
    let i = 0;
    while (inv.length < 24 && i < fill.length) addItem(inv, fill[i++], 99);
    const r = RECIPES.find((x) => x.id === 'luccio-erbe')!;
    const before = JSON.stringify(inv);
    const res = cook(inv, r);
    if (res === 'piena') expect(JSON.stringify(inv)).toBe(before);
    else expect(countItem(inv, 'luccio-erbe')).toBe(1);
  });
  it('pesci e piatti non escono dai bauli', () => {
    for (let i = 0; i < 300; i++) {
      const l = rollLoot(5, Math.random, true);
      for (const it of l.items) expect(ITEM_BY_ID[it.id].raw || ITEM_BY_ID[it.id].cooked).toBeFalsy();
    }
  });
});

describe('incarichi della bacheca', () => {
  it('stesso giorno, stessi incarichi; giorno nuovo, incarichi nuovi', () => {
    expect(dailyTasks('2026-12-20', 5)).toEqual(dailyTasks('2026-12-20', 5));
    const a = ensureDaily(undefined, '2026-12-20', 5);
    a.tasks[0].n = 1;
    expect(ensureDaily(a, '2026-12-20', 5)).toBe(a);
    expect(ensureDaily(a, '2026-12-21', 5).day).toBe('2026-12-21');
  });
  it('gli eventi fanno avanzare gli incarichi giusti, una volta finiti si fermano', () => {
    const st = ensureDaily(undefined, '2026-12-20', 5);
    const fish = st.tasks.find((t) => t.kind === 'pesca');
    st.tasks.push({ id: 'x', kind: 'pesca', goal: 2, n: 0, coins: 10, xp: 10, claimed: false });
    const done1 = dailyProgress(st, { kind: 'pesca' });
    const done2 = dailyProgress(st, { kind: 'pesca' });
    expect(done1.some((t) => t.id === 'x')).toBe(false);
    expect(done2.some((t) => t.id === 'x')).toBe(true);
    dailyProgress(st, { kind: 'pesca' });
    expect(st.tasks.find((t) => t.id === 'x')!.n).toBe(2);
    if (fish) expect(fish.n).toBeGreaterThan(0);
  });
});

describe('bestiario e imprese', () => {
  it('ogni mostro del mondo e ogni boss ha la sua pagina', () => {
    const ids = new Set(BESTIARY.map((e) => e.id));
    for (const r of Object.values(REGIONS)) for (const e of r.enemies) expect(ids.has(e), e).toBe(true);
    for (const b of Object.keys(LAIRS)) expect(ids.has(b), b).toBe(true);
    expect(knowledge(0, false)).toBe(0);
    expect(knowledge(1, false)).toBe(1);
    expect(knowledge(5, false)).toBe(2);
    expect(knowledge(25, false)).toBe(3);
  });
  it('le imprese si sbloccano dalle statistiche del profilo', () => {
    const p = newProfile();
    expect(trophiesReady(p).length).toBe(0);
    p.stat.cucinati = 10;
    expect(trophiesReady(p).map((t) => t.id)).toContain('cuoco-10');
    p.trofei.push('cuoco-10');
    expect(trophiesReady(p).map((t) => t.id)).not.toContain('cuoco-10');
    for (const t of TROPHIES) if (t.gear) expect(GEAR_BY_ID[t.gear], t.id).toBeTruthy();
  });
});

describe('casa da arredare', () => {
  it('i mobili occupano i loro posti e la casa resta percorribile fino a ogni stanza', () => {
    const posti: Record<string, string> = {};
    const furn = FURNITURE.filter((f) => !f.boss);
    SPOTS.forEach((s, i) => (posti[s.id] = furn[i % furn.length].id));
    const base = generateHouse();
    const h = furnishedHouse(posti);
    expect(h.furniture.length).toBeGreaterThan(base.furniture.length);
    // dalla porta si raggiungono ancora letto, camino e cucina
    const reach = bfs(h, h.start.x, h.start.y);
    for (const kind of ['letto', 'camino', 'cucina']) {
      const f = h.furniture.find((x) => x.kind === kind);
      if (!f) continue;
      const near = [[0, f.h], [0, -1], [-1, 0], [f.w, 0]].some(([dx, dy]) => (reach[(f.y + dy) * h.w + f.x + dx] ?? -1) >= 0);
      expect(near, kind).toBe(true);
    }
    // la casa di base non cambia
    expect(generateHouse().furniture.length).toBe(base.furniture.length);
  });
  it('i bonus dei mobili valgono solo se sono in casa', () => {
    expect(houseBonus({})).toBeUndefined();
    const b = houseBonus({ camera: 'rastrelliera', centro: 'acquario' });
    expect(b?.atk).toBeGreaterThan(0);
    expect(b?.hp).toBeGreaterThan(0);
  });
});

describe('mondo e salvataggi', () => {
  it('una pietra del viaggio per avamposto (le regioni comprese), una in piazza, e la bacheca nel villaggio', () => {
    const m = overworld();
    const stones = m.props.filter((p) => p.kind === 'pietra');
    expect(new Set(stones.map((p) => p.name))).toEqual(new Set([...Object.keys(REGIONS).filter((r) => r !== 'mare'), 'porto', 'valico', 'sudest', 'sudovest']));
    expect(stones.length).toBe(13);
    expect(m.props.some((p) => p.kind === 'bacheca')).toBe(true);
    expect(m.npcs.some((n) => n.id === 'falegname')).toBe(true);
  });
  it('un salvataggio vecchio si carica con i campi nuovi; i pezzi non posseduti si tolgono', () => {
    const p = newProfile();
    const raw = JSON.parse(JSON.stringify(p));
    delete raw.gear;
    delete raw.bestiario;
    delete raw.pietre;
    const hero = 'lia';
    raw.heroes[hero] = { level: 1, copies: 0, skins: ['base'], skin: 'base', elmo: 'corona-ratti', anello: 'anello-lava' };
    raw.gear = ['anello-lava'];
    const loaded = loadProfile({ getItem: () => JSON.stringify(raw) });
    expect(loaded.gear).toEqual(['anello-lava']);
    expect(loaded.heroes[hero].anello).toBe('anello-lava');
    expect(loaded.bestiario).toEqual({});
    expect(loaded.pietre).toEqual([]);
    expect(loaded.heroes[hero].elmo).toBeUndefined();
  });
});

describe('armatura nascosta', () => {
  it('solo la skin: il modello non ha pezzi addosso ma le statistiche restano', () => {
    const gear = GEAR.slice(0, 3);
    const on = makeSlot('bruno', 10, 'base', undefined, { gear });
    const off = makeSlot('bruno', 10, 'base', undefined, { gear, hideGear: true });
    expect(on.gear!.length).toBe(3);
    expect(off.gear).toEqual([]);
    expect(off.stats).toEqual(on.stats);
  });
});
