import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyState } from './types';
import { __setState, claimScratch, finishRun, forgetWord, getState, saveTask, scratchToday, teachWord, toggleTask } from './store';
import { drawPrize, parrot, RUN_SEEDS_DAY, runSeedsKept, scratchUnlocked, tryWord, wordCap } from './fun';
import { briefLines, greeting } from './brief';
import { compose } from './pippo';
import { BOND_STEP } from './pet';

afterEach(() => vi.useRealTimers());
const at = (h: number) => new Date(2026, 11, 18, h);
const fresh = () => {
  vi.useFakeTimers();
  vi.setSystemTime(at(10));
  __setState(emptyState());
};

describe('Pippo impara le parole', () => {
  it('la dice un pezzo alla volta e poi intera', () => {
    expect(tryWord('Giulia', 1)).toBe('Gi…');
    expect(tryWord('Giulia', 2)).toBe('Giul…');
    expect(tryWord('Giulia', 3)).toBe('Giulia!');
    expect(parrot('Ciao', () => 0)).toContain('Ciao');
  });
  it('ne ricorda 3, poi una in più per livello di amicizia; niente doppioni', () => {
    fresh();
    expect(teachWord('Ciao')).toBe(true);
    expect(teachWord(' ciao ')).toBe(false);
    expect(teachWord('Giulia')).toBe(true);
    expect(teachWord('Ti amo')).toBe(true);
    expect(teachWord('Pizza')).toBe(false);
    const p = getState().core.pet!;
    expect(wordCap({ ...p, bond: BOND_STEP * 2 })).toBe(5);
    forgetWord('Ciao');
    expect(getState().core.pet!.words).toEqual(['Giulia', 'Ti amo']);
  });
  it('Pippo ripete dalla barra le parole imparate', () => {
    fresh();
    teachWord('Giulia');
    const s = getState();
    const kinds = new Set(Array.from({ length: 80 }, (_, i) => compose(s, [], new Set(), undefined, undefined, () => ((i * 37) % 100) / 100, at(10)).kind));
    expect(kinds.has('word')).toBe(true);
  });
});

describe('Pippo Run', () => {
  it('semi con un tetto al giorno, record e punti esperienza', () => {
    fresh();
    const a = finishRun(100, 10);
    expect(a).toMatchObject({ record: false, seeds: 10, xp: 5 });
    const b = finishRun(250, 10);
    expect(b.record).toBe(true);
    expect(b.seeds).toBe(RUN_SEEDS_DAY - 10);
    expect(getState().core.run!.best).toBe(250);
    expect(getState().core.dust).toBe(10);
    expect(runSeedsKept(getState().core.run, '2026-12-19', 8)).toBe(8);
  });
});

describe('Gratta e vinci', () => {
  it('si sblocca facendo una cosa e si riscuote una volta sola', () => {
    fresh();
    scratchToday();
    expect(claimScratch()).toBe(null);
    saveTask({ title: 'Prova', difficulty: 'easy', repeat: { kind: 'none' }, emoji: '✅', category: 'casa' });
    toggleTask(getState().tasks[0].id);
    expect(scratchUnlocked(getState(), '2026-12-18')).toBe(true);
    const prize = getState().core.scratch!.prize;
    expect(claimScratch()).toEqual(prize);
    expect(claimScratch()).toBe(null);
    expect(getState().core.scratched).toBe(1);
  });
  it('i premi: soprattutto polvere e semi, capsule rare', () => {
    let seq = 0;
    const r = () => [0.001, 0.02, 0.08, 0.2, 0.4, 0.4, 0.9, 0.9][seq++ % 8];
    expect(drawPrize(r)).toEqual({ kind: 'capsule', c: 'diamond' });
    expect(drawPrize(r)).toEqual({ kind: 'capsule', c: 'gold' });
    expect(drawPrize(r)).toEqual({ kind: 'capsule', c: 'silver' });
    expect(drawPrize(r)).toEqual({ kind: 'capsule', c: 'bronze' });
    expect(drawPrize(r).kind).toBe('seeds');
    expect(drawPrize(r).kind).toBe('dust');
  });
});

describe('Oggi in 10 secondi', () => {
  it('saluta e riassume la giornata', () => {
    fresh();
    expect(greeting('Giulia', '2026-12-18', 9)).toEqual({ hi: 'Buongiorno, Giulia!', date: 'venerdì 18 dicembre' });
    expect(greeting('', '2026-12-18', 20).hi).toBe('Buonasera!');
    saveTask({ title: 'Spesa', difficulty: 'easy', repeat: { kind: 'none' }, emoji: '🛒', category: 'casa' });
    const lines = briefLines(getState(), '2026-12-18', at(10));
    expect(lines[0].text).toContain('«Spesa»');
    expect(lines.map((l) => l.id)).toContain('goals');
    expect(lines.find((l) => l.id === 'scratch')!.text).toContain('sblocchi');
  });
});
