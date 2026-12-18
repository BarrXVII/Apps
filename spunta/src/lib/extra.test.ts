import { describe, expect, it, vi, afterEach } from 'vitest';
import { streakOf, rateOf } from './habits';
import { advance, applySubs, subsDue, subsTotals, subsICS } from './subs';
import { balanceOf, decodeSync, encodeSync, mergeInto, myCost, payloadOf } from './couple';
import { weekRecap } from './recap';
import { hasWear, WEAR_BY_ID } from './wear';
import { joinState, splitState } from './storage';
import { emptyCouple, emptyState, type Habit, type State } from './types';
import { __setState, getState, toggleHabit, saveHabit, addSplit, deleteSplit, settleUp, receiveSync, finishDuo, buyWear, setPartnerName } from './store';

const habit = (p: Partial<Habit>): Habit => ({ id: 'h', name: 'Palestra', emoji: '💪', color: '#000', days: [0, 1, 2, 3, 4, 5, 6], done: [], createdAt: '2026-01-01', best: 0, ...p });

afterEach(() => vi.useRealTimers());

describe('abitudini', () => {
  it('conta la serie; oggi non ancora fatto non la spezza', () => {
    const h = habit({ done: ['2026-03-01', '2026-03-02', '2026-03-03'] });
    expect(streakOf(h, '2026-03-03').count).toBe(3);
    expect(streakOf(h, '2026-03-04').count).toBe(3);
    expect(streakOf(h, '2026-03-05').count).toBe(0);
    expect(streakOf(h, '2026-03-03').start).toBe('2026-03-01');
  });
  it('i giorni non previsti non spezzano la serie', () => {
    // Solo dal lunedì al venerdì: 2026-03-06 è venerdì, 03-09 lunedì.
    const h = habit({ days: [0, 1, 2, 3, 4], done: ['2026-03-05', '2026-03-06', '2026-03-09'] });
    expect(streakOf(h, '2026-03-09').count).toBe(3);
    expect(rateOf(h, '2026-03-09', 3)).toBe(1);
  });
  it('premia i traguardi una volta sola per serie', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 2, 7, 12));
    __setState(emptyState());
    saveHabit({ name: 'Leggere', emoji: '📖', color: '#000', days: [0, 1, 2, 3, 4, 5, 6] });
    const id = getState().habits[0].id;
    for (const d of ['2026-03-01', '2026-03-02', '2026-03-03', '2026-03-04', '2026-03-05', '2026-03-06', '2026-03-07']) toggleHabit(id, d);
    expect(getState().core.habitWins?.map((k) => k.split(':')[2])).toEqual(['3', '7']);
    expect(getState().core.capsules.bronze).toBe(2); // quella di benvenuto + 3 giorni
    expect(getState().habits[0].best).toBe(7);
    const caps = { ...getState().core.capsules };
    toggleHabit(id, '2026-03-07');
    toggleHabit(id, '2026-03-07');
    expect(getState().core.capsules).toEqual(caps);
  });
});

describe('abbonamenti', () => {
  it('il rinnovo mensile tiene il giorno anche nei mesi corti', () => {
    expect(advance({ cycle: 'month', day: 31 }, '2026-01-31')).toBe('2026-02-28');
    expect(advance({ cycle: 'month', day: 31 }, '2026-02-28')).toBe('2026-03-31');
    expect(advance({ cycle: 'year', day: 15 }, '2026-04-15')).toBe('2027-04-15');
    expect(advance({ cycle: 'week', day: 1 }, '2026-04-15')).toBe('2026-04-22');
  });
  it('segna i rinnovi passati tra le uscite e avvisa prima', () => {
    const s = emptyState();
    s.subs.push({ id: 'n', name: 'Netflix', emoji: '🎬', color: '#e00', amount: 1399, cycle: 'month', next: '2026-01-10', day: 10, category: 'abbonamenti', alertDays: 3, autoTx: true });
    expect(applySubs(s, '2026-03-05')).toBe(2);
    expect(s.money.map((t) => t.date)).toEqual(['2026-01-10', '2026-02-10']);
    expect(s.subs[0].next).toBe('2026-03-10');
    expect(subsDue(s, '2026-03-06')).toHaveLength(0);
    expect(subsDue(s, '2026-03-07')[0].inDays).toBe(3);
    expect(subsTotals(s.subs).year).toBe(1399 * 12);
    expect(subsICS(s.subs)).toContain('TRIGGER:-P2DT15H');
  });
});

describe('spese divise', () => {
  it('calcola saldo e parte mia', () => {
    const c = emptyCouple();
    c.partner = 'p';
    c.items = [
      { id: '1', date: '2026-01-01', desc: 'Spesa', emoji: '🛒', amount: 6000, paidBy: c.me, share: 50, at: 1 },
      { id: '2', date: '2026-01-02', desc: 'Pizza', emoji: '🍕', amount: 3000, paidBy: 'p', share: 0, at: 1 },
      { id: '3', date: '2026-01-03', desc: 'Cinema', emoji: '🎬', amount: 2000, paidBy: 'p', share: 100, at: 1 },
    ];
    expect(balanceOf(c)).toBe(3000 - 3000);
    expect(myCost(c, c.items[0])).toBe(3000);
    expect(myCost(c, c.items[1])).toBe(3000);
    expect(myCost(c, c.items[2])).toBe(0);
  });
  it('segna la mia parte tra le uscite, la toglie se cancello e pareggia i conti', () => {
    __setState(emptyState());
    setPartnerName('Giulia');
    addSplit({ desc: 'Spesa', emoji: '🛒', amount: 5000, paidBy: 'me', share: 50, category: 'spesa' });
    expect(getState().money.find((t) => t.splitId)?.amount).toBe(2500);
    expect(balanceOf(getState().couple)).toBe(2500);
    settleUp();
    expect(balanceOf(getState().couple)).toBe(0);
    deleteSplit(getState().couple.items.find((x) => !x.settle)!.id);
    expect(getState().money.filter((t) => t.splitId)).toHaveLength(0);
  });
  it('due telefoni si allineano con il codice, anche dopo un nome provvisorio', async () => {
    const a = emptyState();
    const b = emptyState();
    // A aveva già segnato una spesa pagata da "Luca" prima di collegarsi.
    __setState(a);
    setPartnerName('Luca');
    addSplit({ desc: 'Benzina', emoji: '⛽', amount: 4000, paidBy: 'partner', share: 50 });
    const sa = getState();
    const code = await encodeSync(payloadOf(sa.couple, 'Giulia'));
    expect(code.startsWith('SPUNTA1:')).toBe(true);
    // B riceve: la spesa "di Luca" ora è sua.
    __setState(b);
    const r = receiveSync((await decodeSync(`Ecco il codice: ${code} ciao`))!);
    expect(r.ok).toBe(true);
    const sb = getState();
    expect(sb.couple.items[0].paidBy).toBe(sb.couple.me);
    expect(balanceOf(sb.couple)).toBe(2000);
    expect(sb.money.find((t) => t.splitId)?.amount).toBe(2000);
    // B risponde: A sostituisce l'id provvisorio con quello vero.
    __setState(sb);
    addSplit({ desc: 'Cena', emoji: '🍕', amount: 3000, paidBy: 'me', share: 50 });
    const back = payloadOf(getState().couple, 'Luca');
    const ca = structuredClone(sa.couple);
    expect(mergeInto(ca, JSON.parse(JSON.stringify(back))).ok).toBe(true);
    expect(ca.partner).toBe(sb.couple.me);
    expect(ca.items).toHaveLength(2);
    expect(balanceOf(ca)).toBe(-2000 - 1500);
    // Un codice di una terza persona viene rifiutato.
    const other = emptyCouple();
    expect(mergeInto(ca, payloadOf(other, 'Marco'))).toEqual({ ok: false, error: 'other' });
    expect(mergeInto(ca, payloadOf(ca, 'io'))).toEqual({ ok: false, error: 'self' });
  });
  it('le cancellazioni non tornano indietro', () => {
    const c = emptyCouple();
    c.partner = 'p';
    c.items = [{ id: '1', date: '2026-01-01', desc: 'x', emoji: '🛒', amount: 100, paidBy: 'p', share: 50, at: 5 }];
    const p = payloadOf(c, 'A');
    const mine = emptyCouple();
    mine.me = 'p';
    mine.partner = c.me;
    mine.gone['1'] = 10;
    mergeInto(mine, { ...p, from: { id: c.me, name: 'A' } });
    expect(mine.items).toHaveLength(0);
  });
});

describe('giochi in due e Pippo', () => {
  it('chi perde paga o fa la faccenda', () => {
    __setState(emptyState());
    finishDuo('me', { kind: 'chore', text: 'Lavare i piatti' }, 'Giulia');
    finishDuo('partner', { kind: 'pay', desc: 'Gelato', amount: 600, emoji: '🍦' });
    const s = getState();
    expect(s.tasks[0].title).toBe('Lavare i piatti');
    expect(s.couple.list[0].who).toBe(s.couple.me);
    expect(s.couple.items[0].paidBy).toBe(s.couple.partner);
    expect(balanceOf(s.couple)).toBe(0);
    expect(s.core.duoPlayed).toBe(2);
    expect(s.couple.names[s.couple.partner!]).toBe('Giulia');
  });
  it('gli accessori con la polvere si comprano solo se basta', () => {
    __setState(emptyState());
    expect(buyWear('round')).toBe(false);
    __setState({ ...getState(), core: { ...getState().core, dust: 100 } });
    expect(buyWear('round')).toBe(true);
    expect(getState().core.dust).toBe(20);
    expect(getState().core.wear.on.eyes).toBe('round');
    expect(hasWear(getState(), WEAR_BY_ID.get('cap')!)).toBe(true);
    expect(hasWear(getState(), WEAR_BY_ID.get('crown')!)).toBe(false);
  });
});

describe('riepilogo e archivio', () => {
  it('riassume la settimana', () => {
    const s: State = emptyState();
    s.days['2026-03-02'] = { water: 2500, goals: { steps: 9000 }, mood: 4 };
    s.days['2026-03-03'] = { water: 500, mood: 2 };
    s.money.push({ id: 'a', date: '2026-03-03', amount: 2000, kind: 'out', category: 'spesa' });
    s.money.push({ id: 'b', date: '2026-02-25', amount: 1000, kind: 'out', category: 'spesa' });
    const r = weekRecap(s, '2026-03-02');
    expect(r.water.goalDays).toBe(1);
    expect(r.steps.goalDays).toBe(1);
    expect(r.money.out).toBe(2000);
    expect(r.money.prevOut).toBe(1000);
    expect(r.money.top?.label).toBe('Spesa');
    expect(r.mood).toBe(3);
  });
  it('salva e rilegge abitudini, abbonamenti e spese divise', () => {
    const s = emptyState();
    s.habits.push(habit({}));
    s.subs.push({ id: 'n', name: 'Netflix', emoji: '🎬', color: '#e00', amount: 1399, cycle: 'month', next: '2026-01-10', day: 10, category: 'abbonamenti', alertDays: 3, autoTx: true });
    s.couple.items.push({ id: '1', date: '2026-01-01', desc: 'x', emoji: '🛒', amount: 100, paidBy: 'p', share: 50, at: 5 });
    const back = joinState(JSON.parse(JSON.stringify(splitState(s))));
    expect(back.habits).toHaveLength(1);
    expect(back.subs).toHaveLength(1);
    expect(back.couple.items).toHaveLength(1);
    expect(back.couple.me).toBe(s.couple.me);
    // Un archivio vecchio, senza le parti nuove, si apre con i valori vuoti.
    const old = joinState({ core: { name: 'A' } });
    expect(old.habits).toEqual([]);
    expect(old.couple.counted).toEqual([]);
    expect(old.core.wear.on).toEqual({});
  });
});
