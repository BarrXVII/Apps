// Le case crollate della valle: ci si entra dalla porta. Muri spezzati ad altezze diverse, spigoli
// di trave, capriate cadute, macerie; quelle bruciate sono nere e hanno ancora qualche brace.
import type { House } from '../game/overworld';
import { Forme, blocco, caso, masso } from '../render/forme';

export const crollata = (h: House) => h.stato === 'rotta' || h.stato === 'bruciata';

const sasso = (r: number, seme: number) => masso(seme + 1, r, r * 0.75, r * 0.9, 9);

export function rovina(F: Forme, luci: Forme, hs: House) {
  const arsa = hs.stato === 'bruciata', legno = arsa ? '#241d1a' : '#5b4128', chiaro = arsa ? '#2f2622' : '#7a5a3a';
  const x1 = hs.x + hs.w, z1 = hs.y + hs.h, mx = hs.x + Math.floor(hs.w / 2), pz = hs.door ? hs.y : z1 - 1;
  const f = hs.style === 'legno' ? 'legno' : hs.style === 'pietra' ? 'pietra' : 'intonaco';
  // un angolo resta alto, quello opposto è venuto giù
  const ax = caso(hs.x, hs.y) < 0.5 ? hs.x : x1, az = caso(hs.y, hs.x, 3) < 0.5 ? hs.y : z1, D = Math.hypot(hs.w, hs.h);
  const alto = (x: number, z: number) => {
    const k = 1 - Math.hypot(x - ax, z - az) / D;
    return Math.max(0.35, Math.min(2.5, 0.35 + 2.7 * k * k + (caso(x * 2.3, z * 1.7, 5) - 0.5) * 0.9));
  };
  const muro = (cx: number, cz: number, lx: number, lz: number) => {
    const h = alto(cx, cz), c = lx > lz;
    F.pezzo(blocco(lx, h, lz, 0.03), cx, h / 2, cz, hs.wall, { f, p: { giu: 0.72, su: arsa ? 0.5 : 1.02 } });
    F.sasso(lx + 0.06, 0.24, lz + 0.08, cx, 0.12, cz, arsa ? '#3a3431' : '#6f6a62');
    // la cresta spezzata: qualche mattone in più, storto
    for (let i = 0; i < 2; i++) {
      const o = (caso(cx, cz, i) - 0.5) * 0.3, s = 0.16 + caso(cz, cx, i + 7) * 0.2;
      F.pezzo(sasso(s, Math.floor(caso(cx, i, cz) * 5)), cx + (c ? o + (i - 0.5) * 0.2 : 0), h + s * 0.25, cz + (c ? 0 : o + (i - 0.5) * 0.2), hs.wall, { f: 'pietra', p: { giu: 0.7, su: arsa ? 0.5 : 0.95 } });
    }
    if (hs.style !== 'pietra' && h > 1) F.asse(c ? 0.1 : lx + 0.05, h, c ? lz + 0.05 : 0.1, cx + (c ? 0.25 : 0), h / 2, cz + (c ? 0 : 0.25), legno, { rz: c ? 0.18 : 0, rx: c ? 0 : 0.18 });
  };
  const S = 0.34;
  for (let x = hs.x; x < x1; x++)
    for (const z of [hs.y, z1 - 1]) {
      if ((x === mx || x === mx - 1) && z === pz) continue;
      muro(x + 0.5, z + 0.5 + (z === hs.y ? -0.2 : 0.2), 0.5, S);
      muro(x + 1 - 0.02, z + 0.5 + (z === hs.y ? -0.2 : 0.2), x === x1 - 1 || ((x + 1 === mx || x + 1 === mx - 1) && z === pz) ? 0.1 : 0.54, S);
    }
  for (let z = hs.y + 1; z < z1 - 1; z++)
    for (const x of [hs.x, x1 - 1]) {
      muro(x + 0.5 + (x === hs.x ? -0.2 : 0.2), z + 0.25, S, 0.54);
      muro(x + 0.5 + (x === hs.x ? -0.2 : 0.2), z + 0.75, S, 0.54);
    }
  // montanti: gli spigoli e la porta senza porta
  for (const [x, z] of [[hs.x + 0.3, hs.y + 0.3], [x1 - 0.3, hs.y + 0.3], [hs.x + 0.3, z1 - 0.3], [x1 - 0.3, z1 - 0.3]]) {
    const h = Math.min(2.7, alto(x, z) + 0.35);
    F.asse(0.22, h, 0.22, x, h / 2, z, legno, { rz: (caso(x, z) - 0.5) * 0.08 });
  }
  const zp = pz + 0.5 + (hs.door ? -0.2 : 0.2);
  for (const s of [-1, 1]) F.asse(0.16, 1.9, 0.24, mx + s * 1.02, 0.95, zp, chiaro, { rz: s * 0.02 });
  if (caso(hs.x, 11, hs.y) < 0.6) F.asse(2.3, 0.18, 0.26, mx, 1.95, zp, legno, { rz: 0.03 });
  else F.asse(2.2, 0.16, 0.22, mx + 0.4, 0.82, zp + 0.05, legno, { rz: 0.62 });
  // la capriata caduta: appoggiata al muro alto, il resto a terra
  const cx = hs.x + hs.w / 2, cz = hs.y + hs.h / 2, sx = ax === hs.x ? -1 : 1, sz = az === hs.y ? -1 : 1;
  for (let i = 0; i < 3; i++) F.asse(3.1 - i * 0.35, 0.15, 0.15, cx + sx * (0.95 + i * 0.1), 1.0 - i * 0.18, cz + sz * (0.95 - i * 0.55), i % 2 ? legno : chiaro, { rz: sx * (0.62 - i * 0.09), ry: i * 0.12 });
  // macerie negli angoli, dove non si passa
  for (let i = 0; i < 11; i++) {
    const a = caso(hs.x, i, hs.y) * 6.28, r = 0.32 + caso(i, hs.y, hs.x) * 0.12, s = 0.12 + caso(i, hs.x) * 0.2;
    F.pezzo(sasso(s, i % 5), cx + Math.cos(a) * hs.w * r, s * 0.3, cz + Math.sin(a) * hs.h * r, i % 3 ? hs.wall : hs.roof, { f: 'pietra', ry: a, p: { giu: 0.7, su: 0.95 } });
  }
  for (let i = 0; i < 6; i++) F.pezzo(blocco(0.34, 0.05, 0.26, 0.01), cx + (caso(i, 3, hs.x) - 0.5) * hs.w * 0.7, 0.04, cz + (caso(i, 9, hs.y) - 0.5) * hs.h * 0.7, arsa ? '#3a2a26' : hs.roof, { ry: i * 1.3, rx: 0.1, f: 'pietra', ombra: false });
  if (arsa) for (let i = 0; i < 5; i++) luci.pezzo(sasso(0.05, i), cx + (caso(i, 4, hs.y) - 0.5) * hs.w * 0.6, 0.05, cz + (caso(i, 8, hs.x) - 0.5) * hs.h * 0.6, i % 2 ? '#ff6a1f' : '#ffa53a', {});
}
