import { Creatura } from './creature';
import '@fontsource/archivo/500.css';
import '@fontsource/archivo/800.css';
import '@fontsource/archivo-narrow/500.css';
import '@fontsource/archivo-narrow/700.css';
import './stile.css';
import * as T from 'three';
import { PIT } from './pittura';
import { cambiaGrana, carica as caricaMateriali, stato as materiali } from './materia';
import { Scena, Occhio, U } from './scena';
import { Gioco } from './gioco';
import { Interfaccia, type Opzioni } from './interfaccia';
import { Comandi } from './comandi';
import { Suoni } from './suoni';
import { carica } from './modelli';
import { ritratto, figura } from './ritratti';
import { mia, mioAbito } from './aspetto';
import { quota, LAGO } from './terreno';
import { MIO } from './scheletro';
import { Sangue } from './sangue';
import { Rete, VERSIONE, mondoPer, pulisci, type Mio } from './rete';
import { ospita, raggiungi, type Busta, type Linea, type Stanza } from './filo';
import { GESTI_, type Gesto } from './mappa';
import { voce } from './voce';
import { sblocca } from './sviluppo';
import * as posti from './salvataggi';
import { Prova, scegli } from './prova';
import { metti } from './barra';
import { ARREDI, PEZZI, type Arredo, type Tipo } from './dati';
const leggi = <X>(k: string): X | null => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') as X; } catch { return null; } }, scrivi = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* vietato */ } };
const tocco = matchMedia('(pointer: coarse)').matches, O: Opzioni = { qualita: 0, volume: 0.8, musica: 0.5, sens: 1, ondeggio: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0.2 : 1, ...leggi<Opzioni>('selva-opz') }, tela = document.querySelector<HTMLCanvasElement>('#gioco')!, r = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance' }), ui = new Interfaccia(O), com = new Comandi(tela), au = new Suoni(), oc = new Occhio(r, tocco ? 2 : 4); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.info.autoReset = false; com.dita(document.querySelector('#hud')!); if (tocco) { com.tattile = true; document.body.classList.add('tocco'); }
/* i materiali arrivano mentre si guarda il titolo: intanto c'è la pittura */ let materie = ''; function prendiMateriali() { const v = oc.livello, l = v === 0 ? 256 : v === 1 || tocco ? 512 : 1024, a = v < 2 ? 1 : tocco ? 2 : 6, k = `${l} ${a}`; if (k === materie) return; materie = k; void caricaMateriali(l, a); }
Sangue.acceso = O.sangue !== false; let g: Gioco | null = null, usato = false, vivo = false, dens = 1, lente = 0, veloce = 0, prima = 0, giro = 0;
/** La prova dei venti secondi, quando è in corso. */ let prova: Prova | null = null;
const massimo = () => (prova ? [1, 1.25, 1.5][prova.l] : { 0: [1, 1.25, 1.5][livello()], 1: 0.8, 2: 1.15, 3: 2 }[O.qualita]!);
const livello = () => (prova ? prova.l : { 0: autoLiv, 1: 0, 2: 1, 3: 2 }[O.qualita]!); let autoLiv = leggi<number>('selva-liv') ?? (tocco ? 1 : 2);
function misura() { oc.livello = livello(); PIT.uDett.value = oc.livello > 0 ? 1 : 0; cambiaGrana(oc.livello); prendiMateriali(); if (g) g.s.leggera(oc.livello); if (g) for (const e of g.s.erba) e.g.instanceCount = Math.round(e.n * [0.45, 0.8, 1][oc.livello]); const w = innerWidth, h = innerHeight; r.setPixelRatio(Math.min(devicePixelRatio, massimo()) * dens); r.setSize(w, h, false); const d = r.getDrawingBufferSize(new T.Vector2()); oc.misura(d.x, d.y); if (g) { g.s.cam.aspect = w / h; g.s.cam.updateProjectionMatrix(); } }
/** Quello che il Meccanico può aggiustare fuori dal mondo: schermo, audio, rete e memoria. */
let media = 30; const ferri = {
  grafica() { if (r.getContext().isContextLost()) return '!il telefono ha spento la grafica: salva, esci e ricarica la pagina'; for (const k of ['male', 'freddo', 'nero', 'grigio', 'urto']) oc.m.uniforms[k].value = 0; if (dens < 0.6) dens = 0.7; misura(); g!.s.sc.traverse((o) => { const m = (o as T.Mesh).material as T.Material | undefined; if (m && 'needsUpdate' in m) m.needsUpdate = true; }); r.shadowMap.needsUpdate = true; g!.s.sporco = true; r.resetState(); return 'ridisegnata da capo'; },
  leggera() { const N = ['Bassa', 'Media', 'Alta'], l = livello(); if (l > 0) { if (O.qualita) O.qualita = l; else { autoLiv = l - 1; scrivi('selva-liv', autoLiv); } scrivi('selva-opz', O); misura(); return `passata da ${N[l]} a ${N[l - 1]}`; } if (dens > 0.5) { dens = Math.max(0.5, dens - 0.2); misura(); return 'già al minimo: ho ridotto i punti disegnati'; } return '?è già al minimo: chiudi le altre app e lascia raffreddare il telefono'; },
  audio() { const v: string[] = []; if (O.volume < 0.05) { O.volume = 0.8; au.volume = 0.8; scrivi('selva-opz', O); v.push('il volume era a zero'); } au.accendi(); au.ferma(false); au.suona('nota', null, { vol: 0.8 }); setTimeout(() => au.suona('nota', null, { vol: 0.8, tono: 1.25 }), 260); return v.length ? `${v.join(', ')}: l’ho rialzato` : '?riacceso, senti due note? Se no, alza il volume del telefono e togli il silenzioso'; },
  rete() { const R = g!.rete; if (!R) return '?in questo momento giochi da solo'; if (R.ferma) return '!il collegamento è caduto: sto già riprovando'; setTimeout(() => { if (!g?.rete || g.rete.ferma) return; if (g.rete.ospite) { g.salva(); linea?.manda({ t: 'ciao', v: VERSIONE, nome: D.nome || 'Amico', a: mia() }); } else g.rete.spedisci(D.nome || 'Amico'); }, 1600); return 'mando di nuovo tutta l’isola: fra poco vedrete lo stesso mondo'; },
  memoria() { if (g!.rete?.ospite) { g!.salva(); return leggi(`selva-con-${g!.rete.mondo}`) ? '?lo zaino è salvato qui, l’isola da chi ospita' : '!il telefono non lascia salvare: esci dalla navigazione privata'; } g!.salva(); const s = posti.partita(); return s && s.giorno === g!.giorno && Math.abs(s.ora - g!.ora) < 0.1 ? '' : g!.morto_ ? '?si salva quando sei in piedi' : '!il telefono non lascia salvare: libera spazio o esci dalla navigazione privata'; },
  ritmo: () => media,
};
/** Mondo nuovo: la prima volta è già pronto dietro al titolo. */
/** Una partita chiusa può avere ancora qualcosa in sospeso: non deve più scrivere sullo schermo. */
const MUTO = new Proxy({ ondeggio: 0 } as unknown as Gioco['ui'], { get: (_, k) => (k === 'ondeggio' ? 0 : () => {}) });
function mondo() { if (g && !usato) return g; if (g) { g.rete?.stacca(); g.via(); g.s.via(); g.ui = MUTO; } g = new Gioco(new Scena(tocco), oc, au, com, ui, tocco); usato = false; ui.g = g; g.mec.ferri = ferri; for (const k of ['male', 'freddo', 'nero', 'grigio', 'urto']) oc.m.uniforms[k].value = 0; misura(); return g; }
const schermoIntero = () => { if (!tocco) return; const d = document.documentElement; d.requestFullscreen?.().then(() => (screen.orientation as unknown as { lock?: (s: string) => Promise<void> }).lock?.('landscape').catch(() => {})).catch(() => {}); };
const via = () => { vivo = true; com.lascia(); com.attivo = true; ui.gioca(true); com.blocca(); au.ferma(false); };
const apri = (q: Parameters<typeof ui.mostra>[0]) => { vivo = false; com.attivo = false; com.lascia(); ui.apriGesti(false); ui.mostra(q); document.exitPointerLock?.(); if (q === 'pausa') au.ferma(true); };
ui.apriQ = apri;
ui.regia = {
  nuova(modo) { const n = posti.libero(); if (n < 0) { ui.avvisa('Tutti i posti sono occupati: cancella una partita per farne una nuova', true); ui.mostra('partite'); return false; } posti.usa(n); chiudiStanza(); vestito(0); au.accendi(); schermoIntero(); const q = mondo(); usato = true; if (modo === 'pace') q.pace(true); if (modo === 'crea') q.faiCreativa(); q.pronto = true; oc.m.uniforms.nero.value = 1; via(); ui.titolo('Giorno 1', modo === 'crea' ? 'Costruisci quello che vuoi' : 'Il camper non riparte più'); return true; }, continua() { chiudiStanza(); vestito(0); au.accendi(); schermoIntero(); const s = posti.partita(); const q = mondo(); usato = true; if (s) q.carica(s); q.pronto = true; oc.m.uniforms.nero.value = 1; via(); ui.titolo(`Giorno ${q.giorno}`, q.obiettivo()?.t ?? 'L’isola è tua'); },
  riprendi: via, esci() { au.ferma(false); if (g?.pronto) g.salva(); chiudiStanza(); lascia(); vestito(0); D.stato = ''; mondo(); ui.titoloIniziale(posti.continuabile()); }, misura(si) { if (!si) { prova = null; misura(); return; } prova = new Prova(); dens = 1; misura(); }, rinasci() { g!.rinasci(); via(); }, cambiato() { Sangue.acceso = O.sangue !== false; au.volume = O.volume; au.musica = O.musica; com.sens = O.sens; scrivi('selva-opz', O); misura(); }, suono(n) { au.accendi(); au.suona(n, null, { vol: 0.5 }); }, ritratto: (t) => ritratto(r, t), figura: () => figura(r, mioAbito()),
  versione: () => String(VERSIONE), ospita(come) { nomeMio(); if (come === 'ora') { apri('stanza'); void apriStanza(); return; } if (D.lavora) return; const R = ui.regia; if (come === 'salvata') R.continua(); else if (!R.nuova(come)) return; apri('stanza'); void apriStanza(); },
  entra(c) { nomeMio(); void entra(c); }, lascia() { ui.regia.esci(); },
  condividi() { const url = `${location.origin}${location.pathname}?con=${D.codice}`, dati = { title: 'Selva', text: `Vieni sulla mia isola. Codice ${D.codice}`, url }; const copia = () => navigator.clipboard?.writeText(url).then(() => dici('Link copiato'), () => dici(url)) ?? dici(url); if (tocco && navigator.share) navigator.share(dati).catch((e: Error) => { if (e.name !== 'AbortError') void copia(); }); else void copia(); },
};
// ── in due ──
const D = ui.due; D.nome = leggi<string>('selva-nome') ?? ''; let stanza: Stanza | null = null, linea: Linea | null = null;
const dici = (s: string, male = false) => { D.stato = s; D.male = male; if (['due', 'stanza', 'attesa'].includes(ui.quale)) ui.mostra(ui.quale); }, nomeMio = () => { D.nome = pulisci(D.nome, ''); if (D.nome) scrivi('selva-nome', D.nome); }, vestito = (n: number) => { if (MIO.n !== n) { MIO.n = n; usato = true; } };
function chiudiStanza() { voce.fine(); stanza?.chiudi(); stanza = null; g?.rete?.stacca(); D.codice = D.amico = ''; D.lavora = false; giroStanza++; } let giroStanza = 0;
function lascia() { voce.fine(); const l = linea; linea = null; l?.chiudi(); g?.rete?.stacca(); D.amico = ''; }
/** Chi ospita: la stanza resta aperta finché si gioca, e l'amico può uscire e rientrare. */
async function apriStanza() {
  if (stanza || D.lavora) { dici(D.stato, D.male); return; } const n = ++giroStanza; D.lavora = true; dici('Apro la stanza…'); try {
    const s = await ospita(leggi<string>('selva-stanza') ?? '', (l) => {
      l.suBusta = (b) => { if (!g || stanza?.codice !== D.codice) return; if (b.t === 'ciao') { if (b.v !== VERSIONE) { l.manda({ t: 'versione' }); return; } const nome = pulisci(b.nome, 'Amico'); g.rete?.stacca(); g.rete = new Rete(g, l, false, nome, g.mondo, b.a); D.amico = nome; g.rete.spedisci(D.nome || 'Amico'); ui.nota(`${nome} è sull’isola`, 'bene'); au.suona('nota'); dici('In partita'); } else g.rete?.ricevi(b); };
      l.suStato = (q) => { const a = D.amico; if (!a || !g?.rete) return; if (q === 'cade') { g.rete.ferma = true; g.rete.amico.via = true; ui.nota(`${a} ha perso la connessione`, 'male'); dici(`Aspetto che ${a} torni`); } else if (q === 'fine') { g.rete.stacca(); D.amico = ''; ui.nota(`${a} è uscito dall’isola`); dici('Aspetto un amico'); } };
    }); if (n !== giroStanza) { s.chiudi(); return; } stanza = s; D.codice = s.codice; scrivi('selva-stanza', s.codice); D.lavora = false; dici('Aspetto un amico'); } catch (e) { if (n !== giroStanza) return; D.lavora = false; dici((e as Error).message, true); }
}
/** Chi raggiunge: arriva il mondo intero, poi solo le differenze. */
async function entra(c: string) {
  if (D.lavora) return; au.accendi(); schermoIntero(); D.lavora = true; dici('Cerco la partita…'); let l: Linea; try { l = await raggiungi(c); } catch (e) { D.lavora = false; dici((e as Error).message, true); return; } linea = l; const ciao = () => l.manda({ t: 'ciao', v: VERSIONE, nome: D.nome || 'Amico', a: mia() }), titolo = (s: string) => { linea = null; l.chiudi(); D.lavora = false; vivo = false; com.attivo = false; if (g?.pronto) { g.salva(); vestito(0); mondo(); ui.titoloIniziale(posti.continuabile()); } document.exitPointerLock?.(); apri('due'); dici(s, true); };
  l.suBusta = (b) => { if (linea !== l) return; if (b.t === 'mondo') arriva(b, l); else if (b.t === 'versione') titolo('Avete due versioni diverse: ricaricate la pagina tutti e due'); else if (b.t === 'pieno') titolo('Ci sono già due giocatori. Se sei appena uscito, riprova fra dieci secondi'); else g?.rete?.ricevi(b); };
  l.suStato = (q) => { if (linea !== l) return; if (q === 'su') { ciao(); return; } if (q === 'cade') { if (g?.rete) { g.rete.ferma = true; g.salva(); } apri('attesa'); dici('Provo a ricollegarmi…'); } else titolo(D.amico ? `${D.amico} ha chiuso la partita` : 'La partita è finita'); }; dici('Carico l’isola…'); ciao();
}
function arriva(b: Busta, l: Linea) {
  const id = pulisci(b.id, 'x'), k = `selva-con-${id}`, prima = !!g?.rete; if (prima && g!.rete!.mondo === id) g!.salva(); vestito(1); usato = true; const q = mondo(); D.amico = pulisci(b.nome, 'Amico'); D.lavora = false; D.stato = ''; for (const c of q.creature) c.via(q.s.sc); q.creature = []; q.carica(mondoPer(b, leggi<Mio>(k))); q.io.y = q.suolo(q.io.x, q.io.z, q.io.y + 1); q.rete = new Rete(q, l, true, D.amico, id, b.a); q.rete.avvia(b); q.pronto = true; oc.m.uniforms.nero.value = 1; via(); ui.titolo(`L’isola di ${D.amico}`, prima ? 'Ricollegati' : q.obiettivo()?.t ?? '');
}
const LISTA = [...Object.keys(PEZZI).map((t) => ({ k: 'pezzo' as const, t: t as Tipo })), ...Object.keys(ARREDI).map((t) => ({ k: 'arredo' as const, t: t as Arredo }))];
/** La barra dei cinque e il ventaglio degli altri. */
const attrezzo = (t: string) => { const G = g!, fu = G.fuori; if (t.startsWith('r:')) { const a = t.slice(2) as never, c = ui.ruota ?? -1; if (G.attrezzi.includes(a)) { metti(G.att, c, a); G.impugna(a); } ui.apriRuota(null); return true; } if (t.startsWith('tieni:')) { if (fu.length) { ui.apriRuota(+t.slice(6)); au.suona('tocco', null, { vol: 0.5 }); } return true; } if (t === 'altri' || (t === 's5' && fu.length && ui.ruota === null)) { ui.apriRuota(ui.ruota === null && fu.length ? -1 : null); au.suona('tocco', null, { vol: 0.5 }); return true; } if (ui.ruota !== null) { const m = /^s(\d)$/.exec(t); if (m) { if (fu[+m[1]]) return attrezzo(`r:${fu[+m[1]]}`); return true; } ui.apriRuota(null); } return false; };
const tasto = (t: string) => { if (!g) return; if (!vivo) { if (t === 'pausa' && ['opzioni', 'comandi', 'crediti', 'due', 'guida', 'bug', 'partite', 'provag', 'racconta', 'aspetto'].includes(ui.quale)) { g.mec.ferma(); if (prova) ui.regia.misura(false); apri(g.pronto ? 'pausa' : 'titolo'); return; } if ((t === 'pausa' || t === 'zaino') && ['zaino', 'crea', 'creature', 'cassa', 'scambia', 'pezzi', 'pausa', 'dai', 'stanza', 'mappa', 'album', 'foglio', 'storia', 'ordini'].includes(ui.quale)) via(); else if (t === 'mappa' && ui.quale === 'mappa') via(); return; } if (g.morto_ || g.dorme) { if (t === 'pausa') apri('pausa'); return; } if (attrezzo(t)) return; if (t === 'pausa') apri('pausa'); else if (t === 'zaino') apri('zaino'); else if (t === 'mappa') apri('mappa'); else if (t === 'voce') { if (g.altro || voce.acceso) void voce.commuta(g); } else if (t === 'gesti') { if (g.altro) ui.apriGesti(); } else if (t.startsWith('g:')) { ui.apriGesti(false); g.gesto(t.slice(2) as Gesto); } else if (ui.gestiAperti && /^s[0-3]$/.test(t)) { ui.apriGesti(false); g.gesto(GESTI_[+t[1]].id); } else if (t === 'modo') { if (g.mano === 'progetto') apri('pezzi'); } else g.tasto(t as never); };
com.su = tasto; ui.tocchi(tasto); com.premuto = () => vivo && g?.clic(); com.rotella = (k) => { if (!vivo || !g) return; if (g.mano === 'progetto') { const i = LISTA.findIndex((q) => q.k === g!.scelta.k && q.t === (g!.scelta as { t?: string }).t); g.scelta = LISTA[(i + k + LISTA.length) % LISTA.length]; g.giro = 0; } else { const f = g.attrezzi, i = f.indexOf(g.mano!); g.impugna(f[(i + k + f.length) % f.length]); } }; com.persoMouse = () => { if (vivo) apri('pausa'); };
document.addEventListener('visibilitychange', () => { if (document.hidden && vivo) { g?.salva(); apri('pausa'); } }); addEventListener('resize', misura); addEventListener('pagehide', () => { if (g?.pronto) g.salva(); linea?.chiudi(); stanza?.chiudi(); });
/* in due il mondo non si ferma se chi ospita guarda altrove */ let nascosta = 0; setInterval(() => { const n = performance.now(), d = Math.min(1.2, (n - nascosta) / 1000); nascosta = n; if (!document.hidden || !g?.rete || g.rete.ferma) return; for (let t = 0; t < d; t += 0.05) g.passo(0.05); }, 250);
/** Se il telefono non ce la fa scende la risoluzione; se avanza risale piano. */
let provata = leggi<number>('selva-liv') !== null;
function ritmo(dt: number) { if (O.qualita !== 0) return; if (dt > 1 / 42) { lente++; veloce = 0; } else { veloce++; if (dt < 1 / 55) lente = Math.max(0, lente - 1); } if (lente > 28 && autoLiv > 0 && (dens < 0.9 || dt > 1 / 24)) { autoLiv--; lente = 0; scrivi('selva-liv', autoLiv); misura(); } else if (lente > 28 && dens > 0.45) { dens = Math.max(0.45, dens - (dt > 1 / 24 ? 0.2 : 0.12)); lente = 0; misura(); } else if (veloce > 1500 && dens < 1) { dens = Math.min(1, dens + 0.08); veloce = 0; misura(); } else if (veloce > 2400 && autoLiv < 2 && !provata) { provata = true; autoLiv++; veloce = 0; scrivi('selva-liv', autoLiv); misura(); } }
/** Le ombre non si rifanno a ogni fotogramma quando la grafica è leggera: è la metà del lavoro. */
let conta = 0; r.shadowMap.autoUpdate = false;
function disegna() { r.info.reset(); if (conta++ % [4, 3, tocco ? 2 : 1][oc.livello] === 0) r.shadowMap.needsUpdate = true; r.setRenderTarget(oc.rt); const sc = g!.album.chiede, ma = g!.mani.g.visible; if (sc) g!.mani.g.visible = false; r.render(g!.s.sc, g!.s.cam); oc.fine(g!.s.cam); if (sc) { g!.mani.g.visible = ma; g!.album.prendi(r.domElement); } }
let fermoAl = 0; const sbagli = new Map<string, number>();
/** Un errore non deve fermare il gioco: si annota, e se insiste ci pensa il Meccanico. */
function sbaglio(e: unknown) { const t = String((e as Error)?.message ?? e).slice(0, 120), n = (sbagli.get(t) ?? 0) + 1; sbagli.set(t, n); if (n === 1) { console.error(e); g?.mec.errori.push(t); } if (n === 5) ui.nota('Qualcosa si è inceppato: Pausa, Impostazioni, Meccanico', 'male'); }
function giro_(t: number) { try { giro1(t); } catch (e) { sbaglio(e); } }
function giro1(t: number) { const dt = Math.min(0.1, (t - prima) / 1000 || 0.016); prima = t; if (!g) return; if (prova) { if (!document.hidden && prova.passo(dt)) { if (prova.fine) { const { l, dens: d } = scegli(prova.f), f = prova.f; prova = null; O.qualita = 0; autoLiv = l; dens = d; provata = true; lente = veloce = 0; scrivi('selva-liv', l); scrivi('selva-opz', O); misura(); ui.provata(l, f); } else misura(); } else ui.avanza(prova.quanto, prova.l); if (!prova || g.pronto) { if (prova) { const c = g.s.cam, a = c.rotation.y; c.rotation.y += dt * 0.5; c.updateMatrixWorld(); if (g.rete && !g.rete.ferma) g.passo(dt); void a; } disegna(); if (prova) return; } } if (vivo) { media += (1 / Math.max(dt, 0.004) - media) * 0.03; ritmo(dt); g.passo(dt); ui.aggiorna(dt); disegna(); } else if (g.pronto && g.rete && !g.rete.ferma) { g.passo(dt); ui.aggiorna(dt); disegna(); } else if (!g.pronto) { giro += dt * 0.035; const x = LAGO.x + Math.cos(giro + 2.4) * 34, z = LAGO.z + Math.sin(giro + 2.4) * 34, y = quota(x, z); g.mani.g.visible = false; g.s.cam.position.set(x, Math.max(y + 2.6, 6), z); g.s.cam.lookAt(LAGO.x, y + 2, LAGO.z); g.s.ora(18.6, dt, x, y, z); disegna(); } else if (ui.quale === 'morte' || (fermoAl += dt) > 0.25) { fermoAl = 0; disegna(); } }
misura(); au.volume = O.volume; au.musica = O.musica; com.sens = O.sens;
carica((k) => ui.caricamento(k * 0.8)).then(() => { mondo(); ui.caricamento(1); ui.titoloIniziale(posti.continuabile()); const con = new URLSearchParams(location.search).get('con'); if (con) { D.codice = con.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 5); D.stato = 'Ti hanno invitato: scrivi il tuo nome e tocca Entra'; ui.mostra('due'); } r.setAnimationLoop(giro_); }).catch((e: unknown) => { console.error(e); document.querySelector('#carica p')!.textContent = 'Non riesco a caricare il gioco. Controlla la connessione e ricarica la pagina.'; });
if (new URLSearchParams(location.search).has('prova')) Object.assign(window, { CREA: Creatura, gioco: () => g, com, ui, r, T, au, U_: U, oc, MAT: materiali });

void sblocca().then((si) => { if (si) ui.nota('Cassa dello sviluppatore sbloccata: la trovi nelle Impostazioni, in partita', 'bene'); });
