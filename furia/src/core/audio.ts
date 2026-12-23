import type { Ev } from '../game/fight';
import type { Elem } from '../game/fighters';
import type { ArenaId } from '../game/arenas';
import { clamp } from './util';

/** Suoni e musica a 8 bit, calcolati al momento: nessun file da scaricare. */
let ac: AudioContext | null = null, fx: GainNode, mus: GainNode, rumore: AudioBuffer, vf = 0.8, vm = 0.5;
export function sveglia() {
  if (!ac) {
    const A = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!A) return;
    ac = new A(); const cp = ac.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 6; cp.connect(ac.destination);
    fx = ac.createGain(); mus = ac.createGain(); fx.connect(cp); mus.connect(cp); volumi(vf, vm);
    // rumore a gradini, come nei vecchi giochi
    rumore = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = rumore.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { if (i % 3 === 0) v = Math.random() * 2 - 1; d[i] = v; }
  }
  if (ac.state === 'suspended') void ac.resume();
}
export function volumi(a: number, b: number) { vf = a; vm = b; if (ac) { fx.gain.value = a * 0.55; mus.gain.value = b * 0.2; } }
export const zitto = (z: boolean) => { if (ac) void (z ? ac.suspend() : ac.resume()); };

function tono(f0: number, f1: number, d: number, v: number, tipo: OscillatorType = 'square', t = 0, pan = 0) {
  if (!ac || ac.state !== 'running') return; const T = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain(), p = ac.createStereoPanner?.();
  o.type = tipo; o.frequency.setValueAtTime(Math.max(20, f0), T); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), T + d); g.gain.setValueAtTime(v, T); g.gain.exponentialRampToValueAtTime(0.001, T + d); o.connect(g);
  if (p) { p.pan.value = pan; g.connect(p); p.connect(fx); } else g.connect(fx); o.start(T); o.stop(T + d + 0.02);
}
function soffio(d: number, v: number, f0: number, f1: number, tipo: BiquadFilterType = 'lowpass', t = 0, pan = 0, q = 1) {
  if (!ac || ac.state !== 'running') return; const T = ac.currentTime + t, s = ac.createBufferSource(), g = ac.createGain(), b = ac.createBiquadFilter(), p = ac.createStereoPanner?.();
  s.buffer = rumore; s.loop = true; b.type = tipo; b.Q.value = q; b.frequency.setValueAtTime(f0, T); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), T + d); g.gain.setValueAtTime(v, T); g.gain.exponentialRampToValueAtTime(0.001, T + d); s.connect(b); b.connect(g);
  if (p) { p.pan.value = pan; g.connect(p); p.connect(fx); } else g.connect(fx); s.start(T, Math.random() * 0.7); s.stop(T + d + 0.02);
}
function elem(e: Elem | string, p = 0) {
  switch (e) {
    case 'fuoco': soffio(0.7, 0.7, 2400, 90, 'lowpass', 0, p); tono(160, 40, 0.5, 0.4, 'sawtooth', 0, p); break;
    case 'ombra': case 'vuoto': tono(420, 50, 0.6, 0.3, 'sawtooth', 0, p); tono(210, 38, 0.7, 0.35, 'square', 0.04, p); break;
    case 'pietra': soffio(0.6, 0.8, 700, 60, 'lowpass', 0, p); tono(90, 30, 0.5, 0.6, 'square', 0, p); break;
    case 'ghiaccio': for (let i = 0; i < 6; i++) tono(1800 + Math.random() * 1800, 900, 0.16, 0.13, 'square', i * 0.035, p); soffio(0.3, 0.35, 6000, 2000, 'highpass', 0, p); break;
    case 'fulmine': soffio(0.5, 0.7, 7000, 300, 'bandpass', 0, p, 0.6); for (let i = 0; i < 7; i++) tono(1400 * Math.random() + 200, 80, 0.05, 0.3, 'sawtooth', i * 0.04, p); break;
    case 'vento': soffio(0.7, 0.6, 400, 2600, 'bandpass', 0, p, 2); break;
    case 'veleno': for (let i = 0; i < 6; i++) tono(180 + Math.random() * 300, 500, 0.09, 0.2, 'triangle', i * 0.06, p); break;
    case 'lama': tono(3200, 900, 0.3, 0.2, 'triangle', 0, p); soffio(0.25, 0.5, 8000, 1800, 'highpass', 0, p); break;
    case 'acqua': soffio(0.6, 0.6, 500, 1800, 'bandpass', 0, p, 1.4); for (let i = 0; i < 5; i++) tono(500 + i * 130, 900 + i * 160, 0.07, 0.12, 'sine', i * 0.05, p); break;
    case 'oro': for (const [i, f] of [523, 659, 784, 1046].entries()) tono(f, f, 0.18, 0.2, 'square', i * 0.045, p); break;
    case 'bestia': tono(520, 90, 0.35, 0.4, 'sawtooth', 0, p); tono(260, 60, 0.4, 0.3, 'square', 0.05, p); soffio(0.25, 0.4, 1800, 300, 'bandpass', 0, p, 2); break;
    case 'filo': for (let i = 0; i < 5; i++) tono(900 + i * 220, 880 + i * 220, 0.12, 0.13, 'triangle', i * 0.03, p); soffio(0.12, 0.3, 9000, 4000, 'highpass', 0.1, p); break;
    case 'sabbia': soffio(0.8, 0.6, 3000, 500, 'bandpass', 0, p, 0.7); tono(100, 36, 0.35, 0.4, 'square', 0.05, p); break;
    case 'suono': for (const f of [110, 165, 220, 330]) tono(f, f * 0.98, 0.55, 0.2, 'sawtooth', 0, p); break;
    case 'tempo': for (let i = 0; i < 4; i++) tono(i % 2 ? 1320 : 1760, i % 2 ? 1320 : 1760, 0.04, 0.24, 'square', i * 0.09, p); tono(880, 440, 0.4, 0.18, 'triangle', 0.3, p); break;
  }
}
/** voci del menu */
export function clic(k: 'tic' | 'ok' | 'no' | 'via' | 'apri' = 'tic') {
  sveglia();
  if (k === 'tic') tono(660, 880, 0.05, 0.2); else if (k === 'no') { tono(220, 140, 0.14, 0.25); } else if (k === 'ok') { tono(523, 523, 0.07, 0.22); tono(784, 784, 0.12, 0.22, 'square', 0.06); }
  else if (k === 'via') { for (const [i, f] of [392, 523, 659, 1046].entries()) tono(f, f, 0.14, 0.24, 'square', i * 0.07); soffio(0.4, 0.3, 300, 5000, 'bandpass'); } else for (const [i, f] of [523, 659, 784, 1046, 1318].entries()) tono(f, f, 0.2, 0.2, 'square', i * 0.08);
}
export function gong(k: 'round' | 'lotta' | 'ko' | 'vince') {
  if (k === 'round') { tono(196, 196, 0.5, 0.3, 'square'); tono(294, 294, 0.5, 0.2, 'square', 0.02); }
  if (k === 'lotta') { tono(392, 784, 0.35, 0.35, 'square'); soffio(0.5, 0.5, 5000, 400); tono(98, 60, 0.6, 0.6, 'square'); }
  if (k === 'ko') { tono(140, 28, 1.3, 0.8, 'square'); soffio(1.2, 0.8, 3000, 60); }
  if (k === 'vince') for (const [i, f] of [523, 523, 523, 659, 784, 1046].entries()) tono(f, f, i === 5 ? 0.6 : 0.13, 0.26, 'square', [0, 0.12, 0.24, 0.36, 0.48, 0.62][i]);
}
let ultimo = 0;
export function suona(e: Ev, elemDi: (i: number) => Elem) {
  if (!ac || ac.state !== 'running') return; const p = 'x' in e ? clamp(e.x / 900, -0.7, 0.7) : 0;
  switch (e.t) {
    case 'hit': { const n = performance.now(); if (n - ultimo < 25) return; ultimo = n; const k = e.w === 'l' ? 0.6 : e.w === 'm' ? 0.85 : 1.1; tono(e.w === 'h' ? 210 : 300, 45, 0.1 + k * 0.1, 0.6 * k, 'square', 0, p); soffio(0.08 + k * 0.1, 0.7 * k, 3400, 240, 'lowpass', 0, p); if (e.arma) tono(2600, 1200, 0.16, 0.2, 'triangle', 0, p); if (e.w === 'h') soffio(0.35, 0.45, 260, 50, 'lowpass', 0.03, p); if (e.el && (e.big || e.w === 'h')) elem(e.el, p); break; }
    case 'block': tono(520, 260, 0.08, 0.35, 'square', 0, p); soffio(0.07, 0.4, 2600, 900, 'bandpass', 0, p); break;
    case 'parry': tono(1568, 1568, 0.09, 0.3, 'square', 0, p); tono(2093, 2093, 0.3, 0.3, 'square', 0.07, p); soffio(0.2, 0.3, 9000, 4000, 'highpass', 0, p); break;
    case 'break': for (let i = 0; i < 5; i++) tono(1200 - i * 180, 300, 0.12, 0.25, 'square', i * 0.04, p); soffio(0.4, 0.6, 5000, 300, 'lowpass', 0, p); break;
    case 'jump': tono(220, 520, 0.12, 0.18, 'square', 0, p); break;
    case 'land': soffio(0.09, 0.35, 500, 100, 'lowpass', 0, p); break;
    case 'step': soffio(0.03, 0.12, 900, 300, 'lowpass', 0, p); break;
    case 'dash': soffio(0.18, 0.35, 700, 3000, 'bandpass', 0, p, 1.5); break;
    case 'whoosh': soffio(e.w === 'l' ? 0.09 : 0.16, e.w === 'h' ? 0.35 : 0.2, 900, 2800, 'bandpass', 0, p, 2); break;
    case 'slam': case 'wall': tono(120, 30, 0.35, 0.7, 'square', 0, p); soffio(0.35, 0.7, 1000, 60, 'lowpass', 0, p); break;
    case 'pick': tono(659, 659, 0.06, 0.22); tono(988, 988, 0.14, 0.22, 'square', 0.06); break;
    case 'spezza': soffio(0.2, 0.6, 4000, 500, 'bandpass', 0, p); break;
    case 'freeze': case 'shatter': elem('ghiaccio', p); break;
    case 'armor': elem('pietra', p); break;
    case 'cast': if (e.n === 0) { tono(180, 900, 0.3, 0.14, 'square', 0, p); } else elem(elemDi(e.who), p); break;
    case 'ent': if (e.what === 'avviso' || (e.what === 'via' && e.k.startsWith('a_'))) { tono(880, 880, 0.09, 0.2); tono(880, 880, 0.09, 0.2, 'square', 0.16); } else if (e.what === 'colpo' || e.what === 'fine') elem(e.el, p); else soffio(0.16, 0.25, 1200, 3200, 'bandpass', 0, p, 2); break;
    case 'super': for (let i = 0; i < 9; i++) tono(130 * 1.122 ** (i * 2), 130 * 1.122 ** (i * 2 + 2), 0.1, 0.26, 'square', i * 0.055); soffio(0.9, 0.5, 200, 7000, 'bandpass', 0, 0, 1.2); break;
    case 'superhit': tono(240, 40, e.n === 9 ? 0.9 : 0.16, 0.7, 'square', 0, p); soffio(e.n === 9 ? 1.1 : 0.15, 0.8, 4000, 60, 'lowpass', 0, p); elem(elemDi(e.who), p); break;
    case 'ko': gong('ko'); break;
    case 'fuori': gong('ko'); break;
    case 'grab': tono(260, 130, 0.12, 0.4, 'square', 0, p); soffio(0.1, 0.4, 1600, 500, 'bandpass', 0, p); break;
    case 'lancio': soffio(0.25, 0.5, 500, 3200, 'bandpass', 0, p, 1.5); break;
    case 'libero': tono(784, 1568, 0.16, 0.3, 'square', 0, p); soffio(0.15, 0.4, 5000, 1500, 'bandpass', 0, p); break;
    case 'furia': for (let i = 0; i < 6; i++) tono(90 + i * 45, 60 + i * 70, 0.35, 0.28, 'sawtooth', i * 0.03, p); soffio(0.8, 0.7, 300, 3000, 'lowpass', 0, p); break;
    case 'cambio': tono(392, 784, 0.12, 0.28, 'square', 0, p); tono(587, 1174, 0.14, 0.28, 'square', 0.08, p); break;
    case 'crepa': soffio(0.4, 0.7, 1400, 120, 'lowpass', 0, p); tono(140, 50, 0.25, 0.5, 'square', 0, p); break;
    case 'zona': soffio(1.1, 0.9, 2600, 50, 'lowpass', 0, p); tono(110, 24, 0.9, 0.8, 'square', 0, p); for (let i = 0; i < 6; i++) tono(300 - i * 30, 60, 0.1, 0.25, 'square', 0.15 + i * 0.09, p); break;
    case 'finisci': tono(196, 98, 0.9, 0.4, 'sawtooth'); tono(207, 104, 0.9, 0.3, 'sawtooth'); break;
    case 'rimbalzo': tono(300, 700, 0.12, 0.25, 'square', 0, p); break;
    case 'fin': tono(e.n === 9 ? 160 : 260, 30, e.n === 9 ? 1.2 : 0.2, 0.7, 'square', 0, p); soffio(e.n === 9 ? 1.3 : 0.18, 0.8, 4200, 50, 'lowpass', 0, p); if (e.n < 10) elem(elemDi(e.who), p); break;
    case 'bhit': tono(e.crit ? 230 : 480, e.crit ? 50 : 300, 0.14, e.crit ? 0.6 : 0.3, 'square', 0, p); soffio(0.12, 0.5, 2600, 300, 'lowpass', 0, p); if (e.el) elem(e.el, p); break;
    case 'boss': if (e.f === 'avviso') { tono(110, 82, 0.5, 0.4, 'sawtooth', 0, p); } else if (e.f === 'raggio') { tono(1200, 200, 1, 0.4, 'sawtooth', 0, p); soffio(1, 0.6, 5000, 500, 'bandpass', 0, p); } else { tono(100, 24, 0.7, 0.9, 'square', 0, p); soffio(0.8, 0.9, 1200, 50, 'lowpass', 0, p); } break;
  }
}

// ------------------------------------------------------------------ musica
interface Brano { bpm: number; root: number; scala: number[]; acc: number[]; lead: string; basso: string }
/** note come cifre della scala, '.' pausa; un sedicesimo per carattere */
const B = (bpm: number, root: number, scala: number[], acc: number[], lead: string, basso: string): Brano => ({ bpm, root, scala, acc, lead, basso });
const MIN = [0, 2, 3, 5, 7, 8, 10], ARM = [0, 2, 3, 5, 7, 8, 11], DOR = [0, 2, 3, 5, 7, 9, 10], PEN = [0, 2, 5, 7, 9, 12, 14], FRI = [0, 1, 4, 5, 7, 8, 10], MAG = [0, 2, 4, 5, 7, 9, 11];
const BRANI: Record<ArenaId | 'menu', Brano> = {
  menu: B(112, 45, MIN, [0, 5, 3, 6], '0..2..4.7..4..2.', '0.0.0.00'), tetti: B(132, 45, MIN, [0, 0, 5, 6], '7.74.7.97.4.2.4.', '0.00.0.0'), tempio: B(116, 50, PEN, [0, 3, 0, 4], '4...7.5.4.2.0...', '0...0.0.'), vulcano: B(144, 40, FRI, [0, 1, 0, 6], '0.0.3.0.4.3.1.0.', '00.00.00'),
  ghiaccio: B(108, 47, MIN, [0, 3, 5, 4], '7..4..2.9..7..4.', '0..0..0.'), treno: B(152, 43, DOR, [0, 0, 3, 4], '0.24.42.0.24.7.4', '0.0.0.0.'), giungla: B(126, 42, DOR, [0, 6, 3, 0], '0..3.42.0..5.43.', '0.0..00.'), colosseo: B(136, 48, MAG, [0, 3, 4, 0], '0.0.4.4.7...5.4.', '0..00..0'), vuoto: B(140, 38, ARM, [0, 5, 1, 4], '7.6.4.2.0.2.4.6.', '00.0.00.'),
};
let chi: keyof typeof BRANI | null = null, passo = 0, prossimo = 0, timer = 0;
export function musica(k: keyof typeof BRANI | null) { if (k === chi) return; chi = k; passo = 0; prossimo = 0; if (!timer) timer = window.setInterval(batti, 60); }
let furia = 0;
/** 0 studio, 1 si scalda, 2 vita agli sgoccioli o Furia, 3 suprema e colpo finale: ogni livello aggiunge strumenti */
export const tensione = (k: number) => { furia = k; };
function nota(m: number, t: number, d: number, v: number, tipo: OscillatorType) { const o = ac!.createOscillator(), g = ac!.createGain(); o.type = tipo; o.frequency.value = 440 * 2 ** ((m - 69) / 12); g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v * 0.7, t + d * 0.5); g.gain.linearRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(mus); o.start(t); o.stop(t + d + 0.01); }
function colpo(t: number, d: number, v: number, f: number, tipo: BiquadFilterType) { const s = ac!.createBufferSource(), g = ac!.createGain(), b = ac!.createBiquadFilter(); s.buffer = rumore; b.type = tipo; b.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(b); b.connect(g); g.connect(mus); s.start(t, Math.random() * 0.8, d + 0.02); }
function batti() {
  if (!ac || ac.state !== 'running' || !chi || vm <= 0) { prossimo = 0; return; }
  const b = BRANI[chi], q = 15 / (b.bpm * [1, 1.03, 1.12, 1.16][furia]); if (prossimo < ac.currentTime) prossimo = ac.currentTime + 0.05;
  while (prossimo < ac.currentTime + 0.16) {
    const t = prossimo, i = passo % 16, bar = Math.floor(passo / 16), acc = b.acc[bar % 4], gr = (n: number) => b.root + b.scala[((n % 7) + 7) % 7] + 12 * Math.floor(n / 7), pieno = bar % 8 >= 2;
    if (b.basso[i % 8] !== '.') nota(gr(acc) - (i % 8 === 6 ? 0 : 12), t, q * 1.5, 0.5, 'triangle');
    const l = b.lead[(i + (bar % 4 === 3 ? 4 : 0)) % 16]; if (l !== '.' && pieno) nota(gr(acc + Number(l)) + 12, t, q * 1.7, 0.2, 'square');
    if (i % 2 === 0) nota(gr(acc + [0, 2, 4, 2][(i / 2) % 4]) + 12, t, q * 0.8, 0.08, 'square');
    if (furia === 3) { // la suprema: accordi larghi e rullo che sale
      if (i % 4 === 0) for (const n of [0, 2, 4, 7]) nota(gr(acc + n), t, q * 3.6, 0.17, 'sawtooth'); colpo(t, 0.04, 0.15 + (i / 16) * 0.35, 1600 + i * 120, 'bandpass'); if (i % 4 === 2) nota(gr(acc + 9 + (bar % 2) * 2) + 12, t, q * 2, 0.2, 'square');
    } else if (furia >= 1) { if (i % 2) colpo(t, 0.02, 0.1, 9000, 'highpass'); if (furia >= 2) { nota(gr(acc) - 12 + (i % 2 ? 12 : 0), t, q * 0.8, 0.26, 'sawtooth'); if (i % 4 === 2) nota(gr(acc + 4) + 24, t, q * 0.9, 0.09, 'square'); } }
    if (i % 8 === 0 || (furia >= 1 && i % 4 === 0)) { colpo(t, 0.12, 0.9, 160, 'lowpass'); nota(28, t, 0.08, 0.6, 'triangle'); } if (i % 8 === 4) colpo(t, 0.12, 0.5, 1800, 'bandpass'); if (i % 2 === 0) colpo(t, 0.03, 0.18, 7000, 'highpass');
    passo++; prossimo += q;
  }
}
