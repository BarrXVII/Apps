/** La vecchia macchina fotografica: gli scatti restano nell'album e si appendono in casa. */
import * as T from 'three';
import { Fig } from './forme';
import { MATTE } from './scena';
import { LUOGHI, quota } from './terreno';
import type { Gioco, Oggetto } from './gioco';
export interface Foto { id: number; g: number; d: string }
export const MAX_FOTO = 18, LF = 256, AF = 144;
export function macchina() { const f = new Fig(881, 0.06); f.box(0, 0, 0, 0.155, 0.092, 0.05, 0x2b2d30, 0.004); f.parte().box(0, 0.036, 0, 0.158, 0.024, 0.053, 0xb9b4a6, 0.002); f.parte().box(0, 0.058, 0, 0.05, 0.026, 0.045, 0xa8a396, 0.003); f.parte().asta([0, -0.004, -0.02], [0, -0.004, -0.062], 0.037, 0.034, 14, 0x3a3d41, 0x15181b); f.parte().asta([0, -0.004, -0.06], [0, -0.004, -0.066], 0.026, 0.026, 14, 0x6f8fa8, 0x86a9c4); f.parte().asta([0.055, 0.05, 0], [0.055, 0.061, 0], 0.011, 0.011, 9, 0xc9c4b4); f.parte().asta([-0.055, 0.05, 0], [-0.055, 0.058, 0], 0.014, 0.014, 9, 0x8d897c); for (const s of [-1, 1]) f.parte().canna([[s * 0.078, 0.03, 0], [s * 0.1, -0.03, 0.02], [s * 0.07, -0.12, 0.03]], [0.006, 0.007, 0.006], 5, 0x6e4a30); return f; }
const Q = LUOGHI.find((l) => l.id === 'campo')!, QX = Q.x - 1, QZ = Q.z - 6;
const valida = (f: unknown): f is Foto => { const q = f as Foto; return !!q && Number.isInteger(q.id) && q.id > 0 && typeof q.d === 'string' && q.d.length < 40000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(q.d); };
export class Album {
  foto: Foto[] = []; /** la prossima immagine disegnata è uno scatto */ chiede = false; private tx = new Map<number, T.Texture>(); private tela = document.createElement('canvas'); private m: T.Mesh; private pronta = 0;
  constructor(private G: Gioco) { this.tela.width = LF; this.tela.height = AF; this.m = new T.Mesh(macchina().geo(), MATTE); this.m.scale.setScalar(1.7); this.m.position.set(QX, quota(QX, QZ) + 1.05, QZ); this.m.rotation.y = 2.4; this.m.castShadow = true; G.s.sc.add(this.m); G.can.foto = (id) => this.quadro(id); }
  get nuova() { return this.foto.at(-1)?.id ?? 0; }
  private quadro(id: number) { const gia = this.tx.get(id); if (gia) return gia; const f = this.foto.find((q) => q.id === id); if (!f) return null; const i = new Image(), t = new T.Texture(i); t.colorSpace = T.SRGBColorSpace; i.onload = () => { t.needsUpdate = true; }; i.src = f.d; this.tx.set(id, t); return t; }
  scatta() { const G = this.G; if (G.tempo < this.pronta) return; this.pronta = G.tempo + 1.1; G.mani.fai('fotocamera', () => { this.chiede = true; }); }
  /** Dopo il disegno: la tela c'è ancora solo in questo istante. */
  prendi(da: HTMLCanvasElement) { this.chiede = false; const G = this.G, c = this.tela.getContext('2d')!, w = da.width, h = da.height, k = Math.min(w / LF, h / AF), a = LF * k, b = AF * k; c.drawImage(da, (w - a) / 2, (h - b) / 2, a, b, 0, 0, LF, AF); let d = this.tela.toDataURL('image/jpeg', 0.72); if (d.length > 30000) d = this.tela.toDataURL('image/jpeg', 0.5); const f = { id: 1 + Math.floor(Math.random() * 1e9), g: G.giorno, d }; if (!this.metti(f)) return; G.au.suona('tocco', null, { vol: 1, tono: 0.7 }); G.au.suona('ferro', null, { vol: 0.15, tono: 2.2 }); G.ui.scatto?.(d); G.rete?.ev('fo', f.id, f.g, f.d); G.fai('foto'); }
  /** Diciotto al massimo: via la più vecchia che non è appesa. */
  metti(f: unknown) { if (!valida(f) || this.foto.some((q) => q.id === f.id)) return false; if (this.foto.length >= MAX_FOTO) { const i = this.foto.findIndex((q) => !this.appesa(q.id)); if (i < 0) { this.G.ui.nota('L’album è pieno e sono tutte appese', 'male'); return false; } this.togli(this.foto[i].id, false); } this.foto.push({ id: f.id, g: Number(f.g) || 1, d: f.d }); this.mostra(); return true; }
  appesa(id: number) { return this.G.can.posati.some((a) => a.t === 'quadro' && a.tronchi === id); }
  togli(id: number, dillo = true) { this.foto = this.foto.filter((q) => q.id !== id); this.tx.get(id)?.dispose(); this.tx.delete(id); if (dillo) this.G.rete?.ev('fov', id); this.mostra(); }
  private mostra() { for (const a of this.G.can.posati) if (a.t === 'quadro') this.G.can.mostra(a); }
  carica(l: unknown) { if (!Array.isArray(l)) return; for (const f of l.slice(-MAX_FOTO)) if (valida(f) && !this.foto.some((q) => q.id === f.id)) this.foto.push({ id: f.id, g: Number(f.g) || 1, d: f.d }); this.mostra(); }
  passo() { this.m.visible = !this.G.att.includes('fotocamera'); }
  guarda(prova: (v: number, f: () => Oggetto) => void, dav: (x: number, y: number, z: number, m: number, r?: number) => number) { const G = this.G; if (!this.m.visible || Math.hypot(QX - G.io.x, QZ - G.io.z) > 4) return; prova(dav(QX, this.m.position.y, QZ, 3.4, 0.5) - 0.1, () => ({ nome: 'Macchina fotografica', nota: 'funziona ancora', a: { t: 'Prendi', fn: () => { G.att.push('fotocamera'); G.impugna('fotocamera'); G.prendi(QX, this.m.position.y, QZ); G.ui.titolo('Macchina fotografica', 'Le foto restano nello zaino e si appendono coi Quadri'); G.au.suona('nota'); } } })); }
  cambia(a: { tronchi: number }) { const l = this.foto, i = l.findIndex((q) => q.id === a.tronchi); return l.length ? l[(i + 1) % l.length].id : 0; }
}
