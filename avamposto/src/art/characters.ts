// Personaggi in pixel art con proporzioni bilanciate, disegnati via codice.
// Tre viste: di lato (specchiata per la sinistra), di fronte e di spalle; 4 pose di camminata.

import { Painter, shade, silhouette, makeCanvas, type Canvas } from './pix';
import { mulberry32, hash2 } from '../core/util';

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export type HeadGear =
  | 'none' | 'helmet' | 'cap' | 'beret' | 'bandana' | 'cowboy' | 'gasmask' | 'hood' | 'hardhat'
  | 'police' | 'balaclava' | 'beanie' | 'nurse' | 'goggles' | 'riot' | 'crown';

export type HairStyle = 'short' | 'long' | 'bald' | 'mohawk' | 'bun' | 'curly';
/** Divisa/abbigliamento: decide i pezzi e i dettagli disegnati sul corpo. */
export type Outfit = 'civile' | 'soldato' | 'polizia' | 'celere' | 'pompiere' | 'medico' | 'detenuto' | 'operaio' | 'completo' | 'cuoco' | 'motociclista' | 'sportivo' | 'cacciatore' | 'vestito';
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
  outfit?: Outfit;
  beard?: boolean;
  blood?: number; // 0..1 macchie di sangue
  seed?: number;
  lens?: string; // colore delle lenti della maschera
  scarf?: string;
  /** personaggio ricavato da un modello 3D convertito in pixel art (public/models) */
  model?: ModelName;
}

export type ModelName = 'zombie' | 'cop' | 'nurse' | 'doll' | 'hooded' | 'dog';
const MODEL_NAMES: ModelName[] = ['zombie', 'cop', 'nurse', 'doll', 'hooded', 'dog'];
/** dimensioni di un fotogramma dei fogli in public/models: colonne = passi + riposo, righe = lato, fronte, retro */
export const MW = 34, MH = 40;
const modelSheets: Partial<Record<ModelName, HTMLImageElement>> = {};
interface ModelMeta { w: number; h: number; walk: number; idle: number; stride: number; idleDur: number }
let modelMeta: Partial<Record<ModelName, ModelMeta>> = {};

/** Carica i fogli dei modelli; se un file manca, quel personaggio resta disegnato a codice. */
export function loadModels(): Promise<void> {
  const base = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? './';
  const meta = fetch(base + 'models/models.json').then((r) => r.json()).then((m) => { modelMeta = m; }).catch(() => undefined);
  return meta.then(() => Promise.all(MODEL_NAMES.filter((n) => modelMeta[n]).map((n) => new Promise<void>((res) => {
    const im = new Image();
    im.onload = () => { modelSheets[n] = im; res(); };
    im.onerror = () => res();
    im.src = base + 'models/' + n + '.png';
  })))).then(() => undefined);
}

function modelFrames(im: HTMLImageElement, row: number, n: number, mw = MW, mh = MH): Canvas[] {
  const out: Canvas[] = [];
  for (let f = 0; f < n; f++) {
    const c = makeCanvas(mw, mh);
    c.getContext('2d')!.drawImage(im, f * mw, row * mh, mw, mh, 0, 0, mw, mh);
    out.push(c);
  }
  return out;
}

export const W = 28, H = 40;

export interface CharSprites {
  side: Canvas[];
  down: Canvas[];
  up: Canvas[];
  flashSide: Canvas[];
  flashDown: Canvas[];
  flashUp: Canvas[];
  /** solo per i modelli: quanti fotogrammi di passo e di riposo, e quanti pixel avanza un ciclo di passi */
  walkN?: number;
  idleN?: number;
  stride?: number;
  idleDur?: number;
}

/**
 * Fotogramma da mostrare. Per i modelli il passo segue la distanza percorsa (dist in pixel),
 * così il piede appoggiato resta fermo sul terreno invece di scivolare.
 */
export function frameIndex(spr: CharSprites, moving: boolean, dist: number, t: number, phase: number, scale = 1): number {
  if (!spr.walkN) return moving ? Math.floor(dist * 0.22) % 8 : 8 + (Math.floor(t * 0.9 + phase) % 2);
  if (moving) return Math.floor((dist / ((spr.stride || 12) * scale)) * spr.walkN) % spr.walkN;
  return spr.walkN + (Math.floor((t / (spr.idleDur || 1)) * spr.idleN! + phase * spr.idleN!) % spr.idleN!);
}

const cache = new Map<string, CharSprites>();

export function charSprites(look: Look): CharSprites {
  const key = JSON.stringify(look);
  const hit = cache.get(key);
  if (hit) return hit;
  const sheet = look.model ? modelSheets[look.model] : undefined;
  const mm = look.model ? modelMeta[look.model] : undefined;
  if (sheet && mm) {
    const n = mm.walk + mm.idle;
    const side = modelFrames(sheet, 0, n, mm.w, mm.h), down = modelFrames(sheet, 1, n, mm.w, mm.h), up = modelFrames(sheet, 2, n, mm.w, mm.h);
    const m: CharSprites = { walkN: mm.walk, idleN: mm.idle, stride: mm.stride, idleDur: mm.idleDur, side, down, up, flashSide: side.map((c) => silhouette(c)), flashDown: down.map((c) => silhouette(c)), flashUp: up.map((c) => silhouette(c)) };
    cache.set(key, m);
    return m;
  }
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
  const side = view === 'side', down = view === 'down', up = view === 'up';
  const zb = !!l.zombie;
  const fat = l.body === 'fat', skinny = l.body === 'skinny', slim = l.body === 'slim' || skinny, big = l.body === 'big';
  const hgt = Math.max(-2, Math.min(1, l.height ?? 0));
  const pos = l.posture ?? 'normal';
  const sd = l.seed ?? 7;
  const outfit: Outfit = l.outfit ?? 'civile';
  const shoes = l.shoes ?? '#3a2e24';
  const skinD = shade(l.skin, -0.2), skinDD = shade(l.skin, -0.38), skinL = shade(l.skin, 0.16);
  const shirtD = shade(l.shirt, -0.3);
  // ---- ciclo del passo: piedi su un'ellisse, ginocchia risolte con IK a due ossa ----
  const moving = f < 8;
  const ph = (f / 8) * Math.PI * 2;
  const ca = moving ? Math.cos(ph) : 0, sa = moving ? Math.sin(ph) : 0;
  const breathe = !moving && f === 9 ? 1 : 0;
  const crouch = zb ? 2 : pos === 'hunch' ? 1 : 0;           // ginocchia piegate
  const legLen = 13 + hgt;
  const l1 = legLen / 2 + 0.3, l2 = legLen / 2 + 0.3;
  const bob = moving ? Math.round(Math.abs(sa) * 1.2) : 0;      // più alto nel passaggio
  const hipY = 37 - legLen + crouch - bob + breathe;
  const torsoLen = 11 + (big ? 1 : 0);
  const shY = hipY - torsoLen;
  // misure del corpo (metà larghezze)
  const SW = fat ? 6 : big ? 6.5 : skinny ? 3.5 : slim ? 4 : 5;  // spalle
  const WW = fat ? 6.5 : big ? 4.5 : skinny ? 3 : slim ? 3.5 : 4; // vita
  const HW = fat ? 6 : big ? 5 : skinny ? 3 : slim ? 3.5 : 4.5;   // fianchi
  const legR = fat || big ? 2.4 : skinny ? 1.5 : slim ? 1.8 : 2.1;
  const armR = big ? 1.9 : fat ? 1.8 : skinny ? 1.1 : 1.4;
  const lean = side ? (pos === 'hunch' ? 3 : pos === 'slouch' ? 1 : pos === 'upright' ? -1 : 0) + (zb ? 1 : 0) : 0;
  const cx = 14;
  const hipX = side ? 13 : cx;
  const rnd2 = mulberry32(sd * 17 + 3);
  // ---- materiali ----
  const ramps = new Map<string, string[]>();
  const ramp = (c: string) => { let r = ramps.get(c); if (!r) { r = [shade(c, -0.45), shade(c, -0.24), c, shade(c, 0.17)]; ramps.set(c, r); } return r; };
  const camo = outfit === 'soldato';
  const check = outfit === 'cacciatore';
  const pattern = (x: number, y: number, c: string, i: number): string => {
    if (camo && (c === l.shirt || c === l.pants)) { const h = hash2(x >> 1, y >> 1, sd); if (h < 0.22) return ramp(shade(c, -0.18))[i]; if (h > 0.86) return ramp(shade(c, 0.12))[i]; }
    if (check && c === l.shirt) { const a = (x % 4 < 2) !== (y % 4 < 2); if (a) return ramp(shade(c, -0.22))[i]; if (x % 4 === 0 || y % 4 === 0) return ramp(shade(c, 0.1))[i]; }
    return ramp(c)[i];
  };
  const shadeIdx = (lit: number, dark: number) => Math.max(0, (lit > 0.38 ? 3 : lit > -0.22 ? 2 : lit > -0.62 ? 1 : 0) - dark);
  // ---- primitive con volume: capsule (arti) ed ellissi illuminate da in alto a sinistra ----
  type V = { x: number; y: number };
  const capsule = (a: V, b: V, ra: number, rb: number, col: string, dark = 0) => {
    const x0 = Math.floor(Math.min(a.x - ra, b.x - rb)), x1 = Math.ceil(Math.max(a.x + ra, b.x + rb));
    const y0 = Math.floor(Math.min(a.y - ra, b.y - rb)), y1 = Math.ceil(Math.max(a.y + ra, b.y + rb));
    const abx = b.x - a.x, aby = b.y - a.y, L2 = abx * abx + aby * aby || 1e-6;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      const t = clamp01(((px - a.x) * abx + (py - a.y) * aby) / L2);
      const qx = a.x + abx * t, qy = a.y + aby * t, r = ra + (rb - ra) * t;
      const ex = px - qx, ey = py - qy;
      if (ex * ex + ey * ey > r * r) continue;
      const rr = Math.max(r, 0.6);
      p.px(x, y, pattern(x, y, col, shadeIdx(-(ex / rr) * 0.7 - (ey / rr) * 0.5, dark)));
    }
  };
  const ball = (c0: V, rx: number, ry: number, col: string, dark = 0) => {
    for (let y = Math.floor(c0.y - ry); y <= Math.ceil(c0.y + ry); y++) for (let x = Math.floor(c0.x - rx); x <= Math.ceil(c0.x + rx); x++) {
      const nx = (x + 0.5 - c0.x) / rx, ny = (y + 0.5 - c0.y) / ry;
      if (nx * nx + ny * ny > 1) continue;
      p.px(x, y, pattern(x, y, col, shadeIdx(-nx * 0.7 - ny * 0.55, dark)));
    }
  };
  const ik = (h: V, a: V, la: number, lb: number, bend: number): V => {
    const dx = a.x - h.x, dy = a.y - h.y;
    const d = Math.max(Math.abs(la - lb) + 0.01, Math.min(Math.hypot(dx, dy), la + lb - 0.01));
    const ang = Math.atan2(dy, dx);
    const A = Math.acos(Math.max(-1, Math.min(1, (la * la + d * d - lb * lb) / (2 * la * d))));
    const k = ang - bend * A;
    return { x: h.x + Math.cos(k) * la, y: h.y + Math.sin(k) * la };
  };

  // ---------- articolazioni ----------
  const stride = side ? (zb ? 3.2 : 4.2) : 0;
  const footA: V = { x: hipX + (side ? stride * ca : -(legR + 0.6)), y: 37 - (moving ? Math.max(0, -sa) * (zb ? 1.2 : 2.6) : 0) };
  const footB: V = { x: hipX + (side ? -stride * ca : legR + 0.6), y: 37 - (moving ? Math.max(0, sa) * (zb ? 0.4 : 2.6) : 0) };
  if (!side && fat) { footA.x -= 1; footB.x += 1; }
  if (!side && zb) { footA.x -= 1; footB.x += 1; }               // gambe larghe e storte
  const hipA: V = { x: hipX + (side ? 0 : -(HW - legR + 0.2)), y: hipY };
  const hipB: V = { x: hipX + (side ? 0 : HW - legR + 0.2), y: hipY };
  const kneeA = ik(hipA, footA, l1, l2, side ? 1 : 0.25);
  const kneeB = ik(hipB, footB, l1, l2, side ? 1 : -0.25);
  if (!side) { kneeA.x = Math.min(kneeA.x, (hipA.x + footA.x) / 2); kneeB.x = Math.max(kneeB.x, (hipB.x + footB.x) / 2); }

  // ---------- busto: righe con spalle, vita, fianchi, pancia ----------
  const rowL: number[] = [], rowR: number[] = [];
  for (let y = shY; y <= hipY + 1; y++) {
    const t = (y - shY) / (hipY - shY);
    let half = t < 0.5 ? SW + (WW - SW) * (t / 0.5) : WW + (HW - WW) * ((t - 0.5) / 0.5);
    if (t < 0.08) half -= 1.2; else if (t < 0.16) half -= 0.4;   // spalle tonde
    let c = hipX + lean * (1 - t);
    let L = c - half, R = c + half;
    if (side) {
      // di profilo la larghezza è la profondità: petto, pancia e gobba
      const depth = fat ? 5 : big ? 4.2 : skinny ? 2.6 : slim ? 3 : 3.6;
      L = c - depth + (pos === 'hunch' && t < 0.45 ? -1.2 : 0); R = c + depth;
      if (pos === 'upright' && t > 0.1 && t < 0.45) R += 1;
      if (fat || pos === 'slouch') R += Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.25) / 0.75))) * (fat ? 2.5 : 1.3);
    } else if (fat) { const b = Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 0.2) / 0.8))) * 1.5; L -= b; R += b; }
    rowL[y] = L; rowR[y] = R;
  }
  const torso = (y0: number, y1: number, col: string, inset = 0, dark = 0) => {
    for (let y = Math.max(shY, y0); y <= Math.min(hipY + 1, y1); y++) {
      const L = rowL[y] + inset, R = rowR[y] - inset, mid = (L + R) / 2, hw = Math.max(0.5, (R - L) / 2);
      const t = (y - shY) / (hipY - shY);
      for (let x = Math.round(L); x < Math.round(R); x++) {
        const nx = (x + 0.5 - mid) / hw;
        p.px(x, y, pattern(x, y, col, shadeIdx(-nx * 0.7 + (0.28 - t) * 0.9 - (side ? 0.15 : 0), dark)));
      }
    }
  };
  const tL = (y: number) => Math.round(rowL[Math.max(shY, Math.min(hipY + 1, y))]);
  const tR = (y: number) => Math.round(rowR[Math.max(shY, Math.min(hipY + 1, y))]);
  const tM = (y: number) => Math.round((rowL[Math.max(shY, Math.min(hipY + 1, y))] + rowR[Math.max(shY, Math.min(hipY + 1, y))]) / 2);

  // ---------- braccia: spalla → gomito → mano ----------
  const shA: V = side ? { x: hipX + lean + 0.5, y: shY + 2 } : { x: cx - SW + 0.6, y: shY + 2 };
  const shB: V = side ? { x: hipX + lean - 1, y: shY + 2 } : { x: cx + SW - 0.6, y: shY + 2 };
  if (!side && pos === 'lean') shB.y += 1;
  if (!side && pos === 'slouch') { shA.y += 1; shB.y += 1; }
  const ua = 5.2 + hgt * 0.3, fa = 5;
  // braccia naturali: quasi distese, il gomito si piega poco e sempre verso dietro/fuori
  const reach = ua + fa;
  const polar = (o: V, ang: number, len: number): V => ({ x: o.x + Math.cos(ang) * len, y: o.y + Math.sin(ang) * len });
  const swing = moving ? ca : 0;
  let handA: V, handB: V, elbA: V, elbB: V;
  if (side) {
    if (zb) {
      // braccia tese in avanti, leggermente divaricate in altezza; una a volte penzola
      const dangling = sd % 5 === 0;
      const wob = moving ? sa * 0.08 : 0;
      handA = polar(shA, 0.12 + wob, reach - 0.4);
      elbA = ik(shA, handA, ua, fa, -1);
      handB = dangling ? polar(shB, Math.PI / 2 - 0.25 + swing * 0.15, reach - 0.6) : polar(shB, 0.32 - wob, reach - 0.4);
      elbB = ik(shB, handB, ua, fa, -1);
    } else {
      // braccio davanti: regge l'arma all'altezza della vita, gomito in basso
      handA = { x: shA.x + 6, y: shA.y + 6 };
      elbA = ik(shA, handA, ua, fa, -1);
      // braccio dietro: pendolo opposto alla gamba, gomito appena piegato
      handB = polar(shB, Math.PI / 2 - swing * 0.42, reach - 0.7);
      elbB = ik(shB, handB, ua, fa, -1);
    }
  } else if (zb && down) {
    // braccia protese verso chi guarda: avambracci di scorcio, mani più grandi e davanti al petto
    elbA = { x: shA.x - 0.5, y: shA.y + 3.5 }; handA = { x: shA.x + 0.8, y: shA.y + 5.5 };
    elbB = { x: shB.x + 0.5, y: shB.y + 3.5 + (sd % 2) * 0.5 }; handB = { x: shB.x - 0.8, y: shB.y + 5.5 + (sd % 2) };
  } else {
    // vista frontale/da dietro: braccia lungo i fianchi, oscillano appena
    const out = fat ? 0.22 : big ? 0.14 : 0.08;
    const sw2 = zb ? 0 : swing * 0.06;
    handA = polar(shA, Math.PI / 2 + out + sw2, reach - 0.5);
    handB = polar(shB, Math.PI / 2 - out + sw2, reach - 0.5);
    elbA = ik(shA, handA, ua, fa, -0.6);
    elbB = ik(shB, handB, ua, fa, 0.6);
  }

  // ---------- vestiti: chi indossa cosa ----------
  const longSleeve = !(outfit === 'sportivo' || (outfit === 'civile' && sd % 3 === 0) || outfit === 'operaio' && sd % 2 === 0);
  const sleeveless = outfit === 'sportivo';
  const gloves = outfit === 'soldato' || outfit === 'celere' || outfit === 'pompiere' ? '#2a2a2e' : null;
  const shorts = outfit === 'sportivo';
  const coat = outfit === 'medico';
  const dress = outfit === 'vestito';
  // zombie: un braccio a volte ha la manica strappata via
  const tornSleeve = zb && sd % 3 === 1;
  const arm = (s0: V, e: V, h: V, back: boolean, torn: boolean) => {
    const dk = back ? 1 : 0;
    const up = sleeveless ? l.skin : l.shirt;
    capsule(s0, e, armR + 0.3, armR, torn ? l.skin : up, dk);
    capsule(e, h, armR, armR - 0.2, longSleeve && !torn && !sleeveless ? l.shirt : l.skin, dk);
    if (outfit === 'pompiere' && !torn) { const m = { x: (e.x + h.x) / 2, y: (e.y + h.y) / 2 }; p.px(Math.round(m.x), Math.round(m.y), '#e8e040'); p.px(Math.round(m.x) + 1, Math.round(m.y), '#d8d8c8'); }
    if (torn) { p.px(Math.round(e.x), Math.round(e.y), '#8a2418'); p.px(Math.round(s0.x), Math.round(s0.y) + 1, shirtD); }
    // mano
    const hc = gloves && !zb ? gloves : l.skin;
    ball(h, zb ? 1.7 : 1.3, zb ? 1.5 : 1.3, hc, dk);
    if (zb) { const dx = Math.sign(h.x - e.x) || 1; p.px(Math.round(h.x + dx * 1.5), Math.round(h.y - 1), skinD); p.px(Math.round(h.x + dx * 1.5), Math.round(h.y + 1), skinDD); }
  };
  const leg = (h: V, k: V, ft: V, back: boolean) => {
    const dk = back ? 1 : 0;
    if (dress) capsule(h, k, legR + 0.2, legR - 0.1, l.skin, dk);
    else capsule(h, k, legR + 0.2, legR - 0.1, l.pants, dk);
    capsule(k, { x: ft.x, y: ft.y - 1.5 }, legR - 0.1, legR - 0.5, shorts || dress ? l.skin : l.pants, dk);
    if (shorts) capsule(h, { x: (h.x + k.x) / 2, y: (h.y + k.y) / 2 + 1 }, legR + 0.4, legR + 0.2, l.pants, dk);
    // ginocchiere / strisce
    if (outfit === 'soldato' || outfit === 'celere') ball({ x: k.x + (side ? 0.6 : 0), y: k.y }, 1.6, 1.4, outfit === 'celere' ? '#2a2e36' : '#3a3a30', dk);
    if (outfit === 'pompiere') { const m = { x: (k.x + ft.x) / 2, y: (k.y + ft.y) / 2 }; capsule({ x: m.x - 1.5, y: m.y }, { x: m.x + 1.5, y: m.y }, 0.6, 0.6, '#e8e040', dk); }
    // scarpa / stivale
    const bc = back ? shade(shoes, -0.2) : shoes;
    const toe = side ? 1 : 0;
    const by = Math.round(ft.y) - 2, bx = Math.round(ft.x - 2);
    if (side) {
      p.fill(bx, by, 5, 2, bc); p.fill(bx + 1, by - 1, 3, 1, bc); p.fill(bx + 5, by + 1, toe, 1, bc);
      p.fill(bx, by, 5, 1, shade(bc, 0.2)); p.fill(bx, by + 2, 6, 1, '#16120e');
    } else {
      p.fill(bx, by - 1, 4, 3, bc); p.fill(bx, by - 1, 4, 1, shade(bc, 0.2)); p.fill(bx, by + 2, 4, 1, '#16120e');
    }
  };

  // ---------- zaino / bombola (dietro) ----------
  const pack = outfit === 'soldato' || outfit === 'pompiere' || (!zb && outfit !== 'completo' && outfit !== 'medico' && sd % 4 === 2);
  const packCol = outfit === 'pompiere' ? '#d8c040' : outfit === 'soldato' ? shade(l.shirt, -0.1) : '#5a4a32';
  const drawPack = () => {
    if (!pack) return;
    if (side) {
      const x = tL(shY + 4) - 3;
      ball({ x: x + 1.5, y: shY + 6 }, 2.6, 4.5, packCol, 1);
      if (outfit === 'pompiere') { p.fill(x, shY + 1, 3, 1, '#c8c8c0'); }
      else { p.fill(x, shY + 8, 3, 1, shade(packCol, -0.4)); p.px(x + 1, shY + 3, shade(packCol, 0.3)); }
    } else if (up) {
      ball({ x: cx, y: shY + 6 }, Math.max(3, SW - 1), 4.6, packCol);
      p.fill(cx - 2, shY + 3, 4, 1, shade(packCol, -0.35)); p.fill(cx - 2, shY + 8, 4, 2, shade(packCol, -0.25)); p.px(cx - 2, shY + 8, shade(packCol, 0.25));
      if (outfit === 'pompiere') { p.fill(cx - 1, shY + 1, 2, 9, '#c8c8c0'); p.fill(cx - 1, shY + 1, 1, 9, '#f0f0e8'); }
    }
  };
  const drawStraps = () => {
    if (!pack || !down) return;
    p.fill(tL(shY + 1) + 1, shY + 1, 1, 6, shade(packCol, -0.35)); p.fill(tR(shY + 1) - 2, shY + 1, 1, 6, shade(packCol, -0.35));
  };

  // ---------- dettagli del busto per ogni divisa ----------
  const details = () => {
    const y0 = shY, y1 = hipY;
    const m = tM(y0 + 3);
    const front = down, back = up;
    // cintura
    const beltY = y1 - 1;
    const beltC = outfit === 'detenuto' ? null : shade(l.pants, -0.5);
    if (beltC && !dress && !coat) { for (let x = tL(beltY); x < tR(beltY); x++) p.px(x, beltY, x === tL(beltY) ? shade(beltC, 0.2) : beltC); if (front) { p.fill(m - 1, beltY, 2, 1, '#c9a64a'); } }
    switch (outfit) {
      case 'soldato': case 'celere': {
        const vc = l.vest ?? shade(l.shirt, -0.15);
        torso(y0 + 1, y1 - 2, vc, 0.6);
        if (front) {
          for (let i = 0; i < 3; i++) { const px0 = tL(y1 - 5) + 1 + i * Math.max(2, Math.floor((tR(y1 - 5) - tL(y1 - 5) - 2) / 3)); p.fill(px0, y1 - 5, 2, 3, shade(vc, -0.3)); p.px(px0, y1 - 5, shade(vc, 0.25)); }
          p.fill(m - 1, y0 + 2, 2, 2, shade(vc, -0.35)); // radio
          if (outfit === 'celere') { ball({ x: tL(y0 + 1) - 0.5, y: y0 + 2 }, 2.2, 1.8, vc); ball({ x: tR(y0 + 1) + 0.5, y: y0 + 2 }, 2.2, 1.8, vc, 1); p.fill(m - 2, y0 + 4, 4, 2, shade(vc, 0.15)); }
        } else if (side) {
          p.fill(tR(y1 - 5) - 3, y1 - 5, 3, 3, shade(vc, -0.3)); p.px(tR(y1 - 5) - 3, y1 - 5, shade(vc, 0.25));
          if (outfit === 'celere') ball({ x: tM(y0 + 2), y: y0 + 2 }, 2.4, 1.8, vc);
        } else { p.fill(tL(y0 + 3) + 1, y0 + 3, tR(y0 + 3) - tL(y0 + 3) - 2, 1, shade(vc, -0.3)); }
        break;
      }
      case 'polizia':
        if (front) {
          p.px(tL(y0 + 3) + 2, y0 + 3, '#e3c24a'); p.px(tL(y0 + 3) + 2, y0 + 4, '#b8962a');
          p.fill(tR(y0 + 4) - 3, y0 + 4, 2, 1, shirtD); p.fill(tR(y0 + 4) - 3, y0 + 5, 2, 1, shade(l.shirt, -0.15));
          p.fill(tL(y0 + 1) + 1, y0, 1, 2, '#1e2228'); // radio sulla spalla
          for (let i = 0; i < 4; i++) p.px(m, y0 + 2 + i * 2, shirtD);
        }
        if (side || front) { p.fill(side ? tR(y1 - 1) - 2 : tR(y1 - 1) - 1, y1 - 1, 2, 3, '#2a2420'); }
        break;
      case 'completo':
        if (front) {
          for (let y = y0; y < y0 + 6; y++) { const w2 = Math.max(0, 2 - Math.floor((y - y0) / 3)); p.fill(m - 1 - w2, y, 2 + w2 * 2, 1, '#e8e4dc'); }
          p.fill(m - 0, y0 + 1, 1, 6, '#9a2a2a'); p.px(m, y0 + 1, '#c84040');
          p.px(m - 3, y0 + 7, shirtD); p.px(m - 3, y0 + 9, shirtD);
        } else if (side) { p.fill(tR(y0 + 1) - 2, y0, 2, 4, '#e8e4dc'); p.px(tR(y0 + 2) - 1, y0 + 2, '#9a2a2a'); }
        break;
      case 'pompiere': {
        const stripe = (y: number) => { for (let x = tL(y); x < tR(y); x++) { p.px(x, y, '#e8e040'); p.px(x, y + 1, '#d8d8c8'); } };
        stripe(y0 + 4); stripe(y1 - 3);
        if (front) p.fill(m, y0 + 1, 1, y1 - y0 - 1, shirtD);
        break;
      }
      case 'medico': {
        // camice lungo fin sopra il ginocchio
        const c = l.shirt;
        for (let y = y1 - 1; y <= y1 + 5; y++) {
          const L = tL(y1) - 1 - Math.floor((y - y1) / 3), R = tR(y1) + 1 + Math.floor((y - y1) / 3);
          for (let x = L; x < R; x++) { if (front && Math.abs(x + 0.5 - m) < 1 + (y - y1) * 0.3) continue; p.px(x, y, ramp(c)[x < (L + R) / 2 ? 3 : x > R - 2 ? 1 : 2]); }
        }
        if (front) { p.fill(m - 1, y0, 2, 4, l.skin); p.px(m - 2, y0 + 4, shirtD); p.px(m + 1, y0 + 4, shirtD); p.fill(tL(y0 + 5) + 1, y0 + 5, 2, 2, shirtD); p.px(m + 2, y0 + 3, '#3a3a42'); p.px(m + 2, y0 + 4, '#3a3a42'); p.px(m + 1, y0 + 5, '#9aa0a8'); }
        break;
      }
      case 'detenuto':
        if (front) { p.fill(tL(y0 + 3) + 1, y0 + 3, 3, 2, '#f0e8d8'); p.px(tL(y0 + 3) + 2, y0 + 3, '#3a3a3a'); }
        if (back) { p.fill(m - 2, y0 + 3, 4, 3, '#f0e8d8'); p.px(m - 1, y0 + 4, '#3a3a3a'); p.px(m + 1, y0 + 4, '#3a3a3a'); }
        break;
      case 'operaio': {
        const vc = l.vest ?? '#e87a2a';
        torso(y0 + 1, y1 - 2, vc, 0.5);
        const stripe = (y: number) => { for (let x = tL(y) + 1; x < tR(y) - 1; x++) p.px(x, y, '#d8d8c8'); };
        stripe(y0 + 4); stripe(y0 + 7);
        if (front) p.fill(m, y0 + 1, 1, y1 - y0 - 3, shade(vc, -0.35));
        if (front || side) { p.fill(tR(y1 - 1) - 2, y1 - 1, 2, 3, '#6a4a2a'); p.px(tR(y1 - 1) - 1, y1 + 2, '#8d939b'); } // borsa attrezzi
        break;
      }
      case 'cuoco':
        if (front) { for (let i = 0; i < 3; i++) { p.px(m - 2, y0 + 2 + i * 3, '#9a9890'); p.px(m + 1, y0 + 2 + i * 3, '#9a9890'); } p.fill(tL(y1 - 4) + 1, y1 - 4, tR(y1 - 4) - tL(y1 - 4) - 2, 6, '#e8e4dc'); }
        break;
      case 'motociclista':
        if (front) { p.fill(m + 1, y0 + 1, 1, y1 - y0 - 2, '#9aa0a8'); p.px(tL(y0 + 1) + 1, y0 + 1, '#c8ccd0'); p.px(tR(y0 + 1) - 2, y0 + 1, '#c8ccd0'); p.fill(m - 3, y0, 3, 2, shade(l.shirt, 0.15)); }
        if (back) { ball({ x: m, y: y0 + 5 }, 2.5, 2, '#c8ccd0'); ball({ x: m, y: y0 + 5 }, 1.2, 1, '#8a2a2a'); }
        break;
      case 'sportivo':
        if (front) { p.fill(m - 1, y0 + 4, 3, 2, shade(l.shirt, 0.3)); }
        break;
      case 'vestito': {
        for (let y = y1 - 1; y <= y1 + 5; y++) {
          const L = tL(y1) - Math.floor((y - y1 + 1) / 2), R = tR(y1) + Math.floor((y - y1 + 1) / 2);
          for (let x = L; x < R; x++) p.px(x, y, ramp(l.shirt)[x < (L + R) / 2 - 1 ? 3 : x > R - 2 ? 1 : 2]);
          if (y === y1 + 5) for (let x = L; x < R; x += 2) p.px(x, y, shirtD);
        }
        break;
      }
      case 'civile': default:
        if (front) {
          if (sd % 4 === 0) { ball({ x: m, y: y0 + 5 }, 1.8, 1.5, shade(l.shirt, 0.35)); p.px(m, y0 + 5, shade(l.shirt, -0.3)); } // stampa sulla maglietta
          else if (sd % 4 === 1) { p.fill(m - 1, y0, 2, 2, l.skin); for (let i = 0; i < 3; i++) p.px(m, y0 + 3 + i * 3, shirtD); } // camicia
          else if (sd % 4 === 2) { for (let x = tL(y0 + 6); x < tR(y0 + 6); x++) p.px(x, y0 + 6, shade(l.shirt, 0.25)); } // riga
        }
    }
    if (l.scarf) {
      const c = l.scarf;
      for (let y = y0 - 1; y <= y0 + 1; y++) for (let x = tL(y0) + 1; x < tR(y0) - 1; x++) p.px(x, y, ramp(c)[y === y0 + 1 ? 1 : x < m ? 3 : 2]);
      if (front) { p.fill(m - 2, y0 + 2, 2, 4, c); p.px(m - 2, y0 + 5, shade(c, -0.3)); }
      if (side) p.fill(tL(y0) - 1, y0 + 1, 2, 4, shade(c, -0.15));
    }
    // zombie: strappi con pelle sotto, sangue
    if (zb) {
      for (let i = 0; i < 4; i++) {
        const yy = y0 + 2 + Math.floor(rnd2() * (y1 - y0 - 3)); const xx = tL(yy) + 1 + Math.floor(rnd2() * Math.max(1, tR(yy) - tL(yy) - 2));
        p.px(xx, yy, l.skin); p.px(xx + 1, yy, skinD); if (rnd2() < 0.5) p.px(xx, yy + 1, skinDD);
      }
      if (fat && !up) { for (let x = tL(y1 - 2); x < tR(y1 - 2); x++) { p.px(x, y1 - 2, x < tM(y1 - 2) ? skinL : l.skin); p.px(x, y1 - 1, skinD); } if (front) p.px(tM(y1 - 2), y1 - 2, skinDD); }
      if (sd % 4 === 3 && front) { for (let i = 0; i < 3; i++) p.fill(m - 2, y0 + 3 + i * 2, 4, 1, '#d8d0b8'); p.fill(m - 3, y0 + 2, 1, 6, '#6a1a14'); } // costole
    }
    if (l.blood) {
      const n = Math.round(l.blood * 6);
      for (let i = 0; i < n; i++) { const yy = y0 + 1 + Math.floor(rnd2() * (y1 - y0 + 2)); const xx = tL(yy) + Math.floor(rnd2() * Math.max(1, tR(yy) - tL(yy))); p.px(xx, yy, '#8a1a1a'); p.px(xx + 1, yy, '#6a1010'); if (rnd2() < 0.5) p.px(xx, yy + 1, '#5f1010'); }
    }
  };

  // ---------- ordine di disegno ----------
  const backArmTorn = tornSleeve && sd % 2 === 0, frontArmTorn = tornSleeve && sd % 2 === 1;
  if (side) {
    drawPack();
    arm(shB, elbB, handB, true, backArmTorn);
    leg(hipB, kneeB, footB, true);
    leg(hipA, kneeA, footA, false);
    torso(shY, hipY - 2, l.shirt); torso(hipY - 1, hipY + 1, dress ? l.shirt : l.pants);
    details();
    arm(shA, elbA, handA, false, frontArmTorn);
  } else if (down) {
    leg(hipA, kneeA, footA, false); leg(hipB, kneeB, footB, true);
    torso(shY, hipY - 2, l.shirt); torso(hipY - 1, hipY + 1, dress ? l.shirt : l.pants);
    details(); drawStraps();
    arm(shA, elbA, handA, false, frontArmTorn); arm(shB, elbB, handB, true, backArmTorn);
  } else {
    leg(hipA, kneeA, footA, false); leg(hipB, kneeB, footB, true);
    arm(shA, elbA, handA, false, frontArmTorn); arm(shB, elbB, handB, true, backArmTorn);
    torso(shY, hipY - 2, l.shirt); torso(hipY - 1, hipY + 1, dress ? l.shirt : l.pants);
    details(); drawPack();
  }

  // ---------- testa: posizione dal collo e dalla postura ----------
  const headDX = side ? Math.round(lean + (pos === 'hunch' ? 1 : 0) + (zb ? 1 : 0)) : (pos === 'lean' ? 1 : 0);
  const headDY = zb ? (pos === 'hunch' ? 0 : -1) : (pos === 'hunch' ? 2 : pos === 'slouch' ? 1 : 0);
  const headLag = moving ? Math.round(Math.abs(Math.sin(ph - 0.8)) * 0.8) : 0;
  const hcx = (side ? hipX : cx) + headDX, hcy = shY - (zb ? 7 : 6) + headDY + headLag;
  const hx = side ? 13 : 12, hy = 8;
  p.x.setTransform(1, 0, 0, 1, hcx - hx, hcy - hy);
  p.fill(hx - (side ? 2 : 1), 12, side ? 3 : 2, 3, skinD); // collo
  if (!side) p.px(hx - 1, 13, skinDD);
  // cranio tondo ombreggiato (si stringe un poco verso il mento)
  const HR = zb ? 6 : 5, HRY = zb ? 6.2 : 5.5;
  const inHead = (x: number, y: number, ex = 0) => {
    const nx = (x + 0.5 - hx) / (HR + ex), ny = (y + 0.5 - hy) / (HRY + ex);
    const taper = ny > 0 ? 1 + ny * 0.2 : 1;
    return (nx * taper) * (nx * taper) + ny * ny <= 1;
  };
  const headLit = (x: number, y: number, ex = 0) => -((x + 0.5 - hx) / (HR + ex)) * 0.7 - ((y + 0.5 - hy) / (HRY + ex)) * 0.6;
  const skinR = ramp(l.skin);
  for (let y = Math.floor(hy - HRY - 1); y <= Math.ceil(hy + HRY + 1); y++)
    for (let x = Math.floor(hx - HR - 1); x <= Math.ceil(hx + HR + 1); x++)
      if (inHead(x, y)) p.px(x, y, skinR[shadeIdx(headLit(x, y), 0)]);
  if (side) { ball({ x: hx - 1.5, y: hy + 0.8 }, 1.3, 1.6, l.skin, 1); p.px(hx - 2, hy + 1, skinDD); } // orecchio

  // ---------- capelli: maschera sulla calotta, ombreggiata, con ciocche ----------
  const hc = l.hair;
  const hairR = ramp(hc);
  const fr = (x: number) => (hash2(x, 3, sd) < 0.5 ? 0 : 1); // frangia irregolare
  const st = l.hairStyle;
  const hairAt = (x: number, y: number): boolean => {
    const dx = x + 0.5 - hx;
    if (st === 'bald' || zb) return false;
    const shell = inHead(x, y, st === 'curly' ? 1.4 : 0.9);
    if (st === 'mohawk') return Math.abs(dx) < 1.3 && y < hy - 1 && inHead(x, y, 2);
    if (st === 'bun' && Math.hypot(dx + (side ? 4 : 0), y + 0.5 - (hy - HRY + (side ? 1 : 0.2))) < 2.8) return true;
    if (up) return (shell && y < hy + 3) || (st === 'long' && Math.abs(dx) < HR + 1 && y >= hy && y < hy + 8 && y > hy - 1);
    if (side) {
      if (st === 'long' && dx < 0.5 && dx > -HR - 1.2 && y >= hy && y < hy + 8) return true;
      if (!shell) return false;
      if (dx < -0.5 && y < hy + 2.5 && !(dx > -3 && y >= hy)) return true;   // nuca, l'orecchio resta scoperto
      return y < hy - 1.6 + fr(x) * (dx > 2.5 ? 1 : 0) && dx < HR - 0.5;
    }
    if (st === 'long' && Math.abs(dx) > HR - 1.8 && Math.abs(dx) < HR + 1.2 && y < hy + 8 && y > hy - 3) return true;
    if (!shell) return false;
    if (y < hy - 1.8 + fr(x)) return true;                                     // calotta e frangia
    return Math.abs(dx) > HR - 1.2 && y < hy + 1;                              // basette
  };
  for (let y = Math.floor(hy - HRY - 3); y <= Math.ceil(hy + 9); y++)
    for (let x = Math.floor(hx - HR - 3); x <= Math.ceil(hx + HR + 3); x++) {
      if (!hairAt(x, y)) continue;
      let i = shadeIdx(headLit(x, y, 1.2) + 0.1, 0);
      if (i >= 2 && (x * 2 + y) % 5 === 0) i--;                                  // ciocche
      p.px(x, y, hairR[i]);
    }
  const hD = hairR[1];

  // ---------- testa da zombie: cranio grande e spigoloso, occhi ad anello, bocca spalancata ----------
  function zombieHead() {
    const sd = l.seed ?? 0;
    const ring = '#e2cf72', pupil = '#1a1210', gum = '#2a0a0a', lip = '#c23a26', tooth = '#e8e0c0';
    // cranio
    // cranio tondo già disegnato sopra: macchie di pelle marcia
    for (let i = 0; i < 6; i++) { const x = hx - 4 + ((sd * 7 + i * 5) % 9), y = hy - 4 + ((sd * 3 + i * 4) % 9); if (inHead(x, y)) p.px(x, y, i % 2 ? skinD : skinDD); }
    // cuoio capelluto: ciuffi radi o una ferita aperta
    if (sd % 2) { ball({ x: hx - 2, y: hy - 4.6 }, 2.6, 1.4, '#a83222'); p.px(hx - 3, hy - 5, '#d85a3a'); p.px(hx - 1, hy - 4, '#6a1a12'); }
    else { const hc2 = l.hair; for (let i = -4; i <= 4; i += 2) { const yy = Math.round(hy - HRY + 0.5 + Math.abs(i) * 0.25); p.px(hx + i, yy, hc2); p.px(hx + i, yy - 1, hc2); } }
    if (up) { p.fill(hx - 4, hy - 1, 3, 2, skinDD); p.px(hx + 2, hy + 2, '#8a2418'); return; }
    const disc = (x: number, y: number, r: number, c: string) => { for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j <= r * r) p.px(x + i, y + j, c); };
    const eye = (x: number, y: number, big: boolean) => {
      disc(x, y, big ? 2.6 : 2.1, skinDD);               // orbita
      disc(x, y, big ? 1.9 : 1.5, ring);
      p.px(x - 1, y - 1, '#fff6c0');
      p.px(x, y, pupil);
    };
    if (side) {
      p.fill(hx - 3, hy - 1, 2, 3, skinD); p.px(hx - 3, hy, skinDD); // orecchio
      eye(hx + 2, hy - 1, true);
      // mascella cadente, bocca spalancata
      disc(hx + 2, hy + 3, 1.8, lip); disc(hx + 2, hy + 3, 1.1, gum); p.px(hx + 3, hy + 4, gum);
      p.px(hx + 1, hy + 2, tooth); p.px(hx + 3, hy + 2, tooth);
    } else {
      const dy2 = sd % 3 === 0 ? 1 : 0;
      eye(hx - 3, hy - 1, true); eye(hx + 3, hy - 1 + dy2, sd % 4 !== 1);
      disc(hx, hy + 3, 1.9, lip); disc(hx, hy + 3, 1.2, gum); p.px(hx, hy + 4, gum);
      p.px(hx - 1, hy + 2, tooth); p.px(hx + 1, hy + 2, tooth);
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
  p.x.drawImage(spr, -4, 0);
  const url = p.c.toDataURL();
  pcache.set(key, url);
  return url;
}
