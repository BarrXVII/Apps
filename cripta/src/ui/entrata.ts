// L'interfaccia delle entrate dei boss: bande da cinema, fascia di pericolo incisa nella materia del
// posto, barra della vita che cade dall'alto e si riempie, nome e frase. Non ha orologi suoi: la muove
// il copione di render/entrate.ts, così resta incollata a quello che succede nel mondo.
import { h } from './dom';
import { onKeys } from './story';
import { rankRoman } from '../game/rematch';
import { backOut, clamp01, easeInQuad, easeOutCubic, easeOutQuad } from '../render/motion';
import type { Copione } from '../render/entrate';

type Fascia = NonNullable<Copione['fascia']>;

const caso = (n: number) => {
  const x = Math.sin(n * 91.7 + 47.3) * 24634.6345;
  return x - Math.floor(x);
};

/** materie: [scura, media, chiara, bordo di luce], colore delle incisioni accese */
const MATERIE: Record<Fascia['tema'], { c: [string, string, string, string]; acceso: string; brace: string }> = {
  pietra: { c: ['#26231f', '#4a463d', '#625d50', '#8f8874'], acceso: '#ffc23a', brace: '#8a3d0c' },
  ottone: { c: ['#2c1c0c', '#6b4619', '#96682a', '#e0b25c'], acceso: '#8ff0ff', brace: '#1c5a6e' },
  sabbia: { c: ['#3a2612', '#7d5a2e', '#a67d44', '#e2c07e'], acceso: '#ffe08a', brace: '#4a2408' },
  ghiaccio: { c: ['#12243a', '#2f5a80', '#5a92b8', '#dff6ff'], acceso: '#ffffff', brace: '#0f3456' },
  lava: { c: ['#140c0a', '#2e211d', '#45332c', '#6d5548'], acceso: '#ffd24a', brace: '#e2410c' },
};

/** rune a tratti, 5×7: incise una dopo l'altra lungo i bordi */
const RUNE = ['1000111001010011000010000', '1000110001111111000110001', '0010001110101010010000100', '1000101010001000101010001', '1110010010111001001000100', '0010001010100010101000100'];

/** Dipinge la fascia a bassa risoluzione: bordi sbrecciati, crepe, denti di pericolo, rune, scritta scolpita. */
function dipingi(w: number, alto: number, f: Fascia): { base: HTMLCanvasElement; luce: HTMLCanvasElement; taglio: Int8Array } {
  const M = MATERIE[f.tema];
  const nuovo = () => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = alto;
    return c;
  };
  const base = nuovo();
  const luce = nuovo();
  const g = base.getContext('2d')!;
  const l = luce.getContext('2d')!;
  // sagoma sbrecciata: ogni blocco di pietra ha la sua altezza, con qualche morso
  const su = new Int8Array(w);
  const giu = new Int8Array(w);
  let bx = 0;
  let k = 0;
  while (bx < w) {
    const l2 = 14 + Math.floor(caso(k * 3.1) * 22);
    const a = 3 + Math.floor(caso(k) * 4);
    const b = 3 + Math.floor(caso(k + 50) * 4);
    for (let x = bx; x < Math.min(w, bx + l2); x++) {
      const q = Math.min(x - bx, bx + l2 - 1 - x);
      su[x] = a + (q < 2 ? 2 - q : 0) + (caso(x * 1.3) > 0.88 ? 1 : 0);
      giu[x] = b + (q < 2 ? 2 - q : 0) + (caso(x * 2.9) > 0.88 ? 1 : 0);
    }
    bx += l2;
    k++;
  }
  for (let x = 0; x < w; x++) {
    const y0 = su[x];
    const y1 = alto - giu[x];
    for (let y = y0; y < y1; y++) {
      const n = caso(Math.floor(x / 2) * 7.7 + Math.floor(y / 2) * 131);
      let c = M.c[1];
      if (n > 0.8) c = M.c[2];
      else if (n < 0.16) c = M.c[0];
      if (y === y0) c = M.c[3];
      else if (y === y0 + 1) c = M.c[2];
      else if (y >= y1 - 2) c = M.c[0];
      g.fillStyle = c;
      g.fillRect(x, y, 1, 1);
    }
    // solco sotto e sopra il campo centrale
    g.fillStyle = M.c[0];
    g.fillRect(x, 13, 1, 1);
    g.fillRect(x, alto - 14, 1, 1);
    g.fillStyle = M.c[3];
    if (caso(x * 4.4) > 0.3) g.fillRect(x, alto - 13, 1, 1);
  }
  // il campo della scritta è scavato: più scuro, così le lettere accese si leggono su ogni materia
  g.fillStyle = '#0a060480';
  g.fillRect(0, 14, w, alto - 28);
  // giunti fra i blocchi e crepe
  for (let i = 0; i < w / 26; i++) {
    let x = Math.floor(caso(i * 5.5) * w);
    let y = caso(i) > 0.5 ? 4 : alto - 5;
    const d = y < alto / 2 ? 1 : -1;
    for (let j = 0; j < 9 + caso(i + 9) * 14; j++) {
      g.fillStyle = M.c[0];
      g.fillRect(x, y, 1, 1);
      if (f.tema === 'lava') {
        l.fillStyle = M.brace;
        l.fillRect(x, y, 1, 1);
      }
      y += d;
      if (caso(i * 13 + j) > 0.55) x += caso(i * 17 + j) > 0.5 ? 1 : -1;
    }
  }
  const mezzo = Math.floor(w / 2);
  // la scritta: caratteri del gioco scolpiti (ombra incisa, filo di luce)
  const t = nuovo();
  const tg = t.getContext('2d', { willReadFrequently: true })!;
  tg.font = `700 ${alto - 25}px 'Cifre', 'Pixelify Sans', monospace`;
  tg.textAlign = 'center';
  tg.textBaseline = 'middle';
  tg.fillStyle = '#fff';
  const larga = Math.min(w * 0.8, tg.measureText(f.testo).width);
  tg.fillText(f.testo, mezzo, alto / 2 + 1, w * 0.8);
  const px = tg.getImageData(0, 0, w, alto).data;
  const pieno = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < alto && px[(y * w + x) * 4 + 3] > 110;
  for (let y = 0; y < alto; y++)
    for (let x = 0; x < w; x++) {
      if (pieno(x, y)) {
        g.fillStyle = M.brace;
        g.fillRect(x, y, 1, 1);
        l.fillStyle = M.acceso;
        l.fillRect(x, y, 1, 1);
      } else if (pieno(x + 1, y) || pieno(x, y + 1) || pieno(x + 1, y + 1)) {
        g.fillStyle = M.c[0];
        g.fillRect(x, y, 1, 1);
      } else if (pieno(x - 1, y) || pieno(x, y - 1)) {
        g.fillStyle = M.c[3];
        g.fillRect(x, y, 1, 1);
      }
    }
  // denti di pericolo: zanne inclinate ai due lati della scritta, scheggiate, mai righe lisce
  const bordo = larga / 2 + 12;
  for (let i = 0; ; i++) {
    const d = bordo + i * 13;
    if (d > mezzo + 12) break;
    for (const s of [-1, 1]) {
      const alta = alto - 32;
      const manca = caso(i * 3 + s) > 0.82 ? 0.45 : 1;
      for (let j = 0; j < alta * manca; j++) {
        const largo = Math.round(7 * (1 - (j / alta) * 0.45) - (caso(i * 31 + j) > 0.8 ? 1 : 0));
        const x0 = Math.round(mezzo + s * (d + j * 0.45)) - (s < 0 ? largo : 0);
        const y = 16 + j;
        g.fillStyle = M.brace;
        g.fillRect(x0, y, largo, 1);
        g.fillStyle = M.c[0];
        g.fillRect(x0 - 1, y, 1, 1);
        l.fillStyle = M.acceso;
        l.globalAlpha = 0.85 - (j / alta) * 0.45;
        l.fillRect(x0, y, largo, 1);
        l.globalAlpha = 1;
      }
    }
  }
  // rune lungo i due bordi
  for (let i = 0; i * 11 < w; i++)
    for (const y of [6, alto - 11]) {
      const r = RUNE[Math.floor(caso(i * 7 + y) * RUNE.length)];
      if (caso(i + y * 3) > 0.86) continue;
      for (let q = 0; q < 25; q++) {
        if (r[q] !== '1') continue;
        g.fillStyle = M.c[0];
        g.fillRect(3 + i * 11 + (q % 5), y + Math.floor(q / 5), 1, 1);
        l.fillStyle = M.acceso;
        l.globalAlpha = 0.6;
        l.fillRect(3 + i * 11 + (q % 5), y + Math.floor(q / 5), 1, 1);
        l.globalAlpha = 1;
      }
    }
  // dove si spezzerà: una frattura a zig zag
  const taglio = new Int8Array(w);
  let y = Math.floor(alto / 2);
  for (let x = 0; x < w; x++) {
    if (x % 3 === 0) y += Math.round((caso(x * 0.71) - 0.5) * 7);
    y = Math.max(15, Math.min(alto - 15, y));
    taglio[x] = y;
  }
  return { base, luce, taglio };
}

export interface EntrataVista {
  passo(T: number): void;
  chiudi(): void;
}

export function entrataOverlay(
  parent: HTMLElement,
  b: { title: string; epithet: string; line: string; color: string; barra: string; rank?: number },
  o: { copione: Copione; calm: boolean; arrivo: number; ruggito: number; fine: number },
  salta: () => void,
): EntrataVista {
  let chiusa = false;
  const testa = h('small', null, b.epithet);
  const nome = h('b', null, b.title);
  const sopra = h('span', { class: 'boss-name' }, b.barra);
  const riga = h('i', { class: 'boss-rule', 'aria-hidden': 'true' });
  // chi non parla (il Colosso) non ha virgolette vuote
  const frase = h('em', { hidden: !/\p{L}/u.test(b.line) }, `«${b.line}»`);
  const card = h('div', { class: 'boss-card ent-card', style: { '--bc': b.color } }, testa, nome, riga, frase);
  const su = h('div', { class: 'cine-bar top' });
  const giu = h('div', { class: 'cine-bar bottom' });
  const pieno = h('i', { class: 'fill' });
  const scia = h('i', { class: 'trail' });
  const barra = h(
    'div',
    { class: `boss-bar ent-barra${b.rank ? ' ranked' : ''}`, style: b.rank ? { '--ec': b.color } : {} },
    sopra,
    h('div', { class: 'boss-frame' }, h('span', { class: 'skull l' }), b.rank ? h('span', { class: 'boss-rank' }, rankRoman(b.rank)) : null, h('div', { class: 'boss-track' }, scia, pieno), h('span', { class: 'skull r' })),
  );
  const box = h('div', { class: 'boss-intro', role: 'dialog', 'aria-label': b.title }, su, giu);
  // la fascia: una tela a pixel grossi, larga quanto lo schermo
  let tela: HTMLCanvasElement | null = null;
  let f: ReturnType<typeof dipingi> | null = null;
  let g: CanvasRenderingContext2D | null = null;
  const ALTA = 46;
  const ARIA = 40;
  let larga = 0;
  if (o.copione.fascia) {
    const px = Math.max(2, Math.min(4, Math.round(window.innerHeight / 200)));
    larga = Math.ceil(window.innerWidth / px);
    tela = h('canvas', { class: 'ent-fascia', 'aria-hidden': 'true' }) as HTMLCanvasElement;
    tela.width = larga;
    tela.height = ALTA + ARIA * 2;
    tela.style.width = `${larga * px}px`;
    tela.style.height = `${(ALTA + ARIA * 2) * px}px`;
    f = dipingi(larga, ALTA, o.copione.fascia);
    g = tela.getContext('2d')!;
    box.append(tela);
  }
  box.append(card, barra, h('button', { class: 'btn tiny cine-skip', type: 'button' }, 'Salta ›'));
  const via = (e: Event) => {
    e.preventDefault();
    e.stopPropagation();
    salta();
  };
  box.addEventListener('pointerdown', via);
  const off = onKeys(via as (e: KeyboardEvent) => void);
  parent.append(box);
  document.body.classList.add('cine');

  let ultimo = -1;
  /** la fascia: entra di lato a blocchi, tre lampi (mai più di tre al secondo), si spezza all'arrivo */
  const fascia = (T: number) => {
    if (!g || !f || !tela) return;
    const M = MATERIE[o.copione.fascia!.tema];
    const spezza = o.arrivo;
    const vista = T > 0.3 && T < spezza + 0.75;
    tela.style.visibility = vista ? 'visible' : 'hidden';
    if (!vista) return;
    // disegnata a 30 al secondo: i pezzi si muovono a scatti di pixel, come il resto
    const passo = Math.floor(T * 30);
    if (passo === ultimo) return;
    ultimo = passo;
    g.clearRect(0, 0, tela.width, tela.height);
    // tre accensioni, una ogni 0,45 s: salgono in fretta e si spengono piano
    let acceso = 0.55;
    for (let i = 0; i < 3; i++) {
      const t = T - 0.62 - i * 0.45;
      if (t > 0) acceso = Math.max(acceso, o.calm ? 0.6 : clamp01(t / 0.06) * (1 - clamp01((t - 0.12) / 0.3) * 0.72));
    }
    if (T < spezza) {
      // i blocchi arrivano dai due lati e si incastrano al centro
      const n = 12;
      const bw = Math.ceil(larga / n);
      for (let i = 0; i < n; i++) {
        const lato = i < n / 2 ? -1 : 1;
        const dal = Math.abs(i - (n - 1) / 2);
        const k = easeOutCubic(clamp01((T - 0.32 - (n / 2 - dal) * 0.022) / 0.24));
        const dx = Math.round(lato * (1 - k) * larga * 0.7);
        const trema = T > spezza - 0.32 ? Math.round((caso(i + passo * 3) - 0.5) * 3) : 0;
        g.globalAlpha = 1;
        g.drawImage(f.base, i * bw, 0, bw, ALTA, i * bw + dx, ARIA + trema, bw, ALTA);
        g.globalAlpha = acceso;
        g.drawImage(f.luce, i * bw, 0, bw, ALTA, i * bw + dx, ARIA + trema, bw, ALTA);
      }
    } else {
      // spaccata: metà su, metà giù, ogni pezzo con la sua inclinazione; schegge che volano
      const t = T - spezza;
      const d = easeOutQuad(t / 0.5) * (ARIA + ALTA) + easeInQuad(t / 0.75) * 30;
      const sfuma = 1 - clamp01((t - 0.4) / 0.3);
      for (let x = 0; x < larga; x += 2) {
        const c = f.taglio[x];
        const u = (x / larga - 0.5) * 2;
        const dy1 = Math.round(-d * (0.75 + 0.35 * u) - 1);
        const dy2 = Math.round(d * (0.85 - 0.3 * u) + 1);
        for (const [img, a] of [[f.base, 1], [f.luce, 0.7 * (1 - clamp01(t / 0.3))]] as const) {
          g.globalAlpha = a * sfuma;
          if (g.globalAlpha <= 0) continue;
          g.drawImage(img, x, 0, 2, c, x, ARIA + dy1, 2, c);
          g.drawImage(img, x, c, 2, ALTA - c, x, ARIA + c + dy2, 2, ALTA - c);
        }
      }
      for (let i = 0; i < 34; i++) {
        const x0 = caso(i * 2.2) * larga;
        const a = caso(i + 70) * Math.PI * 2;
        const v = 40 + caso(i + 20) * 120;
        const x = Math.round(x0 + Math.cos(a) * v * t);
        const y = Math.round(ARIA + ALTA / 2 + Math.sin(a) * v * t * 0.8 + 190 * t * t);
        const s = 2 + Math.floor(caso(i + 33) * 4);
        g.globalAlpha = sfuma;
        g.fillStyle = M.c[1 + (i % 3)];
        g.fillRect(x, y, s, s - 1);
        g.fillRect(x + 1, y - 1, s - 2, s + 1);
        g.fillStyle = M.c[0];
        g.fillRect(x, y + s - 1, s, 1);
      }
      g.globalAlpha = 1;
    }
  };

  const passo = (T: number) => {
    if (chiusa) return;
    const entra = easeOutCubic(clamp01(T / 0.4));
    const esce = easeInQuad(clamp01((T - (o.fine - 0.32)) / 0.32));
    const b1 = (entra - esce - 1) * 100;
    su.style.transform = `translateY(${b1}%)`;
    giu.style.transform = `translateY(${-b1}%)`;
    fascia(T);
    // il nome: sbatte in scena col ruggito, con due pixel di tremito, poi la riga e la frase
    const n = clamp01((T - o.ruggito) / 0.16);
    // il titolo se ne va un po' prima: solo allora compare il nome sopra la barra (mai due insieme)
    const via = 1 - clamp01((T - (o.fine - 0.7)) / 0.25);
    sopra.style.opacity = String(clamp01((T - (o.fine - 0.42)) / 0.25));
    const botta = T - o.ruggito - 0.16;
    const scossa = botta > 0 && botta < 0.22 && !o.calm ? Math.round(Math.sin(botta * 70) * 3 * (1 - botta / 0.22)) : 0;
    card.style.opacity = n > 0 ? String(via) : '0'; // col titolo se ne va anche l'ombra che lo regge
    nome.style.opacity = String(Math.min(1, n * 2) * via);
    nome.style.transform = `translateY(${scossa}px) scale(${o.calm ? 1 : 1 + (1 - easeOutCubic(n)) * 1.1})`;
    const e = easeOutCubic(clamp01((T - o.ruggito - 0.22) / 0.3));
    testa.style.opacity = String(e * via);
    testa.style.visibility = e > 0 ? 'visible' : 'hidden';
    testa.style.transform = `translateY(${Math.round((e - 1) * 10)}px)`;
    riga.style.opacity = String(via);
    riga.style.transform = `scaleX(${easeOutCubic(clamp01((T - o.ruggito - 0.14) / 0.35))})`;
    const q = easeOutCubic(clamp01((T - o.ruggito - 0.5) / 0.3));
    frase.style.opacity = String(q * via);
    frase.style.transform = `translateY(${Math.round((1 - q) * 8)}px)`;
    // la barra: cade dall'alto vuota, rimbalza, poi si riempie a tacche
    const c = clamp01((T - o.ruggito - 0.24) / 0.34);
    barra.style.visibility = c > 0 ? 'visible' : 'hidden';
    barra.style.transform = `translate(-50%, ${Math.round((backOut(c, 1.9) - 1) * 90)}px)`;
    const r = clamp01((T - o.ruggito - 0.66) / 0.75);
    const tacche = Math.floor(easeOutQuad(r) * 20) / 20;
    scia.style.width = `${Math.min(100, tacche * 100 + (r > 0 && r < 1 ? 5 : 0))}%`;
    pieno.style.width = `${tacche * 100}%`;
  };
  passo(0);
  return {
    passo,
    chiudi() {
      if (chiusa) return;
      chiusa = true;
      off();
      box.remove();
      document.body.classList.remove('cine');
    },
  };
}
