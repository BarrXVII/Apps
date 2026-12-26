// Le mani: webcam + MediaPipe quando c'è, altrimenti una mano finta che segue il dito o il mouse.
// Spazio "gioco": x a destra, y in alto, z verso chi guarda; metri, polso all'origine.
import { FilesetResolver, HandLandmarker } from '../lib/vision.js';

export const OSSA = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [10, 11], [11, 12], [9, 13], [13, 14], [14, 15], [15, 16], [13, 17], [17, 18], [18, 19], [19, 20], [0, 17]];
const SINISTRA = 'Left'; // con l'immagine non specchiata il nome dato da MediaPipe è quello vero (controllato su una mano vera)
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Che segno fa la mano? Pugno, punta e null non lanciano mai niente. */
export function leggi(p, prima) {
  const S = dist(p[0], p[9]) || 1e-3, D = (a, b) => dist(p[a], p[b]) / S;
  const su = [8, 12, 16, 20].map(t => dist(p[t], p[0]) > dist(p[t - 2], p[0]) * 1.08 && dist(p[t], p[t - 3]) > S * (t === 20 ? 0.52 : 0.62));
  const giu = [8, 12, 16, 20].map(t => dist(p[t], p[0]) < S * 1.22), pz = D(4, 8), n = su.filter(Boolean).length;
  const fuori = D(4, 6) > 0.62 && D(4, 17) > 0.95; // pollice staccato dalle altre dita
  if (su[0] && su[1] && !su[2] && !su[3] && D(8, 12) < 0.55 && pz > 0.5) return 'due';
  if (su[0] && !su[1] && !su[2] && su[3]) return 'corna';
  if (su[0] && su[1] && su[2] && !su[3] && pz > 0.5) return 'tre';
  if (n === 4 && D(4, 17) < 0.78 && pz > 0.55) return 'quattro';
  if (n === 4 && D(4, 17) > 0.92 && pz > 0.55) return 'palmo';
  if (!su[0] && !su[1] && !su[2] && su[3]) return fuori ? 'telefono' : 'mignolo';
  if (pz < (prima === 'pizzico' ? 0.48 : 0.3) && (prima === 'pizzico' || D(8, 0) > 1.12)) return 'pizzico';
  if (n === 1 && su[0]) return D(4, 6) > 0.69 && D(4, 17) > 1.16 ? 'elle' : 'punta';
  if (n === 0 && D(4, 17) > 1.02 && D(4, 0) > 1.27 && giu[1] && giu[2] && giu[3]) return 'pollice';
  if (giu.every(Boolean)) return 'pugno';
  return null;
}

/** Una mano destra vista dal dorso, nella posa richiesta. */
export function posa(nome) {
  const P = new Array(21); P[0] = [0, 0, 0];
  const base = [[-0.026, 0.088, 0], [-0.004, 0.092, 0.003], [0.017, 0.086, 0.001], [0.036, 0.074, -0.004]], L = [[0.042, 0.026, 0.021], [0.046, 0.029, 0.022], [0.042, 0.027, 0.022], [0.033, 0.021, 0.02]];
  const C = { punta: [0.08, 1.5, 1.6, 1.6], due: [0.05, 0.08, 1.6, 1.65], corna: [0.08, 1.6, 1.6, 0.08], tre: [0.06, 0.05, 0.08, 1.65], palmo: [0.05, 0.03, 0.05, 0.08], pugno: [1.6, 1.65, 1.65, 1.6], pizzico: [0.78, 0.95, 1.1, 1.2], elle: [0.05, 1.55, 1.6, 1.6], mignolo: [1.6, 1.65, 1.6, 0.06], telefono: [1.6, 1.65, 1.6, 0.06], pollice: [1.6, 1.65, 1.65, 1.6], quattro: [0.05, 0.04, 0.05, 0.07], riposo: [0.3, 0.36, 0.42, 0.48] }[nome];
  const ap = { palmo: 0.13, quattro: 0.07, telefono: 0.12, due: 0.0, tre: 0.1, corna: 0.09 }[nome] ?? 0.04;
  for (let f = 0; f < 4; f++) {
    let q = base[f], a = 0; P[5 + f * 4] = q; const s = (f - 1.4) * ap + (nome === 'due' ? [0.07, -0.05, 0, 0][f] : 0);
    for (let k = 0; k < 3; k++) { a += C[f] * (k ? 0.95 : 0.85); q = [q[0] + Math.sin(s) * L[f][k] * Math.cos(a), q[1] + Math.cos(a) * L[f][k], q[2] - Math.sin(a) * L[f][k]]; P[6 + f * 4 + k] = q; }
  }
  P[1] = [-0.024, 0.022, -0.008]; P[2] = [-0.045, 0.045, -0.014];
  if (nome === 'palmo' || nome === 'elle') { P[3] = [-0.066, 0.066, -0.014]; P[4] = [-0.085, 0.084, -0.012]; }
  else if (nome === 'pizzico') { const t = P[8]; P[3] = [t[0] - 0.02, t[1] - 0.034, t[2] + 0.004]; P[4] = [t[0] - 0.004, t[1] - 0.009, t[2] + 0.004]; }
  else if (nome === 'punta') { P[3] = [-0.055, 0.075, -0.03]; P[4] = [-0.045, 0.1, -0.045]; }
  else if (nome === 'telefono') { P[3] = [-0.07, 0.066, -0.012]; P[4] = [-0.098, 0.078, -0.01]; }
  else if (nome === 'pollice') { P[3] = [-0.056, 0.085, -0.014]; P[4] = [-0.06, 0.122, -0.012]; }
  else if (nome === 'riposo') { P[3] = [-0.054, 0.074, -0.03]; P[4] = [-0.05, 0.1, -0.04]; }
  else if (nome === 'quattro') { P[3] = [-0.024, 0.062, -0.03]; P[4] = [0.006, 0.066, -0.032]; }
  else { P[3] = [-0.03, 0.066, -0.045]; P[4] = [-0.004, 0.074, -0.056]; }
  return P;
}

export class Mani {
  constructor() { this.vis = false; this.punto = { x: 0, y: 0 }; this.p = posa('punta'); this.segno = null; this.grezzo = null; this.da = 0; this.persa = 1e9; this.attiva = false; this.finto = null; this.serve = true; this.sinistra = false; this.fermezza = 0; this.vistaDa = 0; }

  async accendi(avviso) {
    const f = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
    this.flusso = f;
    try {
      avviso('Carico il riconoscimento delle mani…');
      const r = await fetch('lib/mano.bin'); if (!r.ok) throw new Error('modello ' + r.status);
      const tot = 7819105, pezzi = []; let n = 0; const rd = r.body.getReader();
      for (;;) { const { done, value } = await rd.read(); if (done) break; pezzi.push(value); n += value.length; avviso(`Carico il riconoscimento delle mani… ${Math.min(99, n / tot * 100 | 0)}%`); }
      const dati = new Uint8Array(n); let k = 0; for (const q of pezzi) { dati.set(q, k); k += q.length; }
      const url = s => new URL(s, document.baseURI).href;
      const fs = { wasmLoaderPath: url('lib/vision_wasm_internal.js'), wasmBinaryPath: url('lib/vision_wasm_internal.wasm') };
      const crea = delegate => HandLandmarker.createFromOptions(fs, { baseOptions: { modelAssetBuffer: dati.slice(), delegate }, runningMode: 'VIDEO', numHands: 1, minHandDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
      avviso('Preparo la magia…');
      try { this.lm = await crea('GPU'); } catch { this.lm = await crea('CPU'); }
      const v = this.video = document.createElement('video'); v.playsInline = true; v.muted = true; v.srcObject = f; await v.play();
      this.attiva = true;
    } catch (e) { this.spegni(); throw e; }
  }
  spegni() { this.flusso?.getTracks().forEach(t => t.stop()); this.attiva = false; this.vis = false; this.segno = null; }

  aggiorna(ora, dt) {
    if (this.finto) { // dito o mouse
      this.vis = true; this.persa = 0; const f = this.finto, k = 1 - Math.exp(-dt * 26);
      this.punto.x = f.x; this.punto.y = f.y; this.segno = f.segno; const q = posa(f.segno);
      this.p = this.p.map((a, i) => a.map((x, j) => x + (q[i][j] - x) * k)); return;
    }
    if (!this.attiva) { this.vis = false; this.segno = null; return; }
    const v = this.video;
    if (!this.serve) { this.vis = false; this.segno = this.grezzo = null; this.im = null; return; }
    if (v.currentTime !== this.ultimo && v.readyState >= 2) {
      this.ultimo = v.currentTime;
      const r = this.lm.detectForVideo(v, ora);
      if (r.landmarks.length) {
        const im = r.landmarks[0], w = r.worldLandmarks[0], o = w[0], pv = this.im?.[0];
        if (this.persa > 300 || !this.vis) this.vistaDa = ora; // quando la mano è entrata nell'inquadratura
        { const m = pv ? Math.hypot(im[0].x - pv.x, im[0].y - pv.y) : 0.1; this.fermezza += (m - this.fermezza) * 0.4; const sx = r.handedness?.[0]?.[0]?.categoryName; if (sx) this.sinistra = sx === SINISTRA; }
        this.im = im;
        const q = w.map(a => [-(a.x - o.x), -(a.y - o.y), a.z - o.z]), nuova = this.persa > 300, ks = nuova ? 1 : 0.55;
        this.p = this.p.map((a, i) => a.map((x, j) => x + (q[i][j] - x) * ks));
        const s = leggi(q, this.segno), a = im[8], b = im[4], pz = s === 'pizzico', tx = pz ? (a.x + b.x) / 2 : a.x, ty = pz ? (a.y + b.y) / 2 : a.y;
        const nx = Math.max(-1, Math.min(1, (0.5 - tx) * 2.7)), ny = Math.max(-1, Math.min(1, (0.46 - ty) * 2.7));
        const vel = Math.hypot(nx - this.punto.x, ny - this.punto.y), kp = nuova ? 1 : Math.min(1, 0.32 + vel * 5); // fermo: liscio; veloce: pronto
        this.punto.x += (nx - this.punto.x) * kp; this.punto.y += (ny - this.punto.y) * kp;
        if (s !== this.grezzo) { this.grezzo = s; this.da = ora; }
        if (ora - this.da > (s === null ? 220 : this.segno === 'pizzico' ? 140 : 90)) this.segno = s;
        this.persa = 0; this.visto = ora; this.vis = true;
      } else this.im = null;
    }
    if (this.vis) { this.persa = ora - this.visto; if (this.persa > 350) { this.vis = false; this.segno = this.grezzo = null; } }
  }

  /** Riquadro della webcam con lo scheletro della mano, come in uno specchio. */
  disegna(c) {
    const x = c.getContext('2d'), W = c.width, H = c.height, v = this.video; if (!v?.videoWidth) return;
    const s = Math.max(W / v.videoWidth, H / v.videoHeight), w = v.videoWidth * s, h = v.videoHeight * s, ox = (W - w) / 2, oy = (H - h) / 2;
    x.save(); x.translate(W, 0); x.scale(-1, 1); x.drawImage(v, ox, oy, w, h);
    if (this.im && this.vis) {
      const P = i => [ox + this.im[i].x * w, oy + this.im[i].y * h], pz = this.segno === 'pizzico';
      x.strokeStyle = pz ? '#fff' : '#ffe98a'; x.lineWidth = W / 90; x.lineCap = 'round'; x.beginPath();
      for (const [a, b] of OSSA) { x.moveTo(...P(a)); x.lineTo(...P(b)); } x.stroke();
      const t = P(8); x.fillStyle = '#fff'; x.beginPath(); x.arc(t[0], t[1], W / 45, 0, 7); x.fill();
      if (pz) { x.lineWidth = W / 120; x.beginPath(); x.arc(t[0], t[1], W / 17, 0, 7); x.stroke(); }
    }
    x.restore();
  }
}
