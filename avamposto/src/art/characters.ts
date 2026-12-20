// Personaggi chibi in pixel art (testa grande, corpo piccolo), disegnati via codice.
// Tre viste: di lato (specchiata per la sinistra), di fronte e di spalle; 4 pose di camminata.

import { Painter, shade, silhouette, type Canvas } from './pix';
import { mulberry32 } from '../core/util';

export type HeadGear =
  | 'none' | 'helmet' | 'cap' | 'beret' | 'bandana' | 'cowboy' | 'gasmask' | 'hood' | 'hardhat'
  | 'police' | 'balaclava' | 'beanie' | 'nurse' | 'goggles' | 'riot' | 'crown';

export type HairStyle = 'short' | 'long' | 'bald' | 'mohawk' | 'bun' | 'curly';
export type Body = 'normal' | 'fat' | 'slim';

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
  beard?: boolean;
  blood?: number; // 0..1 macchie di sangue
  seed?: number;
  lens?: string; // colore delle lenti della maschera
  scarf?: string;
}

export const W = 28, H = 34;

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
 * Personaggio chibi 28x34: testa grande (16x14) ombreggiata, busto corto con pieghe,
 * stivali con suola. Vista di lato guarda a destra; il renderer la specchia.
 */
function paint(l: Look, view: 'side' | 'down' | 'up', f: number): Canvas {
  const p = new Painter(W, H);
  const rnd = mulberry32((l.seed ?? 7) * 31 + f);
  const fat = l.body === 'fat';
  const slim = l.body === 'slim';
  const side = view === 'side', down = view === 'down', up = view === 'up';
  const zb = !!l.zombie;
  // ---- ciclo del passo (natural-motion: appoggio basso, passaggio alto, braccia opposte, testa in ritardo) ----
  const moving = f < 8;
  const ph = (f / 8) * Math.PI * 2;
  const ca = moving ? Math.cos(ph) : 0, sa = moving ? Math.sin(ph) : 0;
  const offA = Math.round(ca * (side ? 3 : 1)), offB = -offA;                 // avanti/indietro delle gambe
  let liftA = moving ? Math.round(Math.max(0, -sa) * 2) : 0;                   // gamba in volo
  let liftB = moving ? Math.round(Math.max(0, sa) * 2) : 0;
  if (zb) liftB = 0;                                                             // lo zombie trascina una gamba
  if (zb) liftA = Math.min(liftA, 1);
  const bodyY = moving ? -Math.round(Math.abs(sa)) + (zb && ca < -0.7 ? 1 : 0) : (f === 9 ? 1 : 0);
  const headY = moving ? -Math.round(Math.abs(Math.sin(ph - 0.8))) : (f === 9 ? 1 : 0);
  const headX = zb && moving ? Math.round(Math.sin(ph) * 1) : 0;               // ciondola
  const armA = moving ? Math.round(-ca * 2) : 0;                                 // braccia in opposizione
  const st = armA;
  const shoes = l.shoes ?? '#3a2e24';
  const pantsD = shade(l.pants, -0.28), pantsL = shade(l.pants, 0.14);
  const shirtD = shade(l.shirt, -0.3), shirtL = shade(l.shirt, 0.18), shirtDD = shade(l.shirt, -0.45);
  const skinD = shade(l.skin, -0.2), skinDD = shade(l.skin, -0.38), skinL = shade(l.skin, 0.16);

  // ---------- gambe e stivali ----------
  const boot = (x: number, y: number, w: number, dark: boolean) => {
    const c = dark ? shade(shoes, -0.2) : shoes;
    p.fill(x, y, w, 3, c);
    p.fill(x, y, w, 1, shade(c, 0.22));
    p.fill(x, y + 3, w, 1, '#16120e'); // suola
    if (!zb) p.px(x + 1, y + 1, shade(c, 0.35)); // lacci
  };
  if (side) {
    // falcata: gamba dietro più scura, quella in volo si accorcia
    const bx = 12 + offB, fx = 12 + offA;
    const leg = (x: number, lift: number, dark: boolean) => {
      p.fill(x, 26, 4, 4 - lift, dark ? pantsD : l.pants);
      if (!dark) p.fill(x + 1, 26, 1, 3 - lift, pantsL);
      boot(x - (dark ? 1 : 0), 30 - lift, 6, dark);
    };
    leg(bx, liftB, true);
    leg(fx, liftA, false);
  } else {
    const ly = -liftA, ry = -liftB;
    const lx = fat ? 8 : 9, rx = fat ? 16 : 15;
    // la gamba che avanza verso chi guarda scende di un pixel
    const ldy = down ? Math.max(0, offA) : Math.max(0, offB), rdy = down ? Math.max(0, offB) : Math.max(0, offA);
    p.fill(lx, 26 + ly, 4, 4 + ldy, l.pants); p.fill(lx, 26 + ly, 1, 4 + ldy, pantsL);
    p.fill(rx, 26 + ry, 4, 4 + rdy, up ? l.pants : pantsD);
    p.px(lx + 1, 28 + ly, pantsD); p.px(rx + 2, 28 + ry, shade(pantsD, -0.1)); // ginocchia
    boot(lx - 1, 30 + ly + ldy, 5, false); boot(rx, 30 + ry + rdy, 5, true);
  }
  p.x.setTransform(1, 0, 0, 1, 0, bodyY);
  // braccio dietro (vista di lato): oscilla opposto alla gamba davanti
  if (side && !zb) { p.fill(12 - armA, 18, 3, 5, shirtDD); p.fill(12 - armA, 23, 3, 2, skinD); }

  // ---------- busto ----------
  const tw = fat ? 16 : slim ? 10 : 12;
  const tx = 14 - tw / 2;
  const ty = 16, th = fat ? 11 : 10;
  p.fill(tx + 1, ty, tw - 2, th, l.shirt);
  p.fill(tx, ty + 1, tw, th - 1, l.shirt);
  if (fat) { p.fill(tx - 1, ty + 3, tw + 2, th - 5, l.shirt); p.blob(14, ty + th - 4, 6, 3, shirtL); }
  // luce a sinistra, ombra a destra, pieghe
  p.fill(tx, ty + 1, 1, th - 2, shirtL);
  p.fill(tx + tw - 2, ty + 1, 2, th - 1, shirtD);
  if (!side) { p.px(tx + 3, ty + 5, shirtD); p.px(tx + 4, ty + 6, shirtD); p.px(tx + tw - 4, ty + 4, shirtDD); }
  else p.fill(tx, ty + 1, 3, th - 1, shirtD);
  // colletto
  if (down) { p.fill(13, ty, 2, 2, l.skin); p.px(12, ty, shirtL); p.px(15, ty, shirtL); }
  // gilet tattico con tasche
  if (l.vest) {
    const v = l.vest, vD = shade(v, -0.3), vL = shade(v, 0.2);
    p.fill(tx + 1, ty + 1, tw - 2, th - 3, v);
    p.fill(tx + 1, ty + 1, tw - 2, 1, vL);
    if (down) {
      p.fill(13, ty + 1, 2, th - 3, vD); // zip
      p.fill(tx + 2, ty + 5, 3, 3, vD); p.fill(tx + 2, ty + 5, 3, 1, vL);
      p.fill(tx + tw - 5, ty + 5, 3, 3, vD); p.fill(tx + tw - 5, ty + 5, 3, 1, vL);
    } else if (side) {
      p.fill(tx + 3, ty + 4, 4, 3, vD); p.fill(tx + 3, ty + 4, 4, 1, vL);
    } else {
      p.fill(tx + 2, ty + 2, tw - 4, 1, vD); p.fill(tx + 3, ty + 4, tw - 6, 3, vD);
    }
  }
  if (l.scarf) { p.fill(tx + 1, ty, tw - 2, 3, l.scarf); p.fill(tx + 1, ty + 2, tw - 2, 1, shade(l.scarf, -0.3)); if (down) p.fill(tx + 2, ty + 3, 2, 3, l.scarf); }
  // cintura con fibbia
  const belt = shade(l.pants, -0.45);
  p.fill(tx, ty + th - 2, tw, 2, belt);
  if (down) { p.fill(13, ty + th - 2, 2, 2, '#c9a64a'); p.px(13, ty + th - 2, '#f0d878'); }
  if (side) p.fill(tx + tw - 4, ty + th - 2, 2, 2, '#5a4a32');
  // sangue e strappi
  if (l.blood) {
    const n = Math.round(l.blood * 4);
    for (let i = 0; i < n; i++) { const bx = tx + 1 + Math.floor(rnd() * (tw - 3)), by = ty + 1 + Math.floor(rnd() * (th - 3)); p.px(bx, by, '#8a1a1a'); p.px(bx + 1, by, '#6a1010'); p.px(bx, by + 1, '#5f1010'); }
  }
  if (zb) {
    for (let i = 0; i < 3; i++) { const hx0 = tx + 1 + Math.floor(rnd() * (tw - 3)), hy0 = ty + 2 + Math.floor(rnd() * (th - 4)); p.px(hx0, hy0, skinD); p.px(hx0 + 1, hy0, skinDD); }
    p.px(tx + 1, ty + th - 1, l.shirt); p.px(tx + tw - 3, ty + th, l.shirt); // orli sfilacciati
  }

  // ---------- braccia ----------
  const hand = (x: number, y: number) => { p.fill(x, y, 3, 3, l.skin); p.px(x, y, skinL); p.px(x + 2, y + 2, skinD); };
  if (side) {
    if (zb) {
      // braccia tese in avanti, la mano dietro un po' più in basso
      p.fill(14, 18 + (sa > 0 ? 1 : 0), 9, 3, shirtD); hand(23, 18 + (sa > 0 ? 1 : 0));
      p.fill(15, 20, 8, 3, l.shirt); p.fill(15, 20, 8, 1, shirtL); hand(23, 20);
      p.px(25, 21, skinDD);
    } else {
      // braccio che regge l'arma
      p.fill(14, 19, 5, 3, l.shirt); p.fill(14, 19, 5, 1, shirtL);
      p.fill(18, 20, 2, 2, shirtD);
      hand(19, 21);
    }
  } else {
    const ay = zb ? 0 : st;
    const ax1 = tx - 3, ax2 = tx + tw;
    p.fill(ax1, ty + 1 + ay, 3, 6, l.shirt); p.fill(ax1, ty + 1 + ay, 1, 6, shirtL); p.fill(ax1, ty + 6 + ay, 3, 1, shirtD);
    p.fill(ax2, ty + 1 - ay, 3, 6, shirtD); p.fill(ax2 + 2, ty + 1 - ay, 1, 6, shirtDD);
    if (zb && down) {
      // mani protese verso chi guarda
      hand(ax1 + 1, ty + 6); hand(ax2 - 1, ty + 6);
      p.px(ax1 + 2, ty + 9, skinDD); p.px(ax2, ty + 9, skinDD);
    } else { hand(ax1, ty + 7 + ay); hand(ax2, ty + 7 - ay); }
  }

  // ---------- testa (segue il corpo con un attimo di ritardo) ----------
  p.x.setTransform(1, 0, 0, 1, headX, headY);
  const hx = side ? 15 : 14, hy = 10;
  const hxx = hx;
  // collo
  p.fill(hx - 2, 15, 4, 2, skinD);
  // forma: ombra, base, luce (testa leggermente squadrata come nei chibi)
  p.blob(hxx + 1, hy + 1, 8, 7, skinD);
  p.blob(hxx, hy, 8, 7, l.skin);
  p.fill(hxx - 7, hy - 2, 14, 6, l.skin);
  p.blob(hxx - 2, hy - 3, 4, 3, skinL);
  p.fill(hxx - 6, hy + 5, 12, 1, skinD);
  p.fill(hxx + 6, hy - 2, 2, 7, skinD);
  if (zb) {
    // pelle marcia: chiazze, crepe, una ferita
    for (let i = 0; i < 6; i++) p.px(hxx - 6 + Math.floor(rnd() * 12), hy - 4 + Math.floor(rnd() * 9), rnd() < 0.5 ? skinD : skinDD);
    if (((l.seed ?? 0) + 1) % 3 === 0) { p.fill(hxx - 5, hy - 5, 3, 2, '#c8b8a0'); p.px(hxx - 4, hy - 5, '#8a1a1a'); }
    else { p.px(hxx + 3, hy - 5, '#7a1414'); p.px(hxx + 4, hy - 4, '#7a1414'); p.px(hxx + 4, hy - 5, '#a82a1a'); }
  }
  if (side) { p.fill(hx - 3, hy, 2, 3, skinD); p.px(hx - 3, hy + 1, skinDD); } // orecchio

  // ---------- capelli ----------
  const hc = l.hair, hD = shade(hc, -0.3), hL = shade(hc, 0.22);
  if (l.hairStyle === 'bald') { if (!up) p.px(hxx - 3, hy - 5, shade(l.skin, 0.35)); }
  else if (up) {
    p.blob(hxx, hy - 1, 8, 7, hc);
    p.fill(hxx - 7, hy - 1, 14, 5, hc);
    p.blob(hxx - 2, hy - 4, 3, 2, hL);
    for (let i = -6; i <= 6; i += 3) p.px(hxx + i, hy + 4, hD);
    if (l.hairStyle === 'long') { p.fill(hxx - 7, hy + 3, 14, 6, hc); p.fill(hxx - 7, hy + 8, 14, 1, hD); }
    if (l.hairStyle === 'bun') { p.blob(hxx, hy - 7, 3, 2, hc); p.px(hxx - 1, hy - 8, hL); }
    if (l.hairStyle === 'mohawk') p.fill(hxx - 1, hy - 9, 3, 12, hD);
  } else if (side) {
    p.blob(hx - 1, hy - 4, 7, 4, hc);
    p.fill(hx - 8, hy - 4, 6, 7, hc);
    p.fill(hx + 1, hy - 6, 7, 2, hc);
    p.px(hx + 6, hy - 4, hc); p.px(hx + 5, hy - 3, hc); // ciuffo sulla fronte
    p.blob(hx - 2, hy - 6, 3, 1, hL);
    if (l.hairStyle === 'long') { p.fill(hx - 8, hy + 2, 5, 7, hD); p.fill(hx - 8, hy + 2, 5, 1, hc); }
    if (l.hairStyle === 'mohawk') { p.fill(hx - 6, hy - 9, 10, 3, hc); p.fill(hx - 6, hy - 9, 10, 1, hL); }
    if (l.hairStyle === 'bun') p.blob(hx - 7, hy - 6, 3, 3, hc);
    if (l.hairStyle === 'curly') for (let i = -7; i <= 5; i += 2) p.px(hx + i, hy - 8, hc);
  } else {
    p.fill(hxx - 7, hy - 7, 14, 4, hc);
    p.blob(hxx, hy - 5, 8, 3, hc);
    p.fill(hxx - 8, hy - 4, 3, 6, hc); p.fill(hxx + 5, hy - 4, 3, 6, hc);
    p.fill(hxx - 4, hy - 3, 3, 1, hc); p.px(hxx + 2, hy - 3, hc); // frangia
    p.blob(hxx - 2, hy - 6, 3, 1, hL);
    p.px(hxx - 8, hy + 1, hD); p.px(hxx + 7, hy + 1, hD);
    if (l.hairStyle === 'long') { p.fill(hxx - 8, hy + 1, 3, 9, hc); p.fill(hxx + 5, hy + 1, 3, 9, hD); }
    if (l.hairStyle === 'mohawk') { p.fill(hxx - 1, hy - 10, 3, 4, hc); p.px(hxx, hy - 10, hL); }
    if (l.hairStyle === 'bun') { p.blob(hxx, hy - 9, 3, 2, hc); p.px(hxx - 1, hy - 10, hL); }
    if (l.hairStyle === 'curly') for (let i = -7; i <= 6; i += 2) { p.px(hxx + i, hy - 8, hc); p.px(hxx + i + 1, hy - 8, hL); }
  }

  // ---------- viso ----------
  const ey = hy;
  const masked = l.gear === 'gasmask' || l.gear === 'balaclava';
  if (!up && !masked) {
    if (zb) {
      // grandi occhi tondi bianchi e vitrei, orbite scure
      const eye = (x: number, y: number, r: number) => {
        p.blob(x, y, r + 1, r + 1, skinDD);
        p.blob(x, y, r, r, '#f6f2dc');
        p.px(x - 1, y - 1, '#ffffff');
        p.px(x + (side ? 1 : 0), y + 1, '#2a1a14');
      };
      if (side) { eye(hx + 4, ey, 2); }
      else { eye(hxx - 3, ey, 2); eye(hxx + 4, ey - ((l.seed ?? 0) % 2), (l.seed ?? 0) % 3 === 0 ? 1 : 2); }
      // bocca aperta con denti storti
      const mx = side ? hx + 3 : hxx - 2, my = ey + 4;
      p.fill(mx, my, side ? 4 : 5, 2, '#3a0e0e');
      p.px(mx, my, '#e8e0c0'); p.px(mx + 2, my, '#e8e0c0'); if (!side) p.px(mx + 4, my, '#e8e0c0');
      p.px(mx + 1, my + 2, '#7a1414');
    } else {
      const iris = OUT;
      const eye = (x: number) => { p.fill(x, ey, 2, 3, iris); p.px(x, ey, '#ffffff'); };
      if (side) {
        eye(hx + 4);
        p.fill(hx + 3, ey - 2, 3, 1, hD); // sopracciglio
        p.px(hx + 8, ey + 2, skinD); // naso
        p.fill(hx + 5, ey + 4, 2, 1, shade(l.skin, -0.45));
        p.px(hx + 2, ey + 3, '#e89a8a');
      } else {
        eye(hxx - 4); eye(hxx + 3);
        p.fill(hxx - 5, ey - 2, 3, 1, hD); p.fill(hxx + 3, ey - 2, 3, 1, hD);
        p.px(hxx, ey + 3, skinD);
        p.fill(hxx - 1, ey + 4, 3, 1, shade(l.skin, -0.45));
        p.px(hxx - 6, ey + 3, '#e89a8a'); p.px(hxx + 6, ey + 3, '#e89a8a'); // guance
      }
    }
    if (l.beard) {
      if (side) { p.fill(hx, hy + 2, 8, 4, hc); p.fill(hx + 4, ey + 4, 3, 1, shade(hc, -0.4)); p.px(hx + 1, hy + 5, hD); }
      else { p.fill(hxx - 6, hy + 2, 12, 4, hc); p.fill(hxx - 4, hy + 5, 8, 1, hD); p.fill(hxx - 1, ey + 4, 3, 1, shade(hc, -0.45)); }
    }
  }

  // ---------- copricapo ----------
  const g = l.gearCol, gD = shade(g, -0.32), gL = shade(g, 0.22), gDD = shade(g, -0.5);
  const helmet = (rimCol = gD) => {
    p.blob(hxx, hy - 5, 9, 6, g);
    p.fill(hxx - 9, hy - 5, 18, 3, g);
    p.fill(hxx - 9, hy - 2, 18, 2, rimCol);
    p.fill(hxx - 9, hy - 1, 18, 1, gDD);
    p.blob(hxx - 3, hy - 7, 3, 1, gL); p.px(hxx - 5, hy - 6, gL);
    for (let i = -6; i <= 6; i += 4) p.px(hxx + i, hy - 5, gD); // telo mimetico
    if (!up) { p.px(hxx - 8, hy + 1, '#3a3028'); p.px(hxx + 7, hy + 1, '#3a3028'); } // cinghia
  };
  switch (l.gear) {
    case 'helmet': helmet(); break;
    case 'riot':
      helmet();
      if (!up) {
        const vx = side ? hx + 1 : hxx - 7, vw = side ? 8 : 14;
        p.fill(vx, hy, vw, 5, '#7ea4c0'); p.fill(vx, hy, vw, 1, '#c8e4f4'); p.px(vx + 2, hy + 1, '#ffffff'); p.fill(vx, hy + 4, vw, 1, '#4a6a80');
      }
      break;
    case 'cap': case 'police':
      p.blob(hxx, hy - 5, 8, 4, g); p.fill(hxx - 8, hy - 5, 16, 3, g);
      p.blob(hxx - 2, hy - 7, 3, 1, gL);
      p.fill(hxx - 8, hy - 3, 16, 1, gD);
      if (side) { p.fill(hx + 4, hy - 3, 6, 2, gD); p.fill(hx + 4, hy - 2, 6, 1, gDD); }
      else if (down) { p.fill(hxx - 6, hy - 3, 12, 2, gD); p.fill(hxx - 6, hy - 2, 12, 1, gDD); }
      if (l.gear === 'police' && down) { p.fill(hxx - 1, hy - 6, 2, 2, '#e3c24a'); p.px(hxx - 1, hy - 6, '#fff0a0'); }
      else if (down) p.px(hxx, hy - 6, gL);
      break;
    case 'beret':
      p.blob(hxx - (side ? 1 : 0), hy - 6, 8, 3, g); p.blob(hxx - 2, hy - 7, 4, 1, gL);
      p.fill(hxx - 7, hy - 4, 14, 1, gD);
      if (down) { p.fill(hxx - 5, hy - 6, 2, 2, '#e3c24a'); }
      break;
    case 'beanie':
      p.blob(hxx, hy - 5, 8, 4, g); p.fill(hxx - 8, hy - 5, 16, 2, g);
      p.fill(hxx - 8, hy - 3, 16, 2, gD);
      for (let i = -7; i <= 7; i += 2) p.px(hxx + i, hy - 3, gDD);
      p.blob(hxx, hy - 10, 2, 1, gL);
      break;
    case 'bandana':
      p.fill(hxx - 8, hy - 5, 16, 3, g); p.fill(hxx - 8, hy - 5, 16, 1, gL);
      for (let i = -6; i <= 6; i += 3) p.px(hxx + i, hy - 4, '#f0e8d8');
      if (side) { p.fill(hx - 10, hy - 4, 3, 2, g); p.fill(hx - 11, hy - 2, 2, 3, gD); }
      break;
    case 'cowboy':
      p.fill(hxx - 11, hy - 4, 22, 2, gD); p.fill(hxx - 11, hy - 4, 22, 1, g);
      p.fill(hxx - 6, hy - 10, 12, 6, g); p.fill(hxx - 6, hy - 10, 12, 1, gL);
      p.px(hxx, hy - 10, gD); p.px(hxx - 1, hy - 10, gD);
      p.fill(hxx - 6, hy - 5, 12, 1, shade(g, -0.5));
      p.fill(hxx - 11, hy - 2, 3, 1, gDD); p.fill(hxx + 8, hy - 2, 3, 1, gDD);
      break;
    case 'hardhat':
      p.blob(hxx, hy - 4, 8, 5, g); p.fill(hxx - 9, hy - 1, 18, 2, gD); p.fill(hxx - 9, hy - 1, 18, 1, g);
      p.fill(hxx - 1, hy - 9, 3, 7, gL); p.blob(hxx - 4, hy - 6, 2, 1, gL);
      break;
    case 'nurse':
      p.fill(hxx - 5, hy - 9, 10, 4, '#f1f0ea'); p.fill(hxx - 5, hy - 6, 10, 1, '#c8c4b8');
      p.fill(hxx - 1, hy - 9, 2, 4, '#c22'); p.fill(hxx - 2, hy - 8, 4, 2, '#c22');
      break;
    case 'crown':
      p.fill(hxx - 6, hy - 8, 12, 3, '#e3c24a'); p.fill(hxx - 6, hy - 8, 12, 1, '#fff0a0');
      for (let i = -6; i <= 5; i += 3) p.fill(hxx + i, hy - 11, 2, 3, '#e3c24a');
      p.px(hxx - 3, hy - 7, '#d83a3a'); p.px(hxx + 2, hy - 7, '#3a7ad8');
      break;
    case 'goggles':
      p.fill(hxx - 8, hy - 4, 16, 2, '#3a3028');
      if (!up) {
        const lens = (x: number) => { p.blob(x, hy - 4, 2, 2, '#8a6a2a'); p.blob(x, hy - 4, 1, 1, '#e8c860'); p.px(x - 1, hy - 5, '#fff8d0'); };
        if (side) lens(hx + 4); else { lens(hxx - 3); lens(hxx + 3); }
      }
      break;
    case 'hood':
      p.blob(hxx, hy - 1, 9, 8, g); p.blob(hxx - 3, hy - 5, 3, 2, gL);
      p.fill(hxx - 9, hy + 3, 18, 3, gD);
      if (!up) {
        const fx = side ? hx + 1 : hxx - 6, fw = side ? 8 : 12;
        p.fill(fx, hy - 3, fw, 8, l.skin); p.fill(fx, hy - 3, fw, 2, skinDD);
        if (side) { p.fill(hx + 4, ey, 2, 3, OUT); p.px(hx + 4, ey, '#fff'); }
        else { p.fill(hxx - 4, ey, 2, 3, OUT); p.fill(hxx + 3, ey, 2, 3, OUT); p.px(hxx - 4, ey, '#fff'); p.px(hxx + 3, ey, '#fff'); }
      }
      break;
    case 'balaclava':
      p.blob(hxx, hy, 8, 7, g); p.fill(hxx - 7, hy - 3, 14, 6, g); p.blob(hxx - 3, hy - 4, 3, 2, gL);
      if (!up) {
        if (side) { p.fill(hx + 2, ey - 1, 6, 4, l.skin); p.fill(hx + 4, ey, 2, 3, OUT); p.px(hx + 4, ey, '#fff'); }
        else { p.fill(hxx - 6, ey - 1, 12, 4, l.skin); p.fill(hxx - 4, ey, 2, 3, OUT); p.fill(hxx + 3, ey, 2, 3, OUT); p.px(hxx - 4, ey, '#fff'); p.px(hxx + 3, ey, '#fff'); }
      }
      break;
    case 'gasmask': {
      // elmetto + maschera antigas con lenti rosse e filtro
      helmet();
      const lens = l.lens ?? '#e0302a', lensL = shade(lens, 0.5), rub = '#2e2e32', rubL = '#4a4a50';
      if (down) {
        p.blob(hxx, hy + 2, 7, 4, rub); p.fill(hxx - 7, hy, 14, 4, rub);
        p.fill(hxx - 7, hy, 14, 1, rubL);
        const ln = (x: number) => { p.blob(x, hy + 1, 2, 2, '#1a1a1e'); p.blob(x, hy + 1, 2, 1, lens); p.px(x - 1, hy, lensL); p.px(x, hy, lensL); };
        ln(hxx - 3); ln(hxx + 3);
        p.fill(hxx - 2, hy + 4, 4, 4, '#55555c'); p.fill(hxx - 2, hy + 4, 4, 1, '#7a7a82');
        p.fill(hxx - 1, hy + 6, 2, 1, '#2a2a2e'); p.px(hxx - 2, hy + 7, '#3a3a3e');
      } else if (side) {
        p.fill(hx + 1, hy - 1, 7, 6, rub); p.fill(hx + 1, hy - 1, 7, 1, rubL);
        p.blob(hx + 4, hy + 1, 2, 2, '#1a1a1e'); p.blob(hx + 4, hy + 1, 2, 1, lens); p.px(hx + 3, hy, lensL);
        p.fill(hx + 6, hy + 3, 4, 4, '#55555c'); p.fill(hx + 6, hy + 3, 4, 1, '#7a7a82'); p.px(hx + 9, hy + 5, '#2a2a2e');
        p.fill(hx - 3, hy + 1, 4, 1, rub); // cinghia
      } else {
        p.fill(hxx - 7, hy + 1, 14, 1, rub);
      }
      break;
    }
  }

  p.x.setTransform(1, 0, 0, 1, 0, 0);
  p.outline(OUT);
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
  const p = new Painter(26, 24);
  p.x.drawImage(spr, -1, 0);
  const url = p.c.toDataURL();
  pcache.set(key, url);
  return url;
}
