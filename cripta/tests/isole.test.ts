import { describe, expect, it } from 'vitest';
import { newProfile } from '../src/game/save';
import * as S from '../src/game/save';
import { BARCA_MONETE, CONCHE, barcaBlocco, cassaPresa, cleanMare, donoTarta, fatto, premio, riparaBarca, ripesca, scopri, segna, suona } from '../src/game/isole';
import { matCount, MAT_BY_ID } from '../src/game/materials';
import { ITEM_BY_ID } from '../src/game/items';
import { GEAR_BY_ID } from '../src/game/gear';
import { ARMA_BY_ID } from '../src/game/weapons';
import { FISH_BY_REGION, rollFish } from '../src/game/items';
import { aggiorna, pagine } from '../src/game/diario';

describe('le isole', () => {
  it('la Rondine si ripara una volta sola, tutto o niente', () => {
    const p = newProfile();
    p.coins = 1000;
    expect(barcaBlocco(p)).toMatch(/ferro/);
    expect(riparaBarca(p)).toBe(false);
    expect(p.coins).toBe(1000);
    p.mat = { 'ferro-grezzo': 5 };
    p.coins = 10;
    expect(riparaBarca(p)).toBe(false);
    expect(matCount(p, 'ferro-grezzo')).toBe(5);
    p.coins = 1000;
    expect(riparaBarca(p)).toBe(true);
    expect([p.coins, matCount(p, 'ferro-grezzo')]).toEqual([1000 - BARCA_MONETE, 1]);
    expect(riparaBarca(p)).toBe(false);
  });
  it('scoperte e premi valgono una volta', () => {
    const p = newProfile();
    expect(scopri(p, 'faro')).toBe(true);
    expect(scopri(p, 'faro')).toBe(false);
    expect(segna(p, 'lente')).toBe(true);
    expect(segna(p, 'lente')).toBe(false);
    expect(ripesca(p, 3, 1, () => 0.5)).toBeTruthy();
    expect(ripesca(p, 3, 1, () => 0.5)).toBeNull();
    expect(cassaPresa(p, 4, 1)).toBe(false);
    expect(donoTarta(p, 3, () => 0.5)?.length).toBeGreaterThan(0);
    expect(donoTarta(p, 3, () => 0.5)).toBeNull();
    expect(donoTarta(p, 4, () => 0.5)).toBeTruthy();
    for (const f of ['lente', 'conche', 'verita', 'nerina'] as const) {
      const r = premio(f, () => 0.4);
      if (r.gear) expect(GEAR_BY_ID[r.gear], r.gear).toBeTruthy();
      if (r.arma) expect(ARMA_BY_ID[r.arma], r.arma).toBeTruthy();
      for (const m of r.mats ?? []) expect(MAT_BY_ID[m.id], m.id).toBeTruthy();
      for (const m of r.items ?? []) expect(ITEM_BY_ID[m.id], m.id).toBeTruthy();
    }
  });
  it('le conche si aprono solo nell’ordine giusto', () => {
    let s: string[] = [];
    for (const c of CONCHE.slice(0, 2)) s = suona(s, c).seq;
    expect(suona(s, CONCHE[2]).esito).toBe('fatto');
    expect(suona(s, CONCHE[1]).esito).toBe('male');
    expect(suona([], CONCHE[1])).toEqual({ seq: [], esito: 'male' });
    expect(suona(s, CONCHE[0]).seq).toEqual([CONCHE[0]]);
  });
  it('il salvataggio si pulisce e quello vecchio si carica senza perdere niente', () => {
    expect(cleanMare(null)).toBeUndefined();
    expect(cleanMare({ viste: ['faro', 'faro', 'x'], fatti: ['lente', 3], barca: 1, pos: { x: 'a' }, casse: { g: 2, n: [1, 'b'] }, banchi: { b0: 5, b1: 'z' } })).toEqual({ viste: ['faro'], fatti: ['lente'], casse: { g: 2, n: [1] }, banchi: { b0: 5 } });
    const v = { ...newProfile(), coins: 77, chests: [1, 5], pos: { x: 100, z: 90 } };
    delete v.mare;
    const store = (o: object) => ({ getItem: () => JSON.stringify(o) });
    const q = S.loadProfile(store(v));
    expect([q.coins, q.chests, q.mare]).toEqual([77, [1, 5], undefined]);
    const r = S.loadProfile(store({ ...v, mare: { barca: true, viste: ['atollo'], fatti: ['conche'], pos: { x: 530, z: 240, f: 1 } } }));
    expect(r.mare).toEqual({ barca: true, viste: ['atollo'], fatti: ['conche'], pos: { x: 530, z: 240, f: 1 } });
    expect(fatto(r, 'conche')).toBe(true);
  });
  it('al largo si pescano i pesci del mare, a terra mai', () => {
    const mare = new Set(FISH_BY_REGION.mare!.map(([i]) => i));
    for (let i = 0; i < 200; i++) expect(mare.has(rollFish('mare', Math.random))).toBe(true);
    for (const [r, l] of Object.entries(FISH_BY_REGION)) if (r !== 'mare') for (const [id] of l!) expect(mare.has(id)).toBe(false);
  });
  it('il diario racconta barca, isole e mistero', () => {
    const p = newProfile();
    p.coins = 900;
    p.mat = { 'ferro-grezzo': 4 };
    riparaBarca(p);
    scopri(p, 'faro');
    for (const f of ['faro', 'conche', 'verita', 'tartaruga'] as const) segna(p, f);
    aggiorna(p, { t: 100, luogo: 'mare' } as never);
    const t = pagine(p).map((x) => x.titolo).join('|');
    for (const s of ['La Rondine', 'Scoglio del Faro', 'La luce è tornata', 'Nonna Marea']) expect(t).toContain(s);
  });
});
