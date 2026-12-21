import { describe, expect, it } from 'vitest';
import { generateOverworld, walkable as _w } from '../src/game/overworld';
import { World, makeSlot, newRunState } from '../src/game/combat';
import { bfs } from '../src/game/dungeon';
import { generateInterior } from '../src/game/interiors';
import {
  HUNGER_DRAIN,
  INV_SLOTS,
  ITEMS,
  ITEM_BY_ID,
  STA_DRAIN,
  THIRST_DRAIN,
  addItem,
  effectLines,
  countItem,
  newNeeds,
  removeItem,
  rollLoot,
  roomFor,
  sortInv,
  type Stack,
} from '../src/game/items';
import { buy, stock, trainPrice } from '../src/game/shops';
import { newProfile } from '../src/game/save';
import { Rng } from '../src/game/rng';

void _w;
const d = generateOverworld();

function step(w: World, secs: number) {
  for (let i = 0; i < secs * 60; i++) w.step(1 / 60);
}

function solo() {
  const w = new World(d, [makeSlot('bruno', 5, 'base')], 1, newRunState(), { needs: newNeeds(80) });
  w.units = w.units.filter((u) => u.team !== 'mostri');
  return w;
}

describe('bisaccia', () => {
  it('le pile si riempiono e non si supera mai il numero di caselle', () => {
    const inv: Stack[] = [];
    expect(addItem(inv, 'mela', 25)).toBe(25);
    expect(inv.map((s) => s.n)).toEqual([10, 10, 5]);
    // riempie tutte le caselle: quello che non entra non viene aggiunto
    const room = roomFor(inv, 'pane');
    expect(room).toBe((INV_SLOTS - 3) * 10);
    expect(addItem(inv, 'pane', room + 7)).toBe(room);
    expect(inv.length).toBe(INV_SLOTS);
    expect(addItem(inv, 'acqua', 1)).toBe(0);
    // la pila di mele aperta accetta ancora 5 mele
    expect(addItem(inv, 'mela', 9)).toBe(5);
  });

  it('togliere è tutto o niente', () => {
    const inv: Stack[] = [];
    addItem(inv, 'sidro', 3);
    expect(removeItem(inv, 'sidro', 5)).toBe(false);
    expect(countItem(inv, 'sidro')).toBe(3);
    expect(removeItem(inv, 'sidro', 3)).toBe(true);
    expect(inv.length).toBe(0);
  });

  it('riordinare unisce le pile e non perde niente', () => {
    const inv: Stack[] = [
      { id: 'mela', n: 4 },
      { id: 'pozione-forza', n: 1 },
      { id: 'mela', n: 7 },
      { id: 'acqua', n: 2 },
    ];
    sortInv(inv);
    expect(inv[0].id).toBe('pozione-forza');
    expect(countItem(inv, 'mela')).toBe(11);
    expect(inv.filter((s) => s.id === 'mela').map((s) => s.n)).toEqual([10, 1]);
  });

  it('ogni oggetto ha nome, effetto e prezzo', () => {
    for (const it of ITEMS) {
      expect(it.price).toBeGreaterThan(0);
      expect(it.heal || it.drink || it.sta || it.food || it.boost || it.revive || it.lancio || (it.gear && effectLines(it).length)).toBeTruthy();
    }
    expect(ITEMS.filter((i) => i.kind === 'pozione').length).toBeGreaterThanOrEqual(6);
    expect(ITEMS.filter((i) => i.kind === 'cibo').length).toBeGreaterThanOrEqual(6);
    expect(ITEMS.filter((i) => i.kind === 'bevanda').length).toBeGreaterThanOrEqual(6);
  });
});

describe('fame, fiato e corsa', () => {
  it('correre consuma il fiato, va più veloce e a fiato finito ci si ferma', () => {
    const w = solo();
    const h = w.hero;
    const x0 = h.x;
    w.input.mx = 1;
    step(w, 1);
    const walk = h.x - x0;
    w.input.sprint = true;
    const x1 = h.x;
    step(w, 1);
    expect(h.x - x1).toBeGreaterThan(walk * 1.3);
    expect(w.needs.sta).toBeLessThan(100 - STA_DRAIN * 0.8);
    step(w, 6);
    expect(w.needs.exhausted).toBe(true);
    // senza fiato si cammina e basta, poi si recupera (mezzo secondo: con la mappa grande la via è
    // libera e il fiato torna prima della fine del secondo)
    const x2 = h.x;
    step(w, 0.5);
    expect(h.x - x2).toBeLessThan(walk * 0.5 * 1.15);
    w.input.mx = 0;
    w.input.sprint = false;
    step(w, 5);
    expect(w.needs.exhausted).toBe(false);
  });

  it('fame e sete scendono col tempo; correre consuma solo la resistenza', () => {
    const a = solo();
    a.input.mx = 1;
    step(a, 10);
    const b = solo();
    b.input.mx = 1;
    b.input.sprint = true;
    step(b, 10);
    expect(80 - a.needs.hunger).toBeGreaterThan(HUNGER_DRAIN * 8);
    // la corsa non fa venire più fame né più sete: consuma la resistenza
    expect(b.needs.hunger).toBeCloseTo(a.needs.hunger, 3);
    expect(b.needs.thirst).toBeCloseTo(a.needs.thirst, 3);
    expect(b.needs.sta).toBeLessThan(a.needs.sta);
    // la sete scende un po' più in fretta della fame, ma ci vogliono minuti per svuotarsi
    expect(THIRST_DRAIN).toBeGreaterThan(HUNGER_DRAIN);
    expect(100 / HUNGER_DRAIN / 60).toBeGreaterThan(10);
    expect(100 / THIRST_DRAIN / 60).toBeGreaterThan(8);
  });

  it('bere toglie la sete; acqua a sazietà si rifiuta', () => {
    const w = solo();
    w.needs.thirst = 30;
    expect(w.useItem('acqua')).toBe(true);
    expect(w.needs.thirst).toBeCloseTo(75, 0);
    w.needs.thirst = 100;
    expect(w.itemBlock('acqua')).toBeTruthy();
  });

  it('a sete zero si perde vita ma mai sotto il 15%', () => {
    const w = solo();
    w.needs.thirst = 0;
    w.needs.hunger = 0;
    step(w, 120);
    expect(w.hero.hp).toBeGreaterThanOrEqual(w.hero.maxHp * 0.15 - 1);
    expect(w.hero.hp).toBeLessThan(w.hero.maxHp);
  });

  it('mangiare sazia e cura un poco; bere ridà fiato; i potenziamenti scadono', () => {
    const w = solo();
    const h = w.hero;
    h.hp = h.maxHp * 0.5;
    w.needs.hunger = 30;
    w.needs.sta = 10;
    expect(w.useItem('carne')).toBe(true);
    expect(w.needs.hunger).toBeCloseTo(70, 0);
    expect(h.hp).toBeGreaterThan(h.maxHp * 0.6);
    expect(w.needs.boosts.find((b) => b.id === 'carne')).toBeTruthy();
    w.needs.thirst = 40;
    expect(w.useItem('idromele')).toBe(true);
    expect(w.needs.sta).toBeGreaterThanOrEqual(30);
    expect(w.needs.thirst).toBeGreaterThanOrEqual(65);
    step(w, 95);
    expect(w.needs.boosts.length).toBe(0);
  });

  it('non si mangia a pancia piena', () => {
    const w = solo();
    w.needs.hunger = 100;
    expect(w.itemBlock('pane')).toBeTruthy();
    expect(w.useItem('pane')).toBe(false);
  });

  it('il potenziamento della forza aumenta i danni', () => {
    const w = solo();
    const base = w.atkOf(w.hero);
    w.useItem('pozione-forza');
    expect(w.atkOf(w.hero)).toBeGreaterThan(base * 1.2);
  });
});

describe('bauli ed edifici', () => {
  it('il bottino cresce con la zona e i bauli ricchi danno di più', () => {
    const avg = (tier: number, rich: boolean) => {
      const rng = new Rng(7);
      let coins = 0;
      let items = 0;
      for (let i = 0; i < 200; i++) {
        const l = rollLoot(tier, () => rng.next(), rich);
        coins += l.coins;
        items += l.items.reduce((a, s) => a + s.n, 0);
        for (const s of l.items) expect(ITEM_BY_ID[s.id]).toBeTruthy();
      }
      return { coins: coins / 200, items: items / 200 };
    };
    expect(avg(6, false).coins).toBeGreaterThan(avg(1, false).coins * 2);
    expect(avg(3, true).items).toBeGreaterThan(avg(3, false).items);
  });

  it('nel mondo ci sono chiese, torri e rovine raggiungibili, con bauli raggiungibili', () => {
    const kinds = new Set(d.buildings.map((b) => b.kind));
    expect(kinds).toEqual(new Set(['rovina', 'chiesa', 'torre', 'grotta']));
    const dist = bfs(d, d.start.x, d.start.y);
    for (const b of d.buildings) {
      const near = [
        [0, 1],
        [1, 1],
        [-1, 1],
        [0, 2],
      ].some(([dx, dy]) => dist[(b.door.y + dy) * d.w + b.door.x + dx] >= 0);
      expect(near, b.name).toBe(true);
    }
    const chests = d.props.filter((p) => p.kind === 'scrigno');
    expect(chests.length).toBeGreaterThan(30);
    for (const c of chests) {
      const ok = [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0],
      ].some(([dx, dy]) => dist[(c.y + dy) * d.w + c.x + dx] >= 0);
      expect(ok, `baule ${c.key}`).toBe(true);
    }
  });

  it('ogni interno ha bauli e mostri raggiungibili dalla porta; ripulito resta vuoto', () => {
    for (const b of d.buildings) {
      const inside = generateInterior(b, true);
      const dist = bfs(inside, inside.start.x, inside.start.y);
      expect(inside.spawns.length, b.name).toBeGreaterThan(0);
      for (const s of inside.spawns) expect(dist[s.y * inside.w + s.x], `${b.name} mostro`).toBeGreaterThanOrEqual(0);
      const chests = inside.props.filter((p) => p.kind === 'scrigno');
      expect(chests.length).toBeGreaterThanOrEqual(2);
      for (const c of chests) {
        const ok = [
          [0, 1],
          [0, -1],
          [1, 0],
          [-1, 0],
        ].some(([dx, dy]) => dist[(c.y + dy) * inside.w + c.x + dx] >= 0);
        expect(ok, `${b.name} baule`).toBe(true);
      }
      // ripulito (e col boss già sconfitto) resta vuoto
      expect(generateInterior(b, false, true).spawns.length).toBe(0);
    }
  });

  it('in un edificio i mostri compaiono e il campione è più forte', () => {
    const b = d.buildings.find((x) => x.kind === 'chiesa')!;
    const w = new World(generateInterior(b, true), [makeSlot('bruno', 5, 'base')], 3, newRunState(), { region: b.region });
    const n = w.enemiesLeft();
    expect(n).toBeGreaterThan(0);
    w.promoteElite();
    expect(w.units.some((u) => u.kind === 'mostro' && u.elite)).toBe(true);
  });
});

describe('botteghe', () => {
  it("l'erboristeria vende le pozioni nuove e la taverna cibi e bevande", () => {
    const p = newProfile();
    p.coins = 5000;
    p.fame = 10;
    const herbs = stock('erboristeria', p, { potions: 0 });
    expect(herbs.some((o) => o.id === 'item:pozione-forza')).toBe(true);
    const tav = stock('taverna', p, { potions: 0 });
    expect(tav.some((o) => o.id === 'item:stufato')).toBe(true);
    expect(tav.some((o) => o.id === 'item:sidro')).toBe(true);
    const before = countItem(p.inv, 'stufato');
    const r = buy('taverna', 'item:stufato', p, { potions: 0 });
    expect(typeof r).not.toBe('string');
    expect(countItem(p.inv, 'stufato')).toBe(before + 1);
  });
});

describe('monete', () => {
  it('la Scuola d’armi allena l’eroe in campo di un livello', () => {
    const p = newProfile();
    const hid = 'tobia';
    p.heroes[hid] = { level: 1, copies: 0, skins: ['base'], skin: 'base' } as never;
    p.coins = 10000;
    const offer = stock('maestro', p, { potions: 0, hero: hid }).find((o) => o.id === 'allenamento')!;
    expect(offer).toBeTruthy();
    expect(offer.price).toBe(trainPrice(1));
    const r = buy('maestro', 'allenamento', p, { potions: 0, hero: hid });
    expect(typeof r).toBe('object');
    expect(p.heroes[hid].level).toBe(2);
    expect(p.coins).toBe(10000 - trainPrice(1));
    // il prezzo cresce e i livelli alti chiedono fama
    expect(trainPrice(5)).toBeGreaterThan(trainPrice(2) * 3);
    p.heroes[hid].level = 6;
    p.fame = 0;
    expect(stock('maestro', p, { potions: 0, hero: hid }).find((o) => o.id === 'allenamento')!.locked).toBeTruthy();
  });

  it('senza monete l’acquisto non toglie niente', () => {
    const p = newProfile();
    const hid = 'tobia';
    p.heroes[hid] = { level: 1, copies: 0, skins: ['base'], skin: 'base' } as never;
    p.coins = 10;
    expect(buy('maestro', 'allenamento', p, { potions: 0, hero: hid })).toBe('Monete insufficienti');
    expect(p.coins).toBe(10);
  });
});
