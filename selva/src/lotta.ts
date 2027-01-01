/** Il corpo a corpo: dove arriva il colpo, quanto è carico, e la schivata. */
import type { Creatura } from './creature';
import type { Gioco } from './gioco';
export type Zona = 'testa' | 'corpo' | 'gambe';
/** Solo chi sta in piedi ha testa e gambe da scegliere. h: altezza colpita, da 0 (piedi) a 1. */
export const zona = (h: number, alto: number): Zona => (alto < 1.4 ? 'corpo' : h > 0.87 ? 'testa' : h < 0.4 ? 'gambe' : 'corpo');
export const QUANTO: Record<Zona, number> = { testa: 1.45, corpo: 1, gambe: 0.8 };
/** Colpo caricato: c va da 0 a 1. */
export const spinta = (c: number) => 1 + 1.3 * c * c;
export const CARICA = 0.85, COSTO_SCHIVA = 15;
export class Lotta {
  /** quanto è carico il colpo, 0-1 */ c = 0; private pieno = false; private ferma = 0; private attesa = 0; private da = 0;
  constructor(private G: Gioco) {}
  /** Un nemico abbastanza vicino da far comparire la schivata. */
  get pericolo() { const G = this.G; if (G.io.nuota) return false; for (const c of G.creature) if (c.viva && c.minaccia && Math.hypot(c.x - G.io.x, c.z - G.io.z) < 9 && Math.abs(c.y - G.io.y) < 4) return true; return false; }
  private davanti() { const G = this.G, io = G.io, d = G.avanti(); for (const c of G.creature) { if (!c.viva || c.S.fam === 'amico') continue; const x = c.x - io.x, z = c.z - io.z, l = Math.hypot(x, z) || 1; if (l < 6.5 && (x * d.x + z * d.z) / l > 0.5) return true; } return false; }
  schiva() {
    const G = this.G, io = G.io; if (this.attesa > 0 || !io.terra || io.nuota || io.tronchi > 1 || io.fiato < COSTO_SCHIVA * 0.5) return false; const m = G.com.moto(), c = Math.cos(io.g), n = Math.sin(io.g); let x = m.x, y = m.y; if (Math.hypot(x, y) < 0.25) { x = 0; y = -1; } const l = Math.hypot(x, y); x /= l; y /= l;
    io.vx = (x * c - y * n) * 11.5; io.vz = (-x * n - y * c) * 11.5; io.vy = 1.5; io.terra = false; io.fiato = Math.max(0, io.fiato - COSTO_SCHIVA); this.attesa = 0.75; this.da = 0.42; G.intoccabile(0.42); G.au.suona('vento', null, { vol: 0.7, tono: 0.7 }); G.ef.polvere(io.x, io.y + 0.1, io.z, 6, 0.6, 0x9a8462, 0.2); G.rollio(-x * 0.09); return true;
  }
  get sta() { return this.da > 0; }
  /** Tiene il colpo alzato finché il dito resta giù, ma solo se davanti c'è qualcuno: con gli alberi si continua a battere. */
  passo(dt: number) {
    const G = this.G, m = G.mani; this.attesa -= dt; this.da -= dt; const su = G.com.fuoco && !G.para && !G.morto_ && !G.dorme && this.ferma < 1.5 && this.davanti(); m.trattieni = su; if (su && m.alzato) { this.ferma += dt; this.c = Math.min(1, this.ferma / CARICA); if (this.c >= 1 && !this.pieno) { this.pieno = true; G.au.suona('ferro', null, { vol: 0.35, tono: 1.9 }); const o = G.occhio(), a = G.avanti(); G.ef.scintille(o.x + a.x * 0.8 + 0.1, o.y + a.y * 0.8 + 0.12, o.z + a.z * 0.8, 9, 1.4); } } else if (!m.alzato) { if (!G.com.fuoco || m.libera) this.ferma = 0; if (m.libera) { this.c = 0; this.pieno = false; } }
  }
  /** Applica il colpo a una creatura: danno finale, e che cosa le succede. */
  colpisce(c: Creatura, n: number, dx: number, dz: number, f: number, fuoco: boolean) {
    const G = this.G, io = G.io, d = Math.max(0.5, Math.hypot(c.x - io.x, c.z - io.z) - c.S.r), o = G.occhio(), a = G.avanti(), pi = Math.hypot(a.x, a.z) || 0.2, y = o.y + (a.y / pi) * d, z = zona((y - c.y) / c.S.h, c.S.h), k = this.c, piena = k > 0.95; c.soffre(G, n * QUANTO[z] * spinta(k), dx, dz, f * (1 + k * 0.8), fuoco, (z === 'testa' ? 1 : z === 'gambe' ? 2 : 0) | (k > 0.9 ? 4 : 0) | (fuoco ? 8 : 0));
    if (c.viva && c.tipo !== 're') { if (piena && c.S.h < 3) this.male(c, 1, 1.1, dx, dz); else if (z === 'testa' && Math.random() < 0.3 && c.S.h < 3) this.male(c, 1, 0.7, dx, dz); if (z === 'gambe') this.male(c, 2, 3.5, dx, dz); } if (piena) { G.trauma = Math.min(1, G.trauma + 0.3); G.ef.urto(c.x - dx * c.S.r, y, c.z - dz * c.S.r, 0xfff0c0, 1); G.au.suona('tonfo', c, { vol: 0.8, tono: 1.5 }); } if (z === 'testa') G.au.suona('conficca', c, { vol: 0.6, tono: 1.3 }); return z;
  }
  /** 1: barcolla, 2: zoppica. */
  male(c: Creatura, che: 1 | 2, t: number, dx: number, dz: number) { const G = this.G; if (G.rete?.ospite) { if (che === 1) G.rete.ev('ostord', c.id, t, dx, dz); else G.rete.ev('ozoppo', c.id, t); return; } if (che === 1) c.stordisci(t, dx, dz); else c.lento = Math.max(c.lento, t); }
}
