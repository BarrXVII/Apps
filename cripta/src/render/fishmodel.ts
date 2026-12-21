// Il pesce appena preso, in 3D: appeso all'amo, guizza, gocciola e brilla del colore della sua
// rarità. Disegnato a bassa risoluzione e ingrandito a pixel netti come il resto del gioco.
// Il corpo è un solido di rotazione con i colori della specie dipinti vertice per vertice
// (dorso, ventre, strisce o macchie), e si piega davvero quando la coda sbatte.
import * as THREE from 'three';
import { telaNitida } from './nitido';
import { FISH_DEF, sizeK, type FishDef } from '../game/fish';
import { loft, profile as sagoma, sheet, type Profile, type Ring, type V3 } from './forme-corpi';

export interface CatchPreview {
  canvas: HTMLCanvasElement;
  dispose(): void;
}

const hash = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

type Riga = readonly [number, number, number, number];
/**
 * Sagoma di fianco, dalla bocca (0) alla coda (1): [posizione, mezza altezza, mezzo spessore, quota].
 * Ogni famiglia ha la sua: la carpa è alta e gobba, il luccio è una freccia col becco d'anatra,
 * il pesce gatto ha la testa larga e piatta, l'anguilla è un nastro, lo storione ha il rostro.
 */
const SAGOME: Record<string, readonly Riga[]> = {
  tondo: [[0, 0.07, 0.07, -0.02], [0.06, 0.17, 0.13, 0], [0.18, 0.31, 0.2, 0.02], [0.36, 0.43, 0.24, 0.04], [0.55, 0.4, 0.21, 0.02], [0.75, 0.24, 0.13, 0], [0.9, 0.12, 0.06, 0], [1, 0.11, 0.035, 0]],
  normale: [[0, 0.05, 0.055, -0.02], [0.05, 0.12, 0.11, 0], [0.16, 0.22, 0.17, 0.01], [0.35, 0.31, 0.2, 0.01], [0.55, 0.28, 0.18, 0], [0.76, 0.17, 0.11, 0], [0.91, 0.09, 0.05, 0], [1, 0.09, 0.03, 0]],
  luccio: [[0, 0.03, 0.075, -0.03], [0.07, 0.06, 0.1, -0.02], [0.17, 0.12, 0.12, 0], [0.28, 0.2, 0.17, 0.01], [0.5, 0.235, 0.19, 0], [0.72, 0.21, 0.16, 0], [0.9, 0.1, 0.07, 0], [1, 0.085, 0.035, 0]],
  gatto: [[0, 0.06, 0.17, -0.05], [0.06, 0.12, 0.25, -0.03], [0.16, 0.19, 0.28, -0.01], [0.32, 0.23, 0.23, 0], [0.55, 0.18, 0.15, 0.01], [0.78, 0.13, 0.08, 0.01], [0.93, 0.085, 0.045, 0], [1, 0.08, 0.025, 0]],
  anguilla: [[0, 0.04, 0.05, 0], [0.04, 0.09, 0.09, 0], [0.12, 0.13, 0.12, 0], [0.35, 0.145, 0.125, 0], [0.6, 0.13, 0.105, 0], [0.82, 0.095, 0.065, 0], [0.95, 0.05, 0.03, 0], [1, 0.02, 0.012, 0]],
  storione: [[0, 0.02, 0.03, 0.02], [0.08, 0.05, 0.075, 0.01], [0.17, 0.12, 0.14, 0], [0.32, 0.2, 0.18, 0.01], [0.52, 0.19, 0.16, 0.01], [0.74, 0.13, 0.1, 0], [0.91, 0.07, 0.05, 0.02], [1, 0.05, 0.03, 0.05]],
  drago: [[0, 0.06, 0.09, -0.02], [0.05, 0.13, 0.14, 0], [0.14, 0.2, 0.17, 0.02], [0.3, 0.23, 0.18, 0], [0.52, 0.2, 0.15, 0], [0.75, 0.14, 0.1, 0], [0.92, 0.075, 0.05, 0], [1, 0.06, 0.03, 0]],
};
const FAMIGLIA: Record<string, keyof typeof SAGOME> = { luccio: 'luccio', 'luccio-antico': 'luccio', 'pesce-gatto': 'gatto', anguilla: 'anguilla', storione: 'storione', 'pesce-drago': 'drago' };

function profile(f: FishDef): { len: number; fam: string; rows: readonly Riga[]; at: Profile } {
  const fam = FAMIGLIA[f.id] ?? (f.shape === 'tondo' ? 'tondo' : 'normale');
  const len = f.shape === 'lungo' ? 2.3 : f.shape === 'tondo' ? 1.5 : 1.8;
  const rows = SAGOME[fam];
  return { len, fam, rows, at: sagoma(rows.map(([u, h, w, y]) => ({ y: u, w, d: h, z: y, n: 2 }))) };
}

export function catchPreview(id: string, kg: number, rarityColor: string, w = 200, hgt = 150): CatchPreview | null {
  const f = FISH_DEF[id];
  if (!f) return null;
  const canvas = document.createElement('canvas');
  canvas.className = 'catch-3d';
  const nitido = telaNitida(canvas, w, hgt, 1.15);
  if (!nitido) return null;
  const renderer = nitido.renderer;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, w / hgt, 0.1, 40);
  cam.position.set(0, -0.1, 4.6);
  cam.lookAt(0, -0.25, 0);
  scene.add(new THREE.HemisphereLight('#cfe6ff', '#1a2a3a', 1.2));
  const key = new THREE.DirectionalLight('#fff4e0', 2.6);
  key.position.set(2.5, 3, 4);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#7fc8ff', 1.6);
  rim.position.set(-3, 1, -2);
  scene.add(rim);
  const tint = new THREE.PointLight(rarityColor, 5, 5, 1.5);
  tint.position.set(0, -0.4, 1.4);
  scene.add(tint);

  const disposables: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

  // ── texture morbide: alone, goccia, stellina ──
  const soft = (draw: (g: CanvasRenderingContext2D) => void, size = 32) => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    draw(c.getContext('2d')!);
    const t = keep(new THREE.CanvasTexture(c));
    return t;
  };
  const haloTex = soft((g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, '#ffffffbb');
    gr.addColorStop(0.4, '#ffffff44');
    gr.addColorStop(1, '#ffffff00');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
  }, 64);
  const dropTex = soft((g) => {
    const gr = g.createRadialGradient(13, 12, 1, 16, 16, 14);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(0.35, '#bfe8ffee');
    gr.addColorStop(1, '#5aa8ff00');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(16, 2);
    g.quadraticCurveTo(28, 18, 16, 30);
    g.quadraticCurveTo(4, 18, 16, 2);
    g.fill();
  });
  const starTex = soft((g) => {
    g.fillStyle = '#ffffff';
    g.fillRect(15, 4, 2, 24);
    g.fillRect(4, 15, 24, 2);
    g.fillStyle = '#ffffffaa';
    g.fillRect(13, 13, 6, 6);
    g.fillStyle = '#ffffff55';
    g.fillRect(10, 10, 12, 12);
  });

  const halo = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: haloTex, color: rarityColor, transparent: true, depthWrite: false, toneMapped: false })));
  halo.scale.setScalar(3.6);
  halo.position.set(0, -0.4, -1.2);
  scene.add(halo);

  // ── il pesce ──
  const { len, fam, rows, at: prof } = profile(f);
  // corpo liscio: tanti anelli lungo l'asse x (bocca a 0, coda a -len), colorati punto per punto
  const N = 26;
  const curva = new THREE.CatmullRomCurve3(rows.map(([u, h, , y]) => new THREE.Vector3(u, h, y)), false, 'centripetal');
  const curvaW = new THREE.CatmullRomCurve3(rows.map(([u, , w]) => new THREE.Vector3(u, w, 0)), false, 'centripetal');
  const rings: Ring[] = [];
  for (let i = 0; i <= N; i++) {
    const p = curva.getPoint(i / N);
    const q = curvaW.getPoint(i / N);
    rings.push({ p: [-p.x * len, p.z, 0], w: Math.max(0.006, p.y), d: Math.max(0.006, q.y), n: 2.1 });
  }
  const bodyGeo = keep(loft(rings, '#ffffff', { seg: 20, side: [0, 1, 0], a: 0.02, b: 0.01 }));
  const pos = bodyGeo.attributes.position as THREE.BufferAttribute;
  const base = Float32Array.from(pos.array as Float32Array);
  const colors = new Float32Array(pos.count * 3);
  const cBody = new THREE.Color(f.body);
  const cBelly = new THREE.Color(f.belly);
  const cDark = cBody.clone().multiplyScalar(0.42);
  const cBack = cBody.clone().multiplyScalar(0.66);
  const cGlow = new THREE.Color(f.fin);
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = base[i * 3];
    const y = base[i * 3 + 1];
    const z = base[i * 3 + 2];
    const along = -x / len; // 0 bocca, 1 coda
    const q = prof.at(Math.max(0, Math.min(1, along)));
    const v = (y - q.z) / Math.max(0.02, q.d); // -1 pancia, 1 dorso
    // tre toni netti: dorso scuro, fianco pieno, pancia chiara
    tmp.copy(cBelly).lerp(cBody, THREE.MathUtils.smoothstep(v, -0.5, -0.05)).lerp(cBack, THREE.MathUtils.smoothstep(v, 0.45, 0.85));
    const flank = v > -0.35 && along > 0.2;
    const ring = Math.round(along * N), side = Math.round(((v + 1) / 2) * 10);
    if (f.pattern === 'strisce' && flank && Math.sin(along * 30) > 0.25) tmp.lerp(cDark, 0.8);
    if (f.pattern === 'macchie' && v > -0.2 && along > 0.12 && hash(ring, side + (z > 0 ? 0 : 3)) > 0.72) tmp.lerp(cDark, 0.85);
    if (f.pattern === 'scaglie' && along > 0.2 && (ring + side) % 2 === 0) tmp.multiplyScalar(0.78);
    if (f.pattern === 'luce' && Math.abs(v) < 0.22 && along > 0.18 && ring % 3 !== 0) tmp.copy(cGlow).multiplyScalar(1.6);
    if (f.pattern === 'oro' && along > 0.2 && (ring + side) % 2 === 0) tmp.lerp(new THREE.Color('#fff2a0'), 0.45);
    // testa: più liscia e più scura sopra, labbra chiare
    if (along < 0.18 && v > 0.1) tmp.lerp(cBack, 0.35);
    if (along < 0.025) tmp.lerp(cBelly, 0.6);
    colors.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  bodyGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const shiny = f.pattern === 'oro';
  const lum = f.pattern === 'luce';
  const bodyMat = keep(new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: shiny ? 0.25 : 0.4, metalness: shiny ? 0.55 : 0.12, emissive: lum ? cGlow : new THREE.Color('#000'), emissiveIntensity: lum ? 0.22 : 0 }));
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  const parte = (g: THREE.BufferGeometry, m: THREE.Material = bodyMat) => new THREE.Mesh(keep(g), m);

  // pinne: membrane vere a raggi, scure alla base e chiare al bordo, col margine frastagliato
  const finMat = keep(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.92, roughness: 0.55, flatShading: true, emissive: lum ? cGlow : new THREE.Color('#000'), emissiveIntensity: lum ? 0.45 : 0 }));
  const finHex = `#${cGlow.getHexString()}`;
  const pinna = (P: (u: number, v: number) => V3, nu: number, nv = 3) => sheet(P, nu, nv, 0.012, finHex, (u, v) => (0.62 + v * 0.6) * (Math.round(u * nu) % 2 ? 0.8 : 1.12));
  const jag = (u: number, nu: number, v: number) => (v > 0.99 && Math.round(u * nu) % 2 ? 0.88 : 1);
  const hTop = (u: number) => { const q = prof.at(u); return q.z + q.d; };
  const hBot = (u: number) => { const q = prof.at(u); return q.z - q.d; };
  // coda: un gruppo che sbatte attaccato al peduncolo; due lobi che si aprono all'indietro
  const tail = new THREE.Group();
  tail.position.x = -len + 0.04;
  const T = (fam === 'anguilla' ? 0.22 : fam === 'tondo' ? 0.52 : 0.46) * (len / 1.8);
  const fork = fam === 'gatto' || fam === 'anguilla' ? 0.05 : fam === 'drago' ? 0.5 : 0.38;
  tail.add(parte(pinna((u, v) => { const a = (u - 0.5) * 2; const h = (0.075 + v * T * (fam === 'storione' && a > 0 ? 1.15 : 0.82)) * a; const out = v * T * (1 - fork * (1 - a * a)) * jag(u, 12, v) * (fam === 'storione' && a < 0 ? 0.62 : 1); return [-out, h, 0]; }, 12, 4), finMat));
  // pinna dorsale (spinosa davanti, morbida dietro) e ventrale: seguono il profilo del corpo
  const D = { tondo: [0.3, 0.72, 0.24], normale: [0.34, 0.6, 0.26], luccio: [0.68, 0.86, 0.24], gatto: [0.24, 0.36, 0.22], anguilla: [0.25, 0.98, 0.1], storione: [0.68, 0.84, 0.2], drago: [0.14, 0.86, 0.3] }[fam] ?? [0.34, 0.6, 0.26];
  const dorsal = new THREE.Group();
  const dn = Math.max(6, Math.round((D[1] - D[0]) * 22));
  const dy = hTop((D[0] + D[1]) / 2) * 0.86;
  dorsal.position.y = dy;
  dorsal.add(parte(pinna((u, v) => { const a = D[0] + (D[1] - D[0]) * u; const h = D[2] * Math.pow(Math.sin(Math.min(1, 0.18 + u * 0.86) * Math.PI), 0.55) * (fam === 'normale' || fam === 'tondo' ? 1.15 - u * 0.5 : 1); return [-a * len - v * h * 0.45, hTop(a) - 0.03 - dy + v * h * jag(u, dn, v), 0]; }, dn), finMat));
  const anal = parte(pinna((u, v) => { const lo = fam === 'anguilla' ? 0.4 : fam === 'gatto' ? 0.52 : 0.68; const a = lo + ((fam === 'anguilla' ? 0.98 : 0.86) - lo) * (1 - u); const h = (fam === 'anguilla' ? 0.09 : fam === 'gatto' ? 0.12 : 0.18) * Math.sin(Math.min(1, 0.2 + (1 - u) * 0.8) * Math.PI); return [-a * len - v * h * 0.6, hBot(a) + 0.03 - v * h * jag(u, 8, v), 0]; }, 8), finMat);
  // pinne pettorali, una per lato, che remano; e le due piccole sotto la pancia
  const pec = (z: number) => {
    const m = parte(pinna((u, v) => { const a = (z > 0 ? u : 1 - u) - 0.5; const r = 0.05 + v * 0.3; return [-Math.cos(a * 1.1) * r * jag(u, 6, v), -Math.sin(a * 1.1) * r - v * 0.05, z * v * 0.13]; }, 6), finMat);
    const q = prof.at(0.24);
    m.position.set(-len * 0.22, q.z - q.d * 0.35, z * q.w * 0.92);
    return m;
  };
  const pecL = pec(1), pecR = pec(-1);
  const eyes = new THREE.Group();
  for (const z of [1, -1]) if (fam !== 'anguilla') {
    const q = prof.at(0.5);
    const m = parte(pinna((u, v) => { const r = 0.03 + v * 0.17; const a = ((z > 0 ? u : 1 - u) - 0.5) * 0.9; return [-Math.cos(a) * r * 0.8, -Math.sin(a) * r - v * 0.09, z * v * 0.05]; }, 4), finMat);
    m.position.set(-len * 0.48, q.z - q.d * 0.85, z * q.w * 0.35);
    eyes.add(m);
  }

  // occhi: orbita scura, bulbo dorato o chiaro, pupilla grande e riflesso; incassati nella testa
  const eu = fam === 'luccio' ? 0.15 : fam === 'storione' ? 0.16 : fam === 'gatto' ? 0.1 : 0.12;
  const eq = prof.at(eu);
  const er = fam === 'gatto' || fam === 'storione' || fam === 'anguilla' ? 0.042 : fam === 'tondo' ? 0.08 : 0.066;
  const eyeMat = keep(new THREE.MeshStandardMaterial({ color: lum ? '#d8fff4' : shiny ? '#ff9a3a' : '#f0d070', roughness: 0.25, emissive: lum ? cGlow : new THREE.Color('#000'), emissiveIntensity: 0.5 }));
  const darkMat = keep(new THREE.MeshStandardMaterial({ color: '#0c0a0c', roughness: 0.15, metalness: 0.2 }));
  const glintMat = keep(new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  for (const z of [1, -1]) {
    const ex = -len * eu, ey = eq.z + eq.d * 0.32, ez = z * eq.w * 0.86;
    const disc = (r: number, l: number, m: THREE.Material, dx = 0, dy = 0) => eyes.add(parte(loft([{ p: [ex + dx, ey + dy, ez + z * (l - 0.03)], w: r }, { p: [ex + dx, ey + dy, ez + z * l], w: r * 0.84 }], '#ffffff', { seg: 12, b: r * 0.12 }), m));
    disc(er * 1.22, 0.012, darkMat);
    disc(er, 0.024, eyeMat);
    disc(er * 0.55, 0.034, darkMat);
    disc(er * 0.2, 0.042, glintMat, er * 0.24, er * 0.3);
    // branchia: un arco in rilievo dietro la testa, e la bocca
    const gu = eu + (fam === 'luccio' ? 0.1 : 0.085);
    const arc: Ring[] = Array.from({ length: 6 }, (_, i) => { const a = -0.95 + (i / 5) * 1.75; const u = gu + 0.022 * Math.cos(a); const q = prof.at(u); return { p: [-u * len, q.z + Math.sin(a) * q.d * 0.8, z * q.w * Math.cos(a * 0.92) * 1.0] as V3, w: 0.012 + 0.008 * Math.sin((i / 5) * Math.PI), d: 0.016 }; });
    eyes.add(parte(loft(arc, `#${cDark.getHexString()}`, { seg: 5 })));
    const mu = fam === 'luccio' ? 0.12 : fam === 'gatto' ? 0.05 : 0.055;
    const mouth: Ring[] = [0.004, mu * 0.5, mu].map((u, i) => { const q = prof.at(u); return { p: [-u * len + (i ? 0 : 0.012), q.z - q.d * 0.12 - i * 0.008, z * q.w * 0.97] as V3, w: 0.012 - i * 0.003 }; });
    eyes.add(parte(loft(mouth, `#${cDark.getHexString()}`, { seg: 5 })));
  }
  const punta = (pts: readonly V3[], w: number, c: string, m: THREE.Material = bodyMat) => eyes.add(parte(loft(pts.map((p, i) => ({ p, w: Math.max(0.004, w * (1 - i / (pts.length - 1))), l: 0.85 + i * 0.12 })), c, { seg: 5 }), m));
  // i segni di ogni specie
  if (fam === 'gatto') for (const z of [1, -1]) { punta([[-0.03, -0.06, z * 0.15], [0.1, -0.12, z * 0.32], [-0.05, -0.24, z * 0.46], [-0.22, -0.26, z * 0.5]], 0.022, f.body); punta([[-0.06, -0.12, z * 0.1], [0.02, -0.24, z * 0.16], [-0.06, -0.34, z * 0.2]], 0.017, f.belly); }
  if (fam === 'storione') { for (let i = 0; i < 9; i++) { const u = 0.22 + i * 0.075; for (const z of [0, 1, -1]) { const q = prof.at(u); const y = z ? q.z + q.d * 0.1 : q.z + q.d; punta([[-u * len, y - 0.01, z * q.w * 0.97], [-u * len - 0.03, y + (z ? 0.012 : 0.05), z * (q.w + 0.035)], [-u * len - 0.075, y + (z ? 0.008 : 0.045), z * (q.w + 0.03)]], 0.03, f.belly); } } for (const z of [1, -1]) for (const x of [0.09, 0.115]) punta([[-x * len, -0.05, z * 0.04], [-x * len, -0.13, z * 0.05], [-x * len - 0.03, -0.18, z * 0.055]], 0.01, f.belly); }
  if (fam === 'drago') for (const z of [1, -1]) { punta([[-len * 0.13, 0.17, z * 0.09], [-len * 0.18, 0.33, z * 0.15], [-len * 0.27, 0.42, z * 0.14]], 0.04, '#ffe9b0'); punta([[-0.02, -0.03, z * 0.08], [0.16, 0.02, z * 0.2], [0.05, -0.16, z * 0.34], [-0.16, -0.18, z * 0.36]], 0.018, f.fin); punta([[-len * 0.2, -0.05, z * 0.17], [-len * 0.25, 0.0, z * 0.27], [-len * 0.32, 0.04, z * 0.3]], 0.035, f.fin); }
  if (f.id === 'pesce-lanterna') {
    // la lanterna: uno stelo che si piega davanti al muso con la luce in punta
    punta([[-len * 0.14, 0.26, 0], [-len * 0.12, 0.44, 0], [-0.03, 0.5, 0], [0.04, 0.38, 0]], 0.026, f.fin, finMat);
    const g = new THREE.Mesh(keep(new THREE.SphereGeometry(0.075, 10, 8)), keep(new THREE.MeshStandardMaterial({ color: '#d8fff0', emissive: cGlow, emissiveIntensity: 1.6 })));
    g.position.set(0.04, 0.34, 0);
    eyes.add(g);
  }
  if (fam === 'luccio') for (let i = 0; i < 5; i++) for (const z of [1, -1]) { const u = 0.015 + i * 0.02; const q = prof.at(u); punta([[-u * len, q.z - 0.005, z * q.w * 0.92], [-u * len, q.z - 0.03, z * q.w * 0.94], [-u * len, q.z - 0.045, z * q.w * 0.92]], 0.009, '#fbf6e0'); }
  if (f.id === 'luccio-antico') for (const [u, z] of [[0.35, 0.3], [0.5, -0.4], [0.62, 0.2], [0.44, 0.7], [0.55, 0.6]] as const) { const q = prof.at(u); punta([[-u * len, q.z + q.d * 0.7, z * q.w], [-u * len - 0.04, q.z + q.d * 1.15, z * q.w * 1.2], [-u * len - 0.12, q.z + q.d * 1.25, z * q.w * 1.3]], 0.035, '#5a8a3a'); }

  const fish = new THREE.Group();
  fish.add(body, tail, dorsal, anal, pecL, pecR, eyes);
  // un pesce grosso per la sua specie si vede un po' più grande
  const big = sizeK(id, kg);
  const fit = 2.3 / len;
  fish.scale.setScalar(fit * (0.86 + 0.22 * big));

  // ── amo e lenza ──
  const hookMat = keep(new THREE.MeshStandardMaterial({ color: '#c8ccd4', metalness: 0.95, roughness: 0.22 }));
  const hookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.34, 0),
    new THREE.Vector3(0, 0.05, 0),
    new THREE.Vector3(0.02, -0.08, 0),
    new THREE.Vector3(0.11, -0.1, 0),
    new THREE.Vector3(0.15, -0.02, 0),
    new THREE.Vector3(0.12, 0.05, 0),
  ]);
  const hookGeo = keep(new THREE.TubeGeometry(hookCurve, 18, 0.014, 5, false));
  const hook = new THREE.Mesh(hookGeo, hookMat);
  const eyeRing = new THREE.Mesh(keep(new THREE.TorusGeometry(0.028, 0.01, 4, 8)), hookMat);
  eyeRing.position.y = 0.36;
  hook.add(eyeRing);
  const barb = new THREE.Mesh(keep(new THREE.ConeGeometry(0.018, 0.06, 4)), hookMat);
  barb.position.set(0.12, 0.07, 0);
  barb.rotation.z = 0.5;
  hook.add(barb);
  // il gruppo che dondola: amo in cima, il pesce appeso per la bocca, testa in su
  const rigTop = new THREE.Group();
  rigTop.position.y = 1.15;
  const swing = new THREE.Group();
  rigTop.add(swing);
  hook.position.y = -0.36;
  swing.add(hook);
  const hang = new THREE.Group();
  hang.position.set(0.1, -0.42, 0);
  hang.rotation.z = Math.PI / 2; // bocca in alto
  hang.add(fish);
  swing.add(hang);
  scene.add(rigTop);
  const lineGeo = keep(new THREE.BufferGeometry());
  const LINE_N = 16;
  // nastro sottile: una linea è larga un solo pixel e a densità 3 quasi non si vede
  const linePos = new Float32Array(LINE_N * 6);
  lineGeo.setIndex(Array.from({ length: LINE_N - 1 }, (_, i) => [0, 1, 2, 1, 3, 2].map((k) => i * 2 + k)).flat());
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
  const line = new THREE.Mesh(lineGeo, keep(new THREE.MeshBasicMaterial({ color: '#e8f0ff', transparent: true, opacity: 0.85, side: THREE.DoubleSide })));
  line.frustumCulled = false;
  scene.add(line);

  // ── gocce, schizzi e scintille ──
  const dropMat = keep(new THREE.SpriteMaterial({ map: dropTex, transparent: true, depthWrite: false }));
  const starMat = keep(new THREE.SpriteMaterial({ map: starTex, color: rarityColor, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
  type P = { s: THREE.Sprite; vx: number; vy: number; life: number; max: number; size: number; spin: number };
  const parts: P[] = [];
  const spawn = (mat: THREE.SpriteMaterial, x: number, y: number, vx: number, vy: number, life: number, size: number, spin = 0) => {
    if (parts.length > 70) return;
    const s = new THREE.Sprite(mat.clone());
    disposables.push(s.material);
    s.position.set(x, y, 0.5);
    s.scale.setScalar(size);
    scene.add(s);
    parts.push({ s, vx, vy, life, max: life, size, spin });
  };
  const tmpV = new THREE.Vector3();
  const tailWorld = () => tail.getWorldPosition(tmpV);
  // lo schizzo dell'uscita dall'acqua
  for (let i = 0; i < 22; i++) {
    const a = Math.PI * (0.15 + Math.random() * 0.7);
    const v = 1.6 + Math.random() * 2.2;
    spawn(dropMat, (Math.random() - 0.5) * 0.6, -1.6, Math.cos(a) * v, Math.sin(a) * v, 0.8 + Math.random() * 0.5, 0.1 + Math.random() * 0.1);
  }

  let t = 0;
  let raf = 0;
  let last = performance.now();
  let dripT = 0;
  let starT = 0;
  const rare = (f.pattern === 'oro' ? 3 : 0) + big;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    const now = performance.now();
    const dt = Math.min(0.05, (now - last) / 1000);
    nitido.passo((now - last) / 1000);
    last = now;
    t += dt;
    // tirato su dall'acqua con uno strattone, poi dondola sulla lenza
    const pull = Math.min(1, t / 0.7);
    const ease = 1 + 2.4 * Math.pow(pull - 1, 3) + 1.4 * Math.pow(pull - 1, 2);
    rigTop.position.y = 1.15 - (1 - ease) * 3;
    // il guizzo: forte all'inizio, poi si calma ma non si ferma mai del tutto
    const fury = 0.35 + 0.65 * Math.exp(-t * 0.9);
    swing.rotation.z = Math.sin(t * 2.1) * 0.16 * fury + Math.sin(t * 5.3) * 0.04;
    hang.rotation.y = Math.sin(t * 1.3) * 0.55; // gira piano mostrando i fianchi
    const flap = Math.sin(t * (9 + 6 * fury)) * fury;
    // il corpo si piega: più si va verso la coda, più si sposta
    for (let i = 0; i < pos.count; i++) {
      const x = base[i * 3];
      const along = Math.max(0, -x / len);
      pos.setZ(i, base[i * 3 + 2] + Math.sin(t * (9 + 6 * fury) - along * 3.2) * fury * 0.22 * along * along);
    }
    pos.needsUpdate = true;
    bodyGeo.computeVertexNormals();
    tail.rotation.y = flap * 0.7;
    tail.position.z = Math.sin(t * (9 + 6 * fury) - 3.2) * fury * 0.22;
    pecL.rotation.y = Math.sin(t * 7) * 0.4;
    pecR.rotation.y = -Math.sin(t * 7) * 0.4;
    dorsal.rotation.x = Math.sin(t * 4) * 0.08;
    // la lenza sale dall'amo fuori dal quadro, con una curva che segue il dondolio
    const top = new THREE.Vector3(0, 0.36, 0);
    eyeRing.getWorldPosition(top);
    for (let i = 0; i < LINE_N; i++) {
      const u = i / (LINE_N - 1);
      const x = top.x * (1 - u) + Math.sin(u * Math.PI) * swing.rotation.z * -0.6;
      linePos.set([x - 0.008, top.y + u * 3, 0, x + 0.008, top.y + u * 3, 0], i * 6);
    }
    lineGeo.attributes.position.needsUpdate = true;
    // l'acqua che gocciola dalla coda e dai fianchi
    dripT -= dt;
    if (dripT <= 0 && t > 0.3) {
      dripT = 0.09 + Math.random() * 0.12;
      const tw = tailWorld();
      spawn(dropMat, tw.x + (Math.random() - 0.5) * 0.3, tw.y + (Math.random() - 0.3) * 0.4, (Math.random() - 0.5) * 0.4, -0.2, 0.9, 0.06 + Math.random() * 0.05);
    }
    // stelline del colore della rarità attorno ai pesci preziosi o grossi
    starT -= dt;
    if (starT <= 0 && t > 0.5 && rare > 0.45) {
      starT = 0.25 / Math.max(0.5, rare);
      const a = Math.random() * Math.PI * 2;
      const r = 0.7 + Math.random() * 0.8;
      spawn(starMat, Math.cos(a) * r, -0.3 + Math.sin(a) * r, 0, 0.15, 0.7 + Math.random() * 0.4, 0.14 + Math.random() * 0.12, (Math.random() - 0.5) * 4);
    }
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.s);
        p.s.material.dispose();
        parts.splice(i, 1);
        continue;
      }
      const isDrop = p.spin === 0;
      if (isDrop) p.vy -= 6 * dt;
      p.s.position.x += p.vx * dt;
      p.s.position.y += p.vy * dt;
      const k = p.life / p.max;
      p.s.material.opacity = isDrop ? Math.min(1, k * 2) : Math.sin(k * Math.PI);
      p.s.material.rotation += p.spin * dt;
      p.s.scale.setScalar(p.size * (isDrop ? 1 : 0.5 + Math.sin(k * Math.PI)));
    }
    halo.material.opacity = 0.5 + Math.sin(t * 2.6) * 0.15;
    halo.scale.setScalar(3.4 + Math.sin(t * 2.6) * 0.25);
    tint.intensity = 4 + Math.sin(t * 2.6) * 1.4;
    renderer.render(scene, cam);
  };
  raf = requestAnimationFrame(loop);
  return {
    canvas,
    dispose() {
      cancelAnimationFrame(raf);
      for (const d of disposables) d.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
