// Particelle ed effetti: ogni evento del gioco diventa una piccola animazione fatta di pixel.

import { muzzleSprite, splatSprite, flameSprite, puffSprite, smearSprite, glintSprite, chunkSprite, casingSprite, shockSprite, songSprite } from '../art/fx';
import type { Canvas } from '../art/pix';

export interface Particle {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  g: number; // gravità sull'altezza
  life: number; max: number;
  spr: Canvas | ((t: number) => Canvas);
  rot: number; vrot: number;
  scale: number; grow: number;
  add: boolean; // fusione additiva (luce)
  fade: boolean;
  level: number;
  drag: number;
  land?: 'splat' | 'stay' | 'bounce' | 'splatg';
  floor?: boolean; // disegnata sotto agli attori
  alpha?: number;
}

export interface Decal { x: number; y: number; spr: Canvas; life: number; max: number; rot: number; scale: number; grow: number; level: number; }
export interface Light { x: number; y: number; r: number; life: number; max: number; col: string; level: number; }

const R = Math.random;
const rr = (a: number, b: number) => a + R() * (b - a);

export class Particles {
  list: Particle[] = [];
  decals: Decal[] = [];
  lights: Light[] = [];

  add(p: Partial<Particle> & { x: number; y: number; spr: Particle['spr']; life: number; level: number }) {
    if (this.list.length > 900) this.list.shift();
    this.list.push({ z: 0, vx: 0, vy: 0, vz: 0, g: 0, max: p.life, rot: 0, vrot: 0, scale: 1, grow: 0, add: false, fade: true, drag: 0, ...p });
  }

  decal(x: number, y: number, spr: Canvas, level: number, life = 40, scale = 1, grow = 0) {
    if (this.decals.length > 260) this.decals.shift();
    this.decals.push({ x, y, spr, life, max: life, rot: Math.floor(R() * 4) * (Math.PI / 2), scale, grow, level });
  }

  light(x: number, y: number, r: number, life: number, col: string, level: number) {
    this.lights.push({ x, y, r, life, max: life, col, level });
  }

  update(dt: number) {
    for (const p of this.list) {
      p.life -= dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.drag) { const k = Math.pow(1 - p.drag, dt * 60); p.vx *= k; p.vy *= k; }
      p.rot += p.vrot * dt;
      p.scale += p.grow * dt;
      if (p.g || p.vz) {
        p.vz -= p.g * dt;
        p.z += p.vz * dt;
        if (p.z <= 0 && p.vz < 0) {
          p.z = 0;
          if (p.land === 'bounce' && Math.abs(p.vz) > 30) { p.vz = -p.vz * 0.4; p.vx *= 0.5; p.vy *= 0.5; p.vrot *= 0.5; }
          else if (p.land === 'splat' || p.land === 'splatg') { p.life = 0; if (R() < 0.5) this.decal(p.x, p.y, splatSprite(Math.floor(R() * 6), p.land === 'splatg' ? 'green' : 'red'), p.level, 30, 0.35 + R() * 0.3); }
          else if (p.land === 'stay' || p.land === 'bounce') { p.vz = 0; p.g = 0; p.vx = 0; p.vy = 0; p.vrot = 0; }
        }
      }
    }
    this.list = this.list.filter((p) => p.life > 0);
    for (const d of this.decals) { d.life -= dt; if (d.grow) d.scale = Math.min(d.scale + d.grow * dt, 1.4); }
    this.decals = this.decals.filter((d) => d.life > 0);
    for (const l of this.lights) l.life -= dt;
    this.lights = this.lights.filter((l) => l.life > 0);
  }

  // ---------------- Effetti ----------------
  fire(kind: string, x: number, y: number, level: number, a = 0, n = 0, col = '', s = 1) {
    switch (kind) {
      case 'muzzle': {
        this.add({ x, y, level, spr: muzzleSprite(Math.floor(R() * 3)), life: 0.06, rot: a, scale: s, add: true, fade: false });
        this.light(x, y, 56 * s, 0.07, 'rgba(255,200,120,0.55)', level);
        for (let i = 0; i < 2; i++) this.add({ x, y, level, spr: puffSprite(Math.floor(R() * 4)), life: rr(0.3, 0.6), vx: Math.cos(a) * rr(10, 30) + rr(-6, 6), vy: Math.sin(a) * rr(10, 30) - rr(4, 12), scale: 0.35, grow: 0.9, alpha: 0.5, drag: 0.05 });
        break;
      }
      case 'casing':
        this.add({ x, y, level, z: 4, spr: casingSprite(), life: 3, vx: Math.cos(a + Math.PI / 2 * (R() < 0.5 ? 1 : -1)) * rr(20, 40), vy: rr(-15, 5), vz: rr(50, 90), g: 300, vrot: rr(-20, 20), land: 'bounce', floor: true });
        break;
      case 'spark':
        for (let i = 0; i < 6; i++) { const an = a + Math.PI + rr(-1.1, 1.1); this.add({ x, y, level, spr: glintSprite(0, '#ffd27a'), life: rr(0.12, 0.3), vx: Math.cos(an) * rr(40, 110), vy: Math.sin(an) * rr(40, 110), scale: 0.5, add: true, drag: 0.08 }); }
        this.add({ x, y, level, spr: puffSprite(Math.floor(R() * 4), 'dust'), life: 0.4, scale: 0.4, grow: 0.8, alpha: 0.6 });
        this.light(x, y, 20, 0.06, 'rgba(255,210,140,0.4)', level);
        break;
      case 'blood': {
        const green = col === 'green';
        for (let i = 0; i < (n || 5); i++) {
          const an = a + rr(-0.9, 0.9), sp = rr(30, 90);
          this.add({ x, y: y + 8, z: 8, level, spr: chunkSprite(Math.floor(R() * 4), 'flesh'), life: 1.2, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp * 0.6, vz: rr(20, 70), g: 260, land: green ? 'splatg' : 'splat', scale: rr(0.4, 0.8), vrot: rr(-10, 10) });
        }
        this.add({ x, y, level, spr: puffSprite(Math.floor(R() * 4), green ? 'acid' : 'smoke'), life: 0.25, scale: 0.4, grow: 1.2, alpha: 0.35 });
        if (R() < 0.6) this.decal(x + rr(-4, 4), y + 9, splatSprite(Math.floor(R() * 6), green ? 'green' : 'red'), level, 35, rr(0.4, 0.7));
        break;
      }
      case 'death': {
        const green = col === 'green';
        this.decal(x, y + 2, splatSprite(Math.floor(R() * 6), green ? 'green' : 'red'), level, 50, 0.4 * s, 0.5);
        for (let i = 0; i < 10; i++) { const an = R() * Math.PI * 2, sp = rr(30, 100); this.add({ x, y: y - 4, z: 10, level, spr: chunkSprite(Math.floor(R() * 4), 'flesh'), life: 1.5, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp * 0.6, vz: rr(40, 110), g: 300, land: green ? 'splatg' : 'splat', vrot: rr(-12, 12) }); }
        for (let i = 0; i < 3; i++) this.add({ x: x + rr(-6, 6), y: y - rr(0, 8), level, spr: puffSprite(Math.floor(R() * 4), 'dust'), life: rr(0.5, 0.9), vy: -rr(5, 15), scale: 0.5, grow: 0.8, alpha: 0.6 });
        break;
      }
      case 'swing': {
        const c = col || 'w';
        this.add({ x, y, level, spr: (t) => smearSprite(Math.min(2, Math.floor((1 - t) * 3)), c), life: 0.16, rot: a, add: true, fade: true, scale: 1 });
        for (let i = 0; i < 3; i++) { const an = a + rr(-0.8, 0.8); this.add({ x: x + Math.cos(an) * 12, y: y + Math.sin(an) * 9, level, spr: glintSprite(0, '#ffffff'), life: 0.15, vx: Math.cos(an) * 50, vy: Math.sin(an) * 40, scale: 0.4, add: true }); }
        break;
      }
      case 'explosion': {
        const S = s || 1;
        this.light(x, y, 140 * S, 0.5, 'rgba(255,170,80,0.9)', level);
        for (let i = 0; i < 34 * S; i++) {
          const an = R() * Math.PI * 2, sp = rr(10, 90) * S;
          const v = Math.floor(R() * 3);
          this.add({ x, y, level, spr: (t) => flameSprite(Math.min(7, Math.floor((1 - t) * 8)), v), life: rr(0.45, 0.9), vx: Math.cos(an) * sp, vy: Math.sin(an) * sp * 0.65 - rr(5, 25), scale: rr(1, 1.8) * S, grow: 0.5, add: i % 3 !== 0, drag: 0.06, rot: R() * 6 });
        }
        this.add({ x, y: y + 6, level, spr: (t) => shockSprite(Math.min(7, Math.floor((1 - t) * 8))), life: 0.35, scale: S, floor: true });
        for (let i = 0; i < 14; i++) { const an = R() * Math.PI * 2, sp = rr(60, 160) * S; this.add({ x, y, z: 6, level, spr: chunkSprite(Math.floor(R() * 4), R() < 0.5 ? 'stone' : 'metal'), life: 1.6, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp * 0.6, vz: rr(60, 160), g: 320, land: 'bounce', vrot: rr(-15, 15) }); }
        for (let i = 0; i < 10 * S; i++) this.add({ x: x + rr(-12, 12) * S, y: y + rr(-8, 8) * S, level, spr: puffSprite(Math.floor(R() * 4)), life: rr(1.2, 2.2), vx: rr(-10, 10), vy: -rr(8, 22), scale: rr(0.8, 1.4) * S, grow: 0.6, alpha: 0.7, drag: 0.02 });
        this.decal(x, y + 6, splatSprite(Math.floor(R() * 6), 'oil'), level, 60, 1.2 * S);
        break;
      }
      case 'acidboom': {
        this.light(x, y, 80, 0.3, 'rgba(150,230,80,0.6)', level);
        for (let i = 0; i < 26; i++) { const an = R() * Math.PI * 2, sp = rr(30, 110); this.add({ x, y, z: 6, level, spr: chunkSprite(Math.floor(R() * 4), 'flesh'), life: 1.2, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp * 0.6, vz: rr(40, 120), g: 280, land: 'splatg' }); }
        for (let i = 0; i < 12; i++) { const an = R() * Math.PI * 2; this.add({ x, y, level, spr: puffSprite(Math.floor(R() * 4), 'acid'), life: rr(0.8, 1.5), vx: Math.cos(an) * rr(10, 40), vy: Math.sin(an) * rr(6, 25), scale: rr(0.8, 1.3), grow: 0.7, alpha: 0.75, drag: 0.04 }); }
        this.add({ x, y: y + 6, level, spr: (t) => shockSprite(Math.min(7, Math.floor((1 - t) * 8))), life: 0.3, scale: 0.8, floor: true });
        for (let i = 0; i < 3; i++) this.decal(x + rr(-14, 14), y + rr(-6, 10), splatSprite(Math.floor(R() * 6), 'green'), level, 50, rr(0.8, 1.2));
        break;
      }
      case 'step':
        if (R() < 0.5) this.add({ x: x + rr(-3, 3), y: y - 1, level, spr: puffSprite(Math.floor(R() * 4), 'dust'), life: 0.35, vy: -6, scale: 0.25, grow: 0.5, alpha: 0.45, floor: true });
        break;
      case 'dust':
        for (let i = 0; i < 4; i++) this.add({ x: x + rr(-6, 6), y: y + rr(-3, 3), level, spr: puffSprite(Math.floor(R() * 4), 'dust'), life: rr(0.4, 0.7), vx: rr(-15, 15), vy: -rr(4, 14), scale: 0.4, grow: 0.7, alpha: 0.6 });
        break;
      case 'dustburst':
        for (let i = 0; i < 16; i++) { const an = (i / 16) * Math.PI * 2; this.add({ x, y, level, spr: puffSprite(Math.floor(R() * 4), 'dust'), life: rr(0.4, 0.8), vx: Math.cos(an) * rr(40, 80), vy: Math.sin(an) * rr(20, 40), scale: 0.5, grow: 0.9, alpha: 0.7, drag: 0.08, floor: true }); }
        break;
      case 'chips':
        for (let i = 0; i < 4; i++) { const an = -Math.PI / 2 + rr(-1.2, 1.2); this.add({ x, y, z: 8, level, spr: chunkSprite(Math.floor(R() * 4), 'wood'), life: 1, vx: Math.cos(an) * rr(20, 60), vy: rr(-10, 10), vz: rr(40, 80), g: 260, land: 'stay', vrot: rr(-15, 15), floor: true }); }
        break;
      case 'sparkhit':
        for (let i = 0; i < 5; i++) { const an = R() * Math.PI * 2; this.add({ x, y, level, spr: glintSprite(0, '#ffd27a'), life: rr(0.15, 0.3), vx: Math.cos(an) * rr(40, 100), vy: Math.sin(an) * rr(40, 100) - 20, scale: 0.5, add: true, drag: 0.06 }); }
        this.light(x, y, 18, 0.05, 'rgba(255,210,140,0.4)', level);
        break;
      case 'treefall':
        for (let i = 0; i < 18; i++) { const an = R() * Math.PI * 2; this.add({ x: x + rr(-10, 10), y: y - rr(10, 30), z: 20, level, spr: chunkSprite(Math.floor(R() * 4), 'wood'), life: 1.4, vx: Math.cos(an) * rr(20, 60), vy: Math.sin(an) * rr(10, 30), vz: rr(10, 60), g: 160, land: 'stay', vrot: rr(-10, 10) }); }
        for (let i = 0; i < 6; i++) this.add({ x: x + rr(-10, 10), y: y + rr(-4, 4), level, spr: puffSprite(Math.floor(R() * 4), 'dust'), life: rr(0.6, 1), vy: -10, scale: 0.6, grow: 0.8, alpha: 0.6 });
        break;
      case 'lootopen':
        for (let i = 0; i < 5; i++) this.add({ x: x + rr(-6, 6), y: y + rr(-4, 4), level, spr: glintSprite(Math.floor(R() * 2)), life: rr(0.4, 0.8), vy: -rr(15, 35), add: true, scale: 0.7 });
        this.fire('dust', x, y + 6, level);
        break;
      case 'pickup':
        for (let i = 0; i < 4; i++) this.add({ x: x + rr(-4, 4), y: y - 4, level, spr: glintSprite(Math.floor(R() * 2)), life: rr(0.3, 0.6), vx: rr(-20, 20), vy: -rr(20, 50), add: true, scale: 0.6, drag: 0.05 });
        break;
      case 'levelup': {
        this.light(x, y - 10, 90, 1.2, 'rgba(255,220,120,0.7)', level);
        for (let i = 0; i < 40; i++) {
          const an = (i / 40) * Math.PI * 4, rad = 6 + i * 0.6;
          this.add({ x: x + Math.cos(an) * rad, y: y - 4 + Math.sin(an) * rad * 0.5, level, spr: glintSprite(Math.floor(R() * 3), i % 2 ? '#ffe68a' : '#ffffff'), life: 0.6 + i * 0.025, vy: -rr(30, 60), vx: Math.cos(an) * 10, add: true, scale: rr(0.6, 1) });
        }
        for (let i = 0; i < 12; i++) { const an = (i / 12) * Math.PI * 2; this.add({ x, y, level, spr: puffSprite(Math.floor(R() * 4), 'steam'), life: 0.6, vx: Math.cos(an) * 60, vy: Math.sin(an) * 30, scale: 0.5, grow: 0.8, alpha: 0.5, drag: 0.1, floor: true }); }
        break;
      }
      case 'heal':
        for (let i = 0; i < 16; i++) this.add({ x: x + rr(-8, 8), y: y - rr(0, 10), level, spr: glintSprite(Math.floor(R() * 2), '#8aff9a'), life: rr(0.6, 1.1), vy: -rr(15, 35), add: true, scale: rr(0.5, 0.9) });
        this.light(x, y - 8, 50, 0.6, 'rgba(120,255,150,0.5)', level);
        break;
      case 'construct':
        if (R() < 0.5) this.add({ x, y, level, spr: puffSprite(Math.floor(R() * 4), 'dust'), life: rr(0.5, 0.9), vy: -rr(5, 15), scale: 0.5, grow: 0.6, alpha: 0.6 });
        else for (let i = 0; i < 3; i++) { const an = -Math.PI / 2 + rr(-1, 1); this.add({ x, y: y - 6, level, spr: glintSprite(0, '#ffd27a'), life: 0.25, vx: Math.cos(an) * 60, vy: Math.sin(an) * 60, add: true, scale: 0.45, drag: 0.08 }); }
        break;
      case 'built': {
        const w = (s || 6) * 8;
        for (let i = 0; i < 40; i++) this.add({ x: x + rr(-w, w), y: y + rr(-w * 0.6, w * 0.6), level, spr: puffSprite(Math.floor(R() * 4), 'dust'), life: rr(0.8, 1.6), vx: rr(-20, 20), vy: -rr(5, 20), scale: rr(0.7, 1.3), grow: 0.7, alpha: 0.7, drag: 0.03 });
        for (let i = 0; i < 24; i++) this.add({ x: x + rr(-w, w), y: y - rr(0, w), level, spr: glintSprite(Math.floor(R() * 3)), life: rr(0.6, 1.4), vy: -rr(20, 50), add: true, scale: rr(0.6, 1) });
        break;
      }
      case 'place': {
        const mat = (col || 'wood') as 'wood' | 'metal' | 'stone';
        for (let i = 0; i < 6; i++) { const an = R() * Math.PI * 2; this.add({ x, y, z: 4, level, spr: chunkSprite(Math.floor(R() * 4), mat), life: 0.8, vx: Math.cos(an) * rr(20, 50), vy: Math.sin(an) * rr(10, 30), vz: rr(30, 70), g: 260, land: 'stay', floor: true }); }
        this.fire('dust', x, y + 6, level);
        break;
      }
      case 'chunks': case 'wallbreak': {
        const mat = (col || 'wood') as 'wood' | 'metal' | 'stone';
        const N = kind === 'wallbreak' ? 16 : n || 3;
        for (let i = 0; i < N; i++) { const an = R() * Math.PI * 2; this.add({ x: x + rr(-4, 4), y, z: 8, level, spr: chunkSprite(Math.floor(R() * 4), mat), life: 1.4, vx: Math.cos(an) * rr(20, 80), vy: Math.sin(an) * rr(10, 40), vz: rr(30, 100), g: 280, land: 'bounce', vrot: rr(-12, 12) }); }
        if (kind === 'wallbreak') for (let i = 0; i < 8; i++) this.add({ x: x + rr(-8, 8), y: y + rr(-6, 6), level, spr: puffSprite(Math.floor(R() * 4), 'dust'), life: rr(0.6, 1.1), vy: -rr(5, 15), scale: 0.7, grow: 0.8, alpha: 0.7 });
        break;
      }
      case 'flame': {
        const v = Math.floor(R() * 3);
        this.add({ x, y, level, spr: (t) => flameSprite(Math.min(7, Math.floor((1 - t) * 8)), v), life: rr(0.4, 0.8), vx: rr(-5, 5), vy: -rr(15, 35), scale: rr(0.7, 1.2), add: R() < 0.7, rot: R() * 6 });
        if (R() < 0.3) this.light(x, y, 50, 0.2, 'rgba(255,150,60,0.5)', level);
        break;
      }
      case 'molotov':
        for (let i = 0; i < 18; i++) { const an = R() * Math.PI * 2, v = Math.floor(R() * 3); this.add({ x, y, level, spr: (t) => flameSprite(Math.min(7, Math.floor((1 - t) * 8)), v), life: rr(0.4, 0.8), vx: Math.cos(an) * rr(20, 60), vy: Math.sin(an) * rr(10, 35) - 10, scale: rr(1, 1.5), add: true, drag: 0.05 }); }
        this.light(x, y, 90, 0.4, 'rgba(255,150,60,0.8)', level);
        this.decal(x, y + 4, splatSprite(Math.floor(R() * 6), 'oil'), level, 40, 1.4);
        break;
      case 'glass':
        for (let i = 0; i < 8; i++) { const an = R() * Math.PI * 2; this.add({ x, y, z: 4, level, spr: chunkSprite(Math.floor(R() * 4), 'glass'), life: 1, vx: Math.cos(an) * rr(20, 70), vy: Math.sin(an) * rr(10, 40), vz: rr(20, 60), g: 260, land: 'stay', floor: true }); }
        break;
      case 'scream':
        for (let i = 0; i < 18; i++) { const an = (i / 18) * Math.PI * 2; this.add({ x, y, level, spr: puffSprite(Math.floor(R() * 4), 'steam'), life: 0.7, vx: Math.cos(an) * 90, vy: Math.sin(an) * 50, scale: 0.4, grow: 0.6, alpha: 0.45, drag: 0.06 }); }
        break;
      case 'song':
        this.add({ x, y, level, spr: (t) => songSprite(Math.floor((1 - t) * 10)), life: 0.9, scale: 1.2, add: true });
        for (let i = 0; i < 8; i++) this.add({ x: x + rr(-14, 14), y: y + rr(-8, 8), level, spr: glintSprite(Math.floor(R() * 2), '#3ef0c0'), life: rr(0.5, 0.9), vy: -rr(10, 30), add: true, scale: 0.6 });
        this.light(x, y, 70, 0.6, 'rgba(62,240,192,0.6)', level);
        break;
      case 'rise':
        for (let i = 0; i < 10; i++) { const an = R() * Math.PI * 2; this.add({ x, y, z: 2, level, spr: chunkSprite(Math.floor(R() * 4), 'stone'), life: 1, vx: Math.cos(an) * rr(10, 40), vy: Math.sin(an) * rr(5, 20), vz: rr(30, 80), g: 260, land: 'stay', floor: true }); }
        this.fire('dust', x, y, level);
        break;
      case 'ignite':
        for (let i = 0; i < 24; i++) { const an = -Math.PI / 2 + rr(-1.3, 1.3), v = Math.floor(R() * 3); this.add({ x, y, level, spr: (t) => flameSprite(Math.min(7, Math.floor((1 - t) * 8)), v), life: rr(0.5, 1), vx: Math.cos(an) * rr(10, 50), vy: Math.sin(an) * rr(20, 70), scale: rr(1, 1.6), add: true, drag: 0.04 }); }
        for (let i = 0; i < 16; i++) this.add({ x: x + rr(-8, 8), y: y - rr(0, 10), level, spr: glintSprite(Math.floor(R() * 2), '#ffb04a'), life: rr(0.6, 1.4), vx: rr(-20, 20), vy: -rr(30, 70), add: true, scale: 0.6 });
        this.light(x, y, 120, 1, 'rgba(255,170,80,0.8)', level);
        break;
      case 'flare': {
        // razzo di segnalazione: sale, poi esplode in scintille colorate
        const cols = ['#ffd24a', '#ff6a3a', '#7ae0ff', '#ffffff'];
        for (let k = 0; k < 3; k++) {
          const ox = rr(-30, 30), h = rr(70, 110), delay = k * 0.25;
          this.add({ x: x + ox, y, z: 0, level, spr: glintSprite(1, '#ffe0a0'), life: 0.7 + delay, vz: h / 0.7, add: true, scale: 0.8 });
          setTimeout(() => {
            for (let i = 0; i < 30; i++) { const an = (i / 30) * Math.PI * 2; this.add({ x: x + ox, y: y - h, level, spr: glintSprite(Math.floor(R() * 3), cols[(i + k) % 4]), life: rr(0.8, 1.4), vx: Math.cos(an) * rr(40, 80), vy: Math.sin(an) * rr(40, 80), g: 0, add: true, drag: 0.04, scale: rr(0.6, 1) }); }
            this.light(x + ox, y - h, 120, 0.6, 'rgba(255,220,150,0.8)', level);
          }, (0.7 + delay) * 1000);
        }
        break;
      }
      case 'bossdeath':
        this.fire('explosion', x, y, level, 0, 0, '', 1.2);
        this.fire('death', x, y + 8, level, 0, 0, 'red', 2);
        for (let i = 0; i < 30; i++) this.add({ x: x + rr(-20, 20), y: y + rr(-20, 10), level, spr: glintSprite(Math.floor(R() * 3)), life: rr(0.8, 1.6), vy: -rr(20, 60), add: true });
        break;
    }
  }
}
