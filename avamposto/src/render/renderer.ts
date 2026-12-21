// Disegno del mondo su una tela a bassa risoluzione ingrandita a pixel netti.

import type { Game } from '../game/game';
import type { Actor } from '../game/actors';
import { WEAPONS } from '../game/items';
import { PIECE_BY_ID } from '../game/build';
import { inTerritory, TERRITORY } from '../game/build';
import { CORE, PLOTS, type Building, type Prop } from '../world/map';
import { G, TILE, WALL_H, Wl, LOW_WALLS, PLAYER_WALLS } from '../world/defs';
import { groundTile, waterTile, wallArt, roofTile, fringeTile, GROUND_LAYER } from '../art/tiles';
import { propSprite, shadowSprite } from '../art/props';
import { charSprites, weaponSprite, frameIndex } from '../art/characters';
import { tracerSprite, lightSprite, glowSprite, glintSprite, flameSprite, songSprite, puffSprite } from '../art/fx';
import { Particles } from './particles';
import { makeCanvas, ctx2d, silhouette, type Canvas } from '../art/pix';
import { hash2, clamp, lerp } from '../core/util';

interface Drawable { y: number; draw: () => void; }

export class Renderer {
  canvas: Canvas;
  x: CanvasRenderingContext2D;
  VW = 400;
  VH = 220;
  scale = 2;
  camX = 0;
  camY = 0;
  trauma = 0;
  shakeT = 0;
  parts = new Particles();
  dark: Canvas;
  dx: CanvasRenderingContext2D;
  /** Livello delle ombre proiettate: sagome bianche, poi colorate e fuse in un colpo solo (niente doppie ombre). */
  shc: Canvas;
  shx: CanvasRenderingContext2D;
  t = 0;
  reduceShake = false;
  private ambient: { x: number; y: number; vx: number; vy: number; s: number }[] = [];

  constructor(canvas: Canvas) {
    this.canvas = canvas;
    this.x = ctx2d(canvas);
    this.dark = makeCanvas(16, 16);
    this.dx = ctx2d(this.dark);
    this.shc = makeCanvas(16, 16);
    this.shx = ctx2d(this.shc);
    for (let i = 0; i < 26; i++) this.ambient.push({ x: Math.random() * 500, y: Math.random() * 300, vx: 4 + Math.random() * 6, vy: 2 + Math.random() * 4, s: Math.random() });
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.scale = Math.max(2, Math.round(Math.min(h / 200, w / 340)));
    this.VW = Math.ceil(w / this.scale);
    this.VH = Math.ceil(h / this.scale);
    this.canvas.width = this.VW;
    this.canvas.height = this.VH;
    this.canvas.style.width = `${this.VW * this.scale}px`;
    this.canvas.style.height = `${this.VH * this.scale}px`;
    this.dark.width = this.VW;
    this.dark.height = this.VH;
    this.x = ctx2d(this.canvas);
    this.dx = ctx2d(this.dark);
    this.shc.width = this.VW;
    this.shc.height = this.VH;
    this.shx = ctx2d(this.shc);
  }

  /** Converte coordinate dello schermo (pixel CSS) in coordinate del mondo. */
  screenToWorld(sx: number, sy: number) {
    return { x: sx / this.scale + this.camX, y: sy / this.scale + this.camY };
  }
  worldToScreen(wx: number, wy: number) {
    return { x: (wx - this.camX) * this.scale, y: (wy - this.camY) * this.scale };
  }

  addTrauma(v: number) { this.trauma = Math.min(1, this.trauma + v * (this.reduceShake ? 0.3 : 1)); }

  render(g: Game, dt: number) {
    this.t += dt;
    const p = g.player;
    // telecamera: segue con morbidezza e guarda un po' avanti verso la mira
    const look = p.moving || g.input.fire ? 14 : 4;
    const tx = p.x + Math.cos(p.aim) * look - this.VW / 2;
    const ty = p.y - 10 + Math.sin(p.aim) * look * 0.7 - this.VH / 2;
    if (!this.camX && !this.camY) { this.camX = tx; this.camY = ty; }
    const k = 1 - Math.pow(0.002, dt);
    this.camX = lerp(this.camX, tx, k);
    this.camY = lerp(this.camY, ty, k);
    // scossa da "trauma" (game-feel): seni sommati, non rumore casuale
    this.trauma = Math.max(0, this.trauma - dt * 1.6);
    this.shakeT += dt * 30;
    const sh = this.trauma * this.trauma;
    const ox = Math.round(sh * 7 * Math.sin(this.shakeT * 1.7) + sh * 3 * Math.sin(this.shakeT * 3.1));
    const oy = Math.round(sh * 5 * Math.sin(this.shakeT * 2.3) + sh * 2 * Math.sin(this.shakeT * 4.3));
    const cx = Math.round(this.camX) + ox, cy = Math.round(this.camY) + oy;
    this.parts.update(dt);
    const c = this.x;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = '#1b1612';
    c.fillRect(0, 0, this.VW, this.VH);
    c.setTransform(1, 0, 0, 1, -cx, -cy);
    this.emitAmbientFx(g, dt);
    // tetti: si dissolvono quando ci sei dentro
    const inside = g.map.bldAt(Math.floor(p.x / TILE), Math.floor((p.y - 2) / TILE));
    for (const b of g.map.buildings) {
      const want = b === inside || (p.level > 0 && b === inside) ? 1 : 0;
      b.fade = clamp(b.fade + (want ? dt * 4 : -dt * 3), 0, 1);
    }
    this.drawLevel(g, 0, cx, cy, null);
    if (p.level > 0 && inside) {
      // al piano di sopra: il mondo sotto si scurisce, si vede il piano dell'edificio
      c.fillStyle = 'rgba(10,8,14,0.45)';
      c.fillRect(cx, cy, this.VW, this.VH);
      for (let l = 1; l <= p.level; l++) this.drawLevel(g, l, cx, cy, inside);
    }
    this.drawOverlays(g, cx, cy);
    this.drawNight(g, cx, cy);
    this.drawAmbient(g, dt);
  }

  // ---------------- Livelli ----------------
  drawLevel(g: Game, level: number, cx: number, cy: number, only: Building | null) {
    const c = this.x, m = g.map;
    const x0 = Math.max(0, Math.floor(cx / TILE) - 1), y0 = Math.max(0, Math.floor(cy / TILE) - 1);
    const x1 = Math.min(m.W - 1, Math.ceil((cx + this.VW) / TILE) + 1), y1 = Math.min(m.H - 1, Math.ceil((cy + this.VH) / TILE) + 3);
    const inArea = (x: number, y: number) => !only || (x >= only.x && y >= only.y && x < only.x + only.w && y < only.y + only.h);
    // terreno
    const wf = Math.floor(this.t * 3);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (!inArea(x, y)) continue;
      const gr = m.groundAt(level, x, y);
      if (gr === G.VOID) {
        if (level > 0) { c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x * TILE, y * TILE, TILE, TILE); }
        continue;
      }
      const v = Math.floor(hash2(x, y, level) * 4);
      c.drawImage(gr === G.WATER ? waterTile(wf + x + y) : groundTile(gr, v), x * TILE, y * TILE);
      const my = GROUND_LAYER[gr];
      if (my !== undefined) {
        // i terreni vicini più "alti" sbordano con un orlo frastagliato
        const nb = (dx: number, dy: number) => { const n = m.groundAt(level, x + dx, y + dy); const l = GROUND_LAYER[n]; return l !== undefined && l > my ? n : -1; };
        const N = nb(0, -1), E = nb(1, 0), S = nb(0, 1), O = nb(-1, 0);
        if (N >= 0) c.drawImage(fringeTile(N, v, 0), x * TILE, y * TILE);
        if (E >= 0) c.drawImage(fringeTile(E, v, 1), x * TILE, y * TILE);
        if (S >= 0) c.drawImage(fringeTile(S, v, 2), x * TILE, y * TILE);
        if (O >= 0) c.drawImage(fringeTile(O, v, 3), x * TILE, y * TILE);
        if (N < 0 && E < 0) { const k = nb(1, -1); if (k >= 0) c.drawImage(fringeTile(k, v, 4), x * TILE, y * TILE); }
        if (S < 0 && E < 0) { const k = nb(1, 1); if (k >= 0) c.drawImage(fringeTile(k, v, 5), x * TILE, y * TILE); }
        if (S < 0 && O < 0) { const k = nb(-1, 1); if (k >= 0) c.drawImage(fringeTile(k, v, 6), x * TILE, y * TILE); }
        if (N < 0 && O < 0) { const k = nb(-1, -1); if (k >= 0) c.drawImage(fringeTile(k, v, 7), x * TILE, y * TILE); }
      }
      if (level === 0 && gr === G.GRASS && v === 3 && hash2(x, y, 11) < 0.3) {
        // ciuffi d'erba che ondeggiano al vento
        const sway = Math.round(Math.sin(this.t * 2 + x * 0.7) * 0.8);
        c.fillStyle = '#8a9a4c';
        c.fillRect(x * TILE + 5 + sway, y * TILE + 6, 1, 2);
        c.fillRect(x * TILE + 10 + sway, y * TILE + 9, 1, 2);
      }
    }
    // macchie a terra
    for (const d of this.parts.decals) {
      if (d.level !== level || (only && !inArea(Math.floor(d.x / TILE), Math.floor(d.y / TILE)))) continue;
      c.globalAlpha = Math.min(1, d.life / 4) * 0.9;
      this.blit(d.spr, d.x, d.y, d.rot, d.scale);
    }
    c.globalAlpha = 1;
    // oggetti piatti (sotto tutto)
    const items: Drawable[] = [];
    const seen = new Set<Prop>();
    for (let y = y0; y <= y1 + 2; y++) for (let x = x0; x <= x1; x++) {
      if (!inArea(x, y)) continue;
      const pr = m.propAt(level, x, y);
      if (pr && !seen.has(pr)) {
        seen.add(pr);
        if (FLAT.has(pr.kind)) this.drawProp(g, pr);
        else items.push({ y: (pr.y + pr.h) * TILE - 1, draw: () => this.drawProp(g, pr) });
      }
      const w = m.wallAt(level, x, y);
      if (w) items.push({ y: y * TILE + 15, draw: () => this.drawWall(g, level, x, y, w) });
    }
    if (level === 0 && !only) this.drawCastShadows(g, cx, cy, x0, y0, x1, y1);
    // particelle a terra
    for (const pt of this.parts.list) if (pt.floor && pt.level === level) this.drawParticle(pt);
    // attori, oggetti raccoglibili, lanci
    for (const a of g.actors) if (a.level === level && (!only || inArea(Math.floor(a.x / TILE), Math.floor(a.y / TILE)))) {
      if (a.x < cx - 40 || a.x > cx + this.VW + 40 || a.y < cy - 40 || a.y > cy + this.VH + 60) continue;
      items.push({ y: a.dead ? a.y - 8 : a.y, draw: () => this.drawActor(g, a) });
    }
    for (const k of g.pickups) if (k.level === level) items.push({ y: k.y, draw: () => this.drawPickup(k.kind, k.key, k.x, k.y, k.t) });
    for (const t of g.throws) if (t.level === level) items.push({ y: t.y, draw: () => this.drawThrow(t.kind, t.x, t.y, t.z) });
    // tetti e facciate (solo piano terra)
    if (level === 0) {
      for (const b of m.buildings) {
        if (b.fade >= 1) continue;
        if ((b.x + b.w) * TILE < cx - 20 || b.x * TILE > cx + this.VW + 20 || (b.y + b.h) * TILE < cy - 20 || (b.y - b.floors * 2) * TILE > cy + this.VH + 40) continue;
        items.push({ y: (b.y + b.h) * TILE + 0.5, draw: () => this.drawRoof(b) });
      }
      // cantieri del villaggio
      for (const con of g.op.building) {
        const pl = PLOTS.find((p) => p.id === con.plot)!;
        items.push({ y: (pl.y + pl.h) * TILE, draw: () => this.drawScaffold(pl, con.t / con.dur) });
      }
    }
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.draw();
    // proiettili
    for (const b of g.bullets) if (b.level === level) {
      c.globalCompositeOperation = 'lighter';
      this.blit(tracerSprite(), b.x - Math.cos(Math.atan2(b.vy, b.vx)) * 11, b.y - Math.sin(Math.atan2(b.vy, b.vx)) * 11, Math.atan2(b.vy, b.vx), 1);
      c.globalCompositeOperation = 'source-over';
    }
    // particelle in aria
    for (const pt of this.parts.list) if (!pt.floor && pt.level === level) this.drawParticle(pt);
  }

  blit(spr: Canvas, x: number, y: number, rot = 0, scale = 1, flip = false) {
    const c = this.x;
    if (!rot && scale === 1 && !flip) { c.drawImage(spr, Math.round(x - spr.width / 2), Math.round(y - spr.height / 2)); return; }
    c.save();
    c.translate(Math.round(x), Math.round(y));
    if (rot) c.rotate(rot);
    c.scale(flip ? -scale : scale, scale);
    c.drawImage(spr, -spr.width / 2, -spr.height / 2);
    c.restore();
  }

  drawParticle(pt: import('./particles').Particle) {
    const c = this.x;
    const t = clamp(pt.life / pt.max, 0, 1);
    const spr = typeof pt.spr === 'function' ? pt.spr(t) : pt.spr;
    const a = (pt.fade ? Math.min(1, t * 2.2) : 1) * (pt.alpha ?? 1);
    if (a <= 0.02) return;
    c.globalAlpha = a;
    if (pt.add) c.globalCompositeOperation = 'lighter';
    this.blit(spr, pt.x, pt.y - pt.z, pt.rot, pt.scale);
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
  }

  /**
   * Ombre proiettate dal sole: ogni oggetto proietta la propria sagoma schiacciata e inclinata
   * verso il basso; la direzione segue l'ora (mattina a sinistra, sera a destra) e si allunga al tramonto.
   */
  drawCastShadows(g: Game, cx: number, cy: number, x0: number, y0: number, x1: number, y1: number) {
    const dk = g.darkness;
    if (dk >= 0.95) return;
    const h = clamp(g.hour, 5, 20);
    const day = clamp((h - 6) / 12, 0, 1);              // 0 alba … 1 tramonto
    const kx = lerp(-0.85, 0.85, day);                    // inclinazione orizzontale
    const m = 0.32 + Math.abs(day - 0.5) * 0.5;           // lunghezza: corte a mezzogiorno
    const s = this.shx, m2 = g.map;
    s.setTransform(1, 0, 0, 1, 0, 0);
    s.clearRect(0, 0, this.VW, this.VH);
    s.fillStyle = '#fff';
    // proiezione: un punto alto z sopra la base (bx,by) finisce in (x + kx*z, by + m*z)
    const proj = (baseY: number) => s.setTransform(1, 0, -kx, -m, kx * baseY - cx, (1 + m) * baseY - cy);
    // muri e edifici: scatole proiettate timbrando la pianta lungo la direzione del sole
    const box = (wx: number, wy: number, ww: number, wh: number, hgt: number) => {
      const steps = Math.max(2, Math.ceil(hgt * Math.max(Math.abs(kx), m) / 2));
      for (let i = 0; i <= steps; i++) {
        const z = (hgt * i) / steps;
        s.fillRect(Math.round(wx + kx * z - cx), Math.round(wy + m * z - cy), ww, wh);
      }
    };
    s.setTransform(1, 0, 0, 1, 0, 0);
    for (let y = y0 - 2; y <= y1; y++) for (let x = x0 - 3; x <= x1; x++) {
      const w = m2.wallAt(0, x, y);
      if (!w) continue;
      const low = LOW_WALLS.has(w);
      box(x * TILE, y * TILE, TILE, TILE, low ? (w === Wl.FENCE ? 5 : 8) : WALL_H);
    }
    for (const b of m2.buildings) {
      if (b.floors < 2) continue;
      if ((b.x + b.w) * TILE < cx - 120 || b.x * TILE > cx + this.VW + 40 || (b.y + b.h) * TILE < cy - 40 || b.y * TILE > cy + this.VH + 40) continue;
      box(b.x * TILE, b.y * TILE, b.w * TILE, b.h * TILE, b.floors * WALL_H);
    }
    // oggetti: la loro sagoma
    const seen = new Set<Prop>();
    for (let y = y0 - 2; y <= y1 + 2; y++) for (let x = x0 - 3; x <= x1; x++) {
      const pr = m2.propAt(0, x, y);
      if (!pr || seen.has(pr) || FLAT.has(pr.kind) || (pr.state === 1 && (pr.kind === 'tree' || pr.kind === 'pine' || pr.kind === 'deadtree'))) continue;
      seen.add(pr);
      let state = pr.state;
      if (pr.kind === 'falo') state = g.op.lit ? 1 : 0;
      const spr = propSprite(pr.kind, pr.w, pr.h, pr.v, state);
      let sil = silCache.get(spr.c);
      if (!sil) { sil = silhouette(spr.c); silCache.set(spr.c, sil); }
      const baseY = (pr.y + pr.h) * TILE - 2;
      proj(baseY);
      s.drawImage(sil, pr.x * TILE + spr.ox, pr.y * TILE + spr.oy);
    }
    // personaggi
    for (const a of g.actors) {
      if (a.level !== 0 || a.dead || a.x < cx - 60 || a.x > cx + this.VW + 60 || a.y < cy - 40 || a.y > cy + this.VH + 80) continue;
      const spr = charSprites(a.look);
      const fr = a.face === 'side' ? spr.flashSide : a.face === 'down' ? spr.flashDown : spr.flashUp;
      const f = frameIndex(spr, a.moving, a.walk / 0.11, this.t, a.id * 0.37, a.scale);
      proj(Math.round(a.y));
      s.translate(Math.round(a.x), Math.round(a.y));
      s.scale((a.face === 'side' && a.flip ? -1 : 1) * a.scale, a.scale);
      s.drawImage(fr[f], -fr[f].width / 2, -fr[f].height + 1);
    }
    // colora le sagome e fondile sul terreno
    s.setTransform(1, 0, 0, 1, 0, 0);
    s.globalCompositeOperation = 'source-in';
    s.fillStyle = '#140e1c';
    s.fillRect(0, 0, this.VW, this.VH);
    s.globalCompositeOperation = 'source-over';
    const c = this.x;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 0.34 * (1 - dk);
    c.drawImage(this.shc, 0, 0);
    c.restore();
  }

  drawWall(g: Game, level: number, x: number, y: number, w: number) {
    const c = this.x, m = g.map;
    const art = wallArt(w);
    const low = LOW_WALLS.has(w);
    const H = low ? (w === Wl.FENCE ? 10 : w === Wl.HEDGE ? 9 : 8) : WALL_H;
    const px = x * TILE, py = y * TILE;
    const topY = py + 16 - H - 16;
    const isW = (xx: number, yy: number) => { const ww = m.wallAt(level, xx, yy); return ww !== Wl.NONE && LOW_WALLS.has(ww) === low; };
    const below = isW(x, y + 1);
    // faccia superiore
    if (w === Wl.FENCE) {
      // rete metallica: pali e fili, si vede attraverso
      const front = art.front[0];
      if (!below) c.drawImage(front, px, py + 16 - H);
      if (isW(x, y - 1) || isW(x, y + 1)) { c.fillStyle = '#8d939a'; c.fillRect(px + 7, topY + 6, 2, 16); c.fillStyle = '#6a7076'; c.fillRect(px + 8, topY + 6, 1, 16); }
      c.fillStyle = '#5a6066'; c.fillRect(px + 7, py + 16 - H - 2, 2, H + 2);
      return;
    }
    c.fillStyle = art.top;
    c.fillRect(px, topY, 16, 16);
    // bordi della faccia superiore dove non c'è altro muro
    c.fillStyle = art.topD;
    if (!isW(x - 1, y)) c.fillRect(px, topY, 1, 16);
    if (!isW(x + 1, y)) c.fillRect(px + 15, topY, 1, 16);
    if (!isW(x, y - 1)) c.fillRect(px, topY, 16, 1);
    c.fillStyle = 'rgba(255,255,255,0.08)';
    if (!isW(x, y - 1)) c.fillRect(px + 1, topY + 1, 14, 1);
    // fronte visibile solo se sotto non c'è muro
    if (!below) {
      const v = Math.floor(hash2(x, y, 3) * 3);
      c.drawImage(art.front[v], px, py + 16 - H);
    }
    // muri costruiti danneggiati: crepe
    if (level === 0 && PLAYER_WALLS.has(w)) {
      const k = m.idx(x, y);
      const pc = Object.values(PIECE_BY_ID).find((p) => p.wall === w);
      const r = pc ? m.wallHp[k] / pc.hp : 1;
      if (r < 0.66) {
        c.fillStyle = '#1b1520';
        const s = hash2(x, y, 5) * 6;
        c.fillRect(px + 3 + s, py + 16 - H + 2, 1, 4); c.fillRect(px + 4 + s, py + 16 - H + 5, 1, 3);
        if (r < 0.33) { c.fillRect(px + 10 - s, py + 16 - H + 3, 1, 5); c.fillRect(px + 9 - s, topY + 6, 3, 1); }
      }
    }
  }

  drawRoof(b: Building) {
    const c = this.x;
    const alpha = 1 - b.fade;
    if (alpha <= 0) return;
    c.globalAlpha = alpha;
    const extra = (b.floors - 1) * WALL_H;
    const top = b.y * TILE - WALL_H - extra;
    // facciata dei piani superiori
    if (b.floors > 1) {
      const art = wallArt(b.kind === 'appartamenti' || b.kind === 'casa' ? Wl.BRICK : Wl.CONCRETE);
      const win = wallArt(Wl.WINDOW);
      for (let f = 1; f < b.floors; f++) for (let i = 0; i < b.w; i++) {
        const fy = (b.y + b.h) * TILE - WALL_H - f * WALL_H;
        c.drawImage((i + f) % 3 === 1 ? win.front[0] : art.front[(i + f) % 3], (b.x + i) * TILE, fy);
      }
    }
    const pitched = b.roof === 'red' || b.roof === 'slate' || b.roof === 'green' || b.roof === 'wood';
    for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) {
      const rx = (b.x + i) * TILE, ry = top + j * TILE;
      c.drawImage(roofTile(b.roof, (i + j) % 2), rx, ry);
      if (pitched) {
        // falde: metà alta più chiara, metà bassa più scura
        const half = j < b.h / 2;
        c.fillStyle = half ? 'rgba(255,240,210,0.07)' : 'rgba(0,0,0,0.12)';
        c.fillRect(rx, ry, 16, 16);
      }
    }
    // colmo e grondaie
    if (pitched) {
      const ry = top + Math.floor(b.h / 2) * TILE - 1;
      c.fillStyle = '#2a1e18'; c.fillRect(b.x * TILE, ry, b.w * TILE, 2);
      c.fillStyle = 'rgba(255,230,190,0.25)'; c.fillRect(b.x * TILE, ry - 1, b.w * TILE, 1);
    } else {
      c.fillStyle = 'rgba(0,0,0,0.25)';
      c.fillRect(b.x * TILE, top, b.w * TILE, 2);
      c.fillRect(b.x * TILE, top, 2, b.h * TILE);
      c.fillRect((b.x + b.w) * TILE - 2, top, 2, b.h * TILE);
    }
    c.fillStyle = '#1b1520';
    c.fillRect(b.x * TILE - 1, top + b.h * TILE - 1, b.w * TILE + 2, 2);
    c.fillRect(b.x * TILE - 1, top - 1, b.w * TILE + 2, 1);
    c.fillRect(b.x * TILE - 1, top, 1, b.h * TILE);
    c.fillRect((b.x + b.w) * TILE, top, 1, b.h * TILE);
    // camino che fuma sulle case
    if (pitched && b.village) {
      const chx = (b.x + b.w - 2) * TILE, chy = top + 4;
      c.fillStyle = '#5e3226'; c.fillRect(chx, chy, 5, 8); c.fillStyle = '#8c4a36'; c.fillRect(chx, chy, 5, 2);
      if (Math.random() < 0.06) this.parts.add({ x: chx + 2, y: chy - 2, level: 0, spr: puffSprite(Math.floor(Math.random() * 4)), life: 2, vx: 6, vy: -10, scale: 0.4, grow: 0.5, alpha: 0.4 });
    }
    c.globalAlpha = 1;
  }

  drawScaffold(pl: { x: number; y: number; w: number; h: number }, prog: number) {
    const c = this.x;
    const x0 = pl.x * TILE, y0 = pl.y * TILE, w = pl.w * TILE, h = pl.h * TILE;
    // pavimento in costruzione e muri che crescono dal basso
    const rise = Math.floor(prog * WALL_H);
    c.fillStyle = '#7d5634'; c.fillRect(x0 + 2, y0 + 2, w - 4, h - 4);
    for (let i = 0; i < pl.w; i++) { c.fillStyle = '#8c4a36'; c.fillRect(x0 + i * TILE, y0 + h - rise, 16, rise); c.fillStyle = '#5e3226'; c.fillRect(x0 + i * TILE, y0 + h - rise, 16, 1); }
    // impalcatura: pali e assi
    c.fillStyle = '#a8865a';
    for (let i = 0; i <= pl.w; i += 2) { c.fillRect(x0 + i * TILE - 1, y0 - 18, 2, h + 18); }
    c.fillStyle = '#8a6440';
    for (let j = 0; j < 3; j++) c.fillRect(x0 - 2, y0 - 16 + j * 10, w + 4, 2);
    c.fillStyle = '#c9a42a';
    c.fillRect(x0 + w / 2 - 12, y0 - 26, 24, 5);
    c.fillStyle = '#1b1520';
    c.fillRect(x0 + w / 2 - 12 + Math.floor(24 * prog), y0 - 26, 24 - Math.floor(24 * prog), 5);
  }

  drawProp(g: Game, pr: Prop) {
    const c = this.x;
    let state = pr.state;
    if (pr.kind === 'falo') state = g.op.lit ? 1 : 0;
    if (pr.kind === 'lamppost') state = g.darkness > 0.3 && this.lampOn(g, pr) ? 1 : 0;
    if (pr.kind === 'tree' || pr.kind === 'pine' || pr.kind === 'deadtree') {
      if (pr.state === 1) {
        // ceppo
        c.fillStyle = '#5a3e26'; c.fillRect(pr.x * TILE + 5, pr.y * TILE + 8, 6, 5);
        c.fillStyle = '#9a7450'; c.fillRect(pr.x * TILE + 5, pr.y * TILE + 7, 6, 2);
        c.fillStyle = '#1b1520'; c.fillRect(pr.x * TILE + 4, pr.y * TILE + 13, 8, 1);
        return;
      }
    }
    const spr = propSprite(pr.kind, pr.w, pr.h, pr.v, state);
    const px = pr.x * TILE, py = pr.y * TILE;
    // ombra di contatto sotto la base (l'ombra lunga è nel livello delle ombre proiettate)
    if (!FLAT.has(pr.kind) && pr.level === 0) { const sw = Math.min(40, pr.w * 12); c.globalAlpha = 0.6; c.drawImage(shadowSprite(sw), px + pr.w * 8 - sw / 2, py + pr.h * TILE - 3); c.globalAlpha = 1; }
    // gli alberi ondeggiano leggermente
    if ((pr.kind === 'tree' || pr.kind === 'pine') && pr.state !== 1) {
      c.globalAlpha = 0.5; c.drawImage(shadowSprite(14), px + 8 - 7, py + 12); c.globalAlpha = 1;
      const sway = Math.sin(this.t * 1.3 + pr.x * 0.9 + pr.y * 0.4) * 0.6;
      c.save();
      c.translate(px + 8, py + 14);
      c.transform(1, 0, sway * 0.04, 1, 0, 0);
      c.drawImage(spr.c, spr.ox - 8, spr.oy - 14);
      c.restore();
    } else c.drawImage(spr.c, px + spr.ox, py + spr.oy);
    // contenitori ancora da frugare: un luccichio
    if ((pr.loot && !pr.opened) && Math.sin(this.t * 2 + pr.id) > 0.92 && pr.level === g.player.level) {
      c.globalCompositeOperation = 'lighter';
      this.blit(glintSprite(1), px + pr.w * 8 + 3, py + spr.oy + 2);
      c.globalCompositeOperation = 'source-over';
    }
    if (pr.kind === 'turret') {
      const aim = (pr as Prop & { aim?: number }).aim ?? 0;
      this.blit(weaponSprite('smg'), px + 8, py - 4, aim, 1, false);
    }
  }

  lampOn(g: Game, pr: Prop) {
    if (pr.bld >= 0) return false;
    if (!inTerritory(pr.x, pr.y, CORE, g.op.level)) return false;
    return g.map.props.some((x) => x.kind === 'generator');
  }

  drawActor(g: Game, a: Actor) {
    const c = this.x;
    const spr = charSprites(a.look);
    const frames = a.face === 'side' ? (a.hitFlash > 0 ? spr.flashSide : spr.side) : a.face === 'down' ? (a.hitFlash > 0 ? spr.flashDown : spr.down) : (a.hitFlash > 0 ? spr.flashUp : spr.up);
    const f = frameIndex(spr, a.moving, a.walk / 0.11, this.t, a.id * 0.37, a.scale);
    const s = a.scale;
    if (a.dead) {
      // a terra, ruotato: svanisce lentamente
      c.globalAlpha = clamp(1 - (a.deadT - 15) / 8, 0, 1);
      c.save();
      c.translate(Math.round(a.x), Math.round(a.y - 4));
      const fall = Math.min(1, a.deadT * 5);
      c.rotate((a.flip ? -1 : 1) * Math.PI / 2 * (1 - Math.pow(1 - fall, 3)));
      c.scale(s, s);
      const rest = spr.side[spr.walkN ?? 8];
      c.drawImage(rest, -rest.width / 2, -rest.height + 4);
      c.restore();
      c.globalAlpha = 1;
      return;
    }
    const sh = shadowSprite(Math.round(12 * s));
    c.drawImage(sh, Math.round(a.x - sh.width / 2), Math.round(a.y - sh.height / 2));
    // squash & stretch (natural-motion): rimbalzo del passo e schiacciamento all'impatto
    a.squash = Math.max(0, a.squash - 0.016 * 4);
    const bob = 0; // il sollevamento del passo è già disegnato nelle pose
    const sq = 1 + a.squash * Math.sin(a.squash * 20) * 0.5;
    const sy = s * (1 - (sq - 1));
    const sx = s * sq;
    const ax = Math.round(a.x), ay = Math.round(a.y - bob);
    const weaponBehind = a.face === 'up';
    const w = WEAPONS[a === g.player ? g.pd.slots[g.pd.slot] || 'fists' : a.weapon];
    if (weaponBehind && w && w.art !== 'fists' && a.weapon !== 'claw') this.drawWeapon(a, w.art, ax, ay, s);
    c.save();
    c.translate(ax, ay);
    c.scale(a.face === 'side' && a.flip ? -sx : sx, sy);
    c.drawImage(frames[f], -frames[f].width / 2, -frames[f].height + 1);
    c.restore();
    if (!weaponBehind && w && w.art !== 'fists' && a.weapon !== 'claw') this.drawWeapon(a, w.art, ax, ay, s);
    // bruciature
    if (a.burn > 0 && Math.random() < 0.4) this.parts.fire('flame', a.x + (Math.random() - 0.5) * 8, a.y - Math.random() * 14 * s, a.level);
    // barra della vita dei nemici feriti
    if ((a.team === 'zombie' || a.team === 'hostile') && a.hp < a.maxHp) {
      const bw = a.boss ? 30 : 14, bx = Math.round(a.x - bw / 2), by = Math.round(a.y - frames[f].height * s - 2);
      c.fillStyle = '#1b1520'; c.fillRect(bx - 1, by - 1, bw + 2, 4);
      c.fillStyle = '#5a1a1a'; c.fillRect(bx, by, bw, 2);
      c.fillStyle = a.team === 'zombie' ? '#9ad04a' : '#e05a3a'; c.fillRect(bx, by, Math.ceil(bw * a.hp / a.maxHp), 2);
    }
    // aura del Canto sugli zombie potenziati
    if (a.buff > 0.3 && Math.random() < 0.15) this.parts.add({ x: a.x + (Math.random() - 0.5) * 10, y: a.y - 10, level: a.level, spr: glintSprite(0, '#3ef0c0'), life: 0.5, vy: -20, add: true, scale: 0.5 });
  }

  drawWeapon(a: Actor, art: Parameters<typeof weaponSprite>[0], ax: number, ay: number, s: number) {
    const ws = weaponSprite(art);
    const c = this.x;
    const melee = art === 'bat' || art === 'machete' || art === 'axe' || art === 'pipe';
    let ang = a.aim;
    // fendente: la lama descrive un arco (anticipazione + rilascio)
    if (melee) {
      const t = a.attackAnim;
      const swing = t > 0 ? (t > 0.75 ? -1.3 * ((1 - t) / 0.25) : -1.3 + 2.6 * (1 - Math.pow(t / 0.75, 2))) : -0.9;
      ang += swing * (Math.cos(a.aim) < 0 ? -1 : 1);
    }
    const recoil = !melee && a.attackAnim > 0.6 ? -2 : 0;
    const hx = ax + Math.cos(a.aim) * (6 + recoil), hy = ay - 18 * s + Math.sin(a.aim) * 3 + (a.moving && Math.abs(Math.sin(a.walk * Math.PI)) > 0.7 ? -1 : 0);
    c.save();
    c.translate(Math.round(hx), Math.round(hy));
    c.rotate(ang);
    if (Math.cos(ang) < 0) c.scale(1, -1);
    c.drawImage(ws, -4, -4);
    c.restore();
  }

  drawPickup(kind: string, key: string, x: number, y: number, t: number) {
    const c = this.x;
    const bob = Math.sin(t * 4) * 1.5;
    c.drawImage(shadowSprite(8), Math.round(x - 4), Math.round(y - 1));
    if (kind === 'weapon') {
      this.blit(weaponSprite(WEAPONS[key]?.art ?? 'pistol'), x, y - 4 + bob, -0.3);
    } else {
      const col: Record<string, string> = { legno: '#b8864a', rottami: '#9a8a78', metallo: '#c8d0d8', stoffa: '#c8a8d0', componenti: '#5ad0a0', cibo: '#e0a040', acqua: '#5aa8e8', medicine: '#e86a6a', carburante: '#d8c040', bossoli: '#ffcf5a', zaino: '#7a5a3a' };
      const cc = kind === 'ammo' ? '#d8c070' : kind === 'item' ? '#e8e0d0' : kind === 'bag' ? '#7a5a3a' : col[key] ?? '#fff';
      const px = Math.round(x - 3), py = Math.round(y - 7 + bob);
      c.fillStyle = '#1b1520'; c.fillRect(px - 1, py - 1, 8, 7);
      c.fillStyle = cc; c.fillRect(px, py, 6, 5);
      c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(px, py, 6, 1); c.fillRect(px, py, 1, 3);
      if (kind === 'ammo') { c.fillStyle = '#8a6a20'; c.fillRect(px + 1, py + 2, 1, 3); c.fillRect(px + 3, py + 2, 1, 3); }
      if (kind === 'bag') { c.fillStyle = '#4a3420'; c.fillRect(px + 1, py + 2, 4, 1); }
    }
    if (Math.sin(t * 3 + x) > 0.85) { c.globalCompositeOperation = 'lighter'; this.blit(glintSprite(0), x + 3, y - 8 + bob); c.globalCompositeOperation = 'source-over'; }
  }

  drawThrow(kind: string, x: number, y: number, z: number) {
    const c = this.x;
    c.drawImage(shadowSprite(6), Math.round(x - 3), Math.round(y - 1));
    const px = Math.round(x), py = Math.round(y - z - 4);
    if (kind === 'granata') { c.fillStyle = '#1b1520'; c.fillRect(px - 2, py - 2, 5, 5); c.fillStyle = '#4a5a3a'; c.fillRect(px - 1, py - 1, 3, 3); c.fillStyle = '#c8ccd0'; c.fillRect(px, py - 3, 1, 1); }
    else { c.fillStyle = '#1b1520'; c.fillRect(px - 2, py - 3, 4, 6); c.fillStyle = '#7ab05a'; c.fillRect(px - 1, py - 2, 2, 4); this.parts.fire('flame', px, py - 4, 0); }
  }

  // ---------------- Interfaccia nel mondo ----------------
  drawOverlays(g: Game, cx: number, cy: number) {
    const c = this.x, p = g.player;
    // fantasma della costruzione
    if (g.buildPiece && g.ghost) {
      const piece = PIECE_BY_ID[g.buildPiece] as (typeof PIECE_BY_ID)[string] | undefined;
      const ok = piece ? g.placeCheck(piece, g.ghost.x, g.ghost.y).ok : true;
      const gx = g.ghost.x * TILE, gy = g.ghost.y * TILE;
      c.globalAlpha = 0.55 + Math.sin(this.t * 6) * 0.15;
      if (!piece) {
        // demolizione: crepe che pulsano sulla cella
        const k = 1 + Math.sin(this.t * 8) * 0.5;
        c.fillStyle = '#ff7a3a';
        for (let i = 0; i < 7; i++) { c.fillRect(gx + 3 + i * 1.5, gy + 3 + ((i * 5) % 9) * k * 0.6, 2, 1); c.fillRect(gx + 12 - i, gy + 4 + i * 1.4, 1, 2); }
      } else if (piece.wall) {
        const art = wallArt(piece.wall);
        c.fillStyle = art.top; c.fillRect(gx, gy - WALL_H, 16, 16); c.drawImage(art.front[0], gx, gy + 16 - (LOW_WALLS.has(piece.wall) ? 8 : WALL_H));
      } else if (piece.prop) {
        const s = propSprite(piece.prop.kind, piece.prop.w, piece.prop.h, 0, 0);
        c.drawImage(s.c, gx + s.ox, gy + s.oy);
      } else if (piece.floor !== undefined) c.drawImage(groundTile(piece.floor, 0), gx, gy);
      c.globalAlpha = 1;
      // cornice di pixel lampeggiante agli angoli
      const w = (piece?.prop?.w ?? 1) * 16, h = (piece?.prop?.h ?? 1) * 16;
      c.fillStyle = !piece ? '#ffaa3a' : ok ? '#7aff7a' : '#ff5a4a';
      for (const [ox, oy] of [[0, 0], [w - 3, 0], [0, h - 1], [w - 3, h - 1]]) c.fillRect(gx + ox, gy + oy, 3, 1);
      for (const [ox, oy] of [[0, 0], [w - 1, 0], [0, h - 3], [w - 1, h - 3]]) c.fillRect(gx + ox, gy + oy, 1, 3);
      // confine del territorio: piccole fiaccole di luce lungo il bordo
      const R = TERRITORY[g.op.level - 1] * TILE;
      for (let i = 0; i < 64; i++) {
        const an = (i / 64) * Math.PI * 2 + this.t * 0.05;
        const tx = (CORE.x + 1) * TILE + Math.cos(an) * R, ty = (CORE.y + 1) * TILE + Math.sin(an) * R;
        if (tx < cx - 10 || tx > cx + this.VW + 10 || ty < cy - 10 || ty > cy + this.VH + 10) continue;
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = 0.5 + Math.sin(this.t * 3 + i) * 0.3;
        this.blit(glintSprite(0, '#ffd27a'), tx, ty);
        c.globalAlpha = 1;
        c.globalCompositeOperation = 'source-over';
      }
    }
    // indicatore di interazione e barra di avanzamento
    if (g.focus && !g.buildPiece) {
      const f = g.focus;
      const bob = Math.round(Math.sin(this.t * 5) * 1.5);
      c.globalCompositeOperation = 'lighter';
      this.blit(glintSprite(1, '#ffe68a'), f.x, f.y - 16 + bob);
      c.globalCompositeOperation = 'source-over';
      if (g.interactT > 0 && f.dur > 0) {
        const r = clamp(g.interactT / f.dur, 0, 1);
        const bx = Math.round(p.x - 10), by = Math.round(p.y - 34);
        c.fillStyle = '#1b1520'; c.fillRect(bx - 1, by - 1, 22, 5);
        c.fillStyle = '#3a3028'; c.fillRect(bx, by, 20, 3);
        for (let i = 0; i < Math.floor(r * 10); i++) { c.fillStyle = i % 2 ? '#ffd24a' : '#ffe68a'; c.fillRect(bx + i * 2, by, 2, 3); }
      }
    }
    // obiettivo della missione
    const mk = g.marker();
    if (mk && (mk.level === p.level || p.level === 0)) {
      const sx = mk.x - cx, sy = mk.y - cy;
      const onScreen = sx > 8 && sx < this.VW - 8 && sy > 20 && sy < this.VH - 8;
      if (onScreen) this.drawArrow(mk.x, mk.y - 28 + Math.sin(this.t * 4) * 3, Math.PI / 2);
      else {
        const ang = Math.atan2(mk.y - (cy + this.VH / 2), mk.x - (cx + this.VW / 2));
        const ex = cx + this.VW / 2 + Math.cos(ang) * (this.VW / 2 - 70), ey = cy + this.VH / 2 + Math.sin(ang) * (this.VH / 2 - 40);
        this.drawArrow(ex, ey, ang);
      }
    }
  }

  drawArrow(x: number, y: number, ang: number) {
    const c = this.x;
    c.save();
    c.translate(Math.round(x), Math.round(y));
    c.rotate(ang);
    const pulse = 0.75 + Math.sin(this.t * 6) * 0.25;
    c.globalAlpha = pulse;
    // freccia a pixel con contorno
    const px = (xx: number, yy: number, col: string) => { c.fillStyle = col; c.fillRect(xx, yy, 1, 1); };
    const rows = [[-6, 3], [-5, 3], [-4, 3], [-3, 3], [-2, 3], [-1, 5], [0, 4], [1, 3], [2, 2], [3, 1], [4, 0]];
    for (const [dx, half] of rows) for (let yy = -half - 1; yy <= half + 1; yy++) px(dx, yy, '#1b1520');
    for (const [dx, half] of rows) for (let yy = -half; yy <= half; yy++) px(dx, yy, dx > 1 ? '#fff2b0' : '#ffcf5a');
    c.restore();
    c.globalAlpha = 1;
  }

  // ---------------- Notte e luci ----------------
  drawNight(g: Game, cx: number, cy: number) {
    const d = g.darkness;
    const c = this.x;
    const lights: { x: number; y: number; r: number; col?: string; a?: number }[] = [];
    const p = g.player;
    const flick = (k: number) => 1 + Math.sin(this.t * 13 + k) * 0.04 + Math.sin(this.t * 7.3 + k * 2) * 0.03;
    if (g.op.lit) lights.push({ x: CORE.x * TILE + 16, y: CORE.y * TILE + 12, r: 110 * flick(1), col: 'rgba(255,150,60,0.35)' });
    for (const pr of g.map.props) {
      const px = pr.x * TILE + 8, py = pr.y * TILE;
      if (px < cx - 120 || px > cx + this.VW + 120 || py < cy - 120 || py > cy + this.VH + 120) continue;
      if (pr.kind === 'brazier') lights.push({ x: px, y: py, r: 60 * flick(pr.id), col: 'rgba(255,140,50,0.3)' });
      else if (pr.kind === 'lamppost' && this.lampOn(g, pr)) lights.push({ x: px + 4, y: py - 20, r: 80, col: 'rgba(255,230,160,0.2)' });
      else if (pr.kind === 'repeater' && pr.state === 0) lights.push({ x: px, y: py - 20, r: 50 + Math.sin(this.t * 4) * 8, col: 'rgba(62,240,192,0.3)' });
      else if (pr.kind === 'eco_core' && pr.state === 0) lights.push({ x: px + 8, y: py, r: 70 + Math.sin(this.t * 3) * 10, col: 'rgba(62,240,192,0.35)' });
      else if (pr.kind === 'antenna') lights.push({ x: px, y: py - 46, r: 16 * (Math.sin(this.t * 3) > 0 ? 1 : 0.4), col: 'rgba(255,70,50,0.5)' });
    }
    for (const f of g.fires) lights.push({ x: f.x, y: f.y, r: 70 * flick(f.x), col: 'rgba(255,140,50,0.35)' });
    for (const l of this.parts.lights) if (l.level === p.level || l.level === 0) lights.push({ x: l.x, y: l.y, r: l.r * (0.6 + 0.4 * l.life / l.max), col: l.col, a: l.life / l.max });
    // finestre accese delle case del villaggio
    for (const b of g.map.buildings) if (b.village && b.fade < 1) lights.push({ x: (b.x + b.w / 2) * TILE, y: (b.y + b.h) * TILE - 4, r: 34, col: 'rgba(255,200,110,0.25)' });
    // luci colorate (additive) anche di giorno, deboli
    c.globalCompositeOperation = 'lighter';
    for (const l of lights) if (l.col) {
      const gl = glowSprite(64, l.col);
      c.globalAlpha = (0.25 + d * 0.75) * (l.a ?? 1);
      c.drawImage(gl, l.x - l.r * 0.7, l.y - l.r * 0.7, l.r * 1.4, l.r * 1.4);
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    if (d <= 0.01) return;
    // buio: un velo blu notte con i buchi di luce
    const dx = this.dx;
    dx.globalCompositeOperation = 'source-over';
    dx.clearRect(0, 0, this.VW, this.VH);
    const dusk = g.hour > 12 ? clamp((21.5 - g.hour) / 3, 0, 1) : 0;
    dx.fillStyle = `rgba(${Math.round(lerp(8, 60, dusk))},${Math.round(lerp(10, 26, dusk))},${Math.round(lerp(30, 40, dusk))},${(d * 0.8).toFixed(3)})`;
    dx.fillRect(0, 0, this.VW, this.VH);
    dx.globalCompositeOperation = 'destination-out';
    const lamp = lightSprite(64);
    // lanterna del giocatore
    lights.push({ x: p.x, y: p.y - 8, r: 70 });
    for (const a of g.actors) if (a.team === 'ally' && !a.dead && a.level === p.level) lights.push({ x: a.x, y: a.y - 8, r: 34 });
    for (const l of lights) {
      dx.globalAlpha = l.a !== undefined ? clamp(l.a * 1.2, 0, 1) : 1;
      dx.drawImage(lamp, l.x - cx - l.r, l.y - cy - l.r, l.r * 2, l.r * 2);
    }
    dx.globalAlpha = 1;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.dark, 0, 0);
    c.setTransform(1, 0, 0, 1, -cx, -cy);
  }

  /** Effetti continui del mondo: fiamme del falò, bracieri, ripetitori, nucleo. */
  emitAmbientFx(g: Game, dt: number) {
    if (g.op.lit && Math.random() < dt * 22) this.parts.fire('flame', CORE.x * TILE + 16 + (Math.random() - 0.5) * 12, CORE.y * TILE + 16 + (Math.random() - 0.5) * 6, 0);
    if (g.op.lit && Math.random() < dt * 4) this.parts.add({ x: CORE.x * TILE + 16, y: CORE.y * TILE + 4, level: 0, spr: glintSprite(0, '#ffb04a'), life: 1.2, vx: (Math.random() - 0.5) * 20, vy: -40, add: true, scale: 0.5, drag: 0.02 });
    if (Math.random() < dt * 8) {
      const cx = this.camX, cy = this.camY;
      for (const pr of g.map.props) {
        if (pr.x * TILE < cx - 30 || pr.x * TILE > cx + this.VW + 30 || pr.y * TILE < cy - 30 || pr.y * TILE > cy + this.VH + 30) continue;
        if (pr.kind === 'brazier') this.parts.fire('flame', pr.x * TILE + 8 + (Math.random() - 0.5) * 4, pr.y * TILE + 4, pr.level);
        if (pr.kind === 'repeater' && pr.state === 0 && Math.random() < 0.15) this.parts.add({ x: pr.x * TILE + 8, y: pr.y * TILE - 28, level: pr.level, spr: (t) => songSprite(Math.floor((1 - t) * 10)), life: 1, add: true, scale: 0.8 });
        if (pr.kind === 'eco_core' && pr.state === 0 && Math.random() < 0.2) this.parts.add({ x: pr.x * TILE + 8, y: pr.y * TILE - 10, level: pr.level, spr: (t) => songSprite(Math.floor((1 - t) * 10)), life: 1, add: true, scale: 1.2 });
        if (pr.kind === 'generator' && Math.random() < 0.15) this.parts.add({ x: pr.x * TILE + 4, y: pr.y * TILE - 4, level: 0, spr: puffSprite(Math.floor(Math.random() * 4)), life: 1.2, vy: -12, vx: 4, scale: 0.3, grow: 0.4, alpha: 0.5 });
      }
    }
  }

  /** Cenere che cade sullo schermo: atmosfera da fine del mondo. */
  drawAmbient(g: Game, dt: number) {
    const c = this.x;
    c.setTransform(1, 0, 0, 1, 0, 0);
    const night = g.darkness;
    for (const a of this.ambient) {
      a.x += (a.vx + Math.sin(this.t + a.s * 10) * 3) * dt;
      a.y += a.vy * dt;
      if (a.x > this.VW + 4) a.x = -4;
      if (a.y > this.VH + 4) { a.y = -4; a.x = Math.random() * this.VW; }
      c.fillStyle = night > 0.5 ? 'rgba(160,170,200,0.35)' : 'rgba(220,210,190,0.45)';
      c.fillRect(Math.round(a.x), Math.round(a.y), a.s > 0.7 ? 2 : 1, 1);
    }
    void flameSprite;
  }
}

const silCache = new WeakMap<Canvas, Canvas>();
const FLAT = new Set(['stairs', 'corpse', 'crops', 'spikes', 'papers', 'trash']);
