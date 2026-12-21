import { describe, expect, it } from 'vitest';
import { BARRU } from '../src/game/barru';
import { RICHIESTE, cleanBacheca, cleanRicercati, commissioniDi, consegna, covo, ensureBacheca, presaTaglia, quanti, reato, ricercati, riscuoti, taglieDi } from '../src/game/bacheca';
import { bondPoints } from '../src/game/bonds';
import { World, makeSlot, newRunState } from '../src/game/combat';
import { dailyTasks } from '../src/game/daily';
import { ENEMY_BY_ID } from '../src/game/enemies';
import { ITEM_BY_ID, countItem } from '../src/game/items';
import { isMat } from '../src/game/materials';
import { REGIONS, overworld } from '../src/game/overworld';
import { NPCS } from '../src/game/quests';
import { loadProfile, newProfile, type Profile } from '../src/game/save';

const giorni = Array.from({ length: 60 }, (_, i) => `2027-01-${String((i % 28) + 1).padStart(2, '0')}-${i}`);
const disk = (p: unknown) => ({ getItem: () => JSON.stringify(p) });

describe('commissioni', () => {
  it('ogni richiesta ha un paesano e un oggetto veri', () => {
    expect(RICHIESTE.length).toBeGreaterThanOrEqual(18);
    for (const r of RICHIESTE) expect(NPCS[r.npc] && ITEM_BY_ID[r.item], r.item).toBeTruthy();
  });

  it('tre al giorno, sempre uguali nello stesso giorno, mai doppioni con gli incarichi', () => {
    for (const day of giorni)
      for (const fame of [1, 6, 20]) {
        const daily = { day, tasks: dailyTasks(day, fame) };
        const c = commissioniDi(day, fame, daily);
        expect(c).toHaveLength(3);
        expect(commissioniDi(day, fame, daily)).toEqual(c);
        expect(new Set(c.map((x) => x.npc)).size).toBe(3);
        expect(new Set(c.map((x) => x.item)).size).toBe(3);
        const kinds = daily.tasks.map((t) => t.kind);
        const tipo = (id: string) => RICHIESTE.find((r) => r.item === id)!.tipo;
        if (kinds.includes('pesca')) expect(c.some((x) => tipo(x.item) === 'pesce')).toBe(false);
        if (kinds.includes('cucina')) expect(c.some((x) => tipo(x.item) === 'piatto')).toBe(false);
        for (const x of c) expect(x.coins).toBeGreaterThan(20);
      }
  });

  it('consegna: la roba esce e la paga entra insieme, una volta sola', () => {
    const p = newProfile();
    const c = { id: 'a', npc: 'berta', r: 0, item: 'carota', n: 3, coins: 50, xp: 10, seme: 'zucca', fatta: false };
    expect(consegna(p, c)).toMatch(/mancano 3/);
    expect(p.coins).toBe(150);
    p.inv.push({ id: 'carota', n: 4 });
    expect(consegna(p, c)).toBeNull();
    expect([p.coins, countItem(p.inv, 'carota'), p.stat.commissioni, p.orto!.semi.zucca]).toEqual([200, 1, 1, 3]);
    expect(bondPoints(p, 'berta')).toBe(5);
    expect(consegna(p, c)).toMatch(/Già/);
    expect(p.coins).toBe(200);
    // i materiali escono dalla sacca, non dalla bisaccia
    p.mat = { quarzo: 2 };
    const m = { ...c, item: 'quarzo', n: 2, fatta: false, seme: undefined };
    expect(isMat('quarzo') && quanti(p, 'quarzo')).toBe(2);
    expect(consegna(p, m)).toBeNull();
    expect(p.mat.quarzo ?? 0).toBe(0);
  });
});

describe('taglie', () => {
  it('due campioni diversi e un boss, alla portata della compagnia', () => {
    for (const day of giorni)
      for (const fame of [1, 5, 12]) {
        const p = newProfile();
        p.fame = fame;
        const daily = { day, tasks: dailyTasks(day, fame) };
        const t = taglieDi(day, p, daily);
        const camp = t.filter((x) => x.kind === 'campione');
        expect(camp).toHaveLength(2);
        expect(camp[0].enemy).not.toBe(camp[1].enemy);
        expect(new Set(t.map((x) => x.id)).size).toBe(t.length);
        const bestia = daily.tasks.find((q) => q.kind === 'tipo')?.arg;
        for (const x of camp) {
          expect(x.enemy).not.toBe(bestia);
          expect(REGIONS[x.region].tier).toBeLessThanOrEqual(fame + 1);
          expect(REGIONS[x.region].enemies).toContain(x.enemy);
          expect(covo(overworld(), x)?.region).toBe(x.region);
          expect(reato(x).length).toBeGreaterThan(10);
        }
        for (const x of t.filter((q) => q.kind === 'boss')) {
          expect(ENEMY_BY_ID[x.enemy].boss).toBe(true);
          expect(x.enemy).not.toBe(BARRU);
        }
      }
  });

  it('il ricercato compare davvero nel suo covo, col suo nome; abbattuto, la taglia si riscuote una volta', () => {
    const d = overworld();
    const p = newProfile();
    p.fame = 3;
    const b = ensureBacheca(p, '2027-02-03');
    const w = new World(d, ['bruno', 'lia', 'nina'].map((id) => makeSlot(id, 20, 'base')), 5, newRunState());
    w.wanted = ricercati(b);
    for (let i = 0; i < 75; i++) w.step(1 / 60);
    const t = b.tag[0];
    const u = w.units.find((x) => x.wanted === t.id)!;
    expect(u).toMatchObject({ ename: t.name, trait: t.trait, elite: true, defId: t.enemy });
    expect(w.units.filter((x) => x.wanted).length).toBe(2);
    // non ne nascono altri
    for (let i = 0; i < 130; i++) w.step(1 / 60);
    expect(w.units.filter((x) => x.wanted === t.id).length).toBe(1);
    w.events.length = 0;
    u.hp = 0;
    (w as unknown as { kill(u: unknown, s: unknown): void }).kill(u, w.hero);
    const e = w.events.find((x) => x.k === 'uccisione') as { defId: string; wanted?: string; boss: boolean };
    expect(e.wanted).toBe(t.id);
    expect(riscuoti(p, t)).toMatch(/libertà/);
    expect(presaTaglia(b, e)).toBe(t);
    expect(presaTaglia(b, e)).toBeNull();
    expect(riscuoti(p, t)).toBeNull();
    expect(p.coins).toBe(150 + t.coins);
    expect(riscuoti(p, t)).toMatch(/Già/);
    expect(p.stat.taglie).toBe(1);
    // chi è preso non è più ricercato
    expect(ricercati(b).some((r) => r.id === t.id)).toBe(false);
  });

  it('un campione qualsiasi non vale come ricercato; il boss conta con la sua uccisione', () => {
    const p = newProfile();
    p.fame = 10;
    const b = ensureBacheca(p, '2027-02-04');
    const boss = b.tag.find((t) => t.kind === 'boss')!;
    expect(presaTaglia(b, { defId: b.tag[0].enemy })).toBeNull();
    expect(presaTaglia(b, { defId: boss.enemy, boss: true })).toBe(boss);
  });

  it('giorno nuovo, fogli nuovi: una taglia presa e non riscossa resta', () => {
    const p = newProfile();
    const b = ensureBacheca(p, '2027-02-03');
    b.tag[1].presa = true;
    expect(ensureBacheca(p, '2027-02-03')).toBe(b);
    const n = ensureBacheca(p, '2027-02-04');
    expect(n.tag[0]).toEqual(b.tag[1]);
    expect(n.tag.length).toBeGreaterThanOrEqual(3);
    expect(n.com.every((c) => !c.fatta)).toBe(true);
  });

  it('salvataggio e messaggi dell’amico ripuliti', () => {
    const p = newProfile();
    const b = ensureBacheca(p, '2027-02-03');
    b.letta = true;
    expect(loadProfile(disk(p)).bacheca).toEqual(b);
    expect(loadProfile(disk({ ...newProfile(), bacheca: { day: 3 } })).bacheca).toBeUndefined();
    expect(cleanBacheca({ day: 'x', com: [{ id: 'a', npc: 'nessuno' }, null], tag: [{ kind: 'boss', enemy: 'boh' }] })).toEqual({ day: 'x', com: [], tag: [] });
    expect(cleanRicercati([{ id: 'a', enemy: 'boss-ratto', region: 'prati', trait: 'veloce', name: 'X' }, { id: 'b', enemy: 'lupo', region: 'prati', trait: 'veloce', name: '<b>Y' }, 3])).toEqual([{ id: 'b', enemy: 'lupo', region: 'prati', trait: 'veloce', name: 'bY' }]);
    void (null as unknown as Profile);
  });
});
