// Effetti sonori sintetizzati con WebAudio: nessun file da scaricare.
import type { SoundId } from './game/combat';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = true;
const last = new Map<string, number>();

export function setSound(on: boolean) {
  enabled = on;
  if (master) master.gain.value = on ? 0.5 : 0;
}

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = enabled ? 0.5 : 0;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
}

function tone(freq: number, dur: number, type: OscillatorType, vol: number, slide = 0, delay = 0) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur: number, vol: number, filter = 1200, delay = 0) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + delay;
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = filter;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

export function play(s: SoundId | 'tap' | 'busta' | 'carta' | 'rara' | 'epica' | 'leggendaria' | 'sconfitta' | 'vittoria') {
  if (!ctx || !enabled) return;
  const now = performance.now();
  const gap = s === 'moneta' ? 45 : s === 'colpo' || s === 'freccia' || s === 'magia' ? 60 : 30;
  if (now - (last.get(s) ?? 0) < gap) return;
  last.set(s, now);
  const v = 0.9 + Math.random() * 0.2;
  switch (s) {
    case 'colpo':
      noise(0.08, 0.35, 900);
      tone(140 * v, 0.08, 'square', 0.08, 0.5);
      break;
    case 'colpo-critico':
      noise(0.12, 0.5, 2200);
      tone(220 * v, 0.12, 'sawtooth', 0.12, 0.4);
      break;
    case 'freccia':
      noise(0.07, 0.18, 3500);
      tone(900 * v, 0.06, 'triangle', 0.05, 0.6);
      break;
    case 'magia':
      tone(520 * v, 0.12, 'sine', 0.08, 1.6);
      break;
    case 'abilita':
      tone(330, 0.15, 'triangle', 0.15, 2);
      tone(660, 0.18, 'sine', 0.08, 1.5, 0.05);
      break;
    case 'suprema':
      tone(196, 0.5, 'sawtooth', 0.12, 2.5);
      tone(392, 0.45, 'triangle', 0.12, 2, 0.06);
      noise(0.4, 0.25, 1800, 0.05);
      break;
    case 'moneta':
      tone(1320 * v, 0.07, 'square', 0.05);
      tone(1760 * v, 0.1, 'square', 0.04, 1, 0.05);
      break;
    case 'cibo':
      tone(523, 0.1, 'sine', 0.12, 1.5);
      tone(784, 0.14, 'sine', 0.1, 1.3, 0.08);
      break;
    case 'forziere':
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, 'triangle', 0.1, 1, i * 0.07));
      break;
    case 'morte-mostro':
      tone(300 * v, 0.2, 'sawtooth', 0.07, 0.3);
      noise(0.15, 0.2, 700);
      break;
    case 'ferito':
      tone(180, 0.12, 'square', 0.08, 0.6);
      break;
    case 'boss':
      tone(65, 1.2, 'sawtooth', 0.2, 0.8);
      tone(98, 1.2, 'sawtooth', 0.12, 0.8, 0.1);
      noise(0.8, 0.25, 400);
      break;
    case 'esplosione':
      noise(0.5, 0.6, 600);
      tone(90, 0.4, 'sine', 0.25, 0.4);
      break;
    case 'scale':
      [392, 494, 587, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.1, 1, i * 0.09));
      break;
    case 'fulmine':
      noise(0.25, 0.5, 5000);
      tone(1400, 0.15, 'sawtooth', 0.06, 0.2);
      break;
    case 'gelo':
      tone(1800, 0.25, 'sine', 0.06, 0.5);
      noise(0.2, 0.15, 6000);
      break;
    case 'tap':
      tone(660, 0.05, 'triangle', 0.06);
      break;
    case 'busta':
      noise(0.35, 0.35, 2500);
      tone(300, 0.3, 'triangle', 0.08, 2.5);
      break;
    case 'carta':
      noise(0.08, 0.2, 4000);
      tone(880, 0.08, 'sine', 0.05, 1.3);
      break;
    case 'rara':
      [659, 880].forEach((f, i) => tone(f, 0.2, 'triangle', 0.1, 1, i * 0.08));
      break;
    case 'epica':
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.25, 'triangle', 0.11, 1, i * 0.08));
      break;
    case 'leggendaria':
      [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, 1, i * 0.09));
      noise(0.8, 0.2, 7000, 0.3);
      break;
    case 'sconfitta':
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, 0.98, i * 0.2));
      break;
    case 'vittoria':
      [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.22, 'square', 0.07, 1, i * 0.11));
      break;
  }
}
