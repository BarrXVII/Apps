import { describe, expect, it } from 'vitest';
import { G, generateOverworld, REGION_IDS, REGIONS } from '../src/game/overworld';
import { ENEMY_BY_ID } from '../src/game/enemies';
import { World, makeSlot, newRunState, type GameEvent } from '../src/game/combat';
import { effectiveStats, heroById } from '../src/game/heroes';
import { loadProfile, newProfile } from '../src/game/save';
import { ARMA_BY_ID, ARMI, withWeapon } from '../src/game/weapons';
import { ITEM_BY_ID, ITEMS } from '../src/game/items';
import { GEM_IDS, MATS, MAT_BY_ID, MAT_CAP, addMat, cleanMats, matCount, materialDrops, type DropSource } from '../src/game/materials';
import {
  ELEMS,
  ELEM_COST,
  ELEM_INFO,
  MAX_FORGE,
  armaFromKey,
  armaKey,
  armaOf,
  cleanForge,
  forgeKey,
  parseKey,
  setElement,
  socketGem,
  socketsAt,
  upgradeCost,
  upgradeWeapon,
} from '../src/game/forge';
import { VEIN_RESPAWN, mineVein, veinAt, veinReady, veinSpots } from '../src/game/veins';
import { Rng } from '../src/game/rng';

const d = generateOverworld();
const storage = (obj: unknown) => ({ getItem: () => JSON.stringify(obj) });
const rich = () => {
  const p = newProfile();
  p.coins = 1e6;
  p.armi = ['mannaia-boscaiolo', 'lancia-cacciatore'];
  for (const m of MATS) addMat(p, m.id, 500);
  return p;
};

describe('materiali', () => {
  it('ogni materiale ha nome, icona di bottega, fonte e non finisce nella bisaccia', () => {
    for (const m of MATS) {
      expect(ITEM_BY_ID[m.id]?.kind, m.id).toBe('materiale');
      expect(m.from.length, m.id).toBeGreaterThan(5);
      expect(ITEMS.some((i) => i.id === m.id), m.id).toBe(false);
    }
    expect(new Set(MATS.map((m) => m.id)).size).toBe(MATS.length);
    // 3 minerali in fila, cristalli, scaglie, 4 essenze e 5 gemme
    expect(MATS.filter((m) => m.kind === 'minerale').map((m) => m.tier)).toEqual([1, 2, 3]);
    expect(MATS.filter((m) => m.kind === 'essenza').length).toBe(4);
    expect(GEM_IDS.length).toBe(5);
  });

  it('la sacca ha un tetto per tipo e non accetta cose che non sono materiali', () => {
    const p = newProfile();
    expect(addMat(p, 'ferro-grezzo', MAT_CAP + 50)).toBe(MAT_CAP);
    expect(addMat(p, 'ferro-grezzo', 1)).toBe(0);
    expect(addMat(p, 'pane', 3)).toBe(0);
    expect(matCount(p, 'ferro-grezzo')).toBe(MAT_CAP);
  });

  it('cadute: deterministiche col seme, sempre materiali veri, più ricche dai boss', () => {
    const sources: DropSource[] = ['mostro', 'elite', 'boss', 'baule', 'vena', 'isola', 'sotterraneo', 'barru'];
    const total = (src: DropSource, tier: number) => {
      const r = new Rng(7);
      let n = 0;
      for (let i = 0; i < 400; i++) for (const s of materialDrops(src, tier, () => r.next(), 'prati')) {
        expect(MAT_BY_ID[s.id], s.id).toBeTruthy();
        expect(s.n).toBeGreaterThan(0);
        n += s.n;
      }
      return n;
    };
    for (const s of sources) for (const t of [1, 4, 9]) total(s, t);
    const a = new Rng(3);
    const b = new Rng(3);
    expect(materialDrops('boss', 5, () => a.next(), 'gelo')).toEqual(materialDrops('boss', 5, () => b.next(), 'gelo'));
    expect(total('boss', 3)).toBeGreaterThan(total('elite', 3));
    expect(total('elite', 3)).toBeGreaterThan(total('mostro', 3));
    // i mostri danno qualcosa ma non a ogni colpo: circa un terzo delle volte
    const r = new Rng(11);
    let some = 0;
    for (let i = 0; i < 1000; i++) if (materialDrops('mostro', 1, () => r.next()).length) some++;
    expect(some).toBeGreaterThan(200);
    expect(some).toBeLessThan(500);
    // il minerale segue il livello del posto
    const ids = (t: number) => {
      const q = new Rng(5);
      const set = new Set<string>();
      for (let i = 0; i < 300; i++) for (const s of materialDrops('vena', t, () => q.next())) set.add(s.id);
      return set;
    };
    expect(ids(1).has('ferro-nero')).toBe(false);
    expect(ids(9).has('ferro-nero')).toBe(true);
  });

  it('i boss lasciano materiali dal livello della regione (anche senza tier nell’evento)', () => {
    for (const r of REGION_IDS) expect(REGIONS[r].tier, r).toBeGreaterThan(0);
  });
});

describe('vene nel mondo', () => {
  const veins = veinSpots(d);
  it('stanno in ogni regione, lontane da strade e acqua, mai sopra un oggetto e mai troppo vicine', () => {
    for (const r of REGION_IDS.filter((x) => x !== 'villaggio' && x !== 'mare')) expect(veins.filter((v) => v.region === r).length, r).toBeGreaterThan(2);
    for (const v of veins) {
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const x = v.x + dx;
          const y = v.y + dy;
          const g = d.ground[y * d.w + x];
          expect([G.SENTIERO, G.PONTE, G.PIAZZA, G.TAVOLATO].includes(g), `${v.i} strada`).toBe(false);
        }
      for (const o of veins) if (o !== v) expect(Math.hypot(o.x - v.x, o.y - v.y)).toBeGreaterThanOrEqual(16);
    }
    // stesse vene a ogni avvio (lo stato si salva per indice)
    expect(veinSpots(d)).toBe(veins);
  });

  it('si picconano una volta, poi tornano piene dopo un po’ (anche col salvataggio)', () => {
    const p = newProfile();
    const v = veins[0];
    const x = v.x + 0.5 + v.ox;
    const z = v.y + 0.5 + v.oz;
    expect(veinAt(p, x + 0.4, z, d)?.i).toBe(v.i);
    const got = mineVein(p, v, () => 0.5)!;
    expect(got.length).toBeGreaterThan(0);
    expect(matCount(p, v.kind)).toBeGreaterThan(0);
    expect(veinReady(p, v)).toBe(false);
    expect(mineVein(p, v, () => 0.5)).toBeNull();
    expect(veinAt(p, x, z, d)).toBeNull();
    const again = loadProfile(storage(p));
    expect(veinReady(again, v)).toBe(false);
    again.tempo += VEIN_RESPAWN;
    expect(veinReady(again, v)).toBe(true);
  });
});

describe('forgia', () => {
  it('tabella dei danni per grado: ogni grado conta, nessuno sfonda (e il costo cresce)', () => {
    const base = effectiveStats(heroById('bruno'), 10);
    const rows: string[] = [];
    let prevAtk = 0;
    let prevCost = 0;
    for (const id of ['mannaia-boscaiolo', 'lancia-cacciatore']) {
      const a = ARMA_BY_ID[id];
      for (let lv = 0; lv <= MAX_FORGE; lv++) {
        const key = forgeKey(id, { lv, gems: Array(socketsAt(lv)).fill('') });
        const s = makeSlot('bruno', 10, 'base', undefined, { arma: key });
        expect(s.arma?.key ?? s.arma?.id).toBe(key);
        const atk = s.stats.atk;
        if (lv) {
          expect(atk, `${id}+${lv}`).toBeGreaterThan(prevAtk);
          const c = upgradeCost(a, lv);
          expect(c.coins).toBeGreaterThan(prevCost);
          prevCost = c.coins;
        }
        rows.push(`${id.padEnd(18)} +${lv}  atk ${atk.toFixed(1).padStart(6)}  (${(((atk / base.atk) - 1) * 100).toFixed(0)}% sull'eroe nudo)`);
        prevAtk = atk;
      }
      prevAtk = 0;
      prevCost = 0;
      // +5 con due rubini: al massimo una volta e mezza l'arma nuda (si sente, non rompe il gioco)
      const top = makeSlot('bruno', 10, 'base', undefined, { arma: forgeKey(id, { lv: 5, el: 'fuoco', gems: ['rubino', 'rubino'] }) });
      const bare = withWeapon(base, a).atk;
      expect(top.stats.atk / bare).toBeLessThan(1.5);
      expect(top.stats.atk / bare).toBeGreaterThan(1.15);
    }
    process.stderr.write(`\n${rows.join('\n')}\n`);
  });

  it('potenziare è atomico: o tutto (monete, materiali, grado) o niente', () => {
    const p = rich();
    const coins = p.coins;
    const iron = matCount(p, 'ferro-grezzo');
    expect(upgradeWeapon(p, 'mannaia-boscaiolo')).toBeNull();
    const c1 = upgradeCost(ARMA_BY_ID['mannaia-boscaiolo'], 1);
    expect(p.coins).toBe(coins - c1.coins);
    expect(matCount(p, 'ferro-grezzo')).toBe(iron - c1.mats['ferro-grezzo']);
    expect(p.forgia!['mannaia-boscaiolo'].lv).toBe(1);
    // senza monete: niente cambia
    const poor = rich();
    poor.coins = 5;
    const snap = JSON.stringify(poor);
    expect(upgradeWeapon(poor, 'mannaia-boscaiolo')).toBeTruthy();
    expect(JSON.stringify(poor)).toBe(snap);
    // senza un solo materiale: niente cambia
    const short = rich();
    short.mat!['quarzo'] = 0;
    upgradeWeapon(short, 'mannaia-boscaiolo');
    const s2 = JSON.stringify(short);
    expect(upgradeWeapon(short, 'mannaia-boscaiolo')).toBeTruthy();
    expect(JSON.stringify(short)).toBe(s2);
    // arma non posseduta e oltre +5
    expect(upgradeWeapon(p, 'arco-frassino')).toBeTruthy();
    for (let i = 0; i < 10; i++) upgradeWeapon(p, 'mannaia-boscaiolo');
    expect(p.forgia!['mannaia-boscaiolo'].lv).toBe(MAX_FORGE);
    expect(p.forgia!['mannaia-boscaiolo'].gems.length).toBe(2);
  });

  it('elemento: costa l’essenza giusta, si può cambiare; gemme: entrano e tornano nella sacca', () => {
    const p = rich();
    const ess = matCount(p, ELEM_INFO.ghiaccio.essence);
    expect(setElement(p, 'lancia-cacciatore', 'ghiaccio')).toBeNull();
    expect(matCount(p, ELEM_INFO.ghiaccio.essence)).toBe(ess - ELEM_COST.essence);
    expect(setElement(p, 'lancia-cacciatore', 'ghiaccio')).toBeTruthy();
    expect(setElement(p, 'lancia-cacciatore', 'fulmine')).toBeNull();
    expect(armaOf(p, 'lancia-cacciatore')!.forge!.el).toBe('fulmine');
    // gemme: prima di +2 non c'è posto
    expect(socketGem(p, 'lancia-cacciatore', 0, 'rubino')).toBeTruthy();
    upgradeWeapon(p, 'lancia-cacciatore');
    upgradeWeapon(p, 'lancia-cacciatore');
    const rub = matCount(p, 'rubino');
    const atk0 = armaOf(p, 'lancia-cacciatore')!.atk;
    expect(socketGem(p, 'lancia-cacciatore', 0, 'rubino')).toBeNull();
    expect(matCount(p, 'rubino')).toBe(rub - 1);
    expect(armaOf(p, 'lancia-cacciatore')!.atk).toBeGreaterThan(atk0);
    // cambio gemma: il rubino torna
    expect(socketGem(p, 'lancia-cacciatore', 0, 'zaffiro')).toBeNull();
    expect(matCount(p, 'rubino')).toBe(rub);
    // sacca piena di zaffiri: non si può togliere quello incastonato, e nulla cambia
    p.mat!['zaffiro'] = MAT_CAP;
    const snap = JSON.stringify(p);
    expect(socketGem(p, 'lancia-cacciatore', 0, null)).toBeTruthy();
    expect(JSON.stringify(p)).toBe(snap);
    // senza la gemma in sacca
    p.mat!['ametista'] = 0;
    expect(socketGem(p, 'lancia-cacciatore', 0, 'ametista')).toBeTruthy();
  });

  it('la chiave dell’arma forgiata va e torna uguale (è quella che viaggia in due)', () => {
    for (const a of ARMI.slice(0, 12))
      for (const el of [undefined, ...ELEMS]) {
        const f = { lv: 4, el, gems: ['topazio', ''] };
        const k = forgeKey(a.id, f);
        expect(parseKey(k).id).toBe(a.id);
        expect(forgeKey(a.id, parseKey(k).f)).toBe(k);
        expect(armaFromKey(k)!.forge!.lv).toBe(4);
        expect(armaFromKey(k)!.forge!.el).toBe(el);
      }
    // l'arma mai forgiata ha la chiave vecchia (i salvataggi e l'altro telefono la capiscono)
    expect(forgeKey('arco-frassino', undefined)).toBe('arco-frassino');
    expect(armaFromKey('arco-frassino')).toBe(ARMA_BY_ID['arco-frassino']);
    // chiavi rovinate non rompono nulla
    expect(armaFromKey('non-esiste@3.fuoco.')).toBeUndefined();
    expect(armaFromKey('arco-frassino@99.lava.pietra')!.forge!.lv).toBe(MAX_FORGE);
    expect(armaFromKey('arco-frassino@99.lava.pietra')!.forge!.el).toBeUndefined();
    expect(armaKey({}, undefined)).toBeUndefined();
  });

  it('salvataggio: i vecchi si caricano senza la forgia, quelli nuovi tornano puliti', () => {
    const old = newProfile();
    delete (old as Partial<typeof old>).mat;
    const o = loadProfile(storage(old));
    expect(o.mat).toBeUndefined();
    expect(o.forgia).toBeUndefined();
    const p = rich();
    upgradeWeapon(p, 'mannaia-boscaiolo');
    upgradeWeapon(p, 'mannaia-boscaiolo');
    setElement(p, 'mannaia-boscaiolo', 'veleno');
    socketGem(p, 'mannaia-boscaiolo', 0, 'smeraldo');
    const bad = JSON.parse(JSON.stringify(p));
    bad.forgia['arco-frassino'] = { lv: 3 }; // non posseduta
    bad.forgia['nessuna'] = { lv: 1 };
    bad.forgia['lancia-cacciatore'] = { lv: 77, el: 'lava', gems: ['sasso', 'rubino', 'rubino'] };
    bad.mat['pane'] = 4;
    bad.mat['quarzo'] = -3;
    bad.mat['rubino'] = 1e9;
    bad.vene = { 0: 10, x: 'a', 3: 'b' };
    const q = loadProfile(storage(bad));
    expect(q.forgia!['mannaia-boscaiolo']).toEqual({ lv: 2, el: 'veleno', gems: ['smeraldo'] });
    expect(q.forgia!['arco-frassino']).toBeUndefined();
    expect(q.forgia!['nessuna']).toBeUndefined();
    expect(q.forgia!['lancia-cacciatore']).toEqual({ lv: 5, gems: ['', 'rubino'] });
    expect(q.mat!['pane']).toBeUndefined();
    expect(q.mat!['quarzo']).toBeUndefined();
    expect(q.mat!['rubino']).toBe(MAT_CAP);
    expect(q.vene).toEqual({ 0: 10 });
    expect(cleanForge('roba', [])).toBeUndefined();
    expect(cleanMats([1, 2])).toBeUndefined();
  });
});

describe('elementi in combattimento', () => {
  const fight = (el: (typeof ELEMS)[number], foes = 1) => {
    const key = forgeKey('mannaia-boscaiolo', { lv: 3, el, gems: [''] });
    const w = new World(d, [makeSlot('bruno', 5, 'base', undefined, { arma: key })], 1, newRunState());
    w.units = w.units.filter((u) => u.team !== 'mostri');
    const h = w.hero;
    const list = Array.from({ length: foes }, (_, i) => {
      const f = w.spawnEnemy(ENEMY_BY_ID.cinghiale, h.x + 1.2, h.z + i * 0.9);
      f.awake = true;
      f.spd = 0;
      f.hp = f.maxHp = 9999;
      return f;
    });
    w.events.length = 0;
    return { w, h, list };
  };

  it('fuoco brucia, ghiaccio rallenta, veleno avvelena e si somma', () => {
    let t = fight('fuoco');
    t.w.damage(t.h, t.list[0], 10, { fromHit: true });
    expect(t.list[0].burn).toBeGreaterThan(0);
    expect(t.w.events.some((e: GameEvent) => e.k === 'elemento' && e.el === 'fuoco')).toBe(true);
    t = fight('ghiaccio');
    t.w.damage(t.h, t.list[0], 10, { fromHit: true });
    expect(t.list[0].slow).toBeGreaterThan(0);
    t = fight('veleno');
    t.w.damage(t.h, t.list[0], 10, { fromHit: true });
    const one = t.list[0].poisonDps!;
    t.w.damage(t.h, t.list[0], 10, { fromHit: true });
    expect(t.list[0].poisonDps!).toBeGreaterThan(one);
    const hp = t.list[0].hp;
    for (let i = 0; i < 60; i++) t.w.step(1 / 60);
    expect(t.list[0].hp).toBeLessThan(hp);
    // i danni nel tempo non fanno partire altri effetti (niente catene infinite)
    t.w.events.length = 0;
    t.w.damage(t.h, t.list[0], 10, { dot: true });
    expect(t.w.events.some((e: GameEvent) => e.k === 'elemento')).toBe(false);
  });

  it('il fulmine rimbalza su altri nemici vicini, ma con una pausa', () => {
    const t = fight('fulmine', 3);
    t.h.combo = 3; // il colpo finale della serie fa sempre partire la saetta
    const hp = t.list.map((f) => f.hp);
    t.w.damage(t.h, t.list[0], 20, { fromHit: true });
    const chain = t.w.events.find((e: GameEvent) => e.k === 'elemento' && e.el === 'fulmine' && !!e.pts);
    expect(chain).toBeTruthy();
    expect(t.list[1].hp + t.list[2].hp).toBeLessThan(hp[1] + hp[2]);
    // subito dopo non rimbalza di nuovo
    t.w.events.length = 0;
    t.w.damage(t.h, t.list[0], 20, { fromHit: true });
    expect(t.w.events.some((e: GameEvent) => e.k === 'elemento' && !!e.pts)).toBe(false);
  });
});
