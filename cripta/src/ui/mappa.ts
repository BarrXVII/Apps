// La mappa a tutto schermo: a sinistra la legenda (che accende una categoria alla volta) o l'elenco
// delle botteghe, a destra la carta. I segni hanno tutti la stessa famiglia di forme e la legenda li
// disegna con la stessa funzione, così sono identici. I nomi li dispone mappalayout.ts.
// Qui solo disegno e gesti: cosa c'è sulla mappa lo dice chi apre (main.ts).
import { play } from '../audio';
import { blitMap, type MapBlit } from '../render/overworld';
import { h } from './dom';
import { disponi, dueRighe, tocca, type Disposta, type Rett, type VoceSegno } from './mappalayout';
import { pxIconUrl, pxImage } from './pxicons';
import './mappa.css';

export type MapMode = 'mondo' | 'villaggio';
export type MapCat = 'missioni' | 'avamposti' | 'boss' | 'grotte' | 'mercanti' | 'luoghi' | 'tesori' | 'eventi' | 'botteghe' | 'tu';
export type Forma = 'tondo' | 'scudo' | 'rombo' | 'quadro' | 'punto';

export interface Segno {
  id: string;
  cat: MapCat;
  x: number;
  z: number;
  /** nome corto sulla carta; quello intero sta nella scheda */
  nome: string;
  intero?: string;
  /** cosa è ("Boss", "Avamposto alleato") e una riga in più */
  tipo: string;
  info?: string;
  colore: string;
  icona: string;
  forma: Forma;
  r?: number;
  rango: number;
  /** da che zoom si vede il segno e da quale il suo nome */
  segnoDa?: number;
  nomeDa?: number;
  spento?: boolean;
  pulsa?: boolean;
  /** zona cerchiata attorno al segno, in caselle */
  anello?: number;
  /** pietra del viaggio attiva: si può andare qui */
  viaggia?: string;
}

export interface Zona {
  id: string;
  nome: string;
  x: number;
  y: number;
  dentro(x: number, y: number): boolean;
}

export interface MapHooks {
  terra(): { px: Uint32Array; w: number; h: number };
  /** il riquadro da far vedere intero, in caselle */
  vista(mode: MapMode): Rett;
  segni(mode: MapMode): Segno[];
  zone: Zona[];
  io(): { x: number; z: number; face: number };
  orme?(): { x: number; z: number; face: number }[];
  notte: boolean;
  invito?: string;
  viaggia?(s: Segno, close: () => void): void;
  onClose(): void;
}

/** Le voci della legenda del mondo, nell'ordine in cui si cercano le cose. */
const VOCI: { cat: MapCat; nome: string; icona: string; colore: string; forma: Forma }[] = [
  { cat: 'missioni', nome: 'Missioni', icona: 'esclama', colore: '#ffc93c', forma: 'rombo' },
  { cat: 'avamposti', nome: 'Avamposti', icona: 'tenda', colore: '#3fc7d8', forma: 'scudo' },
  { cat: 'boss', nome: 'Boss', icona: 'teschio', colore: '#e23a34', forma: 'tondo' },
  { cat: 'grotte', nome: 'Grotte e rovine', icona: 'grotta', colore: '#c98a52', forma: 'quadro' },
  { cat: 'mercanti', nome: 'Mercanti', icona: 'borsa', colore: '#e8c890', forma: 'tondo' },
  { cat: 'tesori', nome: 'Tesori', icona: 'forziere', colore: '#b87aff', forma: 'rombo' },
  { cat: 'luoghi', nome: 'Luoghi', icona: 'occhio', colore: '#a8b87a', forma: 'tondo' },
  { cat: 'eventi', nome: 'Eventi', icona: 'festa', colore: '#ff6a9a', forma: 'rombo' },
];
const TESTO = '"Cifre", "Pixelify Sans", sans-serif';

function sagoma(g: CanvasRenderingContext2D, f: Forma, x: number, y: number, r: number) {
  g.beginPath();
  if (f === 'tondo' || f === 'punto') g.arc(x, y, r, 0, Math.PI * 2);
  else if (f === 'rombo') {
    const q = r * 1.22;
    g.moveTo(x, y - q), g.lineTo(x + q, y), g.lineTo(x, y + q), g.lineTo(x - q, y);
  } else if (f === 'quadro') g.rect(x - r * 0.95, y - r * 0.95, r * 1.9, r * 1.9);
  else {
    // scudo
    const q = r * 1.04;
    g.moveTo(x - q, y - q), g.lineTo(x + q, y - q), g.lineTo(x + q, y + q * 0.25);
    g.quadraticCurveTo(x + q * 0.8, y + q * 0.95, x, y + q * 1.35);
    g.quadraticCurveTo(x - q * 0.8, y + q * 0.95, x - q, y + q * 0.25);
  }
  g.closePath();
}

/** Un segno: ombra, bordo scuro, filo chiaro, colore pieno e la sua icona. Uguale sulla carta e in legenda. */
export function disegnaSegno(g: CanvasRenderingContext2D, s: Pick<Segno, 'forma' | 'colore' | 'icona' | 'spento'>, x: number, y: number, r: number) {
  const giro = (q: number, c: string, dy = 0) => {
    sagoma(g, s.forma, x, y + dy, q);
    g.fillStyle = c;
    g.fill();
  };
  giro(r + 1.5, 'rgba(0,0,0,.55)', 1.5);
  giro(r + 1, '#140c0e');
  giro(r - 0.4, s.spento ? '#8d8a92' : '#fff3d6');
  giro(r - 1.7, s.spento ? '#4c4952' : s.colore);
  const im = r > 5 ? pxImage(s.icona) : null;
  if (!im) return;
  const q = r * (s.forma === 'rombo' ? 1.42 : 1.5);
  g.imageSmoothingEnabled = false;
  if (s.spento) g.globalAlpha *= 0.55;
  g.drawImage(im, x - q / 2, y - q / 2, q, q);
  if (s.spento) g.globalAlpha /= 0.55;
}

function icona(s: Pick<Segno, 'forma' | 'colore' | 'icona' | 'spento'>, lato = 24): HTMLCanvasElement {
  const cv = h('canvas', { class: 'carta-ico', width: lato * 2, height: lato * 2, 'aria-hidden': 'true' });
  const disegna = () => {
    const g = cv.getContext('2d')!;
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.clearRect(0, 0, lato, lato);
    disegnaSegno(g, s, lato / 2, lato / 2 - 0.5, lato * 0.36);
  };
  disegna();
  // la prima volta l'icona può arrivare un attimo dopo
  if (!pxImage(s.icona)) {
    const im = new Image();
    im.onload = () => requestAnimationFrame(disegna);
    im.src = pxIconUrl(s.icona);
  }
  return cv;
}

export function mapDialog(parent: HTMLElement, hooks: MapHooks) {
  let mode: MapMode = 'mondo';
  let closed = false;
  let raf = 0;
  /** null = l'essenziale per questo zoom; 'tutto' = ogni segno, sempre; altrimenti una sola categoria in risalto */
  let filtro: MapCat | 'tutto' | null = null;
  let scelto: string | null = null;
  const blit: MapBlit = { key: '', img: null };
  const viste: Record<MapMode, { zoom: number; cx: number; cy: number }> = { mondo: centro('mondo'), villaggio: centro('villaggio') };
  const ZOOM: Record<MapMode, [number, number]> = { mondo: [1, 6], villaggio: [1, 3.5] };
  function centro(m: MapMode) {
    const v = hooks.vista(m);
    return { zoom: 1, cx: v.x + v.w / 2, cy: v.y + v.h / 2 };
  }
  const close = () => {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(raf);
    window.removeEventListener('keydown', onKey, true);
    box.remove();
    hooks.onClose();
  };

  // ───────── finestra ─────────
  const cv = h('canvas', { class: 'carta-tela', 'aria-label': 'Mappa delle Terre di Pietranera' });
  const elenco = h('div', { class: 'carta-voci' });
  const scheda = h('div', { class: 'carta-scheda', hidden: true });
  const tabs = (['mondo', 'villaggio'] as MapMode[]).map((m) => h('button', { class: 'carta-tab', type: 'button', role: 'tab', onclick: () => (play('tap'), cambia(m)) }, m === 'mondo' ? 'Mondo' : 'Villaggio'));
  const bottone = (txt: string, nome: string, fn: () => void) => h('button', { class: 'icon-btn', type: 'button', 'aria-label': nome, onclick: fn }, txt);
  const zoomBox = h(
    'div',
    { class: 'carta-zoom' },
    bottone('+', 'Avvicina', () => zoomAt(1.45)),
    bottone('−', 'Allontana', () => zoomAt(1 / 1.45)),
    bottone('◎', 'Torna su di te', () => vaiA(hooks.io().x, hooks.io().z)),
  );
  const chiudi = h('button', { class: 'icon-btn close', type: 'button', 'aria-label': 'Chiudi', onclick: close }, '×');
  const box = h(
    'div',
    { class: 'modal-back carta-back' },
    h(
      'div',
      { class: 'modal carta', role: 'dialog', 'aria-label': 'Mappa' },
      chiudi,
      h('div', { class: 'carta-lato' }, h('div', { class: 'carta-tabs', role: 'tablist' }, ...tabs), elenco),
      h('div', { class: 'carta-campo' }, cv, zoomBox, scheda),
    ),
  );

  // ───────── dati ─────────
  let segni: Segno[] = [];
  let segniT = -1;
  const aggiorna = (t: number) => {
    if (segniT >= 0 && t - segniT < 400) return;
    segniT = t;
    segni = hooks.segni(mode);
  };
  const perId = (id: string | null) => segni.find((s) => s.id === id);

  function cambia(m: MapMode) {
    mode = m;
    scelto = null;
    filtro = null;
    segniT = -1;
    aggiorna(performance.now());
    tabs.forEach((t, i) => {
      const on = (i === 0) === (m === 'mondo');
      t.classList.toggle('on', on);
      t.setAttribute('aria-selected', String(on));
    });
    legenda();
    mostra();
  }

  /** Mondo: le categorie (toccarne una la mette in risalto). Villaggio: l'elenco delle botteghe. */
  function legenda() {
    elenco.replaceChildren();
    elenco.classList.toggle('lungo', mode === 'villaggio');
    if (mode === 'villaggio') {
      const v = segni.filter((s) => s.cat === 'botteghe').sort((a, b) => a.rango - b.rango || a.nome.localeCompare(b.nome));
      for (const s of v)
        elenco.append(
          h('button', { class: `carta-voce${scelto === s.id ? ' on' : ''}`, type: 'button', 'data-id': s.id, onclick: () => (play('tap'), scegli(s.id, true)) }, icona(s), h('span', null, s.nome)),
        );
      return;
    }
    const tutto = { cat: 'tutto' as const, nome: 'Mostra tutto', icona: 'occhio', colore: '#f0c768', forma: 'quadro' as Forma };
    for (const v of [tutto, ...VOCI]) {
      const miei = segni.filter((s) => (v.cat === 'tutto' ? s.cat !== 'tu' : s.cat === v.cat));
      if (!miei.length) continue;
      const attivi = v.cat === 'avamposti' ? `${miei.filter((s) => !s.spento).length}/${miei.length}` : String(miei.length);
      elenco.append(
        h(
          'button',
          {
            class: `carta-voce${filtro === v.cat ? ' on' : ''}${filtro && filtro !== 'tutto' && filtro !== v.cat ? ' giu' : ''}`,
            type: 'button',
            'aria-pressed': String(filtro === v.cat),
            onclick: () => {
              play('tap');
              filtro = filtro === v.cat ? null : v.cat;
              scelto = null;
              legenda();
              mostra();
            },
          },
          icona(v),
          h('span', null, v.nome),
          h('b', null, attivi),
        ),
      );
    }
    elenco.append(h('p', { class: 'carta-nota' }, hooks.invito ?? 'Tocca una voce per trovarla sulla carta'));
  }

  function scegli(id: string | null, vai = false) {
    scelto = id;
    const s = perId(id);
    if (s && vai) vaiA(s.x, s.z, Math.max(viste[mode].zoom, mode === 'mondo' ? 2 : 1.7));
    elenco.querySelectorAll<HTMLElement>('[data-id]').forEach((e) => e.classList.toggle('on', e.dataset.id === id));
    mostra();
  }

  /** La scheda del segno toccato: nome intero, cos'è, quanto dista e, se si può, il viaggio. */
  function mostra() {
    const s = perId(scelto);
    scheda.hidden = !s;
    if (!s) return;
    const io = hooks.io();
    const m = Math.round(Math.hypot(s.x - io.x, s.z - io.z));
    const riga = [s.tipo, s.info, s.cat === 'tu' ? '' : `${m} m`].filter(Boolean).join(' · ');
    scheda.replaceChildren(
      icona(s, 30),
      h('div', null, h('b', null, s.intero ?? s.nome), h('small', null, riga)),
      ...(s.viaggia && hooks.viaggia ? [h('button', { class: 'btn primary tiny', type: 'button', onclick: () => hooks.viaggia!(s, close) }, 'Viaggia')] : []),
    );
  }

  // ───────── vista ─────────
  let W = 0;
  let H = 0;
  let dpr = 1;
  const misura = () => {
    const w = cv.clientWidth;
    const hh = cv.clientHeight;
    if (!w || !hh) return false;
    const d = Math.min(2, window.devicePixelRatio || 1);
    if (w !== W || hh !== H || d !== dpr) {
      (W = w), (H = hh), (dpr = d);
      cv.width = Math.round(w * d);
      cv.height = Math.round(hh * d);
    }
    return true;
  };
  const scala = (m = mode, z = viste[mode].zoom) => {
    const v = hooks.vista(m);
    return Math.min(W / v.w, H / v.h) * z;
  };
  const ferma = () => {
    const v = viste[mode];
    const t = hooks.terra();
    const k = scala();
    const hw = W / k / 2;
    const hv = H / k / 2;
    v.cx = t.w > hw * 2 ? Math.max(hw, Math.min(t.w - hw, v.cx)) : t.w / 2;
    v.cy = t.h > hv * 2 ? Math.max(hv, Math.min(t.h - hv, v.cy)) : t.h / 2;
  };
  function vaiA(x: number, z: number, zoom = Math.max(viste[mode].zoom, mode === 'mondo' ? 2.2 : 1.6)) {
    const v = viste[mode];
    v.zoom = Math.min(ZOOM[mode][1], zoom);
    v.cx = x;
    v.cy = z;
    if (W) ferma();
  }
  /** zoom attorno a un punto: quello sotto il dito resta fermo */
  function zoomAt(f: number, px = W / 2, py = H / 2) {
    const v = viste[mode];
    const nz = Math.max(ZOOM[mode][0], Math.min(ZOOM[mode][1], v.zoom * f));
    if (nz === v.zoom) return;
    const k0 = scala();
    v.zoom = nz;
    const k1 = scala();
    v.cx += (px - W / 2) / k0 - (px - W / 2) / k1;
    v.cy += (py - H / 2) / k0 - (py - H / 2) / k1;
    ferma();
  }

  // ───────── disposizione dei nomi (rifatta solo quando cambia qualcosa) ─────────
  let dispK = '';
  let disp: Disposta = { segni: new Set(), nomi: new Map(), zone: new Map() };
  let zoneTesti = new Map<string, { righe: string[]; px: number }[]>();
  const corpoZona = () => (H < 420 ? 20 : 26) * (viste[mode].zoom > 1.7 ? 1.2 : 1);
  const HN = 15;
  function layout(g: CanvasRenderingContext2D) {
    const z = viste[mode].zoom;
    const k = scala();
    const chiave = [mode, z.toFixed(2), W, H, filtro, scelto, ...segni.map((s) => `${s.id}${Math.round(s.x / 2)},${Math.round(s.z / 2)}${s.nome}`)].join('|');
    if (chiave === dispK) return;
    dispK = chiave;
    const t = hooks.terra();
    g.font = `600 11px ${TESTO}`;
    const voci: VoceSegno[] = [];
    for (const s of segni) {
      const mia = filtro === 'tutto' || filtro === s.cat || scelto === s.id;
      if (!mia && (s.segnoDa ?? 0) > z + 0.01) continue;
      const nome = s.nome && (mia || s.cat === 'tu' || (!filtro && (s.nomeDa ?? 0) <= z + 0.01));
      voci.push({ id: s.id, x: s.x * k, y: s.z * k, r: raggio(s) + 1, rango: scelto === s.id ? -5 : s.rango + (filtro && filtro !== 'tutto' && !mia && s.cat !== 'tu' ? 100 : 0), ...(nome ? { w: Math.ceil(g.measureText(s.nome).width) + 9, h: HN } : {}) });
    }
    const v = viste[mode];
    // tutto in vista: i nomi possono usare anche il margine attorno alla carta. Altrimenti solo la carta.
    const intero = z <= 1.01;
    const bordo: Rett = intero ? { x: v.cx * k - W / 2 + 3, y: v.cy * k - H / 2 + 3, w: W - 6, h: H - 6 } : { x: 3, y: 3, w: t.w * k - 6, h: t.h * k - 6 };
    const presi = intero ? zonaTasti().map((q) => ({ ...q, x: bordo.x - 3 + q.x, y: bordo.y - 3 + q.y })) : [];
    zoneTesti = new Map();
    const zone =
      mode === 'mondo'
        ? hooks.zone.map((q) => {
            const px = corpoZona();
            const due = dueRighe(q.nome);
            const forme = [
              { righe: due, px },
              { righe: [q.nome], px },
              { righe: due, px: px * 0.85 },
              { righe: [q.nome], px: px * 0.85 },
              { righe: due, px: px * 0.72 },
            ];
            zoneTesti.set(q.id, forme);
            const misure = forme.map((f) => {
              g.font = `${f.px}px "Jacquard 12", serif`;
              return { w: Math.max(...f.righe.map((r) => g.measureText(r).width)) + 8, h: f.righe.length * f.px * 0.82 + 5 };
            });
            return { id: q.id, x: q.x * k, y: q.y * k, forme: misure, dentro: (x: number, y: number) => q.dentro(x / k, y / k) };
          })
        : [];
    disp = disponi(voci, zone, bordo, presi, filtro === 'tutto');
  }
  // con tutto acceso e la carta intera i segni sono tanti: più piccoli, ma ci sono tutti
  const raggio = (s: Segno) => (s.r ?? 9) * (H < 420 ? 1 : 1.2) * (filtro === 'tutto' && s.cat !== 'tu' ? Math.min(1, 0.52 + viste[mode].zoom * 0.16) : 1);
  /** i tasti sopra la carta (zoom e chiudi): lì sotto non si scrive niente */
  const zonaTasti = (): Rett[] => {
    const a = cv.getBoundingClientRect();
    return [zoomBox, chiudi].map((e) => {
      const b = e.getBoundingClientRect();
      return { x: b.left - a.left - 5, y: b.top - a.top - 5, w: b.width + 10, h: b.height + 10 };
    });
  };

  // ───────── disegno ─────────
  let ultimo = 0;
  let mosso = true;
  const giro = (t: number) => {
    raf = requestAnimationFrame(giro);
    // ferma: trenta disegni al secondo bastano ai segni che pulsano
    if (!mosso && t - ultimo < 32) return;
    if (!misura()) return;
    ultimo = t;
    mosso = pts.size > 0;
    aggiorna(t);
    ferma();
    const g = cv.getContext('2d')!;
    const k = scala();
    const v = viste[mode];
    const ter = hooks.terra();
    const sx = v.cx - W / k / 2;
    const sy = v.cy - H / k / 2;
    g.setTransform(1, 0, 0, 1, 0, 0);
    blitMap(g, ter.px, ter.w, ter.h, cv.width, cv.height, sx, sy, k * dpr, blit, 0xff1c1410);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (hooks.notte) {
      g.fillStyle = 'rgba(12,16,40,.18)';
      g.fillRect(0, 0, W, H);
    }
    layout(g);
    const ox = -sx * k;
    const oy = -sy * k;
    const sec = t / 1000;
    const tasti = zonaTasti();
    const campo: Rett = { x: 2, y: 2, w: W - 4, h: H - 4 };
    const siVede = (r: Rett) => r.x >= campo.x && r.y >= campo.y && r.x + r.w <= campo.x + campo.w && r.y + r.h <= campo.y + campo.h && !tasti.some((q) => tocca(r, q));

    // le orme dei giganti (sette a testa), sotto a tutto
    if (mode === 'mondo' && hooks.orme && (!filtro || filtro === 'tutto' || filtro === 'boss')) {
      const or = hooks.orme();
      or.forEach((o, i) => {
        const x = o.x * k + ox, y = o.z * k + oy;
        const fx = Math.sin(o.face), fz = Math.cos(o.face);
        g.fillStyle = `rgba(16,20,30,${0.25 + (0.6 * (i % 7)) / 7})`;
        for (const q of [-1, 1]) {
          g.save();
          g.translate(x + fz * q * 2.4, y - fx * q * 2.4);
          g.rotate(Math.atan2(fz, fx));
          g.beginPath();
          g.ellipse(0, 0, 3.4, 1.9, 0, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
      });
    }
    // nomi delle zone: inchiostro chiaro in gotico, sotto ai segni
    if (disp.zone.size) {
      g.textAlign = 'center';
      g.textBaseline = 'top';
      g.lineJoin = 'round';
      g.globalAlpha = filtro && filtro !== 'tutto' ? 0.45 : 1;
      for (const [id, r] of disp.zone) {
        const q = { x: r.x + ox, y: r.y + oy, w: r.w, h: r.h };
        if (!siVede(q)) continue;
        const { righe, px } = zoneTesti.get(id)![r.forma];
        g.font = `${px}px "Jacquard 12", serif`;
        righe.forEach((riga, i) => {
          const y = q.y + 1 + i * px * 0.82;
          g.lineWidth = 4;
          g.strokeStyle = 'rgba(18,10,8,.9)';
          g.strokeText(riga, q.x + q.w / 2, y);
          g.fillStyle = '#ffe9b8';
          g.fillText(riga, q.x + q.w / 2, y);
        });
      }
      g.globalAlpha = 1;
    }
    const ordine = segni.filter((s) => disp.segni.has(s.id)).sort((a, b) => b.rango - a.rango);
    for (const s of ordine) {
      const x = s.x * k + ox, y = s.z * k + oy, r = raggio(s);
      if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
      const giu = !!filtro && filtro !== 'tutto' && filtro !== s.cat && scelto !== s.id && s.cat !== 'tu';
      g.globalAlpha = giu ? 0.22 : 1;
      if (s.anello) {
        g.beginPath();
        g.arc(x, y, s.anello * k, 0, Math.PI * 2);
        g.setLineDash([5, 4]);
        g.strokeStyle = s.colore;
        g.lineWidth = 2;
        g.stroke();
        g.setLineDash([]);
      }
      if ((s.pulsa || filtro === s.cat || scelto === s.id) && !giu) {
        g.beginPath();
        g.arc(x, y, r + 4 + Math.sin(sec * 4) * 1.6, 0, Math.PI * 2);
        g.strokeStyle = scelto === s.id ? '#ffffff' : s.colore;
        g.lineWidth = 2;
        g.stroke();
      }
      if (s.id === 'io') freccia(g, x, y, hooks.io().face, sec);
      else disegnaSegno(g, s, x, y, r);
    }
    g.globalAlpha = 1;
    // targhette
    g.font = `600 11px ${TESTO}`;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    for (const s of ordine) {
      const r0 = disp.nomi.get(s.id);
      if (!r0) continue;
      const r = { x: Math.round(r0.x + ox), y: Math.round(r0.y + oy), w: r0.w, h: r0.h };
      if (!siVede(r)) continue;
      const on = scelto === s.id;
      g.fillStyle = on ? '#fff3d6' : 'rgba(18,11,14,.86)';
      g.fillRect(r.x, r.y, r.w, r.h);
      g.fillStyle = s.spento ? '#8d8a92' : s.colore;
      g.fillRect(r.x, r.y, 2, r.h);
      g.fillStyle = on ? '#1a1012' : s.spento ? '#bdb8c0' : '#fdf0d4';
      g.fillText(s.nome, r.x + 5, r.y + r.h / 2 + 0.5);
    }
  };
  function freccia(g: CanvasRenderingContext2D, x: number, y: number, face: number, sec: number) {
    g.beginPath();
    g.arc(x, y, 12 + Math.sin(sec * 5) * 1.5, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,255,255,.22)';
    g.fill();
    g.save();
    g.translate(x, y);
    g.rotate(-face + Math.PI);
    g.beginPath();
    g.moveTo(0, -9), g.lineTo(6.5, 7), g.lineTo(0, 3.5), g.lineTo(-6.5, 7);
    g.closePath();
    g.strokeStyle = '#140c0e';
    g.lineWidth = 3.5;
    g.lineJoin = 'round';
    g.stroke();
    g.fillStyle = '#ffffff';
    g.fill();
    g.restore();
  }

  // ───────── gesti ─────────
  const pts = new Map<number, { x: number; y: number }>();
  let pizzico = 0;
  let giu: { x: number; y: number; m: number; due: boolean } | null = null;
  const punto = (e: { clientX: number; clientY: number }) => {
    const r = cv.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  cv.addEventListener('pointerdown', (e) => {
    cv.setPointerCapture(e.pointerId);
    const p = punto(e);
    if (!pts.size) giu = { ...p, m: 0, due: false };
    else if (giu) giu.due = true;
    pts.set(e.pointerId, p);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pizzico = Math.hypot(a.x - b.x, a.y - b.y);
    }
    cv.classList.add('presa');
  });
  cv.addEventListener('pointermove', (e) => {
    const old = pts.get(e.pointerId);
    if (!old) return;
    const p = punto(e);
    if (giu) giu.m = Math.max(giu.m, Math.hypot(p.x - giu.x, p.y - giu.y));
    if (pts.size === 1 && (giu?.m ?? 0) > 4) {
      const k = scala();
      viste[mode].cx -= (p.x - old.x) / k;
      viste[mode].cy -= (p.y - old.y) / k;
    }
    pts.set(e.pointerId, p);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pizzico > 0) zoomAt(d / pizzico, (a.x + b.x) / 2, (a.y + b.y) / 2);
      pizzico = d;
    }
    mosso = true;
  });
  const su = (e: PointerEvent) => {
    const c = pts.delete(e.pointerId);
    if (c && !pts.size && giu && !giu.due && giu.m < 10 && e.type === 'pointerup') tocco(punto(e));
    if (!pts.size) {
      giu = null;
      cv.classList.remove('presa');
    }
    pizzico = 0;
  };
  cv.addEventListener('pointerup', su);
  cv.addEventListener('pointercancel', su);
  /** il segno (o il nome) sotto il dito, il più vicino */
  function tocco(p: { x: number; y: number }) {
    const k = scala();
    const v = viste[mode];
    const ox = W / 2 - v.cx * k;
    const oy = H / 2 - v.cy * k;
    let best: Segno | null = null;
    let bd = 24;
    for (const s of segni) {
      if (!disp.segni.has(s.id) || (filtro && filtro !== 'tutto' && s.cat !== filtro && s.cat !== 'tu')) continue;
      let d = Math.hypot(s.x * k + ox - p.x, s.z * k + oy - p.y);
      const n = disp.nomi.get(s.id);
      if (n && p.x >= n.x + ox && p.x <= n.x + ox + n.w && p.y >= n.y + oy - 3 && p.y <= n.y + oy + n.h + 3) d = Math.min(d, 2);
      if (d < bd) (bd = d), (best = s);
    }
    if (best) play('tap');
    scegli(best?.id ?? null);
    // la scheda sta in basso a sinistra: se coprirebbe il segno appena toccato, la carta sale
    const sc = scheda.getBoundingClientRect();
    const a = cv.getBoundingClientRect();
    if (best && best.x * k + ox < sc.right - a.left + 14 && best.z * k + oy > sc.top - a.top - 14) viste[mode].cy = best.z - (H / 2 - 100) / k;
  }
  cv.addEventListener('wheel', (e) => {
    e.preventDefault();
    const p = punto(e);
    zoomAt(e.deltaY < 0 ? 1.18 : 1 / 1.18, p.x, p.y);
  }, { passive: false });
  const onKey = (e: KeyboardEvent) => {
    const t = e.key.toLowerCase();
    if (t === 'escape' || t === 'm') close();
    else if (t === 'tab') cambia(mode === 'mondo' ? 'villaggio' : 'mondo');
    else if (t === '+' || t === '=') return zoomAt(1.3);
    else if (t === '-') return zoomAt(1 / 1.3);
    else return;
    e.preventDefault();
    e.stopPropagation();
  };
  window.addEventListener('keydown', onKey, true);
  cambia('mondo');
  parent.append(box);
  // i caratteri possono arrivare dopo il primo disegno: allora si rimisurano i nomi
  document.fonts?.load('20px "Jacquard 12"').then(() => (dispK = ''), () => {});
  raf = requestAnimationFrame(giro);
}
