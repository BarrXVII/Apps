/** Mosse finali: scenette girate dagli occhi del giocatore, con le mani che toccano davvero il corpo. */
import * as T from 'three';
import type { Nemico } from './nemici';
import type { Posa } from './rig';
import type { Mani } from './mani';
import type { Cosa, Casa } from './casa';
import type { Effetti } from './fx';
import type { Sangue } from './sangue';
import type { IdArma } from './mondo';
import { FERRI, type IdFerro } from './ferri';
import { guida, type Guida } from './mosse';
import { suono } from './audio';

export interface Palco {
  n: Nemico; mani: Mani; casa: Casa; fx: Effetti; sangue: Sangue; arma: IdArma | null; ferro: IdFerro | null; /** bottiglia o mobile vicino, se serve */ cosa: Cosa | null;
  /** avanti e destra di chi gioca, sul piano */ F: T.Vector3; D: T.Vector3; io: T.Vector3; occhi: T.Vector3;
  aMani(p: T.Vector3): T.Vector3; daMani(p: T.Vector3): T.Vector3; guarda(p: T.Vector3, k?: number): void; stringi(fov: number): void; lento(sec: number, ts?: number): void; trema(k: number): void; rolla(k: number): void; botto(k: number): void; schizzi(k: number): void; impugna(id: IdArma | null): void; muovi(x: number, z: number): void;
  uccidi(dir: T.Vector3, vola: number, su: number): void; ciak(): void; /** un colpo vero dell'arma in mano, dentro quell'osso */ spara(osso: number, dir: T.Vector3): void; /** il volo finale, contro finestra, camino o mobile */ lancia(): void;
}
export interface Copione { nome: string; dur: number; ev: [number, () => void][]; ogni(t: number, dt: number): void }
export type IdFinale = 'braccio' | 'gamba' | 'testa' | 'due' | 'bottiglia' | 'spigolo' | 'lama' | 'fuoricampo' | 'pestone' | 'colpo' | 'lancio';
const ls = T.MathUtils.smoothstep, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const u = (t: number, a: number, b: number) => ls(t, a, b);
const PRESO: Posa = { petto: [-0.12, 0, 0], testa: [-0.2, 0, 0], brL: [-0.5, 0, 0.35], avL: [-1.1, 0, 0], brR: [-0.5, 0, -0.35], avR: [-1.1, 0, 0], coL: [-0.1, 0, 0.1], coR: [0.1, 0, -0.1], stL: [0.25, 0, 0], stR: [0.2, 0, 0] };
const posa = (p: Posa): Posa => ({ ...PRESO, ...p });

/** Il piazzamento comune: lui davanti, girato verso di te. */
function davanti(P: Palco, d = 0.86) { const k = d * (0.7 + 0.3 * P.n.corpo.t.s); const q = P.n.preso; if (!q) return; q.x = P.io.x + P.F.x * k; q.z = P.io.z + P.F.z * k; q.yaw = Math.atan2(-P.F.x, -P.F.z); }
const collo = (P: Palco) => P.n.corpo.puntoOsso('testa');
const su = (P: Palco, l: 'dx' | 'sx', p: T.Vector3, n: [number, number, number], f: [number, number, number], c: number, k = 22) => { const g: Guida = guida(P.aMani(p), n, f, c); g.k = k; P.mani[l].guida = g; };
const mano = (P: Palco, l: 'dx' | 'sx', p: T.Vector3, n: [number, number, number], f: [number, number, number], c: number, k = 22) => { const g: Guida = guida(p, n, f, c); g.k = k; P.mani[l].guida = g; };
/** Mano sinistra al collo, dita che stringono. */
const strozza = (P: Palco, t: number) => { const s = P.n.corpo.t.s; su(P, 'sx', collo(P).addScaledVector(P.F, -0.075 * s).add(V(0, -0.075 - 0.12 * (1 - u(t, 0, 0.2)), 0)), [0.05, 0.05, -1], [0.55, 0.82, -0.15], 0.62); };

const braccio = (P: Palco): Copione => {
  const { n } = P, c = n.corpo, out = P.D.clone().addScaledVector(P.F, -0.25), d2 = P.D.clone().negate().addScaledVector(P.F, 0.4).normalize(); let via = false, col = 0;
  const T1 = 1.35, colpo = (o: number, f: boolean) => { col++; suono.cazzotto(); P.trema(0.75); P.botto(0.4); n.strazia(o, d2, { forte: f }); P.schizzi(0.8); };
  return { nome: 'Preso a braccio, il suo', dur: 3.7, ev: [
    [0.42, () => { n.strazia(3, P.F); P.trema(0.2); }], [0.9, () => { suono.osso(); n.strazia(3, P.F, { forte: true }); P.trema(0.4); }],
    [T1, () => { P.lento(0.5, 0.3); n.amputa(3, out, 1); c.nascondi(3); via = true; P.mani.vestiBraccio(c.colori); P.impugna('braccio'); P.trema(0.9); P.botto(0.6); P.schizzi(1); P.ciak(); }],
    [2.12, () => colpo(2, false)], [2.95, () => { P.lento(0.55, 0.28); colpo(2, true); n.amputa(2, d2, 7, true); P.uccidi(d2, 4, 1.5); }]],
  ogni(t) {
    if (n.preso) { davanti(P); const tira = u(t, 0.4, 0.75), tr = via ? 0 : Math.sin(t * 60) * 0.05 * u(t, 0.7, 1.3); n.preso.k = 20; n.preso.posa = via ? posa({ petto: [t < 2.1 ? 0.35 : -0.3, -0.35 + (t > 2.1 && t < 2.6 ? 0.8 : 0), 0.12], testa: [t < 2.1 ? 0.35 : -0.2, 0.6, 0.2], brR: [-0.9, 0, 0.75], avR: [-1.5, 0, 0], giu: 0.12 }) : posa({ petto: [0, 0.35 * tira + tr, -0.12 * tira], testa: [-0.35 * tira, -0.5 * tira, 0.25], brL: [-0.5 - 0.75 * tira, 0, 0.35 + 0.75 * tira + tr], avL: [-1.1 + 1.05 * tira, 0, 0], brR: [-1.3, 0, 0.1], avR: [-1.0, 0, 0] }); }
    P.guarda(via ? collo(P).add(V(0, -0.02, 0)) : c.posto(3).lerp(collo(P), 0.5)); P.stringi(-10 * u(t, 0.3, T1) * (via ? 0.4 : 1));
    if (!via) { su(P, 'dx', c.posto(4).addScaledVector(P.F, -0.05), [-0.35, 0.1, -1], [-0.8, 0.5, -0.2], 0.85 * u(t, 0.12, 0.34)); su(P, 'sx', c.puntoOsso('brL').addScaledVector(P.F, -0.1).add(V(0, 0.02, 0)), [0.1, -0.1, -1], [0.5, 0.8, -0.2], 0.55); }
    else { P.mani.dx.guida = null; const a = (x: number) => (t < x - 0.14 ? 0 : t < x + 0.2 ? 1 : 2), f = t < 2.45 ? a(2.12) : a(2.95), pr = t < 1.75; P.mani.posaArma = pr ? [[0.12, -0.12, -0.5], [-0.1, 1, -0.2]] : f === 0 ? [[0.34, 0.04, -0.34], [0.5, 0.9, 0.35]] : f === 1 ? [[-0.04, -0.09, -0.6], [-0.75, 0.15, -0.7]] : [[0.24, -0.14, -0.46], [-0.1, 1, -0.2]]; if (n.preso) strozza(P, t - 1.4); else P.mani.sx.guida = null; void col; }
  } };
};

const testa = (P: Palco): Copione => {
  const { n } = P, c = n.corpo; let via = false, volata = false; const T1 = 1.75, r = 0.115 * c.t.s;
  return { nome: 'Gli hai svitato la testa', dur: 3.9, ev: [
    [0.72, () => { suono.osso(); n.strazia(2, P.F); P.trema(0.3); }], [1.12, () => { suono.osso(); n.strazia(2, P.F, { forte: true }); P.trema(0.45); P.schizzi(0.5); }],
    [T1, () => { P.lento(0.6, 0.25); via = true; n.amputa(2, V(0, 1, 0), 0.5); P.uccidi(P.F, 0.9, 0.2); P.trema(1); P.botto(0.7); P.schizzi(1); P.sangue.schizza(P.daMani(V(0, -0.1, -0.7)), 120, n.tinta.sangue, { v: 3.4, su: 3.4, r: 0.03, apri: 0.7 }); P.ciak(); }],
    [3.05, () => { P.mani.tira('frontale'); P.mani.pugno!.colpito = true; }], [3.27, () => { volata = true; suono.cazzotto(); c.tira(2, P.F.clone().multiplyScalar(13).add(V(0, 3.5, 0)), 26); P.trema(0.7); P.botto(0.4); P.schizzi(0.5); }]],
  ogni(t) {
    if (n.preso) { davanti(P, 0.8); const g = u(t, 0.4, 0.7) * 1.25 - u(t, 0.85, 1.1) * 2.5 + u(t, 1.3, 1.7) * 1.5, su0 = u(t, 1.25, T1); n.preso.k = 26; n.preso.su = 0.06 * su0; n.preso.posa = posa({ testa: [-0.15 - 0.4 * su0, g, 0.25 * Math.sin(t * 6)], petto: [-0.05, g * 0.15, 0], brL: [-1.7, 0, -0.1], brR: [-1.7, 0, 0.1], avL: [-0.9, 0, 0], avR: [-0.9, 0, 0] }); }
    P.stringi(-12 * u(t, 0.2, T1) * (via ? 0.5 : 1));
    if (volata) { P.mani.dx.guida = P.mani.sx.guida = null; return; }
    if (!via) { const h = c.posto(2); P.guarda(h); const s = Math.sin(t * 50) * 0.006 * u(t, 1.3, T1); su(P, 'dx', h.clone().addScaledVector(P.D, r + s).add(V(0, -0.01, 0)), [-1, 0, -0.15], [0, 0.85, -0.5], 0.28 * u(t, 0.05, 0.3), 26); su(P, 'sx', h.clone().addScaledVector(P.D, -r + s).add(V(0, -0.01, 0)), [1, 0, -0.15], [0, 0.85, -0.5], 0.28 * u(t, 0.05, 0.3), 26); }
    else { const b = u(t, 2.6, 2.95), y = 0.02 + 0.05 * u(t, T1, 2.1) - 0.32 * b, z = -0.58 + 0.12 * u(t, T1, 2.2) - 0.2 * b, p = V(Math.sin(t * 2) * 0.01, y - 0.02, z), w = P.daMani(p); c.reggi(2, w, new T.Quaternion().setFromAxisAngle(V(0, 1, 0), n.yaw + Math.sin(t * 3) * 0.25)); P.guarda(w.clone().addScaledVector(P.F, 0.25).add(V(0, -0.02 - 0.3 * b, 0)), 7); const x = r * 0.93; mano(P, 'dx', p.clone().add(V(x, -0.03, 0.01)), [-1, 0.15, -0.1], [-0.1, 0.6, -0.8], 0.3, 40); mano(P, 'sx', p.clone().add(V(-x, -0.03, 0.01)), [1, 0.15, -0.1], [0.1, 0.6, -0.8], 0.3, 40); if (Math.random() < 0.5) P.sangue.schizza(w.add(V(0, -0.14, 0)), 2, n.tinta.sangue, { v: 0.4, su: 0, r: 0.018 }); }
  } };
};

const due = (P: Palco): Copione => {
  const { n } = P, c = n.corpo; let via = false; const T1 = 1.95;
  const dentro = (k: number) => { suono.carne(); suono.osso(); n.strazia(0, P.F, { forte: true }); P.trema(k); P.schizzi(0.7); };
  return { nome: 'Aperto in due', dur: 3.5, ev: [[0.4, () => dentro(0.5)], [0.82, () => dentro(0.6)], [1.35, () => { n.strazia(1, P.F, { forte: true }); P.trema(0.4); }], [1.65, () => { dentro(0.5); }],
    [T1, () => { P.lento(0.8, 0.22); via = true; n.amputa(1, P.F, 2.4); P.uccidi(P.F, 0.6, 0.1); P.trema(1); P.botto(0.8); P.schizzi(1); P.ciak(); }]],
  ogni(t) {
    const m = c.puntoOsso('petto').add(V(0, -0.02 * c.t.s, 0)), ap = u(t, 0.95, T1); if (n.preso) { davanti(P, 0.82); n.preso.k = 22; const s = Math.sin(t * 55) * 0.05 * ap; n.preso.su = 0.05 * ap; n.preso.posa = posa({ petto: [t < 0.95 ? 0.35 : -0.35 * ap + s, s, 0], testa: [t < 0.95 ? 0.25 : -0.55 * ap, 0, 0], brL: [-0.7, 0, 0.5 + 0.7 * ap], brR: [-0.7, 0, -0.5 - 0.7 * ap], avL: [-0.9, 0, 0], avR: [-0.9, 0, 0] }); }
    P.guarda(via ? m.lerp(c.posto(0), 0.5) : m.clone().add(V(0, 0.12, 0)), via ? 5 : 10); P.stringi(-10 * ap * (via ? 0.4 : 1));
    if (!via) { const p = (l: number, t0: number) => { const e = u(t, t0 - 0.12, t0), x = l * (0.05 + 0.13 * ap); return m.clone().addScaledVector(P.D, x + l * 0.12 * (1 - e)).addScaledVector(P.F, -0.1 * c.t.s * c.t.prof - 0.22 * (1 - e) + 0.06 * e).add(V(0, l * 0.03 * ap, 0)); }; const a = 0.75 * ap; su(P, 'dx', p(1, 0.4), [0.2 + a, -0.1, -0.2 * (1 - a)], [-0.25, 0.1, -1], 0.35 + 0.4 * ap, 30); su(P, 'sx', p(-1, 0.82), [-0.2 - a, -0.1, -0.2 * (1 - a)], [0.25, 0.1, -1], 0.35 + 0.4 * ap, 30); }
    else { const g = u(t, 2.5, 3.1); mano(P, 'dx', V(0.23, -0.1 - 0.3 * g, -0.5), [-0.3, 0.9, 0.2], [-0.15, 0.3, -1], 0.35, 14); mano(P, 'sx', V(-0.23, -0.1 - 0.3 * g, -0.5), [0.3, 0.9, 0.2], [0.15, 0.3, -1], 0.35, 14); }
  } };
};

const gamba = (P: Palco): Copione => {
  const { n } = P, c = n.corpo; let via = false, terra = false; const T1 = 1.75;
  return { nome: 'Via la gamba, poi la testa', dur: 4.2, ev: [
    [0, () => { P.mani.tira('basso'); P.mani.pugno!.colpito = true; }], [0.2, () => { suono.pugno(); suono.osso(); n.strazia(10, P.D.clone().negate(), { forte: true }); P.trema(0.5); }],
    [1.05, () => { suono.osso(); n.strazia(9, P.F); P.trema(0.35); }], [1.42, () => { suono.osso(); n.strazia(9, P.F, { forte: true }); P.trema(0.45); P.schizzi(0.5); }],
    [T1, () => { P.lento(0.5, 0.28); via = true; n.amputa(9, P.F.clone().negate(), 1); c.affloscia(P.F.clone().multiplyScalar(2.2), 0.6, 1); P.trema(0.9); P.botto(0.6); P.schizzi(1); P.ciak(); }],
    [2.5, () => { terra = true; c.tira(9, P.D.clone().multiplyScalar(3.5).add(V(0, 2, 0))); }], [2.75, () => { P.mani.tira('pestone', 0.8); P.mani.pugno!.colpito = true; }],
    [3.06, () => { P.lento(0.5, 0.3); suono.cazzotto(); P.trema(1); P.botto(0.5); n.amputa(2, P.F, 2, true); P.schizzi(1); P.uccidi(P.F, 0.4, 0.2); }]],
  ogni(t) {
    if (n.preso) { davanti(P, 1.02); const a = u(t, 0.4, 0.75), s = Math.sin(t * 50) * 0.05 * u(t, 1, T1); n.preso.k = 20; n.preso.posa = t < 0.4 ? posa({ petto: [0.5, 0, 0], coL: [-0.9, 0, 0], stL: [1.5, 0, 0], giu: 0.2 }) : posa({ petto: [-0.35 * a, 0, 0.15 + s], testa: [0.35, 0, 0], brL: [-0.6, 0, 1], brR: [-0.6, 0, -1], avL: [-0.4, 0, 0], avR: [-0.4, 0, 0], coL: [-1.42 * a, 0, 0.1 + s], stL: [0.12, 0, 0], coR: [0.1, 0, 0], stR: [0.3, 0, 0], giu: 0.05 }); }
    if (!via) { const st = c.posto(10); P.guarda(t < 0.4 ? c.posto(9) : st.clone().lerp(c.puntoOsso('petto'), 0.45).add(V(0, 0.1, 0))); if (t > 0.42) { const e = u(t, 0.42, 0.7), k = c.t.s; su(P, 'dx', st.clone().addScaledVector(P.D, 0.06 * k).add(V(0, -0.02, 0)), [-1, 0.35, 0], [-0.2, 0.7, -0.6], 0.8 * e, 28); su(P, 'sx', st.clone().addScaledVector(P.D, -0.06 * k).addScaledVector(P.F, 0.12).add(V(0, -0.02, 0)), [1, 0.35, 0], [0.2, 0.7, -0.6], 0.8 * e, 28); } }
    else if (!terra) { const p = V(0.04, -0.2, -0.78), q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), P.D.clone().add(V(0, 0.25, 0)).normalize()); c.reggi(9, P.daMani(p), q); mano(P, 'dx', p.clone().add(V(0.07, -0.02, 0.05)), [-0.2, 0.9, -0.3], [-0.2, 0.3, -1], 0.75, 40); mano(P, 'sx', p.clone().add(V(-0.13, -0.05, 0.05)), [0.2, 0.9, -0.3], [0.2, 0.3, -1], 0.75, 40); P.guarda(c.centro().add(V(0, 0.3, 0)), 6); }
    else { P.mani.dx.guida = P.mani.sx.guida = null; const h = c.attaccato(2) ? c.posto(2) : c.bocca(2).p; P.guarda(h, 14); const k = u(t, 2.45, 2.95), a = h.clone().sub(P.io).setY(0), l = a.length(); if (l > 0.5 && t < 3.05) { a.normalize(); const m = Math.max(0, l - 0.5) * k * 0.2; P.muovi(P.io.x + a.x * m, P.io.z + a.z * m); } }
  } };
};

const bottiglia = (P: Palco): Copione => {
  const { n } = P, c = n.corpo, gola = P.F.clone(); let rotta = false, finita = false; const infila = (o: number, k: number) => { suono.carne(); suono.osso(); n.strazia(o, gola, { taglia: true, forte: true }); P.trema(k); P.schizzi(0.8); };
  const T0 = 0.62, B: [number, number][] = [[1.2, 0], [1.62, 1], [2.3, 2]];
  return { nome: 'Una bottiglia, quattro volte', dur: 4, ev: [
    [0, () => { P.impugna('bottiglia'); }], [T0, () => { rotta = true; P.lento(0.35, 0.35); suono.vetro(); suono.cazzotto(); P.fx.schegge(c.posto(2), 46, 0x7a4a1a, { v: 5, s: 0.045, su: 2 }); P.impugna('rotta'); n.strazia(2, P.F, { forte: true }); P.trema(0.8); P.botto(0.6); P.schizzi(0.6); P.ciak(); }],
    [1.2, () => infila(0, 0.5)], [1.62, () => infila(1, 0.6)], [2.3, () => { P.lento(0.7, 0.3); infila(2, 0.9); P.botto(0.4); }], [2.75, () => { suono.osso(); n.strazia(2, P.D, { taglia: true }); }],
    [3.1, () => { finita = true; P.sangue.getto(() => (n.sparito ? null : { p: collo(P), d: P.F.clone().negate().add(V(0, 0.5, 0)).normalize() }), 5, n.tinta.sangue, 3.8); n.strazia(2, gola.clone().negate(), { taglia: true, forte: true }); P.schizzi(1); P.uccidi(P.F, 1.6, 0.6); }]],
  ogni(t) {
    if (n.preso) { davanti(P, 0.84); const i = B.findIndex(([x]) => t < x + 0.22), q = i < 0 ? 3 : i; n.preso.k = 20; n.preso.posa = posa(!rotta ? { testa: [-0.1, 0, 0] } : t < 1.05 ? { petto: [0.25, 0.1, 0.15], testa: [0.5, 0.2, 0.35], brL: [-1.9, 0, -0.2], avL: [-1.6, 0, 0] } : q <= 1 ? { petto: [0.4, 0, 0], testa: [-0.15, 0, 0], brL: [-0.7, 0, -0.2], brR: [-0.7, 0, 0.2] } : { petto: [-0.2, 0, 0], testa: [-0.55, 0.15 * Math.sin(t * 20), 0.2], brL: [-1.8, 0, -0.35], avL: [-1.4, 0, 0], brR: [-1.8, 0, 0.35], avR: [-1.4, 0, 0], giu: 0.05 }); }
    const f = finita ? c.centro() : t < 1 ? collo(P) : t < 1.85 ? c.puntoOsso('petto').add(V(0, 0.14, 0)) : collo(P).add(V(0, -0.03, 0)); P.guarda(f, finita ? 6 : 11); P.stringi(-12 * u(t, 1.9, 2.4) * (finita ? 0.3 : 1)); if (n.preso) strozza(P, t); else P.mani.sx.guida = null;
    if (!rotta) P.mani.posaArma = t < T0 - 0.13 ? [[0.27, 0.07, -0.36], [0.35, 1, 0.3]] : [[0.07, 0.05, -0.62], [-0.35, 0.5, -0.8]];
    else { const x = B.find(([k]) => t < k + (k === 2.3 ? 0.8 : 0.16)); if (!x) { P.mani.posaArma = [[0.25, -0.2, -0.42], [-0.15, 0.7, -0.7]]; return; } const o = P.aMani(x[1] === 2 ? collo(P) : c.posto(x[1])); P.mani.posaArma = t < x[0] - 0.07 ? [[0.26, -0.16, -0.26], [-0.2, 0.05, -1]] : [[o.x + 0.045, o.y - 0.01, o.z + 0.13 + (x[1] === 2 ? Math.sin(t * 24) * 0.008 : 0)], [-0.2, 0.04, -1]]; }
  } };
};

const spigolo = (P: Palco): Copione => {
  const { n } = P, c = n.corpo, k = P.cosa!, t0 = k.corpo.translation(), alto = Math.min(1.25, t0.y + k.dim.y), C = V(t0.x, 0, t0.z), F = C.clone().sub(P.io).setY(0); const l = F.length(); F.normalize(); const bordo = Math.min(l - 0.35, Math.max(0.2, Math.min(k.dim.x, k.dim.z) / 2 + 0.05)), px = C.clone().addScaledVector(F, -bordo - 0.3), me = px.clone().addScaledVector(F, -0.56); let via = false; const H = [1.0, 1.62, 2.45];
  const picchia = (i: number) => { suono.legno(); suono.osso(); suono.cazzotto(); const p = c.posto(2); n.strazia(2, V(0, -1, 0), { forte: true }); P.trema(0.6 + i * 0.2); P.botto(0.25 + i * 0.2); P.schizzi(0.5 + i * 0.25); P.fx.schegge(p, 14, 0x8a5a34, { v: 3, s: 0.05, su: 1.4 }); P.sangue.schizza(p, 60, n.tinta.sangue, { v: 3.6, su: 1.6, r: 0.03, apri: 1.2 }); };
  return { nome: 'Testa contro spigolo', dur: 3.6, ev: [[H[0], () => picchia(0)], [H[1], () => picchia(1)], [H[2], () => { P.lento(0.7, 0.24); picchia(2); via = true; n.amputa(2, V(0, -1, 0), 2, true); P.uccidi(F.clone().negate(), 0.8, 0.3); if (k.viva && k.def.rompi < 90) P.casa.rompi(k, V(0, -1, 0), 4); P.ciak(); }]],
  ogni(t) {
    const e = u(t, 0, 0.5); if (t < 0.7) P.muovi(P.io.x + (me.x - P.io.x) * e * 0.35, P.io.z + (me.z - P.io.z) * e * 0.35);
    if (n.preso) { n.preso.x = px.x; n.preso.z = px.z; n.preso.yaw = Math.atan2(F.x, F.z); n.preso.dim = 0.5; const g = H.some((h) => t > h - 0.09 && t < h + 0.2), s = c.t.s, coperto = T.MathUtils.clamp(1.95 - alto * 0.85 / s, 0.9, 1.6); n.preso.k = g ? 42 : 13; n.preso.posa = { petto: [t < 0.4 ? 0.25 : g ? coperto : 0.55, 0, 0], testa: [g ? 0.25 : -0.1, 0, 0], brL: [-0.9, 0, 0.7], brR: [-0.9, 0, -0.7], avL: [-0.7, 0, 0], avR: [-0.7, 0, 0], coL: [g ? -0.25 : -0.1, 0, 0.1], coR: [g ? -0.25 : -0.1, 0, -0.1], stL: [0.35, 0, 0], stR: [0.35, 0, 0], giu: g ? 0.08 : 0.03 }; }
    const h = via ? c.bocca(2).p : c.posto(2); P.guarda(h.clone().add(V(0, 0.05, 0)), 12); P.stringi(-8 * u(t, 1.7, 2.4) * (via ? 0.4 : 1));
    if (!via) { su(P, 'dx', h.clone().addScaledVector(F, -0.11 * c.t.s).addScaledVector(P.D, 0.045).add(V(0, 0.05, 0)), [0, -0.35, -1], [-0.15, 0.75, -0.6], 0.45, 34); su(P, 'sx', c.puntoOsso('petto').addScaledVector(F, -0.12 * c.t.s).addScaledVector(P.D, -0.08).add(V(0, 0.16 * c.t.s, 0)), [0, -0.2, -1], [0.2, 0.8, -0.5], 0.6, 30); } else P.mani.dx.guida = P.mani.sx.guida = null;
  } };
};

const lama = (P: Palco): Copione => {
  const { n } = P, c = n.corpo; let fine = false; const giu = (o: number, d: T.Vector3, k: number) => { suono.vento(); suono.carne(); suono.osso(); n.strazia(o, d, { taglia: true, forte: true }); n.amputa(o, d, 3.6); P.trema(k); P.botto(k * 0.4); P.schizzi(0.9); }; const S = P.D.clone().negate().add(V(0, -0.4, 0)), H = [0.5, 1.15, 2.05];
  return { nome: 'Fatto a fette', dur: 3.5, ev: [[H[0], () => giu(3, S, 0.6)], [H[1], () => { giu(6, P.D.clone(), 0.7); P.ciak(); }], [H[2], () => { P.lento(0.8, 0.22); giu(2, S.clone().setY(0.3), 1); fine = true; P.uccidi(P.F, 1.2, 0.4); }]],
  ogni(t) {
    if (n.preso) { davanti(P, 1); n.preso.k = 18; n.preso.posa = posa(t < 0.6 ? { brL: [-1.5, 0, 0.5], avL: [-0.3, 0, 0] } : t < 1.25 ? { petto: [0.1, -0.4, 0.1], testa: [0.1, 0.5, 0], brR: [-1.5, 0, -0.5], avR: [-0.3, 0, 0] } : { petto: [0.15, 0, 0.1 * Math.sin(t * 9)], testa: [-0.1, 0.4 * Math.sin(t * 10), 0], giu: 0.2, coL: [-0.6, 0, 0], stL: [1.1, 0, 0], coR: [-0.4, 0, 0], stR: [1.1, 0, 0] }); }
    P.guarda(fine ? c.bocca(2).p : collo(P).add(V(0, -0.08, 0))); P.stringi(-9 * u(t, 1.3, 2) * (fine ? 0.4 : 1)); const i = H.findIndex((h) => t < h + 0.24), h = i < 0 ? 9 : H[i], prep = t < h - 0.08;
    P.mani.posaArma = i < 0 ? [[0.26, -0.2, -0.47], [-0.16, 1, -0.3]] : i === 1 ? (prep ? [[-0.1, 0.05, -0.38], [-1, 0.7, 0.1]] : [[0.2, -0.13, -0.6], [0.7, -0.1, -0.75]]) : i === 0 ? (prep ? [[0.3, 0.1, -0.34], [0.4, 1, 0.3]] : [[0.02, -0.16, -0.62], [-0.45, 0, -0.9]]) : prep ? [[0.38, 0.0, -0.3], [1, 0.35, 0.3]] : [[-0.08, -0.03, -0.6], [-0.85, 0.05, -0.6]];
  } };
};

const fuoricampo = (P: Palco): Copione => {
  const { n } = P, c = n.corpo; let fine = false; const T1 = 1.85;
  return { nome: 'Fuoricampo', dur: 3.5, ev: [
    [0.42, () => { suono.vento(); suono.osso(); suono.cazzotto(); n.strazia(10, P.D.clone().negate(), { forte: true }); P.trema(0.6); P.schizzi(0.4); }],
    [T1, () => { P.lento(0.9, 0.2); fine = true; suono.cazzotto(); suono.coro(); const d = P.D.clone().negate().multiplyScalar(0.7).add(P.F).normalize(); n.strazia(2, d, { forte: true }); n.amputa(2, d, 1); c.tira(2, d.multiplyScalar(11).add(V(0, 5, 0)), 30); P.uccidi(P.F, 1, 0.2); P.trema(1); P.botto(1); P.schizzi(1); P.ciak(); }]],
  ogni(t) {
    if (n.preso) { davanti(P, 1.12); const g = u(t, 0.4, 0.75); n.preso.k = 15; n.preso.posa = posa({ petto: [0.1 * g, 0, 0], testa: [-0.35 * g, 0.12 * Math.sin(t * 7), 0], coL: [-0.2 * g, 0, 0.1], stL: [1.7 * g, 0, 0], coR: [-0.2 * g, 0, -0.1], stR: [1.7 * g, 0, 0], giu: 0.42 * g, brL: [-0.3, 0, 0.2], brR: [-0.3, 0, -0.2] }); }
    P.guarda(fine && t < 2.9 ? c.posto(2).lerp(c.centro(), 0.35) : collo(P).add(V(0, 0.04, 0)), fine ? 5 : 11); P.stringi(-12 * u(t, 0.8, T1 - 0.1) + (fine ? 14 * u(t, T1, T1 + 0.2) : 0)); P.rolla(-0.09 * u(t, 1, T1 - 0.1) * (fine ? 0 : 1));
    P.mani.posaArma = t < 0.34 ? [[0.34, 0.02, -0.36], [0.6, 0.8, 0.3]] : t < 0.62 ? [[0.0, -0.22, -0.6], [-0.6, -0.4, -0.7]] : t < T1 - 0.1 ? [[0.36, 0.0 + 0.02 * Math.sin(t * 9), -0.28], [0.75, 0.75, 0.5]] : t < T1 + 0.5 ? [[-0.16, 0.0, -0.52], [-0.95, 0.25, -0.35]] : [[0.24, -0.18, -0.47], [-0.16, 1, -0.3]];
  } };
};

const pestone = (P: Palco): Copione => {
  const { n } = P, c = n.corpo; const giu = (k: number, f: boolean) => { suono.cazzotto(); suono.osso(); P.trema(k); P.schizzi(f ? 1 : 0.5); n.strazia(2, V(0, -1, 0), { forte: true }); };
  return { nome: 'Sotto la scarpa', dur: 2.5, ev: [[0.3, () => { P.mani.tira('pestone', 0.9); P.mani.pugno!.colpito = true; }], [0.58, () => giu(0.6, false)], [1.05, () => { P.mani.tira('pestone', 0.75); P.mani.pugno!.colpito = true; }], [1.38, () => { P.lento(0.7, 0.25); giu(1, true); P.botto(0.6); P.ciak(); n.amputa(2, P.F, 2, true); P.uccidi(P.F, 0.3, 0.2); }]],
  ogni(t) { const h = c.attaccato(2) ? c.posto(2) : c.bocca(2).p; P.guarda(h, 14); const a = h.clone().sub(P.io).setY(0), l = a.length(); if (t < 1.3 && l > 0.5) { a.normalize(); const m = (l - 0.5) * 0.16; P.muovi(P.io.x + a.x * m, P.io.z + a.z * m); } } };
};
/** Ginocchio, canna in fronte, un respiro, bang. */
const colpo = (P: Palco): Copione => {
  const { n } = P, c = n.corpo, T1 = 1.78; let via = false; const grosso = !!P.ferro && FERRI[P.ferro].sfascia, lungo = 1 + Math.max(0, -P.mani.ferri[P.ferro ?? 'pistola'].bocca.x - 0.2) * 2.1;
  return { nome: P.ferro === 'canne' ? 'Due canne, un buco' : 'In mezzo agli occhi', dur: 3.7, ev: [
    [0.34, () => { suono.vento(); P.mani.tira('frontale', 1.1); P.mani.pugno!.colpito = true; }], [0.56, () => { suono.osso(); suono.pugno(); n.strazia(12, P.F, { forte: true }); P.trema(0.4); }], [1.12, () => suono.scatto(2)],
    [T1, () => { P.lento(0.75, 0.2); via = true; const h = c.posto(2); P.spara(2, P.F); P.sangue.schizza(h, 170, n.tinta.sangue, { dir: P.F, v: 7.5, su: 1.6, r: 0.03, apri: 0.45 }); P.sangue.brandelli(h, 16, n.tinta.carne, n.tinta.osso, { v: 5, r: 0.034 }); if (grosso) n.amputa(2, P.F, 6, true); P.uccidi(P.F, 1.7, 0.2); P.trema(1); P.botto(0.6); P.schizzi(1); P.ciak(); }]],
  ogni(t) {
    const g = u(t, 0.5, 0.85); if (n.preso) { davanti(P, 1.02); n.preso.k = 14; n.preso.posa = posa({ petto: [0.12 * g, 0, 0], testa: [-0.42 * g, 0.1 * Math.sin(t * 5) * (1 - u(t, 1.1, 1.4)), 0], coL: [-0.2 * g, 0, 0.1], stL: [1.7 * g, 0, 0], coR: [-0.2 * g, 0, -0.1], stR: [1.7 * g, 0, 0], giu: 0.42 * g, brL: [-0.9 * g, 0, 0.5], avL: [-1.9, 0, 0], brR: [-0.9 * g, 0, -0.5], avR: [-1.9, 0, 0] }); }
    const h = c.attaccato(2) ? c.posto(2) : c.centro(); P.guarda(via ? c.centro() : h, via ? 4 : 10); P.stringi(-8 * u(t, 0.9, 1.5)); const m = u(t, 0.9, 1.25), ind = via ? Math.exp(-(t - T1) * 5) : 0, giu = u(t, 2.7, 3.2);
    const pf = P.aMani(h.clone().addScaledVector(P.F, -0.4 * lungo).add(V(0, 0.04, 0))), p0 = V(0.24, -0.1, -0.34), p = p0.lerp(pf, m * (1 - giu)); p.y += 0.12 * ind; p.z += 0.16 * ind; const v = P.aMani(h).sub(p).normalize().lerp(V(0, 0.5 * ind + 0.1, -1), via ? 1 : 1 - m).normalize(); P.mani.posaFerro = { p, v }; P.mani.sx.guida = null;
  } };
};
/** Un cazzotto solo, e se ne va attraverso qualcosa. */
const lancio = (P: Palco): Copione => {
  const { n } = P; return { nome: 'Attraverso la stanza', dur: 2.6, ev: [[0.08, () => { P.mani.tira('cazzotto', 0.85); P.mani.pugno!.colpito = true; suono.vento(); }], [0.36, () => { P.lento(1.1, 0.24); P.trema(1); P.lancia(); }]],
    ogni(t) { if (n.preso) { davanti(P, 0.95); n.preso.k = 16; n.preso.posa = posa({ petto: [-0.1, 0, 0], testa: [-0.2, 0.2 * Math.sin(t * 9), 0] }); } P.guarda(n.centro(), 8); } };
};
export const FINALI: Record<IdFinale, (P: Palco) => Copione> = { braccio, gamba, testa, due, bottiglia, spigolo, lama, fuoricampo, pestone, colpo, lancio };
/** Quale scena si può girare adesso. */
export function possibili(n: Nemico, arma: IdArma | null, bott: boolean, mobile: boolean, ferro = false): IdFinale[] {
  if (n.corpo.floscio) return n.corpo.attaccato(2) ? ['pestone'] : []; const c = n.corpo, l: IdFinale[] = [], fant = n.specie === 'fantasma'; if (n.striscia) return []; if (ferro) return c.attaccato(2) ? ['colpo'] : [];
  const lame = ['mannaia', 'machete', 'katana', 'ascia', 'coltello'].includes(arma ?? ''); if (lame || arma === 'rotta') { if (lame) l.push('lama', 'lama'); else l.push('bottiglia', 'bottiglia'); } else if (arma === 'bottiglia') l.push('bottiglia', 'bottiglia'); else if (arma) l.push('fuoricampo', 'fuoricampo'); if (arma && arma !== 'bottiglia' && arma !== 'rotta') return c.attaccato(2) ? l : [];
  if (!c.attaccato(2)) return []; l.push('testa', 'due'); if (c.attaccato(3) && c.attaccato(4)) l.push('braccio'); if (!fant && c.attaccato(9) && c.attaccato(10)) l.push('gamba'); if (bott && !arma) l.push('bottiglia', 'bottiglia'); if (mobile && !fant) l.push('spigolo', 'spigolo'); return l;
}
