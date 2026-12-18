import { describe, expect, it } from 'vitest';
import { countdown, guessItem, isFull, nightsOf, suggestChecks, suggestItems, tripICS, tripReward } from './trips';
import { emptyState } from './types';
import { __setState, addPackItem, getState, reuseTrip, saveTrip, togglePack, unpackAll } from './store';

describe('valigia', () => {
  it('lista suggerita: niente doppioni e quantità secondo le notti', () => {
    const items = suggestItems(['mare', 'montagna'], 'aereo', 4);
    const names = items.map((i) => i.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names).toContain('Costume');
    expect(names).toContain('Carta d’imbarco');
    expect(items.find((i) => i.name === 'Mutande')!.qty).toBe(5);
    expect(suggestChecks('aereo')[0].text).toBe('Fai il check-in online');
    expect(nightsOf({ from: '2026-12-20', to: '2026-12-27' })).toBe(7);
  });
  it('indovina emoji e categoria', () => {
    expect(guessItem('Caricatore del Kindle')).toEqual({ emoji: '🔌', cat: 'tech' });
    expect(guessItem('Cose strane')).toEqual({ emoji: '📦', cat: 'extra' });
  });
  it('quando c’è tutto si chiude e dà la capsula una volta sola', () => {
    __setState(emptyState());
    const t = saveTrip({ dest: 'Roma', items: suggestItems([], 'treno', 2) });
    const n = t.items.length;
    expect(tripReward(t)).toBe(n >= 25 ? 'gold' : 'silver');
    let closed = false;
    for (const it of t.items) closed = togglePack(t.id, it.id);
    expect(closed).toBe(true);
    const after = getState();
    expect(isFull(after.trips[0])).toBe(true);
    expect(after.core.capsules[tripReward(t)]).toBe(1);
    // Disfa e rifà: nessuna seconda capsula.
    unpackAll(t.id);
    for (const it of t.items) togglePack(t.id, it.id);
    expect(getState().core.capsules[tripReward(t)]).toBe(1);
    // Un oggetto nuovo riapre la valigia.
    addPackItem(t.id, { name: 'Ombrello', emoji: '☂️', cat: 'extra' });
    expect(isFull(getState().trips[0])).toBe(false);
  });
  it('riusa la lista e calendario', () => {
    __setState(emptyState());
    const t = saveTrip({ dest: 'Parigi', from: '2026-12-20', to: '2026-12-22', items: suggestItems(['citta'], 'aereo', 2) });
    togglePack(t.id, t.items[0].id);
    const copy = reuseTrip(t.id)!;
    expect(copy.items.length).toBe(t.items.length);
    expect(copy.items.every((i) => !i.packed)).toBe(true);
    const ics = tripICS(t);
    expect(ics).toContain('DTSTART;VALUE=DATE:20261220');
    expect(ics).toContain('DTEND;VALUE=DATE:20261223');
    expect(ics).toContain('TRIGGER:-PT6H');
    expect(countdown(t, '2026-12-18')).toBe('Mancano 2 giorni');
    expect(countdown(t, '2026-12-21')).toBe('In viaggio 🌴');
  });
});
