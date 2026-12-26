/** L'altro giocatore: il suo corpo, il nome sopra la testa, la sua torcia. */
import * as T from 'three';
import { ABITI, Corpo } from './scheletro';
import { piatto } from './scena';
import { ATTREZZI, type Attrezzo } from './dati';
import { acqua, quota } from './terreno';
import type { Gioco } from './gioco';
const FILA = Object.keys(ATTREZZI) as Attrezzo[], T1 = 1, CH = 2, NU = 4, SE = 8, MO = 16, DO = 32;
const num = (v: unknown, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d), arr = (v: number) => Math.round(v * 100) / 100;
/** Quello che ogni giocatore racconta di sé, dieci volte al secondo. */
export function posa(G: Gioco): number[] { const io = G.io; return [arr(io.x), arr(io.y), arr(io.z), arr(io.g % 6.28319), arr(io.i), arr(io.v), arr(io.vx), arr(io.vz), (io.terra ? T1 : 0) | (io.chino ? CH : 0) | (io.nuota ? NU : 0) | (G.sedutoOra ? SE : 0) | (G.morto_ ? MO : 0) | (G.dorme ? DO : 0), G.mano ? FILA.indexOf(G.mano) : -1, arr(G.mani.tesa), io.tronchi, arr(G.mani.para), Math.round(io.vita)]; }
export class Amico {
  io = { x: 0, y: 0, z: 0, g: 0, i: 0, v: 0, vx: 0, vz: 0, vita: 100, chino: false, terra: true, nuota: false, seduto: false, tesa: 0, tronchi: 0, para: 0 }; morto = false; dorme = false; mano: Attrezzo | null = null; corpo: Corpo; via = false; private m = { x: 0, y: 0, z: 0, g: 0 }; private gf = 0; private nuovo = true; private passi = 0; private tela = document.createElement('canvas'); private tx: T.CanvasTexture; private et: T.Sprite; private scritto = ''; private nascosto = 1;
  constructor(private G: Gioco, public nome: string, abito: number) {
    this.corpo = new Corpo(piatto(), G.mani.forme, ABITI[abito]); G.s.sc.add(this.corpo.g); this.corpo.g.visible = false; this.tela.width = 512; this.tela.height = 128; this.tx = new T.CanvasTexture(this.tela); this.tx.colorSpace = T.SRGBColorSpace; this.et = new T.Sprite(new T.SpriteMaterial({ map: this.tx, transparent: true, depthTest: false, depthWrite: false, fog: false, sizeAttenuation: false, toneMapped: false })); this.et.scale.set(0.72, 0.18, 1); this.et.renderOrder = 9; this.et.visible = false; G.s.sc.add(this.et);
  }
  get vivo() { return !this.morto && !this.nuovo && !this.via; }
  get torcia() { return this.vivo && this.mano === 'torcia' && !this.dorme; }
  ricevi(a: unknown) { if (!Array.isArray(a)) return; const n = (i: number, d = 0) => num(a[i], d), f = n(8), io = this.io; this.m = { x: n(0), y: n(1), z: n(2), g: n(3) }; io.i = n(4); io.v = n(5); io.vx = n(6); io.vz = n(7); io.terra = !!(f & T1); io.chino = !!(f & CH); io.nuota = !!(f & NU); io.seduto = !!(f & SE); this.morto = !!(f & MO); this.dorme = !!(f & DO); this.mano = FILA[n(9, -1)] ?? null; io.tesa = n(10); io.tronchi = Math.max(0, Math.min(3, n(11))); io.para = n(12); io.vita = n(13, 100); if (this.nuovo || Math.hypot(this.m.x - io.x, this.m.z - io.z) > 8) { Object.assign(io, this.m); this.gf = io.g; this.nuovo = false; } }
  passo(dt: number) {
    const io = this.io, m = this.m, G = this.G; if (this.nuovo) return; m.x += io.vx * dt; m.z += io.vz * dt; const k = 1 - Math.exp(-dt * 13); io.x += (m.x - io.x) * k; io.y += (m.y - io.y) * k; io.z += (m.z - io.z) * k; const giro = (a: number, b: number) => { let d = (b - a) % 6.28319; if (d > Math.PI) d -= 6.28319; if (d < -Math.PI) d += 6.28319; return d; }; io.g += giro(io.g, m.g) * k; const d = giro(this.gf, io.g); this.gf += d * (io.v > 0.4 ? 1 - Math.exp(-dt * 14) : Math.abs(d) > 0.75 ? 1 - Math.exp(-dt * 7) : 0);
    const c = Math.cos(io.g), n = Math.sin(io.g), av = -(io.vx * n + io.vz * c), la = io.vx * c - io.vz * n, giu = this.morto || this.dorme, qui = !this.via; this.corpo.passo(dt, { v: io.v, dir: io.v > 0.3 ? Math.atan2(la, av) : 0, terra: io.terra, chino: io.chino, nuota: io.nuota, seduto: io.seduto, steso: giu, i: io.i, mano: giu ? null : this.mano, tesa: io.tesa, tronchi: io.tronchi, para: io.para }); this.corpo.poni(io.x, io.y, io.z, this.gf); this.corpo.g.visible = qui;
    const l = Math.hypot(io.x - G.io.x, io.z - G.io.z); if (qui && io.terra && !giu) { this.passi += io.v * dt; if (this.passi > (io.v > 4.6 ? 2.5 : 1.85)) { this.passi = 0; const w = acqua(io.x, io.z); G.con(1, () => G.au.suona(w && w.y > io.y + 0.1 ? 'splash' : io.y > quota(io.x, io.z) + 0.08 ? 'legno' : 'passo', io, { vol: io.chino ? 0.15 : io.v > 4.6 ? 0.55 : 0.38 })); } }
    this.nascosto = Math.max(0, this.nascosto - dt); this.et.visible = qui && l > 2.2; this.et.position.set(io.x, io.y + (giu ? 0.8 : io.seduto ? 1.85 : 2.3), io.z); const st = this.morto ? 'a terra: rialzalo' : this.dorme ? 'dorme' : l > 12 ? `${Math.round(l / 5) * 5} m` : '', s = `${st}|${Math.round(io.vita / 5)}`; if (s !== this.scritto) { this.scritto = s; this.scrivi(st); }
  }
  private scrivi(st: string) { const c = this.tela.getContext('2d')!, v = this.io.vita; c.clearRect(0, 0, 512, 128); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = '#0a1522cc'; const t = (x: string, y: number, f: string, k: string) => { c.font = f; c.strokeText(x, 256, y); c.fillStyle = k; c.fillText(x, 256, y); }; t(this.nome, 40, '800 46px Archivo, sans-serif', '#ffffff'); if (st) t(st, 88, '700 36px "Archivo Narrow", sans-serif', this.morto ? '#ff9a86' : '#d5e0e5'); if (!this.morto && v < 95) { c.fillStyle = '#0a1522cc'; c.fillRect(176, 114, 160, 12); c.fillStyle = v < 30 ? '#ff6a50' : '#e9eff1'; c.fillRect(178, 116, (156 * Math.max(0, v)) / 100, 8); } this.tx.needsUpdate = true; }
  togli() { this.G.s.sc.remove(this.corpo.g, this.et); this.tx.dispose(); this.et.material.dispose(); }
}
