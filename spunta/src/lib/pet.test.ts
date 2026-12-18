import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyState } from './types';
import { __setState, bathPet, claimPetGift, cuddlePet, feedPet, getState, playPet, saveTask, toggleTask } from './store';
import { bondLevel, newPet, petMood, petNeed, petNow, BOND_STEP } from './pet';
import { compose } from './pippo';

afterEach(() => vi.useRealTimers());
const at = (h: number) => new Date(2026, 11, 18, h).getTime();

describe('Pippo da accudire', () => {
  it('i bisogni calano col tempo, di notte la metà', () => {
    const p = { ...newPet(at(9)), food: 100, fun: 100, clean: 100 };
    const day = petNow(p, at(19)); // 10 ore di giorno
    expect(day.food).toBeCloseTo(60);
    expect(day.fun).toBeCloseTo(70);
    expect(day.clean).toBeCloseTo(80);
    const night = petNow({ ...p, at: new Date(2026, 11, 18, 23).getTime() }, new Date(2026, 11, 19, 7).getTime());
    expect(night.food).toBeCloseTo(84); // 8 ore di notte = 4 ore
    expect(petNow({ ...p, food: 5 }, at(19)).food).toBe(0);
  });
  it('umore e bisogno più urgente', () => {
    expect(petMood({ food: 80, fun: 70, clean: 90 })).toBe('happy');
    expect(petMood({ food: 20, fun: 90, clean: 90 })).toBe('sad');
    expect(petNeed({ food: 50, fun: 30, clean: 20 })).toBe('clean');
    expect(petNeed({ food: 50, fun: 40, clean: 60 })).toBe(null);
  });
  it('i semi arrivano con i punti esperienza e si spendono per la pappa', () => {
    vi.useFakeTimers();
    vi.setSystemTime(at(10));
    __setState(emptyState());
    saveTask({ title: 'Prova', difficulty: 'hard', repeat: { kind: 'none' }, emoji: '✅', category: 'casa' });
    const id = getState().tasks[0].id;
    toggleTask(id);
    const p = getState().core.pet!;
    expect(p.seeds).toBe(10 + Math.floor(getState().core.xp / 10));
    // Spunta e togli più volte: i semi non si moltiplicano.
    for (let i = 0; i < 5; i++) { toggleTask(id); toggleTask(id); }
    expect(getState().core.pet!.seeds).toBe(p.seeds);
    toggleTask(id);
    expect(getState().core.pet!.seeds).toBe(10);
    const st = emptyState();
    st.core.pet = { ...newPet(at(10)), food: 30, seeds: 3 };
    __setState(st);
    expect(feedPet('cookie')).toBe(false); // troppi semi
    expect(feedPet('apple')).toBe(true);
    expect(getState().core.pet!.food).toBe(55);
    expect(getState().core.pet!.seeds).toBe(1);
  });
  it('l’amicizia sale con le cure, con un tetto al giorno, e premia ogni livello', () => {
    vi.useFakeTimers();
    vi.setSystemTime(at(10));
    const st = emptyState();
    st.core.pet = { ...newPet(at(10)), seeds: 100, food: 0 };
    __setState(st);
    const b0 = getState().core.capsules.bronze;
    for (let i = 0; i < 10; i++) cuddlePet();
    expect(getState().core.pet!.bond).toBe(5); // massimo 5 coccole al giorno
    playPet(8);
    bathPet();
    for (let i = 0; i < 6; i++) feedPet('seeds');
    const bond = getState().core.pet!.bond;
    expect(bond).toBe(5 + 8 + 4 + 12);
    expect(getState().core.pet!.clean).toBe(100);
    vi.setSystemTime(new Date(2026, 11, 19, 10));
    playPet(8);
    playPet(8);
    expect(getState().core.pet!.bond).toBe(bond + 12);
    expect(bondLevel(getState().core.pet!.bond)).toBe(2);
    expect(getState().core.capsules.bronze).toBe(b0 + 1);
    expect(BOND_STEP).toBe(40);
  });
  it('regalo una volta al giorno solo se sta bene; Pippo chiede aiuto quando serve', () => {
    vi.useFakeTimers();
    vi.setSystemTime(at(10));
    const st = emptyState();
    st.core.pet = { ...newPet(at(10)), food: 40 };
    __setState(st);
    expect(claimPetGift()).toBe(null);
    const m = compose(getState(), [], new Set(), undefined, undefined, () => 0.99, new Date(at(10)));
    expect(['pet', 'fact', 'tasks', 'water', 'goal', 'habit']).toContain(m.kind);
    st.core.pet = { ...newPet(at(10)), food: 90, fun: 90, clean: 90 };
    __setState(st);
    const d0 = getState().core.dust;
    expect(claimPetGift()).not.toBe(null);
    expect(getState().core.dust).toBeGreaterThan(d0);
    expect(claimPetGift()).toBe(null);
  });
});
