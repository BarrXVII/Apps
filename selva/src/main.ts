import '@fontsource/archivo/500.css';
import '@fontsource/archivo/800.css';
import '@fontsource/archivo-narrow/500.css';
import '@fontsource/archivo-narrow/700.css';
import './stile.css';
import * as T from 'three';
import { PIT } from './pittura';
import { Scena, Occhio, U } from './scena';
import { Gioco, type Salvo } from './gioco';
import { Interfaccia, type Opzioni } from './interfaccia';
import { Comandi } from './comandi';
import { Suoni } from './suoni';
import { carica } from './modelli';
import { ritratto } from './ritratti';
import { quota, LAGO } from './terreno';
import { ARREDI, PEZZI, type Arredo, type Tipo } from './dati';
const leggi = <X>(k: string): X | null => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') as X; } catch { return null; } }, scrivi = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* vietato */ } };
const tocco = matchMedia('(pointer: coarse)').matches, O: Opzioni = { qualita: 0, volume: 0.8, sens: 1, ondeggio: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.2 : 1, ...leggi<Opzioni>('selva-opz') }, tela = document.querySelector<HTMLCanvasElement>('#gioco')!, r = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance' }), ui = new Interfaccia(O), com = new Comandi(tela), au = new Suoni(), oc = new Occhio(r, tocco ? 2 : 4); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.info.autoReset = false; com.dita(document.querySelector('#hud')!); if (tocco) { com.tattile = true; document.body.classList.add('tocco'); }
let g: Gioco | null = null, usato = false, vivo = false, dens = 1, lente = 0, veloce = 0, prima = 0, giro = 0;
const massimo = () => ({ 0: tocco ? 1.5 : 1.5, 1: 0.8, 2: 1.15, 3: 2 })[O.qualita]!;
const livello = () => ({ 0: autoLiv, 1: 0, 2: 1, 3: 2 })[O.qualita]!; let autoLiv = 2;
function misura() { oc.livello = livello(); PIT.uDett.value = oc.livello > 0 ? 1 : 0; if (g) g.s.leggera(oc.livello); if (g) for (const e of g.s.erba) e.g.instanceCount = Math.round(e.n * [0.45, 0.8, 1][oc.livello]); const w = innerWidth, h = innerHeight; r.setPixelRatio(Math.min(devicePixelRatio, massimo()) * dens); r.setSize(w, h, false); const d = r.getDrawingBufferSize(new T.Vector2()); oc.misura(d.x, d.y); if (g) { g.s.cam.aspect = w / h; g.s.cam.updateProjectionMatrix(); } }
/** Mondo nuovo: la prima volta è già pronto dietro al titolo. */
function mondo() { if (g && !usato) return g; if (g) { g.via(); g.s.sc.traverse((o) => (o as T.Mesh).geometry?.dispose()); } g = new Gioco(new Scena(tocco), oc, au, com, ui, tocco); usato = false; ui.g = g; for (const k of ['male', 'freddo', 'nero', 'grigio', 'urto']) oc.m.uniforms[k].value = 0; misura(); return g; }
const schermoIntero = () => { if (!tocco) return; const d = document.documentElement; d.requestFullscreen?.().then(() => (screen.orientation as unknown as { lock?: (s: string) => Promise<void> }).lock?.('landscape').catch(() => {})).catch(() => {}); };
const via = () => { vivo = true; com.lascia(); com.attivo = true; ui.gioca(true); com.blocca(); au.ferma(false); };
const apri = (q: Parameters<typeof ui.mostra>[0]) => { vivo = false; com.attivo = false; com.lascia(); ui.mostra(q); document.exitPointerLock?.(); if (q === 'pausa') au.ferma(true); };
ui.apriQ = apri;
ui.regia = {
  nuova(pacifica) { au.accendi(); schermoIntero(); try { localStorage.removeItem('selva'); } catch { /* vietato */ } const q = mondo(); usato = true; if (pacifica) q.pace(true); q.pronto = true; oc.m.uniforms.nero.value = 1; via(); ui.titolo('Giorno 1', 'Il camper non riparte più'); }, continua() { au.accendi(); schermoIntero(); const s = leggi<Salvo>('selva'); const q = mondo(); usato = true; if (s) q.carica(s); q.pronto = true; oc.m.uniforms.nero.value = 1; via(); ui.titolo(`Giorno ${q.giorno}`, q.obiettivo()?.t ?? 'L’isola è tua'); },
  riprendi: via, esci() { au.ferma(false); if (g?.pronto) g.salva(); mondo(); ui.titoloIniziale(!!leggi('selva')); }, rinasci() { g!.rinasci(); via(); }, cambiato() { au.volume = O.volume; com.sens = O.sens; scrivi('selva-opz', O); misura(); }, suono(n) { au.accendi(); au.suona(n, null, { vol: 0.5 }); }, ritratto: (t) => ritratto(r, t),
};
const LISTA = [...Object.keys(PEZZI).map((t) => ({ k: 'pezzo' as const, t: t as Tipo })), ...Object.keys(ARREDI).map((t) => ({ k: 'arredo' as const, t: t as Arredo }))];
const tasto = (t: string) => { if (!g) return; if (!vivo) { if (t === 'pausa' && ['opzioni', 'comandi', 'crediti'].includes(ui.quale)) { apri(g.pronto ? 'pausa' : 'titolo'); return; } if ((t === 'pausa' || t === 'zaino') && ['zaino', 'crea', 'creature', 'cassa', 'scambia', 'pezzi', 'pausa'].includes(ui.quale)) via(); return; } if (g.morto_ || g.dorme) { if (t === 'pausa') apri('pausa'); return; } if (t === 'pausa') apri('pausa'); else if (t === 'zaino') apri('zaino'); else if (t === 'modo') { if (g.mano === 'progetto') apri('pezzi'); } else g.tasto(t as never); };
com.su = tasto; ui.tocchi(tasto); com.premuto = () => vivo && g?.clic(); com.rotella = (k) => { if (!vivo || !g) return; if (g.mano === 'progetto') { const i = LISTA.findIndex((q) => q.t === g!.scelta.t); g.scelta = LISTA[(i + k + LISTA.length) % LISTA.length]; g.giro = 0; } else { const f = g.fila(), i = f.indexOf(g.mano!); g.impugna(f[(i + k + f.length) % f.length]); } }; com.persoMouse = () => { if (vivo) apri('pausa'); };
document.addEventListener('visibilitychange', () => { if (document.hidden && vivo) { g?.salva(); apri('pausa'); } }); addEventListener('resize', misura); addEventListener('pagehide', () => { if (g?.pronto) g.salva(); });
/** Se il telefono non ce la fa scende la risoluzione; se avanza risale piano. */
function ritmo(dt: number) { if (O.qualita !== 0) return; if (dt > 1 / 42) { lente++; veloce = 0; } else { veloce++; if (dt < 1 / 55) lente = Math.max(0, lente - 1); } if (lente > 40 && autoLiv > 0 && dens < 0.9) { autoLiv--; lente = 0; misura(); } else if (lente > 40 && dens > 0.5) { dens = Math.max(0.5, dens - 0.12); lente = 0; misura(); } else if (veloce > 1500 && dens < 1) { dens = Math.min(1, dens + 0.08); veloce = 0; misura(); } }
function disegna() { r.info.reset(); r.setRenderTarget(oc.rt); r.render(g!.s.sc, g!.s.cam); oc.fine(g!.s.cam); }
let fermoAl = 0; function giro_(t: number) { const dt = Math.min(0.1, (t - prima) / 1000 || 0.016); prima = t; if (!g) return; if (vivo) { ritmo(dt); g.passo(dt); ui.aggiorna(dt); disegna(); } else if (!g.pronto) { giro += dt * 0.035; const x = LAGO.x + Math.cos(giro + 2.4) * 34, z = LAGO.z + Math.sin(giro + 2.4) * 34, y = quota(x, z); g.mani.g.visible = false; g.s.cam.position.set(x, Math.max(y + 2.6, 6), z); g.s.cam.lookAt(LAGO.x, y + 2, LAGO.z); g.s.ora(18.6, dt, x, y, z); disegna(); } else if (ui.quale === 'morte' || (fermoAl += dt) > 0.25) { fermoAl = 0; disegna(); } }
misura(); au.volume = O.volume; com.sens = O.sens;
carica((k) => ui.caricamento(k * 0.8)).then(() => { mondo(); ui.caricamento(1); ui.titoloIniziale(!!leggi('selva')); r.setAnimationLoop(giro_); }).catch((e: unknown) => { console.error(e); document.querySelector('#carica p')!.textContent = 'Non riesco a caricare il gioco. Controlla la connessione e ricarica la pagina.'; });
if (new URLSearchParams(location.search).has('prova')) Object.assign(window, { gioco: () => g, com, ui, r, T, au, U_: U, oc });
