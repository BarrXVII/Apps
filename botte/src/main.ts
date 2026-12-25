import '@fontsource/permanent-marker/latin-400.css';
import '@fontsource/creepster/latin-400.css';
import '@fontsource/lobster/latin-400.css';
import '@fontsource/alfa-slab-one/latin-400.css';
import '@fontsource/anton/latin-400.css';
import '@fontsource/monoton/latin-400.css';
import { FONTI } from './insegne';
import { vestiTasti } from './macchie';
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-600.css';
import './stile.css';
import * as T from 'three';
import { avviaFisica, nuovoMondo, passo, mondo, R, G, strato, CASA, MOBILE, PEZZO, NEMICO, IO, FORI, TUTTO, v3 } from './fisica';
import { creaTexture } from './tex';
import { vento } from './poli';
import { Casa, DEF, modello, modelloDef, DIV, LX, LZ, type Cosa, type Def } from './casa';
import { Moviola } from './replay';
import { soglia } from './paese';
import { conSalite, guardaDa, pendenza, piano, salto, terreno } from './terreno';
import { bussola, cartina } from './mappa';
import { vestitoFisso } from './gente';
import { spalleggiato, ARMI, BANCHI, BIBITE, CIBI, MOBILI, MURI, NOMI, NOMI_MISCELA, PAESANI, PANCIA_MAX, RANCORE_MAX, SBOLLE, TERRE, TRAPPOLE, VISITE, durezzaNotte, frase, miscela, nomeMobile, nuovaVita, orario, paesano, paga, prezzo, reagisce, ricarico, riparazione, umore, visita, type IdArma, type IdCibo, type IdTrappola, type Merce, type Miscela, type Ospite, type Paesano, type PezzoCasa, type Posto, type Visita, type Vita } from './mondo';
import { Mani } from './mani';
import { EFFETTO, partenza, spintaColpo, type Punto } from './bersagli';
import { FERRI, ID_FERRI, aggiorna as fondinaNuova, consuma, fondina, possedute, possiede, puoRicaricare, ricarica as metteColpi, trova, type Fondina, type IdFerro } from './ferri';
import { Bossoli } from './pistole';
import { BANDA_MAX, CAPI, DIFFICOLTA, FETTA, FIATO, GIRO_PREZZO, IMPARA, PER_CAPO, PORTA_ONDE, PORTA_PAGA, PUNTATE, REATI, SFIDE, STAT, avanzamento, bevute, dopoDifficolta, guardie, impara, livello, molt, multa, paura, sbollisce, stelle, type Difficolta, type IdMossa, type Sfida, type Stat } from './regole';
import { di, grida, taci, tonoDi, voci } from './voci';
import { bilanciere, manubrioGuida, motorino } from './moto';
import { BOSCO, CIMITERO, LOCALI, dentro } from './pianta';
import { quota } from './tollo';
import { preparaPaese } from './fermo';
import { Attore, Regia, TAGLI } from './attore';
import { COLPI, LEGA, MOLT_COMBO, MOLT_CRITICO, prossimo, type Combo, type IdColpo, type Tasto } from './combo';
import { FINALI, possibili, type Copione, type IdFinale, type Palco } from './finali';
import { guida } from './mosse';
import type { IdGesto } from './gesti';
import { Effetti, Pellicola } from './fx';
import { Lente, Sangue, moncone } from './sangue';
import { DURO, Nemico, ZONA, muoviColpi, togliColpi, type Gioco, type Zona } from './nemici';
import { O } from './rig';
import { avviaAudio, musica, ovatta, suono, zitto } from './audio';
import { LUOGHI, TIPI, insieme, luogo, ondataArcade, premio, tosti, volte, type IdTipo, type Luogo } from './arcade';
import { PARTENZA } from './locali';
import { NEMICI, SOSTANZE, conta, dannoLancio, dannoPugno, dannoSubito, sostanza, treVizi, zaino, type IdSostanza, type IdVizio, type Specie } from './dati';

const $ = <E extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as E;
const cl = T.MathUtils.clamp, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const SU = V(0, 1, 0);

// ---------- salvataggio ----------
const CHIAVE = 'botte-v1';
interface Dati { vita?: Vita; notte: number; vizi: IdVizio[]; muto: boolean; lampi: boolean; sangue: boolean; voci: boolean; diff: Difficolta; sens: number; record: Partial<Record<Luogo, { ondata: number; punti: number }>> }
const salvo: Dati = { notte: 0, vizi: [], muto: false, lampi: true, sangue: true, voci: true, diff: 'normale', sens: 1, record: {} };
try { Object.assign(salvo, JSON.parse(localStorage.getItem(CHIAVE) ?? '{}')); } catch { /* si gioca lo stesso */ }
// chi aveva già giocato alla versione a notti tiene notti e vizi
let v: Vita = { ...nuovaVita(), ...(salvo.vita ?? { notte: Math.min(salvo.notte, 9), vizi: salvo.vizi }) }; v.ferri = fondinaNuova(v.ferri); voci.accese = salvo.voci; const nuovoGioco = () => !salvo.vita && !salvo.notte;
const salva = () => { try { salvo.vita = v; localStorage.setItem(CHIAVE, JSON.stringify(salvo)); } catch { /* idem */ } };

// ---------- motore ----------
const tela = $<HTMLCanvasElement>('#gioco');
const ren = new T.WebGLRenderer({ canvas: tela, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
ren.autoClear = false; ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFShadowMap; ren.outputColorSpace = T.LinearSRGBColorSpace;
const cam = new T.PerspectiveCamera(74, 1, 0.05, 45); const film = new Pellicola(), moviola = new Moviola();
let punti = matchMedia('(pointer: coarse)').matches ? 1000000 : 1700000;
function misura() {
  const w = innerWidth, h = innerHeight; const s = Math.min(devicePixelRatio, Math.sqrt(punti / (w * h))), z = Math.max(s, Math.min(devicePixelRatio, punti > 420000 ? 2 : 1.5)); ren.setPixelRatio(1); ren.setSize(Math.round(w * z), Math.round(h * z), false);
  film.misura(Math.round(w * s), Math.round(h * s)); cam.aspect = w / h; mani && (mani.cam.aspect = w / h);
}
addEventListener('resize', () => { misura(); lente(); });
let fovExtra = 0, fovC = 0;
function lente() { const a = innerWidth / innerHeight; cam.fov = (a < 1 ? 84 : 72) + fovExtra + fovC - (mani?.mira ?? 0) * (ferro === 'carabina' ? 44 : 16); cam.updateProjectionMatrix(); if (mani) { mani.cam.fov = a < 1 ? 74 : 58; mani.cam.updateProjectionMatrix(); } }

let tex: ReturnType<typeof creaTexture>, scena: T.Scene, casa: Casa, mani: Mani, fx: Effetti, sangue: Sangue, lente2: Lente;
const icone = {} as Record<IdSostanza, string>;

// ---------- stato della partita ----------
type Fase = 'titolo' | 'cartello' | 'gioco' | 'pausa' | 'pannello' | 'replay' | 'vinta' | 'persa';
type Modo = 'giorno' | 'notte' | 'arcade' | 'titolo';
/** Nell'arcade i vizi valgono solo per quella partita. */
let arcade = false, giorno = false, dove: Posto = 'casa', vizi: IdVizio[] = v.vizi;
const arc = { luogo: 'pub' as Luogo, ondata: 0, coda: [] as IdTipo[], tot: 0, punti: 0, serie: 0, tSerie: 0, migliore: 0, stesi: 0, tNuovo: 0, porta: 0, finita: true, scelta: false };
let fase: Fase = 'titolo', notte: Visita = VISITE[0], nNotte = 0, ondata = -1, tOndata = 0, nemici: Nemico[] = [], tNotte = 0;
const occhi = V(0, 1.6, 0), io = V(); let corpo: R.RigidBody, yaw = 0, pitch = 0, vita = 100, maxVita = 100, carica = 0, botta = 0, tasche = zaino();
const effetti = new Map<IdSostanza, { t: number; tot: number }>(); const ha = (i: IdSostanza) => effetti.has(i);
let cose = { cazzotti: 0, pugni: 0, lanciati: 0, vizi: 0, soldi: 0, spari: 0, pezzi: 0 };
/** arma in mano; `da`: il mobile da cui viene, per rimetterlo al suo posto */
let arma: { id: IdArma; colpi: number; def?: Def; posto?: PezzoCasa } | null = null, vuotaDopo = false, bibita: string | null = null, mix: Miscela = { fuoco: false, volo: false, raffica: false }, premuto = false, postumiOra = false, bussaT = 0, svegliaT = 0, ultimoCattivo: Nemico | null = null; const poi: { t: number; f: () => void }[] = [];
let trauma = 0, bn = 0, bnTot = 1, fermo = 0, lampo = 0, male = 0, aber = 0, buioT = 0, buioK = 0, gravT = 0, gravK = 1, scudo = 0, vomito = 0, morteT = 0, passoT = 0, tPara = 9, prossimoVizio = 8, rinc = V(), rollio = 0, tReale = 0;
/** Combinazione in corso, colpo prenotato mentre se ne tira un altro. */
let storia = '', tStoria = 0, chiude: Combo | null = null, prenota: { k: Tasto; t: number } | null = null, aria = false, tAria = 0, tuffo = 0, lentoT = 0, lentoK = 1;
/** Chi tieni per il collo; `st`: lo strappo in corso. */
let stretta: { n: Nemico; t: number; tot: number; giro: number; st: { t: number; osso: number; fatto: boolean } | null; /** distanza della mano, attesa prima di un'altra botta sul muro, quanto lo stai facendo girare */ d: number; urto: number; gir: number; yaw: number } | null = null;
let cine: { c: Copione; t: number; i: number; n: Nemico; arma: { id: IdArma; colpi: number; def?: Def; posto?: PezzoCasa } | null; mira: T.Vector3 | null; k: number; rollio: number } | null = null, ultimoFinale: IdFinale | '' = '', azAttesa: { a: Azione; t: number } | null = null;
/** Pistola in mano; `fond`: quelle che hai addosso (nell'arcade solo per la partita). `cintura`: l'arma da mischia messa via. */
let ferro: IdFerro | null = null, fond: Fondina = v.ferri, tSparo = 0, cintura: { id: IdArma; colpi: number; def?: Def; posto?: PezzoCasa } | null = null, bossoli: Bossoli, attore: Attore, sparoVuoto = 0; const regista = new Regia();
let presa: Cosa | null = null; const daRimettere: { c: Cosa; t: number }[] = []; let miraA: { n: Nemico; t: number } | null = null, osso = 1; let colpiMobile = new WeakMap<Cosa, number>();

const g: Gioco = {
  get casa() { return casa; }, get fx() { return fx; }, get sangue() { return sangue; }, io, get passoIo() { return vio; }, get tex() { return tex; }, get scena() { return scena; }, get nemici() { return nemici; },
  turno: (n) => !n.tipo || nemici.filter((x) => x !== n && x.vivo && !x.alleato && !x.nemico && ['prepara', 'colpisce', 'mossa'].includes(x.stato)).length < ((arcade && arc.ondata > 6) || (giorno && nemici.filter((x) => x.vivo && x.ostile).length > 4) ? 3 : 2),
  offeso: (n) => offeso(n),
  mozzato(n, z) { cose.pezzi++; if (n.chi && !n.alleato) reato(REATI.mozzato); if (z.startsWith('gamba') && n.tipo && n.vivo) grida.gamba(tonoNemico(n)); trema(0.55); fermo = Math.max(fermo, 0.06); schizzato(n, 0.5); if (n.pos.distanceTo(io) < 9) avviso(MOZZATO[z], n.striscia && n.vivo ? 'Adesso striscia' : ''); if (arcade) segna(z === 'testa' ? 120 : 80, MOZZATO[z]); },
  strike(n) { trema(0.35); fx.schegge(n.centro(), 12, n.tinta.sangue, { v: 4, s: 0.05 }); if (arcade) segna(50, 'Strike'); },
  prendoColpo(d, da, sp, chi) {
    if (fase !== 'gioco' || scudo > 0 || vita <= 0 || cine || chi?.alleato) return 'niente';
    const v = V().subVectors(da, io).setY(0).normalize(), avanti = V(-Math.sin(yaw), 0, -Math.cos(yaw)), davanti = v.dot(avanti) > 0.1; if (stretta && davanti && chi !== stretta.n) { stretta.n.subisci(d * 1.3, v.clone().negate(), { vola: 0, forte: d > 14 }); trema(0.35); scudo = 0.3; schizzato(stretta.n, 0.4); avviso('Scudo umano', 'Se l\u2019è presa lui'); return 'parato'; }
    if (mani.parata && davanti && tPara < 0.26) { carica = 1; suono.contro(); lampo = Math.max(lampo, 0.35); trema(0.35); scudo = 0.35; fermo = 0.07; avviso('Contro!', 'Cazzotto carico'); fx.schegge(occhi.clone().addScaledVector(avanti, 0.7), 14, 0x9feaff, { luce: true, v: 3, s: 0.03, vita: 0.4 }); aiutoFatto('para'); return 'contro'; }
    const parata = mani.parata && davanti; const q = dannoSubito(d, { canna: ha('canna'), parata, vizi }) * molt.subito(liv('resistenza')) * (arcade ? 1 : DIFFICOLTA[salvo.diff].danno); cresce('resistenza', q * 0.3); if (sella && q > 9) scendi(); vita -= q; rinc.addScaledVector(v, -sp * (parata ? 0.4 : 1)); trema(parata ? 0.3 : 0.65); scudo = 0.3;
    if (parata) suono.para(); else { suono.male(); male = 1; rollio += (Math.random() - 0.5) * 0.35; } if (chi) ultimoCattivo = chi; if (chi && !parata && chi.specie === 'ladro' && Math.random() < 0.3) ruba();
    if (vita <= 0) muoio(); return parata ? 'parato' : 'preso';
  },
  trema: (k) => trema(k), gravita: (s, k) => { gravT = s; gravK = k; avviso('Gravità zero', 'Occhio ai mobili'); }, buio: (k, s) => { buioK = k; buioT = s; },
  morto(n) { if (n.tipo && n.specie === 'gente') grida.fine(tonoNemico(n)); if (n.alleato) { v.stesi[n.chi!] = v.giorno; v.banda = v.banda.filter((k) => k !== n.chi); avviso(paesano(n.chi!).nome, 'È andato giù. Domani torna.'); salva(); return; } if (sai().includes('sete')) vita = Math.min(maxVita, vita + 6); if (giorno && !n.chi) { if (n.guardia) reato(REATI.steso); else if (lavoro?.id !== 'sfida') { if (n.specie === 'gente') { v.scagnozzi++; capoSteso(n); } else for (let k = 0; k < 6; k++) { const c = n.centro(); casa.soldi(20 + ((Math.random() * 10) | 0), c.x + Math.random() - 0.5, 1, c.z + Math.random() - 0.5); } } } lascito(n); fx.schegge(n.centro(), 26, n.tinta.sangue, { v: 5, s: 0.06, su: 1.5 }); if (arcade && n.tipo) { arc.stesi++; arc.serie++; arc.tSerie = 5.5; arc.migliore = Math.max(arc.migliore, arc.serie); segna(TIPI[n.tipo].punti, ''); if (TIPI[n.tipo].capo) avviso(TIPI[n.tipo].nome, 'è andato giù'); } if (n.chi) steso(n); else if (giorno) { const c = n.centro(); casa.soldi(4 + ((Math.random() * 8) | 0), c.x, 1, c.z); } if (!arcade && !giorno) for (let k = 0, m = n.grosso ? 4 : 2; k < m; k++) { const c = n.centro(); casa.soldi(Math.max(2, Math.round((n.grosso ? 8 : 4) * (0.6 + Math.random()))), cl(c.x, -LX + 0.8, LX - 0.8), 1, cl(c.z, -LZ + 0.8, LZ - 0.8)); }
    if (nemici.every((x) => !x.vivo || !x.ostile) && !(arcade && arc.coda.length) && !coda.length) { rallenta(1.9); tOndata = 0; } },
  impatto(n, v) { trema(Math.min(0.7, v * 0.06)); if (v > 5) fx.schegge(n.centro(), 8, n.tinta.sangue, { v: 3, s: 0.045 }); },
};
const MOZZATO: Record<Zona, string> = { testa: 'Decapitato', busto: 'Squartato', braccioL: 'Via un braccio', braccioR: 'Via un braccio', gambaL: 'Via una gamba', gambaR: 'Via una gamba' };
/** Se sei vicino ti arriva addosso: mani e obiettivo. */
function schizzato(n: Nemico, k: number) { if (!salvo.sangue) return; const d = n.centro().distanceTo(occhi); if (d > 3) return; const c = n.tinta.sangue; if (cine) { const a = attore.c; for (const o of [1, 1, 7, 4, 2, 0]) if (Math.random() < 0.35 + k * 0.4) a.tinge(o, a.posto(o).addScaledVector(V(-Math.sin(yaw), 0, -Math.cos(yaw)), 0.11).add(V((Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.2, 0)), 0.05 + k * 0.07 * Math.random(), c); mani.dx.sporca(k * 0.3, c); mani.sx.sporca(k * 0.22, c); return; } mani.dx.sporca(k * 0.3, c); mani.sx.sporca(k * 0.22, c); lente2.sporca(Math.round(k * 7 * (1 - d / 4)), c); }
const trema = (k: number) => { trauma = Math.min(1, trauma + k); };
/** Rallenta senza togliere i colori: per le scene. */
function lento(sec: number, k = 0.3) { lentoT = sec; lentoK = k; }
function rallenta(sec: number) { if (cine) return; bn = Math.max(bn, sec); bnTot = bn; }
function ruba() { const l = SOSTANZE.filter((s) => tasche[s.id] > 0); if (!l.length) return; const s = l[(Math.random() * l.length) | 0]; tasche[s.id]--; casa.posa(s.id, io.x + (Math.random() - 0.5), 1.2, io.z + (Math.random() - 0.5)).nata = casa.tempo + 0.7; avviso('Ti è caduto: ' + s.nome, ''); disegnaVizi(); }

// ---------- una notte ----------
/** Punti dell'arcade, moltiplicati dalla fila di stesi. */
function segna(p: number, perche: string) { const v = volte(arc.serie); arc.punti += p * v; if (perche) avviso(perche, `+${p * v}`); }
function prepara(posto: Posto, modo: Modo, da?: Posto) {
  arcade = modo === 'arcade'; giorno = modo === 'giorno'; dove = posto; vizi = arcade ? [] : v.vizi; coda = []; poi.length = 0; az = null; if (mani) { mani.cam.remove(manubrio.g, ferraglia); } sella = null; occupato = null; annullaArredo(); DURO.vita = arcade || modo === 'titolo' ? 1 : DIFFICOLTA[salvo.diff].vita; moviola.azzera();
  for (const x of nemici) if (!x.sparito) x.corpo.butta(scena); nemici = []; if (scena) togliColpi(scena); casa?.smonta(); presa = null; stretta = null; trascino = null; if (cine) chiudiCine(); mani?.tieni(null); mani?.sciogli(); storia = ''; prenota = null; aria = false; tuffo = lentoT = 0; azAttesa = null; daRimettere.length = 0; colpiMobile = new WeakMap();
  nuovoMondo(); nNotte = v.notte; scena = new T.Scene(); const luce = cl(1 - Math.abs(v.ora - 13) / 8, 0, 1); scena.background = giorno ? new T.Color(0x1a2036).lerp(new T.Color(0x9cc4d8), luce) : new T.Color(0x05060b); scena.fog = giorno ? new T.FogExp2(0x2a1c12, 0.012) : new T.FogExp2(0x0a0403, 0.045);
  casa = new Casa(tex, scena, modo === 'notte' || modo === 'titolo' ? notte.scritta : '', posto, posto === 'casa' ? { giorno: giorno && luce > 0.12, arredo: v.arredo, muri: v.muri, terra: v.terra } : { giorno, ora: v.ora }); if (giorno && posto === 'casa' && !casa.porte.length) casa.porte.push({ a: 'paese', x: -LX, z: 0, nx: 1, nz: 0 });
  casa.suRotto = rottura; casa.suBotto = (c, _p, k) => { const d = v3(c.corpo.translation()).distanceTo(io); if (d < 9) suono.tonfo(Math.min(1, k * 0.13 * Math.sqrt(c.massa / 10)) * (1 - d / 11)); };
  bossoli = new Bossoli(scena); bossoli.suona = () => suono.bossolo(); attore = new Attore(scena, tex); cintura = null; if (arcade) { fond = fondina(); fond.riserva.pistola = 12; if (ferro !== 'pistola') ferro = null; } else { fond = v.ferri; if (ferro && !possiede(fond, ferro)) ferro = null; } mani.ricarica = null; mani.mirando = false; tSparo = 0;
  fx = new Effetti(scena); sangue = new Sangue(scena, salvo.sangue); lente2.pulisci(); if (modo !== 'giorno' || da == null) { mani.dx.lava(); mani.sx.lava(); mani.gamba.lava(); } cam.far = posto === 'paese' ? 1100 : 60; cam.near = posto === 'paese' ? 0.09 : 0.05; cam.updateProjectionMatrix(); regista.cam.far = cam.far; regista.cam.updateProjectionMatrix(); if (posto === 'casa') for (const t of v.trappole) casa.tendi(t.id, t.x, t.z, TRAPPOLE[t.id].usi);
  let x = 2.5, z = 0.4, y = Math.PI / 2; const letto = v.arredo.find((p) => p.m === 'letto');
  if (posto === 'paese') [x, z, y] = soglia(da ?? 'casa');
  else if (arcade) [x, z, y] = PARTENZA[posto as Luogo]; else if (modo === 'titolo') { /* al solito posto */ }
  else if (giorno && (posto !== 'casa' || da === 'paese')) [x, z, y] = [-6.7, 0, -Math.PI / 2]; else if (letto) { x = letto.x + Math.cos(letto.ry) * 1.35; z = letto.z + 0.5 - Math.sin(letto.ry) * 1.35; y = Math.atan2(x - 0, z - 0); }
  if (v.cella && posto === 'cella') { [x, z, y] = PARTENZA.cella; arma = null; ferro = null; }
  [x, z] = libero(x, z);
  corpo = mondo.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x, 0.9, z).lockRotations()); mondo.createCollider(R.ColliderDesc.capsule(0.55, 0.3).setMass(80).setFriction(0).setCollisionGroups(strato(IO, CASA | MOBILE | NEMICO | FORI)), corpo);
  yaw = y; pitch = -0.06; botta = giorno ? botta : 0; postumiOra = !arcade && v.postumi && giorno; maxVita = vitaPiena() + (modo === 'notte' ? v.pancia : 0) - (postumiOra ? 15 : 0); vita = giorno ? cl(v.vitaOra, 5, maxVita) : maxVita; carica = giorno ? carica : 0.35; if (!giorno) effetti.clear();
  if (arcade) { tasche = zaino(); tasche.whisky = 1; tasche.sigaretta = 1; arma = null; } else { tasche = v.tasche; if (arma?.def) arma = null; if (!v.cella) arma ??= v.arma && { ...v.arma }; }
  if (modo === 'notte') for (let i = 0; i < 2 * conta(vizi, 'tasche'); i++) tasche[SOSTANZE[(Math.random() * 6) | 0].id]++;
  ondata = -1; tOndata = 0; tNotte = 0; trauma = bn = fermo = lampo = male = aber = buioT = gravT = scudo = vomito = morteT = bussaT = svegliaT = 0; prossimoVizio = 12; cose = { cazzotti: 0, pugni: 0, lanciati: 0, vizi: 0, soldi: 0, spari: 0, pezzi: 0 }; rinc.set(0, 0, 0); vio.set(0, 0, 0); rollio = 0; mani.gesto = null; mani.pugno = null; mani.via = false; if (ferro && arma) { cintura = arma; arma = null; } mani.arma = arma?.id ?? null; mani.ferro = ferro; vuotaDopo = false; bibita = null; miraA = null; premuto = false;
  const posti: [number, number, number][] = [[0.6, 0.86, -2.2], [-4.6, 0.5, 2], [6.3, 0.97, -5], [5.8, 0.82, 1], [1.5, 1.32, 4.75]];
  const ids: IdSostanza[] = ['whisky', 'polvere', 'canna', 'funghi', 'moka', 'whisky', 'sigaretta']; if (arcade) for (const [x, z] of [[1.4, -1.2], [-6.3, 1.4], [3.6, 2.2], [-1.2, 2]]) casa.posa(ids[(Math.random() * ids.length) | 0], x, 1.3, z); else if (!giorno) posti.forEach((p, i) => casa.posa(ids[i], ...p));
  for (let i = 0; i < 20; i++) passo(1 / 60); leggiCorpo(); casa.occhio.copy(occhi); casa.aggiorna(0, 0); if (giorno) { popola(); portaBanda(); posaMoto(); } disegnaVizi();
}
/** Il punto libero più vicino dove ci si può stare in piedi. */
function libero(x: number, z: number): [number, number] {
  mondo.step(); const c = new R.Capsule(0.45, 0.34); for (let i = 0; i < 90; i++) { const a = i * 2.4, r = 0.17 * Math.sqrt(i) * 1.6, p = { x: cl(x + Math.cos(a) * r, -casa.lx + 0.5, casa.lx - 0.5), y: 0.98, z: cl(z + Math.sin(a) * r, -casa.lz + 0.5, casa.lz - 0.5) }; if (dove === 'casa' && Math.abs(p.x - DIV) < 0.5) continue; if (!mondo.intersectionWithShape(p, { x: 0, y: 0, z: 0, w: 1 }, c, undefined, strato(IO, CASA | MOBILE | NEMICO))) return [p.x, p.z]; }
  return [x, z];
}
const INGRESSO: Record<Specie, string> = { fantasma: 'buio', ladro: 'porta', bigfoot: 'muro', alieno: 'raggio', diavolo: 'camino', gente: 'porta' };
let coda: Ospite[] = [];
function arriva(tutti: Ospite[]) {
  const fila = tutti.filter((o): o is Specie => o in INGRESSO), tipi = tutti.filter((o): o is IdTipo => o in TIPI); arrivaGente(tipi);
  const quanti: Partial<Record<Specie, number>> = {};
  if (fila.includes('ladro') && casa.porta?.viva) { casa.rompi(casa.porta, V(1, 0, 0), 9); trema(0.6); suono.schianto(); }
  if (fila.includes('bigfoot') && casa.muro?.viva) { casa.rompi(casa.muro, V(0, 0, 1), 9); casa.luna.position.set(-0.3, 2.9, -LZ - 2.8); casa.luna.intensity = 70; casa.onda(V(-0.3, 0, -LZ), 4.5, 8, 0.6, 0); trema(1); suono.schianto(); fx.fumo(V(-0.3, 1, -LZ + 0.3), 22, 0xa88c6c, { r: 0.8, v: 2.2, dir: V(0, 0, 2.4), vita: 2.2, sparsi: 0.9 }); }
  if (fila.includes('fantasma')) { suono.buio(); buioK = 0.92; buioT = 1.5; }
  if (fila.includes('diavolo')) casa.fuoco.color.set(0xff3a0a);
  for (const s of fila) {
    const i = (quanti[s] = (quanti[s] ?? 0) + 1) - 1; let x = -6.3, z = 0.2;
    if (s === 'ladro') { x = -LX - 1.3 - i * 0.5; z = (i % 2 ? 1 : -1) * 0.25; } else if (s === 'bigfoot') { x = -0.3; z = -LZ - 1.5; } else if (s === 'diavolo') { x = -1.8; z = LZ - 1.5; }
    else if (s === 'alieno') { const a = (i / 3) * Math.PI * 2 + tNotte; x = cl(io.x + Math.cos(a) * 3.6, -LX + 1, DIV - 1); z = cl(io.z + Math.sin(a) * 3.6, -LZ + 1, LZ - 1.3); } else if (io.x < -1.5) x = 2.4;
    nemici.push(new Nemico(s, g, x, z, i + ondata * 2, durezzaNotte(nNotte), INGRESSO[s], s === 'ladro' ? 0.15 + i * 0.8 : s === 'alieno' ? i * 0.35 : 0));
  }
}
/** Vicini, suocera, clown e compagnia: ognuno entra a modo suo. */
function arrivaGente(l: IdTipo[]) {
  l.forEach((t, i) => {
    let x = -LX - 1.4 - i * 0.5, z = (i % 2 ? 1 : -1) * 0.22, come = 'porta', rit = 0.1 + i * 0.7; const chi = notte.chi?.[i], p = chi ? paesano(chi) : null;
    if (t === 'clown') { const d = casa.cose.filter((c) => c.nome === 'divano').map((c) => v3(c.corpo.translation())).sort((a, b) => b.distanceTo(io) - a.distanceTo(io))[0]; const c = d && casa.cose.find((c) => c.nome === 'divano' && v3(c.corpo.translation()).distanceTo(d) < 0.01); [x, z] = d ? [d.x, d.z] : [-4, 2]; come = 'divano'; rit = 0; if (c) { casa.rompi(c, V(0, 1, 0), 7); } suono.schianto(); fx.schegge(V(x, 0.8, z), 60, 0xe8c83a, { v: 6, su: 3, s: 0.05 }); fx.schegge(V(x, 0.8, z), 40, 0xc0281e, { v: 6, su: 3, s: 0.05 }); fx.fumo(V(x, 0.6, z), 12, 0xb89a8a, { r: 0.6, v: 1.6 }); casa.onda(V(x, 0, z), 3, 5, 0.8, 0); trema(0.8); }
    else if (t === 'babbo') { x = -1.8; z = LZ - 1.5; come = 'camino'; casa.fuoco.color.set(0xff5a2a); fx.fumo(V(-1.8, 0.8, LZ - 1), 16, 0x3a302a, { r: 0.6, v: 1.4, dir: V(0, 0, -1.6) }); }
    else if (t === 'bambola') { x = io.x < -1.5 ? 2.2 : -6; z = -0.6; come = 'buio'; suono.buio(); buioK = 0.92; buioT = 1.5; }
    else if (i === 0 && casa.porta?.viva) { casa.rompi(casa.porta, V(1, 0, 0), 9); trema(0.6); suono.schianto(); }
    const n = new Nemico('gente', g, x, z, i, durezzaNotte(nNotte) * (p && !TIPI[t].capo ? 1.6 : 1), come, rit, t, p ? { look: vestitoFisso(p.nome, p.tipo, true), chi: p.id } : {}); if (come === 'buio') n.opaco = 0; nemici.push(n);
  });
}
// ---------- arcade ----------
function entraCliente(t: IdTipo) {
  const retro = arc.porta++ % 2 === 1, p = retro ? casa.porta2 : casa.porta; if (p?.viva) { casa.rompi(p, retro ? V(0, 0, 1) : V(1, 0, 0), 8); trema(0.5); suono.schianto(); }
  const k = (Math.random() - 0.5) * 0.4; nemici.push(new Nemico('gente', g, retro ? -0.3 + k : -LX - 1.4, retro ? -LZ - 1.4 : k, 0, tosti(arc.ondata), retro ? 'retro' : 'porta', 0.05, t));
  if (TIPI[t].capo) { avviso(TIPI[t].nome, 'è arrivato il capo'); suono.ruggito(); trema(0.4); }
}
function nuovaOndata() {
  arc.ondata++; arc.finita = false; arc.scelta = false; arc.coda = ondataArcade(arc.ondata, luogo(arc.luogo)); arc.tot = arc.coda.length; arc.tNuovo = 0; tOndata = 0; musica(true, 1); if (arc.ondata > 1 && !TIPI[arc.coda[0]].capo) avviso(`Ondata ${arc.ondata}`, `Ne arrivano ${arc.tot}`);
}
function regiaArcade(dt: number) {
  if (vita <= 0) return; nemici = nemici.filter((n) => !n.sparito); if (arc.tSerie > 0 && (arc.tSerie -= dt) <= 0) arc.serie = 0; const vivi = nemici.filter((n) => n.vivo).length;
  if (arc.finita) { tOndata += dt; if (arc.ondata > 0 && premio(arc.ondata) && !arc.scelta) { if (tOndata > 2) { arc.scelta = true; scegli(); } } else if (tOndata > (arc.ondata ? 3.2 : 0.2)) nuovaOndata(); return; }
  if (arc.coda.length) { arc.tNuovo -= dt; if (arc.tNuovo <= 0 && vivi < insieme(arc.ondata)) { entraCliente(arc.coda.shift()!); arc.tNuovo = 0.9; } }
  else if (!vivi) { arc.finita = true; tOndata = 0; const b = 100 * arc.ondata; arc.punti += b; vita = Math.min(maxVita, vita + 18); avviso('Locale pulito', `+${b} punti, riprendi fiato`); for (let i = 0; i < 2; i++) casa.posa(SOSTANZE[(Math.random() * 6) | 0].id, io.x + (Math.random() - 0.5) * 3, 1.6, cl(io.z + (Math.random() - 0.5) * 3, -4.8, 4.8)); }
}
/** Ogni tre ondate: un vizio, e il locale torna in piedi. */
function scegli() {
  fase = 'vinta'; suono.vinto(); document.exitPointerLock?.(); para(false); tasti.clear(); const t = treVizi();
  schermo(`<div class="pagina centro"><h2>Ondata ${arc.ondata} pulita</h2><p>Scegli un vizio. Intanto rimettono in piedi il locale.</p><div class="carte">${t.map((v, i) => `<button class="carta" id="v${i}"><b>${v.nome}</b><span>${v.testo}</span></button>`).join('')}</div></div>`);
  t.forEach((v, i) => su('#v' + i, () => { vizi.push(v.id); if (v.id === 'cuore') maxVita += 25; if (v.id === 'tasche') { for (let k = 0; k < 2; k++) tasche[SOSTANZE[(Math.random() * 6) | 0].id]++; disegnaVizi(); } vita = Math.min(maxVita, vita + 35); for (const n of nemici) if (!n.sparito && !n.vivo) n.butta(); casa.riordina(io); tOndata = 1.6; schermo(''); fase = 'gioco'; blocca(); }));
}
function menuArcade() {
  schermo(`<div class="pagina centro"><h2>Arcade</h2><p>Ondate senza fine di gente che ce l\u2019ha con te. Dove la fai scoppiare?</p><div class="carte">${LUOGHI.map((l) => { const r = salvo.record[l.id]; return `<button class="carta foto" id="l-${l.id}"><img src="${foto({ pub: 'jukebox', ristorante: 'pizza', cinema: 'popcorn' }[l.id] ?? 'boccale')}" alt=""><b>${l.nome}</b><span>${l.sotto}</span><em>${r ? `Record: ${r.punti.toLocaleString('it-IT')} punti, ondata ${r.ondata}` : 'Mai giocato'}</em></button>`; }).join('')}</div><div class="azioni"><button class="btn" id="es">Indietro</button></div></div>`);
  for (const l of LUOGHI) su('#l-' + l.id, () => iniziaArcade(l.id)); su('#es', () => { prepara('casa', 'titolo'); titolo(); });
}
function iniziaArcade(l: Luogo) { Object.assign(arc, { luogo: l, ondata: 0, coda: [], tot: 0, punti: 0, serie: 0, tSerie: 0, migliore: 0, stesi: 0, tNuovo: 0, porta: 0, finita: true, scelta: false }); avviaAudio(); zitto(salvo.muto); schermo(''); prepara(l, 'arcade'); cartello('Arcade', luogo(l).nome, luogo(l).sotto); }
function persaArcade() {
  const r = salvo.record[arc.luogo], nuovo = arc.punti > (r?.punti ?? 0); if (nuovo) { salvo.record[arc.luogo] = { ondata: arc.ondata, punti: arc.punti }; salva(); }
  schermo(`<div class="pagina centro esito"><h2>${nuovo ? 'Nuovo record' : 'Steso'}</h2>${tessere([[arc.punti.toLocaleString('it-IT'), 'punti'], [arc.ondata, 'ondata'], [arc.stesi, 'stesi'], [arc.migliore, 'di fila'], [cose.pezzi, 'arti staccati'], [euro(casa.danni), 'di danni']])}<p>${nuovo ? 'Meglio di così in questo locale non avevi mai fatto.' : r ? `Il record qui è ${r.punti.toLocaleString('it-IT')} punti.` : 'Nemmeno un punto. Si può solo migliorare.'}</p><div class="azioni"><button class="btn primo" id="ri">Riprova</button><button class="btn" id="al">Cambia locale</button><button class="btn" id="es">Esci</button></div></div>`);
  su('#ri', () => iniziaArcade(arc.luogo)); su('#al', menuArcade); su('#es', () => { prepara('casa', 'titolo'); titolo(); });
}
const DI_VETRO = ['finestra', 'bottiglia', 'lampada', 'televisore', 'boccale', 'piatto', 'acquario', 'bottigliera', 'jukebox', 'cabinato'];
function rottura(c: Cosa, p: T.Vector3, forza: number) {
  if (giorno && dove !== 'casa' && c.euro >= 15 && !loro) { const b = nemici.find((n) => n.chi && paesano(n.chi).banco && n.vivo); if (b) { v.rancori[b.chi!] = Math.min(RANCORE_MAX, (v.rancori[b.chi!] ?? 0) + 0.25); avviso(paesano(b.chi!).nome, 'Quello me lo paghi!'); } }
  if (DI_VETRO.includes(c.nome)) { suono.vetro(); fx.schegge(p, c.massa > 10 ? 40 : 14, c.nome === 'bottiglia' ? 0x7a4a1a : c.nome === 'boccale' ? 0xd89030 : c.nome === 'acquario' ? 0x4ab0e8 : c.nome === 'piatto' ? 0xe8dcc8 : 0xbfd8e8, { v: 3.5, s: 0.045, sparsi: 0.25 }); if (c.nome === 'televisore' || c.nome === 'jukebox' || c.nome === 'cabinato') { fx.lampo(p, 0x9fd0ff, 30); fx.schegge(p, 24, 0x9fdcff, { luce: true, v: 4, s: 0.03, vita: 0.7 }); } }
  if (c.massa > 2.5) { suono.legno(Math.min(1, 0.5 + forza * 0.08)); fx.schegge(p, Math.min(26, 8 + c.massa * 0.5), c.nome === 'divano' ? 0x7a2a20 : 0x7a4a2a, { v: 2 + forza * 0.6, s: 0.055, sparsi: 0.35, su: 1 }); fx.fumo(p, 4, 0x8a6a50, { r: 0.35, v: 1.1 }); trema(0.15); }
}

// ---------- mani e vizi ----------
function usa(id: IdSostanza) {
  if (fase !== 'gioco' || !mani.libera || presa || cine || stretta || sella || occupato || vita <= 0 || vomito > 0 || tasche[id] <= 0) return; tasche[id]--; mani.usa(id); disegnaVizi();
}
function gestoSuono(id: IdGesto, f: number) {
  if (id === 'whisky' || id === 'moka' || id === 'birra') { if (f) suono.gola(); } else if (id === 'sigaretta' || id === 'canna') { if (f) suono.tiro(); else suono.accendino(); } else if (id === 'polvere') { if (f) suono.sniff(); } else if (f) { suono.morso(); fx.schegge(occhi.clone().addScaledVector(guarda(), 0.4).setY(occhi.y - 0.14), 12, 0xe0592a, { v: 0.8, s: 0.009, su: 0.6, vita: 0.8, sparsi: 0.03 }); }
}
function fattoVizio(id: IdGesto) {
  if (!SOSTANZE.some((s) => s.id === id)) return fattoAltro(id);
  if (bibita === 'amaro') { bibita = null; vuotaDopo = !arma; carica = 1; suono.carica(); vita = Math.min(maxVita, vita + 10); botta = Math.min(99, botta + 14); effetti.set('whisky', { t: 9, tot: 9 }); return avviso('Amaro', 'Pugni più forti'); }
  if (id === 'moka' && postumiOra) { postumiOra = false; v.postumi = false; maxVita += 15; }
  if (id === 'whisky') vuotaDopo = !arma; bibita = null; fattoSostanza(id as IdSostanza);
}
function fattoAltro(id: IdGesto) {
  if (id === 'birra') { vuotaDopo = true; carica = 1; suono.carica(); vita = Math.min(maxVita, vita + 8); botta = Math.min(99, botta + 9); effetti.set('whisky', { t: 7, tot: 7 }); return avviso('Birra', 'La bottiglia ti resta in mano'); }
  const c = CIBI[id as IdCibo]; suono.morso(); vita = Math.min(maxVita, vita + c.vita); v.vitaOra = vita; v.pancia = Math.min(PANCIA_MAX, v.pancia + c.pancia); botta = Math.max(0, botta - 15); avviso(c.nome, `Stanotte hai ${v.pancia} punti vita in più`); aiutoFatto('mangia'); salva();
}
function fattoSostanza(id: IdSostanza) {
  const s = sostanza(id), dur = s.durata * (1 + 0.4 * conta(vizi, 'fegato')); effetti.set(id, { t: dur, tot: dur }); vita = Math.min(maxVita, vita + s.cura); carica = 1; cose.vizi++; suono.carica(); const pm = mix; mix = miscela(ha); const nm = (Object.keys(mix) as (keyof Miscela)[]).find((k) => mix[k] && !pm[k]); if (nm) { avviso(NOMI_MISCELA[nm][0], NOMI_MISCELA[nm][1]); lampo = Math.max(lampo, 0.5); trema(0.4); suono.cazzotto(); } else avviso(s.nome, s.effetto); aiutoFatto('bevi');
  const av = guarda();
  if (id === 'sigaretta' || id === 'canna') { suono.espira(); fx.fumo(occhi.clone().addScaledVector(av, 0.45).setY(occhi.y - 0.12), 20, id === 'canna' ? 0x9cb58a : 0xb8b0a4, { r: 0.24, v: 0.35, dir: av.clone().multiplyScalar(3), vita: 2.4, op: 0.5, sparsi: 0.06 }); if (id === 'sigaretta') for (const n of nemici) if (n.vivo && n.pos.distanceTo(io) < 4.2) n.lento = 5; }
  if (id === 'polvere') { aber = 1; lampo = Math.max(lampo, 0.3); } if (id === 'canna') casa.onda(io, 12, 0.7, 1.5);
  botta = Math.max(0, botta + s.botta); if (botta >= 100) { vomito = 1.7; suono.vomito(); avviso('Troppa roba', arcade ? 'Hai dato di stomaco' : 'Domani avrai i postumi'); if (!arcade) v.postumi = true; }
}
const guarda = () => V(0, 0, -1).applyEuler(new T.Euler(pitch, yaw, 0, 'YXZ'));
function bersaglio(ragg: number, largo: number) {
  const av = V(-Math.sin(yaw), 0, -Math.cos(yaw)); let m: Nemico | null = null, best = 1e9;
  for (const n of nemici) { if (!n.colpibile || n.alleato) continue; const c = n.centro(), d = c.sub(io).setY(0), l = d.length() - (n.corpo.t.s - 1) * 0.5; if (l > ragg) continue; const a = d.normalize().dot(av); if (a < largo && l > 0.7) continue; const p = l + (1 - a) * 1.6 + (n.terra ? 0.7 : 0); if (p < best) { best = p; m = n; } }
  return m;
}
/** Un corpo a terra, sotto tiro e sotto gli occhi. */
function salma(ragg: number) { if (!salvo.sangue) return null; const g0 = guarda(); let m: Nemico | null = null, b = 0.8; for (const n of nemici) { if (n.vivo || n.sparito || !n.corpo.floscio) continue; const d = n.centro().sub(occhi), l = d.length(); if (l > ragg + 0.9) continue; const a = d.normalize().dot(g0); if (a > b) { b = a; m = n; } } return m; }
const portata = () => 2.15 + (ha('funghi') ? 0.7 : 0) + 0.35 * conta(vizi, 'braccia') + (arma ? ARMI[arma.id].portata : 0) + (mix.volo ? 0.4 : 0);
/** Pugno o calcio: decide da solo quale, in base a quello che hai appena tirato, a dove guardi e se sei in aria. */
function colpisci(k: Tasto) {
  if (arr) return k === 'P' ? arrConferma() : undefined; if (cine) return saltaCine();
  if (fase !== 'gioco' || vita <= 0 || vomito > 0 || mani.gesto || occupato) return; if (sella) { premuto = false; suono.clacson(); for (const n of nemici) if (n.chi && !n.ostile && !n.alleato && n.vivo && n.pos.distanceTo(io) < 7 && paesano(n.chi).car === 'fifone') n.scappa(4); return; } if (presa && k === 'P') return lancia(); if (ferro && k === 'P' && !trascino) return spara();
  if (!mani.libera) { if (mani.pugno) prenota = { k, t: 0.32 }; return; } prenota = null; mani.parata = false; if (trascino) return mollaPiede(7); if (stretta) return colpoStretto(k);
  const n = bersaglio(portata() + 1.1, 0.35); let id: IdColpo; chiude = null;
  if (aria) { id = k === 'P' ? 'superman' : 'volante'; storia = ''; const av = V(-Math.sin(yaw), 0, -Math.cos(yaw)); if (n) { const d = n.centro().sub(io).setY(0); if (d.length() > 0.5) av.copy(d.normalize()); } vio.addScaledVector(av, k === 'C' ? 6 : 3.5); if (k === 'C' && n) lento(0.3, 0.45); }
  else if (k === 'C' && n?.terra) { id = 'pestone'; storia = ''; }
  else if (k === 'P' && carica >= 1 && n) { id = 'cazzotto'; storia = ''; }
  else { const q = prossimo(tStoria > 0 ? storia : '', k, pitch < -0.42, sai()); id = q.id; storia = q.storia; chiude = q.chiude; }
  tStoria = LEGA; mani.tira(id, (ha('moka') ? 1.5 : 1) * molt.colpi(liv('velocita'))); suono.vento(); rollio += COLPI[id].rollio; if (n) { osso = n.corpo.mirato(occhi, guarda(), 0.2); miraA = { n, t: 0.22 }; }
}
const pugno = () => colpisci('P'), calcio = () => colpisci('C');
/** Segno sul mirino: colpo a segno, critico, steso. */
function segno(t: 'colpo' | 'critico' | 'morto') { const e = $('#mirino'); e.className = ''; void e.offsetWidth; e.className = 'si ' + t; }
function ossoPer(n: Nemico, z?: 'testa' | 'busto' | 'gambe') {
  const c = n.corpo; if (z === 'gambe') { const l = [10, 12, 9, 11].filter((o) => c.attaccato(o)); if (l.length && osso < 9) return l[(Math.random() * Math.min(2, l.length)) | 0]; } if (z === 'testa' && osso <= 1 && c.attaccato(2) && Math.random() < 0.6) return 2; if (z === 'busto' && osso > 1 && osso < 9) return 1;
  return c.attaccato(osso) ? osso : c.mirato(occhi, guarda(), 0.1);
}
/** Il colpo attraversa davvero lo spazio: parte dalla spalla o dall'anca e tocca il primo pezzo di corpo che trova. */
interface Tocco { n: Nemico; o: number; dove: Punto; p: T.Vector3; dir: T.Vector3 }
function tocca(id: IdColpo, ragg: number): Tocco | null {
  const C = COLPI[id], piede = C.dove === 'piede', A = !piede && arma ? ARMI[arma.id] : null, g0 = guarda(), av = V(-Math.sin(yaw), 0, -Math.cos(yaw)), D = V(-av.z, 0, av.x), grosso = (piede ? 0.085 : A ? 0.05 : id === 'cazzotto' ? 0.12 : 0.07) * (ha('funghi') ? 1.5 : 1), braccio = (o: number) => o > 2 && o < 9;
  let m: { n: Nemico; h: NonNullable<ReturnType<Nemico['corpo']['trafitto']>>; dir: T.Vector3 } | null = null; const [dx, su0, dav] = partenza(id, C.dove, !!A, mani.pugno?.giro ?? 0), via = occhi.clone().addScaledVector(D, dx).addScaledVector(av, dav).add(V(0, su0, 0));
  const prova = (n: Nemico, da: T.Vector3, verso: T.Vector3, lasco: number) => { const d = verso.clone().normalize(); let h = n.corpo.trafitto(da, d, lasco); if (!h || h.p.clone().sub(occhi).setY(0).length() - (n.corpo.t.s - 1) * 0.3 > ragg) return; if (braccio(h.o) && !A) { const q = n.corpo.trafitto(da, d, lasco, braccio); if (q && q.l - h.l < 0.2) h = q; } if (!m || h.l < m.h.l) m = { n, h, dir: d }; };
  // prima dove stai guardando, poi con un po' di indulgenza verso chi hai davanti
  for (const n of nemici) if (n.colpibile && !n.alleato) { const s = n.corpo.trafitto(occhi, g0, grosso); if (s && s.l < ragg + 0.4) prova(n, via, s.p.clone().addScaledVector(g0, 0.05).sub(via), grosso); }
  if (!m) { const n = bersaglio(ragg, 0.25); if (n) { if (!n.corpo.attaccato(osso)) osso = 1; const o = ossoPer(n, C.zona), q = n.corpo.posto(o); prova(n, via, q.clone().sub(via), grosso + 0.05); if (!m) prova(n, occhi, q.clone().sub(occhi), grosso + 0.08); } }
  if (!m) return null; const { n, h, dir } = m as { n: Nemico; h: NonNullable<ReturnType<Nemico['corpo']['trafitto']>>; dir: T.Vector3 }; return { n, o: h.o, dove: h.dove, p: h.p, dir };
}
function colpoDato(carico: boolean, id: IdColpo) {
  const C = COLPI[id], piede = C.dove === 'piede', A = !piede && arma ? ARMI[arma.id] : null; if (stretta) return strettoDato(id);
  const av = V(-Math.sin(yaw), 0, -Math.cos(yaw)), T0 = tocca(id, portata() + C.portata - (piede && arma ? ARMI[arma.id].portata : 0) - 0.12), n = T0?.n;
  if (T0 && n) {
    const dir = T0.dir.clone().setY(0).normalize().lerp(av, 0.45).normalize(), J = spintaColpo(id, A?.peso ?? 0, vio.dot(av), piede) * (ha('whisky') ? 1.2 : 1) * (ha('funghi') ? 1.35 : 1), bersagliato: Punto = T0.dove; mani.rimbalza(Math.min(1.3, 0.35 + J / 60)); const fc = chiude ? MOLT_COMBO : 1, crit = !carico && Math.random() < C.critico + (chiude ? 0.3 : 0) + (A?.taglia ? 0.1 : 0); osso = T0.o;
    const f = dannoPugno({ carico, whisky: ha('whisky'), funghi: ha('funghi'), vizi }) * (carico ? 1 : C.danno * fc * (crit ? MOLT_CRITICO : 1)) * (A ? (carico ? 1 + (A.danno - 1) * 0.3 : A.danno) : 1) * (mix.fuoco ? 1.25 : 1) * molt.danno(liv('forza')); if (mix.fuoco) n.brucia = 3; cresce('forza', piede ? 0.35 : 1); if (piede) cresce('velocita', 0.8);
    const punto = T0.p, taglia = !!A?.taglia; schizzato(n, (carico || crit ? 0.8 : 0.25) * (taglia ? 1.6 : 1)); if (piede) mani.gamba.sporca(crit || id === 'volante' ? 0.5 : 0.2, n.tinta.sangue);
    if (carico || id === 'volante') {
      const vf = carico ? n.d.volo : C.vola * Math.min(1, n.d.volo / 9), vola = vf * (ha('funghi') ? 1.35 : 1) * (ha('whisky') ? 1.1 : 1) * (mix.volo ? 1.35 : 1); const giu = n.terra, nome = carico ? 'Cazzotto carico' : 'Calcio volante';
      if (carico) { carica = 0; cose.cazzotti++; vita = Math.min(maxVita, vita + 8 * conta(vizi, 'sete')); aiutoFatto('cazzotto'); } else { carica = Math.min(1, carica + 0.3); aiutoFatto('vola'); avviso(nome, ''); if (arcade) segna(60, nome); } suono.cazzotto(); suono.coro(); lampo = 1; fermo = 0.1; rallenta(carico ? 1.25 : 1.5); trema(1); aber = 1; fovExtra = 9; miraA = { n, t: 1 };
      moviola.riprendi(f + (n.grosso ? 20 : 0) + (carico ? 0 : 25), nome, io.clone(), Math.atan2(-dir.x, -dir.z), dir, () => n.centro(), scena, tex);
      n.subisci(f, dir, { vola, su: giu ? 4.5 : mix.volo ? 6 : carico ? undefined : C.su, osso, punto, taglia, forte: true, impulso: J, dove: bersagliato }); sangue.schizza(punto, 90, n.tinta.sangue, { dir, v: 7, su: 2, r: 0.028, apri: 0.5 });
      for (const m of nemici) if (m !== n && m.colpibile && !m.alleato && m.pos.distanceTo(n.pos) < 1.5) m.subisci(f * 0.4, dir, { vola: vola * 0.6 });
      fx.schegge(punto, 24, n.tinta.sangue, { v: 8, dir, s: 0.06, su: 1.6, vita: 2.2 }); fx.schegge(punto, 26, 0xffe2a0, { luce: true, v: 9, dir, s: 0.04, vita: 0.6 }); fx.fumo(punto, 5, 0xb8a888, { v: 1.6, r: 0.16, dir: dir.clone().multiplyScalar(3), op: 0.5, vita: 0.8 }); fx.lampo(punto, 0xffe0a0, 9); segno(n.vivo ? 'critico' : 'morto');
      casa.onda(n.pos, 2.6, 5, 0.5, 0);
    } else {
      cose.pugni++; const forte = crit || !!chiude; (forte ? suono.cazzotto : suono.pugno)(); fermo = crit ? 0.085 : chiude ? 0.07 : piede ? 0.05 : 0.04; trema(crit ? 0.6 : chiude ? 0.5 : piede ? 0.36 : 0.26); carica = Math.min(1, carica + (chiude ? 0.2 : 0.09) * (sai().includes('pesante') ? 1.6 : 1)); if (n.vivo && n.tipo && Math.random() < 0.22) grida.male(tonoNemico(n)); const giu = n.terra, cade = Math.random() < C.stende * (n.grosso ? 0.12 : 1) + (chiude && !n.grosso ? 0.15 : 0);
      n.subisci(f, dir, { vola: giu ? 2.4 : mix.volo ? 6.5 : A && A.spinta > 2 && !n.grosso && Math.random() < 0.35 ? A.spinta : cade ? Math.max(2, C.vola) : 0, su: giu ? 1.6 : mix.volo ? 4 : cade ? C.su : A ? 1.5 : 0, osso, punto, taglia, forte: crit, spinta: C.spinta, piega: true, impulso: J, dove: bersagliato }); fx.schegge(punto, 5, n.tinta.sangue, { v: 3.4, dir, s: 0.04 }); fx.schegge(punto, forte ? 16 : 6, 0xffe2a0, { luce: true, v: forte ? 6 : 3.5, dir, s: forte ? 0.036 : 0.026, vita: 0.32 }); if (osso > 8 && n.vivo) aiutoFatto('gambe');
      if (crit) { n.dissangua(0.02); sangue.schizza(punto, 80, n.tinta.sangue, { dir, v: 5.5, su: 2, r: 0.026, apri: 0.7 }); sangue.schizza(punto, 24, n.tinta.sangue, { dir: dir.clone().negate(), v: 3, r: 0.017 }); if (osso === 2) sangue.getto(() => (n.sparito || !n.corpo.attaccato(2) ? null : { p: n.corpo.posto(2), d: V(Math.sin(n.yaw), -0.2, Math.cos(n.yaw)) }), 1.6, n.tinta.sangue, 1.5); lento(0.16, 0.35); aber = Math.max(aber, 0.6); fovExtra = Math.max(fovExtra, 4); }
      segno(!n.vivo ? 'morto' : crit ? 'critico' : 'colpo'); if (chiude) { avviso(chiude.nome, crit ? 'Critico!' : 'Combinazione'); if (arcade) segna(40, chiude.nome); aiutoFatto('combo'); lampo = Math.max(lampo, 0.35); } else if (crit) avviso('Critico!', `${C.nome} ${EFFETTO[bersagliato].nome}`); else if (n.vivo && ['mento', 'gola', 'pancia', 'ginocchio'].includes(bersagliato)) avviso(`Preso ${EFFETTO[bersagliato].nome}`, '');
    }
    if (mix.fuoco) { fx.schegge(punto, 26, 0xff7a1a, { luce: true, v: 5, dir, s: 0.06, g: -1, vita: 0.8 }); fx.lampo(punto, 0xff7a2a, 16); suono.fuoco(); }
    if (!piede) usura(punto, dir); disegnaVizi(); return;
  }
  const m = salma(portata()); if (m) { const o = m.corpo.mirato(occhi, guarda(), 0.05), p = m.corpo.posto(o), taglia = !!A?.taglia; m.scempio(o, av, { forte: carico || piede, taglia }); segno('colpo'); if (piede) mani.gamba.sporca(0.35, m.tinta.sangue); if (carico) { carica = 0; suono.cazzotto(); trema(0.7); fermo = 0.08; } else { suono.pugno(); trema(0.2); fermo = 0.03; } schizzato(m, carico ? 0.7 : 0.25); if (A) usura(p, av); return; }
  const h = mondo.castRay(new R.Ray(occhi, guarda()), portata(), true, undefined, strato(IO, CASA | MOBILE)); if (!h) return; const p = occhi.clone().addScaledVector(guarda(), h.timeOfImpact); const c = casa.cose.find((x) => x.corpo.handle === h.collider.parent()?.handle);
  mani.rimbalza(1); suono.pugno(); trema(0.2); fx.schegge(p, 7, 0x8a6a48, { v: 2, s: 0.035 });
  if (c && c === casa.grata && v.cella) return menaGrata(p, piede ? 2 : 1); if (c?.nome === 'sacco da boxe') cresce(piede ? 'velocita' : 'forza', 0.8);
  if (A) usura(p, av);
  if (c && !c.def.fermo) { const k = (colpiMobile.get(c) ?? 0) + (A || piede ? 2 : 1); colpiMobile.set(c, k); if (c.def.rompi < 90 && k >= 1 + c.massa / 16) casa.rompi(c, av, 5); else { const f = Math.min(piede ? 7 : 5, (piede ? 160 : 90) / c.massa); c.corpo.applyImpulseAtPoint({ x: av.x * f * c.massa, y: f * 0.3 * c.massa, z: av.z * f * c.massa }, p, true); } } else casa.crepa(p, av.clone().negate(), 0.3);
}
function afferrabile() { if (presa) return null; const av = guarda(); let m: Cosa | null = null, b = 1e9; for (const c of casa.cose) { if (c.def.fermo || c.sostanza || c.massa > 27) continue; const p = v3(c.corpo.translation()); p.y += c.dim.y / 2; const d = p.sub(occhi), l = d.length(); if (l > 2.6) continue; const a = d.normalize().dot(av); if (a < 0.72) continue; const k = l + (1 - a) * 4; if (k < b) { b = k; m = c; } } return m; }
function gruppi(c: Cosa, con: number) { for (let i = 0; i < c.corpo.numColliders(); i++) c.corpo.collider(i).setCollisionGroups(c.massa < 3 ? strato(PEZZO, CASA | MOBILE | PEZZO) : strato(MOBILE, con)); }
// ---------- armi ----------
const DA_ARMA: Record<string, IdArma> = { bottiglia: 'bottiglia', boccale: 'boccale', coccio: 'rotta', padella: 'padella', mazza: 'mazza', mannaia: 'mannaia', coltello: 'coltello', machete: 'machete', katana: 'katana', ascia: 'ascia', martello: 'martello', spranga: 'spranga', chiave: 'chiave', mattarello: 'mattarello', statuetta: 'statuetta', sedia: 'sedia', sgabello: 'sgabello' };
function impugna(id: IdArma, colpi = ARMI[id].colpi, def?: Def, posto?: PezzoCasa) { if (ferro) { ferro = null; mani.ferro = null; mani.ricarica = null; cintura = null; } arma = { id, colpi, def, posto }; mani.arma = id; if (!arcade && !v.cella) v.arma = def?.nome === 'sedia' || def?.nome === 'sgabello' ? null : { id, colpi }; suono.prendi(); }
function disarmato() { arma = null; mani.arma = null; if (!arcade && !v.cella) v.arma = null; }
/** Rimette in scena l'arma come oggetto: la si lascia cadere o la si lancia. */
function fuoriArma(vel: T.Vector3) { const a = arma!; const av = guarda(), p = occhi.clone().addScaledVector(av, 0.75); const c = casa.crea(a.def ?? DEF[a.id], p.x, Math.max(0.3, p.y - 0.35), p.z, yaw); if (a.posto) { c.posto = a.posto; a.posto.rotto = false; } c.corpo.setLinvel(vel, true); c.vel.copy(vel); disarmato(); return c; }
function usura(p: T.Vector3, dir: T.Vector3) {
  if (!arma) return; const A = ARMI[arma.id]; if (--arma.colpi > 0) { if (v.arma && !arcade) v.arma.colpi = arma.colpi; if (arma.id === 'padella') suono.contro(); return; }
  const a = arma; if (A.vetro) { suono.vetro(); fx.schegge(p, 26, a.id === 'boccale' ? 0xd89030 : 0x7a4a1a, { v: 5, dir, s: 0.045 }); } else { suono.legno(); fx.schegge(p, 26, 0x7a4a2a, { v: 5, dir, s: 0.07 }); if (a.posto) a.posto.rotto = true; if (a.def) casa.danni += a.def.euro; }
  disarmato(); if (A.diventa) { impugna(A.diventa); } else avviso(A.nome, 'si è rotta');
}
// ---------- pistole ----------
/** Passa da mani nude (o arma da mischia) alla prima pistola, poi alle altre, poi di nuovo alle mani. */
function cambia(a?: IdFerro | null) {
  if (fase !== 'gioco' || cine || arr || sella || occupato || vita <= 0 || !mani.libera) return; if (v.cella && giorno) return avviso('Niente armi', 'Te le hanno tolte all\u2019ingresso'); if (lavoro?.id === 'sfida') return avviso('Niente pistole', 'Sul ring si usano le mani'); const l = possedute(fond); if (!l.length) return avviso('Niente pistole', arcade ? 'Raccoglile da terra' : 'Le vende Smilzo, dietro la piazza'); const giro: (IdFerro | null)[] = [null, ...l], n = a !== undefined ? a : giro[(giro.indexOf(ferro) + 1) % giro.length]; if (n === ferro) return;
  if (presa) molla(V(0, 0.5, 0)); if (n && arma) { cintura = arma; arma = null; } if (!n && !arma && cintura) { arma = cintura; cintura = null; } ferro = n; mani.ferro = n; mani.arma = arma?.id ?? null; mani.ricarica = null; mani.mirando = false; mani.parata = false; suono.scatto(n ? 1 : 0); aiutoFatto('pistola');
}
function ricaricaFerro() {
  if (!ferro || mani.ricarica || cine || stretta || fase !== 'gioco') return; if (!puoRicaricare(fond, ferro)) { if (!fond.riserva[ferro]) avviso('Colpi finiti', arcade ? 'Cerca le scatole rosse' : 'Li vende Smilzo'); return; } mani.ricarica = { t: 0, dur: FERRI[ferro].ricarica / (ha('moka') ? 1.4 : 1), fasi: 0 }; aiutoFatto('ricarica');
}
function faseRicarica(i: number) { if (i < 3) { suono.scatto(i); if (i === 0 && (ferro === 'revolver' || ferro === 'canne' || ferro === 'pompa')) { const n = ferro === 'canne' ? 2 : ferro === 'pompa' ? 0 : 6, d = lati(); for (let k = 0; k < n; k++) bossoli.fuori(daMani(mani.puntoFerro('espelle')), V(0, 0.4, 0).addScaledVector(d, -0.5 + Math.random() * 0.5), ferro); } if (i === 1 && ferro) { metteColpi(fond, ferro); if (!arcade) salva(); } } }
const lati = () => { const av = V(-Math.sin(yaw), 0, -Math.cos(yaw)); return V(-av.z, 0, av.x); };
/** Un colpo: ogni pallino cerca muri, mobili e corpi, e passa oltre se può. */
function spara() {
  if (!ferro || sella || occupato || tSparo > 0 || mani.ricarica || vita <= 0 || vomito > 0 || mani.gesto || mani.via) return; const id = ferro, F = FERRI[id]; if (!consuma(fond, id)) { tSparo = 0.3; suono.vuota(); if (sparoVuoto++ > 0 || puoRicaricare(fond, id)) ricaricaFerro(); return; } sparoVuoto = 0; cose.spari++;
  tSparo = F.cadenza / (ha('moka') ? 1.25 : 1); suono.ferro(id); if (giorno && nemici.some((n) => n.chi && n.vivo && !n.alleato && n.pos.distanceTo(io) < 16)) reato(REATI.sparo); let dir = guarda(); const L = lati(); aiutoFatto('spara');
  // col dito si mira meno bene: se il mirino è quasi addosso a qualcuno, il colpo ci va
  if (!stretta) { const lim = tocco ? 0.13 : 0.03; let b = lim; for (const n of nemici) { if (!n.vivo || n.sparito || n.opaco < 0.4 || (giorno && !n.ostile)) continue; if (n.corpo.trafitto(occhi, dir)) { b = -1; break; } const o = pitch < -0.5 && n.corpo.attaccato(9) ? 9 : dir.angleTo(n.corpo.posto(2).sub(occhi)) < 0.06 && n.corpo.attaccato(2) ? 2 : 1, d = n.corpo.posto(o).sub(occhi), a = dir.angleTo(d); if (a < b && d.length() < 16) { b = a; miraA = null; dir = d.normalize(); } } }
  const sp = F.sparso * (1 - 0.6 * mani.mira) * (1 + camminata * 0.8) + botta * 0.0002, colpiti = new Map<Nemico, { f: number; o: number }>(); let buchi = 0;
  const bocca = daMani(mani.puntoFerro('bocca'));
  for (let k = 0; k < F.palle; k++) {
    const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * sp, su0 = V(0, 1, 0).addScaledVector(dir, -dir.y).normalize(), d = dir.clone().addScaledVector(L, Math.cos(a) * r).addScaledVector(su0, Math.sin(a) * r).normalize(); colpito(occhi.clone(), d, F.passa, id, k, colpiti, bocca, () => buchi++);
  }
  for (const [n, h] of colpiti) { if (n.chi && giorno) offeso(n); if (n.guardia) reato(REATI.sparo); schizzato(n, F.sfascia ? 0.7 : 0.25); segno(!n.vivo ? 'morto' : h.o === 2 ? 'critico' : 'colpo'); }
  mani.spara(id); const e = F.rinculo; trema(0.1 + e * 0.17); pitch = cl(pitch + e * 0.022 * (1 - mani.mira * 0.4), -1.25, 1.2); yaw += (Math.random() - 0.5) * e * 0.018; rollio += (Math.random() - 0.5) * e * 0.04; fovExtra = Math.max(fovExtra, e * 2.2); if (e >= 1.4) rinc.addScaledVector(V(-dir.x, 0, -dir.z), id === 'canne' ? 3.2 : 2.2);
  fx.lampo(bocca, 0xffb860, 10 + e * 16); fx.schegge(bocca, 5 + e * 8, 0xffd890, { luce: true, v: 6 + e * 4, dir, s: 0.018, vita: 0.16 }); fx.fumo(bocca, 2 + Math.round(e * 3), 0xa8a098, { r: 0.07 + e * 0.05, v: 0.7, dir: dir.clone().multiplyScalar(1.6), op: 0.4, vita: 1 }); if (id !== 'revolver' && id !== 'canne') { const butta = () => { if (ferro === id && bossoli) bossoli.fuori(daMani(mani.puntoFerro('espelle')), lati().multiplyScalar(1.5 + Math.random()).add(V(0, 1.7 + Math.random(), 0)), id); }; if (id === 'pompa' || id === 'carabina') poi.push({ t: 0.32, f: butta }); else butta(); }
  if (colpiti.size && F.sfascia) { fermo = Math.max(fermo, 0.045); carica = Math.min(1, carica + 0.05); } if (!arcade && Math.random() < 0.2) salva(); if (giorno) for (const n of nemici) if (n.chi && n.vivo && !n.ostile && !colpiti.has(n) && n.pos.distanceTo(io) < 16) { const q = paesano(n.chi); if (q.car === 'legge') { v.rancori[n.chi] = Math.min(RANCORE_MAX, (v.rancori[n.chi] ?? 0) + 0.8); if (dove !== 'casa') poi.push({ t: 0.6, f: () => { if (!n.ostile && n.vivo) { n.arrabbia(); avviso(q.nome, 'Giù quell\u2019arma!'); } } }); } else n.scappa(9); }
}
/** In salita il proiettile segue la vista, non il piano: si va a pezzi di pochi metri. */
function colpito(da: T.Vector3, d: T.Vector3, passa: number, id: IdFerro, k: number, visti: Map<Nemico, { f: number; o: number }>, bocca: T.Vector3, buco: () => void) {
  if (!terreno.acceso) { tiro(da, d, 34, 0, passa, id, k, visti, bocca, buco); return; }
  let a = da.clone(); for (let l = 0; l < 96; l += 4) { const b = piano(da, d, l + 4), v = b.clone().sub(a), n = v.length(); if (tiro(a, v.multiplyScalar(1 / n), n, l, passa, id, k, visti, bocca, buco)) return; if (b.y < 0) { fx.schegge(b.setY(0.02), 8, 0xb8a284, { v: 3, dir: V(0, 1, 0), s: 0.026 }); fx.fumo(b, 2, 0xb8a890, { r: 0.12, v: 0.7, op: 0.5, vita: 0.7 }); return traccia(bocca, b, id); } a = b; } traccia(bocca, a, id);
}
/** Vero se si è fermato. */
function tiro(da: T.Vector3, d: T.Vector3, resta: number, parte: number, passa: number, id: IdFerro, k: number, visti: Map<Nemico, { f: number; o: number }>, bocca: T.Vector3, buco: () => void): boolean {
  const lungo = resta, F = FERRI[id], saltati = new Set<Nemico>();
  for (let g0 = 0; g0 < 5 && resta > 0; g0++) {
    const h = mondo.castRayAndGetNormal(new R.Ray(da, d), resta, true, undefined, strato(IO, CASA | MOBILE)), lm = h ? h.timeOfImpact : resta; let b: { n: Nemico; o: number; p: T.Vector3; l: number } | null = null;
    for (const n of nemici) { if (n.sparito || saltati.has(n) || n.alleato || n.opaco < 0.3 || !n.corpo.radice.visible || n.invulnerabile && n.vivo) continue; const t = n.corpo.trafitto(da, d); if (t && t.l < lm && (!b || t.l < b.l)) b = { n, ...t }; }
    if (b) { saltati.add(b.n); const q = visti.get(b.n), esce = b.n.sparato(id, b.o, b.p, d, parte + b.l, F.palle === 1 || k % 4 === 0); visti.set(b.n, { f: 1, o: b.o === 2 || q?.o === 2 ? 2 : b.o }); traccia(bocca, b.p, id); if (!esce && F.palle > 1 || passa-- <= 0) return true; continue; }
    if (!h) { if (lungo > 30) traccia(bocca, da.clone().addScaledVector(d, resta), id); return false; }
    const p = da.clone().addScaledVector(d, h.timeOfImpact), nn = v3(h.normal), c = casa.cose.find((x) => x.corpo.handle === h.collider.parent()?.handle); traccia(bocca, p, id); buco(); suono.rimbalzo();
    if (c && DI_VETRO.includes(c.nome) && c.viva && c.def.rompi < 90 || c?.nome === 'finestra' && c.viva) { casa.rompi(c!, d, 2.5); da = p.addScaledVector(d, 0.12); resta -= h.timeOfImpact; parte += h.timeOfImpact; continue; }
    if (c && !c.def.fermo) { const j = F.spinta * 3.2; c.corpo.applyImpulseAtPoint({ x: d.x * j, y: d.y * j + 0.4, z: d.z * j }, p, true); const q = (colpiMobile.get(c) ?? 0) + (F.danno * 0.03); colpiMobile.set(c, q); if (c.def.rompi < 90 && q > 1 + c.massa / 14) casa.rompi(c, d, 3); fx.schegge(p, F.palle > 1 ? 4 : 9, 0x9a6a3c, { v: 3.2, dir: nn, s: 0.03 }); }
    else { casa.foro(p, nn, F.palle > 1 ? 0.022 : 0.03 + F.foro * 2); fx.schegge(p, F.palle > 1 ? 3 : 8, 0xb8a284, { v: 3, dir: nn, s: 0.026 }); if (k % 3 === 0) fx.fumo(p, 2, 0xb8a890, { r: 0.09, v: 0.7, dir: nn, op: 0.5, vita: 0.7 }); }
    if (k % 3 === 0) fx.schegge(p, 4, 0xffd890, { luce: true, v: 4, dir: nn, s: 0.014, vita: 0.2 }); return true;
  }
  return true;
}
/** Scia del proiettile: un filo di luce che si vede per un attimo. */
function traccia(a: T.Vector3, b: T.Vector3, id: IdFerro) { const d = b.clone().sub(a), l = d.length(); if (l < 1.2 || (FERRI[id].palle > 1 && Math.random() < 0.6)) return; fx.scia(a.clone().addScaledVector(d, Math.random() * 0.35), b); }
function mira(on: boolean) { mani.mirando = on && !!ferro && !mani.ricarica; $('#bPara').classList.toggle('giu', on); }
/** Scatole di colpi e pistole trovate per terra. */
function prendiColpi() {
  for (const c of [...casa.cose]) { const id = c.colpi ?? (c.nome in FERRI && !c.presa ? (c.nome as IdFerro) : null); if (!id || casa.tempo < c.nata + 0.4) continue; const p = v3(c.corpo.translation()); if (Math.hypot(p.x - io.x, p.z - io.z) > 1.3 || vita <= 0) continue;
    if (c.colpi) { const n = Math.ceil(FERRI[id].scatola / 2); fond.riserva[id] += n; avviso(`${n} colpi`, FERRI[id].nome); } else { trova(fond, id); avviso(FERRI[id].nome, FERRI[id].testo); if (!ferro && !presa && !stretta && mani.libera) cambia(id); } suono.scatto(0); casa.togli(c); if (!arcade) salva(); }
}
/** Cosa lascia per terra chi va giù. */
function lascito(n: Nemico) { if (giorno) return; const c = n.centro(), x = cl(c.x, -casa.lx + 0.8, casa.lx - 0.8), z = cl(c.z, -casa.lz + 0.8, casa.lz - 0.8), r = Math.random(), mie = possedute(fond); if (arcade) { const manca = ID_FERRI.filter((i) => !possiede(fond, i)); if (manca.length && (n.grosso || r < 0.05 + arc.ondata * 0.006)) return void casa.lascia(manca[(Math.random() * manca.length) | 0], x, 1, z, true); if (r < 0.24) casa.lascia(mie[(Math.random() * mie.length) | 0], x, 1, z); } else if (r < (n.grosso ? 0.8 : 0.4)) casa.lascia(mie[(Math.random() * mie.length) | 0], x, 1, z); }
// ---------- mossa finale ----------
function finibile() { if (vita <= 0 || !mani.libera || presa || cine) return null; const n = stretta?.n ?? bersaglio(2.4, 0.4); return n && n.ostile && n.vivo && n.vita <= n.max * 0.28 && (n.stato !== 'ko') && n.stato !== 'entra' && !(n.terra && (!salvo.sangue || n.corpo.velocita().length() > 1.5 || !n.corpo.attaccato(2))) ? n : null; }
function lancioFinale(n: Nemico) {
  const c = n.centro(), vede = (p: T.Vector3, k = 0.7) => { const d = p.clone().sub(c), l = d.length(); const h = mondo.castRay(new R.Ray(c, d.normalize()), l, true, undefined, strato(IO, CASA)); return !h || h.timeOfImpact > l - k; };
  let m: T.Vector3 | null = null, nome = '', tipo = ''; const via = (p: T.Vector3, a: string, t: string) => { m = p; nome = a; tipo = t; };
  if (dove === 'casa') { const w = V(-4.8, 1.75, -LZ), f = V(-1.8, 0.7, LZ - 0.5); if (casa.finestra?.viva && c.distanceTo(w) < 7 && vede(w, 0.5)) via(V(-4.8, 1.75, -LZ - 0.7), 'Fuori dalla finestra', 'finestra'); else if (c.distanceTo(f) < 6.5 && vede(f)) via(f, 'Nel camino', 'camino'); }
  if (!m) { let b = 1e9; for (const x of casa.cose) { if (x.def.fermo || x.massa < 12 || x.def.rompi > 90) continue; const p = v3(x.corpo.translation()); p.y += x.dim.y * 0.6; const d = p.distanceTo(c); if (d < 1.3 || d > 6 || !vede(p)) continue; const k = d - x.massa * 0.03; if (k < b) { b = k; via(p, x.nome.startsWith('tavol') || x.nome === 'imbandito' ? 'Attraverso il tavolo' : 'Dritto sui mobili', 'mobile'); } } }
  const su0 = !m; if (!m) via(c.clone().add(V(-Math.sin(yaw) * 0.8, 3, -Math.cos(yaw) * 0.8)), dove === 'paese' ? 'In orbita' : 'Al soffitto', 'su');
  const d = m!.clone().sub(c), dy = d.y; d.y = 0; const l = d.length(), t = cl(0.3 + l * 0.05, 0.3, 0.62), dir = d.clone().normalize();
  carica = 0; suono.cazzotto(); suono.coro(); lampo = 1; fermo = 0.14; trema(1); aber = 1; const p = c.clone(); p.y += 0.2;
  fx.schegge(p, 30, n.tinta.sangue, { v: 9, dir, s: 0.07, su: 2, vita: 2.4 }); sangue.schizza(p, 110, n.tinta.sangue, { dir, v: 8, su: 2, r: 0.03, apri: 0.5 }); schizzato(n, 1); fx.schegge(p, 40, 0xffe2a0, { luce: true, v: 10, dir, s: 0.045, vita: 0.7 }); fx.lampo(p, 0xffe0a0, 14);
  moviola.riprendi(200 + n.max * 0.05 + (tipo === 'finestra' || tipo === 'camino' ? 60 : 0), nome, io.clone(), yaw, dir, () => n.centro(), scena, tex); avviso(nome, arcade ? '' : '+20 €'); if (arcade) segna(150, nome); else v.soldi += 20; aiutoFatto('finisci');
  if (tipo === 'finestra' && casa.finestra) { const f = casa.finestra; poi.push({ t: Math.max(0.05, t - 0.12), f: () => { if (f.viva) { casa.rompi(f, V(0, 0, -1), 6); fx.schegge(V(-4.8, 1.6, -LZ), 50, 0xbfd8e8, { v: 5, dir: V(0, 0, -1), s: 0.05 }); } } }); }
  if (tipo === 'camino') poi.push({ t, f: () => { suono.fuoco(); trema(0.6); for (let i = 0; i < 3; i++) { fx.schegge(V(-1.8, 0.7, LZ - 0.7), 40, 0xff7a1a, { luce: true, v: 5, su: 2, dir: V(0, 0, -0.7), s: 0.06, g: 2 }); } fx.fumo(V(-1.8, 1, LZ - 0.8), 16, 0xff6a1a, { r: 0.6, v: 1.6, su: 1.5 }); fx.lampo(V(-1.8, 1, LZ - 1), 0xff7a2a, 50); } });
  n.invulnerabile = false; n.subisci(99999, dir, { vola: Math.min(13, l / t), su: su0 ? 9 : dy / t + 4.905 * t, osso: O.petto, forte: true }); n.smembra(1 + (Math.random() < 0.6 ? 1 : 0) + (arma && ARMI[arma.id].taglia ? 1 : 0), dir, 7);
}
// ---------- scene finali ----------
const aMani = (p: T.Vector3) => { const v = p.clone().applyMatrix4(cam.matrixWorldInverse), k = Math.tan((mani.cam.fov * Math.PI) / 360) / Math.tan((cam.fov * Math.PI) / 360); v.x *= k; v.y *= k; return v; };
const daMani = (p: T.Vector3) => { const v = p.clone(), k = Math.tan((cam.fov * Math.PI) / 360) / Math.tan((mani.cam.fov * Math.PI) / 360); v.x *= k; v.y *= k; return v.applyMatrix4(cam.matrixWorld); };
function finisci(n: Nemico, forza?: IdFinale) {
  const vicine = casa.cose.filter((c) => c.viva && !c.presa).map((c) => ({ c, p: v3(c.corpo.translation()) })), bot = vicine.find((x) => x.c.nome === 'bottiglia' && x.p.distanceTo(io) < 3.2)?.c ?? null;
  const mob = vicine.filter((x) => (x.c.massa > 14 || x.c.def.fermo) && !['muro', 'porta', 'finestra'].includes(x.c.nome) && !x.c.nome.startsWith('mur') && x.p.y + x.c.dim.y > 0.45 && x.p.y + x.c.dim.y < 1.2 && x.p.y < 0.5).map((x) => ({ ...x, l: Math.hypot(x.p.x - io.x, x.p.z - io.z) })).filter((x) => { if (x.l > 3.4 || x.l < 0.8) return false; const d = x.p.clone().sub(io).setY(0).normalize(), h = mondo.castRay(new R.Ray({ x: io.x, y: 1.2, z: io.z }, d), x.l, true, undefined, strato(IO, CASA)); return !h || h.timeOfImpact > x.l - 0.6; }).sort((a, b) => a.l - b.l)[0]?.c ?? null;
  const l = salvo.sangue ? possibili(n, arma?.id ?? null, !!bot, !!mob, !!ferro) : [], nuovi = l.filter((x) => x !== ultimoFinale), id: IdFinale = forza ?? (!l.length || (!ferro && !n.terra && Math.random() < 0.14) ? 'lancio' : (nuovi.length ? nuovi : l)[(Math.random() * (nuovi.length || l.length)) | 0]); if (n.terra && id !== 'pestone' && !forza) return; if (id === 'colpo' && !ferro) cambia('pistola');
  if (id === 'bottiglia' && bot && !arma) casa.togli(bot); stretta = null; mani.sciogli(); mani.pugno = null; mani.parata = false; para(false); prenota = null; storia = ''; miraA = null; ultimoFinale = id; if (!n.corpo.floscio) { const d = n.pos.clone(); n.invulnerabile = false; n.agguanta(d.x, d.z, n.yaw); if (n.preso) n.preso.vero = undefined; } n.inchiodato = true;
  const F = n.centro().sub(io).setY(0).normalize(), D = V(-F.z, 0, F.x), prima = arma; aiutoFatto('finisci'); cose.cazzotti++; carica = Math.min(1, carica + 0.4);
  mani.ricarica = null; mani.mirando = false;
  const P: Palco = { n, mani, casa, fx, sangue, arma: arma?.id ?? null, ferro, cosa: mob, F, D, io, occhi, aMani, daMani, guarda: (p, k = 11) => { if (cine) { cine.mira = p.clone(); cine.k = k; } }, stringi: (f) => { fovC = f; }, lento, trema, rolla: (k) => { if (cine) cine.rollio = k; }, botto: (k) => { lampo = Math.max(lampo, k); aber = 1; fermo = Math.max(fermo, 0.05 + k * 0.06); suono.cazzotto(); }, schizzi: (k) => schizzato(n, k), impugna: (i) => { arma = i ? { id: i, colpi: ARMI[i].colpi } : null; mani.arma = i; }, muovi: (x, z) => { const f = casa.luogo === 'paese' ? 99 : 0; corpo.setTranslation({ x: cl(x, -casa.lx + 0.36 - f, casa.lx - 0.36 + f), y: corpo.translation().y, z: cl(z, -casa.lz + 0.36 - f, casa.lz - 0.36 + f) }, true); },
    uccidi: (d, vola, su) => { n.invulnerabile = false; if (n.vivo) n.subisci(99999, d, { vola, su, osso: 1, forte: false }); else n.corpo.spingi(d.clone().setY(0).normalize().multiplyScalar(vola), su, 1); }, lancia: () => lancioFinale(n), spara: (o, d) => { const id = ferro ?? 'pistola'; suono.ferro(id); mani.spara(id); if (ferro) consuma(fond, id); const b = daMani(mani.puntoFerro('bocca')); fx.lampo(b, 0xffb860, 26); fx.schegge(b, 14, 0xffd890, { luce: true, v: 8, dir: d, s: 0.02, vita: 0.2 }); fx.fumo(b, 4, 0xa8a098, { r: 0.12, v: 0.8, dir: d, op: 0.5, vita: 1.2 }); n.sparato(id, o, n.corpo.posto(o).addScaledVector(d, -0.1), d, 0.4); }, ciak: () => moviola.riprendi(260 + n.max * 0.05, cine?.c.nome ?? '', io.clone(), Math.atan2(-F.x, -F.z), F, () => n.centro(), scena, tex) };
  attore.entra(); regista.via(TAGLI[id]);
  cine = { c: FINALI[id](P), t: 0, i: 0, n, arma: prima, mira: null, k: 11, rollio: 0 }; const e = $('#cinema'); e.hidden = false; e.querySelector('b')!.textContent = cine!.c.nome; document.body.classList.add('cine'); trema(0.3); suono.vento();
}
function girCine(dt: number) {
  if (!cine) return; const q = cine; q.t += dt; while (cine && q.i < q.c.ev.length && q.c.ev[q.i][0] <= q.t) q.c.ev[q.i++][1](); if (!cine) return; q.c.ogni(q.t, dt); vio.set(0, 0, 0); scudo = 0.5; for (const m of nemici) if (m !== q.n && m.vivo && !m.corpo.floscio && !m.sparito && m.caps.isEnabled()) { const d = V(m.pos.x - io.x, 0, m.pos.z - io.z), l = d.length(); if (l < 2.3) { d.multiplyScalar(1 / (l || 1)); const c = m.caps.translation(); m.caps.setTranslation({ x: cl(c.x + d.x * dt * 4, -casa.lx + 0.45, casa.lx - 0.45), y: c.y, z: cl(c.z + d.z * dt * 4, -casa.lz + 0.45, casa.lz - 0.45) }, true); } } if (q.t >= q.c.dur) chiudiCine();
}
function saltaCine() { const q = cine; if (!q || q.t < 0.5) return; while (q.i < q.c.ev.length) q.c.ev[q.i++][1](); chiudiCine(); }
function chiudiCine() {
  const q = cine; if (!q) return; cine = null; attore?.esci(); for (const c of casa.cose) c.vista.visible = true; velo = Math.max(velo, 0.45); fovC = 0; lentoT = 0; mani.sciogli(); $('#cinema').hidden = true; document.body.classList.remove('cine'); q.n.inchiodato = false; scudo = 0.8; pitch = cl(pitch, -0.7, 0.4); if (q.n.preso) q.n.lascia(0.8);
  const id = arma?.id; if (q.arma && id !== 'rotta' && id !== q.arma.id) { arma = q.arma; mani.arma = arma.id; } if (arma && !arcade) v.arma = arma.def ? null : { id: arma.id, colpi: arma.colpi }; if (q.c.nome === 'Attraverso la stanza') { /* i soldi li ha già dati il volo */ } else if (arcade) segna(200, q.c.nome); else { v.soldi += 20; avviso(q.c.nome, '+20 €'); }
}
// ---------- presa ----------
/** Chi hai davanti a portata di mano. */
function agguantabile() { if (sella || occupato || cine || stretta || aria || vita <= 0 || presa && mani.tenuto?.due) return null; const n = bersaglio(1.75, 0.72); return n && n.inPiedi && !n.striscia ? n : null; }
function agguanta(n: Nemico) {
  if (!mani.libera) return; if (n.grosso && n.vita > n.max * 0.6) { n.stordisci(0.1); avviso('Troppo grosso', 'Fagli male, poi ci riprovi'); suono.para(); rinc.addScaledVector(V(Math.sin(yaw), 0, Math.cos(yaw)), 4); return; }
  if (!n.agguanta(n.pos.x, n.pos.z, n.yaw)) return; if (n.chi && !n.ostile) offeso(n); mani.pugno = null; stretta = { n, t: 0, tot: n.grosso ? 3 : 6, giro: 0, st: null, d: Math.min(1.5, V().subVectors(n.pos, io).setY(0).length()), urto: 0.6, gir: 0, yaw }; storia = ''; osso = 2; miraA = { n, t: 0.3 }; suono.prendi(); suono.gemito(200); trema(0.25); aiutoFatto('agguanta');
}
function molla2(spinta = 0) { const q = stretta; if (!q) return; stretta = null; mani.sciogli(); const av = V(-Math.sin(yaw), 0, -Math.cos(yaw)); if (!q.n.preso) return; if (spinta && q.n.vivo) { q.n.lascia(0.2); const D = V(-av.z, 0, av.x), v0 = av.clone().multiplyScalar(6.5).addScaledVector(D, cl(-q.gir * 0.9, -6, 6)).addScaledVector(vio, 0.7), vl = v0.length(); q.n.subisci(6, v0.normalize(), { vola: Math.min(11, vl) * (q.n.grosso ? 0.45 : Math.sqrt(75 / q.n.d.massa)), su: 1.8, osso: 1, punto: q.n.corpo.posto(1), impulso: 90 }); mani.tira('jab'); mani.pugno!.colpito = true; suono.pugno(); trema(0.3); } else q.n.lascia(0.5); }
function colpoStretto(k: Tasto) { const q = stretta!; if (q.st) return; const id: IdColpo = k === 'C' ? 'ginocchiata' : (['ganciodx', 'diretto', 'montante'] as const)[q.giro++ % 3]; mani.tira(id, ha('moka') ? 1.6 : 1.12); suono.vento(); }
function strettoDato(id: IdColpo) {
  const q = stretta!, n = q.n, C = COLPI[id], piede = C.dove === 'piede', A = !piede && arma ? ARMI[arma.id] : null, av = V(-Math.sin(yaw), 0, -Math.cos(yaw)), lama = !!A?.taglia; osso = piede ? 0 : lama ? (Math.random() < 0.6 ? 0 : 1) : n.corpo.attaccato(2) ? 2 : 1; if (!piede && guarda().y < -0.35) osso = lama ? 0 : 1;
  const crit = Math.random() < C.critico + 0.12, f = dannoPugno({ carico: false, whisky: ha('whisky'), funghi: ha('funghi'), vizi }) * C.danno * 1.25 * molt.danno(liv('forza')) * (A?.danno ?? 1) * (crit ? MOLT_CRITICO : 1), p = n.corpo.posto(osso).addScaledVector(av, -0.08); n.subisci(f, av, { vola: 0, osso, punto: p, taglia: lama, forte: crit || lama }); n.dissangua(crit || lama ? 0.02 : 0.008);
  sangue.schizza(p, lama ? 70 : crit ? 60 : 26, n.tinta.sangue, { dir: lama ? av.clone().negate() : av, v: 4, su: 1.4, r: 0.023, apri: 0.7 }); (crit || lama ? suono.cazzotto : suono.pugno)(); if (lama) { suono.carne(); suono.osso(); } trema(crit ? 0.6 : 0.4); fermo = 0.06; schizzato(n, crit || lama ? 0.8 : 0.4); if (piede) mani.gamba.sporca(0.2, n.tinta.sangue); segno(!n.vivo ? 'morto' : crit ? 'critico' : 'colpo'); if (crit) avviso('Critico!', lama ? 'Infilzato' : C.nome); fx.schegge(p, 8, 0xffe2a0, { luce: true, v: 3.5, dir: av, s: 0.03, vita: 0.3 }); carica = Math.min(1, carica + 0.1); cose.pugni++; if (!piede) usura(p, av);
}
/** A mani nude: la prima volta scricchiola, la seconda viene via. Se sta già male basta una. */
function strappa() {
  const q = stretta!; if (q.st || mani.pugno && !mani.libera) return; const c = q.n.corpo; let o = c.mirato(occhi, guarda(), 0.02); if (o < 2) { const l = [3, 6].filter((x) => c.attaccato(x)); o = l.length ? l.sort((a, b) => q.n.ferite[ZONA(b)] - q.n.ferite[ZONA(a)] + (Math.random() - 0.5) * 0.1)[0] : 2; } q.st = { t: 0, osso: o, fatto: false }; suono.vento();
}
function strappato(q: NonNullable<typeof stretta>) {
  const n = q.n, o = q.st!.osso, z = ZONA(o), c = n.corpo, av = V(-Math.sin(yaw), 0, -Math.cos(yaw)), lato = V(-av.z, 0, av.x), male0 = 1 - n.vita / n.max, k = n.ferite[z] + 0.3 + male0 * 0.7 + (ha('whisky') ? 0.2 : 0); trema(0.5); n.strazia(o, av, { forte: true }); schizzato(n, 0.6); segno('critico');
  if (salvo.sangue && (z === 'testa' ? male0 > 0.6 : k >= 0.8) && n.amputa(o, lato, 1.5)) { suono.cazzotto(); fermo = 0.1; lento(0.5, 0.28); lampo = Math.max(lampo, 0.4); schizzato(n, 1); aiutoFatto('strappa'); if (z.startsWith('braccio') && !arma && !presa && !ferro) { c.nascondi(o); mani.vestiBraccio(c.colori); impugna('braccio'); avviso('Gli hai staccato un braccio', 'Usalo'); } if (z.startsWith('gamba')) molla2(); moviola.riprendi(120, 'A mani nude', io.clone(), yaw, av, () => n.centro(), scena, tex); }
  else { suono.osso(); n.ferite[z] += 0.5; n.subisci(9, av, { vola: 0, osso: o }); avviso('Crac', z === 'testa' ? 'Il collo regge ancora' : 'Tira ancora e viene via'); }
}
/** Lo tieni e gli corri contro qualcosa: muri e mobili fanno male a lui. */
function sbatti(q: NonNullable<typeof stretta>, av: T.Vector3, d: number) {
  const D = V(-av.z, 0, av.x), v = vio.clone().addScaledVector(D, cl(-q.gir, -9, 9) * d), vl = v.length(); if (q.urto > 0 || vl < 2.3) return; const n = q.n, dir = v.normalize(), c0 = n.corpo.posto(1), h = mondo.castRayAndGetNormal(new R.Ray(c0, dir), 0.36 * n.corpo.t.s, true, undefined, strato(IO, CASA | MOBILE)); if (!h) return;
  q.urto = 0.75; const c = casa.cose.find((x) => x.corpo.handle === h.collider.parent()?.handle), p = c0.clone().addScaledVector(dir, h.timeOfImpact), testa = n.corpo.attaccato(2) && Math.random() < 0.55, o = testa ? 2 : 1, pt = n.corpo.posto(o); osso = o; n.subisci(9 + vl * 3.2, dir.clone().negate(), { vola: 0, osso: o, punto: pt, forte: vl > 4, impulso: n.d.massa * vl * 0.3 }); suono.cazzotto(); suono.tonfo(1); trema(0.55); fermo = 0.06; segno(n.vivo ? 'colpo' : 'morto'); sangue.schizza(pt, 40, n.tinta.sangue, { dir: dir.clone().negate(), v: 3, su: 1, r: 0.022, apri: 0.9 }); fx.fumo(p, 4, 0xb8a888, { v: 0.9, r: 0.12, op: 0.4, vita: 0.7 }); rinc.addScaledVector(dir, -2.5);
  if (c && !c.def.fermo) { const m = Math.min(260, n.d.massa * vl * 0.8); c.corpo.applyImpulseAtPoint({ x: dir.x * m, y: m * 0.15, z: dir.z * m }, p, true); if (c.def.rompi < 90 && vl * 3.4 > 4 + c.massa / 9) casa.rompi(c, dir, 4); avviso(`Contro ${c.nome === 'tavolo' || c.nome === 'tavolino' ? 'il tavolo' : 'i mobili'}`, ''); } else { casa.crepa(p, v3(h.normal), 0.5); avviso('Contro il muro', ''); }
}
// ---------- trascinare ----------
let trascino: { n: Nemico; o: number; t: number } | null = null;
/** Chi è a terra lo prendi per dove capita, meglio una caviglia, e te lo porti dietro. */
function trascinabile(): { n: Nemico; o: number; p: T.Vector3 } | null { if (giorno || sella || presa || stretta || trascino || cine || aria || vita <= 0) return null; const g0 = guarda(); let m: { n: Nemico; o: number; p: T.Vector3 } | null = null, b = 0.84; for (const n of nemici) { if (n.sparito || !n.corpo.floscio || n.inchiodato || n.corpo.velocita().length() > 2.5) continue; for (const o of [10, 12, 4, 7, 1]) { if (!n.corpo.attaccato(o)) continue; const p = n.corpo.posto(o), d = p.clone().sub(occhi), l = d.length(); if (l > 2.3) continue; const a = d.normalize().dot(g0) + (o >= 10 ? 0.03 : 0); if (a > b) { b = a; m = { n, o, p }; } } } return m; }
function prendiPiede(q: { n: Nemico; o: number }) { trascino = { n: q.n, o: q.o, t: 0 }; if (q.n.vivo) q.n.inchiodato = true; suono.prendi(); trema(0.12); }
function mollaPiede(tira = 0) { const q = trascino; if (!q) return; trascino = null; mani.sciogli(); if (q.n.vivo) q.n.inchiodato = false; if (tira && q.n.corpo.floscio) { const av = guarda().setY(0).normalize(); q.n.corpo.spingi(av.multiplyScalar(tira * Math.sqrt(75 / q.n.d.massa)), 2.2, q.o); suono.vento(); trema(0.2); } }
function trascinaCorpo(dt: number) {
  const q = trascino; if (!q) return; q.t += dt; const c = q.n.corpo; if (q.n.sparito || !c.floscio || !c.attaccato(q.o) || vita <= 0 || cine || q.n.vivo && q.t > 2.6) { const scalcia = q.n.vivo && q.t > 2.6; mollaPiede(); if (scalcia) { avviso('Ti ha scalciato via', ''); trema(0.3); rinc.add(V(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(3)); } return; }
  const av = V(-Math.sin(yaw), 0, -Math.cos(yaw)), h = io.clone().addScaledVector(av, 0.56).setY(1.02), l = c.trascina(q.o, h, 1700, dt); if (l > 1.5 && q.t > 0.3) return mollaPiede(); const p = aMani(c.posto(q.o)); p.z = Math.min(p.z, -0.34); if (p.length() > 0.95) p.setLength(0.95);
  if (!arma && !ferro) { const g1 = guida(p.clone().add(V(0.05, 0, 0)), [-0.5, -0.2, -1], [-0.7, 0.6, -0.3], 0.95); g1.k = 26; mani.dx.guida = g1; } const g2 = guida(p.clone().add(V(-0.05, 0.02, 0.02)), [0.5, -0.2, -1], [0.7, 0.6, -0.3], 0.95); g2.k = 26; mani.sx.guida = g2;
}
function tieniStretto(dt: number) {
  trascinaCorpo(dt);
  const q = stretta; if (!q) return; const n = q.n; q.t += dt; if (!n.vivo || !n.preso || vita <= 0) { stretta = null; mani.sciogli(); if (n.preso) n.lascia(0.5); return; }
  if (q.t > q.tot && !q.st) { avviso('Si è liberato', ''); stretta = null; mani.sciogli(); n.lascia(0.15); rinc.add(V(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(5)); trema(0.3); return; }
  const av = V(-Math.sin(yaw), 0, -Math.cos(yaw)), D = V(-av.z, 0, av.x), s = n.corpo.t.s; const vuole = 0.8 * (0.7 + 0.3 * s); q.d += (vuole - q.d) * (1 - Math.exp(-9 * dt)); let d = q.d; let dg = yaw - q.yaw; q.yaw = yaw; if (Math.abs(dg) > 1) dg = 0; q.gir += ((dt > 0 ? dg / dt : 0) - q.gir) * (1 - Math.exp(-10 * dt)); q.urto -= dt; if (n.preso.vero && n.preso.vero.tira > 0) { const k = n.preso.vero.tira; n.preso.vero.tira = 0; yaw += (Math.random() - 0.5) * 0.09 * k; pitch = cl(pitch + (Math.random() - 0.5) * 0.05 * k, -1.25, 1.2); trema(0.1 * k); }
  sbatti(q, av, d); if (stretta !== q || !n.preso) return; const h = mondo.castRay(new R.Ray({ x: io.x, y: 1.1, z: io.z }, av), d + 0.35, true, undefined, strato(IO, CASA)); if (h) d = Math.max(0.42, h.timeOfImpact - 0.3); n.preso.x = io.x + av.x * d; n.preso.z = io.z + av.z * d; n.preso.yaw = Math.atan2(-av.x, -av.z);
  const st = q.st, tira = st ? T.MathUtils.smoothstep(st.t, 0.1, 0.38) * (1 - T.MathUtils.smoothstep(st.t, 0.42, 0.7)) : 0, lv = st && (st.osso === 3 || st.osso === 4) ? 1 : st && (st.osso === 6 || st.osso === 7) ? -1 : 0;
  const pr = n.preso; pr.vero ??= { polso: V(), perso: 0, tira: 0 }; pr.vero.polso.copy(daMani(mani.polsoSx())); pr.vero.perso = lv > 0 ? 3 : lv < 0 ? 6 : 0; pr.k = 16; pr.posa = { petto: [-0.1, lv * 0.3 * tira, 0], testa: [-0.25, 0, 0], brL: lv > 0 ? [-0.6 - 0.6 * tira, 0, 0.3 + 0.8 * tira] : [-1.45, 0, -0.15], avL: [lv > 0 ? -1.1 + 1 * tira : -1.0, 0, 0], brR: lv < 0 ? [-0.6 - 0.6 * tira, 0, -0.3 - 0.8 * tira] : [-1.2, 0, 0.1], avR: [lv < 0 ? -1.1 + 1 * tira : -1.2, 0, 0], coL: [-0.15, 0, 0.08], coR: [0.1, 0, -0.08], stL: [0.3, 0, 0], stR: [0.25, 0, 0] };
  const g1 = guida(aMani(n.corpo.puntoOsso('testa').addScaledVector(av, -0.075 * s).add(V(0, -0.08, 0))), [0.05, 0.05, -1], [0.55, 0.82, -0.15], 0.62); g1.k = 30; mani.sx.guida = g1;
  if (!st && !arma && !presa && !ferro && !mani.pugno && q.t > 0.12) { const g3 = guida(aMani(n.corpo.puntoOsso('petto').addScaledVector(D, 0.13 * s).addScaledVector(av, -0.12 * s).add(V(0, 0.1 * s, 0))), [-0.35, -0.1, -1], [-0.75, 0.6, -0.2], 0.92); g3.k = 22; mani.dx.guida = g3; } else if (!st) mani.dx.guida = null;
  if (st) { st.t += dt; const c = n.corpo; if (!st.fatto && st.t < 0.42) { const p = c.posto(st.osso === 3 ? 4 : st.osso === 6 ? 7 : st.osso).addScaledVector(av, -0.06); if (st.osso === 2) p.addScaledVector(D, 0.11 * s); if (!arma && !presa && !ferro) { const g2 = guida(aMani(p), st.osso === 2 ? [-1, 0, -0.2] : [-0.3, 0.1, -1], st.osso === 2 ? [0, 0.85, -0.5] : [-0.8, 0.5, -0.2], 0.85 * T.MathUtils.smoothstep(st.t, 0.08, 0.22)); g2.k = 34; mani.dx.guida = g2; } } if (!st.fatto && st.t >= 0.4) { st.fatto = true; mani.dx.guida = null; strappato(q); } if (st.t > 0.65 && stretta) stretta.st = null; }
}
// ---------- cose in mano ----------
const mostra = (c: Cosa, si: boolean) => c.vista.traverse((o) => { if (o instanceof T.Mesh || o instanceof T.Sprite) o.visible = si; });
function afferra() {
  if (arr) return arrAnnulla(); if (cine) return saltaCine(); if (fase !== 'gioco' || vita <= 0) return; if (az && !presa) { suono.clic(); return az.fai(); } if (stretta) return strappa(); if (trascino) return mollaPiede();
  if (sella || occupato || mani.gettata || !mani.libera && !presa) return; const n = agguantabile(); if (n && (presa || n.pos.distanceTo(io) < 1.6 || !afferrabile())) return agguanta(n); if (presa) { suono.prendi(); const av = V(-Math.sin(yaw), 0, -Math.cos(yaw)); return molla(av.multiplyScalar(0.8)); }
  const c = afferrabile(); if (!c) { const t = trascinabile(); if (t) return prendiPiede(t); if (arma) lanciaArma(); return; }
  const ia = DA_ARMA[c.nome]; if (ia) { if (ferro) cambia(null); if (arma) fuoriArma(V(0, 0.5, 0)); const p = c.posto, r = p?.rotto; casa.togli(c); if (p) p.rotto = r; impugna(ia, undefined, c.def, p); aiutoFatto('arma'); return; }
  if (ferro) cambia(null); if (arma) fuoriArma(V(0, 0.5, 0)); presa = c; c.presa = true; c.lanciata = 0; mostra(c, false); c.corpo.setEnabled(false); mani.tieni(c); suono.prendi(); trema(c.massa > 5 ? 0.15 : 0.05);
}
function lanciaArma() { const n = bersaglio(9, 0.8), av = guarda(), p = occhi.clone().addScaledVector(av, 0.75), d = n ? n.centro().sub(p).normalize() : av; const vel = d.multiplyScalar(14); vel.y += 0.9; const c = fuoriArma(vel); c.corpo.setAngvel({ x: av.z * 11, y: 4, z: -av.x * 11 }, true); c.lanciata = 1.4; c.daMe = true; cose.lanciati++; suono.vento(); trema(0.15); mani.tira('diretto'); mani.pugno!.colpito = true; aiutoFatto('lancia'); }
/** Rimette in scena la cosa che si teneva, davanti agli occhi e mai dentro un muro. */
function molla(v: T.Vector3) {
  const c = presa!; presa = null; c.presa = false; if (!mani.gettata) mani.tieni(null); if (!c.viva) return; const av = guarda(), k = 0.45 + Math.max(c.dim.x, c.dim.z) * 0.5, h = mondo.castRay(new R.Ray(occhi, av), k + 0.4, true, undefined, strato(IO, CASA)), l = h ? Math.max(0.1, h.timeOfImpact - 0.4) : k, p = occhi.clone().addScaledVector(av, l); p.y = Math.max(0.05, p.y - 0.12 - c.dim.y * 0.6);
  mostra(c, true); c.corpo.setEnabled(true); c.corpo.setTranslation(p, true); c.corpo.setRotation(new T.Quaternion().setFromAxisAngle(SU, yaw), true); c.corpo.setAngvel({ x: 0, y: 0, z: 0 }, true); c.corpo.setLinvel(v, true); c.vel.copy(v); gruppi(c, TUTTO & ~IO); daRimettere.push({ c, t: 0.5 });
}
/** Vicino si mena con la cosa in mano, da lontano si tira. */
const daMenare = () => (presa ? bersaglio(stretta ? 2 : 1.95, 0.45) : null);
function lancia() { if (!presa || mani.gettata) return; suono.vento(); mani.getta(daMenare() ? 'mena' : 'lancia'); }
function gettato(tipo: 'lancia' | 'mena') {
  if (!presa) return; const c = presa, av = guarda(), vicino = tipo === 'mena' ? daMenare() : null; trema(0.15);
  if (vicino) { const n = vicino, d = V(-Math.sin(yaw), 0, -Math.cos(yaw)); molla(d.clone().multiplyScalar(2)); osso = c.massa > 5 ? (Math.random() < 0.5 ? 2 : 1) : 2; if (!n.corpo.attaccato(osso)) osso = 1; botto(c, n, d, 11); return; }
  const n = bersaglio(9, 0.8); let d = av.clone(); const p = occhi.clone().addScaledVector(av, 0.6); if (n) d = n.centro().sub(p).normalize(); const vel = 14 - Math.min(4.5, c.massa * 0.18), v = d.multiplyScalar(vel); v.y += 0.9; molla(v); c.corpo.setAngvel({ x: av.z * 7, y: 3, z: -av.x * 7 }, true); c.lanciata = 1.4; c.daMe = true; cose.lanciati++; aiutoFatto('lancia');
}
const TAGLIENTI = ['mannaia', 'coltello', 'machete', 'katana', 'ascia', 'coccio', 'bottiglia', 'boccale', 'piatto', 'televisore', 'acquario', 'lampada'];
/** Una cosa addosso a qualcuno: apre la pelle sempre, e se è grossa può portarsi via un pezzo. */
function botto(c: Cosa, n: Nemico, d: T.Vector3, vel: number, dove?: T.Vector3) {
  const grosso = c.massa > 5, taglia = TAGLIENTI.includes(c.nome), p = dove ?? n.corpo.posto(osso), f = dannoLancio(c.massa, vel, vizi); n.subisci(f, d, { vola: grosso ? 6.5 * Math.sqrt(70 / n.d.massa) : 0, forte: true, taglia, osso, punto: p, impulso: c.massa * vel * 0.8 }); n.dissangua(grosso ? 0.03 : 0.018); sangue.schizza(p, grosso ? 110 : 55, n.tinta.sangue, { dir: d, v: 5, su: 1.8, r: 0.026, apri: 0.8 });
  if (grosso && Math.random() < (n.grosso ? 0.25 : 0.6)) { const l = osso > 1 && n.corpo.attaccato(osso) ? [osso] : [3, 4, 6, 7, 9, 11].filter((o) => n.corpo.attaccato(o)); if (l.length) n.amputa(l[(Math.random() * l.length) | 0], d, 5); }
  schizzato(n, 0.6); if (!grosso) n.stordisci(0.7); carica = Math.min(1, carica + 0.3); fermo = 0.07; trema(0.5); suono.cazzotto(); segno(!n.vivo ? 'morto' : grosso ? 'critico' : 'colpo'); c.lanciata = 0; if (c.viva && c.def.rompi < 90) casa.rompi(c, d, 5);
}
// ---------- salto ----------
const suTerra = () => { const t = corpo.translation(); return !!mondo.castRay(new R.Ray(t, { x: 0, y: -1, z: 0 }), 0.95, true, undefined, strato(IO, CASA | MOBILE)); };
let doppio = false, inclina = 0;
function salta() { if (cine) return saltaCine(); if (sella || occupato) return; if (aria && !doppio && fase === 'gioco' && vita > 0 && sai().includes('doppio')) { doppio = true; tAria = 0; const v0 = corpo.linvel(); corpo.setLinvel({ x: v0.x, y: 4.4, z: v0.z }, true); suono.vento(); fx.fumo(io.clone().setY(occhi.y - 1.5), 6, 0xb8a888, { r: 0.2, v: 1.4 }); return; } if (fase !== 'gioco' || aria || arr || stretta || vita <= 0 || vomito > 0 || !suTerra()) return; aria = true; doppio = false; tAria = 0; const v = corpo.linvel(); corpo.setLinvel({ x: v.x, y: ha('canna') ? 3.2 : 4.5, z: v.z }, true); suono.vento(); suono.passo(); tuffo = -0.05; aiutoFatto('salta'); }

// ---------- comandi ----------
const tasti = new Set<string>(); const leva = V(); let tocco = matchMedia('(pointer: coarse)').matches; if (tocco) document.body.classList.add('tocco');
const blocca = () => { if (!tocco && fase === 'gioco' && !document.pointerLockElement) { try { void (tela.requestPointerLock() as unknown as Promise<void> | undefined)?.catch?.(() => {}); } catch { /* si gira trascinando */ } } };
function gira(dx: number, dy: number, k: number) { if (fase !== 'gioco' || cine) return; const e = (1 + botta * 0.002) * (stretta ? cl(0.62 * Math.sqrt(75 / stretta.n.d.massa), 0.35, 0.8) : 1); yaw -= dx * k * salvo.sens * e; pitch = cl(pitch - dy * k * salvo.sens, -1.25, 1.2); if (miraA && Math.abs(dx) > 14) miraA = null; }
addEventListener('keydown', (e) => {
  if (fase === 'replay' && (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape')) return fineReplay(); if (e.code === 'Escape' || e.code === 'KeyP') { if (arr) return arrAnnulla(); if (fase === 'pannello') return chiudi(); if (fase === 'gioco') pausa(); else if (fase === 'pausa') riprendi(); return; } if (fase === 'cartello' && (e.code === 'Space' || e.code === 'Enter')) return viaCartello(); if (fase !== 'gioco' || e.repeat) return;
  tasti.add(e.code); const n = /^(?:Digit|Numpad)([1-6])$/.exec(e.code); if (n) usa(SOSTANZE[+n[1] - 1].id); if (e.code === 'KeyE') premiAfferra(); if (e.code === 'KeyF') calcio(); if (e.code === 'KeyR') ricaricaFerro(); if (e.code === 'KeyG') cambia(); if (e.code === 'KeyB') apriArredo(); if (e.code === 'KeyM') apriMappa(); if (e.code === 'Space') { e.preventDefault(); salta(); } if (e.code === 'KeyQ' || e.code === 'ShiftLeft') para(true);
});
addEventListener('keyup', (e) => { tasti.delete(e.code); if (e.code === 'KeyE') lasciaAfferra(); if (e.code === 'KeyQ' || e.code === 'ShiftLeft') para(false); }); addEventListener('blur', () => { tasti.clear(); if (fase === 'gioco' && !tocco) pausa(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && fase === 'gioco') pausa(); });
let eraBloccato = false; document.addEventListener('pointerlockchange', () => { const b = !!document.pointerLockElement; if (eraBloccato && !b && fase === 'gioco') pausa(); eraBloccato = b; });
addEventListener('wheel', () => { if (fase === 'gioco' && performance.now() - tRuota > 260) { tRuota = performance.now(); cambia(); } }, { passive: true }); let tRuota = 0;
let trascina = false; tela.addEventListener('mousedown', (e) => { if (tocco || fase !== 'gioco') return; const era = !!document.pointerLockElement; blocca(); trascina = true; if (e.button === 0) { premuto = true; if (era || !primoClic) pugno(); primoClic = false; } else para(true); }); let primoClic = true;
addEventListener('mouseup', (e) => { trascina = premuto = false; if (e.button === 2) para(false); }); addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('mousemove', (e) => { if (!tocco && (document.pointerLockElement || trascina)) gira(e.movementX, e.movementY, 0.0023); });
addEventListener('touchstart', () => { if (!tocco) { tocco = true; document.body.classList.add('tocco'); } }, { passive: true });
/** Se hai davanti uno con cui parlare: tocco breve parli, tocco lungo lo prendi per il collo. */
function premiAfferra() { if (az && az.breve !== 'Finiscilo' && !arr && !presa && !stretta && !cine && agguantabile()) { azAttesa = { a: az, t: 0 }; return; } afferra(); }
function lasciaAfferra() { const q = azAttesa; azAttesa = null; if (q && fase === 'gioco') { suono.clic(); q.a.fai(); } }
function para(on: boolean) { if (cine || sella || occupato) return; if (on && stretta) return molla2(1); if (ferro && !arr) return mira(on); if (!on) mani.mirando = false; if (arr) { if (on) arrGira(); return; } if (on && !mani.parata && !presa && mani.libera && fase === 'gioco' && vomito <= 0) { mani.parata = true; tPara = 0; } if (!on) mani.parata = false; $('#bPara').classList.toggle('giu', mani.parata); }
{
  const z = $('#zonaSx'), l = $('#leva'), p = l.firstElementChild as HTMLElement; let id = -1, x0 = 0, y0 = 0;
  z.addEventListener('pointerdown', (e) => { if (id >= 0) return; id = e.pointerId; prendi(z, id); const r = z.getBoundingClientRect(); x0 = e.clientX; y0 = e.clientY; l.style.left = x0 - r.left + 'px'; l.style.top = y0 - r.top + 'px'; });
  z.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; let x = (e.clientX - x0) / 46, y = (e.clientY - y0) / 46; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } leva.set(x, 0, y); p.style.transform = `translate(${x * 34}px,${y * 34}px)`; });
  const via = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; leva.set(0, 0, 0); p.style.transform = ''; l.style.left = l.style.top = ''; }; z.addEventListener('pointerup', via); z.addEventListener('pointercancel', via);
  const d = $('#zonaDx'); let id2 = -1, xx = 0, yy = 0; d.addEventListener('pointerdown', (e) => { if (id2 >= 0) return; id2 = e.pointerId; prendi(d, id2); xx = e.clientX; yy = e.clientY; }); d.addEventListener('pointermove', (e) => { if (e.pointerId !== id2) return; gira(e.clientX - xx, e.clientY - yy, 0.0062); xx = e.clientX; yy = e.clientY; });
  const v2 = (e: PointerEvent) => { if (e.pointerId === id2) id2 = -1; }; d.addEventListener('pointerup', v2); d.addEventListener('pointercancel', v2);
  // sui tasti si può anche trascinare per girarsi: il pollice non deve staccarsi mai
  const tasto = (s: string, giu: () => void, su?: () => void) => { const b = $(s); let id3 = -1, bx = 0, by = 0; b.addEventListener('pointerdown', (e) => { if (id3 >= 0) return; id3 = e.pointerId; prendi(b, id3); bx = e.clientX; by = e.clientY; b.classList.add('giu'); giu(); }); b.addEventListener('pointermove', (e) => { if (e.pointerId !== id3) return; gira(e.clientX - bx, e.clientY - by, 0.0062); bx = e.clientX; by = e.clientY; }); const via3 = (e: PointerEvent) => { if (e.pointerId !== id3) return; id3 = -1; b.classList.remove('giu'); su?.(); }; b.addEventListener('pointerup', via3); b.addEventListener('pointercancel', via3); };
  tasto('#bPugno', () => { premuto = true; pugno(); }, () => { premuto = false; }); tasto('#bCalcio', calcio); tasto('#bRicarica', ricaricaFerro); $('#armi').addEventListener('pointerdown', (e) => { e.stopPropagation(); cambia(); }); tasto('#bSalta', salta); tasto('#bAfferra', premiAfferra, lasciaAfferra); $('#cinema').addEventListener('pointerdown', saltaCine);
  $('#mappa').addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); apriMappa(); });
  const bp = $('#bPara'); bp.addEventListener('pointerdown', (e) => { prendi(bp, e.pointerId); para(true); }); bp.addEventListener('pointerup', () => para(false)); bp.addEventListener('pointercancel', () => para(false)); $('#pausa').addEventListener('click', () => pausa()); $('#bArreda').addEventListener('click', () => apriArredo());
}

// ---------- pannelli ----------
const scr = $('#schermo');
function prendi(e: HTMLElement, id: number) { try { e.setPointerCapture(id); } catch { /* dito già alzato */ } }
function schermo(html: string, scuro = true) { scr.innerHTML = html; scr.className = html ? 'on' + (scuro ? ' scuro' : '') : ''; $('#hud').classList.toggle('sotto', !!html); }
const su = (s: string, f: () => void) => scr.querySelector(s)?.addEventListener('click', () => { avviaAudio(); suono.clic(); f(); });
function titolo() {
  fase = 'titolo'; musica(true, 0); ovatta(0); bn = 0; $('#hud').hidden = true; document.exitPointerLock?.(); mani.via = false;
  const c = !nuovoGioco();
  const rec = Math.max(0, ...Object.values(salvo.record).map((r) => r?.punti ?? 0));
  schermo(`<div class="pagina titolo"><h1><span>Botte di</span>Notte</h1><p>Di giorno fai la spesa e litighi col paese. Alle tre di notte entra qualcuno.</p><nav class="menu"><button class="btn primo" id="va">${c ? 'Continua' : 'Gioca'}${c ? `<small>Giorno ${v.giorno}, ${v.notte} ${v.notte === 1 ? 'notte superata' : 'notti superate'}, ${euro(v.soldi)}</small>` : ''}</button><button class="btn" id="ar">Arcade${rec ? `<small>Record ${rec.toLocaleString('it-IT')}</small>` : ''}</button>${c ? '<button class="btn" id="nuova">Ricomincia</button>' : ''}<button class="btn" id="diff">${DIFFICOLTA[salvo.diff].nome}</button><button class="btn" id="audio">${salvo.muto ? 'Audio spento' : 'Audio acceso'}</button></nav><p class="piccolo">Per adulti. È una presa in giro: fuori dal gioco questa roba fa male e basta.</p></div>`, false);
  su('#va', comincia); su('#ar', menuArcade); su('#nuova', () => { schermo(`<div class="pagina centro"><h2>Ricominciare?</h2><p>Perdi casa, soldi e notti. I record dell\u2019arcade restano.</p><div class="azioni"><button class="btn" id="no">No, torna indietro</button><button class="btn primo" id="si">Sì, ricomincia</button></div></div>`); su('#no', titolo); su('#si', () => { v = nuovaVita(); arma = null; ferro = null; botta = 0; effetti.clear(); salva(); comincia(); }); }); su('#diff', () => { salvo.diff = dopoDifficolta(salvo.diff); salva(); $('#diff').textContent = DIFFICOLTA[salvo.diff].nome; }); su('#audio', () => { salvo.muto = !salvo.muto; zitto(salvo.muto); salva(); $('#audio').textContent = salvo.muto ? 'Audio spento' : 'Audio acceso'; });
}
function comincia() { avviaAudio(); zitto(salvo.muto); schermo(''); const primo = v.giorno === 1 && v.notte === 0; botta = 0; carica = 0.35; lavoro = null; if (v.cella) { entraCella(); cartello(`Giorno ${v.giorno}`, 'In cella', 'Eri rimasto qui.'); return; } prepara('casa', 'giorno'); salva(); cartello(`Giorno ${v.giorno}`, primo ? 'Casa tua' : 'Buongiorno', primo ? 'In paese c\u2019è tutto. Fatti trovare pronto per le tre.' : 'Si ricomincia da qui.'); }
let tCart = 0;
/** Ci si addormenta, e alle tre entra qualcuno. `forza`: una visita precisa, per le prove. */
function inizia(forza?: number) {
  avviaAudio(); zitto(salvo.muto); schermo(''); notte = forza != null ? VISITE[forza % VISITE.length] : visita(v.notte, v.ultimo, v.rancori); botta = 0; prepara('casa', 'notte'); cartello('Ore 3:00', notte.titolo, notte.sotto);
}
function cartello(a: string, b: string, d: string) {
  fase = 'cartello'; musica(true, 0); ovatta(0); suono.buio(); const c = $('#cartello'); c.hidden = false; c.className = ''; c.querySelector('small')!.textContent = a; c.querySelector('h2')!.textContent = b; c.querySelector('p')!.textContent = d; tCart = 2.6; $('#hud').hidden = true;
}
$('#cartello').addEventListener('pointerdown', () => viaCartello());
function viaCartello() { if (fase !== 'cartello') return; fase = 'gioco'; $('#cartello').classList.add('via'); setTimeout(() => { if (fase !== 'cartello') $('#cartello').hidden = true; }, 700); $('#hud').hidden = false; if (!arcade && !giorno) svegliaT = 1.5; aiuti = arcade ? (salvo.record[arc.luogo] ? [] : ['pistola', 'spara', 'combo', 'vola', 'agguanta']) : giorno ? (v.giorno === 1 ? (dove === 'casa' ? ['esci'] : ['gira']) : v.giorno === 2 && dove === 'casa' ? ['arreda'] : []) : nNotte === 0 ? ['bevi', 'cazzotto', 'pistola', 'spara', 'combo', 'finisci', 'lancia'] : nNotte === 1 ? ['agguanta', 'vola', 'arma', 'strappa', 'finisci', 'para'] : nNotte === 2 ? ['gambe'] : []; primoClic = true; blocca(); }
function pausa() {
  if (fase !== 'gioco') return; fase = 'pausa'; para(false); tasti.clear(); musica(false); document.exitPointerLock?.();
  schermo(`<div class="pagina pausa"><section><h2>Pausa</h2><nav class="menu"><button class="btn primo" id="ri">Riprendi</button><button class="btn" id="rc">${arcade ? 'Ricomincia' : giorno ? (v.cella ? 'Resta in cella' : 'Torna a casa') : 'Rifai la notte'}</button>${arcade ? '' : '<button class="btn" id="tu">Chi sei</button>'}<button class="btn" id="es">Esci</button></nav></section><section class="opz"><div class="righe"><button class="riga" id="au"><span>Audio</span><em></em></button><button class="riga" id="vo"><span>Voci</span><em></em></button><button class="riga" id="di"><span>Difficoltà</span><em></em></button><button class="riga" id="sg"><span>Sangue</span><em></em></button><button class="riga" id="la"><span>Lampi</span><em></em></button><button class="riga" id="se"><span>Velocità sguardo</span><em></em></button></div><div class="comandi">${(tocco ? [['Sinistra', 'cammini'], ['Destra', 'guardi'], ['Riquadro arma', 'cambi arma'], ['Afferra', 'prendi, agguanti']] : [['WASD', 'cammini'], ['Clic', 'meni o spari'], ['Q', 'pari o miri'], ['F', 'calcio'], ['Spazio', 'salti'], ['E', 'afferri, usi'], ['G', 'cambi arma'], ['R', 'ricarichi'], ['1-6', 'vizi'], ['B', 'arredi']]).map(([a, b]) => `<span><kbd>${a}</kbd>${b}</span>`).join('')}</div></section></div>`);
  su('#ri', riprendi); su('#rc', () => (arcade ? iniziaArcade(arc.luogo) : giorno ? (v.cella ? riprendi() : (schermo(''), vai('casa'))) : rifai())); su('#es', () => { prepara('casa', 'titolo'); titolo(); }); const val = () => { for (const [k, t] of [['#au', salvo.muto ? 'Spento' : 'Acceso'], ['#vo', salvo.voci ? 'Accese' : 'Spente'], ['#di', arcade ? 'Arcade' : DIFFICOLTA[salvo.diff].nome], ['#sg', salvo.sangue ? 'Acceso' : 'Spento'], ['#la', salvo.lampi ? 'Pieni' : 'Ridotti'], ['#se', `×${salvo.sens}`]]) scr.querySelector(k + ' em')!.textContent = t; }; val(); su('#tu', scheda); su('#vo', () => { salvo.voci = voci.accese = !salvo.voci; if (!salvo.voci) taci(); salva(); val(); }); su('#di', () => { if (arcade) return; salvo.diff = dopoDifficolta(salvo.diff); DURO.vita = DIFFICOLTA[salvo.diff].vita; salva(); val(); }); su('#au', () => { salvo.muto = !salvo.muto; zitto(salvo.muto); salva(); val(); }); su('#sg', () => { salvo.sangue = !salvo.sangue; sangue.pieno = salvo.sangue; salva(); val(); }); su('#la', () => { salvo.lampi = !salvo.lampi; salva(); val(); }); su('#se', () => { salvo.sens = salvo.sens >= 1.75 ? 0.5 : salvo.sens + 0.25; salva(); val(); });
}
function riprendi() { schermo(''); fase = 'gioco'; blocca(); }
const euro = (n: number) => n.toLocaleString('it-IT') + ' €';
const tessere = (l: [string | number, string][]) => `<div class="tessere">${l.map(([a, b], i) => `<span style="--i:${i}"><b>${a}</b>${b}</span>`).join('')}</div>`;
const conti = () => tessere([[euro(casa.danni), 'di danni'], [cose.pezzi, cose.pezzi === 1 ? 'arto staccato' : 'arti staccati'], [cose.spari, cose.spari === 1 ? 'colpo sparato' : 'colpi sparati'], [cose.pugni + cose.cazzotti, 'botte date'], [cose.lanciati, 'cose lanciate'], [cose.vizi, 'vizi presi']]);
/** Il timbro sul foglio: come te la sei cavata, detto in una parola. */
const timbro = () => `<div class="timbro">${cose.pezzi >= 4 ? 'Macellaio' : cose.spari >= 18 ? 'Pistolero' : cose.lanciati >= 5 ? 'Traslocatore' : casa.danni >= 450 ? 'Demolitore' : cose.vizi >= 5 ? 'Vizioso' : vita > maxVita * 0.75 ? 'Intoccabile' : 'Vivo per miracolo'}</div>`;
function rifai() { const n = notte; schermo(''); prepara('casa', 'notte'); notte = n; cartello('Ore 3:00', notte.titolo, notte.sotto); }
/** Fine della notte: prima si rivede il colpo più bello, poi i conti. */
function vinta() { suono.vinto(); musica(true, 0); ovatta(0); document.exitPointerLock?.(); para(false); tasti.clear(); $('#hud').hidden = true; for (const c of casa.cose) if (c.valore) cose.soldi += c.valore; if (moviola.pronta) { fase = 'replay'; tRep = 0; $('#replay').hidden = false; $('#replay b').textContent = moviola.titolo; } else mattina(true); }
let tRep = 0; function fineReplay() { if (fase !== 'replay') return; $('#replay').hidden = true; mattina(true); }
$('#replay').addEventListener('click', fineReplay);
function mattina(vinto: boolean) {
  fase = vinto ? 'vinta' : 'persa'; const p = vinto ? paga(notte, v.notte) : -Math.min(80, Math.round(v.soldi * 0.2)), rac = vinto ? cose.soldi : 0; v.soldi = Math.max(0, v.soldi + p + rac); v.ultimo = notte.id; if (vinto) v.notte++; if (notte.chi && vinto) for (const c of notte.chi) v.rancori[c] = Math.max(1, (v.rancori[c] ?? 0) - 3);
  v.trappole = casa.trappole.map((t) => ({ id: t.id, x: t.x, z: t.z })); v.giorno++; v.ora = vinto ? 9 : 11; for (const k in v.rancori) if ((v.rancori[k] -= SBOLLE) <= 0) delete v.rancori[k]; for (const k in v.stesi) if (v.stesi[k] < v.giorno - 1) delete v.stesi[k];
  v.pancia = 0; v.fatto = {}; v.ricercato = Math.max(0, v.ricercato - 1.5); const le = v.arredo.find((x) => x.m === 'letto'); if (le) le.rotto = false; v.vitaOra = vinto ? vitaPiena() : 55; const rotti = v.arredo.filter((x) => x.rotto).length, r = riparazione(v.arredo), t = vinto && (v.notte < 10 || v.notte % 3 === 0) ? treVizi() : []; salva();
  const via = () => { botta = 0; effetti.clear(); mix = miscela(ha); carica = 0.35; schermo(''); prepara('casa', 'giorno'); cartello(`Giorno ${v.giorno}`, v.postumi ? 'I postumi' : vinto ? 'Buongiorno' : 'Che botta', v.postumi ? 'Ieri hai esagerato. Un caffè li manda via.' : r ? `${rotti} ${rotti === 1 ? 'mobile rotto' : 'mobili rotti'} da sistemare.` : 'La casa è intera. Per ora.'); };
  schermo(`<div class="pagina centro esito"><h2>${vinto ? 'È l\u2019alba' : 'Steso'}</h2>${vinto ? timbro() : ''}<p>${vinto ? `${p + rac} € guadagnati: ${p} per la notte, ${rac} raccolti da terra.` : `Ti svegli sul pavimento. Si sono portati via ${-p} €.`}</p>${conti()}${t.length ? `<p>Scegli un vizio da tenerti.</p><div class="carte">${t.map((x, i) => `<button class="carta" id="v${i}"><b>${x.nome}</b><span>${x.testo}</span></button>`).join('')}</div>` : `<div class="azioni"><button class="btn primo" id="ok">${vinto ? 'Vai al giorno dopo' : 'Rialzati'}</button></div>`}</div>`);
  t.forEach((x, i) => su('#v' + i, () => { v.vizi.push(x.id); if (x.id === 'cuore') v.vitaOra += 25; salva(); via(); })); su('#ok', via);
}
function muoio() { if (!arcade && !v.fatto.duro && lavoro?.id !== 'sfida' && sai().includes('duro')) { v.fatto.duro = 1; vita = 35; scudo = 1.6; carica = 1; lampo = 1; aber = 1; trema(1); suono.coro(); suono.cazzotto(); casa.onda(io, 4, 6, 0.8, 0); rallenta(1); for (const n of nemici) if (n.ostile && n.inPiedi && n.pos.distanceTo(io) < 3) n.stordisci(1.2); avviso('Duro a morire', 'Oggi è l\u2019ultima'); return; } if (sella) scendi(); if (occupato) finitoOccupato(); vita = 0; morteT = 0.001; rallenta(1.6); suono.perso(); if (presa) molla(V()); if (stretta) molla2(); mollaPiede(); mani.via = true; para(false); }
function persa() {
  document.exitPointerLock?.(); $('#hud').hidden = true; if (arcade) { fase = 'persa'; return persaArcade(); } if (!giorno) return mattina(false); if (lavoro?.id === 'sfida') { const q = lavoro; lavoro = null; ridai(q); v.vitaOra = 40; v.ora = Math.min(23, v.ora + 1); fase = 'persa'; salva(); schermo(`<div class="pagina centro"><h2>Al tappeto</h2><p>${q.s.nome} ti ha steso. Hai perso ${q.punt} €.</p><div class="azioni"><button class="btn primo" id="ri">Rialzati</button></div></div>`); su('#ri', () => { schermo(''); vai('palestra'); }); return; }
  if (v.cella || ((ultimoCattivo?.guardia || ultimoCattivo?.tipo === 'maresciallo') && stelle(v.ricercato) >= 2)) { fase = 'persa'; v.vitaOra = 50; botta = 0; return arrestato(); } if (lavoro?.id === 'porta') lavoro = null;
  fase = 'persa'; const legge = ultimoCattivo?.chi === 'bruni', m = Math.min(v.soldi, legge ? 50 : Math.round(v.soldi * 0.1)); v.soldi -= m; v.ora = Math.min(23, v.ora + 2); v.vitaOra = 45; botta = 0; for (const k in v.rancori) v.rancori[k] = Math.max(0.5, v.rancori[k] - 0.8); salva();
  schermo(`<div class="pagina centro"><h2>${legge ? 'Multa' : 'Steso'}</h2><p>${legge ? `Il Maresciallo ti ha riportato a casa di peso. ${m} € di multa.` : `Ti hanno riportato a casa a spalla. Mancano ${m} € dal portafoglio.`}</p><div class="azioni"><button class="btn primo" id="ri">Rialzati</button></div></div>`); su('#ri', () => { schermo(''); vai('casa'); });
}

// ---------- il giorno: gente, porte, negozi ----------
const eSera = () => v.ora >= 18;
const POSTO_BANCO: Partial<Record<Posto, [number, number]>> = { pub: [6.4, -1], ristorante: [6.45, -1.9], alimentari: [6.2, -0.7], mobili: [6.4, 0.1], paese: [14.6, -13], palestra: [7, 0.1], discoteca: [6.5, -1], cella: [-2.4, -4.2] };
const IN_GIRO: Partial<Record<Posto, [number, number][]>> = { pub: [[-1.6, 1.6], [3.3, 1.6], [-5.6, -3.6]], ristorante: [[0.4, 0.4], [-4.4, 0.8], [-0.5, -3.4]], cinema: [[4.2, 1.5], [3.4, -2.6]], paese: [[89, 72], [80, 82], [98, 96], [76, 94], [66, 74], [110, 82], [104, 70], [56, 62], [124, 80], [72, 104], [40, 34], [20, 12], [50, 50], [132, 92], [-20, -28], [-60, -60], [-96, -92], [-110, -118], [30, 66]],
  palestra: [[-1.2, 0.6], [-1.8, -0.8], [3.2, 2.4]], discoteca: [[-3, -1], [0, 0.6], [-1.6, 1.8], [3.6, -1.8], [-4, 1.2]], cella: [[-5.6, 2.4]] };
function popola() {
  let k = 0; for (const p of PAESANI) {
    if (v.banda.includes(p.id) && !v.cella || p.dove[eSera() ? 1 : 0] !== dove || (v.stesi[p.id] ?? 0) >= v.giorno) continue; const b = p.banco ? POSTO_BANCO[dove] : null, l = IN_GIRO[dove] ?? [[0, 0]]; const [x, z] = b ?? libero(...l[k++ % l.length]); const r = v.rancori[p.id] ?? 0;
    const n = new Nemico('gente', g, x, z, 0, 1.25, '', 0, p.tipo, { look: vestitoFisso(p.nome, p.tipo, r >= 2), chi: p.id, casaMia: [x, z, p.id === 'smilzo' ? Math.PI : p.id === 'cesira' ? 0 : b ? -Math.PI / 2 : Math.random() * 6] }); n.corpo.radice.visible = true; nemici.push(n);
    if (umore(r) === 'nemico' && (p.car === 'rissoso' || p.car === 'legge')) poi.push({ t: 2, f: () => { if (n.vivo && !n.ostile) { n.arrabbia(); avviso(p.nome, frase(p, r)); suono.ruggito(); } } });
  }
}
/** Hai menato qualcuno: se lo ricorda lui, e un po' anche chi guardava. */
function offeso(n: Nemico) {
  if (n.alleato) return; const p = paesano(n.chi!), prima = v.rancori[n.chi!] ?? 0, nuovo = !n.ostile && n.fuga <= 0; if (!giorno) return; v.rancori[n.chi!] = Math.min(RANCORE_MAX, prima + (nuovo ? 1.2 : 0.3));
  if (nuovo) { for (const m of nemici) if (m !== n && m.chi && m.vivo && !m.ostile && !m.alleato && m.pos.distanceTo(n.pos) < 11) { const q = paesano(m.chi); v.rancori[m.chi] = Math.min(RANCORE_MAX, (v.rancori[m.chi] ?? 0) + 0.35); if (q.car === 'legge' || (q.car === 'rissoso' && dove !== 'paese') || v.rancori[m.chi] >= 4) poi.push({ t: 0.7 + Math.random(), f: () => { if (!m.ostile && m.vivo) { m.arrabbia(); avviso(q.nome, q.car === 'legge' ? 'Fermo lì!' : 'Ehi! Lascialo stare!'); } } }); else m.scappa(8); } }
  if (nuovo) { delete v.stima[n.chi!]; reato(REATI.menato); amici(n); }
  if (reagisce(p, prima)) { if (!n.ostile) avviso(p.nome, prima >= 1 ? 'Ancora tu?!' : 'Ma sei scemo?!'); n.arrabbia(); } else n.scappa(9);
}
/** Ogni tanto chi meni ha gli amici: si alzano quelli intorno e altri arrivano di corsa da fuori. */
let calme = 0, loro = false; // `loro`: la porta l'hanno sfondata gli amici, non è colpa tua
function amici(n: Nemico) {
  if (dove === 'casa' || lavoro?.id === 'sfida' || nemici.filter((m) => m !== n && m.vivo && m.ostile).length > 1) return; const quanti = spalleggiato(calme); if (!quanti) { calme++; return; } calme = 0;
  poi.push({ t: 1.5, f: () => {
    if (fase !== 'gioco' || vita <= 0) return; const qui = nemici.filter((m) => m !== n && m.chi && m.vivo && !m.ostile && !m.alleato && !['fifone', 'legge'].includes(paesano(m.chi).car) && !paesano(m.chi).banco && m.pos.distanceTo(io) < 14).slice(0, Math.min(2, quanti - 1));
    qui.forEach((m, i) => poi.push({ t: 0.2 + i * 0.35, f: () => { if (m.vivo) m.arrabbia(); } })); const tipi: IdTipo[] = dove === 'pub' || dove === 'ristorante' || dove === 'cinema' ? luogo(dove).gente : ['cliente', 'motociclista', 'ubriaco', 'cliente'];
    for (let i = qui.length; i < quanti; i++) poi.push({ t: 0.5 + (i - qui.length) * 0.6, f: () => arrivaAmico(tipi[(Math.random() * tipi.length) | 0]) }); if (v.scagnozzi >= PER_CAPO) poi.push({ t: 6, f: arrivaCapo });
    avviso(n.chi && n.vivo ? `${paesano(n.chi).nome} ha gli amici` : 'Aveva gli amici', `Ti saltano addosso in ${quanti}`); suono.ruggito(); suono.coro(); trema(0.45); aber = 1;
  } });
}
function arrivaAmico(t: IdTipo): Nemico | undefined {
  if (vita <= 0) return; let x = -LX - 1.4, z = (Math.random() - 0.5) * 0.4; const fuori = dove === 'paese';
  if (fuori) {
    // sbucano dai vicoli: a qualche metro di strada, meglio se da dietro un angolo
    const av = guarda().setY(0).normalize(), rete = casa.rete!, posti = casa.passi.map(([a, b]) => ({ a, b, d: V(a - io.x, 0, b - io.z) })).filter((q) => q.d.length() < 34 && q.d.length() > 7).map((q) => ({ ...q, m: rete.strada(q.a, q.b, io.x, io.z) })).filter((q) => q.m < 46).map((q) => ({ ...q, k: q.m + (rete.vede(q.a, q.b, io.x, io.z) ? (q.d.normalize().dot(av) > 0.5 ? 25 : 8) : 0) + Math.random() * 9 })).sort((a, b) => a.k - b.k);
    if (!posti.length) return; [x, z] = libero(posti[0].a, posti[0].b);
  } else if (casa.porta?.viva) { loro = true; casa.rompi(casa.porta, V(1, 0, 0), 8); loro = false; trema(0.5); suono.schianto(); }
  const n = new Nemico('gente', g, x, z, 0, 0.9, 'porta', 0, t); if (fuori) { n.corpo.radice.visible = true; n.stato = 'insegue'; } nemici.push(n); return n;
}
function steso(n: Nemico) { if (!giorno) return; const p = paesano(n.chi!); reato(p.car === 'legge' ? REATI.steso * 1.5 : REATI.steso); if (lavoro?.id === 'debito' && lavoro.chi === p.id && !lavoro.presi) { lavoro.presi = true; poi.push({ t: 1.2, f: () => avviso('Credito recuperato', 'Riporta i soldi allo Smilzo') }); } v.rancori[p.id] = Math.min(RANCORE_MAX, (v.rancori[p.id] ?? 0) + 1.5); v.stesi[p.id] = v.giorno; const c = n.centro(); casa.soldi(3 + ((Math.random() * 9) | 0), c.x, 1, c.z); avviso(p.nome, 'Domani se lo ricorda'); }
interface Azione { testo: string; breve: string; fai: () => void }
let az: Azione | null = null;
function azione(): Azione | null {
  if (arr || presa || cine || trascino || occupato || vita <= 0 || fase !== 'gioco') return null; if (lavoro?.id === 'sfida') return null; if (sella) return { testo: 'Scendi dal motorino', breve: 'Scendi', fai: scendi }; if (!giorno) { const n = finibile(); return n ? { testo: 'Mossa finale', breve: 'Finiscilo', fai: () => finisci(n) } : null; } if (!mani.libera || stretta) return null;
  const f = finibile(); if (f) return { testo: 'Mossa finale', breve: 'Finiscilo', fai: () => finisci(f) }; const av = V(-Math.sin(yaw), 0, -Math.cos(yaw)), verso = (x: number, z: number) => { const d = V(x - io.x, 0, z - io.z), l = d.length(); return { l, a: l < 0.6 ? 1 : d.normalize().dot(av) }; };
  let m: Nemico | null = null, b = 9; for (const n of nemici) { if (!n.chi || !n.vivo || n.ostile || n.stato !== 'calmo') continue; const { l, a } = verso(n.pos.x, n.pos.z); if (a > 0.82 && l < (paesano(n.chi).banco ? 3.3 : 2.4) && l < b) { b = l; m = n; } }
  if (m) { const n = m, p = paesano(n.chi!); return { testo: p.banco ? `Compra da ${p.nome}` : `Parla con ${p.nome}`, breve: p.banco ? 'Compra' : 'Parla', fai: () => parla(n, p) }; }
  if (v.cella && casa.grata?.viva) { const q = verso(3, -3.1); return q.l < 2.2 && q.a > 0.5 ? { testo: 'Chiama l\u2019appuntato', breve: 'Chiama', fai: parlaCella } : null; }
  if (motoV && v.moto) { const q = verso(v.moto.x, v.moto.z); if (q.l < 1.9 && (q.a > 0.3 || q.l < 1)) return { testo: 'Sali sul motorino', breve: 'Sali', fai: sali }; }
  const pace = !nemici.some((n) => n.ostile && n.vivo); if (pace && dove === 'palestra' && (v.fatto.pesi ?? 0) < FIATO && casa.cose.some((c) => { if (c.nome !== 'panca' && c.nome !== 'manubrio') return false; const t = c.corpo.translation(), q = verso(t.x, t.z); return q.l < 1.9 && q.a > 0.55; })) return { testo: 'Allenati coi pesi', breve: 'Allenati', fai: allena };
  if (pace && dove === 'discoteca' && (v.fatto.ballo ?? 0) < 2 && Math.abs(io.x + 1.4) < 3.2 && Math.abs(io.z) < 3.2) return { testo: 'Balla', breve: 'Balla', fai: balla };
  for (const p of casa.porte) { const { l } = verso(p.x, p.z); if (l < 1.9 && av.x * p.nx + av.z * p.nz < -0.35) return { testo: dove === 'paese' ? `Entra: ${NOMI[p.a]}` : 'Esci in paese', breve: dove === 'paese' ? 'Entra' : 'Esci', fai: () => { if (v.cella) { v.cella = false; if (evaso) reato(0.3); } if (nemici.some((n) => n.ostile && n.vivo)) avviso('Te la sei data a gambe', 'Se lo ricorderanno'); vai(p.a); } }; }
  if (dove === 'casa') { const vicino = (k: string) => casa.cose.some((c) => { if (c.nome !== k) return false; const t = c.corpo.translation(), q = verso(t.x, t.z); return q.l < 2.1 && q.a > 0.45; }); if (vicino('letto')) return { testo: 'Vai a dormire', breve: 'Dormi', fai: vaiADormire }; if (vicino('frigorifero') || vicino('frigo')) return { testo: 'Apri il frigo', breve: 'Frigo', fai: apriFrigo }; }
  return null;
}
/** Si cambia posto con una dissolvenza veloce. */
let velo = 0; function vai(a: Posto) { const da = dove; if (lavoro?.id === 'sfida') { ridai(lavoro); lavoro = null; } v.vitaOra = Math.max(5, vita > 0 ? vita : v.vitaOra); v.ora = Math.min(23.9, v.ora + 0.08); suono.legno(0.5); salva(); prepara(a, 'giorno', da); velo = 1; fase = 'gioco'; $('#hud').hidden = false; musica(true, 0); aiutoFatto('esci'); if (v.giorno === 1) aiuti = a === 'paese' ? ['gira'] : a === 'casa' ? ['dormi'] : a === 'pub' ? ['bar'] : []; blocca(); }
function pannello(html: string) { fase = 'pannello'; para(false); tasti.clear(); premuto = false; leva.set(0, 0, 0); document.exitPointerLock?.(); $('#hud').hidden = true; schermo(html); su('#chiudi', chiudi); }
const segniMappa = () => nemici.filter((n) => n.vivo && !n.sparito && (n.ostile || n.alleato || (n.chi && (paesano(n.chi).banco || cercato(n.chi))))).map((n) => ({ x: n.pos.x, z: n.pos.z, c: n.ostile ? '#ff2a1a' : n.alleato ? '#5aff8a' : cercato(n.chi!) ? '#ff8a1a' : '#ffe04a', r: cercato(n.chi ?? '') ? 2.6 : undefined })).concat(v.moto && !sella ? [{ x: v.moto.x, z: v.moto.z, c: '#ff5ad0', r: undefined }] : []).concat(puntaPorta());
const cercato = (k: string) => lavoro?.id === 'debito' && lavoro.chi === k && !lavoro.presi;
function puntaPorta() { if (lavoro?.id !== 'debito' || lavoro.presi) return []; const d = paesano(lavoro.chi).dove[eSera() ? 1 : 0]; if (d === 'paese') return []; const [x, z] = soglia(d); return [{ x, z, c: '#ff8a1a', r: 2.6 }]; }
let tMappa = 0; function disegnaMappa(dt: number) { const c = $('#mappa'), si = dove === 'paese'; if (c.hidden === si) c.hidden = !si; if (!si || (tMappa -= dt) > 0) return; tMappa = 0.06; bussola(c.querySelector('canvas')!, io.x, io.z, yaw, segniMappa()); }
function apriMappa() { if (dove !== 'paese' || fase !== 'gioco') return; suono.clic(); pannello('<div class="pagina mappata"><h2>Tollo</h2><div class="cartina"></div><p class="fonte">Tocca la mappa per ingrandire o vedere tutto.<br>Mappa © OpenStreetMap contributors</p><div class="azioni"><button class="btn primo" id="chiudi">Torna in strada</button></div></div>'); const q = document.querySelector<HTMLElement>('.cartina')!; let vicino = Math.min(innerWidth, innerHeight) < 600; const disegna = () => q.replaceChildren(cartina(io.x, io.z, yaw, segniMappa(), vicino, Math.min(q.clientWidth, q.clientHeight * 1.31))); disegna(); q.onclick = () => { suono.clic(); vicino = !vicino; disegna(); }; }
function chiudi() { schermo(''); fase = 'gioco'; $('#hud').hidden = false; blocca(); }
const soldiVeri = () => `<em class="soldi">${euro(v.soldi)}</em>`;
function parla(n: Nemico, p: Paesano) {
  n.saluta(); const r = v.rancori[p.id] ?? 0; if (BANCHI[p.id] && r < 5) return apriBanco(p); if (r < 1) { if (p.id === 'cesira' && stelle(v.ricercato)) return mostraMulta(); return chiacchiera(n, p); } const c = Math.round(6 + r * 4);
  pannello(`<div class="pagina centro"><h2>${p.nome}</h2><p>«${frase(p, r)}»</p><div class="azioni"><button class="btn primo" id="pace" ${v.soldi < c ? 'disabled' : ''}>Chiedi scusa, ${c} €</button><button class="btn" id="chiudi">Lascia stare</button></div>${v.soldi < c ? '<p class="piccolo">Non hai abbastanza soldi per le scuse.</p>' : ''}</div>`);
  su('#pace', () => { v.soldi -= c; v.rancori[p.id] = Math.max(0, r - 3); if (v.rancori[p.id] < 1) delete v.rancori[p.id]; salva(); chiudi(); avviso(p.nome, r - 3 < 1 ? 'E va bene. Pace.' : 'Ci penserò.'); });
}
const testoMerce = (m: Merce): [string, string] => {
  switch (m.tipo) {
    case 'vizio': return [sostanza(m.id).nome, `${sostanza(m.id).effetto}. Ne hai ${v.tasche[m.id]}`]; case 'cibo': return [CIBI[m.id].nome, `Cura ${CIBI[m.id].vita}, più ${CIBI[m.id].pancia} vita stanotte`]; case 'arma': return [ARMI[m.id].nome, `Regge ${ARMI[m.id].colpi} colpi`]; case 'trappola': return [TRAPPOLE[m.id].nome, `${TRAPPOLE[m.id].testo}. Ne hai ${v.scorta[m.id] ?? 0}`];
    case 'mobile': return [MOBILI[m.id].nome, v.magazzino[m.id] ? `In magazzino: ${v.magazzino[m.id]}` : 'Lo metti dove vuoi']; case 'muro': return [MURI[m.id].nome, v.pelli.includes(m.id) ? 'Già tua: cambiala da Arreda' : 'Pareti']; case 'terra': return [TERRE[m.id].nome, v.pelli.includes(m.id) ? 'Già tuo: cambialo da Arreda' : 'Pavimento'];
    case 'ferro': return [FERRI[m.id].nome, possiede(v.ferri, m.id) ? 'Ce l\u2019hai già' : FERRI[m.id].testo]; case 'colpi': return [`${FERRI[m.id].scatola} colpi, ${FERRI[m.id].nome.toLowerCase()}`, possiede(v.ferri, m.id) ? `Ne hai ${v.ferri.riserva[m.id]} di scorta` : 'Ti manca l\u2019arma'];
    case 'bevi': return [BIBITE[m.id].nome, m.id === 'caffe' ? 'Manda via la botta e i postumi' : 'La bottiglia vuota resta a te'];
  }
};
const figura = (m: Merce) => { const c = m.tipo === 'muro' ? MURI[m.id] : m.tipo === 'terra' ? TERRE[m.id] : null; if (c) return `<i class="tinta ${m.tipo}"></i>`; const s = m.tipo === 'vizio' ? icone[m.id] : m.tipo === 'colpi' ? foto('munizioni') : m.tipo === 'trappola' ? foto({ olio: 'bottiglia', tagliola: 'pentola', lampadario: 'lampada', assi: 'cassetta' }[m.id]) : m.tipo === 'bevi' ? foto(m.id === 'caffe' ? 'moka' : m.id === 'birra' ? 'birra' : 'whisky') : foto(m.id); return s ? `<img src="${s}" alt="">` : '<i></i>'; };
function apriBanco(p: Paesano) {
  const b = BANCHI[p.id], ex = extra(p.id), r = v.rancori[p.id] ?? 0, k = ricarico(r), detto = r >= 1 ? frase(p, r) : b.titolo;
  const disegna = () => {
    const y = scr.querySelector('.lista')?.scrollTop ?? 0;
    pannello(`<div class="pagina negozio"><header><div><h2>${p.nome}</h2><p>«${detto}»${k > 1 ? ' Ti fa pagare di più.' : ''}</p></div>${soldiVeri()}<button class="btn" id="chiudi">Esci</button></header><div class="lista">${ex.map((x, i) => `<button class="voce lavoro" id="x${i}" ${x.no ? 'disabled' : ''}>${x.foto ? `<img src="${foto(x.foto)}" alt="">` : '<i></i>'}<span><b>${x.nome}</b>${x.testo}</span><em>${x.prezzo}</em></button>`).join('')}${b.merce.map((m, i) => { const [a, t] = testoMerce(m), c = Math.ceil(prezzo(m) * k), mio = (m.tipo === 'muro' || m.tipo === 'terra') && v.pelli.includes(m.id) || m.tipo === 'ferro' && possiede(v.ferri, m.id); return `<button class="voce" id="m${i}" ${mio || c > v.soldi ? 'disabled' : ''}>${figura(m)}<span><b>${a}</b>${t}</span><em>${mio ? 'Tuo' : c + ' €'}</em></button>`; }).join('')}</div></div>`);
    scr.querySelector('.lista')!.scrollTop = y; ex.forEach((x, i) => su('#x' + i, x.fai)); b.merce.forEach((m, i) => su('#m' + i, () => { const c = Math.ceil(prezzo(m) * k); if (c > v.soldi) return; v.soldi -= c; suono.prendi(); compra(m); salva(); if (fase === 'pannello') disegna(); }));
  }; disegna(); suono.gemito(230);
}
function compra(m: Merce) {
  switch (m.tipo) {
    case 'vizio': v.tasche[m.id]++; disegnaVizi(); break; case 'trappola': v.scorta[m.id] = (v.scorta[m.id] ?? 0) + 1; break; case 'mobile': v.magazzino[m.id] = (v.magazzino[m.id] ?? 0) + 1; break;
    case 'ferro': trova(fond, m.id); break; case 'colpi': fond.riserva[m.id] += FERRI[m.id].scatola; break;
    case 'arma': if (ferro) cambia(null); if (arma) fuoriArma(V(0, 0.4, 0)); impugna(m.id); break; case 'muro': v.pelli.push(m.id); v.muri = m.id; break; case 'terra': v.pelli.push(m.id); v.terra = m.id; break;
    case 'cibo': if (dove === 'alimentari') v.frigo[m.id] = (v.frigo[m.id] ?? 0) + 1; else { chiudi(); mani.usa(m.id); } break;
    case 'bevi': chiudi(); aiutoFatto('bar'); if (arma && m.id !== 'caffe') fuoriArma(V(0, 0.4, 0)); bibita = m.id; mani.usa(m.id === 'birra' ? 'birra' : m.id === 'caffe' ? 'moka' : 'whisky'); break;
  }
}
function apriFrigo() {
  const l = (Object.keys(v.frigo) as IdCibo[]).filter((k) => v.frigo[k]); pannello(`<div class="pagina negozio"><header><div><h2>Frigo</h2><p>${l.length ? 'Mangia prima di dormire: di notte hai più vita.' : 'Vuoto. Gli alimentari sono in piazza.'}</p></div><button class="btn" id="chiudi">Chiudi</button></header><div class="lista">${l.map((k) => `<button class="voce" id="f-${k}"><img src="${foto(k)}" alt=""><span><b>${CIBI[k].nome}</b>Cura ${CIBI[k].vita}, più ${CIBI[k].pancia} vita stanotte</span><em>×${v.frigo[k]}</em></button>`).join('')}</div></div>`);
  for (const k of l) su('#f-' + k, () => { v.frigo[k]!--; salva(); chiudi(); mani.usa(k); });
}
function vaiADormire() {
  aiutoFatto('dormi'); const t = v.trappole.length, s = Object.values(v.scorta).reduce((a, b) => a + (b ?? 0), 0);
  pannello(`<div class="pagina centro"><h2>A letto?</h2><p>Alle tre ti svegli, e in casa c\u2019è qualcuno.</p>${tessere([[`+${v.pancia}`, 'vita dal cibo'], [t, t === 1 ? 'trappola pronta' : 'trappole pronte'], [possedute(v.ferri).reduce((a, i) => a + (v.ferri.dentro[i] ?? 0) + v.ferri.riserva[i], 0), 'colpi in tutto']])}${s ? `<p class="piccolo">Hai ancora ${s === 1 ? 'una trappola' : s + ' trappole'} da mettere: tocca Arreda.</p>` : ''}<div class="azioni"><button class="btn primo" id="do">Dormi</button>${eSera() ? '' : '<button class="btn" id="sera">Riposa fino a sera</button>'}<button class="btn" id="chiudi">Non ancora</button></div></div>`); su('#sera', () => { v.ora = 18.2; vita = Math.min(maxVita, vita + 40); v.vitaOra = vita; salva(); schermo(''); prepara('casa', 'giorno'); velo = 1; fase = 'gioco'; $('#hud').hidden = false; avviso('È sera', 'Il cimitero e il bosco si svegliano'); blocca(); }); su('#do', () => { v.vitaOra = vita; salva(); inizia(); });
}

// ---------- crescere ----------
const liv = (s: Stat) => (arcade ? 0 : livello(v.corpo[s])), sai = (): IdMossa[] => (arcade ? [] : impara(v.corpo));
const vitaPiena = () => 100 + 25 * conta(vizi, 'cuore') + molt.vita(liv('resistenza'));
function cresce(s: Stat, q: number) {
  if (arcade || fase === 'titolo') return; const a = liv(s), prima = sai(); v.corpo[s] += q; const b = liv(s); if (b === a) return; if (s === 'resistenza') { maxVita += molt.vita(b) - molt.vita(a); vita = Math.min(maxVita, vita + 10); }
  const m = IMPARA.find((x) => sai().includes(x.id) && !prima.includes(x.id)); suono.carica(); lampo = Math.max(lampo, 0.4); fx.schegge(occhi.clone().addScaledVector(guarda(), 1), 26, 0xffd860, { luce: true, v: 2.4, s: 0.025, su: 1, vita: 0.8 }); poi.push({ t: 0.9, f: () => avviso(m ? `Hai imparato: ${m.nome}` : `${STAT[s].nome} ${b}`, m ? m.testo : `Ora ${STAT[s].testo}`) }); salva();
}
// ---------- la legge ----------
let tLegge = 0, evaso = false, colpiGrata = 0;
function reato(k: number) {
  if (!giorno || dove === 'casa' || lavoro?.id === 'sfida') return; const a = stelle(v.ricercato); v.ricercato = Math.min(5.4, v.ricercato + k); const b = stelle(v.ricercato); if (b > a) { suono.sirena(); tLegge = Math.max(tLegge, 5); poi.push({ t: 1.2, f: () => avviso('Ricercato', ['', 'Il Maresciallo ha preso nota', 'Il Maresciallo ti sta cercando', 'Arrivano i rinforzi', 'Tutta la caserma ti cerca', 'Vivo o morto'][b]) }); }
}
function legge(dt: number) {
  const rissa0 = nemici.some((n) => n.ostile && n.vivo); v.ricercato = sbollisce(v.ricercato, dt, rissa0); const s = stelle(v.ricercato); if (!s || dove === 'casa' || v.cella || lavoro?.id === 'sfida' || vita <= 0) return; if ((tLegge -= dt) > 0) return;
  const loro0 = nemici.filter((n) => n.guardia && n.vivo).length;
  if (rissa0) { if (s >= 3 && loro0 < guardie(v.ricercato)) { tLegge = 20; chiamaGuardie(guardie(v.ricercato) - loro0); } else tLegge = 3; return; }
  if (sella && sella.v > 3) { tLegge = 2; return; } if (sella) scendi(); tLegge = 25; mostraMulta();
}
function chiamaGuardie(n: number) { suono.sirena(); avviso('Carabinieri', n > 1 ? `Ne arrivano ${n}` : 'Ne arriva uno'); for (let i = 0; i < n; i++) poi.push({ t: 0.6 + i * 0.8, f: () => { const g0 = arrivaAmico('maresciallo'); if (g0) { g0.guardia = true; if (!i) grida.legge(0.7); } } }); }
function mostraMulta() {
  const c = multa(v.ricercato), s = stelle(v.ricercato); grida.legge(0.7); suono.sirena();
  pannello(`<div class="pagina centro"><h2>Fermo lì!</h2><p>«${s > 2 ? 'Stavolta l\u2019hai fatta grossa. O paghi, o vieni con noi.' : 'Mi risulta che hai menato della gente. Sono ' + c + ' € di multa.'}»</p><div class="azioni"><button class="btn primo" id="paga" ${v.soldi < c ? 'disabled' : ''}>Paga ${c} €</button><button class="btn" id="arr">Fatti arrestare</button><button class="btn" id="scap">Scappa</button></div>${v.soldi < c ? '<p class="piccolo">Non hai abbastanza soldi per la multa.</p>' : ''}</div>`);
  su('#paga', () => { v.soldi -= c; v.ricercato = 0; salva(); chiudi(); avviso('Pulito', 'Per oggi non ti cerca più nessuno'); }); su('#arr', arrestato); su('#scap', () => { chiudi(); reato(REATI.legge); chiamaGuardie(guardie(v.ricercato)); });
}
function arrestato() { v.cella = true; v.vitaOra = Math.max(50, v.vitaOra); lavoro = null; v.arma = arma && !arma.def ? { id: arma.id, colpi: arma.colpi } : v.arma; entraCella(); cartello('Arrestato', 'In cella', 'Ti hanno tolto le armi. Le mani no.'); }
function entraCella() { colpiGrata = 0; evaso = false; schermo(''); prepara('cella', 'giorno'); velo = 1; aiuti = []; salva(); }
function parlaCella() {
  const c = Math.max(40, Math.round(multa(v.ricercato) * 1.4));
  pannello(`<div class="pagina centro"><h2>In cella</h2><p>«Buono lì dentro. Se paghi la cauzione esci, sennò ti fai la notte.»</p><div class="azioni"><button class="btn primo" id="cau" ${v.soldi < c ? 'disabled' : ''}>Cauzione, ${c} €</button><button class="btn" id="sco">Sconta la pena</button><button class="btn" id="chiudi">Resta qui</button></div><p class="piccolo">Oppure prendi a calci le sbarre finché cedono.</p></div>`);
  su('#cau', () => { v.soldi -= c; v.ricercato = 0; chiudi(); if (casa.grata?.viva) casa.togli(casa.grata); casa.grata = undefined; suono.scatto(1); avviso('Sei libero', 'Le armi te le ridanno alla porta'); evaso = false; salva(); });
  su('#sco', () => { v.ricercato = 0; v.cella = false; v.soldi = Math.round(v.soldi * 0.9); v.fatto = {}; v.giorno++; v.ora = 9; v.vitaOra = 100; for (const k in v.rancori) if ((v.rancori[k] -= SBOLLE) <= 0) delete v.rancori[k]; schermo(''); prepara('casa', 'giorno'); salva(); cartello(`Giorno ${v.giorno}`, 'Fuori', 'Hai scontato la pena. Mancano un po\u2019 di soldi dal portafoglio.'); });
}
/** Un colpo alle sbarre: alla lunga cedono, e scatta l'allarme. */
function menaGrata(p: T.Vector3, k: number) {
  const c = casa.grata!; colpiGrata += k; suono.contro(); trema(0.35); mani.rimbalza(1); fx.schegge(p, 14, 0xffd890, { luce: true, v: 4, s: 0.025, vita: 0.4 }); c.vista.rotation.z = Math.sin(colpiGrata * 7) * 0.02 * Math.min(1, colpiGrata / 8); if (colpiGrata < 12) { if (colpiGrata >= 6 && colpiGrata - k < 6) avviso('Cedono!', 'Ancora un po\u2019'); return; }
  casa.rompi(c, V(-1, 0, 0), 7); casa.grata = undefined; evaso = true; v.ricercato = Math.max(3.2, v.ricercato); suono.schianto(); suono.sirena(); trema(0.9); lento(0.5, 0.35); fx.fumo(p, 12, 0x8a8a90, { r: 0.5, v: 2 }); avviso('Evasione!', 'Fatti strada fino alla porta'); cresce('forza', 20);
  for (const n of nemici) if (n.chi && paesano(n.chi).car === 'legge') { n.arrabbia(); n.guardia = true; } poi.push({ t: 3.5, f: () => chiamaGuardie(2) });
}
// ---------- la tua banda ----------
let tBanda = 0;
const compagni = () => nemici.filter((n) => n.alleato && n.vivo && !n.sparito);
function arruola(n: Nemico) { n.alleato = true; n.ostile = false; n.fuga = 0; n.scappa(0); }
function portaBanda() {
  if (!giorno || v.cella || lavoro?.id === 'sfida') return; v.banda = v.banda.filter((k) => PAESANI.some((p) => p.id === k)); v.banda.forEach((k, i) => { if ((v.stesi[k] ?? 0) >= v.giorno) return; const p = paesano(k), [x, z] = libero(io.x + Math.sin(yaw + i * 0.9 - 0.4) * 1.5, io.z + Math.cos(yaw + i * 0.9 - 0.4) * 1.5); const n = new Nemico('gente', g, x, z, 0, 1.5, '', 0, p.tipo, { look: vestitoFisso(p.nome, p.tipo, false), chi: p.id, casaMia: [x, z, yaw] }); n.corpo.radice.visible = true; arruola(n); nemici.push(n); });
}
/** Ogni tanto si decide chi mena chi: i tuoi prendono il più vicino, e chi li ha addosso risponde. */
function guidaBanda(dt: number) {
  if ((tBanda -= dt) > 0) return; tBanda = 0.35; const a = compagni(), ce = nemici.filter((n) => n.ostile && n.vivo && !n.sparito && n.ritardo <= 0); if (lavoro?.id === 'sfida') { a.forEach((n) => n.punta(null)); return; }
  const presi = new Map<Nemico, number>(); for (const n of a) { const t = ce.filter((m) => m.pos.distanceTo(io) < 15 && m.colpibile).map((m) => ({ m, k: m.pos.distanceTo(n.pos) + (presi.get(m) ?? 0) * 3 - (m === n.nemico ? 1 : 0) })).sort((x, y) => x.k - y.k)[0]?.m ?? null; if (t && !n.nemico && Math.random() < 0.6) grida.amico(tonoDi(paesano(n.chi!).nome)); n.punta(t); if (t) presi.set(t, (presi.get(t) ?? 0) + 1); if (n.pos.distanceTo(io) > 26 && !t && dove === 'paese') { const [x, z] = libero(io.x + Math.sin(yaw) * 3, io.z + Math.cos(yaw) * 3); n.caps.setTranslation({ x, y: 0.86 * n.corpo.t.s, z }, true); } }
  for (const m of ce) { if (stretta?.n === m) continue; if (m.nemico && (!m.nemico.vivo || m.nemico.pos.distanceTo(m.pos) > 6)) m.punta(null); const q = a.filter((n) => n.inPiedi).sort((x, y) => x.pos.distanceTo(m.pos) - y.pos.distanceTo(m.pos))[0]; if (!q) { m.punta(null); continue; } const dq = q.pos.distanceTo(m.pos), di0 = m.pos.distanceTo(io); if (!m.nemico && dq < 2.6 && dq < di0 && Math.random() < 0.5) m.punta(q); else if (m.nemico && di0 < 1.8 && Math.random() < 0.12) m.punta(null); }
}
function chiacchiera(n: Nemico, p: Paesano) {
  const s = v.stima[p.id] ?? 0, serve0 = bevute(p), amico = s >= serve0, mio = v.banda.includes(p.id), deb = lavoro?.id === 'debito' && lavoro.chi === p.id && !lavoro.presi ? lavoro : null; if (serve0 === Infinity && !deb) { avviso(p.nome, frase(p, 0)); suono.gemito(230); return; }
  const pieno = v.banda.length >= BANDA_MAX, voci0: string[] = []; if (deb) voci0.push('<button class="btn primo" id="min">Paga lo Smilzo</button>'); if (serve0 !== Infinity) voci0.push(amico ? mio ? '<button class="btn" id="via">Torna pure a casa</button>' : `<button class="btn ${deb ? '' : 'primo'}" id="vieni" ${pieno ? 'disabled' : ''}>Vieni con me</button>` : `<button class="btn ${deb ? '' : 'primo'}" id="offri" ${v.soldi < GIRO_PREZZO ? 'disabled' : ''}>Offri da bere, ${GIRO_PREZZO} €</button>`);
  pannello(`<div class="pagina centro"><h2>${p.nome}</h2><p>«${amico ? mio ? 'Dove si va?' : 'Se c\u2019è da menare, chiama.' : frase(p, 0)}»</p><div class="azioni">${voci0.join('')}<button class="btn" id="chiudi">Ciao</button></div>${amico ? pieno && !mio ? '<p class="piccolo">Ne puoi portare due alla volta.</p>' : '' : serve0 === Infinity ? '' : `<p class="piccolo">Bevute insieme: ${s} su ${serve0}. Poi mena con te.</p>`}</div>`);
  su('#offri', () => { v.soldi -= GIRO_PREZZO; v.stima[p.id] = s + 1; suono.gola(); salva(); chiudi(); avviso(p.nome, s + 1 >= serve0 ? 'Adesso siamo amici. Chiama quando vuoi.' : ['Grazie, ci voleva.', 'Alla tua!'][s % 2]); }); su('#vieni', () => { v.banda.push(p.id); arruola(n); salva(); chiudi(); suono.coro(); avviso(p.nome, 'Andiamo. Chi si mena?'); }); su('#via', () => { v.banda = v.banda.filter((k) => k !== p.id); n.alleato = false; n.punta(null); salva(); chiudi(); avviso(p.nome, 'Ci si vede.'); });
  su('#min', () => { chiudi(); if (Math.random() < paura(p, liv('forza'))) { deb!.presi = true; avviso(p.nome, `Va bene, va bene! Ecco ${deb!.somma} €.`); suono.prendi(); } else { avviso(p.nome, 'Dallo Smilzo? Non gli do niente!'); poi.push({ t: 0.6, f: () => { if (n.vivo) { if (p.car === 'fifone') n.scappa(12); else n.arrabbia(); } } }); } });
}
// ---------- capibanda ----------
function arrivaCapo() {
  const c = CAPI[v.capi % CAPI.length]; v.scagnozzi = 0; const n = arrivaAmico(c.tipo); if (!n) return; suono.ruggito(); suono.coro(); trema(0.8); aber = 1; musica(true, 1); avviso(TIPI[c.tipo].nome, c.grido); salva();
}
function capoSteso(n: Nemico) { const c = CAPI.find((x) => x.tipo === n.tipo); if (!c) return; v.capi++; const p = n.centro(); casa.crea(DEF[c.arma], p.x, 1.2, p.z, 0.4); for (let i = 0; i < 6; i++) casa.soldi(18 + ((Math.random() * 12) | 0), p.x + Math.random() - 0.5, 1.2, p.z + Math.random() - 0.5); rallenta(2); poi.push({ t: 1.4, f: () => avviso(ARMI[c.arma].nome, 'Il capo è a terra: prendigli l\u2019arma') }); cresce('forza', 25); salva(); }
// ---------- lavori ----------
type Lavoro = { id: 'porta'; onda: number; t: number } | { id: 'debito'; chi: string; somma: number; presi: boolean } | { id: 'sfida'; s: Sfida; punt: number; n: Nemico | null; t: number; via: { arma: { id: IdArma; colpi: number; def?: Def; posto?: PezzoCasa } | null; ferro: IdFerro | null } };
let lavoro: Lavoro | null = null, puntata = 0;
const testoLavoro = () => !lavoro ? '' : lavoro.id === 'porta' ? `Buttafuori: ondata ${Math.max(1, lavoro.onda)} di ${PORTA_ONDE.length}` : lavoro.id === 'debito' ? (lavoro.presi ? 'Riporta i soldi allo Smilzo' : `Debito: trova ${paesano(lavoro.chi).nome}, ${NOMI[paesano(lavoro.chi).dove[eSera() ? 1 : 0]]}`) : 'Stendi l\u2019avversario';
interface Extra { nome: string; testo: string; prezzo: string; fai: () => void; no?: boolean; foto?: string }
function extra(id: string): Extra[] {
  const l: Extra[] = [];
  if (id === 'gina' && !lavoro) l.push({ nome: 'Fai il buttafuori', testo: v.fatto.porta ? 'Per oggi basta, torna domani' : 'Tre ondate di ubriachi alla porta', prezzo: `+${PORTA_PAGA} €`, no: !!v.fatto.porta, foto: 'sgabello', fai: () => { v.fatto.porta = 1; lavoro = { id: 'porta', onda: 0, t: 0 }; salva(); chiudi(); avviso('Buttafuori', 'Tieni la porta. Chi entra storto, esce steso'); } });
  if (id === 'smilzo') { const q = lavoro?.id === 'debito' ? lavoro : null; if (q?.presi) { l.push({ nome: 'Dagli i suoi soldi', testo: `Ti tieni la tua parte su ${q.somma} €`, prezzo: `+${Math.round(q.somma * FETTA)} €`, foto: 'soldi', fai: () => { v.soldi += Math.round(q.somma * FETTA); lavoro = null; suono.prendi(); salva(); chiudi(); avviso('Lo Smilzo', 'Affare fatto. Torna quando vuoi.'); } }, { nome: 'Digli che non paga', testo: 'Tieni tutto. Se lo scopre, sono guai', prezzo: `+${q.somma} €`, foto: 'soldi', fai: () => { v.soldi += q.somma; lavoro = null; salva(); chiudi(); if (Math.random() < 0.55) { v.rancori.smilzo = Math.min(RANCORE_MAX, (v.rancori.smilzo ?? 0) + 3); avviso('Lo Smilzo', 'Mi prendi per scemo? Me la paghi.'); poi.push({ t: 1.5, f: () => { for (let i = 0; i < 3; i++) poi.push({ t: i * 0.7, f: () => arrivaAmico('motociclista') }); suono.ruggito(); } }); } else avviso('Lo Smilzo', 'Peccato. Sarà per la prossima.'); } }); }
    else if (!q) l.push({ nome: 'Recupera un credito', testo: (v.fatto.debito ?? 0) > 2 ? 'Per oggi basta, torna domani' : 'Uno gli deve dei soldi. Convincilo', prezzo: '40%', no: (v.fatto.debito ?? 0) > 2 || !!lavoro, foto: 'martello', fai: () => { const k = eSera() ? 1 : 0, c = PAESANI.filter((p) => !p.banco && p.car !== 'legge' && !v.banda.includes(p.id) && (v.stesi[p.id] ?? 0) < v.giorno); const p = c[(Math.random() * c.length) | 0]; v.fatto.debito = (v.fatto.debito ?? 0) + 1; lavoro = { id: 'debito', chi: p.id, somma: 80 + ((Math.random() * 13) | 0) * 10, presi: false }; salva(); chiudi(); avviso(p.nome, `Mi deve ${lavoro.somma} €. Sta qui: ${NOMI[p.dove[k]]}`); } }); }
  if (id === 'duilio' && !lavoro) l.push({ nome: 'Incontri clandestini', testo: 'Scommetti su di te e sali sul ring', prezzo: 'Scegli', foto: 'saccone', fai: menuSfide });
  if (id === 'ivo' && !v.moto) l.push({ nome: 'Motorino usato', testo: 'Lo trovi sotto casa tua. Investe benissimo', prezzo: '280 €', no: v.soldi < 280, foto: 'moto', fai: () => { v.soldi -= 280; const [x, z, r] = soglia('casa'); v.moto = { x: x + 1.7, z: z + 0.2, ry: r + 1.2 }; suono.vroom(0.8); salva(); chiudi(); avviso('Motorino', 'Ti aspetta sotto casa'); } });
  return l;
}
function menuSfide() {
  const p = PUNTATE[puntata % PUNTATE.length]; pannello(`<div class="pagina negozio"><header><div><h2>Sul ring</h2><p>Niente armi. Chi va giù perde la puntata.</p></div>${soldiVeri()}<button class="btn" id="pun">Punta ${p} €</button><button class="btn" id="chiudi">Esci</button></header><div class="lista">${SFIDE.map((s, i) => `<button class="voce" id="s${i}" ${v.soldi < p || (v.fatto.sfide ?? 0) > 3 ? 'disabled' : ''}><img src="${foto('saccone')}" alt=""><span><b>${s.nome}</b>${s.testo}</span><em>+${Math.round(p * s.quota)} €</em></button>`).join('')}</div>${(v.fatto.sfide ?? 0) > 3 ? '<p class="piccolo">Per oggi hai combattuto abbastanza.</p>' : ''}</div>`);
  su('#pun', () => { puntata++; menuSfide(); }); SFIDE.forEach((s, i) => su('#s' + i, () => sfida(s, p)));
}
function sfida(s: Sfida, punt: number) {
  chiudi(); v.soldi -= punt; v.fatto.sfide = (v.fatto.sfide ?? 0) + 1; salva(); const q: Extract<Lavoro, { id: 'sfida' }> = { id: 'sfida', s, punt, n: null, t: 0, via: { arma, ferro } }; lavoro = q; arma = null; ferro = null; mani.arma = null; mani.ferro = null; corpo.setTranslation({ x: 0.6, y: 0.9, z: 0 }, true); leggiCorpo(); yaw = Math.PI / 2; pitch = -0.05; velo = 0.8; carica = 0.3;
  const n = new Nemico('gente', g, -3, 0, 0, s.dur, '', 0, s.tipo, { casaMia: [-3, 0, Math.PI / 2] }); n.nome = s.nome; n.corpo.radice.visible = true; nemici.filter((m) => m.vivo && Math.abs(m.pos.x + 1.2) < 3.2 && Math.abs(m.pos.z) < 3.1).forEach((m, i) => { const px = -3.4 + (i % 5) * 1.1, pz = i % 2 ? 3.7 : -3.7; m.caps.setTranslation({ x: px, y: 0.86 * m.corpo.t.s, z: pz }, true); m.casaMia = [px, pz, pz > 0 ? Math.PI : 0]; }); nemici.push(n); q.n = n; musica(true, 1); ['Tre', 'Due', 'Uno'].forEach((t, i) => poi.push({ t: 0.5 + i * 0.8, f: () => { avviso(t, i ? '' : `${s.nome}, quota ${s.quota}`); suono.bussa(); } })); poi.push({ t: 2.9, f: () => { avviso('Mena!', ''); suono.contro(); suono.coro(); n.arrabbia(); } });
}
function ridai(q: Extract<Lavoro, { id: 'sfida' }>) { if (arma) fuoriArma(V(0, 0.4, 0)); arma = q.via.arma; ferro = q.via.ferro; mani.arma = ferro ? null : arma?.id ?? null; mani.ferro = ferro; const a = q.via.arma; if (ferro && a) { cintura = a; arma = null; } else if (a && !a.def) v.arma = { id: a.id, colpi: a.colpi }; }
function lavora(dt: number) {
  const q = lavoro; if (!q || vita <= 0) return; const ce = nemici.some((n) => n.ostile && n.vivo);
  if (q.id === 'porta') { if (dove !== 'pub') { lavoro = null; avviso('Buttafuori', 'Hai mollato la porta: niente paga'); return; } if (ce) return; if ((q.t += dt) < 2.2) return; if (q.onda >= PORTA_ONDE.length) { lavoro = null; v.soldi += PORTA_PAGA; salva(); suono.vinto(); avviso('Gina', `Bravo. Tieni, sono ${PORTA_PAGA} €.`); return; } const n = PORTA_ONDE[q.onda++], tipi: IdTipo[] = ['ubriaco', 'cliente', 'ubriaco', 'motociclista']; q.t = -n * 0.8 - 1; avviso(`Ondata ${q.onda}`, `Entrano in ${n}`); for (let i = 0; i < n; i++) poi.push({ t: 0.4 + i * 0.8, f: () => arrivaAmico(q.onda < 2 ? 'ubriaco' : tipi[(Math.random() * tipi.length) | 0]) }); }
  else if (q.id === 'sfida' && q.n && !q.n.vivo) { q.t += dt; if (q.t > 1.8) { const s = Math.round(q.punt * q.s.quota) + 0; lavoro = null; v.soldi += s + q.punt; ridai(q); salva(); suono.vinto(); avviso('Hai vinto', `${s} € più la puntata`); cresce('forza', 12); cresce('resistenza', 12); } }
}
// ---------- palestra e pista ----------
let occupato: { id: 'pesi' | 'ballo'; t: number; k: number } | null = null; const ferraglia = bilanciere();
function allena() { v.fatto.pesi = (v.fatto.pesi ?? 0) + 1; occupato = { id: 'pesi', t: 0, k: 0 }; mani.cam.add(ferraglia); suono.prendi(); if (ferro) cambia(null); mani.arma = null; }
function balla() { v.fatto.ballo = (v.fatto.ballo ?? 0) + 1; occupato = { id: 'ballo', t: 0, k: 0 }; mani.arma = null; mani.ferro = null; }
function finitoOccupato() { const q = occupato; if (!q) return; occupato = null; mani.sciogli(); mani.cam.remove(ferraglia); mani.arma = arma?.id ?? null; mani.ferro = ferro; }
function fatica(dt: number) {
  const q = occupato; if (!q) return; q.t += dt; if (vita <= 0 || nemici.some((n) => n.ostile && n.vivo && n.pos.distanceTo(io) < 4)) return finitoOccupato(); const S = Math.sin;
  if (q.id === 'pesi') { const f = q.t * 2.5, su0 = 0.5 - 0.5 * Math.cos(f), y = -0.27 + 0.24 * su0, z = -0.52 - 0.04 * S(f * 0.5); ferraglia.position.set(0, y, z); ferraglia.scale.setScalar(0.78); ferraglia.rotation.z = 0.03 * S(f * 1.7); for (const s of [1, -1]) { const a = guida(V(s * 0.17, y, z), [0, -0.35, -1], [0, 1, -0.35], 0.95); a.k = 40; (s > 0 ? mani.dx : mani.sx).guida = a; } pitch += (-0.1 + su0 * 0.12 - pitch) * dt * 4; rollio += S(f * 2.3) * 0.002; const n = Math.floor(f / 6.283); if (n > q.k) { q.k = n; suono.gemito(120 + n * 8); trema(0.12); } if (q.t > 10.1) { finitoOccupato(); suono.tonfo(1); trema(0.3); v.ora = Math.min(23.9, v.ora + 0.5); cresce('forza', 26); cresce('resistenza', 10); avviso('Allenato', v.fatto.pesi >= FIATO ? 'Per oggi i muscoli dicono basta' : 'La forza sale'); } }
  else { const f = q.t * 13.2 / 2; for (const s of [1, -1]) { const a = guida(V(s * (0.2 + 0.05 * S(f)), -0.12 + 0.13 * S(f * 2 + (s > 0 ? 0 : 3.1)), -0.46), [-s * 0.7, 0.1, -0.7], [0, 1, 0.1], s > 0 ? 0.9 : 0.15); a.k = 26; (s > 0 ? mani.dx : mani.sx).guida = a; } yaw += S(f * 0.5) * dt * 1.6; rollio += (S(f) * 0.09 - rollio) * dt * 9; tuffo = Math.max(0, 0.06 * S(f * 2)); if (q.t > 6) { finitoOccupato(); carica = 1; botta = Math.max(0, botta - 12); cresce('velocita', 18); if (Math.random() < 0.4) { const n = nemici.filter((m) => m.chi && m.vivo && !m.ostile && !m.alleato && !paesano(m.chi).banco && paesano(m.chi).car !== 'fifone')[0]; if (n) { n.arrabbia(); avviso(paesano(n.chi!).nome, 'Mi hai pestato un piede!'); suono.ruggito(); return; } } avviso('Che ballo', 'Il cazzotto è carico'); } }
}
// ---------- motorino ----------
let sella: { v: number; sterzo: number; urto: number; tb: number; visto: WeakMap<Nemico, number> } | null = null, motoV: T.Group | null = null; const manubrio = manubrioGuida();
function posaMoto() { motoV = null; if (dove !== 'paese' || !v.moto) return; if (!casa.rete!.libero(v.moto.x, v.moto.z)) { const [x, z] = soglia('casa'), p = libero(x + 2, z + 1); v.moto = { x: p[0], z: p[1], ry: 0 }; } motoV = motorino(); motoV.position.set(v.moto.x, 0, v.moto.z); motoV.rotation.y = v.moto.ry; scena.add(motoV); }
function sali() { if (!v.moto) return; if (presa) molla(V()); mollaPiede(); mani.arma = null; mani.ferro = null; mani.mirando = false; mani.parata = false; sella = { v: 0, sterzo: 0, urto: 0, tb: 0, visto: new WeakMap() }; corpo.setTranslation({ x: v.moto.x, y: 0.9, z: v.moto.z }, true); yaw = v.moto.ry; pitch = -0.08; mani.cam.add(manubrio.g); if (motoV) motoV.visible = false; suono.vroom(0.6); trema(0.15); velo = 0.3; aiutoFatto('moto'); }
function scendi() {
  if (!sella) return; sella = null; mani.sciogli(); mani.cam.remove(manubrio.g); mani.arma = arma?.id ?? null; mani.ferro = ferro; if (dove !== 'paese') return; v.moto = { x: io.x, z: io.z, ry: yaw }; if (motoV) { motoV.visible = true; motoV.position.set(io.x, 0, io.z); motoV.rotation.y = yaw; } const [x, z] = libero(io.x + Math.cos(yaw) * 0.9, io.z - Math.sin(yaw) * 0.9); corpo.setTranslation({ x, y: 0.9, z }, true); vio.set(0, 0, 0); salva();
}
/** Gas, freno e sterzo con la stessa leva con cui cammini. Chi non si sposta vola. */
function guidaMoto(dt: number, x: number, z: number, vera: number) {
  const q = sella!, gas = Math.max(0, -z), fr = Math.max(0, z), vuole = gas > 0.05 ? 13 * gas : fr > 0.1 ? -2.2 * fr : 0; if (vita <= 0) return scendi();
  if (q.v > 4 && vera < q.v * 0.4) { if ((q.urto += dt) > 0.07) { const k = q.v; q.v = -k * 0.25; q.urto = 0; suono.schianto(); trema(Math.min(1, k * 0.09)); male = 0.6; vita = Math.max(1, vita - k * 0.9); rollio += (Math.random() - 0.5) * 0.4; fx.schegge(io.clone().add(V(-Math.sin(yaw), 0.7, -Math.cos(yaw))), 22, 0xffd890, { luce: true, v: 5, s: 0.03, vita: 0.5 }); } } else q.urto = 0;
  const sale = pendenza(io.x, io.z, -Math.sin(yaw), -Math.cos(yaw)); q.v -= sale * 9.8 * dt * (Math.abs(q.v) > 0.3 || gas > 0.05 ? 0.8 : 0);
  q.v += (vuole * (1 - cl(sale * 1.6, -0.45, 0.5)) - q.v) * (1 - Math.exp(-(fr > 0.1 && q.v > 0 ? 3.6 : gas > 0.05 ? 1.25 : 0.9) * dt)); q.sterzo += (x - q.sterzo) * (1 - Math.exp(-7 * dt)); yaw -= q.sterzo * dt * 2.1 * Math.min(1, Math.abs(q.v) / 2.2) * Math.sign(q.v || 1); rollio += (-q.sterzo * 0.15 * Math.min(1, q.v / 7) - rollio) * (1 - Math.exp(-6 * dt)); fovExtra = Math.max(fovExtra, q.v * 0.75);
  if ((q.tb -= dt) <= 0) { q.tb = 0.1; suono.vroom(Math.abs(q.v) / 11.5); if (q.v > 1) fx.fumo(io.clone().add(V(Math.sin(yaw) * 0.9, 0.2, Math.cos(yaw) * 0.9)), 1, 0x6a6a70, { r: 0.12, v: 0.5, op: 0.35, vita: 0.9 }); }
  const D = V(-Math.sin(yaw), 0, -Math.cos(yaw)); vio.copy(D).multiplyScalar(q.v); const ry = -q.sterzo * 0.3; manubrio.g.position.set(0, -0.27 + Math.sin(tReale * 47) * 0.0012 * (1 + Math.abs(q.v)), -0.52); manubrio.g.rotation.set(0.1, ry, 0); manubrio.lancetta.rotation.y = 2.2 - Math.abs(q.v) / 11.5 * 4.2;
  for (const s of [1, -1]) { const p = V(s * 0.245, 0.012, 0).applyEuler(manubrio.g.rotation).add(manubrio.g.position), a = guida(p, [0, -1, 0.1], [-s * 0.05, -0.15, -1], 0.92); a.k = 60; (s > 0 ? mani.dx : mani.sx).guida = a; }
  if (q.v > 3) for (const n of nemici) { if (!n.colpibile || n.alleato || (q.visto.get(n) ?? -9) > tReale - 1.2) continue; const d = n.centro().sub(io).setY(0), l = d.length(); if (l > 1.05 + 0.3 * (n.corpo.t.s - 1) || d.normalize().dot(D) < 0.2) continue; q.visto.set(n, tReale); const k = q.v, era = n.ostile, p = n.corpo.posto(1); if (n.chi && !era) reato(REATI.investito); osso = 1; n.subisci(k * 7.5, D.clone().lerp(d, 0.35).normalize(), { vola: k * 0.95, su: 2.2 + k * 0.2, osso: Math.random() < 0.5 ? 9 : 1, punto: p, forte: k > 7, impulso: k * 30 }); schizzato(n, k * 0.08); sangue.schizza(p, 40 + k * 6, n.tinta.sangue, { dir: D, v: k * 0.7, su: 2, r: 0.026, apri: 0.7 }); suono.schianto(); suono.osso(); trema(0.3 + k * 0.05); fermo = 0.06; if (k > 7) lento(0.5, 0.35); q.v *= n.grosso ? 0.3 : 0.72; segno(n.vivo ? 'critico' : 'morto'); avviso('Investito', ''); }
}
// ---------- incontri nel buio ----------
function buioFuori() {
  if (dove !== 'paese' || !eSera() || vita <= 0 || nemici.some((n) => n.ostile && n.vivo)) return; const da = dentro(CIMITERO, io.x, io.z, -2) ? 'fantasma' as const : dentro(BOSCO, io.x, io.z, -3) ? 'bigfoot' as const : null; if (!da || v.fatto[da]) return; v.fatto[da] = 1; if (sella) scendi();
  const a = yaw + (Math.random() - 0.5), q = libero(io.x - Math.sin(a) * 6.5, io.z - Math.cos(a) * 6.5), n = new Nemico(da, g, q[0], q[1], 0, 1 + Math.min(12, v.notte) * 0.03, da === 'fantasma' ? 'buio' : 'porta', 0.4); if (da === 'bigfoot') { n.corpo.radice.visible = true; n.stato = 'insegue'; suono.ruggito(); } else suono.urlo(); nemici.push(n); buioK = 0.8; buioT = 1.6; trema(0.7); aber = 1; avviso(da === 'fantasma' ? 'Il parco della chiesa' : 'Il bosco', da === 'fantasma' ? 'Qualcuno si è svegliato' : 'Berta aveva ragione');
}
/** Tutto quello che succede di giorno mentre giri. */
let tGrida = 3, tCorsa = 0, tGiro = 2;
/** Il paese è grande: chi resta lontano ricompare per strada più vicino, dietro un angolo. */
function ripopola(dt: number) {
  if (dove !== 'paese' || (tGiro -= dt) > 0) return; tGiro = 0.8; const n = nemici.find((q) => q.chi && q.vivo && !q.ostile && !q.alleato && q.fuga <= 0 && !cercato(q.chi) && !paesano(q.chi).banco && q.chi !== 'smilzo' && q.chi !== 'cesira' && !q.corpo.floscio && !q.preso && q.pos.distanceTo(io) > 95); if (!n) return;
  const p = casa.passi.filter(([a, b]) => { const d = Math.hypot(a - io.x, b - io.z); return d > 30 && d < 72; }).sort(() => Math.random() - 0.5).slice(0, 12).find(([a, b]) => casa.rete!.coperto(io.x, io.z, a, b)); if (p) n.sposta(p[0], p[1]);
}
function vivere(dt: number) {
  legge(dt); guidaBanda(dt); lavora(dt); fatica(dt); buioFuori(); ripopola(dt);
  if ((tGrida -= dt) <= 0) { tGrida = 3.5 + Math.random() * 5; const l = nemici.filter((n) => n.vivo && n.tipo && (n.ostile || n.stato === 'fugge') && n.tipo !== 'bambola' && n.pos.distanceTo(io) < 9); const n = l[(Math.random() * l.length) | 0]; if (n) { const t = tonoNemico(n); if (n.guardia) grida.legge(t); else if (n.ostile) grida.insulto(t); else grida.aiuto(t); } }
}
const tonoNemico = (n: Nemico) => (n.chi ? tonoDi(paesano(n.chi).nome) : 0.55 + ((n.d.massa * 37) % 80) / 100);
/** La scheda: chi sei diventato e chi hai con te. */
function scheda() {
  const c = sai(); schermo(`<div class="pagina negozio scheda"><header><div><h2>Tu</h2><p>${stelle(v.ricercato) ? `Ricercato: ${'★'.repeat(stelle(v.ricercato))}` : 'Con la legge sei a posto'}. ${v.banda.length ? `Con te: ${v.banda.map((k) => paesano(k).nome).join(' e ')}.` : 'Offri da bere a qualcuno e mena con te.'} Scagnozzi stesi: ${Math.min(v.scagnozzi, PER_CAPO)} su ${PER_CAPO}, poi arriva il capo.</p></div><button class="btn" id="ind">Indietro</button></header><div class="lista">${(Object.keys(STAT) as Stat[]).map((s) => `<div class="stat"><b>${STAT[s].nome} ${livello(v.corpo[s])}</b><i><u style="transform:scaleX(${avanzamento(v.corpo[s])})"></u></i><span>${STAT[s].come}</span></div>`).join('')}${IMPARA.map((m) => `<div class="stat mossa ${c.includes(m.id) ? 'si' : ''}"><b>${m.nome}</b><span>${m.testo}</span><em>${c.includes(m.id) ? 'Tua' : `${STAT[m.stat].nome} ${m.liv}`}</em></div>`).join('')}</div></div>`);
  su('#ind', () => { fase = 'gioco'; pausa(); });
}

// ---------- arredare ----------
interface Arr { modo: 'posa' | 'scegli'; m: string; trappola?: IdTrappola; vista?: T.Group; mat?: T.MeshLambertMaterial; dim: T.Vector3; ry: number; ok: boolean; da?: PezzoCasa; x: number; z: number; punta?: Cosa | null }
let arr: Arr | null = null;
function annullaArredo() { if (arr?.vista) scena.remove(arr.vista); if (arr?.da && !v.arredo.includes(arr.da)) v.arredo.push(arr.da); arr = null; }
function fineArredo() { annullaArredo(); mani.via = false; }
function apriArredo() {
  if (fase !== 'gioco' || !giorno || dove !== 'casa' || presa) return; if (arr) return arrAnnulla(); aiutoFatto('arreda'); const disegna = () => {
    const y = scr.querySelector('.lista')?.scrollTop ?? 0; const r = riparazione(v.arredo), nr = v.arredo.filter((p) => p.rotto).length, voci: [string, string, string, string, () => void, boolean?][] = [];
    voci.push(['sposta', 'Sposta o riponi', 'Punta un mobile di casa', 'Scegli', () => { chiudi(); arr = { modo: 'scegli', m: '', dim: V(), ry: 0, ok: false, x: 0, z: 0 }; mani.via = true; }]);
    if (nr) { voci.push(['ripara', 'Ripara tutto', `${nr} ${nr === 1 ? 'mobile rotto' : 'mobili rotti'}`, r + ' €', () => { v.soldi -= r; for (const p of v.arredo) if (p.rotto) { p.rotto = false; if (casa.cose.every((c) => c.posto !== p)) casa.piazza(p); } suono.legno(); salva(); disegna(); }, r > v.soldi]); voci.push(['butta', 'Butta i rotti', 'Liberi il posto', 'Gratis', () => { v.arredo = v.arredo.filter((p) => !p.rotto || p.m === 'letto'); casa.o.arredo = v.arredo; salva(); disegna(); }]); }
    for (const k of Object.keys(v.scorta) as IdTrappola[]) if (v.scorta[k]) voci.push(['t-' + k, TRAPPOLE[k].nome, TRAPPOLE[k].testo, '×' + v.scorta[k], () => { if (k === 'assi') { if (v.trappole.some((t) => t.id === 'assi')) return; v.scorta[k]!--; v.trappole.push({ id: 'assi', x: -LX, z: 0 }); casa.tendi('assi', -LX, 0); suono.legno(); salva(); disegna(); } else posaNuovo(k, k); }, k === 'assi' && v.trappole.some((t) => t.id === 'assi')]);
    if (v.trappole.length) voci.push(['togli', 'Togli le trappole', `${v.trappole.length} in giro per casa`, 'Togli', () => { for (const t of v.trappole) v.scorta[t.id] = (v.scorta[t.id] ?? 0) + 1; v.trappole = []; for (const t of [...casa.trappole]) casa.disarma(t); salva(); disegna(); }]);
    for (const k in v.magazzino) if (v.magazzino[k]) voci.push(['g-' + k, nomeMobile(k), 'In magazzino', '×' + v.magazzino[k], () => posaNuovo(k)]);
    for (const k of v.pelli) { const mu = MURI[k], te = TERRE[k], ora = v.muri === k || v.terra === k; voci.push(['p-' + k, (mu ?? te).nome, mu ? 'Pareti' : 'Pavimento', ora ? 'Messo' : 'Metti', () => { if (mu) v.muri = k; else v.terra = k; salva(); const x = io.x, z = io.z, a = yaw; prepara('casa', 'giorno', 'casa'); corpo.setTranslation({ x, y: 0.9, z }, true); yaw = a; leggiCorpo(); disegna(); }, ora]); }
    pannello(`<div class="pagina negozio"><header><div><h2>Arreda</h2><p>Mobili e trappole li compri in paese.</p></div>${soldiVeri()}<button class="btn" id="chiudi">Chiudi</button></header><div class="lista">${voci.map(([id, a, t, e, , no]) => `<button class="voce" id="${id}" ${no ? 'disabled' : ''}><span><b>${a}</b>${t}</span><em>${e}</em></button>`).join('')}</div></div>`);
    scr.querySelector('.lista')!.scrollTop = y; for (const x of voci) su('#' + x[0], x[4]);
  }; disegna();
}
function posaNuovo(m: string, trappola?: IdTrappola, da?: PezzoCasa) {
  if (fase === 'pannello') chiudi(); const c = trappola ? casa.tendi(trappola, 0, 0) : null; const vista = c ? c.vista : modelloDef(DEF[m].parti, casa.mat); if (c) casa.disarma(c); vista.rotation.y = 0; const mat = new T.MeshLambertMaterial({ transparent: true, opacity: 0.72, emissive: 0x103018 }); vista.traverse((o) => { if (o instanceof T.Mesh) o.material = mat; }); const b = new T.Box3().setFromObject(vista), dim = b.getSize(V()); vista.position.y = 0; scena.add(vista);
  arr = { modo: 'posa', m, trappola, vista, mat, dim, ry: da?.ry ?? Math.round((yaw + Math.PI) / (Math.PI / 4)) * (Math.PI / 4), ok: false, da, x: 0, z: 0 }; mani.via = true;
}
function muoviArredo() {
  if (!arr) return; if (arr.modo === 'scegli') { const av = guarda(); let m: Cosa | null = null, b = 9; for (const c of casa.cose) { if (!c.posto) continue; const p = v3(c.corpo.translation()); p.y += c.dim.y * 0.45; const d = p.sub(occhi), l = d.length(); if (l > 4.5) continue; const a = d.normalize().dot(av); if (a < 0.86) continue; const k = l * 0.4 + (1 - a) * 14; if (k < b) { b = k; m = c; } } if (arr.punta !== m) { arr.punta = m; } const u = arr.punta; if (u) { u.vista.scale.setScalar(1 + 0.02 * Math.sin(tReale * 9)); fx.lampo(v3(u.corpo.translation()).setY(u.dim.y + 0.3), 0x7fdbe6, 5); } return; }
  const av = guarda(), k = av.y < -0.08 ? cl(-occhi.y / av.y, 1.3, 4.6) : 4.6, piano = V(av.x, 0, av.z), l = cl(piano.length() * k, 1.3, 4.6); piano.normalize(); const c = Math.abs(Math.cos(arr.ry)), s = Math.abs(Math.sin(arr.ry)), hx = (arr.dim.x * c + arr.dim.z * s) / 2, hz = (arr.dim.x * s + arr.dim.z * c) / 2; const x = (arr.x = cl(io.x + piano.x * l, -LX + hx + 0.05, LX - hx - 0.05)), z = (arr.z = cl(io.z + piano.z * l, -LZ + hz + 0.05, LZ - hz - 0.05));
  let ok = !(x < -LX + 1.5 + hx * 0.6 && Math.abs(z) < 0.75 + hz) && !(Math.abs(x - DIV) < 0.5 + hx && Math.abs(z) < 0.9 + hz && !arr.trappola); if (!arr.trappola) { const q = new T.Quaternion().setFromAxisAngle(SU, arr.ry); if (mondo.intersectionWithShape({ x, y: arr.dim.y / 2 + 0.06, z }, q, new R.Cuboid(arr.dim.x * 0.47, arr.dim.y * 0.44, arr.dim.z * 0.47), undefined, strato(IO, CASA | MOBILE))) ok = false; if (Math.hypot(Math.max(0, Math.abs(x - io.x) - hx), Math.max(0, Math.abs(z - io.z) - hz)) < 0.32) ok = false; }
  arr.ok = ok; arr.vista!.position.set(x, arr.trappola === 'lampadario' ? 2.05 : 0.015, z); arr.vista!.rotation.y = arr.ry; arr.mat!.color.set(ok ? 0x7fe69a : 0xff5a4a); arr.mat!.emissive.set(ok ? 0x103818 : 0x5a1008);
}
function arrGira() { if (!arr) return; if (arr.modo === 'scegli') { fineArredo(); return; } arr.ry += Math.PI / 4; suono.clic(); }
function arrAnnulla() { if (!arr) return; suono.clic(); if (arr.modo === 'scegli') { const c = arr.punta; if (c?.posto && c.posto.m !== 'letto') { const p = c.posto; v.arredo.splice(v.arredo.indexOf(p), 1); v.magazzino[p.m] = (v.magazzino[p.m] ?? 0) + 1; casa.togli(c); avviso(nomeMobile(p.m), 'in magazzino'); salva(); } else fineArredo(); return; } const d = arr.da; fineArredo(); if (d) casa.piazza(d); }
function arrConferma() {
  if (!arr) return; if (arr.modo === 'scegli') { const c = arr.punta; if (!c?.posto) return; const p = c.posto; v.arredo.splice(v.arredo.indexOf(p), 1); casa.togli(c); fineArredo(); posaNuovo(p.m, undefined, p); suono.prendi(); return; }
  if (!arr.ok) { suono.para(); return avviso('Qui non ci sta', ''); } const a = { ...arr }; arr.da = undefined; fineArredo(); suono.tonfo(1); trema(0.12); if (a.trappola) { v.scorta[a.trappola]!--; v.trappole.push({ id: a.trappola, x: a.x, z: a.z }); casa.tendi(a.trappola, a.x, a.z, TRAPPOLE[a.trappola].usi); if (v.scorta[a.trappola]) posaNuovo(a.m, a.trappola); }
  else { const p: PezzoCasa = { m: a.m, x: a.x, z: a.z, ry: a.ry }; v.arredo.push(p); casa.piazza(p); fx.fumo(V(a.x, 0.1, a.z), 6, 0x9a7a5a, { r: 0.3, v: 0.8 }); if (!a.da) { v.magazzino[a.m]--; if (v.magazzino[a.m] > 0) posaNuovo(a.m); } } casa.o.arredo = v.arredo; salva();
}
// ---------- trappole ----------
function trappoleVive(dt: number) {
  for (const t of [...casa.trappole]) {
    if (t.id === 'assi') continue; if (t.id === 'lampadario' && t.t > 0) { t.t += dt; const y = 2.05 - 4.9 * t.t * t.t; t.vista.position.y = Math.max(0, y); if (y <= 1.2 && t.usi > 0) { t.usi = 0; suono.vetro(); suono.schianto(); trema(0.7); fx.schegge(V(t.x, 1.2, t.z), 50, 0xffd98a, { luce: true, v: 5, s: 0.045 }); fx.schegge(V(t.x, 1.2, t.z), 30, 0xa87a30, { v: 5, s: 0.06 }); for (const n of nemici) if (n.colpibile && Math.hypot(n.pos.x - t.x, n.pos.z - t.z) < 1.25) n.subisci(60, V(Math.random() - 0.5, 0, Math.random() - 0.5).normalize(), { vola: 2.5, su: 0.5, osso: O.testa, forte: true }); } if (y <= 0) casa.disarma(t); continue; }
    if (t.t > 0 && t.id !== 'lampadario') { t.t -= dt; continue; }
    for (const n of nemici) {
      if (!n.colpibile || n.corpo.floscio || (n.specie === 'fantasma' && t.id !== 'lampadario') || Math.hypot(n.pos.x - t.x, n.pos.z - t.z) > (t.id === 'olio' ? 0.75 : t.id === 'tagliola' ? 0.42 : 0.7)) continue;
      if (t.id === 'olio') { const d = n.pos.clone().sub(io).setY(0).normalize().negate(); suono.vento(); avviso('Scivolone', ''); n.subisci(8, d, { vola: 3.6, su: 3, osso: O.testa }); t.t = 1.6; if (--t.usi <= 0) casa.disarma(t); }
      else if (t.id === 'tagliola') { suono.contro(); suono.schianto(); trema(0.4); avviso('Tagliola', 'Non si muove più'); n.subisci(26, V(0, 0, 1), { vola: 0, osso: Math.random() < 0.5 ? 10 : 12, taglia: true, forte: true }); n.stordisci(4.5); fx.schegge(V(t.x, 0.2, t.z), 24, n.tinta.sangue, { v: 3, su: 2 }); casa.disarma(t); }
      else { t.t = 0.001; suono.legno(); } break;
    }
  }
}

// ---------- scritte in gioco ----------
let tAvv = 0; const nomiVoce = new Map([...PAESANI.map((p) => p.nome), ...CAPI.map((c) => TIPI[c.tipo].nome), 'Gina', 'Lo Smilzo'].map((n) => [n, tonoDi(n)]));
function avviso(a: string, b: string) { const to = nomiVoce.get(a); if (to != null && b) di(b.replace('€', 'euro'), to, 0.85); const e = $('#avviso'); e.innerHTML = ''; const x = document.createElement('b'); x.textContent = a; e.append(x, b); e.classList.add('on'); tAvv = 2.4; }
let aiuti: string[] = []; const aiutoFatto = (k: string) => { aiuti = aiuti.filter((x) => x !== k); };
const AIUTI: Record<string, [string, string]> = { pistola: ['Tocca il riquadro dell\u2019arma: tiri fuori la pistola', '<kbd>G</kbd> o rotella: tiri fuori la pistola'], spara: ['Spara: alle gambe cade, in testa muore', '<kbd>Clic</kbd> spari, <kbd>Q</kbd> miri: alle gambe cade, in testa muore'], ricarica: ['Tocca Ricarica prima che finisca', '<kbd>R</kbd> ricarichi'], esci: ['Vai alla porta di casa ed esci in paese', 'Vai alla porta di casa, <kbd>E</kbd> esci in paese'], gira: ['Tocca la mappa per vedere dove andare', '<kbd>M</kbd> apre la mappa, <kbd>E</kbd> entri dalle porte'], bar: ['Gina è al bancone: fatti una birra', 'Gina è al bancone: <kbd>E</kbd> per una birra'], dormi: ['Quando sei pronto, vai a letto', 'Quando sei pronto, <kbd>E</kbd> al letto'], arreda: ['Arreda: sposti mobili e metti trappole', '<kbd>B</kbd> arreda: sposti mobili e metti trappole'], mangia: ['', ''], arma: ['Afferra una bottiglia o una sedia e mena', '<kbd>E</kbd> afferra una bottiglia o una sedia, <kbd>Clic</kbd> meni'], combo: ['Pugno, pugno, calcio: chiudi la combinazione', '<kbd>Clic</kbd> <kbd>Clic</kbd> <kbd>F</kbd>: chiudi la combinazione'], vola: ['Salta e poi calcia in volo', '<kbd>Spazio</kbd> e poi <kbd>F</kbd>: calcio volante'], agguanta: ['Da vicino, Afferra: lo prendi per il collo', 'Da vicino <kbd>E</kbd>: lo prendi per il collo'], strappa: ['Mentre lo tieni, Strappa: guarda un braccio e tira', 'Mentre lo tieni, <kbd>E</kbd>: guarda un braccio e tira'], gambe: ['Guarda in basso e mena: gli rompi le gambe', 'Guarda in basso e mena: gli rompi le gambe'], finisci: ['Quando è quasi andato, tocca Finiscilo', 'Quando è quasi andato, <kbd>E</kbd> mossa finale'], bevi: ['Tocca il whisky: carica il cazzotto', '<kbd>1</kbd> bevi il whisky, carica il cazzotto'], cazzotto: ['Avvicinati e tira il pugno carico', '<kbd>Clic</kbd> da vicino: cazzotto carico'], lancia: ['Afferra un mobile e lancialo', '<kbd>E</kbd> afferra un mobile, <kbd>Clic</kbd> lo lanci'], para: ['Para un attimo prima del colpo: contrattacchi', '<kbd>Q</kbd> un attimo prima del colpo: contrattacchi'] };
const bott = {} as Record<IdSostanza, HTMLElement>;
function creaVizi() { SOSTANZE.forEach((s, i) => { const b = document.createElement('button'); b.setAttribute('aria-label', `${s.verbo}: ${s.nome}`); b.innerHTML = `<img src="${icone[s.id]}" alt=""><b></b><u>${i + 1}</u>`; b.addEventListener('pointerdown', (e) => { e.stopPropagation(); usa(s.id); }); $('#vizi').append(b); bott[s.id] = b; }); }
function disegnaVizi() { for (const s of SOSTANZE) { const b = bott[s.id]; if (!b) continue; b.querySelector('b')!.textContent = String(tasche[s.id]); b.classList.toggle('no', tasche[s.id] <= 0); } }
let effKey = '', armaKey = '';
function cruscotto(dt: number) {
  const q = (s: string) => $(s); (q('.vita i') as HTMLElement).style.transform = `scaleX(${cl(vita / maxVita, 0, 1)})`; q('#io').classList.toggle('poca', vita < maxVita * 0.3); (q('.vita s') as HTMLElement).style.transform = `scaleX(${cl(vita / maxVita, 0, 1)})`; (q('.botta i') as HTMLElement).style.transform = `scaleX(${cl(botta / 100, 0, 1)})`; q('.botta').classList.toggle('tanta', botta > 70);
  q('#arco').style.strokeDasharray = `${cl(carica, 0, 1) * 100} 200`; q('#anello').classList.toggle('pieno', carica >= 1); q('#bPugno').classList.toggle('carico', carica >= 1 && !presa); az = azione(); const bt = (s: string, t: string) => { const e = q(s); if (e.textContent !== t) { e.textContent = t; e.classList.toggle('lungo', t.length > 7); } }; q('#stelle').style.setProperty('--s', String(giorno && !arcade ? stelle(v.ricercato) : 0)); bt('#bPugno span', sella ? 'Suona' : trascino ? 'Scaglia' : arr ? (arr.modo === 'posa' ? 'Posa' : 'Prendi') : presa ? (daMenare() ? 'Mena' : 'Lancia') : ferro ? 'Spara' : arma ? 'Mena' : 'Pugno'); bt('#bPara span', arr ? (arr.modo === 'posa' ? 'Gira' : 'Fine') : stretta ? 'Spingi' : ferro ? 'Mira' : 'Para'); bt('#bCalcio span', stretta ? 'Ginocchio' : aria ? 'Vola' : 'Calcio'); q('#bAfferra').classList.toggle('finisci', az?.breve === 'Finiscilo'); bt('#bAfferra span', arr ? (arr.modo === 'posa' ? 'Annulla' : 'Riponi') : presa ? (agguantabile() ? 'Agguanta' : 'Posa') : az ? az.breve : stretta ? 'Strappa' : trascino ? 'Molla' : agguantabile() ? 'Agguanta' : !afferrabile() && trascinabile() ? 'Trascina' : arma && !afferrabile() ? 'Lancia' : 'Afferra'); q('#bArreda').hidden = !(giorno && dove === 'casa') || !!arr;
  const num = Math.max(0, Math.ceil(vita)); bt('#io .valore', String(num)); const col = ferro ? `f${ferro}${fond.dentro[ferro]}/${fond.riserva[ferro]}${mani.ricarica ? 'r' : ''}` : arma ? `a${arma.id}${arma.colpi}` : 'm'; if (col !== armaKey) { const pr = armaKey; armaKey = col; const e = q('#armi'), A = ferro ? FERRI[ferro] : null; e.className = ferro ? (fond.dentro[ferro]! <= A!.colpi * 0.25 ? 'ferro poco' : 'ferro') : arma ? 'mischia' : 'nude'; const id = ferro ?? arma?.id; e.querySelector('img')!.hidden = !id; if (id && !pr.startsWith((ferro ? 'f' : 'a') + id)) e.querySelector('img')!.src = foto(id); bt('#armi b', ferro ? (mani.ricarica ? '...' : String(fond.dentro[ferro])) : arma ? String(arma.colpi) : 'Mani'); bt('#armi small', ferro ? `/ ${fond.riserva[ferro]}` : arma ? 'colpi' : 'nude'); }
  q('#bRicarica').hidden = !ferro || !!stretta; q('#mirino').classList.toggle('punta', !!ferro); q('#mirino').style.setProperty('--apre', ferro ? `${(6 + FERRI[ferro].sparso * 260 * (1 - 0.6 * mani.mira) + camminata * 5 + Math.max(0, tSparo) * 26).toFixed(1)}px` : '0px');
  const k = [...effetti.keys()].join(); if (k !== effKey) { effKey = k; q('#effetti').innerHTML = [...effetti.keys()].map((i) => `<div><img src="${icone[i]}" alt=""><i></i></div>`).join(''); } [...effetti.values()].forEach((e, i) => { const b = q('#effetti').children[i]?.querySelector('i'); if (b) b.style.transform = `scaleX(${e.t / e.tot})`; });
  const vivi = nemici.filter((n) => n.vivo); const cattivi = nemici.filter((n) => n.ostile && !n.sparito); q('#lui').classList.toggle('on', nemici.length > 0 || arcade || giorno); q('#lui .nemico').classList.toggle('via', !arcade && !cattivi.length); const em = arcade ? `${arc.punti.toLocaleString('it-IT')}${volte(arc.serie) > 1 ? ` ×${volte(arc.serie)}` : ''}` : euro(v.soldi); if (q('#conto').textContent !== em) q('#conto').textContent = em; bt('#lui em', !arcade && cattivi.length > 1 && vivi.length ? `×${cattivi.filter((n) => n.vivo).length}` : '');
  if (arcade) { q('#lui b').textContent = `Ondata ${Math.max(1, arc.ondata)}`; const f = arc.finita ? 0 : (arc.coda.length + vivi.reduce((a, n) => a + n.vita / n.max, 0)) / Math.max(1, arc.tot); for (const s of ['.nemico i', '.nemico s']) (q(s) as HTMLElement).style.transform = `scaleX(${f})`; } else if (cattivi.length) { const m = cattivi.reduce((a, n) => a + n.max, 0), r = cattivi.reduce((a, n) => a + n.vita, 0); const sp = new Set(cattivi.map((n) => n.chi ?? n.tipo ?? n.specie)); bt('#lui b', sp.size > 1 ? (cattivi.every((n) => n.chi) ? 'Paesani' : giorno ? 'La banda' : 'Ospiti') : cattivi[0].nome ?? (cattivi[0].chi) ? cattivi[0].nome ?? paesano(cattivi[0].chi!).nome : cattivi[0].tipo ? TIPI[cattivi[0].tipo].nome : NEMICI[cattivi[0].specie].nome); for (const s of ['.nemico i', '.nemico s']) (q(s) as HTMLElement).style.transform = `scaleX(${r / m})`; } else if (giorno) bt('#lui b', `Giorno ${v.giorno}, ${orario(v.ora)}`); else bt('#lui b', 'Ore 3:00');
  let sx = false, dx = false; for (const n of vivi) { if (!n.ostile || n.opaco < 0.3 || !n.corpo.radice.visible) continue; const p = n.centro().applyMatrix4(cam.matrixWorldInverse); const a = Math.atan2(p.x, -p.z), lim = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect); if (a < -lim) sx = true; else if (a > lim) dx = true; } q('#frecce .sx').classList.toggle('on', sx); q('#frecce .dx').classList.toggle('on', dx);
  if (tAvv > 0 && (tAvv -= dt) <= 0) q('#avviso').classList.remove('on'); const h = aiuti.find((x) => !ferro || !['combo', 'vola', 'agguanta', 'arma'].includes(x)); const testo = arr ? (tocco ? (arr.modo === 'posa' ? 'Guarda dove metterlo' : arr.punta ? nomeMobile(arr.punta.posto!.m) : 'Punta un mobile') : arr.modo === 'posa' ? '<kbd>Clic</kbd> posa, <kbd>Q</kbd> gira, <kbd>E</kbd> annulla' : `${arr.punta ? nomeMobile(arr.punta.posto!.m) : 'Punta un mobile'}: <kbd>Clic</kbd> prendi, <kbd>E</kbd> riponi, <kbd>Q</kbd> fine`) : stretta && !az ? (tocco ? 'Pugno, Ginocchio o Strappa' : '<kbd>Clic</kbd> mena, <kbd>F</kbd> ginocchiata, <kbd>E</kbd> strappa, <kbd>Q</kbd> spingi') : presa ? (tocco ? (daMenare() ? 'Pugno: glielo dai in testa' : 'Pugno per lanciare') : '<kbd>Clic</kbd> lancia, <kbd>E</kbd> posa') : az ? (tocco ? az.testo : `<kbd>E</kbd> ${az.testo}`) : h ? AIUTI[h][tocco ? 0 : 1] : giorno ? testoLavoro() : ''; const ah = q('#aiuto'); if (ah.dataset.t !== testo) { ah.dataset.t = testo; ah.innerHTML = testo; }
  bott.whisky.classList.toggle('usa', h === 'bevi'); q('#bAfferra').classList.toggle('puo', !!az || !!afferrabile());
}

// ---------- ciclo ----------
function leggiCorpo() { const t = corpo.translation(); io.set(t.x, 0, t.z); occhi.set(t.x, t.y + 0.72, t.z); }
function giocatore(dt: number, tsM: number, tsI: number) {
  const x = (tasti.has('KeyD') || tasti.has('ArrowRight') ? 1 : 0) - (tasti.has('KeyA') || tasti.has('ArrowLeft') ? 1 : 0) + leva.x, z = (tasti.has('KeyS') || tasti.has('ArrowDown') ? 1 : 0) - (tasti.has('KeyW') || tasti.has('ArrowUp') ? 1 : 0) + leva.z; if (sella) { const o0 = corpo.linvel(), k0 = Math.min(9, tsI / Math.max(0.01, tsM)); guidaMoto(dt * tsI, x, z, Math.hypot(o0.x, o0.z) / k0); if (sella) { corpo.setLinvel({ x: vio.x * k0, y: Math.min(0.2, o0.y), z: vio.z * k0 }, true); return 0; } } const d = V(x, 0, z); if (occupato) d.set(0, 0, 0); if (d.length() > 1) d.normalize(); if (vita <= 0 || vomito > 0 || cine) d.set(0, 0, 0);
  if (botta > 45 && d.lengthSq() > 0.1) d.x += Math.sin(tReale * 1.6) * (botta - 45) * 0.006; const corsa = d.length(); d.applyAxisAngle(SU, yaw).multiplyScalar((ha('polvere') ? 4.8 : 4.1) * (mani.parata ? 0.5 : 1) * (mani.gesto ? 0.75 : 1) * (presa && presa.massa > 5 ? 0.8 : 1) * (stretta ? cl(0.62 * Math.sqrt(75 / stretta.n.d.massa), 0.3, 0.75) : trascino ? cl(0.6 * Math.sqrt(75 / trascino.n.d.massa), 0.25, 0.75) : 1) * (dove === 'paese' ? 1.35 : 1) * molt.passo(liv('velocita')) * (1 - mani.mira * 0.45)); if (terreno.acceso) { const l = d.length(); if (l > 0.2) d.multiplyScalar(1 - cl(pendenza(io.x, io.z, d.x / l, d.z / l) * 0.9, -0.16, 0.38)); } d.addScaledVector(rinc, 1); rinc.multiplyScalar(Math.exp(-6 * dt));
  const v = corpo.linvel(), k = Math.min(9, tsI / Math.max(0.01, tsM)); const f = 1 - Math.exp(-12 * dt); vio.lerp(d, aria ? f * 0.22 : f); if (aria) { tAria += dt; if (tAria > 0.12 && v.y <= 0.3 && suTerra()) { aria = false; tuffo = 0.09; suono.tonfo(0.7); trema(0.08); } } corpo.setLinvel({ x: vio.x * k, y: aria ? v.y : Math.min(0.2, v.y), z: vio.z * k }, true);
  const r = v3(corpo.linvel()).setY(0).length() / k; const pa = passoT; passoT += Math.min(r, 5) * dt * 2.3 * tsI; if (Math.floor(pa / Math.PI) !== Math.floor(passoT / Math.PI) && corsa > 0.3 && !aria) suono.passo(); return Math.min(1, r / 4);
}
const vio = V(); let camminata = 0, rissa = false;
function mondoVivo(dtR: number) {
  // scala del tempo: fermo-immagine, poi rallentatore in bianco e nero che si scioglie
  let ts = 1, sat = 1; if (fermo > 0) { fermo -= dtR; ts = 0.015; }
  if (bn > 0) { bn -= dtR; const u = cl(bn / Math.min(0.4, bnTot), 0, 1), e = u * u * (3 - 2 * u); ts = Math.min(ts, 1 - 0.86 * e); sat = 1 - e; }
  if (lentoT > 0) { lentoT -= dtR; ts = Math.min(ts, lentoK + (1 - lentoK) * cl(1 - lentoT / 0.12, 0, 1)); }
  const tsI = Math.pow(ts, 0.55); let tsM = ts; if (ha('polvere')) tsM *= 0.48; const dt = dtR * tsM, dtI = dtR * tsI;
  ovatta(bn > 0 ? 0.75 : ha('polvere') ? 0.3 : 0);
  if (fase === 'gioco') {
    tNotte += dt; tPara += dtR; scudo -= dtI; if (vomito > 0) { vomito -= dtI; const av = guarda(); pitch += (-0.55 - pitch) * dtI * 4; if (vomito > 0.35) { fx.schegge(occhi.clone().addScaledVector(av, 0.4).add(V(0, -0.2, 0)), 5, 0x9aa83a, { v: 1, dir: av.clone().multiplyScalar(4.5), s: 0.05, vita: 0.9, sparsi: 0.05 }); for (const n of nemici) if (n.vivo && n.pos.distanceTo(io) < 2.6) n.lento = 4; } if (vomito <= 0) botta = 42; } else botta = Math.max(0, botta - 1.7 * dtI);
    for (const [k, e] of effetti) if ((e.t -= dtI) <= 0) effetti.delete(k); if (ha('sigaretta') && vita > 0) vita = Math.min(maxVita, vita + 2.4 * dtI); carica = Math.min(1, carica + 0.012 * dtI);
    camminata = giocatore(dtR, tsM, tsI); mix = miscela(ha); tStoria -= dtR; if (prenota && (prenota.t -= dtR) <= 0) prenota = null; if (mani.libera && !presa && !arr && !cine) { if (prenota) colpisci(prenota.k); else if (premuto && ferro && !FERRI[ferro].auto) { /* un colpo per volta */ } else if (premuto) pugno(); } tSparo -= dtI; if (ferro && !cine && !mani.ricarica && !fond.dentro[ferro] && tSparo < -0.25 && puoRicaricare(fond, ferro) && mani.libera && !stretta) ricaricaFerro(); mani.sxOccupata = !!stretta || !!trascino; if (azAttesa && (azAttesa.t += dtR) > 0.32) { azAttesa = null; const n = agguantabile(); if (n) agguanta(n); } if (svegliaT > 0) svegliaT -= dtR; if (vuotaDopo && !mani.gesto) { vuotaDopo = false; if (!arma && !ferro) { impugna('bottiglia'); aiutoFatto('arma'); } }
    if (giorno) { v.ora = Math.min(23.9, v.ora + dtR / 50); if ((tCorsa += camminata * dtR) > 4) { tCorsa = 0; cresce('velocita', 0.35); } vivere(dt); muoviArredo(); const o = nemici.some((n) => n.ostile && n.vivo); if (o !== rissa) { rissa = o; musica(true, o ? 1 : 0); } } else if (!arcade) trappoleVive(dt); for (let i = poi.length - 1; i >= 0; i--) if ((poi[i].t -= dt) <= 0) poi.splice(i, 1)[0].f();
    if (gravT > 0) { gravT -= dt; if (gravT <= 0) { suono.schianto(); trema(0.6); } } mondo.gravity = { x: 0, y: G * (gravT > 0 ? gravK : ha('canna') ? 0.28 : 1), z: 0 };
    // in mano
    if (casa.luogo !== 'paese' && (Math.abs(io.x) > casa.lx + 2.2 || Math.abs(io.z) > casa.lz + 2.2)) corpo.setTranslation({ x: cl(io.x, -casa.lx - 2.1, casa.lx + 2.1), y: Math.max(0.9, io.y), z: cl(io.z, -casa.lz - 2.1, casa.lz + 2.1) }, true);
    if (presa && !presa.viva) { presa = null; mani.tieni(null); } if (presa) presa.corpo.setTranslation({ x: io.x, y: 1, z: io.z }, false);
    for (let i = daRimettere.length - 1; i >= 0; i--) { const r = daRimettere[i]; if ((r.t -= dt) <= 0) { if (r.c.viva) gruppi(r.c, TUTTO); daRimettere.splice(i, 1); } }
    if (!giorno && !cine && (arcade ? tNotte > 1.2 : ondata >= 0 || tNotte > 3.4)) regia(dt); casa.occhio.copy(occhi); if (giorno) nemici = nemici.filter((n) => !n.sparito);
  }
  passo(dt); if (fase === 'gioco' || fase === 'persa' || fase === 'vinta') { leggiCorpo(); for (const n of nemici) if (!n.sparito) n.aggiorna(cine && n !== cine.n && !n.corpo.floscio ? dt * 0.1 : dt); if (cine) girCine(dt); else tieniStretto(dt); muoviColpi(g, nemici, dt, occhi); }
  casa.buio += ((buioT > 0 ? buioK : 0) - casa.buio) * (1 - Math.exp(-14 * dtR)); if (buioT > 0) buioT -= dt; casa.aggiorna(dt, tReale); fx.aggiorna(dt, cam, gravT > 0 ? 0 : ha('canna') ? 0.3 : 1); sangue.aggiorna(dt, gravT > 0 ? 0.05 : ha('canna') ? 0.3 : 1); lente2.aggiorna(dtR);
  if (fase === 'gioco') { volanti(); raccogli(dt); prendiColpi(); } bossoli.aggiorna(dt, gravT > 0 ? 0.05 : ha('canna') ? 0.3 : 1);
  return { ts, tsI, sat };
}
function volanti() {
  for (const c of [...casa.cose]) {
    if (c.lanciata <= 0 || c.presa || !c.viva) continue; const p = v3(c.corpo.translation()), v = c.vel.length(); if (v < 4) continue; const r = Math.max(c.dim.x, c.dim.z) * 0.5; p.y += c.dim.y * 0.4;
    if (c.daMe) { for (const n of nemici) { if (!n.colpibile || n.alleato) continue; const q = n.centro().sub(p); if (Math.abs(q.y) > 1 + c.dim.y / 2 || Math.hypot(q.x, q.z) > 0.42 * n.corpo.t.s + r) continue; const dd = c.vel.clone().normalize(), t = n.corpo.trafitto(p.clone().addScaledVector(dd, -0.5), dd, Math.min(0.3, r * 0.7 + 0.04)); if (!t && Math.hypot(q.x, q.z) > 0.2) continue; const d = c.vel.clone().setY(0).normalize(); osso = t?.o ?? n.corpo.mirato(p, d, 0.1); botto(c, n, d, v, t?.p); break; } }
    else { const q = occhi.clone().sub(p); if (Math.abs(q.y - 0.3) < 1 + c.dim.y / 2 && Math.hypot(q.x, q.z) < 0.35 + r) { c.lanciata = 0; const e = g.prendoColpo(6 + Math.sqrt(c.massa) * 2.4, p.clone().sub(c.vel), 5); const d = c.vel.clone().normalize(); if (e === 'contro') { c.corpo.setLinvel(d.multiplyScalar(-13).setY(2), true); c.vel.copy(d); c.daMe = true; c.lanciata = 1.2; } else if (e !== 'niente' && c.def.rompi < 90) casa.rompi(c, d.negate(), 2.5); } }
  }
}
function raccogli(dt: number) {
  for (const c of [...casa.cose]) if (c.valore && casa.tempo > c.nata + 0.5) { const p = v3(c.corpo.translation()); if (Math.hypot(p.x - io.x, p.z - io.z) < 1.3 && vita > 0) { if (giorno) { v.soldi += c.valore; salva(); } else cose.soldi += c.valore; suono.prendi(); avviso(`+${c.valore} €`, ''); casa.togli(c); } }
  if (giorno) return;
  for (const c of [...casa.cose]) if (c.sostanza && casa.tempo > c.nata + 0.4) { const p = v3(c.corpo.translation()); if (Math.hypot(p.x - io.x, p.z - io.z) < 1.25 && vita > 0) { tasche[c.sostanza]++; suono.prendi(); avviso(sostanza(c.sostanza).nome, 'in tasca'); casa.togli(c); disegnaVizi(); } }
  if ((prossimoVizio -= dt) < 0) { prossimoVizio = 13; if (casa.cose.filter((c) => c.sostanza).length < 5) { const l: IdSostanza[] = ['whisky', 'whisky', 'sigaretta', 'polvere', 'canna', 'funghi', 'moka']; for (let i = 0; i < 12; i++) { const x = (Math.random() - 0.5) * 14, z = (Math.random() - 0.5) * 8; if (Math.hypot(x - io.x, z - io.z) > 2.5 && (arcade || Math.abs(x - DIV) > 0.6)) { casa.posa(l[(Math.random() * l.length) | 0], x, 1.4, z); break; } } } }
}
function regia(dt: number) {
  if (vita <= 0) { morteT += dt; return; } if (arcade) return regiaArcade(dt); if (ondata < 0) {
    const assi = casa.trappole.find((t) => t.id === 'assi'), porta = notte.ondate[0].some((o) => o === 'ladro' || ['vicino', 'suocera'].includes(o)) || !!notte.chi; if (assi && porta && bussaT < 6) { bussaT += dt; if (Math.floor(bussaT / 1.4) !== Math.floor((bussaT - dt) / 1.4)) { suono.bussa(); trema(0.3); fx.schegge(V(-LX + 0.2, 1.2, 0), 8, 0xa87a4a, { v: 2, dir: V(1, 0, 0) }); if (bussaT < 1.6) avviso('Le assi reggono', 'Hai qualche secondo'); } return; }
    ondata = 0; arriva(notte.ondate[0]); if (assi && porta) { casa.disarma(assi); fx.schegge(V(-LX + 0.2, 1.2, 0), 50, 0xa87a4a, { v: 6, dir: V(1, 0, 0), s: 0.08 }); for (const n of nemici) n.vita = Math.round(n.vita * 0.75); } musica(true, 1); return; } if (nemici.some((n) => n.vivo)) return; tOndata += dt;
  if (ondata < notte.ondate.length - 1) { if (tOndata > 2.4) { ondata++; tOndata = 0; nemici = nemici.filter((n) => !n.sparito); arriva(notte.ondate[ondata]); avviso('Non è finita', ''); } } else if (tOndata > 3.2) vinta();
}
let prima = 0, media = 16, tMis = 0, manuale = false;
function quadroVideo(ora: number) { if (!manuale) requestAnimationFrame(quadroVideo); const dtR = Math.min(0.05, (ora - prima) / 1000 || 0.016); prima = ora; media += ((ora - primaVera || 16) - media) * 0.04; primaVera = ora; fotogramma(dtR); }
let primaVera = 0; /** ambiente di cui si sono già preparati i materiali: niente scatti al primo colpo */ let scaldato: T.Scene | null = null;
/** Su un telefono lento le ombre si spengono così, senza toccare i materiali: ricompilarli darebbe uno scatto. */
let ombre = true;
function fotogramma(dtR: number) {
  if (!ombre && casa?.spot.shadow.autoUpdate) { casa.spot.shadow.intensity = 0; casa.spot.shadow.autoUpdate = false; }
  if (scaldato !== scena && fase === 'cartello') { scaldato = scena; const m = moncone(0.05, 1, { sangue: 0xb00000, carne: 0x9a1410, osso: 0xe4d8bc, luce: 0 }); scena.add(m); const rt = ren.getRenderTarget(); ren.setRenderTarget(film.rt); ren.compile(scena, cam); ren.compile(mani.scena, mani.cam); ren.setRenderTarget(rt); scena.remove(m); }
  tReale += dtR; if (fase === 'cartello' && (tCart -= dtR) <= 0) viaCartello();
  if (fase !== 'cartello' && fase !== 'titolo' && fase !== 'pannello' && (tMis += dtR) > 1.5) { tMis = 0; if (media > 20.5 && punti > 190000) { punti *= cl(17 / media, 0.6, 0.86); tMis = -0.6; if (punti < 400000) film.rt.samples = 0; if (punti < 300000) film.ao = false; misura(); if (punti < 260000) ombre = false; } }
  let s = { ts: 1, tsI: 1, sat: 1 }; if (fase === 'replay') { tRep += dtR; moviola.mostra(tRep < 2.6 ? tRep / 2.4 : (tRep - 2.8) / 3.4, cam.aspect); if (tRep > 6.6) fineReplay(); } else if (fase !== 'pausa' && fase !== 'pannello') s = mondoVivo(dtR); velo = Math.max(0, velo - dtR * 2.2);
  if (fase === 'gioco' && vita <= 0) { morteT += dtR; if (morteT > 2.6) persa(); }
  // camera
  if (cine?.mira) { const p = cine.mira.clone().sub(occhi), y = Math.atan2(-p.x, -p.z); let d = ((y - yaw + Math.PI) % (2 * Math.PI)) - Math.PI; if (d < -Math.PI) d += 2 * Math.PI; const k = 1 - Math.exp(-cine.k * dtR); yaw += d * k; pitch += (cl(Math.atan2(p.y, Math.hypot(p.x, p.z)), -1.45, 0.6) - pitch) * k; }
  else if (miraA && fase === 'gioco') { miraA.t -= dtR; const p = (miraA.n.vivo && miraA.n.corpo.attaccato(osso) ? miraA.n.corpo.posto(osso) : miraA.n.centro()).sub(occhi); p.y += salto(miraA.n.pos.x, miraA.n.pos.z); const y = Math.atan2(-p.x, -p.z); let d = ((y - yaw + Math.PI) % (2 * Math.PI)) - Math.PI; if (d < -Math.PI) d += 2 * Math.PI; const k = 1 - Math.exp(-13 * dtR); yaw += d * k; const pi = cl(Math.atan2(p.y + 0.1, Math.hypot(p.x, p.z)), -0.95, 0.4); pitch += (pi - pitch) * k * 0.8; if (miraA.t <= 0) miraA = null; }
  trauma = Math.max(0, trauma - 1.5 * dtR); const sh = trauma * trauma, eb = cl(botta / 100, 0, 1) + (ha('whisky') ? 0.15 : 0) + (postumiOra ? 0.3 : 0); rollio *= Math.exp(-4 * dtR);
  if (fase === 'titolo') { cam.position.set(1.9 + Math.sin(tReale * 0.2) * 0.12, 1.5, 0.5); cam.rotation.set(-0.08 + Math.sin(tReale * 0.31) * 0.012, 1.52 + Math.sin(tReale * 0.17) * 0.05, 0, 'YXZ'); }
  else {
    const by = Math.abs(Math.cos(passoT)) * 0.035 * camminata, giu = morteT > 0 ? T.MathUtils.smoothstep(morteT, 0, 1.1) : 0; cam.position.copy(occhi); const sv = svegliaT > 0 ? T.MathUtils.smoothstep(svegliaT, 0, 1.5) : 0; tuffo *= Math.exp(-9 * dtR); cam.position.y += (aria ? 0 : by) - giu * 1.25 - sv * 0.85 - tuffo; pitchSveglia = sv * 0.9; const su = mani.testa; alza += (su - alza) * (1 - Math.exp(-14 * dtR));
    inclina += ((terreno.acceso ? Math.atan(pendenza(io.x, io.z, -Math.sin(yaw), -Math.cos(yaw))) * (sella ? 0.8 : 0.35) : 0) - inclina) * (1 - Math.exp(-5 * dtR));
    cam.rotation.set(pitch + inclina + pitchSveglia + alza + sh * 0.05 * Math.sin(tReale * 51) + Math.sin(tReale * 1.1) * 0.022 * eb, yaw + sh * 0.05 * Math.sin(tReale * 43) + 0 + Math.sin(tReale * 0.8) * 0.03 * eb, sh * 0.06 * Math.sin(tReale * 37) + Math.sin(tReale * 0.9) * 0.07 * eb + rollio + (cine?.rollio ?? 0) + giu * 1.2 + pitchSveglia * 0.35 + Math.sin(passoT) * 0.006 * camminata, 'YXZ');
  }
  fovExtra *= Math.exp(-5 * dtR); lente(); cam.updateMatrixWorld();
  tono.setRGB(1, 0.85, 0.68).multiplyScalar(1 - casa.buio * 0.8).lerp(freddo, cl(nemici.some((n) => n.specie === 'fantasma' && n.vivo && n.pos.distanceTo(io) < 3) ? 0.22 : 0, 0, 1));
  disegnaMappa(dtR); if (fase !== 'pausa' && fase !== 'pannello' && fase !== 'replay') mani.aggiorna(dtR * Math.max(0.3, s.tsI), passoT, camminata, sh, mix.volo ? 1.95 : ha('funghi') ? 1.55 : 1, tono);
  // pellicola
  vento.value = tReale;
  lampo = Math.max(0, lampo - dtR * 5.5); male = Math.max(0, male - dtR * 1.8); aber = Math.max(ha('polvere') ? 0.55 : 0, aber - dtR * 1.3); const u = film.u; u.sat.value = s.sat; u.lampo.value = lampo * (salvo.lampi ? 0.92 : 0.18); u.male.value = Math.max(male, vita < maxVita * 0.3 && fase === 'gioco' ? 0.28 + 0.12 * Math.sin(tReale * 6) : 0); u.aber.value = aber; u.ebbro.value += (eb - u.ebbro.value) * dtR * 2; u.tinta.value += ((ha('funghi') ? 0.75 : 0) - u.tinta.value) * dtR * 2.5; u.tempo.value = tReale; u.freddo.value += ((gravT > 0 ? 0.8 : casa.buio * 0.8) - u.freddo.value) * dtR * 5; u.nero.value = Math.max(velo, svegliaT > 0 ? cl((svegliaT - 0.9) / 0.6, 0, 1) : 0, morteT > 0 && fase !== 'replay' ? cl((morteT - 1.6) / 1, 0, 0.75) : 0); if (fase === 'replay') { u.sat.value = 1; u.lampo.value = 0; u.male.value = 0; u.ebbro.value = 0; }
  if (cine && fase === 'gioco') girCamera(dtR);
  if (fase === 'gioco') cruscotto(dtR);
  if (cieco) return;
  if (fase === 'replay') { ren.setRenderTarget(film.rt); ren.clear(); ren.render(moviola.sc, film.cam); film.fine(ren); return; }
  if (fase === 'gioco' && !giorno && !arcade) moviola.scatta(dtR * s.ts, ren, scena, !!cine);
  ren.setRenderTarget(film.rt); ren.clear(); guardaDa(io.x, io.z); conSalite(scena, () => ren.render(scena, cine ? regista.cam : cam)); film.occlude(ren, cine ? regista.cam : cam, !cine); if (!cine) { ren.clearDepth(); ren.render(mani.scena, mani.cam); } film.fine(ren);
}
/** Le mosse finali si guardano da fuori: il personaggio copia le mani della scena, la regia taglia. */
function girCamera(dt: number) {
  const q = cine!, n = q.n, m = mani, dx = daMani(m.dx.g.position), sx = daMani(m.sx.g.position), F = V(-Math.sin(yaw), 0, -Math.cos(yaw)), testa0 = n.corpo.attaccato(2) ? n.corpo.posto(2) : n.corpo.bocca(2).p, cen = n.centro(); let piede: T.Vector3 | null = null;
  const pu = m.pugno; if (pu && COLPI[pu.id].dove === 'piede') { const u = pu.t / pu.dur, i = COLPI[pu.id].impatto, ls = T.MathUtils.smoothstep; if (pu.id === 'pestone') { const h = testa0; piede = V(h.x, Math.max(0.12, h.y) + 0.62 * ls(u, 0.05, i * 0.7) * (1 - ls(u, i * 0.78, i)), h.z).lerp(io.clone().addScaledVector(F, 0.25).setY(0.6), ls(u, 0, 0.2) * (1 - ls(u, 0.2, i * 0.8))); if (u > 0.85) piede = null; } else { const e = ls(u, 0.05, i) * (1 - ls(u, i + 0.15, 0.95)); piede = io.clone().addScaledVector(F, 0.1 + 0.8 * e).setY(0.1 + 0.75 * e + 0.25 * Math.sin(Math.PI * Math.min(1, u / i))); } }
  attore.passo(dt, { io, yaw, dx, sx, piede, guarda: q.mira ?? cen });
  const id = m.ferro ?? m.arma, ob = id ? m.modelloIn(id) : null; if (ob) { const M = new T.Matrix4().compose(attore.mano, cam.quaternion.clone().multiply(m.dx.bersQ), V(1, 1, 1)).multiply(m.rispettoMano(id!)); attore.impugna(id!, ob, M); } else attore.impugna('', null, null);
  const su0 = n.striscia || n.corpo.floscio ? 0.1 : 0; regista.passo(dt, q.t, cam.aspect, { mezzo: cen.clone().lerp(io.clone().setY(cen.y), 0.3).add(V(0, 0.15 + su0, 0)), testa: testa0.clone().lerp(dx, 0.2), tu: io.clone().setY(1.38).addScaledVector(F, 0.2), mani: dx.clone().lerp(sx, 0.5).lerp(testa0, 0.35), terra: cen.clone().setY(Math.max(0.25, cen.y * 0.8)) }, F, trauma * trauma, tReale);
  // i mobili che finiscono davanti all'obiettivo spariscono finché passano
  const O0 = regista.cam.position, v0 = cen.clone().sub(O0), l0 = v0.length(); v0.normalize(); for (const c of casa.cose) { if (c === presa) continue; const w = v3(c.corpo.translation()).sub(O0), t = w.dot(v0), r = c.dim.length() / 2; c.vista.visible = !(w.length() < r + 0.35 || (t > 0 && t < l0 * 0.72 && w.addScaledVector(v0, -t).length() < Math.min(0.55, r + 0.12))); }
}
let cieco = false, alza = 0, pitchSveglia = 0; const tono = new T.Color(), freddo = new T.Color(0.5, 0.95, 1);

/** Fotografia di un oggetto, fatta una volta sola quando serve. */
const album = {} as Record<string, string>; let studio: { s: T.Scene; c: T.PerspectiveCamera; k: HTMLCanvasElement; x: CanvasRenderingContext2D } | null = null;
function foto(id: string): string {
  if (album[id]) return album[id]; if (id in icone) return icone[id as IdSostanza]; const f = id in FERRI; let o: T.Object3D | null = null; if (!f && DEF[id]) o = modelloDef(DEF[id].parti, casa.mat); else if (id === 'moto') { o = motorino(); o.rotation.y = 1.1; } else { try { o = mani.modelloIn(id as IdArma).clone(true); } catch { return ''; } }
  if (!studio) { const s = new T.Scene(), l = new T.DirectionalLight(0xffe0b0, 3.4); l.position.set(-1, 2, 2); s.add(new T.HemisphereLight(0xffd8b0, 0x553322, 2.4), l); const k = document.createElement('canvas'); k.width = 176; k.height = 128; studio = { s, c: new T.PerspectiveCamera(22, 176 / 128, 0.01, 40), k, x: k.getContext('2d')! }; }
  const { s, c, k, x } = studio, w = new T.Group(); o.visible = true; o.traverse((q) => (q.visible = true)); if (f) { o.rotation.y = Math.PI; } w.add(o); s.add(w); const b = new T.Box3().setFromObject(w), ce = b.getCenter(V()), d = b.getSize(V()); w.position.sub(ce); c.position.copy(f ? V(0.12, 0.16, 1) : V(0.55, 0.5, 1)).normalize().multiplyScalar(Math.max(d.y * 1.25, (d.x + d.z * 0.5) / 1.3, 0.05) * 3.1); c.lookAt(0, 0, 0);
  const rt = ren.getRenderTarget(); ren.setRenderTarget(null); ren.setPixelRatio(1); ren.setSize(176, 128, false); ren.setClearColor(0, 0); ren.outputColorSpace = T.SRGBColorSpace; ren.clear(); ren.render(s, c); x.clearRect(0, 0, 176, 128); x.drawImage(tela, 0, 0); album[id] = k.toDataURL(); s.remove(w); ren.outputColorSpace = T.LinearSRGBColorSpace; ren.setClearColor(0, 1); ren.setRenderTarget(rt); misura(); return album[id];
}
function disegnaIcone() {
  const s = new T.Scene(); s.add(new T.HemisphereLight(0xffd8b0, 0x553322, 2.2)); const l = new T.DirectionalLight(0xffe0b0, 3.4); l.position.set(-1, 2, 2); s.add(l); const c = new T.PerspectiveCamera(24, 1, 0.01, 10); const k = document.createElement('canvas'); k.width = k.height = 96; const x = k.getContext('2d')!; ren.setPixelRatio(1); ren.setSize(96, 96, false); ren.setClearColor(0, 0); ren.outputColorSpace = T.SRGBColorSpace;
  for (const q of SOSTANZE) { const m = modello(q.id, casa.mat); const b = new T.Box3().setFromObject(m), ce = b.getCenter(V()), r = b.getSize(V()).length() / 2; m.position.sub(ce); s.add(m); c.position.set(0.5, 0.75, 1).normalize().multiplyScalar(r * (q.id === 'polvere' || q.id === 'canna' ? 4.2 : 5)); c.lookAt(0, 0, 0); ren.clear(); ren.render(s, c); x.clearRect(0, 0, 96, 96); x.drawImage(tela, 0, 0); icone[q.id] = k.toDataURL(); s.remove(m); }
  ren.outputColorSpace = T.LinearSRGBColorSpace; ren.setClearColor(0, 1);
}
async function via() {
  try { vestiTasti(); await Promise.all([document.fonts.load('40px "Creepster"'), ...FONTI.map((f) => document.fonts.load(`40px "${f}"`)), document.fonts.load('40px "Permanent Marker"'), document.fonts.load('600 16px "Barlow Condensed"'), avviaFisica()]); } catch (e) { schermo(`<div class="pagina centro"><h2>Non parte</h2><p>Questo telefono o browser non carica la fisica del gioco. Prova ad aprire il link nel browser normale, aggiornato.</p></div>`); throw e; }
  tex = creaTexture(); nuovoMondo(); const prova = new T.Scene(); casa = new Casa(tex, prova, ''); mani = new Mani(tex, casa.mat); mani.scena.add(mani.cam); lente2 = new Lente(mani.cam, mani.cam); mani.suEffetto = fattoVizio; mani.suGesto = gestoSuono; mani.suColpo = colpoDato; mani.suGettata = gettato; mani.suRicarica = faseRicarica; disegnaIcone(); creaVizi(); for (const i of [...Object.keys(FERRI), ...Object.keys(ARMI), 'munizioni']) foto(i);
  const q = $('#anello span'); q.innerHTML = `<svg viewBox="0 0 24 24" width="30" style="transform:none;fill:var(--crema);height:30px"><path d="M5 9.5C5 8 6 7 7.3 7c.4-1.3 1.3-1.8 2.3-1.8.8 0 1.5.3 1.9.9.5-.5 1.1-.7 1.8-.7 1 0 1.8.5 2.1 1.4.3-.1.6-.2 1-.2 1.500 0 2.600 1 2.600 2.500V14c0 3-2 5-5 5h-4C7 19 5 17 5 14zM8 8.500V12h1.500V8zm3.200-1V12h1.500V7.300zm3.200.300V12h1.500V8.300z"/></svg>`;
  prepara('casa', 'titolo'); misura(); lente(); titolo(); requestAnimationFrame(quadroVideo);
  // appiglio per le prove automatiche
  const tP = setInterval(() => { if (!document.hidden && (fase === 'titolo' || fase === 'cartello' || dove === 'casa') && !preparaPaese(7)) clearInterval(tP); }, 60);
  Object.assign(window, { __botte: { film, vivo: { reato, legge, arrestato, chiacchiera, arruola, arrivaCapo, sfida, SFIDE, sali, scendi, allena, balla, extra, apriBanco, paesano, scheda, cresce, posaMoto, get lavoro() { return lavoro; }, set lavoro(x) { lavoro = x; }, get sella() { return sella; }, get v() { return v; }, get occupato() { return occupato; } }, amici, set calme(k: number) { calme = k; }, prendiPiede: () => { const t = trascinabile(); if (t) prendiPiede(t); return !!t; }, get trascino() { return trascino; }, tocca, DEF, mani, inizia, comincia, posto: vai, moviola, impugna, apriArredo, posaNuovo, compra, cambia, spara, ricaricaFerro, mira, get ferro() { return ferro; }, get fond() { return fond; }, regista, get attore() { return attore; }, trovaFerro: (i: IdFerro) => trova(fond, i), afferra2: () => az?.fai(), get az() { return az; }, get arr() { return arr; }, get arma() { return arma; }, get v() { return v; }, get dove() { return dove; }, premi: (b: boolean) => { premuto = b; }, effetto: (i: IdSostanza) => effetti.set(i, { t: 20, tot: 20 }), fineReplay, iniziaArcade, arc, viaCartello, get sangue() { return sangue; }, usa, pugno, calcio, salta, afferra, agguanta: () => { const n = agguantabile(); if (n) agguanta(n); return !!n; }, finisci: (id?: IdFinale) => { const n = stretta?.n ?? bersaglio(9, -2); if (n) finisci(n, id); return cine?.c.nome; }, get cine() { return cine; }, get stretta() { return stretta; }, para, get s() { return { fase, vita, carica, botta, ondata, nemici, casa, io, tasche, ha, media, occhi, presa, bn, notte: nNotte }; }, guarda: (y: number, p: number) => { yaw = y; pitch = p; }, vai: (x: number, z: number) => corpo.setTranslation({ x, y: 0.9, z }, true), manuale: (v: boolean) => { if (manuale && !v) requestAnimationFrame(quadroVideo); manuale = v; }, avanza: (s: number, dt = 1 / 60) => { cieco = true; for (let t = 0; t < s; t += dt) fotogramma(dt); cieco = false; }, regola: (o: { vita?: number; carica?: number; botta?: number; tasche?: number }) => { if (o.vita != null) vita = o.vita; if (o.carica != null) carica = o.carica; if (o.botta != null) botta = o.botta; if (o.tasche != null) { tasche = zaino(o.tasche); disegnaVizi(); } }, disegna: (dt = 0.001) => fotogramma(dt), pianta: LOCALI, quota, libero, passo: (a: number, b: number, c: number, d: number) => casa.rete!.passo(a, b, c, d), suStrada: (x: number, z: number) => casa.passi.slice().sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z))[0], apriMappa, conta: () => { ren.info.autoReset = false; ren.info.reset(); fotogramma(0.001); const r = { ...ren.info.render }; ren.info.autoReset = true; return r; }, info: () => ren.info.render, programmi: () => (ren.info.programs ?? []).map((p) => p.cacheKey) } });
}
void via(); void FORI; void LX;
