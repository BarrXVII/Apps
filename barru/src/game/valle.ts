// La regione di Pietranera: in alto la città del Re, in basso Tollo, dove Barrù è nato, e in mezzo
// i borghi sparsi com'erano prima della Notte della Nebbia, quando ci abitavano in tremila. Solo dati.
import { Rng } from './rng';
import { FLOOR, WALL, bfs, type PropSpot } from './dungeon';
import { G, O, REGIONS, REGION_IDS, type Building, type Camp, type House, type Landmark, type Npc, type OverworldData, type QuestItemSpot, type RegionId } from './overworld';
import { PERSONE } from '../prima/gente';

export const VW = 262, VH = 304;
/** centro della città del Re */
export const VC = { x: 132, y: 66 };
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
export const BORGHI: Borgo[] = [
  { id: 'tollo', x: 112, y: 258, r: 22, anelli: [6, 8], stati: [null, null, null, 'vuota', null, null, 'rotta'], muro: ['graticcio', 'pietra', 'legno'] },
  { id: 'valchiara', x: 44, y: 214, r: 20, anelli: [5, 7], stati: ['vuota', 'rotta', 'rotta', 'vuota', 'rotta'], muro: ['graticcio', 'legno'] },
  { id: 'mulini', x: 178, y: 228, r: 15, anelli: [6], stati: [null, null, 'vuota', null, 'rotta'], muro: ['legno', 'graticcio'] },
  { id: 'cadelponte', x: 214, y: 162, r: 18, anelli: [4, 6], stati: [null, 'vuota', null, 'rotta', 'vuota'], muro: ['graticcio', 'pietra'] },
  { id: 'santacroce', x: 40, y: 132, r: 18, anelli: [3, 6], stati: ['rotta', 'vuota', 'rotta'], muro: ['pietra', 'pietra', 'graticcio'] },
  { id: 'borgobrace', x: 226, y: 86, r: 25, anelli: [6, 11], stati: ['bruciata', 'bruciata', 'bruciata', 'rotta'], muro: ['pietra', 'legno'] },
  { id: 'fontescura', x: 34, y: 48, r: 14, anelli: [6], stati: ['vuota', 'vuota', 'rotta'], muro: ['graticcio', 'legno', 'pietra'] },
  // il borgo che non ricorda nessuno: le case sono intere, gli abitanti no
  { id: 'malanome', x: 238, y: 216, r: 13, anelli: [7], stati: ['vuota'], muro: ['pietra', 'graticcio'] },
];
const B = Object.fromEntries(BORGHI.map((b) => [b.id, b])) as Record<string, Borgo>;
export const TOLLO = B.tollo;
/** gli abitanti di questi borghi stanno al sicuro: niente mostri a ridosso */
const VIVI = ['tollo', 'mulini', 'malanome'];
/** dov'è in agguato ogni boss */
export const TANE: Record<string, { x: number; y: number; region: RegionId }> = {
  'boss-ratto': { x: 42, y: 242, region: 'valchiara' },
  'boss-cavaliere': { x: 37, y: 106, region: 'santacroce' },
  'boss-golem': { x: 228, y: 50, region: 'borgobrace' },
  // questi due non li cerca nessuna missione principale: girano per conto loro
  'boss-troll': { x: 92, y: 176, region: 'bosco' },
  'boss-ragno': { x: 24, y: 82, region: 'bosco' },
};
/** le strade: chi è collegato con chi */
const VIE: [string, string][] = [['tollo', 'mulini'], ['tollo', 'valchiara'], ['mulini', 'cadelponte'], ['valchiara', 'santacroce'], ['santacroce', 'fontescura'], ['cadelponte', 'borgobrace'], ['mulini', 'malanome']];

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
      let r: RegionId = rum(x * 0.45, y * 0.45) + (x < VC.x ? 0.12 : -0.06) - (Math.hypot(x - B.tollo.x, y - B.tollo.y) < 40 ? 0.2 : 0) > 0.56 ? 'bosco' : 'prati';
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
  const versoCitta = (x: number, y: number) => {
    const L = Math.hypot(VC.x - x, VC.y - y);
    via([x, y], [x + ((VC.x - x) / L) * (L - 47), y + ((VC.y - y) / L) * (L - 47)]);
  };
  for (const [a, b] of VIE) via([B[a].x, B[a].y], [B[b].x, B[b].y]);
  // la via maestra: da Tollo al crocevia, e dal crocevia alla porta sud della città
  const CRO: [number, number] = [130, 178];
  via([B.tollo.x, B.tollo.y], CRO);
  versoCitta(...CRO);
  via(CRO, [B.cadelponte.x, B.cadelponte.y]);
  via(CRO, [B.santacroce.x, B.santacroce.y]);
  versoCitta(B.borgobrace.x, B.borgobrace.y);
  versoCitta(B.fontescura.x, B.fontescura.y);
  for (const [k, t] of Object.entries(TANE)) {
    const b = B[t.region] ?? (k === 'boss-troll' ? { x: CRO[0], y: CRO[1] } : B.fontescura);
    via([b.x, b.y], [t.x, t.y]);
    disco(t.x, t.y, 9, (_x, _y, d, i) => {
      keep[i] = 1;
      obj[i] = O.NULLA;
      if (d < 7.5) ground[i] = k === 'boss-golem' ? G.CENERE : k === 'boss-cavaliere' ? G.PIETRA : G.FANGO;
    });
  }

  // 3. un torrente a est, col ponte che dà il nome al borgo
  const px = B.cadelponte.x - 25;
  for (let y = 0; y < VH; y++) {
    const x = px + Math.sin(y / 14) * 3.4 + (y > 178 ? (y - 178) * 0.55 : 0) + (y < 122 ? (122 - y) * 0.09 : 0);
    disco(x, y, 1.8, (qx, qy, _d, i) => {
      if (paese(qx, qy) || BORGHI.some((b) => Math.hypot(qx - b.x, qy - b.y) < b.r + 1)) return;
      ground[i] = ground[i] === G.SENTIERO || ground[i] === G.PONTE ? G.PONTE : G.ACQUA;
      if (ground[i] === G.ACQUA) obj[i] = O.NULLA;
      keep[i] = 1;
    });
  }

  // due stagni: quello di Duilio e quello, dimenticato, nel bosco
  const stagno = (cx: number, cy: number, r: number) =>
    disco(cx, cy, r + 2.5, (x, y, d, i) => {
      if (d < r + Math.sin(Math.atan2(y - cy, x - cx) * 3) * 0.7) (ground[i] = G.ACQUA), (obj[i] = O.NULLA);
      else if (ground[i] !== G.SENTIERO && d < r + 1.4) ground[i] = G.FANGO;
      keep[i] = 1;
    });
  stagno(140, 272, 5.5);
  stagno(74, 192, 4);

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
  const men = luogo('menhir', 'Cerchio della Nebbia', 78, 146, 'bosco', 6);
  for (let k = 0; k < 7; k++) obj[id(Math.round(men.x + Math.cos((k / 7) * 6.283 + 0.3) * 3.4), Math.round(men.y + Math.sin((k / 7) * 6.283 + 0.3) * 3.4))] = O.MENHIR;
  luogo('orme', 'Impronte nel fango', 192, 190, 'bosco', 3);
  luogo('accampamento', 'Accampamento dei profughi', 106, 146, 'prati', 4);
  luogo('quercia', 'Quercia dei Giuramenti', 150, 206, 'prati', 3);
  luogo('guado', 'Vecchio guado', 196, 204, 'prati', 2);
  luogo('statua', 'Statua dell’Eroe', B.borgobrace.x - 9, B.borgobrace.y + 9, 'borgobrace', 2);
  luogo('cimitero', 'Camposanto', B.santacroce.x - 13, B.santacroce.y - 2, 'santacroce', 4);

  luogo('stagno', 'Stagno di Duilio', 140, 272, 'prati', 0);
  // casa di Barrù: una casa vera, chiusa con le assi
  const casa = luogo('casa-barru', 'Casa di Barrù', TOLLO.x - 13, TOLLO.y - 9, 'tollo', 4);
  // i cinque posti che nessuna mappa segna
  luogo('sasso-stagno', 'Lo stagno dimenticato', 74, 197, 'bosco', 1);
  luogo('altalena', 'L’altalena', 62, 170, 'prati', 2);
  luogo('campanile', 'Dietro il campanile', B.santacroce.x + 14, B.santacroce.y - 15, 'santacroce', 1);
  luogo('cerchio-funghi', 'Il cerchio di funghi', 160, 146, 'bosco', 3);
  luogo('fenicottero', 'Qualcosa di rosa', 244, 268, 'prati', 3);
  luogo('scatola', 'Una porta senza casa', 88, 288, 'prati', 2);
  luogo('sosta', 'Panchina del viandante', 124, 204, 'prati', 2);

  {
    const x = casa.x - 2, y = casa.y - 2, w = 5, h = 4;
    houses.push({ x, y, w, h, roof: '#3d5a3a', wall: '#9a8a6e', door: 0, style: 'graticcio', floors: 2, stato: 'vuota' });
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) (obj[id(xx, yy)] = O.CASA), (ground[id(xx, yy)] = G.PIETRA);
    vialetto(casa.x, y + h, TOLLO);
  }

  for (const b of BORGHI) {
    let k = 0;
    b.anelli.forEach((n, a) => {
      const R = a ? b.r - 5 : 9.5;
      for (let j = 0; j < n + 5; j++) {
        if (houses.filter((q) => Math.hypot(q.x - b.x, q.y - b.y) < b.r + 5 && Math.hypot(q.x + 2 - casa.x, q.y + 2 - casa.y) > 2).length >= b.anelli.slice(0, a + 1).reduce((s, v) => s + v, 0)) break;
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
  // in città ognuno prende il posto (e il banco) di un abitante di Cripta
  const npcs: Npc[] = PERSONE.flatMap((p) => {
    const n = typeof p.dove === 'string' ? S.npcs.find((q) => q.id === p.dove) : null;
    return n && inP(n) ? [{ ...n, id: p.id }] : [];
  });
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
  for (const p of PERSONE) {
    const b = B[p.paese];
    if (!b) continue;
    const campo0 = landmarks.find((l) => l.id === 'accampamento')!;
    const q = p.dove === 'stagno' ? sbirciaLibero(133, 270, 1.6) : p.dove === 'accampamento' ? sbirciaLibero(campo0.x + Math.round(Math.cos(PERSONE.indexOf(p) * 1.26) * 4), campo0.y + Math.round(Math.sin(PERSONE.indexOf(p) * 1.26) * 4), 1.6) : sbirciaLibero(b.x + (p.dove[0] as number), b.y + (p.dove[1] as number), 1.6);
    npcs.push({ id: p.id, ...q, face: p.dove === 'stagno' ? Math.PI / 2 : Math.atan2(b.x - q.x, b.y - q.y) });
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
  const start = { x: TOLLO.x, y: TOLLO.y + 4 };
  const d0 = bfs({ w: VW, h: VH, tiles }, start.x, start.y);
  for (let i = 0; i < N; i++) if (tiles[i] === FLOOR && d0[i] < 0 && !paese(i % VW, Math.floor(i / VW))) (tiles[i] = WALL), (obj[i] = O.ROCCIA);
  const cammina = (x: number, y: number) => dentro(x, y, 3) && tiles[id(x, y)] === FLOOR && d0[id(x, y)] >= 0;

  // 9. mostri: dentro i borghi vuoti e nelle terre di mezzo
  const campo = (x: number, y: number, r: RegionId, enemies: string[], extra: Partial<Camp> = {}) => camps.push({ id: camps.length, x, y, region: r, enemies, tier: REGIONS[r].tier, ...extra });
  const porte = buildings.map((b) => b.door), tane = Object.values(TANE), fuori = npcs.filter((n) => !inP(n));
  const quanti: Partial<Record<RegionId, number>> = { prati: 22, bosco: 24, valchiara: 6, santacroce: 6, borgobrace: 8, cadelponte: 2, fontescura: 5 };
  for (const [r, n] of Object.entries(quanti) as [RegionId, number][]) {
    for (let k = 0, t = 0; k < n && t < 9000; t++) {
      const b = B[r];
      const x = b ? Math.round(b.x + (rng.next() - 0.5) * 2 * (b.r + 4)) : rng.int(6, VW - 7), y = b ? Math.round(b.y + (rng.next() - 0.5) * 2 * (b.r + 4)) : rng.int(6, VH - 7);
      if (!cammina(x, y) || REGION_IDS[region[id(x, y)]] !== r || Math.hypot(x - VC.x, y - VC.y) < R_PAESE + 9) continue;
      if (vicino(x, y, camps, 9) || vicino(x, y, tane, 13) || vicino(x, y, fuori, 9) || vicino(x, y, porte, 4) || VIVI.some((v) => Math.hypot(x - B[v].x, y - B[v].y) < B[v].r + 9) || (b && Math.hypot(x - b.x, y - b.y) < 6)) continue;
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
      const b = attorno ?? B[r] ?? null;
      const x = b ? Math.round(b.x + (rng.next() - 0.5) * 2 * (b.r + 3)) : rng.int(8, VW - 9), y = b ? Math.round(b.y + (rng.next() - 0.5) * 2 * (b.r + 3)) : rng.int(8, VH - 9);
      if (!cammina(x, y) || REGION_IDS[region[id(x, y)]] !== r || ground[id(x, y)] === G.SENTIERO || ground[id(x, y)] === G.PONTE || (paese(x, y) && r !== 'villaggio')) continue;
      if (vicino(x, y, props, dist) || vicino(x, y, items, 3) || vicino(x, y, npcs, 2.5) || vicino(x, y, tane, 9)) continue;
      fn(x, y, k++);
    }
  };
  let wk = 0;
  for (const r of ['tollo', 'prati', 'bosco', 'valchiara', 'santacroce', 'borgobrace', 'cadelponte', 'mulini', 'fontescura'] as RegionId[]) {
    semina(r, B[r] ? 4 : 13, 5, (x, y, k) => props.push({ x, y, kind: 'scrigno', key: `v${wk++}`, tier: REGIONS[r].tier, rich: k === 0 && !!B[r], name: 'Cassa abbandonata' }));
    semina(r, B[r] ? 7 : 18, 3, (x, y) => props.push({ x, y, kind: 'vaso' }));
  }
  const sacchi = (item: string, r: RegionId, n: number) => semina(r, n, 3, (x, y) => items.push({ item, x, y }));
  sacchi('sacco-grano', 'valchiara', 6);
  sacchi('medaglia', 'santacroce', 6);
  sacchi('giocattolo', 'fontescura', 5);
  sacchi('erba-luna', 'bosco', 8);
  semina('prati', 5, 3, (x, y) => items.push({ item: 'campanella', x, y }), { x: TOLLO.x, y: TOLLO.y, r: 34 });
  for (const p of [...props, ...items]) if (obj[id(p.x, p.y)] !== O.NULLA) (obj[id(p.x, p.y)] = O.NULLA), (tiles[id(p.x, p.y)] = FLOOR);
  for (const n of npcs) (obj[id(n.x, n.y)] = O.NULLA), (tiles[id(n.x, n.y)] = FLOOR);

  return {
    ...old, ...S,
    w: VW, h: VH, tiles, ground, obj, region, start,
    camps, npcs, landmarks, buildings, items, props,
    houses: [...S.houses.filter(inP), ...houses],
    lamps: [...S.lamps.filter(inP), ...['tollo', 'cadelponte', 'mulini'].flatMap((r) => [-1, 1].map((s) => ({ x: B[r].x + s * 5, y: B[r].y - 3 })))],
    panoramas: S.panoramas.filter(inP),
    altars: [], chests: [], secrets: [], tower: undefined, pozzo: undefined,
  };
}
