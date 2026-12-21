import { describe, expect, it } from 'vitest';
import { FLOOR } from '../src/game/dungeon';
import { ITEM_BY_ID, RECIPES, countItem, rollLoot } from '../src/game/items';
import { COLTURE, COLTURA_BY_ID, BAGNATO_SECS, bagnato, chiedi, chiudi, cleanEsito, cleanOp, compraSemi, crescita, esegui, faiDaSe, manca, maturo, orto, piove, pronto, rispondi, stadio } from '../src/game/orto';
import { overworld } from '../src/game/overworld';
import { loadProfile, newProfile, saveProfile, type Profile } from '../src/game/save';
import { itemIcon } from '../src/ui/icons';
import { DAY_SECS, seasonAt } from '../src/game/calendar';
void itemIcon;

const disk = (p: unknown) => ({ getItem: () => JSON.stringify(p) });
const half = () => 0.5;
/** semi + piante seminate + raccolti: per contare che niente nasca o sparisca */
const conta = (ps: Profile[], c: string) => ps.reduce((a, p) => a + (p.orto?.semi[c] ?? 0) + (p.orto?.letti.filter((l) => l.c === c).length ?? 0) + (p.orto?.sospesi.filter((q) => q.c === c).length ?? 0), 0);

describe('orto: crescita e azioni', () => {
  it('ogni coltura dà un oggetto che esiste e che serve in cucina', () => {
    for (const c of COLTURE) {
      expect(ITEM_BY_ID[c.item], c.id).toBeTruthy();
      expect(RECIPES.some((r) => r.inputs[c.item]), c.id).toBe(true);
      expect(c.max).toBeGreaterThanOrEqual(c.min);
    }
    for (const r of RECIPES) for (const i of Object.keys(r.inputs)) if (i !== 'pesce') expect(ITEM_BY_ID[i], r.id).toBeTruthy();
  });

  it('la verdura dell’orto non esce mai dai bauli', () => {
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 400; i++) for (const it of rollLoot(8, rnd, true).items) expect(ITEM_BY_ID[it.id].orto, it.id).toBeFalsy();
  });

  it('semina, acqua e raccolto; bagnata cresce circa tre volte più in fretta', () => {
    const p = newProfile();
    const now = 100;
    expect(faiDaSe(p, { k: 'semina', i: 0, c: 'carota' }, now, half).ok).toBe(true);
    expect(orto(p).semi.carota).toBe(2);
    expect(faiDaSe(p, { k: 'semina', i: 0, c: 'erbe' }, now, half).ok).toBe(false);
    expect(orto(p).semi.erbe).toBe(3);
    expect(faiDaSe(p, { k: 'raccolto', i: 0 }, now, half).ok).toBe(false);
    faiDaSe(p, { k: 'semina', i: 1, c: 'carota' }, now, half);
    expect(faiDaSe(p, { k: 'acqua', i: 1 }, now, half).ok).toBe(true);
    // già bagnata: non si spreca acqua
    expect(faiDaSe(p, { k: 'acqua', i: 1 }, now + 5, half).ok).toBe(false);
    const [dry, wet] = orto(p).letti;
    const t = now + 200;
    expect(crescita(wet, t) / crescita(dry, t)).toBeCloseTo(1 / 0.35, 3);
    expect(stadio(dry, now)).toBe(0);
    expect(bagnato(wet, t)).toBe(true);
    expect(bagnato(wet, now + BAGNATO_SECS + 1)).toBe(false);
    expect(manca(wet, t)).toBeLessThan(manca(dry, t));
    // senza cure matura lo stesso: rallenta, non muore
    expect(pronto(dry, now + 3 * DAY_SECS)).toBe(true);
    const r = faiDaSe(p, { k: 'raccolto', i: 0 }, now + 3 * DAY_SECS, half);
    expect(r.ok).toBe(true);
    expect(countItem(p.inv, 'carota')).toBe(r.n);
    expect(orto(p).letti[0].c).toBeUndefined();
    expect(p.stat.raccolti).toBe(1);
  });

  it('la crescita non dipende da quante volte si guarda, e conta la stagione', () => {
    const l = { c: 'zucca', g: 0, w: 900, u: 0 };
    const once = crescita(l, 1000);
    const st = { ...l };
    for (let t = 37; t < 1000; t += 37) (st.g = crescita(st, t)), (st.u = t);
    expect(crescita(st, 1000)).toBeCloseTo(once, 6);
    // la stessa pianta in primavera e in autunno
    const aut = Array.from({ length: 28 }, (_, d) => d * DAY_SECS + 60).find((t) => seasonAt(t) === 'autunno')!;
    const a = crescita({ c: 'zucca', g: 0, w: 1e9, u: aut }, aut + 300), pr = crescita({ c: 'zucca', g: 0, w: 1e9, u: 60 }, 360);
    expect(a).toBeGreaterThan(pr * 1.5);
    expect(maturo({ c: 'zucca', g: 0, w: 0, u: 0 }, 1e7)).toBe(1);
  });

  it('bisaccia piena: il raccolto va nel forziere di casa, non si perde', () => {
    const p = newProfile();
    p.inv = Array.from({ length: 24 }, () => ({ id: 'bomba', n: ITEM_BY_ID.bomba.stack }));
    orto(p).letti[2] = { c: 'pomodoro', g: 9999, w: 0, u: 0 };
    const r = faiDaSe(p, { k: 'raccolto', i: 2 }, 10, half);
    expect(r.dove).toMatchObject({ item: 'pomodoro', casa: r.n });
    expect(p.stash.find((s) => s.id === 'pomodoro')?.n).toBe(r.n);
  });

  it('i semi si comprano in un colpo solo; la pioggia bagna i letti seminati', () => {
    const p = newProfile();
    p.coins = 10;
    expect(compraSemi(p, 'zucca', 5)).toMatch(/monete/);
    expect(p.coins).toBe(10);
    expect(compraSemi(p, 'zucca', 1)).toBeNull();
    expect([p.coins, orto(p).semi.zucca]).toEqual([1, 1]);
    faiDaSe(p, { k: 'semina', i: 0, c: 'zucca' }, 0, half);
    expect(piove(orto(p), 50)).toBe(true);
    expect(piove(orto(p), 51)).toBe(false);
    expect(bagnato(orto(p).letti[0], 100)).toBe(true);
    expect(bagnato(orto(p).letti[1], 100)).toBe(false);
  });
});

describe('orto in due: un orto solo, niente doppioni e niente perdite', () => {
  const coppia = () => {
    const host = newProfile(), guest = newProfile();
    const o = orto(host);
    orto(guest);
    return { host, guest, o };
  };

  it('il seme dell’ospite finisce nel letto una volta sola, anche se la richiesta arriva tre volte', () => {
    const { host, guest, o } = coppia();
    const tot = conta([host, guest], 'carota');
    const q = chiedi(guest, o.id, { k: 'semina', i: 3, c: 'carota' });
    if (typeof q === 'string') throw new Error(q);
    expect(guest.orto!.semi.carota).toBe(2);
    const r1 = rispondi(o, q, 100, half), r2 = rispondi(o, q, 140, half), r3 = rispondi(o, q, 900, half);
    expect([r1.nuovo, r2.nuovo, r3.nuovo]).toEqual([true, false, false]);
    expect(r2.e).toEqual(r1.e);
    expect(o.letti[3]).toMatchObject({ c: 'carota', u: 100 });
    expect(chiudi(guest, q.id, r1.e)).toBeTruthy();
    expect(chiudi(guest, q.id, r2.e)).toBeNull();
    expect(conta([host, guest], 'carota')).toBe(tot);
  });

  it('letto già preso: il seme torna nel sacchetto', () => {
    const { host, guest, o } = coppia();
    const q = chiedi(guest, o.id, { k: 'semina', i: 0, c: 'erbe' });
    faiDaSe(host, { k: 'semina', i: 0, c: 'cipolla' }, 10, half);
    if (typeof q === 'string') throw new Error(q);
    const { e } = rispondi(o, q, 11, half);
    expect(e.ok).toBe(false);
    chiudi(guest, q.id, e);
    expect(guest.orto!.semi.erbe).toBe(3);
    expect(o.letti[0].c).toBe('cipolla');
  });

  it('tutti e due raccolgono lo stesso letto: uno solo prende la roba', () => {
    const { host, guest, o } = coppia();
    o.letti[5] = { c: 'fragole', g: 9999, w: 0, u: 0 };
    const q = chiedi(guest, o.id, { k: 'raccolto', i: 5 });
    if (typeof q === 'string') throw new Error(q);
    const mio = faiDaSe(host, { k: 'raccolto', i: 5 }, 20, half);
    const suo = rispondi(o, q, 21, half).e;
    expect(mio.ok).toBe(true);
    expect(suo.ok).toBe(false);
    chiudi(guest, q.id, suo);
    expect(countItem(host.inv, 'fragole')).toBe(mio.n);
    expect(countItem(guest.inv, 'fragole')).toBe(0);
  });

  it('linea caduta dopo il raccolto: al ritorno arriva lo stesso esito, una volta', () => {
    const { host, guest, o } = coppia();
    o.letti[1] = { c: 'pomodoro', g: 9999, w: 0, u: 0 };
    const q = chiedi(guest, o.id, { k: 'raccolto', i: 1 });
    if (typeof q === 'string') throw new Error(q);
    const { e } = rispondi(o, q, 20, half);
    // la risposta si perde; tutti e due chiudono e riaprono il gioco
    const g2 = loadProfile(disk(guest)), h2 = loadProfile(disk(host));
    expect(g2.orto!.sospesi).toHaveLength(1);
    expect(h2.orto!.esiti[q.id]).toEqual(e);
    const again = rispondi(h2.orto!, g2.orto!.sospesi[0], 500, () => 0.99);
    expect(again.nuovo).toBe(false);
    chiudi(g2, q.id, again.e);
    expect(countItem(g2.inv, 'pomodoro')).toBe(e.n);
    expect(g2.orto!.sospesi).toHaveLength(0);
    expect(h2.orto!.letti[1].c).toBeUndefined();
  });

  it('messaggi storti si scartano', () => {
    expect(cleanOp({ id: 'a', a: 'x', k: 'semina', i: 0, c: 'drago' })).toBeNull();
    expect(cleanOp({ id: 'a', a: 'x', k: 'raccolto', i: 99 })).toBeNull();
    expect(cleanOp({ id: 'a', a: 'x', k: 'raccolto', i: 1.5 })).toBeNull();
    expect(cleanOp(null)).toBeNull();
    expect(cleanEsito({ ok: true, c: 'zucca', n: 9999 })!.n).toBe(COLTURA_BY_ID.zucca.max);
    expect(cleanEsito({ ok: 'sì' })).toBeNull();
    expect(esegui(orto(newProfile()), { k: 'acqua', i: 40 }, 0, half).ok).toBe(false);
  });
});

describe('orto: salvataggi e mappa', () => {
  it('si salva e si ricarica uguale; un salvataggio vecchio o rotto non perde niente', () => {
    const p = newProfile();
    p.tempo = 500;
    faiDaSe(p, { k: 'semina', i: 4, c: 'carota' }, 480, half);
    faiDaSe(p, { k: 'acqua', i: 4 }, 490, half);
    let raw = '';
    saveProfile(p, { setItem: (_, v) => void (raw = v) });
    expect(loadProfile({ getItem: () => raw }).orto).toEqual(p.orto);
    const old = newProfile() as Partial<Profile>;
    old.coins = 777;
    expect(loadProfile(disk(old)).orto).toBeUndefined();
    expect(loadProfile(disk(old)).coins).toBe(777);
    const bad = loadProfile(disk({ ...newProfile(), tempo: 100, orto: { letti: [{ c: 'xx', g: 'a' }, { c: 'erbe', g: 3, w: 1e12, u: 1e12 }], semi: { erbe: -4, zucca: 1e9, boh: 3 }, sospesi: [{}, 4], esiti: { a: 1 } } }));
    expect(bad.orto!.letti).toHaveLength(8);
    expect(bad.orto!.letti[0].c).toBeUndefined();
    expect(bad.orto!.letti[1].u).toBeLessThanOrEqual(100);
    expect(bad.orto!.semi).toEqual({ zucca: 99 });
    expect(bad.orto!.sospesi).toEqual([]);
  });

  it('sta nel villaggio, si entra dal cancelletto e si gira attorno a ogni letto', () => {
    const d = overworld();
    const o = d.orto;
    expect(o.letti).toHaveLength(8);
    const at = (x: number, y: number) => d.tiles[y * d.w + x];
    const seen = new Set<string>();
    const q = [[o.varco.x, o.varco.y + 1]];
    while (q.length) {
      const [x, y] = q.pop()!;
      const k = `${x},${y}`;
      if (seen.has(k) || at(x, y) !== FLOOR || x < o.x0 || x >= o.x0 + o.w || y < o.y0 || y > o.y0 + o.h) continue;
      seen.add(k);
      q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    for (const l of o.letti) {
      expect(at(l.x, l.y)).not.toBe(FLOOR);
      expect(seen.has(`${l.x},${l.y + 1}`) && seen.has(`${l.x + 1},${l.y + 1}`)).toBe(true);
    }
    // lontano dalla Torre di Guardia e dalla sua scala
    const t = d.watchtower;
    expect(o.y0 > t.y0 + 12 || o.x0 > t.x0 + 12).toBe(true);
  });
});
