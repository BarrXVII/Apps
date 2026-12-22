import { describe, expect, it } from 'vitest';
import { FLOOR, bfs } from '../src/game/dungeon';
import { G, LAIRS, O, VILLAGE, generateOverworld, overworld, regionOf } from '../src/game/overworld';
import { AVAMPOSTI, CAMPO_LONTANO, PIETRA_STRADA, PIETRE_TOTALI, avampostoAt, distanza, fuoriDa, nomePietra, piuVicino, zonaSicura } from '../src/game/avamposti';
import { GENTE } from '../src/game/avamposti-gente';
import { NPCS } from '../src/game/quests';
import { World, makeSlot, type Unit } from '../src/game/combat';
import { BARRU, barruRoute, resetBarru } from '../src/game/barru';
import { caravanRoute } from '../src/game/caravan';
import { treasureSpots } from '../src/game/treasure';
import { veinSpots } from '../src/game/veins';
import { newProfile, loadProfile } from '../src/game/save';

const d = overworld();
const at = (x: number, y: number) => y * d.w + x;
const strada = (x: number, y: number) => d.ground[at(x, y)] === G.SENTIERO || d.ground[at(x, y)] === G.PONTE;

describe('avamposti: la mappa', () => {
  it('sono dodici: uno per regione, il porto e quattro lungo le strade più lunghe', () => {
    expect(AVAMPOSTI.length).toBe(12);
    expect(d.avamposti!.length).toBe(12);
    for (const r of ['prati', 'bosco', 'palude', 'cimitero', 'cenere', 'dune', 'gelo', 'selva'] as const) {
      const a = AVAMPOSTI.find((q) => q.id === r)!;
      expect(a.region).toBe(r);
      expect(regionOf(d, a.x, a.y)).toBe(r);
    }
    expect(d.props.filter((p) => p.kind === 'pietra').length).toBe(PIETRE_TOTALI);
  });
  it('ognuno ha dentro la sua pietra, il fuoco, un letto, la gente e almeno due ingressi', () => {
    for (const p of d.avamposti!) {
      const id = p.def.id;
      const st = d.props.filter((q) => q.kind === 'pietra' && q.name === id);
      expect(st.length, id).toBe(1);
      expect(avampostoAt(d, st[0].x + 0.5, st[0].y + 0.5)?.id).toBe(id);
      for (const k of ['falo', 'speciale', 'torretta', 'branda']) expect(p.pezzi.some((q) => q.k === k), `${id} ${k}`).toBe(true);
      expect(p.pezzi.some((q) => q.k === 'casa' || q.k === 'tenda'), id).toBe(true);
      expect(p.def.gente.length).toBeGreaterThanOrEqual(2);
      for (const g of p.def.gente) {
        const n = d.npcs.find((q) => q.id === g.id)!;
        expect(n, g.id).toBeTruthy();
        expect(avampostoAt(d, n.x + 0.5, n.y + 0.5)?.id).toBe(id);
        expect(strada(n.x, n.y), g.id).toBe(false);
      }
      // gli ingressi, larghi (il porto è aperto anche dalla parte della spiaggia)
      expect(p.aperte.length, id).toBeGreaterThanOrEqual(p.def.box ? 4 : 6);
    }
  });
  it('i nomi della gente sono nuovi', () => {
    const altri = Object.values(NPCS).filter((n) => !(n.id in GENTE)).map((n) => n.name);
    for (const n of Object.values(GENTE)) {
      expect(altri).not.toContain(n.name);
      expect(n.lines.length).toBeGreaterThanOrEqual(3);
    }
    expect(new Set(Object.values(GENTE).map((n) => n.name)).size).toBe(30);
  });
  it('niente sopra le strade né sopra bauli, oggetti, vene e tesori; le strade restano larghe come prima', () => {
    for (let i = 0; i < d.w * d.h; i++) {
      if (d.obj[i] !== O.AVAMPOSTO) continue;
      const x = i % d.w, y = Math.floor(i / d.w);
      expect(d.tiles[i]).not.toBe(FLOOR);
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) expect(strada(x + a, y + b), `${x},${y}`).toBe(false);
    }
    // il basamento delle pietre non arriva alla strada
    for (const p of d.avamposti!)
      for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++)
        if (strada(p.pietra.x + a, p.pietra.y + b)) expect(Math.hypot(Math.max(Math.abs(a) - 0.5, 0), Math.max(Math.abs(b) - 0.5, 0)), p.def.id).toBeGreaterThanOrEqual(PIETRA_STRADA);
    const pieno = (x: number, y: number) => d.obj[at(x, y)] === O.AVAMPOSTO;
    for (const p of d.props) if (p.kind !== 'letto') expect(pieno(p.x, p.y), `${p.kind} ${p.x},${p.y}`).toBe(false);
    for (const p of [...d.chests, ...d.items, ...d.altars, ...d.npcs, ...veinSpots(d), ...treasureSpots(d)]) expect(pieno(p.x, p.y), `${p.x},${p.y}`).toBe(false);
  });
  it('ogni pietra, ogni branda e ogni abitante si raggiungono a piedi dal villaggio', () => {
    const dist = bfs(d, VILLAGE.x, VILLAGE.y + 2);
    const vicino = (x: number, y: number) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => dist[at(x + a, y + b)] >= 0);
    for (const p of d.props) if (p.kind === 'pietra') expect(dist[at(p.x, p.y)], p.name).toBeGreaterThanOrEqual(0);
    for (const p of d.props) if (p.kind === 'letto' || (p.kind === 'sedia' && avampostoAt(d, p.x, p.y))) expect(vicino(p.x, p.y), `${p.kind} ${p.x},${p.y}`).toBe(true);
    for (const id of Object.keys(GENTE)) {
      const n = d.npcs.find((q) => q.id === id)!;
      expect(vicino(n.x, n.y), id).toBe(true);
    }
  });
  it('campi e tane stanno lontani, e i campi sono gli stessi di prima (stesso numero, mostri e regione)', () => {
    const prima = d.mare!.terra.camps;
    for (let i = 0; i < d.camps.length; i++) {
      const c = d.camps[i];
      if (c.region !== 'mare') expect(piuVicino(c.x + 0.5, c.y + 0.5).d, `campo ${c.id} ${c.x},${c.y} ${c.region}`).toBeGreaterThanOrEqual(c.boss ? 12 : CAMPO_LONTANO);
      if (i < prima.length) expect({ ...c, x: 0, y: 0 }).toEqual({ ...prima[i], x: 0, y: 0 });
      expect(d.tiles[at(c.x, c.y)]).toBe(FLOOR);
      expect(regionOf(d, c.x, c.y)).toBe(c.region);
    }
    for (const l of Object.values(LAIRS)) expect(piuVicino(l.x, l.y).d).toBeGreaterThan(12.5);
    for (const b of d.buildings) expect(piuVicino(b.door.x, b.door.y).d).toBeGreaterThan(3);
  });
  it('il resto del mondo non si è mosso di una casella', () => {
    const t = generateOverworld();
    expect(d.chests).toEqual(t.chests);
    expect(d.items).toEqual(t.items);
    const fissi = (l: typeof t.props) => l.filter((p) => p.kind !== 'pietra' && p.kind !== 'sedia' && p.kind !== 'letto');
    expect(fissi(d.props).slice(0, fissi(t.props).length)).toEqual(fissi(t.props));
    for (let y = 0; y < t.h; y += 1)
      for (let x = 0; x < 396; x += 1) if (piuVicino(x + 0.5, y + 0.5).d > 3 && d.obj[at(x, y)] !== t.obj[y * t.w + x]) throw new Error(`cambiato ${x},${y}`);
  });
  it('Barrù gira al largo e la carovana si ferma dentro', () => {
    for (const [x, z] of barruRoute(d).pts) expect(piuVicino(x, z).d).toBeGreaterThan(3);
    const r = caravanRoute(d);
    expect(r.stops.length).toBeGreaterThanOrEqual(8);
    for (const s of r.stops) expect(avampostoAt(d, s.x, s.z)?.id, s.region).toBe(s.region);
    for (const l of r.legs) for (const [x, z] of l.pts) expect(d.tiles[at(Math.floor(x), Math.floor(z))]).toBe(FLOOR);
  });
  it('fuoriDa porta davvero fuori, da ogni punto', () => {
    for (const a of AVAMPOSTI) for (let k = 0; k < 40; k++) {
      const x = a.x + Math.cos(k * 2.4) * (k / 5), z = a.y + Math.sin(k * 2.4) * (k / 5);
      const f = fuoriDa(a, x, z, 3);
      expect(distanza(a, f.x, f.z), a.id).toBeGreaterThanOrEqual(2.9);
    }
  });
});

const squadra = () => ['bruno', 'lia'].map((id) => makeSlot(id, 9, 'base'));
const mondo = () => {
  resetBarru();
  return new World(d, squadra(), 7);
};
const porta = (w: World, x: number, z: number) => ((w.hero.x = x), (w.hero.z = z));
const step = (w: World, s: number, fn?: () => void) => {
  for (let i = 0; i < s * 30; i++) {
    w.step(1 / 30);
    fn?.();
    w.events.length = 0;
  }
};
/** un punto fuori dalla cinta, su un ingresso */
const soglia = (k: number, fuori: number) => {
  const p = d.avamposti![k], g = p.aperte[Math.floor(p.aperte.length / 4)], a = p.def;
  const f = fuoriDa(a, g.x + 0.5, g.y + 0.5, fuori);
  return { x: f.x, z: f.z, dentro: { x: p.pietra.x + 0.5, z: p.pietra.y + 1.6 } };
};
const mostroVicino = (w: World, id: string, x: number, z: number) => {
  const u = w.spawnAt(id, x, z, 4);
  w.wake(u);
  return u;
};
const nemici = (w: World) => w.units.filter((u) => u.team === 'mostri' && !u.dead);

describe('avamposti: la sicurezza', () => {
  it('chi insegue si ferma al confine, rinuncia e torna; mai dentro, in nessun avamposto', () => {
    for (let k = 0; k < 12; k++) {
      const w = mondo();
      const s = soglia(k, 4);
      porta(w, s.x, s.z);
      const m = ['lupo', 'scheletro', 'arciere', 'orco', 'pipistrello'].map((id, i) => mostroVicino(w, id, s.x + Math.cos(i) * 2, s.z + Math.sin(i) * 2));
      const casa = m.map((u) => [u.homeX, u.homeZ]);
      // l'eroe corre dentro
      porta(w, s.dentro.x, s.dentro.z);
      const hp = (w.hero.hp = w.hero.maxHp);
      step(w, 14, () => {
        for (const u of nemici(w)) if (zonaSicura(d, u.x, u.z)) throw new Error(`${d.avamposti![k].def.id}: ${u.defId} è entrato`);
      });
      expect(w.hero.hp).toBe(hp);
      m.forEach((u, i) => {
        expect(u.awake, u.defId).toBe(false);
        expect(Math.hypot(u.x - casa[i][0], u.z - casa[i][1])).toBeLessThan(2.5);
      });
    }
  });
  it('salti, spinte e apparizioni non portano nessuno dentro', () => {
    const w = mondo();
    const a = AVAMPOSTI[1];
    const u = w.spawnAt('lupo', a.x, a.y, 4);
    expect(zonaSicura(d, u.x, u.z)).toBe(false);
    expect(distanza(a, u.x, u.z)).toBeGreaterThan(1.5);
  });
  it('un boss e Barrù in piena lotta lasciano perdere: niente ingresso, niente danno, niente blocco', () => {
    for (const id of ['boss-ragno', 'boss-wyrm', BARRU]) {
      const w = mondo();
      const s = soglia(2, 4);
      porta(w, s.x, s.z);
      const b = mostroVicino(w, id, s.x + 3, s.z);
      // lontano da casa: deve tornarci
      b.homeX = s.x + (s.x - s.dentro.x) * 0.6;
      w.hero.hp = w.hero.maxHp = 1e6;
      step(w, 6);
      b.hp = b.maxHp * 0.5;
      porta(w, s.dentro.x, s.dentro.z);
      step(w, 0.2);
      const hp = w.hero.hp;
      step(w, 25, () => expect(zonaSicura(d, b.x, b.z), id).toBe(false));
      expect(w.hero.hp, id).toBeGreaterThanOrEqual(hp);
      expect(b.awake, id).toBe(false);
      expect(b.state === 'idle' || b.state === 'gesto', b.state).toBe(true);
      expect(b.hp, id).toBeGreaterThan(b.maxHp * 0.5);
    }
  });
  it('dentro: i proiettili e le aree nemiche non fanno niente; da dentro non si colpisce chi sta fuori', () => {
    const w = mondo();
    const s = soglia(4, 1.5);
    porta(w, s.dentro.x, s.dentro.z);
    const u: Unit = w.spawnAt('lupo', s.x, s.z, 4);
    expect(w.damage(u, w.hero, 500)).toBe(0);
    expect(w.damage(null, w.hero, 500)).toBe(0);
    expect(w.damage(w.hero, u, 500)).toBe(0);
    expect(u.awake).toBe(false);
    // fuori invece ci si batte come sempre
    const f = fuoriDa(AVAMPOSTI[4], s.x, s.z, 3);
    porta(w, f.x, f.z);
    expect(w.damage(w.hero, u, 5)).toBeGreaterThan(0);
    expect(w.damage(u, w.hero, 5)).toBeGreaterThan(0);
  });
  it('dentro la vita torna piano; fuori no', () => {
    const w = mondo();
    const p = d.avamposti![0];
    porta(w, p.pietra.x + 0.5, p.pietra.y + 1.6);
    w.hero.hp = w.hero.maxHp * 0.4;
    step(w, 10);
    expect(w.hero.hp / w.hero.maxHp).toBeGreaterThan(0.5);
    expect(w.hero.hp / w.hero.maxHp).toBeLessThan(0.7);
  });
});

describe('avamposti: i salvataggi', () => {
  it('le pietre già sveglie restano sveglie e portano nell’avamposto', () => {
    const p = newProfile();
    p.pietre = ['villaggio', 'prati', 'palude', 'selva'];
    const q = loadProfile({ getItem: () => JSON.stringify(p) });
    expect(q.pietre).toEqual(p.pietre);
    for (const id of q.pietre) expect(d.props.some((s) => s.kind === 'pietra' && s.name === id)).toBe(true);
    expect(nomePietra('palude')).toBe('Avamposto delle Lanterne');
    expect(nomePietra('villaggio')).toBe('Pietranera');
  });
});
