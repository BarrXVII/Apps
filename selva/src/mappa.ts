/** La mappa disegnata a mano e i segni che i due giocatori si lasciano nel mondo. */
import * as T from 'three';
import { LAGO, LUOGHI, META, acqua, pendenza, quota, sentiero, boscoFitto } from './terreno';
import { Fig } from './forme';
import { GROTTE, grottaDi, inSuperficie } from './sotto';
import { MATTE } from './scena';
import type { Gioco } from './gioco';
export type Gesto = 'saluta' | 'vieni' | 'qui' | 'aiuto';
export const GESTI_: { id: Gesto; nome: string }[] = [{ id: 'qui', nome: 'Guarda là' }, { id: 'vieni', nome: 'Vieni' }, { id: 'saluta', nome: 'Saluta' }, { id: 'aiuto', nome: 'Aiuto' }];
const R = META - 6, L = 420;
let carta: HTMLCanvasElement | null = null;
/** Il colore di un punto della carta. m: metri per puntino, così da vicino le linee restano sottili. */
function tinta(x: number, z: number, m: number): [number, number, number] {
  const h = quota(x, z), a = acqua(x, z), fine = m < 0.9, ogni = fine ? 4 : 7, e = m * 0.75; let r: number, g: number, b: number;
  if (a) { const p = Math.min(1, (a.y - h) / 5); [r, g, b] = a.dolce ? [126 - p * 30, 170 - p * 26, 188 - p * 14] : [150 - p * 34, 188 - p * 30, 200 - p * 16]; if (a.y - h < (fine ? 0.25 : 0.5)) [r, g, b] = [92, 122, 138]; return [r, g, b]; }
  const o = Math.max(-26, Math.min(30, (quota(x - 2, z - 2) - quota(x + 2, z + 2)) * -9)), f = h > 2 ? Math.max(0, boscoFitto(x, z) - 0.4) * 90 : 0; [r, g, b] = h < 2 ? [226, 212, 172] : h > 34 ? [204, 206, 204] : [196 - f, 206 - f * 0.55, 158 - f]; r += o; g += o; b += o; if (Math.floor(h / ogni) !== Math.floor(quota(x + e, z) / ogni) || Math.floor(h / ogni) !== Math.floor(quota(x, z + e) / ogni)) { r -= 24; g -= 24; b -= 22; } if (h > 1.6 && sentiero(x, z) > 0.55 && pendenza(x, z) < 0.8) return [178, 132, 88]; return [r, g, b];
}
const tela_ = (n: number) => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
/** Riempie le righe da j in poi finché dura il tempo dato. */
function righe(c: HTMLCanvasElement, j: number, x0: number, z0: number, l: number, ms: number) { const n = c.width, g = c.getContext('2d')!, m = l / n, fino = performance.now() + ms; while (j < n && performance.now() < fino) { const d = g.createImageData(n, 1), q = d.data; for (let i = 0; i < n; i++) { const t = tinta(x0 + (i + 0.5) * m, z0 + (j + 0.5) * m, m), k = i * 4; q[k] = t[0]; q[k + 1] = t[1]; q[k + 2] = t[2]; q[k + 3] = 255; } g.putImageData(d, 0, j++); } return j; }
/** Il fondo non cambia mai: si disegna una volta sola. */
function fondo() { if (!carta) { carta = tela_(L); righe(carta, 0, -R, -R, 2 * R, 1e9); } return carta; }
interface Lembo { c: HTMLCanvasElement; x: number; z: number; l: number; j: number }
/** Un segno nel mondo: picchetto con la bandierina, e un'etichetta che si vede da lontano. */
export interface Segno { x: number; y: number; z: number; t: number; mio: boolean; tipo: Gesto; g: T.Group; tela: T.Mesh; et: T.Sprite; tx: T.CanvasTexture; scritto: string; nome: string }
const COLORI = { qui: 0xffc23c, vieni: 0x62c26a, saluta: 0xffffff, aiuto: 0xff5a3c } as const;
let asta: T.BufferGeometry | null = null;
function drappo(col: number) { const f = new Fig(5, 0.12); for (let i = 0; i < 4; i++) { const a = i / 4, b = (i + 1) / 4, h = (t: number) => 0.24 * (1 - t * 0.55); f.quad([a * 0.62, 1.44 - h(a) * 2 + 0.06 * a, 0], [b * 0.62, 1.44 - h(b) * 2 + 0.06 * b, 0], [b * 0.62, 1.44 - 0.09 * b, 0], [a * 0.62, 1.44 - 0.09 * a, 0], col); } return f.geo(); }
const telo = new Map<string, T.MeshLambertMaterial>();
export class Segni {
  l: Segno[] = [];
  constructor(private G: Gioco) {}
  metti(tipo: Gesto, x: number, y: number, z: number, mio: boolean, nome: string) {
    const G = this.G; for (const s of this.l.filter((q) => q.mio === mio)) this.togli(s); if (!asta) { const f = new Fig(4, 0.12); f.canna([[0, -0.1, 0], [0.012, 0.6, 0], [-0.008, 1.5, 0]], [0.026, 0.022, 0.014], 6, 0x8a6a44); for (let i = 0; i < 5; i++) { const g = i * 1.26; f.bozzo(Math.cos(g) * 0.1, 0.02, Math.sin(g) * 0.1, 0.055, 0.04, 0.05, 0x8d9294, 0.2); } asta = f.geo(); }
    if (!telo.has(tipo)) telo.set(tipo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: COLORI[tipo], emissiveIntensity: 0.35 })); const g = new T.Group(), a = new T.Mesh(asta, MATTE), tela = new T.Mesh(drappo(COLORI[tipo]), telo.get(tipo)!); a.castShadow = tela.castShadow = true; g.add(a, tela); g.position.set(x, y, z); g.scale.setScalar(0.62); G.s.sc.add(g);
    const c = document.createElement('canvas'); c.width = 384; c.height = 96; const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; const et = new T.Sprite(new T.SpriteMaterial({ map: tx, transparent: true, depthTest: false, depthWrite: false, fog: false, sizeAttenuation: false, toneMapped: false })); et.scale.set(0.4, 0.1, 1); et.renderOrder = 9; G.s.sc.add(et);
    this.l.push({ x, y, z, t: 0, mio, tipo, g, tela, et, tx, scritto: '', nome }); G.ef.polvere(x, y + 0.05, z, 5, 0.4, 0xb9a888, 0.16); G.ef.schegge(x, y + 0.05, z, [0x6b5236, 0x5d7d3c], 9, 2, 0, 0, 0.045);
  }
  togli(s: Segno) { this.G.s.sc.remove(s.g, s.et); s.tela.geometry.dispose(); s.tx.dispose(); s.et.material.dispose(); this.l.splice(this.l.indexOf(s), 1); }
  passo(dt: number) {
    const G = this.G, io = G.io; for (const s of [...this.l]) {
      s.t += dt; const l = Math.hypot(s.x - io.x, s.z - io.z), dura = s.tipo === 'aiuto' ? 60 : 180; if (s.t > dura || (s.t > 3 && l < 2.2)) { this.togli(s); continue; }
      /* si conficca dall'alto, trema e poi il drappo sventola */ const k = Math.min(1, s.t / 0.22), e = k * k, tr = Math.max(0, 1 - Math.max(0, s.t - 0.22) * 2.4); s.g.position.y = s.y + (1 - e) * 1.5; s.g.rotation.set(Math.sin(s.t * 38) * 0.09 * tr * k, 0.6, Math.cos(s.t * 33) * 0.09 * tr * k); const p = s.tela.geometry.attributes.position as T.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, Math.sin(G.tempo * 7 - x * 9) * 0.16 * x); } p.needsUpdate = true;
      const st = `${s.nome} · ${Math.max(5, Math.round(l / 5) * 5)} m`; s.et.visible = l > 4 && grottaDi(s.x, s.z) === grottaDi(io.x, io.z); if (st !== s.scritto) { s.scritto = st; this.scrivi(s, st); } s.et.position.set(s.x, s.y + 1.35, s.z);
    }
  }
  private scrivi(s: Segno, t: string) { const c = (s.tx.image as HTMLCanvasElement).getContext('2d')!; c.clearRect(0, 0, 384, 96); c.font = '700 34px "Archivo Narrow", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 8; c.strokeStyle = '#0a1522cc'; c.strokeText(t, 192, 34); c.fillStyle = `#${COLORI[s.tipo].toString(16).padStart(6, '0')}`; c.fillText(t, 192, 34); c.beginPath(); c.moveTo(178, 62); c.lineTo(206, 62); c.lineTo(192, 82); c.closePath(); c.stroke(); c.fill(); s.tx.needsUpdate = true; }
}
/** Quello che si è già visto dell'isola: una griglia che si riempie camminando. */
export const NE = 72; const PASSO = (2 * R) / NE, CIFRE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const TERRE = (() => { let t: Uint8Array | null = null; return () => { if (!t) { t = new Uint8Array(NE * NE); for (let j = 0; j < NE; j++) for (let i = 0; i < NE; i++) t[j * NE + i] = quota((i + 0.5) * PASSO - R, (j + 0.5) * PASSO - R) > 0 ? 1 : 0; } return t; }; })();
export class Esplorato {
  c = new Uint8Array(NE * NE); /** quanto è già disegnato sulla carta: l'inchiostro si allarga quando la apri */ private inch = new Float32Array(NE * NE); vista = { x: 0, z: 0, l: 0 }; private ux = 1e9; private uz = 1e9; private tela: HTMLCanvasElement | null = null; private velo: HTMLCanvasElement | null = null; /** la parte che si guarda, ridisegnata fitta un po' alla volta */ private fitto: Lembo | null = null; private bozza: Lembo | null = null;
  /** Dall'alto si vede più lontano. */
  vede(x: number, z: number, r = 24 + Math.min(26, Math.max(0, quota(x, z) - 10) * 0.8)) { const i0 = Math.max(0, Math.floor((x - r + R) / PASSO)), i1 = Math.min(NE - 1, Math.floor((x + r + R) / PASSO)), j0 = Math.max(0, Math.floor((z - r + R) / PASSO)), j1 = Math.min(NE - 1, Math.floor((z + r + R) / PASSO)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (Math.hypot((i + 0.5) * PASSO - R - x, (j + 0.5) * PASSO - R - z) < r) this.c[j * NE + i] = 1; }
  passo(x: number, z: number) { if (Math.hypot(x - this.ux, z - this.uz) < 3) return; this.ux = x; this.uz = z; this.vede(x, z); }
  noto(x: number, z: number) { const i = Math.floor((x + R) / PASSO), j = Math.floor((z + R) / PASSO); return i >= 0 && j >= 0 && i < NE && j < NE && !!this.c[j * NE + i]; }
  get parte() { const t = TERRE(); let a = 0, b = 0; for (let i = 0; i < t.length; i++) if (t[i]) { b++; a += this.c[i]; } return a / b; }
  testo() { let s = ''; for (let i = 0; i < this.c.length; i += 6) { let v = 0; for (let k = 0; k < 6; k++) v |= (this.c[i + k] ?? 0) << k; s += CIFRE[v]; } return s; }
  leggi(s: string) { for (let i = 0; i < s.length && i * 6 < this.c.length; i++) { const v = CIFRE.indexOf(s[i]); if (v > 0) for (let k = 0; k < 6; k++) if ((v >> k) & 1 && i * 6 + k < this.c.length) this.c[i * 6 + k] = 1; } }
  /** Il riquadro che contiene tutto il disegnato: cresce con l'esplorazione. */
  private meta() { let a = NE, b = NE, c = -1, d = -1; for (let j = 0; j < NE; j++) for (let i = 0; i < NE; i++) if (this.c[j * NE + i]) { a = Math.min(a, i); c = Math.max(c, i); b = Math.min(b, j); d = Math.max(d, j); } if (c < 0) return { x: -R, z: -R, l: 2 * R }; const l = Math.min(2 * R, Math.max(120, (Math.max(c - a, d - b) + 4) * PASSO)), K = (v: number) => Math.max(-R, Math.min(R - l, v)); return { x: K(((a + c + 1) / 2) * PASSO - R - l / 2), z: K(((b + d + 1) / 2) * PASSO - R - l / 2), l }; }
  /** Disegna pergamena e terre note. Dice se sta ancora cambiando. */
  disegna(c: CanvasRenderingContext2D, W: number, dt: number) {
    const m = this.meta(), v = this.vista; let mosso = false; if (!v.l) this.vista = m; else for (const k of ['x', 'z', 'l'] as const) { const d = m[k] - v[k]; if (Math.abs(d) > 0.3) { v[k] += d * (1 - Math.exp(-dt * 5)); mosso = true; } else v[k] = m[k]; }
    const q = (this.velo ??= document.createElement('canvas')), o = (this.tela ??= document.createElement('canvas')); if (q.width !== NE) q.width = q.height = NE; if (o.width !== W) o.width = o.height = W; const g = q.getContext('2d')!, d = g.createImageData(NE, NE); for (let i = 0; i < this.c.length; i++) { if (this.c[i] && this.inch[i] < 1) { /* l'inchiostro parte da dove c'era già */ const x = i % NE, w = Math.max(x ? this.inch[i - 1] : 0, x < NE - 1 ? this.inch[i + 1] : 0, this.inch[i - NE] ?? 0, this.inch[i + NE] ?? 0); this.inch[i] = Math.min(1, this.inch[i] + dt * (0.5 + w * 5)); mosso = true; } d.data[i * 4 + 3] = this.inch[i] * 255; } g.putImageData(d, 0, 0);
    const V = this.vista, k = L / (2 * R), sx = (V.x + R) * k, sz = (V.z + R) * k, sl = V.l * k, n = NE / (2 * R), t = o.getContext('2d')!; t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, W, W); t.imageSmoothingEnabled = true; t.drawImage(fondo(), sx, sz, sl, sl, 0, 0, W, W); const giusto = (b: Lembo | null) => !!b && Math.abs(b.x - V.x) < 1 && Math.abs(b.z - V.z) < 1 && Math.abs(b.l - V.l) < 1; if (V.x === m.x && V.z === m.z && V.l === m.l && !giusto(this.fitto) && !giusto(this.bozza)) this.bozza = { c: tela_(Math.min(720, W)), x: V.x, z: V.z, l: V.l, j: 0 }; if (this.bozza) { const b = this.bozza; b.j = righe(b.c, b.j, b.x, b.z, b.l, 9); mosso = true; } for (const b of [this.fitto, this.bozza]) if (b && b.j) { const e = W / V.l, n = b.c.width; t.drawImage(b.c, 0, 0, n, b.j, (b.x - V.x) * e, (b.z - V.z) * e, b.l * e, (b.l * e * b.j) / n); } if (this.bozza && this.bozza.j >= this.bozza.c.height) { this.fitto = this.bozza; this.bozza = null; } t.globalCompositeOperation = 'destination-in'; t.imageSmoothingQuality = 'high'; t.drawImage(q, (V.x + R) * n, (V.z + R) * n, V.l * n, V.l * n, 0, 0, W, W);
    const P = c.createRadialGradient(W / 2, W / 2, W * 0.2, W / 2, W / 2, W * 0.75); P.addColorStop(0, '#eee2c4'); P.addColorStop(1, '#cdb88c'); c.fillStyle = P; c.fillRect(0, 0, W, W); c.strokeStyle = '#8a6f4430'; c.lineWidth = W / 500; c.beginPath(); for (let a = Math.ceil(V.x / 50) * 50; a < V.x + V.l; a += 50) { const x = ((a - V.x) / V.l) * W; c.moveTo(x, 0); c.lineTo(x, W); } for (let a = Math.ceil(V.z / 50) * 50; a < V.z + V.l; a += 50) { const y = ((a - V.z) / V.l) * W; c.moveTo(0, y); c.lineTo(W, y); } c.stroke(); c.drawImage(o, 0, 0); return mosso;
  }
}
/** Dalla carta larga lato al punto dell'isola. */
export const daCarta = (G: Gioco, x: number, y: number, lato: number) => { const v = G.carta.vista; return [v.x + (x / lato) * v.l, v.z + (y / lato) * v.l] as const; };
let ultimo = 0;
/** Ridisegna la carta; risponde sì finché l'inchiostro si muove. */
export function disegnaMappa(t: HTMLCanvasElement, G: Gioco): boolean {
  const d = Math.min(2, devicePixelRatio || 1), W = Math.round(t.clientWidth * d); if (!W) return false; if (t.width !== W) t.width = t.height = W; const c = t.getContext('2d')!, ora = performance.now(), mosso = G.carta.disegna(c, W, Math.min(0.1, (ora - ultimo) / 1000)), V = G.carta.vista, u = W / 300, P = (x: number, z: number) => { const q = inSuperficie({ x, z }); return [((q.x - V.x) / V.l) * W, ((q.z - V.z) / V.l) * W] as const; }, dentro = (x: number, y: number) => x > 0 && y > 0 && x < W && y < W; ultimo = ora; c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const messi: [number, number, number, number][] = [], scritta = (s: string, x: number, y: number, col = '#16283f', f = 10.5) => { c.font = `700 ${f * u}px "Archivo Narrow", sans-serif`; const w = c.measureText(s).width + 5 * u, h = f * 1.15 * u, px = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, x)); /* due nomi non si coprono mai: il secondo si sposta */ let py = y; for (const dy of [0, h, -h * 2.1, h * 2, -h * 3]) { py = Math.max(h / 2, Math.min(W - h / 2, y + dy)); if (messi.every(([a, b, e, g]) => Math.abs(a - px) > (e + w) / 2 || Math.abs(b - py) > (g + h) / 2)) break; } messi.push([px, py, w, h]); c.lineWidth = 3 * u; c.strokeStyle = '#eef3f0dd'; c.strokeText(s, px, py); c.fillStyle = col; c.fillText(s, px, py); };
  const croce = (x: number, y: number, col: string) => { c.strokeStyle = col; c.lineWidth = 2.4 * u; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(x - 3.6 * u, y - 3.6 * u * s); c.lineTo(x + 3.6 * u, y + 3.6 * u * s); } c.stroke(); };
  const io = P(G.io.x, G.io.z); messi.push([io[0], io[1], 12 * u, 12 * u]); if (G.altro) { const a = P(G.altro.io.x, G.altro.io.z); messi.push([a[0], a[1], 12 * u, 12 * u]); }
  const meta = G.obiettivo()?.l; for (const l of LUOGHI) { const [x, y] = P(l.x, l.z), noto = G.conosce(l.id) && G.carta.noto(l.x, l.z); if (!noto && meta !== l.id) continue; if (!dentro(x, y)) { if (meta === l.id) { /* fuori dal foglio: una freccia sul bordo indica da che parte */ const a = Math.atan2(y - W / 2, x - W / 2), k = (W / 2 - 13 * u) / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), bx = W / 2 + Math.cos(a) * k, by = W / 2 + Math.sin(a) * k; c.save(); c.translate(bx, by); c.rotate(a); c.fillStyle = '#c8342c'; c.strokeStyle = '#fff'; c.lineWidth = 2 * u; c.beginPath(); c.moveTo(8 * u, 0); c.lineTo(-5 * u, -6 * u); c.lineTo(-5 * u, 6 * u); c.closePath(); c.stroke(); c.fill(); c.restore(); scritta('Obiettivo', bx, by + (by > W / 2 ? -14 : 14) * u, '#a5241d'); } continue; } croce(x, y, meta === l.id ? '#c8342c' : '#16283f'); scritta(noto ? l.nome : 'Obiettivo', x, y + 10 * u, meta === l.id ? '#a5241d' : '#16283f'); }
  for (const g of GROTTE) if (G.fatti.has(`@g:${g.id}`) && dentro(...P(g.x, g.z))) { const [x, y] = P(g.x, g.z), k = 4.6 * u; c.fillStyle = '#16283f'; c.strokeStyle = '#eef3f0'; c.lineWidth = 1.6 * u; c.beginPath(); c.arc(x, y, k, Math.PI, 0); c.lineTo(x + k, y + k * 0.8); c.lineTo(x - k, y + k * 0.8); c.closePath(); c.stroke(); c.fill(); scritta(g.nome, x, y + 11 * u); }
  if (G.carta.noto(LAGO.x, LAGO.z) && dentro(...P(LAGO.x, LAGO.z))) scritta('Lago', ...P(LAGO.x, LAGO.z), '#2b5468', 11);
  for (const b of G.can.basi) { const [x, y] = P(b.x, b.z), k = 5 * u; c.fillStyle = '#16283f'; c.strokeStyle = '#eef3f0'; c.lineWidth = 2 * u; c.beginPath(); c.moveTo(x - k, y + k); c.lineTo(x - k, y - k * 0.1); c.lineTo(x - k * 1.4, y - k * 0.1); c.lineTo(x, y - k * 1.4); c.lineTo(x + k * 1.4, y - k * 0.1); c.lineTo(x + k, y - k * 0.1); c.lineTo(x + k, y + k); c.closePath(); c.stroke(); c.fill(); }
  for (const n of G.note) { const [x, y] = P(n.x, n.z); if (!dentro(x, y)) continue; c.fillStyle = '#5a2d82'; c.strokeStyle = '#eef3f0'; c.lineWidth = 1.6 * u; c.beginPath(); c.arc(x, y, 2.6 * u, 0, 6.3); c.stroke(); c.fill(); scritta(n.t, x, y - 8.5 * u, '#5a2d82', 11); }
  const sa = G.dovePerso; if (sa) { const [x, y] = P(sa.x, sa.z); croce(x, y, '#c9740f'); scritta('Il tuo zaino', x, y + 10 * u, '#8a4d06'); }
  for (const s of G.segni.l) { const [x, y] = P(s.x, s.z), k = u; c.fillStyle = s.tipo === 'aiuto' ? '#d8391f' : '#e09a12'; c.strokeStyle = '#eef3f0'; c.lineWidth = 2 * u; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 13 * k); c.lineTo(x + 9 * k, y - 9.5 * k); c.lineTo(x + 1.4 * k, y - 6 * k); c.lineTo(x + 1.4 * k, y); c.closePath(); c.stroke(); c.fill(); }
  const freccia = (x: number, z: number, g: number, col: string, nome: string) => { const [a, b] = P(x, z); c.save(); c.translate(a, b); c.rotate(-g); c.fillStyle = col; c.strokeStyle = '#ffffff'; c.lineWidth = 2.2 * u; c.beginPath(); c.moveTo(0, -8 * u); c.lineTo(5.6 * u, 6.4 * u); c.lineTo(0, 3.2 * u); c.lineTo(-5.6 * u, 6.4 * u); c.closePath(); c.stroke(); c.fill(); c.restore(); if (nome) scritta(nome, a, b - 14 * u, col, 11.5); };
  if (G.altro) freccia(G.altro.io.x, G.altro.io.z, G.altro.io.g, '#1f6d3c', G.altro.nome); freccia(G.io.x, G.io.z, G.io.g, '#c8342c', 'Tu'); return mosso;
}
