// Suoni sintetizzati al volo con Web Audio: nessun file da scaricare.

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicGain: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
let enabled = true;
let lastPlay: Record<string, number> = {};

export function audioUnlock() {
  if (ctx) { if (ctx.state === 'suspended') void ctx.resume(); return; }
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0;
    musicGain.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    startAmbience();
  } catch {
    ctx = null;
  }
}

export function setSound(on: boolean) {
  enabled = on;
  if (master) master.gain.value = on ? 0.55 : 0;
}
export const soundOn = () => enabled;

function noise(dur: number, freq: number, q: number, vol: number, type: BiquadFilterType = 'bandpass', when = 0, decay = dur) {
  if (!ctx || !master || !noiseBuf) return;
  const t = ctx.currentTime + when;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.playbackRate.value = 0.7 + Math.random() * 0.6;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + decay);
  src.connect(f).connect(g).connect(master);
  src.start(t, Math.random() * 0.5, dur + 0.05);
}

function tone(freq: number, dur: number, vol: number, type: OscillatorType = 'sine', slide = 0, when = 0) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export type Sfx =
  | 'pistol' | 'rifle' | 'shotgun' | 'smg' | 'sniper' | 'swing' | 'hit' | 'flesh' | 'groan' | 'scream'
  | 'step' | 'hammer' | 'pickup' | 'click' | 'empty' | 'reload' | 'boom' | 'hurt' | 'level' | 'door'
  | 'coin' | 'build' | 'radio' | 'alarm' | 'chop' | 'metal' | 'fire' | 'ui' | 'quest' | 'die';

export function sfx(name: Sfx, vol = 1) {
  if (!ctx || !enabled) return;
  const now = performance.now();
  const gap = name === 'smg' || name === 'step' ? 40 : 25;
  if (now - (lastPlay[name] ?? 0) < gap) return;
  lastPlay[name] = now;
  const v = vol;
  switch (name) {
    case 'pistol': noise(0.12, 1800, 0.8, 0.5 * v, 'bandpass', 0, 0.15); tone(160, 0.08, 0.35 * v, 'square', -110); break;
    case 'smg': noise(0.07, 2200, 0.9, 0.35 * v, 'bandpass', 0, 0.08); tone(190, 0.05, 0.2 * v, 'square', -120); break;
    case 'rifle': noise(0.18, 1300, 0.6, 0.55 * v, 'bandpass', 0, 0.2); tone(120, 0.12, 0.4 * v, 'sawtooth', -80); break;
    case 'sniper': noise(0.4, 900, 0.5, 0.7 * v, 'lowpass', 0, 0.45); tone(90, 0.3, 0.5 * v, 'sawtooth', -60); break;
    case 'shotgun': noise(0.3, 700, 0.5, 0.8 * v, 'lowpass', 0, 0.35); tone(80, 0.2, 0.5 * v, 'square', -50); break;
    case 'swing': noise(0.16, 900, 2, 0.25 * v, 'bandpass', 0, 0.16); break;
    case 'hit': noise(0.08, 400, 1, 0.5 * v, 'lowpass'); tone(110, 0.08, 0.3 * v, 'triangle', -60); break;
    case 'flesh': noise(0.1, 600, 1.5, 0.4 * v, 'bandpass'); break;
    case 'groan': tone(70 + Math.random() * 40, 0.6, 0.12 * v, 'sawtooth', -20); tone(140 + Math.random() * 30, 0.5, 0.05 * v, 'square', -40); break;
    case 'scream': tone(700, 0.7, 0.18 * v, 'sawtooth', 500); noise(0.7, 2500, 3, 0.15 * v); break;
    case 'step': noise(0.04, 300, 1, 0.08 * v, 'lowpass'); break;
    case 'hammer': tone(900, 0.05, 0.2 * v, 'square', -500); noise(0.06, 2500, 2, 0.2 * v); break;
    case 'chop': noise(0.09, 700, 1.2, 0.4 * v, 'bandpass'); tone(220, 0.07, 0.2 * v, 'triangle', -120); break;
    case 'metal': tone(1400, 0.2, 0.1 * v, 'triangle', -300); noise(0.08, 3000, 3, 0.2 * v); break;
    case 'pickup': tone(660, 0.07, 0.15 * v, 'square'); tone(990, 0.09, 0.12 * v, 'square', 0, 0.06); break;
    case 'coin': tone(1200, 0.06, 0.12 * v, 'square'); tone(1600, 0.1, 0.1 * v, 'square', 0, 0.05); break;
    case 'click': case 'ui': tone(520, 0.04, 0.1 * v, 'square'); break;
    case 'empty': tone(1800, 0.03, 0.12 * v, 'square'); break;
    case 'reload': noise(0.05, 2000, 4, 0.2 * v); noise(0.05, 1500, 4, 0.25 * v, 'bandpass', 0.18); break;
    case 'boom': noise(0.9, 200, 0.4, 1 * v, 'lowpass', 0, 1); tone(55, 0.7, 0.6 * v, 'sine', -30); break;
    case 'hurt': tone(220, 0.15, 0.25 * v, 'sawtooth', -120); break;
    case 'die': tone(300, 0.6, 0.2 * v, 'sawtooth', -250); break;
    case 'level': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 0.14 * v, 'square', 0, i * 0.09)); break;
    case 'quest': [392, 523, 659].forEach((f, i) => tone(f, 0.22, 0.12 * v, 'triangle', 0, i * 0.1)); break;
    case 'door': noise(0.2, 300, 1, 0.3 * v, 'lowpass'); break;
    case 'build': noise(0.3, 250, 0.8, 0.4 * v, 'lowpass'); tone(140, 0.15, 0.2 * v, 'triangle', -40, 0.05); break;
    case 'radio': noise(0.5, 3000, 0.6, 0.12 * v, 'highpass'); tone(880, 0.08, 0.06 * v, 'sine', 0, 0.2); break;
    case 'alarm': [0, 0.35, 0.7].forEach((w) => tone(620, 0.25, 0.12 * v, 'square', 200, w)); break;
    case 'fire': noise(0.3, 500, 0.5, 0.1 * v, 'lowpass'); break;
  }
}

// Ambiente: vento lento e, di notte, un bordone cupo.
let windSrc: AudioBufferSourceNode | null = null;
let droneOsc: OscillatorNode | null = null;
function startAmbience() {
  if (!ctx || !master || !noiseBuf || !musicGain) return;
  windSrc = ctx.createBufferSource();
  windSrc.buffer = noiseBuf;
  windSrc.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = 380;
  const g = ctx.createGain();
  g.gain.value = 0.045;
  windSrc.connect(f).connect(g).connect(master);
  windSrc.start();
  droneOsc = ctx.createOscillator();
  droneOsc.type = 'sawtooth';
  droneOsc.frequency.value = 55;
  const df = ctx.createBiquadFilter();
  df.type = 'lowpass';
  df.frequency.value = 160;
  droneOsc.connect(df).connect(musicGain);
  droneOsc.start();
}

export function setNightMood(n: number, danger: number) {
  if (!ctx || !musicGain || !droneOsc) return;
  musicGain.gain.setTargetAtTime(0.04 * n + 0.06 * danger, ctx.currentTime, 1.5);
  droneOsc.frequency.setTargetAtTime(danger > 0.5 ? 49 : 55, ctx.currentTime, 2);
}
