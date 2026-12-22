import { describe, expect, it } from 'vitest';
import { DAY_SECS, FESTE, SEASON_IDS, festaTomorrow, isTemperate } from '../src/game/calendar';
import { ATTESA, STRATI, UmoreMusica, type MusicaIn } from '../src/game/musica';
import { fraseDelMomento } from '../src/game/stagioni';
import { CAL_V, dataDi, pagine } from '../src/game/diario';
import { G, O, generateOverworld, VILLAGE } from '../src/game/overworld';
import { loadProfile } from '../src/game/save';
import { stock } from '../src/game/shops';
import { postiStagione } from '../src/render/arredistagione';

const at = (day: number, hour: number) => (day - 0.3 + hour / 24) * DAY_SECS;

describe('gli abitanti parlano della stagione', () => {
  it('la vigilia e il giorno della festa la prima chiacchiera è quella', () => {
    for (const f of FESTE) {
      const day = Array.from({ length: 40 }, (_, d) => d).find((d) => festaTomorrow(at(d, 12))?.id === f.id);
      expect(day, f.id).toBeDefined();
      expect(fraseDelMomento('rocco', at(day! + 1, 15), 0), f.id).toMatch(/[Oo]ggi|È la|Festa/);
    }
    expect(fraseDelMomento('rocco', at(1, 12), 0)).toContain('Domani');
  });
  it('poi una frase di stagione, poi le loro di sempre', () => {
    const viste = new Set<string>();
    for (const [i, d] of [0, 5, 10, 15].entries()) {
      const s = fraseDelMomento('tito', at(d, 15), 1);
      expect(s, SEASON_IDS[i]).toBeTruthy();
      viste.add(s!);
    }
    expect(viste.size).toBe(4);
    expect(fraseDelMomento('rocco', at(0, 12), 2)).toBeNull();
  });
});

describe('merce e salvataggi', () => {
  it('l’ambulante cambia merce con la stagione del mondo, non con il mese vero', () => {
    const p = loadProfile({ getItem: () => null });
    const now = new Date(2026, 6, 1);
    const m = (d: number) => stock('ambulante', p, { potions: 1, now, tempo: at(d, 12) }).map((o) => o.id).join();
    expect(new Set([m(0), m(5), m(10), m(15)]).size).toBeGreaterThan(2);
    expect(stock('ambulante', p, { potions: 1, now, tempo: at(15, 12) })[0].tag).toBe('inverno');
  });

  it('un salvataggio col calendario lungo tiene le date delle pagine, i premi e il tempo', () => {
    const t = 20 * DAY_SECS;
    const old = { v: 1, coins: 9, heroes: {}, team: [], tempo: t, quests: {}, feste: { 'disgelo:1': 1, 'zucche:1:zucche': 5 }, diario: { voci: [{ k: 'inizio:1', t: 10 }, { k: 'boss:boss-ratto', t }, { k: 'pietra:prati', t: -1 }], lette: 3 } };
    const p = loadProfile({ getItem: () => JSON.stringify(old) });
    expect(p.tempo).toBe(t);
    expect(p.calV).toBe(CAL_V);
    expect(p.feste).toEqual(old.feste);
    const g = pagine(p);
    expect(g[0].data).toBe('Primavera, giorno 1 di 7 · anno 1');
    expect(g[1].data).toBe('Autunno, giorno 7 di 7 · anno 1');
    // riaprendo non cambia più niente, e le pagine nuove usano il calendario nuovo
    const q = loadProfile({ getItem: () => JSON.stringify(p) });
    expect(pagine(q).map((x) => x.data)).toEqual(g.map((x) => x.data));
    expect(dataDi(t)).toContain('di 5');
    // chi aveva le stagioni di due giorni tiene le sue date
    const due = loadProfile({ getItem: () => JSON.stringify({ ...old, calV: 2 }) });
    expect(pagine(due)[1].data).toBe('Autunno, giorno 1 di 2 · anno 3');
  });
});

describe('le cose di stagione nel villaggio', () => {
  it('stanno nel verde, lontane da strade, case, lampioni e gente', () => {
    const d = generateOverworld();
    const l = postiStagione(d);
    expect(l.length).toBeGreaterThan(30);
    expect(postiStagione(d)).toEqual(l);
    for (const p of l) {
      expect(Math.hypot(p.x - VILLAGE.x, p.y - VILLAGE.y)).toBeGreaterThan(11);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) expect(d.ground[(p.y + dy) * d.w + p.x + dx]).toBe(G.ERBA);
      expect(d.obj[p.y * d.w + p.x]).toBe(O.NULLA);
      for (const q of l) if (q !== p) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(4);
    }
  });
});

describe('la musica segue il gioco', () => {
  const calmo: MusicaIn = { luogo: 'mondo', region: 'prati', boss: false, bossVita: 1, nemici: 0, ombre: 0, vita: 1, notte: 0, stagione: 'primavera', festa: false };
  const vai = (u: UmoreMusica, secs: number, i: Partial<MusicaIn>) => {
    let r = u.passo(0, { ...calmo, ...i });
    for (let t = 0; t < secs; t += 0.1) r = u.passo(0.1, { ...calmo, ...i });
    return r;
  };
  it('calma, pericolo, battaglia, battaglia dura e ritorno alla calma', () => {
    const u = new UmoreMusica();
    expect(vai(u, 3, {})).toMatchObject({ brano: 'prati', livello: 0 });
    expect(vai(u, 3, { ombre: 2 }).livello).toBe(1);
    const lotta = vai(u, 2, { nemici: 2 });
    expect(lotta.livello).toBe(2);
    expect(lotta.brano).toBe('prati');
    expect(lotta.mix.lotta).toBeGreaterThan(0.5);
    expect(lotta.mix.melodia).toBeLessThan(0.7);
    expect(vai(u, 3, { nemici: 7, vita: 0.2 })).toMatchObject({ livello: 3, mix: { furia: 1 } });
    // finito l'ultimo mostro non si spegne di colpo…
    expect(vai(u, 1, {}).livello).toBeGreaterThanOrEqual(2);
    // …ma in una dozzina di secondi torna la quiete
    expect(vai(u, 16, {})).toMatchObject({ livello: 0, mix: { lotta: 0, tensione: 0 } });
  });
  it('il livello non balla se un mostro entra ed esce dal raggio', () => {
    const u = new UmoreMusica();
    vai(u, 2, { nemici: 2 });
    let cambi = 0;
    let prima = u.livello;
    for (let k = 0; k < 40; k++) {
      const l = u.passo(0.5, { ...calmo, nemici: k % 2 }).livello;
      if (l !== prima) cambi++;
      prima = l;
    }
    expect(cambi).toBeLessThanOrEqual(1);
  });
  it('boss e porte subito, i confini fra regioni solo se ci si resta', () => {
    const u = new UmoreMusica();
    vai(u, 2, {});
    for (let k = 0; k < 20; k++) expect(u.passo(0.2, { ...calmo, region: k % 2 ? 'bosco' : 'prati' }).brano).toBe('prati');
    expect(vai(u, ATTESA + 0.3, { region: 'bosco' }).brano).toBe('bosco');
    expect(u.passo(0.1, { ...calmo, boss: true }).brano).toBe('boss');
    expect(u.passo(0.1, { ...calmo, luogo: 'grotta' }).brano).toBe('cripta');
    expect(u.passo(0.1, { ...calmo, luogo: 'casa' }).brano).toBe('casa');
    expect(vai(u, 2, { festa: true, region: 'villaggio' }).brano).toBe('festa');
  });
  it('notte e stagione hanno il loro strato, solo dove si sentono davvero', () => {
    const u = new UmoreMusica();
    const g = vai(u, 2, {});
    const n = vai(u, 2, { notte: 1 });
    expect(g.mix.notte).toBe(0);
    expect(n.mix.notte).toBe(1);
    expect(n.mix.melodia).toBeLessThan(g.mix.melodia);
    expect(g.mix.stagione).toBe(1);
    expect(isTemperate('dune')).toBe(false);
    expect(vai(u, 3, { region: 'dune' }).mix.stagione).toBe(0);
    for (const k of STRATI) expect(n.mix[k]).toBeGreaterThanOrEqual(0), expect(n.mix[k]).toBeLessThanOrEqual(1);
  });
  it('con poca vita, in battaglia, la musica si fa ovattata', () => {
    const u = new UmoreMusica();
    expect(vai(u, 2, { nemici: 3, vita: 0.1 }).ovatta).toBeGreaterThan(0.5);
    expect(vai(u, 1, { nemici: 3, vita: 0.8 }).ovatta).toBe(0);
  });
});

describe('gli addobbi della festa', () => {
  it('non stanno mai sulla Torre, sulla stalla, sull’orto né in mezzo alle strade', async () => {
    const { pianta, vietato } = await import('../src/render/addobbi');
    const { VILLAGE: V } = await import('../src/game/overworld');
    const d = generateOverworld();
    const { volta, portali } = pianta(d, V.x + 0.5, V.y + 0.5);
    expect(volta).toHaveLength(8);
    expect(portali.length).toBeGreaterThan(8);
    for (const p of [...volta, ...portali.flat()]) {
      expect(vietato(d, p.x, p.z), `${p.x},${p.z}`).toBe(false);
      const k = d.obj[Math.floor(p.z) * d.w + Math.floor(p.x)];
      expect(k === O.NULLA || k >= O.DECOR).toBe(true);
    }
    // i pali dei portali lasciano libere le tre corsie della strada
    for (const [a, b] of portali) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(4);
    for (const s of postiStagione(d)) expect(vietato(d, s.x + 0.5, s.y + 0.5), `${s.x},${s.y}`).toBe(false);
    expect(vietato(d, d.stalla.x0 + 3, d.stalla.y0 + 2)).toBe(true);
    expect(vietato(d, d.orto.x0 + 3, d.orto.y0 + 2)).toBe(true);
    expect(vietato(d, d.watchtower.x0 + 3, d.watchtower.y0 + 3)).toBe(true);
    expect(vietato(d, d.pozzo!.x + 0.5, d.pozzo!.y + 2.5)).toBe(true);
  });
});
