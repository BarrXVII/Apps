// I piani della cripta (Torre dell'Infinito e segrete): pavimento e muri in poche mesh, con trame che
// corrono per quattro caselle prima di ripetersi, ombre dipinte contro le pareti, zoccolo e cimasa.
// Il colore viene dal tema del piano: le trame sono grigie.
import * as THREE from 'three';
import { FLOOR, PILLAR, WALL, tileAt, type DungeonData, type Theme } from '../game/dungeon';
import { Forme, blocco, caso, condivisiMat } from './forme';
import { seeded, valueNoise } from './pixel';

const M = 256;
const mod = (a: number, b: number) => ((a % b) + b) % b;

function tela(f: (x: number, y: number) => number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = M;
  const g = c.getContext('2d')!, im = g.createImageData(M, M);
  for (let y = 0; y < M; y++)
    for (let x = 0; x < M; x++) {
      const v = Math.max(0, Math.min(1, f(x, y))) * 255, i = (y * M + x) * 4;
      im.data[i] = Math.min(255, v * 1.03);
      im.data[i + 1] = v;
      im.data[i + 2] = v * 0.97;
      im.data[i + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
  t.userData.shared = true;
  return t;
}

let cache: { suolo: THREE.Texture; muro: THREE.Texture } | null = null;
function trame() {
  if (cache) return cache;
  const r = seeded(1203);
  const a = valueNoise(r, 32), b = valueNoise(r, 64), c = valueNoise(r, 8);
  const h = (x: number, y: number) => caso(x * 1.41 + 7, y * 2.03 + 1, 8);
  const grana = (x: number, y: number) => (b(x / 4, y / 4) - 0.5) * 0.15 + (Math.round(a(x / 8, y / 8) * 4) / 4 - 0.5) * 0.12 + (h(x, y) < 0.05 ? -0.12 : h(x, y + 1) < 0.05 ? 0.06 : 0);
  // pavimento: lastre di misure diverse incastrate, consumate al centro, qualcuna spaccata
  const N = 8, celle = new Int16Array(N * N).fill(-1);
  const lastre: { x: number; y: number; w: number; h: number; t: number; crepa: number }[] = [];
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      if (celle[j * N + i] >= 0) continue;
      const v = r();
      let w = v < 0.45 ? 2 : v < 0.6 ? 3 : 1, hh = v < 0.28 ? 2 : v > 0.8 ? 2 : 1;
      const ok = (ww: number, h2: number) => {
        if (i + ww > N || j + h2 > N) return false;
        for (let y = 0; y < h2; y++) for (let x = 0; x < ww; x++) if (celle[(j + y) * N + i + x] >= 0) return false;
        return true;
      };
      while (!ok(w, hh)) w > 1 ? w-- : hh--;
      for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) celle[(j + y) * N + i + x] = lastre.length;
      lastre.push({ x: i * 32, y: j * 32, w: w * 32, h: hh * 32, t: 0.68 + r() * 0.22, crepa: r() < 0.3 ? 0.2 + r() * 0.6 : -1 });
    }
  const suolo = tela((x, y) => {
    const L = lastre[celle[Math.floor(y / 32) * N + Math.floor(x / 32)]];
    const px = x - L.x + (c(x / 32, y / 32) - 0.5) * 2, py = y - L.y + (c(y / 32, x / 32 + 3) - 0.5) * 2;
    const g = grana(x, y), bx = Math.min(px, L.w - px), by = Math.min(py, L.h - py), e = Math.min(bx, by);
    // gli angoli sono smangiati
    if (e < 1.6 || bx + by < 6 + h(L.x, L.y) * 5) return 0.33 + g * 0.6;
    let v = L.t + g;
    if (py < 3.4 || px < 3.2) v += 0.12;
    else if (L.h - py < 3.4 || L.w - px < 3) v -= 0.14;
    else if (e > 9) v += 0.05;
    if (L.crepa > 0) {
      const u = (px / L.w - L.crepa) * L.w + (c(3, y / 9) - 0.5) * 16;
      if (Math.abs(u) < 0.9) v *= 0.5;
      else if (u > 0 && u < 2.2) v += 0.09;
    }
    return v;
  });
  // muri: conci a corsi alterni alti e bassi, con le colature d'umido e qualche mattone sbeccato
  const corsi = [0, 26, 40, 66, 84, 110, 124, 150, 170, 196, 210, 236, 256];
  const tagli = corsi.map((_, j) => {
    const t = [0], w0 = j % 2 ? 26 : 40;
    while (t[t.length - 1] < M - w0 * 1.5) t.push(t[t.length - 1] + Math.floor(w0 * (0.75 + r() * 0.6)));
    return [...t, M];
  });
  const muro = tela((x, y) => {
    let j = 0;
    while (corsi[j + 1] <= y) j++;
    const R = tagli[j];
    let i = 0;
    while (R[i + 1] <= x) i++;
    const px = x - R[i], py = y - corsi[j], w = R[i + 1] - R[i], hh = corsi[j + 1] - corsi[j], id = h(i + 3, j + 11);
    const g = grana(x, y);
    const bx = Math.min(px, w - px), by = Math.min(py, hh - py);
    if (bx < 1.2 || by < 1.2 || bx + by < 3 + id * 6) return 0.3 + g * 0.6;
    let v = 0.7 + (id - 0.5) * 0.26 + g;
    if (py < 3) v += 0.15;
    else if (hh - py < 3) v -= 0.18;
    if (px < 2.6) v += 0.06;
    else if (w - px < 2.6) v -= 0.1;
    // colpi di gradina
    if (mod(x * 2 + y * (id > 0.5 ? 1 : -1), 11) < 1.3 && h(x >> 3, y >> 3) > 0.55) v -= 0.08;
    const col = a(x / 5, 2.5);
    if (col > 0.66) v *= 0.8;
    return id > 0.93 ? v * 0.74 : v;
  });
  return (cache = { suolo, muro });
}

/** Pavimento, muri e cimase di un piano, fusi: tre mesh più lo zoccolo. */
export function muraCripta(d: DungeonData, th: Theme): THREE.Object3D[] {
  const T = trame();
  const rum = valueNoise(seeded(d.floor * 31 + 5), 64);
  const nn = (x: number, z: number, q: number) => rum(x * q + 3.3, z * q + 8.1) - 0.5;
  type Balla = { p: number[]; n: number[]; c: number[]; u: number[] };
  const nuova = (): Balla => ({ p: [], n: [], c: [], u: [] });
  const suolo = nuova(), pareti = nuova(), cime = nuova();
  const c = new THREE.Color();
  type V = [number, number, number];
  const quad = (b: Balla, v: V[], n: V, uv: [number, number][], col: (p: V) => THREE.Color) => {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const k = col(v[i]);
      b.p.push(...v[i]);
      b.n.push(...n);
      b.c.push(k.r, k.g, k.b);
      b.u.push(...uv[i]);
    }
  };
  const pieno = (x: number, y: number) => tileAt(d, x, y) === WALL;
  const f1 = new THREE.Color(th.floor), f2 = new THREE.Color(th.floor2), w1 = new THREE.Color(th.wall), w2 = new THREE.Color(th.wallTop);
  const vicino = (px: number, pz: number) => {
    let q = 9;
    const X = Math.floor(px), Z = Math.floor(pz);
    for (let oy = -1; oy <= 1; oy++)
      for (let ox = -1; ox <= 1; ox++) {
        const t = tileAt(d, X + ox, Z + oy);
        if (t === FLOOR) continue;
        const r = t === PILLAR ? 0.12 : 0;
        q = Math.min(q, Math.hypot(Math.max(X + ox + r - px, 0, px - X - ox - 1 + r), Math.max(Z + oy + r - pz, 0, pz - Z - oy - 1 + r)));
      }
    return q;
  };
  const pav = (p: V) => {
    const w = vicino(p[0], p[2]);
    return c.copy(f1).lerp(f2, Math.max(0, Math.min(1, 0.5 + nn(p[0], p[2], 0.3) * 2.5))).multiplyScalar(1.72 * (0.42 + 0.58 * Math.min(1, w / 0.6)) * (0.95 + nn(p[0], p[2], 1.3) * 0.3));
  };
  const F = new Forme();
  const chiaro = '#' + w2.clone().multiplyScalar(0.82).getHexString(), medio = '#' + w2.clone().multiplyScalar(0.66).getHexString(), scuro = '#' + w2.clone().multiplyScalar(0.5).getHexString();
  for (let y = -1; y <= d.h; y++)
    for (let x = -1; x <= d.w; x++) {
      const t = tileAt(d, x, y);
      if (t === FLOOR || t === PILLAR) {
        for (let j = 0; j < 2; j++)
          for (let i = 0; i < 2; i++) {
            const X = x + i / 2, Z = y + j / 2, e = 0.5;
            quad(suolo, [[X, 0, Z + e], [X + e, 0, Z + e], [X + e, 0, Z], [X, 0, Z]], [0, 1, 0], [[X / 4, -(Z + e) / 4], [(X + e) / 4, -(Z + e) / 4], [(X + e) / 4, -Z / 4], [X / 4, -Z / 4]], pav);
          }
        continue;
      }
      let orlo = false;
      for (let oy = -1; oy <= 1 && !orlo; oy++) for (let ox = -1; ox <= 1; ox++) if (!pieno(x + ox, y + oy)) orlo = true;
      if (!orlo) continue;
      const h = 1.36;
      for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0]] as const) {
        if (pieno(x + dx, y + dz)) continue;
        const at = (s: number): [number, number] => (dz ? [x + s, y + 1] : dx > 0 ? [x + 1, y + 1 - s] : [x, y + s]);
        for (let k = 0; k < 2; k++)
          for (let s = 0; s < 2; s++) {
            const [ax, az] = at(s / 2), [bx, bz] = at((s + 1) / 2), y0 = (h * k) / 2, y1 = (h * (k + 1)) / 2;
            const ua = (dz ? ax : dx > 0 ? -az : az) / 4, ub = (dz ? bx : dx > 0 ? -bz : bz) / 4;
            quad(pareti, [[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], [dx, 0, dz], [[ua, y0 / 4], [ub, y0 / 4], [ub, y1 / 4], [ua, y1 / 4]], (p) => c.copy(w1).lerp(w2, 0.25 + (p[1] / h) * 0.35).multiplyScalar(2.3 * (0.5 + 0.5 * Math.min(1, p[1] / 0.5)) * (0.94 + nn(p[0] + p[1], p[2] + p[1], 1.1) * 0.32)));
          }
        const [mx, mz] = at(0.5), ry = dz ? 0 : Math.PI / 2;
        F.pezzo(blocco(1, 0.18, 0.1, 0.025), mx + dx * 0.02, 0.09, mz + dz * 0.02, scuro, { ry, f: 'pietra', k: 0.92, ombra: false, p: { giu: 0.6, su: 1.15, grana: 0.1 } });
        // cimasa a conci che sporge sulla stanza
        for (const s of [-0.25, 0.25]) F.pezzo(blocco(0.49, 0.17, 0.3, 0.035), mx + (dz ? s : -dx * 0.09), h - 0.03 + caso(x, y, s + dx) * 0.025, mz + (dz ? -0.09 : s), caso(x + s, y, 2) > 0.5 ? chiaro : medio, { ry, f: 'pietra', p: { giu: 0.6, su: 1.15, grana: 0.12 } });
      }
      quad(cime, [[x, h, y + 1], [x + 1, h, y + 1], [x + 1, h, y], [x, h, y]], [0, 1, 0], [[x / 4, -(y + 1) / 4], [(x + 1) / 4, -(y + 1) / 4], [(x + 1) / 4, -y / 4], [x / 4, -y / 4]], (p) => {
        const q = Math.min(1, vicinoVuoto(p[0], p[2]));
        return c.copy(w2).multiplyScalar(0.74 * (1 - q * 0.75) * (0.95 + nn(p[0], p[2], 0.8) * 0.3));
      });
    }
  function vicinoVuoto(px: number, pz: number) {
    let q = 9;
    const X = Math.floor(px), Z = Math.floor(pz);
    for (let oy = -2; oy <= 2; oy++) for (let ox = -2; ox <= 2; ox++) if (!pieno(X + ox, Z + oy)) q = Math.min(q, Math.hypot(Math.max(X + ox - px, 0, px - X - ox - 1), Math.max(Z + oy - pz, 0, pz - Z - oy - 1)));
    return q;
  }
  const out: THREE.Object3D[] = [];
  for (const [b, map, ombra] of [[suolo, T.suolo, false], [pareti, T.muro, true], [cime, T.suolo, false]] as const) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.92 }));
    m.castShadow = ombra;
    m.receiveShadow = true;
    out.push(m);
  }
  out.push(...F.riquadri(condivisiMat().solido, 20));
  return out;
}
