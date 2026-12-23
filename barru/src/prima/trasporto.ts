// Barili, casse e botti: si posa l'arma, si afferrano con due mani, si portano, si posano o si lanciano.
import * as THREE from 'three';
import type { World } from '../game/combat';
import { walkable } from '../game/dungeon';
import type { OverworldData } from '../game/overworld';
import type { Carico } from '../game/quests';
import type { GameView } from '../render/view';
import { play } from '../audio';
import { carico } from './modelli';
import { mani } from './mani';
import { occhi } from './occhi';

export interface Cosa { tipo: Carico; g: THREE.Group; x: number; z: number; y: number; vx: number; vy: number; vz: number; vola: boolean; colpiti: Set<number>; missione?: string; casa?: [number, number]; giro: number }
export const NOME: Record<Carico, string> = { barile: 'Barile', cassa: 'Cassa', botte: 'Botte', legna: 'Travi', pietre: 'Pietre' };
const ALTO: Record<Carico, number> = { barile: 0.74, cassa: 0.6, botte: 0.92, legna: 0.36, pietre: 0.42 };

export class Trasporto {
  cose: Cosa[] = [];
  mano: Cosa | null = null;
  /** secondi da quando si è cominciato ad afferrare o a posare */
  private t = 0;
  private fase: 'su' | 'porta' | 'giu' = 'porta';
  constructor(private h: { view: GameView; map: OverworldData; rotto(c: Cosa): void; colpito(): void; posato(c: Cosa): void }) {}

  metti(tipo: Carico, x: number, z: number, missione?: string): Cosa {
    const g = carico(tipo), c: Cosa = { tipo, g, x, z, y: 0, vx: 0, vy: 0, vz: 0, vola: false, colpiti: new Set(), missione, casa: missione ? undefined : [x, z], giro: Math.random() * 6 };
    g.position.set(x, 0, z);
    g.rotation.y = c.giro;
    g.traverse((o) => ((o.castShadow = true), (o.receiveShadow = true)));
    this.h.view.sparsi.add(g);
    this.cose.push(c);
    return c;
  }
  togli(c: Cosa) {
    c.g.removeFromParent();
    c.g.traverse((o) => (o as THREE.Mesh).isMesh && (o as THREE.Mesh).geometry.dispose());
    this.cose = this.cose.filter((q) => q !== c);
    if (this.mano === c) this.lascia();
  }
  private lascia() {
    this.mano = null;
    mani.carica(null, 0);
  }
  vicina(w: World): Cosa | null {
    if (this.mano) return null;
    const h = w.hero;
    let best: Cosa | null = null, bd = 1.75;
    for (const c of this.cose) {
      const d = Math.hypot(c.x - h.x, c.z - h.z), a = Math.atan2(c.x - h.x, c.z - h.z) - occhi.yaw;
      if (!c.vola && d < bd && (d < 0.8 || Math.cos(a) > 0.35)) (bd = d), (best = c);
    }
    return best;
  }
  prendi(c: Cosa) {
    this.mano = c;
    this.fase = 'su';
    this.t = 0;
    play('equip');
  }
  posa() {
    if (this.mano && this.fase === 'porta') (this.fase = 'giu'), (this.t = 0);
  }
  /** Davanti ai piedi, dove c'è posto. */
  private davanti(w: World): [number, number] {
    const h = w.hero;
    for (const d of [1.1, 0.8, 0.4, 0]) {
      const x = h.x + Math.sin(occhi.yaw) * d, z = h.z + Math.cos(occhi.yaw) * d;
      if (walkable(this.h.map, Math.floor(x), Math.floor(z))) return [x, z];
    }
    return [h.x, h.z];
  }
  lancia(w: World) {
    const c = this.mano, h = w.hero;
    if (!c || this.fase !== 'porta') return;
    const a = occhi.yaw, p = Math.max(-0.25, Math.min(0.6, occhi.pitch));
    c.x = h.x + Math.sin(a) * 0.6;
    c.z = h.z + Math.cos(a) * 0.6;
    c.y = 1.05;
    const v = c.tipo === 'botte' || c.tipo === 'pietre' ? 8.5 : 10.5;
    c.vx = Math.sin(a) * v * Math.cos(p);
    c.vz = Math.cos(a) * v * Math.cos(p);
    c.vy = 2.6 + Math.sin(p) * v * 0.8;
    c.vola = true;
    c.colpiti.clear();
    c.g.visible = true;
    this.lascia();
    mani.lanciato();
    play('sforzo');
  }
  svuota() {
    for (const c of [...this.cose]) this.togli(c);
  }
  passo(w: World, dt: number) {
    const h = w.hero, m = this.mano;
    if (m) {
      this.t += dt;
      if (h.dead || h.stun > 0) {
        [m.x, m.z] = this.davanti(w);
        this.appoggia(m);
        this.lascia();
      } else {
        // afferrare: 0,28 s per mettere via l'arma, poi le mani scendono, stringono e sollevano
        const D = this.fase === 'su' ? 0.95 : 0.5, k = Math.min(1, this.t / D);
        const alza = this.fase === 'su' ? k : this.fase === 'giu' ? 1 - k : 1;
        mani.carica(m.tipo, alza, this.fase === 'su');
        m.g.visible = this.fase === 'su' && k < 0.52;
        if (this.fase !== 'porta') (w.input.mx = w.input.mz = 0);
        if (k >= 1 && this.fase === 'su') this.fase = 'porta';
        else if (k >= 1 && this.fase === 'giu') {
          [m.x, m.z] = this.davanti(w);
          m.giro = occhi.yaw;
          this.appoggia(m);
          this.lascia();
          this.h.view.polvere(m.x, m.z, 0.4, 7);
          play('passo');
          this.h.posato(m);
        }
        // col peso addosso si cammina piano e si ha solo da portare
        const i = w.input, lento = m.tipo === 'botte' ? 0.6 : 0.74;
        i.mx *= lento;
        i.mz *= lento;
        if (i.attack || i.attackTap) this.lancia(w);
        i.attack = i.attackTap = i.skill = i.skill2 = i.ult = i.block = i.dodge = i.sprint = false;
        occhi.segni = false;
      }
    }
    for (const c of [...this.cose]) {
      if (!c.vola) continue;
      c.vy -= 15 * dt;
      const nx = c.x + c.vx * dt, nz = c.z + c.vz * dt;
      const muro = c.y < 2.4 && !walkable(this.h.map, Math.floor(nx), Math.floor(nz));
      if (!muro) (c.x = nx), (c.z = nz);
      c.y += c.vy * dt;
      c.g.rotation.x += dt * 5.5;
      for (const u of w.units) {
        if (u.team !== 'mostri' || u.dead || c.colpiti.has(u.id) || Math.hypot(u.x - c.x, u.z - c.z) > 0.55 + u.r || c.y > 1.9 * u.scale) continue;
        c.colpiti.add(u.id);
        u.awake = true;
        w.damage(h, u, w.team[w.active].stats.atk * (c.tipo === 'botte' ? 2.6 : 1.9), { canCrit: false, poise: 40 });
        w.petApi.stun(u, 0.9);
        w.events.push({ k: 'scuoti', amount: 0.35 });
        play('finale');
        this.h.colpito();
        c.vx *= -0.15;
        c.vz *= -0.15;
        if (!c.missione) return this.rompi(c);
      }
      if (muro || c.y <= 0) {
        const forte = Math.hypot(c.vx, c.vz) > 6 || c.vy < -7;
        if (c.y <= 0) c.y = 0;
        if (forte && !c.missione) return this.rompi(c);
        c.vx *= muro ? -0.2 : 0.35;
        c.vz *= muro ? -0.2 : 0.35;
        this.h.view.polvere(c.x, c.z, 0.5, 6);
        if (c.y <= 0 && Math.abs(c.vy) < 4) this.appoggia(c), this.h.posato(c);
        else c.vy = Math.abs(c.vy) * 0.3;
        play('passo');
      }
      c.g.position.set(c.x, c.y, c.z);
    }
  }
  private appoggia(c: Cosa) {
    c.vola = false;
    c.y = 0;
    c.vx = c.vy = c.vz = 0;
    c.g.visible = true;
    c.g.position.set(c.x, 0, c.z);
    c.g.rotation.set(0, c.giro, 0);
  }
  rompi(c: Cosa) {
    this.h.view.schegge(c.x, Math.max(0.3, c.y + ALTO[c.tipo] / 2), c.z, 26);
    this.h.view.polvere(c.x, c.z, 0.8, 16);
    play('vaso');
    this.togli(c);
    this.h.rotto(c);
  }
}
