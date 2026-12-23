/**
 * Texture disegnate a mano per gli effetti: bagliori morbidi, onde d'urto sfrangiate,
 * raggi affusolati, lingue di fuoco, cerchi runici, scie di lama.
 * Gli effetti non sono mai forme piene (anelli, cubi, cilindri lisci): la forma c'è,
 * ma la luce è sfumata, rotta e piena di dettagli, come fuoco ed energia veri.
 */
import * as THREE from 'three';
import { aPixel } from './grana';

const cache = new Map<string, THREE.Texture>();

function make(key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, wrap = false): THREE.Texture {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.userData.shared = true;
  if (wrap) t.repeat.set(2, 1);
  cache.set(key, t);
  return t;
}

/** numeri pseudo-casuali fissi: le texture sono uguali a ogni avvio */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Punto di luce morbido: centro bianco, alone che sfuma. Per le particelle luminose. */
export const glowTex = () =>
  make('glow', 64, 64, (g, w) => {
    const r = w / 2;
    const gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.18, 'rgba(255,255,255,0.95)');
    gr.addColorStop(0.42, 'rgba(255,255,255,0.35)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, w, w);
  });

/** Sbuffo di polvere/fumo: bordo irregolare, più denso al centro. */
export const puffTex = () =>
  make('puff', 64, 64, (g, w) => {
    const rnd = rng(7);
    for (let i = 0; i < 14; i++) {
      const a = rnd() * Math.PI * 2;
      const d = rnd() * w * 0.16;
      const x = w / 2 + Math.cos(a) * d;
      const y = w / 2 + Math.sin(a) * d;
      const rr = w * (0.16 + rnd() * 0.16);
      const gr = g.createRadialGradient(x, y, 0, x, y, rr);
      gr.addColorStop(0, 'rgba(255,255,255,0.45)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, w);
    }
  });

/** Scintilla a stella: quattro punte sottili e un nucleo, per i lampi d'impatto. */
export const flareTex = () =>
  make('flare', 128, 128, (g, w) => {
    const r = w / 2;
    const core = g.createRadialGradient(r, r, 0, r, r, r * 0.5);
    core.addColorStop(0, 'rgba(255,255,255,1)');
    core.addColorStop(0.3, 'rgba(255,255,255,0.6)');
    core.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = core;
    g.fillRect(0, 0, w, w);
    g.globalCompositeOperation = 'lighter';
    for (const [a, len, th] of [[0, 1, 3], [Math.PI / 2, 1, 3], [Math.PI / 4, 0.55, 2], [-Math.PI / 4, 0.55, 2]] as const) {
      g.save();
      g.translate(r, r);
      g.rotate(a);
      const lg = g.createLinearGradient(-r * len, 0, r * len, 0);
      lg.addColorStop(0, 'rgba(255,255,255,0)');
      lg.addColorStop(0.5, 'rgba(255,255,255,1)');
      lg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = lg;
      g.beginPath();
      g.moveTo(-r * len, 0);
      g.lineTo(0, -th);
      g.lineTo(r * len, 0);
      g.lineTo(0, th);
      g.closePath();
      g.fill();
      g.restore();
    }
  });

/**
 * Onda d'urto: una fascia luminosa sfrangiata, rotta in archi di intensità diversa,
 * con un velo che sfuma verso il centro e scintille sul bordo.
 */
export const shockTex = () =>
  make('shock', 256, 256, (g, w) => {
    const r = w / 2;
    const rnd = rng(11);
    const img = g.createImageData(w, w);
    // intensità che varia lungo il giro: archi chiari e tratti più deboli
    const waves = Array.from({ length: 5 }, () => [1 + Math.floor(rnd() * 9), rnd() * 6.28, 0.15 + rnd() * 0.25]);
    for (let y = 0; y < w; y++) {
      for (let x = 0; x < w; x++) {
        const dx = (x - r) / r;
        const dy = (y - r) / r;
        const d = Math.hypot(dx, dy);
        const a = Math.atan2(dy, dx);
        let ang = 0.55;
        for (const [f, p, amp] of waves) ang += Math.sin(a * f + p) * amp;
        ang = Math.max(0.15, Math.min(1, ang));
        // fascia principale vicino al bordo, più netta fuori che dentro
        const band = d < 0.9 ? Math.exp(-(((0.9 - d) / 0.07) ** 2)) : Math.exp(-(((d - 0.9) / 0.035) ** 2));
        const haze = d < 0.9 ? Math.max(0, (d - 0.35) / 0.55) ** 3 * 0.35 : 0;
        const v = Math.min(1, band * ang + haze * (0.5 + ang * 0.5));
        const i = (y * w + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
        img.data[i + 3] = Math.round(v * 255);
      }
    }
    g.putImageData(img, 0, 0);
    // puntini di luce sparsi sul fronte dell'onda
    for (let i = 0; i < 70; i++) {
      const a = rnd() * Math.PI * 2;
      const d = r * (0.8 + rnd() * 0.16);
      const s = 1 + rnd() * 2.5;
      g.fillStyle = `rgba(255,255,255,${0.5 + rnd() * 0.5})`;
      g.fillRect(r + Math.cos(a) * d - s / 2, r + Math.sin(a) * d - s / 2, s, s);
    }
  });

/** Raggio affusolato: luminoso alla base, si assottiglia e svanisce in alto. */
export const streakTex = () =>
  make('streak', 32, 128, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      const t = 1 - y / h; // 0 in basso, 1 in alto (le texture sono capovolte)
      const along = Math.min(1, (1 - t) * 6) * (1 - t) ** 0.6;
      const half = 0.5 * (1 - t * 0.85);
      for (let x = 0; x < w; x++) {
        const u = Math.abs(x / (w - 1) - 0.5) / Math.max(0.02, half);
        const across = Math.max(0, 1 - u * u);
        const v = along * across * (u < 0.25 ? 1 : 0.7);
        const i = (y * w + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
        img.data[i + 3] = Math.round(Math.min(1, v) * 255);
      }
    }
    g.putImageData(img, 0, 0);
  });

/** Lingua di fuoco: base larga e calda, punta che ondeggia, venature chiare. */
export const flameTex = () =>
  make('flame', 64, 128, (g, w, h) => {
    const rnd = rng(23);
    const img = g.createImageData(w, h);
    const ph = Array.from({ length: 3 }, () => rnd() * 6.28);
    for (let y = 0; y < h; y++) {
      const t = 1 - y / h; // 0 base, 1 punta
      const sway = Math.sin(t * 5 + ph[0]) * 0.08 * t + Math.sin(t * 11 + ph[1]) * 0.03 * t;
      const half = 0.42 * Math.sin(Math.PI * Math.min(1, 0.15 + t * 0.95)) * (1 - t * 0.55);
      for (let x = 0; x < w; x++) {
        const u = (x / (w - 1) - 0.5 - sway) / Math.max(0.01, half);
        const body = Math.max(0, 1 - u * u);
        const vein = 0.75 + 0.25 * Math.sin(y * 0.45 + Math.abs(u) * 9 + ph[2]);
        const v = body ** 0.8 * vein * Math.min(1, (1 - t) * 4) * Math.min(1, t * 8 + 0.3);
        const i = (y * w + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
        img.data[i + 3] = Math.round(Math.min(1, v) * 255);
      }
    }
    g.putImageData(img, 0, 0);
  });

/**
 * Energia che scorre: fili verticali di luce di spessori diversi, ripetibili in alto
 * e di lato. Si fa scorrere sulle colonne e sui fasci perché sembrino vivi.
 */
export const energyTex = () =>
  make(
    'energy',
    128,
    128,
    (g, w, h) => {
      const rnd = rng(31);
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 46; i++) {
        const x = rnd() * w;
        const y0 = rnd() * h;
        const len = h * (0.25 + rnd() * 0.6);
        const th = 1 + rnd() * 4;
        const a = 0.25 + rnd() * 0.6;
        for (const off of [-h, 0, h]) {
          for (const ox of [-w, 0, w]) {
            const lg = g.createLinearGradient(0, y0 + off, 0, y0 + off + len);
            lg.addColorStop(0, 'rgba(255,255,255,0)');
            lg.addColorStop(0.5, `rgba(255,255,255,${a})`);
            lg.addColorStop(1, 'rgba(255,255,255,0)');
            g.fillStyle = lg;
            g.fillRect(x + ox - th / 2, y0 + off, th, len);
          }
        }
      }
    },
    true,
  );

/**
 * Cerchio runico: tre anelli, un esagramma, rune incise tutt'attorno e piccoli
 * segni sul bordo. Tutto in bianco: il colore lo dà il materiale.
 */
export const runeTex = () =>
  make('rune', 256, 256, (g, w) => {
    const r = w / 2;
    const rnd = rng(5);
    g.translate(r, r);
    g.strokeStyle = 'rgba(255,255,255,1)';
    g.fillStyle = 'rgba(255,255,255,1)';
    g.shadowColor = 'rgba(255,255,255,0.9)';
    g.shadowBlur = 6;
    const circle = (rr: number, lw: number) => {
      g.lineWidth = lw;
      g.beginPath();
      g.arc(0, 0, rr, 0, Math.PI * 2);
      g.stroke();
    };
    circle(r * 0.95, 3);
    circle(r * 0.86, 1.5);
    circle(r * 0.56, 2);
    circle(r * 0.18, 1.5);
    // tacche sul bordo
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const l = i % 6 === 0 ? 0.07 : 0.03;
      g.lineWidth = i % 6 === 0 ? 2 : 1;
      g.beginPath();
      g.moveTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86);
      g.lineTo(Math.cos(a) * r * (0.86 + l), Math.sin(a) * r * (0.86 + l));
      g.stroke();
    }
    // esagramma
    g.lineWidth = 2;
    for (const off of [0, Math.PI / 3]) {
      g.beginPath();
      for (let i = 0; i <= 3; i++) {
        const a = off + (i / 3) * Math.PI * 2 - Math.PI / 2;
        const x = Math.cos(a) * r * 0.56;
        const y = Math.sin(a) * r * 0.56;
        if (i === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
    // rune: piccoli glifi fatti di segmenti, nella fascia tra i due anelli
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      g.save();
      g.rotate(a);
      g.translate(0, -r * 0.71);
      g.lineWidth = 1.6;
      g.beginPath();
      const s = r * 0.07;
      g.moveTo(0, -s);
      g.lineTo(0, s);
      const k = Math.floor(rnd() * 4);
      if (k === 0) {
        g.moveTo(0, -s * 0.3);
        g.lineTo(s * 0.7, -s);
      } else if (k === 1) {
        g.moveTo(-s * 0.6, -s * 0.5);
        g.lineTo(s * 0.6, s * 0.1);
      } else if (k === 2) {
        g.moveTo(0, 0);
        g.lineTo(s * 0.6, s * 0.6);
        g.moveTo(0, 0);
        g.lineTo(-s * 0.6, s * 0.6);
      } else {
        g.moveTo(-s * 0.6, -s);
        g.lineTo(s * 0.6, -s);
      }
      g.stroke();
      g.restore();
    }
    // punti di luce agli angoli della stella
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      g.beginPath();
      g.arc(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56, 3.5, 0, Math.PI * 2);
      g.fill();
    }
  });

/**
 * Scia di lama, in coordinate polari: u va dalla coda (0) alla testa (1),
 * v dall'interno (0) al filo esterno (1). Il filo è bianco e netto, dentro
 * restano strisce di vento che si sfilacciano verso la coda.
 */
export const arcTex = () =>
  make('arc', 256, 64, (g, w, h) => {
    const rnd = rng(17);
    const img = g.createImageData(w, h);
    const lines = Array.from({ length: 9 }, () => [0.15 + rnd() * 0.7, 0.3 + rnd() * 0.6, rnd() * 0.5]);
    for (let y = 0; y < h; y++) {
      const v = 1 - y / (h - 1);
      for (let x = 0; x < w; x++) {
        const u = x / (w - 1);
        const tail = u ** 1.6 * Math.min(1, (1 - u) * 14);
        const edge = Math.exp(-(((1 - v) / 0.09) ** 2));
        let wind = 0;
        for (const [lv, len, st] of lines) {
          if (u < st || u > st + len) continue;
          wind += Math.exp(-(((v - lv) / 0.025) ** 2)) * 0.55;
        }
        const body = v ** 2.2 * 0.45;
        const a = Math.min(1, (edge + wind + body) * tail);
        const i = (y * w + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
        img.data[i + 3] = Math.round(a * 255);
      }
    }
    g.putImageData(img, 0, 0);
  });

/** Settore di corona con UV polari (u lungo l'arco, v dal bordo interno a quello esterno). */
export function arcGeometry(arc: number, inner: number, segs = 32, start = -arc / 2): THREE.BufferGeometry {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const a = start + t * arc;
    for (const [rr, v] of [[inner, 0], [1, 1]] as const) {
      pos.push(Math.cos(a) * rr, Math.sin(a) * rr, 0);
      uv.push(t, v);
    }
    if (i < segs) {
      const b = i * 2;
      idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  return geo;
}

/** Disco a terra con UV normali, per onde d'urto e cerchi runici. */
let disc: THREE.PlaneGeometry | null = null;
export function discGeo(): THREE.PlaneGeometry {
  if (!disc) {
    disc = new THREE.PlaneGeometry(2, 2);
    disc.rotateX(-Math.PI / 2);
    disc.userData.shared = true;
  }
  return disc;
}

/** Quadrato verticale per sprite rivolti alla camera. */
let quad: THREE.PlaneGeometry | null = null;
export function quadGeo(): THREE.PlaneGeometry {
  if (!quad) {
    quad = new THREE.PlaneGeometry(1, 1);
    quad.userData.shared = true;
  }
  return quad;
}

/** Raggio verticale: la base sta sull'origine, così basta scalarlo in altezza. */
let ray: THREE.PlaneGeometry | null = null;
export function rayGeo(): THREE.PlaneGeometry {
  if (!ray) {
    ray = new THREE.PlaneGeometry(1, 1);
    ray.translate(0, 0.5, 0);
    ray.userData.shared = true;
  }
  return ray;
}

/** Colonna di energia aperta: il colore dei vertici sfuma in alto e in basso. */
export function columnGeo(rTop: number, rBot: number, h: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(rTop, rBot, h, 18, 8, true);
  const pos = geo.attributes.position;
  const cols: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, pos.getY(i) / h + 0.5)); // oltre 1 la potenza darebbe NaN (bordo nero)
    const k = Math.min(1, t * 5) * (1 - t) ** 1.4;
    cols.push(k, k, k);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  return geo;
}

/** Materiale additivo con texture: luce, non superficie. */
export function glowMat(map: THREE.Texture, color: THREE.ColorRepresentation, opacity = 1, extra: THREE.MeshBasicMaterialParameters = {}): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, ...extra });
  m.userData.steady = true;
  return aPixel(m);
}

/** La stessa luce, ma morbida: per lampade, finestre e falò, che restano fermi nel mondo mentre la camera si muove. */
export function glowMatMorbido(map: THREE.Texture, color: THREE.ColorRepresentation, opacity = 1, extra: THREE.MeshBasicMaterialParameters = {}): THREE.MeshBasicMaterial {
  const m = new THREE.MeshBasicMaterial({ map, color, transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, ...extra });
  m.userData.steady = true;
  return m;
}

/**
 * Getto a ventaglio, in coordinate polari: u attraverso il ventaglio, v dal centro al bordo.
 * Lingue di luce che partono dall'eroe e si allargano, fronte sfrangiato e chiaro.
 */
export const fanTex = () =>
  make('fan', 128, 128, (g, w, h) => {
    const rnd = rng(41);
    const img = g.createImageData(w, h);
    const tongues = Array.from({ length: 11 }, () => [rnd(), 0.02 + rnd() * 0.05, 0.6 + rnd() * 0.4]);
    for (let y = 0; y < h; y++) {
      const v = 1 - y / (h - 1);
      for (let x = 0; x < w; x++) {
        const u = x / (w - 1);
        const side = Math.min(1, Math.min(u, 1 - u) * 6);
        let t = 0;
        for (const [c, wd, reach] of tongues) {
          if (v > reach) continue;
          t += Math.exp(-(((u - c) / (wd * (0.4 + v))) ** 2)) * (0.5 + v * 0.5);
        }
        const front = Math.exp(-(((v - 0.88 - Math.sin(u * 23) * 0.04) / 0.06) ** 2));
        const body = v ** 1.5 * 0.35;
        const a = Math.min(1, (t * 0.7 + front + body) * side * Math.min(1, v * 5));
        const i = (y * w + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
        img.data[i + 3] = Math.round(a * 255);
      }
    }
    g.putImageData(img, 0, 0);
  });

/** Luna piena con crateri e un alone morbido. */
export const moonTex = () =>
  make('moon', 128, 128, (g, w) => {
    const r = w / 2;
    const halo = g.createRadialGradient(r, r, r * 0.4, r, r, r);
    halo.addColorStop(0, 'rgba(255,255,255,0.6)');
    halo.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, w, w);
    const disc = g.createRadialGradient(r * 0.85, r * 0.85, 0, r, r, r * 0.44);
    disc.addColorStop(0, 'rgba(255,255,255,1)');
    disc.addColorStop(1, 'rgba(225,225,235,1)');
    g.fillStyle = disc;
    g.beginPath();
    g.arc(r, r, r * 0.44, 0, Math.PI * 2);
    g.fill();
    const rnd = rng(3);
    for (let i = 0; i < 9; i++) {
      const a = rnd() * Math.PI * 2;
      const d = rnd() * r * 0.32;
      g.fillStyle = `rgba(150,150,175,${0.35 + rnd() * 0.3})`;
      g.beginPath();
      g.arc(r + Math.cos(a) * d, r + Math.sin(a) * d, 2 + rnd() * 7, 0, Math.PI * 2);
      g.fill();
    }
  });

/** Sprite che guarda sempre la camera, con luce additiva. */
export function glowSprite(map: THREE.Texture, color: THREE.ColorRepresentation, size: number, opacity = 1): THREE.Sprite {
  const m = new THREE.SpriteMaterial({ map, color, transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  m.userData.steady = true;
  const s = new THREE.Sprite(aPixel(m));
  s.scale.setScalar(size);
  return s;
}

export function glowSpriteMorbido(map: THREE.Texture, color: THREE.ColorRepresentation, size: number, opacity = 1): THREE.Sprite {
  const m = new THREE.SpriteMaterial({ map, color, transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
  m.userData.steady = true;
  const s = new THREE.Sprite(m);
  s.scale.setScalar(size);
  return s;
}

/**
 * Sasso o cristallo irregolare: un icosaedro con i vertici spostati a caso,
 * così ogni pezzo ha facce storte e spigoli diversi.
 */
export function jaggedGeo(rough = 0.35, seed = Math.random() * 1e9): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, 0);
  const p = g.attributes.position;
  const rnd = rng(seed);
  const k = new Map<string, number>();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let f = k.get(key);
    if (f === undefined) {
      f = 1 - rough / 2 + rnd() * rough;
      k.set(key, f);
    }
    p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f);
  }
  g.computeVertexNormals();
  return g;
}

/** Guglia storta (roccia, ghiaccio, rovi): un cono a gradini con spigoli spostati, la base sull'origine. */
export function spireGeo(w: number, h: number, seed = Math.random() * 1e9): THREE.BufferGeometry {
  const g = new THREE.ConeGeometry(w, h, 6, 3);
  g.translate(0, h / 2, 0);
  const p = g.attributes.position;
  const rnd = rng(seed);
  const k = new Map<string, [number, number, number]>();
  const lean = [(rnd() - 0.5) * w * 0.8, (rnd() - 0.5) * w * 0.8];
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let d = k.get(key);
    if (!d) {
      const y = p.getY(i) / h;
      const f = y > 0.99 ? 1 : 0.7 + rnd() * 0.6;
      d = [f, lean[0] * y * y, lean[1] * y * y];
      k.set(key, d);
    }
    p.setXYZ(i, p.getX(i) * d[0] + d[1], p.getY(i), p.getZ(i) * d[0] + d[2]);
  }
  g.computeVertexNormals();
  g.userData.height = h;
  return g;
}

/**
 * Barriera curva della parata: un arco di cilindro davanti all'eroe, che sfuma in alto, in basso
 * e ai lati (niente bordi netti), con una nervatura a esagoni appena accennata nei colori dei vertici.
 */
export function guardGeo(r = 0.78, h = 1.3, arc = 1.9): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(r, r * 0.92, h, 22, 10, true, -arc / 2, arc);
  const pos = geo.attributes.position;
  const cols: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, pos.getY(i) / h + 0.5)); // oltre 1 la potenza darebbe NaN (bordo nero)
    const ang = Math.atan2(pos.getX(i), pos.getZ(i));
    const side = 1 - Math.min(1, Math.abs(ang) / (arc / 2)) ** 2;
    const vert = Math.min(1, t * 3.5) * Math.min(1, (1 - t) * 2.2);
    // un motivo a celle che pulsa con l'energia: più chiaro sulle "cuciture"
    const cell = 0.75 + 0.25 * Math.abs(Math.sin(ang * 9) * Math.sin(t * 12));
    const k = side * vert * cell;
    cols.push(k, k, k);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  return geo;
}

/** nota musicale bianca con alone: le colora il materiale (Cassio) */
export const noteTex = (k = 0) =>
  make(`note${k}`, 64, 64, (g, w, h) => {
    const glow = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    glow.addColorStop(0, 'rgba(255,255,255,0.45)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    g.strokeStyle = '#ffffff';
    g.lineWidth = 4;
    g.lineCap = 'round';
    // testa ovale inclinata, gambo e coda (croma) o due teste unite (biscroma)
    const head = (x: number, y: number) => {
      g.save();
      g.translate(x, y);
      g.rotate(-0.45);
      g.beginPath();
      g.ellipse(0, 0, 8, 5.5, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    };
    if (k === 0) {
      head(26, 46);
      g.beginPath();
      g.moveTo(33, 44);
      g.lineTo(33, 14);
      g.quadraticCurveTo(44, 22, 44, 32);
      g.stroke();
    } else {
      head(20, 48);
      head(42, 42);
      g.beginPath();
      g.moveTo(27, 46);
      g.lineTo(27, 18);
      g.lineTo(49, 12);
      g.lineTo(49, 40);
      g.stroke();
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(27, 22);
      g.lineTo(49, 16);
      g.stroke();
    }
  });

/** fascia d'acqua che si ripete: fondo trasparente in basso, cresta chiara e schiuma in alto */
export const waveTex = () =>
  make(
    'wave',
    128,
    64,
    (g, w, h) => {
      const r = rng(77);
      const grad = g.createLinearGradient(0, h, 0, 0);
      grad.addColorStop(0, 'rgba(255,255,255,0)');
      grad.addColorStop(0.45, 'rgba(255,255,255,0.35)');
      grad.addColorStop(0.8, 'rgba(255,255,255,0.75)');
      grad.addColorStop(1, 'rgba(255,255,255,0.15)');
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
      // venature d'acqua che salgono
      g.strokeStyle = 'rgba(255,255,255,0.5)';
      g.lineWidth = 1.5;
      for (let i = 0; i < 14; i++) {
        const x = r() * w;
        g.beginPath();
        g.moveTo(x, h);
        g.bezierCurveTo(x + 6, h * 0.7, x - 6, h * 0.4, x + r() * 8, h * 0.15);
        g.stroke();
      }
      // schiuma sulla cresta
      for (let i = 0; i < 40; i++) {
        g.fillStyle = `rgba(255,255,255,${0.6 + r() * 0.4})`;
        g.beginPath();
        g.arc(r() * w, 4 + r() * 10, 1 + r() * 3, 0, Math.PI * 2);
        g.fill();
      }
    },
    true,
  );

/** ruota dentata luminosa con il mozzo vuoto e i denti smussati (l'ingranaggio di Malachia) */
export const gearTex = () =>
  make('gear', 128, 128, (g, w) => {
    const r = w / 2;
    const halo = g.createRadialGradient(r, r, r * 0.3, r, r, r);
    halo.addColorStop(0, 'rgba(255,255,255,0.35)');
    halo.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, w, w);
    g.translate(r, r);
    g.shadowColor = 'rgba(255,255,255,0.9)';
    g.shadowBlur = 8;
    g.fillStyle = 'rgba(255,255,255,0.95)';
    g.beginPath();
    const teeth = 9;
    for (let i = 0; i < teeth * 4; i++) {
      const a = (i / (teeth * 4)) * Math.PI * 2;
      const out = i % 4 === 1 || i % 4 === 2;
      const rr = out ? r * 0.62 : r * 0.48;
      if (i) g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    g.closePath();
    // mozzo e quattro fori: la luce passa attraverso
    g.moveTo(r * 0.16, 0);
    g.arc(0, 0, r * 0.16, 0, Math.PI * 2, true);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const cx = Math.cos(a) * r * 0.32;
      const cy = Math.sin(a) * r * 0.32;
      g.moveTo(cx + r * 0.07, cy);
      g.arc(cx, cy, r * 0.07, 0, Math.PI * 2, true);
    }
    g.fill('evenodd');
  });

/** Tutte le luci degli effetti: dipingerle la prima volta che servono fermava la battaglia (l'onda d'urto, 60 millesimi). */
export const teleEffetti = () => [glowTex(), puffTex(), flareTex(), shockTex(), streakTex(), flameTex(), energyTex(), runeTex(), arcTex(), fanTex(), moonTex(), noteTex(0), noteTex(1), waveTex(), gearTex()];
