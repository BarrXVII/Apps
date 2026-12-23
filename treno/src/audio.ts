/** Tutti i suoni sono sintetizzati: nessun file da scaricare. */
let ac: AudioContext | null = null, out: GainNode, mus: GainNode, fxG: GainNode, rum: AudioBuffer, vento: GainNode, rotaia: GainNode; let muto = false; const ult: Record<string, number> = {};
export const audio = { mus: 0.7, fx: 0.9, intensita: 0, boss: false, velocita: 1 };
export function avvia() {
  if (ac) { if (ac.state === 'suspended') void ac.resume(); return; }
  try { ac = new AudioContext(); } catch { return; }
  const c = ac.createDynamicsCompressor(); c.threshold.value = -16; c.ratio.value = 5; out = ac.createGain(); out.gain.value = muto ? 0 : 0.8; out.connect(c).connect(ac.destination); mus = ac.createGain(); fxG = ac.createGain(); mus.connect(out); fxG.connect(out); volumi();
  rum = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = rum.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const lungo = (f: number, q: number, g: number) => { const s = ac!.createBufferSource(); s.buffer = rum; s.loop = true; const b = ac!.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const v = ac!.createGain(); v.gain.value = g; s.connect(b).connect(v).connect(fxG); s.start(); return v; };
  vento = lungo(420, 0.6, 0.035); rotaia = lungo(95, 0.9, 0.16); prossimo = ac.currentTime + 0.1; setInterval(passoMusica, 60);
}
export function volumi() { if (!ac) return; mus.gain.value = audio.mus * 0.5; fxG.gain.value = audio.fx * 0.8; }
export function silenzia(m: boolean) { muto = m; if (ac) out.gain.setTargetAtTime(m ? 0 : 0.8, ac.currentTime, 0.05); }
function nota(tipo: OscillatorType, f0: number, f1: number, dur: number, v: number, t = 0, dest: AudioNode = fxG, att = 0.004, filtro = 0) { if (!ac) return; const a = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, a); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), a + dur); g.gain.setValueAtTime(0.0001, a); g.gain.linearRampToValueAtTime(v, a + att); g.gain.exponentialRampToValueAtTime(0.0008, a + dur); if (filtro) { const b = ac.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = filtro; o.connect(b).connect(g); } else o.connect(g); g.connect(dest); o.start(a); o.stop(a + dur + 0.03); }
function soffio(f0: number, f1: number, dur: number, v: number, t = 0, tipo: BiquadFilterType = 'lowpass', q = 0.8, dest: AudioNode = fxG) { if (!ac) return; const a = ac.currentTime + t, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = rum; b.type = tipo; b.Q.value = q; b.frequency.setValueAtTime(f0, a); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), a + dur); g.gain.setValueAtTime(v, a); g.gain.exponentialRampToValueAtTime(0.0008, a + dur); s.connect(b).connect(g).connect(dest); s.start(a, Math.random()); s.stop(a + dur + 0.02); }
const r = (a: number, b: number) => a + Math.random() * (b - a);
const S: Record<string, () => void> = {
  mitra: () => { soffio(2600, 500, 0.07, 0.17); nota('square', r(170, 210), 60, 0.05, 0.05); }, carabina: () => { soffio(3200, 700, 0.09, 0.2); nota('square', 260, 80, 0.06, 0.05); },
  cannone: () => { nota('sine', 150, 34, 0.32, 0.5); soffio(1500, 120, 0.3, 0.32); }, fiamma: () => soffio(700, 380, 0.24, 0.1, 0, 'bandpass'), arco: () => { nota('sawtooth', r(900, 1400), 120, 0.13, 0.07); soffio(5200, 1800, 0.13, 0.13, 0, 'highpass'); },
  arpione: () => { nota('triangle', 520, 90, 0.2, 0.24); soffio(2200, 400, 0.16, 0.18); }, esplode: () => { nota('sine', r(95, 125), 28, 0.5, 0.55); soffio(1100, 70, 0.6, 0.42); }, morso: () => { nota('sawtooth', r(260, 330), 120, 0.09, 0.07); }, sparoPredone: () => soffio(1800, 400, 0.1, 0.12),
  massoRotto: () => { soffio(2600, 300, 0.4, 0.3); nota('sine', 100, 40, 0.3, 0.3); }, botta: () => { nota('triangle', r(170, 220), 60, 0.15, 0.2); }, parato: () => nota('sine', 1300, 900, 0.3, 0.1), spento: () => soffio(5000, 1200, 0.8, 0.2, 0, 'highpass'), incendio: () => soffio(300, 900, 0.5, 0.24, 0, 'bandpass'),
  freno: () => { for (const f of [2100, 2650, 3170]) nota('sawtooth', f, f * 0.72, 1.1, 0.028, 0, fxG, 0.05); soffio(3800, 1500, 1.1, 0.16, 0, 'bandpass', 3); }, fischio: () => { for (const f of [392, 494, 587, 740]) nota('sawtooth', f * 0.97, f, 1.4, 0.055, 0, fxG, 0.12, 1700); soffio(2400, 1900, 1.4, 0.08, 0, 'bandpass'); },
  vagonePerso: () => { S.esplode(); nota('sawtooth', 220, 34, 1.3, 0.28, 0.05, fxG, 0.01, 900); soffio(2000, 60, 1.6, 0.4, 0.1); }, perso: () => { S.vagonePerso(); for (const [i, f] of [220, 185, 147, 110].entries()) nota('triangle', f, f, 0.9, 0.16, 0.5 + i * 0.4); },
  ruggito: () => { nota('sawtooth', 130, 44, 1.4, 0.45, 0, fxG, 0.08, 620); nota('square', 86, 38, 1.5, 0.22, 0.03, fxG, 0.1, 420); soffio(520, 160, 1.4, 0.4, 0, 'bandpass'); }, schianto: () => { S.esplode(); soffio(3800, 300, 0.7, 0.35); }, schivato: () => { for (const [i, f] of [523, 659, 784, 1047].entries()) nota('triangle', f, f, 0.3, 0.17, i * 0.06); },
  minaccia: () => { for (let i = 0; i < 3; i++) nota('sawtooth', 311, 293, 0.17, 0.13, i * 0.24, fxG, 0.01, 1500); }, suprema: () => { nota('sine', 90, 900, 0.62, 0.26, 0, fxG, 0.3); nota('sawtooth', 180, 1500, 0.6, 0.06, 0, fxG, 0.4, 2500); soffio(300, 5200, 0.6, 0.2, 0, 'bandpass'); },
  vapore: () => { S.fischio(); soffio(5000, 300, 1.6, 0.5); }, drago: () => { S.ruggito(); soffio(260, 1100, 2.2, 0.5, 0, 'bandpass'); }, fulmine: () => { soffio(7000, 90, 0.65, 0.45); nota('sawtooth', 1800, 45, 0.22, 0.15); nota('sine', 80, 30, 0.6, 0.34); }, impattoTitano: () => { S.esplode(); nota('sine', 70, 24, 1.4, 0.55); soffio(6500, 200, 1.2, 0.38); }, titano: () => {},
  fioritura: () => { for (const [i, f] of [392, 494, 587, 784, 988].entries()) nota('triangle', f, f, 0.8, 0.12, i * 0.09); soffio(200, 700, 0.9, 0.34); }, cupola: () => { for (const [i, f] of [294, 440, 587, 880].entries()) nota('sine', f, f, 1.6, 0.13, i * 0.05, fxG, 0.05); },
  tocco: () => nota('triangle', 520, 700, 0.07, 0.12), prendi: () => { nota('triangle', 587, 587, 0.16, 0.16); nota('triangle', 880, 880, 0.28, 0.16, 0.09); }, no: () => nota('square', 160, 120, 0.13, 0.08), pronta: () => { nota('sine', 880, 880, 0.2, 0.1); nota('sine', 1175, 1175, 0.35, 0.1, 0.1); }, corri: () => { for (let i = 0; i < 3; i++) soffio(900, 400, 0.05, 0.12, i * 0.12); }, morto: () => soffio(1500, 250, 0.16, 0.13), vinto: () => { for (const [i, f] of [392, 494, 587, 784, 784, 988, 1175].entries()) nota('triangle', f, f, 0.7, 0.18, i * 0.17); },
};
const minimo: Record<string, number> = { fiamma: 0.13, esplode: 0.06, mitra: 0.05, botta: 0.09, morso: 0.09, morto: 0.06, arco: 0.08, parato: 0.12 };
export function suono(k: string) { if (!ac || muto || !S[k]) return; const t = ac.currentTime; if (t - (ult[k] ?? -9) < (minimo[k] ?? 0.03)) return; ult[k] = t; S[k](); }
/* musica: il ritmo è quello delle rotaie, gli strati entrano quando la lotta si scalda */
let prossimo = 0, bat = 0; const GIRO = [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]], GIROB = [[50, 53, 57], [51, 55, 58], [50, 53, 57], [49, 52, 57]]; const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
function passoMusica() {
  if (!ac || ac.state !== 'running') { if (ac) prossimo = ac.currentTime + 0.1; return; }
  vento.gain.setTargetAtTime(0.02 + 0.03 * audio.velocita, ac.currentTime, 0.3); rotaia.gain.setTargetAtTime(0.16 * audio.velocita, ac.currentTime, 0.3); if (prossimo < ac.currentTime - 0.3) prossimo = ac.currentTime + 0.05;
  while (prossimo < ac.currentTime + 0.15) { const t = prossimo - ac.currentTime, q = bat % 16, mis = Math.floor(bat / 16) % 4, acc = (audio.boss ? GIROB : GIRO)[mis], I = audio.intensita;
    if (audio.velocita > 0.4 && (q === 0 || q === 2 || q === 8 || q === 10)) { nota('square', 190, 90, 0.035, 0.05, t, fxG); soffio(1500, 700, 0.04, 0.06, t, 'bandpass', 2); }
    if (q === 0) for (const n of acc) nota('sawtooth', hz(n), hz(n), 2.6, 0.035, t, mus, 0.5, 700);
    if (q % 4 === 0 || (I > 0.5 && q % 4 === 3)) nota('triangle', hz(acc[0] - 12), hz(acc[0] - 12), 0.26, 0.24, t, mus);
    if (I > 0.25) { if (q % 8 === 0 || (I > 0.7 && q === 6)) nota('sine', 130, 40, 0.2, 0.42, t, mus); if (q % 8 === 4) soffio(2400, 900, 0.13, 0.17, t, 'bandpass', 0.7, mus); if (q % 2) soffio(8000, 7000, 0.03, 0.05, t, 'highpass', 0.7, mus); }
    if (I > 0.5 || q % 4 === 2) { const n = acc[[0, 1, 2, 1, 0, 2, 1, 2][q % 8]] + (I > 0.7 && q % 4 === 1 ? 24 : 12); nota(audio.boss ? 'sawtooth' : 'triangle', hz(n), hz(n), 0.18, audio.boss ? 0.05 : 0.09, t, mus, 0.005, audio.boss ? 1800 : 0); }
    if (mis % 2 === 1 && [0, 6, 8, 12].includes(q)) { const n = acc[[2, 1, 0, 1][[0, 6, 8, 12].indexOf(q)]] + 24; nota('sine', hz(n), hz(n), 0.6, 0.07, t, mus, 0.03); }
    bat++; prossimo += audio.boss ? 0.112 : 0.128; }
}
