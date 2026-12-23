import { expect, it } from 'vitest';
import { ARMI_BARRU, armaDiMissione, armaSegreta, armiDi } from './armi';
import { NODI, ARTI, RAMI, impara, imparati, perche, dimentica } from './albero';
import { PERSONE } from './gente';
import { PRINCIPALI, SECONDARIE } from './storia';
import { merce, compra, vendi, acquista } from './mercanti';
import { NPCS, QUESTS, accept, avanza, onVisit, passoOra } from '../game/quests';
import { overworld } from '../game/overworld';
import { BORGHI, VC, VH } from '../game/valle';
import { walkable } from '../game/dungeon';
import { luogoDi } from './missioni';
import { newProfile } from '../game/save';
import { grantHero } from '../game/packs';
import { TROFEI } from './trofei';

const nuovo = () => {
  const p = newProfile();
  grantHero(p, 'barru');
  return p;
};
const MAP = overworld();
it('quaranta armi: 20 in vendita, 10 di missione, 5 dei boss, 5 segrete, tutte ottenibili', () => {
  const n = (k: string) => ARMI_BARRU.filter((a) => (a.from as { kind: string }).kind === k).length;
  expect([ARMI_BARRU.length, n('negozio'), n('missione'), n('boss')]).toEqual([40, 20, 10, 5]);
  expect(QUESTS.filter((q) => armaDiMissione(q.id)).length).toBe(10);
  expect(['sasso-stagno', 'altalena', 'campanile', 'cerchio-funghi', 'fenicottero'].filter((p) => armaSegreta(p)).length).toBe(5);
  const vendute = new Set([...BORGHI.map((b) => b.id), 'villaggio'].flatMap((b) => armiDi(b).map((a) => a.id)));
  expect(vendute.size).toBe(20);
  for (const b of [...BORGHI.map((v) => v.id), 'villaggio'].filter((v) => v !== 'malanome')) expect(PERSONE.some((p) => p.paese === b && p.banco === 'armi'), b).toBe(true);
});
it('la capitale è in alto ed è la più grande, Tollo è in basso e di misura media', () => {
  const r = BORGHI.map((b) => b.r).sort((a, b) => a - b), tollo = BORGHI.find((b) => b.id === 'tollo')!, re = VC;
  expect(tollo.y).toBeGreaterThan(VH * 0.75);
  expect(re.y).toBeLessThan(VH * 0.3);
  expect(tollo.r).toBeGreaterThan(r[0]);
  expect(tollo.r).toBeLessThan(r[r.length - 1]);
});
it('ogni missione ha chi la dà, luoghi veri e una strada fino in fondo', () => {
  const luogo = (id: string) => !!luogoDi(MAP, id);
  for (const q of [...PRINCIPALI, ...SECONDARIE]) {
    expect(MAP.npcs.some((n) => n.id === q.giver), `${q.id}: ${q.giver}`).toBe(true);
    for (const r of q.requires) expect(QUESTS.some((v) => v.id === r), `${q.id} chiede ${r}`).toBe(true);
    if (q.objective.kind !== 'passi') continue;
    for (const s of q.objective.passi) {
      const chi = s.k === 'parla' || s.k === 'scorta' ? s.npc : null;
      if (chi) expect(NPCS[chi] && MAP.npcs.some((n) => n.id === chi), `${q.id}: ${chi}`).toBeTruthy();
      const posti = s.k === 'vai' || s.k === 'usa' || s.k === 'difendi' ? [s.luogo] : s.k === 'porta' ? [s.da, s.a] : s.k === 'scorta' ? [s.a] : [];
      for (const l of posti) expect(luogo(l), `${q.id}: ${l}`).toBe(true);
    }
  }
  // le principali si finiscono in ordine, passo dopo passo
  const p = nuovo();
  p.fame = 30;
  for (const q of PRINCIPALI) {
    expect(accept(p, q.id), q.id).toBe(true);
    for (let i = 0; i < 200 && p.quests[q.id].s === 'attiva'; i++) if (passoOra(p, q)) avanza(p, q);
      else for (const l of MAP.landmarks) onVisit(p, l.id);
    expect(p.quests[q.id].s, q.id).toBe('pronta');
    p.quests[q.id].s = 'fatta';
  }
});
it('da Tollo si arriva a piedi in ogni borgo e a ogni luogo', () => {
  const visto = new Uint8Array(MAP.w * MAP.h), coda = [MAP.start.y * MAP.w + MAP.start.x];
  visto[coda[0]] = 1;
  while (coda.length) {
    const i = coda.pop()!, x = i % MAP.w, y = (i / MAP.w) | 0;
    for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (a >= 0 && b >= 0 && a < MAP.w && b < MAP.h && !visto[b * MAP.w + a] && walkable(MAP, a, b)) (visto[b * MAP.w + a] = 1), coda.push(b * MAP.w + a);
  }
  for (const l of MAP.landmarks) {
    let ok = false;
    for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (visto[(l.y + y) * MAP.w + l.x + x]) ok = true;
    expect(ok, l.id).toBe(true);
  }
});
it('albero: si impara in ordine, un punto alla volta, e si può dimenticare', () => {
  const p = nuovo();
  p.points = 99;
  for (const r of RAMI) for (const n of NODI.filter((v) => v.ramo === r.id)) expect(impara(p, n.id), n.id).toBeFalsy();
  expect(imparati(p).length).toBe(NODI.length);
  expect(ARTI.length).toBeGreaterThanOrEqual(4);
  p.coins = 99999;
  expect(dimentica(p)).toBeFalsy();
  expect(imparati(p).length).toBe(0);
  p.points = 0;
  expect(perche(p, NODI[0].id)).toBeTruthy();
});
it('i mercanti comprano i gingilli e vendono solo a chi può pagare', () => {
  const p = newProfile(), armaiolo = PERSONE.find((v) => v.banco === 'armi' && v.paese === 'tollo')!;
  p.fame = 20;
  p.coins = 0;
  const v = merce(p, armaiolo, 1, 0).find((m) => m.tipo === 'arma')!;
  expect('no' in acquista(p, armaiolo, v.id, 1, 0)).toBe(true);
  p.coins = 99999;
  expect('ok' in acquista(p, armaiolo, v.id, 1, 0)).toBe(true);
  expect(p.armi).toContain(v.id);
  p.inv = [{ id: 'farina', n: 2 }];
  const rocco = PERSONE.find((q) => q.id === 'rocco')!, c = compra(p, rocco).find((q) => q.id === 'farina')!, prima = p.coins;
  expect(vendi(p, rocco, c)).toBeFalsy();
  expect(p.coins).toBe(prima + c.price);
});
it('i trofei si possono raggiungere tutti e non partono già fatti', () => {
  const p = nuovo();
  for (const t of TROFEI) { const [n, g] = t.check(p); expect(g, t.id).toBeGreaterThan(0); expect(n, t.id).toBeLessThan(g); }
});
