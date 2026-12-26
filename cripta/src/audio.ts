// Audio sintetizzato con WebAudio: effetti e musica dark fantasy generati dal codice,
// nessun file da scaricare. Effetti e musica hanno volumi separati e un riverbero
// da cripta in comune.
import type { SoundId } from './game/combat';
import type { SeasonId } from './game/calendar';
import { STRATI, type Brano, type Mix, type Strato } from './game/musica';

let ctx: BaseAudioContext | null = null;
let master: GainNode | null = null;
let sfx: GainNode | null = null;
let music: GainNode | null = null;
let reverbIn: GainNode | null = null;
/** mandate al riverbero, una per cursore: a musica spenta non resta nemmeno la sua eco */
let sfxWet: GainNode | null = null;
/** cursore degli effetti, dopo il compressore che avvicina i colpi leggeri alle esplosioni */
let sfxCursore: GainNode | null = null;
let ambBus: GainNode | null = null;
let musicWet: GainNode | null = null;
/** catena della musica: filtro (vita bassa) → abbassamento sotto i suoni importanti → cursore */
let musicFiltro: BiquadFilterNode | null = null;
let musicSotto: GainNode | null = null;
let enabled = true;
const last = new Map<string, number>();

const MASTER_VOL = 0.55;
// misurato: con 0,32 la musica stava a -44 LUFS, sotto il rumore di una stanza; così l'esplorazione sta attorno a -21,
// la battaglia a -19 e il picco non supera -1 dB (big/b10/audio.mjs)
const MUSIC_VOL = 3.6;
const MUSIC_WET = 4.7;
// gli effetti salgono insieme alla musica: quelli piano del tutto, quelli forti meno (vedi `sfxCursore`)
const SFX_SPINTA = 2.5;
const SFX_WET = 1.9;
/** fruscii continui (pioggia, vento, acqua): per conto loro, sennò il compressore abbasserebbe i colpi quando piove */
const AMB_SPINTA = 3.4;

let musicVol = 1;
let sfxVol = 1;
/** Volumi separati di musica ed effetti, da 0 a 1 (opzioni). */
export function setVolumes(m: number, s: number) {
  musicVol = m;
  sfxVol = s;
  volumeMusica(0.05);
  if (!ctx) return;
  sfxCursore?.gain.setTargetAtTime(SFX_SPINTA * s, ctx.currentTime, 0.05);
  ambBus?.gain.setTargetAtTime(AMB_SPINTA * s, ctx.currentTime, 0.05);
  sfxWet?.gain.setTargetAtTime(SFX_WET * s, ctx.currentTime, 0.05);
}

/** Il volume della musica: cursore delle opzioni per l'abbassamento della panchina (non si pestano i piedi). */
function volumeMusica(tc: number) {
  if (!ctx) return;
  const v = musicVol * duck;
  music?.gain.setTargetAtTime(MUSIC_VOL * v, ctx.currentTime, tc);
  musicWet?.gain.setTargetAtTime(MUSIC_WET * v, ctx.currentTime, tc);
}

export function setSound(on: boolean) {
  enabled = on;
  if (master && ctx) master.gain.setTargetAtTime(on ? MASTER_VOL : 0, ctx.currentTime, 0.05);
}

/** Risposta all'impulso generata: una cripta di pietra, coda di circa tre secondi. */
function makeImpulse(c: BaseAudioContext, secs: number, decay: number): AudioBuffer {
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
    monta(new AC());
  }
  const vero = ctx as unknown as AudioContext;
  if (vero.state === 'suspended') void vero.resume();
}

/** Costruisce il banco del suono: due cursori, riverbero in comune, compressore e un tetto finale. */
function monta(c: BaseAudioContext) {
  ctx = c;
  noiseBuf = null;
  master = ctx.createGain();
  master.gain.value = enabled ? MASTER_VOL : 0;
  // un compressore leggero evita che le esplosioni saturino
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 4;
  comp.attack.value = 0.004;
  comp.release.value = 0.2;
  // e un tetto: nemmeno dieci colpi insieme arrivano a distorcere
  const tetto = ctx.createDynamicsCompressor();
  tetto.threshold.value = -4;
  tetto.knee.value = 2;
  tetto.ratio.value = 20;
  tetto.attack.value = 0.001;
  tetto.release.value = 0.12;
  const fine = ctx.createGain();
  fine.gain.value = 0.78;
  master.connect(comp).connect(tetto).connect(fine).connect(ctx.destination);
  sfx = ctx.createGain();
  const stringi = ctx.createDynamicsCompressor();
  stringi.threshold.value = -40;
  stringi.knee.value = 12;
  stringi.ratio.value = 4;
  stringi.attack.value = 0.003;
  stringi.release.value = 0.14;
  sfxCursore = ctx.createGain();
  sfxCursore.gain.value = SFX_SPINTA * sfxVol;
  sfx.connect(stringi).connect(sfxCursore).connect(master);
  ambBus = ctx.createGain();
  ambBus.gain.value = AMB_SPINTA * sfxVol;
  ambBus.connect(master);
  music = ctx.createGain();
  music.gain.value = MUSIC_VOL * musicVol * duck;
  music.connect(master);
  musicFiltro = ctx.createBiquadFilter();
  musicFiltro.type = 'lowpass';
  musicFiltro.frequency.value = 18000;
  musicFiltro.Q.value = 0.3;
  musicSotto = ctx.createGain();
  musicFiltro.connect(musicSotto).connect(music);
  const verb = ctx.createConvolver();
  verb.buffer = makeImpulse(ctx, 3.2, 3);
  reverbIn = ctx.createGain();
  reverbIn.gain.value = 0.9;
  const verbOut = ctx.createGain();
  verbOut.gain.value = 0.55;
  reverbIn.connect(verb).connect(verbOut).connect(master);
  sfxWet = ctx.createGain();
  sfxWet.gain.value = SFX_WET * sfxVol;
  sfxWet.connect(reverbIn);
  musicWet = ctx.createGain();
  musicWet.gain.value = MUSIC_WET * musicVol * duck;
  musicWet.connect(reverbIn);
  if (wantTrack) startTrack(wantTrack, ctx.currentTime + 0.1);
  if (ambWant) startAmbience();
}

export function suspendAudio(off: boolean) {
  if (!ctx) return;
  if (off) void (ctx as AudioContext).suspend();
  else void (ctx as AudioContext).resume();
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
  /** strato della musica in cui suona (al posto del bus) */
  to?: Canale;
}

/** Le due uscite di uno strato: suono diretto e mandata al riverbero. */
interface Canale {
  dry: GainNode;
  wet: GainNode;
}

/** Uscita di una nota, coi nodi creati apposta per lei (in `usa`): si staccano quando finisce. */
function out(o: VoiceOpts, usa: AudioNode[]): AudioNode | null {
  if (!ctx) return null;
  const dest = o.to ? o.to.dry : o.bus === 'music' ? musicFiltro : sfx;
  const wet = o.to ? o.to.wet : o.bus === 'music' ? musicWet : sfxWet;
  if (!dest) return null;
  let testa: AudioNode = dest;
  if (o.pan || (o.rev && wet)) {
    if (o.pan) {
      const p = ctx.createStereoPanner();
      p.pan.value = o.pan;
      testa = p;
    } else testa = ctx.createGain();
    testa.connect(dest);
    usa.push(testa);
  }
  if (o.rev && wet) {
    const g = ctx.createGain();
    g.gain.value = o.rev;
    testa.connect(g);
    g.connect(wet);
    usa.push(g);
  }
  return testa;
}

/** note che stanno suonando adesso (per i controlli: a musica ferma torna a zero) */
let vive = 0;
export const vociVive = () => vive;
/** Alla fine della nota si staccano tutti i suoi nodi: non se ne accumulano mai. */
function pulisci(src: AudioScheduledSourceNode, usa: AudioNode[]) {
  vive++;
  src.onended = () => {
    vive--;
    src.disconnect();
    for (const n of usa) n.disconnect();
  };
}

/** Un oscillatore con inviluppo; `at` è il tempo assoluto del contesto. */
function voice(at: number, freq: number, dur: number, type: OscillatorType, vol: number, slide = 0, o: VoiceOpts = {}) {
  if (!ctx) return;
  const usa: AudioNode[] = [];
  const dest = out(o, usa);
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
    lfo.stop(at + dur + 0.05);
    usa.push(lfo, lg);
  }
  const atk = o.attack ?? 0.01;
  // muta fin da prima di partire: sennò il primo campione passa a tutto volume e schiocca
  g.gain.value = 0;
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
    usa.push(f);
  }
  node.connect(g).connect(dest);
  usa.push(g);
  pulisci(osc, usa);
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
  const usa: AudioNode[] = [];
  const dest = out(o, usa);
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
  // muta fin da prima di partire: sennò il primo campione passa a tutto volume e schiocca
  g.gain.value = 0;
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + atk);
  g.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(dur, atk + 0.02));
  src.connect(f).connect(g).connect(dest);
  usa.push(f, g);
  pulisci(src, usa);
  src.start(at, Math.random() * 1.5);
  src.stop(at + Math.max(dur, atk) + 0.05);
}

function noise(dur: number, vol: number, filter = 1200, delay = 0, o: NoiseOpts = {}) {
  if (!ctx) return;
  noiseAt(ctx.currentTime + delay, dur, vol, filter, o);
}

/** Campana: parziali non armoniche come una campana di bronzo. */
function bell(at: number, f: number, vol: number, dur = 2.5, bus: 'sfx' | 'music' = 'sfx', rev = 0.6, to?: Canale) {
  // le parziali oltre il limite dell'udito non si suonano (sono solo peso)
  [1, 2.01, 2.76, 5.4, 8.9].forEach((m, i) => f * m < 9000 && voice(at, f * m, dur / (1 + i * 0.6), 'sine', vol / (1 + i * 1.4), 0, { rev, bus, to, attack: 0.003 }));
}

/** Coro: seghe leggermente stonate filtrate come una vocale "aah". */
function choir(at: number, f: number, dur: number, vol: number, bus: 'sfx' | 'music' = 'sfx', rev = 0.8, to?: Canale) {
  for (const d of [-9, 0, 8]) voice(at, f, dur, 'sawtooth', vol, 0, { detune: d, lp: 1100, attack: dur * 0.35, rev, bus, to, vib: 5 });
}

/** Colpo di tamburo profondo (taiko): sinusoide che cala e un soffio. */
function drum(at: number, f: number, vol: number, bus: 'sfx' | 'music' = 'sfx', to?: Canale) {
  voice(at, f, 0.45, 'sine', vol, 0.45, { bus, to, rev: 0.25 });
  noiseAt(at, 0.12, vol * 0.4, 600, { bus, to });
}

export type ExtraSound = 'tap' | 'busta' | 'fruscio' | 'strappo' | 'scoppio-busta' | 'volo-carta' | 'atterra-busta' | 'carta' | 'rara' | 'epica' | 'leggendaria' | 'sconfitta' | 'vittoria' | 'arrivo' | 'passo' | 'tuono' | 'viaggio' | 'abbocca' | 'pescato' | 'scappato' | 'lancio-lenza' | 'evento' | 'pietra' | 'equip' | 'trofeo' | MiniSound;

/** Suoni dei giochi della locanda e del mercatino. */
export type MiniSound = 'dardo' | 'dadi' | 'mazzo' | 'sforzo' | 'glu' | 'rovescio' | 'affare' | 'runa';

/** Suoni importanti: di quanto si abbassa la musica e per quanti secondi. */
const SOTTO: Partial<Record<SoundId | ExtraSound, [number, number]>> = {
  suprema: [0.45, 1.1], boss: [0.4, 1.6], ruggito: [0.45, 1], tuono: [0.65, 1.4], sconfitta: [0.15, 3], vittoria: [0.4, 1.1], leggendaria: [0.4, 1.8], epica: [0.55, 0.9],
  viaggio: [0.45, 1.6], evento: [0.55, 1.4], trofeo: [0.5, 1.4], scale: [0.4, 1.8], portale: [0.5, 1.2], esecuzione: [0.6, 0.6], altare: [0.5, 1.4],
};
let sottoFino = 0;
/** Abbassa la musica sotto un suono importante e la riporta su piano (il cursore non si tocca). */
function sottoVoce(k: number, secs: number) {
  if (!ctx || !musicSotto) return;
  const t = ctx.currentTime;
  // un altro suono la sta già tenendo più giù: si allunga e basta
  sottoFino = Math.max(sottoFino, t + secs);
  const g = musicSotto.gain;
  g.cancelScheduledValues(t);
  g.setTargetAtTime(Math.min(k, g.value), t, 0.035);
  g.setTargetAtTime(1, sottoFino, 0.45);
}

export function play(s: SoundId | ExtraSound) {
  if (!ctx || !enabled) return;
  const now = performance.now();
  const gap = s === 'moneta' ? 45 : s === 'colpo' || s === 'freccia' || s === 'magia' || s === 'fendente' || s === 'pizzico' || s === 'goccia' || s === 'vento' || s === 'scintilla' || s === 'ingranaggio' || s === 'pentola' ? 60 : s === 'passo' ? 200 : 30;
  if (now - (last.get(s) ?? 0) < gap) return;
  last.set(s, now);
  // i suoni che contano passano davanti alla musica
  const giu = SOTTO[s];
  if (giu) sottoVoce(giu[0], giu[1]);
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
    // timbri dell'attacco base dei singoli eroi (basicatk.ts)
    case 'pentola':
      // padellata: un clang metallico che rimbomba
      tone(310 * v, 0.5, 'triangle', 0.09, 0.97, 0, { rev: 0.35 });
      tone(737 * v, 0.35, 'sine', 0.05, 0.98, 0, { rev: 0.35 });
      noise(0.05, 0.3, 2600, 0, { type: 'bandpass', q: 3 });
      break;
    case 'goccia':
      // schizzo d'acqua: un plop che sale e qualche goccia
      tone(260 * v, 0.12, 'sine', 0.1, 3, 0, { rev: 0.2 });
      noise(0.14, 0.18, 1800, 0.02, { type: 'bandpass', q: 1.2, sweep: 600 });
      tone(1500 * v, 0.04, 'sine', 0.03, 1.5, 0.08);
      break;
    case 'pizzico':
      // corda pizzicata: nota breve e brillante
      tone(659.25 * v, 0.28, 'triangle', 0.07, 1, 0, { rev: 0.4 });
      tone(1318.5 * v, 0.18, 'sine', 0.025, 1, 0.005, { rev: 0.4 });
      break;
    case 'capriola':
      // fruscio veloce di stoffa e un tonfo leggero all'atterraggio
      noise(0.16, 0.22, 900 * v, 0, { type: 'bandpass', q: 1.2, sweep: 3200, attack: 0.02 });
      noise(0.06, 0.18, 260, 0.26);
      break;
    case 'barcolla':
      // colpo sordo e un gemito metallico che cala
      tone(180 * v, 0.25, 'triangle', 0.1, 0.5);
      tone(520 * v, 0.3, 'sawtooth', 0.03, 0.45, 0.02);
      noise(0.08, 0.2, 700);
      break;
    case 'esecuzione':
      // fendente che fischia, impatto pesante e coda che risuona
      noise(0.1, 0.35, 1600 * v, 0, { type: 'bandpass', q: 2, sweep: 6000, attack: 0.01 });
      tone(90 * v, 0.4, 'square', 0.14, 0.3, 0.08);
      noise(0.25, 0.45, 500, 0.08);
      tone(880 * v, 0.6, 'sine', 0.05, 1, 0.1, { rev: 0.5 });
      break;
    case 'vento':
      // folata: fruscio che sale e scende
      noise(0.22, 0.24, 500 * v, 0, { type: 'bandpass', q: 1.6, sweep: 2600 * v, attack: 0.05 });
      break;
    case 'ingranaggio':
      // clic di ruote dentate e uno sfrigolio di vapore
      for (let i = 0; i < 3; i++) noise(0.02, 0.22, 3400 - i * 500, i * 0.03, { type: 'bandpass', q: 5 });
      noise(0.16, 0.08, 5000, 0.05, { type: 'highpass' });
      break;
    case 'scintilla':
      // lama che scivola fuori dal fodero con una piccola scarica
      noise(0.12, 0.2, 1800 * v, 0, { type: 'bandpass', q: 3, sweep: 7000, attack: 0.02 });
      tone(2200 * v, 0.07, 'sawtooth', 0.025, 0.4, 0.03);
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
    case 'sedia':
      // scricchiolio di legno quando ci si siede
      tone(150, 0.12, 'sawtooth', 0.035, 0.7);
      tone(210, 0.08, 'square', 0.02, 0.8, 0.07);
      noise(0.06, 0.06, 500);
      break;
    case 'freccette':
      // tre freccette che si piantano nel sughero: toc, toc, toc
      for (let i = 0; i < 3; i++) {
        noise(0.03, 0.12, 1800, i * 0.22, { type: 'highpass' });
        tone(420 + i * 30, 0.05, 'triangle', 0.05, 0.6, i * 0.22);
      }
      break;
    case 'fischio': {
      // Pippo la calopsite: un motivetto fischiato che sale e scende, ogni volta un po' diverso
      const notes = [1760, 2093, 2349, 2637, 2093, 1976, 2637, 3136];
      let at = 0;
      const n = 4 + Math.floor(Math.random() * 4);
      for (let i = 0; i < n; i++) {
        const f = notes[Math.floor(Math.random() * notes.length)];
        const d = 0.08 + Math.random() * 0.14;
        tone(f, d, 'sine', 0.05, Math.random() < 0.4 ? 1.25 : 1, at);
        at += d + 0.03;
      }
      // il classico fischio finale che sale
      tone(1900, 0.32, 'sine', 0.05, 1.6, at + 0.05);
      break;
    }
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
    case 'tuono':
      // tuono: schiocco secco, poi un rombo basso che rotola lontano
      noiseAt(T, 0.25, 0.35, 3500, { sweep: 400, rev: 0.6 });
      noiseAt(T + 0.05, 3.2, 0.4, 260, { sweep: 60, attack: 0.15, rev: 0.8 });
      voice(T + 0.1, 48, 2.6, 'sine', 0.18, 0.6, { attack: 0.2, rev: 0.7 });
      break;
    case 'viaggio':
      // teletrasporto: rune che salgono, risucchio d'aria, campana e un tonfo di luce
      [293.66, 369.99, 440, 587.33, 739.99, 880, 1174.66].forEach((f, i) => voice(T + i * 0.08, f, 0.6, 'triangle', 0.05, 1, { rev: 0.8 }));
      noiseAt(T, 1.1, 0.25, 400, { type: 'bandpass', q: 4, sweep: 6000, attack: 0.7, rev: 0.6 });
      bell(T + 0.9, 587.33, 0.08, 3);
      voice(T + 1.0, 60, 0.8, 'sine', 0.2, 0.5, { rev: 0.5 });
      break;
    case 'pietra':
      // pietra del viaggio attivata: accordo cristallino che si apre
      [587.33, 739.99, 880, 1174.66].forEach((f, i) => bell(T + i * 0.12, f, 0.05, 2.5));
      choir(T + 0.2, 293.66, 1.6, 0.03);
      break;
    case 'lancio-lenza':
      noiseAt(T, 0.35, 0.12, 2000, { type: 'bandpass', q: 2, sweep: 600 });
      voice(T + 0.38, 900, 0.12, 'sine', 0.06, 0.4, { rev: 0.4 });
      noiseAt(T + 0.4, 0.4, 0.1, 1200, { sweep: 300, rev: 0.4 });
      break;
    case 'abbocca':
      // il galleggiante va sotto: plop e mulinello che fischia
      voice(T, 420, 0.1, 'sine', 0.12, 0.3, { rev: 0.3 });
      noiseAt(T, 0.25, 0.14, 1400, { sweep: 300 });
      for (let i = 0; i < 6; i++) voice(T + 0.1 + i * 0.04, 2200 + i * 150, 0.03, 'square', 0.02, 1);
      break;
    case 'pescato':
      noiseAt(T, 0.5, 0.2, 1800, { sweep: 500, rev: 0.4 });
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.18, 'triangle', 0.07, 1, 0.15 + i * 0.08, { rev: 0.4 }));
      break;
    case 'scappato':
      noiseAt(T, 0.3, 0.12, 900, { sweep: 300 });
      [392, 330, 262].forEach((f, i) => tone(f, 0.16, 'triangle', 0.06, 0.98, i * 0.1, { rev: 0.3 }));
      break;
    case 'evento':
      // un corno lontano: qualcosa succede nei dintorni
      voice(T, 196, 0.9, 'sawtooth', 0.05, 1, { lp: 900, attack: 0.08, rev: 0.7, vib: 5 });
      voice(T + 0.5, 261.63, 1.2, 'sawtooth', 0.05, 1, { lp: 900, attack: 0.08, rev: 0.7, vib: 5 });
      drum(T, 70, 0.15);
      break;
    case 'equip':
      noiseAt(T, 0.12, 0.12, 3000, { type: 'bandpass', q: 3 });
      voice(T + 0.05, 880, 0.15, 'triangle', 0.05, 1.2, { rev: 0.3 });
      voice(T + 0.08, 220, 0.2, 'square', 0.04, 0.8, { lp: 900 });
      break;
    case 'trofeo':
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => bell(T + i * 0.1, f, 0.05, 2));
      choir(T + 0.3, 523.25, 1.6, 0.03);
      break;
    // ── giochi della locanda e mercatino ──
    case 'dardo':
      // fruscio in volo e la punta che si pianta nel sughero
      noiseAt(T, 0.16, 0.08, 2600, { type: 'bandpass', q: 2, sweep: 900 });
      noiseAt(T + 0.17, 0.035, 0.22, 1600, { type: 'highpass' });
      voice(T + 0.17, 380 * v, 0.07, 'triangle', 0.07, 0.55);
      voice(T + 0.18, 1200, 0.12, 'sine', 0.015, 0.9, { rev: 0.2 });
      break;
    case 'dadi':
      // dadi che rotolano nel bicchiere di cuoio e battono sul tavolo
      noiseAt(T, 0.35, 0.06, 900, { type: 'bandpass', q: 1.5 });
      for (let i = 0; i < 7; i++) {
        const at = T + 0.08 + i * (0.05 + Math.random() * 0.05);
        noiseAt(at, 0.02, 0.14 / (1 + i * 0.25), 2400 + Math.random() * 1500, { type: 'bandpass', q: 4 });
        voice(at, 700 + Math.random() * 600, 0.03, 'square', 0.015, 0.8);
      }
      break;
    case 'mazzo':
      for (let i = 0; i < 8; i++) noiseAt(T + i * 0.035, 0.03, 0.07, 3000 + i * 120, { type: 'highpass' });
      break;
    case 'sforzo':
      // legno del tavolo che scricchiola e un grugnito
      voice(T, 95 * v, 0.35, 'sawtooth', 0.05, 0.85, { lp: 500 });
      voice(T + 0.05, 140, 0.25, 'square', 0.02, 0.7, { lp: 700 });
      noiseAt(T, 0.2, 0.05, 400);
      break;
    case 'glu':
      // tre sorsi: bolle che salgono
      for (let i = 0; i < 3; i++) {
        voice(T + i * 0.16, 180 + i * 20, 0.1, 'sine', 0.09, 1.9);
        noiseAt(T + i * 0.16, 0.06, 0.05, 600);
      }
      break;
    case 'rovescio':
      // boccale che si rovescia: schizzo e tonfo di legno
      noiseAt(T, 0.5, 0.2, 2200, { sweep: 400 });
      voice(T + 0.1, 120, 0.3, 'sine', 0.12, 0.5);
      break;
    case 'affare':
      // stretta di mano e monete che cadono nella borsa
      [1318.5, 1567.98, 1975.5, 2349.3].forEach((f, i) => voice(T + i * 0.06, f, 0.12, 'triangle', 0.05, 1, { rev: 0.3 }));
      noiseAt(T + 0.05, 0.25, 0.06, 5000, { type: 'highpass' });
      break;
    case 'runa':
      // la runa del braccio di ferro si accende
      voice(T, 880, 0.25, 'sine', 0.06, 1.5, { rev: 0.5 });
      voice(T, 1320, 0.2, 'triangle', 0.03, 1.4, { rev: 0.5 });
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
//
// Ogni zona ha il suo brano, generato al volo: una scala (modo), un giro di accordi, il tempo e una
// manciata di "strumenti" sintetizzati (coro, liuto pizzicato, flauto, campane, tamburi, versi della
// natura). Tutto passa dal bus della musica, così il cursore del volume vale per ogni brano.
// Cambiando zona il vecchio brano sfuma in 1,2 s mentre il nuovo entra in 2 s.

export type Track = Brano;

interface Esecuzione {
  track: Track;
  /** entrata e uscita del brano intero */
  gain: GainNode;
  wet: GainNode;
  strati: Record<Strato, Canale & { v: number; da?: number; ini?: number; fino?: number }>;
  drones: OscillatorNode[];
  timer: number;
  nextAt: number;
  step: number;
  seed: number;
  melody: number;
  /** secondi per battito */
  beat: number;
}

let wantTrack: Track | null = null;
let current: Esecuzione | null = null;
const CALMA: Mix = { base: 1, melodia: 1, natura: 1, ritmo: 1, tensione: 0, lotta: 0, furia: 0, notte: 0, stagione: 0 };
/** quanto si deve sentire ogni strato: i cambi si applicano alla prossima battuta */
let mixVoluto: Mix = { ...CALMA };
let stagioneMus: SeasonId = 'primavera';
/** di notte i brani all'aperto si fanno più radi e arrivano i grilli */
let nightMode = false;

// modi in semitoni dalla tonica
const AEOLIO = [0, 2, 3, 5, 7, 8, 10];
const FRIGIO = [0, 1, 3, 5, 7, 8, 10];
const DORICO = [0, 2, 3, 5, 7, 9, 10];
const IONICO = [0, 2, 4, 5, 7, 9, 11];
const LIDIO = [0, 2, 4, 6, 7, 9, 11];
const HIJAZ = [0, 1, 4, 5, 7, 8, 10];
const ARMONICA = [0, 2, 3, 5, 7, 8, 11];

interface TrackDef {
  bpm: number;
  /** tonica in Hz (ottava del coro) e modo */
  root: number;
  mode: number[];
  /** accordi in gradi della scala (0 = tonica), uno ogni battuta */
  chords: number[][];
  beats: number;
  drone: number[];
  droneVol: number;
  /** volume del coro (0 = niente) e suo timbro */
  pad: number;
  padWave?: OscillatorType;
  /** probabilità di una campana a ogni battito pari */
  bells: number;
  /** tamburi: guerra (boss), cornice (dune), mano (prati/villaggio) */
  drums?: 'guerra' | 'cornice' | 'mano';
  /** battito sordo come un cuore lontano */
  pulse?: boolean;
  /** arpeggio pizzicato: volume e note per battito */
  arp?: number;
  arpPer?: number;
  arpWave?: OscillatorType;
  /** melodia di flauto generata sulla scala */
  flute?: number;
  /** carillon (casa) */
  musicBox?: boolean;
  /** suoni d'ambiente */
  drips?: boolean;
  birds?: boolean;
  frogs?: boolean;
  wind?: boolean;
  sparkle?: boolean;
  /** ostinato di bassi (boss, cenere) */
  ostinato?: number;
}

const TRACKS: Record<Track, TrackDef> = {
  // menu: coro lento e campane lontane
  menu: { bpm: 56, root: 146.83, mode: AEOLIO, chords: [[0, 2, 4], [5, 0, 2], [3, 5, 0], [4, 6, 1]], beats: 8, drone: [73.42], droneVol: 0.05, pad: 0.022, bells: 0.35 },
  // cripta (edifici): bordone basso, accordi frigi, gocce e battito sordo
  cripta: { bpm: 66, root: 146.83, mode: FRIGIO, chords: [[0, 2, 4], [1, 3, 5], [0, 2, 4], [6, 1, 3]], beats: 8, drone: [36.71, 55], droneVol: 0.07, pad: 0.016, bells: 0.22, pulse: true, drips: true },
  // boss: tamburi di guerra, ostinato di bassi e coro con il tritono
  boss: { bpm: 104, root: 146.83, mode: ARMONICA, chords: [[0, 2, 4], [1, 3, 5], [5, 0, 2], [1, 4, 6]], beats: 8, drone: [36.71], droneVol: 0.08, pad: 0.022, bells: 0.1, drums: 'guerra', ostinato: 0.045 },
  // villaggio: sol maggiore, liuto che arpeggia, flauto allegro e tamburello
  villaggio: { bpm: 88, root: 196, mode: IONICO, chords: [[0, 2, 4], [3, 5, 0], [4, 6, 1], [0, 2, 4], [5, 0, 2], [3, 5, 0], [1, 3, 5], [4, 6, 1]], beats: 4, drone: [98], droneVol: 0.025, pad: 0.008, padWave: 'triangle', bells: 0.05, drums: 'mano', arp: 0.05, arpPer: 2, arpWave: 'triangle', flute: 0.035, birds: true },
  // prati: re dorico, aperto e in cammino
  prati: { bpm: 78, root: 146.83, mode: DORICO, chords: [[0, 2, 4], [6, 1, 3], [3, 5, 0], [4, 6, 1]], beats: 8, drone: [73.42], droneVol: 0.035, pad: 0.012, bells: 0.08, drums: 'mano', arp: 0.04, arpPer: 1, arpWave: 'triangle', flute: 0.03, birds: true, wind: true },
  // bosco: mi eolio, flauto lontano nella nebbia, uccelli e vento fra i rami
  bosco: { bpm: 64, root: 164.81, mode: AEOLIO, chords: [[0, 2, 4], [5, 0, 2], [6, 1, 3], [0, 2, 4], [3, 5, 0], [4, 6, 1]], beats: 8, drone: [41.2, 82.41], droneVol: 0.05, pad: 0.014, bells: 0.12, arp: 0.03, arpPer: 1, flute: 0.032, birds: true, wind: true },
  // palude: do frigio, bordone che ondeggia, gocce e rane
  palude: { bpm: 56, root: 130.81, mode: FRIGIO, chords: [[0, 2, 4], [1, 3, 5], [6, 1, 3], [0, 2, 4]], beats: 8, drone: [32.7, 49], droneVol: 0.07, pad: 0.013, padWave: 'triangle', bells: 0.06, drips: true, frogs: true },
  // cimitero: re minore armonico, campane funebri e battito
  cimitero: { bpm: 60, root: 146.83, mode: ARMONICA, chords: [[0, 2, 4], [3, 5, 0], [4, 6, 1], [0, 2, 4], [5, 0, 2], [4, 6, 1]], beats: 8, drone: [36.71, 55], droneVol: 0.065, pad: 0.018, bells: 0.4, pulse: true, wind: true },
  // picchi di cenere: la frigio, ostinato di bassi e tamburi che rimbombano
  cenere: { bpm: 92, root: 110, mode: HIJAZ, chords: [[0, 2, 4], [1, 3, 5], [0, 2, 4], [6, 1, 3]], beats: 8, drone: [27.5, 41.2], droneVol: 0.075, pad: 0.016, bells: 0.06, drums: 'guerra', ostinato: 0.035 },
  // dune: mi hijaz, oud pizzicato con abbellimenti, tamburo a cornice
  dune: { bpm: 90, root: 164.81, mode: HIJAZ, chords: [[0, 2, 4], [1, 3, 5], [0, 2, 4], [6, 1, 3], [3, 5, 0], [1, 3, 5]], beats: 8, drone: [41.2, 82.41], droneVol: 0.05, pad: 0.009, bells: 0.04, drums: 'cornice', arp: 0.05, arpPer: 2, arpWave: 'sawtooth', flute: 0.03, wind: true },
  // ghiacci: si lidio, campane di vetro altissime e vento
  gelo: { bpm: 52, root: 123.47, mode: LIDIO, chords: [[0, 2, 4], [1, 3, 5], [4, 6, 1], [0, 2, 4], [5, 0, 2], [1, 3, 5]], beats: 8, drone: [61.74], droneVol: 0.04, pad: 0.016, padWave: 'triangle', bells: 0.5, wind: true, sparkle: true },
  // selva delle spore: fa diesis dorico, marimba di legno e scintille
  selva: { bpm: 72, root: 185, mode: DORICO, chords: [[0, 2, 4], [3, 5, 0], [6, 1, 3], [4, 6, 1]], beats: 8, drone: [46.25, 92.5], droneVol: 0.045, pad: 0.012, bells: 0.08, arp: 0.045, arpPer: 2, arpWave: 'sine', frogs: true, sparkle: true },
  // mare delle nebbie: re lidio largo, liuto lento a onde e flauto lontano, come una canzone di barcaioli
  mare: { bpm: 60, root: 146.83, mode: LIDIO, chords: [[0, 2, 4], [4, 6, 1], [1, 3, 5], [0, 2, 4], [5, 0, 2], [3, 5, 0]], beats: 6, drone: [73.42, 110], droneVol: 0.035, pad: 0.015, padWave: 'triangle', bells: 0.14, arp: 0.036, arpPer: 1, arpWave: 'triangle', flute: 0.03, wind: true },
  // casa: fa maggiore, carillon e coro caldo
  casa: { bpm: 70, root: 174.61, mode: IONICO, chords: [[0, 2, 4], [5, 0, 2], [3, 5, 0], [4, 6, 1]], beats: 8, drone: [87.31], droneVol: 0.025, pad: 0.012, padWave: 'triangle', bells: 0, musicBox: true },
  // festa del villaggio: la maggiore saltellante, liuto veloce, flauto, tamburello e campanelli
  festa: { bpm: 126, root: 220, mode: IONICO, chords: [[0, 2, 4], [4, 6, 1], [5, 0, 2], [3, 5, 0], [0, 2, 4], [3, 5, 0], [4, 6, 1], [0, 2, 4]], beats: 4, drone: [110], droneVol: 0.02, pad: 0.006, padWave: 'triangle', bells: 0.14, drums: 'mano', arp: 0.055, arpPer: 2, arpWave: 'triangle', flute: 0.042 },
};

/** Frequenza del grado `deg` della scala del brano (oltre 6 sale d'ottava). */
function note(def: TrackDef, deg: number, oct = 0): number {
  const o = Math.floor(deg / 7);
  const i = ((deg % 7) + 7) % 7;
  return def.root * Math.pow(2, (def.mode[i] + 12 * (o + oct)) / 12);
}

function rnd(c: Esecuzione) {
  c.seed = (c.seed * 1664525 + 1013904223) >>> 0;
  return c.seed / 4294967296;
}

/**
 * Cambia brano. Il vecchio finisce il battito (al massimo un paio di secondi), poi i due si
 * incrociano: quello nuovo parte sul primo tempo della sua battuta.
 */
export function playMusic(track: Track | null) {
  wantTrack = track;
  if (!ctx) return;
  if (current?.track === track) return;
  const quando = current ? prossimoBattito(track === 'boss' ? 1 : 2) : ctx.currentTime + 0.08;
  // il boss irrompe, gli altri passaggi sono morbidi
  stopTrack(quando, track === 'boss' ? 0.7 : 2.2);
  if (track) startTrack(track, quando, track === 'boss' ? 0.25 : 1.6);
}

/** L'istante del prossimo battito (ogni `n`) del brano in corso, fra 0,05 e 2,2 secondi da adesso. */
function prossimoBattito(n = 1): number {
  const t = ctx!.currentTime + 0.05;
  if (!current) return t;
  const passo = current.beat * n;
  const giu = Math.max(0, Math.ceil((t - current.nextAt) / passo));
  let q = current.nextAt + giu * passo;
  while (q - passo > t) q -= passo;
  return Math.min(q, t + 2.2);
}

/** Notte: grilli, meno arpeggi e niente uccelli nei brani all'aperto. */
export function setNightMusic(on: boolean) {
  nightMode = on;
}

/** Quanto si sente ogni strato, che stagione suona e quanto è ovattata (vita bassa). */
export function setMusicMix(mix: Mix, stagione: SeasonId, ovatta = 0) {
  mixVoluto = mix;
  stagioneMus = stagione;
  if (ctx && musicFiltro && Math.abs(ovatta - ovattata) > 0.03) {
    ovattata = ovatta;
    musicFiltro.frequency.setTargetAtTime(18000 * Math.pow(900 / 18000, ovatta), ctx.currentTime, 0.35);
  }
}
let ovattata = 0;

/** Il brano che sta suonando (per i test e il debug). */
export function currentTrack(): Track | null {
  return current?.track ?? wantTrack;
}
/** Volumi veri degli strati in questo momento (per i test e il debug). */
export function musicState() {
  if (!current) return null;
  const c = current;
  return { track: c.track, beat: c.beat, strati: Object.fromEntries(STRATI.map((k) => [k, Math.round(c.strati[k].dry.gain.value * 100) / 100])), voci: vive, sotto: musicSotto ? Math.round(musicSotto.gain.value * 100) / 100 : 1 };
}

/** curve a potenza costante: nell'incrocio il volume non cala e non sale */
const SU = Float32Array.from({ length: 33 }, (_, i) => Math.sin((i / 32) * Math.PI * 0.5));
const GIU = Float32Array.from({ length: 33 }, (_, i) => Math.cos((i / 32) * Math.PI * 0.5));

function stopTrack(quando = 0, secs = 1.2) {
  if (!ctx || !current) return;
  const c = current;
  current = null;
  window.clearInterval(c.timer);
  const t = Math.max(ctx.currentTime + 0.02, quando);
  // le note già scritte per dopo l'uscita suonano dentro la dissolvenza
  const da = c.gain.gain.value;
  for (const g of [c.gain.gain, c.wet.gain]) {
    g.cancelScheduledValues(ctx.currentTime);
    g.setValueAtTime(da, ctx.currentTime);
    g.setValueCurveAtTime(GIU.map((x) => Math.max(0.00001, x * da)), t, secs);
  }
  // fino all'incrocio il brano vecchio continua a scrivere le sue note
  const def = TRACKS[c.track];
  const fine = t + secs;
  scrivi(c, def, fine);
  for (const o of c.drones) o.stop(fine + 0.1);
  c.drones[0].onended = () => {
    c.gain.disconnect();
    c.wet.disconnect();
    for (const k of STRATI) {
      c.strati[k].dry.disconnect();
      c.strati[k].wet.disconnect();
    }
  };
}

function startTrack(track: Track, quando: number, secs = 1.6) {
  if (!ctx || !musicFiltro || !musicWet) return;
  const def = TRACKS[track];
  const t0 = Math.max(ctx.currentTime + 0.02, quando);
  const nodo = (dest: AudioNode, v: number) => {
    const g = ctx!.createGain();
    g.gain.value = v;
    g.connect(dest);
    return g;
  };
  const gain = nodo(musicFiltro, 0);
  const wet = nodo(musicWet, 0);
  const forte = Math.pow(10, PAREGGIO[track] / 20);
  for (const g of [gain.gain, wet.gain]) g.setValueCurveAtTime(SU.map((x) => x * forte), t0, secs);
  const strati = {} as Esecuzione['strati'];
  for (const k of STRATI) {
    const v = livello(track, k);
    strati[k] = { dry: nodo(gain, v), wet: nodo(wet, v), v };
  }
  // bordone continuo con un filtro che "respira"
  const drones: OscillatorNode[] = [];
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 260;
  lp.Q.value = 3;
  const lfo = ctx.createOscillator();
  const lfoG = ctx.createGain();
  lfo.frequency.value = track === 'palude' ? 0.18 : 0.07;
  lfoG.gain.value = 140;
  lfo.connect(lfoG).connect(lp.frequency);
  lfo.start(t0);
  drones.push(lfo);
  const dg = ctx.createGain();
  dg.gain.value = def.droneVol;
  lp.connect(dg).connect(strati.base.dry);
  const ds = ctx.createGain();
  ds.gain.value = 0.4;
  dg.connect(ds).connect(strati.base.wet);
  for (const f of def.drone) {
    for (const det of [-6, 6]) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.detune.value = det;
      o.connect(lp);
      o.start(t0);
      drones.push(o);
    }
  }
  const c: Esecuzione = (current = { track, gain, wet, strati, drones, timer: 0, nextAt: t0, step: 0, seed: 12345 + track.length * 977, melody: 4, beat: 60 / def.bpm });
  // pianificatore con anticipo: programma le note dei prossimi 300 ms
  c.timer = window.setInterval(() => schedule(c, def), 100);
  schedule(c, def);
}

/** volume di ogni brano, in decibel, misurato: passando da un posto all'altro il volume non salta */
const PAREGGIO: Record<Track, number> = { menu: 0, villaggio: 3.5, prati: 2, bosco: -1.6, palude: -3.4, cimitero: -3.4, cenere: -3.8, dune: -1.4, gelo: 1.4, selva: -0.4, mare: 0, casa: 2.5, cripta: -4, festa: 5, boss: 1.5 };
/** la battaglia sta sopra al resto: è lì che la musica deve crescere */
const SPINTA: Partial<Record<Strato, number>> = { lotta: 1.6, furia: 1.5, tensione: 1.35 };
/** Quanto si deve sentire uno strato in questo brano. */
function livello(track: Track, k: Strato): number {
  return (track === 'menu' ? CALMA[k] : mixVoluto[k]) * (SPINTA[k] ?? 1);
}

function schedule(c: Esecuzione, def: TrackDef) {
  if (!ctx || current !== c) return;
  // la pagina era ferma (altra scheda, finestra pesante): non si recuperano in fretta le note perse
  if (c.nextAt < ctx.currentTime - 0.4) {
    const salta = Math.ceil((ctx.currentTime + 0.05 - c.nextAt) / c.beat);
    c.nextAt += salta * c.beat;
    c.step += salta;
  }
  scrivi(c, def, ctx.currentTime + 0.3);
}

const lim01 = (x: number) => Math.max(0, Math.min(1, x));
/** Gli strati seguono il mix voluto: i cambi cadono sul battito, il pericolo in fretta, la calma piano. */
function strati(c: Esecuzione, at: number, inBar: number) {
  for (const k of STRATI) {
    const s = c.strati[k];
    const v = livello(c.track, k);
    if (Math.abs(v - s.v) < 0.02) continue;
    const urgente = (k === 'lotta' || k === 'furia' || k === 'tensione' || k === 'ritmo') && v > s.v;
    // si entra a metà battuta se c'è da correre, sennò si aspetta il primo tempo
    if (urgente ? inBar % 2 !== 0 : inBar !== 0) continue;
    const secs = urgente ? c.beat * 1.5 : v < s.v && (k === 'lotta' || k === 'furia') ? c.beat * 4 : c.beat * 3;
    // se una sfumatura è ancora a metà si riparte da lì: niente scalini
    const ora = s.fino && s.fino > at ? s.da! + (s.v - s.da!) * lim01((at - s.ini!) / (s.fino - s.ini!)) : s.v;
    for (const g of [s.dry.gain, s.wet.gain]) {
      g.cancelScheduledValues(at);
      g.setValueAtTime(ora, at);
      g.linearRampToValueAtTime(v, at + secs);
    }
    s.da = ora;
    s.ini = at;
    s.v = v;
    // chi si spegne suona ancora finché sfuma
    s.fino = at + secs;
  }
}

function scrivi(c: Esecuzione, def: TrackDef, fino: number) {
  if (!ctx) return;
  const beat = c.beat;
  const outdoor = c.track !== 'menu' && c.track !== 'cripta' && c.track !== 'casa' && c.track !== 'boss' && c.track !== 'festa';
  const night = nightMode && outdoor;
  while (c.nextAt < fino) {
    const at = c.nextAt;
    const step = c.step;
    const bar = Math.floor(step / def.beats);
    const inBar = step % def.beats;
    const chord = def.chords[bar % def.chords.length];
    strati(c, at, inBar);
    const S = c.strati;
    /** lo strato si sente (o sta ancora sfumando): solo allora si scrivono le sue note */
    const on = (k: Strato) => S[k].v > 0.02 || (S[k].fino ?? 0) > at;
    const mo = { to: S.base };
    // accordo del coro all'inizio della battuta
    if (inBar === 0 && def.pad > 0) {
      const len = beat * def.beats * 1.05;
      chord.forEach((n, i) => {
        const f = note(def, n, i === 0 ? 0 : 1);
        for (const d of [-8, 7]) voice(at, f, len, def.padWave ?? 'sawtooth', def.pad * (night ? 0.8 : 1), 0, { ...mo, detune: d, lp: 900, attack: len * 0.4, rev: 0.7, vib: 4.5 });
      });
      // basso sulla fondamentale
      voice(at, note(def, chord[0], -1), beat * def.beats, 'triangle', 0.06, 0, { ...mo, attack: 0.3, lp: 400 });
    }
    if (on('melodia')) melodia(c, def, at, step, inBar, chord, night);
    if (on('natura')) natura(c, def, at, bar, inBar, night);
    if (on('ritmo')) ritmo(c, def, at, inBar);
    if (on('tensione')) tensione(c, def, at, inBar, chord);
    if (on('lotta')) lotta(c, def, at, bar, inBar, chord);
    if (on('furia')) furia(c, def, at, bar, inBar, chord);
    if (on('notte')) notte(c, def, at, inBar, chord);
    if (on('stagione')) stagione(c, def, at, bar, inBar, chord);
    c.nextAt += beat;
    c.step++;
  }
}

/** Liuto, flauto, campane e carillon: il tema del posto. */
function melodia(c: Esecuzione, def: TrackDef, at: number, step: number, inBar: number, chord: number[], night: boolean) {
  const { beat } = c;
  const to = c.strati.melodia;
  // arpeggio pizzicato (liuto, oud, marimba): sale e scende sull'accordo
  if (def.arp && !(night && inBar % 2 === 1)) {
    const per = def.arpPer ?? 1;
    for (let k = 0; k < per; k++) {
      const idx = (step * per + k) % 6;
      const pat = [0, 1, 2, 3, 2, 1][idx];
      const deg = chord[pat % 3] + (pat === 3 ? 7 : 0);
      const t0 = at + (k * beat) / per;
      const w = def.arpWave ?? 'triangle';
      voice(t0, note(def, deg, 1), w === 'sine' ? 0.22 : 0.32, w, def.arp * (k === 0 ? 1 : 0.75), 0, { to, attack: 0.004, lp: w === 'sawtooth' ? 1800 : 3000, rev: 0.35 });
      // abbellimento dell'oud: una nota di passaggio velocissima
      if (c.track === 'dune' && rnd(c) < 0.18) voice(t0 + beat / per / 2, note(def, deg + 1, 1), 0.12, 'sawtooth', def.arp * 0.6, 0, { to, attack: 0.003, lp: 1800, rev: 0.3 });
    }
  }
  // flauto: una melodia che passeggia sulla scala, con pause, a frasi di 4 battiti
  if (def.flute && !night && inBar % 2 === 0 && rnd(c) < 0.7) {
    const moveR = rnd(c);
    c.melody += moveR < 0.35 ? 1 : moveR < 0.7 ? -1 : moveR < 0.85 ? 2 : -2;
    if (c.melody < 2) c.melody = 3;
    if (c.melody > 11) c.melody = 9;
    // a fine frase si torna su una nota dell'accordo
    if (inBar === def.beats - 2) c.melody = chord[0] + 7;
    const len = beat * (rnd(c) < 0.3 ? 2 : 1) * 0.95;
    voice(at, note(def, c.melody, 1), len, 'sine', def.flute, 0, { to, attack: 0.06, vib: 5.5, rev: 0.6 });
    voice(at, note(def, c.melody, 2), len, 'sine', def.flute * 0.15, 0, { to, attack: 0.08, rev: 0.6 });
  }
  // carillon di casa: arpeggio alto e cristallino
  if (def.musicBox) {
    const deg = chord[step % 3] + (step % 6 >= 3 ? 7 : 0);
    bell(at, note(def, deg, 2), 0.02, 1.6, 'music', 0.5, to);
    if (inBar % 4 === 2) bell(at + beat * 0.5, note(def, chord[1] + 7, 2), 0.012, 1.2, 'music', 0.5, to);
  }
  // campane: note sparse dell'accordo o della scala, molto riverbero
  if (rnd(c) < def.bells && inBar % 2 === 0) {
    const pick = rnd(c) < 0.7 ? chord[Math.floor(rnd(c) * chord.length)] : Math.floor(rnd(c) * 7);
    const oct = c.track === 'gelo' ? 3 : rnd(c) < 0.5 ? 1 : 2;
    bell(at, note(def, pick, oct), c.track === 'gelo' ? 0.018 : 0.025, 3, 'music', 0.9, to);
  }
}

/** Gocce, uccelli, rane, vento, scintille e grilli. */
function natura(c: Esecuzione, def: TrackDef, at: number, bar: number, inBar: number, night: boolean) {
  const { beat } = c;
  const to = c.strati.natura;
  if (def.drips && rnd(c) < 0.08) voice(at + beat * 0.5, 1400 + rnd(c) * 1200, 0.12, 'sine', 0.02, 1.8, { to, rev: 0.9 });
  // uccelli: due fischi rapidi che salgono (solo di giorno)
  if (def.birds && !night && rnd(c) < 0.07) {
    const f = 2200 + rnd(c) * 1400;
    const t0 = at + rnd(c) * beat;
    voice(t0, f, 0.09, 'sine', 0.012, 1.3, { to, rev: 0.5, pan: rnd(c) * 2 - 1 });
    voice(t0 + 0.12, f * 1.1, 0.07, 'sine', 0.01, 1.25, { to, rev: 0.5 });
  }
  // rane: gracidio basso che scende
  if (def.frogs && rnd(c) < (night ? 0.16 : 0.08)) {
    const t0 = at + rnd(c) * beat;
    for (let k = 0; k < 2; k++) voice(t0 + k * 0.09, 180 + rnd(c) * 60, 0.08, 'square', 0.008, 0.6, { to, lp: 700, rev: 0.4, pan: rnd(c) * 2 - 1 });
  }
  // vento: soffio filtrato che sale e scende
  if (def.wind && inBar === 0 && bar % 2 === 0) noiseAt(at, beat * def.beats * 0.9, c.track === 'gelo' ? 0.05 : 0.03, 500, { to, sweep: 1400, attack: beat * 2, rev: 0.5 });
  // scintille: note altissime brevissime (ghiaccio, spore)
  if (def.sparkle && rnd(c) < 0.18) voice(at + rnd(c) * beat, note(def, Math.floor(rnd(c) * 7), 4), 0.15, 'sine', 0.008, 0, { to, rev: 0.9, pan: rnd(c) * 2 - 1 });
}

/** Tamburi del posto: cornice nelle dune, mani nei prati, battito sordo nelle grotte. */
function ritmo(c: Esecuzione, def: TrackDef, at: number, inBar: number) {
  const { beat } = c;
  const to = c.strati.ritmo;
  if (def.pulse && (inBar === 0 || inBar === 1)) voice(at + (inBar === 1 ? -beat * 0.6 : 0), 55, 0.35, 'sine', inBar === 0 ? 0.09 : 0.06, 0.6, { to });
  if (def.drums === 'guerra' && c.track !== 'boss') {
    if (inBar === 0 || inBar === 3 || inBar === 6) drum(at, inBar === 0 ? 55 : 65, 0.18, 'music', to);
    if (inBar === 4) noiseAt(at, 0.15, 0.1, 2500, { to, type: 'bandpass', q: 1 });
  } else if (def.drums === 'cornice') {
    // doum (grave) e tek (secco), ritmo maqsum
    if (inBar % 4 === 0 || inBar % 4 === 3) drum(at, 70, 0.12, 'music', to);
    if (inBar % 4 === 1 || inBar % 4 === 2) noiseAt(at + (inBar % 4 === 2 ? beat * 0.5 : 0), 0.06, 0.06, 3200, { to, type: 'bandpass', q: 3 });
  } else if (def.drums === 'mano') {
    if (inBar % 2 === 0) drum(at, 120, 0.05, 'music', to);
    noiseAt(at + beat * 0.5, 0.04, 0.03, 5000, { to, type: 'bandpass', q: 2 });
  }
  if (def.ostinato && c.track !== 'boss') for (let k = 0; k < 2; k++) voice(at + k * beat * 0.5, note(def, chord0(def, c), -1), beat * 0.4, 'sawtooth', def.ostinato, 0, { to, lp: 600 });
}
const chord0 = (def: TrackDef, c: Esecuzione) => def.chords[Math.floor(c.step / def.beats) % def.chords.length][0];

/** Qualcuno è vicino: un basso che pulsa piano e una nota che stona appena. */
function tensione(c: Esecuzione, def: TrackDef, at: number, inBar: number, chord: number[]) {
  const { beat } = c;
  const to = c.strati.tensione;
  for (let k = 0; k < 2; k++) voice(at + k * beat * 0.5, note(def, chord[0], -1), beat * 0.32, 'sawtooth', k ? 0.03 : 0.045, 0, { to, lp: 520, attack: 0.02 });
  if (inBar % 4 === 0) voice(at, 49, 0.4, 'sine', 0.1, 0.6, { to });
  if (inBar === 0) {
    const f = note(def, chord[0], 1);
    voice(at, f * Math.pow(2, 1 / 12), beat * Math.min(6, def.beats), 'triangle', 0.012, 0, { to, attack: beat * 2, lp: 1200, rev: 0.8, vib: 6 });
  }
}

/** Combattimento: tamburi di guerra e bassi a crome, nella tonalità e nel tempo del posto. */
function lotta(c: Esecuzione, def: TrackDef, at: number, bar: number, inBar: number, chord: number[]) {
  const { beat } = c;
  const to = c.strati.lotta;
  // nei brani lenti la battaglia suona al doppio: stesso tempo, passo più fitto
  const m = def.bpm < 76 ? 2 : 1;
  const p = beat / m;
  for (let k = 0; k < m; k++) {
    const i = (inBar * m + k) % 8;
    const t = at + k * p;
    if (i === 0 || i === 3 || i === 6) {
      drum(t, i === 0 ? 62 : 74, i === 0 ? 0.22 : 0.16, 'music', to);
      // la pelle del tamburo: è questa che si sente dalle casse piccole di un telefono
      voice(t, i === 0 ? 210 : 260, 0.13, 'triangle', i === 0 ? 0.15 : 0.1, 0.5, { to, rev: 0.2 });
    }
    if (i === 4) noiseAt(t, 0.16, 0.2, 1900, { to, type: 'bandpass', q: 0.9, rev: 0.25 });
    if (i % 2) noiseAt(t, 0.035, 0.045, 5200, { to, type: 'highpass' });
    for (let q = 0; q < 2; q++) voice(t + q * p * 0.5, note(def, chord[0], -1) * (i === 7 && q ? 1.5 : 1), p * 0.4, 'sawtooth', 0.05, 0, { to, lp: 900 });
  }
  // archi in levare: accordo corto, due volte a battuta
  if (inBar % 4 === 1) for (const n of chord) voice(at + beat * 0.5, note(def, n, 1), beat * 0.32, 'sawtooth', 0.026, 0, { to, lp: 1900, attack: 0.012, rev: 0.35 });
  if (c.track === 'boss' && inBar === 0 && bar % 2 === 1) choir(at, note(def, 0, 1) * 1.4142, beat * 4, 0.012, 'music', 0.7, to);
}

/** Combattimento duro: rullo fitto, ottoni sulla fondamentale e coro che incalza. */
function furia(c: Esecuzione, def: TrackDef, at: number, bar: number, inBar: number, chord: number[]) {
  const { beat } = c;
  const to = c.strati.furia;
  for (let k = 0; k < 4; k++) if (k !== 0) {
    drum(at + (k * beat) / 4, 92, k === 2 ? 0.09 : 0.055, 'music', to);
    voice(at + (k * beat) / 4, 300, 0.07, 'triangle', k === 2 ? 0.07 : 0.045, 0.6, { to });
  }
  if (inBar % 4 === 0) for (const [r, v] of [[0.5, 0.04], [0.75, 0.032], [1, 0.03]] as const) voice(at, note(def, chord[0], 1) * r, beat * 1.7, 'sawtooth', v, 0, { to, lp: 1300, attack: 0.05, rev: 0.4 });
  if (inBar === 0) choir(at, note(def, chord[bar % 3], 1), beat * Math.min(4, def.beats), 0.011, 'music', 0.7, to);
}

/** Notte: un velo alto e fermo, e una celesta che gocciola. */
function notte(c: Esecuzione, def: TrackDef, at: number, inBar: number, chord: number[]) {
  const { beat } = c;
  const to = c.strati.notte;
  if (inBar === 0) for (const n of [chord[0], chord[2]]) voice(at, note(def, n, 2), beat * def.beats, 'sine', 0.012, 0, { to, attack: beat * def.beats * 0.45, rev: 0.9, vib: 3 });
  if (inBar % 2 === 1 && rnd(c) < 0.42) {
    const f = note(def, chord[Math.floor(rnd(c) * 3)] + (rnd(c) < 0.4 ? 7 : 0), 2);
    voice(at, f, 1.6, 'sine', 0.022, 0, { to, attack: 0.004, rev: 0.8, pan: rnd(c) * 1.2 - 0.6 });
    voice(at, f * 3, 0.5, 'sine', 0.005, 0, { to, attack: 0.003, rev: 0.8 });
  }
  // grilli: frinire a impulsi
  if (stagioneMus !== 'inverno' && rnd(c) < 0.3) {
    const t0 = at + rnd(c) * beat;
    const pan = rnd(c) * 2 - 1;
    for (let k = 0; k < 4; k++) voice(t0 + k * 0.045, 4200 + rnd(c) * 300, 0.03, 'sine', 0.006, 0, { to, pan, rev: 0.3 });
  }
}

/** Lo strumento della stagione: arpa, marimba, viola, campanelli di vetro coi sonagli. */
function stagione(c: Esecuzione, def: TrackDef, at: number, bar: number, inBar: number, chord: number[]) {
  const { beat } = c;
  const to = c.strati.stagione;
  // si muove a gruppi di quattro battiti anche nelle battute lunghe
  const q = inBar % 4;
  switch (stagioneMus) {
    case 'primavera':
      // arpa: una scalata leggera di sei note ogni due battute
      if (inBar === 0 && bar % 2 === 0) [0, 1, 2, 0, 1, 2].forEach((n, i) => voice(at + (i * beat) / 3, note(def, chord[n] + (i > 2 ? 7 : 0), 1), 0.9, 'triangle', 0.03 - i * 0.002, 0, { to, attack: 0.003, lp: 3600, rev: 0.55, pan: -0.5 + i * 0.2 }));
      if (q === 2 && rnd(c) < 0.5) voice(at, note(def, chord[1] + 7, 2), 0.7, 'sine', 0.016, 0, { to, attack: 0.004, rev: 0.7 });
      break;
    case 'estate':
      // marimba in controtempo, pigra e calda
      if (q !== 3) {
        const n = chord[(inBar + bar) % 3];
        for (const [f, v] of [[1, 0.042], [3.9, 0.008]] as const) voice(at + beat * 0.5, note(def, n, 0) * f, f > 1 ? 0.12 : 0.4, 'sine', v, 0, { to, attack: 0.003, rev: 0.3 });
        if (q === 1) voice(at + beat * 0.75, note(def, n + 2, 0), 0.35, 'sine', 0.03, 0, { to, attack: 0.003, rev: 0.3 });
      }
      break;
    case 'autunno':
      // viola: note lunghe che scendono
      if (q === 0) {
        const n = chord[2 - (Math.floor(inBar / 4) + bar) % 3];
        voice(at, note(def, n, 0), beat * 3.7, 'sawtooth', 0.02, 0, { to, attack: beat * 0.7, lp: 950, rev: 0.6, vib: 5.2 });
        voice(at, note(def, n, 0), beat * 3.7, 'triangle', 0.018, 0, { to, attack: beat * 0.6, lp: 700, rev: 0.5, vib: 5.2 });
      }
      break;
    case 'inverno':
      // campanelli di vetro e sonagli da slitta, molto piano
      if (q === 0 || q === 2) bell(at + (q ? beat * 0.5 : 0), note(def, chord[(inBar / 2 + bar) % 3 | 0], 2), 0.016, 1.8, 'music', 0.8, to);
      for (let k = 0; k < 2; k++) noiseAt(at + k * beat * 0.5, 0.06, k ? 0.012 : 0.022, 7200, { to, type: 'bandpass', q: 5, rev: 0.25 });
      break;
  }
}

export type Stacco = 'vittoria' | 'boss-vinto' | 'stagione' | 'festa' | 'sconfitta-vicina';
/**
 * Uno stacco sopra la musica, nella sua tonalità e sul prossimo battito: la battaglia vinta, il boss
 * caduto, la stagione che arriva, la festa che comincia. La musica gli fa posto e poi risale.
 */
export function stacco(k: Stacco) {
  if (!ctx || !enabled || !musicFiltro || !musicWet || !current) return;
  const def = TRACKS[current.track];
  const at = prossimoBattito(1);
  const to: Canale = { dry: musicSuper(), wet: musicWet };
  const N = (deg: number, oct = 1) => note(def, deg, oct);
  const b = Math.min(0.32, Math.max(0.2, current.beat / 3));
  const giu = (v: number, secs: number) => {
    const g = musicSotto!.gain;
    sottoFino = Math.max(sottoFino, at + secs);
    g.setTargetAtTime(Math.min(v, g.value), at, 0.06);
    g.setTargetAtTime(1, sottoFino, 0.6);
  };
  if (k === 'vittoria') {
    giu(0.6, b * 5);
    [0, 2, 4, 7].forEach((n, i) => voice(at + i * b, N(n), i === 3 ? 1.4 : 0.5, 'triangle', 0.075, 0, { to, attack: 0.005, rev: 0.5 }));
    bell(at + 3 * b, N(7, 2), 0.03, 2, 'music', 0.7, to);
  } else if (k === 'boss-vinto') {
    giu(0.3, b * 14);
    // ottoni larghi, tamburo e coro: una cadenza che si apre
    [[0, 0], [3, 3], [4, 6], [7, 8]].forEach(([n, t], i) => {
      for (const o of [-1, 0]) voice(at + t * b, N(n, 1 + o), i === 3 ? 3 : b * 2.6, 'sawtooth', 0.045, 0, { to, attack: 0.04, lp: 1700, rev: 0.6 });
      drum(at + t * b, 58, 0.26, 'music', to);
    });
    for (const n of [0, 2, 4]) choir(at + 8 * b, N(n), 3.4, 0.022, 'music', 0.9, to);
    [7, 9, 11, 14].forEach((n, i) => bell(at + (8 + i) * b, N(n), 0.03, 2.6, 'music', 0.8, to));
  } else if (k === 'stagione') {
    giu(0.35, 4.2);
    // un'arpa che sale per due ottave e il coro che si apre sotto
    for (let i = 0; i < 12; i++) voice(at + i * 0.11, N([0, 2, 4][i % 3] + 7 * Math.floor(i / 3), 0), 1.6, 'triangle', 0.055 - i * 0.002, 0, { to, attack: 0.003, rev: 0.7, pan: -0.6 + i * 0.1 });
    for (const n of [0, 2, 4]) choir(at + 0.7, N(n), 3.2, 0.018, 'music', 0.9, to);
    bell(at + 1.35, N(7, 2), 0.045, 3.4, 'music', 0.9, to);
  } else if (k === 'festa') {
    giu(0.4, 2.6);
    // tromba di latta e tamburello
    [[4, 0], [4, 1], [7, 2], [9, 4], [7, 5], [11, 6]].forEach(([n, t]) => voice(at + t * b * 0.8, N(n), b * (t > 5 ? 3 : 0.8), 'square', 0.035, 0, { to, attack: 0.01, lp: 2600, rev: 0.4 }));
    for (let i = 0; i < 7; i++) noiseAt(at + i * b * 0.8, 0.05, 0.08, 5200, { to, type: 'bandpass', q: 2 });
    drum(at + 6 * b * 0.8, 80, 0.25, 'music', to);
  } else {
    voice(at, N(1), 1.2, 'sawtooth', 0.03, 0.97, { to, attack: 0.2, lp: 900, rev: 0.7 });
    drum(at, 50, 0.2, 'music', to);
  }
}
let superOut: GainNode | null = null;
/** Gli stacchi saltano l'abbassamento (sennò si abbasserebbero da soli) ma non il cursore. */
function musicSuper(): GainNode {
  if (!superOut || superOut.context !== ctx) {
    superOut = ctx!.createGain();
    superOut.connect(music!);
  }
  return superOut;
}

/**
 * Per i controlli automatici: monta il banco su un contesto dato (di solito OfflineAudioContext) e
 * restituisce il passo del pianificatore da chiamare a mano. Il gioco non la usa.
 */
export function provaAudio(c: BaseAudioContext) {
  if (current) window.clearInterval(current.timer);
  current = null;
  amb = null;
  sottoFino = 0;
  ovattata = 0;
  superOut = null;
  vive = 0;
  monta(c);
  return {
    passo: () => {
      if (current) {
        window.clearInterval(current.timer);
        schedule(current, TRACKS[current.track]);
      }
    },
    uscita: () => master!,
  };
}

// ───────────────────────── ambiente ─────────────────────────
//
// Strati d'ambiente sotto la musica, sul bus degli effetti (valgono il cursore degli effetti e il
// tasto del suono): quattro fruscii continui (vento, acqua, pioggia, voci della piazza) che usano
// tutti lo stesso buffer di rumore, più versi brevi programmati (grilli, gufi, uccelli, rane,
// scoppiettio del fuoco, martello del fabbro, campane dell'alba). Ogni strato sale e scende piano.

export interface AmbienceLevels {
  crickets: number;
  owls: number;
  birds: number;
  wind: number;
  frogs: number;
  water: number;
  fire: number;
  murmur: number;
  smith: number;
  rain: number;
}

interface Bed {
  src: AudioBufferSourceNode;
  filter: BiquadFilterNode;
  gain: GainNode;
  /** volume massimo dello strato */
  max: number;
}

let amb: { out: GainNode; beds: Record<'wind' | 'water' | 'rain' | 'murmur' | 'fire', Bed>; timer: number } | null = null;
let ambWant: AmbienceLevels | null = null;
const AMB_VOL = 0.75;

function makeBed(out: GainNode, type: BiquadFilterType, freq: number, q: number, max: number): Bed {
  const c = ctx!;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer();
  src.loop = true;
  const filter = c.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  filter.Q.value = q;
  const gain = c.createGain();
  gain.gain.value = 0;
  src.connect(filter).connect(gain).connect(out);
  src.start(0, Math.random() * 1.8);
  return { src, filter, gain, max };
}

function startAmbience() {
  if (!ctx || !ambBus || amb) return;
  const out = ctx.createGain();
  out.gain.value = AMB_VOL;
  out.connect(ambBus);
  amb = {
    out,
    beds: {
      wind: makeBed(out, 'bandpass', 520, 0.8, 0.16),
      water: makeBed(out, 'bandpass', 1500, 0.6, 0.07),
      rain: makeBed(out, 'highpass', 1800, 0.4, 0.05),
      murmur: makeBed(out, 'bandpass', 420, 1.6, 0.05),
      fire: makeBed(out, 'lowpass', 320, 0.7, 0.07),
    },
    timer: window.setInterval(ambienceTick, 250),
  };
}

let ambT = 0;
let smithBurst = 0;
/** Ogni 250 ms: i fruscii seguono il mix (con dondolio), e partono i versi a caso. */
function ambienceTick() {
  if (!ctx || !amb || !ambWant) return;
  const L = ambWant;
  const T = ctx.currentTime;
  ambT += 0.25;
  const b = amb.beds;
  // il vento soffia a raffiche, l'acqua gorgoglia, le voci vanno e vengono
  const gust = 0.65 + 0.35 * Math.sin(ambT * 0.37) * Math.sin(ambT * 0.13 + 1);
  const set = (bed: Bed, v: number, tc = 1.2) => bed.gain.gain.setTargetAtTime(Math.max(0, v) * bed.max, T, tc);
  set(b.wind, L.wind * gust, 0.9);
  b.wind.filter.frequency.setTargetAtTime(380 + gust * 520, T, 0.8);
  set(b.water, L.water * (0.8 + Math.random() * 0.25), 0.5);
  b.water.filter.frequency.setTargetAtTime(1100 + Math.random() * 900, T, 0.3);
  set(b.rain, L.rain, 1.5);
  set(b.murmur, L.murmur * (0.6 + Math.random() * 0.5), 0.4);
  b.murmur.filter.frequency.setTargetAtTime(330 + Math.random() * 220, T, 0.25);
  set(b.fire, L.fire * (0.75 + Math.random() * 0.3), 0.3);
  if (!enabled) return;
  const o = (pan: number): VoiceOpts => ({ pan, rev: 0.35 });
  const r = Math.random;
  // grilli: frinire a impulsi, da più parti
  if (r() < L.crickets * 0.9) {
    const t0 = T + r() * 0.25;
    const f = 4100 + r() * 500;
    const pan = r() * 1.6 - 0.8;
    for (let k = 0; k < 3 + Math.floor(r() * 3); k++) voice(t0 + k * 0.05, f, 0.028, 'sine', 0.007 * AMB_VOL, 0, o(pan));
  }
  // gufo: "uuh... uh-uuh", basso e morbido
  if (r() < L.owls * 0.035) {
    const t0 = T + r() * 0.2;
    const f = 360 + r() * 50;
    const pan = r() * 1.4 - 0.7;
    voice(t0, f, 0.45, 'sine', 0.03 * AMB_VOL, 0.92, { ...o(pan), attack: 0.08, rev: 0.7 });
    voice(t0 + 0.75, f * 0.98, 0.18, 'sine', 0.022 * AMB_VOL, 0.95, { ...o(pan), attack: 0.04, rev: 0.7 });
    voice(t0 + 1.0, f, 0.55, 'sine', 0.028 * AMB_VOL, 0.9, { ...o(pan), attack: 0.08, rev: 0.7 });
  }
  // uccelli: trilli e fischi che salgono
  if (r() < L.birds * 0.4) {
    const t0 = T + r() * 0.25;
    const f = 2300 + r() * 1800;
    const pan = r() * 1.8 - 0.9;
    const n = 1 + Math.floor(r() * 4);
    for (let k = 0; k < n; k++) voice(t0 + k * 0.09, f * (1 + (k % 2) * 0.12), 0.07, 'sine', 0.011 * AMB_VOL, 1.25, o(pan));
  }
  // rane: gracidii bassi a coppie
  if (r() < L.frogs * 0.45) {
    const t0 = T + r() * 0.25;
    const pan = r() * 1.6 - 0.8;
    const f = 150 + r() * 80;
    for (let k = 0; k < 2 + Math.floor(r() * 2); k++) voice(t0 + k * 0.1, f, 0.08, 'square', 0.007 * AMB_VOL, 0.6, { ...o(pan), lp: 650 });
  }
  // fuoco: scoppiettii secchi
  if (r() < L.fire * 0.8) {
    const n = 1 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) noiseAt(T + r() * 0.25, 0.012 + r() * 0.02, 0.05 * L.fire * AMB_VOL, 2500 + r() * 3000, { type: 'highpass', pan: r() * 0.6 - 0.3 });
  }
  // fabbro: colpi di martello a gruppi sull'incudine, metallo che suona
  if (smithBurst <= 0 && r() < L.smith * 0.08) smithBurst = 3 + Math.floor(r() * 4);
  if (smithBurst > 0 && L.smith > 0.02) {
    if (ambT % 0.5 < 0.25) {
      smithBurst--;
      const t0 = T + 0.02;
      const v = 0.05 * L.smith * AMB_VOL;
      noiseAt(t0, 0.03, v * 1.6, 3500, { type: 'bandpass', q: 2, rev: 0.3 });
      [1, 2.76, 5.4].forEach((m, i) => voice(t0, 820 * m, 0.35 / (1 + i), 'sine', v / (1 + i), 0, { rev: 0.3, attack: 0.002 }));
    }
  } else smithBurst = Math.max(0, smithBurst);
  // voci della piazza: qualche sillaba indistinta, una risata lontana
  if (r() < L.murmur * 0.25) {
    const t0 = T + r() * 0.2;
    const f = 160 + r() * 140;
    const pan = r() * 1.4 - 0.7;
    for (let k = 0; k < 2 + Math.floor(r() * 3); k++) voice(t0 + k * 0.13, f * (0.9 + r() * 0.25), 0.11, 'sawtooth', 0.006 * AMB_VOL, 0.95, { pan, lp: 900, rev: 0.4, attack: 0.02 });
  }
}

/** Mix degli strati d'ambiente (0-1 ciascuno): sfumano da soli in un paio di secondi. */
export function setAmbience(levels: AmbienceLevels | null) {
  ambWant = levels;
  if (!ctx) return;
  if (!amb && levels) startAmbience();
  if (amb && !levels) {
    for (const bed of Object.values(amb.beds)) bed.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.6);
  }
}

/** Campane del villaggio: rintocchi lenti (all'alba, o per annunciare la festa). */
export function villageBells(n = 3, vol = 0.06) {
  if (!ctx || !enabled) return;
  const T = ctx.currentTime;
  for (let k = 0; k < n; k++) bell(T + k * 1.6, k % 2 ? 174.6 : 196, vol, 4.5, 'sfx', 0.8);
}

/** Fuochi d'artificio: fischio che sale e scoppio con la pioggia di scintille. */
export function fireworkSound(dist = 0) {
  if (!ctx || !enabled) return;
  const T = ctx.currentTime;
  const v = Math.max(0.15, 1 - dist / 30);
  voice(T, 900, 0.7, 'sine', 0.02 * v, 2.4, { rev: 0.4 });
  noiseAt(T + 0.75, 0.6, 0.22 * v, 900, { rev: 0.7, sweep: 200 });
  for (let i = 0; i < 8; i++) noiseAt(T + 0.85 + Math.random() * 0.7, 0.02, 0.06 * v, 5000, { type: 'highpass' });
}

// ───────────────────────── mondo: panchine, scavi, segreti ─────────────────────────

let duck = 1;
/** Seduti su una panchina la musica si abbassa piano (1 = normale, 0.35 = sottovoce). */
export function setMusicDuck(k: number) {
  if (Math.abs(k - duck) < 0.01) return;
  duck = k;
  volumeMusica(0.8);
}

/** Suoni del mondo: colpo di pala, scrigno che esce dalla buca, posto segreto, panorama. */
export function playWorld(s: 'pala' | 'scrigno' | 'segreto' | 'panorama') {
  if (!ctx || !enabled) return;
  const v = 0.9 + Math.random() * 0.2;
  const T = ctx.currentTime;
  switch (s) {
    case 'pala':
      // la lama entra nella terra: tonfo sordo e terra che frana
      noise(0.09, 0.4, 420 * v, 0, { type: 'lowpass' });
      tone(95 * v, 0.12, 'sine', 0.18, 0.5);
      noise(0.22, 0.12, 1600, 0.06, { type: 'bandpass', q: 0.8, sweep: 500 });
      break;
    case 'scrigno':
      // legno che urta, poi un accordo che sale con lo scintillio
      drum(T, 70, 0.35);
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.7, 'triangle', 0.05, 1, 0.18 + i * 0.09, { rev: 0.5 }));
      for (let i = 0; i < 6; i++) tone(2093 + i * 260, 0.18, 'sine', 0.02, 1, 0.5 + i * 0.05, { rev: 0.6 });
      break;
    case 'segreto':
      // arpeggio misterioso in minore, lungo riverbero
      [440, 523.25, 659.25, 830.61, 987.77].forEach((f, i) => tone(f, 1.1, 'sine', 0.045, 1, i * 0.12, { rev: 0.8 }));
      noise(1.2, 0.05, 3000, 0.1, { type: 'bandpass', q: 1, sweep: 6000, attack: 0.4 });
      break;
    case 'panorama':
      // un respiro di vento e due note calme
      noise(1.4, 0.08, 500, 0, { type: 'bandpass', q: 1.2, sweep: 1400, attack: 0.5 });
      tone(392, 1.4, 'sine', 0.04, 1, 0.3, { rev: 0.7 });
      tone(587.33, 1.6, 'sine', 0.03, 1, 0.7, { rev: 0.7 });
      break;
  }
}

/** Orto: acqua che scroscia sulla terra, semi nel solco, il raccolto che si stacca. */
export function playOrto(s: 'acqua' | 'semi' | 'raccolto') {
  if (!ctx || !enabled) return;
  const v = 0.9 + Math.random() * 0.2;
  const T = ctx.currentTime;
  if (s === 'acqua') {
    noiseAt(T, 0.22, 0.07, 2600 * v, { type: 'bandpass', q: 0.9, sweep: 1500, attack: 0.05 });
    voice(T + Math.random() * 0.06, 900 * v, 0.05, 'sine', 0.018, 1.7);
  } else if (s === 'semi') {
    for (let i = 0; i < 5; i++) noiseAt(T + i * 0.05, 0.03, 0.16, 1500 * v + i * 120, { type: 'bandpass', q: 2.5 });
    noiseAt(T + 0.26, 0.16, 0.2, 420 * v, { type: 'lowpass' });
  } else {
    // foglie strappate, un pop e due note contente
    noiseAt(T, 0.14, 0.22, 2200 * v, { type: 'bandpass', q: 1, sweep: 5200 });
    voice(T + 0.05, 240 * v, 0.1, 'sine', 0.16, 2.2);
    [659.25, 880, 1108.7].forEach((f, i) => voice(T + 0.12 + i * 0.07, f, 0.5, 'triangle', 0.045, 1, { rev: 0.4 }));
  }
}

// ───────────────────────── cose di stagione ─────────────────────────

/** Attraversare un mucchio di foglie, un'aiuola, un pupazzo di neve. */
export function playStagione(k: 'aiuola' | 'girasoli' | 'foglie' | 'pupazzo' | 'cumulo') {
  if (!ctx || !enabled) return;
  const T = ctx.currentTime;
  const v = 0.9 + Math.random() * 0.2;
  if (k === 'foglie') {
    // foglie secche che scricchiolano e volano
    noiseAt(T, 0.4, 0.16, 2600 * v, { type: 'bandpass', q: 0.8, sweep: 5200, attack: 0.03 });
    for (let i = 0; i < 9; i++) noiseAt(T + Math.random() * 0.38, 0.018, 0.1, 3500 + Math.random() * 3500, { type: 'bandpass', q: 3 });
  } else if (k === 'pupazzo' || k === 'cumulo') {
    noiseAt(T, 0.16, 0.24, 900 * v, { type: 'lowpass', sweep: 300 });
    noiseAt(T + 0.03, 0.3, 0.07, 3800, { type: 'bandpass', q: 1.2, sweep: 1500 });
    if (k === 'pupazzo') voice(T + 0.1, 320 * v, 0.12, 'triangle', 0.05, 0.6);
  } else noiseAt(T, 0.2, 0.05, 3000 * v, { type: 'bandpass', q: 1, sweep: 4600, attack: 0.05 });
}

// ───────────────────────── forgia del fabbro e vene ─────────────────────────

/** Suoni della forgia: martello sull'incudine, arma riuscita, elemento, gemma, piccone sulla vena. */
export function playForge(s: 'martello' | 'forgiata' | 'elemento' | 'gemma' | 'piccone' | 'vena') {
  if (!ctx || !enabled) return;
  const v = 0.92 + Math.random() * 0.16;
  const T = ctx.currentTime;
  switch (s) {
    case 'martello':
      // colpo sull'incudine: tonfo, schiocco metallico e un anello che vibra a lungo
      drum(T, 62 * v, 0.4);
      noiseAt(T, 0.06, 0.45, 3800 * v, { type: 'bandpass', q: 2 });
      [1, 2.76, 5.4, 8.1].forEach((m, i) => voice(T, 520 * v * m, 0.9 / (1 + i * 0.5), 'sine', 0.06 / (1 + i), 0.995, { rev: 0.5, attack: 0.002 }));
      noiseAt(T + 0.02, 0.25, 0.08, 6000, { type: 'highpass', rev: 0.3 });
      break;
    case 'forgiata':
      // l'arma è pronta: soffio del mantice, accordo che sale e campana chiara
      noiseAt(T, 0.6, 0.18, 500, { sweep: 4000, attack: 0.2, rev: 0.4 });
      [261.63, 329.63, 392, 523.25, 659.25].forEach((f, i) => voice(T + 0.1 + i * 0.08, f, 1.2, 'triangle', 0.05, 1, { rev: 0.6 }));
      bell(T + 0.55, 1046.5, 0.05, 2.2);
      choir(T + 0.3, 261.63, 1.4, 0.025);
      break;
    case 'elemento':
      // l'essenza entra nel metallo: vortice che sale e un coro breve
      noiseAt(T, 0.9, 0.2, 300, { type: 'bandpass', q: 1.5, sweep: 5000, attack: 0.3, rev: 0.5 });
      voice(T + 0.2, 220, 0.9, 'sawtooth', 0.05, 2, { lp: 1800, rev: 0.5 });
      choir(T + 0.5, 329.63, 1.1, 0.03);
      bell(T + 0.85, 880, 0.04, 1.8);
      break;
    case 'gemma':
      // la gemma scatta nell'incastro: clic e tintinnio di cristallo
      noiseAt(T, 0.03, 0.3, 5000, { type: 'bandpass', q: 4 });
      [1760, 2217.46, 2637].forEach((f, i) => voice(T + 0.04 + i * 0.06, f * v, 0.6, 'sine', 0.035, 1, { rev: 0.6 }));
      break;
    case 'piccone':
      // punta sulla roccia: schiocco secco, sasso che si stacca e qualche sassolino
      noiseAt(T, 0.05, 0.4, 2600 * v, { type: 'bandpass', q: 3 });
      voice(T, 1400 * v, 0.12, 'triangle', 0.05, 0.6);
      drum(T, 90 * v, 0.22);
      for (let i = 0; i < 4; i++) noiseAt(T + 0.08 + Math.random() * 0.25, 0.03, 0.06, 3000 + Math.random() * 2000, { type: 'bandpass', q: 5 });
      break;
    case 'vena':
      // la vena si apre: crollo di sassi e il luccichio di quello che c'era dentro
      noiseAt(T, 0.45, 0.25, 700, { sweep: 250 });
      [987.77, 1318.5, 1567.98].forEach((f, i) => voice(T + 0.15 + i * 0.07, f, 0.7, 'sine', 0.035, 1, { rev: 0.5 }));
      break;
  }
}

// ───────────────────────── scambi in due e diario del viaggio ─────────────────────────

/** Il banco degli scambi (posa, sigillo, stretta di mano) e il diario (penna, pagina che si gira). */
export function playBanco(s: 'invito' | 'posa' | 'sigillo' | 'stretta' | 'penna' | 'pagina') {
  if (!ctx || !enabled) return;
  const v = 0.92 + Math.random() * 0.16;
  const T = ctx.currentTime;
  switch (s) {
    case 'invito':
      // due colpetti di nocche sul legno e una nota che chiede
      for (const d of [0, 0.13]) {
        noiseAt(T + d, 0.05, 0.28, 900 * v, { type: 'bandpass', q: 2 });
        voice(T + d, 210 * v, 0.09, 'sine', 0.14, 0.7);
      }
      [523.25, 783.99].forEach((f, i) => voice(T + 0.32 + i * 0.12, f, 0.6, 'triangle', 0.05, 1, { rev: 0.5 }));
      break;
    case 'posa':
      noiseAt(T, 0.05, 0.2, 700 * v, { type: 'bandpass', q: 1.6 });
      voice(T, 170 * v, 0.08, 'sine', 0.1, 0.7);
      break;
    case 'sigillo':
      // il timbro nella ceralacca: tonfo morbido e un filo di metallo
      drum(T, 88 * v, 0.24);
      noiseAt(T + 0.02, 0.12, 0.12, 1400, { sweep: 500 });
      voice(T + 0.05, 1318.5 * v, 0.5, 'sine', 0.025, 1, { rev: 0.5 });
      break;
    case 'stretta':
      // le due parti passano di mano: fruscio che incrocia, monete, accordo largo e campana
      noiseAt(T, 0.5, 0.16, 700, { type: 'bandpass', q: 1, sweep: 3200, attack: 0.15, rev: 0.4 });
      for (let i = 0; i < 7; i++) voice(T + 0.5 + i * 0.055 + Math.random() * 0.02, 1900 + Math.random() * 1500, 0.16, 'triangle', 0.03, 1, { rev: 0.4 });
      drum(T + 0.62, 74, 0.32);
      [261.63, 392, 523.25, 659.25].forEach((f, i) => voice(T + 0.66 + i * 0.07, f, 1.3, 'triangle', 0.05, 1, { rev: 0.6 }));
      bell(T + 0.95, 1046.5, 0.035, 2);
      break;
    case 'penna':
      // tre tratti di penna d'oca sulla carta
      for (const [d, l] of [[0, 0.09], [0.12, 0.06], [0.21, 0.15]] as const) noiseAt(T + d, l, 0.055, 3400 * v, { type: 'bandpass', q: 2.4, sweep: 5200, attack: 0.02 });
      break;
    case 'pagina':
      noiseAt(T, 0.26, 0.13, 900 * v, { type: 'bandpass', q: 0.9, sweep: 4200, attack: 0.08 });
      noiseAt(T + 0.24, 0.07, 0.1, 600, { type: 'lowpass' });
      break;
  }
}

// ───────────────────────── Barrù, il gigante errante ─────────────────────────

/** I suoni del gigante: passi che arrivano da lontano (k = vicinanza 0..1), il richiamo, l'entrata, la caduta. */
export function playGiant(s: 'passo' | 'richiamo' | 'entrata' | 'fase' | 'pestone' | 'caduta' | 'carro' | 'paga' | 'palla' | 'rimbalzo', k = 1) {
  if (!ctx || !enabled) return;
  const v = 0.92 + Math.random() * 0.16;
  const T = ctx.currentTime;
  const q = Math.max(0.05, Math.min(1, k));
  switch (s) {
    case 'passo':
      // un tonfo cupo che fa tremare i vetri: più basso e attutito da lontano
      voice(T, 48 * v, 0.55, 'sine', 0.42 * q, 0.5, { rev: 0.35, lp: 160 + 260 * q });
      noiseAt(T, 0.18, 0.18 * q, 220 + 380 * q, { type: 'lowpass' });
      if (q > 0.5) noiseAt(T + 0.05, 0.3, 0.05 * q, 2400, { type: 'bandpass', q: 1.5, sweep: 900 });
      break;
    case 'richiamo':
      // un corno lontano nella nebbia, due note che scendono, e un vento che sale
      voice(T, 110, 1.6, 'sawtooth', 0.07, 0.94, { lp: 520, attack: 0.35, rev: 0.9, vib: 4 });
      voice(T + 1.1, 82.4, 2.2, 'sawtooth', 0.075, 0.9, { lp: 460, attack: 0.4, rev: 0.9, vib: 3.5 });
      noiseAt(T, 3, 0.06, 300, { type: 'bandpass', q: 1.1, sweep: 1200, attack: 1, rev: 0.6 });
      break;
    case 'entrata':
      // tre tamburi pesanti, un coro basso e la nebbia che soffia
      [0, 0.32, 0.64].forEach((d, i) => drum(T + d, 55 - i * 4, 0.5));
      choir(T + 0.5, 98, 2.4, 0.05, 'sfx', 0.9);
      choir(T + 0.5, 146.8, 2.4, 0.035, 'sfx', 0.9);
      noiseAt(T + 0.2, 2.2, 0.08, 400, { type: 'bandpass', q: 0.9, sweep: 2600, attack: 0.6, rev: 0.7 });
      break;
    case 'fase':
      // il gigante si arrabbia: un rombo che sale e un accordo dissonante
      voice(T, 40, 1.4, 'sawtooth', 0.12, 2.2, { lp: 300, attack: 0.3, rev: 0.5 });
      [116.5, 123.5, 174.6].forEach((f, i) => voice(T + 0.3 + i * 0.05, f, 1.6, 'square', 0.025, 1, { lp: 900, rev: 0.8 }));
      drum(T + 1.2, 50, 0.55);
      break;
    case 'rimbalzo':
      // un pallone enorme che rimbalza lontano: quattro tonfi sempre più fitti, e una nota calda
      [0, 0.62, 1.08, 1.4].forEach((d, i) => { voice(T + d, 92 - i * 4, 0.3, 'sine', 0.3 - i * 0.05, 0.45, { rev: 0.7, lp: 420 }); noiseAt(T + d, 0.08, 0.05, 900, { type: 'lowpass' }); });
      choir(T + 0.4, 196, 2, 0.03, 'sfx', 0.9);
      break;
    case 'palla':
      // il pallone tocca terra: gomma tesa, un tonfo e un lampo di luce
      voice(T, 120 * v, 0.28, 'sine', 0.36 * q, 0.42, { rev: 0.25, lp: 700 });
      noiseAt(T, 0.1, 0.13 * q, 1200, { type: 'lowpass', sweep: 200 });
      voice(T + 0.02, 660 * v, 0.35, 'triangle', 0.035 * q, 0.7, { rev: 0.6 });
      break;
    case 'pestone':
      drum(T, 44 * v, 0.6);
      noiseAt(T, 0.5, 0.22, 500, { type: 'lowpass', sweep: 120 });
      noiseAt(T + 0.04, 0.35, 0.06, 3000, { type: 'bandpass', q: 1, sweep: 800 });
      break;
    case 'caduta':
      // le ginocchia, poi lo schianto lungo a terra e la nebbia che si dirada
      drum(T + 0.9, 52, 0.5);
      drum(T + 2.1, 40, 0.75);
      noiseAt(T + 2.1, 1.6, 0.25, 420, { type: 'lowpass', sweep: 90 });
      choir(T + 2.6, 130.8, 3, 0.04, 'sfx', 1);
      choir(T + 2.6, 196, 3, 0.03, 'sfx', 1);
      noiseAt(T + 3, 2.5, 0.05, 2000, { type: 'bandpass', q: 0.8, sweep: 6000, attack: 1, rev: 0.8 });
      break;
    case 'carro':
      // ruote di legno che cigolano e il campanaccio del bue
      noiseAt(T, 0.25, 0.04 * q, 1400 * v, { type: 'bandpass', q: 3, sweep: 900 });
      bell(T + 0.05, 620 * v, 0.03 * q, 1.2);
      break;
    case 'paga':
      // monete versate nella mano
      for (let i = 0; i < 7; i++) voice(T + i * 0.06, 2200 + Math.random() * 900, 0.14, 'triangle', 0.03, 0.98, { rev: 0.3 });
      tone(523.25, 0.5, 'sine', 0.05, 1, 0.45, { rev: 0.5 });
      tone(783.99, 0.7, 'sine', 0.05, 1, 0.6, { rev: 0.5 });
      break;
  }
}

// ───────────────────────── mare e barca ─────────────────────────

/** Rumori del mare: remi, onde sul fasciame, urti, campane, conche, il faro che si accende. */
export function playMare(
  s: 'remo' | 'onda' | 'urto' | 'salto' | 'campana' | 'conca1' | 'conca2' | 'conca3' | 'stonata' | 'santuario' | 'lente' | 'faro' | 'martello' | 'varo' | 'tuffo' | 'tartaruga' | 'cassa' | 'scoperta' | 'pagina',
  k = 1,
) {
  if (!ctx || !enabled) return;
  const T = ctx.currentTime;
  const q = Math.max(0.05, Math.min(1, k));
  const v = 0.92 + Math.random() * 0.16;
  // una conca: soffio, nota piena che sale appena e le sue armoniche, nell'eco della laguna
  const conca = (f: number, d: number) => {
    noiseAt(T, d * 0.7, 0.05, f * 3, { type: 'bandpass', q: 1.4, attack: 0.12, rev: 0.6 });
    [1, 2, 3.01, 4.02].forEach((m, i) => voice(T + 0.04, f * m, d, i ? 'sine' : 'triangle', 0.13 / (1 + i * 1.7), 1.03, { attack: 0.16, rev: 0.85, vib: 3.5, lp: 2400 }));
  };
  switch (s) {
    case 'remo':
      // scricchiolio dello scalmo, poi la pala che entra e tira l'acqua
      voice(T, 180 * v, 0.09, 'sawtooth', 0.02 * q, 0.8, { lp: 700 });
      noiseAt(T + 0.06, 0.34, 0.12 * q, 620 * v, { type: 'bandpass', q: 0.8, sweep: 1500, attack: 0.05 });
      noiseAt(T + 0.42, 0.2, 0.05 * q, 2600, { type: 'highpass', attack: 0.03 });
      break;
    case 'onda':
      noiseAt(T, 0.8, 0.1 * q, 420 * v, { type: 'lowpass', sweep: 900, attack: 0.22 });
      noiseAt(T + 0.35, 0.5, 0.035 * q, 3200, { type: 'highpass', attack: 0.15 });
      break;
    case 'urto':
      drum(T, 58 * v, 0.34 * q);
      noiseAt(T, 0.1, 0.3 * q, 900 * v, { type: 'bandpass', q: 1.5 });
      voice(T + 0.05, 95 * v, 0.24, 'sawtooth', 0.05 * q, 0.7, { lp: 420 });
      noiseAt(T + 0.1, 0.5, 0.14 * q, 1400, { type: 'bandpass', q: 0.6, attack: 0.04 });
      break;
    case 'salto':
      noiseAt(T, 0.14, 0.06, 1200, { type: 'bandpass', q: 0.8 });
      drum(T + 0.52, 78 * v, 0.22);
      noiseAt(T + 0.56, 0.4, 0.1, 700, { type: 'lowpass', attack: 0.05 });
      break;
    case 'campana':
      bell(T, 392, 0.11, 3.6, 'sfx', 0.7);
      bell(T + 0.55, 392, 0.07, 3, 'sfx', 0.7);
      break;
    case 'conca1':
      conca(98, 1.7);
      break;
    case 'conca2':
      conca(293.66, 1.1);
      break;
    case 'conca3':
      conca(196, 1.4);
      break;
    case 'stonata':
      voice(T, 233, 0.6, 'triangle', 0.06, 0.8, { rev: 0.5 });
      voice(T, 247, 0.6, 'triangle', 0.05, 0.78, { rev: 0.5 });
      break;
    case 'santuario':
      noiseAt(T, 1.6, 0.12, 300, { type: 'lowpass', sweep: 1200, attack: 0.6, rev: 0.4 });
      [146.83, 220, 293.66, 369.99, 440, 587.33].forEach((f, i) => voice(T + 0.25 + i * 0.2, f, 2.6 - i * 0.2, 'triangle', 0.05, 1, { attack: 0.08, rev: 0.85, vib: 3 }));
      break;
    case 'lente':
      noiseAt(T, 0.07, 0.25, 2400, { type: 'bandpass', q: 2 });
      voice(T + 0.05, 880, 1.2, 'sine', 0.05, 1, { rev: 0.6 });
      noiseAt(T + 0.55, 0.06, 0.2, 1500, { type: 'bandpass', q: 2 });
      break;
    case 'faro':
      // la fiamma prende, poi un accordo largo che si apre come la luce
      noiseAt(T, 0.7, 0.2, 500, { sweep: 2600, attack: 0.18, rev: 0.3 });
      drum(T + 0.55, 46, 0.45);
      [146.83, 220, 293.66, 440, 587.33, 739.99].forEach((f, i) => voice(T + 0.6 + i * 0.07, f, 3.4, i < 2 ? 'triangle' : 'sine', 0.055, 1, { attack: 0.35, rev: 0.8, vib: 2.5 }));
      bell(T + 1.5, 587.33, 0.06, 4, 'sfx', 0.8);
      break;
    case 'martello':
      noiseAt(T, 0.05, 0.4, 1700 * v, { type: 'bandpass', q: 2.4 });
      voice(T, 240 * v, 0.08, 'triangle', 0.16, 0.6);
      break;
    case 'varo':
      noiseAt(T, 1.1, 0.2, 260, { type: 'lowpass', sweep: 620, attack: 0.25 });
      voice(T + 0.1, 70, 0.9, 'sawtooth', 0.04, 1.4, { lp: 300, attack: 0.2 });
      break;
    case 'tuffo':
      drum(T, 52, 0.4);
      noiseAt(T, 0.9, 0.3, 900, { type: 'bandpass', q: 0.5, sweep: 350, attack: 0.02 });
      noiseAt(T + 0.18, 0.8, 0.09, 3400, { type: 'highpass', attack: 0.08 });
      break;
    case 'tartaruga':
      voice(T + 0.2, 88, 1.5, 'triangle', 0.13, 1.25, { attack: 0.3, rev: 0.7, vib: 2.5, lp: 700 });
      voice(T + 0.6, 131, 1.2, 'sine', 0.06, 1.2, { attack: 0.3, rev: 0.7 });
      noiseAt(T, 1.1, 0.12, 480, { type: 'lowpass', attack: 0.35 });
      break;
    case 'cassa':
      noiseAt(T, 0.3, 0.16, 900, { type: 'bandpass', q: 0.7, attack: 0.03 });
      drum(T + 0.12, 90, 0.2);
      [659.25, 880, 1174.66].forEach((f, i) => voice(T + 0.24 + i * 0.08, f, 0.5, 'triangle', 0.05, 1, { rev: 0.4 }));
      break;
    case 'scoperta':
      [293.66, 369.99, 440, 587.33, 739.99].forEach((f, i) => voice(T + i * 0.13, f, 1.5 - i * 0.1, 'triangle', 0.055, 1, { attack: 0.02, rev: 0.7 }));
      break;
    case 'pagina':
      noiseAt(T, 0.16, 0.08, 2600 * v, { type: 'bandpass', q: 0.7, attack: 0.04, sweep: 1200 });
      break;
  }
}

// ───────────────────────── cavalcature ─────────────────────────

let zoccoloT = 0;
/** Zoccoli e zampe sul terreno (k = forza 0..1, già scalata con la distanza) e i versi delle bestie. */
export function playMount(s: 'zoccolo' | 'zampa' | 'destriero' | 'lupo' | 'cinghiale' | 'cervo', k = 1, duro = false) {
  if (!ctx || !enabled) return;
  const T = ctx.currentTime;
  const q = Math.max(0.02, Math.min(1, k));
  const v = 0.9 + Math.random() * 0.2;
  switch (s) {
    case 'zoccolo':
      if (T - zoccoloT < 0.045) return;
      zoccoloT = T;
      if (duro) {
        // sulla pietra: due schiocchi legnosi, come noci di cocco
        voice(T, 760 * v, 0.05, 'triangle', 0.085 * q, 0.55, { lp: 2600 });
        noiseAt(T, 0.03, 0.12 * q, 1900 * v, { type: 'bandpass', q: 3 });
      } else {
        voice(T, 120 * v, 0.09, 'sine', 0.13 * q, 0.5);
        noiseAt(T, 0.05, 0.1 * q, 520 * v, { type: 'lowpass' });
      }
      break;
    case 'zampa':
      if (T - zoccoloT < 0.06) return;
      zoccoloT = T;
      voice(T, 85 * v, 0.07, 'sine', 0.09 * q, 0.55);
      noiseAt(T, 0.05, 0.06 * q, 700 * v, { type: 'lowpass' });
      break;
    case 'destriero':
      // nitrito: una nota che sale, trema e scende, con lo sbuffo alla fine
      voice(T, 620 * v, 0.28, 'sawtooth', 0.045 * q, 1.5, { lp: 2400, attack: 0.05, rev: 0.25, vib: 16 });
      voice(T + 0.24, 930 * v, 0.62, 'sawtooth', 0.05 * q, 0.5, { lp: 2200, attack: 0.03, rev: 0.3, vib: 13 });
      noiseAt(T + 0.85, 0.26, 0.12 * q, 900, { type: 'bandpass', q: 0.9, sweep: 380 });
      break;
    case 'lupo':
      // un abbaio profondo e un accenno d'ululato
      voice(T, 190 * v, 0.16, 'sawtooth', 0.09 * q, 0.6, { lp: 900 });
      noiseAt(T, 0.12, 0.12 * q, 700, { type: 'bandpass', q: 1.2 });
      voice(T + 0.24, 330 * v, 0.8, 'triangle', 0.05 * q, 1.35, { attack: 0.16, rev: 0.6, vib: 4 });
      break;
    case 'cinghiale':
      // tre grugniti
      [0, 0.15, 0.27].forEach((d, i) => {
        voice(T + d, (105 + i * 14) * v, 0.12, 'sawtooth', 0.1 * q, 0.7, { lp: 620 });
        noiseAt(T + d, 0.1, 0.12 * q, 420, { type: 'bandpass', q: 1.5 });
      });
      break;
    case 'cervo':
      // bramito dolce e un tintinnio di luna
      voice(T, 246 * v, 0.7, 'triangle', 0.06 * q, 1.18, { attack: 0.14, rev: 0.7, vib: 5 });
      [1318.5, 1760, 2093].forEach((f, i) => voice(T + 0.2 + i * 0.09, f, 0.9, 'sine', 0.022 * q, 1, { rev: 0.7 }));
      break;
  }
}
