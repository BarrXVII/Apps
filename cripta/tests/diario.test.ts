// Il diario del viaggio: scrive solo ciò che nel salvataggio è successo davvero, una volta sola, con la
// data giusta; i salvataggi di prima diventano ricordi senza data; niente di rotto blocca il libro.
import { MOUNTS } from '../src/game/cavalcature';
import { describe, expect, it } from 'vitest';
import { MAX_VOCI, REGOLE, REGOLA_BY_ID, aggiorna, annota, cleanDiario, dataDi, nuove, pagine, segnaLette, soglia } from '../src/game/diario';
import { loadProfile, newProfile, saveProfile, type Profile } from '../src/game/save';
import { DAY_SECS, FESTE } from '../src/game/calendar';
import { BOSS_CUB, PETS, giveBossCub } from '../src/game/pets';
import { recordBossWin } from '../src/game/rematch';
import { ENEMIES, WANDERERS, BOSSES } from '../src/game/enemies';
import { QUESTS } from '../src/game/quests';
import { ARMI } from '../src/game/weapons';
import { FISH } from '../src/game/fish';
import { HEROES } from '../src/game/heroes';
import { BIVI, CLUES, ENDINGS } from '../src/game/story';
import { REGIONS } from '../src/game/overworld';
import { SECRET_REWARDS } from '../src/game/mondo';

const disk = (raw?: unknown) => {
  let v = raw === undefined ? null : JSON.stringify(raw);
  return { getItem: () => v, setItem: (_: string, s: string) => void (v = s) };
};
const chiavi = (p: Profile) => p.diario!.voci.map((v) => v.k);

/** un salvataggio in cui è successo tutto */
function tutto(): Profile {
  const p = newProfile();
  p.runs = 3;
  p.fame = 50;
  p.bosses = [...BOSSES, ...WANDERERS].map((b) => b.id);
  p.cubs = Object.keys(BOSS_CUB);
  p.stalla = { mie: MOUNTS.map((m) => m.id) };
  p.pets = PETS.map((d) => ({ sp: d.id, name: d.defaultName, bond: 999, evo: true as const }));
  p.bossRanks = Object.fromEntries(p.bosses.map((b) => [b, { v: 6, best: 95, last: 10 }]));
  p.bestiario = { [ENEMIES[0].id]: 6000 };
  p.stat = { elite: 100, carovane: 30, cucinati: 100, raccolti: 150, commissioni: 100, taglie: 50 };
  p.torre = { best: 100, checkpoint: 100, log: [], runs: 9 };
  p.heroes = Object.fromEntries(HEROES.map((h) => [h.id, { level: 1, copies: 0, skins: ['base'], skin: 'base' }]));
  p.team = HEROES.slice(0, 3).map((h) => h.id);
  p.pietre = Object.keys(REGIONS);
  p.panorami = ['torre-vedetta-prati', ...Array.from({ length: 11 }, (_, i) => `v${i}`)];
  p.segreti = Object.keys(SECRET_REWARDS);
  p.tesori = { mappe: [], scavati: Array.from({ length: 20 }, (_, i) => i), comprate: 0 };
  p.armi = ARMI.map((a) => a.id);
  p.forgia = Object.fromEntries((['fuoco', 'ghiaccio', 'fulmine', 'veleno'] as const).map((el, i) => [ARMI[i].id, { lv: 5, el, gems: ['rubino'] }]));
  p.pesca = Object.fromEntries(FISH.map((f) => [f.id, 1]));
  p.recordPesci = Object.fromEntries(FISH.map((f) => [f.id, f.max]));
  p.casa = { visite: 2, mobili: [], posti: Object.fromEntries(Array.from({ length: 6 }, (_, i) => [`s${i}`, 'x'])) };
  p.quests = Object.fromEntries(QUESTS.map((q) => [q.id, { s: 'fatta' as const, n: 1 }]));
  p.storia = { indizi: CLUES.map((c) => c.id), scelte: Object.fromEntries(BIVI.map((b) => [b.id, b.options[0].id])), legami: {}, visioni: [], intro: [], doni: [], aiuti: {}, finale: ENDINGS[0].id };
  p.feste = Object.fromEntries(FESTE.map((f) => [`${f.id}:1`, 1]));
  p.feste['zucche:1:zucche'] = 255;
  p.mare = { barca: true, viste: ['faro', 'galeone', 'atollo', 'senzanome'], fatti: ['diario', 'lente', 'faro', 'conche', 'verita', 'nerina', 'tartaruga'] };
  p.sotto = { sigilli: [1, 2, 3], fondo: 4 };
  return p;
}

describe('il diario si scrive da solo', () => {
  it('una partita nuova comincia bianca; niente si scrive finché non succede', () => {
    const p = newProfile();
    expect(aggiorna(p, { t: 0 })).toEqual([]);
    p.runs = 1;
    expect(aggiorna(p, { t: 12, luogo: 'Pietranera' }).map((v) => v.k)).toEqual(['inizio:1']);
    expect(aggiorna(p, { t: 14 })).toEqual([]);
    expect(p.diario!.voci[0]).toMatchObject({ t: 12, l: 'Pietranera' });
  });

  it('boss, cucciolo e rivincite: ognuno la sua pagina, con squadra, tempo e grado giusti', () => {
    const p = newProfile();
    p.runs = 1;
    p.heroes = { [HEROES[0].id]: { level: 1, copies: 0, skins: ['base'], skin: 'base' } };
    p.team = [HEROES[0].id];
    p.tempo = DAY_SECS * 6;
    aggiorna(p, { t: p.tempo });
    p.bosses.push('boss-ratto');
    recordBossWin(p, 'boss-ratto', 95, 0);
    giveBossCub(p, 'boss-ratto');
    expect(aggiorna(p, { t: p.tempo, luogo: 'Prati del Vespro', amico: 'Lia' }).map((v) => v.k)).toEqual(['boss:boss-ratto', 'cucciolo:boss-ratto']);
    const g = pagine(p).at(-2)!;
    expect(g.titolo).toBe('Vittoria: Re dei Ratti');
    expect(g.testo).toContain(HEROES[0].name);
    expect(g.testo).toContain('1:35');
    expect(g.data).toBe('Estate, giorno 2 di 5 · anno 1');
    expect(g.sotto).toBe('Prati del Vespro · con Lia');
    for (let r = 1; r <= 7; r++) {
      recordBossWin(p, 'boss-ratto', 90, Math.min(5, r));
      const n = aggiorna(p, { t: p.tempo }).map((v) => v.k);
      expect(n).toEqual(r <= 5 ? [`rivincita:boss-ratto:${r}`] : []);
    }
  });

  it('i traguardi si scrivono uno alla volta, il più alto raggiunto', () => {
    expect(soglia(0, [1, 5])).toEqual([]);
    expect(soglia(undefined, [1, 5])).toEqual([]);
    expect(soglia(7, [1, 5, 10])).toEqual(['5']);
    const p = newProfile();
    for (let i = 1; i <= 12; i++) {
      p.stat.elite = i;
      aggiorna(p, { t: i });
    }
    expect(chiavi(p)).toEqual(['campioni:1', 'campioni:10']);
  });

  it('le annotazioni si scrivono una volta sola; quelle sconosciute no', () => {
    const p = newProfile();
    expect(annota(p, 'insieme', ['Lia: la strega'], { t: 5 })?.k).toBe('insieme:Lia  la strega');
    expect(annota(p, 'insieme', ['Lia: la strega'], { t: 9 })).toBeNull();
    expect(annota(p, 'boh', [], { t: 9 })).toBeNull();
    annota(p, 'scambio', ['Lia', '3'], { t: 9 }, ['Mela ×2', '']);
    expect(pagine(p).at(-1)!.testo).toMatch(/Ho dato Mela ×2, senza volere/);
  });

  it('ogni regola sa raccontare tutto quello che trova, senza buchi nei testi', () => {
    const p = tutto();
    aggiorna(p, { t: 100 });
    for (const f of FESTE) annota(p, 'festa', [f.id, '2'], { t: 200 });
    for (const s of ['primavera', 'estate', 'autunno', 'inverno']) annota(p, 'stagione', [s, '1'], { t: 1 });
    annota(p, 'barru-visto', [], { t: 1 });
    annota(p, 'aura-visto', [], { t: 1 });
    annota(p, 'insieme', ['Lia'], { t: 1 });
    annota(p, 'scambio', ['Lia', '1'], { t: 1 }, ['una mela', '3 monete']);
    const g = pagine(p);
    expect(g.length).toBe(p.diario!.voci.length);
    for (const r of REGOLE) expect(g.some((x) => x.v.k.startsWith(`${r.id}:`)), r.id).toBe(true);
    for (const x of g) {
      expect(`${x.titolo} ${x.testo}`, x.v.k).not.toMatch(/undefined|null|NaN|\[object/);
      expect(x.titolo.length, x.v.k).toBeGreaterThan(2);
      expect(x.testo.length, x.v.k).toBeLessThan(420);
    }
    expect(new Set(REGOLE.map((r) => r.id)).size).toBe(REGOLE.length);
    expect(Object.keys(REGOLA_BY_ID).length).toBe(REGOLE.length);
    // l'arrivo di Barrù resta separato dagli altri boss
    expect(chiavi(p).filter((k) => k === 'boss:boss-barru')).toEqual([]);
  });
});

describe('diario e salvataggi', () => {
  it('un salvataggio di prima si carica intero: il passato è un ricordo senza data, e non è «nuovo»', () => {
    const old = tutto() as Partial<Profile>;
    delete old.diario;
    const s = disk(old);
    const p = loadProfile(s);
    expect(p.fame).toBe(50);
    expect(p.diario!.voci.length).toBeGreaterThan(30);
    expect(p.diario!.voci.every((v) => v.t === -1 && !v.x)).toBe(true);
    expect(nuove(p)).toBe(0);
    expect(pagine(p)[0].data).toBe('Prima di questo diario');
    // ricaricando resta uguale, e niente si riscrive
    saveProfile(p, s);
    const q = loadProfile(s);
    expect(q.diario).toEqual(p.diario);
    expect(aggiorna(q, { t: 500 })).toEqual([]);
  });

  it('le pagine nuove si contano finché non si leggono', () => {
    const s = disk();
    const p = newProfile();
    p.runs = 1;
    aggiorna(p, { t: 3 });
    expect(nuove(p)).toBe(1);
    segnaLette(p);
    saveProfile(p, s);
    expect(nuove(loadProfile(s))).toBe(0);
  });

  it('un diario sporco si pulisce; le pagine di una versione più nuova restano ma non si mostrano', () => {
    expect(cleanDiario(null)).toBeUndefined();
    expect(cleanDiario({ voci: 'x' })).toBeUndefined();
    const d = cleanDiario({
      voci: [{ k: 'inizio:1', t: 5, x: ['a', 7, 'c', 'd', 'e'] }, { k: 'inizio:1', t: 9 }, null, { k: 5 }, { k: 'niente' }, { k: 'isola:nebbia', t: 'ieri', l: 'Q'.repeat(99) }, { k: 'constructor:x', t: 1 }],
      lette: 99,
    })!;
    expect(d.voci.map((v) => v.k)).toEqual(['inizio:1', 'isola:nebbia', 'constructor:x']);
    expect(d.voci[0].x).toEqual(['a', '', 'c', 'd']);
    expect(d.voci[1]).toMatchObject({ t: -1, l: 'Q'.repeat(60) });
    expect(d.lette).toBe(3);
    const p = { ...newProfile(), diario: d };
    expect(pagine(p).map((g) => g.v.k)).toEqual(['inizio:1']);
  });

  it('il libro ha un limite: si tolgono le pagine che si ripetono, mai le prime volte', () => {
    const p = newProfile();
    p.runs = 1;
    aggiorna(p, { t: 0 });
    for (let i = 0; i < MAX_VOCI + 50; i++) annota(p, 'scambio', ['Lia', String(i)], { t: i }, ['x', 'y']);
    expect(p.diario!.voci.length).toBe(MAX_VOCI);
    expect(chiavi(p)[0]).toBe('inizio:1');
    expect(chiavi(p).at(-1)).toBe(`scambio:Lia:${MAX_VOCI + 49}`);
    expect(dataDi(0)).toBe('Primavera, giorno 1 di 5 · anno 1');
  });
});
