import '@fontsource/permanent-marker/latin-400.css';
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-600.css';
import './stile.css';
import * as T from 'three';
import { avviaFisica, nuovoMondo, passo, mondo, R, G, strato, CASA, MOBILE, PEZZO, NEMICO, IO, FORI, TUTTO, v3 } from './fisica';
import { creaTexture } from './tex';
import { Casa, modello, DIV, LX, LZ, type Cosa } from './casa';
import { Mani } from './mani';
import { Effetti, Pellicola } from './fx';
import { Nemico, muoviColpi, togliColpi, SANGUE, type Gioco } from './nemici';
import { O } from './rig';
import { avviaAudio, musica, muto, ovatta, suono, zitto } from './audio';
import { NEMICI, SOSTANZE, conta, dannoLancio, dannoPugno, dannoSubito, durezza, nottata, sostanza, treVizi, zaino, type IdSostanza, type IdVizio, type Notte, type Specie } from './dati';

const $ = <E extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as E;
const cl = T.MathUtils.clamp, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const SU = V(0, 1, 0);

// ---------- salvataggio ----------
const CHIAVE = 'botte-v1';
interface Dati { notte: number; vizi: IdVizio[]; muto: boolean; lampi: boolean; sens: number }
const salvo: Dati = { notte: 0, vizi: [], muto: false, lampi: true, sens: 1 };
try { Object.assign(salvo, JSON.parse(localStorage.getItem(CHIAVE) ?? '{}')); } catch { /* si gioca lo stesso */ }
const salva = () => { try { localStorage.setItem(CHIAVE, JSON.stringify(salvo)); } catch { /* idem */ } };

// ---------- motore ----------
const tela = $<HTMLCanvasElement>('#gioco');
const ren = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
ren.autoClear = false; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.outputColorSpace = T.LinearSRGBColorSpace;
const cam = new T.PerspectiveCamera(74, 1, 0.05, 45); const film = new Pellicola();
let punti = 430000;
function misura() {
  const w = innerWidth, h = innerHeight; ren.setPixelRatio(1); ren.setSize(w, h, false); const s = Math.min(devicePixelRatio, Math.sqrt(punti / (w * h)));
  film.rt.setSize(Math.round(w * s), Math.round(h * s)); cam.aspect = w / h; mani && (mani.cam.aspect = w / h);
}
addEventListener('resize', () => { misura(); lente(); });
let fovExtra = 0;
function lente() { const a = innerWidth / innerHeight; cam.fov = (a < 1 ? 84 : 72) + fovExtra; cam.updateProjectionMatrix(); if (mani) { mani.cam.fov = a < 1 ? 74 : 58; mani.cam.updateProjectionMatrix(); } }

let tex: ReturnType<typeof creaTexture>, scena: T.Scene, casa: Casa, mani: Mani, fx: Effetti;
const icone = {} as Record<IdSostanza, string>;

// ---------- stato della partita ----------
type Fase = 'titolo' | 'cartello' | 'gioco' | 'pausa' | 'vinta' | 'persa';
let fase: Fase = 'titolo', notte: Notte, nNotte = 0, ondata = -1, tOndata = 0, nemici: Nemico[] = [], tNotte = 0;
const occhi = V(0, 1.6, 0), io = V(); let corpo: R.RigidBody, yaw = 0, pitch = 0, vita = 100, maxVita = 100, carica = 0, botta = 0, tasche = zaino();
const effetti = new Map<IdSostanza, { t: number; tot: number }>(); const ha = (i: IdSostanza) => effetti.has(i);
let cose = { cazzotti: 0, pugni: 0, lanciati: 0, vizi: 0 };
let trauma = 0, bn = 0, bnTot = 1, fermo = 0, lampo = 0, male = 0, aber = 0, buioT = 0, buioK = 0, gravT = 0, gravK = 1, scudo = 0, vomito = 0, morteT = 0, passoT = 0, tPara = 9, prossimoVizio = 8, rinc = V(), rollio = 0, tReale = 0;
let presa: Cosa | null = null; const daRimettere: { c: Cosa; t: number }[] = []; let miraA: { n: Nemico; t: number } | null = null; let colpiMobile = new WeakMap<Cosa, number>();

const g: Gioco = {
  get casa() { return casa; }, get fx() { return fx; }, io, get tex() { return tex; }, get scena() { return scena; },
  prendoColpo(d, da, sp, chi) {
    if (fase !== 'gioco' || scudo > 0 || vita <= 0) return 'niente';
    const v = V().subVectors(da, io).setY(0).normalize(), avanti = V(-Math.sin(yaw), 0, -Math.cos(yaw)), davanti = v.dot(avanti) > 0.1;
    if (mani.parata && davanti && tPara < 0.26) { carica = 1; suono.contro(); lampo = Math.max(lampo, 0.35); trema(0.35); scudo = 0.35; fermo = 0.07; avviso('Contro!', 'Cazzotto carico'); fx.schegge(occhi.clone().addScaledVector(avanti, 0.7), 14, 0x9feaff, { luce: true, v: 3, s: 0.03, vita: 0.4 }); aiutoFatto('para'); return 'contro'; }
    const parata = mani.parata && davanti; const q = dannoSubito(d, { canna: ha('canna'), parata, vizi: salvo.vizi }); vita -= q; rinc.addScaledVector(v, -sp * (parata ? 0.4 : 1)); trema(parata ? 0.3 : 0.65); scudo = 0.3;
    if (parata) suono.para(); else { suono.male(); male = 1; rollio += (Math.random() - 0.5) * 0.35; } if (chi && !parata && chi.specie === 'ladro' && Math.random() < 0.3) ruba();
    if (vita <= 0) muoio(); return parata ? 'parato' : 'preso';
  },
  trema: (k) => trema(k), gravita: (s, k) => { gravT = s; gravK = k; avviso('Gravità zero', 'Occhio ai mobili'); }, buio: (k, s) => { buioK = k; buioT = s; },
  morto(n) { fx.schegge(n.centro(), 26, SANGUE[n.specie], { v: 5, s: 0.06, su: 1.5 }); if (nemici.every((x) => !x.vivo)) { rallenta(1.9); tOndata = 0; } },
  impatto(n, v) { trema(Math.min(0.7, v * 0.06)); if (v > 5) fx.schegge(n.centro(), 8, SANGUE[n.specie], { v: 3, s: 0.045 }); },
};
const trema = (k: number) => { trauma = Math.min(1, trauma + k); };
function rallenta(sec: number) { bn = Math.max(bn, sec); bnTot = bn; }
function ruba() { const l = SOSTANZE.filter((s) => tasche[s.id] > 0); if (!l.length) return; const s = l[(Math.random() * l.length) | 0]; tasche[s.id]--; casa.posa(s.id, io.x + (Math.random() - 0.5), 1.2, io.z + (Math.random() - 0.5)).nata = casa.tempo + 0.7; avviso('Ti è caduto: ' + s.nome, ''); disegnaVizi(); }

// ---------- una notte ----------
function prepara(n: number) {
  for (const x of nemici) if (!x.sparito) x.corpo.butta(scena); nemici = []; if (scena) togliColpi(scena); casa?.smonta(); presa = null; daRimettere.length = 0; colpiMobile = new WeakMap();
  nuovoMondo(); nNotte = n; notte = nottata(n); scena = new T.Scene(); scena.background = new T.Color(0x05060b); scena.fog = new T.FogExp2(0x0a0403, 0.045);
  casa = new Casa(tex, scena, notte.scritta); casa.suRotto = rottura; casa.suBotto = (c, _p, k) => { const d = v3(c.corpo.translation()).distanceTo(io); if (d < 9) suono.tonfo(Math.min(1, k * 0.13 * Math.sqrt(c.massa / 10)) * (1 - d / 11)); };
  fx = new Effetti(scena);
  corpo = mondo.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(2.5, 0.9, 0.4).lockRotations()); mondo.createCollider(R.ColliderDesc.capsule(0.55, 0.3).setMass(80).setFriction(0).setCollisionGroups(strato(IO, CASA | MOBILE | NEMICO | FORI)), corpo);
  yaw = Math.PI / 2; pitch = -0.06; maxVita = 100 + 25 * conta(salvo.vizi, 'cuore'); vita = maxVita; carica = 0.35; botta = 0; effetti.clear(); tasche = zaino(); tasche.whisky = 1; tasche.sigaretta = 1;
  for (let i = 0; i < 2 * conta(salvo.vizi, 'tasche'); i++) tasche[SOSTANZE[(Math.random() * 6) | 0].id]++;
  ondata = -1; tOndata = 0; tNotte = 0; trauma = bn = fermo = lampo = male = aber = buioT = gravT = scudo = vomito = morteT = 0; prossimoVizio = 12; cose = { cazzotti: 0, pugni: 0, lanciati: 0, vizi: 0 }; rinc.set(0, 0, 0); rollio = 0; mani.gesto = null; mani.pugno = null; mani.via = false;
  const posti: [number, number, number][] = [[0.6, 0.86, -2.2], [-4.6, 0.5, 2], [6.3, 0.97, -5], [5.8, 0.82, 1], [1.5, 1.32, 4.75], [-7.3, 0.75, -1.8], [1, 0.86, -2.9]];
  const ids: IdSostanza[] = ['whisky', 'polvere', 'canna', 'funghi', 'whisky', 'moka', 'sigaretta']; posti.forEach((p, i) => casa.posa(ids[i], ...p));
  for (let i = 0; i < 20; i++) passo(1 / 60); leggiCorpo(); casa.aggiorna(0, 0); disegnaVizi();
}
const INGRESSO: Record<Specie, string> = { fantasma: 'buio', ladro: 'porta', bigfoot: 'muro', alieno: 'raggio', diavolo: 'camino' };
function arriva(fila: Specie[]) {
  const quanti: Partial<Record<Specie, number>> = {};
  if (fila.includes('ladro') && casa.porta?.viva) { casa.rompi(casa.porta, V(1, 0, 0), 9); trema(0.6); suono.schianto(); }
  if (fila.includes('bigfoot') && casa.muro?.viva) { casa.rompi(casa.muro, V(0, 0, 1), 9); casa.luna.position.set(-0.3, 2.9, -LZ - 2.8); casa.luna.intensity = 70; casa.onda(V(-0.3, 0, -LZ), 4.5, 8, 0.6, 0); trema(1); suono.schianto(); fx.fumo(V(-0.3, 1, -LZ + 0.3), 22, 0xa88c6c, { r: 0.8, v: 2.2, dir: V(0, 0, 2.4), vita: 2.2, sparsi: 0.9 }); }
  if (fila.includes('fantasma')) { suono.buio(); buioK = 0.92; buioT = 1.5; }
  if (fila.includes('diavolo')) casa.fuoco.color.set(0xff3a0a);
  for (const s of fila) {
    const i = (quanti[s] = (quanti[s] ?? 0) + 1) - 1; let x = -6.3, z = 0.2;
    if (s === 'ladro') { x = -LX - 1.3 - i * 0.5; z = (i % 2 ? 1 : -1) * 0.25; } else if (s === 'bigfoot') { x = -0.3; z = -LZ - 1.5; } else if (s === 'diavolo') { x = -1.8; z = LZ - 1.5; }
    else if (s === 'alieno') { const a = (i / 3) * Math.PI * 2 + tNotte; x = cl(io.x + Math.cos(a) * 3.6, -LX + 1, DIV - 1); z = cl(io.z + Math.sin(a) * 3.6, -LZ + 1, LZ - 1.3); } else if (io.x < -1.5) x = 2.4;
    nemici.push(new Nemico(s, g, x, z, i + ondata * 2, durezza(nNotte), INGRESSO[s], s === 'ladro' ? 0.15 + i * 0.8 : s === 'alieno' ? i * 0.35 : 0));
  }
}
function rottura(c: Cosa, p: T.Vector3, forza: number) {
  if (c.nome === 'finestra' || c.nome === 'bottiglia' || c.nome === 'lampada' || c.nome === 'televisore') { suono.vetro(); fx.schegge(p, c.nome === 'finestra' ? 40 : 14, c.nome === 'bottiglia' ? 0x7a4a1a : 0xbfd8e8, { v: 3.5, s: 0.045, sparsi: 0.25 }); if (c.nome === 'televisore') { fx.lampo(p, 0x9fd0ff, 30); fx.schegge(p, 24, 0x9fdcff, { luce: true, v: 4, s: 0.03, vita: 0.7 }); } }
  if (c.massa > 2.5) { suono.legno(Math.min(1, 0.5 + forza * 0.08)); fx.schegge(p, Math.min(26, 8 + c.massa * 0.5), c.nome === 'divano' ? 0x7a2a20 : 0x7a4a2a, { v: 2 + forza * 0.6, s: 0.055, sparsi: 0.35, su: 1 }); fx.fumo(p, 4, 0x8a6a50, { r: 0.35, v: 1.1 }); trema(0.15); }
}

// ---------- mani e vizi ----------
function usa(id: IdSostanza) {
  if (fase !== 'gioco' || !mani.libera || presa || vita <= 0 || vomito > 0 || tasche[id] <= 0) return; tasche[id]--; mani.usa(id); disegnaVizi();
}
function gestoSuono(id: IdSostanza, f: number) {
  if (id === 'whisky' || id === 'moka') { if (f) suono.gola(); } else if (id === 'sigaretta' || id === 'canna') { if (f) suono.tiro(); else suono.accendino(); } else if (id === 'polvere') { if (f) suono.sniff(); } else if (f) suono.morso();
}
function fattoVizio(id: IdSostanza) {
  const s = sostanza(id), dur = s.durata * (1 + 0.4 * conta(salvo.vizi, 'fegato')); effetti.set(id, { t: dur, tot: dur }); vita = Math.min(maxVita, vita + s.cura); carica = 1; cose.vizi++; suono.carica(); avviso(s.nome, s.effetto); aiutoFatto('bevi');
  const av = guarda();
  if (id === 'sigaretta' || id === 'canna') { suono.espira(); fx.fumo(occhi.clone().addScaledVector(av, 0.45).setY(occhi.y - 0.12), 20, id === 'canna' ? 0x9cb58a : 0xb8b0a4, { r: 0.24, v: 0.35, dir: av.clone().multiplyScalar(3), vita: 2.4, op: 0.5, sparsi: 0.06 }); if (id === 'sigaretta') for (const n of nemici) if (n.vivo && n.pos.distanceTo(io) < 4.2) n.lento = 5; }
  if (id === 'polvere') { aber = 1; lampo = Math.max(lampo, 0.3); } if (id === 'canna') casa.onda(io, 12, 0.7, 1.5);
  botta = Math.max(0, botta + s.botta); if (botta >= 100) { vomito = 1.7; suono.vomito(); avviso('Troppa roba', 'Hai dato di stomaco'); }
}
const guarda = () => V(0, 0, -1).applyEuler(new T.Euler(pitch, yaw, 0, 'YXZ'));
function bersaglio(ragg: number, largo: number) {
  const av = V(-Math.sin(yaw), 0, -Math.cos(yaw)); let m: Nemico | null = null, best = 1e9;
  for (const n of nemici) { if (!n.colpibile) continue; const c = n.centro(), d = c.sub(io).setY(0), l = d.length() - (n.corpo.t.s - 1) * 0.5; if (l > ragg) continue; const a = d.normalize().dot(av); if (a < largo && l > 0.7) continue; const p = l + (1 - a) * 1.6 + (n.terra ? 0.7 : 0); if (p < best) { best = p; m = n; } }
  return m;
}
const portata = () => 2.15 + (ha('funghi') ? 0.7 : 0) + 0.35 * conta(salvo.vizi, 'braccia');
function pugno() {
  if (fase !== 'gioco' || vita <= 0 || vomito > 0) return; if (presa) return lancia(); if (!mani.libera) return; mani.parata = false;
  const n = bersaglio(portata() + 0.9, 0.35); mani.tira(carica >= 1 && !!n, ha('moka')); suono.vento(); if (n) miraA = { n, t: 0.22 };
}
function colpoDato(carico: boolean) {
  const n = bersaglio(portata() + (carico ? 0.5 : 0), 0.25), av = V(-Math.sin(yaw), 0, -Math.cos(yaw));
  if (n) {
    const c = n.centro(), dir = c.clone().sub(io).setY(0).normalize().lerp(av, 0.35).normalize(); const f = dannoPugno({ carico, whisky: ha('whisky'), funghi: ha('funghi'), vizi: salvo.vizi }); const punto = c.clone().addScaledVector(dir, -0.2); punto.y += n.terra ? 0 : 0.15;
    if (carico) {
      const vola = n.d.volo * (ha('funghi') ? 1.35 : 1) * (ha('whisky') ? 1.1 : 1); const aria = n.terra;
      carica = 0; cose.cazzotti++; vita = Math.min(maxVita, vita + 8 * conta(salvo.vizi, 'sete')); suono.cazzotto(); suono.coro(); lampo = 1; fermo = 0.1; rallenta(1.25); trema(1); aber = 1; fovExtra = 9; aiutoFatto('cazzotto');
      n.subisci(f, dir, { vola, su: aria ? 4.5 : undefined, osso: pitch > 0.05 ? O.testa : undefined });
      for (const m of nemici) if (m !== n && m.colpibile && m.pos.distanceTo(n.pos) < 1.5) m.subisci(f * 0.4, dir, { vola: vola * 0.6 });
      fx.schegge(punto, 60, SANGUE[n.specie], { v: 8, dir, s: 0.075, su: 1.6, vita: 2.2 }); fx.schegge(punto, 26, 0xffe2a0, { luce: true, v: 9, dir, s: 0.04, vita: 0.6 }); fx.fumo(punto, 5, 0xb8a888, { v: 1.6, r: 0.16, dir: dir.clone().multiplyScalar(3), op: 0.5, vita: 0.8 }); fx.lampo(punto, 0xffe0a0, 9);
      casa.onda(n.pos, 2.6, 5, 0.5, 0);
    } else {
      cose.pugni++; suono.pugno(); fermo = 0.035; trema(0.24); carica = Math.min(1, carica + 0.11); const giu = n.terra; n.subisci(f, dir, { vola: giu ? 2.4 : 0, su: giu ? 1.6 : 0 }); fx.schegge(punto, 11, SANGUE[n.specie], { v: 3.4, dir, s: 0.05 });
    }
    disegnaVizi(); return;
  }
  const h = mondo.castRay(new R.Ray(occhi, guarda()), portata(), true, undefined, strato(IO, CASA | MOBILE)); if (!h) return; const p = occhi.clone().addScaledVector(guarda(), h.timeOfImpact); const c = casa.cose.find((x) => x.corpo.handle === h.collider.parent()?.handle);
  suono.pugno(); trema(0.2); fx.schegge(p, 7, 0x8a6a48, { v: 2, s: 0.035 });
  if (c && !c.def.fermo) { const k = (colpiMobile.get(c) ?? 0) + 1; colpiMobile.set(c, k); if (c.def.rompi < 90 && k >= 1 + c.massa / 16) casa.rompi(c, av, 5); else { const f = Math.min(5, 90 / c.massa); c.corpo.applyImpulseAtPoint({ x: av.x * f * c.massa, y: f * 0.3 * c.massa, z: av.z * f * c.massa }, p, true); } } else casa.crepa(p, av.clone().negate(), 0.3);
}
function afferrabile() { if (presa) return null; const av = guarda(); let m: Cosa | null = null, b = 1e9; for (const c of casa.cose) { if (c.def.fermo || c.sostanza || c.massa > 27) continue; const p = v3(c.corpo.translation()); p.y += c.dim.y / 2; const d = p.sub(occhi), l = d.length(); if (l > 2.6) continue; const a = d.normalize().dot(av); if (a < 0.72) continue; const k = l + (1 - a) * 4; if (k < b) { b = k; m = c; } } return m; }
function gruppi(c: Cosa, con: number) { for (let i = 0; i < c.corpo.numColliders(); i++) c.corpo.collider(i).setCollisionGroups(c.massa < 3 ? strato(PEZZO, CASA | MOBILE | PEZZO) : strato(MOBILE, con)); }
function afferra() {
  if (fase !== 'gioco' || vita <= 0) return; if (presa) return lancia(); if (!mani.libera) return; const c = afferrabile(); if (!c) return;
  presa = c; c.presa = true; c.lanciata = 0; c.corpo.setGravityScale(0, true); gruppi(c, TUTTO & ~(IO | NEMICO)); suono.prendi();
}
function molla(v: T.Vector3) { const c = presa!; presa = null; c.presa = false; if (!c.viva) return; c.corpo.setGravityScale(1, true); c.corpo.setLinvel(v, true); c.vel.copy(v); daRimettere.push({ c, t: 0.5 }); }
function lancia() {
  if (!presa) return; const c = presa, av = guarda(), n = bersaglio(9, 0.8); let d = av.clone(); const p = v3(c.corpo.translation()); if (n) d = n.centro().sub(p).normalize();
  const vel = 13.5 - Math.min(4.5, c.massa * 0.18); const v = d.multiplyScalar(vel); v.y += 0.9; molla(v); c.corpo.setAngvel({ x: av.z * 7, y: 3, z: -av.x * 7 }, true); c.lanciata = 1.4; c.daMe = true; cose.lanciati++; suono.vento(); trema(0.15); mani.tira(false, false); mani.pugno!.colpito = true; aiutoFatto('lancia');
}

// ---------- comandi ----------
const tasti = new Set<string>(); const leva = V(); let tocco = matchMedia('(pointer: coarse)').matches; if (tocco) document.body.classList.add('tocco');
const blocca = () => { if (!tocco && fase === 'gioco' && !document.pointerLockElement) { try { void (tela.requestPointerLock() as unknown as Promise<void> | undefined)?.catch?.(() => {}); } catch { /* si gira trascinando */ } } };
function gira(dx: number, dy: number, k: number) { if (fase !== 'gioco') return; const e = 1 + botta * 0.002; yaw -= dx * k * salvo.sens * e; pitch = cl(pitch - dy * k * salvo.sens, -1.25, 1.2); if (miraA && Math.abs(dx) > 14) miraA = null; }
addEventListener('keydown', (e) => {
  if (e.code === 'Escape' || e.code === 'KeyP') { if (fase === 'gioco') pausa(); else if (fase === 'pausa') riprendi(); return; } if (fase === 'cartello' && (e.code === 'Space' || e.code === 'Enter')) return viaCartello(); if (fase !== 'gioco' || e.repeat) return;
  tasti.add(e.code); const n = /^(?:Digit|Numpad)([1-6])$/.exec(e.code); if (n) usa(SOSTANZE[+n[1] - 1].id); if (e.code === 'KeyE') afferra(); if (e.code === 'Space') { e.preventDefault(); pugno(); } if (e.code === 'KeyQ' || e.code === 'ShiftLeft') para(true);
});
addEventListener('keyup', (e) => { tasti.delete(e.code); if (e.code === 'KeyQ' || e.code === 'ShiftLeft') para(false); }); addEventListener('blur', () => { tasti.clear(); if (fase === 'gioco' && !tocco) pausa(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && fase === 'gioco') pausa(); });
let eraBloccato = false; document.addEventListener('pointerlockchange', () => { const b = !!document.pointerLockElement; if (eraBloccato && !b && fase === 'gioco') pausa(); eraBloccato = b; });
let trascina = false; tela.addEventListener('mousedown', (e) => { if (tocco || fase !== 'gioco') return; const era = !!document.pointerLockElement; blocca(); trascina = true; if (e.button === 0) { if (era || !primoClic) pugno(); primoClic = false; } else para(true); }); let primoClic = true;
addEventListener('mouseup', (e) => { trascina = false; if (e.button === 2) para(false); }); addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('mousemove', (e) => { if (!tocco && (document.pointerLockElement || trascina)) gira(e.movementX, e.movementY, 0.0023); });
addEventListener('touchstart', () => { if (!tocco) { tocco = true; document.body.classList.add('tocco'); } }, { passive: true });
function para(on: boolean) { if (on && !mani.parata && !presa && mani.libera && fase === 'gioco' && vomito <= 0) { mani.parata = true; tPara = 0; } if (!on) mani.parata = false; $('#bPara').classList.toggle('giu', mani.parata); }
{
  const z = $('#zonaSx'), l = $('#leva'), p = l.firstElementChild as HTMLElement; let id = -1, x0 = 0, y0 = 0;
  z.addEventListener('pointerdown', (e) => { if (id >= 0) return; id = e.pointerId; prendi(z, id); const r = z.getBoundingClientRect(); x0 = e.clientX; y0 = e.clientY; l.style.left = x0 - r.left + 'px'; l.style.top = y0 - r.top + 'px'; });
  z.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; let x = (e.clientX - x0) / 46, y = (e.clientY - y0) / 46; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } leva.set(x, 0, y); p.style.transform = `translate(${x * 34}px,${y * 34}px)`; });
  const via = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; leva.set(0, 0, 0); p.style.transform = ''; l.style.left = l.style.top = ''; }; z.addEventListener('pointerup', via); z.addEventListener('pointercancel', via);
  const d = $('#zonaDx'); let id2 = -1, xx = 0, yy = 0; d.addEventListener('pointerdown', (e) => { if (id2 >= 0) return; id2 = e.pointerId; prendi(d, id2); xx = e.clientX; yy = e.clientY; }); d.addEventListener('pointermove', (e) => { if (e.pointerId !== id2) return; gira(e.clientX - xx, e.clientY - yy, 0.0062); xx = e.clientX; yy = e.clientY; });
  const v2 = (e: PointerEvent) => { if (e.pointerId === id2) id2 = -1; }; d.addEventListener('pointerup', v2); d.addEventListener('pointercancel', v2);
  // sul tasto pugno si può anche trascinare per girarsi
  const b = $('#bPugno'); let id3 = -1, bx = 0, by = 0; b.addEventListener('pointerdown', (e) => { id3 = e.pointerId; prendi(b, id3); bx = e.clientX; by = e.clientY; pugno(); }); b.addEventListener('pointermove', (e) => { if (e.pointerId !== id3) return; gira(e.clientX - bx, e.clientY - by, 0.0062); bx = e.clientX; by = e.clientY; }); const v3b = () => { id3 = -1; }; b.addEventListener('pointerup', v3b); b.addEventListener('pointercancel', v3b);
  $('#bAfferra').addEventListener('pointerdown', afferra); const bp = $('#bPara'); bp.addEventListener('pointerdown', (e) => { prendi(bp, e.pointerId); para(true); }); bp.addEventListener('pointerup', () => para(false)); bp.addEventListener('pointercancel', () => para(false)); $('#pausa').addEventListener('click', () => pausa());
}

// ---------- pannelli ----------
const scr = $('#schermo');
function prendi(e: HTMLElement, id: number) { try { e.setPointerCapture(id); } catch { /* dito già alzato */ } }
function schermo(html: string, scuro = true) { scr.innerHTML = html; scr.className = html ? 'on' + (scuro ? ' scuro' : '') : ''; $('#hud').classList.toggle('sotto', !!html); }
const su = (s: string, f: () => void) => scr.querySelector(s)?.addEventListener('click', () => { avviaAudio(); suono.clic(); f(); });
function titolo() {
  fase = 'titolo'; musica(true, 0); ovatta(0); bn = 0; $('#hud').hidden = true; document.exitPointerLock?.(); mani.via = false;
  const c = salvo.notte > 0;
  schermo(`<div class="pagina titolo"><h1><span>Botte di</span>Notte</h1><p>Casa tua, di notte, entra gente. Bevi, fuma, pippa, e poi menali.</p><div class="azioni">${c ? `<button class="btn primo" id="va">Continua, notte ${salvo.notte + 1}</button><button class="btn" id="nuova">Ricomincia</button>` : '<button class="btn primo" id="va">Gioca</button>'}<button class="btn" id="audio">${salvo.muto ? 'Audio spento' : 'Audio acceso'}</button></div><p class="piccolo">Per adulti. È una presa in giro: fuori dal gioco questa roba fa male e basta.</p></div>`, false);
  su('#va', () => inizia(salvo.notte)); su('#nuova', () => { salvo.notte = 0; salvo.vizi = []; salva(); inizia(0); }); su('#audio', () => { salvo.muto = !salvo.muto; zitto(salvo.muto); salva(); $('#audio').textContent = salvo.muto ? 'Audio spento' : 'Audio acceso'; });
}
let tCart = 0;
function inizia(n: number) {
  avviaAudio(); zitto(salvo.muto); schermo(''); prepara(n); fase = 'cartello'; musica(true, 0); ovatta(0); suono.buio(); const c = $('#cartello'); c.hidden = false; c.className = ''; c.querySelector('small')!.textContent = `Notte ${n + 1}`; c.querySelector('h2')!.textContent = notte.titolo; c.querySelector('p')!.textContent = notte.sotto; tCart = 2.6; $('#hud').hidden = true;
}
$('#cartello').addEventListener('pointerdown', () => viaCartello());
function viaCartello() { if (fase !== 'cartello') return; fase = 'gioco'; $('#cartello').classList.add('via'); setTimeout(() => { if (fase !== 'cartello') $('#cartello').hidden = true; }, 700); $('#hud').hidden = false; aiuti = nNotte === 0 ? ['bevi', 'cazzotto', 'lancia', 'para'] : []; primoClic = true; blocca(); }
function pausa() {
  if (fase !== 'gioco') return; fase = 'pausa'; para(false); tasti.clear(); musica(false); document.exitPointerLock?.();
  schermo(`<div class="pagina centro"><h2>Pausa</h2><p class="piccolo">${tocco ? 'Leva a sinistra per camminare, dito a destra per guardarti intorno.' : 'WASD cammini, mouse guardi, clic sinistro pugno, clic destro o Q pari, E afferri, 1-6 vizi.'}</p><div class="azioni"><button class="btn primo" id="ri">Riprendi</button><button class="btn" id="rc">Rifai la notte</button><button class="btn" id="es">Esci</button></div><div class="azioni"><button class="btn" id="au">${muto ? 'Audio spento' : 'Audio acceso'}</button><button class="btn" id="la">${salvo.lampi ? 'Lampi pieni' : 'Lampi ridotti'}</button><button class="btn" id="se">Sguardo ×${salvo.sens}</button></div></div>`);
  su('#ri', riprendi); su('#rc', () => inizia(nNotte)); su('#es', () => { prepara(salvo.notte); titolo(); }); su('#au', () => { salvo.muto = !salvo.muto; zitto(salvo.muto); salva(); $('#au').textContent = salvo.muto ? 'Audio spento' : 'Audio acceso'; }); su('#la', () => { salvo.lampi = !salvo.lampi; salva(); $('#la').textContent = salvo.lampi ? 'Lampi pieni' : 'Lampi ridotti'; }); su('#se', () => { salvo.sens = salvo.sens >= 1.75 ? 0.5 : salvo.sens + 0.25; salva(); $('#se').textContent = `Sguardo ×${salvo.sens}`; });
}
function riprendi() { schermo(''); fase = 'gioco'; blocca(); }
const euro = (n: number) => n.toLocaleString('it-IT') + ' €';
function conti() { return `<div class="numeri"><span><b>${euro(casa.danni)}</b>di danni in casa</span><span><b>${cose.cazzotti}</b>cazzotti carichi</span><span><b>${cose.lanciati}</b>mobili lanciati</span><span><b>${cose.vizi}</b>vizi presi</span></div>`; }
function vinta() {
  fase = 'vinta'; suono.vinto(); musica(true, 0); ovatta(0); document.exitPointerLock?.(); $('#hud').hidden = true; salvo.notte = nNotte + 1; salva(); const t = treVizi();
  schermo(`<div class="pagina centro"><h2>${nNotte === 4 ? 'Hai pestato il Diavolo' : 'È l\u2019alba'}</h2>${conti()}<p>${nNotte === 4 ? 'Da domani vengono tutti insieme. Scegli un vizio.' : 'Scegli un vizio da tenerti.'}</p><div class="carte">${t.map((v, i) => `<button class="carta" id="v${i}"><b>${v.nome}</b><span>${v.testo}</span></button>`).join('')}</div></div>`);
  t.forEach((v, i) => su('#v' + i, () => { salvo.vizi.push(v.id); salva(); inizia(salvo.notte); }));
}
function muoio() { vita = 0; morteT = 0.001; rallenta(1.6); suono.perso(); if (presa) molla(V()); mani.via = true; para(false); }
function persa() { fase = 'persa'; document.exitPointerLock?.(); $('#hud').hidden = true; schermo(`<div class="pagina centro"><h2>Steso</h2><p>Ti svegli sul pavimento. ${nemici.length > 1 ? 'Sono' : 'È'} ancora in casa.</p>${conti()}<div class="azioni"><button class="btn primo" id="ri">Rialzati</button><button class="btn" id="es">Esci</button></div></div>`); su('#ri', () => inizia(nNotte)); su('#es', () => { prepara(salvo.notte); titolo(); }); }

// ---------- scritte in gioco ----------
let tAvv = 0; function avviso(a: string, b: string) { const e = $('#avviso'); e.innerHTML = ''; const x = document.createElement('b'); x.textContent = a; e.append(x, b); e.classList.add('on'); tAvv = 2.4; }
let aiuti: string[] = []; const aiutoFatto = (k: string) => { aiuti = aiuti.filter((x) => x !== k); };
const AIUTI: Record<string, [string, string]> = { bevi: ['Tocca il whisky: carica il cazzotto', '<kbd>1</kbd> bevi il whisky, carica il cazzotto'], cazzotto: ['Avvicinati e tira il pugno carico', '<kbd>Clic</kbd> da vicino: cazzotto carico'], lancia: ['Afferra un mobile e lancialo', '<kbd>E</kbd> afferra un mobile, <kbd>Clic</kbd> lo lanci'], para: ['Para un attimo prima del colpo: contrattacchi', '<kbd>Q</kbd> un attimo prima del colpo: contrattacchi'] };
const bott = {} as Record<IdSostanza, HTMLElement>;
function creaVizi() { SOSTANZE.forEach((s, i) => { const b = document.createElement('button'); b.setAttribute('aria-label', `${s.verbo}: ${s.nome}`); b.innerHTML = `<img src="${icone[s.id]}" alt=""><b></b><u>${i + 1}</u>`; b.addEventListener('pointerdown', (e) => { e.stopPropagation(); usa(s.id); }); $('#vizi').append(b); bott[s.id] = b; }); }
function disegnaVizi() { for (const s of SOSTANZE) { const b = bott[s.id]; if (!b) continue; b.querySelector('b')!.textContent = String(tasche[s.id]); b.classList.toggle('no', tasche[s.id] <= 0); } }
let effKey = '';
function cruscotto(dt: number) {
  const q = (s: string) => $(s); (q('.vita i') as HTMLElement).style.transform = `scaleX(${cl(vita / maxVita, 0, 1)})`; q('.vita').classList.toggle('poca', vita < maxVita * 0.3); (q('.botta i') as HTMLElement).style.transform = `scaleX(${cl(botta / 100, 0, 1)})`; q('.botta').classList.toggle('tanta', botta > 70);
  q('#arco').style.strokeDasharray = `${cl(carica, 0, 1) * 100} 200`; q('#anello').classList.toggle('pieno', carica >= 1); q('#bPugno').classList.toggle('carico', carica >= 1 && !presa); q('#bPugno span').textContent = presa ? 'Lancia' : 'Pugno';
  const k = [...effetti.keys()].join(); if (k !== effKey) { effKey = k; q('#effetti').innerHTML = [...effetti.keys()].map((i) => `<div><img src="${icone[i]}" alt=""><i></i></div>`).join(''); } [...effetti.values()].forEach((e, i) => { const b = q('#effetti').children[i]?.querySelector('i'); if (b) b.style.transform = `scaleX(${e.t / e.tot})`; });
  const vivi = nemici.filter((n) => n.vivo); q('#lui').classList.toggle('on', nemici.length > 0); if (nemici.length) { const m = nemici.reduce((a, n) => a + n.max, 0), v = nemici.reduce((a, n) => a + n.vita, 0); const sp = new Set(nemici.map((n) => n.specie)); q('#lui b').textContent = sp.size > 1 ? 'Ospiti' : NEMICI[nemici[0].specie].nome; for (const s of ['.nemico i', '.nemico s']) (q(s) as HTMLElement).style.transform = `scaleX(${v / m})`; }
  let sx = false, dx = false; for (const n of vivi) { if (n.opaco < 0.3 || !n.corpo.radice.visible) continue; const p = n.centro().applyMatrix4(cam.matrixWorldInverse); const a = Math.atan2(p.x, -p.z), lim = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect); if (a < -lim) sx = true; else if (a > lim) dx = true; } q('#frecce .sx').classList.toggle('on', sx); q('#frecce .dx').classList.toggle('on', dx);
  if (tAvv > 0 && (tAvv -= dt) <= 0) q('#avviso').classList.remove('on'); const h = aiuti[0]; const testo = presa ? (tocco ? 'Pugno per lanciare' : '<kbd>Clic</kbd> lancia') : h ? AIUTI[h][tocco ? 0 : 1] : ''; const ah = q('#aiuto'); if (ah.dataset.t !== testo) { ah.dataset.t = testo; ah.innerHTML = testo; }
  bott.whisky.classList.toggle('usa', h === 'bevi'); q('#bAfferra').classList.toggle('puo', !!afferrabile());
}

// ---------- ciclo ----------
function leggiCorpo() { const t = corpo.translation(); io.set(t.x, 0, t.z); occhi.set(t.x, t.y + 0.72, t.z); }
function giocatore(dt: number, tsM: number, tsI: number) {
  const x = (tasti.has('KeyD') || tasti.has('ArrowRight') ? 1 : 0) - (tasti.has('KeyA') || tasti.has('ArrowLeft') ? 1 : 0) + leva.x, z = (tasti.has('KeyS') || tasti.has('ArrowDown') ? 1 : 0) - (tasti.has('KeyW') || tasti.has('ArrowUp') ? 1 : 0) + leva.z; const d = V(x, 0, z); if (d.length() > 1) d.normalize(); if (vita <= 0 || vomito > 0) d.set(0, 0, 0);
  if (botta > 45 && d.lengthSq() > 0.1) d.x += Math.sin(tReale * 1.6) * (botta - 45) * 0.006; const corsa = d.length(); d.applyAxisAngle(SU, yaw).multiplyScalar((ha('polvere') ? 4.8 : 4.1) * (mani.parata ? 0.5 : 1) * (mani.gesto ? 0.75 : 1) * (presa ? 0.8 : 1)); d.addScaledVector(rinc, 1); rinc.multiplyScalar(Math.exp(-6 * dt));
  const v = corpo.linvel(), k = Math.min(9, tsI / Math.max(0.01, tsM)); const f = 1 - Math.exp(-12 * dt); vio.lerp(d, f); corpo.setLinvel({ x: vio.x * k, y: Math.min(0.2, v.y), z: vio.z * k }, true);
  const r = v3(corpo.linvel()).setY(0).length() / k; const pa = passoT; passoT += Math.min(r, 5) * dt * 2.3 * tsI; if (Math.floor(pa / Math.PI) !== Math.floor(passoT / Math.PI) && corsa > 0.3) suono.passo(); return Math.min(1, r / 4);
}
const vio = V(); let camminata = 0;
function mondoVivo(dtR: number) {
  // scala del tempo: fermo-immagine, poi rallentatore in bianco e nero che si scioglie
  let ts = 1, sat = 1; if (fermo > 0) { fermo -= dtR; ts = 0.015; }
  if (bn > 0) { bn -= dtR; const u = cl(bn / Math.min(0.4, bnTot), 0, 1), e = u * u * (3 - 2 * u); ts = Math.min(ts, 1 - 0.86 * e); sat = 1 - e; }
  const tsI = Math.pow(ts, 0.55); let tsM = ts; if (ha('polvere')) tsM *= 0.48; const dt = dtR * tsM, dtI = dtR * tsI;
  ovatta(bn > 0 ? 0.75 : ha('polvere') ? 0.3 : 0);
  if (fase === 'gioco') {
    tNotte += dt; tPara += dtR; scudo -= dtI; if (vomito > 0) { vomito -= dtI; const av = guarda(); pitch += (-0.55 - pitch) * dtI * 4; if (vomito > 0.35) { fx.schegge(occhi.clone().addScaledVector(av, 0.4).add(V(0, -0.2, 0)), 5, 0x9aa83a, { v: 1, dir: av.clone().multiplyScalar(4.5), s: 0.05, vita: 0.9, sparsi: 0.05 }); for (const n of nemici) if (n.vivo && n.pos.distanceTo(io) < 2.6) n.lento = 4; } if (vomito <= 0) botta = 42; } else botta = Math.max(0, botta - 1.7 * dtI);
    for (const [k, e] of effetti) if ((e.t -= dtI) <= 0) effetti.delete(k); if (ha('sigaretta') && vita > 0) vita = Math.min(maxVita, vita + 2.4 * dtI); carica = Math.min(1, carica + 0.012 * dtI);
    camminata = giocatore(dtR, tsM, tsI);
    if (gravT > 0) { gravT -= dt; if (gravT <= 0) { suono.schianto(); trema(0.6); } } mondo.gravity = { x: 0, y: G * (gravT > 0 ? gravK : ha('canna') ? 0.28 : 1), z: 0 };
    // in mano
    if (presa) { if (!presa.viva) presa = null; else { const c = presa, av = guarda(), m = occhi.clone().addScaledVector(av, 0.75 + Math.max(c.dim.x, c.dim.z) * 0.5); m.y -= 0.32 + c.dim.y * 0.5; m.y = Math.max(0.15, m.y); const p = v3(c.corpo.translation()); if (p.distanceTo(m) > 2.6) molla(V()); else { const k = Math.min(9, 1 / Math.max(0.05, tsM)); c.corpo.setLinvel(m.sub(p).multiplyScalar(13 * k), true); const q = c.corpo.rotation(), e = new T.Quaternion(q.x, q.y, q.z, q.w).invert().premultiply(new T.Quaternion().setFromAxisAngle(SU, yaw)); if (e.w < 0) e.set(-e.x, -e.y, -e.z, -e.w); c.corpo.setAngvel({ x: e.x * 14, y: e.y * 14, z: e.z * 14 }, true); c.vel.copy(v3(c.corpo.linvel())); } } }
    for (let i = daRimettere.length - 1; i >= 0; i--) { const r = daRimettere[i]; if ((r.t -= dt) <= 0) { if (r.c.viva) gruppi(r.c, TUTTO); daRimettere.splice(i, 1); } }
    if (ondata >= 0 || tNotte > 3.4) regia(dt);
  }
  passo(dt); if (fase === 'gioco' || fase === 'persa' || fase === 'vinta') { leggiCorpo(); for (const n of nemici) if (!n.sparito) n.aggiorna(dt); muoviColpi(g, nemici, dt, occhi); }
  casa.buio += ((buioT > 0 ? buioK : 0) - casa.buio) * (1 - Math.exp(-14 * dtR)); if (buioT > 0) buioT -= dt; casa.aggiorna(dt, tReale); fx.aggiorna(dt, cam, gravT > 0 ? 0 : ha('canna') ? 0.3 : 1);
  if (fase === 'gioco') { volanti(); raccogli(dt); }
  return { ts, tsI, sat };
}
function volanti() {
  for (const c of [...casa.cose]) {
    if (c.lanciata <= 0 || c.presa || !c.viva) continue; const p = v3(c.corpo.translation()), v = c.vel.length(); if (v < 4) continue; const r = Math.max(c.dim.x, c.dim.z) * 0.5; p.y += c.dim.y * 0.4;
    if (c.daMe) { for (const n of nemici) { if (!n.colpibile) continue; const q = n.centro().sub(p); if (Math.abs(q.y) > 1 + c.dim.y / 2 || Math.hypot(q.x, q.z) > 0.42 * n.corpo.t.s + r) continue; const d = c.vel.clone().setY(0).normalize(), grosso = c.massa > 5; n.subisci(dannoLancio(c.massa, v, salvo.vizi), d, { vola: grosso ? 6.5 * Math.sqrt(70 / n.d.massa) : 0 }); if (!grosso) n.stordisci(0.7); carica = Math.min(1, carica + 0.3); fermo = 0.07; trema(0.5); suono.cazzotto(); c.lanciata = 0; if (c.def.rompi < 90) casa.rompi(c, d, 5); break; } }
    else { const q = occhi.clone().sub(p); if (Math.abs(q.y - 0.3) < 1 + c.dim.y / 2 && Math.hypot(q.x, q.z) < 0.35 + r) { c.lanciata = 0; const e = g.prendoColpo(6 + Math.sqrt(c.massa) * 2.4, p.clone().sub(c.vel), 5); const d = c.vel.clone().normalize(); if (e === 'contro') { c.corpo.setLinvel(d.multiplyScalar(-13).setY(2), true); c.vel.copy(d); c.daMe = true; c.lanciata = 1.2; } else if (e !== 'niente' && c.def.rompi < 90) casa.rompi(c, d.negate(), 2.5); } }
  }
}
function raccogli(dt: number) {
  for (const c of [...casa.cose]) if (c.sostanza && casa.tempo > c.nata + 0.4) { const p = v3(c.corpo.translation()); if (Math.hypot(p.x - io.x, p.z - io.z) < 1.25 && vita > 0) { tasche[c.sostanza]++; suono.prendi(); avviso(sostanza(c.sostanza).nome, 'in tasca'); casa.togli(c); disegnaVizi(); } }
  if ((prossimoVizio -= dt) < 0) { prossimoVizio = 13; if (casa.cose.filter((c) => c.sostanza).length < 5) { const l: IdSostanza[] = ['whisky', 'whisky', 'sigaretta', 'polvere', 'canna', 'funghi', 'moka']; for (let i = 0; i < 12; i++) { const x = (Math.random() - 0.5) * 14, z = (Math.random() - 0.5) * 8; if (Math.hypot(x - io.x, z - io.z) > 2.5 && Math.abs(x - DIV) > 0.6) { casa.posa(l[(Math.random() * l.length) | 0], x, 1.4, z); break; } } } }
}
function regia(dt: number) {
  if (vita <= 0) { morteT += dt; return; } if (ondata < 0) { ondata = 0; arriva(notte.ondate[0]); musica(true, 1); return; } if (nemici.some((n) => n.vivo)) return; tOndata += dt;
  if (ondata < notte.ondate.length - 1) { if (tOndata > 2.4) { ondata++; tOndata = 0; for (const n of nemici) if (!n.sparito && !n.vivo) n.butta(); nemici = []; arriva(notte.ondate[ondata]); avviso('Non è finita', ''); } } else if (tOndata > 3.2) vinta();
}
let prima = 0, media = 16, tMis = 0, manuale = false;
function quadroVideo(ora: number) { if (!manuale) requestAnimationFrame(quadroVideo); const dtR = Math.min(0.05, (ora - prima) / 1000 || 0.016); prima = ora; media += ((ora - primaVera || 16) - media) * 0.04; primaVera = ora; fotogramma(dtR); }
let primaVera = 0;
function fotogramma(dtR: number) {
  tReale += dtR; if (fase === 'cartello' && (tCart -= dtR) <= 0) viaCartello();
  if (fase !== 'cartello' && fase !== 'titolo' && (tMis += dtR) > 4) { tMis = 0; if (media > 27 && punti > 170000) { punti *= 0.72; misura(); if (punti < 260000 && casa.spot.castShadow) { casa.spot.castShadow = false; } } }
  let s = { ts: 1, tsI: 1, sat: 1 }; if (fase !== 'pausa') s = mondoVivo(dtR);
  if (fase === 'gioco' && vita <= 0) { morteT += dtR; if (morteT > 2.6) persa(); }
  // camera
  if (miraA && fase === 'gioco') { miraA.t -= dtR; const p = miraA.n.centro().sub(occhi); const y = Math.atan2(-p.x, -p.z); let d = ((y - yaw + Math.PI) % (2 * Math.PI)) - Math.PI; if (d < -Math.PI) d += 2 * Math.PI; const k = 1 - Math.exp(-13 * dtR); yaw += d * k; const pi = cl(Math.atan2(p.y + 0.1, Math.hypot(p.x, p.z)), -0.95, 0.4); pitch += (pi - pitch) * k * 0.8; if (miraA.t <= 0) miraA = null; }
  trauma = Math.max(0, trauma - 1.5 * dtR); const sh = trauma * trauma, eb = cl(botta / 100, 0, 1) + (ha('whisky') ? 0.15 : 0); rollio *= Math.exp(-4 * dtR);
  if (fase === 'titolo') { cam.position.set(1.9 + Math.sin(tReale * 0.2) * 0.12, 1.5, 0.5); cam.rotation.set(-0.08 + Math.sin(tReale * 0.31) * 0.012, 1.52 + Math.sin(tReale * 0.17) * 0.05, 0, 'YXZ'); }
  else {
    const by = Math.abs(Math.cos(passoT)) * 0.035 * camminata, giu = morteT > 0 ? T.MathUtils.smoothstep(morteT, 0, 1.1) : 0; cam.position.copy(occhi); cam.position.y += by - giu * 1.25; const m = mani.gesto; const su = m && (m.id === 'whisky' || m.id === 'moka') ? Math.sin(cl((m.t - 0.25) / 0.85, 0, 1) * Math.PI) * 0.26 : m?.id === 'polvere' ? -Math.sin(cl((m.t - 0.2) / 0.95, 0, 1) * Math.PI) * 0.25 : 0; alza += (su - alza) * (1 - Math.exp(-14 * dtR));
    cam.rotation.set(pitch + alza + sh * 0.05 * Math.sin(tReale * 51) + Math.sin(tReale * 1.1) * 0.022 * eb, yaw + sh * 0.05 * Math.sin(tReale * 43) + Math.sin(tReale * 0.8) * 0.03 * eb, sh * 0.06 * Math.sin(tReale * 37) + Math.sin(tReale * 0.9) * 0.07 * eb + rollio + giu * 1.2 + Math.sin(passoT) * 0.006 * camminata, 'YXZ');
  }
  fovExtra *= Math.exp(-5 * dtR); lente(); cam.updateMatrixWorld();
  mani.reggo = !!presa; tono.setRGB(1, 0.75, 0.48).multiplyScalar(1 - casa.buio * 0.8).lerp(freddo, cl(nemici.some((n) => n.specie === 'fantasma' && n.vivo && n.pos.distanceTo(io) < 3) ? 0.22 : 0, 0, 1));
  if (fase !== 'pausa') mani.aggiorna(dtR * Math.max(0.3, s.tsI), passoT, camminata, sh, ha('funghi') ? 1.55 : 1, tono);
  // pellicola
  lampo = Math.max(0, lampo - dtR * 5.5); male = Math.max(0, male - dtR * 1.8); aber = Math.max(ha('polvere') ? 0.55 : 0, aber - dtR * 1.3); const u = film.u; u.sat.value = s.sat; u.lampo.value = lampo * (salvo.lampi ? 0.92 : 0.18); u.male.value = Math.max(male, vita < maxVita * 0.3 && fase === 'gioco' ? 0.28 + 0.12 * Math.sin(tReale * 6) : 0); u.aber.value = aber; u.ebbro.value += (eb - u.ebbro.value) * dtR * 2; u.tinta.value += ((ha('funghi') ? 0.75 : 0) - u.tinta.value) * dtR * 2.5; u.tempo.value = tReale; u.freddo.value += ((gravT > 0 ? 0.8 : casa.buio * 0.8) - u.freddo.value) * dtR * 5; u.nero.value = morteT > 0 ? cl((morteT - 1.6) / 1, 0, 0.75) : 0;
  if (fase === 'gioco') cruscotto(dtR);
  if (cieco) return;
  ren.setRenderTarget(film.rt); ren.clear(); ren.render(scena, cam); ren.clearDepth(); ren.render(mani.scena, mani.cam); ren.setRenderTarget(null); ren.clear(); ren.render(film.sc, film.cam);
}
let cieco = false, alza = 0; const tono = new T.Color(), freddo = new T.Color(0.5, 0.95, 1);

function disegnaIcone() {
  const s = new T.Scene(); s.add(new T.HemisphereLight(0xffd8b0, 0x553322, 2.2)); const l = new T.DirectionalLight(0xffe0b0, 3.4); l.position.set(-1, 2, 2); s.add(l); const c = new T.PerspectiveCamera(24, 1, 0.01, 10); const k = document.createElement('canvas'); k.width = k.height = 96; const x = k.getContext('2d')!; ren.setPixelRatio(1); ren.setSize(96, 96, false); ren.setClearColor(0, 0); ren.outputColorSpace = T.SRGBColorSpace;
  for (const q of SOSTANZE) { const m = modello(q.id, casa.mat); const b = new T.Box3().setFromObject(m), ce = b.getCenter(V()), r = b.getSize(V()).length() / 2; m.position.sub(ce); s.add(m); c.position.set(0.5, 0.75, 1).normalize().multiplyScalar(r * (q.id === 'polvere' || q.id === 'canna' ? 4.2 : 5)); c.lookAt(0, 0, 0); ren.clear(); ren.render(s, c); x.clearRect(0, 0, 96, 96); x.drawImage(tela, 0, 0); icone[q.id] = k.toDataURL(); s.remove(m); }
  ren.outputColorSpace = T.LinearSRGBColorSpace; ren.setClearColor(0, 1);
}
async function via() {
  try { await Promise.all([document.fonts.load('40px "Permanent Marker"'), document.fonts.load('600 16px "Barlow Condensed"'), avviaFisica()]); } catch (e) { schermo(`<div class="pagina centro"><h2>Non parte</h2><p>Questo telefono o browser non carica la fisica del gioco. Prova ad aprire il link nel browser normale, aggiornato.</p></div>`); throw e; }
  tex = creaTexture(); nuovoMondo(); const prova = new T.Scene(); casa = new Casa(tex, prova, notteScritta()); mani = new Mani(tex, casa.mat); mani.suEffetto = fattoVizio; mani.suGesto = gestoSuono; mani.suColpo = colpoDato; disegnaIcone(); creaVizi();
  const q = $('#anello span'); q.innerHTML = `<svg viewBox="0 0 24 24" width="30" style="transform:none;fill:var(--crema);height:30px"><path d="M5 9.5C5 8 6 7 7.3 7c.4-1.3 1.3-1.8 2.3-1.8.8 0 1.5.3 1.9.9.5-.5 1.1-.7 1.8-.7 1 0 1.8.5 2.1 1.4.3-.1.6-.2 1-.2 1.500 0 2.600 1 2.600 2.500V14c0 3-2 5-5 5h-4C7 19 5 17 5 14zM8 8.500V12h1.500V8zm3.200-1V12h1.500V7.300zm3.200.300V12h1.500V8.300z"/></svg>`;
  prepara(salvo.notte); misura(); lente(); titolo(); requestAnimationFrame(quadroVideo);
  // appiglio per le prove automatiche
  Object.assign(window, { __botte: { mani, inizia, viaCartello, usa, pugno, afferra, para, get s() { return { fase, vita, carica, botta, ondata, nemici, casa, io, tasche, ha, media, occhi, presa, bn, notte: nNotte }; }, guarda: (y: number, p: number) => { yaw = y; pitch = p; }, vai: (x: number, z: number) => corpo.setTranslation({ x, y: 0.9, z }, true), manuale: (v: boolean) => { if (manuale && !v) requestAnimationFrame(quadroVideo); manuale = v; }, avanza: (s: number, dt = 1 / 60) => { cieco = true; for (let t = 0; t < s; t += dt) fotogramma(dt); cieco = false; }, regola: (o: { vita?: number; carica?: number; botta?: number; tasche?: number }) => { if (o.vita != null) vita = o.vita; if (o.carica != null) carica = o.carica; if (o.botta != null) botta = o.botta; if (o.tasche != null) { tasche = zaino(o.tasche); disegnaVizi(); } }, disegna: () => fotogramma(0.001), info: () => ren.info.render } });
}
const notteScritta = () => nottata(salvo.notte).scritta;
void via(); void FORI; void LX;
