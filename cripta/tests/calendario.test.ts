import { describe, expect, it } from 'vitest';
import {
  DAY_SECS,
  DAYS_PER_SEASON,
  DAYS_PER_YEAR,
  FESTE,
  calendarAt,
  calendarLine,
  clockPhase,
  dayIndex,
  festaAt,
  festaKey,
  festaTomorrow,
  festaNow,
  minutesTo,
  nextFesta,
  seasonNote,
  seasonView,
  yearDays,
  rawPhase,
  seasonFish,
  seasonWeather,
  seasonalPhase,
  snowCover,
} from '../src/game/calendar';
import { daylight } from '../src/render/sky';
import { generateOverworld, VILLAGE } from '../src/game/overworld';
import { FESTAIOLO, VillageSchedule, activityAt, findPath } from '../src/game/schedule';
import { walkable } from '../src/game/dungeon';
import { loadProfile } from '../src/game/save';
import { ITEM_BY_ID } from '../src/game/items';
import { stock } from '../src/game/shops';

/** tempo all'inizio (mezzanotte) del giorno `day` */
const dayStart = (day: number) => (day - 0.3) * DAY_SECS;
/** tempo a una certa ora "vera" di un giorno */
const at = (day: number, hour: number) => dayStart(day) + (hour / 24) * DAY_SECS;

describe('il calendario', () => {
  it('parte di mattina, il primo giorno di primavera dell’anno 1', () => {
    const c = calendarAt(0);
    expect(c).toEqual({ day: 0, season: 'primavera', dayInSeason: 1, year: 1 });
    expect(clockPhase(0)).toBeGreaterThan(0.27);
    expect(clockPhase(0)).toBeLessThan(0.33);
  });

  it('ogni stagione dura cinque giorni di gioco (un’ora e 40 minuti veri), poi si ricomincia', () => {
    const seasons = Array.from({ length: DAYS_PER_YEAR + 1 }, (_, d) => calendarAt(at(d, 12)).season);
    expect(seasons).toEqual([...['primavera', 'estate', 'autunno', 'inverno'].flatMap((x) => Array(5).fill(x)), 'primavera']);
    expect((DAYS_PER_SEASON * DAY_SECS) / 60).toBe(100);
    expect(calendarAt(at(20, 12)).year).toBe(2);
    expect(calendarAt(at(8, 12)).dayInSeason).toBe(4);
  });

  it('la stagione si vede cambiare all’alba, un po’ alla volta, mai a scatti', () => {
    // a mezzanotte il mondo è ancora quello di prima; dalle 9 e mezza è tutto cambiato
    expect(seasonView(dayStart(15) + 5)).toMatchObject({ season: 'autunno', k: 1 });
    let prev = seasonView(dayStart(15) + 5);
    let da = 0;
    let a = 0;
    for (let t = dayStart(15); t < dayStart(16); t += 1) {
      const v = seasonView(t);
      if (v.season === prev.season) expect(Math.abs(v.k - prev.k)).toBeLessThan(0.02);
      if (v.season === 'inverno' && !da) da = t;
      if (v.season === 'inverno' && v.k >= 1 && !a) a = t;
      prev = v;
    }
    expect((a - da) / 60).toBeGreaterThan(1.5);
    expect((a - da) / 60).toBeLessThan(5);
    // la prima mattina della partita è primavera piena
    expect(seasonView(0)).toMatchObject({ season: 'primavera', from: 'primavera', k: 1 });
  });

  it('il giorno cambia a mezzanotte e l’orologio non salta nemmeno cambiando stagione', () => {
    for (const d of [1, 2, 5, 10, 15, 20, 40]) {
      expect(dayIndex(dayStart(d) - 0.5)).toBe(d - 1);
      expect(dayIndex(dayStart(d) + 0.5)).toBe(d);
      const before = clockPhase(dayStart(d) - 0.5);
      const after = clockPhase(dayStart(d) + 0.5);
      expect(before).toBeGreaterThan(0.99);
      expect(after).toBeLessThan(0.01);
    }
  });

  it('l’orologio va sempre avanti', () => {
    let prev = -1;
    for (let t = 0; t < DAY_SECS * 30; t += 7) {
      const T = dayIndex(t) + clockPhase(t);
      expect(T).toBeGreaterThan(prev);
      prev = T;
    }
  });

  it('d’inverno la notte dura di più, d’estate di meno', () => {
    const nightShare = (season: Parameters<typeof seasonalPhase>[1]) => {
      let n = 0;
      for (let i = 0; i < 1000; i++) if (daylight(seasonalPhase(i / 1000, season)) < 0.3) n++;
      return n / 1000;
    };
    expect(nightShare('inverno')).toBeGreaterThan(nightShare('primavera') + 0.08);
    expect(nightShare('estate')).toBeLessThan(nightShare('primavera') - 0.05);
    expect(rawPhase(0)).toBeCloseTo(0.3);
  });

  it('una festa sola per stagione (in autunno due che si alternano), al giorno giusto della loro stagione, annunciate il giorno prima', () => {
    expect(new Set(FESTE.map((f) => f.season)).size).toBe(4);
    const seen = new Set<string>();
    for (let d = 0; d < DAYS_PER_YEAR * 2; d++) {
      const f = festaAt(at(d, 12));
      if (!f) continue;
      seen.add(f.id);
      const c = calendarAt(at(d, 12));
      expect(c.season).toBe(f.season);
      expect(c.dayInSeason).toBe(f.day);
      // il giorno prima si annuncia
      expect(festaTomorrow(at(d - 1, 12))?.id).toBe(f.id);
      // dura un giorno solo
      expect(festaAt(at(d + 1, 12))?.id).not.toBe(f.id);
    }
    expect(seen.size).toBe(FESTE.length);
    expect(nextFesta(0)).toEqual({ festa: FESTE[0], days: 2 });
    expect(festaKey(FESTE[0], at(22, 12))).toBe('disgelo:502');
    // mai due feste vicine: fra una e l'altra passano almeno quattro giorni
    const giorni = Array.from({ length: DAYS_PER_YEAR * 2 }, (_, d) => d).filter((d) => festaAt(at(d, 12)));
    expect(giorni).toHaveLength(8);
    for (let i = 1; i < giorni.length; i++) expect(giorni[i] - giorni[i - 1]).toBeGreaterThanOrEqual(4);
    expect(calendarLine(0)).toContain('Primavera, giorno 1');
    for (const f of FESTE) {
      for (const g of f.goods) expect(ITEM_BY_ID[g], g).toBeTruthy();
      expect(ITEM_BY_ID[f.reward.item]).toBeTruthy();
    }
  });

  it('la festa è in corso dalle 9 a mezzanotte, e la targhetta lo dice', () => {
    const ora = (d: number, h: number) => minutesTo(at(0, 8), d, h) * 60 + at(0, 8);
    expect(festaNow(ora(2, 8.8))).toBeNull();
    expect(festaNow(ora(2, 9.2))?.id).toBe('disgelo');
    expect(festaNow(at(3, 0.1))).toBeNull();
    expect(seasonNote(at(1, 12)).text).toBe('Domani è festa');
    expect(seasonNote(ora(2, 8)).text).toContain('alle 9');
    expect(seasonNote(ora(2, 14))).toMatchObject({ ora: true, text: 'Festa in piazza!' });
    const anno = yearDays(at(33, 12));
    expect(anno).toHaveLength(DAYS_PER_YEAR);
    expect(anno[0].day).toBe(20);
    expect(anno.filter((g) => g.oggi).map((g) => g.day)).toEqual([33]);
    expect(anno.filter((g) => g.festa)).toHaveLength(4);
  });

  it('il meteo cambia con la stagione: d’inverno al villaggio la pioggia è neve', () => {
    const r = () => 0.99;
    expect(seasonWeather('inverno', 'villaggio', 'pioggia', r)).toBe('neve');
    expect(seasonWeather('inverno', 'dune', 'sabbia', r)).toBe('sabbia');
    expect(seasonWeather('estate', 'prati', 'pioggia', () => 0.1)).toBe('sereno');
    expect(seasonWeather('estate', 'gelo', 'tormenta', r)).toBe('neve');
    let snow = 0;
    for (let i = 0; i < 400; i++) if (seasonWeather('inverno', 'prati', 'sereno', Math.random) === 'neve') snow++;
    expect(snow).toBeGreaterThan(80);
  });

  it('pesci e piatti di stagione', () => {
    expect(seasonFish('inverno', 'villaggio', 'carpa', () => 0.05)).toBe('salmone-brina');
    expect(seasonFish('inverno', 'dune', 'pesce-oasi', () => 0.05)).toBe('pesce-oasi');
    expect(seasonFish('primavera', 'prati', 'persico', () => 0.1)).toBe('trota');
    expect(seasonFish('estate', 'prati', 'carpa-dorata', () => 0)).toBe('carpa-dorata');
    const p = loadProfile({ getItem: () => null });
    const has = (id: string) => stock('taverna', p, { potions: 3 }).some((o) => o.id === `item:${id}`);
    p.tempo = at(1, 12);
    expect(has('frittata-asparagi')).toBe(true);
    expect(has('vin-brule-festa')).toBe(false);
    p.tempo = at(15, 12);
    expect(has('vin-brule-festa')).toBe(true);
    // le cose delle feste non si vendono nelle botteghe normali
    expect(has('torta-zucca')).toBe(false);
  });

  it('la neve copre il terreno d’inverno e si scioglie col disgelo', () => {
    expect(snowCover(at(1, 12))).toBe(0);
    expect(snowCover(at(15, 0.2))).toBe(0);
    expect(snowCover(at(15, 12))).toBe(1);
    expect(snowCover(at(19, 23))).toBe(1);
    expect(snowCover(at(20, 0.2))).toBe(1);
    expect(snowCover(at(20, 13))).toBe(0);
  });

  it('un salvataggio vecchio, senza calendario, si carica e parte dal primo giorno', () => {
    const old = { v: 1, coins: 50, heroes: {}, team: [], tempo: 4321, quests: {} };
    const p = loadProfile({ getItem: () => JSON.stringify(old) });
    expect(p.tempo).toBe(4321);
    expect(p.feste).toEqual({});
    const bad = loadProfile({ getItem: () => JSON.stringify({ ...old, feste: { 'disgelo:1': 'x', 'zucche:1': 3, nope: [1] } }) });
    expect(bad.feste).toEqual({ 'zucche:1': 3 });
  });
});

describe('gli orari del villaggio', () => {
  const d = generateOverworld();
  const npcs = d.npcs.map((n) => ({ ...n }));
  npcs.push({ id: FESTAIOLO, x: -99, y: -99, face: 0 });
  const sch = new VillageSchedule(d, npcs, VILLAGE);
  const inn = d.houses.find((h) => h.shop === 'taverna')!;
  const inInn = (x: number, z: number) => x > inn.x && x < inn.x + inn.w && z > inn.y && z < inn.y + inn.h;

  it('di giorno al lavoro, la sera alla locanda, di notte a casa', () => {
    expect(activityAt('normale', false, 10)).toBe('lavoro');
    expect(activityAt('normale', false, 20)).toBe('locanda');
    expect(activityAt('normale', false, 2)).toBe('casa');
    expect(activityAt('gufo', false, 2)).toBe('lavoro');
    expect(activityAt('guardia', false, 3)).toBe('lavoro');
    expect(activityAt('normale', true, 16)).toBe('festa');
  });

  it('ognuno ha una casa vera, un posto alla locanda e uno in piazza, tutti su caselle libere', () => {
    for (const p of Object.values(sch.plans)) {
      for (const s of [p.home, p.inn, p.square, p.work]) expect(walkable(d, s.x, s.y), `${p.id} ${s.x},${s.y}`).toBe(true);
    }
    expect(sch.plans.rocco.home).not.toEqual(sch.plans.rocco.work);
    // i mercanti lontani non hanno orari
    expect(sch.plans.melusina).toBeUndefined();
    // la festaiola c'è
    expect(sch.plans[FESTAIOLO]).toBeTruthy();
  });

  it('la sera molti sono alla locanda, di notte dormono e di giorno lavorano', () => {
    // giorno 15: inverno, senza feste (ore vere): fa freddo, ci si scalda in locanda
    const evening = sch.places(at(15, 20.6));
    const atInn = evening.filter((p) => inInn(p.x, p.z) && !p.moving);
    expect(atInn.length).toBeGreaterThan(8);
    const night = sch.places(at(15, 23.9) + DAY_SECS * 0.08);
    const asleep = night.filter((p) => p.asleep);
    expect(asleep.length).toBeGreaterThan(8);
    // il becchino e il capitano no
    expect(night.find((p) => p.id === 'becchino')!.asleep).toBe(false);
    expect(night.find((p) => p.id === 'capitano')!.asleep).toBe(false);
    const noon = sch.places(at(1, 12));
    for (const p of noon) {
      if (p.id === FESTAIOLO) continue;
      const w = sch.plans[p.id].work;
      if (sch.plans[p.id].kind === 'gufo') continue;
      expect(Math.hypot(p.x - w.x - 0.5, p.z - w.y - 0.5), p.id).toBeLessThan(0.01);
    }
    // la locanda non chiude: Fabio e Antonella sempre al loro posto
    for (const t of [at(1, 3), at(1, 12), at(1, 20)]) expect(sch.atWork('fabio', t)).toBe(true);
    expect(sch.atWork('rocco', at(1, 12))).toBe(true);
    expect(sch.atWork('rocco', at(2, 2))).toBe(false);
  });

  it('camminano a piccoli passi, senza salti, e mai dentro i muri', () => {
    const t0 = at(8, 17.8);
    let prev = new Map(sch.places(t0).map((p) => [p.id, p]));
    let moved = 0;
    for (let t = t0; t < t0 + 260; t += 0.25) {
      for (const p of sch.places(t)) {
        const q = prev.get(p.id)!;
        if (p.moving) {
          moved++;
          expect(walkable(d, Math.floor(p.x), Math.floor(p.z)), `${p.id} ${p.x},${p.z}`).toBe(true);
        }
        if (!p.away && !q.away && !p.asleep && !q.asleep) expect(Math.hypot(p.x - q.x, p.z - q.z), p.id).toBeLessThan(0.6);
        prev.set(p.id, p);
      }
    }
    expect(moved).toBeGreaterThan(100);
    prev = new Map();
  });

  it('nei giorni di festa si radunano in piazza e arriva la festaiola', () => {
    const fd = FESTE[0];
    const day = (Object.keys(Array(40).fill(0)) as unknown as number[]).map(Number).find((x) => festaAt(at(x, 12))?.id === fd.id)!;
    const party = sch.places(at(day, 17));
    const near = party.filter((p) => Math.hypot(p.x - VILLAGE.x, p.z - VILLAGE.y) < 10 && !p.moving);
    expect(near.length).toBeGreaterThan(10);
    const v = party.find((p) => p.id === FESTAIOLO)!;
    expect(v.away).toBe(false);
    expect(sch.placeOf(FESTAIOLO, at(day + 1, 12))!.away).toBe(true);
  });

  it('i percorsi seguono le caselle libere', () => {
    const a = sch.plans.rocco.work;
    const b = sch.plans.rocco.inn;
    const p = findPath(d, a.x, a.y, b.x, b.y)!;
    expect(p).toBeTruthy();
    expect(p.total).toBeGreaterThan(5);
    for (const q of p.pts) expect(walkable(d, Math.floor(q.x), Math.floor(q.y))).toBe(true);
  });
});

describe('le feste', async () => {
  const F = await import('../src/game/feste');
  const { NPCS } = await import('../src/game/quests');
  const d = generateOverworld();

  it('la festaiola esiste e vende solo le cose della festa', () => {
    expect(NPCS[FESTAIOLO].name).toBe('Gelsomina');
    const p = loadProfile({ getItem: () => null });
    p.coins = 1000;
    const f = FESTE[2];
    const offers = F.festaOffers(p, f);
    expect(offers.map((o) => o.id)).toEqual(f.goods.map((g) => `item:${g}`));
    expect(F.buyFesta(p, f, offers[0].id)).toContain('nella bisaccia');
    expect(p.coins).toBe(1000 - offers[0].price);
  });

  it('il premio si prende una volta sola per festa ogni anno', () => {
    const p = loadProfile({ getItem: () => null });
    const f = FESTE[0];
    const t = at(1, 12);
    const c0 = p.coins;
    expect(F.giveReward(p, f, t)).toContain('vinta');
    expect(p.coins).toBe(c0 + f.reward.coins);
    expect(F.giveReward(p, f, t)).toBeNull();
    expect(F.festaWon(p, f, at(22, 12))).toBe(false);
    // un premio preso col calendario vecchio non chiude la festa di quest'anno
    expect(F.festaWon({ feste: { 'disgelo:1': 1 } }, f, t)).toBe(false);
    expect(p.feste).toEqual({ 'disgelo:501': 1 });
  });

  it('zucche nascoste e lanterne su caselle libere, uguali per tutti nello stesso anno', () => {
    const a = F.pumpkinSpots(d, VILLAGE, 1);
    expect(a).toHaveLength(F.HUNT_N);
    expect(F.pumpkinSpots(d, VILLAGE, 1)).toEqual(a);
    for (const s of a) expect(walkable(d, s.x, s.y)).toBe(true);
    const g = new F.LanternGame(d, VILLAGE, 5);
    expect(g.lanterns.length).toBeGreaterThanOrEqual(F.LANTERN_GOAL);
    // si va a prendere ogni lanterna
    for (let k = 0; k < 2000 && !g.over; k++) {
      const l = g.lanterns.find((x) => !x.caught)!;
      g.update(0.05, l.x, l.z);
    }
    expect(g.won).toBe(true);
    expect(F.countBits(0b1011)).toBe(3);
  });

  it('i lumini si accendono tutti se si corre, e la torcia si spegne se si sta fermi', () => {
    const a = F.luminiSpots(d, VILLAGE, 1);
    expect(a).toHaveLength(F.LUMINI_N);
    for (const s of a) expect(walkable(d, s.x, s.y)).toBe(true);
    const fermo = new F.LuminiGame(d, VILLAGE, 1);
    for (let k = 0; k < 2000 && !fermo.over; k++) fermo.update(0.05, 0, 0);
    expect(fermo.won).toBe(false);
    // al passo di un eroe che corre (6 caselle al secondo, con un po' di giri) ce la si fa
    const g = new F.LuminiGame(d, VILLAGE, 1);
    let x = VILLAGE.x + 3, z = VILLAGE.y + 7;
    for (let k = 0; k < 4000 && !g.over; k++) {
      const n = g.spots.filter((s) => !s.acceso).sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z))[0];
      const dd = Math.hypot(n.x - x, n.z - z) || 1;
      x += ((n.x - x) / dd) * 0.05 * 4.4;
      z += ((n.z - z) / dd) * 0.05 * 4.4;
      g.update(0.05, x, z);
    }
    expect(g.won).toBe(true);
  });

  it('la gara della zucca ha un vincitore e la danza conta i passi a tempo', () => {
    const list = F.pumpkinContest(3);
    expect(list).toHaveLength(3);
    const h = F.heaviest(list);
    for (const p of list) expect(p.kg).toBeLessThanOrEqual(list[h].kg);
    expect(new Set(list.map((p) => p.kg)).size).toBe(3);
    const beats = F.danceBeats(1);
    expect(beats).toHaveLength(F.DANCE_STEPS);
    const taken = new Set<number>();
    expect(F.danceHit(beats[3] + 0.05, beats, taken)).toBe(3);
    expect(F.danceHit(beats[3] + 0.3, beats, taken)).toBe(-1);
  });
});

describe('la locanda la sera', () => {
  it('ogni sera ci va solo una parte del paese, a caso; Cecilia c’è sempre, anche di notte', () => {
    const d = generateOverworld();
    const v = new VillageSchedule(d, d.npcs.map((n) => ({ ...n })), VILLAGE, () => false);
    const at = (day: number, hr: number) => {
      let t = day * DAY_SECS;
      while (Math.abs(clockPhase(t) * 24 - hr) > 0.05) t += 5;
      return t;
    };
    const normals = Object.values(v.plans).filter((p) => p.kind === 'normale').length;
    const groups: string[] = [];
    for (let day = 3; day < 23; day++) {
      const goers = v.places(at(day, 20.5)).filter((p) => p.act === 'locanda' && v.plans[p.id].kind === 'normale').map((p) => p.id);
      expect(goers.length, `giorno ${day}`).toBeLessThanOrEqual(normals * 0.5);
      groups.push(goers.sort().join(','));
      expect(v.placeOf('cecilia', at(day, 20.5))!.act).toBe('locanda');
      expect(v.placeOf('cecilia', at(day, 2))!.act).toBe('locanda');
    }
    // sere diverse, gente diversa
    expect(new Set(groups).size).toBeGreaterThan(15);
  });
});
