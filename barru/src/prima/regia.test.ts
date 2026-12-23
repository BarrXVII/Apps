import { describe, expect, it } from 'vitest';
import { MORTE_BOSS, RISVEGLIO, SUPREMA, TUTTE, ingresso } from './copione';
import { Proiezione, angolo, daVedere, durata, libera, posto, punto, quando, segnaVista, sguardoFinale, type Campo } from './regia';

const boss = ingresso({ title: 'A', epithet: 'B', line: 'C', color: '#fff' });
const campo: Campo = { eroe: [10, 0, 10], rivale: [10, 0, 16], meta: [30, 0, 10], asse: 0, mole: 2 };

describe('copione', () => {
  it('durate e ordine richiesti', () => {
    expect(durata(RISVEGLIO)).toBeGreaterThanOrEqual(15);
    expect(durata(RISVEGLIO)).toBeLessThanOrEqual(25);
    expect(RISVEGLIO.inq.map((q) => q.vista)).toEqual(['prima', 'prima', 'terza', 'cinema', 'prima']);
    expect(durata(boss)).toBeGreaterThanOrEqual(6);
    expect(durata(boss)).toBeLessThanOrEqual(10);
    expect(boss.inq.map((q) => q.vista)).toEqual(['prima', 'cinema', 'terza', 'prima']);
    expect(durata(MORTE_BOSS)).toBeGreaterThanOrEqual(4);
    expect(durata(MORTE_BOSS)).toBeLessThanOrEqual(6);
    expect(MORTE_BOSS.inq.map((q) => q.vista)).toEqual(['prima', 'cinema', 'terza']);
    expect(durata(SUPREMA)).toBeGreaterThanOrEqual(2);
    expect(durata(SUPREMA)).toBeLessThanOrEqual(3);
    expect(SUPREMA.inq.map((q) => q.vista)).toEqual(['prima', 'cinema', 'prima']);
  });
  it('ogni testo resta il tempo di leggerlo', () => {
    for (const s of TUTTE()) for (const q of s.inq) if (q.titolo || q.voce) expect(q.dur, `${s.id}/${q.id}`).toBeGreaterThanOrEqual(2.2);
  });
  it('nel faccia a faccia la camera resta dallo stesso lato', () => {
    for (const s of [boss, MORTE_BOSS]) for (const q of s.inq) {
      if (q.vista === 'prima') continue;
      for (const k of [0, 0.25, 0.5, 0.75, 1]) expect(posto(q, k, campo).pos[0], `${s.id}/${q.id}`).toBeLessThan(10);
    }
  });
});

describe('proiezione', () => {
  it('mostra tutte le inquadrature una volta, in ordine, a ogni velocità', () => {
    for (const s of TUTTE()) for (const dt of [1 / 144, 1 / 60, 1 / 20]) {
      const p = new Proiezione(s), viste: string[] = [], colpi: string[] = [];
      let fini = 0;
      for (let i = 0; i < 9000 && !p.finita; i++) {
        const r = p.passo(dt);
        if (r.nuova) viste.push(r.nuova.id);
        colpi.push(...r.colpi);
        if (r.finita) fini++;
      }
      expect(viste).toEqual(s.inq.map((q) => q.id));
      expect(colpi).toEqual(s.inq.flatMap((q) => (q.colpi ?? []).map((c) => c[1])));
      expect(fini).toBe(1);
    }
  });
  it('si salta in ogni momento, una volta sola', () => {
    for (const s of TUTTE()) for (let t = 0; t < durata(s); t += 0.23) {
      const p = new Proiezione(s);
      if (t) p.passo(t);
      expect(p.salta()).toBe(true);
      expect(p.salta()).toBe(false);
      expect(p.ora).toBeNull();
      expect(p.passo(1).finita).toBe(false);
    }
  });
  it('fuori dalla scena non c’è inquadratura', () => {
    expect(quando(boss, durata(boss) + 0.01)).toBeNull();
    expect(quando(boss, 0)!.i).toBe(0);
  });
});

it('una scena parte da sola una volta sola', () => {
  const p: { scene?: string[] } = {};
  expect(daVedere(p.scene, RISVEGLIO)).toBe(true);
  expect(segnaVista(p, RISVEGLIO.id)).toBe(true);
  expect(segnaVista(p, RISVEGLIO.id)).toBe(false);
  expect(daVedere(p.scene, RISVEGLIO)).toBe(false);
  expect(daVedere(['ingresso:boss-ratto'], boss, 'ingresso:boss-ares')).toBe(true);
  // la morte di un boss si rivede a ogni vittoria
  expect(daVedere(['morte-boss'], MORTE_BOSS)).toBe(true);
});

it('lo sguardo torna al suo posto', () => {
  expect(sguardoFinale(MORTE_BOSS, campo, 1.3)).toBe(1.3);
  expect(sguardoFinale(boss, campo, 1.3)).toBeCloseTo(0);
  expect(sguardoFinale(RISVEGLIO, campo, 1.3)).toBeCloseTo(Math.PI / 2);
  // la prima persona finisce guardando proprio dove guarderà l'eroe
  for (const s of TUTTE()) {
    const q = s.inq[s.inq.length - 1];
    if (q.sguardo) expect(angolo(q.sguardo.yaw[1]), s.id).toBe(0), expect(Math.abs(q.sguardo.pitch[1])).toBeLessThan(0.15);
  }
});

it('la camera non resta dietro un muro', () => {
  const p = { pos: [0, 2, -6] as [number, number, number], mira: [0, 1, 0] as [number, number, number], fov: 50 };
  expect(libera(p, () => false)).toEqual(p.pos);
  const v = libera(p, (_x, z) => z < -3);
  expect(v[2]).toBeGreaterThan(-3);
  expect(v[2]).toBeLessThan(-1.5);
  expect(punto({ di: 'eroe', p: [1, 0, 0] }, { eroe: [0, 0, 0], asse: Math.PI })[0]).toBeCloseTo(1);
});
