// I cimeli della sala dei trofei (game/sala.ts): teste e reliquie dei boss sui piedistalli, i pesci
// leggendari sulla parete, le armi sulla rastrelliera, lo stendardo dei campioni e la vetrina delle
// imprese. Tutto ciò che è fermo finisce in tre mesh (solido, metallo, luce): la stanza piena costa
// quasi quanto quella vuota.
import * as THREE from 'three';
import { pallone } from './aura';
import { FISH_DEF, sizeK } from '../game/fish';
import { POSTI_SALA, SOGLIE_CAMPIONI, type SalaData } from '../game/sala';
import { ARMA_BY_ID } from '../game/weapons';
import { TROPHIES } from '../game/bestiary';
import { Forme, blocco, condivisiMat, luceMat, masso, ramo, rifinisci, rullo, tornito, type Posa } from './forme';
import { buildWeapon } from './models';
import { berrettoVero, testaVera } from './testeboss';

type P3 = [number, number, number];
const LEGNO = '#6a4428', LEGNO_S = '#3e2616', LEGNO_C = '#946a44', OTTONE = '#d0a848', PIETRA = '#8f887c', PIETRA_C = '#b4ac9c', VELLUTO = '#7a2436';
/** bronzo, argento, oro: il bordo del piedistallo cambia con le vittorie */
const GRADI = ['#a8703c', '#b8a070', '#c8ccd4', '#dfe6ee', '#f0c040', '#ffd75a'];

/** Banco di montaggio: un'origine e una scala, tre mesh in cui finisce tutto. */
class Banco {
  solido = new Forme();
  metallo = new Forme();
  luce = new Forme(true);
  private o: P3 = [0, 0, 0];
  private k = 1;
  da(x: number, y: number, z: number, k = 1) {
    this.o = [x, y, z];
    this.k = k;
    return this;
  }
  private put(F: Forme, g: THREE.BufferGeometry, c: string, x: number, y: number, z: number, rx: number, ry: number, rz: number, o: Posa) {
    const q = g.index ? g.toNonIndexed() : g;
    if (this.k !== 1) q.scale(this.k, this.k, this.k);
    F.pezzo(q, this.o[0] + x * this.k, this.o[1] + y * this.k, this.o[2] + z * this.k, c, { rx, ry, rz, ...o });
  }
  s(g: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, o: Posa = {}) {
    this.put(this.solido, g, c, x, y, z, rx, ry, rz, o);
  }
  m(g: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, o: Posa = {}) {
    this.put(this.metallo, g, c, x, y, z, rx, ry, rz, o);
  }
  l(g: THREE.BufferGeometry, c: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    this.put(this.luce, g, c, x, y, z, rx, ry, rz, {});
  }
  /** corno o zanna: tubo che si stringe */
  corno(c: string, pts: P3[], r: number[], seg = 6) {
    this.s(ramo(pts, r, seg), c);
  }
}

const occhio = () => new THREE.OctahedronGeometry(0.05, 0);
const S2 = [-1, 1] as const;

/** Cimeli che non sono la testa del boss (vedi testeboss.ts): poggiano su y = 0 e guardano verso +z. */
const CIMELI: Record<string, (B: Banco) => void> = {
  // Barrù: il berretto gigante su una testa di legno, con i ricci e un ciuffo di nebbia
  'boss-barru'(B) {
    B.s(tornito([[0, 0], [0.26, 0], [0.16, 0.05], [0.12, 0.16], [0, 0.16]], 9), LEGNO);
    B.s(masso(5, 0.4, 0.34, 0.38, 22), LEGNO_C, 0, 0.42, -0.02);
    // ricci castani che escono sotto il bordo
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2;
      if (Math.cos(a) > 0.86) continue;
      B.s(masso(i + 3, 0.12, 0.11, 0.12, 11), i % 2 ? '#4a3020' : '#3a2418', Math.sin(a) * 0.45, 0.46 + (i % 3) * 0.03, -0.02 + Math.cos(a) * 0.42);
    }
  },
  // Avrà Aura: il suo pallone di sole su un anello di ferro
  'boss-aura'(B) {
    B.s(tornito([[0, 0], [0.3, 0], [0.2, 0.05], [0.13, 0.12], [0.2, 0.2], [0.24, 0.22], [0, 0.22]], 10), '#4a3a6a');
    const g = pallone(0.38), c = g.attributes.color, n = c.count / 3;
    // oro e cuciture: due pezzi, uno acceso e uno di stoffa
    for (const viola of [false, true]) {
      const pos: number[] = [];
      for (let t = 0; t < n; t++) if (c.getZ(t * 3) > c.getX(t * 3) === viola) for (let i = 0; i < 3; i++) pos.push(g.attributes.position.getX(t * 3 + i), g.attributes.position.getY(t * 3 + i), g.attributes.position.getZ(t * 3 + i));
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      q.computeVertexNormals();
      if (viola) B.s(q, '#4a2f8a', 0, 0.56, 0);
      else B.l(q, '#e8a820', 0, 0.56, 0);
    }
    g.dispose();
  },
};

/** Boss senza un cimelio disegnato: la sua ombra in pietra con gli occhi del suo colore. */
function cimelioComune(B: Banco) {
  B.s(masso(8, 0.28, 0.3, 0.26, 20), '#6a6472', 0, 0.32, 0);
  for (const q of S2) {
    B.l(occhio(), '#ffd23f', q * 0.1, 0.36, 0.22);
    B.corno('#d8ccb0', [[q * 0.18, 0.52, 0], [q * 0.34, 0.7, 0], [q * 0.34, 0.9, 0.06]], [0.07, 0.05, 0.005]);
  }
}

/** Piedistallo: base di pietra, colonna di legno, cuscino di velluto, targa e gemme dei gradi. */
function piedistallo(B: Banco, x: number, z: number, w: number, v: number) {
  const bordo = v > 0 ? GRADI[Math.min(5, v - 1)] : '#6a6058';
  B.da(x, 0, z);
  B.s(blocco(w - 0.08, 0.14, 0.92, 0.035), PIETRA, 0, 0.07, 0, 0, 0, 0, { f: 'pietra' });
  B.s(blocco(w - 0.2, 0.08, 0.8, 0.025), PIETRA_C, 0, 0.18, 0, 0, 0, 0, { f: 'pietra' });
  B.s(blocco(w - 0.34, 0.46, 0.64, 0.03), LEGNO, 0, 0.44, 0, 0, 0, 0, { f: 'legno' });
  for (const q of S2) B.s(blocco(0.09, 0.46, 0.09, 0.02), LEGNO_S, q * (w / 2 - 0.18), 0.44, 0.31, 0, 0, 0, { f: 'legno' });
  B.s(blocco(w - 0.14, 0.09, 0.84, 0.03), LEGNO_C, 0, 0.71, 0, 0, 0, 0, { f: 'legno' });
  B.m(blocco(w - 0.1, 0.035, 0.88, 0), bordo, 0, 0.665, 0);
  B.m(blocco(Math.min(0.5, w - 0.5), 0.17, 0.03, 0.006), v > 0 ? OTTONE : '#5a5248', 0, 0.45, 0.335);
  if (!v) return;
  B.s(blocco(w - 0.28, 0.06, 0.68, 0.028), VELLUTO, 0, 0.785, 0);
  // righe incise sulla targa e una gemma per ogni rivincita vinta
  for (const [y, l] of [[0.49, 0.32], [0.44, 0.24]]) B.s(blocco(Math.min(l, w - 0.62), 0.018, 0.008, 0), '#5a4018', 0, y, 0.352, 0, 0, 0, { ombra: false });
  const n = Math.min(5, v - 1);
  for (let i = 0; i < n; i++) B.l(new THREE.OctahedronGeometry(0.028, 0), GRADI[n], (i - (n - 1) / 2) * 0.085, 0.585, 0.34);
}

/** Pesce impagliato di profilo: la bocca verso destra, i colori della sua specie. */
function pesce(B: Banco, id: string, x: number, y: number, z: number, L: number) {
  const f = FISH_DEF[id];
  if (!f) return;
  const fat = f.shape === 'lungo' ? 0.13 : f.shape === 'tondo' ? 0.24 : 0.18;
  B.da(x, y, z, L);
  const prof: [number, number][] = [[0, -0.5], [fat * 0.42, -0.45], [fat * 0.86, -0.3], [fat, -0.08], [fat * 0.82, 0.16], [fat * 0.36, 0.36], [fat * 0.24, 0.42], [0, 0.43]];
  // il ventre chiaro è un guscio appena più basso
  B.s(tornito(prof, 9, 1, 0.55).rotateZ(Math.PI / 2), f.body, 0, 0.01, 0, 0, 0, 0, { p: { giu: 0.75, su: 1.3 } });
  B.s(tornito(prof.map(([r, q]) => [r * 0.86, q * 0.96]), 9, 1, 0.56).rotateZ(Math.PI / 2), f.belly, 0, -fat * 0.22, 0.012);
  const pinna = (pts: P3[]) => {
    // ventaglio spesso: due facce staccate, mai complanari
    const g = new THREE.BufferGeometry();
    const pos: number[] = [];
    for (let i = 1; i + 1 < pts.length; i++) {
      for (const d of [0.012, -0.012]) {
        const t = [pts[0], pts[i], pts[i + 1]];
        if (d < 0) t.reverse();
        for (const p of t) pos.push(p[0], p[1], p[2] + d);
      }
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    B.s(g, f.fin, 0, 0, 0, 0, 0, 0, { ombra: false });
  };
  pinna([[-0.38, 0, 0], [-0.6, 0.2, 0], [-0.52, 0.05, 0], [-0.52, -0.05, 0], [-0.6, -0.2, 0]]);
  pinna([[0.14, fat * 0.8, 0], [0.04, fat + 0.13, 0], [-0.1, fat + 0.1, 0], [-0.22, fat * 0.6, 0]]);
  pinna([[0.0, -fat * 0.85, 0], [-0.08, -fat - 0.09, 0], [-0.2, -fat * 0.6, 0]]);
  B.s(masso(4, 0.034, 0.034, 0.02, 9), '#fff8e0', 0.34, 0.035, fat * 0.44);
  B.s(masso(4, 0.017, 0.018, 0.012, 7), '#14100c', 0.345, 0.035, fat * 0.44 + 0.018);
  // disegno sulla pelle
  if (f.pattern === 'oro' || f.pattern === 'luce') for (let i = 0; i < 5; i++) B.l(new THREE.OctahedronGeometry(0.016, 0), f.pattern === 'oro' ? '#ffe9a0' : '#bff8ff', 0.18 - i * 0.12, 0.05 - (i % 2) * 0.05, fat * 0.53 * (1 - Math.abs(i - 1.5) * 0.12));
  else for (let i = 0; i < 4; i++) B.s(blocco(0.024, fat * 0.8, 0.014, 0), '#2a3020', 0.16 - i * 0.12, 0.03, fat * 0.52 * (1 - i * 0.09), 0, 0, 0.15, { ombra: false });
}

/** Parete bassa di assi col bordo d'ottone: ci si appende di tutto. */
function pannello(B: Banco, x: number, z: number, w: number, h: number) {
  B.da(x, 0, z);
  B.s(blocco(w, 0.18, 0.7, 0.035), PIETRA, 0, 0.09, 0, 0, 0, 0, { f: 'pietra' });
  B.s(blocco(w - 0.1, 0.4, 0.56, 0.03), LEGNO_S, 0, 0.38, 0, 0, 0, 0, { f: 'legno' });
  B.s(blocco(w, 0.08, 0.66, 0.025), LEGNO_C, 0, 0.62, 0, 0, 0, 0, { f: 'legno' });
  const n = Math.round((w - 0.3) / 0.42);
  for (let i = 0; i < n; i++) B.s(blocco((w - 0.3) / n - 0.012, h, 0.1, 0.018), i % 2 ? LEGNO : '#5e3c22', -(w - 0.3) / 2 + ((i + 0.5) * (w - 0.3)) / n, 0.66 + h / 2, -0.2, 0, 0, 0, { f: 'legno' });
  for (const q of S2) {
    B.s(tornito([[0.09, 0], [0.09, h + 0.1], [0.12, h + 0.12], [0.06, h + 0.18], [0.09, h + 0.24], [0, h + 0.32]], 8), LEGNO_S, q * (w / 2 - 0.12), 0.66, -0.2, 0, 0, 0, { f: 'legno' });
  }
  B.s(blocco(w - 0.24, 0.1, 0.17, 0.025), LEGNO_C, 0, 0.7 + h, -0.2, 0, 0, 0, { f: 'legno' });
  B.m(blocco(0.7, 0.16, 0.03, 0.006), OTTONE, 0, 0.4, 0.295);
  for (const [y, l] of [[0.43, 0.5], [0.38, 0.36]]) B.s(blocco(l, 0.018, 0.008, 0), '#5a4018', 0, y, 0.312, 0, 0, 0, { ombra: false });
}

/** Tutta la sala. Senza dati: piedistalli vuoti e targhe da incidere. */
export function salaTrofei(s: SalaData | undefined): THREE.Group {
  const group = new THREE.Group();
  const B = new Banco();
  for (const p of POSTI_SALA) {
    const x = p.x + p.w / 2, z = p.y + p.h / 2;
    const [k, id] = p.key.split(':');
    if (k === 'boss') {
      const b = s?.boss[id];
      piedistallo(B, x, z, p.w, b?.v ?? 0);
      if (!b) {
        // un telo sul posto vuoto: si capisce che aspetta qualcuno
        B.s(tornito([[0, 0], [0.3, 0], [0.28, 0.05], [0.12, 0.09], [0, 0.1]], 9), '#6a6258', 0, 0.755, 0);
        continue;
      }
      if (testaVera(id, B.solido, B.luce, x, 0.81, z)) continue;
      B.da(x, 0.81, z + (p.w > 1 ? -0.08 : 0), p.w > 1 ? 1.2 : 1.04);
      (CIMELI[id] ?? cimelioComune)(B);
      if (id === 'boss-barru') berrettoVero(B.solido, B.luce, x, 1.35, z + 0.06);
    } else if (k === 'pesci') {
      pannello(B, x, z, p.w - 0.1, 1.42);
      const list = Object.entries(s?.pesci ?? {});
      const all: [string, number][] = [...list, ...(s?.grosso ? [[s.grosso.id, s.grosso.kg] as [string, number]] : [])];
      const at: [number, number][] = [[-1.12, 1.68], [1.12, 1.68], [-1.12, 1.08], [1.12, 1.08]];
      all.slice(0, 4).forEach(([f, kg], i) => {
        const [dx, y] = at[i];
        // la tavoletta sagomata e il pesce, grande quanto pesava per la sua specie
        B.da(x + dx, y, z - 0.12);
        B.s(tornito([[0, 0], [0.86, 0], [0.9, 0.02], [0.84, 0.05], [0, 0.05]], 14, 1, 0.3), LEGNO_C, 0, 0, 0, Math.PI / 2, 0, 0, { f: 'legno' });
        pesce(B, f, x + dx, y, z + 0.0, 1.05 + 0.42 * (kg ? sizeK(f, kg) : 0.4));
      });
      if (!all.length) for (const [dx, y] of at) B.da(x + dx, y, z - 0.13), B.m(ramo([[0, 0.08, 0], [0, 0.03, 0.1], [0, -0.05, 0.12], [0, -0.07, 0.05]], [0.022, 0.02, 0.018, 0.006], 5), OTTONE);
    } else if (k === 'armi') {
      pannello(B, x, z, p.w - 0.1, 1.42);
      const list = s?.armi ?? [];
      const n = Math.max(6, list.length);
      for (let i = 0; i < n; i++) {
        const dx = (i - (n - 1) / 2) * (4.2 / n);
        B.da(x + dx, 0, z);
        // due ganci d'ottone a U: l'arma ci sta dentro
        for (const y of [1.86, 1.1]) for (const q of S2) B.m(ramo([[q * 0.07, y, -0.15], [q * 0.07, y, -0.04], [q * 0.05, y + 0.05, -0.01]], [0.016, 0.016, 0.01], 4), OTTONE, 0, 0, 0, 0, 0, 0, { ombra: false });
        const a = ARMA_BY_ID[list[i]];
        if (!a) continue;
        // solo l'arma: lo scudo della mano sinistra resta all'eroe
        const w = buildWeapon({ look: a.look, sagoma: a.sagoma, glow: a.glow, trim: a.trim }).obj.children[0];
        // tutte alte uguali, dritte contro le assi, con la presa in alto
        const bx = new THREE.Box3().setFromObject(w);
        const sz = bx.getSize(new THREE.Vector3());
        const c = bx.getCenter(new THREE.Vector3());
        const kk = Math.min(1.3 / Math.max(0.2, sz.y), (4.6 / n) / Math.max(0.05, sz.x), 0.42 / Math.max(0.05, sz.z));
        const g = new THREE.Group();
        w.position.sub(c);
        g.add(w);
        g.scale.setScalar(kk);
        g.position.set(x + dx, 1.42, z - 0.13 + (sz.z * kk) / 2);
        rifinisci(g, new Set());
        // si disegnano una volta appena si entra in casa, anche se la sala non è inquadrata: i loro
        // programmi si preparano lì, non camminando verso la rastrelliera
        g.traverse((o) => {
          o.receiveShadow = true;
          o.frustumCulled = false;
          o.onAfterRender = () => {
            o.frustumCulled = true;
            o.onAfterRender = () => {};
          };
        });
        group.add(g);
      }
    } else if (k === 'campioni') {
      // stendardo su un'asta fra due sostegni, con un teschio d'ottone per ogni soglia
      const n = SOGLIE_CAMPIONI.filter((q) => (s?.campioni ?? 0) >= q).length;
      B.da(x, 0, z);
      B.s(blocco(1.7, 0.14, 0.8, 0.035), PIETRA, 0, 0.07, 0, 0, 0, 0, { f: 'pietra' });
      for (const q of S2) {
        B.s(tornito([[0, 0], [0.09, 0], [0.06, 0.14], [0.05, 1.9], [0.09, 1.95], [0, 2.08]], 8), LEGNO_S, q * 0.72, 0.14, -0.1, 0, 0, 0, { f: 'legno' });
        B.m(new THREE.OctahedronGeometry(0.08, 0), OTTONE, q * 0.72, 2.26, -0.1);
      }
      B.s(rullo(0.035, 0.035, 1.5, 7), LEGNO, 0, 1.98, -0.1, 0, 0, Math.PI / 2, { f: 'legno' });
      B.m(blocco(0.5, 0.15, 0.03, 0.006), OTTONE, 0, 0.26, 0.33, -0.3);
      if (n) {
        // stoffa a pieghe, più scura nei solchi, con la punta a coda di rondine
        for (let i = 0; i < 8; i++) {
          const dx = -0.525 + i * 0.15;
          const h = 1.22 + Math.abs(i - 3.5) * 0.07;
          B.s(blocco(0.152, h, 0.05, 0.012), i % 2 ? '#8a1f38' : '#a02a46', dx, 1.94 - h / 2, -0.08 + (i % 2) * 0.03, 0, i % 2 ? 0.12 : -0.12, 0);
          B.s(blocco(0.152, 0.06, 0.055, 0.01), '#e0b850', dx, 1.95 - h, -0.077 + (i % 2) * 0.03, 0, i % 2 ? 0.12 : -0.12, 0);
        }
        B.s(blocco(1.22, 0.07, 0.1, 0.02), '#e0b850', 0, 1.9, -0.07);
        // teschio grande al centro, i traguardi in fila sotto
        teschio(B, x, 1.42, z + 0.0, 1.5, OTTONE);
        for (let i = 1; i < n; i++) teschio(B, x + (i - (n - 1) / 2 - 0.5) * 0.27, 0.98, z + 0.02, 0.72, GRADI[i + 1]);
      }
    } else {
      // vetrina: montanti, tre ripiani e una coppa per ogni impresa
      const n = s?.imprese ?? 0;
      B.da(x, 0, z);
      B.s(blocco(1.8, 0.4, 0.72, 0.035), LEGNO_S, 0, 0.2, 0, 0, 0, 0, { f: 'legno' });
      B.s(blocco(1.76, 1.62, 0.06, 0.01), '#5a3a4a', 0, 1.2, -0.3);
      for (const q of S2) for (const zz of [-0.3, 0.3]) B.s(blocco(0.09, 1.66, 0.09, 0.02), LEGNO, q * 0.84, 1.2, zz, 0, 0, 0, { f: 'legno' });
      for (const y of [0.42, 0.96, 1.5]) B.s(blocco(1.68, 0.05, 0.62, 0.01), LEGNO_C, 0, y, 0, 0, 0, 0, { f: 'legno' });
      B.s(blocco(1.94, 0.12, 0.82, 0.03), LEGNO_C, 0, 2.06, 0, 0, 0, 0, { f: 'legno' });
      B.s(blocco(1.5, 0.12, 0.6, 0.03), LEGNO, 0, 2.17, 0, 0, 0, 0, { f: 'legno' });
      B.m(blocco(0.5, 0.15, 0.03, 0.006), OTTONE, 0, 0.21, 0.37);
      const slots = 21;
      const mostra = Math.min(slots, n ? Math.max(1, Math.round((n / TROPHIES.length) * slots)) : 0);
      for (let i = 0; i < mostra; i++) {
        const riga = Math.floor(i / 7);
        coppa(B, x - 0.69 + (i % 7) * 0.23, [1.525, 0.985, 0.445][riga], z + (i % 2 ? 0.1 : -0.06), 0.8 + ((i * 5) % 3) * 0.13, ['#ffd24a', '#dfe6ee', '#c98a4a'][riga]);
      }
    }
  }
  const M = condivisiMat();
  const a = B.solido.mesh(M.solido), b = B.metallo.mesh(M.metallo), c = B.luce.mesh(luci());
  for (const m of [a, b, c]) if (m) group.add(m);
  return group;
}

function teschio(B: Banco, x: number, y: number, z: number, k: number, c: string) {
  B.da(x, y, z, k);
  B.m(masso(6, 0.12, 0.11, 0.07, 16), c, 0, 0.03, 0);
  B.m(blocco(0.12, 0.07, 0.07, 0.015), c, 0, -0.08, 0.01);
  for (const q of S2) B.s(masso(3, 0.032, 0.034, 0.02, 9), '#2a1420', q * 0.045, 0.02, 0.06);
  for (const q of [-0.03, 0, 0.03]) B.s(blocco(0.01, 0.045, 0.01, 0), '#2a1420', q, -0.09, 0.048);
}

function coppa(B: Banco, x: number, y: number, z: number, k: number, c: string) {
  B.da(x, y, z, k);
  B.s(blocco(0.12, 0.05, 0.12, 0.012), '#2a1c1a', 0, 0.025, 0);
  B.m(tornito([[0, 0.05], [0.05, 0.05], [0.018, 0.09], [0.022, 0.15], [0.07, 0.2], [0.09, 0.32], [0.075, 0.32], [0.05, 0.22], [0, 0.2]], 8), c);
  for (const q of S2) B.m(ramo([[q * 0.08, 0.3, 0], [q * 0.13, 0.28, 0], [q * 0.12, 0.21, 0], [q * 0.06, 0.2, 0]], [0.011, 0.012, 0.012, 0.01], 4), c, 0, 0, 0, 0, 0, 0, { ombra: false });
}

let luce: THREE.MeshBasicMaterial | null = null;
/** un solo materiale di luce per tutta la sala (e lo stesso programma delle altre luci dipinte) */
function luci() {
  if (!luce) {
    luce = luceMat();
    luce.userData.steady = luce.userData.shared = true;
  }
  return luce;
}

/** Per warmUp: un pezzettino con gli stessi materiali. */
export function warmTrofei(): THREE.Object3D {
  const g = new THREE.Group();
  const B = new Banco();
  B.s(blocco(0.1, 0.1, 0.1), '#888888');
  B.m(blocco(0.1, 0.1, 0.1), '#888888');
  B.l(blocco(0.1, 0.1, 0.1), '#888888');
  const M = condivisiMat();
  for (const m of [B.solido.mesh(M.solido), B.metallo.mesh(M.metallo), B.luce.mesh(luci())]) if (m) g.add(m);
  return g;
}
