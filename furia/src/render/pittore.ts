/** Secondo processore: dipinge i lottatori mentre il gioco continua. Riceve una posa, restituisce la sagoma a pixel. */
import { defDi, type Chi, type FighterDef } from '../game/fighters';
import { Wardrobe, pelle, type Look, type Skin } from './body';
import { PixBody, type Luce } from './pixbody';

export interface Richiesta { chi: number; n: number; q: Chi; look: Omit<Look, 'def' | 's'>; stoffe: Float32Array; ox: number; oy: number; cy: number; dir: number; luce: Luce }
export interface Risposta { chi: number; n: number; px: ArrayBuffer; box: number[] }

const io = self as unknown as { onmessage: (e: MessageEvent<Richiesta>) => void; postMessage: (m: unknown, t?: Transferable[]) => void };
const corpi: (PixBody | undefined)[] = [], abiti = new Map<string, Wardrobe>(), schede = new Map<string, { d: FighterDef; s: Skin }>();
io.onmessage = (e) => {
  const r = e.data, kd = JSON.stringify(r.q); let S = schede.get(kd); if (!S) { if (schede.size > 12) schede.clear(); schede.set(kd, (S = { d: defDi(r.q), s: pelle(r.q.id, r.q.sk, r.q.cr?.tinte) })); }
  const def = S.d, B = (corpi[r.chi] ??= new PixBody()), k = r.chi + def.id; let W = abiti.get(k); if (!W) abiti.set(k, (W = new Wardrobe(def.id)));
  let i = 0; for (const h of W.chains) for (const q of h.c.p) { q.x = r.stoffe[i++]; q.y = r.stoffe[i++]; }
  B.posa({ ...r.look, def, s: S.s }, W, r.ox, r.oy, r.ox, r.cy, r.dir, r.luce);
  const px = B.nudo.slice().buffer; io.postMessage({ chi: r.chi, n: r.n, px, box: B.box } satisfies Risposta, [px]);
};
// si presenta solo se sa davvero disegnare
try { const p = new PixBody(); p.finisci(); io.postMessage('pronto'); } catch { io.postMessage('no'); }
