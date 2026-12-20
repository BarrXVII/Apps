// HUD: pannelli fissi agli angoli, pulsanti touch, joystick, avvisi, dialoghi e numeri nel mondo.

import type { Game, GEvent } from '../game/game';
import { chapterName, HOUR_SEC } from '../game/game';
import { WEAPONS, CONSUMABLES, AMMO_NAME } from '../game/items';
import { PIECES, PIECE_BY_ID } from '../game/build';
import { xpToNext } from '../game/stats';
import { portraitURL } from '../art/characters';
import { ENEMIES } from '../game/actors';
import { icon, img, weaponIcon } from './icons';
import { MAP_W, MAP_H, CORE } from '../world/map';
import { G, TILE, Wl } from '../world/defs';
import type { Renderer } from '../render/renderer';
import type { Line, Choice } from '../game/story';
import { sfx } from '../core/audio';

export interface HudCallbacks {
  onMenu: (what: string, id?: string) => void;
  onBuildPlace: () => void;
}

const $ = <T extends HTMLElement = HTMLElement>(root: ParentNode, sel: string) => root.querySelector(sel) as T;

export class Hud {
  root: HTMLElement;
  fx: HTMLElement;
  stick = { active: false, id: -1, ox: 0, oy: 0, x: 0, y: 0 };
  attackHeld = false;
  useHeld = false;
  dialogOpen = false;
  private mm: HTMLCanvasElement;
  private mmx: CanvasRenderingContext2D;
  private mmBase: ImageData | null = null;
  private tick = 0;
  private toasts: HTMLElement;
  private bannerQ: { title: string; sub: string }[] = [];
  private bannerT = 0;
  private dialogQ: Extract<GEvent, { t: 'dialog' }>[] = [];
  private typeT = 0;
  private lineIdx = 0;
  private curDialog: Extract<GEvent, { t: 'dialog' }> | null = null;
  private barks = new Map<number, HTMLElement>();
  touch = false;

  constructor(root: HTMLElement, fx: HTMLElement, private g: () => Game, private r: Renderer, private cb: HudCallbacks) {
    this.root = root;
    this.fx = fx;
    root.innerHTML = `
      <div class="hud-left"><div class="hud-tl panel">
        <img class="pp" alt="">
        <div class="pinfo">
          <div class="pname"><b class="nm"></b><span class="lv"></span></div>
          <div class="bar hp"><i></i><span></span></div>
          <div class="mini"><span class="need fame">${img('fame', 'ico s')}<em><i></i></em></span><span class="need sete">${img('sete', 'ico s')}<em><i></i></em></span></div>
          <div class="bar xp"><i></i></div>
        </div>
      </div>
      <div class="quest panel"><small class="qch"></small><div class="qgoal"></div><div class="qhint"></div></div></div>
      <div class="hud-center"><div class="clock panel"><img class="ico s ci" alt=""><span class="ct"></span></div>
      <div class="raid hidden"></div>
      <div class="toasts"></div></div>
      <div class="hud-tr">
        <div class="btncol">
          <button class="rb b-pause" aria-label="Pausa">${img('pause')}</button>
          <button class="rb b-map" aria-label="Mappa">${img('map')}</button>
        </div>
        <canvas class="mm panel" width="${MAP_W}" height="${MAP_H}"></canvas>
      </div>
      <div class="side-btns">
        <button class="rb b-build" aria-label="Costruisci">${img('build')}<small>Costruisci</small></button>
        <button class="rb b-bag" aria-label="Zaino">${img('bag')}<small>Zaino</small></button>
      </div>
      <div class="actions">
        <button class="ab b-attack" aria-label="Attacca">${img('attack', 'ico l')}</button>
        <button class="ab b-use hidden" aria-label="Usa">${img('use', 'ico m')}<small class="ul"></small></button>
        <button class="ab b-weapon" aria-label="Cambia arma"><img class="wi" alt=""><small class="wa"></small></button>
        <button class="ab b-reload" aria-label="Ricarica">${img('reload')}</button>
        <button class="ab b-throw hidden" aria-label="Lancia"><img class="ti" alt=""><small class="tn"></small></button>
      </div>
      <div class="buildbar hidden">
        <div class="bb-list"></div>
        <div class="bb-info"><b class="bb-name"></b><span class="bb-cost"></span><em class="bb-why"></em></div>
      </div>
      <div class="build-actions hidden">
        <button class="ab b-place" aria-label="Piazza">${img('build', 'ico l')}<small>Piazza</small></button>
        <button class="ab b-exitbuild" aria-label="Esci">${img('close')}<small>Esci</small></button>
      </div>
      <div class="stick hidden"><div class="knob"></div></div>
      <div class="banner hidden"><b></b><span></span></div>
      <div class="dialog hidden">
        <img class="dp" alt="">
        <div class="dbody"><b class="dwho"></b><p class="dtext"></p><div class="dchoices"></div></div>
        <button class="dnext" aria-label="Avanti">▶</button>
      </div>
      <div class="death hidden"><b>Sei caduto</b><span>Ti risvegli all'avamposto...</span></div>
      <div class="keyhint hidden">WASD muovi · Mouse mira · Clic spara · E usa · R ricarica · Q arma · G lancia · B costruisci · Tab zaino · M mappa</div>
    `;
    this.mm = $(root, '.mm');
    this.mmx = this.mm.getContext('2d')!;
    this.toasts = $(root, '.toasts');
    this.bind();
  }

  private bind() {
    const r = this.root;
    const hold = (sel: string, on: (v: boolean) => void) => {
      const el = $(r, sel);
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId); el.classList.add('down'); on(true); });
      const up = (e: PointerEvent) => { e.preventDefault(); el.classList.remove('down'); on(false); };
      el.addEventListener('pointerup', up);
      el.addEventListener('pointercancel', up);
    };
    const tap = (sel: string, fn: () => void) => {
      const el = $(r, sel);
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); el.classList.add('down'); });
      el.addEventListener('pointerup', (e) => { e.preventDefault(); el.classList.remove('down'); sfx('ui'); fn(); });
      el.addEventListener('pointerleave', () => el.classList.remove('down'));
    };
    hold('.b-attack', (v) => (this.attackHeld = v));
    hold('.b-use', (v) => (this.useHeld = v));
    tap('.b-reload', () => this.g().startReload());
    tap('.b-weapon', () => this.cycleWeapon());
    tap('.b-throw', () => { const g = this.g(); const t = (g.pd.items.granata ?? 0) > 0 ? 'granata' : 'molotov'; g.throwItem(t); });
    tap('.b-pause', () => this.cb.onMenu('pause'));
    tap('.b-map', () => this.cb.onMenu('map'));
    tap('.b-bag', () => this.cb.onMenu('bag'));
    tap('.b-build', () => this.toggleBuild(true));
    tap('.b-exitbuild', () => this.toggleBuild(false));
    tap('.b-place', () => this.cb.onBuildPlace());
    $(r, '.mm').addEventListener('pointerup', () => this.cb.onMenu('map'));
    const next = $(r, '.dnext');
    next.addEventListener('pointerup', (e) => { e.preventDefault(); this.advanceDialog(); });
    $(r, '.dialog').addEventListener('pointerup', (e) => { if ((e.target as HTMLElement).closest('.dchoices button')) return; this.advanceDialog(); });
  }

  cycleWeapon() {
    const g = this.g();
    for (let i = 1; i <= 3; i++) {
      const s = ((g.pd.slot + i) % 3) as 0 | 1 | 2;
      if (g.pd.slots[s]) { g.pd.slot = s; g.player.reloadT = 0; sfx('reload', 0.5); return; }
    }
  }

  toggleBuild(on: boolean) {
    const g = this.g();
    if (on && !g.op.lit) { this.toast('Prima accendi il Falò (5 legna)', 'falo'); return; }
    if (on && g.player.level !== 0) { this.toast('Si costruisce solo all\'aperto', 'build'); return; }
    g.buildPiece = on ? (g.buildPiece ?? 'muro_legno') : null;
    g.ghost = null;
    this.root.classList.toggle('building', on);
    $(this.root, '.buildbar').classList.toggle('hidden', !on);
    $(this.root, '.build-actions').classList.toggle('hidden', !on);
    if (on) this.renderBuildBar();
  }

  renderBuildBar() {
    const g = this.g();
    const list = $(this.root, '.bb-list');
    const tools = [{ id: 'demolisci', name: 'Demolisci' }, { id: 'ripara', name: 'Ripara tutto' }];
    list.innerHTML = PIECES.map((p) => {
      const locked = p.unlock > g.op.level || (p.needs && !g.hasVillage(p.needs));
      return `<button class="bbi ${g.buildPiece === p.id ? 'sel' : ''} ${locked ? 'locked' : ''}" data-id="${p.id}">${pieceIcon(p.id)}<small>${p.name}</small></button>`;
    }).join('') + tools.map((t) => `<button class="bbi tool ${g.buildPiece === t.id ? 'sel' : ''}" data-id="${t.id}">${img(t.id, 'ico m')}<small>${t.name}</small></button>`).join('');
    list.querySelectorAll<HTMLElement>('.bbi').forEach((b) => b.addEventListener('pointerup', (e) => {
      e.preventDefault();
      const id = b.dataset.id!;
      sfx('ui');
      if (id === 'ripara') { const err = g.repairAll(); this.toast(err ?? 'Mura riparate', err ? 'warn' : 'build'); return; }
      g.buildPiece = id;
      this.renderBuildBar();
    }));
    this.updateBuildInfo();
  }

  updateBuildInfo() {
    const g = this.g();
    const id = g.buildPiece;
    if (!id) return;
    const name = $(this.root, '.bb-name'), cost = $(this.root, '.bb-cost'), why = $(this.root, '.bb-why');
    if (id === 'demolisci') { name.textContent = 'Demolisci'; cost.textContent = 'Recuperi metà dei materiali'; why.textContent = ''; return; }
    const p = PIECE_BY_ID[id];
    name.textContent = p.name;
    const av = g.available();
    cost.innerHTML = Object.entries(p.cost).map(([k, v]) => `<span class="${(av[k as keyof typeof av] ?? 0) >= (v ?? 0) ? '' : 'no'}">${img(k, 'ico s')}${v}</span>`).join('');
    const chk = g.ghost ? g.placeCheck(p, g.ghost.x, g.ghost.y) : null;
    why.textContent = chk && !chk.ok ? chk.why : p.desc;
  }

  // ---------------- aggiornamento ----------------
  update(dt: number) {
    const g = this.g();
    this.tick -= dt;
    this.updateFloats();
    this.updateBanner(dt);
    this.updateDialog(dt);
    if (this.tick > 0) return;
    this.tick = 0.1;
    const p = g.player, pd = g.pd;
    const r = this.root;
    $<HTMLImageElement>(r, '.pp').src = portraitURL(pd.look);
    $(r, '.nm').textContent = pd.name;
    $(r, '.lv').textContent = `Liv ${pd.level}${pd.points ? ' ★' : ''}`;
    $(r, '.hp i').style.width = `${(Math.max(0, p.hp) / p.maxHp) * 100}%`;
    $(r, '.hp span').textContent = `${Math.ceil(Math.max(0, p.hp))}/${p.maxHp}`;
    $(r, '.fame em i').style.width = `${pd.hunger}%`;
    $(r, '.sete em i').style.width = `${pd.thirst}%`;
    $(r, '.fame').classList.toggle('low', pd.hunger < 25);
    $(r, '.sete').classList.toggle('low', pd.thirst < 25);
    $(r, '.xp i').style.width = `${(pd.xp / xpToNext(pd.level)) * 100}%`;
    // missione
    const st = g.currentStep();
    $(r, '.qch').textContent = st ? `Capitolo ${st.chapter} · ${chapterName(st.chapter)}` : 'Storia completata';
    $(r, '.qgoal').textContent = st ? st.goal + g.stepProgress() : 'Fai crescere la città ribelle';
    $(r, '.qhint').textContent = st?.hint ?? '';
    // orologio
    const h = Math.floor(g.hour), mi = Math.floor((g.hour - h) * 60 / 10) * 10;
    $<HTMLImageElement>(r, '.ci').src = icon(g.isNight ? 'moon' : 'sun');
    $(r, '.ct').textContent = `Giorno ${g.day} · ${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`;
    const raid = $(r, '.raid');
    if (g.op.raid) {
      raid.classList.remove('hidden');
      raid.innerHTML = g.op.raid.active ? `${img('skull', 'ico s')} Incursione: ${g.op.raid.ids.length} nemici · Falò ${Math.max(0, Math.ceil(g.op.faloHp))}` : `${img('warn', 'ico s')} Incursione alle 22:00 (${Math.max(0, Math.ceil(((22 - g.hour + 24) % 24) * HOUR_SEC))} s)`;
    } else raid.classList.add('hidden');
    // pulsanti
    const w = WEAPONS[pd.slots[pd.slot] || 'fists'];
    $<HTMLImageElement>(r, '.wi').src = weaponIcon(w.art);
    $(r, '.wa').textContent = w.melee ? w.name : p.reloadT > 0 ? 'Ricarica...' : `${pd.mags[w.id] ?? 0}/${pd.ammo[w.ammo!] ?? 0}`;
    $(r, '.b-reload').classList.toggle('hidden', w.melee);
    const thr = (pd.items.granata ?? 0) > 0 ? 'granata' : (pd.items.molotov ?? 0) > 0 ? 'molotov' : '';
    $(r, '.b-throw').classList.toggle('hidden', !thr);
    if (thr) { $<HTMLImageElement>(r, '.ti').src = icon(thr); $(r, '.tn').textContent = String(pd.items[thr]); }
    const use = $(r, '.b-use');
    use.classList.toggle('hidden', !g.focus);
    if (g.focus) $(r, '.ul').textContent = g.focus.label;
    if (g.buildPiece) this.updateBuildInfo();
    this.drawMinimap(g);
    this.updateBarks(g);
  }

  // ---------------- minimappa ----------------
  mapBase(g: Game): ImageData {
    if (this.mmBase) return this.mmBase;
    const img = this.mmx.createImageData(MAP_W, MAP_H);
    const m = g.map;
    for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
      const k = y * MAP_W + x;
      const [r, gg, b] = mapColor(m.ground[k], m.wall[k], m.bldGrid[k] >= 0, !!m.propCell.get(m.key(0, x, y))?.blocks);
      img.data[k * 4] = r; img.data[k * 4 + 1] = gg; img.data[k * 4 + 2] = b; img.data[k * 4 + 3] = 255;
    }
    this.mmBase = img;
    return img;
  }
  invalidateMap() { this.mmBase = null; }

  drawMinimap(g: Game) {
    const base = this.mapBase(g);
    const c = this.mmx;
    const p = g.player;
    const px = Math.floor(p.x / TILE), py = Math.floor(p.y / TILE);
    // vista ritagliata attorno al giocatore (40x40 celle), con la nebbia dove non sei stato
    const R = 24;
    const out = c.createImageData(R * 2, R * 2);
    for (let j = 0; j < R * 2; j++) for (let i = 0; i < R * 2; i++) {
      const x = px - R + i, y = py - R + j;
      const o = (j * R * 2 + i) * 4;
      if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) { out.data[o + 3] = 255; continue; }
      const k = y * MAP_W + x;
      const ex = g.explored[k];
      out.data[o] = base.data[k * 4] * (ex ? 1 : 0.25);
      out.data[o + 1] = base.data[k * 4 + 1] * (ex ? 1 : 0.25);
      out.data[o + 2] = base.data[k * 4 + 2] * (ex ? 1 : 0.3);
      out.data[o + 3] = 255;
    }
    if (this.mm.width !== R * 2) { this.mm.width = R * 2; this.mm.height = R * 2; }
    c.putImageData(out, 0, 0);
    const dot = (wx: number, wy: number, col: string, s = 1) => { c.fillStyle = col; c.fillRect(Math.floor(wx / TILE) - px + R - (s >> 1), Math.floor(wy / TILE) - py + R - (s >> 1), s, s); };
    for (const a of g.actors) if (!a.dead && a.level === p.level && Math.abs(a.x - p.x) < R * TILE) {
      if (a.team === 'zombie') dot(a.x, a.y, '#9ad04a');
      else if (a.team === 'hostile') dot(a.x, a.y, '#ff5a3a');
      else if (a.team === 'ally') dot(a.x, a.y, '#5ab0ff');
      else if (a.team === 'neutral') dot(a.x, a.y, '#ffffff', 2);
    }
    for (const s of g.op.sos) if (!s.done && Math.floor(g.time * 3) % 2) dot(s.x * TILE, s.y * TILE, '#ffffff', 2);
    if (g.op.lit) dot(CORE.x * TILE + 8, CORE.y * TILE + 8, '#ff9a2a', 2);
    const mk = g.marker();
    if (mk) {
      const mx = Math.floor(mk.x / TILE) - px + R, my = Math.floor(mk.y / TILE) - py + R;
      c.fillStyle = '#ffcf5a';
      if (mx >= 0 && my >= 0 && mx < R * 2 && my < R * 2) c.fillRect(mx - 1, my - 1, 3, 3);
      else { const a = Math.atan2(my - R, mx - R); c.fillRect(Math.round(R + Math.cos(a) * (R - 2)) - 1, Math.round(R + Math.sin(a) * (R - 2)) - 1, 3, 3); }
    }
    c.fillStyle = '#ffffff';
    c.fillRect(R - 1, R - 1, 2, 2);
  }

  // ---------------- avvisi ----------------
  toast(text: string, ic?: string) {
    // stesso avviso ripetuto: rinfresca quello esistente invece di impilarlo
    const same = Array.from(this.toasts.children).find((c) => (c as HTMLElement).dataset.text === text) as HTMLElement | undefined;
    if (same) {
      same.classList.remove('out');
      same.style.animation = 'none'; void same.offsetWidth; same.style.animation = '';
      clearTimeout(Number(same.dataset.timer));
      same.dataset.timer = String(setTimeout(() => { same.classList.add('out'); setTimeout(() => same.remove(), 300); }, 3200));
      return;
    }
    const el = document.createElement('div');
    el.dataset.text = text;
    el.className = 'toast';
    el.innerHTML = `${ic ? img(ic, 'ico s') : ''}<span>${esc(text)}</span>`;
    this.toasts.prepend(el);
    while (this.toasts.children.length > 3) this.toasts.lastElementChild!.remove();
    el.dataset.timer = String(setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 3200));
  }

  banner(title: string, sub: string) {
    if (this.bannerQ.length > 3) this.bannerQ.shift();
    this.bannerQ.push({ title, sub });
  }

  private updateBanner(dt: number) {
    const el = $(this.root, '.banner');
    if (this.bannerT > 0) {
      this.bannerT -= dt;
      if (this.bannerT <= 0) { el.classList.add('out'); setTimeout(() => el.classList.add('hidden'), 280); }
      return;
    }
    const b = this.bannerQ.shift();
    if (!b) return;
    $(el, 'b').textContent = b.title;
    $(el, 'span').textContent = b.sub;
    el.classList.remove('hidden', 'out');
    el.style.animation = 'none';
    void el.offsetWidth;
    el.style.animation = '';
    this.bannerT = 3;
  }

  // ---------------- dialoghi ----------------
  dialog(e: Extract<GEvent, { t: 'dialog' }>) {
    this.dialogQ.push(e);
    if (!this.curDialog) this.nextDialog();
  }

  private nextDialog() {
    const e = this.dialogQ.shift();
    const el = $(this.root, '.dialog');
    if (!e) { this.curDialog = null; this.dialogOpen = false; el.classList.add('hidden'); this.root.classList.remove('talking'); return; }
    this.curDialog = e;
    this.lineIdx = 0;
    this.dialogOpen = true;
    this.root.classList.add('talking');
    el.classList.remove('hidden');
    if (!e.lines.length) this.showChoices();
    else this.showLine();
  }

  private showLine() {
    const e = this.curDialog!;
    const line = e.lines[this.lineIdx];
    const el = $(this.root, '.dialog');
    $(el, '.dwho').textContent = line.who;
    $(el, '.dtext').textContent = '';
    $(el, '.dchoices').innerHTML = '';
    $(el, '.dnext').classList.remove('hidden');
    $<HTMLImageElement>(el, '.dp').src = speakerPortrait(line, this.g());
    this.typeT = 0;
    if (line.who.includes('radio') || line.who === 'Registrazione' || line.who.startsWith('Voce')) sfx('radio', 0.6);
  }

  private updateDialog(dt: number) {
    if (!this.curDialog || !this.curDialog.lines.length) return;
    const line = this.curDialog.lines[this.lineIdx];
    if (!line) return;
    const before = Math.floor(this.typeT);
    this.typeT += dt * 55;
    const n = Math.min(line.text.length, Math.floor(this.typeT));
    if (n !== before && n % 3 === 0 && n < line.text.length) sfx('click', 0.25);
    $(this.root, '.dtext').textContent = line.text.slice(0, n);
  }

  advanceDialog() {
    const e = this.curDialog;
    if (!e) return;
    const line = e.lines[this.lineIdx];
    if (line && this.typeT < line.text.length) { this.typeT = line.text.length; return; }
    if ($(this.root, '.dchoices').children.length) return;
    this.lineIdx++;
    if (this.lineIdx < e.lines.length) { this.showLine(); return; }
    if (e.choice) { this.showChoices(); return; }
    this.finishDialog();
  }

  private showChoices() {
    const e = this.curDialog!;
    if (!e.choice) { this.finishDialog(); return; }
    const el = $(this.root, '.dialog');
    $(el, '.dwho').textContent = 'Scegli';
    $(el, '.dtext').textContent = e.choice.prompt;
    $(el, '.dnext').classList.add('hidden');
    const box = $(el, '.dchoices');
    box.innerHTML = e.choice.options.map((o: Choice) => `<button data-id="${o.id}">${esc(o.label)}</button>`).join('');
    box.querySelectorAll<HTMLElement>('button').forEach((b) => b.addEventListener('pointerup', (ev) => {
      ev.preventDefault(); ev.stopPropagation();
      sfx('ui');
      e.onChoice?.(b.dataset.id!);
      box.innerHTML = '';
      this.finishDialog();
    }));
  }

  private finishDialog() {
    const e = this.curDialog;
    this.curDialog = null;
    e?.done?.();
    this.nextDialog();
  }

  // ---------------- numeri e fumetti nel mondo ----------------
  private floats: { el: HTMLElement; x: number; y: number; t: number; level: number }[] = [];
  float(x: number, y: number, level: number, text: string, col: string, big = false) {
    if (this.floats.length > 24) { const f = this.floats.shift()!; f.el.remove(); }
    const el = document.createElement('div');
    el.className = 'float' + (big ? ' big' : '');
    el.textContent = text;
    el.style.color = col;
    this.fx.appendChild(el);
    this.floats.push({ el, x, y, t: 0, level });
  }

  private hudRects: DOMRect[] = [];
  measure() {
    this.hudRects = ['.hud-tl', '.quest', '.clock', '.hud-tr', '.actions', '.side-btns', '.toasts', '.raid'].map((s) => $(this.root, s).getBoundingClientRect());
  }
  private overHud(x: number, y: number, w = 30, h = 14) {
    return this.hudRects.some((r) => r.width > 0 && x + w / 2 > r.left - 4 && x - w / 2 < r.right + 4 && y + h / 2 > r.top - 4 && y - h / 2 < r.bottom + 4);
  }

  private updateFloats() {
    const now = 1 / 60;
    for (const f of this.floats) {
      f.t += now;
      const s = this.r.worldToScreen(f.x, f.y);
      const rise = 18 * (1 - Math.pow(1 - Math.min(1, f.t / 0.9), 3));
      const sc = f.t < 0.12 ? 0.4 + (f.t / 0.12) * 0.9 : f.t < 0.25 ? 1.3 - ((f.t - 0.12) / 0.13) * 0.3 : 1;
      const sy = s.y - rise * this.r.scale / 2;
      f.el.style.transform = `translate(${Math.round(s.x)}px, ${Math.round(sy)}px) translate(-50%,-50%) scale(${sc.toFixed(2)})`;
      f.el.style.opacity = String(f.t > 0.75 ? Math.max(0, 1 - (f.t - 0.75) / 0.35) : 1);
      f.el.style.visibility = this.overHud(s.x, sy) || f.level !== this.g().player.level ? 'hidden' : 'visible';
    }
    this.floats = this.floats.filter((f) => { if (f.t > 1.1) { f.el.remove(); return false; } return true; });
  }

  private updateBarks(g: Game) {
    const seen = new Set<number>();
    for (const a of g.actors) {
      if (!a.bark || a.dead || a.level !== g.player.level) continue;
      const s = this.r.worldToScreen(a.x, a.y - 45 * a.scale);
      if (s.x < 0 || s.y < 0 || s.x > innerWidth || s.y > innerHeight) continue;
      seen.add(a.id);
      let el = this.barks.get(a.id);
      if (!el) { el = document.createElement('div'); el.className = 'bark'; this.fx.appendChild(el); this.barks.set(a.id, el); }
      el.textContent = a.bark.text;
      const w = el.offsetWidth || 80;
      el.style.transform = `translate(${Math.round(s.x - w / 2)}px, ${Math.round(s.y - 22)}px)`;
      el.style.visibility = this.overHud(s.x, s.y - 12, w, 22) ? 'hidden' : 'visible';
    }
    for (const [id, el] of this.barks) if (!seen.has(id)) { el.remove(); this.barks.delete(id); }
  }

  showDeath(on: boolean) { $(this.root, '.death').classList.toggle('hidden', !on); }

  setTouch(on: boolean) {
    this.touch = on;
    this.root.classList.toggle('touch', on);
    $(this.root, '.keyhint').classList.toggle('hidden', on);
  }

  // ---------------- joystick ----------------
  stickStart(id: number, x: number, y: number) {
    this.stick = { active: true, id, ox: x, oy: y, x, y };
    const el = $(this.root, '.stick');
    el.classList.remove('hidden');
    el.style.transform = `translate(${x - 50}px, ${y - 50}px)`;
    this.moveKnob();
  }
  stickMove(x: number, y: number) { this.stick.x = x; this.stick.y = y; this.moveKnob(); }
  stickEnd() { this.stick.active = false; this.stick.id = -1; $(this.root, '.stick').classList.add('hidden'); }
  private moveKnob() {
    const s = this.stick;
    let dx = s.x - s.ox, dy = s.y - s.oy;
    const d = Math.hypot(dx, dy);
    if (d > 40) { dx *= 40 / d; dy *= 40 / d; }
    $(this.root, '.knob').style.transform = `translate(${dx}px, ${dy}px)`;
  }
  stickVec() {
    const s = this.stick;
    if (!s.active) return { x: 0, y: 0 };
    let dx = (s.x - s.ox) / 40, dy = (s.y - s.oy) / 40;
    const d = Math.hypot(dx, dy);
    if (d < 0.15) return { x: 0, y: 0 };
    if (d > 1) { dx /= d; dy /= d; }
    return { x: dx, y: dy };
  }
}

function pieceIcon(id: string): string {
  const p = PIECE_BY_ID[id];
  const c = document.createElement('canvas');
  c.width = 20; c.height = 24;
  const x = c.getContext('2d')!;
  x.imageSmoothingEnabled = false;
  // anteprima disegnata con le stesse trame del gioco
  return `<img class="ico m pi" data-piece="${id}" src="${piecePreview(p.id, c, x)}" alt="">`;
}

const previewCache = new Map<string, string>();
import { wallArt, groundTile } from '../art/tiles';
import { propSprite } from '../art/props';
function piecePreview(id: string, c: HTMLCanvasElement, x: CanvasRenderingContext2D): string {
  const hit = previewCache.get(id);
  if (hit) return hit;
  const p = PIECE_BY_ID[id];
  if (p.wall) {
    const a = wallArt(p.wall);
    const H = p.wall === Wl.PSAND ? 8 : 14;
    x.fillStyle = a.top; x.fillRect(2, 24 - H - 16, 16, 16);
    x.drawImage(a.front[0], 2, 24 - H);
  } else if (p.prop) {
    const s = propSprite(p.prop.kind, p.prop.w, p.prop.h, 0, 0);
    const sc = Math.min(20 / s.c.width, 24 / s.c.height, 1);
    x.drawImage(s.c, (20 - s.c.width * sc) / 2, (24 - s.c.height * sc) / 2, s.c.width * sc, s.c.height * sc);
  } else if (p.floor !== undefined) x.drawImage(groundTile(p.floor, 0), 2, 6);
  const url = c.toDataURL();
  previewCache.set(id, url);
  return url;
}

function mapColor(g: number, w: number, bld: boolean, blocks: boolean): [number, number, number] {
  if (w === Wl.ROCK) return [40, 36, 32];
  if (w) return bld ? [150, 110, 90] : w === Wl.FENCE ? [150, 155, 160] : w === Wl.SANDBAG ? [180, 165, 120] : w === Wl.SCRAP ? [140, 100, 70] : [170, 130, 100];
  if (bld) return [96, 84, 76];
  if (blocks) return [70, 90, 50];
  switch (g) {
    case G.ROAD: case G.ROADLINE: return [70, 70, 76];
    case G.SIDEWALK: return [130, 128, 120];
    case G.CONCRETE: case G.GRAVEL: return [118, 114, 106];
    case G.WATER: return [60, 90, 100];
    case G.SAND: return [180, 160, 110];
    case G.DIRT: return [120, 100, 68];
    case G.FIELD: return [92, 70, 50];
    case G.DRYGRASS: return [138, 130, 70];
    case G.RUBBLE: return [110, 106, 98];
    default: return [104, 122, 60];
  }
}

function speakerPortrait(line: Line, g: Game): string {
  const w = line.who;
  if (w === 'Tu') return portraitURL(g.pd.look);
  if (w.startsWith('Elia') || w === 'Registrazione' || w.startsWith('Voce') || w === 'Documento') return icon(w === 'Documento' ? 'quest' : 'radio');
  const map: Record<string, keyof typeof ENEMIES> = { Marta: 'marta', Kira: 'kira', Rasoio: 'rasoio', 'Il Pastore': 'pastore', 'Capitano Ferro': 'capitano' };
  if (map[w]) return portraitURL(ENEMIES[map[w]].look);
  const s = g.op.survivors.find((x) => x.name === w);
  if (s) return portraitURL(s.look);
  if (w === 'Ottavio') return portraitURL({ skin: '#c8946a', hair: '#4a3020', hairStyle: 'short', gear: 'cap', gearCol: '#3f5a7a', shirt: '#3f5a7a', pants: '#2e3a4a', beard: true });
  return icon('people');
}

export function esc(s: string) { return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!); }

export { CONSUMABLES, AMMO_NAME };
