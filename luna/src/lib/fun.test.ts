import { describe, expect, it } from 'vitest';
import { QUIZ, WORDS, moonPhase, scoreGuess, streak, wordOfDay } from './fun';

describe('svago', () => {
  it('confronta le parole gestendo le lettere ripetute', () => {
    expect(scoreGuess('MAMMA', 'MANGO')).toEqual(['hit', 'hit', 'miss', 'miss', 'miss']);
    expect(scoreGuess('CALMA', 'MAGIA')).toEqual(['miss', 'hit', 'miss', 'near', 'hit']);
    expect(scoreGuess('SONNO', 'SONNO')).toEqual(Array(5).fill('hit'));
  });
  it('ha parole di 5 lettere senza doppioni e una parola per ogni giorno', () => {
    expect(WORDS.length).toBeGreaterThan(80);
    expect(WORDS.every((w) => /^[A-Z]{5}$/.test(w))).toBe(true);
    expect(new Set(WORDS).size).toBe(WORDS.length);
    expect(wordOfDay('2026-12-18')).not.toBe(wordOfDay('2026-12-19'));
  });
  it('calcola la fase della luna', () => {
    expect(moonPhase(new Date(Date.UTC(2024, 3, 23, 23, 49))).name).toBe('Luna piena');
    expect(moonPhase(new Date(Date.UTC(2024, 3, 8, 18, 21))).name).toBe('Luna nuova');
  });
  it('conta le serie di giorni', () => {
    const days = new Set(['2026-12-16', '2026-12-17', '2026-12-18']);
    expect(streak((d) => days.has(d), '2026-12-18')).toBe(3);
    expect(streak((d) => days.has(d), '2026-12-19')).toBe(3);
    expect(streak((d) => days.has(d), '2026-12-21')).toBe(0);
  });
  it('ha domande del quiz valide', () => {
    expect(QUIZ.length).toBeGreaterThanOrEqual(40);
    for (const q of QUIZ) expect(q.answer).toBeLessThan(q.options.length);
  });
});
