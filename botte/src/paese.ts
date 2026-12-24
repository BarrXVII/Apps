/** Il paesino: piazza con la fontana, quattro vie, i negozi, casa tua in cima alla salita. */
import * as T from 'three';
import { R, mondo, strato, CASA, FORI, TUTTO } from './fisica';
import { DEF, alone, type Casa, type Mat } from './casa';
import { caso, insegna, scritta } from './tex';
import type { Posto } from './mondo';
import { pozza, rivestita, sasso, selciato, sfaccetta, smussata, tetto } from './poli';
import { cielo as volta, cono as fascio, foglie, fumaioli, nuvole, pulviscolo, uccelli } from './atmosfera';

/** Mezza misura del paese. */
export const PX = 34, PZ = 26;
/** Edifici: centro, larghezza (x), profondità (z), altezza, lato della porta. */
interface Ed { x: number; z: number; w: number; d: number; h: number; lato: 'n' | 's' | 'e' | 'o'; m: Mat; a?: Posto; ins?: [string, string]; tetto?: number }
const EDIFICI: Ed[] = [
  { x: -24, z: -18, w: 10, d: 8, h: 4.2, lato: 's', m: 'boiserie', a: 'casa', ins: ['CASA TUA', '#ffd8a0'], tetto: 3 },
  { x: -9, z: -18, w: 12, d: 8, h: 5.6, lato: 's', m: 'fac2', a: 'pub', ins: ['BAR GINA', '#ffb02a'] },
  { x: 6, z: -18, w: 12, d: 8, h: 6.4, lato: 's', m: 'fac1', a: 'ristorante', ins: ['DA GINO', '#5affb0'] },
  { x: 24, z: -16, w: 11, d: 11, h: 7.5, lato: 's', m: 'fac4', a: 'cinema', ins: ['CINEMA', '#ff3a5a'], tetto: 1.4 },
  { x: 25, z: 10, w: 9, d: 12, h: 5.4, lato: 'o', m: 'fac3', a: 'mobili', ins: ['MOBILI IVO', '#5ad0ff'] },
  { x: 5, z: 18, w: 11, d: 8, h: 5.2, lato: 'n', m: 'fac1', a: 'alimentari', ins: ['ALIMENTARI', '#ffd04a'] },
  { x: -9, z: 19, w: 10, d: 8, h: 6.6, lato: 'n', m: 'fac3' }, { x: -24, z: 17, w: 9, d: 10, h: 5.8, lato: 'e', m: 'fac2' }, { x: -29, z: 0, w: 7, d: 9, h: 6.2, lato: 'e', m: 'fac4' },
  { x: 16.5, z: 20, w: 6, d: 7, h: 7.2, lato: 'n', m: 'fac4' },
];
/** Dove si esce quando si torna fuori. */
export function soglia(a: Posto): [number, number, number] { const e = EDIFICI.find((e) => e.a === a) ?? EDIFICI[0]; const [x, z, nx, nz] = porta(e); return [x + nx * 1.5, z + nz * 1.5, Math.atan2(-nx, -nz)]; }
function porta(e: Ed): [number, number, number, number] { const nx = e.lato === 'e' ? 1 : e.lato === 'o' ? -1 : 0, nz = e.lato === 's' ? 1 : e.lato === 'n' ? -1 : 0; return [e.x + (nx * e.w) / 2, e.z + (nz * e.d) / 2, nx, nz]; }

export function costruisciPaese(c: Casa) {
  const ora = c.o.ora ?? 10; c.lx = PX; c.lz = PZ; c.muri = { su: 'fac1', giu: 'pietra', alt: 40 };
  mondo.createCollider(R.ColliderDesc.cuboid(70, 1, 70).setTranslation(0, -1, 0).setCollisionGroups(strato(CASA, TUTTO)).setFriction(0.85));
  const fori = (hx: number, hz: number, x: number, z: number) => mondo.createCollider(R.ColliderDesc.cuboid(hx, 12, hz).setTranslation(x, 12, z).setCollisionGroups(strato(FORI, TUTTO)));
  fori(0.4, PZ + 2, -PX - 0.4, 0); fori(0.4, PZ + 2, PX + 0.4, 0); fori(PX + 2, 0.4, 0, -PZ - 0.4); fori(PX + 2, 0.4, 0, PZ + 0.4);
  const prato = new T.Mesh(rivestita([130, 0.1, 130], 'prato', 1.4, (n) => n[1] > 0), c.mat.erba); prato.position.y = -0.09; prato.receiveShadow = true; c.gruppo.add(prato);
  const strade = selciato([[0, -8.5, 56, 9], [0, 1, 26, 26], [0, 9.5, 56, 7], [-19, 0, 7, 30], [17.5, 0, 7, 30]], 0.72), via = new T.Mesh(strade, c.mat.ciottoli); via.position.y = -0.016; via.receiveShadow = true; c.gruppo.add(via);
  for (const [x, z, w, d] of [[0, -8.5, 56.6, 9.6], [0, 1, 26.6, 26.6], [0, 9.5, 56.6, 7.6], [-19, 0, 7.6, 30.6], [17.5, 0, 7.6, 30.6]]) { const t = new T.Mesh(sfaccetta(new T.PlaneGeometry(w, d, Math.ceil(w / 3), Math.ceil(d / 3)).rotateX(-Math.PI / 2), 0.08), c.mat.sabbia); t.position.set(x, -0.045 + x * 0.00008 + z * 0.0001, z); t.receiveShadow = true; c.gruppo.add(t); }
  const cono = (r: number, h: number, n: number, x: number, y: number, z: number, m: Mat, ry = 0, sx = 1, sz = 1) => { const g = new T.ConeGeometry(r, h, n); g.rotateY(ry); g.scale(sx, 1, sz); c.statico(sfaccetta(g, 0.1, 0.1).translate(x, y + h / 2, z), m); }, cil = (a: number, b: number, h: number, n: number, x: number, y: number, z: number, m: Mat) => c.statico(sfaccetta(new T.CylinderGeometry(a, b, h, n), 0.09).translate(x, y + h / 2, z), m), palla = (r: number, x: number, y: number, z: number, m: Mat) => c.statico(sasso(r, 0.24, r > 0.4 ? 1 : 0, 0.24).translate(x, y, z), m);
  const solido = (hx: number, hy: number, hz: number, x: number, y: number, z: number) => mondo.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setCollisionGroups(strato(CASA, TUTTO)).setFriction(0.8));
  const insegne: (() => void)[] = [], sera = ora < 6.5 || ora > 18.5;
  c.fondi(() => {
    for (const e of EDIFICI) {
      const [px, pz, nx, nz] = porta(e), lung = nx ? e.d : e.w, lx = nx ? 0 : 1, lz = nx ? 1 : 0;
      c.scatola([e.w, e.h, e.d], [e.x, e.h / 2, e.z], e.m); c.scatola([e.w + 0.16, 0.8, e.d + 0.16], [e.x, 0.4, e.z], 'pietra', false); c.scatola([e.w + 0.5, 0.2, e.d + 0.5], [e.x, e.h, e.z], 'legno', false);
      c.statico(tetto(e.w + 1.1, e.d + 1.1, e.tetto ?? 2.2).translate(e.x, e.h + 0.08, e.z), 'tegole'); for (const [ax, az] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { for (let k = 0; k < e.h / 0.5 - 1; k++) c.scatola([0.34 + (k % 2) * 0.16, 0.42, 0.5 - (k % 2) * 0.16], [e.x + (ax * e.w) / 2, 0.8 + k * 0.5 + 0.21, e.z + (az * e.d) / 2], 'pietra', false); }
      const su = (l: number, y: number, w: number, h: number, sp: number, m: Mat, fuori = 0) => c.scatola(nx ? [sp, h, w] : [w, h, sp], [px + lx * l + nx * fuori, y, pz + lz * l + nz * fuori], m, false);
      // porta, finestre con le persiane, balconi
      su(0, 1.12, 1.3, 2.24, 0.32, e.a ? 'legno' : 'scuro'); su(0, 2.34, 1.7, 0.18, 0.44, 'pietra'); for (const v of [-0.75, 0.75]) su(v, 1.12, 0.2, 2.3, 0.44, 'pietra'); su(0, 0.06, 1.9, 0.12, 0.9, 'pietra', 0.3); su(0.45, 1.1, 0.07, 0.07, 0.42, 'oro'); for (const y of [0.6, 1.65]) for (const v of [-0.3, 0.3]) su(v, y, 0.42, 0.75, 0.37, e.a ? 'chiaro' : 'legno');
      for (let l = -lung / 2 + 1.5; l <= lung / 2 - 1.4; l += 2.3) for (const y of e.h > 5 ? [1.75, 4.2] : [1.75]) { if (y < 3 && Math.abs(l) < 1.9) continue; const acc = sera ? caso() < 0.65 : false; su(l, y, 0.95, 1.2, 0.12, acc ? 'lampione' : 'vetro'); su(l, y, 0.07, 1.2, 0.18, 'scuro'); su(l, y - 0.68, 1.25, 0.1, 0.34, 'pietra'); for (const v of [-0.72, 0.72]) su(l + v, y, 0.42, 1.24, 0.2, e.m === 'fac2' ? 'verde' : e.m === 'boiserie' ? 'rosso' : 'blu'); if (y < 3 && caso() < 0.6) { su(l, y - 0.5, 1, 0.2, 0.36, 'crosta', 0.1); for (const v of [-0.32, 0, 0.32]) palla(0.13, px + lx * (l + v) + nx * 0.2, y - 0.34, pz + lz * (l + v) + nz * 0.2, caso() < 0.5 ? 'rossovivo' : 'fogliame'); } }
      // fianchi: finestre anche lì, così nessuna facciata resta vuota
      for (const v of [-1, 1]) { const prof = nx ? e.w : e.d; for (let l = -prof / 2 + 1.7; l <= prof / 2 - 1.4; l += 2.7) for (const y of e.h > 5 ? [1.75, 4.2] : [1.75]) { if (caso() < 0.18) continue; const lato = (dl: number, dy: number, w: number, h: number, sp: number, m: Mat) => c.scatola(nx ? [w, h, sp] : [sp, h, w], nx ? [e.x + l + dl, y + dy, e.z + (v * e.d) / 2] : [e.x + (v * e.w) / 2, y + dy, e.z + l + dl], m, false); lato(0, 0, 0.85, 1.15, 0.12, sera && caso() < 0.6 ? 'lampione' : 'vetro'); lato(0, 0, 0.07, 1.15, 0.18, 'scuro'); lato(0, 0.08, 0.85, 0.07, 0.18, 'scuro'); lato(0, -0.65, 1.15, 0.1, 0.34, 'pietra'); for (const q of [-0.66, 0.66]) lato(q, 0, 0.4, 1.2, 0.2, e.m === 'fac2' ? 'verde' : e.m === 'boiserie' ? 'rosso' : 'blu'); } }
      if (e.a) c.porte.push({ a: e.a, x: px, z: pz, nx, nz });
      if (e.ins) { const [t, col] = e.ins; su(0, 3.02, t.length * 0.4 + 0.5, 0.82, 0.24, 'nero'); insegne.push(() => { const p = new T.Mesh(new T.PlaneGeometry(t.length * 0.4 + 0.4, 0.78), new T.MeshBasicMaterial({ map: insegna(t, col), transparent: true, depthWrite: false, blending: T.AdditiveBlending })); p.position.set(px + nx * 0.15, 3.02, pz + nz * 0.15); p.rotation.y = Math.atan2(nx, nz); c.gruppo.add(p); }); for (let i = 0; i < 6; i++) su(-1.75 + i * 0.7, 2.5, 0.7, 0.06, 0.9, i % 2 ? 'panna' : 'rossovivo', 0.42); }
      cil(0.28, 0.32, 1.4, 5, e.x + e.w * 0.28, e.h + 0.7, e.z - e.d * 0.15, 'mattoni');
    }
    // chiesa col campanile, fuori dalla piazza ma sempre in vista
    c.scatola([7, 7, 9], [-19, 3.5, 30], 'fac1', false); c.scatola([3.4, 13, 3.4], [-13.4, 6.5, 30], 'mattoni', false); c.statico(tetto(4.2, 4.2, 3.4).translate(-13.4, 13, 30), 'tegole'); c.scatola([1.3, 1.8, 3.5], [-13.4, 11.2, 30], 'nero', false); c.statico(tetto(7.8, 9.8, 3).translate(-19, 7, 30), 'tegole');
    // fontana
    cil(2.7, 2.9, 0.65, 12, 0, 0, 1, 'pietra'); c.statico(pozza(2.45, 6, 18).translate(0, 0.72, 1), 'acqua'); cil(0.35, 0.5, 1.7, 8, 0, 0.4, 1, 'pietra'); cil(1.05, 0.5, 0.25, 10, 0, 1.9, 1, 'pietra'); c.statico(pozza(0.98, 3, 12).translate(0, 2.21, 1), 'acqua'); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; c.statico(smussata([1.02, 0.26, 0.42], 0.05, 0.12).rotateY(a).translate(Math.sin(a) * 2.56, 0.74, 1 + Math.cos(a) * 2.56), 'pietra'); } cil(0.14, 0.22, 0.6, 6, 0, 2.1, 1, 'pietra');
    mondo.createCollider(R.ColliderDesc.cylinder(0.33, 2.85).setTranslation(0, 0.33, 1).setCollisionGroups(strato(CASA, TUTTO))); mondo.createCollider(R.ColliderDesc.cylinder(1.1, 0.5).setTranslation(0, 1.1, 1).setCollisionGroups(strato(CASA, TUTTO)));
    // alberi, lampioni, muretti, Ape parcheggiata
    const albero = (x: number, z: number, k = 1, urta = true) => { cil(0.13 * k, 0.2 * k, 1.9 * k, 6, x, 0, z, 'scuro'); for (let i = 0; i < 4; i++) palla((1 - i * 0.14) * k, x + Math.sin(i * 2.3 + x) * 0.65 * k, (2.3 + i * 0.55) * k, z + Math.cos(i * 2.3 + x) * 0.65 * k, 'fogliame'); if (urta) solido(0.2, 1, 0.2, x, 1, z); };
    for (const [x, z] of [[-8.5, -3], [8.8, -3.2], [-8.5, 5.6], [8.6, 5.4], [-29, -9.4], [13.2, -14], [-16.2, 20], [-24, 8.6], [12, 14.6], [24, 0]]) albero(x, z, 0.9 + caso() * 0.35);
    for (let i = 0; i < 46; i++) { const a = (i / 46) * Math.PI * 2, r = 1.12 + caso() * 0.3, x = Math.cos(a) * (PX + 5) * r, z = Math.sin(a) * (PZ + 6) * r; if (caso() < 0.45) cono(1.3 + caso(), 6 + caso() * 5, 6, x, 0.6, z, 'cipresso'); else albero(x, z, 1.5 + caso() * 0.9, false); }
    for (const [x, z, w, d] of [[0, -PZ + 0.2, 2 * PX, 0.5], [0, PZ - 0.2, 2 * PX, 0.5], [-PX + 0.2, 0, 0.5, 2 * PZ], [PX - 0.2, 0, 0.5, 2 * PZ]]) c.scatola([w, 1, d], [x, 0.5, z], 'pietra', false);
    for (const [x, z] of LAMPIONI) { cil(0.05, 0.09, 3.3, 6, x, 0, z, 'nero'); c.scatola([0.34, 0.06, 0.34], [x, 3.62, z], 'nero', false); c.scatola([0.24, 0.3, 0.24], [x, 3.45, z], sera ? 'lampione' : 'vetro', false); solido(0.1, 1.6, 0.1, x, 1.6, z); }
    c.scatola([1.25, 0.9, 1.3], [-14.6, 1, 5.6], 'verde', false); c.scatola([1.1, 0.5, 1], [-14.6, 1.6, 5.6], 'vetro', false); c.scatola([1.35, 0.5, 2.1], [-14.6, 0.75, 7.3], 'verde', false); for (const [x, z] of [[-14.6, 5.1], [-15.2, 7.8], [-14, 7.8]]) c.scatola([0.16, 0.45, 0.45], [x, 0.23, z], 'nero', false); solido(0.68, 0.9, 1.7, -14.6, 0.9, 6.4);
    // ciuffi d'erba, fiori e sassi nel prato
    const libero = (x: number, z: number) => !EDIFICI.some((e) => Math.abs(x - e.x) < e.w / 2 + 0.3 && Math.abs(z - e.z) < e.d / 2 + 0.3) && !([[0, -8.5, 56, 9], [0, 1, 26, 26], [0, 9.5, 56, 7], [-19, 0, 7, 30], [17.5, 0, 7, 30]].some(([a, b, w, d]) => Math.abs(x - a) < w / 2 && Math.abs(z - b) < d / 2));
    for (let i = 0; i < 420; i++) { const x = (caso() - 0.5) * 2 * PX, z = (caso() - 0.5) * 2 * PZ; if (!libero(x, z)) continue; const t = caso(); if (t < 0.62) for (let k = 0; k < 4; k++) c.statico(sfaccetta(new T.ConeGeometry(0.035, 0.22 + caso() * 0.24, 3), 0.18).rotateZ((caso() - 0.5) * 0.9).rotateY(k * 1.7).translate(x + (caso() - 0.5) * 0.22, 0.06, z + (caso() - 0.5) * 0.22), 'erba'); else if (t < 0.88) { cil(0.012, 0.012, 0.26, 3, x, -0.05, z, 'verde'); c.statico(sfaccetta(new T.OctahedronGeometry(0.075), 0.12).scale(1, 0.6, 1).translate(x, 0.24, z), (['rossovivo', 'bianco', 'oro', 'blu'] as Mat[])[(caso() * 4) | 0]); } else c.statico(sasso(0.12 + caso() * 0.2, 0.3, 0).translate(x, 0, z), 'pietra'); }
    // colline
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.3; c.statico(sasso(1, 0.12, 2, 0.12, 0.05).scale(22, 9 + caso() * 9, 22).translate(Math.cos(a) * 74, -2, Math.sin(a) * 74), 'colle'); }
  });
  for (const f of insegne) f();
  // roba che si rompe e si lancia
  const C = (k: string, x: number, z: number, ry = 0, y = 0) => c.crea(DEF[k], x, y, z, ry);
  C('panchina', -4.8, -1.6, 1); C('panchina', 4.8, -1.6, -1); C('panchina', -4.2, 5, 2.4); C('panchina', 4.4, 5, -2.4);
  for (const [x, z] of [[-12.4, -11.4], [-6.2, -11.2]]) { C('tondo', x, z); C('alto', x + 0.9, z + 0.3); C('alto', x - 0.8, z - 0.4); C('boccale', x + 0.1, z, 0, 0.82); C('bottiglia', x - 0.2, z + 0.15, 0, 0.82); }
  for (const x of [3, 8.8]) { C('imbandito', x, -11.4); C('sedia', x - 0.95, -11.4, Math.PI / 2); C('sedia', x + 0.95, -11.4, -Math.PI / 2); C('piatto', x - 0.3, -11.4, 0, 0.8); C('pizza', x + 0.3, -11.3, 0, 0.8); }
  for (const [x, y] of [[2, 0], [2.7, 0], [2.35, 0.25], [7.4, 0], [8.1, 0]]) C('cassetta', x, 13.1, 0, y);
  for (const [x, z] of [[-16.6, -12.8], [13.4, -10.6], [11.6, 12.4], [-13, 14.2], [19.6, 4.4]]) C('bidone', x, z); for (const [x, z] of [[20.4, 6], [20.4, 14], [-3, -13.3], [-15.1, -13.4]]) C('pianta', x, z);
  C('scatolone', 13.6, -21, 0.3); C('scatolone', 13, -20, 1); C('bidone', 14.3, -19);
  const gr = new T.Mesh(new T.PlaneGeometry(2.4, 1.2), new T.MeshLambertMaterial({ map: scritta('BOTTE', '#7a1410'), transparent: true, depthWrite: false })); gr.position.set(12.05, 1.9, -19); gr.rotation.y = Math.PI / 2; c.gruppo.add(gr);
  c.passi = [[-19, -10], [-9, -10], [0, -9.5], [9, -9.5], [17.5, -8.5], [17.5, 1], [17.5, 9.5], [9, 9.5], [0, 9], [-9, 9.5], [-19, 9.5], [-19, 0], [-6, 1], [6, 1], [0, -4.5], [0, 6.4]];
  // cielo, sole e lampioni
  const h = ora, alto = Math.max(0, Math.sin(((h - 5.5) / 14) * Math.PI)), rosso = Math.pow(1 - alto, 2), notte = h < 5.5 || h > 19.5 ? 1 : Math.max(0, 1 - alto * 5);
  const cielo = new T.Color(0x7fb0d0).lerp(new T.Color(0xe08a4a), rosso).lerp(new T.Color(0x141a30), notte * 0.92); c.scena.background = cielo; const zen = new T.Color(0x3a86c8).lerp(new T.Color(0x6a5a9a), rosso * 0.8).lerp(new T.Color(0x070c22), notte * 0.95), cu = volta(zen.getHex(), cielo.getHex(), 118, notte > 0.5 ? 170 : 0), nu = nuvole(new T.Color(0xffffff).lerp(new T.Color(0xffb088), rosso * 0.8).lerp(new T.Color(0x3a4a78), notte * 0.9).getHex()); c.scena.fog = new T.Fog(cielo.clone(), 38, 125);
  c.hemi.color.set(0xcfe0f0).lerp(new T.Color(0xe0a080), rosso * 0.7).lerp(new T.Color(0x5a6a9a), notte); c.hemi.groundColor.set(0x6a5a40).lerp(new T.Color(0x201a20), notte); c.hemi.intensity = 1.35 - notte * 0.75;
  const s = (c.sole = new T.DirectionalLight(new T.Color(0xfff0d0).lerp(new T.Color(0xff9a50), rosso).lerp(new T.Color(0x7a9aff), notte), notte > 0.6 ? 0.7 : 2.5)); const az = ((h - 6) / 14) * Math.PI; s.userData.da = notte > 0.6 ? new T.Vector3(10, 22, -12) : new T.Vector3(Math.cos(az) * 22, 8 + alto * 18, 13);
  s.castShadow = true; s.shadow.mapSize.set(1024, 1024); Object.assign(s.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 60 }); s.shadow.bias = -0.002; s.shadow.normalBias = 0.06; c.gruppo.add(s, s.target);
  c.spot.castShadow = false; c.forzaSpot = 0; c.spot.visible = false;
  if (sera || notte > 0.3) { LAMPIONI.forEach(([x, z], i) => { if (i < 5) { const p = c.lampada(0xffb45a, 22, 0.04); p.distance = 14; p.position.set(x, 3.4, z); c.gruppo.add(p); } const a = new T.Sprite(new T.SpriteMaterial({ map: alone(), color: 0xffb860, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); a.position.set(x, 3.45, z); a.scale.setScalar(2.4); c.gruppo.add(a); }); }
  const astro = new T.Mesh(new T.IcosahedronGeometry(notte > 0.6 ? 4 : 5, 1), new T.MeshBasicMaterial({ color: notte > 0.6 ? new T.Color(1.4, 1.5, 1.8) : new T.Color(3.2, 2.5, 1.3).lerp(new T.Color(3.4, 1.3, 0.5), rosso), fog: false })), dove = (s.userData.da as T.Vector3).clone().setZ(notte > 0.6 ? -40 : -16).normalize().multiplyScalar(104);
  c.gruppo.add(cu, nu, astro); if (notte > 0.3) for (const [x, z] of LAMPIONI) c.gruppo.add(fascio(x, 3.4, z, 0xffb860, 3.2, 1.7));
  const fo = foglie(46), uc = uccelli(notte > 0.5 ? 0 : 9), fu = fumaioli(EDIFICI.filter((e) => e.a).map((e) => [e.x + e.w * 0.28, e.h + 2.15, e.z - e.d * 0.15])); c.gruppo.add(fo.o, uc.o, fu.o); if (notte > 0.3) c.gruppo.add(pulviscolo(90, [PX, 1.1, PZ], [0, 1.2, 0], 0xd8ff70, 0.09, true)); else c.gruppo.add(pulviscolo(130, [16, 2, 16], [0, 2, 0], 0xfff0c8, 0.035));
  // zampilli
  const gocce: T.Mesh[] = []; const go = new T.IcosahedronGeometry(0.05, 0), ma = new T.MeshBasicMaterial({ color: 0xbfe4f4 }); for (let i = 0; i < 26; i++) { const g = new T.Mesh(go, ma); c.gruppo.add(g); gocce.push(g); }
  c.anima = (t) => { cu.position.set(c.occhio.x, 0, c.occhio.z); astro.position.copy(cu.position).add(dove); nu.rotation.y = t * 0.004; fo.muovi(t, c.occhio); uc.muovi(t); fu.muovi(t); gocce.forEach((g, i) => { const u = (t * 0.9 + i / 26) % 1, a = i * 2.4; const r = u * 1.9; g.position.set(Math.cos(a) * r, 2.75 + u * 1.7 - u * u * 3.8, 1 + Math.sin(a) * r); }); };
}
const LAMPIONI: [number, number][] = [[-4.6, -5.6], [4.6, -5.6], [-15.4, -7], [14.2, 6], [-5, 7.6], [15, -6.8], [-21.6, 4], [4, 13.6]];
