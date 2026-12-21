// Avvio: schermata iniziale (nome, aspetto e 7 doti), ciclo di gioco, comandi tastiera/mouse/touch, salvataggi.

import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/700.css';
import './styles.css';
import { Game, type GEvent } from './game/game';
import { Renderer } from './render/renderer';
import { Hud, esc } from './ui/hud';
import { Menus, statRow } from './ui/menus';
import { buildTiles } from './art/tiles';
import { audioUnlock, sfx, setNightMood } from './core/audio';
import { STAT_KEYS, randomLook, type Stats } from './game/stats';
import { charSprites, portraitURL, loadModels, frameIndex, type Look } from './art/characters';
import { ENEMIES } from './game/actors';
import { TILE } from './world/defs';
import { mulberry32 } from './core/util';

const SAVE_KEY = 'avamposto_save_v1';
const OPT_KEY = 'avamposto_opts_v1';

buildTiles();

const canvas = document.getElementById('game') as HTMLCanvasElement;
const renderer = new Renderer(canvas);
let game = new Game();
let started = false;

const opts = (() => { try { return JSON.parse(localStorage.getItem(OPT_KEY) ?? '{}'); } catch { return {}; } })() as { shake?: boolean };
renderer.reduceShake = !!opts.shake;

const hud = new Hud(document.getElementById('hud')!, document.getElementById('fx')!, () => game, renderer, {
  onMenu: (w, id) => menus.show(w, id),
  onBuildPlace: () => placeAtGhost(),
});
const menus = new Menus(document.getElementById('menu')!, {
  game: () => game,
  toast: (t, ic) => hud.toast(t, ic),
  onClose: () => { hud.invalidateMap(); },
  mapBase: () => hud.mapBase(game),
  save: () => save(),
  newGame: () => { localStorage.removeItem(SAVE_KEY); location.reload(); },
  reduceShake: (v) => { if (v !== undefined) { renderer.reduceShake = v; opts.shake = v; localStorage.setItem(OPT_KEY, JSON.stringify(opts)); } return renderer.reduceShake; },
});

function resize() {
  renderer.resize();
  hud.measure();
}
addEventListener('resize', resize);
resize();

// ======================= SALVATAGGIO =======================
function save() {
  if (!started || game.player.dead) return;
  try { localStorage.setItem(SAVE_KEY, game.save()); } catch { /* spazio esaurito */ }
}
setInterval(save, 60000);
addEventListener('pagehide', save);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

// ======================= EVENTI DEL GIOCO =======================
function handle(e: GEvent) {
  switch (e.t) {
    case 'fx': renderer.parts.fire(e.kind, e.x, e.y, e.level, e.a ?? 0, e.n ?? 0, e.col ?? '', e.s ?? 1); break;
    case 'shake': renderer.addTrauma(e.v); break;
    case 'hitstop': game.hitstop = Math.max(game.hitstop, e.v); break;
    case 'float': hud.float(e.x, e.y, e.level, e.text, e.col, e.big); break;
    case 'toast': hud.toast(e.text, e.icon); break;
    case 'banner': hud.banner(e.title, e.sub); break;
    case 'dialog': hud.dialog(e); break;
    case 'open':
      if (game.buildPiece) hud.toggleBuild(false);
      keys.clear(); hud.attackHeld = false; hud.useHeld = false;
      menus.show(e.what, e.id);
      break;
    case 'quest': save(); break;
    case 'death': hud.showDeath(true); setTimeout(() => hud.showDeath(false), 2600); break;
  }
}

// ======================= COMANDI =======================
const keys = new Set<string>();
let mouse = { x: 0, y: 0, down: false, active: false, moved: 0 };
let interactLatch = false;

function uiBlocked() { return menus.open || hud.dialogOpen || !started; }

addEventListener('keydown', (e) => {
  if (!started) return;
  const k = e.key.toLowerCase();
  if (k === 'tab') e.preventDefault();
  if (hud.dialogOpen) { if (k === ' ' || k === 'enter' || k === 'e') hud.advanceDialog(); return; }
  if (menus.open) {
    if (k === 'escape' || ((k === 'tab' || k === 'i') && menus.cur?.what === 'bag') || (k === 'm' && menus.cur?.what === 'map')) menus.close();
    return;
  }
  if (e.repeat) { keys.add(k); return; }
  keys.add(k);
  hud.setTouch(false);
  switch (k) {
    case 'r': game.startReload(); break;
    case 'q': hud.cycleWeapon(); break;
    case '1': case '2': case '3': { const s = (+k - 1) as 0 | 1 | 2; if (game.pd.slots[s]) { game.pd.slot = s; game.player.reloadT = 0; sfx('reload', 0.5); } break; }
    case 'g': { const t = (game.pd.items.granata ?? 0) > 0 ? 'granata' : 'molotov'; if ((game.pd.items[t] ?? 0) > 0) game.throwItem(t); break; }
    case 'b': hud.toggleBuild(!game.buildPiece); break;
    case 'tab': case 'i': menus.show('bag'); break;
    case 'm': menus.show('map'); break;
    case 'escape': if (game.buildPiece) hud.toggleBuild(false); else menus.show('pause'); break;
    case 'h': { const id = (game.pd.items.medikit ?? 0) > 0 && game.player.maxHp - game.player.hp > 60 ? 'medikit' : 'bende'; game.useItem(id); break; }
  }
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => { keys.clear(); mouse.down = false; hud.attackHeld = false; hud.useHeld = false; hud.stickEnd(); });

canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('pointerdown', (e) => {
  audioUnlock();
  if (uiBlocked()) return;
  if (e.pointerType === 'mouse') {
    hud.setTouch(false);
    mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true;
    if (game.buildPiece) {
      setGhost(e.clientX, e.clientY);
      if (e.button === 2) { const err = game.ghost ? game.demolish(game.ghost.x, game.ghost.y) : null; if (err) hud.toast(err, 'warn'); }
      else placeAtGhost();
      return;
    }
    mouse.down = e.button === 0;
    return;
  }
  // touch: metà sinistra joystick, altrove nel mondo = posiziona il fantasma in costruzione
  hud.setTouch(true);
  e.preventDefault();
  if (e.clientX < innerWidth * 0.45 && !hud.stick.active) { hud.stickStart(e.pointerId, e.clientX, e.clientY); canvas.setPointerCapture(e.pointerId); return; }
  if (game.buildPiece) { setGhost(e.clientX, e.clientY); sfx('click', 0.4); }
});
canvas.addEventListener('pointermove', (e) => {
  if (e.pointerType === 'mouse') {
    mouse.x = e.clientX; mouse.y = e.clientY;
    mouse.active = true; mouse.moved = performance.now();
    if (game.buildPiece && !uiBlocked()) setGhost(e.clientX, e.clientY);
    return;
  }
  if (hud.stick.active && e.pointerId === hud.stick.id) hud.stickMove(e.clientX, e.clientY);
});
const endPtr = (e: PointerEvent) => {
  if (e.pointerType === 'mouse') { mouse.down = false; return; }
  if (e.pointerId === hud.stick.id) hud.stickEnd();
};
canvas.addEventListener('pointerup', endPtr);
canvas.addEventListener('pointercancel', endPtr);

function setGhost(sx: number, sy: number) {
  const w = renderer.screenToWorld(sx, sy);
  game.ghost = { x: Math.floor(w.x / TILE), y: Math.floor(w.y / TILE) };
  hud.updateBuildInfo();
}

function placeAtGhost() {
  if (!game.buildPiece) return;
  if (!game.ghost) {
    // nessun punto scelto: davanti al giocatore
    const p = game.player;
    game.ghost = { x: Math.floor((p.x + Math.cos(p.aim) * 18) / TILE), y: Math.floor((p.y - 4 + Math.sin(p.aim) * 18) / TILE) };
    hud.updateBuildInfo();
    if (hud.touch) { hud.toast('Tocca il terreno per scegliere dove costruire', 'build'); return; }
  }
  const err = game.buildPiece === 'demolisci' ? game.demolish(game.ghost.x, game.ghost.y) : game.place(game.buildPiece, game.ghost.x, game.ghost.y);
  if (err) { hud.toast(err, 'warn'); sfx('empty', 0.5); }
  hud.updateBuildInfo();
}

function readInput() {
  const inp = game.input;
  if (uiBlocked()) { inp.mx = 0; inp.my = 0; inp.fire = false; inp.interact = false; return; }
  let mx = 0, my = 0;
  if (keys.has('w') || keys.has('arrowup')) my -= 1;
  if (keys.has('s') || keys.has('arrowdown')) my += 1;
  if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
  if (keys.has('d') || keys.has('arrowright')) mx += 1;
  const st = hud.stickVec();
  if (st.x || st.y) { mx = st.x; my = st.y; }
  inp.mx = mx; inp.my = my;
  // mira col mouse solo su desktop e se il mouse si è mosso di recente o si spara
  if (!hud.touch && mouse.active && (mouse.down || performance.now() - mouse.moved < 2500)) {
    const w = renderer.screenToWorld(mouse.x, mouse.y);
    inp.aim = Math.atan2(w.y - (game.player.y - 6), w.x - game.player.x);
  } else inp.aim = null;
  inp.fire = mouse.down || hud.attackHeld || keys.has(' ');
  const held = keys.has('e') || hud.useHeld;
  if (!held) interactLatch = false;
  inp.interact = held && !interactLatch;
}

// ======================= CICLO =======================
let last = performance.now();
let wasDead = false;
function frame(now: number) {
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now;
  if (started) {
    readInput();
    const wanted = game.input.interact;
    game.update(dt);
    if (wanted && !game.input.interact) interactLatch = true;
    for (const e of game.events.splice(0)) handle(e);
    if (game.player.dead && !wasDead) handle({ t: 'death' });
    wasDead = game.player.dead;
    const danger = game.op.raid?.active ? 1 : game.actors.some((a) => !a.dead && (a.team === 'zombie' || a.team === 'hostile') && a.alert > 0 && Math.abs(a.x - game.player.x) < 200 && Math.abs(a.y - game.player.y) < 160) ? 0.6 : 0;
    setNightMood(game.darkness, danger);
    renderer.render(game, game.paused ? 0 : dt * (game.hitstop > 0 ? 0.15 : 1));
    hud.update(dt);
  } else drawTitle(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ======================= SCHERMATA INIZIALE =======================
const titleWrap = document.getElementById('title')!;
const title = document.getElementById('tcontent')!;
const TOTAL = 35;
let look: Look = randomLook(mulberry32(Date.now() & 0xffff));
const stats: Stats = { FOR: 5, PER: 5, RES: 5, CAR: 5, INT: 5, AGI: 5, SOR: 5 };
const spent = () => STAT_KEYS.reduce((a, k) => a + stats[k], 0);

function titleMain() {
  const has = !!localStorage.getItem(SAVE_KEY);
  title.innerHTML = `
    <div class="tbox">
      <h1><span>AVAMPOSTO</span><small>L'ultima frequenza</small></h1>
      <div class="tbtns">
        ${has ? '<button class="btn big" data-a="cont">Continua</button>' : ''}
        <button class="btn big ${has ? 'ghost' : ''}" data-a="new">Nuova partita</button>
      </div>
      <p class="tnote">Ti svegli accanto a un'ambulanza ribaltata, senza memoria. Accendi un fuoco, raduna sopravvissuti, costruisci una città ribelle... e scopri chi comanda davvero i morti.</p>
    </div>`;
  title.querySelectorAll<HTMLElement>('[data-a]').forEach((b) => b.addEventListener('click', () => {
    audioUnlock(); sfx('ui');
    if (b.dataset.a === 'cont') startGame(true); else titleCreate();
  }));
}

function titleCreate() {
  const left = TOTAL - spent();
  title.innerHTML = `
    <div class="tbox create">
      <div class="chead"><b>Chi sei?</b><small>Non ricordi niente. Ma il corpo ricorda cosa sa fare.</small></div>
      <div class="cbody">
        <div class="cleft">
          <img class="pt big" src="${portraitURL(look)}" alt="">
          <button class="btn sm" data-a="look">Cambia aspetto</button>
          <label class="nm"><small>Nome</small><input id="pname" maxlength="14" value="${esc(localStorage.getItem('avamposto_name') ?? 'Sam')}"></label>
        </div>
        <div class="cright">
          <p class="pts ${left ? 'hl' : ''}">Punti da distribuire: <b>${left}</b> <small>(1-10 per dote)</small></p>
          <div class="stats edit">${STAT_KEYS.map((k) => statRow(k, stats[k], `<span class="pm"><button class="btn sm" data-a="dn:${k}">−</button><button class="btn sm" data-a="up:${k}">+</button></span>`)).join('')}</div>
        </div>
      </div>
      <div class="cfoot"><button class="btn ghost" data-a="back">Indietro</button><button class="btn" data-a="rand">Casuale</button><button class="btn big ${left ? 'off' : ''}" data-a="go">Inizia</button></div>
    </div>`;
  const keep = title.querySelector('.cright') as HTMLElement;
  const sc = (title as unknown as { _sc?: number })._sc ?? 0;
  keep.scrollTop = sc;
  title.querySelectorAll<HTMLElement>('[data-a]').forEach((b) => b.addEventListener('click', () => {
    const a = b.dataset.a!;
    const name = (title.querySelector('#pname') as HTMLInputElement).value;
    localStorage.setItem('avamposto_name', name);
    (title as unknown as { _sc?: number })._sc = keep.scrollTop;
    sfx('ui');
    if (a === 'back') { titleMain(); return; }
    if (a === 'look') look = randomLook(mulberry32((Math.random() * 1e9) | 0));
    if (a === 'rand') {
      const r = mulberry32((Math.random() * 1e9) | 0);
      for (const k of STAT_KEYS) stats[k] = 1;
      let pts = TOTAL - 7;
      while (pts > 0) { const k = STAT_KEYS[Math.floor(r() * 7)]; if (stats[k] < 10) { stats[k]++; pts--; } }
    }
    if (a.startsWith('up:')) { const k = a.slice(3) as keyof Stats; if (stats[k] < 10 && spent() < TOTAL) stats[k]++; else sfx('empty', 0.5); }
    if (a.startsWith('dn:')) { const k = a.slice(3) as keyof Stats; if (stats[k] > 1) stats[k]--; }
    if (a === 'go') {
      if (TOTAL - spent()) { hudToastTitle('Distribuisci tutti i punti'); return; }
      startGame(false, name.trim() || 'Sam');
      return;
    }
    titleCreate();
  }));
}

function hudToastTitle(t: string) {
  const el = document.createElement('div');
  el.className = 'ttoast';
  el.textContent = t;
  title.appendChild(el);
  setTimeout(() => el.remove(), 2200);
}

function startGame(cont: boolean, name = 'Sam') {
  game = new Game();
  if (cont) {
    try {
      // serve un giocatore valido prima di caricare
      game.newGame(name, { ...stats }, look);
      game.actors = [];
      game.load(localStorage.getItem(SAVE_KEY)!);
      game.events.length = 0;
    } catch (err) {
      console.error(err);
      game = new Game();
      game.newGame(name, { ...stats }, look);
      hud.toast('Salvataggio illeggibile: nuova partita', 'warn');
    }
  } else game.newGame(name, { ...stats }, look);
  started = true;
  titleWrap.classList.add('out');
  setTimeout(() => titleWrap.classList.add('hidden'), 600);
  document.body.classList.add('playing');
  hud.invalidateMap();
  hud.setTouch(matchMedia('(pointer: coarse)').matches);
  resize();
  if (cont) hud.banner(`Giorno ${game.day}`, 'Bentornato all\'Avamposto');
  (window as unknown as { __game: Game }).__game = game;
}

// sfondo animato della schermata del titolo: una colonna di sopravvissuti e i morti alle spalle
const tc = document.getElementById('titlebg') as HTMLCanvasElement;
const tx = tc.getContext('2d')!;
let tt = 0;
const crowd = (() => {
  const r = mulberry32(77);
  const list: { look: Look; x: number; z: boolean; sp: number; ph: number }[] = [];
  for (let i = 0; i < 5; i++) list.push({ look: randomLook(r), x: 40 + i * 26, z: false, sp: 16, ph: r() * 6 });
  const zs = [ENEMIES.vagante, ENEMIES.cane, ENEMIES.corazzato, ENEMIES.urlatore, ENEMIES.vagante, ENEMIES.bambola];
  zs.forEach((e, i) => list.push({ look: { ...e.look, seed: i }, x: -40 - i * 22 - r() * 10, z: true, sp: 12 + r() * 4, ph: r() * 6 }));
  return list;
})();
function drawTitle(dt: number) {
  tt += dt;
  const S = Math.max(2, Math.round(Math.min(innerHeight / 180, innerWidth / 320)));
  const W = Math.ceil(innerWidth / S), H = Math.ceil(innerHeight / S);
  if (tc.width !== W || tc.height !== H) { tc.width = W; tc.height = H; tc.style.width = W * S + 'px'; tc.style.height = H * S + 'px'; }
  tx.imageSmoothingEnabled = false;
  // cielo al tramonto a fasce di pixel
  const bands = ['#2a1e22', '#3a2626', '#5a3428', '#7a4a2a', '#9a6a34', '#b8883e'];
  const hz = Math.floor(H * 0.62);
  for (let i = 0; i < bands.length; i++) { tx.fillStyle = bands[i]; tx.fillRect(0, Math.floor((hz * i) / bands.length), W, Math.ceil(hz / bands.length) + 1); }
  // sole e skyline in rovina
  tx.fillStyle = '#e8b050'; for (let r = 18; r > 0; r -= 2) { tx.globalAlpha = 0.12; tx.beginPath(); tx.arc(W * 0.7, hz - 10, r + 10, 0, 7); tx.fill(); }
  tx.globalAlpha = 1; tx.fillStyle = '#f0c868'; tx.beginPath(); tx.arc(W * 0.7, hz - 10, 14, 0, 7); tx.fill();
  const r = mulberry32(5);
  for (let x = 0; x < W; x += 6 + Math.floor(r() * 10)) {
    const h = 10 + Math.floor(r() * 40), w = 8 + Math.floor(r() * 16);
    tx.fillStyle = '#2a2024'; tx.fillRect(x, hz - h, w, h);
    tx.fillStyle = '#3a2a28'; for (let y = hz - h + 3; y < hz - 2; y += 5) for (let xx = x + 2; xx < x + w - 2; xx += 4) if (r() < 0.25) tx.fillRect(xx, y, 2, 2);
    if (r() < 0.3) { tx.fillStyle = '#2a2024'; tx.fillRect(x + w - 3, hz - h - 6, 2, 6); }
  }
  // strada
  tx.fillStyle = '#4a4238'; tx.fillRect(0, hz, W, H - hz);
  tx.fillStyle = '#5a5044'; tx.fillRect(0, hz, W, 2);
  for (let x = -((tt * 20) % 24); x < W; x += 24) { tx.fillStyle = '#c8b070'; tx.fillRect(Math.floor(x), hz + Math.floor((H - hz) * 0.55), 10, 2); }
  // personaggi in marcia
  const base = hz + Math.floor((H - hz) * 0.35);
  const order = [...crowd].sort((a, b) => a.x - b.x);
  for (const c of order) {
    const spr = charSprites(c.look);
    const f = spr.walkN ? frameIndex(spr, true, tt * 26 + c.ph * 10, tt, 0) : Math.floor(tt * (c.z ? 9 : 13) + c.ph) % 8;
    const fx = W * 0.15 + ((c.x + tt * 6) % (W + 160)) ;
    const fw = spr.side[f].width, x = Math.floor(fx) - (fw >> 1), y = base - spr.side[f].height + 1;
    tx.fillStyle = 'rgba(0,0,0,.3)'; tx.beginPath(); tx.ellipse(x + (fw >> 1), base, 7, 2, 0, 0, 7); tx.fill();
    tx.drawImage(spr.side[f], x, Math.round(y));
  }
  // polvere
  tx.fillStyle = 'rgba(240,210,150,.25)';
  for (let i = 0; i < 30; i++) { const px = (i * 53 + tt * (8 + (i % 5) * 3)) % W, py = (i * 37 + Math.sin(tt + i) * 6) % H; tx.fillRect(Math.floor(px), Math.floor(py), 1, 1); }
}

loadModels().finally(titleMain);
