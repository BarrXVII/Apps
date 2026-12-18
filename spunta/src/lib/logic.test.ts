import { describe, expect, it } from 'vitest';
import { ITEMS, SETS } from './catalog';
import { CAPSULES, levelOf, ODDS, openCapsule, rollRarity } from './rewards';
import { applyRecurring, crossedThresholds, limitStatus, parseAmount, pctWith, report } from './money';
import { compose } from './pippo';
import { parseFeatured } from './feed';
import { FACTS } from './facts';
import { __resetWalk, distance, getWalk, judge, startWalk, stopWalk } from './walk';
import { streakOf, tasksForDay } from './tasks';
import { joinState, splitState } from './storage';
import { betterThan, mergeSnapshots, summarize, weigh, type Snapshot } from './backup';
import { emptyState, type Task } from './types';
import { __setState, getState, openOne, toggleTask, saveTask, addWater, addGoal, setGoal, checkLimitRewards, moveSavings, setSavingsGoal, goalValue, saveGoalDef } from './store';

const task = (p: Partial<Task>): Task => ({ id: 'x', title: 't', emoji: '✅', difficulty: 'easy', category: 'casa', repeat: { kind: 'none' }, createdAt: '2026-01-01', doneDates: [], ...p });

describe('catalogo', () => {
  it('ha 20 serie da 15 pezzi con id unici', () => {
    expect(SETS.length).toBe(20);
    expect(ITEMS.length).toBe(300);
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(300);
  });
  it('le probabilità di ogni capsula sommano 100', () => {
    for (const c of CAPSULES) expect(Object.values(ODDS[c]).reduce((a, b) => a + b, 0)).toBe(100);
  });
});

describe('capsule', () => {
  it('bronzo non dà mai epici o leggendari, diamante mai comuni', () => {
    for (let r = 0; r < 1; r += 0.001) {
      expect(['epic', 'legendary']).not.toContain(rollRarity('bronze', r));
      expect(rollRarity('diamond', r)).not.toBe('common');
    }
  });
  it('preferisce i pezzi mancanti e calcola i doppioni', () => {
    const s = emptyState();
    const commons = ITEMS.filter((i) => i.rarity === 'common');
    for (const i of commons.slice(1)) s.core.owned[i.id] = { count: 1, shiny: 0, first: '2026-01-01' };
    let missing = 0;
    for (let k = 0; k < 2000; k++) {
      const p = openCapsule(s.core, 'bronze');
      if (p.item.id === commons[0].id) missing++;
      if (p.item.rarity === 'common' && p.item.id !== commons[0].id && !p.shiny) expect(p.duplicate).toBe(true);
    }
    // 1 mancante con peso 3 contro 95 con peso 1 → ~3% dei comuni (~2% del totale)
    expect(missing).toBeGreaterThan(10);
  });
});

describe('livelli', () => {
  it('cresce con gli XP', () => {
    expect(levelOf(0).level).toBe(1);
    expect(levelOf(100).level).toBe(2);
    expect(levelOf(99).level).toBe(1);
    expect(levelOf(5000).level).toBeGreaterThan(8);
  });
});

describe('cose da fare', () => {
  it('ripetute e serie', () => {
    const t = task({ repeat: { kind: 'weekly', days: [0, 2, 4] }, doneDates: ['2026-12-14', '2026-12-16'] });
    // 2026-12-14 è lunedì
    expect(tasksForDay([t], '2026-12-15')).toHaveLength(0);
    expect(tasksForDay([t], '2026-12-18')).toHaveLength(1);
    expect(streakOf(t, '2026-12-18')).toBe(2);
    expect(streakOf(t, '2026-12-17')).toBe(2);
  });
  it('una volta: compare dalla scadenza, poi solo il giorno in cui è fatta', () => {
    const t = task({ due: '2026-12-20' });
    expect(tasksForDay([t], '2026-12-18')).toHaveLength(0);
    expect(tasksForDay([t], '2026-12-21')).toHaveLength(1);
    const done = { ...t, doneDates: ['2026-12-21'] };
    expect(tasksForDay([done], '2026-12-22')).toHaveLength(0);
  });
});

describe('soldi', () => {
  it('legge gli importi', () => {
    expect(parseAmount('12,50')).toBe(1250);
    expect(parseAmount('1.250,00')).toBe(125000);
    expect(parseAmount('3')).toBe(300);
    expect(parseAmount('abc')).toBeNull();
    expect(parseAmount('0')).toBeNull();
  });
  it('resoconto settimanale, mensile e annuale', () => {
    const tx = [
      { id: '1', date: '2026-12-14', amount: 1000, kind: 'out' as const, category: 'spesa' },
      { id: '2', date: '2026-12-16', amount: 500, kind: 'out' as const, category: 'svago' },
      { id: '3', date: '2026-12-01', amount: 200000, kind: 'in' as const, category: 'stipendio' },
      { id: '4', date: '2026-11-10', amount: 3000, kind: 'out' as const, category: 'spesa' },
    ];
    const w = report(tx, 'week', '2026-12-18');
    expect(w.expense).toBe(1500);
    expect(w.series).toHaveLength(7);
    expect(w.series[0].expense).toBe(1000);
    const m = report(tx, 'month', '2026-12-18');
    expect(m.income).toBe(200000);
    expect(m.balance).toBe(198500);
    expect(m.prev.expense).toBe(3000);
    expect(m.byCat[0].id).toBe('spesa');
    const y = report(tx, 'year', '2026-12-18');
    expect(y.series).toHaveLength(12);
    expect(y.series[10].expense).toBe(3000);
    expect(y.expense).toBe(4500);
  });
  it('aggiunge i ricorrenti una sola volta per mese', () => {
    const s = emptyState();
    s.recurring.push({ id: 'r', kind: 'out', amount: 50000, category: 'casa', day: 5, from: '2026-10' });
    expect(applyRecurring(s, '2026-12-04')).toBe(2); // ottobre e novembre; dicembre non ancora
    expect(applyRecurring(s, '2026-12-04')).toBe(0);
    expect(applyRecurring(s, '2026-12-05')).toBe(1);
    expect(s.money.map((t) => t.date)).toEqual(['2026-10-05', '2026-11-05', '2026-12-05']);
  });
});

describe('archivio', () => {
  it('divide e ricompone lo stato', () => {
    const s = emptyState();
    s.days['2025-12-31'] = { water: 500 };
    s.days['2026-01-01'] = { water: 750, mood: 4 };
    s.money.push({ id: 'a', date: '2025-05-01', amount: 1, kind: 'in', category: 'x' });
    const docs = splitState(s);
    expect(Object.keys(docs).sort()).toEqual(['core', 'couple', 'days-2025', 'days-2026', 'habits', 'maint', 'money-2025', 'pantry', 'recurring', 'subs', 'tasks', 'trips', 'wishes']);
    expect(joinState(JSON.parse(JSON.stringify(docs)))).toEqual(s);
  });
});

describe('premi', () => {
  it('spuntare dà una capsula e toglierla la riprende', () => {
    __setState(emptyState());
    saveTask({ title: 'Lavatrice', difficulty: 'hard', repeat: { kind: 'none' }, emoji: '🧺', category: 'casa' });
    const id = getState().tasks[0].id;
    toggleTask(id, '2026-12-18');
    expect(getState().core.capsules.gold).toBe(1);
    expect(getState().core.xp).toBe(50);
    toggleTask(id, '2026-12-18');
    expect(getState().core.capsules.gold).toBe(0);
    expect(getState().core.xp).toBe(0);
  });
  it('ogni cosa da fare nuova ha un id diverso', () => {
    __setState(emptyState());
    saveTask({ id: undefined, title: 'A', difficulty: 'easy', repeat: { kind: 'none' }, emoji: '✅', category: 'casa' });
    saveTask({ id: undefined, title: 'B', difficulty: 'easy', repeat: { kind: 'none' }, emoji: '✅', category: 'casa' });
    const [a, b] = getState().tasks;
    expect(a.id).toBeTruthy();
    expect(a.id).not.toBe(b.id);
    toggleTask(a.id, '2026-12-18');
    toggleTask(b.id, '2026-12-18');
    expect(getState().tasks.every((t) => t.doneDates.length === 1)).toBe(true);
  });
  it('l’obiettivo acqua dà la capsula una volta sola', () => {
    __setState(emptyState());
    const before = getState().core.capsules.bronze;
    for (let i = 0; i < 12; i++) addWater(250, '2026-12-18');
    expect(getState().core.capsules.bronze).toBe(before + 1);
  });
  it('apre una capsula e aggiunge il pezzo', () => {
    __setState(emptyState());
    const p = openOne('bronze')!;
    const o = getState().core.owned[p.item.id];
    expect(p.shiny ? o.shiny : o.count).toBe(1);
    expect(getState().core.capsules.bronze).toBe(0);
    expect(openOne('bronze')).toBeNull();
  });
  it('obiettivi: capsula una volta al giorno e argento con tutti gli obiettivi', () => {
    __setState(emptyState());
    const b0 = getState().core.capsules.bronze;
    setGoal('steps', 9000, '2026-12-18');
    expect(getState().core.capsules.bronze).toBe(b0 + 1);
    setGoal('steps', 0, '2026-12-18');
    setGoal('steps', 9500, '2026-12-18');
    expect(getState().core.capsules.bronze).toBe(b0 + 1);
    for (let i = 0; i < 5; i++) addGoal('fruit', 1, '2026-12-18');
    expect(getState().days['2026-12-18'].goals!.fruit).toBe(5);
    const bonus = () => getState().core.bonuses['2026-12-18'] ?? [];
    setGoal('read', 20, '2026-12-18');
    setGoal('move', 30, '2026-12-18');
    expect(bonus()).not.toContain('all-goals'); // manca l'acqua
    for (let i = 0; i < 8; i++) addWater(250, '2026-12-18');
    expect(bonus()).toContain('all-goals');
  });
});

describe('aggiornamento', () => {
  it('chi aveva la versione senza obiettivi li riceve', () => {
    const old = splitState(emptyState()) as Record<string, any>;
    delete old.core.goals;
    const s = joinState(JSON.parse(JSON.stringify(old)));
    expect(s.core.goals.find((g) => g.id === 'steps')?.on).toBe(true);
    expect(s.core.goals.filter((g) => g.on).length).toBeGreaterThanOrEqual(4);
  });
  it('chi aveva 2 obiettivi attivi passa a 4, una volta sola', () => {
    const old = splitState(emptyState()) as Record<string, any>;
    old.core.goals = old.core.goals.map((g: any) => ({ ...g, on: g.id === 'steps' || g.id === 'fruit' }));
    delete old.core.goalsV;
    const s = joinState(JSON.parse(JSON.stringify(old)));
    expect(s.core.goals.filter((g) => g.on).map((g) => g.id)).toEqual(['steps', 'fruit', 'read', 'move']);
    // Se poi l'utente ne spegne uno, resta spento.
    s.core.goals.find((g) => g.id === 'move')!.on = false;
    const again = joinState(JSON.parse(JSON.stringify(splitState(s))));
    expect(again.core.goals.find((g) => g.id === 'move')!.on).toBe(false);
  });
  it('una nuova installazione parte con 4 obiettivi', () => {
    expect(emptyState().core.goals.filter((g) => g.on).length).toBe(4);
  });
});

describe('copie di sicurezza', () => {
  const rich = () => {
    const s = emptyState();
    s.core.onboarded = true;
    s.core.name = 'Giulia';
    for (let i = 0; i < 10; i++) s.tasks.push(task({ id: `t${i}`, doneDates: ['2026-12-01', '2026-12-02'] }));
    for (let i = 1; i <= 9; i++) s.days[`2026-12-0${i}`] = { water: 500 };
    return s;
  };
  const snap = (s: ReturnType<typeof emptyState>, day: string, savedAt: number): Snapshot => ({ day, savedAt, weight: weigh(s), summary: summarize(s), state: s });

  it('uno stato vuoto o non iniziato non pesa niente', () => {
    expect(weigh(emptyState())).toBe(0);
    expect(weigh(rich())).toBeGreaterThan(30);
  });
  it('una partenza vuota non cancella mai la copia più ricca', () => {
    let list: Snapshot[] = [snap(rich(), '2026-12-10', 1)].map((x) => ({ ...x, best: true }));
    list = mergeSnapshots(list, snap(rich(), '2026-12-10', 1));
    const fresh = emptyState();
    fresh.core.onboarded = true;
    fresh.tasks.push(task({ id: 'n' }));
    // Tanti giorni di uso "da capo": le copie giornaliere ruotano, la più ricca resta.
    for (let d = 11; d < 20; d++) list = mergeSnapshots(list, snap(fresh, `2026-12-${d}`, d));
    const best = list.find((x) => x.best)!;
    expect(best.summary.name).toBe('Giulia');
    expect(list.filter((x) => !x.best).length).toBe(3);
    expect(betterThan(list, fresh)?.summary.name).toBe('Giulia');
    expect(betterThan(list, rich())).toBeNull();
  });
  it('nello stesso giorno una copia quasi vuota non sostituisce quella piena', () => {
    const fresh = emptyState();
    fresh.core.onboarded = true;
    fresh.tasks.push(task({ id: 'n' }));
    let list = mergeSnapshots([], snap(rich(), '2026-12-10', 1));
    list = mergeSnapshots(list, snap(fresh, '2026-12-10', 2));
    expect(list.every((x) => x.summary.name === 'Giulia')).toBe(true);
  });
});

describe('limiti di spesa', () => {
  const tx = (date: string, amount: number, kind: 'in' | 'out' = 'out') => ({ id: date + amount, date, amount, kind, category: 'spesa' });
  it('calcola speso, resto e media al giorno', () => {
    const money = [tx('2026-12-14', 3000), tx('2026-12-16', 5000), tx('2026-12-16', 99999, 'in'), tx('2026-12-01', 10000)];
    const [w, m] = limitStatus(money, { week: 10000, month: 20000, year: 0 }, '2026-12-16');
    expect(w).toMatchObject({ period: 'week', spent: 8000, left: 2000, pct: 80, daysLeft: 5, perDay: 400 });
    expect(m).toMatchObject({ period: 'month', spent: 18000, left: 2000 });
  });
  it('segnala 80% e 100% una volta sola', () => {
    const before = limitStatus([tx('2026-12-14', 7000)], { week: 10000, month: 0, year: 0 }, '2026-12-16');
    const at85 = limitStatus([tx('2026-12-14', 8500)], { week: 10000, month: 0, year: 0 }, '2026-12-16');
    const over = limitStatus([tx('2026-12-14', 12000)], { week: 10000, month: 0, year: 0 }, '2026-12-16');
    expect(crossedThresholds(before, at85).map((x) => x.level)).toEqual([80]);
    expect(crossedThresholds(at85, over).map((x) => x.level)).toEqual([100]);
    expect(crossedThresholds(over, over)).toEqual([]);
  });
  it('il vecchio budget mensile diventa il limite mensile', () => {
    const old = emptyState() as unknown as { core: { settings: Record<string, unknown> } };
    delete old.core.settings.limits;
    old.core.settings.monthlyBudget = 80000;
    const s = joinState(JSON.parse(JSON.stringify(splitState(old as unknown as ReturnType<typeof emptyState>))));
    expect(s.core.settings.limits).toEqual({ week: 0, month: 80000, year: 0 });
    expect(s.core.settings.pippo.on).toBe(true);
    expect('monthlyBudget' in s.core.settings).toBe(false);
  });
  it('premia la settimana chiusa nel limite, una volta sola', () => {
    const s = emptyState();
    s.core.onboarded = true;
    s.core.settings.limits.week = 10000;
    s.core.settings.limitsSince.week = '2026-12-01';
    s.money.push(tx('2026-12-09', 4000));
    __setState(s);
    checkLimitRewards('2026-12-16');
    expect(getState().core.capsules.bronze).toBe(2);
    checkLimitRewards('2026-12-17');
    expect(getState().core.capsules.bronze).toBe(2);
  });
  it('non premia chi ha sforato o non ha segnato spese', () => {
    const s = emptyState();
    s.core.settings.limits = { week: 10000, month: 10000, year: 0 };
    s.core.settings.limitsSince = { week: '2026-11-01', month: '2026-10-01' };
    s.money.push(tx('2026-12-09', 14000));
    __setState(s);
    checkLimitRewards('2026-12-16');
    expect(getState().core.capsules.bronze).toBe(1);
    expect(getState().core.capsules.silver).toBe(0);
  });
});

describe('Pippo', () => {
  const seq = (vals: number[]) => { let i = 0; return () => vals[i++ % vals.length]; };
  it('ricorda le cose da fare e il limite superato', () => {
    const s = emptyState();
    const t = new Date().toISOString().slice(0, 10);
    const d = new Date(); d.setHours(19);
    s.tasks.push(task({ id: 'a', title: 'Chiamare la nonna', createdAt: t, repeat: { kind: 'daily' } as Task['repeat'] }));
    s.core.settings.limits.week = 1000;
    s.money.push({ id: 'x', date: t, amount: 5000, kind: 'out', category: 'spesa' });
    const kinds = new Set<string>();
    for (let i = 0; i < 60; i++) kinds.add(compose(s, [], new Set(), undefined, undefined, seq([i / 60, 0.3]), d).kind);
    expect(kinds.has('tasks')).toBe(true);
    expect(kinds.has('limit')).toBe(true);
    expect(kinds.has('fact')).toBe(true);
    const lim = Array.from({ length: 60 }, (_, i) => compose(s, [], new Set(), 'tasks', undefined, seq([i / 60, 0.3]), d)).find((m) => m.kind === 'limit')!;
    expect(lim.text).toContain('superato il limite settimanale di 40,00');
  });
  it('con "Un\'altra" dice solo curiosità, anche dalle notizie', () => {
    const s = emptyState();
    s.core.settings.limits.week = 1000;
    s.money.push({ id: 'x', date: new Date().toISOString().slice(0, 10), amount: 5000, kind: 'out', category: 'spesa' });
    const feed = [{ id: 't:X', kind: 'trend' as const, title: 'Sanremo', text: 'Il festival della canzone italiana.' }];
    const m = compose(s, feed, new Set(), undefined, 'curiosity', seq([0.1, 0.1, 0.1]));
    expect(m.kind).toBe('trend');
    expect(m.text).toContain('«Sanremo»');
    for (let i = 0; i < 30; i++) expect(['fact', 'trend']).toContain(compose(s, feed, new Set(), undefined, 'curiosity').kind);
  });
  it('legge le notizie di Wikipedia', () => {
    const items = parseFeatured({
      mostread: { articles: [{ titles: { normalized: 'Pagina principale' }, extract: 'x' }, { titles: { normalized: 'Festival di Sanremo 2027' }, extract: 'Il Festival di Sanremo 2027 è la settantasettesima edizione del festival. Altro testo.', content_urls: { mobile: { page: 'https://it.m.wikipedia.org/wiki/X' } } }] },
      onthisday: [{ year: 1989, text: 'Cade il muro di Berlino.' }],
    });
    expect(items.map((x) => x.kind)).toEqual(['trend', 'onthisday']);
    expect(items[0].text).toBe('Il Festival di Sanremo 2027 è la settantasettesima edizione del festival.');
  });
  it('ha più di 100 curiosità con id unici', () => {
    expect(FACTS.length).toBeGreaterThan(100);
    expect(new Set(FACTS.map((f) => f.id)).size).toBe(FACTS.length);
  });
});

describe('percentuali', () => {
  it('usa l\'articolo giusto', () => {
    expect([pctWith(85), pctWith(72), pctWith(11), pctWith(100)]).toEqual(["l'85%", 'il 72%', "l'11%", 'il 100%']);
    expect([pctWith(80, 'a'), pctWith(90, 'a')]).toEqual(["all'80%", 'al 90%']);
  });
});

describe('salvadanaio', () => {
  it('mette da parte, riprende e non va sotto zero', () => {
    __setState(emptyState());
    moveSavings(5000);
    moveSavings(2500);
    moveSavings(-1000);
    moveSavings(-99999);
    const sv = getState().core.savings;
    expect(sv.balance).toBe(0);
    expect(sv.log.map((m) => m.amount)).toEqual([5000, 2500, -1000, -6500]);
    expect(getState().money.length).toBe(0); // non sono uscite
  });
  it("l'obiettivo raggiunto dà una capsula d'oro una volta sola", () => {
    __setState(emptyState());
    setSavingsGoal({ name: 'Viaggio', amount: 10000 });
    moveSavings(6000);
    expect(getState().core.capsules.gold).toBe(0);
    moveSavings(4000);
    expect(getState().core.capsules.gold).toBe(1);
    moveSavings(-5000);
    moveSavings(5000);
    expect(getState().core.capsules.gold).toBe(1);
    // Un obiettivo già raggiunto quando lo imposti non regala niente.
    setSavingsGoal({ name: 'Bici', amount: 3000 });
    expect(getState().core.savings.goal?.reached).toBe(true);
    expect(getState().core.capsules.gold).toBe(1);
  });
  it('i dati vecchi senza salvadanaio si caricano', () => {
    const old = JSON.parse(JSON.stringify(splitState(emptyState())));
    delete old.core.savings;
    expect(joinState(old).core.savings).toEqual({ balance: 0, log: [] });
  });
});

describe('camminata con la posizione', () => {
  // 0,0001° di latitudine ≈ 11,1 m
  const fix = (lat: number, t: number, accuracy = 8) => ({ lat, lon: 9.19, t, accuracy });
  it('misura la distanza', () => {
    expect(Math.round(distance({ lat: 45.4642, lon: 9.19 }, { lat: 45.4652, lon: 9.19 }))).toBe(111);
  });
  it('ignora il rumore del GPS, i punti imprecisi e i tratti in auto', () => {
    const a = { lat: 45.0, lon: 9.19, t: 0 };
    expect(judge(null, fix(45, 0)).kind).toBe('first');
    expect(judge(a, fix(45.00003, 5000)).kind).toBe('jitter'); // 3 m
    expect(judge(a, fix(45.0001, 10000, 80)).kind).toBe('skip'); // precisione 80 m
    expect(judge(a, fix(45.0001, 10000)).kind).toBe('move'); // 11 m in 10 s
    expect(judge(a, fix(45.001, 10000)).kind).toBe('vehicle'); // 111 m in 10 s = 40 km/h
  });
  it('conta i passi camminando e li aggiunge all\'obiettivo', () => {
    __resetWalk();
    const s = emptyState();
    s.core.settings.strideCm = 74;
    __setState(s);
    let cb: ((p: GeolocationPosition) => void) | null = null;
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { geolocation: { watchPosition: (ok: (p: GeolocationPosition) => void) => { cb = ok; return 1; }, clearWatch: () => {} } } });
    const send = (lat: number, t: number) => cb!({ coords: { latitude: lat, longitude: 9.19, accuracy: 6 }, timestamp: t } as GeolocationPosition);
    startWalk();
    expect(getWalk().status).toBe('starting');
    // 100 punti ogni 10 s, 11,1 m l'uno: ~1,1 km a piedi
    for (let i = 0; i <= 100; i++) send(45 + i * 0.0001, 1_000_000 + i * 10_000);
    expect(getWalk().status).toBe('on');
    expect(Math.round(getWalk().meters / 10)).toBe(111);
    // un tratto in auto non conta
    send(45.02, 2_020_000);
    expect(Math.round(getWalk().meters / 10)).toBe(111);
    const done = stopWalk()!;
    expect(done.steps).toBe(Math.round(1111.9 / 0.74));
    expect(goalValue(getState(), 'steps')).toBe(done.steps);
    expect(getState().days[new Date().toISOString().slice(0, 10)]?.walks?.length ?? Object.values(getState().days)[0].walks!.length).toBe(1);
    expect(getWalk().status).toBe('idle');
  });
  it('il permesso negato ferma tutto con un messaggio', () => {
    __resetWalk();
    let fail: ((e: GeolocationPositionError) => void) | null = null;
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { geolocation: { watchPosition: (_: unknown, err: (e: GeolocationPositionError) => void) => { fail = err; return 1; }, clearWatch: () => {} } } });
    startWalk();
    fail!({ code: 1 } as GeolocationPositionError);
    expect(getWalk()).toMatchObject({ status: 'idle', error: 'denied' });
  });
});

describe('obiettivi principali', () => {
  it('i passi sono sempre attivi e arrivano i nuovi obiettivi (spenti)', () => {
    const old = JSON.parse(JSON.stringify(splitState(emptyState())));
    old.core.goalsV = 2;
    old.core.goals = old.core.goals.slice(0, 8).map((g: { id: string; on: boolean }) => ({ ...g, on: g.id === 'fruit' }));
    const s = joinState(old);
    const on = s.core.goals.filter((g) => g.on).map((g) => g.id);
    expect(on).toContain('steps');
    expect(on).toContain('fruit');
    expect(s.core.goals.find((g) => g.id === 'run')?.on).toBe(false);
    expect(s.core.goals.length).toBeGreaterThanOrEqual(23);
  });
  it('non si può spegnere il contapassi', () => {
    __setState(emptyState());
    const g = getState().core.goals.find((x) => x.id === 'steps')!;
    saveGoalDef({ ...g, on: false });
    expect(getState().core.goals.find((x) => x.id === 'steps')!.on).toBe(true);
  });
});
