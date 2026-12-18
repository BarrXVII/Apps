import { describe, expect, it } from 'vitest';
import { payloadOf } from './couple';
import { emptyCouple, emptyState, type State } from './types';
import { __setState, answerTrade, buyDecor, cancelTrade, collSummary, getState, placeOnShelf, proposeTrade, receiveSync } from './store';
import { DECOR_BY_ID, hasDecor, houseOf } from './house';
import { ITEMS } from './catalog';

const [X, Y, Z] = [ITEMS[0].id, ITEMS[1].id, ITEMS[2].id];
function person(me: string, other: string, owned: Record<string, number>): State {
  const s = emptyState();
  s.couple = { ...emptyCouple(), me, partner: other, names: { [other]: other.toUpperCase() } };
  for (const [k, n] of Object.entries(owned)) s.core.owned[k] = { count: n, shiny: 0, first: '2026-01-01' };
  return s;
}
/** Passa da un telefono all'altro mandando il suo stato. */
function send(from: State, to: State): State {
  const p = payloadOf(from.couple, from.couple.me, collSummary(from));
  __setState(to);
  receiveSync(p);
  return getState();
}

describe('scambi di doppioni', () => {
  it('scambio accettato: ognuno riceve il pezzo una volta sola', () => {
    __setState(person('a', 'b', { [X]: 3 }));
    expect(proposeTrade([X], [Y])).toBe(true);
    let a = getState();
    expect(a.core.owned[X].count).toBe(2); // messo da parte
    let b = send(a, person('b', 'a', { [Y]: 2 }));
    expect(b.couple.partnerColl?.extra).toContain(X);
    const id = b.couple.trades![0].id;
    expect(answerTrade(id, true)).toBe('ok');
    b = getState();
    expect(b.core.owned[Y].count).toBe(1);
    expect(b.core.owned[X].count).toBe(1);
    a = send(b, a);
    expect(a.core.owned[Y].count).toBe(1);
    expect(a.core.tradesDone).toBe(1);
    // Lo stesso aggiornamento arriva di nuovo: niente doppio pezzo.
    a = send(b, a);
    expect(a.core.owned[Y].count).toBe(1);
    expect(a.core.owned[X].count).toBe(2);
  });
  it('non si può dare un pezzo che si ha una volta sola, né accettare senza doppioni', () => {
    __setState(person('a', 'b', { [X]: 1 }));
    expect(proposeTrade([X], [])).toBe(false);
    __setState(person('a', 'b', { [X]: 2 }));
    proposeTrade([X], [Z]);
    const b = send(getState(), person('b', 'a', { [Z]: 1 }));
    expect(answerTrade(b.couple.trades![0].id, true)).toBe('missing');
  });
  it('rifiutato o ritirato: i doppioni tornano', () => {
    __setState(person('a', 'b', { [X]: 2 }));
    proposeTrade([X], []);
    let a = getState();
    const b = send(a, person('b', 'a', {}));
    answerTrade(b.couple.trades![0].id, false);
    a = send(getState(), a);
    expect(a.core.owned[X].count).toBe(2);
    proposeTrade([X], []);
    expect(getState().core.owned[X].count).toBe(1);
    cancelTrade(getState().couple.trades![0].id);
    expect(getState().core.owned[X].count).toBe(2);
  });
  it('un regalo accettato arriva all’altra persona', () => {
    __setState(person('a', 'b', { [X]: 2 }));
    proposeTrade([X], []);
    const b = send(getState(), person('b', 'a', {}));
    answerTrade(b.couple.trades![0].id, true);
    expect(getState().core.owned[X].count).toBe(1);
  });
});

describe('casetta di Pippo', () => {
  it('compra gli arredi con la polvere e mette i pezzi sulla mensola', () => {
    const s = emptyState();
    s.core.dust = 70;
    __setState(s);
    const clock = DECOR_BY_ID.get('a-clock')!;
    expect(hasDecor(getState(), clock)).toBe(false);
    expect(buyDecor('w-night')).toBe(false); // troppo cara
    expect(buyDecor('a-clock')).toBe(true);
    expect(getState().core.dust).toBe(20);
    expect(hasDecor(getState(), clock)).toBe(true);
    expect(buyDecor('a-clock')).toBe(false); // già tua
    placeOnShelf(2, X);
    expect(getState().core.house?.shelf).toEqual([null, null, X]);
    expect(houseOf(getState()).wall).toBe('w-cream');
  });
});
