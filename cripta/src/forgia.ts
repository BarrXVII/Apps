// Forgia e materiali, lato gioco: vene da picconare nel mondo aperto, materiali che cadono dai
// mostri e dai bauli, e la finestra della forgia di Gualtiero. Le regole stanno in game/forge.ts,
// game/materials.ts e game/veins.ts; la grafica in render/veins.ts, render/forgefx.ts e
// ui/forge.ts. main.ts lo chiama con pochi agganci, come mondo.ts.
import { errante } from './game/erranti';
import { eliteBonus } from './game/elites';
import type { World, GameEvent } from './game/combat';
import type { OverworldData } from './game/overworld';
import { REGIONS, regionOf } from './game/overworld';
import type { Profile } from './game/save';
import { MAT_BY_ID, addMats, materialDrops, type DropSource } from './game/materials';
import { setElement, socketGem, upgradeWeapon, type Elem } from './game/forge';
import { VEIN_REACH, mineVein, veinAt, veinReady, veinSpots, type Vein } from './game/veins';
import type { GameView } from './render/view';
import { playForge } from './audio';
import { forgeDialog } from './ui/forge';
import { buyBack, sellGear, sellMat, sellWeapon } from './game/vendita';
import { sellDialog } from './ui/vendita';

export interface ForgiaHost {
  map: OverworldData;
  profile: Profile;
  view: GameView;
  ui: HTMLElement;
  world(): World | null;
  busy(): boolean;
  setModal(on: boolean): void;
  guest(): boolean;
  /** monete del borsello di gioco dentro il profilo (prima di spenderle alla forgia) */
  save(): void;
  toast(text: string, secs?: number, color?: string): void;
  freezeInput(): void;
  /** nome dell'eroe che ha addosso quest'arma o questo pezzo, se qualcuno */
  holder(armaId: string): string | null;
  /** le armi sono cambiate: la squadra si ricostruisce (e in due lo sa anche l'altro) */
  teamChanged(): void;
  /** si sta facendo altro (duello nell'arena…): niente materiali dai mostri */
  noDrops(): boolean;
}

/** tempo tra due picconate e numero di picconate */
const STRIKE = 0.46;
const STRIKES = 3;

type Mining = { v: Vein; t: number; hits: number; face: number };

export class Forgia {
  private mining: Mining | null = null;
  private syncT = 99;
  private layer: unknown = null;
  private rnd = Math.random;

  constructor(private host: ForgiaHost) {}

  /** A ogni fotogramma del mondo aperto. */
  tick(dt: number) {
    const L = this.host.view.veins;
    if (L) {
      L.tick(dt);
      this.syncT += dt;
      // una vena nuova (mappa ricaricata) o ogni secondo: le vene si ripopolano col tempo
      if (this.syncT > 0.5 || this.layer !== L) {
        this.syncT = 0;
        this.layer = L;
        const p = this.host.profile;
        const w = this.host.world();
        let near = Infinity;
        for (const v of veinSpots(this.host.map)) {
          L.setMined(v.i, !veinReady(p, v));
          if (w) near = Math.min(near, Math.abs(v.x - w.hero.x) + Math.abs(v.y - w.hero.z));
        }
        // lontano da tutte le vene non si disegnano (sei chiamate in meno a ogni fotogramma)
        L.group.visible = near < 46;
      }
    }
    const w = this.host.world();
    if (this.mining && w) this.mineTick(w, dt);
  }

  /** le vene della mappa (per le prove e per la mappa) */
  get veins() {
    return veinSpots(this.host.map);
  }

  get busyMining() {
    return !!this.mining;
  }

  /** Il pulsante "usa" vicino a una vena. */
  act(): { label: string; name: string; kind: string } | null {
    const w = this.host.world();
    if (!w || this.mining || w.hero.dead || w.d !== this.host.map) return null;
    const v = veinAt(this.host.profile, w.hero.x, w.hero.z, this.host.map);
    if (!v) return null;
    return { label: 'Piccona', name: MAT_BY_ID[v.kind].name, kind: 'vena' };
  }

  use(): boolean {
    const w = this.host.world();
    if (!w || this.mining || !this.act()) return false;
    const v = veinAt(this.host.profile, w.hero.x, w.hero.z, this.host.map)!;
    const h = w.hero;
    const face = Math.atan2(v.x + 0.5 + v.ox - h.x, v.y + 0.5 + v.oz - h.z);
    h.face = face;
    this.mining = { v, t: 0, hits: 0, face };
    return true;
  }

  private mineTick(w: World, dt: number) {
    const m = this.mining!;
    const h = w.hero;
    w.input.mx = w.input.mz = 0;
    w.input.use = false;
    h.face = m.face;
    h.moving = false;
    const vx = m.v.x + 0.5 + m.v.ox;
    const vz = m.v.y + 0.5 + m.v.oz;
    if (h.dead || h.hitFlash > 0.05 || Math.hypot(vx - h.x, vz - h.z) > VEIN_REACH + 0.6) {
      this.host.toast('Picconate interrotte!', 2, '#ff8a80');
      this.mining = null;
      return;
    }
    m.t += dt;
    // il colpo parte un attimo prima e arriva sulla roccia a ogni STRIKE
    const swingAt = 0.12 + m.hits * STRIKE;
    if (m.hits < STRIKES && m.t >= swingAt) {
      if (h.atkAnim > 0.3) h.atkAnim = 0;
      h.combo = m.hits === STRIKES - 1 ? 3 : 1 + (m.hits % 2);
    }
    const hitAt = 0.3 + m.hits * STRIKE;
    if (m.hits < STRIKES && m.t >= hitAt) {
      m.hits++;
      const col = MAT_BY_ID[m.v.kind].color2;
      playForge('piccone');
      w.events.push({ k: 'impatto', x: vx, z: vz, color: col, big: m.hits === STRIKES });
      w.events.push({ k: 'scuoti', amount: 0.08 + m.hits * 0.04 });
    }
    if (m.t >= 0.3 + STRIKES * STRIKE + 0.1) {
      this.mining = null;
      const got = mineVein(this.host.profile, m.v, this.rnd);
      this.host.view.veins?.setMined(m.v.i, true);
      if (!got) return;
      playForge('vena');
      const c = MAT_BY_ID[m.v.kind];
      w.events.push({ k: 'boom', x: vx, z: vz, r: 1.4, color: c.color2 });
      if (got.length) this.gotText(w, vx, vz, got, c.color);
      else this.host.toast('La sacca dei materiali è piena di questo minerale', 3, '#ffb37a');
      this.host.save();
    }
  }

  private gotText(w: World, x: number, z: number, got: { id: string; n: number }[], color: string) {
    const text = got.map((s) => `+${s.n} ${MAT_BY_ID[s.id].name}`).join(' · ');
    w.events.push({ k: 'testo', x, z, text, color });
  }

  /** Un mostro è caduto (su questo telefono): materiali nella propria sacca. */
  onKill(e: Extract<GameEvent, { k: 'uccisione' }>) {
    const w = this.host.world();
    if (!w || this.host.noDrops()) return;
    // i giganti erranti hanno un bottino tutto loro (materials.ts, 'barru')
    const src: DropSource = errante(e.defId) ? 'barru' : e.boss ? 'boss' : e.elite ? 'elite' : 'mostro';
    const tier = e.tier ?? REGIONS[e.region]?.tier ?? 1;
    const drops = materialDrops(src, tier, this.rnd, e.region);
    // il campione lascia anche il materiale del suo tratto (elites.ts)
    if (e.elite) drops.push(...eliteBonus(e.trait, tier, this.rnd));
    const got = addMats(this.host.profile, drops);
    if (!got.length) return;
    this.gotText(w, e.x, e.z - 0.4, got, MAT_BY_ID[got[0].id].color);
    if (src !== 'mostro') playForge('vena');
  }

  /** Cosa c'è in più in un baule (si mescola al bottino: la finestra del baule lo mostra). */
  chestMats(tier: number, rnd: () => number, sotto = false) {
    const w = this.host.world();
    const region = w && w.d === this.host.map ? regionOf(this.host.map, w.hero.x, w.hero.z) : undefined;
    return materialDrops(sotto ? 'sotterraneo' : 'baule', tier, rnd, region);
  }

  // ───────────────────────── la forgia ─────────────────────────

  open() {
    if (!this.host.world()) return;
    const p = this.host.profile;
    // le monete raccolte in giro entrano nel borsello prima di spenderle
    this.host.save();
    this.host.setModal(true);
    this.host.freezeInput();
    let changed = false;
    const done = (err: string | null) => {
      if (err) return err;
      changed = true;
      this.host.save();
      return null;
    };
    forgeDialog(this.host.ui, p, {
      holder: (id) => this.host.holder(id),
      upgrade: (id) => done(upgradeWeapon(p, id)),
      element: (id, el: Elem) => done(setElement(p, id, el)),
      socket: (id, slot, gem) => done(socketGem(p, id, slot, gem)),
      onClose: () => {
        this.host.setModal(false);
        if (changed) this.host.teamChanged();
      },
    });
  }

  /** Gualtiero compra armi, armature, accessori e materiali. */
  openVendita() {
    if (!this.host.world()) return;
    const p = this.host.profile;
    this.host.save();
    this.host.setModal(true);
    this.host.freezeInput();
    let changed = false;
    const done = <T>(r: T, team: boolean): T => {
      if (team) changed = true;
      this.host.save();
      return r;
    };
    sellDialog(this.host.ui, p, {
      holder: (id) => this.host.holder(id),
      weapon: (id) => done(sellWeapon(p, id), true),
      gear: (id) => done(sellGear(p, id), true),
      mat: (id, n) => done(sellMat(p, id, n), false),
      back: (id) => done(buyBack(p, id), false),
      onClose: () => {
        this.host.setModal(false);
        if (changed) this.host.teamChanged();
      },
    });
  }
}
