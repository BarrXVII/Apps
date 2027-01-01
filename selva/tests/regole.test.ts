import { describe, expect, it } from 'vitest';
import { Base, MINIMO } from '../src/base';
import { nebbione } from '../src/tempesta';
import { rinforzi, ARREDI, COSE, PEZZI, RICETTE, assalto, costoGrado, oreAlSecondo, vitaPezzo, BARATTI, type Cosa, type Costo, type Tipo } from '../src/dati';
import { cade, inPiedi } from '../src/caduta';
import { ALBERI, LUOGHI, NODI, acqua, quota } from '../src/terreno';
const casa = () => { const b = new Base(0, 0, 0, 0); b.metti('fondamenta', 0, 0, 0, 0); b.metti('muro', 0, 0, 0, 0); b.metti('muro', 0, 1, 0, 0); b.metti('muro', 0, 0, 0, 1); b.metti('porta', 1, 0, 0, 1); return b; };
describe('base', () => {
  it('non si costruisce per aria', () => { const b = new Base(0, 0, 0, 0); expect(b.metti('muro', 0, 0, 0, 0)).toBeNull(); b.metti('fondamenta', 0, 0, 0, 0); expect(b.metti('muro', 0, 0, 0, 0)).toBeTruthy(); expect(b.metti('muro', 5, 0, 0, 0)).toBeNull(); });
  it('non accetta due pezzi nello stesso posto', () => { const b = casa(); expect(b.metti('finestra', 0, 0, 0, 0)).toBeNull(); });
  it('togliere i muri fa crollare quello che reggono', () => { const b = casa(); const t = b.metti('pavimento', 0, 0, 1, 0)!; expect(t).toBeTruthy(); const muri = [...b.pezzi.values()].filter((p) => p.t === 'muro' || p.t === 'porta'); let giu = 0; for (const m of muri) giu += b.togli(m).length; expect(giu).toBe(1); expect(b.pezzi.size).toBe(1); });
  it('uno sbalzo troppo lungo non regge', () => { const b = casa(); let n = 0; for (let i = 0; i < 12; i++) if (b.metti('pavimento', i, 0, 1, 0)) n++; expect(n).toBeGreaterThan(1); expect(n).toBeLessThan(8); for (const p of b.pezzi.values()) expect(p.s).toBeGreaterThanOrEqual(MINIMO); });
  it('salvare e ricaricare restituisce la stessa base', () => { const b = casa(), c = Base.da(JSON.parse(JSON.stringify(b.json()))); expect([...c.pezzi.keys()].sort()).toEqual([...b.pezzi.keys()].sort()); expect(c.json()).toEqual(b.json()); });
  it('ogni pezzo ha un posto dove agganciarsi', () => { const b = casa(); for (const t of Object.keys(PEZZI) as Tipo[]) { if (t === 'nido' || t === 'pioli') continue; /* alberi e bordi liberi: li prova stampi.test.ts */ const l = b.posti(t); expect(l.length, t).toBeGreaterThan(0); for (const p of l) expect(b.puo(p), t).toBe(true); } });
  it('i muri fermano chi ci cammina contro, le porte aperte no', () => { const b = casa(), q = { x: 1.5, z: 0.1 }; expect(b.urta(q, 0.1, 1.7, 0.34)).toBeTruthy(); const p = [...b.pezzi.values()].find((w) => w.t === 'porta')!, passa = { x: 3, z: 1.5 }; expect(b.urta({ ...passa }, 0.1, 1.7, 0.34)).toBeTruthy(); p.aperta = true; expect(b.urta({ ...passa }, 0.1, 1.7, 0.34)).toBeNull(); });
});
describe('economia', () => {
  const trovabili = new Set<string>(['ramo', 'pietra', 'fibra', 'bacche', 'erba', 'rottame', 'tronco', 'carne', 'pelle', 'osso', 'batteria', 'valvola', 'antenna', 'nastro', 'lattina', 'acqua', 'ambra', 'secca', 'razione', 'zanna', 'patata', 'zucca', 'pesce', 'lana', 'ghiaccio', 'uovo', 'latte', 'gallina', 'capretta']);
  it('tutto si può ottenere partendo da quello che c’è sull’isola', () => { trovabili.add('cristallo'); for (const r of RICETTE) if ('cosa' in r.da) trovabili.add(r.da.cosa); const ok = (c: Costo) => Object.keys(c).every((k) => trovabili.has(k)); for (const r of RICETTE) expect(ok(r.costo), r.id).toBe(true); for (const a of Object.values(ARREDI)) expect(ok(a.costo), a.nome).toBe(true); });
  it('ogni costo sta nello zaino', () => { const tutti: Costo[] = [...RICETTE.map((r) => r.costo), ...Object.values(ARREDI).map((a) => a.costo), ...(Object.keys(PEZZI) as Tipo[]).flatMap((t) => [0, 1, 2, 3].map((g) => costoGrado(t, g)))]; for (const c of tutti) for (const k of Object.keys(c)) expect(c[k as Cosa]!).toBeLessThanOrEqual(k === 'tronco' ? 4 : COSE[k as Cosa].max); });
  it('ogni grado resiste più del precedente', () => { for (const t of Object.keys(PEZZI) as Tipo[]) for (const g of [1, 2, 3]) expect(vitaPezzo(t, g)).toBeGreaterThan(vitaPezzo(t, g - 1)); });
  it('la prima notte è tranquilla, le Radici arrivano dalla quarta', () => { expect(assalto(1)).toEqual({ pallidi: 0, radici: 0 }); expect(assalto(2).pallidi).toBeGreaterThan(0); expect(assalto(3).radici).toBe(0); expect(assalto(4).radici).toBe(1); for (let n = 1; n < 40; n++) expect(assalto(n).pallidi + assalto(n).radici).toBeLessThanOrEqual(12); });
  it('un giorno dura circa dieci minuti', () => { let t = 0; for (let h = 0; h < 24; h += 0.01) t += 0.01 / oreAlSecondo(h); expect(t).toBeGreaterThan(540); expect(t).toBeLessThan(660); });
});
describe('pezzi nuovi', () => {
  it('muri alti reggono il piano di sopra, mezzi muri e timpani no', () => { for (const [t, si] of [['arco', true], ['portone', true], ['finestrone', true], ['mezzomuro', false], ['timpano', false]] as [Tipo, boolean][]) { const b = new Base(0, 0, 0, 0); b.metti('fondamenta', 0, 0, 0, 0); expect(b.metti(t, 0, 0, 0, 0), t).toBeTruthy(); expect(!!b.metti('pavimento', 0, 0, 1, 0), t).toBe(si); } });
  it('si passa sotto l’arco e dal portone aperto', () => { const b = new Base(0, 0, 0, 0); b.metti('fondamenta', 0, 0, 0, 0); b.metti('arco', 0, 0, 0, 0); expect(b.urta({ x: 1.5, z: 0.1 }, 0.1, 1.7, 0.34)).toBeNull(); const c = new Base(0, 0, 0, 0); c.metti('fondamenta', 0, 0, 0, 0); const p = c.metti('portone', 0, 0, 0, 0)!; expect(c.urta({ x: 1.5, z: 0.1 }, 0.1, 1.7, 0.34)).toBeTruthy(); p.aperta = true; expect(c.urta({ x: 1.5, z: 0.1 }, 0.1, 1.7, 0.34)).toBeNull(); });
  it('ogni baratto si può pagare e sta nello zaino', () => { for (const b of BARATTI) { for (const k of [...Object.keys(b.chiede), ...Object.keys(b.dona)] as Cosa[]) expect((b.chiede[k] ?? b.dona[k])!).toBeLessThanOrEqual(COSE[k].max); } });
});
describe('alberi che cadono', () => {
  const giu = (H: number, fine: number, dt = 1 / 60) => { const c = inPiedi(), an: number[] = [], urti: number[] = []; while (c.fermo < 0.3 && c.t < 30) { const u = cade(c, dt, H, fine); if (u) urti.push(u); an.push(c.an); } return { c, an, urti }; };
  it('partono piano e poi accelerano', () => { const { an } = giu(9, 1.55), metà = an.findIndex((a) => a > 0.78) / 60, tot = an.findIndex((a) => a >= 1.55) / 60; expect(an[60]).toBeLessThan(0.12); expect(metà / tot).toBeGreaterThan(0.75); expect(tot).toBeGreaterThan(3.4); expect(tot).toBeLessThan(6); });
  it('i più alti ci mettono di più', () => { expect(giu(14, 1.55).an.length).toBeGreaterThan(giu(7, 1.55).an.length); });
  it('si fermano sul terreno senza attraversarlo, anche a scatti', () => { for (const dt of [1 / 60, 1 / 20, 0.1]) for (const f of [0.9, 1.4, 1.9]) { const { c, an, urti } = giu(9, f, dt); expect(Math.max(...an)).toBeLessThanOrEqual(f + 1e-9); expect(c.fermo).toBeGreaterThan(0.2); expect(Math.abs(c.an - f)).toBeLessThan(0.03); expect(urti[0]).toBeGreaterThan(0.8); } });
});
describe('isola', () => {
  it('i luoghi della storia sono all’asciutto', () => { for (const l of LUOGHI) { expect(quota(l.x, l.z)).toBeGreaterThan(1.5); expect(acqua(l.x, l.z)).toBeNull(); } });
  it('vicino al camper c’è quello che serve per cominciare', () => { const [r] = LUOGHI, v = (t: string) => NODI.filter((n) => n.t === t && Math.hypot(n.x - r.x, n.z - r.z) < 70).length; for (const t of ['ramo', 'sasso', 'felce']) expect(v(t), t).toBeGreaterThan(4); expect(ALBERI.filter((a) => Math.hypot(a.x - r.x, a.z - r.z) < 60).length).toBeGreaterThan(15); });
  it('niente spunta sott’acqua', () => { for (const a of [...ALBERI, ...NODI]) expect(a.y).toBeGreaterThan(0); });
});
describe('notti dure', () => {
  it('i rinforzi arrivano piano e non sono mai troppi', () => { const n = (k: number) => Object.values(rinforzi(k)).reduce((a, b) => a + b, 0); expect(n(1) + n(2)).toBe(0); expect(rinforzi(3).fromboliere).toBe(1); expect(rinforzi(5).scalatore).toBe(1); expect(rinforzi(6).sfondatore).toBe(1); for (let i = 1; i < 60; i++) expect(n(i)).toBeLessThanOrEqual(8); });
  it('la nebbia fitta c’è solo certe mattine', () => { let g = 0; for (let d = 2; d < 200; d++) if (nebbione(d, 7) > 0.9) g++; expect(g).toBeGreaterThan(35); expect(g).toBeLessThan(110); for (let d = 1; d < 50; d++) expect(nebbione(d, 14)).toBe(0); });
});
