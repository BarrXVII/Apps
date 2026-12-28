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
/** Il fondo non cambia mai: si disegna una volta sola. */
function fondo() {
  if (carta) return carta; carta = document.createElement('canvas'); carta.width = carta.height = L; const c = carta.getContext('2d')!, d = c.createImageData(L, L), q = d.data;
  for (let j = 0; j < L; j++) for (let i = 0; i < L; i++) {
    const x = ((i + 0.5) / L) * 2 * R - R, z = ((j + 0.5) / L) * 2 * R - R, h = quota(x, z), a = acqua(x, z), k = (j * L + i) * 4; let r: number, g: number, b: number;
    if (a) { const p = Math.min(1, (a.y - h) / 5); [r, g, b] = a.dolce ? [126 - p * 30, 170 - p * 26, 188 - p * 14] : [150 - p * 34, 188 - p * 30, 200 - p * 16]; if (a.y - h < 0.5) [r, g, b] = [92, 122, 138]; }
    else { const o = Math.max(-26, Math.min(30, (quota(x - 2, z - 2) - quota(x + 2, z + 2)) * -9)), f = h > 2 ? Math.max(0, boscoFitto(x, z) - 0.4) * 90 : 0; [r, g, b] = h < 2 ? [226, 212, 172] : h > 34 ? [204, 206, 204] : [196 - f, 206 - f * 0.55, 158 - f]; r += o; g += o; b += o; if (Math.floor(h / 7) !== Math.floor(quota(x + 1.2, z) / 7) || Math.floor(h / 7) !== Math.floor(quota(x, z + 1.2) / 7)) { r -= 24; g -= 24; b -= 22; } if (h > 1.6 && sentiero(x, z) > 0.55 && pendenza(x, z) < 0.8) [r, g, b] = [178, 132, 88]; }
    q[k] = r; q[k + 1] = g; q[k + 2] = b; q[k + 3] = 255;
  }
  c.putImageData(d, 0, 0); return carta;
}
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
/** Dove, sulla carta larga lato, cade un punto dell'isola; e viceversa. */
export const suCarta = (v: number, lato: number) => ((v + R) / (2 * R)) * lato, daCarta = (v: number, lato: number) => (v / lato) * 2 * R - R;
export function disegnaMappa(t: HTMLCanvasElement, G: Gioco) {
  const d = Math.min(2, devicePixelRatio || 1), W = Math.round(t.clientWidth * d); if (!W) return; if (t.width !== W) t.width = t.height = W; const c = t.getContext('2d')!, u = W / 300, P = (x: number, z: number) => { const q = inSuperficie({ x, z }); return [suCarta(q.x, W), suCarta(q.z, W)] as const; }; c.imageSmoothingEnabled = true; c.drawImage(fondo(), 0, 0, W, W); c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const messi: [number, number, number, number][] = [], scritta = (s: string, x: number, y: number, col = '#16283f', f = 10.5) => { c.font = `700 ${f * u}px "Archivo Narrow", sans-serif`; const w = c.measureText(s).width + 5 * u, h = f * 1.15 * u, px = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, x)); /* due nomi non si coprono mai: il secondo si sposta */ let py = y; for (const dy of [0, h, -h * 2.1, h * 2, -h * 3]) { py = Math.max(h / 2, Math.min(W - h / 2, y + dy)); if (messi.every(([a, b, e, g]) => Math.abs(a - px) > (e + w) / 2 || Math.abs(b - py) > (g + h) / 2)) break; } messi.push([px, py, w, h]); c.lineWidth = 3 * u; c.strokeStyle = '#eef3f0dd'; c.strokeText(s, px, py); c.fillStyle = col; c.fillText(s, px, py); };
  const croce = (x: number, y: number, col: string) => { c.strokeStyle = col; c.lineWidth = 2.4 * u; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(x - 3.6 * u, y - 3.6 * u * s); c.lineTo(x + 3.6 * u, y + 3.6 * u * s); } c.stroke(); };
  const io = P(G.io.x, G.io.z); messi.push([io[0], io[1], 12 * u, 12 * u]); if (G.altro) { const a = P(G.altro.io.x, G.altro.io.z); messi.push([a[0], a[1], 12 * u, 12 * u]); }
  const meta = G.obiettivo()?.l; for (const l of LUOGHI) { const [x, y] = P(l.x, l.z), noto = G.conosce(l.id); if (!noto && meta !== l.id) continue; croce(x, y, meta === l.id ? '#c8342c' : '#16283f'); scritta(noto ? l.nome : 'Obiettivo', x, y + 10 * u, meta === l.id ? '#a5241d' : '#16283f'); }
  for (const g of GROTTE) if (G.fatti.has(`@g:${g.id}`)) { const [x, y] = P(g.x, g.z), k = 4.6 * u; c.fillStyle = '#16283f'; c.strokeStyle = '#eef3f0'; c.lineWidth = 1.6 * u; c.beginPath(); c.arc(x, y, k, Math.PI, 0); c.lineTo(x + k, y + k * 0.8); c.lineTo(x - k, y + k * 0.8); c.closePath(); c.stroke(); c.fill(); scritta(g.nome, x, y + 11 * u); }
  scritta('Lago', suCarta(LAGO.x, W), suCarta(LAGO.z, W), '#2b5468', 11);
  for (const b of G.can.basi) { const [x, y] = P(b.x, b.z), k = 5 * u; c.fillStyle = '#16283f'; c.strokeStyle = '#eef3f0'; c.lineWidth = 2 * u; c.beginPath(); c.moveTo(x - k, y + k); c.lineTo(x - k, y - k * 0.1); c.lineTo(x - k * 1.4, y - k * 0.1); c.lineTo(x, y - k * 1.4); c.lineTo(x + k * 1.4, y - k * 0.1); c.lineTo(x + k, y - k * 0.1); c.lineTo(x + k, y + k); c.closePath(); c.stroke(); c.fill(); }
  const sa = G.dovePerso; if (sa) { const [x, y] = P(sa.x, sa.z); croce(x, y, '#c9740f'); scritta('Il tuo zaino', x, y + 10 * u, '#8a4d06'); }
  for (const s of G.segni.l) { const [x, y] = P(s.x, s.z), k = u; c.fillStyle = s.tipo === 'aiuto' ? '#d8391f' : '#e09a12'; c.strokeStyle = '#eef3f0'; c.lineWidth = 2 * u; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 13 * k); c.lineTo(x + 9 * k, y - 9.5 * k); c.lineTo(x + 1.4 * k, y - 6 * k); c.lineTo(x + 1.4 * k, y); c.closePath(); c.stroke(); c.fill(); }
  const freccia = (x: number, z: number, g: number, col: string, nome: string) => { const [a, b] = P(x, z); c.save(); c.translate(a, b); c.rotate(-g); c.fillStyle = col; c.strokeStyle = '#ffffff'; c.lineWidth = 2.2 * u; c.beginPath(); c.moveTo(0, -8 * u); c.lineTo(5.6 * u, 6.4 * u); c.lineTo(0, 3.2 * u); c.lineTo(-5.6 * u, 6.4 * u); c.closePath(); c.stroke(); c.fill(); c.restore(); if (nome) scritta(nome, a, b - 14 * u, col, 11.5); };
  if (G.altro) freccia(G.altro.io.x, G.altro.io.z, G.altro.io.g, '#1f6d3c', G.altro.nome); freccia(G.io.x, G.io.z, G.io.g, '#c8342c', 'Tu');
}
