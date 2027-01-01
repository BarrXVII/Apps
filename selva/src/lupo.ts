/** Il lupo che si fida: tre pasti lanciati da lontano, poi cammina con te, ringhia quando sente i nemici e li morde. */
import { Creatura } from './creature';
import { SOTTO } from './sotto';
import { acqua, quota } from './terreno';
import type { Cosa } from './dati';
import type { Gioco, Oggetto } from './gioco';
export const PASTI = 3, VITA_FIDO = 130;
/** conti.lupo: 0 nessuno, 1 segue, 2 aspetta. conti.lupoDi: 0 chi ospita, 1 chi raggiunge. conti.fiducia: pasti accettati. */
export class Branco {
  private bocconi: { id: number; x: number; z: number; t: number }[] = [];
  constructor(private G: Gioco) {}
  get mio(): Creatura | undefined { return this.G.creature.find((c) => c.tipo === 'fido'); }
  private get cibo(): Cosa | null { const G = this.G; return (['coniglio', 'carne', 'pesce', 'arrosto'] as Cosa[]).find((c) => G.n(c) > 0) ?? null; }
  guarda(prova: (v: number, f: () => Oggetto) => void, dav: (x: number, y: number, z: number, m: number, r?: number) => number) {
    const G = this.G, io = G.io, f = this.mio; if (f && Math.hypot(f.x - io.x, f.z - io.z) < 4) prova(dav(f.x, f.y + 0.6, f.z, 3.4, 0.8), () => { const c = this.cibo, sta = G.conti.lupo === 2, stanco = f.stato === 'riposa'; return { nome: 'Il tuo lupo', nota: stanco ? 'è sfinito: si rialza da solo' : f.vita < VITA_FIDO * 0.6 ? 'è ferito: dagli della carne' : sta ? 'ti aspetta qui' : 'cammina con te', a: c && f.vita < VITA_FIDO * 0.85 ? { t: 'Dagli da mangiare', fn: () => { G.borsa[c] = G.n(c) - 1; G.prendi(f.x, f.y + 0.5, f.z); this.ordina('cibo', 0, 0, 0); } } : { t: sta ? 'Seguimi' : 'Resta qui', fn: () => { this.ordina(sta ? 'segui' : 'resta', 0, 0, 0); G.au.suona('abbaia', f, { vol: 0.6 }); } }, b: { t: 'Accarezza', fn: () => { G.prendi(f.x, f.y + 0.7, f.z); this.ordina('carezza', 0, 0, 0); } } }; });
    if (f || G.conti.lupo) return; const c = this.cibo; for (const l of G.creature) { if (l.tipo !== 'lupo' || !l.viva) continue; const d = Math.hypot(l.x - io.x, l.z - io.z); if (d > 15) continue; prova(dav(l.x, l.y + 0.6, l.z, 15, 1.5) + 1.5, () => ({ nome: 'Lupo', nota: c ? `fiducia ${G.conti.fiducia ?? 0} su ${PASTI}` : 'con della carne potresti farti accettare', a: c ? { t: 'Lancia la carne', fn: () => this.lancia(l, c) } : undefined })); }
  }
  private ultimo = -9;
  private lancia(l: Creatura, c: Cosa) { const G = this.G, io = G.io; if (G.tempo - this.ultimo < 2) return; this.ultimo = G.tempo; G.borsa[c] = G.n(c) - 1; const d = Math.hypot(l.x - io.x, l.z - io.z) || 1, k = Math.max(0.35, (d - 2) / d), x = io.x + (l.x - io.x) * k, z = io.z + (l.z - io.z) * k; G.au.suona('vento', null, { vol: 0.5 }); G.ef.schegge(x, quota(x, z) + 0.15, z, [0x8c2a20, 0xb8453c], 12, 1.4, 0, 0, 0.09); this.ordina('esca', l.id, x, z); }
  /** Chi ospita decide, l'altro chiede. */
  ordina(k: string, id: number, x: number, z: number, chi = this.G.rete?.ospite ? 1 : 0) {
    const G = this.G; if (G.rete?.ospite) { G.rete.ev('olupo', k, id, x, z); return; } const f = this.mio;
    if (k === 'esca') { const l = G.creature.find((c) => c.id === id && c.tipo === 'lupo' && c.viva); if (!l || G.conti.lupo) return; for (const c of G.creature) if (c.tipo === 'lupo' && Math.hypot(c.x - l.x, c.z - l.z) < 30) c.placa(40); this.bocconi = this.bocconi.filter((b) => b.id !== id); this.bocconi.push({ id, x, z, t: 0 }); this.chi = chi; return; }
    if (!f) return; if (k === 'segui') { G.conti.lupo = 1; G.conti.lupoDi = chi; } else if (k === 'resta') G.conti.lupo = 2; else if (k === 'cibo') { f.vita = Math.min(VITA_FIDO, f.vita + 70); G.ef.schegge(f.x, f.y + 0.6, f.z, [0xb8453c], 6, 1, 0, 0, 0.05); G.au.suona('abbaia', f, { vol: 0.7, tono: 1.1 }); } else if (k === 'carezza') { f.saltella = 1; G.au.suona('guaito', f, { vol: 0.3, tono: 1.3 }); }
  }
  private chi = 0;
  passo(dt: number) {
    const G = this.G; if (G.rete?.ospite) return;
    for (let i = this.bocconi.length - 1; i >= 0; i--) { const b = this.bocconi[i], l = G.creature.find((c) => c.id === b.id); b.t += dt; if (!l || !l.viva || b.t > 22 || l.tipo !== 'lupo') { this.bocconi.splice(i, 1); continue; } if (!l.mangia(G, dt, b.x, b.z)) continue; this.bocconi.splice(i, 1); G.conti.fiducia = (G.conti.fiducia ?? 0) + 1; G.au.suona('mangia', l, { vol: 0.5 }); if (G.conti.fiducia < PASTI) { G.tutti(() => G.ui.nota(`Il lupo ha mangiato: fiducia ${G.conti.fiducia} su ${PASTI}`, 'bene')); l.placa(50); continue; } const { x, z } = l; l.via(G.s.sc); G.creature = G.creature.filter((c) => c !== l); this.nasce(x, z); G.conti.lupo = 1; G.conti.lupoDi = this.chi; G.tutti(() => G.ui.titolo('Il lupo si fida', 'Cammina con te e ti avverte dei nemici')); G.au.suona('lupo', { x, y: quota(x, z) + 1, z }, { vol: 1, rag: 40 }); }
    if (G.conti.lupo && !this.mio && G.pronto) { const q = this.accanto(G.io.x, G.io.z); this.nasce(q.x, q.z); }
  }
  private nasce(x: number, z: number) { const c = new Creatura('fido', this.G.s.sc, x, z); this.G.creature.push(c); return c; }
  /** Un punto asciutto e libero alle spalle di chi segue. */
  /** Un posto libero lì vicino, prima di tutto alle spalle: nessuno deve comparire davanti agli occhi. */
  accanto(x: number, z: number, da = this.G.io.g) { const G = this.G; for (let i = 0; i < 15; i++) { const g = da + (i % 2 ? -1 : 1) * ((i + 1) >> 1) * 0.4, p = { x: x + Math.sin(g) * (2.6 + (i % 3)), z: z + Math.cos(g) * (2.6 + (i % 3)) }; if (x < SOTTO && (acqua(p.x, p.z) || quota(p.x, p.z) < 0.8)) continue; if (x > SOTTO && Math.abs(quota(p.x, p.z) - quota(x, z)) > 1) continue; const q = { ...p }; G.urta(q, G.suolo(p.x, p.z, 99), 1, 0.4); if (Math.hypot(q.x - p.x, q.z - p.z) < 0.05) return p; } return { x, z }; }
  /** Chi sta seguendo in questo momento. */
  get capo() { const G = this.G, a = G.altro; return a && G.conti.lupoDi === 1 ? { ...a.io, morto: a.morto } : { ...G.io, morto: G.morto_ }; }
}
