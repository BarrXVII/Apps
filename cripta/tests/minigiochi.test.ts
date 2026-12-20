import { describe, expect, it } from 'vitest';
import { Rng } from '../src/game/rng';
import {
  ARM_TIME,
  DRINK_MAX,
  RIVALS,
  armStep,
  armTap,
  betsFor,
  cardPower,
  compareDice,
  dartPlan,
  dartThrow,
  dartsOutcome,
  drinkStep,
  duelCard,
  duelRound,
  newArm,
  newDarts,
  newDrink,
  nextTurn,
  npcDart,
  npcHold,
  payout,
  playerHand,
  rankDice,
  rivalHand,
  rivalMugs,
  scoreAt,
  targetPoint,
  type DartHit,
} from '../src/game/minigames';
import { STALL_SLOTS, acceptsAsking, awaySales, cleanMarket, haggle, marketValue, newBuyer, newMarket, putOnStall, sellOne, sellable, takeBack } from '../src/game/market';
import { ITEM_BY_ID, RECIPES, countItem, cook, effectLines, xpBonus, type Stack } from '../src/game/items';
import { loadProfile, saveProfile, newProfile } from '../src/game/save';
import { talk, type QuestProfile } from '../src/game/quests';
import { World, makeSlot, newRunState } from '../src/game/combat';
import { generateOverworld } from '../src/game/overworld';
import { SHOPS, stock } from '../src/game/shops';

const hit = (pts: number, mult: 0 | 1 | 2 | 3, sector = pts): DartHit => ({ pts, mult, sector, label: '' });

describe('freccette 301', () => {
  it('il bersaglio conta come quello vero', () => {
    expect(scoreAt(0, 0).pts).toBe(50);
    expect(scoreAt(0, 0).mult).toBe(2);
    expect(scoreAt(0.07, 0).pts).toBe(25);
    expect(scoreAt(0, -0.3)).toMatchObject({ pts: 20, mult: 1 });
    expect(scoreAt(0, -0.59)).toMatchObject({ pts: 60, mult: 3, sector: 20 });
    expect(scoreAt(0, -0.96)).toMatchObject({ pts: 40, mult: 2 });
    expect(scoreAt(0, -1.2).pts).toBe(0);
    // a destra del 20 c'è l'1, in basso il 3, a sinistra l'11 (orario: 20,1,18,4,13,6,...)
    expect(scoreAt(0.3, 0).sector).toBe(6);
    expect(scoreAt(0, 0.3).sector).toBe(3);
    expect(scoreAt(-0.3, 0).sector).toBe(11);
    for (const sec of [20, 1, 5, 19, 3])
      for (const m of [1, 2, 3] as const) {
        const p = targetPoint(sec, m);
        expect(scoreAt(p.x, p.y)).toMatchObject({ sector: sec, mult: m });
      }
  });

  it('si chiude solo esattamente a zero con un doppio; altrimenti si sballa', () => {
    const s = newDarts();
    s.rem[0] = 40;
    s.start = 40;
    expect(dartThrow(s, hit(20, 1))).toBe('ok');
    expect(s.rem[0]).toBe(20);
    expect(dartThrow(s, hit(20, 1))).toBe('sballato'); // zero senza doppio
    expect(s.rem[0]).toBe(40);
    nextTurn(s);
    nextTurn(s);
    expect(s.turn).toBe(0);
    expect(dartThrow(s, hit(39, 3, 13))).toBe('sballato'); // resterebbe 1
    nextTurn(s);
    nextTurn(s);
    expect(dartThrow(s, hit(40, 2, 20))).toBe('chiuso');
    expect(dartsOutcome(s)).toBe('vinto');
  });

  it('dopo tre freccette passa la mano e dopo 12 giri vince chi è più vicino a zero', () => {
    const s = newDarts();
    dartThrow(s, hit(1, 1));
    dartThrow(s, hit(1, 1));
    expect(dartThrow(s, hit(1, 1))).toBe('fine-turno');
    nextTurn(s);
    expect(s.turn).toBe(1);
    s.round = 12;
    s.rem = [100, 150];
    nextTurn(s);
    expect(dartsOutcome(s)).toBe('vinto');
  });

  it('il piano di chi sa giocare lascia sempre una chiusura possibile', () => {
    expect(dartPlan(40)).toEqual({ sector: 20, mult: 2 });
    expect(dartPlan(50)).toEqual({ sector: 25, mult: 2 });
    expect(dartPlan(301)).toEqual({ sector: 20, mult: 3 });
    const p = dartPlan(45);
    expect(45 - p.sector).toBeLessThanOrEqual(40);
  });

  it('un avversario bravo chiude una partita in un numero ragionevole di giri', () => {
    const rng = new Rng(7);
    let total = 0;
    for (let g = 0; g < 20; g++) {
      const s = newDarts();
      s.turn = 1;
      s.start = 301;
      let darts = 0;
      while (s.winner === null && darts < 300) {
        const r = dartThrow(s, npcDart(s.rem[1], 0.85, rng).hit);
        darts++;
        if (r === 'sballato' || r === 'fine-turno') {
          s.darts = [];
          s.start = s.rem[1];
        }
      }
      expect(s.winner).toBe(1);
      total += darts;
    }
    expect(total / 20).toBeLessThan(40);
  });
});

describe('dadi', () => {
  it('riconosce le mani e le mette in ordine', () => {
    expect(rankDice([6, 6, 6, 6, 6]).name).toBe('Cinque uguali');
    expect(rankDice([2, 2, 2, 2, 5]).name).toBe('Poker');
    expect(rankDice([3, 3, 5, 5, 5]).name).toBe('Full');
    expect(rankDice([2, 3, 4, 5, 6]).rank).toBe(4);
    expect(rankDice([4, 4, 4, 1, 2]).name).toBe('Tris');
    expect(rankDice([4, 4, 1, 1, 2]).name).toBe('Doppia coppia');
    expect(rankDice([4, 4, 1, 3, 2]).name).toBe('Coppia');
    expect(rankDice([1, 3, 4, 6, 2]).name).toBe('Niente');
    expect(compareDice(rankDice([5, 5, 1, 2, 3]), rankDice([4, 4, 6, 2, 3]))).toBeGreaterThan(0);
    expect(compareDice(rankDice([5, 5, 1, 2, 3]), rankDice([5, 5, 1, 2, 3]))).toBe(0);
    expect(compareDice(rankDice([2, 3, 4, 5, 6]), rankDice([1, 2, 3, 4, 5]))).toBeGreaterThan(0);
  });

  it('l’avversario tiene i gruppi', () => {
    expect(npcHold([3, 3, 1, 6, 3])).toEqual([true, true, false, false, true]);
    expect(npcHold([2, 3, 4, 5, 1]).filter(Boolean).length).toBe(5);
    expect(npcHold([1, 2, 4, 6, 6])).toEqual([false, false, false, true, true]);
  });
});

describe('carte da taverna', () => {
  it('le carte prendono forza da statistiche, livello e rarità', () => {
    const a = duelCard('bruno', 1);
    const b = duelCard('bruno', 8);
    expect(b.atk).toBeGreaterThan(a.atk);
    expect(b.def).toBeGreaterThanOrEqual(a.def);
    expect(duelRound(b, a)).toBe(1);
    expect(duelRound(a, a)).toBe(0);
    expect(cardPower(a, a)).toBe(cardPower(a, a));
  });

  it('servono almeno 3 eroi; la mano è di 5 carte', () => {
    const rng = new Rng(3);
    expect(playerHand({ bruno: { level: 1 } }, rng)).toEqual([]);
    const h = playerHand({ bruno: { level: 2 }, lia: { level: 1 }, kaito: { level: 3 } }, rng);
    expect(h.length).toBe(5);
    expect(rivalHand(3, 0.5, rng).length).toBe(5);
  });
});

describe('braccio di ferro e bevute', () => {
  it('senza toccare si perde, toccando a raffica si vince', () => {
    const idle = newArm();
    for (let i = 0; i < ARM_TIME * 60 && !idle.done; i++) armStep(idle, 1 / 60, 0.45);
    expect(idle.done).toBe('perso');
    const s = newArm();
    let tap = 0;
    for (let i = 0; i < ARM_TIME * 60 && !s.done; i++) {
      tap += 1 / 60;
      if (tap > 1 / 8) {
        tap = 0;
        armTap(s);
      }
      armStep(s, 1 / 60, 0.45);
    }
    expect(s.done).toBe('vinto');
  });

  it('la gara di bevute: fermo si rovescia, chi corregge beve più boccali', () => {
    const lazy = newDrink();
    let r = null;
    for (let i = 0; i < 60 * 60 && !lazy.spilled; i++) r = drinkStep(lazy, 1 / 60, 0, 1.3);
    expect(r).toBe('rovesciato');
    const good = newDrink();
    for (let i = 0; i < 60 * 120 && !good.spilled && good.mugs < DRINK_MAX; i++) drinkStep(good, 1 / 60, Math.max(-1, Math.min(1, -good.x * 3 - good.v * 1.5)), 1.3);
    expect(good.mugs).toBeGreaterThanOrEqual(3);
  });

  it('gli avversari reggono da 0 a 6 boccali, i più bravi di più', () => {
    const rng = new Rng(11);
    const avg = (sk: number) => Array.from({ length: 400 }, () => rivalMugs(sk, rng)).reduce((a, b) => a + b, 0) / 400;
    expect(avg(0.85)).toBeGreaterThan(avg(0.3));
    expect(avg(0.3)).toBeGreaterThan(0.5);
  });

  it('poste e vincite', () => {
    expect(betsFor(0)).toEqual([0]);
    expect(betsFor(60)).toEqual([10, 25, 50]);
    expect(payout(50, 'perso')).toBe(0);
    expect(payout(50, 'pari')).toBe(50);
    expect(payout(50, 'vinto', RIVALS[0])).toBe(100);
    expect(payout(100, 'vinto', RIVALS.find((r) => r.id === 'tobia'))).toBeGreaterThan(200);
  });
});

describe('mercatino', () => {
  it('si mettono sul banco solo oggetti vendibili, presi dalla bisaccia', () => {
    const m = newMarket();
    const inv: Stack[] = [{ id: 'pane', n: 5 }, { id: 'trota', n: 2 }];
    expect(sellable('trota')).toBe(false);
    expect(putOnStall(m, inv, 'trota', 1, 10)).toBeTruthy();
    expect(putOnStall(m, inv, 'pane', 3, 12)).toBeNull();
    expect(countItem(inv, 'pane')).toBe(2);
    expect(m.banco[0]).toMatchObject({ id: 'pane', n: 3, price: 12 });
    expect(putOnStall(m, inv, 'pane', 5, 12)).toBeTruthy();
    // il prezzo si tiene fra metà e tre volte il valore
    putOnStall(m, inv, 'pane', 1, 100000);
    expect(m.banco[0].price).toBe(marketValue('pane') * 3);
    expect(sellOne(m, 0, 20)).toBe(20);
    expect(m.venduti).toBe(1);
    expect(takeBack(m, inv, 0)).toBe(3);
    expect(m.banco.length).toBe(0);
    expect(countItem(inv, 'pane')).toBe(4);
  });

  it('i compratori trattano: offrono meno, accettano entro il loro massimo, a volte se ne vanno', () => {
    const rng = new Rng(5);
    let accepted = 0;
    let walked = 0;
    let counters = 0;
    for (let i = 0; i < 300; i++) {
      const m = newMarket();
      putOnStall(m, [{ id: 'carne', n: 1 }], 'carne', 1, marketValue('carne') * 2);
      const b = newBuyer(m, rng)!;
      expect(b.offer).toBeLessThanOrEqual(m.banco[0].price);
      expect(b.offer).toBeLessThanOrEqual(b.max);
      // chiedere sotto la sua offerta: affare fatto
      expect(haggle({ ...b }, b.offer, rng).kind).toBe('accetta');
      const r = haggle(b, m.banco[0].price, rng);
      if (r.kind === 'accetta') accepted++;
      else if (r.kind === 'se-ne-va') walked++;
      else {
        counters++;
        expect(r.price).toBeGreaterThan(0);
        expect(r.price).toBeLessThanOrEqual(b.max);
      }
    }
    expect(walked).toBeGreaterThan(0);
    expect(counters).toBeGreaterThan(0);
    expect(accepted + walked + counters).toBe(300);
    // al prezzo giusto qualcuno compra al volo
    const m = newMarket();
    putOnStall(m, [{ id: 'pane', n: 1 }], 'pane', 1, 1);
    let quick = 0;
    for (let i = 0; i < 100; i++) if (acceptsAsking(newBuyer(m, rng)!, m.banco[0].price, rng)) quick++;
    expect(quick).toBeGreaterThan(30);
  });

  it('mentre sei via si vende solo a prezzi onesti', () => {
    const rng = new Rng(9);
    const m = newMarket();
    putOnStall(m, [{ id: 'pane', n: 10 }], 'pane', 10, marketValue('pane'));
    m.visto = 0;
    const r = awaySales(m, 3600, rng);
    expect(r.sold.length).toBeGreaterThan(0);
    expect(r.coins).toBe(r.sold.length * marketValue('pane'));
    const caro = newMarket();
    putOnStall(caro, [{ id: 'pane', n: 10 }], 'pane', 10, marketValue('pane') * 3);
    caro.visto = 0;
    expect(awaySales(caro, 3600, rng).sold.length).toBe(0);
  });

  it('pulisce i dati strani del salvataggio', () => {
    expect(cleanMarket(null)).toBeUndefined();
    const m = cleanMarket({ banco: [{ id: 'pane', n: 2, price: 9 }, { id: 'boh', n: 1, price: 3 }, { id: 'trota', n: 1, price: 3 }, ...Array(10).fill({ id: 'mela', n: 1, price: 4 })], venduti: -3, incasso: 'x' })!;
    expect(m.banco[0]).toEqual({ id: 'pane', n: 2, price: 9 });
    expect(m.banco.length).toBe(STALL_SLOTS);
    expect(m.venduti).toBe(0);
    expect(m.incasso).toBe(0);
  });
});

describe('cucina', () => {
  it('ci sono almeno 20 ricette, con ingredienti veri e un aiuto a tempo', () => {
    expect(RECIPES.length).toBeGreaterThanOrEqual(20);
    expect(new Set(RECIPES.map((r) => r.id)).size).toBe(RECIPES.length);
    for (const r of RECIPES) {
      const out = ITEM_BY_ID[r.out];
      expect(out, r.id).toBeTruthy();
      expect(out.boost, r.id).toBeTruthy();
      for (const id of Object.keys(r.inputs)) if (id !== 'pesce') expect(ITEM_BY_ID[id], `${r.id}: ${id}`).toBeTruthy();
    }
  });

  it('gli ingredienti nuovi si comprano alla locanda', () => {
    const p = newProfile();
    const offers = stock('taverna', p, { potions: 0 }).map((o) => o.id);
    for (const id of ['uova', 'farina', 'erbe', 'cipolla', 'miele', 'spezie']) expect(offers, id).toContain(`item:${id}`);
    expect(SHOPS.taverna).toBeTruthy();
  });

  it('si cucinano i piatti nuovi e il bonus all’esperienza si somma', () => {
    const inv: Stack[] = [{ id: 'farina', n: 1 }, { id: 'mela', n: 2 }, { id: 'uova', n: 1 }];
    expect(cook(inv, RECIPES.find((r) => r.id === 'crostata')!)).toBe('ok');
    expect(countItem(inv, 'crostata')).toBe(1);
    expect(effectLines(ITEM_BY_ID.crostata).join(' ')).toContain('XP dai mostri +20%');
    expect(xpBonus([{ xp: 0.2 }, {}, { xp: 0.1 }])).toBeCloseTo(0.3);
  });

  it('i bonus dei piatti valgono davvero in gioco', () => {
    const w = new World(generateOverworld(), [makeSlot('bruno', 1, 'base')], 1, newRunState());
    w.units = w.units.filter((u) => u.team !== 'mostri');
    w.needs.hunger = 10;
    expect(w.useItem('arrosto-spezie')).toBe(true);
    expect(w.needs.boosts.some((b) => b.id === 'arrosto-spezie' && b.atk === 0.2)).toBe(true);
    // il danno dell'eroe tiene conto dei potenziamenti di squadra
    const sum = (w as unknown as { buffSum(u: unknown, k: string): number }).buffSum(w.hero, 'atk');
    expect(sum).toBeGreaterThanOrEqual(0.2);
    expect(w.useItem('crostata')).toBe(true);
    expect(xpBonus(w.needs.boosts)).toBeCloseTo(0.2);
  });
});

describe('collegamenti e salvataggi', () => {
  const qp = (): QuestProfile => ({ xp: 0, fame: 1, points: 0, coins: 0, grimoire: [], quests: {}, freePacks: [] });
  it('Fabio propone i giochi, Rocco il mercatino', () => {
    expect(talk(qp(), 'fabio').choices.map((c) => c.kind)).toContain('minigiochi');
    expect(talk(qp(), 'rocco').choices.map((c) => c.kind)).toContain('mercatino');
  });

  it('il bersaglio delle freccette apre i giochi della locanda', () => {
    const w = new World(generateOverworld(), [makeSlot('bruno', 1, 'base')], 1, newRunState());
    const p = w.props.find((x) => x.kind === 'freccette')!;
    w.events.length = 0;
    w.useProp(p);
    expect(w.events.some((e) => e.k === 'mobile' && e.what === 'freccette')).toBe(true);
  });

  it('un salvataggio vecchio senza locanda e mercatino si carica', () => {
    const old = newProfile() as unknown as Record<string, unknown>;
    delete old.mercato;
    delete old.locanda;
    const store = new Map<string, string>([['cripta-profilo-v1', JSON.stringify(old)]]);
    const p = loadProfile({ getItem: (k) => store.get(k) ?? null });
    expect(p.mercato).toBeUndefined();
    expect(p.locanda).toBeUndefined();
    expect(p.coins).toBe(150);
  });

  it('il mercatino e i record restano nel salvataggio', () => {
    const p = newProfile();
    p.mercato = { banco: [{ id: 'pane', n: 2, price: 9 }], venduti: 4, incasso: 50 };
    p.locanda = { record: { freccette: 14, bevute: 'x' as unknown as number } };
    const store = new Map<string, string>();
    saveProfile(p, { setItem: (k, v) => store.set(k, v) });
    const q = loadProfile({ getItem: (k) => store.get(k) ?? null });
    expect(q.mercato?.banco[0]).toEqual({ id: 'pane', n: 2, price: 9 });
    expect(q.mercato?.venduti).toBe(4);
    expect(q.locanda?.record).toEqual({ freccette: 14 });
  });
});
