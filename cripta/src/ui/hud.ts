// Interfaccia di gioco: piano, monete, boss, joystick, abilità, suprema e ritratti della squadra.
import { ULT_MAX, type World } from '../game/combat';
import { ENEMY_BY_ID } from '../game/enemies';
import { RARITY_COLOR } from '../game/heroes';
import { portrait } from '../render/portraits';
import { coinIcon, fmt, h } from './dom';

export interface HudHandlers {
  pause(): void;
}

export class Hud {
  el: HTMLElement;
  private floorEl: HTMLElement;
  private coinsEl: HTMLElement;
  private bossWrap: HTMLElement;
  private bossName: HTMLElement;
  private bossFill: HTMLElement;
  private banner: HTMLElement;
  private skillBtn: HTMLButtonElement;
  private skillCd: HTMLElement;
  private skillName: HTMLElement;
  private ultBtn: HTMLButtonElement;
  private ultName: HTMLElement;
  private ultRing: HTMLElement;
  private portraits: { btn: HTMLButtonElement; img: HTMLImageElement; hp: HTMLElement; cd: HTMLElement; key: string }[] = [];
  private stick: HTMLElement;
  private knob: HTMLElement;
  private hint: HTMLElement;
  private bannerT = 0;
  private world: World | null = null;
  private keys = new Set<string>();
  private touch: { id: number; x: number; y: number; dx: number; dy: number } | null = null;
  private last = '';

  constructor(parent: HTMLElement, handlers: HudHandlers) {
    this.floorEl = h('div', { class: 'hud-floor' });
    this.coinsEl = h('b');
    this.bossName = h('span', { class: 'boss-name' });
    this.bossFill = h('i');
    this.bossWrap = h('div', { class: 'boss-bar', hidden: true }, this.bossName, h('div', { class: 'boss-track' }, this.bossFill));
    this.banner = h('div', { class: 'hud-banner' });
    this.skillCd = h('span', { class: 'cd' });
    this.skillName = h('span', { class: 'ab-label' });
    this.skillBtn = h('button', { class: 'ab-btn skill', type: 'button', 'aria-label': 'Abilità' }, this.skillCd, h('span', { class: 'ab-icon' }, '✦'), this.skillName);
    this.ultRing = h('span', { class: 'ring' });
    this.ultName = h('span', { class: 'ab-label' });
    this.ultBtn = h('button', { class: 'ab-btn ult', type: 'button', 'aria-label': 'Suprema' }, this.ultRing, h('span', { class: 'ab-icon' }, '✸'), this.ultName);
    this.knob = h('span', { class: 'knob' });
    this.stick = h('div', { class: 'stick', hidden: true }, this.knob);
    this.hint = h('div', { class: 'hud-hint', hidden: true });

    const team = h('div', { class: 'hud-team' });
    for (let i = 0; i < 3; i++) {
      const img = h('img', { alt: '' });
      const hp = h('i');
      const cd = h('span', { class: 'swap-key' }, String(i + 1));
      const btn = h('button', { class: 'portrait', type: 'button', 'aria-label': `Eroe ${i + 1}` }, img, h('span', { class: 'p-hp' }, hp), cd);
      btn.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        if (this.world) this.world.input.swap = i;
      });
      this.portraits.push({ btn, img, hp, cd, key: '' });
      team.append(btn);
    }

    this.el = h(
      'div',
      { class: 'hud' },
      h(
        'div',
        { class: 'hud-top' },
        this.floorEl,
        h('div', { class: 'hud-coins' }, coinIcon(), this.coinsEl),
        h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Pausa', onclick: () => handlers.pause() }, '❚❚'),
      ),
      this.bossWrap,
      this.banner,
      this.hint,
      h('div', { class: 'touch-zone' }),
      this.stick,
      team,
      h('div', { class: 'hud-abilities' }, this.ultBtn, this.skillBtn),
    );
    parent.append(this.el);

    this.skillBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (this.world) this.world.input.skill = true;
    });
    this.ultBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (this.world) this.world.input.ult = true;
    });

    const zone = this.el.querySelector('.touch-zone') as HTMLElement;
    zone.addEventListener('pointerdown', (e) => {
      if (this.touch) return;
      zone.setPointerCapture(e.pointerId);
      this.touch = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
      this.stick.hidden = false;
      this.stick.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
      this.knob.style.transform = '';
    });
    zone.addEventListener('pointermove', (e) => {
      if (!this.touch || e.pointerId !== this.touch.id) return;
      let dx = e.clientX - this.touch.x;
      let dy = e.clientY - this.touch.y;
      const r = 52;
      const l = Math.hypot(dx, dy);
      if (l > r) {
        // la base segue il dito, così non serve tornare indietro
        this.touch.x += (dx / l) * (l - r);
        this.touch.y += (dy / l) * (l - r);
        dx = (dx / l) * r;
        dy = (dy / l) * r;
        this.stick.style.transform = `translate(${this.touch.x}px, ${this.touch.y}px)`;
      }
      this.touch.dx = dx / r;
      this.touch.dy = dy / r;
      this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
    });
    const end = (e: PointerEvent) => {
      if (!this.touch || e.pointerId !== this.touch.id) return;
      this.touch = null;
      this.stick.hidden = true;
    };
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);

    window.addEventListener('keydown', (e) => {
      if (!this.world) return;
      const k = e.key.toLowerCase();
      this.keys.add(k);
      if (k === 'j' || k === ' ' || k === 'q') this.world.input.skill = true;
      if (k === 'k' || k === 'e') this.world.input.ult = true;
      if (k === '1' || k === '2' || k === '3') this.world.input.swap = Number(k) - 1;
      if (k === 'escape' || k === 'p') handlers.pause();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.touch = null;
      this.stick.hidden = true;
    });
  }

  attach(w: World) {
    this.world = w;
    this.last = '';
    this.portraits.forEach((p) => (p.key = ''));
    this.el.hidden = false;
  }
  detach() {
    this.world = null;
    this.el.hidden = true;
    this.touch = null;
    this.stick.hidden = true;
  }

  showHint(text: string, secs = 5) {
    this.hint.textContent = text;
    this.hint.hidden = false;
    clearTimeout((this.hint as unknown as { _t: number })._t);
    (this.hint as unknown as { _t: number })._t = window.setTimeout(() => (this.hint.hidden = true), secs * 1000);
  }

  flash(text: string, cls = '') {
    this.banner.textContent = text;
    this.banner.className = `hud-banner show ${cls}`;
    this.bannerT = 1.4;
  }

  /** Legge input da tastiera e joystick e aggiorna i numeri a schermo. */
  update(dt: number, w: World, floor: number, themeName: string, runCoins: number) {
    let mx = 0;
    let mz = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) mx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) mx += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) mz -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) mz += 1;
    if (this.touch) {
      const l = Math.hypot(this.touch.dx, this.touch.dy);
      if (l > 0.18) {
        mx = this.touch.dx;
        mz = this.touch.dy;
      }
    }
    const l = Math.hypot(mx, mz);
    if (l > 1) {
      mx /= l;
      mz /= l;
    }
    w.input.mx = mx;
    w.input.mz = mz;

    if (this.bannerT > 0) {
      this.bannerT -= dt;
      if (this.bannerT <= 0) this.banner.classList.remove('show');
    }

    const slot = w.team[w.active];
    const key = `${floor}|${themeName}|${runCoins + w.coins}|${w.active}`;
    if (key !== this.last) {
      this.last = key;
      this.floorEl.textContent = '';
      this.floorEl.append(h('b', null, `Piano ${floor}`), h('span', null, themeName));
      this.coinsEl.textContent = fmt(runCoins + w.coins);
      this.skillName.textContent = slot.def.skill.name;
      this.ultName.textContent = slot.def.ultimate.name;
      this.ultBtn.style.setProperty('--rc', RARITY_COLOR[slot.def.rarity]);
    }

    const cdTotal = slot.def.skill.cost * (slot.def.passive.id === 'ingegno' ? 0.75 : 1);
    const cdk = slot.skillCd > 0 ? slot.skillCd / cdTotal : 0;
    this.skillCd.style.setProperty('--k', String(cdk));
    this.skillBtn.classList.toggle('ready', slot.skillCd <= 0);
    this.skillCd.textContent = slot.skillCd > 0 ? Math.ceil(slot.skillCd).toString() : '';
    const uk = slot.ult / ULT_MAX;
    this.ultRing.style.setProperty('--k', String(uk));
    this.ultBtn.classList.toggle('ready', uk >= 1);

    w.team.forEach((s, i) => {
      const p = this.portraits[i];
      const pk = `${s.def.id}:${s.skin}`;
      if (p.key !== pk) {
        p.key = pk;
        p.img.src = portrait(s.def.id, s.skin);
        p.btn.style.setProperty('--rc', RARITY_COLOR[s.def.rarity]);
        p.btn.setAttribute('aria-label', `Cambia con ${s.def.name}`);
      }
      const hp = i === w.active ? w.hero.hp / w.hero.maxHp : s.hp / s.stats.hp;
      p.hp.style.width = `${Math.max(0, Math.min(1, hp)) * 100}%`;
      p.hp.style.background = hp < 0.3 ? '#ff4d4d' : hp < 0.6 ? '#ffc145' : '#4ee37a';
      p.btn.classList.toggle('active', i === w.active);
      p.btn.classList.toggle('down', !s.alive);
      p.btn.classList.toggle('ultready', s.ult >= ULT_MAX && i !== w.active);
    });
    for (let i = w.team.length; i < 3; i++) this.portraits[i].btn.hidden = true;
    for (let i = 0; i < w.team.length; i++) this.portraits[i].btn.hidden = false;

    const boss = w.boss();
    if (boss && boss.awake) {
      this.bossWrap.hidden = false;
      this.bossName.textContent = ENEMY_BY_ID[boss.defId].name + (boss.hp < boss.maxHp * 0.5 ? ' — infuriato!' : '');
      this.bossFill.style.width = `${(boss.hp / boss.maxHp) * 100}%`;
    } else this.bossWrap.hidden = true;
  }
}
