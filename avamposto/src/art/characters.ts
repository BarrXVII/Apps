// Personaggi in pixel art con proporzioni bilanciate, disegnati via codice.
// Tre viste: di lato (specchiata per la sinistra), di fronte e di spalle; 4 pose di camminata.

import { Painter, shade, silhouette, type Canvas } from './pix';
import { mulberry32 } from '../core/util';

export type HeadGear =
  | 'none' | 'helmet' | 'cap' | 'beret' | 'bandana' | 'cowboy' | 'gasmask' | 'hood' | 'hardhat'
  | 'police' | 'balaclava' | 'beanie' | 'nurse' | 'goggles' | 'riot' | 'crown';

export type HairStyle = 'short' | 'long' | 'bald' | 'mohawk' | 'bun' | 'curly';
export type Body = 'normal' | 'fat' | 'slim' | 'skinny' | 'big';
/** Postura: dritta (militare), curva in avanti, spalle cadenti con pancia avanti, sbilanciata su un fianco. */
export type Posture = 'normal' | 'upright' | 'hunch' | 'slouch' | 'lean';

export interface Look {
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  gear: HeadGear;
  gearCol: string;
  shirt: string;
  pants: string;
  vest?: string;
  shoes?: string;
  zombie?: boolean;
  body?: Body;
  height?: number; // -2..1: più bassi o più alti
  posture?: Posture;
  beard?: boolean;
  blood?: number; // 0..1 macchie di sangue
  seed?: number;
  lens?: string; // colore delle lenti della maschera
  scarf?: string;
}

export const W = 24, H = 40;

export interface CharSprites {
  side: Canvas[];
  down: Canvas[];
  up: Canvas[];
  flashSide: Canvas[];
  flashDown: Canvas[];
  flashUp: Canvas[];
}

const cache = new Map<string, CharSprites>();

export function charSprites(look: Look): CharSprites {
  const key = JSON.stringify(look);
  const hit = cache.get(key);
  if (hit) return hit;
  const side: Canvas[] = [], down: Canvas[] = [], up: Canvas[] = [];
  for (let f = 0; f < FRAMES; f++) {
    side.push(paint(look, 'side', f));
    down.push(paint(look, 'down', f));
    up.push(paint(look, 'up', f));
  }
  const s: CharSprites = {
    side, down, up,
    flashSide: side.map((c) => silhouette(c)),
    flashDown: down.map((c) => silhouette(c)),
    flashUp: up.map((c) => silhouette(c)),
  };
  cache.set(key, s);
  return s;
}

const OUT = '#1b1520';
/** 8 pose di camminata (0 e 4 = appoggio, 2 e 6 = passaggio) + 2 pose da fermo (respiro). */
export const FRAMES = 10;

/**
 * Personaggio 24x40 con proporzioni bilanciate (testa ~1/4 dell'altezza, gambe lunghe),
 * busto con spalle, braccia fino ai fianchi, stivali con suola. Vista di lato guarda a destra.
 */
function paint(l: Look, view: 'side' | 'down' | 'up', f: number): Canvas {
  const p = new Painter(W, H);
  const rnd = mulberry32((l.seed ?? 7) * 31 + f);
  const side = view === 'side', down = view === 'down', up = view === 'up';
  const fat = l.body === 'fat';
  const slim = l.body === 'slim' || l.body === 'skinny';
  const skinny = l.body === 'skinny', big = l.body === 'big';
  const hgt = Math.max(-2, Math.min(1, l.height ?? 0));
  const U = -hgt; // il busto e la testa salgono se il personaggio è alto
  const pos = l.posture ?? 'normal';
  // spostamenti della testa e delle spalle in base alla postura
  const postHX = side ? (pos === 'hunch' ? 2 : pos === 'slouch' ? 1 : pos === 'upright' ? -1 : pos === 'lean' ? 1 : 0) : (pos === 'lean' ? 1 : 0);
  const postHY = pos === 'hunch' ? 2 : pos === 'slouch' ? 1 : pos === 'upright' ? -1 : 0;
  const legW = skinny ? 3 : big || fat ? 5 : 4;
  const zb = !!l.zombie;
  // ---- ciclo del passo (appoggio basso, passaggio alto, braccia opposte, testa in ritardo) ----
  const moving = f < 8;
  const ph = (f / 8) * Math.PI * 2;
  const ca = moving ? Math.cos(ph) : 0, sa = moving ? Math.sin(ph) : 0;
  const offA = Math.round(ca * (side ? (zb ? 4 : 3) : 1)), offB = -offA;
  let liftA = moving ? Math.round(Math.max(0, -sa) * 2) : 0;
  let liftB = moving ? Math.round(Math.max(0, sa) * 2) : 0;
  if (zb) { liftB = 0; liftA = Math.min(liftA, 1); }
  const bodyY = moving ? -Math.round(Math.abs(sa)) + (zb && ca < -0.7 ? 1 : 0) : (f === 9 ? 1 : 0);
  const headY = moving ? -Math.round(Math.abs(Math.sin(ph - 0.8))) : (f === 9 ? 1 : 0);
  const headX = zb && moving ? Math.round(Math.sin(ph)) : 0;
  const armA = moving ? Math.round(-ca * 2) : 0;
  const shoes = l.shoes ?? '#3a2e24';
  const pantsD = shade(l.pants, -0.28), pantsL = shade(l.pants, 0.14), pantsDD = shade(l.pants, -0.42);
  const shirtD = shade(l.shirt, -0.3), shirtL = shade(l.shirt, 0.18), shirtDD = shade(l.shirt, -0.45);
  const skinD = shade(l.skin, -0.2), skinDD = shade(l.skin, -0.38), skinL = shade(l.skin, 0.16);

  const LEG_Y = 26 + U, BOOT_Y = 36, LEG_H = BOOT_Y - LEG_Y, THIGH = Math.ceil(LEG_H / 2), CALF = LEG_H - THIGH;
  // ---------- gambe e stivali ----------
  const boot = (x: number, y: number, w: number, dark: boolean, toe: number) => {
    const c = dark ? shade(shoes, -0.2) : shoes;
    p.fill(x, y, w, 3, c);
    p.fill(x, y, w, 1, shade(c, 0.22));
    if (toe) p.fill(toe > 0 ? x + w : x - 1, y + 1, 1, 2, c); // punta
    p.fill(x - (toe < 0 ? 1 : 0), y + 3, w + (toe ? 1 : 0), 1, '#16120e'); // suola
    if (!zb) p.px(x + (toe > 0 ? w - 2 : 1), y + 1, shade(c, 0.35)); // lacci
  };
  if (side) {
    const leg = (x: number, lift: number, dark: boolean, fwd: number) => {
      const base = dark ? pantsD : l.pants;
      // coscia + polpaccio: il ginocchio si piega in avanti quando la gamba è in volo
      p.fill(x, LEG_Y, legW, THIGH, base);
      p.fill(x + (lift ? 1 : 0), LEG_Y + THIGH, legW - (skinny ? 0 : 1), CALF - lift, base);
      if (!dark) { p.fill(x + 1, LEG_Y, 1, THIGH - 1, pantsL); p.px(x + legW - 1, LEG_Y + THIGH, pantsD); }
      else p.fill(x + legW - 1, LEG_Y, 1, LEG_H - 1 - lift, pantsDD);
      boot(x + (lift ? 1 : 0) - (dark ? 1 : 0), BOOT_Y - lift, legW + 1, dark, fwd);
    };
    leg(10 + offB, liftB, true, 1);
    leg(10 + offA, liftA, false, 1);
  } else {
    const ly = -liftA, ry = -liftB;
    const lx = 11 - legW, rx = 13;
    const ldy = down ? Math.max(0, offA) : Math.max(0, offB), rdy = down ? Math.max(0, offB) : Math.max(0, offA);
    const legF = (x: number, yy: number, dy: number, dark: boolean) => {
      const cw = Math.max(2, legW - 1);
      p.fill(x, LEG_Y + yy, legW, THIGH, dark ? pantsD : l.pants);
      p.fill(x + (dark ? 0 : legW - cw), LEG_Y + THIGH + yy, cw, CALF + dy, dark ? pantsD : l.pants);
      p.fill(x + (dark ? legW - 1 : 0), LEG_Y + yy, 1, THIGH - 1, dark ? pantsDD : pantsL);
      p.fill(x + (dark ? cw - 1 : legW - cw), LEG_Y + THIGH + yy, 1, CALF + dy, dark ? pantsDD : pantsL);
      p.fill(x + 1, LEG_Y + THIGH + yy, legW - 2, 1, dark ? pantsDD : pantsD); // ginocchio
      p.px(x + 2, LEG_Y + 1 + yy, dark ? pantsDD : pantsD); // piega
    };
    legF(lx, ly, ldy, false); legF(rx, ry, rdy, up ? false : true);
    boot(lx - (skinny ? 0 : 1), BOOT_Y + ly + ldy, legW + 1, false, 0); boot(rx, BOOT_Y + ry + rdy, legW + 1, true, 0);
  }
  p.x.setTransform(1, 0, 0, 1, 0, bodyY + U);

  const tw = fat ? 14 : big ? 12 : skinny ? 7 : slim ? 8 : 10;
  const tx = Math.round(12 - tw / 2);
  const ty = 14, th = 12;
  const hand = (x: number, y: number) => { p.fill(x, y, 2, 2, l.skin); p.fill(x, y + 2, 2, 1, skinD); p.px(x, y, skinL); p.px(x + (side ? 2 : 0), y + 1, side ? l.skin : skinL); };

  // braccio dietro (vista di lato)
  if (side && !zb) {
    const bx = 10 - armA;
    p.fill(bx, ty + 1, 3, 5, shirtDD);
    p.fill(bx - (armA > 0 ? 1 : 0), ty + 6, 3, 4, shirtDD);
    p.fill(bx - (armA > 0 ? 1 : 0), ty + 10, 2, 2, skinD);
  }

  // ---------- busto ----------
  p.fill(tx + 2, ty, tw - 4, th, l.shirt);
  p.fill(tx + 1, ty, tw - 2, th, l.shirt);
  p.fill(tx, ty + 1, tw, 6, l.shirt);          // torace
  p.fill(tx + 1, ty + 7, tw - 2, th - 7, l.shirt); // vita più stretta
  p.fill(tx, ty + th - 3, tw, 3, l.shirt);     // fianchi
  if (!side) { p.blob(tx, ty + 2, 1, 1, l.shirt); p.blob(tx + tw, ty + 2, 1, 1, shirtD); } // spalle tonde
  if (side) { p.fill(tx + tw, ty + 2, 1, 4, l.shirt); } // petto
  if (big) { p.x.clearRect(tx, ty + 6, 1, 3); p.x.clearRect(tx + tw - 1, ty + 6, 1, 3); if (!side) { p.blob(tx - 1, ty + 2, 2, 2, l.shirt); p.blob(tx + tw + 1, ty + 2, 2, 2, shirtD); } }
  if (pos === 'hunch' && side) { p.blob(tx + 1, ty + 2, 2, 3, l.shirt); p.fill(tx + tw, ty + 1, 2, 3, l.shirt); } // gobba e spalle in avanti
  if (pos === 'slouch' && side) { p.blob(tx + tw, ty + 8, 2, 2, l.shirt); } // pancia in fuori
  if (pos === 'upright' && side) { p.fill(tx + tw, ty + 1, 1, 5, l.shirt); p.px(tx + tw + 1, ty + 3, l.shirt); } // petto in fuori
  if (pos === 'hunch' && !side) { p.blob(tx + 1, ty + 1, 2, 1, l.shirt); p.blob(tx + tw - 1, ty + 1, 2, 1, shirtD); } // spalle alzate
  if (fat) { p.fill(tx - 1, ty + 5, tw + 2, 5, l.shirt); p.blob(12, ty + 7, 6, 3, shirtL); p.fill(tx - 1, ty + 9, tw + 2, 1, shirtD); }
  p.fill(tx, ty + 1, 1, th - 2, shirtL);
  p.fill(tx + tw - 2, ty + 1, 2, th - 1, shirtD);
  if (side) { p.fill(tx, ty + 1, 3, th - 1, shirtD); p.fill(tx + tw - 1, ty + 2, 1, th - 4, shirtL); }
  else {
    // pieghe del tessuto e pettorali
    p.px(tx + 3, ty + 4, shirtD); p.px(tx + 4, ty + 5, shirtD); p.px(tx + tw - 4, ty + 3, shirtDD); p.px(tx + tw - 5, ty + 7, shirtD);
    p.fill(tx + 2, ty + 3, tw - 4, 1, shade(l.shirt, -0.12));
  }
  // colletto / scollo
  if (down) { p.fill(11, ty, 2, 2, l.skin); p.px(11, ty + 1, skinD); p.px(10, ty, shirtL); p.px(13, ty, shirtL); p.px(10, ty + 1, shirtD); p.px(13, ty + 1, shirtD); }
  if (down && !l.vest) for (let i = 0; i < 3; i++) p.px(12, ty + 3 + i * 3, shirtDD); // bottoni
  // gilet tattico con tasche
  if (l.vest) {
    const v = l.vest, vD = shade(v, -0.3), vL = shade(v, 0.2), vDD = shade(v, -0.48);
    p.fill(tx + 1, ty + 1, tw - 2, th - 3, v);
    p.fill(tx + 1, ty + 1, tw - 2, 1, vL);
    p.fill(tx + tw - 2, ty + 1, 1, th - 3, vD);
    if (down) {
      p.fill(11, ty + 1, 2, th - 3, vD); p.px(11, ty + 2, vL);
      p.fill(tx + 2, ty + 5, 3, 3, vD); p.fill(tx + 2, ty + 5, 3, 1, vL); p.px(tx + 3, ty + 6, vDD);
      p.fill(tx + tw - 5, ty + 5, 3, 3, vD); p.fill(tx + tw - 5, ty + 5, 3, 1, vL); p.px(tx + tw - 4, ty + 6, vDD);
      p.fill(tx + 1, ty, 2, 2, vD); p.fill(tx + tw - 3, ty, 2, 2, vD); // spallacci
    } else if (side) {
      p.fill(tx + 3, ty + 4, 4, 4, vD); p.fill(tx + 3, ty + 4, 4, 1, vL); p.px(tx + 4, ty + 6, vDD);
      p.fill(tx + 1, ty + 1, 2, th - 3, vDD); // cinghia
    } else {
      p.fill(tx + 2, ty + 2, tw - 4, 1, vD); p.fill(tx + 3, ty + 4, tw - 6, 4, vD); p.fill(tx + 3, ty + 4, tw - 6, 1, vL);
    }
  }
  if (l.scarf) {
    p.fill(tx + 1, ty - 1, tw - 2, 3, l.scarf); p.fill(tx + 1, ty + 1, tw - 2, 1, shade(l.scarf, -0.3));
    p.px(tx + 3, ty, shade(l.scarf, 0.2));
    if (down) { p.fill(tx + 2, ty + 2, 2, 4, l.scarf); p.px(tx + 2, ty + 5, shade(l.scarf, -0.3)); }
    if (side) p.fill(tx, ty + 1, 2, 4, shade(l.scarf, -0.15));
  }
  // cintura con fibbia
  const belt = shade(l.pants, -0.5);
  p.fill(tx, ty + th - 2, tw, 2, belt);
  p.fill(tx, ty + th - 2, tw, 1, shade(belt, 0.15));
  if (down) { p.fill(11, ty + th - 2, 2, 2, '#c9a64a'); p.px(11, ty + th - 2, '#f0d878'); }
  if (side) { p.fill(tx + tw - 4, ty + th - 3, 3, 3, '#5a4a32'); p.px(tx + tw - 4, ty + th - 3, '#7a6448'); } // fondina
  // sangue e strappi
  if (l.blood) {
    const n = Math.round(l.blood * 5);
    for (let i = 0; i < n; i++) { const bx = tx + 1 + Math.floor(rnd() * (tw - 3)), by = ty + 1 + Math.floor(rnd() * (th - 3)); p.px(bx, by, '#8a1a1a'); p.px(bx + 1, by, '#6a1010'); p.px(bx, by + 1, '#5f1010'); }
  }
  if (zb) {
    for (let i = 0; i < 3; i++) { const hx0 = tx + 1 + Math.floor(rnd() * (tw - 3)), hy0 = ty + 2 + Math.floor(rnd() * (th - 4)); p.px(hx0, hy0, skinD); p.px(hx0 + 1, hy0, skinDD); }
    p.px(tx + 1, ty + th - 1, l.shirt); p.px(tx + tw - 3, ty + th, l.shirt);
  }

  // ---------- braccia ----------
  if (side) {
    if (zb) {
      const dy = sa > 0 ? 1 : 0;
      // braccia tese in avanti a altezze diverse, maniche strappate e ferite sugli avambracci
      p.fill(12, ty + 1 + dy, 5, 3, shirtD); p.fill(17, ty + 1 + dy, 3, 3, skinD); p.px(18, ty + 2 + dy, '#8a2418');
      hand(20, ty + dy); p.px(22, ty - 1 + dy, skinD);
      p.fill(13, ty + 4, 4, 3, l.shirt); p.fill(13, ty + 4, 4, 1, shirtL); p.px(16, ty + 6, shirtD);
      p.fill(17, ty + 4, 3, 3, l.skin); p.px(18, ty + 5, '#c83a22'); p.px(19, ty + 5, '#8a2418');
      hand(20, ty + 4); p.px(22, ty + 5, skinL);
    } else {
      // braccio che regge l'arma: spalla, gomito piegato, avambraccio in avanti
      p.fill(12, ty + 1, 3, 5, l.shirt); p.fill(12, ty + 1, 1, 5, shirtL);
      p.fill(13, ty + 5, 5, 3, l.shirt); p.fill(13, ty + 5, 5, 1, shirtL); p.fill(13, ty + 7, 5, 1, shirtD);
      p.fill(18, ty + 5, 1, 3, skinD);
      hand(19, ty + 6);
    }
  } else {
    const ay = zb ? 0 : armA > 0 ? 1 : armA < 0 ? -1 : 0;
    const ax1 = tx - (big ? 4 : 3), ax2 = tx + tw + (big ? 2 : 1);
    const drop = pos === 'slouch' ? 1 : 0, tilt = pos === 'lean' ? 1 : 0;
    // braccio con manica, gomito e avambraccio scoperto
    const arm = (x: number, yy: number, dark: boolean) => {
      const c = dark ? shirtD : l.shirt;
      p.fill(x, ty + 1 + yy, 2, 6, c); p.fill(x + (dark ? 1 : 0), ty + 1 + yy, 1, 6, dark ? shirtDD : shirtL);
      p.fill(x, ty + 7 + yy, 2, 3, dark ? skinD : l.skin); p.px(x + (dark ? 1 : 0), ty + 7 + yy, dark ? skinDD : skinD);
    };
    if (zb && down) {
      arm(ax1, -2, false); arm(ax2, -2, true);
      hand(ax1 + 1, ty + 8); hand(ax2 - 1, ty + 8);
      p.px(ax1 + 1, ty + 10, skinDD); p.px(ax2, ty + 10, skinDD);
    } else {
      arm(ax1, ay + drop, false); arm(ax2, -ay + drop + tilt, true);
      hand(ax1, ty + 10 + ay + drop); hand(ax2, ty + 10 - ay + drop + tilt);
    }
  }

  // ---------- testa ----------
  p.x.setTransform(1, 0, 0, 1, headX + postHX, headY + bodyY + U + postHY);
  const hx = side ? 13 : 12, hy = 8;
  p.fill(hx - (side ? 2 : 1), 12, side ? 3 : 2, 3, skinD); // collo
  if (!side) p.px(hx - 1, 13, skinDD);
  // cranio: ombra, base, luce; mascella definita
  p.blob(hx + 1, hy + 1, 5, 5, skinD);
  p.blob(hx, hy, 5, 5, l.skin);
  p.fill(hx - 5, hy - 2, 10, 4, l.skin);
  p.blob(hx - 2, hy - 2, 2, 2, skinL);
  p.fill(hx + 3, hy - 2, 2, 5, skinD);
  if (side) { p.fill(hx - 4, hy + 3, 7, 1, skinD); p.px(hx + 4, hy + 3, skinD); p.px(hx + 4, hy + 4, l.skin); }
  else { p.fill(hx - 4, hy + 4, 8, 1, skinD); p.px(hx - 4, hy + 3, skinD); }
  if (zb) {
    for (let i = 0; i < 5; i++) p.px(hx - 4 + Math.floor(rnd() * 8), hy - 3 + Math.floor(rnd() * 7), rnd() < 0.5 ? skinD : skinDD);
    if (((l.seed ?? 0) + 1) % 3 === 0) { p.fill(hx - 3, hy - 4, 2, 2, '#c8b8a0'); p.px(hx - 3, hy - 4, '#8a1a1a'); }
    else { p.px(hx + 2, hy - 4, '#7a1414'); p.px(hx + 3, hy - 3, '#a82a1a'); }
  }
  if (side) { p.fill(hx - 2, hy, 2, 2, skinD); p.px(hx - 2, hy, skinDD); } // orecchio

  // ---------- capelli ----------
  const hc = l.hair, hD = shade(hc, -0.3), hL = shade(hc, 0.22);
  if (zb) { /* testa da zombie disegnata più sotto */ }
  else if (l.hairStyle === 'bald') { if (!up) p.px(hx - 2, hy - 4, shade(l.skin, 0.35)); }
  else if (up) {
    p.blob(hx, hy - 1, 5, 5, hc);
    p.fill(hx - 5, hy - 2, 10, 5, hc);
    p.blob(hx - 1, hy - 3, 2, 1, hL);
    for (let i = -4; i <= 4; i += 2) p.px(hx + i, hy + 3, hD);
    p.px(hx - 2, hy, hD); p.px(hx + 2, hy - 1, hD);
    if (l.hairStyle === 'long') { p.fill(hx - 5, hy + 2, 10, 6, hc); p.fill(hx - 5, hy + 7, 10, 1, hD); p.px(hx, hy + 4, hD); }
    if (l.hairStyle === 'bun') { p.blob(hx, hy - 6, 2, 2, hc); p.px(hx - 1, hy - 7, hL); }
    if (l.hairStyle === 'mohawk') p.fill(hx - 1, hy - 7, 2, 10, hD);
    if (l.hairStyle === 'curly') for (let i = -4; i <= 4; i += 2) p.px(hx + i, hy - 6, hL);
  } else if (side) {
    p.blob(hx - 1, hy - 3, 5, 3, hc);
    p.fill(hx - 5, hy - 3, 4, 5, hc);
    p.fill(hx, hy - 5, 4, 2, hc);
    p.px(hx + 4, hy - 3, hc); // ciuffo
    p.blob(hx - 1, hy - 5, 2, 1, hL);
    p.px(hx - 3, hy - 1, hD); p.px(hx - 4, hy + 1, hD);
    p.px(hx + 1, hy - 1, hc); // basetta
    if (l.hairStyle === 'long') { p.fill(hx - 5, hy + 1, 4, 7, hD); p.fill(hx - 5, hy + 1, 4, 1, hc); p.px(hx - 3, hy + 4, hc); }
    if (l.hairStyle === 'mohawk') { p.fill(hx - 4, hy - 7, 8, 2, hc); p.fill(hx - 4, hy - 7, 8, 1, hL); }
    if (l.hairStyle === 'bun') p.blob(hx - 5, hy - 4, 2, 2, hc);
    if (l.hairStyle === 'curly') for (let i = -5; i <= 3; i += 2) p.px(hx + i, hy - 6, hc);
  } else {
    p.fill(hx - 5, hy - 5, 10, 3, hc);
    p.blob(hx, hy - 4, 5, 2, hc);
    p.fill(hx - 6, hy - 3, 2, 5, hc); p.fill(hx + 4, hy - 3, 2, 5, hc);
    p.fill(hx - 3, hy - 2, 3, 1, hc); p.px(hx + 2, hy - 2, hc); // frangia
    p.blob(hx - 2, hy - 5, 2, 1, hL);
    p.px(hx - 6, hy + 1, hD); p.px(hx + 5, hy + 1, hD); p.px(hx, hy - 3, hD);
    if (l.hairStyle === 'long') { p.fill(hx - 6, hy + 1, 2, 8, hc); p.fill(hx + 4, hy + 1, 2, 8, hD); }
    if (l.hairStyle === 'mohawk') { p.fill(hx - 1, hy - 8, 2, 3, hc); p.px(hx - 1, hy - 8, hL); }
    if (l.hairStyle === 'bun') { p.blob(hx, hy - 7, 2, 2, hc); p.px(hx - 1, hy - 8, hL); }
    if (l.hairStyle === 'curly') for (let i = -5; i <= 4; i += 2) { p.px(hx + i, hy - 6, hc); p.px(hx + i + 1, hy - 6, hL); }
  }

  // ---------- testa da zombie: cranio grande e spigoloso, occhi ad anello, bocca spalancata ----------
  function zombieHead() {
    const sd = l.seed ?? 0;
    const ring = '#e2cf72', pupil = '#1a1210', gum = '#2a0a0a', lip = '#c23a26', tooth = '#e8e0c0';
    // cranio
    p.fill(hx - 5, hy - 6, 11, 13, l.skin);
    p.fill(hx - 6, hy - 5, 13, 11, l.skin);
    p.fill(hx - 4, hy - 5, 4, 2, skinL); p.px(hx - 5, hy - 3, skinL);
    p.fill(hx + (side ? 5 : 4), hy - 4, 2, 10, skinD);
    p.fill(hx - 5, hy + 5, 10, 2, skinD);
    p.px(hx - 6, hy + 4, skinD);
    for (let i = 0; i < 6; i++) p.px(hx - 5 + ((sd * 7 + i * 5) % 10), hy - 4 + ((sd * 3 + i * 4) % 9), i % 2 ? skinD : skinDD);
    // cuoio capelluto: ciuffi radi o una ferita aperta
    if (sd % 2) { p.fill(hx - 5, hy - 6, 6, 2, '#8a2418'); p.fill(hx - 4, hy - 6, 3, 1, '#c84a2e'); p.px(hx + 1, hy - 5, '#8a2418'); }
    else { const hc2 = l.hair; for (let i = -5; i <= 4; i += 2) p.fill(hx + i, hy - 7 + (i % 3 === 0 ? 1 : 0), 1, 2, hc2); }
    if (up) { p.fill(hx - 4, hy - 1, 3, 2, skinDD); p.px(hx + 2, hy + 2, '#8a2418'); return; }
    const eye = (x: number, y: number, big: boolean) => {
      p.fill(x - 2, y - 2, 5, 5, skinDD);                // orbita
      p.fill(x - 1, y - 1, 3, 3, ring);
      if (big) { p.fill(x - 2, y - 1, 1, 3, ring); p.fill(x + 2, y - 1, 1, 3, ring); p.fill(x - 1, y - 2, 3, 1, ring); p.fill(x - 1, y + 2, 3, 1, ring); }
      p.px(x, y, pupil);
    };
    if (side) {
      p.fill(hx - 3, hy - 1, 2, 3, skinD); p.px(hx - 3, hy, skinDD); // orecchio
      eye(hx + 2, hy - 1, true);
      p.fill(hx + 6, hy - 2, 1, 3, ring); p.px(hx + 6, hy - 1, pupil); // secondo occhio di scorcio
      // mascella cadente, bocca spalancata
      p.fill(hx + 1, hy + 3, 6, 5, gum); p.fill(hx + 1, hy + 3, 6, 1, lip); p.fill(hx + 6, hy + 3, 1, 4, lip);
      p.fill(hx + 1, hy + 7, 6, 1, l.skin); p.fill(hx + 1, hy + 8, 5, 1, skinD);
      p.px(hx + 2, hy + 4, tooth); p.px(hx + 4, hy + 4, tooth); p.px(hx + 3, hy + 6, tooth);
      p.px(hx + 4, hy + 6, '#8a1a1a');
    } else {
      const dy2 = sd % 3 === 0 ? 1 : 0;
      eye(hx - 3, hy - 1, true); eye(hx + 3, hy - 1 + dy2, sd % 4 !== 1);
      p.fill(hx - 2, hy + 3, 5, 5, gum); p.fill(hx - 2, hy + 3, 5, 1, lip); p.fill(hx - 2, hy + 7, 5, 1, lip);
      p.px(hx - 1, hy + 4, tooth); p.px(hx + 1, hy + 4, tooth); p.px(hx, hy + 6, '#8a1a1a');
      p.fill(hx - 3, hy + 8, 7, 1, skinD);
    }
  }

  // ---------- viso ----------
  const ey = hy;
  const masked = l.gear === 'gasmask' || l.gear === 'balaclava';
  if (zb) zombieHead();
  if (!up && !masked && !zb) {
    if (zb) {
      const eye = (x: number, y: number, r: number) => {
        p.blob(x, y, r + 1, r, skinDD);
        p.blob(x, y, r, r, '#f6f2dc');
        p.px(x - 1, y - 1, '#ffffff');
        p.px(x, y, '#2a1a14');
      };
      if (side) eye(hx + 3, ey, 1);
      else { eye(hx - 2, ey, 1); eye(hx + 2, ey - ((l.seed ?? 0) % 2), 1); }
      const mx = side ? hx + 2 : hx - 2, my = ey + 3;
      p.fill(mx, my, side ? 3 : 4, 2, '#3a0e0e');
      p.px(mx, my, '#e8e0c0'); p.px(mx + 2, my, '#e8e0c0');
      p.px(mx + 1, my + 2, '#7a1414');
    } else {
      if (side) {
        p.fill(hx + 2, ey, 1, 2, OUT); p.px(hx + 3, ey, '#f4efe4');
        p.fill(hx + 1, ey - 2, 3, 1, hD); // sopracciglio
        p.px(hx + 5, ey + 1, l.skin); p.px(hx + 5, ey + 2, skinD); // naso
        p.fill(hx + 3, ey + 3, 2, 1, shade(l.skin, -0.45)); // bocca
        p.px(hx + 1, ey + 2, '#e8a090');
      } else {
        const eye = (x: number, inner: number) => { p.fill(x, ey, 1, 2, OUT); p.px(x + inner, ey, '#f4efe4'); };
        eye(hx - 3, 1); eye(hx + 2, -1);
        p.fill(hx - 4, ey - 2, 2, 1, hD); p.fill(hx + 2, ey - 2, 2, 1, hD);
        p.px(hx, ey + 1, skinD); p.px(hx - 1, ey + 2, skinD);
        p.fill(hx - 1, ey + 3, 2, 1, shade(l.skin, -0.45));
        p.px(hx - 4, ey + 2, '#e8a090'); p.px(hx + 3, ey + 2, '#e8a090');
      }
    }
    if (l.beard) {
      if (side) { p.fill(hx, hy + 2, 5, 3, hc); p.fill(hx + 3, ey + 3, 2, 1, shade(hc, -0.4)); p.px(hx + 1, hy + 4, hD); }
      else { p.fill(hx - 4, hy + 2, 8, 3, hc); p.fill(hx - 3, hy + 4, 6, 1, hD); p.fill(hx - 1, ey + 3, 2, 1, shade(hc, -0.45)); }
    }
  }

  // ---------- copricapo ----------
  const g = l.gearCol, gD = shade(g, -0.32), gL = shade(g, 0.22), gDD = shade(g, -0.5);
  const helmet = () => {
    p.blob(hx, hy - 4, 6, 4, g);
    p.fill(hx - 6, hy - 4, 12, 2, g);
    p.fill(hx - 6, hy - 2, 12, 1, gD);
    p.fill(hx - 6, hy - 1, 12, 1, gDD);
    p.blob(hx - 2, hy - 5, 2, 1, gL); p.px(hx - 4, hy - 4, gL);
    p.px(hx - 3, hy - 3, gD); p.px(hx + 1, hy - 4, gD); p.px(hx + 3, hy - 2, gD); // telo mimetico
    if (!up) { p.px(hx - 5, hy + 2, '#3a3028'); p.px(hx + 4, hy + 2, '#3a3028'); if (!side) p.px(hx - 5, hy + 3, '#3a3028'); } // cinghia
  };
  switch (l.gear) {
    case 'helmet': helmet(); break;
    case 'riot':
      helmet();
      if (!up) {
        const vx = side ? hx : hx - 5, vw = side ? 6 : 10;
        p.fill(vx, hy + 1, vw, 4, '#7ea4c0'); p.fill(vx, hy + 1, vw, 1, '#c8e4f4'); p.px(vx + 1, hy + 2, '#ffffff'); p.fill(vx, hy + 4, vw, 1, '#4a6a80');
      }
      break;
    case 'cap': case 'police':
      p.blob(hx, hy - 4, 5, 3, g); p.fill(hx - 5, hy - 4, 10, 2, g);
      p.blob(hx - 1, hy - 5, 2, 1, gL);
      p.fill(hx - 5, hy - 2, 10, 1, gD);
      if (side) { p.fill(hx + 2, hy - 2, 5, 1, gD); p.fill(hx + 3, hy - 1, 4, 1, gDD); }
      else if (down) { p.fill(hx - 4, hy - 2, 8, 2, gD); p.fill(hx - 4, hy - 1, 8, 1, gDD); }
      if (l.gear === 'police' && down) { p.fill(hx - 1, hy - 5, 2, 2, '#e3c24a'); p.px(hx - 1, hy - 5, '#fff0a0'); }
      else if (down) p.px(hx, hy - 5, gL);
      break;
    case 'beret':
      p.blob(hx - (side ? 1 : 0), hy - 4, 6, 2, g); p.blob(hx - 2, hy - 5, 3, 1, gL);
      p.fill(hx - 5, hy - 3, 10, 1, gD);
      if (down) p.fill(hx - 4, hy - 5, 2, 2, '#e3c24a');
      break;
    case 'beanie':
      p.blob(hx, hy - 4, 5, 3, g); p.fill(hx - 5, hy - 4, 10, 2, g);
      p.fill(hx - 5, hy - 2, 10, 2, gD);
      for (let i = -5; i <= 4; i += 2) p.px(hx + i, hy - 2, gDD);
      p.blob(hx, hy - 8, 2, 1, gL);
      break;
    case 'bandana':
      p.fill(hx - 5, hy - 4, 10, 2, g); p.fill(hx - 5, hy - 4, 10, 1, gL);
      for (let i = -4; i <= 4; i += 3) p.px(hx + i, hy - 3, '#f0e8d8');
      if (side) { p.fill(hx - 7, hy - 3, 2, 2, g); p.fill(hx - 8, hy - 1, 2, 3, gD); }
      break;
    case 'cowboy':
      p.fill(hx - 8, hy - 3, 16, 2, gD); p.fill(hx - 8, hy - 3, 16, 1, g);
      p.fill(hx - 4, hy - 8, 8, 5, g); p.fill(hx - 4, hy - 8, 8, 1, gL);
      p.px(hx, hy - 8, gD); p.px(hx - 1, hy - 8, gD);
      p.fill(hx - 4, hy - 4, 8, 1, shade(g, -0.5));
      p.px(hx - 8, hy - 2, gDD); p.px(hx + 7, hy - 2, gDD);
      break;
    case 'hardhat':
      p.blob(hx, hy - 3, 5, 4, g); p.fill(hx - 6, hy - 1, 12, 2, gD); p.fill(hx - 6, hy - 1, 12, 1, g);
      p.fill(hx - 1, hy - 7, 2, 6, gL); p.blob(hx - 3, hy - 5, 1, 1, gL);
      break;
    case 'nurse':
      p.fill(hx - 4, hy - 7, 8, 3, '#f1f0ea'); p.fill(hx - 4, hy - 5, 8, 1, '#c8c4b8');
      p.fill(hx - 1, hy - 7, 2, 3, '#c22'); p.fill(hx - 2, hy - 6, 4, 1, '#c22');
      break;
    case 'crown':
      p.fill(hx - 4, hy - 6, 8, 2, '#e3c24a'); p.fill(hx - 4, hy - 6, 8, 1, '#fff0a0');
      for (let i = -4; i <= 3; i += 3) p.fill(hx + i, hy - 8, 1, 2, '#e3c24a');
      p.px(hx - 2, hy - 5, '#d83a3a'); p.px(hx + 1, hy - 5, '#3a7ad8');
      break;
    case 'goggles':
      p.fill(hx - 5, hy - 3, 10, 1, '#3a3028');
      if (!up) {
        const lens = (x: number) => { p.fill(x - 1, hy - 4, 3, 2, '#8a6a2a'); p.px(x, hy - 4, '#e8c860'); p.px(x - 1, hy - 4, '#fff8d0'); };
        if (side) lens(hx + 3); else { lens(hx - 2); lens(hx + 2); }
      }
      break;
    case 'hood':
      p.blob(hx, hy, 6, 6, g); p.blob(hx - 2, hy - 3, 2, 2, gL);
      p.fill(hx - 6, hy + 3, 12, 2, gD);
      if (!up) {
        const fx = side ? hx : hx - 4, fw = side ? 6 : 8;
        p.fill(fx, hy - 2, fw, 6, l.skin); p.fill(fx, hy - 2, fw, 1, skinDD);
        if (side) { p.fill(hx + 2, ey, 1, 2, OUT); }
        else { p.fill(hx - 3, ey, 1, 2, OUT); p.fill(hx + 2, ey, 1, 2, OUT); }
      }
      break;
    case 'balaclava':
      p.blob(hx, hy, 5, 5, g); p.fill(hx - 5, hy - 2, 10, 4, g); p.blob(hx - 2, hy - 3, 2, 1, gL);
      if (!up) {
        if (side) { p.fill(hx + 1, ey - 1, 4, 3, l.skin); p.fill(hx + 2, ey, 1, 2, OUT); }
        else { p.fill(hx - 4, ey - 1, 8, 3, l.skin); p.fill(hx - 3, ey, 1, 2, OUT); p.fill(hx + 2, ey, 1, 2, OUT); }
      }
      break;
    case 'gasmask': {
      helmet();
      const lens = l.lens ?? '#e0302a', lensL = shade(lens, 0.5), rub = '#2e2e32', rubL = '#4a4a50';
      if (down) {
        p.blob(hx, hy + 2, 4, 3, rub); p.fill(hx - 5, hy + 1, 10, 3, rub);
        p.fill(hx - 5, hy + 1, 10, 1, rubL);
        const ln = (x: number) => { p.fill(x - 1, hy + 1, 3, 2, '#1a1a1e'); p.fill(x - 1, hy + 1, 2, 2, lens); p.px(x - 1, hy + 1, lensL); };
        ln(hx - 2); ln(hx + 2);
        p.fill(hx - 1, hy + 4, 2, 3, '#55555c'); p.fill(hx - 1, hy + 4, 2, 1, '#7a7a82'); p.px(hx - 1, hy + 6, '#2a2a2e');
      } else if (side) {
        p.fill(hx, hy, 5, 5, rub); p.fill(hx, hy, 5, 1, rubL);
        p.fill(hx + 2, hy + 1, 2, 2, lens); p.px(hx + 2, hy + 1, lensL);
        p.fill(hx + 4, hy + 3, 3, 3, '#55555c'); p.fill(hx + 4, hy + 3, 3, 1, '#7a7a82'); p.px(hx + 6, hy + 5, '#2a2a2e');
        p.fill(hx - 3, hy + 1, 3, 1, rub);
      } else {
        p.fill(hx - 5, hy + 1, 10, 1, rub);
      }
      break;
    }
  }

  p.x.setTransform(1, 0, 0, 1, 0, 0);
  p.soften(0.14);
  p.selout(OUT, 0.38);
  return p.c;
}

// ---- Armi in mano (vista di lato, canna verso destra) ----
export type WeaponArt = 'fists' | 'bat' | 'machete' | 'axe' | 'pistol' | 'revolver' | 'shotgun' | 'smg' | 'rifle' | 'sniper' | 'pipe' | 'device';

const wcache = new Map<WeaponArt, Canvas>();
export function weaponSprite(w: WeaponArt): Canvas {
  const hit = wcache.get(w);
  if (hit) return hit;
  const p = new Painter(20, 8);
  const metal = '#5b6068', metalL = '#8d939b', dark = '#2a2b30', wood = '#7a4f2a', woodL = '#9b6a3b';
  switch (w) {
    case 'fists': break;
    case 'bat':
      p.fill(1, 4, 4, 1, '#3a2a1e');
      p.fill(5, 3, 6, 2, woodL);
      p.fill(11, 2, 6, 3, woodL);
      p.fill(11, 2, 6, 1, '#c08c55');
      for (let i = 0; i < 3; i++) p.px(12 + i * 2, 1, '#9aa0a8'); // chiodi
      break;
    case 'pipe':
      p.fill(1, 3, 15, 2, metal);
      p.fill(1, 3, 15, 1, metalL);
      p.fill(14, 2, 3, 4, dark);
      break;
    case 'machete':
      p.fill(1, 4, 4, 2, '#3a2a1e');
      p.fill(5, 3, 10, 2, '#b8bec6');
      p.fill(5, 3, 10, 1, '#e8eef4');
      p.fill(14, 3, 2, 3, '#b8bec6');
      break;
    case 'axe':
      p.fill(1, 4, 13, 1, woodL);
      p.fill(1, 5, 13, 1, wood);
      p.fill(12, 1, 4, 6, '#c23a2a');
      p.fill(15, 1, 2, 6, '#d8dde3');
      break;
    case 'pistol':
      p.fill(4, 3, 7, 2, dark);
      p.fill(4, 3, 7, 1, metal);
      p.fill(4, 5, 2, 2, '#3a2f28');
      break;
    case 'revolver':
      p.fill(3, 3, 9, 2, metal);
      p.fill(5, 2, 3, 3, metalL);
      p.fill(3, 5, 2, 2, wood);
      break;
    case 'shotgun':
      p.fill(0, 4, 5, 2, wood);
      p.fill(5, 3, 11, 2, dark);
      p.fill(5, 3, 11, 1, metal);
      p.fill(8, 5, 4, 1, woodL);
      break;
    case 'smg':
      p.fill(2, 3, 10, 3, dark);
      p.fill(2, 3, 10, 1, metal);
      p.fill(6, 6, 2, 2, dark);
      p.fill(12, 4, 2, 1, dark);
      break;
    case 'rifle':
      p.fill(0, 4, 4, 2, '#3c3a33');
      p.fill(4, 3, 12, 2, '#3c3a33');
      p.fill(4, 3, 12, 1, '#5e5b50');
      p.fill(8, 5, 2, 2, '#3c3a33');
      p.fill(16, 3, 3, 1, dark);
      break;
    case 'sniper':
      p.fill(0, 4, 4, 2, '#4a5a3a');
      p.fill(4, 4, 15, 1, dark);
      p.fill(4, 3, 9, 1, '#4a5a3a');
      p.fill(7, 1, 5, 2, '#25262a');
      p.px(11, 1, '#7ad0ff');
      break;
    case 'device':
      p.fill(4, 2, 6, 5, '#30343c');
      p.fill(5, 3, 4, 2, '#3ef0c0');
      p.fill(9, 1, 1, 2, metalL);
      break;
  }
  if (w !== 'fists') p.outline(OUT);
  wcache.set(w, p.c);
  return p.c;
}

// ---- Ritratti (testa ingrandita, per i dialoghi e le schede) ----
const pcache = new Map<string, string>();
export function portraitURL(look: Look): string {
  const key = JSON.stringify(look);
  const hit = pcache.get(key);
  if (hit) return hit;
  const spr = charSprites(look).down[0];
  const p = new Painter(20, 20);
  p.x.drawImage(spr, -2, 0);
  const url = p.c.toDataURL();
  pcache.set(key, url);
  return url;
}
