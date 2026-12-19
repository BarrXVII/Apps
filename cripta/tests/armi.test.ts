import { describe, expect, it } from 'vitest';
import { MAP_VERSION, generateOverworld, OW_W, REGION_IDS, REGIONS, regionOf } from '../src/game/overworld';
import { bfs } from '../src/game/dungeon';
import { ARMI, ARMA_BY_ID, chestPool, bossWeapon, withWeapon } from '../src/game/weapons';
import { ENEMY_BY_ID } from '../src/game/enemies';
import { World, makeSlot, newRunState } from '../src/game/combat';
import { effectiveStats, heroById } from '../src/game/heroes';
import { loadProfile } from '../src/game/save';

const d = generateOverworld();
const dist = bfs(d, d.start.x, d.start.y);

describe('armi nel mondo', () => {
  it('ogni regione ha abbastanza forzieri per le sue armi', () => {
    for (const r of REGION_IDS) {
      const n = d.chests.filter((c) => regionOf(d, c.x + 0.5, c.y + 0.5) === r).length;
      expect(n, r).toBeGreaterThanOrEqual(chestPool(r).length);
    }
  });

  it('gli altari delle armi leggendarie ci sono e si raggiungono', () => {
    const altars = ARMI.filter((a) => a.from.kind === 'altare');
    expect(d.altars.map((a) => a.arma).sort()).toEqual(altars.map((a) => a.id).sort());
    for (const a of d.altars) expect(dist[a.y * OW_W + a.x], a.arma).toBeGreaterThanOrEqual(0);
  });

  it('ogni boss lascia un’arma e ogni arma si può trovare', () => {
    for (const id of ['boss-ratto', 'boss-ragno', 'boss-cavaliere', 'boss-golem']) expect(bossWeapon(id), id).toBeTruthy();
    const ids = new Set(ARMI.map((a) => a.id));
    expect(ids.size).toBe(ARMI.length);
  });

  it('un’arma della classe giusta cambia le statistiche, una sbagliata no', () => {
    const base = effectiveStats(heroById('bruno'), 1);
    const s = makeSlot('bruno', 1, 'base', undefined, { arma: 'martello-brace' });
    expect(s.arma?.id).toBe('martello-brace');
    expect(s.stats.atk).toBe(withWeapon(base, ARMA_BY_ID['martello-brace']).atk);
    expect(s.stats.atk).toBeGreaterThan(base.atk);
    const wrong = makeSlot('bruno', 1, 'base', undefined, { arma: 'arco-frassino' });
    expect(wrong.arma).toBeUndefined();
    expect(wrong.stats.atk).toBe(base.atk);
  });

  it('il primo forziere aperto avvisa con il suo indice e l’altare dà l’arma', () => {
    const w = new World(d, [makeSlot('bruno', 1, 'base')], 1, newRunState(), { chestsLooted: [] });
    w.addWeaponAltars(d.altars);
    const chest = w.pickups.find((p) => p.kind === 'forziere')!;
    expect(chest.loot).toBe(true);
    w.hero.x = chest.x;
    w.hero.z = chest.z + 0.5;
    w.step(1 / 60);
    expect(w.events.some((e) => e.k === 'forziere' && e.idx === chest.idx)).toBe(true);
    w.events.length = 0;
    const altar = w.pickups.find((p) => p.kind === 'arma')!;
    for (let i = 0; i < 40 && !w.events.some((e) => e.k === 'arma'); i++) {
      w.hero.x = altar.x;
      w.hero.z = altar.z;
      w.step(1 / 60);
    }
    expect(w.events.some((e) => e.k === 'arma' && e.id === altar.item)).toBe(true);
  });

  it('un forziere già saccheggiato non ha più l’arma', () => {
    const w = new World(d, [makeSlot('bruno', 1, 'base')], 1, newRunState(), { chestsLooted: [0, 1] });
    const looted = w.pickups.filter((p) => p.kind === 'forziere' && (p.idx === 0 || p.idx === 1));
    expect(looted.every((p) => !p.loot)).toBe(true);
  });

  it('il salvataggio scarta armi sconosciute e armi non possedute in mano agli eroi', () => {
    const raw = JSON.stringify({ armi: ['lama-alba', 'inesistente'], chests: [3, 'x'], mapV: MAP_VERSION, heroes: { bruno: { level: 1, copies: 0, skins: ['base'], skin: 'base', arma: 'arco-vespro' } } });
    const p = loadProfile({ getItem: () => raw });
    expect(p.armi).toEqual(['lama-alba']);
    expect(p.chests).toEqual([3]);
    expect(p.heroes.bruno.arma).toBeUndefined();
  });
});

describe('nuovi mostri', () => {
  it('ogni regione schiera mostri che esistono, e i nuovi compaiono', () => {
    const used = new Set<string>();
    for (const r of REGION_IDS) for (const e of REGIONS[r].enemies) {
      expect(ENEMY_BY_ID[e], e).toBeTruthy();
      used.add(e);
    }
    for (const e of ['lupo', 'cinghiale', 'annegato', 'rospo', 'ghoul', 'diavoletto', 'golem-roccia']) expect(used.has(e), e).toBe(true);
  });

  it('ci sono campi con un campione, che nasce più forte', () => {
    const camp = d.camps.find((c) => c.elite && !c.boss)!;
    expect(camp).toBeTruthy();
    const w = new World(d, [makeSlot('bruno', 1, 'base')], 1, newRunState());
    const elite = w.units.filter((u) => u.camp === camp.id && u.elite);
    expect(elite.length).toBe(1);
    const same = w.units.find((u) => u.camp === camp.id && !u.elite && u.defId === elite[0].defId);
    if (same) expect(elite[0].maxHp).toBeGreaterThan(same.maxHp * 2);
  });
});

describe('balzo devastante', () => {
  it('salta ad arco e colpisce all’atterraggio, non prima', () => {
    const w = new World(d, [makeSlot('bruno', 3, 'base', 'balzo')], 1, newRunState());
    expect(w.team[0].skill.id).toBe('balzo');
    w.units = w.units.filter((u) => u.team !== 'mostri');
    const h = w.hero;
    const foe = w.spawnEnemy(ENEMY_BY_ID.cinghiale, h.x + 3, h.z);
    foe.awake = true;
    const hp0 = foe.hp;
    w.input.skill = true;
    w.step(1 / 60);
    w.input.skill = false;
    // prima si carica sul posto, poi salta
    expect(h.cast?.id).toBe('balzo');
    for (let i = 0; i < 60 && !h.leap; i++) w.step(1 / 60);
    expect(h.cast).toBeNull();
    expect(h.leap).toBeTruthy();
    expect(foe.hp).toBe(hp0);
    for (let i = 0; i < 40 && h.leap; i++) w.step(1 / 60);
    expect(h.leap).toBeNull();
    expect(foe.hp).toBeLessThan(hp0);
    expect(Math.hypot(foe.x - h.x, foe.z - h.z)).toBeLessThan(2);
  });
});

describe('carica delle abilità', () => {
  it('il colpo d’incudine si carica, poi colpisce e stordisce davanti all’eroe', () => {
    const w = new World(d, [makeSlot('bruno', 1, 'base')], 1, newRunState());
    expect(w.team[0].skill.id).toBe('incudine');
    w.units = w.units.filter((u) => u.team !== 'mostri');
    const h = w.hero;
    const foe = w.spawnEnemy(ENEMY_BY_ID.lupo, h.x + 1.6, h.z);
    foe.awake = true;
    foe.spd = 0;
    const hp0 = foe.hp;
    w.input.skill = true;
    w.step(1 / 60);
    expect(h.cast?.pose).toBe('schianto');
    expect(w.team[0].skillCd).toBeGreaterThan(0);
    // durante la carica nessun danno e l'eroe non si muove
    const x0 = h.x;
    w.input.mx = 1;
    for (let i = 0; i < 30; i++) w.step(1 / 60);
    expect(foe.hp).toBe(hp0);
    expect(h.x).toBe(x0);
    const evs: string[] = [];
    for (let i = 0; i < 40; i++) {
      w.step(1 / 60);
      evs.push(...w.events.map((e) => e.k));
      w.events.length = 0;
    }
    expect(h.cast).toBeNull();
    expect(evs).toContain('incudine');
    expect(evs).toContain('rilascio');
    expect(foe.hp).toBeLessThan(hp0);
  });

  it('la suprema si carica e svuota la barra subito', () => {
    const w = new World(d, [makeSlot('bruno', 1, 'base')], 1, newRunState());
    w.team[0].ult = 999;
    w.input.ult = true;
    w.step(1 / 60);
    expect(w.hero.cast?.which).toBe(2);
    expect(w.team[0].ult).toBe(0);
    for (let i = 0; i < 80; i++) w.step(1 / 60);
    expect(w.hero.cast).toBeNull();
    expect(w.hero.buffs.some((b) => b.id === 'forgia')).toBe(true);
  });
});
