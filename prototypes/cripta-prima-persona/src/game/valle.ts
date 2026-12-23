// La Valle di Pietranera: il villaggio di Cripta, com'era, al centro di sei borghi. Prima della Notte
// della Nebbia ci abitavano in tremila; adesso quasi tutti i borghi sono vuoti. Solo dati.
import { Rng } from './rng';
import { FLOOR, WALL, bfs, type PropSpot } from './dungeon';
import { G, O, REGIONS, REGION_IDS, type Building, type Camp, type House, type Landmark, type Npc, type OverworldData, type QuestItemSpot, type RegionId } from './overworld';

export const VW = 237, VH = 227;
/** centro di Pietranera nella valle, e quanto si sposta ogni cosa della mappa vecchia */
export const VC = { x: 118, y: 113 };
const R_PAESE = 56;

export type Stato = 'vuota' | 'rotta' | 'bruciata';
export interface Borgo {
  id: RegionId;
  x: number;
  y: number;
  r: number;
  /** quante case per anello, e in che stato sono (estratte a giro) */
  anelli: number[];
  stati: (Stato | null)[];
  muro: House['style'][];
}
const giro = (gradi: number, d = 88) => ({ x: Math.round(VC.x + Math.cos((gradi * Math.PI) / 180) * d), y: Math.round(VC.y + Math.sin((gradi * Math.PI) / 180) * d) });
export const BORGHI: Borgo[] = [
  { id: 'valchiara', ...giro(180), r: 21, anelli: [5, 8], stati: ['vuota', 'rotta', 'rotta', 'vuota', 'rotta'], muro: ['graticcio', 'legno'] },
  { id: 'santacroce', ...giro(240), r: 22, anelli: [4, 7], stati: ['rotta', 'vuota', 'rotta'], muro: ['pietra', 'pietra', 'graticcio'] },
  { id: 'borgobrace', ...giro(300), r: 22, anelli: [6, 9], stati: ['bruciata', 'bruciata', 'bruciata', 'rotta'], muro: ['pietra', 'legno'] },
  { id: 'cadelponte', ...giro(0), r: 21, anelli: [5, 8], stati: [null, 'vuota', null, 'rotta', 'vuota'], muro: ['graticcio', 'pietra'] },
  { id: 'mulini', ...giro(60), r: 19, anelli: [5, 5], stati: [null, null, 'vuota', null, 'rotta'], muro: ['legno', 'graticcio'] },
  { id: 'fontescura', ...giro(120), r: 21, anelli: [5, 8], stati: ['vuota', 'vuota', 'rotta'], muro: ['graticcio', 'legno', 'pietra'] },
];
const B = Object.fromEntries(BORGHI.map((b) => [b.id, b])) as Record<string, Borgo>;
/** dov'è in agguato ogni boss: sempre in uno slargo ai margini del suo borgo */
export const TANE: Record<string, { x: number; y: number; region: RegionId }> = {
  'boss-ratto': { x: B.valchiara.x - 1, y: B.valchiara.y + 27, region: 'valchiara' },
  'boss-cavaliere': { x: B.santacroce.x - 2, y: B.santacroce.y - 23, region: 'santacroce' },
  'boss-ares': { x: B.borgobrace.x + 28, y: B.borgobrace.y + 1, region: 'borgobrace' },
};

/** chi resta a Pietranera dopo la Notte (gli altri sono andati via, o non sono mai tornati) */
const RESTANO = new Set(['berta', 'mirta', 'fabbro', 'capitano', 'becchino', 'fabio', 'antonella', 'rocco', 'cecilia', 'tito', 'maestra', 'sindaco', 'bardo', 'ortensia', 'cacciatrice']);
/** e chi si incontra nei borghi: [id, borgo, dx, dy] */
const FUORI: [string, RegionId, number, number][] = [
  ['nora', 'mulini', 3, 3],
  ['dario', 'cadelponte', -3, 3],
  ['lucia', 'cadelponte', 5, -3],
  ['ezio', 'valchiara', 13, -4],
  ['fraMauro', 'santacroce', 10, 9],
  ['guglielmo', 'fontescura', -4, 4],
];

/** Sposta tutto ciò che ha coordinate (x, y e affini) di (dx, dy). */
function sposta<T>(v: T, dx: number, dy: number, visti = new Set<unknown>()): T {
  if (!v || typeof v !== 'object' || visti.has(v)) return v;
  visti.add(v);
  if (Array.isArray(v)) {
    for (const e of v) sposta(e, dx, dy, visti);
    return v;
  }
  const o = v as Record<string, unknown>;
  for (const k of Object.keys(o)) {
    const q = o[k];
    if (typeof q === 'number') {
      if (k === 'x' || k === 'x0' || k === 'x1' || k === 'stairX') o[k] = q + dx;
      else if (k === 'y' || k === 'y0' || k === 'y1' || k === 'z') o[k] = q + dy;
    } else sposta(q, dx, dy, visti);
  }
  return v;
}

/** Ritaglia il villaggio dalla mappa vecchia e gli costruisce attorno la valle. */
export function valle(old: OverworldData, vecchio: { x: number; y: number }): OverworldData {
  const rng = new Rng(0x9a11e);
  const OX = vecchio.x - VC.x, OY = vecchio.y - VC.y;
  const N = VW * VH;
  const ground = new Uint8Array(N), obj = new Uint8Array(N), region = new Uint8Array(N), tiles = new Uint8Array(N);
  /** 1 = non ci cresce niente */
  const keep = new Uint8Array(N);
  const id = (x: number, y: number) => y * VW + x;
  const dentro = (x: number, y: number, p = 0) => x >= p && y >= p && x < VW - p && y < VH - p;
  const cod = (r: RegionId) => REGION_IDS.indexOf(r);
  const paese = (x: number, y: number) => Math.hypot(x - VC.x, y - VC.y) < R_PAESE + 1.5;
  // macchie morbide, sempre uguali
  const rum = (x: number, y: number) => 0.5 + 0.25 * Math.sin(x * 0.31 + 1.3 * Math.sin(y * 0.17)) + 0.25 * Math.sin(y * 0.27 + 1.7 * Math.sin(x * 0.13 + 2));
  const disco = (cx: number, cy: number, r: number, fn: (x: number, y: number, d: number, i: number) => void) => {
    for (let y = Math.floor(cy - r); y <= cy + r; y++)
      for (let x = Math.floor(cx - r); x <= cx + r; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d <= r && dentro(x, y)) fn(x, y, d, id(x, y));
      }
  };

  // 1. regioni e terreno: il villaggio si copia, il resto si rifà
  for (let y = 0; y < VH; y++)
    for (let x = 0; x < VW; x++) {
      const i = id(x, y);
      if (paese(x, y)) {
        const j = (y + OY) * old.w + x + OX;
        ground[i] = old.ground[j];
        obj[i] = old.obj[j];
        region[i] = cod('villaggio');
        keep[i] = 1;
        continue;
      }
      let r: RegionId = rum(x * 0.45, y * 0.45) + (x < VC.x ? 0.14 : -0.06) > 0.56 ? 'bosco' : 'prati';
      for (const b of BORGHI) if (Math.hypot(x - b.x, y - b.y) < b.r + 5 + rum(x, y) * 4) r = b.id;
      for (const t of Object.values(TANE)) if (Math.hypot(x - t.x, y - t.y) < 11) r = t.region;
      region[i] = cod(r);
      const n = rum(x * 1.7, y * 1.7);
      ground[i] = r === 'borgobrace' ? (n > 0.3 ? G.CENERE : G.FANGO) : r === 'fontescura' ? (n > 0.78 ? G.FANGO : n < 0.2 ? G.MUSCHIO : G.ERBA) : r === 'santacroce' && n > 0.8 ? G.FANGO : n > 0.9 ? G.FANGO : G.ERBA;
    }

  // 2. strade: da ogni borgo al villaggio, e un anello che li unisce
  const strade: [number, number][] = [];
  const via = (a: [number, number], b: [number, number], nelPaese = false) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L;
    for (let t = 0; t <= L; t += 0.5) {
      const q = Math.sin((t / L) * Math.PI) * Math.sin(t * 0.09) * (nelPaese ? 0 : 3.2);
      const px = a[0] + dx * t - dy * q, py = a[1] + dy * t + dx * q;
      disco(px, py, 1.3, (x, y, _d, i) => {
        if (paese(x, y)) {
          // dentro il recinto si apre solo il varco: niente case né vie toccate
          if (obj[i] === O.RECINTO || obj[i] === O.QUERCIA || obj[i] === O.ROCCIA || obj[i] === O.CESPUGLIO) obj[i] = O.NULLA;
          if (!obj[i] && ground[i] === G.ERBA) ground[i] = G.SENTIERO;
          return;
        }
        ground[i] = G.SENTIERO;
        obj[i] = O.NULLA;
        keep[i] = 1;
      });
      strade.push([px, py]);
    }
  };
  BORGHI.forEach((b, k) => {
    const n = BORGHI[(k + 1) % BORGHI.length];
    const L = Math.hypot(VC.x - b.x, VC.y - b.y);
    via([b.x, b.y], [b.x + ((VC.x - b.x) / L) * (L - 47), b.y + ((VC.y - b.y) / L) * (L - 47)], false);
    // l'anello passa un po' più in fuori della linea dritta
    const mx = (b.x + n.x) / 2, my = (b.y + n.y) / 2, m = Math.hypot(mx - VC.x, my - VC.y) || 1;
    const o: [number, number] = [mx + ((mx - VC.x) / m) * 5, my + ((my - VC.y) / m) * 5];
    via([b.x, b.y], o);
    via(o, [n.x, n.y]);
  });
  for (const [k, t] of Object.entries(TANE)) {
    const b = B[t.region];
    via([b.x, b.y], [t.x, t.y]);
    disco(t.x, t.y, 9, (_x, _y, d, i) => {
      keep[i] = 1;
      obj[i] = O.NULLA;
      if (d < 7.5) ground[i] = k === 'boss-ares' ? G.CENERE : k === 'boss-cavaliere' ? G.PIETRA : G.FANGO;
    });
  }

  // 3. un torrente a est, col ponte che dà il nome al borgo
  const px = B.cadelponte.x - 25;
  for (let y = 0; y < VH; y++) {
    const x = px + Math.sin(y / 14) * 3.4 + (y > 150 ? (y - 150) * 0.42 : 0) + (y < 70 ? (70 - y) * 0.2 : 0);
    disco(x, y, 1.8, (qx, qy, _d, i) => {
      if (paese(qx, qy) || BORGHI.some((b) => Math.hypot(qx - b.x, qy - b.y) < b.r + 1)) return;
      ground[i] = ground[i] === G.SENTIERO || ground[i] === G.PONTE ? G.PONTE : G.ACQUA;
      if (ground[i] === G.ACQUA) obj[i] = O.NULLA;
      keep[i] = 1;
    });
  }

  // 4. i borghi: piazza col pozzo, case in due anelli con la porta verso la piazza
  const tetti = ['#7a2e2a', '#5a4630', '#6b4a2a', '#4a4438', '#8a5a1a', '#3d5a3a'];
  const muri = { graticcio: ['#a89878', '#9a8a6e'], pietra: ['#8a8478', '#7c776c'], legno: ['#7a5a3a', '#6a4c30'] } as const;
  const houses: House[] = [];
  const buildings: Building[] = [];
  const props: PropSpot[] = [];
  const libero = (x0: number, y0: number, w: number, h: number, m = 1) => {
    for (let y = y0 - m; y < y0 + h + m; y++)
      for (let x = x0 - m; x < x0 + w + m; x++) if (!dentro(x, y, 4) || keep[id(x, y)] || paese(x, y)) return false;
    return true;
  };
  const occupa = (x0: number, y0: number, w: number, h: number, m = 1) => {
    for (let y = y0 - m; y < y0 + h + m; y++) for (let x = x0 - m; x < x0 + w + m; x++) keep[id(x, y)] = 1;
  };
  /** vialetto dalla porta verso la piazza, finché non trova una strada */
  const vialetto = (x: number, y: number, b: Borgo) => {
    for (let k = 0; k < 24; k++) {
      const i = id(x, y);
      if (ground[i] === G.SENTIERO || ground[i] === G.PIAZZA || obj[i] === O.CASA || obj[i] === O.EDIFICIO) return;
      ground[i] = G.SENTIERO;
      obj[i] = O.NULLA;
      keep[i] = 1;
      if (Math.abs(b.x - x) > Math.abs(b.y - y)) x += Math.sign(b.x - x);
      else y += Math.sign(b.y - y);
    }
  };
  const edificio = (kind: Building['kind'], name: string, r: RegionId, dx: number, dy: number, w: number, h: number) => {
    const b = B[r];
    for (let q = 0; q < 400; q++) {
      const a = q * 2.4, d = q * 0.045;
      const x = Math.round(b.x + dx + Math.cos(a) * d - w / 2), y = Math.round(b.y + dy + Math.sin(a) * d - h / 2);
      if (!libero(x, y, w, h + 2)) continue;
      const door = { x: x + Math.floor(w / 2), y: y + h };
      buildings.push({ id: buildings.length, kind, name, x, y, w, h, door, region: r, tier: REGIONS[r].tier });
      occupa(x, y, w, h + 2);
      for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) (obj[id(xx, yy)] = O.EDIFICIO), (ground[id(xx, yy)] = G.PIETRA);
      for (let yy = y + h; yy <= y + h + 1; yy++) for (let xx = door.x - 1; xx <= door.x + 1; xx++) ground[id(xx, yy)] = G.SENTIERO;
      vialetto(door.x, door.y + 2, b);
      props.push({ x: door.x, y: door.y, kind: 'ingresso', bld: buildings.length - 1, name });
      return;
    }
  };
  for (const b of BORGHI)
    disco(b.x, b.y, 5.2, (_x, _y, d, i) => {
      ground[i] = d < 4.6 ? G.PIAZZA : G.SENTIERO;
      obj[i] = O.NULLA;
      keep[i] = 1;
    });
  // i luoghi veri delle missioni prima delle case, così hanno il posto migliore
  edificio('chiesa', 'Chiesa di Santa Croce', 'santacroce', 1, -13, 6, 8);
  edificio('rovina', 'Granaio di Valchiara', 'valchiara', -11, 8, 5, 4);
  edificio('rovina', 'Casa del Console', 'borgobrace', -12, -9, 5, 4);
  edificio('torre', 'Torre del Dazio', 'cadelponte', 12, 11, 4, 4);
  edificio('rovina', 'Casa di Barrù', 'fontescura', 11, 9, 5, 4);

  const landmarks: Landmark[] = [];
  const luogo = (lid: string, name: string, x: number, y: number, r: RegionId, spazio = 3) => {
    let q = { x, y };
    if (spazio) cerca: for (let d = 0; d < 14; d++) for (let a = 0; a < 16; a++) {
      const nx = Math.round(x + Math.cos((a / 16) * 6.283) * d), ny = Math.round(y + Math.sin((a / 16) * 6.283) * d);
      if (libero(nx - spazio, ny - spazio, spazio * 2 + 1, spazio * 2 + 1, 0)) {
        q = { x: nx, y: ny };
        break cerca;
      }
    }
    landmarks.push({ id: lid, name, ...q, region: r });
    if (spazio) disco(q.x, q.y, spazio, (_x, _y, _d, i) => ((keep[i] = 1), (obj[i] = O.NULLA)));
    return q;
  };
  for (const b of BORGHI) luogo(b.id, REGIONS[b.id].name, b.x, b.y, b.id, 0);
  // il mulino a vento e il cerchio di pietre li disegna già la mappa (render/mondo.ts)
  const mul = luogo('colle-vento', 'Mulino di Nora', B.mulini.x + 9, B.mulini.y - 11, 'mulini', 4);
  for (let x = mul.x; x <= mul.x + 1; x++) for (let y = mul.y - 2; y <= mul.y - 1; y++) obj[id(x, y)] = O.MENHIR;
  const men = luogo('menhir', 'Cerchio della Nebbia', VC.x - 88, VC.y + 62, 'bosco', 6);
  for (let k = 0; k < 7; k++) obj[id(Math.round(men.x + Math.cos((k / 7) * 6.283 + 0.3) * 3.4), Math.round(men.y + Math.sin((k / 7) * 6.283 + 0.3) * 3.4))] = O.MENHIR;
  luogo('orme', 'Impronte nel fango', VC.x - 60, VC.y - 32, 'bosco', 3);
  luogo('accampamento', 'Accampamento dei profughi', VC.x + 58, VC.y + 34, 'prati', 4);
  luogo('quercia', 'Quercia dei Giuramenti', VC.x - 2, VC.y - 78, 'prati', 3);
  luogo('guado', 'Vecchio guado', VC.x + 62, VC.y - 32, 'prati', 2);
  luogo('statua', 'Statua dell’Eroe', B.borgobrace.x - 9, B.borgobrace.y + 9, 'borgobrace', 2);
  luogo('cimitero', 'Camposanto', B.santacroce.x - 13, B.santacroce.y - 2, 'santacroce', 4);

  for (const b of BORGHI) {
    let k = 0;
    b.anelli.forEach((n, a) => {
      const R = a ? b.r - 5 : 9.5;
      for (let j = 0; j < n + 5; j++) {
        if (houses.filter((q) => Math.hypot(q.x - b.x, q.y - b.y) < b.r + 5).length >= b.anelli.slice(0, a + 1).reduce((s, v) => s + v, 0)) break;
        const an = ((j + (a ? 0.35 : 0.1)) / (n + 1)) * Math.PI * 2 + a * 0.4;
        const stato = b.stati[k % b.stati.length], rotta = stato === 'rotta' || stato === 'bruciata';
        const w = rotta ? 6 : 4 + (k % 3 === 1 ? 1 : 0), h = rotta ? 5 : 4;
        let fatto = false;
        for (let q = 0; q < 14 && !fatto; q++) {
          const rr = R + (q % 5) * 0.8, aa = an + (Math.floor(q / 5) - 0.5) * 0.16;
          const x = Math.round(b.x + Math.cos(aa) * rr - w / 2), y = Math.round(b.y + Math.sin(aa) * rr - h / 2);
          if (!libero(x, y, w, h)) continue;
          fatto = true;
          occupa(x, y, w, h);
          const door = y + h / 2 < b.y ? 0 : 2, style = b.muro[k % b.muro.length]!;
          houses.push({ x, y, w, h, roof: tetti[(k + a) % tetti.length], wall: stato === 'bruciata' ? ['#4a423c', '#3e3834'][k % 2] : muri[style][k % 2], door, style, floors: k % 4 === 0 ? 2 : 1, stato: stato ?? undefined, garden: !stato && k % 2 === 0 });
          const mx = x + Math.floor(w / 2);
          for (let yy = y; yy < y + h; yy++)
            for (let xx = x; xx < x + w; xx++) {
              const i = id(xx, yy), bordo = xx === x || yy === y || xx === x + w - 1 || yy === y + h - 1;
              const porta = (xx === mx || xx === mx - 1) && yy === (door ? y : y + h - 1);
              ground[i] = G.PIETRA;
              // nelle case crollate si entra: restano i muri, senza tetto
              obj[i] = rotta && (!bordo || porta) ? O.NULLA : O.CASA;
            }
          vialetto(mx, door ? y - 1 : y + h, b);
          k++;
        }
      }
    });
  }

  // 5. il villaggio com'era, senza ciò che stava fuori dal recinto
  const S = sposta({ houses: old.houses, lamps: old.lamps, stalls: old.stalls, market: old.market, arena: old.arena, watchtower: old.watchtower, stalla: old.stalla, orto: old.orto, pozzo: old.pozzo, npcs: old.npcs, props: old.props, panoramas: old.panoramas, start: old.start }, -OX, -OY);
  const inP = (q: { x: number; y: number }) => Math.hypot(q.x - VC.x, q.y - VC.y) < R_PAESE;
  const npcs: Npc[] = S.npcs.filter((n) => RESTANO.has(n.id) && inP(n));
  props.push(...S.props.filter((p) => inP(p) && p.kind !== 'ingresso' && p.kind !== 'vaso' && p.kind !== 'fondatori' && p.kind !== 'terme' && p.kind !== 'altare'));

  // 6. cosa c'è nei borghi
  const camps: Camp[] = [];
  const vicino = (x: number, y: number, l: { x: number; y: number }[], r: number) => l.some((q) => Math.hypot(q.x - x, q.y - y) < r);
  for (const b of BORGHI) {
    props.push({ x: b.x, y: b.y, kind: b.id === 'santacroce' ? 'statua' : 'pozzo' });
    props.push({ x: b.x + 4, y: b.y + 4, kind: 'pietra', name: b.id });
  }
  const sbirciaLibero = (x: number, y: number, r: number): { x: number; y: number } => {
    for (let d = 0; d < 12; d++)
      for (let yy = y - d; yy <= y + d; yy++)
        for (let xx = x - d; xx <= x + d; xx++) {
          if (Math.max(Math.abs(xx - x), Math.abs(yy - y)) !== d || !dentro(xx, yy, 3)) continue;
          const i = id(xx, yy);
          if (obj[i] && obj[i] < O.DECOR) continue;
          if (ground[i] === G.ACQUA || vicino(xx, yy, props, r) || vicino(xx, yy, npcs, r)) continue;
          return { x: xx, y: yy };
        }
    return { x, y };
  };
  for (const [nid, r, dx, dy] of FUORI) {
    const q = sbirciaLibero(B[r].x + dx, B[r].y + dy, 1.6);
    npcs.push({ id: nid, ...q, face: Math.atan2(B[r].x - q.x, B[r].y - q.y) });
  }

  // 7. natura: alberi e cespugli, mai attaccati tra loro né ai muri
  const LAP = landmarks.find((l) => l.id === 'cimitero')!;
  const grosso = new Set<number>([O.QUERCIA, O.ABETE, O.SECCO, O.ROCCIA, O.LAPIDE]);
  for (let y = 0; y < VH; y++)
    for (let x = 0; x < VW; x++) {
      const i = id(x, y), e = Math.min(x, y, VW - 1 - x, VH - 1 - y);
      if (e < 2 + rum(x, y) * 3) {
        obj[i] = REGION_IDS[region[i]] === 'borgobrace' ? O.RUPE : (x * 7 + y * 3) % 5 ? O.ABETE : O.QUERCIA;
        if (ground[i] === G.ACQUA) obj[i] = O.NULLA;
        continue;
      }
      if (keep[i] || obj[i]) continue;
      const r = REGION_IDS[region[i]], q = rng.next(), d = rum(x * 2.3 + 11, y * 2.3 + 7);
      let o: number = O.NULLA;
      if (Math.hypot(x - LAP.x, y - LAP.y) < 11 && r === 'santacroce') o = x % 2 === 0 && y % 3 === 0 && q < 0.8 ? O.LAPIDE : q > 0.93 ? O.OSSA : O.NULLA;
      else if (r === 'bosco') o = q < 0.09 + d * 0.13 ? (rng.chance(0.5) ? O.QUERCIA : O.ABETE) : q < 0.3 ? O.CESPUGLIO : q < 0.33 ? O.FUNGHI : q < 0.345 ? O.ROCCIA : O.NULLA;
      else if (r === 'borgobrace') o = q < 0.05 ? O.SECCO : q < 0.075 ? O.ROCCIA : q < 0.11 ? O.OSSA : O.NULLA;
      else if (r === 'fontescura' || r === 'santacroce') o = q < 0.05 ? O.SECCO : q < 0.07 ? O.QUERCIA : q < 0.13 ? O.CESPUGLIO : q < 0.15 ? O.FUNGHI : O.NULLA;
      else o = q < 0.022 + d * 0.035 ? O.QUERCIA : q < 0.07 ? O.ROCCIA * (q > 0.062 ? 1 : 0) : q < 0.11 ? O.CESPUGLIO : q < 0.19 ? O.FIORI : O.NULLA;
      if (grosso.has(o)) {
        let v = false;
        for (let oy = -1; oy <= 1 && !v; oy++)
          for (let ox = -1; ox <= 1 && !v; ox++) {
            const p = obj[id(x + ox, y + oy)];
            if (p === O.CASA || p === O.EDIFICIO || (o !== O.LAPIDE && grosso.has(p))) v = true;
          }
        if (v) o = O.CESPUGLIO;
      }
      obj[i] = o;
    }
  for (const p of [...props, ...npcs]) for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
    const i = id(p.x + ox, p.y + oy);
    if (!paese(p.x, p.y) && grosso.has(obj[i])) obj[i] = O.NULLA;
  }

  // 8. dove si cammina; ciò che non si raggiunge diventa bosco fitto
  for (let i = 0; i < N; i++) tiles[i] = ground[i] !== G.ACQUA && (obj[i] === O.NULLA || obj[i] >= O.DECOR) ? FLOOR : WALL;
  for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) if (paese(x, y)) tiles[id(x, y)] = obj[id(x, y)] === O.NULLA || obj[id(x, y)] >= O.DECOR ? old.tiles[(y + OY) * old.w + x + OX] | (ground[id(x, y)] === G.ACQUA ? 0 : FLOOR) : WALL;
  const start = { x: VC.x, y: VC.y + 3 };
  const d0 = bfs({ w: VW, h: VH, tiles }, start.x, start.y);
  for (let i = 0; i < N; i++) if (tiles[i] === FLOOR && d0[i] < 0 && !paese(i % VW, Math.floor(i / VW))) (tiles[i] = WALL), (obj[i] = O.ROCCIA);
  const cammina = (x: number, y: number) => dentro(x, y, 3) && tiles[id(x, y)] === FLOOR && d0[id(x, y)] >= 0;

  // 9. mostri: dentro i borghi vuoti e nelle terre di mezzo
  const campo = (x: number, y: number, r: RegionId, enemies: string[], extra: Partial<Camp> = {}) => camps.push({ id: camps.length, x, y, region: r, enemies, tier: REGIONS[r].tier, ...extra });
  const porte = buildings.map((b) => b.door), tane = Object.values(TANE), fuori = npcs.filter((n) => !inP(n));
  const quanti: Partial<Record<RegionId, number>> = { prati: 17, bosco: 20, valchiara: 6, santacroce: 7, borgobrace: 8, cadelponte: 3, fontescura: 7 };
  for (const [r, n] of Object.entries(quanti) as [RegionId, number][]) {
    for (let k = 0, t = 0; k < n && t < 9000; t++) {
      const b = B[r];
      const x = b ? Math.round(b.x + (rng.next() - 0.5) * 2 * (b.r + 4)) : rng.int(6, VW - 7), y = b ? Math.round(b.y + (rng.next() - 0.5) * 2 * (b.r + 4)) : rng.int(6, VH - 7);
      if (!cammina(x, y) || REGION_IDS[region[id(x, y)]] !== r || Math.hypot(x - VC.x, y - VC.y) < R_PAESE + 9) continue;
      if (vicino(x, y, camps, 9) || vicino(x, y, tane, 13) || vicino(x, y, fuori, 9) || vicino(x, y, porte, 4) || vicino(x, y, [{ x: B.mulini.x, y: B.mulini.y }], 23) || (b && Math.hypot(x - b.x, y - b.y) < 6)) continue;
      const m = rng.int(2, r === 'prati' ? 3 : 4);
      campo(x, y, r, Array.from({ length: m }, () => rng.pick(REGIONS[r].enemies)), { elite: r !== 'prati' && r !== 'valchiara' && rng.chance(0.2) });
      k++;
    }
  }
  for (const [boss, l] of Object.entries(TANE)) campo(l.x, l.y, l.region, [boss], { boss, tier: REGIONS[l.region].tier + 1 });

  // 10. scrigni, vasi e oggetti delle missioni
  const items: QuestItemSpot[] = [];
  const semina = (r: RegionId, n: number, dist: number, fn: (x: number, y: number, k: number) => void, attorno?: { x: number; y: number; r: number }) => {
    for (let k = 0, t = 0; k < n && t < 6000; t++) {
      const b = attorno ?? B[r] ?? { x: VC.x, y: VC.y, r: 104 };
      const x = Math.round(b.x + (rng.next() - 0.5) * 2 * (b.r + 3)), y = Math.round(b.y + (rng.next() - 0.5) * 2 * (b.r + 3));
      if (!cammina(x, y) || REGION_IDS[region[id(x, y)]] !== r || ground[id(x, y)] === G.SENTIERO || ground[id(x, y)] === G.PONTE || (paese(x, y) && r !== 'villaggio')) continue;
      if (vicino(x, y, props, dist) || vicino(x, y, items, 3) || vicino(x, y, npcs, 2.5) || vicino(x, y, tane, 9)) continue;
      fn(x, y, k++);
    }
  };
  let wk = 0;
  for (const r of ['prati', 'bosco', 'valchiara', 'santacroce', 'borgobrace', 'cadelponte', 'mulini', 'fontescura'] as RegionId[]) {
    semina(r, B[r] ? 4 : 9, 5, (x, y, k) => props.push({ x, y, kind: 'scrigno', key: `v${wk++}`, tier: REGIONS[r].tier, rich: k === 0 && !!B[r], name: 'Cassa abbandonata' }));
    semina(r, B[r] ? 7 : 12, 3, (x, y) => props.push({ x, y, kind: 'vaso' }));
  }
  const sacchi = (item: string, r: RegionId, n: number) => semina(r, n, 3, (x, y) => items.push({ item, x, y }));
  sacchi('sacco-grano', 'valchiara', 6);
  sacchi('medaglia', 'santacroce', 6);
  sacchi('giocattolo', 'fontescura', 5);
  sacchi('erba-luna', 'bosco', 8);
  sacchi('campanella', 'prati', 5);
  for (const p of [...props, ...items]) if (obj[id(p.x, p.y)] !== O.NULLA) (obj[id(p.x, p.y)] = O.NULLA), (tiles[id(p.x, p.y)] = FLOOR);
  for (const n of npcs) (obj[id(n.x, n.y)] = O.NULLA), (tiles[id(n.x, n.y)] = FLOOR);

  return {
    ...old, ...S,
    w: VW, h: VH, tiles, ground, obj, region, start,
    camps, npcs, landmarks, buildings, items, props,
    houses: [...S.houses.filter(inP), ...houses],
    lamps: [...S.lamps.filter(inP), ...['cadelponte', 'mulini'].flatMap((r) => [-1, 1].map((s) => ({ x: B[r].x + s * 5, y: B[r].y - 3 })))],
    panoramas: S.panoramas.filter(inP),
    altars: [], chests: [], secrets: [], tower: undefined, pozzo: undefined,
  };
}
