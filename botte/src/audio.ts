import type { IdFerro } from './ferri';
import { CANNA, ondaSparo } from './sparo';
/** Tutti i suoni sono sintetizzati: nessun file. Musica originale in re minore, archi e coro. */
let ax: AudioContext | null = null, master: GainNode, fx: GainNode, mus: GainNode, filtro: BiquadFilterNode, eco: ConvolverNode, rumore: AudioBuffer;
export let muto = false;
export function avviaAudio() {
  if (ax) { void ax.resume(); return; }
  try {
    ax = new AudioContext(); const co = ax.createDynamicsCompressor(); master = ax.createGain(); master.gain.value = muto ? 0 : 0.8; master.connect(co).connect(ax.destination);
    filtro = ax.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 18000; filtro.connect(master);
    fx = ax.createGain(); fx.connect(filtro); mus = ax.createGain(); mus.gain.value = 0.34; mus.connect(filtro);
    rumore = ax.createBuffer(1, ax.sampleRate * 2, ax.sampleRate); const d = rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = ax.createBuffer(2, ax.sampleRate * 2.4, ax.sampleRate); for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 3); }
    eco = ax.createConvolver(); eco.buffer = ir; const g = ax.createGain(); g.gain.value = 0.4; eco.connect(g).connect(filtro);
    prossima = ax.currentTime + 0.1; setInterval(batti, 120); preparaSpari();
  } catch { ax = null; }
}
export function zitto(v: boolean) { muto = v; if (ax) master.gain.setTargetAtTime(v ? 0 : 0.8, ax.currentTime, 0.02); }
export function ovatta(k: number) { if (ax) filtro.frequency.setTargetAtTime(18000 * Math.pow(0.03, k), ax.currentTime, 0.05); }

function env(g: GainNode, t: number, a: number, picco: number, d: number) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, picco), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function tono(f0: number, f1: number, dur: number, vol: number, tipo: OscillatorType = 'sine', rit = 0, riv = false) {
  if (!ax) return; const t = ax.currentTime + rit, o = ax.createOscillator(), g = ax.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(12, f1), t + dur); env(g, t, 0.006, vol, dur); o.connect(g); g.connect(fx); if (riv) g.connect(eco); o.start(t); o.stop(t + dur + 0.1);
}
function soffio(f: number, q: number, dur: number, vol: number, o: { tipo?: BiquadFilterType; f1?: number; rit?: number; a?: number; riv?: boolean } = {}) {
  if (!ax) return; const t = ax.currentTime + (o.rit ?? 0), s = ax.createBufferSource(), b = ax.createBiquadFilter(), g = ax.createGain(); s.buffer = rumore; s.loop = true; b.type = o.tipo ?? 'bandpass'; b.frequency.setValueAtTime(f, t); if (o.f1) b.frequency.exponentialRampToValueAtTime(o.f1, t + dur); b.Q.value = q; env(g, t, o.a ?? 0.004, vol, dur); s.connect(b).connect(g); g.connect(fx); if (o.riv) g.connect(eco); s.start(t, Math.random()); s.stop(t + dur + (o.a ?? 0) + 0.1);
}
const r = (a: number, b: number) => a + Math.random() * (b - a);
/** Quattro spari diversi per arma, preparati una volta sola; ogni colpo cambia un po' altezza. Intorno tutto si abbassa per un attimo, come fanno le orecchie. */
const spari = new Map<IdFerro, AudioBuffer[]>();
function unoSparo(id: IdFerro) { const o = ondaSparo(id, ax!.sampleRate), b = ax!.createBuffer(1, o.length, ax!.sampleRate); b.copyToChannel(o, 0); const l = spari.get(id) ?? []; l.push(b); spari.set(id, l); return l; }
/** Un po' alla volta, appena c'è l'audio: così il primo colpo non fa scattare il gioco. */
function preparaSpari() { const f = Array.from({ length: 4 }, () => Object.keys(CANNA) as IdFerro[]).flat(); const giro = () => { const id = f.shift(); if (!id || !ax) return; unoSparo(id); setTimeout(giro, 160); }; setTimeout(giro, 600); }
function bang(id: IdFerro) {
  if (!ax) return; const l = spari.get(id) ?? unoSparo(id); const t = ax.currentTime, s = ax.createBufferSource(), g = ax.createGain(); s.buffer = l[(Math.random() * l.length) | 0]; s.playbackRate.value = r(0.95, 1.05); g.gain.value = { pistola: 1.15, revolver: 1.4, mitraglietta: 0.85, canne: 1.6, pompa: 1.5, assalto: 1.1, carabina: 1.6 }[id]; s.connect(g); g.connect(filtro); const e = ax.createGain(); e.gain.value = 0.22; g.connect(e); e.connect(eco); s.start(t);
  for (const [n, v] of [[fx, 1], [mus, 0.34]] as const) { n.gain.cancelScheduledValues(t); n.gain.setValueAtTime(v * 0.45, t); n.gain.setTargetAtTime(v, t + 0.12, 0.22); }
}
let ultimo: Record<string, number> = {};
const raro = (n: string, s: number) => { const t = performance.now(); if (t - (ultimo[n] ?? 0) < s * 1000) return false; ultimo[n] = t; return true; };

export const suono = {
  carne: () => { if (!raro('carne', 0.05)) return; for (let i = 0; i < 4; i++) soffio(r(300, 900), 5, r(0.05, 0.12), 0.6, { rit: i * r(0.02, 0.05), f1: r(140, 300) }); soffio(180, 1.2, 0.18, 0.6); },
  osso: () => { if (!raro('osso', 0.08)) return; for (let i = 0; i < 5; i++) { soffio(r(1800, 3600), 6, 0.025, 0.8, { rit: i * r(0.012, 0.035) }); tono(r(320, 620), 120, 0.05, 0.4, 'triangle', i * 0.022); } tono(100, 38, 0.2, 0.7); },
  vento: () => soffio(700, 1.2, 0.16, 0.25, { f1: 1900, a: 0.03 }),
  pugno: () => { tono(170, 48, 0.16, 0.8); soffio(1500, 0.8, 0.07, 0.6); soffio(260, 1, 0.12, 0.7); },
  cazzotto: () => { tono(130, 26, 0.75, 1.1, 'sine', 0, true); tono(70, 30, 0.5, 0.7, 'triangle'); soffio(2400, 0.6, 0.12, 0.9, { riv: true }); soffio(190, 0.9, 0.4, 1, { riv: true }); soffio(5200, 2, 0.05, 0.5); },
  coro: () => { for (const f of [146.8, 220, 293.7, 349.2, 440]) voce(f, 2, 0.055); },
  legno: (k = 1) => { if (!raro('legno', 0.05)) return; for (let i = 0; i < 4; i++) { soffio(r(500, 1700), 3, 0.08, 0.6 * k, { rit: i * r(0.015, 0.05) }); tono(r(140, 320), 70, 0.09, 0.3 * k, 'triangle', i * 0.03); } soffio(240, 1, 0.3, 0.5 * k); },
  vetro: () => { if (!raro('vetro', 0.06)) return; for (let i = 0; i < 8; i++) tono(r(2200, 6500), r(1800, 5000), r(0.05, 0.25), 0.09, 'triangle', i * r(0.01, 0.045), true); soffio(5200, 1, 0.22, 0.45); },
  tonfo: (k: number) => { if (raro('tonfo', 0.07)) { tono(110, 42, 0.14, 0.5 * k); soffio(320, 1, 0.09, 0.4 * k); } },
  schianto: () => { if (raro('sch', 0.12)) { tono(92, 28, 0.4, 0.95, 'sine', 0, true); soffio(420, 0.7, 0.3, 0.8); } },
  gola: () => { for (let i = 0; i < 4; i++) { tono(r(210, 260), 105, 0.1, 0.4, 'sine', i * 0.17); soffio(480, 6, 0.08, 0.3, { rit: i * 0.17 }); } },
  accendino: () => { soffio(4200, 3, 0.04, 0.5); soffio(4600, 3, 0.05, 0.5, { rit: 0.12 }); soffio(900, 0.8, 0.3, 0.12, { rit: 0.17 }); },
  tiro: () => soffio(1900, 1.6, 0.6, 0.2, { a: 0.25, f1: 2700 }), espira: () => soffio(900, 0.7, 0.9, 0.22, { a: 0.12, f1: 380 }),
  sniff: () => { soffio(2100, 2.4, 0.4, 0.55, { a: 0.1, f1: 4300 }); soffio(2400, 2.4, 0.24, 0.5, { a: 0.06, f1: 4600, rit: 0.58 }); },
  morso: () => { for (let i = 0; i < 3; i++) soffio(r(900, 1600), 2, 0.07, 0.4, { rit: i * 0.13 }); },
  carica: () => { tono(110, 440, 0.4, 0.22, 'sawtooth', 0, true); tono(220, 880, 0.45, 0.16, 'sine', 0.05, true); },
  vroom: (k: number) => { tono(48 + k * 95, 46 + k * 90, 0.13, 0.13 + k * 0.05, 'sawtooth'); soffio(180 + k * 420, 1.2, 0.12, 0.13 + k * 0.08); }, sirena: () => { if (raro('sir', 2.5)) for (let i = 0; i < 4; i++) tono(i % 2 ? 587 : 440, i % 2 ? 587 : 440, 0.42, 0.1, 'square', i * 0.45, true); }, clacson: () => { tono(415, 410, 0.3, 0.12, 'square'); tono(520, 515, 0.3, 0.1, 'square'); },
  prendi: () => { tono(520, 780, 0.09, 0.2, 'triangle'); tono(780, 1040, 0.12, 0.16, 'triangle', 0.07); },
  para: () => { soffio(700, 2, 0.08, 0.6); tono(240, 120, 0.1, 0.4); }, contro: () => { tono(1500, 700, 0.35, 0.28, 'triangle', 0, true); soffio(3000, 2, 0.1, 0.5); },
  male: () => { tono(150, 60, 0.18, 0.7); soffio(600, 1, 0.14, 0.6); tono(r(170, 200), 110, 0.25, 0.24, 'sawtooth', 0.02); },
  vomito: () => { for (let i = 0; i < 9; i++) soffio(r(260, 720), 3, 0.17, 0.5, { rit: i * 0.13 }); tono(130, 70, 1.1, 0.3, 'sawtooth'); },
  urlo: () => { if (!ax || !raro('urlo', 0.7)) return; for (const [a, b, v] of [[880, 1500, 0.1], [930, 1640, 0.1], [1320, 2300, 0.05]]) { tono(a, b, 0.5, v, 'sawtooth', 0, true); tono(b, a * 0.6, 0.8, v, 'sawtooth', 0.45, true); } soffio(2400, 3, 1.1, 0.24, { riv: true, a: 0.1 }); },
  gemito: (f = 120) => { if (raro('gemito', 0.15)) { tono(f * r(1, 1.3), f * 0.62, 0.28, 0.34, 'sawtooth'); soffio(f * 6, 3, 0.2, 0.2); } },
  ruggito: () => { if (!raro('rug', 0.6)) return; for (let i = 0; i < 4; i++) tono(r(75, 110), r(40, 55), 1.1, 0.3, 'sawtooth', i * 0.03, true); soffio(330, 1.2, 1.1, 0.8, { a: 0.1, riv: true, f1: 160 }); },
  laser: () => { tono(1900, 260, 0.2, 0.2, 'square', 0, true); tono(950, 130, 0.24, 0.2, 'sawtooth'); }, bip: () => { for (let i = 0; i < 4; i++) tono(r(700, 2100), r(500, 2400), 0.07, 0.1, 'square', i * 0.08, true); },
  zero: () => { tono(60, 420, 1.3, 0.3, 'sine', 0, true); tono(90, 640, 1.3, 0.2, 'triangle', 0, true); }, fuoco: () => { soffio(500, 0.7, 0.6, 0.7, { a: 0.04, f1: 1300, riv: true }); tono(90, 50, 0.5, 0.4, 'sawtooth'); },
  passo: () => soffio(r(170, 260), 1.6, 0.05, 0.12), sparo: () => soffio(900, 1, 0.1, 0.3),
  /** Colpo d'arma: schiocco, botta bassa, coda che rimbomba nella stanza. */
  ferro: (id: IdFerro) => { bang(id); if (id === 'pompa' || id === 'carabina') for (const [t, f] of [[0.27, 1500], [0.45, 2300]]) { soffio(f, 3, 0.05, 0.55, { rit: t }); tono(f / 6, 110, 0.05, 0.22, 'square', t); } },
  vuota: () => { tono(1900, 900, 0.025, 0.2, 'square'); soffio(3200, 4, 0.03, 0.4); }, bossolo: () => { if (raro('bossolo', 0.03)) for (let i = 0; i < 2; i++) tono(r(3200, 5200), r(3000, 4200), 0.09, 0.045, 'triangle', i * 0.08); },
  scatto: (i: number) => { soffio([1500, 2300, 3000][i] ?? 2000, 3, 0.05, 0.6); tono([240, 380, 620][i] ?? 300, 120, 0.05, 0.25, 'square'); soffio(4200, 4, 0.025, 0.4, { rit: 0.035 }); }, rimbalzo: () => { if (raro('rimb', 0.05)) { soffio(1700, 1.5, 0.07, 0.5); if (Math.random() < 0.4) tono(r(2200, 3000), r(700, 1100), 0.35, 0.07, 'sine', 0.01, true); } }, clic: () => tono(420, 300, 0.05, 0.2, 'triangle'),
  buio: () => { tono(52, 34, 2.6, 0.6, 'sawtooth', 0, true); tono(660, 622, 2.2, 0.06, 'sine', 0, true); tono(698, 740, 2.2, 0.05, 'sine', 0, true); }, bussa: () => { for (let i = 0; i < 3; i++) { tono(120, 50, 0.12, 0.8, 'sine', i * 0.3, true); soffio(420, 1.5, 0.08, 0.6, { rit: i * 0.3, riv: true }); } },
  vinto: () => { [293.7, 370, 440, 587.3].forEach((f, i) => voce(f, 2.6, 0.075, i * 0.14)); }, perso: () => { [220, 207.7, 174.6, 146.8].forEach((f, i) => voce(f, 1.6, 0.09, i * 0.5)); },
};
function voce(f: number, dur: number, vol: number, rit = 0, dest?: GainNode) {
  if (!ax) return; const t = ax.currentTime + rit, g = ax.createGain(), b = ax.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f * 3.4 + 200; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.25); g.gain.linearRampToValueAtTime(0.0001, t + dur);
  for (const d of [-7, 0, 6]) { const o = ax.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(b); o.start(t); o.stop(t + dur + 0.05); } b.connect(g); g.connect(dest ?? fx); g.connect(eco);
}

// ---------- musica: dodici ottavi lenti, sospiri d'archi sopra il basso ----------
const n = (s: number) => 440 * Math.pow(2, (s - 69) / 12);
const GIRO = [[38, 57, 62, 65], [43, 58, 62, 67], [45, 57, 61, 64], [38, 57, 62, 65], [46, 58, 62, 65], [43, 55, 58, 62], [45, 57, 61, 67], [45, 57, 61, 64]];
const CANTO = [[74, 72], [70, 69], [73, 76], [77, 74], [74, 77], [79, 77], [76, 73], [73, 69]];
let prossima = 0, ott = 0, furia = 0, accesa = false;
export function musica(on: boolean, f = 0) { accesa = on; furia = f; }
function batti() {
  if (!ax || !accesa) { if (ax) prossima = ax.currentTime + 0.1; return; }
  while (prossima < ax.currentTime + 0.3) {
    const rit = Math.max(0, prossima - ax.currentTime), b = Math.floor(ott / 12) % 8, k = ott % 12, a = GIRO[b], pass = furia > 0.5 ? 0.17 : 0.29;
    if (k === 0) { voce(n(a[0]), pass * 12, 0.1, rit, mus); for (const x of a.slice(1)) voce(n(x), pass * 12.5, 0.034 + furia * 0.012, rit, mus); }
    if (k % 3 !== 0) voce(n(a[1 + (k % 3)] + 12), pass * 1.5, 0.05, rit, mus);
    if (furia > 0.3) { if (k === 0 || k === 6) { voce(n(CANTO[b][k ? 1 : 0]), pass * 6.5, 0.07, rit, mus); timpano(n(a[0]), rit, 0.6); } if (k % 3 === 0) voce(n(a[0] - (k % 6 ? 0 : 12)), pass * 2, 0.1, rit, mus); if (k === 10 || k === 11) timpano(n(a[0]), rit, 0.35); }
    prossima += pass; ott++;
  }
}
function timpano(f: number, rit: number, v: number) { if (!ax) return; const t = ax.currentTime + rit, o = ax.createOscillator(), g = ax.createGain(); o.frequency.setValueAtTime(f * 1.3, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.08); env(g, t, 0.004, v, 0.5); o.connect(g); g.connect(mus); o.start(t); o.stop(t + 0.7); }
