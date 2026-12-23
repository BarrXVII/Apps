// I passi delle missioni nel mondo vero: luoghi da raggiungere, piazze da difendere a ondate,
// le orme del Gigante da seguire. Le regole stanno in game/quests.ts, i testi in storia.ts.
import * as THREE from 'three';
import type { Unit, World } from '../game/combat';
import { walkable } from '../game/dungeon';
import { LAIRS, type OverworldData } from '../game/overworld';
import { avanza, conPasso, passoOra, type Passo, type QuestDef } from '../game/quests';
import type { Profile } from '../game/save';
import { spotPos } from '../game/storymap';
import { play } from '../audio';
import type { GameView } from '../render/view';
import { suola } from '../render/barru';

export interface MissioniHost {
  profile: Profile;
  map: OverworldData;
  view: GameView;
  news(l: QuestDef[]): void;
  flash(t: string, c?: string): void;
}
type P = { x: number; z: number };
const RAGGIO = 7, LONTANO = 30;

const banchi = new Map<string, P>();
/** Un luogo per nome: un posto della mappa, un punto della storia o il banco di qualcuno ("banco-rocco"). */
export function luogoDi(d: OverworldData, id: string): P | null {
  const l = d.landmarks.find((m) => m.id === id);
  if (l) return { x: l.x + 0.5, z: l.y + 0.5 };
  const chi = id === 'piazza-re' ? 're' : id.startsWith('banco-') ? id.slice(6) : '';
  if (!chi) return spotPos(d, id);
  // il banco resta dov'era all'inizio, anche se chi ci lavora va a spasso
  const n = d.npcs.find((m) => m.id === chi);
  if (n && !banchi.has(id)) banchi.set(id, { x: n.x + 0.5, z: n.y + 0.5 });
  return banchi.get(id) ?? null;
}

export class Missioni {
  private onda: { q: string; passo: number; n: number; mostri: Unit[]; pausa: number } | null = null;
  private orme: THREE.InstancedMesh | null = null;
  private tratto = '';
  private t = 0;
  constructor(private host: MissioniHost) {}

  luogo(id: string): P | null {
    return luogoDi(this.host.map, id);
  }
  /** Dove porta il passo di adesso (uccidi e raccogli li cerca main.ts). */
  meta(s: Passo): P | null {
    if (s.k === 'vai' || s.k === 'usa' || s.k === 'difendi') return s.k === 'usa' ? spotPos(this.host.map, s.luogo) : this.luogo(s.luogo);
    if (s.k === 'boss' && !LAIRS[s.nemico]) return this.luogo('menhir');
    if (s.k === 'boss') return { x: LAIRS[s.nemico].x + 0.5, z: LAIRS[s.nemico].y + 0.5 };
    if (s.k === 'parla') {
      const n = this.host.map.npcs.find((m) => m.id === s.npc);
      return n ? { x: n.x + 0.5, z: n.y + 0.5 } : null;
    }
    return null;
  }
  /** I luoghi da toccare adesso. */
  daUsare(): string[] {
    return conPasso(this.host.profile, (s) => s.k === 'usa').map(({ s }) => (s.k === 'usa' ? s.luogo : ''));
  }

  tick(w: World, dt: number) {
    this.ondata(w, dt);
    if ((this.t += dt) < 0.25) return;
    this.t = 0;
    const p = this.host.profile, h = w.hero;
    if (!h.dead)
      for (const { q, s } of conPasso(p, (s) => s.k === 'vai')) {
        const m = this.meta(s);
        if (m && Math.hypot(m.x - h.x, m.z - h.z) < RAGGIO) avanza(p, q), this.host.news([q]);
      }
    this.traccia();
  }

  private via(w: World) {
    if (!this.onda) return;
    const ids = new Set(this.onda.mostri.map((u) => u.id));
    w.units = w.units.filter((u) => !ids.has(u.id));
    this.onda = null;
  }
  private ondata(w: World, dt: number) {
    const p = this.host.profile, h = w.hero, c = conPasso(p, (s) => s.k === 'difendi');
    const o = this.onda;
    if (o) {
      const q = c.find((v) => v.q.id === o.q);
      const m = q && this.meta(q.s);
      // chi cade o scappa ricomincia l'ondata da capo
      if (!q || !m || h.dead || Math.hypot(m.x - h.x, m.z - h.z) > LONTANO) return this.via(w);
      if (o.mostri.some((u) => !u.dead)) return;
      if ((o.pausa += dt) < 1.6) return;
      this.onda = null;
      avanza(p, q.q);
      this.host.news([q.q]);
      return;
    }
    if (h.dead) return;
    for (const { q, s } of c) {
      const m = this.meta(s);
      if (s.k !== 'difendi' || !m || Math.hypot(m.x - h.x, m.z - h.z) > RAGGIO + 2) continue;
      const n = p.quests[q.id].n, lista = s.nemici[n] ?? [], a0 = Math.random() * 6.28;
      const mostri = lista.map((id, i) => {
        const a = a0 + (i - lista.length / 2) * 0.5, sp = w.spotNear(h.x + Math.sin(a) * 10.5, h.z + Math.cos(a) * 10.5);
        const u = w.spawnAt(id, sp.x, sp.z, Math.max(1, q.level));
        u.awake = true;
        this.host.view.polvere(sp.x, sp.z, 1, 14);
        return u;
      });
      this.onda = { q: q.id, passo: p.quests[q.id].passo ?? 0, n, mostri, pausa: 0 };
      this.host.flash(s.nemici.length > 1 ? `Ondata ${n + 1} di ${s.nemici.length}` : 'Arrivano!', 'bad');
      play('evento');
      return;
    }
  }

  /** Le impronte enormi, da un luogo all'altro, finché la missione le segue. */
  private traccia() {
    const c = conPasso(this.host.profile, (s) => s.k === 'vai' && !!s.orme)[0];
    const s = c && passoOra(this.host.profile, c.q), id = s?.k === 'vai' && s.orme ? `${s.orme}>${s.luogo}` : '';
    if (id === this.tratto) return;
    this.tratto = id;
    this.orme?.removeFromParent();
    this.orme?.dispose();
    this.orme = null;
    if (s?.k !== 'vai' || !s.orme) return;
    const a = this.luogo(s.orme), b = this.luogo(s.luogo), d = this.host.map;
    if (!a || !b) return;
    const L = Math.hypot(b.x - a.x, b.z - a.z), dx = (b.x - a.x) / L, dz = (b.z - a.z) / L, m4 = new THREE.Matrix4(), l: THREE.Matrix4[] = [];
    for (let t = 4, i = 0; t < L - 3; t += 2.7, i++) {
      const piega = Math.sin((t / L) * Math.PI * 2.4) * 4 * Math.sin((t / L) * Math.PI), lato = i % 2 ? 0.75 : -0.75;
      const x = a.x + dx * t - dz * (piega + lato), z = a.z + dz * t + dx * (piega + lato);
      if (!walkable(d, Math.floor(x), Math.floor(z))) continue;
      const f = Math.atan2(dx, dz) + Math.cos((t / L) * Math.PI * 2.4) * 0.15;
      l.push(m4.clone().makeRotationY(f).scale(new THREE.Vector3(2.2, 1, 2.2)).setPosition(x, 0.045, z));
    }
    const g = suola();
    this.orme = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: '#1c1812', transparent: true, opacity: 0.6, depthWrite: false }), Math.max(1, l.length));
    l.forEach((m, i) => this.orme!.setMatrixAt(i, m));
    this.orme.count = l.length;
    this.orme.frustumCulled = false;
    this.host.view.scene.add(this.orme);
  }
}
