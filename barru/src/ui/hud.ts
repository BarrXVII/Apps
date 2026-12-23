// Interfaccia di gioco: piano, monete, boss, joystick, abilità, suprema e ritratti della squadra.
import { TRAITS } from '../game/elites';
import { rankLabel, rankRoman } from '../game/rematch';
import { ITEMS, type Boost } from '../game/items';
import { itemIcon } from './icons';
import { MAX_POTIONS, PROP_INFO, ULT_MAX, type World } from '../game/combat';
import { ENEMY_BY_ID } from '../game/enemies';
import { CATEGORY_BY_ID, RARITY_COLOR, categoryOf } from '../game/heroes';
import { pxIconUrl } from './pxicons';
import { portrait } from '../render/portraits';
import { occhi } from '../prima/occhi';
import { iconaSegno, segni } from '../prima/segni';
import { coinIcon, fmt, h } from './dom';
import { deltaPop, rollCounter } from './coinfx';

/** misure delle scritte già viste: cambiano solo col testo o con la classe */
const MISURE = new WeakMap<HTMLElement, { k: string; w: number; h: number }>();
function rettangolo(e: HTMLElement & { posto?: { x: number; y: number } }): DOMRect {
  if (!e.posto) return e.getBoundingClientRect();
  const k = e.className + e.textContent;
  let m = MISURE.get(e);
  if (!m || m.k !== k) {
    const r = e.getBoundingClientRect();
    if (!r.width) return r;
    MISURE.set(e, (m = { k, w: r.width, h: r.height }));
  }
  return new DOMRect(e.posto.x - m.w / 2, e.posto.y - m.h, m.w, m.h);
}

export interface HudHandlers {
  pause(): void;
  journal(): void;
  calendar(): void;
  map(): void;
  /** apre la bisaccia */
  bag(): void;
  /** sale o scende dalla cavalcatura */
  mount(): void;
}

/** Informazioni del mondo aperto che l'HUD mostra oltre allo stato del combattimento. */
export interface HudInfo {
  coins: number;
  region: string;
  tier: number;
  fame: number;
  xp: number;
  xpNext: number;
  points: number;
  /** NPC abbastanza vicino per parlarci */
  npc: string | null;
  /** cosa fa il tasto con l'NPC vicino (di base "Parla"; "Bussa" se dorme in casa) */
  npcVerb?: string;
  /** testo del pulsante "usa" vicino a un luogo della storia (default: "Parla") */
  useLabel?: string;
  quest: { title: string; label: string; ready: boolean; angle: number | null; dist: number } | null;
  /** ora e tempo atmosferico, es. "☾ 22:10 ☂" (vuoto al chiuso) */
  /** stagione e prossima festa (null in casa e nelle grotte) */
  season?: { id: string; name: string; note: string; color: string; festa: boolean } | null;
  sky?: string;
  /** acqua a portata di canna (e niente di meglio da usare) */
  fish?: boolean;
  /** il proprio compagno animale qui accanto: si accarezza */
  pet?: string | null;
  /** azione del mondo aperto senza oggetto (es. "Scava" sul punto di una mappa del tesoro) */
  act?: { label: string; name: string; kind: string } | null;
  /** le mani sono occupate: conta solo `act` */
  forza?: boolean;
  /** tasto della cavalcatura (null: non se ne ha, o al chiuso) */
  mount?: { on: boolean; label: string; name: string; color: string } | null;
}

/** l'icona di ciò che ha dato il potenziamento (se non viene da un oggetto, una scintilla) */
const BOOST_ITEM = new Map(Object.values(ITEMS).filter((i) => i.boost).map((i) => [i.boost!.id, i.id]));
const iconaBoost = (id: string) => (BOOST_ITEM.has(id) ? itemIcon(BOOST_ITEM.get(id)!) : pxIconUrl('fulmine'));

/** Cosa fa un potenziamento, in breve. */
function boostText(b: Boost): string {
  const p = (v: number) => `+${Math.round(v * 100)}%`;
  const out: string[] = [];
  if (b.atk) out.push(`${p(b.atk)} attacco`);
  if (b.dr) out.push(`${p(b.dr)} difesa`);
  if (b.spd) out.push(`${p(b.spd)} velocità`);
  if (b.rate) out.push(`${p(b.rate)} colpi`);
  if (b.crit) out.push(`${p(b.crit)} critici`);
  if (b.regen) out.push(`vita ${p(b.regen)}/s`);
  if (b.staRegen) out.push(`${p(b.staRegen)} resistenza`);
  if (b.staFree) out.push('corsa senza fatica');
  if (b.xp) out.push(`${p(b.xp)} fama`);
  return out.join(', ');
}

export class Hud {
  private tip = '';
  private tipT = 0;
  el: HTMLElement;
  private floorEl: HTMLElement;
  private coinsEl: HTMLElement;
  private coinsBox!: HTMLElement;
  private coinsShown = -1;
  private bossWrap: HTMLElement;
  private bossName: HTMLElement;
  private bossFill: HTMLElement;
  private bossTrail: HTMLElement;
  /** grado della rivincita, o il tratto del campione */
  private bossRank: HTMLElement;
  private bossKey = '';
  private bossPct = 1;
  private plateImg: HTMLImageElement;
  private plateName: HTMLElement;
  private plateTitle: HTMLElement;
  private plate: HTMLElement;
  private hpFill: HTMLElement;
  private hpTrail: HTMLElement;
  private hpText: HTMLElement;
  private soulFill: HTMLElement;
  private hpPct = 1;
  private plateKey = '';
  private banner: HTMLElement;
  private atkBtn: HTMLButtonElement;
  private skill2Btn: HTMLButtonElement;
  private skill2Cd: HTMLElement;
  private skill2Name: HTMLElement;
  private xpFill: HTMLElement;
  private fameEl: HTMLElement;
  private questEl: HTMLElement;
  private questTitle: HTMLElement;
  private questLabel: HTMLElement;
  private questArrow: HTMLElement;
  private questKey = '';
  private journalBtn: HTMLButtonElement;
  private quill: HTMLElement;
  minimap: HTMLCanvasElement;
  /** targhetta della stagione, accanto alla minimappa: si tocca per aprire il calendario */
  private seasonEl: HTMLButtonElement;
  private seasonIcon: HTMLElement;
  private seasonName: HTMLElement;
  private seasonNote: HTMLElement;
  private seasonKey = '';
  private skillBtn: HTMLButtonElement;
  private skillCd: HTMLElement;
  private skillName: HTMLElement;
  private ultBtn: HTMLButtonElement;
  private ultName: HTMLElement;
  private ultRing: HTMLElement;
  private potionBtn: HTMLButtonElement;
  private potionCount: HTMLElement;
  private useBtn: HTMLButtonElement;
  private useText: HTMLElement;
  private useName: HTMLElement;
  private blessEl: HTMLElement;
  private blessKey = '';
  private staFill: HTMLElement;
  private hungerFill: HTMLElement;
  private thirstFill: HTMLElement;
  private staRow: HTMLElement;
  private needsRow: HTMLElement;
  private needAlert = h('div', { class: 'need-alert', hidden: true });
  private sprintBtn: HTMLButtonElement;
  private mountBtn: HTMLButtonElement;
  private mountLabel = h('span', { class: 'ab-label' });
  private mountKey = '';
  /** corsa attivata col tasto (sul telefono resta accesa finché non la si spegne o finisce il fiato) */
  private sprintOn = false;
  private portraits: { btn: HTMLButtonElement; img: HTMLImageElement; hp: HTMLElement; cd: HTMLElement; key: string }[] = [];
  private stick: HTMLElement;
  private knob: HTMLElement;
  private blockBtn: HTMLButtonElement;
  private dodgeBtn: HTMLButtonElement;
  private atkLabel: HTMLElement;
  private fpsEl: HTMLElement;
  private fpsAcc = 0;
  private fpsN = 0;
  private joyMode: 'segue' | 'tocco' | 'fisso' = 'segue';
  private joySize = 1;
  /** opzioni: vibra quando si viene colpiti o si para */
  vibrate = true;
  private lastHp = -1;
  private hint: HTMLElement;
  private bannerT = 0;
  private world: World | null = null;
  private keys = new Set<string>();
  private touch: { id: number; x: number; y: number; dx: number; dy: number } | null = null;
  /** dita o tasti che tengono premuto l'attacco */
  private holding = new Set<string>();
  private last = '';

  constructor(parent: HTMLElement, handlers: HudHandlers) {
    this.floorEl = h('div', { class: 'hud-floor' });
    this.xpFill = h('i', { class: 'fill' });
    this.fameEl = h('span', { class: 'fame' });
    this.coinsEl = h('b');
    this.bossName = h('span', { class: 'boss-name' });
    this.bossFill = h('i', { class: 'fill' });
    this.bossTrail = h('i', { class: 'trail' });
    this.bossRank = h('span', { class: 'boss-rank', hidden: true });
    this.bossWrap = h(
      'div',
      { class: 'boss-bar', hidden: true },
      this.bossName,
      h('div', { class: 'boss-frame' }, h('span', { class: 'skull l' }), this.bossRank, h('div', { class: 'boss-track' }, this.bossTrail, this.bossFill), h('span', { class: 'skull r' })),
    );
    // le barre della targa, in ordine: il corpo (vita, poi resistenza per correre), i bisogni
    // (fame e sete affiancate), la crescita (anima per la suprema, fama). Ognuna con la sua icona.
    this.hungerFill = h('i');
    this.thirstFill = h('i');
    this.staFill = h('i');
    this.staRow = h('div', { class: 'sta-row' }, h('span', { class: 'need-ico sta', title: 'Resistenza', 'aria-label': 'Resistenza' }), h('div', { class: 'need-bar sta' }, this.staFill));
    this.needsRow = h(
      'div',
      { class: 'needs-row' },
      h('span', { class: 'need-ico hunger', title: 'Fame', 'aria-label': 'Fame' }),
      h('div', { class: 'need-bar hunger' }, this.hungerFill),
      h('span', { class: 'need-ico thirst', title: 'Sete', 'aria-label': 'Sete' }),
      h('div', { class: 'need-bar thirst' }, this.thirstFill),
    );
    // targa dell'eroe attivo: ritratto nella cornice, nome, vita e anima (la carica della suprema)
    this.plateImg = h('img', { alt: '' });
    this.plateName = h('b', { class: 'plate-name' });
    this.plateTitle = h('span', { class: 'plate-title' });
    this.hpFill = h('i', { class: 'fill' });
    this.hpTrail = h('i', { class: 'trail' });
    this.hpText = h('span', { class: 'bar-text' });
    this.soulFill = h('i', { class: 'fill' });
    this.plate = h(
      'div',
      { class: 'hero-plate' },
      h('div', { class: 'plate-frame' }, h('div', { class: 'plate-border' }, h('div', { class: 'plate-arch' }, this.plateImg)), h('span', { class: 'plate-gem' })),
      h(
        'div',
        { class: 'plate-info' },
        h('div', { class: 'plate-head' }, this.plateName, this.plateTitle),
        h('div', { class: 'hp-bar' }, this.hpTrail, this.hpFill, this.hpText),
        this.staRow,
        this.needsRow,
        h('div', { class: 'soul-bar' }, this.soulFill),
        h('div', { class: 'xp-row' }, this.fameEl, h('div', { class: 'xp-bar' }, this.xpFill)),
      ),
    );
    this.banner = h('div', { class: 'hud-banner' });
    this.skillCd = h('span', { class: 'cd' });
    this.skillName = h('span', { class: 'ab-label' });
    this.skillBtn = h('button', { class: 'ab-btn skill', type: 'button', 'aria-label': 'Abilità' }, h('span', { class: 'stone' }, h('span', { class: 'stone-in' }, h('span', { class: 'ab-icon' }, '✦'), this.skillCd)), this.skillName);
    this.ultRing = h('span', { class: 'ring' });
    this.ultName = h('span', { class: 'ab-label' });
    this.ultBtn = h('button', { class: 'ab-btn ult', type: 'button', 'aria-label': 'Suprema' }, this.ultRing, h('span', { class: 'sigil' }, h('span', { class: 'ab-icon' }, '✸')), this.ultName);
    this.skill2Cd = h('span', { class: 'cd' });
    this.skill2Name = h('span', { class: 'ab-label' });
    this.skill2Btn = h('button', { class: 'ab-btn skill skill2', type: 'button', 'aria-label': 'Seconda abilità' }, h('span', { class: 'stone' }, h('span', { class: 'stone-in' }, h('span', { class: 'ab-icon' }, '✧'), this.skill2Cd)), this.skill2Name);
    this.atkLabel = h('span', { class: 'atk-exec', 'aria-hidden': 'true' }, 'Esegui!');
    this.atkBtn = h('button', { class: 'atk-btn', type: 'button', 'aria-label': 'Attacca' }, h('span', { class: 'atk-in' }, h('span', { class: 'atk-icon' }, '⚔')), this.atkLabel);
    this.dodgeBtn = h('button', { class: 'dodge-btn', type: 'button', 'aria-label': 'Capriola' }, h('span', { class: 'dodge-in' }, h('span', { class: 'dodge-icon' })), h('span', { class: 'ab-label' }, 'Schiva'));
    this.blockBtn = h('button', { class: 'block-btn', type: 'button', 'aria-label': 'Para' }, h('span', { class: 'block-in' }, h('span', { class: 'block-icon' }, '🛡')), h('span', { class: 'ab-label' }, 'Para'));
    this.fpsEl = h('div', { class: 'hud-fps', hidden: true });
    this.sprintBtn = h('button', { class: 'sprint-btn', type: 'button', 'aria-label': 'Corri' }, h('span', { class: 'sprint-in' }, h('span', { class: 'sprint-icon' })), h('span', { class: 'ab-label' }, 'Corri'));
    this.mountBtn = h('button', { class: 'sella-btn', type: 'button', hidden: true, onclick: () => handlers.mount() }, h('span', { class: 'sella-in' }, h('span', { class: 'sella-icon' })), this.mountLabel);
    this.mountBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.questTitle = h('b');
    this.questLabel = h('span');
    this.questArrow = h('span', { class: 'q-arrow', 'aria-hidden': 'true' }, '➤');
    this.questEl = h('button', { class: 'hud-quest', type: 'button', hidden: true, onclick: () => handlers.journal() }, this.questArrow, h('span', { class: 'q-words' }, this.questTitle, this.questLabel));
    this.journalBtn = h('button', { class: 'icon-btn journal', type: 'button', 'aria-label': 'Diario e mappa', onclick: () => handlers.journal() }, '📜', (this.quill = h('span', { class: 'hud-quill', hidden: true, 'aria-hidden': 'true', style: { '--quill': `url("${pxIconUrl('penna')}")` } })));
    this.seasonIcon = h('i', { class: 'hs-ic', 'aria-hidden': 'true' });
    this.seasonName = h('b');
    this.seasonNote = h('small');
    this.seasonEl = h('button', { class: 'hud-season', type: 'button', hidden: true, 'aria-label': 'Apri il calendario', onclick: () => handlers.calendar() }, this.seasonIcon, h('span', { class: 'hs-w' }, this.seasonName, this.seasonNote));
    this.minimap = h('canvas', { class: 'minimap', width: 168, height: 120, 'aria-label': 'Apri la mappa', onclick: () => handlers.map() });
    this.potionCount = h('b', { class: 'potion-count' });
    this.potionBtn = h('button', { class: 'potion-btn', type: 'button', 'aria-label': 'Bevi una pozione' }, h('span', { class: 'flask' }), this.potionCount);
    this.useName = h('small');
    this.useText = h('b');
    this.useBtn = h('button', { class: 'use-btn', type: 'button', hidden: true }, h('span', { class: 'use-key' }, 'F'), h('span', { class: 'use-words' }, this.useName, this.useText));
    this.blessEl = h('div', { class: 'hud-blessings' });
    this.blessEl.addEventListener('pointerdown', (e) => {
      const chip = (e.target as HTMLElement).closest('[data-tip]') as HTMLElement | null;
      if (!chip) return;
      // il dito sulla piastrina non muove il joystick
      e.stopPropagation();
      const id = chip.dataset.tip!;
      this.tip = this.tip === id ? '' : id;
      this.tipT = 3;
    });
    this.knob = h('span', { class: 'knob' });
    this.stick = h('div', { class: 'stick', hidden: true }, this.knob);
    this.hint = h('div', { class: 'hud-hint', hidden: true });

    const team = h('div', { class: 'hud-team' });
    for (let i = 0; i < 3; i++) {
      const img = h('img', { alt: '' });
      const hp = h('i');
      const cd = h('span', { class: 'swap-key' }, String(i + 1));
      const btn = h('button', { class: 'portrait', type: 'button', 'aria-label': `Eroe ${i + 1}` }, h('span', { class: 'shield' }, h('span', { class: 'shield-in' }, img)), h('span', { class: 'p-hp' }, hp), cd);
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
        this.plate,
        h(
          'div',
          { class: 'hud-right' },
          h('div', { class: 'hud-row' }, (this.coinsBox = h('div', { class: 'hud-coins' }, coinIcon(), this.coinsEl)), h('button', { class: 'icon-btn bag', type: 'button', 'aria-label': 'Bisaccia (I)', onclick: () => handlers.bag() }, h('span', { class: 'bag-ico' })), this.journalBtn, h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Pausa', onclick: () => handlers.pause() }, '❚❚')),
          this.floorEl,
          h('div', { class: 'hud-mini' }, this.seasonEl, this.minimap),
        ),
      ),
      this.questEl,
      this.blessEl,
      this.bossWrap,
      this.banner,
      this.useBtn,
      this.hint,
      h('div', { class: 'touch-zone' }),
      this.stick,
      team,
      h('div', { class: 'hud-abilities' }, this.atkBtn, this.skillBtn, this.skill2Btn, this.ultBtn, this.potionBtn, this.blockBtn, this.sprintBtn, this.dodgeBtn, this.mountBtn),
      this.fpsEl,
      this.needAlert,
    );
    parent.append(this.el);
    // prima persona: il segno da disegnare al posto dell'icona, e il tasto Guarda/Segni
    for (const [b, s] of [[this.skillBtn, 'cerchio'], [this.skill2Btn, 'vu'], [this.ultBtn, 'saetta']] as const) b.querySelector('.ab-icon')!.innerHTML = iconaSegno(s);
    // toccare la suprema apre i segni: si lancia disegnandola
    this.ultBtn.addEventListener('pointerdown', (e) => {
      e.stopImmediatePropagation();
      if (!occhi.segni) occhi.alterna();
    });
    segni.monta(this.el);
    this.atkBtn.parentElement!.append(segni.tasto);

    this.skillBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (this.world) this.world.input.skill = true;
    });
    this.skill2Btn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (this.world) this.world.input.skill2 = true;
    });
    // attacco: tocco = un colpo (ricordato un attimo), tenuto premuto = colpi a ripetizione
    this.atkBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      this.atkBtn.setPointerCapture(e.pointerId);
      this.press(`p${e.pointerId}`);
    });
    const atkUp = (e: PointerEvent) => this.release(`p${e.pointerId}`);
    this.atkBtn.addEventListener('pointerup', atkUp);
    this.atkBtn.addEventListener('pointercancel', atkUp);
    // il dito può alzarsi altrove (una finestra che si apre, il tasto che si sposta, la cattura persa):
    // senza questi l'eroe continuava ad attaccare da solo
    this.atkBtn.addEventListener('lostpointercapture', atkUp);
    window.addEventListener('pointerup', (e) => this.holding.has(`p${e.pointerId}`) && atkUp(e), true);
    window.addEventListener('pointercancel', (e) => this.holding.has(`p${e.pointerId}`) && atkUp(e), true);
    document.addEventListener('visibilitychange', () => document.hidden && this.releaseAll());
    // parata: tenuto premuto alza la guardia
    const blockDown = (e: PointerEvent) => {
      e.stopPropagation();
      e.preventDefault();
      this.blockBtn.setPointerCapture(e.pointerId);
      this.blockBtn.classList.add('down');
      if (this.world) this.world.input.block = true;
    };
    const blockUp = () => {
      this.blockBtn.classList.remove('down');
      if (this.world) this.world.input.block = false;
    };
    this.dodgeBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (this.world) this.world.input.dodge = true;
    });
    this.blockBtn.addEventListener('pointerdown', blockDown);
    this.blockBtn.addEventListener('pointerup', blockUp);
    this.blockBtn.addEventListener('pointercancel', blockUp);
    this.sprintBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      this.sprintOn = !this.sprintOn;
    });
    this.potionBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (this.world) this.world.input.potion = true;
    });
    this.useBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (this.world) this.world.input.use = true;
    });
    this.ultBtn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (this.world) this.world.input.ult = true;
    });

    const zone = this.el.querySelector('.touch-zone') as HTMLElement;
    zone.addEventListener('pointerdown', (e) => {
      if (segni.giu(e)) {
        zone.setPointerCapture(e.pointerId);
        return;
      }
      // col mouse il clic sullo schermo attacca; col dito si trascina il joystick
      if (e.pointerType === 'mouse') {
        if (e.button === 0) {
          zone.setPointerCapture(e.pointerId);
          this.press('mouse');
        }
        return;
      }
      if (this.touch) return;
      if (this.joyMode === 'fisso') {
        // joystick fisso: lo comanda un dito sulla metà sinistra, rispetto al suo centro
        if (e.clientX > window.innerWidth * 0.5) return;
        zone.setPointerCapture(e.pointerId);
        const c = this.fixedCenter();
        this.touch = { id: e.pointerId, x: c.x, y: c.y, dx: 0, dy: 0 };
        this.moveStick(e.clientX, e.clientY);
        return;
      }
      zone.setPointerCapture(e.pointerId);
      this.touch = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
      this.stick.hidden = false;
      this.placeStick(e.clientX, e.clientY);
      this.knob.style.transform = '';
    });
    zone.addEventListener('pointermove', (e) => {
      segni.muovi(e);
      if (!this.touch || e.pointerId !== this.touch.id) return;
      this.moveStick(e.clientX, e.clientY);
    });
    const end = (e: PointerEvent) => {
      segni.su(e, e.type === 'pointercancel');
      if (e.pointerType === 'mouse') this.release('mouse');
      if (!this.touch || e.pointerId !== this.touch.id) return;
      this.touch = null;
      this.resetStick();
    };
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);

    window.addEventListener('keydown', (e) => {
      if (!this.world) return;
      const k = e.key.toLowerCase();
      this.keys.add(k);
      if ((k === 'j' || k === ' ') && !e.repeat) this.press(`k${k}`);
      if (k === 'k' || k === 'q') this.world.input.skill = true;
      if (k === 'l' || k === 'e') this.world.input.skill2 = true;
      if (k === 'u' || k === 'r') this.world.input.ult = true;
      if (k === 'f' || k === 'enter') this.world.input.use = true;
      if (k === 'h') this.world.input.potion = true;
      if (k === 'b') this.world.input.block = true;
      if ((k === 'c' || k === 'x') && !e.repeat) this.world.input.dodge = true;
      if (k === 'i') handlers.bag();
      if (k === 'g' && !e.repeat) handlers.mount();
      if (k === 'tab') {
        e.preventDefault();
        handlers.journal();
      }
      if (k === 'm') handlers.map();
      if (k === '1' || k === '2' || k === '3') this.world.input.swap = Number(k) - 1;
      if (k === 'escape' || k === 'p') handlers.pause();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      this.keys.delete(k);
      if (k === 'j' || k === ' ') this.release(`k${k}`);
      if (k === 'b' && this.world) this.world.input.block = false;
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.holding.clear();
      if (this.world) this.world.input.attack = false;
      this.touch = null;
      if (this.world) this.world.input.block = false;
      this.blockBtn.classList.remove('down');
      this.resetStick();
    });
    window.addEventListener('resize', () => {
      if (!this.touch) this.resetStick();
    });
  }

  /** Opzioni: come si comporta il joystick e quanto è grande. */
  setJoystick(mode: 'segue' | 'tocco' | 'fisso', size: number) {
    this.joyMode = mode;
    this.joySize = size;
    this.touch = null;
    this.resetStick();
  }
  setFps(on: boolean) {
    this.fpsEl.hidden = !on;
  }
  private fixedCenter() {
    const r = 60 * this.joySize;
    const safeL = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sal')) || 0;
    return { x: safeL + 30 + r, y: window.innerHeight - 30 - r };
  }
  private placeStick(x: number, y: number) {
    this.stick.style.transform = `translate(${x}px, ${y}px) scale(${this.joySize})`;
  }
  private moveStick(cx: number, cy: number) {
    if (!this.touch) return;
    let dx = cx - this.touch.x;
    let dy = cy - this.touch.y;
    const r = 52 * this.joySize;
    const l = Math.hypot(dx, dy);
    if (l > r) {
      // "segue il dito": la base insegue il dito, così non serve tornare indietro;
      // negli altri modi resta ferma e il pomello si ferma al bordo
      if (this.joyMode === 'segue') {
        this.touch.x += (dx / l) * (l - r);
        this.touch.y += (dy / l) * (l - r);
        this.placeStick(this.touch.x, this.touch.y);
      }
      dx = (dx / l) * r;
      dy = (dy / l) * r;
    }
    this.touch.dx = dx / r;
    this.touch.dy = dy / r;
    this.knob.style.transform = `translate(${dx / this.joySize}px, ${dy / this.joySize}px)`;
  }
  /** Joystick a riposo: nascosto, oppure fermo al suo posto se è fisso. */
  private resetStick() {
    this.knob.style.transform = '';
    if (this.joyMode === 'fisso' && this.world && !this.el.hidden) {
      const c = this.fixedCenter();
      this.stick.hidden = false;
      this.stick.classList.add('fixed');
      this.placeStick(c.x, c.y);
    } else {
      this.stick.hidden = true;
      this.stick.classList.remove('fixed');
    }
  }

  private press(id: string) {
    this.holding.add(id);
    this.atkBtn.classList.add('down');
    if (!this.world) return;
    this.world.input.attackTap = true;
    this.world.input.attack = true;
  }
  /** Lascia tutto: attacco, parata, joystick. */
  releaseAll() {
    segni.lascia();
    this.holding.clear();
    this.atkBtn.classList.remove('down');
    this.blockBtn.classList.remove('down');
    if (this.world) {
      this.world.input.attack = false;
      this.world.input.block = false;
    }
    this.touch = null;
    this.resetStick();
  }
  private release(id: string) {
    this.holding.delete(id);
    if (this.holding.size) return;
    this.atkBtn.classList.remove('down');
    if (this.world) this.world.input.attack = false;
  }

  attach(w: World) {
    this.holding.clear();
    this.questKey = '';
    this.world = w;
    segni.collega(w);
    this.last = '';
    this.plateKey = '';
    this.hpPct = 1;
    this.bossPct = 1;
    this.portraits.forEach((p) => (p.key = ''));
    this.blessKey = '';
    this.el.hidden = false;
    this.lastHp = -1;
    this.resetStick();
  }
  /** nasconde l'interfaccia con una dissolvenza (durante il passaggio di piano) */
  setHidden(off: boolean) {
    this.el.classList.toggle('fading', off);
  }

  /** Il diario del viaggio ha pagine nuove: una penna sul tasto (niente scritte in più sullo schermo). */
  diaryNews(on: boolean, again = false) {
    if (this.quill.hidden === !on && !again) return;
    this.quill.hidden = !on;
    if (on) {
      // la penna si rimette a scrivere
      this.quill.style.animation = 'none';
      requestAnimationFrame(() => (this.quill.style.animation = ''));
    }
  }

  detach() {
    segni.collega(null);
    this.holding.clear();
    this.world = null;
    this.el.hidden = true;
    this.touch = null;
    this.resetStick();
  }

  showHint(text: string, secs = 5) {
    this.hint.textContent = text;
    this.hint.hidden = false;
    clearTimeout((this.hint as unknown as { _t: number })._t);
    (this.hint as unknown as { _t: number })._t = window.setTimeout(() => (this.hint.hidden = true), secs * 1000);
  }

  hideHint() {
    this.hint.hidden = true;
  }

  /**
   * Avviso grande al centro. Gli avvisi non si cancellano più a vicenda: vanno in fila e ognuno
   * resta almeno il tempo di leggerlo (circa 1 s ogni 18 lettere, mai meno di 2,4 s).
   */
  flash(text: string, cls = '') {
    if (this.bannerNow === text || this.bannerQueue.some((q) => q.text === text)) return;
    this.bannerQueue.push({ text, cls });
    // troppi avvisi in fila: si tengono gli ultimi, quello a schermo finisce il suo tempo minimo
    if (this.bannerQueue.length > 3) this.bannerQueue.splice(0, this.bannerQueue.length - 3);
    if (this.bannerT <= 0) this.nextBanner();
  }
  /**
   * Annuncio grande con l'immagine (arriva una stagione, comincia una festa): sta nella stessa fila
   * degli avvisi, così non si accavalla con niente, e resta a schermo un po' di più.
   */
  annuncio(a: { icon: string; title: string; text: string; color: string }) {
    if (this.bannerNow === a.title || this.bannerQueue.some((q) => q.text === a.title)) return;
    const node = h(
      'div',
      { class: 'ann', style: { '--ac': a.color } },
      h('i', { class: 'ann-ic', style: { backgroundImage: `url("${pxIconUrl(a.icon)}")` } }),
      h('span', { class: 'ann-w' }, h('b', null, a.title), h('small', null, a.text)),
    );
    this.bannerQueue.unshift({ text: a.title, cls: 'big', node });
    if (this.bannerT <= 0) this.nextBanner();
  }
  private bannerQueue: { text: string; cls: string; node?: HTMLElement }[] = [];
  private bannerNow = '';
  private bannerShown = 0;
  private bannerBig = false;
  private nextBanner() {
    const n = this.bannerQueue.shift();
    if (!n) {
      this.bannerNow = '';
      this.banner.classList.remove('show');
      return;
    }
    this.bannerNow = n.text;
    this.bannerBig = !!n.node;
    if (n.node) this.banner.replaceChildren(n.node);
    else this.banner.textContent = n.text;
    this.banner.className = `hud-banner show ${n.cls}`;
    // riparte l'animazione d'entrata anche se la classe era già "show"
    void this.banner.offsetWidth;
    this.bannerT = n.node ? 6 : Math.max(2.4, Math.min(4.5, 1.2 + n.text.length / 18));
    this.bannerShown = 0;
  }

  /** Legge input da tastiera e joystick e aggiorna i numeri a schermo. */
  /**
   * Avviso piccolo sopra la testa dell'eroe: l'icona della fame e/o della sete lampeggia
   * quando la barra scende sotto il 25%. Segue l'eroe, non copre il centro dello schermo.
   */
  placeNeedAlert(pos: { x: number; y: number } | null, hunger: number, thirst: number, show: boolean) {
    const hu = hunger < 25, th = thirst < 25;
    const on = show && !!pos && (hu || th);
    if (!on) {
      if (!this.needAlert.hidden) this.needAlert.hidden = true;
      this.needAlertKey = '';
      return;
    }
    const key = `${hu ? 1 : 0}${th ? 1 : 0}${hunger < 10 || thirst < 10 ? 1 : 0}`;
    if (key !== this.needAlertKey) {
      this.needAlertKey = key;
      this.needAlert.textContent = '';
      if (hu) this.needAlert.append(h('span', { class: 'need-ico hunger' }));
      if (th) this.needAlert.append(h('span', { class: 'need-ico thirst' }));
      this.needAlert.classList.toggle('urgent', hunger < 10 || thirst < 10);
    }
    this.needAlert.hidden = false;
    this.needAlert.style.transform = `translate(${Math.round(pos!.x)}px, ${Math.round(pos!.y)}px) translate(-50%, -100%)`;
  }
  private needAlertKey = '';
  private myTag = h('div', { class: 'coop-tag me', hidden: true });
  private mateTag = h('div', { class: 'coop-tag mate', hidden: true });
  private matePin = h('div', { class: 'mate-pin', hidden: true }, h('img', { alt: '' }), h('i', { class: 'mp-arrow' }));
  /** Gioco in due: i nomi sopra gli eroi e, se l'altro è fuori campo, il suo ritratto sul bordo con la freccia. */
  placeCoop(me: { x: number; y: number } | null, myName: string, mate: { x: number; y: number } | null, mateName: string, pin: { x: number; y: number; ang: number; img: string } | null) {
    if (!this.myTag.isConnected) this.el.append(this.myTag, this.mateTag, this.matePin);
    const put = (el: HTMLElement, at: { x: number; y: number } | null, text: string) => {
      if (!at) {
        if (!el.hidden) el.hidden = true;
        return;
      }
      if (el.textContent !== text) el.textContent = text;
      el.hidden = false;
      el.style.transform = `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px) translate(-50%, -100%)`;
    };
    put(this.myTag, me, myName);
    put(this.mateTag, mate, mateName);
    if (!pin) {
      if (!this.matePin.hidden) this.matePin.hidden = true;
      return;
    }
    const img = this.matePin.querySelector('img')!;
    if (pin.img && img.getAttribute('src') !== pin.img) img.src = pin.img;
    this.matePin.hidden = false;
    this.matePin.title = mateName;
    this.matePin.style.transform = `translate(${Math.round(pin.x)}px, ${Math.round(pin.y)}px) translate(-50%, -50%)`;
    (this.matePin.lastElementChild as HTMLElement).style.transform = `rotate(${(pin.ang + Math.PI / 2).toFixed(3)}rad)`;
  }

  update(dt: number, w: World, info: HudInfo) {
    if (!this.fpsEl.hidden) {
      this.fpsAcc += dt;
      this.fpsN++;
      if (this.fpsAcc >= 0.5) {
        this.fpsEl.textContent = `${Math.round(this.fpsN / this.fpsAcc)} FPS`;
        this.fpsAcc = 0;
        this.fpsN = 0;
      }
    }
    // vibrazione breve quando l'eroe perde vita
    if (this.vibrate && w.hero && !w.hero.dead) {
      if (this.lastHp >= 0 && w.hero.hp < this.lastHp - w.hero.maxHp * 0.03) navigator.vibrate?.(40);
      this.lastHp = w.hero.hp;
    }
    this.blockBtn.classList.toggle('guarding', !!w.hero && w.hero.guard > 0);
    // capriola in ricarica o senza fiato; contrattacco pronto; un mostro che barcolla si può giustiziare
    const hero = w.hero;
    this.dodgeBtn.classList.toggle('cool', !!hero && ((hero.dodgeCd ?? 0) > 0 || !!hero.roll));
    this.dodgeBtn.classList.toggle('tired', w.needs.exhausted || w.needs.sta < 22);
    const exec = !!hero && !hero.dead && !!w.executionTarget();
    this.atkBtn.classList.toggle('exec', exec);
    this.atkBtn.classList.toggle('riposte', !exec && !!hero && (hero.riposte ?? 0) > 0);
    let mx = 0;
    let mz = 0;
    if (this.keys.has('a')) mx -= 1;
    if (this.keys.has('d')) mx += 1;
    // le frecce ai lati girano la testa
    if (this.keys.has('arrowleft')) occhi.gira(-dt * 2.4, 0);
    if (this.keys.has('arrowright')) occhi.gira(dt * 2.4, 0);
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
    [w.input.mx, w.input.mz] = occhi.versoMondo(mx, mz);
    // corsa: Maiusc tenuto, o il tasto Corri acceso (si spegne da solo quando ci si ferma a lungo o finisce il fiato)
    const n = w.needs;
    if (n.exhausted) this.sprintOn = false;
    w.input.sprint = this.keys.has('shift') || this.sprintOn;
    this.sprintBtn.classList.toggle('on', this.sprintOn || n.sprinting);
    this.sprintBtn.classList.toggle('tired', n.exhausted);
    this.staFill.style.width = `${Math.round(n.sta)}%`;
    this.hungerFill.style.width = `${Math.round(n.hunger)}%`;
    this.thirstFill.style.width = `${Math.round(n.thirst)}%`;
    this.staRow.classList.toggle('run', n.sprinting);
    this.staRow.classList.toggle('tired', n.exhausted);
    this.needsRow.classList.toggle('hungry', n.hunger < 25);
    this.needsRow.classList.toggle('thirsty', n.thirst < 25);

    const mk = info.mount ? `${info.mount.on}${info.mount.name}` : '';
    if (mk !== this.mountKey) {
      this.mountKey = mk;
      this.mountBtn.hidden = !info.mount;
      this.el.classList.toggle('in-sella', !!info.mount?.on);
      if (info.mount) {
        this.mountBtn.classList.toggle('on', info.mount.on);
        this.mountLabel.textContent = info.mount.label;
        this.mountBtn.style.setProperty('--mc', info.mount.color);
        this.mountBtn.setAttribute('aria-label', `${info.mount.label}: ${info.mount.name} (G)`);
      }
    }
    if (this.bannerT > 0) {
      this.bannerT -= dt;
      this.bannerShown += dt;
      // c'è un altro avviso in fila: quello a schermo cede dopo 1,8 s invece di aspettare tutto
      if (this.bannerQueue.length && this.bannerShown > (this.bannerBig ? 5 : 1.8)) this.bannerT = 0;
      if (this.bannerT <= 0) this.nextBanner();
    }

    const se = info.season;
    const sk = se ? `${se.id}|${se.note}|${se.festa}` : '';
    if (sk !== this.seasonKey) {
      this.seasonKey = sk;
      this.seasonEl.hidden = !se;
      if (se) {
        this.seasonIcon.style.backgroundImage = `url("${pxIconUrl(se.festa ? 'festa' : se.id)}")`;
        this.seasonName.textContent = se.name;
        this.seasonNote.textContent = se.note;
        this.seasonEl.style.setProperty('--sc', se.color);
        this.seasonEl.classList.toggle('festa', se.festa);
      }
    }
    const slot = w.team[w.active];
    const key = `${info.region}|${info.tier}|${info.sky ?? ''}|${info.coins + w.coins}|${w.active}|${slot.skill.id}|${slot.skill2?.id}|${info.fame}|${info.points}`;
    if (key !== this.last) {
      this.last = key;
      this.floorEl.textContent = '';
      this.floorEl.append(h('b', null, info.region), h('span', null, info.tier > 0 ? `Mostri di livello ${info.tier}` : 'Zona sicura', info.sky ? h('i', { class: 'hud-sky' }, ` · ${info.sky}`) : ''));
      this.floorEl.setAttribute('aria-label', `${info.region}, ${info.tier > 0 ? `mostri di livello ${info.tier}` : 'zona sicura'}`);
      const nc = info.coins + w.coins;
      const prev = this.coinsShown;
      this.coinsShown = nc;
      if (prev < 0 || prev === nc) this.coinsEl.textContent = fmt(nc);
      else {
        // il contatore rotola; una spesa (o un bel guadagno) si vede col suo "-N"/"+N"
        rollCounter(this.coinsEl, prev, nc, nc < prev ? 650 : 400);
        const open = !!document.querySelector('.modal-back');
        if (!open && (nc < prev || nc - prev >= 10)) deltaPop(this.coinsBox, nc - prev);
      }
      this.fameEl.textContent = `Fama ${info.fame}`;
      this.journalBtn.classList.toggle('alert', info.points > 0);
      this.skillName.textContent = slot.skill.name;
      this.skill2Btn.hidden = !slot.skill2;
      this.skill2Name.textContent = slot.skill2?.name ?? '';
      this.ultName.textContent = slot.def.ultimate.name;
      this.ultBtn.style.setProperty('--rc', RARITY_COLOR[slot.def.rarity]);
    }

    const pk = `${slot.def.id}:${slot.skin}`;
    if (pk !== this.plateKey) {
      this.plateKey = pk;
      this.plateImg.src = portrait(slot.def.id, slot.skin);
      this.plateName.textContent = slot.def.name;
      const cat = CATEGORY_BY_ID[categoryOf(slot.def)];
      this.plateTitle.textContent = `${cat.icon} ${cat.name}`;
      this.plateTitle.style.color = cat.color;
      this.plate.style.setProperty('--rc', RARITY_COLOR[slot.def.rarity]);
      this.hpPct = w.hero.hp / w.hero.maxHp;
      this.hpTrail.style.transition = 'none';
    }
    const hpk = Math.max(0, Math.min(1, w.hero.hp / w.hero.maxHp));
    this.hpFill.style.width = `${hpk * 100}%`;
    // la scia chiara resta indietro un attimo e mostra quanto hai appena perso
    if (hpk < this.hpPct - 0.001) this.hpTrail.style.transition = 'width 0.5s ease-in 0.35s';
    else if (hpk > this.hpPct + 0.001) this.hpTrail.style.transition = 'none';
    this.hpTrail.style.width = `${hpk * 100}%`;
    this.hpPct = hpk;
    this.hpText.textContent = `${Math.ceil(Math.max(0, w.hero.hp))} / ${Math.round(w.hero.maxHp)}`;
    this.el.classList.toggle('low', hpk < 0.3 && w.hero.hp > 0);
    this.soulFill.style.width = `${Math.min(1, slot.ult / ULT_MAX) * 100}%`;
    this.plate.classList.toggle('soul-full', slot.ult >= ULT_MAX);

    const cdTotal = w.skillCooldown(0);
    const cdk = slot.skillCd > 0 ? slot.skillCd / cdTotal : 0;
    this.skillCd.style.setProperty('--k', String(cdk));
    this.skillBtn.classList.toggle('ready', slot.skillCd <= 0);
    this.skillCd.textContent = slot.skillCd > 0 ? Math.ceil(slot.skillCd).toString() : '';
    if (slot.skill2) {
      const total2 = w.skillCooldown(1);
      const k2 = slot.skillCd2 > 0 && total2 > 0 ? slot.skillCd2 / total2 : 0;
      this.skill2Cd.style.setProperty('--k', String(k2));
      this.skill2Btn.classList.toggle('ready', slot.skillCd2 <= 0);
      this.skill2Cd.textContent = slot.skillCd2 > 0 ? Math.ceil(slot.skillCd2).toString() : '';
    }
    this.xpFill.style.width = `${info.xpNext > 0 ? Math.min(1, info.xp / info.xpNext) * 100 : 100}%`;
    // missione seguita, con la freccia verso l'obiettivo
    const q = info.quest;
    this.questEl.hidden = !q;
    if (q) {
      const qk = `${q.title}|${q.label}|${q.ready}`;
      if (qk !== this.questKey) {
        this.questKey = qk;
        this.questTitle.textContent = q.title;
        this.questLabel.textContent = q.label;
        this.questEl.classList.toggle('ready', q.ready);
      }
      this.questArrow.hidden = q.angle === null || q.dist < 2.5;
      if (q.angle !== null) this.questArrow.style.transform = `rotate(${(q.angle + occhi.yaw - Math.PI - Math.PI / 2).toFixed(3)}rad)`;
    }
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
      p.hp.classList.toggle('low', hp < 0.3);
      p.btn.classList.toggle('active', i === w.active);
      p.btn.classList.toggle('down', !s.alive);
      p.btn.classList.toggle('ultready', s.ult >= ULT_MAX && i !== w.active);
    });
    for (let i = w.team.length; i < 3; i++) this.portraits[i].btn.hidden = true;
    for (let i = 0; i < w.team.length; i++) this.portraits[i].btn.hidden = false;

    // pozioni
    this.potionCount.textContent = `${w.run.potions}/${MAX_POTIONS}`;
    this.potionBtn.classList.toggle('empty', w.run.potions === 0);
    this.potionBtn.classList.toggle('ready', w.canUsePotion());
    // oggetto vicino: pulsante "usa"
    const near = info.forza ? null : w.nearProp();
    if (info.npc) {
      this.useBtn.hidden = false;
      const label = info.useLabel ?? info.npcVerb ?? 'Parla';
      if (this.useText.textContent !== label || this.useName.textContent !== info.npc) {
        this.useText.textContent = label;
        this.useName.textContent = info.npc;
        this.useBtn.dataset.kind = info.useLabel ? 'storia' : 'npc';
      }
      this.useBtn.classList.remove('off');
    } else if (near) {
      this.useBtn.hidden = false;
      const name = near.kind === 'altare' && near.variant ? near.variant : near.kind;
      const label = w.propLabel(near);
      const shown = near.kind === 'altare' ? 'Altare' : (near.kind === 'sedia' || near.kind === 'letto' || near.kind === 'targa' || near.kind === 'bacheca' || near.kind === 'discesa') && near.name ? near.name : PROP_INFO[near.kind].name;
      if (this.useText.textContent !== label || this.useName.textContent !== shown) {
        this.useText.textContent = label;
        this.useName.textContent = shown;
        this.useBtn.dataset.kind = name;
      }
      this.useBtn.classList.toggle('off', near.kind === 'terme' && w.run.springUsed);
    } else if (info.act) {
      this.useBtn.hidden = false;
      if (this.useText.textContent !== info.act.label || this.useName.textContent !== info.act.name) {
        this.useText.textContent = info.act.label;
        this.useName.textContent = info.act.name;
        this.useBtn.dataset.kind = info.act.kind;
      }
      this.useBtn.classList.remove('off');
    } else if (info.pet) {
      this.useBtn.hidden = false;
      if (this.useText.textContent !== 'Accarezza' || this.useName.textContent !== info.pet) {
        this.useText.textContent = 'Accarezza';
        this.useName.textContent = info.pet;
        this.useBtn.dataset.kind = 'compagno';
      }
      this.useBtn.classList.remove('off');
    } else if (info.fish) {
      this.useBtn.hidden = false;
      if (this.useText.textContent !== 'Pesca') {
        this.useText.textContent = 'Pesca';
        this.useName.textContent = 'Acqua';
        this.useBtn.dataset.kind = 'pesca';
      }
      this.useBtn.classList.remove('off');
    } else this.useBtn.hidden = true;
    // benedizioni della discesa
    // e i potenziamenti di cibi, bevande e pozioni, con i secondi che restano
    const boosts = w.needs.boosts;
    if (this.tipT > 0) {
      this.tipT -= dt;
      if (this.tipT <= 0) this.tip = '';
    }
    const bk = w.run.blessings.join('|') + '#' + boosts.map((b) => `${b.id}${Math.ceil(b.t)}`).join('|') + '#' + this.tip;
    if (bk !== this.blessKey) {
      this.blessKey = bk;
      this.blessEl.textContent = '';
      const counts = new Map<string, number>();
      for (const b of w.run.blessings) counts.set(b, (counts.get(b) ?? 0) + 1);
      // piastrine in fila sotto la missione: icona e secondi, al massimo
      // quattro (le altre in "+N"), così non arrivano mai a coprire la visuale
      const chips: HTMLElement[] = [];
      for (const [b, n] of counts) chips.push(h('span', { class: 'bless', title: b, 'data-tip': b }, h('span', { class: 'bless-n' }, b), n > 1 ? h('b', {}, `×${n}`) : ''));
      for (const b of [...boosts].sort((a, c) => a.t - c.t))
        chips.push(h('span', { class: `bless boost${b.t < 6 ? ' ending' : ''}`, style: `--c:${b.color}`, title: b.name, 'data-tip': b.id }, h('img', { src: iconaBoost(b.id), alt: b.name }), h('b', {}, `${Math.ceil(b.t)}s`)));
      const MAX = 4;
      if (chips.length > MAX) {
        const more = chips.length - (MAX - 1);
        chips.length = MAX - 1;
        chips.push(h('span', { class: 'bless more' }, `+${more}`));
      }
      this.blessEl.append(...chips);
      // toccato: il nome intero e cosa fa, sotto le piastrine, per qualche secondo
      if (this.tip) {
        const b = boosts.find((k) => k.id === this.tip);
        const txt = b ? `${b.name} · ${Math.ceil(b.t)}s` : this.tip;
        const fx = b ? boostText(b) : '';
        if (b || counts.has(this.tip)) this.blessEl.append(h('span', { class: 'bless-tip', style: b ? `--c:${b.color}` : '' }, h('b', {}, txt), fx ? h('small', {}, fx) : ''));
        else this.tip = '';
      }
    }

    // il boss ha la precedenza; senza boss, il campione più vicino (nome proprio e tratto, nessuna scritta sul mondo)
    const boss = w.boss() ?? w.eliteNear();
    if (boss && boss.awake) {
      this.bossWrap.hidden = false;
      const elite = !boss.boss && boss.trait ? TRAITS[boss.trait] : null;
      const key = `${boss.id}:${boss.rank ?? 0}`;
      if (key !== this.bossKey) {
        this.bossKey = key;
        this.bossWrap.classList.toggle('elite', !!elite);
        this.bossWrap.classList.toggle('ranked', !!boss.rank);
        this.bossWrap.style.setProperty('--ec', elite ? elite.color : boss.rank ? ENEMY_BY_ID[boss.defId].accent : '');
        this.bossRank.hidden = !elite && !boss.rank;
        this.bossRank.textContent = elite ? elite.name : boss.rank ? rankRoman(boss.rank) : '';
        this.bossRank.title = elite ? elite.desc : boss.rank ? rankLabel(boss.rank) : '';
      }
      const nm = elite ? boss.ename ?? ENEMY_BY_ID[boss.defId].name : ENEMY_BY_ID[boss.defId].name;
      // da infuriato i nomi lunghi con titolo ("Barrù, il Gigante delle Nebbie") tengono solo il nome, così la scritta non si taglia
      const mad = boss.boss && boss.hp < boss.maxHp * 0.5;
      this.bossName.textContent = mad ? `${nm.length > 20 && nm.includes(',') ? nm.slice(0, nm.indexOf(',')) : nm} — infuriato!` : nm;
      const bk = Math.max(0, boss.hp / boss.maxHp);
      this.bossFill.style.width = `${bk * 100}%`;
      if (bk < this.bossPct - 0.0005) this.bossTrail.style.transition = 'width 0.6s ease-in 0.4s';
      else if (bk > this.bossPct + 0.0005) this.bossTrail.style.transition = 'none';
      this.bossTrail.style.width = `${bk * 100}%`;
      this.bossPct = bk;
      this.bossWrap.classList.toggle('enraged', boss.boss && boss.hp < boss.maxHp * 0.5);
    } else {
      this.bossWrap.hidden = true;
      this.bossKey = '';
    }
    this.declutter(dt);
  }

  private fixedT = 1;
  private turno = 0;
  /** dove sta adesso il segno della missione */
  private pinQui: DOMRect | null = null;
  private fixed: DOMRect[] = [];

  /**
   * Nessuna scritta dell'HUD ne copre un'altra. I pannelli fissi (targa, missione, mappa,
   * boss, squadra, abilità, pulsante "usa") hanno la precedenza; le scritte di passaggio
   * (suggerimento, nome del luogo, avvisi) salgono finché trovano posto; i nomi sopra
   * NPC e botteghe si nascondono se finirebbero sotto un pannello o sopra un altro nome.
   */
  private declutter(dt: number) {
    if (this.el.hidden) return;
    // offsetParent è null anche per gli elementi in position: fixed (il nome della regione): si guardano i rettangoli
    const vis = (e: Element | null): e is HTMLElement => !!e && !(e as HTMLElement).hidden && e.getClientRects().length > 0;
    this.fixedT += dt;
    if (this.fixedT > 0.25) {
      this.fixedT = 0;
      // la missione sta subito sotto la targa (che cresce con le barre), mai sopra la riga della fama
      const plateBottom = Math.round(this.plate.getBoundingClientRect().bottom + 4);
      if (this.questEl.style.top !== `${plateBottom}px`) this.questEl.style.top = `${plateBottom}px`;
      // i potenziamenti stanno subito sotto la missione (o sotto la targa), mai sopra
      const above = vis(this.questEl) ? this.questEl : this.plate;
      const top = Math.round(above.getBoundingClientRect().bottom + 4);
      if (this.blessEl.style.top !== `${top}px`) this.blessEl.style.top = `${top}px`;
      // tasto Corri: se sugli schermi bassi tocca la minimappa scende accanto a Para
      const right = this.el.querySelector('.hud-right');
      if (right && vis(this.sprintBtn)) {
        this.sprintBtn.classList.remove('low');
        const a = this.sprintBtn.getBoundingClientRect();
        const b = right.getBoundingClientRect();
        if (a.left < b.right && a.right > b.left && a.top < b.bottom + 4 && a.bottom > b.top) this.sprintBtn.classList.add('low');
      }
      const els = [document.querySelector<HTMLElement>('.bx-missione'), this.plate, this.questEl, this.blessEl, this.bossWrap, this.useBtn, ...Array.from(this.el.querySelectorAll<HTMLElement>('.hud-right > *')), this.seasonEl, this.el.querySelector('.hud-team'), ...Array.from(this.el.querySelectorAll<HTMLElement>('.hud-abilities > *'))];
      this.fixed = els.filter(vis).map((e) => e.getBoundingClientRect()).filter((r) => r.width > 0);
      // in due: gli avvisi grandi girano al largo dei nomi sopra i due eroi
      const placed = [...this.fixed, ...Array.from(document.querySelectorAll<HTMLElement>('.coop-tag')).filter(vis).map((e) => e.getBoundingClientRect())];
      const W = window.innerWidth;
      const free = (r: DOMRect, dy: number) => r.top + dy > 2 && !placed.some((o) => r.left < o.right + 4 && r.right > o.left - 4 && r.top + dy < o.bottom + 4 && r.bottom + dy > o.top - 4);
      // le scritte di passaggio, dalla più importante: si spostano in su (o in giù) finché non c'è posto
      const movable = [document.querySelector<HTMLElement>('.banter'), document.querySelector<HTMLElement>('.floor-intro'), this.banner, this.hint, document.querySelector<HTMLElement>('.toasts')].filter(vis);
      for (const m of movable) {
        m.style.translate = '';
        const r = m.getBoundingClientRect();
        if (r.width === 0 || r.height === 0 || r.left > W) continue;
        // chi è già in vista resta dov'è finché può: niente salti mentre si legge
        const prima = Number(m.dataset.dy ?? 0);
        let dy = prima && r.bottom + prima < window.innerHeight - 2 && free(r, prima) ? prima : 0;
        if (!dy && !free(r, 0)) {
          dy = NaN;
          for (let s = 8; s < 260; s += 8) {
            if (free(r, -s)) {
              dy = -s;
              break;
            }
            if (r.bottom + s < window.innerHeight - 2 && free(r, s)) {
              dy = s;
              break;
            }
          }
        }
        if (Number.isNaN(dy)) {
          m.style.visibility = 'hidden';
          continue;
        }
        m.style.visibility = '';
        m.dataset.dy = String(dy);
        if (dy) m.style.translate = `0 ${dy}px`;
        placed.push(new DOMRect(r.left, r.top + dy, r.width, r.height));
      }
      this.fixed = placed;
    }
    // i nomi si guardano a ogni fotogramma (sono conti e basta); segno della missione e numeri uno
    // su tre: quelli vanno misurati, e misurare costa
    this.turno = (this.turno + 1) % 3;
    // nomi sopra NPC e botteghe: i più vicini al centro dello schermo vincono
    const labels = Array.from(document.querySelectorAll<HTMLElement>('.npc-label, .shop-label')).filter((e) => !e.hidden);
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const rects = labels.map((e) => {
      const r = rettangolo(e);
      return { e, r, d: Math.hypot((r.left + r.right) / 2 - cx, (r.top + r.bottom) / 2 - cy) };
    });
    rects.sort((a, b) => a.d - b.d);
    const taken: DOMRect[] = [...this.fixed];
    // il segno della missione ha la precedenza su nomi e numeri
    // il segno della missione ha la precedenza su nomi e numeri, ma non copre i pannelli
    // né i nomi dei luoghi: scivola in giù (o in su) finché trova posto, altrimenti si nasconde
    const pin = document.querySelector<HTMLElement>('.quest-pin');
    if (pin && !pin.hidden && this.turno) {
      if (this.pinQui) taken.push(this.pinQui);
    } else if (pin && !pin.hidden) {
      this.pinQui = null;
      pin.style.translate = '';
      const r = pin.getBoundingClientRect();
      const clash = (dy: number) => this.fixed.some((o) => r.left < o.right + 4 && r.right > o.left - 4 && r.top + dy < o.bottom + 4 && r.bottom + dy > o.top - 4);
      let dy = NaN;
      const prev = Number(pin.dataset.dy ?? 0);
      if (prev && !clash(prev) && r.bottom + prev < window.innerHeight * 0.75 && r.top + prev > 4) dy = prev;
      for (let s = 0; s < 200 && Number.isNaN(dy); s += 6) {
        if (!clash(s) && r.bottom + s < window.innerHeight * 0.75) {
          dy = s;
          break;
        }
        if (s && !clash(-s) && r.top - s > 4) {
          dy = -s;
          break;
        }
      }
      pin.dataset.dy = Number.isNaN(dy) ? '0' : String(dy);
      if (Number.isNaN(dy)) pin.style.visibility = 'hidden';
      else {
        pin.style.visibility = '';
        if (dy) pin.style.translate = `0 ${dy}px`;
        taken.push((this.pinQui = new DOMRect(r.left, r.top + dy, r.width, r.height)));
      }
    }
    const hits = (r: DOMRect, dy: number, m: number) => taken.some((o) => r.left < o.right + m && r.right > o.left - m && r.top + dy < o.bottom + m && r.bottom + dy > o.top - m);
    const gal = this.el.classList.contains('in-sella') ? 36 : 0;
    for (const { e, r } of rects) {
      // isteresi: un nome cambia stato solo se lo stesso esito si ripete, così non lampeggia
      // mentre la camera si muove e i rettangoli si sfiorano
      // (si nasconde appena sta per toccare; torna solo quando c'è posto davvero, e per un po')
      const m = e.classList.contains('covered') ? 9 : 3;
      // al galoppo i nomi scorrono in fretta: spariscono prima di arrivare a toccare un pannello
      const hit = hits(r, 0, m) || (gal > 0 && this.fixed.some((o) => r.left < o.right + gal + m && r.right > o.left - gal - m && r.top < o.bottom + gal + m && r.bottom > o.top - gal - m));
      const was = e.classList.contains('covered');
      if (hit !== was) {
        const n = Number(e.dataset.flip ?? 0) + 1;
        e.dataset.flip = String(n);
        if (hit || n >= 10) {
          e.classList.toggle('covered', hit);
          e.dataset.flip = '0';
        }
      } else e.dataset.flip = '0';
      if (!e.classList.contains('covered')) taken.push(r);
    }
    if (this.turno) return;
    // numeri del danno e scritte nel mondo: i più nuovi salgono sopra gli altri, mai sotto un pannello
    const floaters = Array.from(document.querySelectorAll<HTMLElement>('.floater')).reverse();
    for (const f of floaters) {
      // le scritte degli oggetti si piazzano una volta sola: poi restano ferme e salgono piano
      if (f.dataset.off) {
        taken.push(f.getBoundingClientRect());
        continue;
      }
      f.style.translate = '';
      const r = f.getBoundingClientRect();
      if (r.width === 0) continue;
      let dy = NaN;
      let dx = 0;
      // le parole (la voce di un boss, un avviso) cercano posto anche più in basso e non escono mai dallo
      // schermo: spinte sopra il nome del boss restavano tagliate a metà
      const parole = f.classList.contains('info');
      const passi = parole ? [0, -1, -2, 1, 2, 3, 4, 5] : [0, -1, -2, -3];
      for (const i of passi) {
        const d = i * (r.height * 0.8);
        if (parole && r.top + d < 3) continue;
        if (!hits(r, d, 0)) {
          dy = d;
          break;
        }
      }
      // le scritte degli oggetti con cui interagisci non spariscono mai: cercano un posto libero
      // (su, giù, di lato) e, se non c'è, restano dove sono finché non sfumano da sole
      if (Number.isNaN(dy) && f.classList.contains('object')) {
        const W = window.innerWidth;
        const H = window.innerHeight;
        const sx = (x: number) => Math.max(4 - r.left, Math.min(W - 4 - r.right, x));
        search: for (let step = 1; step <= 10; step++) {
          for (const [ox, oy] of [[0, -step * 14], [0, step * 14], [-step * 22, 0], [step * 22, 0], [-step * 22, -step * 14], [step * 22, -step * 14]]) {
            const cx = sx(ox);
            const rr = new DOMRect(r.left + cx, r.top + oy, r.width, r.height);
            if (rr.top < 2 || rr.bottom > H - 2) continue;
            if (!hits(rr, 0, 0)) {
              dx = cx;
              dy = oy;
              break search;
            }
          }
        }
        if (Number.isNaN(dy)) dy = 0;
      }
      if (Number.isNaN(dy)) {
        f.style.visibility = 'hidden';
        continue;
      }
      f.style.visibility = '';
      if (dy || dx) f.style.translate = `${dx.toFixed(0)}px ${dy.toFixed(0)}px`;
      if (f.classList.contains('object')) f.dataset.off = `${dx},${dy}`;
      taken.push(new DOMRect(r.left + dx, r.top + dy, r.width, r.height));
    }
  }
}
