// Audio sintetizzato con WebAudio: effetti e musica dark fantasy generati dal codice,
// nessun file da scaricare. Effetti e musica hanno volumi separati e un riverbero
// da cripta in comune.
import type { SoundId } from './game/combat';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let sfx: GainNode | null = null;
let music: GainNode | null = null;
let reverbIn: GainNode | null = null;
let enabled = true;
const last = new Map<string, number>();

const MASTER_VOL = 0.55;
const MUSIC_VOL = 0.32;

let musicVol = 1;
let sfxVol = 1;
/** Volumi separati di musica ed effetti, da 0 a 1 (opzioni). */
export function setVolumes(m: number, s: number) {
  musicVol = m;
  sfxVol = s;
  if (ctx && music) music.gain.setTargetAtTime(MUSIC_VOL * m, ctx.currentTime, 0.05);
  if (ctx && sfx) sfx.gain.setTargetAtTime(s, ctx.currentTime, 0.05);
}

export function setSound(on: boolean) {
  enabled = on;
  if (master && ctx) master.gain.setTargetAtTime(on ? MASTER_VOL : 0, ctx.currentTime, 0.05);
}

/** Risposta all'impulso generata: una cripta di pietra, coda di circa tre secondi. */
function makeImpulse(c: AudioContext, secs: number, decay: number): AudioBuffer {
  const len = Math.floor(c.sampleRate * secs);
  const buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      // prime riflessioni più fitte, poi la coda che si spegne
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * (i < c.sampleRate * 0.02 ? 0.4 : 1);
    }
  }
  return buf;
}

export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = enabled ? MASTER_VOL : 0;
    // un compressore leggero evita che le esplosioni saturino
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.2;
    master.connect(comp).connect(ctx.destination);
    sfx = ctx.createGain();
    sfx.gain.value = sfxVol;
    sfx.connect(master);
    music = ctx.createGain();
    music.gain.value = MUSIC_VOL * musicVol;
    music.connect(master);
    const verb = ctx.createConvolver();
    verb.buffer = makeImpulse(ctx, 3.2, 3);
    reverbIn = ctx.createGain();
    reverbIn.gain.value = 0.9;
    const verbOut = ctx.createGain();
    verbOut.gain.value = 0.55;
    reverbIn.connect(verb).connect(verbOut).connect(master);
    if (wantTrack) startTrack(wantTrack);
  }
  if (ctx.state === 'suspended') void ctx.resume();
}

export function suspendAudio(off: boolean) {
  if (!ctx) return;
  if (off) void ctx.suspend();
  else void ctx.resume();
}

interface VoiceOpts {
  /** quanto mandare nel riverbero (0-1) */
  rev?: number;
  attack?: number;
  /** bus di uscita: effetti (predefinito) o musica */
  bus?: 'sfx' | 'music';
  pan?: number;
  /** filtro passa-basso sul timbro */
  lp?: number;
  detune?: number;
  /** vibrato in Hz di velocità (profondità fissa) */
  vib?: number;
}

function out(o: VoiceOpts): AudioNode | null {
  if (!ctx) return null;
  const dest = o.bus === 'music' ? music : sfx;
  if (!dest) return null;
  if (o.pan) {
    const p = ctx.createStereoPanner();
    p.pan.value = o.pan;
    p.connect(dest);
    if (o.rev && reverbIn) p.connect(sendTo(o.rev));
    return p;
  }
  if (o.rev && reverbIn) {
    const split = ctx.createGain();
    split.connect(dest);
    split.connect(sendTo(o.rev));
    return split;
  }
  return dest;
}

function sendTo(amount: number): AudioNode {
  const g = ctx!.createGain();
  g.gain.value = amount;
  g.connect(reverbIn!);
  return g;
}

/** Un oscillatore con inviluppo; `at` è il tempo assoluto del contesto. */
function voice(at: number, freq: number, dur: number, type: OscillatorType, vol: number, slide = 0, o: VoiceOpts = {}) {
  if (!ctx) return;
  const dest = out(o);
  if (!dest) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  if (o.detune) osc.detune.value = o.detune;
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), at + dur);
  if (o.vib) {
    const lfo = ctx.createOscillator();
    const lg = ctx.createGain();
    lfo.frequency.value = o.vib;
    lg.gain.value = freq * 0.012;
    lfo.connect(lg).connect(osc.frequency);
    lfo.start(at);
    lfo.stop(at + dur + 0.1);
  }
  const atk = o.attack ?? 0.01;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + atk);
  g.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(dur, atk + 0.02));
  let node: AudioNode = osc;
  if (o.lp) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = o.lp;
    node.connect(f);
    node = f;
  }
  node.connect(g).connect(dest);
  osc.start(at);
  osc.stop(at + Math.max(dur, atk) + 0.05);
}

function tone(freq: number, dur: number, type: OscillatorType, vol: number, slide = 0, delay = 0, o: VoiceOpts = {}) {
  if (!ctx) return;
  voice(ctx.currentTime + delay, freq, dur, type, vol, slide, o);
}

let noiseBuf: AudioBuffer | null = null;
function noiseBuffer(): AudioBuffer {
  if (!noiseBuf && ctx) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf!;
}

interface NoiseOpts extends VoiceOpts {
  type?: BiquadFilterType;
  q?: number;
  /** frequenza del filtro alla fine: fruscii che salgono o scendono */
  sweep?: number;
}

function noiseAt(at: number, dur: number, vol: number, filter: number, o: NoiseOpts = {}) {
  if (!ctx) return;
  const dest = out(o);
  if (!dest) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer();
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = o.type ?? 'lowpass';
  f.frequency.setValueAtTime(filter, at);
  if (o.sweep) f.frequency.exponentialRampToValueAtTime(o.sweep, at + dur);
  f.Q.value = o.q ?? 0.8;
  const g = ctx.createGain();
  const atk = o.attack ?? 0.005;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + atk);
  g.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(dur, atk + 0.02));
  src.connect(f).connect(g).connect(dest);
  src.start(at, Math.random() * 1.5);
  src.stop(at + Math.max(dur, atk) + 0.05);
}

function noise(dur: number, vol: number, filter = 1200, delay = 0, o: NoiseOpts = {}) {
  if (!ctx) return;
  noiseAt(ctx.currentTime + delay, dur, vol, filter, o);
}

/** Campana: parziali non armoniche come una campana di bronzo. */
function bell(at: number, f: number, vol: number, dur = 2.5, bus: 'sfx' | 'music' = 'sfx', rev = 0.6) {
  [1, 2.01, 2.76, 5.4, 8.9].forEach((m, i) => voice(at, f * m, dur / (1 + i * 0.6), 'sine', vol / (1 + i * 1.4), 0, { rev, bus, attack: 0.003 }));
}

/** Coro: seghe leggermente stonate filtrate come una vocale "aah". */
function choir(at: number, f: number, dur: number, vol: number, bus: 'sfx' | 'music' = 'sfx', rev = 0.8) {
  for (const d of [-9, 0, 8]) voice(at, f, dur, 'sawtooth', vol, 0, { detune: d, lp: 1100, attack: dur * 0.35, rev, bus, vib: 5 });
}

/** Colpo di tamburo profondo (taiko): sinusoide che cala e un soffio. */
function drum(at: number, f: number, vol: number, bus: 'sfx' | 'music' = 'sfx') {
  voice(at, f, 0.45, 'sine', vol, 0.45, { bus, rev: 0.25 });
  noiseAt(at, 0.12, vol * 0.4, 600, { bus });
}

export type ExtraSound = 'tap' | 'busta' | 'fruscio' | 'strappo' | 'scoppio-busta' | 'volo-carta' | 'atterra-busta' | 'carta' | 'rara' | 'epica' | 'leggendaria' | 'sconfitta' | 'vittoria' | 'arrivo' | 'passo';

export function play(s: SoundId | ExtraSound) {
  if (!ctx || !enabled) return;
  const now = performance.now();
  const gap = s === 'moneta' ? 45 : s === 'colpo' || s === 'freccia' || s === 'magia' || s === 'fendente' ? 60 : s === 'passo' ? 200 : 30;
  if (now - (last.get(s) ?? 0) < gap) return;
  last.set(s, now);
  const v = 0.9 + Math.random() * 0.2;
  const T = ctx.currentTime;
  switch (s) {
    case 'colpo':
      noise(0.07, 0.35, 900);
      tone(130 * v, 0.09, 'square', 0.07, 0.45);
      noise(0.03, 0.15, 3200, 0, { type: 'bandpass', q: 3 });
      break;
    case 'colpo-critico':
      noise(0.14, 0.5, 2400);
      tone(220 * v, 0.14, 'sawtooth', 0.12, 0.35);
      tone(1760 * v, 0.35, 'sine', 0.04, 1, 0.01, { rev: 0.4 });
      break;
    case 'fendente':
      // fruscio della lama che taglia l'aria
      noise(0.16, 0.22, 900 * v, 0, { type: 'bandpass', q: 2.5, sweep: 3800 * v, attack: 0.03 });
      break;
    case 'finale':
      noise(0.28, 0.35, 600, 0, { type: 'bandpass', q: 2, sweep: 4200, attack: 0.05 });
      drum(T + 0.07, 90, 0.4);
      tone(2093, 0.6, 'triangle', 0.035, 1, 0.08, { rev: 0.5 });
      tone(2637, 0.5, 'sine', 0.025, 1, 0.09, { rev: 0.5 });
      break;
    case 'freccia':
      noise(0.09, 0.18, 2500, 0, { type: 'bandpass', q: 1.5, sweep: 6000 });
      tone(900 * v, 0.06, 'triangle', 0.05, 0.6);
      break;
    case 'magia':
      tone(520 * v, 0.14, 'sine', 0.08, 1.6, 0, { rev: 0.3 });
      tone(780 * v, 0.12, 'triangle', 0.03, 1.4, 0.02);
      break;
    case 'abilita':
      tone(330, 0.15, 'triangle', 0.15, 2);
      tone(660, 0.2, 'sine', 0.08, 1.5, 0.05, { rev: 0.4 });
      noise(0.2, 0.12, 1500, 0, { type: 'bandpass', sweep: 5000 });
      break;
    case 'suprema':
      tone(98, 0.8, 'sawtooth', 0.12, 2, 0, { lp: 1600 });
      tone(196, 0.6, 'triangle', 0.12, 2, 0.06);
      noise(0.5, 0.25, 800, 0.05, { sweep: 6000 });
      choir(T + 0.05, 293.66, 1.2, 0.03);
      choir(T + 0.05, 440, 1.2, 0.025);
      break;
    case 'moneta':
      tone(1320 * v, 0.07, 'square', 0.04);
      tone(1760 * v, 0.12, 'square', 0.03, 1, 0.05);
      break;
    case 'cibo':
      tone(523, 0.1, 'sine', 0.12, 1.5);
      tone(784, 0.14, 'sine', 0.1, 1.3, 0.08);
      break;
    case 'forziere':
      noise(0.15, 0.2, 500);
      [523, 622, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.08, 1, 0.1 + i * 0.07, { rev: 0.4 }));
      break;
    case 'morte-mostro':
      tone(300 * v, 0.25, 'sawtooth', 0.06, 0.3, 0, { lp: 1200 });
      noise(0.2, 0.2, 700, 0, { sweep: 150 });
      break;
    case 'ferito':
      tone(180, 0.12, 'square', 0.08, 0.6);
      noise(0.08, 0.2, 1200);
      break;
    case 'boss':
      drum(T, 55, 0.5);
      choir(T, 73.42, 2.2, 0.05);
      choir(T + 0.1, 103.83, 2.2, 0.04);
      noise(1.2, 0.2, 300, 0, { sweep: 1200, attack: 0.6 });
      break;
    case 'ruggito':
      tone(70, 1.1, 'sawtooth', 0.2, 0.7, 0, { lp: 700, vib: 9 });
      tone(105, 1.0, 'sawtooth', 0.12, 0.6, 0.05, { lp: 900, vib: 11 });
      noise(1.0, 0.3, 400, 0, { attack: 0.15, sweep: 160 });
      break;
    case 'esplosione':
      noise(0.6, 0.6, 1800, 0, { sweep: 120 });
      tone(90, 0.5, 'sine', 0.3, 0.35, 0, { rev: 0.3 });
      break;
    case 'scale':
      // l'eroe entra nel cerchio: parte la discesa
      descentSound(T);
      break;
    case 'fulmine':
      noise(0.3, 0.5, 6000, 0, { sweep: 800 });
      tone(1400, 0.15, 'sawtooth', 0.06, 0.2);
      break;
    case 'gelo':
      tone(1800, 0.3, 'sine', 0.05, 0.5, 0, { rev: 0.4 });
      noise(0.25, 0.15, 6000, 0, { type: 'highpass' });
      break;
    case 'morso':
      // schiocco di mascelle
      noise(0.04, 0.35, 2500, 0, { type: 'bandpass', q: 4 });
      noise(0.05, 0.3, 1800, 0.05, { type: 'bandpass', q: 4 });
      tone(160 * v, 0.06, 'square', 0.05, 0.6);
      break;
    case 'ossa':
      // ossa che sbattono: tre clic secchi
      for (let i = 0; i < 3; i++) noise(0.025, 0.28, 2800 + i * 600, i * 0.035 * v, { type: 'bandpass', q: 6 });
      tone(420 * v, 0.05, 'square', 0.03, 0.7);
      break;
    case 'melma':
      tone(110 * v, 0.22, 'sine', 0.2, 2.2, 0, { vib: 18 });
      noise(0.18, 0.18, 500, 0.02, { type: 'bandpass', q: 3, sweep: 200 });
      break;
    case 'ali':
      for (let i = 0; i < 3; i++) noise(0.07, 0.22, 700, i * 0.06, { type: 'bandpass', q: 1.5, sweep: 300 });
      tone(2400 * v, 0.05, 'square', 0.02, 1.3, 0.04);
      break;
    case 'carica':
      // energia che si raccoglie: un fruscio che sale di tono
      noise(0.5, 0.22, 500, 0, { type: 'bandpass', q: 1.2, sweep: 3200, attack: 0.35 });
      tone(180, 0.5, 'sawtooth', 0.04, 3, 0, { rev: 0.3 });
      break;
    case 'tonfo':
      drum(T, 70 * v, 0.45);
      noise(0.2, 0.3, 400);
      break;
    case 'pozione':
      // sorsi e bollicine, poi un rintocco caldo di guarigione
      for (let i = 0; i < 3; i++) tone(240 + i * 60, 0.08, 'sine', 0.1, 2.4, i * 0.09);
      for (let i = 0; i < 6; i++) tone(900 + Math.random() * 900, 0.05, 'sine', 0.035, 1.6, 0.3 + i * 0.04);
      bell(T + 0.32, 659.25, 0.05, 1.4);
      break;
    case 'altare':
      // coro sacro e campana
      choir(T, 293.66, 1.8, 0.035);
      choir(T, 369.99, 1.8, 0.03);
      choir(T, 440, 1.8, 0.03);
      bell(T + 0.05, 587.33, 0.06, 2.8);
      break;
    case 'terme':
      noise(0.6, 0.25, 1400, 0, { type: 'bandpass', q: 0.8, sweep: 400, attack: 0.05 });
      for (let i = 0; i < 8; i++) tone(500 + Math.random() * 700, 0.06, 'sine', 0.04, 1.8, 0.1 + i * 0.07);
      choir(T + 0.2, 349.23, 2, 0.03);
      choir(T + 0.2, 523.25, 2, 0.025);
      break;
    case 'vaso':
      // coccio che si rompe
      noise(0.05, 0.4, 3000, 0, { type: 'highpass' });
      for (let i = 0; i < 4; i++) tone(1800 + Math.random() * 2400, 0.08, 'triangle', 0.035, 1, 0.03 + i * 0.045);
      noise(0.12, 0.2, 800, 0.02);
      break;
    case 'portale':
      noise(1.0, 0.25, 300, 0, { type: 'bandpass', q: 2, sweep: 5000, attack: 0.4, rev: 0.5 });
      tone(220, 1.0, 'sine', 0.08, 4, 0, { rev: 0.6, vib: 7 });
      bell(T + 0.7, 880, 0.04, 2);
      break;
    case 'maledizione':
      // tritono stonato e sussurro
      tone(155.56, 1.4, 'sawtooth', 0.07, 0.94, 0, { lp: 900, attack: 0.2, rev: 0.6 });
      tone(220, 1.4, 'sawtooth', 0.06, 0.94, 0, { lp: 900, attack: 0.2, rev: 0.6 });
      noise(1.2, 0.12, 2500, 0, { type: 'bandpass', q: 5, sweep: 800, attack: 0.3, rev: 0.5 });
      break;
    case 'campana':
      bell(T, 196, 0.12, 3.5);
      break;
    case 'fuoco':
      noise(0.5, 0.3, 900, 0, { attack: 0.08, sweep: 3000 });
      for (let i = 0; i < 6; i++) noise(0.02, 0.2, 4000, 0.05 + Math.random() * 0.4, { type: 'highpass' });
      break;
    case 'passo':
      noise(0.04, 0.05, 350 * v);
      break;
    case 'arrivo':
      arrivalSound(T);
      break;
    case 'tap':
      tone(660, 0.05, 'triangle', 0.06);
      break;
    case 'busta':
      noise(0.35, 0.35, 2500);
      tone(300, 0.3, 'triangle', 0.08, 2.5);
      break;
    case 'fruscio':
      // la plastica della busta che si accartoccia tra le dita
      for (let i = 0; i < 5; i++) noise(0.03 + Math.random() * 0.03, 0.1 + Math.random() * 0.08, 5000 + Math.random() * 3000, i * 0.035 + Math.random() * 0.02, { type: 'highpass' });
      break;
    case 'strappo':
      // lo strappo: tanti piccoli schiocchi che corrono da sinistra a destra, sopra un fruscio che sale
      noise(0.6, 0.22, 1800, 0, { type: 'bandpass', q: 1.5, sweep: 6000, attack: 0.05 });
      for (let i = 0; i < 16; i++) noise(0.012, 0.18 + Math.random() * 0.1, 3500 + i * 220, i * 0.036 + Math.random() * 0.01, { type: 'highpass' });
      break;
    case 'scoppio-busta':
      // soffio d'aria, colpo basso e accordo luminoso che si apre
      noise(0.7, 0.3, 600, 0, { sweep: 6000, attack: 0.02 });
      drum(T, 70, 0.35);
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.7, 'triangle', 0.06, 1, 0.05 + i * 0.05, { rev: 0.6 }));
      noise(1.1, 0.08, 9000, 0.15, { type: 'highpass', attack: 0.2 });
      break;
    case 'volo-carta':
      noise(0.12, 0.12, 2500, 0, { sweep: 700 });
      break;
    case 'atterra-busta':
      drum(T, 110, 0.18);
      noise(0.08, 0.12, 2200);
      break;
    case 'carta':
      noise(0.08, 0.2, 4000);
      tone(880, 0.08, 'sine', 0.05, 1.3);
      break;
    case 'rara':
      [659, 880].forEach((f, i) => tone(f, 0.25, 'triangle', 0.1, 1, i * 0.08, { rev: 0.4 }));
      break;
    case 'epica':
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, 1, i * 0.08, { rev: 0.4 }));
      break;
    case 'leggendaria':
      [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.45, 'triangle', 0.11, 1, i * 0.09, { rev: 0.5 }));
      noise(0.8, 0.2, 7000, 0.3);
      choir(T + 0.4, 523.25, 1.6, 0.03);
      break;
    case 'sconfitta':
      [392, 311, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.12, 0.98, i * 0.22, { rev: 0.5 }));
      bell(T + 0.9, 98, 0.12, 4);
      break;
    case 'vittoria':
      [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.22, 'square', 0.06, 1, i * 0.11, { rev: 0.3 }));
      break;
  }
}

/**
 * Discesa al piano successivo (circa 1,6 secondi):
 * rombo che sale, fruscio di vento risucchiato verso l'alto,
 * campane all'indietro e coro che si apre, poi un colpo profondo.
 */
function descentSound(T: number) {
  // rombo di pietra che sale
  voice(T, 45, 1.5, 'sawtooth', 0.16, 2.2, { lp: 380, attack: 0.5, rev: 0.4 });
  noiseAt(T, 1.4, 0.32, 180, { sweep: 2400, attack: 0.9, rev: 0.5 });
  // vento magico risucchiato in alto
  noiseAt(T + 0.2, 1.2, 0.2, 600, { type: 'bandpass', q: 6, sweep: 7000, attack: 0.9, rev: 0.6 });
  // scintillio di rune in salita (arpeggio minore)
  [293.66, 349.23, 440, 523.25, 587.33, 698.46, 880].forEach((f, i) => voice(T + 0.25 + i * 0.12, f, 0.5, 'triangle', 0.045, 1, { rev: 0.7 }));
  // coro che cresce
  choir(T + 0.1, 146.83, 1.6, 0.03);
  choir(T + 0.1, 220, 1.6, 0.025);
  choir(T + 0.4, 349.23, 1.3, 0.02);
  // colpo profondo quando lo schermo diventa nero
  drum(T + 1.35, 48, 0.55);
  noiseAt(T + 1.35, 0.6, 0.3, 900, { sweep: 90, rev: 0.6 });
}

/** Arrivo nel nuovo piano: rintocco lontano e soffio che si posa. */
function arrivalSound(T: number) {
  bell(T, 146.83, 0.1, 4.5, 'sfx', 0.9);
  bell(T + 0.02, 220, 0.04, 3, 'sfx', 0.9);
  noiseAt(T, 1.2, 0.18, 3000, { sweep: 300, attack: 0.02, rev: 0.6 });
  voice(T + 0.1, 73.42, 1.6, 'sine', 0.12, 1, { attack: 0.2, rev: 0.5 });
}

// ───────────────────────── musica ─────────────────────────

export type Track = 'menu' | 'cripta' | 'boss';

let wantTrack: Track | null = null;
let current: { track: Track; gain: GainNode; drones: OscillatorNode[]; timer: number; nextAt: number; step: number; seed: number } | null = null;

// D minore / frigio: re, mi bemolle, fa, sol, la, si bemolle, do
const D_MINOR = [146.83, 155.56, 174.61, 196, 220, 233.08, 261.63];

interface TrackDef {
  bpm: number;
  /** accordi in note di D_MINOR (indice), un accordo ogni `bars` battiti */
  chords: number[][];
  beats: number;
  drone: number[];
  droneVol: number;
  pad: number;
  bells: number;
  drums: boolean;
  pulse: boolean;
}

const TRACKS: Record<Track, TrackDef> = {
  // menu: coro lento e campane lontane
  menu: { bpm: 56, chords: [[0, 2, 4], [5, 0, 2], [3, 5, 0], [4, 6, 1]], beats: 8, drone: [73.42], droneVol: 0.05, pad: 0.022, bells: 0.35, drums: false, pulse: false },
  // cripta: bordone basso, accordi frigi, gocce di campana e battito sordo
  cripta: { bpm: 66, chords: [[0, 2, 4], [1, 3, 5], [0, 2, 4], [6, 1, 3]], beats: 8, drone: [36.71, 55], droneVol: 0.07, pad: 0.016, bells: 0.22, drums: false, pulse: true },
  // boss: tamburi di guerra, ostinato di bassi e coro con il tritono
  boss: { bpm: 104, chords: [[0, 2, 4], [1, 3, 5], [5, 0, 2], [1, 4, 6]], beats: 8, drone: [36.71], droneVol: 0.08, pad: 0.022, bells: 0.1, drums: true, pulse: false },
};

function rnd(c: NonNullable<typeof current>) {
  c.seed = (c.seed * 1664525 + 1013904223) >>> 0;
  return c.seed / 4294967296;
}

export function playMusic(track: Track | null) {
  wantTrack = track;
  if (!ctx) return;
  if (current?.track === track) return;
  stopTrack();
  if (track) startTrack(track);
}

function stopTrack() {
  if (!ctx || !current) return;
  const c = current;
  current = null;
  window.clearInterval(c.timer);
  const t = ctx.currentTime;
  c.gain.gain.cancelScheduledValues(t);
  c.gain.gain.setValueAtTime(c.gain.gain.value, t);
  c.gain.gain.linearRampToValueAtTime(0.0001, t + 1.2);
  for (const o of c.drones) o.stop(t + 1.3);
  setTimeout(() => c.gain.disconnect(), 1500);
}

function startTrack(track: Track) {
  if (!ctx || !music) return;
  const def = TRACKS[track];
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(1, ctx.currentTime + 2);
  gain.connect(music);
  // bordone continuo con un filtro che "respira"
  const drones: OscillatorNode[] = [];
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 260;
  lp.Q.value = 3;
  const lfo = ctx.createOscillator();
  const lfoG = ctx.createGain();
  lfo.frequency.value = 0.07;
  lfoG.gain.value = 140;
  lfo.connect(lfoG).connect(lp.frequency);
  lfo.start();
  drones.push(lfo);
  const dg = ctx.createGain();
  dg.gain.value = def.droneVol;
  lp.connect(dg).connect(gain);
  if (reverbIn) dg.connect(sendTo(0.4));
  for (const f of def.drone) {
    for (const det of [-6, 6]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.detune.value = det;
      o.connect(lp);
      o.start();
      drones.push(o);
    }
  }
  current = { track, gain, drones, timer: 0, nextAt: ctx.currentTime + 0.1, step: 0, seed: 12345 };
  const c = current;
  // pianificatore con anticipo: programma le note dei prossimi 300 ms
  c.timer = window.setInterval(() => schedule(c, def), 100);
  schedule(c, def);
}

function schedule(c: NonNullable<typeof current>, def: TrackDef) {
  if (!ctx || current !== c) return;
  const beat = 60 / def.bpm;
  while (c.nextAt < ctx.currentTime + 0.3) {
    const at = c.nextAt;
    const step = c.step;
    const bar = Math.floor(step / def.beats);
    const inBar = step % def.beats;
    const chord = def.chords[bar % def.chords.length];
    const voiceOpts = { bus: 'music' as const };
    // accordo del coro all'inizio della battuta
    if (inBar === 0) {
      const len = beat * def.beats * 1.05;
      chord.forEach((n, i) => {
        const f = D_MINOR[n] * (i === 0 ? 1 : 2) * (track(c) === 'menu' ? 1 : 0.5) * 2;
        for (const d of [-8, 7]) voice(at, f, len, 'sawtooth', def.pad, 0, { ...voiceOpts, detune: d, lp: 900, attack: len * 0.4, rev: 0.7, vib: 4.5 });
      });
      // basso sulla fondamentale
      voice(at, D_MINOR[chord[0]] / 2, beat * def.beats, 'triangle', 0.06, 0, { ...voiceOpts, attack: 0.3, lp: 400 });
    }
    // campane: note sparse dell'accordo o della scala, molto riverbero
    if (rnd(c) < def.bells && inBar % 2 === 0) {
      const pick = rnd(c) < 0.7 ? chord[Math.floor(rnd(c) * chord.length)] : Math.floor(rnd(c) * 7);
      const oct = rnd(c) < 0.5 ? 4 : 8;
      bell(at, D_MINOR[pick] * oct * 0.5, 0.025, 3, 'music', 0.9);
    }
    // battito sordo della cripta (come un cuore lontano)
    if (def.pulse && (inBar === 0 || inBar === 1)) {
      voice(at + (inBar === 1 ? -beat * 0.6 : 0), 55, 0.35, 'sine', inBar === 0 ? 0.09 : 0.06, 0.6, voiceOpts);
    }
    // gocce d'acqua che cadono ogni tanto
    if (track(c) === 'cripta' && rnd(c) < 0.06) {
      const f = 1400 + rnd(c) * 1200;
      voice(at + beat * 0.5, f, 0.12, 'sine', 0.02, 1.8, { ...voiceOpts, rev: 0.9 });
    }
    // boss: tamburi di guerra e ostinato
    if (def.drums) {
      if (inBar === 0 || inBar === 3 || inBar === 6) drum(at, inBar === 0 ? 55 : 65, 0.22, 'music');
      if (inBar === 4) noiseAt(at, 0.15, 0.12, 2500, { bus: 'music', type: 'bandpass', q: 1 });
      for (let k = 0; k < 2; k++) {
        const f = D_MINOR[chord[0]] / 2;
        voice(at + k * beat * 0.5, f, beat * 0.4, 'sawtooth', 0.04, 0, { ...voiceOpts, lp: 600 });
      }
      if (inBar === 0 && bar % 2 === 1) choir(at, D_MINOR[0] * 2 * 1.4142, beat * 4, 0.012, 'music', 0.7);
    }
    c.nextAt += beat;
    c.step++;
  }
}

function track(c: NonNullable<typeof current>): Track {
  return c.track;
}
