// I giochi della Locanda del Focolare: menu (gioco, avversario, posta) e i cinque minigiochi
// (freccette 301, dadi, carte da taverna, braccio di ferro, gara di bevute). Una cornice ferma
// sullo schermo: scorre solo l'elenco dei giochi. Si gioca col tocco o con la tastiera.
import './minigames.css';
import { play } from '../audio';
import { Rng, randomSeed } from '../game/rng';
import { CATEGORY_BY_ID, RARITY_COLOR } from '../game/heroes';
import {
  ARM_TIME,
  BETS,
  CAT_BEATS,
  CAT_BONUS,
  DICE_ROLLS,
  DICE_TO_WIN,
  DRINK_MAX,
  DUEL_TO_WIN,
  GAMES,
  GAME_BY_ID,
  RING,
  RIVALS,
  SECTORS,
  SIP_ZONE,
  armStep,
  armTap,
  cardPower,
  compareDice,
  dartThrow,
  dartsOutcome,
  drinkOutcome,
  drinkStep,
  drinkSway,
  duelPrize,
  duelRound,
  newArm,
  newDarts,
  newDrink,
  nextTurn,
  npcDart,
  npcHold,
  npcPickCard,
  payout,
  playerHand,
  rankDice,
  rivalHand,
  rivalMugs,
  rollDice,
  scoreAt,
  sway,
  dartPlan,
  type DuelCard,
  type GameId,
  type Outcome,
  type Rival,
} from '../game/minigames';
import { portrait } from '../render/portraits';
import { coinIcon, fmt, h } from './dom';
import { deltaPop, rollCounter } from './coinfx';

export interface InnHooks {
  coins(): number;
  /** eroi posseduti (per le carte) */
  heroes(): Record<string, { level: number; skin?: string }>;
  /** toglie la posta dalla borsa (false se non basta) */
  stake(n: number): boolean;
  /** fine partita: monete che tornano, statistiche e salvataggio; per le carte può arrivare una busta */
  settle(r: { game: GameId; rival: string; bet: number; outcome: Outcome; won: number; prize?: 'bronzo' | 'argento' | null; record?: number }): void;
  /** record attuale per un gioco (freccette: freccette per chiudere; bevute: boccali) */
  record(game: GameId): number | undefined;
  /** vittorie a un gioco */
  wins(game: GameId): number;
  onClose(): void;
}

interface Screen {
  el: HTMLElement;
  key?(e: KeyboardEvent): boolean;
  frame?(dt: number, now: number): void;
  dispose?(): void;
}

const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const easeOut = (k: number) => 1 - Math.pow(1 - k, 3);

/** Canvas nitido: lo ridimensiona al suo box (al massimo 2 pixel per punto). Restituisce lato in punti CSS. */
function fit(cv: HTMLCanvasElement): { w: number; h: number; k: number } {
  const k = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(1, cv.clientWidth);
  const hh = Math.max(1, cv.clientHeight);
  if (cv.width !== Math.round(w * k) || cv.height !== Math.round(hh * k)) {
    cv.width = Math.round(w * k);
    cv.height = Math.round(hh * k);
  }
  return { w, h: hh, k };
}

/** Scintille e particelle in DOM dentro un contenitore (poche e brevi: leggere sul telefono). */
function burst(host: HTMLElement, x: number, y: number, n: number, colors: string[], spread = 60) {
  if (reduce()) n = Math.min(n, 4);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = spread * (0.4 + Math.random() * 0.8);
    const s = h('i', { class: 'mg-spark', style: { left: `${x}px`, top: `${y}px`, background: colors[i % colors.length] } });
    host.append(s);
    s.animate(
      [
        { transform: 'translate(-50%,-50%) scale(1.3)', opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d + 18}px)) scale(0.2) rotate(${Math.random() * 360}deg)`, opacity: 0 },
      ],
      { duration: 500 + Math.random() * 400, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
    ).onfinish = () => s.remove();
  }
}

/** Scritta che salta fuori (punti, "SBALLATO!", "COLPO DI RENI!"). */
function popText(host: HTMLElement, text: string, color: string, x = 50, y = 40, big = false) {
  const el = h('b', { class: `mg-pop${big ? ' big' : ''}`, style: { left: `${x}%`, top: `${y}%`, color } }, text);
  host.append(el);
  el.animate(
    [
      { transform: 'translate(-50%,-50%) scale(0.3)', opacity: 0 },
      { transform: 'translate(-50%,-50%) scale(1.25)', opacity: 1, offset: 0.2 },
      { transform: 'translate(-50%,-60%) scale(1)', opacity: 1, offset: 0.65 },
      { transform: 'translate(-50%,-90%) scale(0.95)', opacity: 0 },
    ],
    { duration: big ? 1500 : 1100, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
  ).onfinish = () => el.remove();
}

function shake(el: HTMLElement, power = 1) {
  if (reduce()) return;
  const a = 6 * power;
  el.animate(
    [
      { transform: 'translate(0,0)' },
      { transform: `translate(${-a}px,${a * 0.5}px) rotate(-0.4deg)` },
      { transform: `translate(${a * 0.8}px,${-a * 0.4}px) rotate(0.3deg)` },
      { transform: `translate(${-a * 0.5}px,${a * 0.3}px)` },
      { transform: `translate(${a * 0.25}px,0)` },
      { transform: 'translate(0,0)' },
    ],
    { duration: 320, easing: 'ease-out' },
  );
}

// ───────────────────────── la cornice ─────────────────────────

export function innGames(parent: HTMLElement, hooks: InnHooks, start?: GameId) {
  let closed = false;
  let cur: Screen | null = null;
  let raf = 0;
  let last = performance.now();
  let sel: GameId = start ?? 'freccette';
  let rival: Rival = RIVALS[0];
  let bet: number = BETS[0];

  const title = h('h2', null, 'Giochi della locanda');
  const sub = h('span', { class: 'mg-sub' });
  const purse = h('span', { class: 'mg-purse' }, coinIcon(), ` ${fmt(hooks.coins())}`);
  const body = h('div', { class: 'mg-body' });
  const closeBtn = h('button', { class: 'btn tiny ghost mg-x', type: 'button', 'aria-label': 'Chiudi' }, '✕');
  const frame = h('div', { class: 'mg-frame', role: 'dialog', 'aria-label': 'Giochi della locanda' }, h('div', { class: 'mg-head' }, title, sub, purse, closeBtn), body);
  const back = h('div', { class: 'mg-back' }, frame);
  parent.append(back);

  let shown = hooks.coins();
  const refreshPurse = () => {
    const now = hooks.coins();
    if (now !== shown) {
      deltaPop(purse, now - shown);
      rollCounter(purse, shown, now, 650, coinIcon);
      shown = now;
    }
  };

  const setScreen = (s: Screen) => {
    cur?.dispose?.();
    body.textContent = '';
    cur = s;
    body.append(s.el);
  };

  const close = () => {
    if (closed) return;
    closed = true;
    cur?.dispose?.();
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKey, true);
    back.remove();
    hooks.onClose();
  };

  /** In partita la ✕ (o Esc) abbandona: la posta resta sul tavolo. */
  let inGame = false;
  const abandon = () => {
    if (!inGame) return close();
    inGame = false;
    play('sconfitta');
    menu('Hai lasciato il tavolo: la posta resta all’avversario.');
  };
  closeBtn.addEventListener('click', () => abandon());

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      abandon();
      return;
    }
    if (cur?.key?.(e)) {
      e.preventDefault();
      e.stopPropagation();
    }
  };
  window.addEventListener('keydown', onKey, true);

  const loop = (now: number) => {
    if (closed) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    cur?.frame?.(dt, now);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);

  // ── fine partita: risultato, monete, rivincita ──
  const finish = (game: GameId, outcome: Outcome, opts: { record?: number; detail?: string } = {}) => {
    if (!inGame) return;
    inGame = false;
    const won = payout(bet, outcome, rival);
    const prize = game === 'carte' && outcome === 'vinto' && bet > 0 ? duelPrize(bet, new Rng(randomSeed())) : null;
    hooks.settle({ game, rival: rival.id, bet, outcome, won, prize, record: opts.record });
    refreshPurse();
    play(outcome === 'vinto' ? 'vittoria' : outcome === 'pari' ? 'carta' : 'sconfitta');
    if (outcome === 'vinto' && won > 0) setTimeout(() => play('affare'), 350);
    const head = outcome === 'vinto' ? 'Vittoria!' : outcome === 'pari' ? 'Pareggio' : 'Sconfitta';
    const line = outcome === 'vinto' ? rival.lose : outcome === 'pari' ? 'Nessuno la spunta: ognuno si riprende la sua posta.' : rival.win;
    const again = h('button', { class: 'btn primary', type: 'button', onclick: () => startGame() }, 'Rivincita');
    if (hooks.coins() < bet) (again as HTMLButtonElement).disabled = true;
    const card = h(
      'div',
      { class: `mg-result ${outcome}` },
      h('b', { class: 'mg-result-title' }, head),
      h('p', null, `${rival.name}: “${line}”`),
      opts.detail ? h('small', null, opts.detail) : null,
      bet > 0 ? h('div', { class: 'mg-result-coins' }, coinIcon(), outcome === 'vinto' ? ` +${fmt(won - bet)}` : outcome === 'pari' ? ' posta restituita' : ` −${fmt(bet)}`) : h('small', null, 'Partita per l’onore: nessuna posta.'),
      prize ? h('div', { class: 'mg-prize' }, `Premio raro! ${rival.name} ti regala una busta ${prize === 'argento' ? 'd’argento' : 'di bronzo'}`) : null,
      h('div', { class: 'mg-result-btns' }, again, h('button', { class: 'btn', type: 'button', onclick: () => menu() }, 'Altri giochi')),
    );
    const veil = h('div', { class: 'mg-veil' }, card);
    body.append(veil);
    if (outcome === 'vinto') {
      const r = body.getBoundingClientRect();
      burst(body, r.width / 2, r.height / 2, 26, ['#ffd166', '#fff2b0', '#ff9a3c'], 120);
      shake(frame, 0.6);
    }
    if (cur) {
      // a partita finita: invio rigioca (non lo spazio, che si stava premendo a raffica), M torna ai giochi
      const t0 = performance.now();
      cur.key = (e) => {
        const k = e.key.toLowerCase();
        if (performance.now() - t0 < 900) return true;
        if (k === 'enter') {
          if (!(again as HTMLButtonElement).disabled) startGame();
          return true;
        }
        if (k === 'backspace' || k === 'm') return menu(), true;
        return false;
      };
    }
  };

  const startGame = () => {
    const g = sel;
    if (g === 'carte' && Object.keys(hooks.heroes()).length < 3) return menu('Per le carte servono almeno 3 eroi.');
    if (bet > 0 && !hooks.stake(bet)) return menu('Non hai abbastanza monete per questa posta.');
    refreshPurse();
    inGame = true;
    play('tap');
    title.textContent = GAME_BY_ID[g].name;
    sub.textContent = `contro ${rival.name} ${rival.title}${bet ? ` · posta ${bet}` : ''}`;
    const ctx: GameCtx = { rival, bet, body, frame, finish: (o, opts) => finish(g, o, opts), record: hooks.record(g) };
    if (g === 'freccette') setScreen(dartsScreen(ctx));
    else if (g === 'dadi') setScreen(diceScreen(ctx));
    else if (g === 'carte') setScreen(cardsScreen(ctx, hooks.heroes()));
    else if (g === 'braccio') setScreen(armScreen(ctx));
    else setScreen(drinkScreen(ctx));
  };

  // ── il menu: elenco dei giochi (scorre), avversario e posta ──
  const menu = (note?: string) => {
    inGame = false;
    title.textContent = 'Giochi della locanda';
    sub.textContent = 'Scegli il gioco, lo sfidante e la posta';
    refreshPurse();
    const list = h('div', { class: 'mg-list' });
    const detail = h('div', { class: 'mg-detail' });
    const render = () => {
      list.textContent = '';
      GAMES.forEach((g, i) => {
        const w = hooks.wins(g.id);
        list.append(
          h(
            'button',
            { class: `mg-row${g.id === sel ? ' on' : ''}`, type: 'button', style: { animationDelay: `${i * 30}ms` }, onclick: () => (play('tap'), (sel = g.id), render()) },
            h('span', { class: 'mg-ic' }, g.icon),
            h('span', { class: 'mg-row-txt' }, h('b', null, g.name), h('small', null, w ? `${w} vittori${w === 1 ? 'a' : 'e'}` : 'Mai vinto')),
          ),
        );
      });
      const g = GAME_BY_ID[sel];
      const affordable = BETS.filter((b) => b <= hooks.coins());
      if (bet > 0 && !affordable.includes(bet as (typeof BETS)[number])) bet = affordable.length ? affordable[affordable.length - 1] : 0;
      if (!affordable.length) bet = 0;
      const rec = hooks.record(sel);
      const needHeroes = sel === 'carte' && Object.keys(hooks.heroes()).length < 3;
      detail.textContent = '';
      detail.append(
        h('div', { class: 'mg-d-head' }, h('span', { class: 'mg-ic big' }, g.icon), h('div', null, h('b', null, g.name), h('small', null, rec !== undefined ? (sel === 'freccette' ? `Record: chiusa in ${rec} freccette` : sel === 'bevute' ? `Record: ${rec} boccali` : '') : ''))),
        h('p', { class: 'mg-d-desc' }, g.desc),
        h('div', { class: 'mg-label' }, 'Sfidante'),
        h(
          'div',
          { class: 'mg-chips' },
          RIVALS.map((r) =>
            h(
              'button',
              { class: `mg-chip${r === rival ? ' on' : ''}`, type: 'button', style: { '--rc': r.color }, onclick: () => (play('tap'), (rival = r), render()), title: r.hello },
              h('b', null, r.name),
              h('small', null, '★'.repeat(1 + Math.round(r.skill * 3))),
            ),
          ),
        ),
        h('div', { class: 'mg-label' }, 'Posta'),
        h(
          'div',
          { class: 'mg-chips' },
          affordable.length
            ? affordable.map((b) => h('button', { class: `mg-chip coin${b === bet ? ' on' : ''}`, type: 'button', onclick: () => (play('moneta'), (bet = b), render()) }, coinIcon(), ` ${b}`))
            : h('small', { class: 'mg-d-desc' }, 'Niente monete: si gioca per l’onore.'),
        ),
        h('div', { class: 'mg-go' }, h('small', { class: 'mg-quote' }, `“${rival.hello}”`), h('button', { class: 'btn primary', type: 'button', disabled: needHeroes, onclick: () => startGame() }, needHeroes ? 'Servono 3 eroi' : 'Gioca')),
      );
    };
    render();
    const el = h('div', { class: 'mg-menu' }, list, detail);
    if (note) {
      const n = h('div', { class: 'mg-note' }, note);
      el.append(n);
      setTimeout(() => n.remove(), 2600);
    }
    setScreen({
      el,
      key: (e) => {
        const k = e.key.toLowerCase();
        const i = GAMES.findIndex((g) => g.id === sel);
        if (k === 'arrowdown' || k === 's') return (sel = GAMES[(i + 1) % GAMES.length].id), render(), true;
        if (k === 'arrowup' || k === 'w') return (sel = GAMES[(i + GAMES.length - 1) % GAMES.length].id), render(), true;
        if (k === 'arrowright' || k === 'd' || k === 'arrowleft' || k === 'a') {
          const ri = RIVALS.indexOf(rival);
          rival = RIVALS[(ri + (k === 'arrowright' || k === 'd' ? 1 : RIVALS.length - 1)) % RIVALS.length];
          render();
          return true;
        }
        if (k === 'enter' || k === ' ' || k === 'f') return startGame(), true;
        return false;
      },
    });
  };
  menu();
  return { close };
}

interface GameCtx {
  rival: Rival;
  bet: number;
  body: HTMLElement;
  frame: HTMLElement;
  finish(o: Outcome, opts?: { record?: number; detail?: string }): void;
  record?: number;
}

// ───────────────────────── freccette 301 ─────────────────────────

/** Il bersaglio disegnato una volta su un canvas a parte (raggio r in pixel). */
function drawBoard(r: number): HTMLCanvasElement {
  const size = Math.ceil(r * 2.5);
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const g = cv.getContext('2d')!;
  const c = size / 2;
  // tavola di legno e cornice nera coi numeri
  g.fillStyle = '#140d08';
  g.beginPath();
  g.arc(c, c, r * 1.22, 0, Math.PI * 2);
  g.fill();
  const step = Math.PI / 10;
  for (let i = 0; i < 20; i++) {
    const a0 = -Math.PI / 2 + i * step - step / 2;
    const a1 = a0 + step;
    const dark = i % 2 === 0;
    const ring = (r0: number, r1: number, col: string) => {
      g.fillStyle = col;
      g.beginPath();
      g.arc(c, c, r1 * r, a0, a1);
      g.arc(c, c, r0 * r, a1, a0, true);
      g.closePath();
      g.fill();
    };
    ring(RING.bullOut, RING.tripleIn, dark ? '#1b1712' : '#e9dcb8');
    ring(RING.tripleIn, RING.tripleOut, dark ? '#b8282c' : '#2a8a4a');
    ring(RING.tripleOut, RING.doubleIn, dark ? '#1b1712' : '#e9dcb8');
    ring(RING.doubleIn, RING.doubleOut, dark ? '#b8282c' : '#2a8a4a');
    // numero
    const am = -Math.PI / 2 + i * step;
    g.fillStyle = '#e8d8a8';
    g.font = `bold ${Math.round(r * 0.13)}px Pixelify Sans, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(SECTORS[i]), c + Math.cos(am) * r * 1.11, c + Math.sin(am) * r * 1.11);
  }
  // fili metallici
  g.strokeStyle = '#a8a090aa';
  g.lineWidth = Math.max(1, r * 0.008);
  for (const rr of [RING.bullOut, RING.tripleIn, RING.tripleOut, RING.doubleIn, RING.doubleOut]) {
    g.beginPath();
    g.arc(c, c, rr * r, 0, Math.PI * 2);
    g.stroke();
  }
  for (let i = 0; i < 20; i++) {
    const a = -Math.PI / 2 + i * step - step / 2;
    g.beginPath();
    g.moveTo(c + Math.cos(a) * RING.bullOut * r, c + Math.sin(a) * RING.bullOut * r);
    g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
    g.stroke();
  }
  g.fillStyle = '#2a8a4a';
  g.beginPath();
  g.arc(c, c, RING.bullOut * r, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#c8282c';
  g.beginPath();
  g.arc(c, c, RING.bullIn * r, 0, Math.PI * 2);
  g.fill();
  return cv;
}

function checkoutHint(rem: number): string {
  if (rem > 170) return 'Mira al triplo 20';
  const p = dartPlan(rem);
  const what = p.sector === 25 ? 'il centro' : p.mult === 2 ? `doppio ${p.sector}` : p.mult === 3 ? `triplo ${p.sector}` : `${p.sector}`;
  return rem <= 40 || rem === 50 ? `Chiudi con ${what}!` : `Consiglio: ${what}`;
}

function dartsScreen(ctx: GameCtx): Screen {
  const rng = new Rng(randomSeed());
  const s = newDarts();
  const cv = h('canvas', { class: 'mg-cv darts' });
  const scoreMe = h('b', { class: 'mg-score' }, '301');
  const scoreRv = h('b', { class: 'mg-score' }, '301');
  const slots = [0, 1, 2].map(() => h('span', { class: 'mg-dart' }, '·'));
  const hint = h('p', { class: 'mg-hint' });
  const roundEl = h('small', { class: 'mg-round' });
  const throwBtn = h('button', { class: 'btn primary mg-big-btn', type: 'button' }, 'TIRA');
  const side = h(
    'div',
    { class: 'mg-side' },
    h('div', { class: 'mg-scores' }, h('div', { class: 'mg-pl me' }, h('small', null, 'Tu'), scoreMe), h('div', { class: 'mg-pl rv', style: { '--rc': ctx.rival.color } }, h('small', null, ctx.rival.name), scoreRv)),
    roundEl,
    h('div', { class: 'mg-darts' }, slots),
    hint,
    throwBtn,
    h('small', { class: 'mg-help' }, 'Trascina sul bersaglio (o frecce) per mirare · tocca TIRA (spazio)'),
  );
  const stage = h('div', { class: 'mg-stage' }, cv);
  const el = h('div', { class: 'mg-game darts' }, stage, side);

  let board: HTMLCanvasElement | null = null;
  let boardR = 0;
  let t = 0;
  // mira del giocatore (centro dell'oscillazione) e del rivale
  const aim = { x: 0, y: -0.58 };
  const keys = new Set<string>();
  let flying: { from: { x: number; y: number }; to: { x: number; y: number }; t: number; hit: ReturnType<typeof scoreAt>; who: 0 | 1 } | null = null;
  const stuck: { x: number; y: number; who: 0 | 1; a: number }[] = [];
  let busy = false;
  let npcT = 0;
  let npcAim = { x: 0, y: 0 };
  let npcCross = { x: 0.6, y: 0.9 };
  let npcPlan: ReturnType<typeof npcDart> | null = null;
  let dartsThrown = 0;
  let geom = { cx: 0, cy: 0, r: 1 };

  const refresh = () => {
    scoreMe.textContent = String(s.rem[0]);
    scoreRv.textContent = String(s.rem[1]);
    (scoreMe.parentElement as HTMLElement).classList.toggle('turn', s.turn === 0);
    (scoreRv.parentElement as HTMLElement).classList.toggle('turn', s.turn === 1);
    slots.forEach((sl, i) => {
      const d = s.darts[i];
      sl.textContent = d ? (d.pts ? `${d.label.replace('CENTRO!', 'Centro')} · ${d.pts}` : 'Fuori') : '·';
      sl.classList.toggle('hit', !!d && d.pts > 0);
    });
    roundEl.textContent = `Giro ${Math.min(s.round, 12)} di 12 · ${s.turn === 0 ? 'tocca a te' : `tira ${ctx.rival.name}`}`;
    hint.textContent = s.turn === 0 ? checkoutHint(s.rem[0]) : `${ctx.rival.name} prende la mira…`;
    (throwBtn as HTMLButtonElement).disabled = s.turn !== 0 || busy;
  };

  const toPx = (p: { x: number; y: number }) => ({ x: geom.cx + p.x * geom.r, y: geom.cy + p.y * geom.r });
  const cross = () => {
    const sw = sway(t, 0.085 + (s.darts.length * 0.01));
    return { x: aim.x + sw.x, y: aim.y + sw.y };
  };

  const landed = (hit: ReturnType<typeof scoreAt>, who: 0 | 1, at: { x: number; y: number }) => {
    play('dardo');
    stuck.push({ x: at.x, y: at.y, who, a: 1 });
    const res = dartThrow(s, hit);
    if (who === 0) dartsThrown++;
    const p = toPx(at);
    const rect = el.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const px = ((sr.left - rect.left + p.x) / rect.width) * 100;
    const py = ((sr.top - rect.top + p.y) / rect.height) * 100;
    const col = hit.mult === 3 ? '#ff6b5c' : hit.bull ? '#ffd166' : hit.mult === 2 ? '#7cffa0' : hit.pts ? '#f2e6c8' : '#9a8a7a';
    popText(el, hit.pts ? `${hit.label}${hit.mult > 1 && !hit.bull ? ` · ${hit.pts}` : ''}` : 'Fuori!', col, px, py - 6, hit.mult === 3 || !!hit.bull);
    if (hit.mult === 3 || hit.bull) {
      burst(el, (px / 100) * rect.width, (py / 100) * rect.height, 14, [col, '#fff2b0'], 50);
      shake(ctx.frame, 0.5);
    }
    refresh();
    if (res === 'chiuso') {
      busy = true;
      popText(el, who === 0 ? 'PARTITA!' : `${ctx.rival.name.toUpperCase()} CHIUDE!`, who === 0 ? '#ffd166' : '#ff8a8a', 50, 45, true);
      shake(ctx.frame, 1);
      setTimeout(() => ctx.finish(dartsOutcome(s)!, who === 0 ? { record: dartsThrown, detail: `Chiusa in ${dartsThrown} freccette${ctx.record !== undefined && dartsThrown < ctx.record ? ' · nuovo record!' : ''}` } : { detail: `Ti mancavano ${s.rem[0]} punti` }), 1100);
      return;
    }
    if (res === 'sballato' || res === 'fine-turno') {
      if (res === 'sballato') {
        popText(el, 'SBALLATO!', '#ff5d73', 50, 30, true);
        play('sconfitta');
        shake(ctx.frame, 0.8);
      }
      busy = true;
      setTimeout(() => {
        // si tolgono le freccette dal bersaglio e passa la mano
        stuck.length = 0;
        nextTurn(s);
        busy = false;
        const out = dartsOutcome(s);
        if (out) return ctx.finish(out, { detail: `Dopo 12 giri: tu ${s.rem[0]}, ${ctx.rival.name} ${s.rem[1]}` });
        if (s.turn === 1) startNpc();
        refresh();
      }, res === 'sballato' ? 1300 : 1000);
    } else if (who === 1) setTimeout(startNpc, 250);
  };

  const startNpc = () => {
    if (s.winner !== null || s.turn !== 1) return;
    npcPlan = npcDart(s.rem[1], ctx.rival.skill, rng);
    npcAim = npcPlan.aim;
    npcT = 0;
    refresh();
  };

  const doThrow = () => {
    if (s.turn !== 0 || busy || flying || s.winner !== null) return;
    const c = cross();
    // un pizzico di caso anche nella mano più ferma
    const at = { x: c.x + (rng.next() - 0.5) * 0.03, y: c.y + (rng.next() - 0.5) * 0.03 };
    flying = { from: { x: c.x * 0.3, y: 1.6 }, to: at, t: 0, hit: scoreAt(at.x, at.y), who: 0 };
    play('vento');
  };
  throwBtn.addEventListener('click', doThrow);

  // mira col dito: dove trascini va il centro del mirino
  let drag = false;
  const aimAt = (e: PointerEvent) => {
    const r = cv.getBoundingClientRect();
    aim.x = clamp((e.clientX - r.left - geom.cx) / geom.r, -1.15, 1.15);
    aim.y = clamp((e.clientY - r.top - geom.cy) / geom.r - 0.12, -1.15, 1.15);
  };
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    drag = true;
    cv.setPointerCapture(e.pointerId);
    aimAt(e);
  });
  cv.addEventListener('pointermove', (e) => drag && aimAt(e));
  cv.addEventListener('pointerup', () => (drag = false));
  cv.addEventListener('pointercancel', () => (drag = false));

  refresh();
  setTimeout(() => popText(el, 'Da 301 a zero · chiudi con un doppio', '#f2e6c8', 50, 20), 200);

  return {
    el,
    key: (e) => {
      const k = e.key.toLowerCase();
      if (k === ' ' || k === 'enter' || k === 'j' || k === 'f') return doThrow(), true;
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'w', 'a', 's', 'd'].includes(k)) {
        keys.add(k);
        const up = () => keys.delete(k);
        window.addEventListener('keyup', function f(ev) {
          if (ev.key.toLowerCase() === k) up(), window.removeEventListener('keyup', f);
        });
        return true;
      }
      return false;
    },
    frame: (dt) => {
      t += dt;
      // tastiera: il mirino si sposta
      const kx = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
      const ky = (keys.has('arrowdown') || keys.has('s') ? 1 : 0) - (keys.has('arrowup') || keys.has('w') ? 1 : 0);
      aim.x = clamp(aim.x + kx * dt * 0.9, -1.15, 1.15);
      aim.y = clamp(aim.y + ky * dt * 0.9, -1.15, 1.15);
      const { w, h: hh, k } = fit(cv);
      const r = Math.min(w, hh) / 2.5;
      geom = { cx: w / 2, cy: hh / 2, r };
      if (!board || Math.abs(boardR - r * k) > 1) {
        boardR = r * k;
        board = drawBoard(boardR);
      }
      const g = cv.getContext('2d')!;
      g.setTransform(k, 0, 0, k, 0, 0);
      g.clearRect(0, 0, w, hh);
      // muro di pietra con la luce del camino
      const lg = g.createRadialGradient(w / 2, hh / 2, r * 0.5, w / 2, hh / 2, Math.max(w, hh) * 0.7);
      lg.addColorStop(0, '#3a2a1c');
      lg.addColorStop(1, '#0c0806');
      g.fillStyle = lg;
      g.fillRect(0, 0, w, hh);
      g.drawImage(board, geom.cx - board.width / k / 2, geom.cy - board.height / k / 2, board.width / k, board.height / k);
      // freccette piantate
      for (const d of stuck) {
        const p = toPx(d);
        g.strokeStyle = '#2a2018';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(p.x, p.y);
        g.lineTo(p.x + r * 0.08, p.y + r * 0.12);
        g.stroke();
        g.fillStyle = d.who === 0 ? '#ffd166' : ctx.rival.color;
        g.beginPath();
        g.moveTo(p.x + r * 0.08, p.y + r * 0.12);
        g.lineTo(p.x + r * 0.15, p.y + r * 0.14);
        g.lineTo(p.x + r * 0.1, p.y + r * 0.19);
        g.closePath();
        g.fill();
        g.fillStyle = '#e8e8e8';
        g.fillRect(p.x - 1, p.y - 1, 2, 2);
      }
      // freccetta in volo: arco verso il bersaglio, si rimpicciolisce allontanandosi
      if (flying) {
        flying.t += dt / 0.3;
        const kk = easeOut(Math.min(1, flying.t));
        const x = flying.from.x + (flying.to.x - flying.from.x) * kk;
        const y = flying.from.y + (flying.to.y - flying.from.y) * kk - Math.sin(kk * Math.PI) * 0.25;
        const p = toPx({ x, y });
        const sc = 2.4 - 1.4 * kk;
        g.save();
        g.translate(p.x, p.y);
        g.scale(sc, sc);
        g.fillStyle = flying.who === 0 ? '#ffd166' : ctx.rival.color;
        g.fillRect(-1.5, 0, 3, r * 0.12);
        g.beginPath();
        g.moveTo(0, r * 0.1);
        g.lineTo(-r * 0.05, r * 0.17);
        g.lineTo(r * 0.05, r * 0.17);
        g.closePath();
        g.fill();
        g.restore();
        if (flying.t >= 1) {
          const f = flying;
          flying = null;
          landed(f.hit, f.who, f.to);
        }
      }
      // mirino del giocatore (che respira) o di chi tira
      if (s.winner === null && !busy) {
        if (s.turn === 0 && !flying) {
          const c = toPx(cross());
          g.strokeStyle = '#ffffffdd';
          g.lineWidth = 1.5;
          g.beginPath();
          g.arc(c.x, c.y, r * 0.07, 0, Math.PI * 2);
          g.moveTo(c.x - r * 0.13, c.y);
          g.lineTo(c.x - r * 0.03, c.y);
          g.moveTo(c.x + r * 0.03, c.y);
          g.lineTo(c.x + r * 0.13, c.y);
          g.moveTo(c.x, c.y - r * 0.13);
          g.lineTo(c.x, c.y - r * 0.03);
          g.moveTo(c.x, c.y + r * 0.03);
          g.lineTo(c.x, c.y + r * 0.13);
          g.stroke();
          g.fillStyle = '#ff5d73';
          g.fillRect(c.x - 1.5, c.y - 1.5, 3, 3);
        } else if (s.turn === 1 && npcPlan && !flying) {
          npcT += dt;
          const kk = easeOut(Math.min(1, npcT / 0.7));
          npcCross = { x: npcCross.x + (npcAim.x - npcCross.x) * kk * 0.2, y: npcCross.y + (npcAim.y - npcCross.y) * kk * 0.2 };
          const sw = sway(t * 1.2, 0.05);
          const c = toPx({ x: npcCross.x + sw.x, y: npcCross.y + sw.y });
          g.strokeStyle = ctx.rival.color;
          g.lineWidth = 1.5;
          g.beginPath();
          g.arc(c.x, c.y, r * 0.07, 0, Math.PI * 2);
          g.stroke();
          if (npcT > 0.95) {
            const plan = npcPlan;
            npcPlan = null;
            flying = { from: { x: npcCross.x * 0.3, y: 1.6 }, to: plan.at, t: 0, hit: plan.hit, who: 1 };
            play('vento');
          }
        }
      }
    },
  };
}

// ───────────────────────── dadi ─────────────────────────

const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

function dieEl(v: number): HTMLElement {
  const d = h('span', { class: 'mg-die' });
  setDie(d, v);
  return d;
}
function setDie(d: HTMLElement, v: number) {
  d.textContent = '';
  for (let i = 0; i < 9; i++) d.append(h('i', { class: PIPS[v].includes(i) ? 'pip' : '' }));
  d.dataset.v = String(v);
}

function diceScreen(ctx: GameCtx): Screen {
  const rng = new Rng(randomSeed());
  let mine = [1, 2, 3, 4, 5];
  let theirs = [1, 2, 3, 4, 5];
  let hold = [false, false, false, false, false];
  let rolls = 0;
  let phase: 'tu' | 'rivale' | 'fine' = 'tu';
  const score = [0, 0];
  let hand = 1;

  const myDice = mine.map((v) => dieEl(v));
  const rvDice = theirs.map((v) => dieEl(v));
  const myName = h('b', { class: 'mg-hand' }, '—');
  const rvName = h('b', { class: 'mg-hand' }, '—');
  const scoreEl = h('div', { class: 'mg-tally' });
  const msg = h('p', { class: 'mg-hint' });
  const rollBtn = h('button', { class: 'btn primary', type: 'button' }, 'Lancia');
  const standBtn = h('button', { class: 'btn', type: 'button' }, 'Stai');
  myDice.forEach((d, i) =>
    d.addEventListener('click', () => {
      if (phase !== 'tu' || rolls === 0 || rolls >= DICE_ROLLS) return;
      hold[i] = !hold[i];
      play('tap');
      refresh();
    }),
  );
  const el = h(
    'div',
    { class: 'mg-game dice' },
    h('div', { class: 'mg-dice-row rv', style: { '--rc': ctx.rival.color } }, h('small', { class: 'mg-who' }, ctx.rival.name), h('div', { class: 'mg-dice' }, rvDice), rvName),
    h('div', { class: 'mg-dice-mid' }, scoreEl, msg),
    h('div', { class: 'mg-dice-row me' }, h('small', { class: 'mg-who' }, 'Tu'), h('div', { class: 'mg-dice' }, myDice), myName),
    h('div', { class: 'mg-dice-btns' }, rollBtn, standBtn, h('small', { class: 'mg-help' }, 'Tocca un dado per tenerlo (tasti 1-5) · spazio lancia · invio stai')),
  );

  const refresh = () => {
    myDice.forEach((d, i) => d.classList.toggle('held', hold[i]));
    scoreEl.textContent = '';
    scoreEl.append(h('span', null, `Mano ${hand}`), h('b', null, `${score[0]} – ${score[1]}`), h('span', null, `si vince con ${DICE_TO_WIN}`));
    (rollBtn as HTMLButtonElement).disabled = phase !== 'tu' || rolls >= DICE_ROLLS;
    (standBtn as HTMLButtonElement).disabled = phase !== 'tu' || rolls === 0;
    rollBtn.textContent = rolls === 0 ? 'Lancia' : `Rilancia (${DICE_ROLLS - rolls})`;
    if (rolls > 0) myName.textContent = rankDice(mine).name;
    if (phase === 'tu') msg.textContent = rolls === 0 ? 'Agita il bicchiere e lancia!' : rolls < DICE_ROLLS ? 'Tieni i dadi buoni e rilancia gli altri, o stai.' : 'Niente più lanci.';
  };

  /** Lancio animato: i dadi che rotolano cambiano faccia e si fermano uno dopo l'altro. */
  const animate = (els: HTMLElement[], vals: number[], held: boolean[], done: () => void) => {
    play('dadi');
    const moving = els.map((_, i) => !held[i]);
    els.forEach((d, i) => {
      if (!moving[i]) return;
      d.classList.remove('roll');
      void d.offsetWidth;
      d.classList.add('roll');
      d.style.animationDelay = `${i * 40}ms`;
    });
    let n = 0;
    const iv = window.setInterval(() => {
      n++;
      els.forEach((d, i) => moving[i] && setDie(d, 1 + Math.floor(Math.random() * 6)));
      if (n >= 7) {
        clearInterval(iv);
        els.forEach((d, i) => moving[i] && setDie(d, vals[i]));
        done();
      }
    }, 70);
  };

  const roll = () => {
    if (phase !== 'tu' || rolls >= DICE_ROLLS) return;
    if (rolls === 0) hold = [false, false, false, false, false];
    mine = rollDice(mine, rolls === 0 ? [false, false, false, false, false] : hold, rng);
    rolls++;
    (rollBtn as HTMLButtonElement).disabled = true;
    animate(myDice, mine, rolls === 1 ? [false, false, false, false, false] : hold, () => {
      const hd = rankDice(mine);
      if (hd.rank >= 5) {
        popText(el, hd.name + '!', '#ffd166', 50, 70, true);
        shake(ctx.frame, 0.4);
      }
      if (rolls >= DICE_ROLLS) setTimeout(stand, 500);
      refresh();
    });
  };

  const stand = () => {
    if (phase !== 'tu' || rolls === 0) return;
    phase = 'rivale';
    hold = [false, false, false, false, false];
    refresh();
    msg.textContent = `Tocca a ${ctx.rival.name}…`;
    // il rivale: lancia, tiene, rilancia (si ferma prima se ha già battuto la tua mano)
    let r = 0;
    let rh = [false, false, false, false, false];
    const step = () => {
      theirs = rollDice(theirs, r === 0 ? [false, false, false, false, false] : rh, rng);
      animate(rvDice, theirs, r === 0 ? [false, false, false, false, false] : rh, () => {
        r++;
        rvName.textContent = rankDice(theirs).name;
        const ahead = compareDice(rankDice(theirs), rankDice(mine)) > 0;
        if (r < DICE_ROLLS && !ahead) {
          rh = npcHold(theirs, ctx.rival.skill);
          rvDice.forEach((d, i) => d.classList.toggle('held', rh[i]));
          setTimeout(step, 750);
        } else setTimeout(judge, 600);
      });
    };
    setTimeout(step, 500);
  };

  const judge = () => {
    const c = compareDice(rankDice(mine), rankDice(theirs));
    if (c > 0) score[0]++;
    else if (c < 0) score[1]++;
    popText(el, c > 0 ? 'Mano tua!' : c < 0 ? `Mano a ${ctx.rival.name}` : 'Mano pari', c > 0 ? '#7cffa0' : c < 0 ? '#ff8a8a' : '#f2e6c8', 50, 50, true);
    if (c > 0) play('moneta');
    if (score[0] >= DICE_TO_WIN || score[1] >= DICE_TO_WIN) {
      phase = 'fine';
      refresh();
      setTimeout(() => ctx.finish(score[0] > score[1] ? 'vinto' : 'perso', { detail: `Mani ${score[0]} – ${score[1]}` }), 1200);
      return;
    }
    if (c !== 0) hand++;
    setTimeout(() => {
      phase = 'tu';
      rolls = 0;
      hold = [false, false, false, false, false];
      myName.textContent = '—';
      rvName.textContent = '—';
      rvDice.forEach((d) => d.classList.remove('held'));
      refresh();
    }, 1300);
  };

  rollBtn.addEventListener('click', roll);
  standBtn.addEventListener('click', stand);
  refresh();
  return {
    el,
    key: (e) => {
      const k = e.key.toLowerCase();
      if (k === ' ' || k === 'j') return roll(), true;
      if (k === 'enter' || k === 'f') return stand(), true;
      const n = Number(k);
      if (n >= 1 && n <= 5) {
        myDice[n - 1].click();
        return true;
      }
      return false;
    },
  };
}

// ───────────────────────── carte da taverna ─────────────────────────

function duelCardEl(c: DuelCard, skin?: string, opts: { back?: boolean; small?: boolean } = {}): HTMLElement {
  const cat = CATEGORY_BY_ID[c.cat];
  return h(
    'div',
    { class: `mg-card${opts.small ? ' small' : ''}${opts.back ? ' back' : ''}`, style: { '--rc': RARITY_COLOR[c.rarity] } },
    h(
      'div',
      { class: 'mg-card-face' },
      h('img', { src: portrait(c.hero, skin ?? 'base'), alt: '', draggable: 'false' }),
      h('b', { class: 'mg-card-name' }, c.name),
      h('span', { class: 'mg-card-cat', style: { color: cat.color } }, cat.icon),
      h('span', { class: 'mg-card-stats' }, h('i', { class: 'atk' }, `⚔${c.atk}`), h('i', { class: 'def' }, `⛨${c.def}`)),
    ),
    h('div', { class: 'mg-card-back' }),
  );
}

function cardsScreen(ctx: GameCtx, heroes: Record<string, { level: number; skin?: string }>): Screen {
  const rng = new Rng(randomSeed());
  const hand = playerHand(heroes, rng);
  const levels = Object.values(heroes).map((o) => o.level);
  const avg = levels.reduce((a, b) => a + b, 0) / Math.max(1, levels.length);
  const foe = rivalHand(avg, ctx.rival.skill, rng);
  const score = [0, 0];
  let round = 1;
  let busy = false;
  let pick = 0;

  const tally = h('div', { class: 'mg-tally' });
  const rvBacks = h('div', { class: 'mg-backs' });
  const slotMe = h('div', { class: 'mg-slot' });
  const slotRv = h('div', { class: 'mg-slot' });
  const verdict = h('div', { class: 'mg-verdict' }, 'Scegli una carta');
  const handEl = h('div', { class: 'mg-hand-cards' });
  const el = h(
    'div',
    { class: 'mg-game cards' },
    h('div', { class: 'mg-cards-top', style: { '--rc': ctx.rival.color } }, h('small', { class: 'mg-who' }, ctx.rival.name), rvBacks, tally),
    h('div', { class: 'mg-arena' }, slotMe, h('div', { class: 'mg-vs' }, verdict, h('small', { class: 'mg-help' }, 'Assalto › Tiratore › Mago › Tank › Supporto › Assalto: +' + CAT_BONUS)), slotRv),
    handEl,
  );

  const render = () => {
    tally.textContent = '';
    tally.append(h('span', null, `Mano ${Math.min(round, 5)} di 5`), h('b', null, `${score[0]} – ${score[1]}`), h('span', null, `si vince con ${DUEL_TO_WIN}`));
    rvBacks.textContent = '';
    foe.forEach(() => rvBacks.append(h('i', { class: 'mg-mini-back' })));
    handEl.textContent = '';
    pick = Math.min(pick, hand.length - 1);
    hand.forEach((c, i) => {
      const ce = duelCardEl(c, heroes[c.hero]?.skin);
      ce.classList.toggle('sel', i === pick);
      ce.style.animationDelay = `${i * 50}ms`;
      ce.addEventListener('click', () => playCard(i));
      handEl.append(ce);
    });
  };

  const playCard = (i: number) => {
    if (busy || !hand[i]) return;
    busy = true;
    const mineC = hand.splice(i, 1)[0];
    const fi = npcPickCard(foe, hand.concat(mineC), ctx.rival.skill, rng);
    const theirsC = foe.splice(fi, 1)[0];
    play('carta');
    slotMe.textContent = '';
    slotRv.textContent = '';
    const me = duelCardEl(mineC, heroes[mineC.hero]?.skin);
    me.classList.add('fly-in');
    slotMe.append(me);
    const rv = duelCardEl(theirsC, 'base', { back: true });
    rv.classList.add('fly-in', 'rv');
    slotRv.append(rv);
    render();
    verdict.textContent = '…';
    setTimeout(() => {
      rv.classList.remove('back');
      rv.classList.add('flip');
      play('mazzo');
    }, 550);
    setTimeout(() => {
      const res = duelRound(mineC, theirsC);
      const pm = cardPower(mineC, theirsC);
      const pr = cardPower(theirsC, mineC);
      verdict.textContent = '';
      verdict.append(h('b', { class: res > 0 ? 'good' : res < 0 ? 'bad' : '' }, `${pm} contro ${pr}`), h('small', null, CAT_BEATS[mineC.cat] === theirsC.cat ? 'vantaggio di categoria!' : CAT_BEATS[theirsC.cat] === mineC.cat ? 'categoria sfavorevole' : ''));
      if (res > 0) {
        score[0]++;
        me.classList.add('win');
        rv.classList.add('lose');
        play('fendente');
        const r = slotRv.getBoundingClientRect();
        const b = el.getBoundingClientRect();
        burst(el, r.left - b.left + r.width / 2, r.top - b.top + r.height / 2, 12, ['#ffd166', '#ff6b5c'], 50);
      } else if (res < 0) {
        score[1]++;
        rv.classList.add('win');
        me.classList.add('lose');
        play('ferito');
        shake(ctx.frame, 0.5);
      } else play('tonfo');
      round++;
      render();
      const over = score[0] >= DUEL_TO_WIN || score[1] >= DUEL_TO_WIN || !hand.length;
      setTimeout(() => {
        busy = false;
        if (over) {
          const out: Outcome = score[0] > score[1] ? 'vinto' : score[0] < score[1] ? 'perso' : 'pari';
          ctx.finish(out, { detail: `Mani ${score[0]} – ${score[1]}` });
        } else verdict.textContent = 'Scegli la prossima carta';
      }, 1300);
    }, 1100);
  };

  render();
  play('mazzo');
  return {
    el,
    key: (e) => {
      const k = e.key.toLowerCase();
      const n = Number(k);
      if (n >= 1 && n <= hand.length) return playCard(n - 1), true;
      if (k === 'arrowleft' || k === 'a') return (pick = (pick + hand.length - 1) % Math.max(1, hand.length)), render(), true;
      if (k === 'arrowright' || k === 'd') return (pick = (pick + 1) % Math.max(1, hand.length)), render(), true;
      if (k === ' ' || k === 'enter' || k === 'f') return playCard(pick), true;
      return false;
    },
  };
}

// ───────────────────────── braccio di ferro ─────────────────────────

function armScreen(ctx: GameCtx): Screen {
  const s = newArm();
  const cv = h('canvas', { class: 'mg-cv arm' });
  const meter = h('div', { class: 'mg-tug' }, h('i', { class: 'mg-tug-mark' }));
  const mark = meter.firstChild as HTMLElement;
  const timer = h('b', { class: 'mg-timer' }, String(ARM_TIME));
  const tip = h('p', { class: 'mg-hint' }, 'Pronti…');
  const el = h(
    'div',
    { class: 'mg-game arm' },
    h('div', { class: 'mg-arm-top', style: { '--rc': ctx.rival.color } }, h('small', null, 'Tu'), meter, h('small', null, ctx.rival.name), timer),
    h('div', { class: 'mg-stage tap' }, cv),
    h('div', { class: 'mg-arm-bottom' }, tip, h('small', { class: 'mg-help' }, 'Tocca a raffica (spazio) · quando la runa si accende colpisci: colpo di reni!')),
  );
  let count = 2.4;
  let started = false;
  let ended = false;
  let t = 0;
  let wasRune = false;
  let lastSfx = 0;
  let squash = 0;
  const sweat: { x: number; y: number; vy: number; a: number }[] = [];

  const tap = () => {
    if (!started || ended) return;
    const ok = armTap(s);
    squash = 1;
    if (ok) {
      play('fendente');
      popText(el, 'COLPO DI RENI!', '#ffd166', 50, 40, true);
      shake(ctx.frame, 0.7);
      const r = cv.getBoundingClientRect();
      const b = el.getBoundingClientRect();
      burst(el, r.left - b.left + r.width / 2, r.top - b.top + r.height * 0.45, 14, ['#ffd166', '#5ef0ff'], 60);
    } else if (performance.now() - lastSfx > 140) {
      lastSfx = performance.now();
      play('sforzo');
    }
  };
  const stage = el.children[1] as HTMLElement;
  stage.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    tap();
  });

  return {
    el,
    key: (e) => {
      const k = e.key.toLowerCase();
      if (e.repeat) return true;
      if (k === ' ' || k === 'enter' || k === 'j' || k === 'f') return tap(), true;
      return false;
    },
    frame: (dt) => {
      t += dt;
      squash = Math.max(0, squash - dt * 6);
      if (!started) {
        const before = Math.ceil(count);
        count -= dt;
        const now = Math.ceil(count);
        if (now !== before && now > 0) (tip.textContent = `${now}…`), play('tap');
        if (count <= 0) {
          started = true;
          tip.textContent = 'VIA! Spingi!';
          play('campana');
          shake(ctx.frame, 0.4);
        }
      } else if (!ended) {
        armStep(s, dt, ctx.rival.skill);
        if (s.rune > 0 && !wasRune) play('runa');
        wasRune = s.rune > 0;
        timer.textContent = String(Math.max(0, Math.ceil(ARM_TIME - s.t)));
        tip.textContent = s.rune > 0 ? 'ORA! Colpisci!' : s.m > 0.5 ? 'Ci sei quasi!' : s.m < -0.5 ? 'Resisti!' : 'Spingi!';
        if (Math.random() < dt * (1 + Math.abs(s.m) * 4)) sweat.push({ x: Math.random(), y: 0.25, vy: 0, a: 1 });
        if (s.done) {
          ended = true;
          play('tonfo');
          shake(ctx.frame, 1.2);
          popText(el, s.done === 'vinto' ? 'HAI VINTO!' : s.done === 'perso' ? 'GIÙ!' : 'TEMPO!', s.done === 'vinto' ? '#ffd166' : '#ff8a8a', 50, 45, true);
          setTimeout(() => ctx.finish(s.done!), 1000);
        }
      }
      mark.style.left = `${50 - s.m * 50}%`;
      meter.classList.toggle('good', s.m > 0.3);
      meter.classList.toggle('bad', s.m < -0.3);
      // disegno: il tavolo, due avambracci che si incontrano, le mani strette e la runa
      const { w, h: hh, k } = fit(cv);
      const g = cv.getContext('2d')!;
      g.setTransform(k, 0, 0, k, 0, 0);
      const bg = g.createLinearGradient(0, 0, 0, hh);
      bg.addColorStop(0, '#1e1410');
      bg.addColorStop(1, '#0a0604');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, hh);
      g.fillStyle = '#5a3a20';
      g.fillRect(0, hh * 0.72, w, hh * 0.28);
      g.fillStyle = '#7a5030';
      g.fillRect(0, hh * 0.72, w, 4);
      const cx = w / 2;
      const cy = hh * 0.7;
      const len = Math.min(hh * 0.5, w * 0.22);
      // la mano stretta si piega verso chi perde: vinci tu (m>0) e il braccio del rivale va giù a destra
      const ang = s.m * 1.1 + Math.sin(t * 22) * 0.012 * (started && !ended ? 1 : 0);
      const hx = cx + Math.sin(ang) * len;
      const hy = cy - Math.cos(ang) * len;
      const arm = (ex: number, color: string, skin: string) => {
        g.strokeStyle = color;
        g.lineCap = 'round';
        g.lineWidth = len * 0.32 * (1 + squash * 0.06);
        g.beginPath();
        g.moveTo(ex, cy);
        g.lineTo(hx, hy);
        g.stroke();
        g.strokeStyle = skin;
        g.lineWidth = len * 0.22;
        g.beginPath();
        g.moveTo(ex + (hx - ex) * 0.45, cy + (hy - cy) * 0.45);
        g.lineTo(hx, hy);
        g.stroke();
      };
      arm(cx - len * 0.55, '#3a4a6a', '#d8a880');
      arm(cx + len * 0.55, ctx.rival.color, '#c89070');
      // gomiti
      g.fillStyle = '#2a1a10';
      g.beginPath();
      g.ellipse(cx - len * 0.55, cy + 4, len * 0.2, len * 0.08, 0, 0, Math.PI * 2);
      g.ellipse(cx + len * 0.55, cy + 4, len * 0.2, len * 0.08, 0, 0, Math.PI * 2);
      g.fill();
      // pugno
      g.fillStyle = '#e0b088';
      g.beginPath();
      g.arc(hx, hy, len * 0.19 * (1 + squash * 0.12), 0, Math.PI * 2);
      g.fill();
      // runa del colpo di reni: anello di rune che si accende intorno alle mani
      const glow = s.rune > 0 ? 1 : 0.18;
      g.save();
      g.translate(hx, hy);
      g.rotate(t * 1.5);
      g.strokeStyle = `rgba(94,240,255,${glow})`;
      g.lineWidth = s.rune > 0 ? 3 : 1.5;
      g.shadowColor = '#5ef0ff';
      g.shadowBlur = s.rune > 0 ? 18 : 0;
      const rr = len * (0.36 + (s.rune > 0 ? Math.sin(t * 20) * 0.03 : 0));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.beginPath();
        g.arc(0, 0, rr, a + 0.12, a + 0.82);
        g.stroke();
        g.fillStyle = `rgba(160,250,255,${glow})`;
        g.fillRect(Math.cos(a) * rr - 2, Math.sin(a) * rr - 2, 4, 4);
      }
      g.restore();
      // gocce di sudore
      g.fillStyle = '#9fd6ffcc';
      for (const d of sweat) {
        d.vy += dt * 1.4;
        d.y += d.vy * dt;
        d.a -= dt * 0.6;
        g.fillRect(cx + (d.x - 0.5) * len * 1.6, hh * d.y, 2, 3);
      }
      while (sweat.length && (sweat[0].a <= 0 || sweat[0].y > 0.72)) sweat.shift();
    },
  };
}

// ───────────────────────── gara di bevute ─────────────────────────

function drinkScreen(ctx: GameCtx): Screen {
  const rng = new Rng(randomSeed());
  const s = newDrink();
  const seed = rng.range(0, 10);
  const rivalCap = rivalMugs(ctx.rival.skill, rng);
  const cv = h('canvas', { class: 'mg-cv drink' });
  const bar = h('div', { class: 'mg-balance' }, h('i', { class: 'zone', style: { left: `${50 - SIP_ZONE * 50}%`, width: `${SIP_ZONE * 100}%` } }), h('i', { class: 'needle' }));
  const needle = bar.lastChild as HTMLElement;
  const mugsEl = h('div', { class: 'mg-mugs' });
  const tip = h('p', { class: 'mg-hint' }, 'Tieni il boccale dritto!');
  const stage = h('div', { class: 'mg-stage tap' }, cv);
  const el = h(
    'div',
    { class: 'mg-game drink' },
    h('div', { class: 'mg-drink-top', style: { '--rc': ctx.rival.color } }, mugsEl),
    stage,
    h('div', { class: 'mg-drink-bottom' }, bar, tip, h('small', { class: 'mg-help' }, 'Trascina (o A/D, frecce) contro l’ondeggiare · si beve solo col boccale nel verde')),
  );
  let input = 0;
  const keys = new Set<string>();
  let dragX: number | null = null;
  let ended = false;
  let t = 0;
  let rivalFell = false;
  let wob = 0;
  const bubbles: { x: number; y: number; a: number }[] = [];

  const renderMugs = () => {
    mugsEl.textContent = '';
    const row = (who: string, n: number, bad: string | null) =>
      h('div', { class: 'mg-mug-row' }, h('small', null, who), h('span', null, Array.from({ length: DRINK_MAX }, (_, i) => h('i', { class: `mg-mug${i < n ? ' full' : ''}` }))), bad ? h('b', { class: 'bad' }, bad) : null);
    // il rivale beve insieme a te: si vedono i suoi boccali finché regge
    mugsEl.append(row('Tu', s.mugs, s.spilled ? 'rovesciato!' : null), row(ctx.rival.name, Math.min(rivalCap, s.mugs), rivalFell ? 'crollato!' : null));
  };
  renderMugs();

  const end = (out: Outcome) => {
    if (ended) return;
    ended = true;
    setTimeout(() => ctx.finish(out, { record: s.mugs, detail: `Boccali: tu ${s.mugs}, ${ctx.rival.name} ${rivalCap}${ctx.record !== undefined && s.mugs > ctx.record ? ' · nuovo record!' : ''}` }), 1200);
  };

  stage.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    dragX = e.clientX;
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    if (dragX === null) return;
    const w = stage.clientWidth || 300;
    input = clamp((e.clientX - dragX) / (w * 0.18), -1, 1);
  });
  const up = () => {
    dragX = null;
    input = 0;
  };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);

  return {
    el,
    key: (e) => {
      const k = e.key.toLowerCase();
      if (['arrowleft', 'arrowright', 'a', 'd'].includes(k)) {
        keys.add(k);
        window.addEventListener('keyup', function f(ev) {
          if (ev.key.toLowerCase() === k) keys.delete(k), window.removeEventListener('keyup', f);
        });
        return true;
      }
      return false;
    },
    frame: (dt) => {
      t += dt;
      const kin = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
      const inp = kin !== 0 ? kin : input;
      if (!ended && t > 1.2) {
        const r = drinkStep(s, dt, inp, seed);
        if (r === 'boccale') {
          play('glu');
          wob = 1;
          popText(el, `${s.mugs}° boccale!`, '#ffd166', 50, 35, s.mugs >= 4);
          if (s.mugs > rivalCap) {
            rivalFell = true;
            play('tonfo');
            shake(ctx.frame, 1);
            popText(el, `${ctx.rival.name} crolla sotto il tavolo!`, '#7cffa0', 50, 55, true);
            renderMugs();
            end('vinto');
          } else if (s.mugs >= DRINK_MAX) {
            renderMugs();
            end(drinkOutcome(s.mugs, rivalCap));
          } else renderMugs();
          tip.textContent = s.mugs >= 3 ? 'La stanza gira sempre di più…' : 'Un altro! Tieni il boccale dritto!';
        } else if (r === 'rovesciato') {
          play('rovescio');
          shake(ctx.frame, 1.2);
          popText(el, 'ROVESCIATO!', '#ff5d73', 50, 45, true);
          tip.textContent = s.mugs > rivalCap ? '' : s.mugs === rivalCap ? 'Pari: anche lui era al limite!' : `${ctx.rival.name} regge ancora…`;
          renderMugs();
          end(drinkOutcome(s.mugs, rivalCap));
        }
      } else if (!ended) tip.textContent = 'Pronti… il primo boccale!';
      needle.style.left = `${50 + s.x * 50}%`;
      bar.classList.toggle('ok', Math.abs(s.x) < SIP_ZONE);
      // tutto lo schermo ondeggia, di più a ogni boccale
      const roll = reduce() ? 0 : drinkSway(t * 0.6, s.round, seed + 3) * 0.5 * Math.min(1, (s.round - 1) * 0.35);
      stage.style.transform = `rotate(${roll}deg) translateX(${roll * 2}px)`;
      wob = Math.max(0, wob - dt * 2);
      const { w, h: hh, k } = fit(cv);
      const g = cv.getContext('2d')!;
      g.setTransform(k, 0, 0, k, 0, 0);
      const bg = g.createRadialGradient(w / 2, hh * 0.4, 10, w / 2, hh / 2, w * 0.7);
      bg.addColorStop(0, '#3a2414');
      bg.addColorStop(1, '#0a0604');
      g.fillStyle = bg;
      g.fillRect(0, 0, w, hh);
      // candele e travi sfocate che ondeggiano
      for (let i = 0; i < 5; i++) {
        const x = ((i + 0.5) / 5) * w + Math.sin(t * 0.7 + i) * 8 * s.round;
        g.fillStyle = `rgba(255,180,90,${0.12 + 0.05 * Math.sin(t * 3 + i)})`;
        g.beginPath();
        g.arc(x, hh * 0.18, 10 + 3 * Math.sin(t * 4 + i), 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = '#4a2e18';
      g.fillRect(0, hh * 0.86, w, hh * 0.14);
      // il boccale che si inclina; la birra che cala col sorso e sciaborda
      const mw = Math.min(w * 0.2, hh * 0.38);
      const mh = mw * 1.3;
      const cx = w / 2;
      const by = hh * 0.84;
      const tilt = s.x * 0.9;
      g.save();
      g.translate(cx, by);
      g.rotate(tilt);
      g.translate(0, -mh / 2);
      // manico
      g.strokeStyle = '#7a4a24';
      g.lineWidth = mw * 0.14;
      g.beginPath();
      g.arc(mw * 0.55, 0, mh * 0.25, -Math.PI / 2, Math.PI / 2);
      g.stroke();
      // corpo di legno
      g.fillStyle = '#8a5a2c';
      g.fillRect(-mw / 2, -mh / 2, mw, mh);
      // birra (orizzontale rispetto al mondo: si inclina al contrario)
      g.save();
      g.beginPath();
      g.rect(-mw / 2 + 4, -mh / 2 + 4, mw - 8, mh - 8);
      g.clip();
      const level = s.spilled ? 0.1 : 1 - s.sip * 0.85;
      const top = mh / 2 - 4 - (mh - 8) * level;
      g.rotate(-tilt * 0.8);
      g.fillStyle = '#e8a030';
      g.fillRect(-mw, top + Math.sin(t * 6) * 2 * (1 + wob * 3), mw * 2, mh * 2);
      g.fillStyle = '#fff2d8';
      g.fillRect(-mw, top - 5 + Math.sin(t * 6) * 2 * (1 + wob * 3), mw * 2, 6);
      g.restore();
      // cerchi di ferro
      g.fillStyle = '#3a3a44';
      g.fillRect(-mw / 2 - 2, -mh / 2 + mh * 0.18, mw + 4, 4);
      g.fillRect(-mw / 2 - 2, mh / 2 - mh * 0.22, mw + 4, 4);
      g.restore();
      // bollicine
      if (!s.spilled && Math.random() < dt * 6) bubbles.push({ x: cx + (Math.random() - 0.5) * mw * 0.6, y: by - mh * 0.3, a: 1 });
      g.fillStyle = '#fff6d0aa';
      for (const b of bubbles) {
        b.y -= dt * 30;
        b.a -= dt;
        g.fillRect(b.x, b.y, 2, 2);
      }
      while (bubbles.length && bubbles[0].a <= 0) bubbles.shift();
    },
    dispose: () => {
      stage.style.transform = '';
    },
  };
}
