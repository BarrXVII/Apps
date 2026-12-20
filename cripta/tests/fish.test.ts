import { describe, expect, it } from 'vitest';
import { FISH, FISH_DEF, fishValue, fishWindow, reconcileBag, rollWeight, sizeK } from '../src/game/fish';
import { ITEM_BY_ID, FISH_BY_REGION } from '../src/game/items';
import { NPCS, talk } from '../src/game/quests';
import { generateOverworld } from '../src/game/overworld';
import { newProfile } from '../src/game/save';

const seq = (vals: number[]) => {
  let i = 0;
  return () => vals[i++ % vals.length];
};

describe('pesci', () => {
  it('ogni specie è un oggetto della bisaccia e si trova in almeno una regione', () => {
    const all = new Set(['carpa-dorata', ...Object.values(FISH_BY_REGION).flatMap((p) => p!.map(([id]) => id))]);
    for (const f of FISH) {
      expect(ITEM_BY_ID[f.id], f.id).toBeTruthy();
      expect(f.max).toBeGreaterThan(f.min);
      expect(all.has(f.id), `${f.id} non si pesca da nessuna parte`).toBe(true);
    }
  });

  it('il peso resta nei limiti e i pesci grossi sono rari', () => {
    let rnd = 12345;
    const r = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
    const ks: number[] = [];
    for (let i = 0; i < 4000; i++) {
      const kg = rollWeight('luccio', r);
      expect(kg).toBeGreaterThanOrEqual(FISH_DEF.luccio.min);
      expect(kg).toBeLessThanOrEqual(FISH_DEF.luccio.max);
      ks.push(sizeK('luccio', kg));
    }
    const big = ks.filter((k) => k > 0.8).length / ks.length;
    const small = ks.filter((k) => k < 0.2).length / ks.length;
    expect(big).toBeLessThan(0.1);
    expect(small).toBeGreaterThan(0.5);
  });

  it('più pesa, più vale e più la zona verde è stretta; i rari sono più difficili', () => {
    const f = FISH_DEF.storione;
    expect(fishValue(f.id, f.max)).toBeGreaterThan(fishValue(f.id, (f.min + f.max) / 2));
    expect(fishValue(f.id, (f.min + f.max) / 2)).toBeGreaterThan(fishValue(f.id, f.min));
    expect(fishWindow(f.id, f.max)).toBeLessThan(fishWindow(f.id, f.min));
    expect(fishWindow('carpa-dorata', 2)).toBeLessThan(fishWindow('trota', 0.3));
    for (const x of FISH) expect(fishWindow(x.id, x.max)).toBeGreaterThanOrEqual(0.05);
    expect(rollWeight('trota', seq([0]))).toBe(FISH_DEF.trota.min);
  });

  it('la cesta si rimette in pari con la bisaccia tenendo i più pesanti', () => {
    const inv = [{ id: 'trota', n: 2 }, { id: 'carpa', n: 1 }];
    const bag = [
      { id: 'trota', kg: 1 },
      { id: 'trota', kg: 3 },
      { id: 'trota', kg: 2 },
      { id: 'luccio', kg: 9 },
    ];
    const out = reconcileBag(bag, inv as never);
    expect(out.filter((c) => c.id === 'trota').map((c) => c.kg)).toEqual([3, 2]);
    expect(out.find((c) => c.id === 'carpa')?.kg).toBe(FISH_DEF.carpa.min);
    expect(out.some((c) => c.id === 'luccio')).toBe(false);
  });

  it('Nerino il pescivendolo sta nel villaggio e offre vendita e catalogo', () => {
    expect(NPCS.pescivendolo).toBeTruthy();
    const map = generateOverworld(7);
    expect(map.npcs.some((n) => n.id === 'pescivendolo')).toBe(true);
    const kinds = talk(newProfile(), 'pescivendolo').choices.map((c) => c.kind);
    expect(kinds).toContain('pesci');
    expect(kinds).toContain('catalogo-pesci');
  });
});
