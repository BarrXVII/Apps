import { describe, expect, it } from 'vitest';
import { generateHouse } from '../src/game/house';
import { World, makeSlot, newRunState } from '../src/game/combat';
import { generateOverworld } from '../src/game/overworld';
import { newProfile } from '../src/game/save';
import { SLOTS, clearSlot, readSlot, writeSlot } from '../src/ui/saves';

const team = () => ['bruno', 'lia', 'nina'].map((id) => makeSlot(id, 3, 'base'));

describe('parata', () => {
  const d = generateOverworld();
  // accanto all'eroe: chi colpisce da fuori una zona sicura non fa danno a chi è dentro
  const foe = (w: World) => {
    const m = w.units.find((u) => u.team === 'mostri' && !u.dead)!;
    m.x = w.hero.x + 1;
    m.z = w.hero.z;
    return m;
  };

  it('appena alzata la guardia il colpo si annulla e stordisce chi colpisce', () => {
    const w = new World(d, team(), 3, newRunState());
    const m = foe(w);
    w.input.block = true;
    w.step(1 / 60);
    const hp = w.hero.hp;
    expect(w.damage(m, w.hero, 80)).toBe(0);
    expect(w.hero.hp).toBe(hp);
    expect(m.stun).toBeGreaterThan(0);
    expect(w.events.some((e) => e.k === 'parata' && e.perfect)).toBe(true);
  });

  it('tenendo la guardia a lungo il colpo passa ridotto, senza guardia passa intero', () => {
    const w = new World(d, team(), 3, newRunState());
    const m = foe(w);
    w.input.block = true;
    for (let i = 0; i < 40; i++) w.step(1 / 60);
    const guarded = w.damage(m, w.hero, 200);
    w.input.block = false;
    for (let i = 0; i < 40; i++) w.step(1 / 60);
    const open = w.damage(m, w.hero, 200);
    expect(guarded).toBeGreaterThan(0);
    expect(guarded).toBeLessThan(open * 0.5);
  });

  it('premere la parata a raffica non dà parate perfette', () => {
    const w = new World(d, team(), 3, newRunState());
    const m = foe(w);
    w.input.block = true;
    for (let i = 0; i < 30; i++) w.step(1 / 60);
    w.input.block = false;
    w.step(1 / 60);
    w.input.block = true;
    w.step(1 / 60);
    expect(w.damage(m, w.hero, 80)).toBeGreaterThan(0);
  });
});

describe('casa: nuovi mobili', () => {
  it('armadio, baule, libreria, mappe e diario aprono una finestra; il sidro dà un bonus', () => {
    const d = generateHouse();
    const w = new World(d, team(), 1, newRunState());
    for (const kind of ['armadio', 'baule', 'libreria', 'mappe', 'diario'] as const) {
      const p = w.props.find((x) => x.kind === kind)!;
      expect(p, kind).toBeTruthy();
      w.events.length = 0;
      w.useProp(p);
      expect(w.events.some((e) => e.k === 'mobile' && e.what === kind), kind).toBe(true);
    }
    const b = w.props.find((x) => x.kind === 'botti')!;
    w.useProp(b);
    expect(w.hero.buffs.some((x) => x.id === 'sidro')).toBe(true);
  });
});

describe('salvataggi manuali', () => {
  const mem = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } as unknown as Storage;
  };
  it('tre slot: si salva, si rilegge e si cancella', () => {
    const st = mem();
    expect(SLOTS).toBe(3);
    const p = newProfile();
    p.coins = 777;
    p.fame = 4;
    expect(writeSlot(1, p, 'Bosco', st)).toBe(true);
    const r = readSlot(1, st)!;
    expect(r.profile.coins).toBe(777);
    expect(r.meta.place).toBe('Bosco');
    expect(r.meta.fame).toBe(4);
    expect(readSlot(0, st)).toBeNull();
    clearSlot(1, st);
    expect(readSlot(1, st)).toBeNull();
  });
});
