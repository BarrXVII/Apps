/**
 * Icone pixel 12×12 al posto delle emoji del sistema (che su iPhone diventano disegni colorati
 * fuori stile). Ogni icona è una griglia di lettere: ogni lettera è un colore della tavolozza,
 * il punto è trasparente. Le scritte del gioco restano normali stringhe: un osservatore sostituisce
 * da solo i simboli con l'icona pixel, ovunque compaiano (pulsanti, HUD, finestre, avvisi).
 */

const PAL: Record<string, string> = {
  k: '#1a1010',
  w: '#efe6d2',
  W: '#ffffff',
  g: '#8a8794',
  G: '#55525e',
  y: '#ffd166',
  Y: '#c9902a',
  r: '#e0443a',
  R: '#8a1e22',
  b: '#4a7ae0',
  B: '#2a3f8a',
  c: '#8fe0ff',
  o: '#ff8a3a',
  p: '#c08a4a',
  P: '#7a4e24',
  v: '#b07aff',
  e: '#5ac85a',
  s: '#b8b6c4',
  n: '#ff9ad0',
  N: '#d85a9a',
  E: '#2f7a3a',
  a: '#c0501e',
  i: '#d8efff',
  I: '#7ab8e8',
};

const GRIDS: Record<string, string[]> = {
  // stagioni e feste
  primavera: [
    '............',
    '...nn.nn....',
    '..nnnnnnn...',
    '..nNnyyNn...',
    '...nyyyyn...',
    '..nnyyyyn...',
    '..nNnyyNn...',
    '..nnnnnnn...',
    '...nnEnn.ee.',
    '.eee.E.eee..',
    '..eeeEee....',
    '.....E......',
  ],
  estate: [
    '.....y......',
    '.y...y...y..',
    '..y.....y...',
    '....yyy.....',
    '...yyyyy....',
    'yy.yyoyy.yy.',
    '...yyyyo....',
    '....yyo.....',
    '..y.....y...',
    '.y...y...y..',
    '.....y......',
    '............',
  ],
  autunno: [
    '......o.....',
    '..o..ooo..o.',
    '..oo.oao.oo.',
    '.oooooaooooo',
    '..ooaoaoaoo.',
    '...ooaaaoo..',
    '.ooooaaaooo.',
    '..oaaaaaao..',
    '...oooaoo...',
    '......a.....',
    '.....a......',
    '....a.......',
  ],
  inverno: [
    '.....i......',
    '..i.iIi.i...',
    '...i.i.i....',
    '.i..iIi..i..',
    'iIi.iIi.iIi.',
    '.iiIIWIIii..',
    'iIi.iIi.iIi.',
    '.i..iIi..i..',
    '...i.i.i....',
    '..i.iIi.i...',
    '.....i......',
    '............',
  ],
  festa: [
    'k..........k',
    'kkk......kkk',
    'krkkkkkkkkyk',
    'krrkyykbbkyk',
    'krrkyykbbkyk',
    '.rk.yyk.bk..',
    '.k..yk..bk..',
    '....yk..k...',
    '..y......n..',
    '......c.....',
    '...n.....y..',
    '.....y......',
  ],
  spada: [
    '..........kk',
    '.........ksk',
    '........ksk.',
    '.......ksk..',
    '......ksk...',
    '..k..ksk....',
    '...kksk.....',
    '...kYk......',
    '..kYkk......',
    '.kpk..k.....',
    'kpk.........',
    'kk..........',
  ],
  lucchetto: [
    '....kkkk....',
    '...kssssk...',
    '..ksk..ksk..',
    '..ks....sk..',
    '..ks....sk..',
    '.kkkkkkkkkk.',
    '.kyyyyyyyyk.',
    '.kyyykkyyyk.',
    '.kyyykkyyyk.',
    '.kYyyykyyYk.',
    '.kYYYYYYYYk.',
    '.kkkkkkkkkk.',
  ],
  scudo: [
    '.kkkkkkkkkk.',
    '.kbbbbsssWk.',
    '.kbbbbssssk.',
    '.kbbbbssssk.',
    '.kbbbbssssk.',
    '.kssssBbbbk.',
    '.kssssbbbbk.',
    '..ksssbbbk..',
    '..ksssbbbk..',
    '...kssbbk...',
    '....ksbk....',
    '.....kk.....',
  ],
  teschio: [
    '...kkkkkk...',
    '..kwwwwwwk..',
    '.kwwwwwwwwk.',
    '.kwwwwwwwwk.',
    '.kwkkwwkkwk.',
    '.kwkkwwkkwk.',
    '.kwwwkkwwwk.',
    '..kwwwwwwk..',
    '...kwkwkwk..',
    '...kwwwwk...',
    '....kkkk....',
    '............',
  ],
  luna: [
    '....kkkk....',
    '...kyyyk....',
    '..kyyyk.....',
    '.kyyyk......',
    '.kyyk.......',
    '.kyyk.......',
    '.kyyk.......',
    '.kyyyk......',
    '..kyyyk..k..',
    '...kyyyyyk..',
    '....kkkkk...',
    '............',
  ],
  sole: [
    '.....y......',
    '.y...y...y..',
    '..y.....y...',
    '....kkkk....',
    '...kyyyyk...',
    'yy.kyyWyk.yy',
    '...kyyyyk...',
    '...kYyyYk...',
    '....kkkk....',
    '..y.....y...',
    '.y...y...y..',
    '.....y......',
  ],
  cenere: [
    '..o...o..o..',
    '.o...o..o...',
    '..o...o..o..',
    '.o...o..o...',
    '..o...o..o..',
    '............',
    '.kkkkkkkkkk.',
    'kggggggggggk',
    'kgGGGGGGGGgk',
    '.kggggggggk.',
    '..kkkkkkkk..',
    '............',
  ],
  disco: [
    'kkkkkkkkkkk.',
    'kbbsssssbbbk',
    'kbbssssksbbk',
    'kbbssssksbbk',
    'kbbbbbbbbbbk',
    'kbbbbbbbbbbk',
    'kbwwwwwwwwbk',
    'kbwkkkkkkwbk',
    'kbwwwwwwwwbk',
    'kbwkkkkkkwbk',
    'kbwwwwwwwwbk',
    'kkkkkkkkkkkk',
  ],
  pioggia: [
    '.....k......',
    '...kkkkk....',
    '..kbbbbbk...',
    '.kbbbbbbbk..',
    'kbbbbbbbbbk.',
    'kkkkkkkkkkk.',
    '.....k......',
    '.c...k...c..',
    '.....k......',
    '..c..k..c...',
    '...k.k......',
    '....k.......',
  ],
  neve: [
    '.....c......',
    '...c.c.c....',
    '....ccc.....',
    '.c..ccc..c..',
    '..c.ccc.c...',
    'cccccWccccc.',
    '..c.ccc.c...',
    '.c..ccc..c..',
    '....ccc.....',
    '...c.c.c....',
    '.....c......',
    '............',
  ],
  elmo: [
    '............',
    '...kkkkkk...',
    '..ksssssWk..',
    '.ksssssssk..',
    '.kssssssssk.',
    '.kskkkkkksk.',
    '.ksk....ksk.',
    '.ksk.kk.ksk.',
    '.ksk.kk.ksk.',
    '.kkk.kk.kkk.',
    '.....kk.....',
    '............',
  ],
  cuore: [
    '............',
    '.kkk...kkk..',
    'krrrk.krrrk.',
    'krWrrkrrrrk.',
    'krrrrrrrrrk.',
    'krrrrrrrrrk.',
    '.krrrrrrrk..',
    '..kRrrrRk...',
    '...kRrRk....',
    '....kRk.....',
    '.....k......',
    '............',
  ],
  ingranaggio: [
    '.....kk.....',
    '..kk.gg.kk..',
    '..kggggggk..',
    '...gkkkkg...',
    '.kgk....kgk.',
    'kggk....kggk',
    'kggk....kggk',
    '.kgk....kgk.',
    '...gkkkkg...',
    '..kggggggk..',
    '..kk.gg.kk..',
    '.....kk.....',
  ],
  coppia: [
    '............',
    '..kkk...kkk.',
    '.kyyyk.kyyyk',
    '.kyyyk.kyyyk',
    '..kkk...kkk.',
    '.kbbbk.krrrk',
    'kbbbbbkrrrrk',
    'kbbbbbkrrrrk',
    'kbbbbbkrrrrk',
    'kkkkkkkkkkkk',
    '............',
    '............',
  ],
  carte: [
    '...kkkkkkk..',
    '...kvvvvvk..',
    'kkkkkkkvvk..',
    'kwwwwwkvvk..',
    'kwyyywkvvk..',
    'kwyWywkvvk..',
    'kwyyywkvvk..',
    'kwwywwkkkk..',
    'kwwwwwk.....',
    'kwwwwwk.....',
    'kkkkkkk.....',
    '............',
  ],
  libro: [
    '............',
    '.kkkk..kkkk.',
    'kwwwwkkwwwwk',
    'kwkkwkkwkkwk',
    'kwwwwkkwwwwk',
    'kwkkwkkwkkwk',
    'kwwwwkkwwwwk',
    'kwkkwkkwkkwk',
    'kwwwwkkwwwwk',
    'kRRRRRRRRRRk',
    '.kkkkkkkkkk.',
    '............',
  ],
  cestino: [
    '....kkkk....',
    '.kkkkkkkkkk.',
    '.kggggggggk.',
    '..kkkkkkkk..',
    '..kgkgkgkk..',
    '..kgkgkgkk..',
    '..kgkgkgkk..',
    '..kgkgkgkk..',
    '..kgkgkgkk..',
    '..kgkgkgkk..',
    '...kkkkkk...',
    '............',
  ],
  pergamena: [
    '.kkkkkkkkk..',
    'kpppppppppk.',
    '.kkkkkkkkkk.',
    '..kwwwwwwk..',
    '..kwkkkkwk..',
    '..kwwwwwwk..',
    '..kwkkkwwk..',
    '..kwwwwwwk..',
    '..kwkkkkwk..',
    '.kkkkkkkkkk.',
    'kpppppppppk.',
    '.kkkkkkkkk..',
  ],
  fulmine: [
    '......kkk...',
    '.....kyyk...',
    '....kyyk....',
    '...kyyk.....',
    '..kyyykkk...',
    '..kyyyyyyk..',
    '...kkkyyk...',
    '.....kyk....',
    '....kyk.....',
    '...kyk......',
    '...kk.......',
    '............',
  ],
  cavallo: [
    '....kkk.....',
    '...kgggk....',
    '..kgkgggk...',
    '.kggggggk...',
    '.kkkkgggk...',
    '....kgggk...',
    '...kggggk...',
    '...kggggk...',
    '..kggggggk..',
    '.kkkkkkkkkk.',
    '.kggggggggk.',
    '.kkkkkkkkkk.',
  ],
  torre: [
    '.kk.kk.kk...',
    '.kgkkgkkgk..',
    '.kggggggggk.',
    '..kggggggk..',
    '..kggkkggk..',
    '..kggkkggk..',
    '..kggggggk..',
    '..kggggggk..',
    '..kggggggk..',
    '.kggggggggk.',
    '.kkkkkkkkkk.',
    '............',
  ],
  musica: [
    '...kkkkkkk..',
    '...kyyyyyk..',
    '...kkkkkyk..',
    '...k....yk..',
    '...y....yk..',
    '...y....y...',
    '...y....y...',
    '.kky..kky...',
    'kyyy.kyyy...',
    'kyyk.kyyk...',
    '.kk...kk....',
    '............',
  ],
  fiore: [
    '....vv......',
    '...vvvv.....',
    '.vv.vv.vv...',
    'vvvv..vvvv..',
    '.vv.yy.vv...',
    '...vyyv.....',
    '.vv.vv.vv...',
    'vvvv..vvvv..',
    '.vv.ee.vv...',
    '.....e......',
    '.....e......',
    '....eee.....',
  ],
  candelabro: [
    '.o...o...o..',
    '.y...y...y..',
    '.w...w...w..',
    '.k...k...k..',
    '.kkkkkkkkk..',
    '.....k......',
    '.....k......',
    '.....k......',
    '.....k......',
    '....kkk.....',
    '...kkkkk....',
    '............',
  ],
  carne: [
    '........kk..',
    '.......kwwk.',
    '......kwwk..',
    '...kkkkwk...',
    '..krrrRkk...',
    '.krrrrrRk...',
    'krwrrrrRk...',
    'krrrrrrRk...',
    'kRrrrrRRk...',
    '.kRRRRRk....',
    '..kkkkk.....',
    '............',
  ],
  onda: [
    '............',
    '....kkkk....',
    '...kcccck...',
    '..kcwkkwck..',
    '..kck..kk...',
    '.kcck.......',
    '.kcbck..kkk.',
    'kccbbckkccck',
    'kcbbbbccbbck',
    'kbbbbbbbbbbk',
    'kkbbbbbbbbkk',
    '..kkkkkkkk..',
  ],
  barca: [
    '.....kk.....',
    '.....krrk...',
    '....kwk.....',
    '...kwwkk....',
    '..kwwwkwk...',
    '..kwwwkwwk..',
    '.kwwwwkwwwk.',
    '.kkkkkkkkkk.',
    '.....pk.....',
    'kPPPPPPPPPPk',
    '.kppppppppk.',
    '..kkkkkkkk..',
  ],
  ancora: [
    '.....kk.....',
    '....kssk....',
    '....kkkk....',
    '..kkksskkk..',
    '..ksssssk...',
    '..kkksskkk..',
    '....kssk....',
    '.kk.kssk.kk.',
    'kssk.ss.kssk',
    'kssskssksssk',
    '.kksssssskk.',
    '...kkkkkk...',
  ],
  penna: [
    '.........kk.',
    '........kyyk',
    '.......kyyk.',
    '......kyyk..',
    '.....kyyk...',
    '....kyyk....',
    '...kyyk.....',
    '..kppk......',
    '..kpk.......',
    '.kkk........',
    '.k..........',
    '............',
  ],
};

/** simbolo (come compare nelle scritte) → icona */
export const GLYPH_ICON: Record<string, string> = {
  '⚔': 'spada',
  '🔒': 'lucchetto',
  '⛨': 'scudo',
  '🛡': 'scudo',
  '☠': 'teschio',
  '☾': 'luna',
  '☀': 'sole',
  '♨': 'cenere',
  '💾': 'disco',
  '☂': 'pioggia',
  '❄': 'neve',
  '⛑': 'elmo',
  '♥': 'cuore',
  '⚙': 'ingranaggio',
  '👥': 'coppia',
  '🎴': 'carte',
  '📖': 'libro',
  '🗑': 'cestino',
  '📜': 'pergamena',
  '⚡': 'fulmine',
  '♞': 'cavallo',
  '⛵': 'barca',
  '⚓': 'ancora',
  '♜': 'torre',
  '♫': 'musica',
  '❀': 'fiore',
  '♆': 'candelabro',
  '🍖': 'carne',
  '✎': 'penna',
  '⚑': 'festa',
  '☼': 'estate',
  '❦': 'autunno',
};

const urls = new Map<string, string>();
/** l'icona come immagine SVG nitida (data URI), utile anche in CSS */
export function pxIconUrl(name: string): string {
  let u = urls.get(name);
  if (u) return u;
  const rows = GRIDS[name] ?? [];
  let rects = '';
  rows.forEach((row, y) => {
    const r = row.padEnd(12, '.').slice(0, 12);
    for (let x = 0; x < 12; x++) {
      const c = PAL[r[x]];
      if (c) rects += `<rect x="${x}" y="${y}" width="1" height="1" fill="${c}"/>`;
    }
  });
  u = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 12" shape-rendering="crispEdges">${rects}</svg>`)}`;
  urls.set(name, u);
  return u;
}

const imgs = new Map<string, HTMLImageElement>();
/** l'icona pronta per un canvas (la prima volta può non essere ancora caricata: si ridisegna al giro dopo) */
export function pxIconImage(glyph: string): HTMLImageElement | null {
  const name = GLYPH_ICON[glyph.replace('\uFE0F', '')];
  if (!name) return null;
  let im = imgs.get(name);
  if (!im) {
    im = new Image();
    im.src = pxIconUrl(name);
    imgs.set(name, im);
  }
  return im.complete && im.naturalWidth ? im : null;
}

export function pxIcon(name: string): HTMLElement {
  const s = document.createElement('i');
  s.className = 'pxi';
  s.setAttribute('aria-hidden', 'true');
  s.style.backgroundImage = `url("${pxIconUrl(name)}")`;
  return s;
}

const GLYPH_RE = new RegExp(`(${Object.keys(GLYPH_ICON).join('|')})\\uFE0F?`, 'u');
const GLYPH_RE_G = new RegExp(GLYPH_RE.source, 'gu');

function swapText(node: Text) {
  const t = node.data;
  if (!GLYPH_RE.test(t)) return;
  const parent = node.parentNode;
  if (!parent || (parent as Element).closest?.('script,style,textarea,input')) return;
  const frag = document.createDocumentFragment();
  let last = 0;
  for (const m of t.matchAll(GLYPH_RE_G)) {
    if (m.index! > last) frag.append(t.slice(last, m.index));
    frag.append(pxIcon(GLYPH_ICON[m[1]]));
    last = m.index! + m[0].length;
  }
  if (last < t.length) frag.append(t.slice(last));
  parent.replaceChild(frag, node);
}

function scan(root: Node) {
  if (root.nodeType === Node.TEXT_NODE) return swapText(root as Text);
  if (root.nodeType !== Node.ELEMENT_NODE && root.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const found: Text[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) if (GLYPH_RE.test((n as Text).data)) found.push(n as Text);
  found.forEach(swapText);
}

/** Da chiamare una volta all'avvio: ogni simbolo che compare nella pagina diventa la sua icona pixel. */
export function installPixelIcons(root: HTMLElement = document.body) {
  for (const g of Object.keys(GLYPH_ICON)) pxIconImage(g);
  document.documentElement.style.setProperty('--pxi-lock', `url("${pxIconUrl('lucchetto')}")`);
  scan(root);
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'characterData') swapText(m.target as Text);
      else m.addedNodes.forEach(scan);
    }
  }).observe(root, { childList: true, subtree: true, characterData: true });
  // anche i titoli e le etichette (title, aria-label) restano senza emoji
}
