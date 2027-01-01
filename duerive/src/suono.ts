// Suoni e musica fatti in codice: niente file da scaricare.
export type Nome = 'freccia' | 'fuoco' | 'lancio' | 'fulmine' | 'crepa' | 'crollo' | 'legno' | 'falco' | 'botto' | 'gelo' | 'vampa' | 'scoppio' | 'masso' | 'martello' | 'punta' | 'spada' | 'brina' | 'fischio' | 'carica' | 'suprema' | 'torre' | 'eroeMorto' | 'via' | 'passo' | 'tonfo' | 'posa'
  | 'cannone' | 'getto' | 'tuffo' | 'scricchiolio' | 'fendente' | 'scudo' | 'terra' | 'ali' | 'magia' | 'fungo' | 'schiocco'
  | 'cura' | 'scavo' | 'onda' | 'tamburo' | 'spettro' | 'chela' | 'baule'
  | 'tocco' | 'carta' | 'no' | 'monete' | 'livello' | 'vittoria' | 'sconfitta' | 'corno' | 'conta' | 'pronta';

export class Suoni {
  private c?: AudioContext; private uscita!: GainNode; private mus!: GainNode; private eff!: GainNode; private rumore!: AudioBuffer;
  private ultimi: Partial<Record<Nome, number>> = {}; private battuta = 0; private prossima = 0; private brano: 'casa' | 'campo' | 'fretta' | null = null; private orologio = 0;
  musica = 0.7; effetti = 0.9;

  sveglia() {
    if (this.c) { if (this.c.state === 'suspended') void this.c.resume(); return; }
    const A = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!A) return;
    const c = (this.c = new A()); const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(c.destination);
    this.uscita = c.createGain(); this.uscita.gain.value = 0.8; this.uscita.connect(comp); this.mus = c.createGain(); this.eff = c.createGain(); this.mus.connect(this.uscita); this.eff.connect(this.uscita); this.volumi();
    this.rumore = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = this.rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.prossima = c.currentTime + 0.1; this.orologio = window.setInterval(() => this.suonaMusica(), 60);
  }
  volumi() { if (this.c) { this.mus.gain.value = this.musica * 0.34; this.eff.gain.value = this.effetti; } }
  pausa(si: boolean) { if (this.c) void (si ? this.c.suspend() : this.c.resume()); }
  ferma() { clearInterval(this.orologio); }

  private tono(t: number, f0: number, f1: number, dur: number, vol: number, tipo: OscillatorType = 'sine', dove?: AudioNode, sale = 0.004) {
    const c = this.c!, o = c.createOscillator(), g = c.createGain(); o.type = tipo; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + sale); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(dove ?? this.eff); o.start(t); o.stop(t + dur + 0.02);
  }
  private soffio(t: number, f0: number, f1: number, dur: number, vol: number, q = 1, tipo: BiquadFilterType = 'bandpass', dove?: AudioNode, sale = 0.003) {
    const c = this.c!, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.rumore; s.loop = true; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + sale); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(dove ?? this.eff); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  suona(n: Nome, x = 0) {
    const c = this.c; if (!c || c.state !== 'running' || !this.effetti) return;
    const t = c.currentTime, u = this.ultimi[n] ?? -1; if (t - u < 0.045) return; this.ultimi[n] = t;
    const p = c.createStereoPanner(); p.pan.value = Math.max(-0.6, Math.min(0.6, x / 12)); p.connect(this.eff); setTimeout(() => p.disconnect(), 3500);
    const k = 0.92 + Math.random() * 0.16, T = (f0: number, f1: number, d: number, v: number, w: OscillatorType = 'sine', a = 0) => this.tono(t + a, f0 * k, f1 * k, d, v, w, p), N = (f0: number, f1: number, d: number, v: number, q = 1, w: BiquadFilterType = 'bandpass', a = 0) => this.soffio(t + a, f0 * k, f1 * k, d, v, q, w, p);
    const botto = (v: number, d = 0.5) => { T(130, 34, d, 0.75 * v); N(1400, 120, d, 0.6 * v, 0.5, 'lowpass'); N(3500, 600, d * 0.3, 0.25 * v); };
    const note = (f: number[], d: number, v: number, w: OscillatorType = 'triangle', l = 0.3) => f.forEach((q, i) => this.tono(t + i * d, q, q, l, v, w, p));
    switch (n) {
      case 'freccia': N(2600, 900, 0.13, 0.13, 1.5); T(520, 240, 0.07, 0.07, 'triangle'); break;
      case 'punta': N(1900, 500, 0.07, 0.16); T(300, 110, 0.08, 0.14, 'triangle'); break;
      case 'cannone': T(150, 38, 0.32, 0.55); N(2200, 160, 0.3, 0.42, 0.5, 'lowpass'); N(4200, 900, 0.07, 0.2); break;
      case 'getto': N(900, 2600, 0.24, 0.2, 1.2); N(3000, 1200, 0.3, 0.12, 2, 'bandpass', 0.05); break;
      case 'tuffo': N(700, 2600, 0.35, 0.3, 0.7); T(210, 70, 0.22, 0.28); N(3800, 1400, 0.4, 0.12, 1, 'bandpass', 0.12); break;
      case 'scricchiolio': for (let i = 0; i < 7; i++) T(170 + i * 22, 120 + i * 26, 0.09, 0.1, 'sawtooth', i * 0.085); N(500, 260, 0.7, 0.2, 3); break;
      case 'fendente': N(900, 3800, 0.15, 0.17, 1.6); break;
      case 'scudo': T(420, 300, 0.4, 0.13, 'triangle'); T(1180, 1100, 0.45, 0.05, 'triangle'); T(130, 50, 0.2, 0.45); N(3000, 900, 0.09, 0.2); break;
      case 'terra': for (let i = 0; i < 6; i++) N(420 - i * 30, 120, 0.16, 0.3, 0.8, 'lowpass', i * 0.09); T(60, 95, 0.6, 0.4); break;
      case 'ali': for (let i = 0; i < 3; i++) N(700, 300, 0.1, 0.2, 1, 'bandpass', i * 0.11); T(900, 640, 0.13, 0.07, 'sawtooth', 0.1); break;
      case 'magia': note([392, 523, 622, 784], 0.07, 0.08, 'triangle', 0.35); N(500, 2600, 0.5, 0.18, 1.5); break;
      case 'fungo': for (let i = 0; i < 3; i++) T(260 + i * 90, 520 + i * 130, 0.1, 0.16, 'sine', i * 0.08); break;
      case 'schiocco': T(700, 180, 0.09, 0.2, 'triangle'); N(2600, 800, 0.06, 0.18); break;
      case 'spada': N(5200, 2600, 0.12, 0.12, 5); T(1450, 900, 0.14, 0.05, 'square'); T(210, 90, 0.09, 0.18); break;
      case 'martello': T(170, 50, 0.24, 0.5); T(880, 660, 0.35, 0.09, 'triangle'); N(1500, 250, 0.16, 0.3); break;
      case 'masso': T(120, 42, 0.26, 0.5); N(700, 160, 0.2, 0.35, 0.7, 'lowpass'); break;
      case 'fuoco': N(500, 1700, 0.28, 0.2, 0.8); break;
      case 'vampa': N(1900, 260, 0.38, 0.34, 0.6); T(150, 60, 0.25, 0.25); break;
      case 'lancio': N(420, 900, 0.2, 0.16, 1); T(190, 330, 0.12, 0.1, 'triangle'); break;
      case 'scoppio': botto(0.6, 0.38); break;
      case 'botto': botto(1, 0.8); N(180, 60, 1.1, 0.4, 0.5, 'lowpass'); break;
      case 'fischio': T(1500, 260, 1.05, 0.09, 'sawtooth'); N(2200, 500, 1.05, 0.18, 2); break;
      case 'brina': note([1760, 2093, 2637, 3136], 0.06, 0.06, 'sine', 0.4); break;
      case 'gelo': N(6500, 1800, 0.55, 0.26, 2); note([2637, 2093, 3136, 1568], 0.045, 0.07, 'triangle', 0.5); T(240, 80, 0.2, 0.2); break;
      case 'fulmine': N(6000, 700, 0.22, 0.32, 0.7); T(900, 70, 0.16, 0.13, 'sawtooth'); break;
      case 'crepa': for (let i = 0; i < 4; i++) N(1500 - i * 200, 380, 0.07, 0.3, 2, 'bandpass', i * 0.045); T(150, 70, 0.12, 0.2); break;
      case 'crollo': for (let i = 0; i < 9; i++) N(1200 - i * 80, 280, 0.12, 0.28, 1.5, 'bandpass', i * 0.05 + Math.random() * 0.03); T(110, 38, 0.6, 0.55); N(900, 3400, 0.8, 0.26, 0.6, 'bandpass', 0.35); break;
      case 'legno': note([392, 523], 0.09, 0.12, 'triangle', 0.18); break;
      case 'falco': T(2300, 1300, 0.75, 0.14, 'sawtooth'); T(2360, 1240, 0.75, 0.12, 'square'); N(700, 3200, 0.9, 0.35, 0.8); botto(0.5, 0.5); break;
      case 'carica': T(70, 420, 1.15, 0.22, 'sawtooth'); N(250, 4200, 1.15, 0.24, 1.5); note([220, 277, 330, 440, 554, 659], 0.17, 0.07, 'triangle', 0.5); break;
      case 'suprema': botto(1.3, 1.4); T(62, 26, 1.8, 0.8); T(988, 740, 1.6, 0.14, 'triangle'); T(1480, 1110, 1.2, 0.08); N(5000, 300, 1.3, 0.4, 0.5); break;
      case 'torre': botto(1.1, 1.1); for (let i = 0; i < 12; i++) N(900, 200, 0.16, 0.25, 1, 'bandpass', 0.12 + i * 0.075); break;
      case 'eroeMorto': note([523, 415, 330, 247], 0.11, 0.15, 'triangle', 0.4); botto(0.4); break;
      case 'via': N(1500, 380, 0.16, 0.14, 1); T(420, 760, 0.14, 0.06); break;
      case 'passo': T(85, 40, 0.16, 0.3); break;
      case 'tonfo': T(120, 36, 0.32, 0.65); N(700, 140, 0.24, 0.3, 0.6, 'lowpass'); break;
      case 'posa': T(240, 90, 0.11, 0.24); N(1100, 380, 0.09, 0.14); break;
      case 'cura': note([784, 988, 1319], 0.06, 0.06, 'sine', 0.35); break;
      case 'scavo': for (let i = 0; i < 4; i++) N(520 - i * 50, 180, 0.1, 0.22, 0.9, 'lowpass', i * 0.07); T(90, 60, 0.25, 0.2); break;
      case 'onda': N(260, 1500, 0.9, 0.4, 0.6); N(3200, 900, 1.1, 0.16, 0.8, 'bandpass', 0.15); T(75, 48, 0.9, 0.35); break;
      case 'tamburo': T(125, 62, 0.22, 0.26); N(500, 160, 0.08, 0.1, 0.7, 'lowpass'); break;
      case 'spettro': T(620, 330, 0.5, 0.09); T(655, 350, 0.55, 0.07); N(1200, 3400, 0.4, 0.09, 3); break;
      case 'chela': N(2600, 1200, 0.05, 0.25, 3); T(300, 120, 0.14, 0.28, 'triangle'); break;
      case 'baule': N(300, 900, 0.35, 0.2, 2); T(140, 260, 0.4, 0.16, 'triangle'); note([523, 659, 784, 1047, 1319, 1568], 0.07, 0.1, 'triangle', 0.5); break;
      case 'tocco': T(520, 700, 0.06, 0.12, 'triangle'); break;
      case 'carta': N(3200, 1300, 0.08, 0.12, 1); T(440, 660, 0.07, 0.08, 'triangle'); break;
      case 'no': T(190, 140, 0.14, 0.14, 'square'); break;
      case 'monete': for (let i = 0; i < 6; i++) this.tono(t + i * 0.06, 1568 + (i % 2) * 520, 1568 + (i % 2) * 520, 0.18, 0.07, 'triangle', p); break;
      case 'livello': note([523, 659, 784, 1047, 1319], 0.075, 0.13, 'triangle', 0.4); N(3000, 7000, 0.5, 0.08); break;
      case 'pronta': note([659, 880, 1319], 0.08, 0.12, 'triangle', 0.4); break;
      case 'conta': T(880, 880, 0.12, 0.14, 'triangle'); break;
      case 'corno': for (const [f, a] of [[196, 0], [294, 0.22], [392, 0.44]]) { this.tono(t + a, f, f, 0.6, 0.13, 'sawtooth', p, 0.05); this.tono(t + a, f * 1.005, f * 1.005, 0.6, 0.1, 'square', p, 0.05); } break;
      case 'vittoria': [[523, 0], [659, 0.14], [784, 0.28], [1047, 0.42], [784, 0.62], [1047, 0.76]].forEach(([f, a]) => { this.tono(t + a, f, f, 0.55, 0.16, 'sawtooth', p, 0.02); this.tono(t + a, f / 2, f / 2, 0.55, 0.14, 'square', p, 0.02); }); break;
      case 'sconfitta': [[392, 0], [349, 0.26], [311, 0.52], [196, 0.8]].forEach(([f, a]) => this.tono(t + a, f, f * 0.98, 0.7, 0.16, 'sawtooth', p, 0.03)); break;
    }
  }

  suonaBrano(b: Suoni['brano']) { if (this.brano === b) return; this.brano = b; this.battuta = 0; if (this.c) this.prossima = Math.max(this.prossima, this.c.currentTime + 0.05); }
  private suonaMusica() {
    const c = this.c; if (!c || c.state !== 'running' || !this.brano || !this.musica) { if (c) this.prossima = c.currentTime + 0.1; return; }
    const casa = this.brano === 'casa', fretta = this.brano === 'fretta', passo = 60 / (casa ? 92 : fretta ? 148 : 122) / 2;
    while (this.prossima < c.currentTime + 0.2) {
      const t = this.prossima, i = this.battuta++, m = Math.floor(i / 8) % 8, s = i % 8, hz = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
      // re dorico: marcia da campo, con una seconda frase che risponde alla prima
      const basso = [38, 38, 36, 36, 41, 43, 38, 45][m], acc = [[62, 65, 69], [62, 65, 69], [60, 64, 67], [60, 64, 67], [65, 69, 72], [67, 71, 74], [62, 65, 69], [61, 64, 69]][m];
      const mel = [[74, 0, 72, 74, 77, 0, 74, 0], [69, 0, 0, 72, 74, 0, 0, 0], [72, 0, 71, 72, 76, 0, 72, 0], [67, 0, 0, 69, 72, 0, 0, 0], [77, 0, 76, 77, 81, 0, 77, 0], [79, 0, 77, 76, 74, 0, 71, 0], [74, 0, 77, 0, 81, 0, 79, 77], [76, 0, 0, 0, 73, 0, 0, 0]][m][s];
      const giro = Math.floor(i / 64) % 3;
      if (s % 4 === 0 || (!casa && s % 4 === 3)) this.tono(t, hz(basso), hz(basso), passo * 1.8, 0.5, 'triangle', this.mus, 0.01);
      if (casa || s % 2) this.tono(t, hz(acc[s % 3]), hz(acc[s % 3]), casa ? 0.7 : 0.16, casa ? 0.1 : 0.12, 'triangle', this.mus, 0.005);
      if (mel && (giro !== 1 || casa)) { const f = hz(mel); this.tono(t, f, f, passo * 2.4, casa ? 0.11 : 0.15, casa ? 'triangle' : 'square', this.mus, 0.02); if (!casa) this.tono(t, f * 1.004, f * 1.004, passo * 2, 0.07, 'sawtooth', this.mus, 0.02); }
      if (!casa) { if (s % 4 === 0) this.tono(t, 140, 42, 0.2, 0.75, 'sine', this.mus); if (s % 4 === 2) this.soffio(t, 1900, 900, 0.11, 0.35, 0.8, 'bandpass', this.mus); if (fretta || s % 2) this.soffio(t, 7500, 6000, 0.035, 0.12, 1, 'highpass', this.mus); if (m % 4 === 3 && s > 5) this.soffio(t, 1500, 700, 0.1, 0.4, 0.8, 'bandpass', this.mus); }
      this.prossima += passo;
    }
  }
}
