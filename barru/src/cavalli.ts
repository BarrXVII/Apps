// Le cavalcature, lato gioco: il tasto per salire e scendere, i suoni, gli avvisi, le azioni che si
// fanno solo a piedi e la finestra della stalla. Le regole stanno in game/cavalcature.ts e
// game/stalla.ts; il disegno in render/cavalcature.ts, render/cavalli.ts e render/stalla.ts.
// main.ts lo chiama con pochi agganci, come forgia.ts e mondo.ts.
import type { World } from './game/combat';
import { G, type OverworldData } from './game/overworld';
import type { Profile } from './game/save';
import { MOUNT_BY_ID, bossWins, chooseMount, mountInUse, riding, takeMount, underRoof } from './game/cavalcature';
import { STABLE_H, STABLE_W } from './game/stalla';
import type { GameView } from './render/view';
import { play, playMount } from './audio';
import { stallaDialog } from './ui/stalla';

export interface CavalliHost {
  map: OverworldData;
  profile: Profile;
  view: GameView;
  ui: HTMLElement;
  world(): World | null;
  /** finestra aperta, pausa o al chiuso */
  busy(): boolean;
  setModal(on: boolean): void;
  save(): void;
  toast(text: string, secs?: number, color?: string): void;
  hint(text: string, secs: number): void;
  freezeInput(): void;
}

/** Quello che serve al tasto nell'HUD (null: niente tasto). */
export interface MountHud {
  on: boolean;
  label: string;
  name: string;
  color: string;
}

export class Cavalli {
  /** azione rimandata: si fa appena i piedi toccano terra */
  private poi = 0;
  private hinted = new Set<string>();
  private checkT = 2;

  constructor(private host: CavalliHost) {
    host.view.onZoccolo = (id, x, z, k) => this.suono(id, x, z, k);
  }

  private suono(id: string, x: number, z: number, k: number) {
    const w = this.host.world();
    if (!w) return;
    const d = Math.hypot(x - w.hero.x, z - w.hero.z);
    const vol = Math.max(0, 1 - d / 16);
    if (vol <= 0.03) return;
    if (k < 0) return playMount(id as 'lupo', vol);
    const m = this.host.map;
    const g = w.d === m ? m.ground[Math.floor(z) * m.w + Math.floor(x)] : G.ERBA;
    playMount(id === 'lupo' || id === 'ares' ? 'zampa' : 'zoccolo', k * vol * vol, g === G.PIAZZA || g === G.PIETRA || g === G.PONTE);
  }

  /** Il tasto: fischia e sale, o scende. */
  toggle() {
    const w = this.host.world();
    if (!w || this.host.busy() || w.hero.dead) return;
    if (w.hero.nave) return this.host.toast('In barca non si cavalca', 2);
    const id = mountInUse(this.host.profile);
    if (w.hero.mount) {
      w.input.sella = w.hero.mount.id;
      return;
    }
    if (!id) {
      this.host.toast('Non hai ancora una cavalcatura: passa da Ulderico, alla stalla del villaggio', 4);
      return;
    }
    w.input.sella = id;
    playMount(id, 0.8);
  }

  hud(): MountHud | null {
    const w = this.host.world();
    if (!w || w.d !== this.host.map || w.hero.nave) return null;
    const id = w.hero.mount?.id ?? mountInUse(this.host.profile);
    if (!id) return null;
    const m = MOUNT_BY_ID[id];
    const on = !!w.hero.mount;
    if (!on && underRoof(w.d, w.hero.x, w.hero.z)) return null;
    return { on, label: on ? 'Scendi' : 'Sella', name: m.name, color: m.color };
  }

  /**
   * Prima di ogni "usa": porte, bauli, pesca, vene, sedie… si usano a piedi. In sella il tasto fa
   * scendere e l'azione parte da sola appena si tocca terra. Parlare si può anche da cavallo.
   */
  usa(npcVicino: boolean) {
    const w = this.host.world();
    if (!w || !w.input.use || npcVicino || !w.hero.mount) return;
    w.input.use = false;
    if (riding(w.hero) && !this.poi) {
      w.input.sella = w.hero.mount.id;
      this.poi = 1.4;
    }
  }

  tick(dt: number) {
    const w = this.host.world();
    if (!w) return;
    if (this.poi > 0) {
      this.poi -= dt;
      if (!w.hero.mount) {
        this.poi = 0;
        w.input.use = true;
      } else if (this.poi <= 0) this.poi = 0;
    }
    if ((this.checkT += dt) < 0.7 || this.host.busy() || w.d !== this.host.map) return;
    this.checkT = 0;
    const p = this.host.profile;
    const h = w.hero;
    // il cervo si guadagna: quando è pronto si sa, una volta sola
    const c = MOUNT_BY_ID.cervo;
    if (!p.stalla?.mie.includes('cervo') && bossWins(p) >= c.boss! && !p.stat.cervoPronto) {
      p.stat.cervoPronto = 1;
      this.host.toast('Un cervo color della luna ti aspetta alla stalla di Ulderico', 6, c.color);
      play('evento');
      this.host.save();
    }
    if (h.dead || h.moving) return;
    const s = this.host.map.stalla;
    const vicino = Math.abs(h.x - (s.x0 + STABLE_W / 2)) < 9 && Math.abs(h.z - (s.y0 + STABLE_H + 2)) < 5;
    if (vicino && !p.stalla) this.once('stalla', 'La stalla di Ulderico: parlagli per avere una cavalcatura. In sella si va molto più veloci e non ci si stanca.', 7);
    else if (p.stalla && !h.mount && !vicino && !underRoof(this.host.map, h.x, h.z) && !(p.stat.sellaVista ?? 0)) {
      p.stat.sellaVista = 1;
      this.once('sella', matchMedia('(pointer: coarse)').matches ? 'Tocca «Sella» per fischiare: la tua cavalcatura arriva ovunque, all’aperto.' : 'Premi G per fischiare: la tua cavalcatura arriva ovunque, all’aperto.', 6);
    }
  }
  private once(k: string, text: string, secs: number) {
    if (this.hinted.has(k)) return;
    this.hinted.add(k);
    this.host.hint(text, secs);
  }

  /** La finestra della stalla. */
  open() {
    const p = this.host.profile;
    this.host.save();
    this.host.setModal(true);
    this.host.freezeInput();
    stallaDialog(this.host.ui, p, {
      take: (id) => {
        const why = takeMount(p, id);
        if (why) return why;
        play('forziere');
        playMount(id, 1);
        this.host.save();
        return null;
      },
      choose: (id) => {
        if (!chooseMount(p, id)) return;
        playMount(id, 0.8);
        this.host.save();
      },
      onClose: () => this.host.setModal(false),
    });
  }
}
