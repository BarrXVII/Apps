import { describe, expect, it } from 'vitest';
import { alarmAt, dueAlarms, nextDate, shortcutText, tasksICS } from './remind';
import { monthGrid, tasksOnDate } from './tasks';
import type { Task } from './types';

const base = (p: Partial<Task>): Task => ({ id: 'a1', title: 'Dentista', emoji: '🦷', difficulty: 'easy', category: 'salute', repeat: { kind: 'none' }, createdAt: '2026-12-01', doneDates: [], ...p });

describe('promemoria', () => {
  it('evento con orario e avviso 15 minuti prima', () => {
    const ics = tasksICS([base({ due: '2026-12-20', time: '10:30', remind: 15 })]);
    expect(ics).toContain('DTSTART:20261220T103000');
    expect(ics).toContain('TRIGGER:-PT15M');
    expect(ics).toContain('SUMMARY:🦷 Dentista');
    expect(ics).not.toContain('RRULE');
  });
  it('tutto il giorno: avviso alle 9 (o il giorno prima)', () => {
    expect(tasksICS([base({ due: '2026-12-20', remind: 0 })])).toContain('DTSTART;VALUE=DATE:20261220');
    expect(tasksICS([base({ due: '2026-12-20', remind: 0 })])).toContain('TRIGGER:PT540M');
    expect(tasksICS([base({ due: '2026-12-20', remind: 1440 })])).toContain('TRIGGER:-PT900M');
  });
  it('le cose che si ripetono diventano eventi ripetuti', () => {
    const ics = tasksICS([base({ repeat: { kind: 'weekly', days: [4, 0] }, time: '08:00', remind: 0 })]);
    expect(ics).toContain('RRULE:FREQ=WEEKLY;BYDAY=MO,FR');
    expect(tasksICS([base({ repeat: { kind: 'daily' }, time: '08:00', remind: 0 })])).toContain('RRULE:FREQ=DAILY');
  });
  it('prossima data e ora dell’avviso', () => {
    // 18/12/2026 è venerdì
    expect(nextDate(base({ repeat: { kind: 'weekly', days: [0] } }), '2026-12-18')).toBe('2026-12-21');
    const at = alarmAt(base({ due: '2026-12-20', time: '10:30', remind: 60 }))!;
    expect([at.getDate(), at.getHours(), at.getMinutes()]).toEqual([20, 9, 30]);
    expect(shortcutText(base({ due: '2026-12-20', time: '10:30', remind: 0 }))).toBe('🦷 Dentista\n2026-12-20 10:30');
  });
  it('avvisi in app: solo quelli appena scattati e non fatti', () => {
    const now = new Date();
    const d = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const past = new Date(now.getTime() - 5 * 60_000);
    const time = `${String(past.getHours()).padStart(2, '0')}:${String(past.getMinutes()).padStart(2, '0')}`;
    if (past.getDate() !== now.getDate()) return; // a cavallo della mezzanotte
    expect(dueAlarms([base({ due: d, time, remind: 0 })], now)).toHaveLength(1);
    expect(dueAlarms([base({ due: d, time, remind: 0, doneDates: [d] })], now)).toHaveLength(0);
    expect(dueAlarms([base({ due: d, time })], now)).toHaveLength(0);
  });
});

describe('calendario', () => {
  it('griglia del mese da lunedì', () => {
    const g = monthGrid('2026-12'); // 1/12/2026 è martedì
    expect(g[0]).toBeNull();
    expect(g[1]).toBe('2026-12-01');
    expect(g.length % 7).toBe(0);
    expect(g.filter(Boolean)).toHaveLength(31);
  });
  it('cose di un giorno', () => {
    const tasks = [base({ id: 'x', due: '2026-12-20' }), base({ id: 'y' }), base({ id: 'z', repeat: { kind: 'weekly', days: [6] } })];
    expect(tasksOnDate(tasks, '2026-12-20').map((t) => t.id).sort()).toEqual(['x', 'z']);
    expect(tasksOnDate(tasks, '2026-12-19').map((t) => t.id)).toEqual([]);
  });
});
