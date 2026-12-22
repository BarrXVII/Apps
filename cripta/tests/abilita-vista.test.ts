import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/render/abilita';
import { TIRI, VOCI, ZONE, chiaveZona, type AbilitaHost, type Atto } from '../src/render/abilita-base';
import { TAVOLOZZE, type OpzioniFx, type PixFx, type Voce } from '../src/render/pixelfx';
import '../src/render/pixelfx-terra';
import { INDICE_FX } from '../src/render/pixelfx-indice';
import { TECH_DEF_BY_ID } from '../src/game/uniques';
import { CAST } from '../src/game/castfx';

/** una scheda finta: controlla che ogni effetto e ogni tinta esistano davvero */
function finta() {
  const usati: string[] = [], coda: (() => void)[] = [], giri: ((dt: number) => boolean)[] = [];
  const tinta = (t: unknown) => {
    if (typeof t === 'string' && !t.startsWith('#')) expect(Object.keys(TAVOLOZZE), t).toContain(t.replace('!', ''));
  };
  const suona = (nome: string, o: OpzioniFx) => {
    expect(Object.keys(INDICE_FX), nome).toContain(nome);
    tinta(o.tinta);
    for (const k of ['x', 'z', 'y', 'scala', 'ritardo', 'contatto', 'durata', 'velocita'] as const) if (o[k] !== undefined) expect(Number.isFinite(o[k]) || o[k] === Infinity, `${nome} ${k}`).toBe(true);
    usati.push(`${nome}/${String(o.tinta ?? '')}`);
    return { stop() {} } as unknown as Voce;
  };
  const px = {
    suona,
    fronte: (_x: number, _z: number, _a: number, _b: number, o: { tinta?: string } = {}) => (tinta(o.tinta), usati.push('fronte'), {} as Voce),
    aTerra: (n: string, x: number, z: number, r: number, o: { tinta?: string } = {}) => (tinta(o.tinta), expect(r).toBeGreaterThan(0), ['fire/fire-ring', 'ice/ice-spikes'].includes(n) ? usati.push(`${n}/${o.tinta ?? ''}`) : suona(n, { x, z, tinta: o.tinta }), true),
    brucia: () => ({}) as Voce,
    rnd: () => 0.5,
    leggero: false,
  } as unknown as PixFx;
  const host = {
    nemici: () => [{ id: 9, x: 2, z: 1 }],
    dopo: (_t: number, fn: () => void) => coda.push(fn),
    ogni: (fn: (dt: number) => boolean) => giri.push(fn),
    corpo: () => new THREE.Vector3(),
    cosa: (n: string) => usati.push('cosa ' + n),
    lascia() {}, shake() {}, sobbalzo() {}, recita() {},
    fendenti: { saetta: () => usati.push('saetta') },
  } as unknown as AbilitaHost;
  const finisci = () => {
    for (let k = 0; k < 60; k++) {
      coda.splice(0).forEach((f) => f());
      giri.splice(0).forEach((f) => f(0.05) && giri.push(f));
    }
  };
  return { px, host, usati, finisci };
}

const KITS = Object.values(TECH_DEF_BY_ID);
const tutte = [...new Set([...Object.keys(CAST), ...KITS.filter((u) => u.charge > 0).map((u) => u.id)])].filter((id) => id !== 'kraken');
const atto = (id: string, f: ReturnType<typeof finta>): Atto => ({ id: 1, skill: id, x: 0, z: 0, dir: 1, fx: Math.sin(1), fz: Math.cos(1), t: 0.7, color: '#fff', px: f.px, host: f.host, voce: f.px.suona.bind(f.px) });

describe('regia delle abilità', () => {
  it('ogni abilità, tecnica e suprema ha la sua voce col gesto (il Kraken ha la sua)', () => {
    expect(tutte.length).toBeGreaterThan(100);
    expect(tutte.filter((id) => !VOCI[id]?.gesto)).toEqual([]);
    expect(KITS.filter((u) => u.id !== 'kraken' && !VOCI[u.id]).map((u) => u.id)).toEqual([]);
  });
  it('zone e proiettili delle tecniche sono raccontati', () => {
    const manca: string[] = [];
    for (const u of Object.values(TECH_DEF_BY_ID)) {
      if (u.shape === 'pioggia' && !ZONE.has(chiaveZona('pioggia', u.color, u.r))) manca.push(u.id);
      if ((u.shape === 'meteora' || u.shape === 'grappolo') && !ZONE.has(chiaveZona('esplosione', u.color, u.r))) manca.push(u.id);
      if (u.shape === 'raffica' && !TIRI.has(`${u.proj ?? 'magia'}|${u.color}`)) manca.push(u.id);
    }
    expect(manca).toEqual([]);
  });
  it('effetti e tinte esistono e nessuna voce è vuota o uguale a un’altra', () => {
    const firme = new Map<string, string>();
    const zone = [...ZONE.entries()], vuote: string[] = [];
    for (const [id, v] of Object.entries(VOCI)) {
      const f = finta(), a = atto(id, f), u = TECH_DEF_BY_ID[id];
      v.carica?.(a);
      v.via?.(a);
      v.unico?.(a, { k: 'unico', id, shape: u?.shape ?? 'linea', style: u?.style ?? 'fuoco', color: '#fff', x: 0, z: 0, tx: 4, tz: 3, fx: a.fx, fz: a.fz, r: 5, n: 3, t: 2 });
      v.catena?.(a, [[0, 0], [2, 1], [4, 0]]);
      if (u) for (const [k, fn] of zone) if (k.includes(`|${u.color}|${u.r.toFixed(2)}`)) fn({ x: 0, z: 0, r: u.r, delay: 0.5, t: 2, px: f.px, host: f.host, voce: f.px.suona.bind(f.px), ritmo: (_p, g) => [0, 1, 2, 3, 4, 5, 6].forEach(g) });
      f.finisci();
      const firma = [...new Set(f.usati)].sort().join(' ');
      if (v.gesto && !firma) vuote.push(id);
      if (firma && firma !== 'fronte') {
        expect(firme.get(firma), id).toBeUndefined();
        firme.set(firma, id);
      }
    }
    // queste mostrano tutto nel proiettile o nella zona che lasciano (controllati sotto)
    expect(vuote.sort()).toEqual(['abbraccio-palude', 'grandine', 'meteora', 'miasma', 'terremoto', 'tornado']);
    for (const [k, fn] of zone) {
      const f = finta();
      fn({ x: 1, z: 1, r: +k.split('|')[2], delay: 0.5, t: 2, px: f.px, host: f.host, voce: f.px.suona.bind(f.px), ritmo: (_p, g) => [0, 1, 2, 3, 4, 5, 6].forEach(g) });
      f.finisci();
      expect(f.usati.length, k).toBeGreaterThan(0);
    }
    for (const t of TIRI.values()) {
      const f = finta();
      f.px.suona(t.nome, { x: 0, z: 0, ...t.o });
      t.fine?.(f.px, 0, 0, 0);
    }
  });
});
