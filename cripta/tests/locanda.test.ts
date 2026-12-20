import { describe, expect, it } from 'vitest';
import { World, makeSlot, newRunState } from '../src/game/combat';
import { generateOverworld } from '../src/game/overworld';
import { NPCS, ROOM_PRICE, talk, type QuestProfile } from '../src/game/quests';
import { SHOPS } from '../src/game/shops';

const d = generateOverworld();
const inn = d.houses.find((h) => h.shop === 'taverna')!;

function world() {
  const w = new World(d, [makeSlot('bruno', 1, 'base')], 1, newRunState());
  w.units = w.units.filter((u) => u.team !== 'mostri');
  return w;
}
const go = (w: World, x: number, z: number) => {
  w.hero.x = x;
  w.hero.z = z;
};

describe('la Locanda del Focolare', () => {
  it('è l’edificio più grande del villaggio, aperto, gestito da Fabio e Antonella', () => {
    const area = (h: typeof inn) => h.w * h.h;
    for (const h of d.houses) if (h !== inn) expect(area(h)).toBeLessThan(area(inn));
    expect(inn.open).toBe(true);
    expect(SHOPS.taverna.keeper).toBe('fabio');
    for (const id of ['fabio', 'antonella']) {
      const n = d.npcs.find((x) => x.id === id)!;
      expect(n.x > inn.x && n.x < inn.x + inn.w - 1 && n.y > inn.y && n.y < inn.y + inn.h - 1, id).toBe(true);
    }
    // gestita solo da loro due
    const inside = d.npcs.filter((n) => n.x >= inn.x && n.x < inn.x + inn.w && n.y >= inn.y && n.y < inn.y + inn.h).map((n) => n.id);
    expect(inside.sort()).toEqual(['antonella', 'fabio']);
    expect(NPCS.oste).toBeUndefined();
  });

  it('ci si siede su una sedia e ci si alza muovendosi', () => {
    const w = world();
    const chair = w.props.find((p) => p.kind === 'sedia')!;
    go(w, chair.x + 0.6, chair.z);
    expect(w.nearProp()?.kind).toBe('sedia');
    w.input.use = true;
    w.step(1 / 30);
    expect(w.seat).toBeTruthy();
    expect(w.hero.sit).toBe(true);
    for (let i = 0; i < 30; i++) w.step(1 / 30);
    expect(Math.hypot(w.hero.x - chair.x, w.hero.z - chair.z)).toBeLessThan(0.01);
    w.input.mx = 1;
    w.step(1 / 30);
    w.input.mx = 0;
    expect(w.seat).toBeNull();
    expect(w.hero.sit).toBe(false);
  });

  it('seduti si recupera la resistenza', () => {
    const w = world();
    const chair = w.props.find((p) => p.kind === 'sedia')!;
    go(w, chair.x, chair.z);
    w.useProp(chair);
    w.needs.sta = 10;
    for (let i = 0; i < 60; i++) w.step(1 / 30);
    expect(w.needs.sta).toBeGreaterThan(20);
  });

  it('la stanza costa e rimette in piedi tutta la squadra', () => {
    const w = world();
    const bed = w.props.find((p) => p.kind === 'stanza')!;
    expect(bed.cost).toBe(ROOM_PRICE);
    w.hero.hp = 10;
    w.coins = 0;
    w.run.coins = 0;
    expect(w.useProp(bed)).toBe(false);
    expect(w.hero.hp).toBe(10);
    w.coins = ROOM_PRICE;
    w.useProp(bed);
    expect(w.hero.hp).toBe(w.hero.maxHp);
    expect(w.coins).toBe(0);
  });

  it('camino, botti e freccette ci sono e si usano sempre', () => {
    const w = world();
    for (const k of ['camino', 'botti', 'freccette'] as const) {
      const p = w.props.find((x) => x.kind === k)!;
      expect(p, k).toBeTruthy();
      w.useProp(p);
      expect(p.used, k).toBe(false);
    }
  });

  it('Antonella affitta le stanze e dà da mangiare', () => {
    const p: QuestProfile = { xp: 0, fame: 1, points: 0, coins: 0, grimoire: [], quests: {}, freePacks: [] };
    const kinds = talk(p, 'antonella').choices.map((c) => c.kind);
    expect(kinds).toContain('stanza');
    expect(kinds).toContain('negozio');
  });
});
