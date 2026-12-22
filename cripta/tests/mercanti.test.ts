// I mercanti degli avamposti: banchi al loro posto, armi uniche ed equilibrate, merce che si compra davvero.
import { describe, expect, it } from 'vitest';
import { FLOOR, bfs } from '../src/game/dungeon';
import { G, O, overworld } from '../src/game/overworld';
import { AVAMPOSTI, avampostoAt, type AvampostoId } from '../src/game/avamposti';
import { ARMI_AVAMPOSTI, DONI, DONO_COLPI } from '../src/game/armi-avamposti';
import { ARMI, ARMA_BY_ID, weaponPerks, weaponScore } from '../src/game/weapons';
import { MERCANTI, PROVVISTE, SPECIALI, accessoriDi, armiDi, type MercanteShopId } from '../src/game/mercanti';
import { SHOPS, buy, stock, type ShopId } from '../src/game/shops';
import { NPCS } from '../src/game/quests';
import { ITEMS, ITEM_BY_ID, countItem, effectLines } from '../src/game/items';
import { cleanEsche, piuRaro, quanteEsche, usaEsca } from '../src/game/esche';
import { loadProfile, newProfile, type Profile } from '../src/game/save';
import { World, makeSlot, type Unit } from '../src/game/combat';

const d = overworld();
const ricco = (): Profile => ({ ...newProfile(), coins: 100000, fame: 40 });
const ctx = { potions: 0, tempo: 0 };
const TUTTE = Object.keys(MERCANTI) as MercanteShopId[];

describe('i banchi', () => {
  it('ogni avamposto ha provviste e armi, sei hanno un mestiere in più, mai più di 4 persone', () => {
    for (const p of d.avamposti!) {
      const id = p.def.id;
      const gente = d.npcs.filter((n) => avampostoAt(d, n.x + 0.5, n.y + 0.5)?.id === id);
      expect(gente.length, `${id}: ${gente.map((g) => g.id)}`).toBeLessThanOrEqual(4);
      for (const g of p.def.gente) {
        const q = p.pezzi.find((z) => z.k === g.banco);
        expect(q, `${id} ${g.banco}`).toBeTruthy();
        const n = d.npcs.find((z) => z.id === g.id)!;
        expect(n, g.id).toBeTruthy();
        // attaccato al suo banco, su terra libera e mai su strada
        const dx = Math.max(q!.x - n.x, 0, n.x - (q!.x + q!.w - 1)), dy = Math.max(q!.y - n.y, 0, n.y - (q!.y + q!.h - 1));
        expect(Math.max(dx, dy), g.id).toBe(1);
        const i = n.y * d.w + n.x;
        expect(d.tiles[i]).toBe(FLOOR);
        expect(d.obj[i]).not.toBe(O.AVAMPOSTO);
        expect([G.SENTIERO, G.PONTE]).not.toContain(d.ground[i]);
        // la bottega è la sua, di questo avamposto
        const shop = NPCS[g.id].shop as MercanteShopId;
        expect(SHOPS[shop].keeper).toBe(g.id);
        if (g.banco === 'banco') expect(shop).toBe(`av-prov-${id}`);
        else if (g.banco === 'rastrelliera') expect(shop).toBe(`av-armi-${id}`);
        else expect(SPECIALI[shop.slice(3) as keyof typeof SPECIALI]).toBe(id);
      }
      expect(p.def.gente.filter((g) => g.banco === 'banco').length).toBe(1);
      expect(p.def.gente.filter((g) => g.banco === 'rastrelliera').length).toBe(1);
      expect(p.def.gente.filter((g) => g.banco === 'merce').length).toBeLessThanOrEqual(1);
    }
    expect(AVAMPOSTI.filter((a) => a.gente.some((g) => g.banco === 'merce')).length).toBe(6);
  });
  it('dalla pietra si arriva a piedi da ogni mercante', () => {
    for (const p of d.avamposti!) {
      const dist = bfs(d, p.pietra.x, p.pietra.y + 1, 60);
      for (const g of p.def.gente) {
        const n = d.npcs.find((z) => z.id === g.id)!;
        const vicino = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const v = dist[(n.y + b) * d.w + n.x + a]; return v >= 0 && v < 60; });
        expect(vicino, g.id).toBe(true);
      }
    }
  });
});

describe('le armi degli avamposti', () => {
  it('due per ognuno, con sagoma e dono propri, e tutte e tre le categorie ben coperte', () => {
    for (const a of AVAMPOSTI) {
      const L = armiDi(a.id);
      expect(L.length, a.id).toBeGreaterThanOrEqual(2);
      expect(new Set(L.map((w) => w.cls)).size, a.id).toBe(2);
    }
    expect(new Set(ARMI_AVAMPOSTI.map((a) => a.sagoma)).size).toBe(ARMI_AVAMPOSTI.length);
    expect(new Set(ARMI_AVAMPOSTI.map((a) => a.dono)).size).toBe(12);
    for (const c of ['mischia', 'freccia', 'dardo'] as const) expect(ARMI_AVAMPOSTI.filter((a) => a.cls === c).length).toBeGreaterThanOrEqual(6);
    expect(new Set(ARMI.map((a) => a.id)).size).toBe(ARMI.length);
    for (const a of ARMI_AVAMPOSTI) expect(weaponPerks(a).some((p) => p.startsWith(DONI[a.dono!].name))).toBe(true);
  });
  it('si trovano solo dal loro armaiolo', () => {
    const p = ricco();
    for (const a of ARMI_AVAMPOSTI) {
      const dove = (Object.keys(SHOPS) as ShopId[]).filter((s) => { try { return stock(s, p, ctx as never).some((o) => o.id === a.id); } catch { return false; } });
      expect(dove, a.id).toEqual([`av-armi-${a.from.kind === 'avamposto' ? a.from.posto : ''}`]);
    }
  });
  it('mai meglio delle leggendarie dei boss; forza, prezzo e fama crescono insieme', () => {
    const boss = Math.min(...ARMI.filter((a) => a.rarity === 'leggendaria' && a.from.kind === 'boss').map(weaponScore));
    for (const a of ARMI_AVAMPOSTI) {
      expect(a.rarity).not.toBe('leggendaria');
      expect(weaponScore(a), a.id).toBeLessThan(boss);
    }
    const L = [...ARMI_AVAMPOSTI].sort((x, y) => x.atk - y.atk);
    for (let i = 1; i < L.length; i++) {
      const [x, y] = [L[i - 1].from, L[i].from];
      if (x.kind === 'avamposto' && y.kind === 'avamposto' && L[i].atk > L[i - 1].atk) {
        expect(y.price, L[i].id).toBeGreaterThan(x.price);
        expect(y.fame).toBeGreaterThanOrEqual(x.fame);
      }
    }
  });
  it('si comprano una volta sola, con le monete e la fama giuste', () => {
    const a = armiDi('prati')[0];
    const p = { ...ricco(), fame: 1 };
    const r = buy('av-armi-prati', a.id, p, ctx as never);
    expect(typeof r === 'object' && r.weapon).toBe(a.id);
    expect(p.armi).toContain(a.id);
    expect(p.coins).toBe(100000 - (a.from.kind === 'avamposto' ? a.from.price : 0));
    expect(typeof buy('av-armi-prati', a.id, p, ctx as never)).toBe('string');
    expect(p.armi.filter((x) => x === a.id).length).toBe(1);
    const c = p.coins;
    expect(typeof buy('av-armi-selva', armiDi('selva')[0].id, p, ctx as never)).toBe('string');
    expect(p.coins).toBe(c);
  });
});

describe('i doni', () => {
  it('ogni dono scatta al quarto colpo e non fa mai errori', () => {
    for (const a of ARMI_AVAMPOSTI.filter((x) => x.cls === 'mischia')) {
      const w = new World(d, [makeSlot('bruno', 9, 'base')], 7);
      const h = w.hero;
      h.hp = h.maxHp * 0.5;
      const base = w.units.find((u) => u.team === 'mostri') as Unit | undefined;
      const mostro = (dx: number): Unit => ({ ...(base ?? h), id: 9000 + dx * 10, team: 'mostri', kind: base?.kind ?? 'nemico', pteam: undefined, dead: false, boss: false, x: h.x + 1 + dx, z: h.z, hp: 1e6, maxHp: 1e6, buffs: [], poison: 0, poisonDps: 0 }) as unknown as Unit;
      const t = mostro(0), v = mostro(0.6);
      w.units.push(t, v);
      const ev: { k: string; color?: string }[] = [];
      for (let i = 1; i <= DONO_COLPI; i++) {
        w.events.length = 0;
        (w as unknown as { donoHit(a: Unit, b: Unit, c: string, n: number): void }).donoHit(h, t, a.dono!, 50);
        ev.push(...(w.events as never[]));
        if (i < DONO_COLPI) expect(ev.length, a.id).toBe(0);
      }
      expect(ev.some((e) => e.k === 'boom' && e.color === DONI[a.dono!].color), a.id).toBe(true);
    }
  });
});

describe('la merce', () => {
  it('ogni avamposto ha la sua specialità, che non si trova altrove', () => {
    const loc = Object.values(PROVVISTE).map((p) => p.locale);
    expect(new Set(loc).size).toBe(12);
    const p = ricco();
    for (const [id, { locale, merce }] of Object.entries(PROVVISTE)) {
      expect(ITEM_BY_ID[locale].locale, locale).toBe(true);
      const L = stock(`av-prov-${id as AvampostoId}`, p, ctx as never);
      expect(L[0].id).toBe(`item:${locale}`);
      expect(L.length).toBe(merce.length + 2);
      for (const s of Object.keys(SHOPS) as ShopId[]) if (s !== `av-prov-${id}`) expect(stock(s, p, ctx as never).some((o) => o.id === `item:${locale}`), `${s} ${locale}`).toBe(false);
    }
  });
  it('gli effetti restano nei limiti di quelli già in gioco', () => {
    const altri = ITEMS.filter((i) => !i.locale && i.boost);
    const max = (k: 'atk' | 'dr' | 'spd' | 'rate' | 'crit' | 'regen' | 'staRegen' | 'xp') => Math.max(...altri.map((i) => i.boost![k] ?? 0));
    for (const i of ITEMS.filter((x) => x.locale && x.boost)) {
      for (const k of ['atk', 'dr', 'spd', 'rate', 'crit', 'regen', 'staRegen', 'xp'] as const) expect(i.boost![k] ?? 0, `${i.id} ${k}`).toBeLessThanOrEqual(max(k));
      expect(effectLines(i).join('').length).toBeGreaterThan(5);
    }
  });
  it('tutto quello che è in vendita si compra: monete tolte una volta, merce arrivata', () => {
    for (const s of TUTTE) {
      const quante = stock(s, ricco(), ctx as never);
      expect(quante.length, s).toBeGreaterThanOrEqual(2);
      expect(new Set(quante.map((o) => o.id)).size).toBe(quante.length);
      for (const o of quante) {
        expect(o.icon, `${s} ${o.id}`).toBeTruthy();
        if (o.locked || o.owned) continue;
        const p = ricco();
        const prima = JSON.stringify({ ...p, coins: 0 });
        const r = buy(s, o.id, p, ctx as never);
        expect(typeof r, `${s} ${o.id}: ${r}`).toBe('object');
        expect(p.coins, o.id).toBe(100000 - o.price);
        if (o.id !== 'pozione') expect(JSON.stringify({ ...p, coins: 0 }), o.id).not.toBe(prima);
        const povero = { ...newProfile(), coins: 0, fame: 40 };
        expect(typeof buy(s, o.id, povero, ctx as never), o.id).toBe('string');
      }
    }
  });
  it('dal fabbro del villaggio un arnese va in bisaccia, non tra le armi', () => {
    const p = ricco();
    const o = stock('fabbro', p, ctx as never).find((q) => q.id.startsWith('item:'));
    if (!o) return;
    buy('fabbro', o.id, p, ctx as never);
    expect(p.armi).toEqual([]);
    expect(countItem(p.inv, o.id.slice(5))).toBe(1);
  });
  it('gli accessori cambiano ogni giorno e non sono mai pezzi dei boss', () => {
    expect(accessoriDi(1).map((g) => g.id)).not.toEqual(accessoriDi(2).map((g) => g.id));
    for (let i = 0; i < 30; i++) for (const g of accessoriDi(i)) expect(!!g.boss || g.rarity === 'leggendaria').toBe(false);
  });
});

describe('le esche', () => {
  it('se ne usa una per lancio, la migliore; la lenza resta per sempre', () => {
    const p: Profile = { ...newProfile(), esche: { 'esca-verme': 1, 'esca-lucciola': 1 }, lenza: true };
    expect(usaEsca(p).raro).toBe(true);
    expect(quanteEsche(p, 'esca-lucciola')).toBe(0);
    expect(usaEsca(p).attesa).toBeLessThan(1);
    const senza = usaEsca(p);
    expect(senza.esca).toBeUndefined();
    expect(senza.zona).toBeGreaterThan(1);
  });
  it('i salvataggi rovinati si puliscono', () => {
    expect(cleanEsche({ 'esca-verme': 500, boh: 3, 'esca-lucciola': -1 })).toEqual({ 'esca-verme': 99 });
    expect(cleanEsche('x')).toBeUndefined();
    expect(['trota', 'x']).toContain(piuRaro('trota', 'x'));
  });
  it('un profilo vecchio si carica e non ha campi nuovi', () => {
    const p = loadProfile({ getItem: () => JSON.stringify({ ...newProfile(), armi: ['correggiato-spighe'], esche: 'rotto', lenza: 3 }) } as never);
    expect(p.armi).toContain('correggiato-spighe');
    expect(ARMA_BY_ID['correggiato-spighe']).toBeTruthy();
    expect(p.esche).toBeUndefined();
    expect(p.lenza).toBeUndefined();
  });
});
