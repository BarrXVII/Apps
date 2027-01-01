/** Pozzi e sogni: due posti che stanno lontano dall'isola. Qui le misure, senza disegno. */
const caso = (n: number) => { let a = n >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
export const ALTROVE = 850, FONDO = 15;
/** Pozzi: canna stretta, in fondo una stanza. */
export const CANNA = 1.45, STANZA = 4.6, PROFONDO = 15, VOLTA = 3.4;
export const POZZO = (k: number) => ({ x: 900 + k * 60, z: -300 });
export const pozzoDi = (x: number, z: number) => { if (x < ALTROVE || z > 0) return -1; return Math.max(0, Math.min(2, Math.round((x - 900) / 60))); };
/** Sogni: sassi sospesi, da un capo all'altro. [x, y, z, raggio] */
export const SOGNO = { x: 1000, y: 60, z: 400 };
const fatti = new Map<number, [number, number, number, number][]>();
export function sassi(k: number) { const gia = fatti.get(k); if (gia) return gia; const r = caso(701 + k * 13), l: [number, number, number, number][] = [[SOGNO.x + k * 120, SOGNO.y, SOGNO.z, 2.6]]; let g = r() * 6.28; for (let i = 1; i < 10; i++) { const [x, y, z, R] = l[i - 1], R1 = i === 9 ? 3 : 1.5 + r() * 0.55, d = R + R1 + 1.1 + r() * 0.55; g += (r() - 0.5) * 1.1; l.push([x + Math.cos(g) * d, y + (r() - 0.35) * 0.55, z + Math.sin(g) * d, R1]); } fatti.set(k, l); return l; }
export const sognoDi = (x: number) => Math.max(0, Math.min(2, Math.round((x - SOGNO.x) / 120)));
/** Cantine: una stanza per ogni botola, a 40 metri l'una dall'altra. CANTINE dice dove sta la botola e quanto si è scavato. */
export const GROTTA_Y = 20, CANTINE: ({ x: number; z: number; n: number } | undefined)[] = [];
export const STANZE = (k: number) => ({ x: 900 + k * 40, z: 800 }), lato = (k: number) => 2.4 + (CANTINE[k]?.n ?? 0) * 0.8;
export const stanzaDi = (x: number, z: number) => (x > ALTROVE && z > 700 ? Math.max(0, Math.round((x - 900) / 40)) : -1);
/** Tiene un cerchio dentro la stanza. */
export function urtaStanza(q: { x: number; z: number }, r: number) { const k = stanzaDi(q.x, q.z); if (k < 0) return false; const s = STANZE(k), h = lato(k) - 0.12 - r, x = Math.max(s.x - h, Math.min(s.x + h, q.x)), z = Math.max(s.z - h, Math.min(s.z + h, q.z)), si = x !== q.x || z !== q.z; q.x = x; q.z = z; return si; }
/** Il pavimento, fuori dal mondo. */
export function suoloAltrove(x: number, z: number) { if (z < 0) return FONDO; if (z > 700) return GROTTA_Y; let y = -60; for (let k = 0; k < 3; k++) if (Math.abs(x - SOGNO.x - k * 120) < 75) for (const [a, b, c, r] of sassi(k)) if (Math.hypot(x - a, z - c) < r) y = Math.max(y, b); return y; }
