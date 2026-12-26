// Suoni sintetizzati al momento: nessun file audio.
export class Suono {
  constructor() { this.muto = false; }
  avvia() {
    if (this.c) { this.c.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.c = new C(), m = this.m = c.createGain(), k = c.createDynamicsCompressor(); m.gain.value = this.muto ? 0 : 0.8; m.connect(k).connect(c.destination);
    const b = this.b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const r = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate); for (let h = 0; h < 2; h++) { const e = r.getChannelData(h); for (let i = 0; i < e.length; i++) e[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / e.length, 2.6); }
    const v = this.eco = c.createConvolver(); v.buffer = r; const vg = c.createGain(); vg.gain.value = 0.5; v.connect(vg).connect(m);
    const w = this.rumore(0, 1e9, 420, 420, 0.035, 0.7, 'bandpass', true), l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 0.13; lg.gain.value = 200; l.connect(lg).connect(w.frequency); l.start();
  }
  silenzio(x) { this.muto = x; if (this.m) this.m.gain.value = x ? 0 : 0.8; }
  rumore(t, dur, f0, f1, g, q = 1, tipo = 'bandpass', loop = false) {
    const c = this.c; if (!c) return; const T = c.currentTime + t, s = c.createBufferSource(), f = c.createBiquadFilter(), a = c.createGain(); s.buffer = this.b; s.loop = true;
    f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, T); s.connect(f).connect(a); a.connect(this.m); a.gain.setValueAtTime(0.0001, T); a.gain.exponentialRampToValueAtTime(g, T + 0.012);
    if (!loop) { f.frequency.exponentialRampToValueAtTime(f1, T + dur); a.gain.exponentialRampToValueAtTime(0.0001, T + dur); a.connect(this.eco); }
    s.start(T, Math.random()); if (!loop) s.stop(T + dur + 0.05); return f;
  }
  nota(t, dur, f0, f1, g, tipo = 'sine', att = 0.01) {
    const c = this.c; if (!c) return; const T = c.currentTime + t, o = c.createOscillator(), a = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(f1, T + dur);
    a.gain.setValueAtTime(0.0001, T); a.gain.exponentialRampToValueAtTime(g, T + att); a.gain.exponentialRampToValueAtTime(0.0001, T + dur); o.connect(a); a.connect(this.m); a.connect(this.eco); o.start(T); o.stop(T + dur + 0.05);
  }
  /** Un suono tenuto; restituisce { vol(x, tono), ferma() } */
  tenuto(fr, tipo) {
    const c = this.c; if (!c) return { vol() {}, ferma() {} };
    const a = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; a.gain.value = 0; a.connect(f); f.connect(this.m); f.connect(this.eco);
    const os = fr.map((x, i) => { const o = c.createOscillator(); o.type = tipo; o.frequency.value = x; o.detune.value = i * 5; o.connect(a); o.start(); return [o, x]; });
    return { vol(v, k = 1) { a.gain.setTargetAtTime(v / os.length, c.currentTime, 0.08); for (const [o, x] of os) o.frequency.setTargetAtTime(x * k, c.currentTime, 0.1); }, ferma() { a.gain.setTargetAtTime(0, c.currentTime, 0.15); for (const [o] of os) o.stop(c.currentTime + 1.2); } };
  }
  tac() { this.nota(0, 0.1, 900, 1300, 0.06); }
  fendente() { this.rumore(0, 0.4, 7000, 500, 0.7, 1.2); this.nota(0, 0.7, 2400, 160, 0.14, 'sawtooth'); this.rumore(0.17, 1.6, 900, 50, 0.95, 0.5, 'lowpass'); this.nota(0.17, 1.4, 120, 30, 0.8); for (const f of [523, 784, 1046, 1568]) this.nota(0.2, 2.2, f, f * 0.995, 0.05); }
  crollo(g) { this.rumore(0, 0.9 + g, 700, 60, 0.3 + 0.55 * g, 0.6, 'lowpass'); for (let i = 0; i < 6; i++) this.rumore(Math.random() * 0.6, 0.12, 300 + Math.random() * 900, 120, 0.2 * g + 0.05, 2); }
  entra() { this.nota(0, 1.7, 50, 210, 0.4, 'sawtooth', 1.3); this.rumore(0, 1.7, 200, 5000, 0.2, 1); this.nota(1.6, 3, 90, 26, 0.9); this.rumore(1.6, 2.4, 5000, 90, 0.6, 0.5, 'lowpass'); for (const f of [110, 164.8, 220, 329.6]) this.nota(2.9, 5, f, f, 0.12, 'triangle', 0.6); }
  crepa() { for (let i = 0; i < 5; i++) this.rumore(i * 0.13, 0.09, 5200, 2600, 0.35, 3, 'highpass'); }
  vetro() { this.rumore(0, 1.2, 9000, 1800, 0.8, 0.7, 'highpass'); this.nota(0, 0.8, 90, 32, 0.8); for (let i = 0; i < 22; i++) { const f = 1800 + Math.random() * 5200; this.nota(Math.random() * 1.1, 0.3, f, f * 0.98, 0.05, 'triangle', 0.003); } }
  sfera(f) { this.nota(0, 0.7, f * 0.5, f, 0.2, 'triangle'); this.rumore(0, 0.4, 700, 2600, 0.12); }
  fusione() { this.nota(0, 1.3, 70, 420, 0.3, 'sawtooth'); this.rumore(0, 1, 3500, 200, 0.5); this.nota(0, 1.1, 160, 40, 0.6); }
  lancio() { this.nota(0, 0.3, 200, 900, 0.3, 'sawtooth'); this.rumore(0.24, 3, 2400, 45, 1.2, 0.4, 'lowpass'); this.nota(0.24, 2.6, 140, 24, 1.1); this.nota(0.24, 1.8, 620, 90, 0.2, 'sawtooth'); this.rumore(1.4, 3.5, 300, 900, 0.16, 0.8); }
  tuono(g) { this.rumore(0, 0.12, 6000, 1500, 0.5 * g, 0.6, 'highpass'); this.rumore(0.05, 1.7, 700, 45, 1.1 * g, 0.4, 'lowpass'); this.nota(0.04, 1.1, 75, 26, 0.7 * g); }
  ruggito(k = 1) { for (const f of [58, 87, 131]) { this.nota(0, 1.9, f * 1.7 * k, f * 0.6 * k, 0.2, 'sawtooth', 0.18); this.nota(0.05, 1.7, f * 2.6 * k, f * 0.9 * k, 0.07, 'square', 0.2); } this.rumore(0, 1.8, 1700 * k, 220, 0.6, 1.6); this.rumore(0.1, 1.5, 420, 160, 0.5, 2.5); }
  minaccia(d) { this.nota(0, d, 38, 130, 0.5, 'sawtooth', d * 0.7); this.rumore(0, d, 160, 2600, 0.6, 0.7, 'bandpass'); for (const f of [98, 103.8, 146.8]) this.nota(0, d, f, f * 1.06, 0.1, 'sawtooth', d * 0.5); for (let i = 0; i < 6; i++) this.nota(i * 0.62, 0.35, 70, 34, 0.55); }
  impatto(g = 1) { this.rumore(0, 0.2, 7000, 900, 0.8 * Math.min(1, g), 0.4, 'highpass'); this.rumore(0.02, 3.4, 1900, 32, 1.4 * Math.min(1.2, g), 0.4, 'lowpass'); this.nota(0, 2.8, 105, 20, 1.1 * Math.min(1, g)); this.nota(0, 0.5, 300, 45, 0.5); }
  gelo() { this.rumore(0, 2.4, 5000, 1700, 0.3, 1, 'highpass'); [659, 988, 1319, 1976].forEach((f, i) => this.nota(i * 0.11, 2.6, f, f, 0.09, 'triangle', 0.02)); this.nota(0, 1.4, 220, 70, 0.4); }
  cric(g) { const f = 1400 + Math.random() * 2800; this.nota(0, 0.13, f, f * 1.5, 0.045, 'triangle', 0.003); if (g > 0.5) this.rumore(0, 0.4, 900, 200, 0.25, 1); }
  fiore() { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => this.nota(i * 0.05, 3, f, f, 0.1, 'triangle', 0.02)); this.rumore(0, 1.1, 3800, 300, 0.5, 0.7); this.nota(0, 1.1, 130, 38, 0.8); }
  menu(su) { [523, 659, 880].forEach((f, i) => this.nota(i * 0.05, 0.5, su ? f : f * 0.75, su ? f * 1.01 : f * 0.6, 0.07, 'triangle')); if (su) this.rumore(0, 0.6, 400, 2600, 0.14); }
  sciabola() { this.nota(0, 0.6, 3100, 3000, 0.09, 'triangle', 0.003); this.rumore(0, 0.12, 6000, 4000, 0.4, 3); this.rumore(0.02, 1.8, 1000, 40, 1, 0.4, 'lowpass'); this.nota(0.02, 1.5, 110, 26, 0.9); }
  vento(d) { this.rumore(0, d, 180, 520, 0.9, 0.8, 'bandpass'); this.rumore(0.2, d, 420, 1500, 0.4, 2.4, 'bandpass'); this.nota(0, d, 42, 66, 0.4, 'sawtooth', d * 0.4); for (let i = 0; i < 5; i++) this.nota(0.4 + i * d / 6, 1.1, 260 + i * 30, 420, 0.05, 'triangle', 0.4); }
  fuoco() { this.rumore(0, 1.6, 300, 2400, 0.8, 0.5, 'lowpass'); this.nota(0, 1.4, 70, 260, 0.3, 'sawtooth', 0.8); for (let i = 0; i < 12; i++) this.rumore(Math.random() * 1.6, 0.05, 2600, 1200, 0.2, 2, 'highpass'); }
  strido() { for (const k of [1, 1.5, 2.02]) { this.nota(0, 0.9, 1250 * k, 640 * k, 0.09, 'sawtooth', 0.05); this.nota(0.35, 1.3, 1500 * k, 520 * k, 0.07, 'triangle', 0.08); } this.rumore(0, 1.1, 4200, 1500, 0.3, 2.2); this.rumore(0, 2.2, 900, 160, 0.6, 0.5, 'lowpass'); }
  titano() { for (let i = 0; i < 7; i++) this.rumore(i * 0.24, 0.35, 380 - i * 20, 70, 0.7, 0.8, 'lowpass'); for (const f of [41, 55, 82]) this.nota(0.2, 2.6, f, f * 1.12, 0.22, 'sawtooth', 0.7); }
  orologio() { for (const f of [131, 196, 262, 392]) this.nota(0, 3.4, f, f * 0.995, 0.13, 'triangle', 0.01); this.rumore(0, 2.8, 5200, 400, 0.18, 1.4); this.nota(0.2, 2.4, 1200, 160, 0.06, 'sine', 1.8); }
  rinasce() { [262, 330, 392, 523, 659, 784, 1046].forEach((f, i) => this.nota(i * 0.09, 2.2, f, f, 0.1, 'triangle', 0.02)); this.rumore(0, 1.8, 300, 3200, 0.4, 0.8); this.nota(0, 1.2, 55, 160, 0.5, 'sine', 0.3); }
  salto(su) { if (su) { this.rumore(0, 0.16, 500, 1500, 0.14, 1); this.nota(0, 0.14, 220, 380, 0.05, 'triangle'); } else this.rumore(0, 0.14, 420, 120, 0.28, 0.7, 'lowpass'); }
  voce(s) { for (let i = 0; i < 4; i++) { const f = (190 + Math.random() * 90) / s; this.nota(i * 0.1, 0.09, f, f * 1.15, 0.09, 'triangle', 0.01); } }
}
