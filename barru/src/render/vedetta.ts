// La Torre di Guardia del villaggio: fusto di pietra a corsi di più toni con i cantonali chiari,
// feritoie e una finestra calda, beccatelli sotto i merli, terrazza di assi in cima, scala esterna
// di pietra con le pedate di legno e il corrimano lungo il lato ovest, l'asta con lo stendardo che
// sventola e due lanterne. Il fermo è fuso in poche mesh a colori per vertice (stessi materiali
// del resto del mondo: nessuno shader nuovo); lo stendardo e la fiamma si muovono solo da vicino.
import * as THREE from 'three';
import type { OverworldData } from '../game/overworld';
import { VEDETTA_H, VEDETTA_SIDE } from '../game/vedetta';
import { BOX, CONE8, CYL6, ICO, Merge, OCTA, glowMat, solidMat, type MondoScene } from './mondo';
import type { OverworldScene } from './overworld';
import { placca } from './forme';

/** numero intero pseudo-casuale fisso per (a, b, c): stesse pietre a ogni avvio */
const hash = (a: number, b: number, c: number) => {
  let h = (a * 73856093) ^ (b * 19349663) ^ (c * 83492791);
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

export function buildWatchtower(d: OverworldData, group: THREE.Group, ow: Pick<OverworldScene, 'lamps' | 'houses'>, flame: (color: string) => THREE.Mesh): MondoScene {
  const t = d.watchtower;
  if (!t) return { animate() {} };
  const S7 = VEDETTA_SIDE;
  const H = VEDETTA_H;
  const T = new Merge();
  const Gl = new Merge(true);
  const x0 = t.x0;
  const z0 = t.y0;
  const cx = x0 + S7 / 2;
  const cz = z0 + S7 / 2;
  const stone = ['#948b7c', '#83796b', '#a19887', '#766e62'];
  const quoin = ['#b8ae9a', '#a69c88'];
  const wood = '#8a5a32';
  const woodD = '#5a3a20';
  const woodL = '#a06c3c';
  const iron = '#3a3634';

  // ── basamento e fusto a corsi di pietra (si stringe appena salendo) ──
  T.add(BOX, cx, 0.2, cz, '#6a645a', { sx: S7 + 0.3, sy: 0.4, sz: S7 + 0.3 });
  T.add(BOX, cx, 0.42, cz, '#7a7468', { sx: S7 + 0.12, sy: 0.06, sz: S7 + 0.12 });
  const top = H - 0.12;
  const C = 8;
  const ch = (top - 0.4) / C;
  const widthAt = (i: number) => S7 - 0.02 - i * 0.025;
  for (let i = 0; i < C; i++) {
    const y = 0.4 + (i + 0.5) * ch;
    const w = widthAt(i);
    T.add(BOX, cx, y, cz, '#6e665a', { sx: w, sy: ch, sz: w });
    // paramento a conci veri: due filari per corso, sfalsati, sulle tre facce che si vedono
    for (const [f, ry] of [[0, 0], [2, Math.PI / 2], [3, -Math.PI / 2]] as const)
      for (let q = 0; q < 2; q++) {
        const yy = y + (q - 0.5) * (ch / 2), span = w - 0.86;
        let u = -span / 2;
        for (let k = 0; u < span / 2 - 0.02; k++) {
          let len = 0.42 + hash(i * 2 + q, f, k) * 0.46;
          if (span / 2 - u - len < 0.3) len = span / 2 - u;
          const v = hash(f + 3, k, i * 2 + q), off = w / 2 + 0.008, m = u + len / 2;
          u += len;
          T.f.pezzo(placca(len - 0.02, ch / 2 - 0.02, 0.05 + v * 0.045), f === 0 ? cx + m : cx + (f === 2 ? off : -off), yy, f === 0 ? cz + off : cz + (f === 2 ? -m : m), stone[Math.floor(v * 4)], { f: 'pietra', ry, k: 0.92 + hash(k, i, q) * 0.17, ombra: false });
        }
      }
    // cantonali chiari, alternati lungo e corto
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const lx = i % 2 ? 0.7 : 0.38;
      const lz = i % 2 ? 0.38 : 0.7;
      T.add(BOX, cx + sx * (w / 2 - lx / 2 + 0.04), y, cz + sz * (w / 2 - lz / 2 + 0.04), quoin[i % 2], { sx: lx, sy: ch * 0.92, sz: lz });
    }
  }
  // ── feritoie (sud, est, nord) e la finestra calda sul davanti ──
  const slit = (x: number, y: number, z: number, ry: number) => {
    T.add(BOX, x, y, z, '#1c1612', { sx: 0.16, sy: 0.75, sz: 0.08, ry });
    T.add(BOX, x, y + 0.46, z, quoin[0], { sx: 0.4, sy: 0.12, sz: 0.1, ry });
    T.add(BOX, x, y - 0.44, z, quoin[1], { sx: 0.36, sy: 0.08, sz: 0.12, ry });
  };
  const fS = cz + widthAt(2) / 2 + 0.03;
  const fE = cx + widthAt(2) / 2 + 0.03;
  const fN = cz - widthAt(2) / 2 - 0.03;
  for (const y of [1.9, 4.1]) {
    slit(cx - 1.8, y, fS, 0);
    slit(cx + 1.8, y, fS, 0);
    slit(fE, y, cz - 1.2, Math.PI / 2);
    slit(fE, y + 0.3, cz + 1.4, Math.PI / 2);
    slit(cx, y + 0.2, fN, 0);
  }
  // finestra ad arco con la luce della candela dentro (calda di notte, si vede anche di giorno)
  T.add(BOX, cx, 3.05, fS, quoin[0], { sx: 0.9, sy: 1.15, sz: 0.1 });
  T.add(BOX, cx, 3.0, fS + 0.02, '#2a1a12', { sx: 0.62, sy: 0.9, sz: 0.1 });
  Gl.add(BOX, cx, 2.95, fS + 0.05, '#ffb24a', { sx: 0.5, sy: 0.72, sz: 0.04, k: 0.85 });
  T.add(BOX, cx, 2.95, fS + 0.08, woodD, { sx: 0.06, sy: 0.74, sz: 0.04 });
  T.add(BOX, cx, 3.05, fS + 0.08, woodD, { sx: 0.52, sy: 0.05, sz: 0.04 });
  T.add(CONE8, cx, 3.66, fS + 0.01, quoin[1], { sx: 0.46, sy: 0.26, sz: 0.08, ry: Math.PI / 8 });
  T.add(BOX, cx, 2.5, fS + 0.12, quoin[1], { sx: 0.8, sy: 0.08, sz: 0.2 });

  // ── beccatelli e merli ──
  const wT = widthAt(C - 1);
  const over = 0.12;
  const out = wT / 2 + over;
  for (let k = 0; k < 9; k++) {
    const a = -wT / 2 + 0.4 + k * ((wT - 0.8) / 8);
    T.add(BOX, cx + a, top - 0.3, cz + wT / 2 + 0.06, stone[3], { sx: 0.24, sy: 0.32, sz: 0.2 });
    T.add(BOX, cx + a, top - 0.3, cz - wT / 2 - 0.06, stone[3], { sx: 0.24, sy: 0.32, sz: 0.2 });
    T.add(BOX, cx + wT / 2 + 0.06, top - 0.3, cz + a, stone[3], { sx: 0.2, sy: 0.32, sz: 0.24 });
    // lato ovest: non dove passa la scala
    if (cz + a < z0 + 0.9 || cz + a > z0 + 2.1) T.add(BOX, cx - wT / 2 - 0.06, top - 0.3, cz + a, stone[3], { sx: 0.2, sy: 0.32, sz: 0.24 });
  }
  const pw = 0.36;
  const pH = 0.55;
  const parapet = (along: 'x' | 'z', fixed: number, from: number, to: number, sign: number) => {
    const len = to - from;
    if (len <= 0.05) return;
    const mid = (from + to) / 2;
    const p = fixed + sign * (pw / 2 - 0.0);
    if (along === 'x') T.add(BOX, mid, top + pH / 2, p, stone[0], { sx: len, sy: pH + 0.01, sz: pw });
    else T.add(BOX, p, top + pH / 2, mid, stone[0], { sx: pw, sy: pH + 0.01, sz: len });
    // cimasa chiara
    if (along === 'x') T.add(BOX, mid, top + pH + 0.03, p, quoin[0], { sx: len + 0.04, sy: 0.06, sz: pw + 0.06 });
    else T.add(BOX, p, top + pH + 0.03, mid, quoin[0], { sx: pw + 0.06, sy: 0.06, sz: len + 0.04 });
    // merli: blocchi alti a passo regolare, con i toni che si alternano
    const n = Math.max(1, Math.round(len / 0.95));
    for (let k = 0; k < n; k++) {
      const c = from + (k + 0.5) * (len / n);
      const col = stone[(k % 2) * 2];
      if (along === 'x') T.add(BOX, c, top + pH + 0.27, p, col, { sx: 0.5, sy: 0.42, sz: pw });
      else T.add(BOX, p, top + pH + 0.27, c, col, { sx: pw, sy: 0.42, sz: 0.5 });
    }
  };
  // i lati esterni sporgono un poco sopra i beccatelli
  const xa = cx - out;
  const xb = cx + out;
  const za = cz - out;
  const zb = cz + out;
  parapet('x', za, xa, xb, 1); // nord
  parapet('x', zb, xa, xb, -1); // sud
  parapet('z', xb, za, zb, -1); // est
  // ovest: il varco dove sbuca la scala (casella dell'anello t.hatch)
  parapet('z', xa, za, t.hatch.y, 1);
  parapet('z', xa, t.hatch.y + 1, zb, 1);
  // ── terrazza: assi di legno a due toni, filo superiore esattamente alla quota della terrazza ──
  const inner = out - pw;
  const n = 14;
  for (let k = 0; k < n; k++) {
    const zz = cz - inner + (k + 0.5) * ((2 * inner) / n);
    T.add(BOX, cx, H - 0.06, zz, k % 2 ? wood : woodL, { sx: 2 * inner, sy: 0.12, sz: (2 * inner) / n - 0.02 });
  }
  // travetti sotto le assi visibili dai bordi
  for (const zz of [cz - inner + 0.3, cz + inner - 0.3]) T.add(BOX, cx, H - 0.15, zz, woodD, { sx: 2 * inner + 0.02, sy: 0.08, sz: 0.12 });
  // pianerottolo nel varco dei merli: dalla cima della scala alla terrazza
  T.add(BOX, xa - 0.5 + (inner - out + 0.6) / 2 + 0.2, H - 0.06, t.hatch.y + 0.5, woodL, { sx: 1.2 + pw, sy: 0.12, sz: 0.98 });
  // paletti con la corda ai lati del varco
  for (const zz of [t.hatch.y + 0.04, t.hatch.y + 0.96]) {
    T.add(CYL6, xa + 0.18, H + 0.45, zz, woodD, { sx: 0.06, sy: 0.9, sz: 0.06 });
    T.add(ICO, xa + 0.18, H + 0.93, zz, woodL, { sx: 0.08, sy: 0.08, sz: 0.08 });
  }

  // ── scala esterna di pietra lungo il lato ovest, pedate di legno e corrimano ──
  const sx = t.stairX + 0.5;
  const STEPS = Math.round(H / 0.5);
  for (let i = 0; i < STEPS; i++) {
    const zc = z0 + S7 - (i + 0.5) * 0.5;
    const hgt = (i + 1) * 0.5;
    T.add(BOX, sx, hgt / 2 - 0.03, zc, stone[(i % 2) * 3], { sx: 0.94, sy: hgt - 0.06, sz: 0.5 });
    T.add(BOX, sx, hgt - 0.03, zc + 0.02, i % 2 ? wood : woodL, { sx: 0.98, sy: 0.06, sz: 0.52 });
    // pietre di spalla sul fianco esterno, a due toni
    if (i % 2 === 0) T.add(BOX, t.stairX + 0.02, hgt * 0.5, zc, stone[2], { sx: 0.06, sy: hgt * 0.6, sz: 0.42 });
  }
  // corrimano: paletti sul bordo esterno e la trave inclinata sopra
  const posts = [0, 4, 8, STEPS - 1];
  const postTop = (i: number) => (i + 1) * 0.5 + 0.85;
  const postZ = (i: number) => z0 + S7 - (i + 0.5) * 0.5;
  for (const i of posts) T.add(CYL6, t.stairX + 0.1, (i + 1) * 0.5 + 0.42, postZ(i), woodD, { sx: 0.05, sy: 0.85, sz: 0.05 });
  for (let k = 0; k < posts.length - 1; k++) {
    const a = posts[k];
    const b = posts[k + 1];
    const yA = postTop(a);
    const yB = postTop(b);
    const zA = postZ(a);
    const zB = postZ(b);
    const len = Math.hypot(yB - yA, zA - zB);
    T.add(BOX, t.stairX + 0.1, (yA + yB) / 2, (zA + zB) / 2, wood, { sx: 0.07, sy: 0.07, sz: len + 0.08, rx: Math.atan2(yB - yA, zA - zB) });
  }

  // ── asta con lo stendardo (angolo nord-est) e lanterne ──
  const fx = xb - pw / 2;
  const fz = za + pw / 2;
  const poleTop = top + pH + 3.6;
  T.add(CYL6, fx, (top + pH + poleTop) / 2, fz, woodD, { sx: 0.07, sy: poleTop - top - pH, sz: 0.07 });
  T.add(ICO, fx, poleTop + 0.08, fz, '#d8b04a', { sx: 0.12, sy: 0.12, sz: 0.12 });
  // lanterna appesa al braccio di ferro sul davanti, a destra della finestra
  const lx = cx + 2.3;
  const ly = H - 1.35;
  const lz = cz + widthAt(C - 2) / 2 + 0.36;
  T.add(BOX, lx, ly + 0.62, lz - 0.18, iron, { sx: 0.06, sy: 0.06, sz: 0.42 });
  T.add(BOX, lx, ly + 0.45, lz, iron, { sx: 0.03, sy: 0.3, sz: 0.03 });
  T.add(CONE8, lx, ly + 0.3, lz, iron, { sx: 0.2, sy: 0.12, sz: 0.2, ry: Math.PI / 8 });
  for (const [ax, az] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) T.add(BOX, lx + ax * 0.12, ly, lz + az * 0.12, iron, { sx: 0.03, sy: 0.42, sz: 0.03 });
  T.add(BOX, lx, ly - 0.22, lz, iron, { sx: 0.28, sy: 0.04, sz: 0.28 });
  Gl.add(OCTA, lx, ly, lz, '#ffcf6a', { sx: 0.13, sy: 0.2, sz: 0.13, k: 0.9 });
  const topFlame = flame('#ffb766');
  topFlame.position.set(lx, ly + 0.02, lz);
  topFlame.scale.multiplyScalar(0.7);
  group.add(topFlame);
  // lanterna ai piedi della scala (questa fa anche la luce vera di notte, come i lampioni)
  const bx = x0 + 0.32;
  const by = 2.05;
  const bz = cz + widthAt(1) / 2 + 0.3;
  T.add(BOX, bx, by + 0.55, bz - 0.16, iron, { sx: 0.06, sy: 0.06, sz: 0.36 });
  T.add(CONE8, bx, by + 0.3, bz, iron, { sx: 0.18, sy: 0.11, sz: 0.18, ry: Math.PI / 8 });
  for (const [ax, az] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) T.add(BOX, bx + ax * 0.1, by, bz + az * 0.1, iron, { sx: 0.03, sy: 0.38, sz: 0.03 });
  T.add(BOX, bx, by - 0.2, bz, iron, { sx: 0.24, sy: 0.04, sz: 0.24 });
  Gl.add(OCTA, bx, by, bz, '#ffcf6a', { sx: 0.11, sy: 0.17, sz: 0.11, k: 0.9 });
  const footFlame = flame('#ffb766');
  footFlame.position.set(bx, by + 0.02, bz);
  group.add(footFlame);
  ow.lamps.push({ x: bx, z: bz, flame: footFlame });

  const mat = solidMat();
  const body = T.build(mat);
  const glow = Gl.build(glowMat());
  const meshes: THREE.Mesh[] = [];
  for (const m of [body, glow]) {
    if (!m) continue;
    // alta e liscia: ricevere ombre la riempiva di righe scure (come la Torre dell'Infinito)
    m.receiveShadow = false;
    group.add(m);
    meshes.push(m);
  }

  // stendardo: sei strisce che ondeggiano una dopo l'altra (un'onda che corre verso la punta)
  const SEG = 6;
  const flag: THREE.Mesh[] = [];
  const flagCol = ['#9a1e2a', '#b0242e', '#9a1e2a', '#d8b04a', '#9a1e2a', '#b0242e'];
  for (let i = 0; i < SEG; i++) {
    const F = new Merge();
    F.add(BOX, 0.12, 0, 0, flagCol[i], { sx: 0.24, sy: 0.8 - i * 0.05, sz: 0.04 });
    // l'emblema: la torre d'oro cucita in mezzo
    if (i === 2) F.add(BOX, 0.12, 0.02, 0.025, '#e8c25a', { sx: 0.16, sy: 0.3, sz: 0.01 });
    if (i === 3) F.add(BOX, 0.0, 0.2, 0.025, '#e8c25a', { sx: 0.12, sy: 0.08, sz: 0.01 });
    const m = F.build(mat)!;
    m.castShadow = true;
    m.receiveShadow = false;
    flag.push(m);
    meshes.push(m);
  }
  // catena di pezzi: ognuno attaccato al bordo del precedente
  const root = new THREE.Group();
  root.position.set(fx, poleTop - 0.5, fz);
  group.add(root);
  let parent: THREE.Object3D = root;
  for (let i = 0; i < SEG; i++) {
    const m = flag[i];
    m.position.set(i === 0 ? 0.04 : 0.24, 0, 0);
    parent.add(m);
    parent = m;
  }
  const wave = (time: number) => {
    // il vento gira piano e lo stendardo lo segue; ogni striscia ritarda un po' (follow-through)
    root.rotation.y = -0.6 + Math.sin(time * 0.31) * 0.35;
    for (let i = 0; i < SEG; i++) {
      flag[i].rotation.y = Math.sin(time * 4.2 - i * 0.85) * (0.18 + i * 0.05);
      flag[i].rotation.z = Math.sin(time * 2.1 - i * 0.6) * 0.03 * i;
    }
  };
  wave(0);

  // si sbiadisce quando copre l'eroe (come le case); chi è sulla terrazza non è coperto
  ow.houses.push({ meshes: [], top: meshes, x0: t.stairX - 0.5, x1: x0 + S7 + 0.5, z0: z0 - 2.5, z1: z0 + 0.9, fade: 1, fadeTop: 1, open: false });

  return {
    animate(time, dt, ccx, ccz) {
      void dt;
      if (Math.abs(ccx - cx) > 30 || Math.abs(ccz - cz) > 30) return;
      wave(time);
      root.updateMatrixWorld(true);
      const fl = 0.7 * (1 + Math.sin(time * 13) * 0.08 + Math.sin(time * 7.7) * 0.06);
      topFlame.scale.set(fl, fl * 1.15, fl);
      topFlame.updateMatrixWorld();
    },
  };
}
