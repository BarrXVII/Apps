import { describe, expect, it } from 'vitest';
import { bedtimesFor, wakeTimesFrom } from './sleep';
import { expiryLabel, findDates, foodFromOFF, guessFood, isBestBefore } from './pantry';
import { dueLabel, dueLevel, maintDue, maintICS, nextDue } from './maint';
import { emptyState, type Maint } from './types';
import { __setState, doneMaint, getState, saveFood, saveMaint, throwFood, useFood } from './store';

const REF = '2026-12-18';
const first = (t: string) => findDates(t, REF)[0]?.date;

describe('date lette dalle foto', () => {
  it('formati comuni', () => {
    expect(first('DA CONSUMARSI ENTRO IL: 12/03/2027 L2345B')).toBe('2027-03-12');
    expect(first('TMC: 30.06.27')).toBe('2027-06-30');
    expect(first('exp 05-01-2027')).toBe('2027-01-05');
    expect(first('12 GEN 2027')).toBe('2027-01-12');
    expect(first('best before 03 MAR 27')).toBe('2027-03-03');
    expect(first('Preferibilmente entro fine 06/2027')).toBe('2027-06-30');
    expect(first('scad 120327')).toBe('2027-03-12');
    expect(first('2027-04-01')).toBe('2027-04-01');
  });
  it('corregge O e l lette male', () => {
    expect(first('entro l2/O3/2O27')).toBe('2027-03-12');
  });
  it('preferisce la data vicina alla parola "scadenza"', () => {
    expect(first('prodotto il 01/10/2026 lotto 4 - da consumarsi entro 15/01/2027')).toBe('2027-01-15');
  });
  it('ignora date impossibili', () => {
    expect(findDates('31/02/2027 99/99/99 tel 0123 456789', REF)).toEqual([]);
  });
  it('tipo di scadenza e prodotto', () => {
    expect(isBestBefore('Da consumarsi preferibilmente entro')).toBe(true);
    expect(isBestBefore('Da consumarsi entro')).toBe(false);
    expect(guessFood('Latte intero')).toEqual({ emoji: '🥛', place: 'frigo' });
    expect(guessFood('Yogurt greco')).toEqual({ emoji: '🥣', place: 'frigo' });
    const p = foodFromOFF({ status: 1, product: { product_name: 'Acqua naturale', brands: 'Levissima, Sanpellegrino', categories_tags: ['en:waters'] } });
    expect(p).toMatchObject({ name: 'Acqua naturale', brand: 'Levissima', emoji: '💧', place: 'bevande' });
    expect(foodFromOFF({ status: 0 })).toBeNull();
    expect(expiryLabel({ expires: '2026-12-19' }, REF)).toBe('Scade domani');
    expect(expiryLabel({ expires: '2026-12-15' }, REF)).toBe('Scaduto da 3 giorni');
  });
  it('usato e buttato', () => {
    __setState(emptyState());
    const x = saveFood({ name: 'Mozzarella', emoji: '🧀', place: 'frigo', expires: '2099-01-01', qty: 2 });
    useFood(x.id);
    expect(getState().pantry[0].qty).toBe(1);
    throwFood(x.id);
    expect(getState().pantry).toHaveLength(0);
    expect(getState().core.food).toEqual({ used: 1, wasted: 1 });
  });
});

describe('manutenzioni', () => {
  const m = (p: Partial<Maint>): Maint => ({ id: 'm', name: 'Bollo', emoji: '💶', cat: 'auto', due: '2027-01-10', remind: 14, history: [], createdAt: REF, ...p });
  it('prossima scadenza', () => {
    expect(nextDue(m({ every: { n: 1, unit: 'anni' } }), '2027-01-05')).toBe('2028-01-10');
    expect(nextDue(m({ every: { n: 6, unit: 'mesi' } }), '2027-02-01')).toBe('2027-08-01');
    expect(nextDue(m({ due: '2027-08-31', every: { n: 6, unit: 'mesi' } }), '2027-08-01')).toBe('2028-02-29');
    expect(nextDue(m({}), '2027-01-05')).toBeNull();
  });
  it('avvisi', () => {
    expect(dueLevel(m({}), REF)).toBe('ok');
    expect(dueLevel(m({ remind: 30 }), REF)).toBe('now');
    expect(dueLevel(m({ due: '2026-12-01' }), REF)).toBe('late');
    expect(maintDue([m({ remind: 30 }), m({ id: 'x' })], REF)).toHaveLength(1);
    expect(dueLabel(m({}), REF)).toBe('Tra 23 giorni');
    const ics = maintICS(m({ every: { n: 2, unit: 'anni' } }));
    expect(ics).toContain('RRULE:FREQ=YEARLY;INTERVAL=2');
    expect(ics).toContain('TRIGGER:-P13DT15H');
  });
  it('fatta: storico, nuova scadenza e uscita', () => {
    __setState(emptyState());
    const b0 = getState().core.capsules.bronze;
    const x = saveMaint({ name: 'Revisione', emoji: '🔧', cat: 'auto', due: '2099-05-01', remind: 30, every: { n: 2, unit: 'anni' } });
    doneMaint(x.id, 7900);
    const s = getState();
    expect(s.maint[0].due).toBe('2101-05-01');
    expect(s.maint[0].history).toHaveLength(1);
    expect(s.money[0]).toMatchObject({ amount: 7900, kind: 'out', category: 'trasporti' });
    expect(s.core.capsules.bronze).toBe(b0 + 1);
  });
});

import { buyWish, deleteJar, moveSavings, saveJar, saveWish, skipWish, savedTotal } from './store';
describe('salvadanai e desideri', () => {
  it('più salvadanai: soldi separati, eliminando tornano nel principale', () => {
    __setState(emptyState());
    const j = saveJar({ name: 'Vacanza', emoji: '✈️', colors: ['#000', '#fff'], goal: { name: 'Vacanza', amount: 10000 } });
    moveSavings(2000);
    moveSavings(5000, j.id);
    expect(getState().core.jars![0].balance).toBe(5000);
    expect(savedTotal(getState())).toBe(7000);
    moveSavings(6000, j.id);
    expect(getState().core.jars![0].goal!.reached).toBe(true);
    deleteJar(j.id);
    expect(getState().core.savings.balance).toBe(13000);
  });
  it('desideri: rinuncia nel salvadanaio, acquisto tra le uscite', () => {
    __setState(emptyState());
    const a = saveWish({ name: 'Cuffie', emoji: '🎧', price: 8900 });
    skipWish(a.id);
    expect(getState().core.savings.balance).toBe(8900);
    expect(getState().wishes[0].status).toBe('skipped');
    const b = saveWish({ name: 'Scarpe', emoji: '👟', price: 6000, wait: 0 });
    buyWish(b.id);
    expect(getState().money.at(-1)).toMatchObject({ amount: 6000, kind: 'out', category: 'shopping' });
  });
});

describe('ciclo del sonno', () => {
  it('orari a fine ciclo', () => {
    expect(bedtimesFor('07:00').map((o) => o.time)).toEqual(['21:45', '23:15', '00:45']);
    expect(wakeTimesFrom('23:30').map((o) => o.time)).toEqual(['08:45', '07:15', '05:45']);
  });
});
