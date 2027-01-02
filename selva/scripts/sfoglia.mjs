/** Toglie dai modelli le immagini che nessun materiale usa più: restavano dentro i file dopo averli resi low poly. Non tocca maglie e animazioni. */
import fs from 'node:fs';
const D = new URL('../public/m/', import.meta.url).pathname;
for (const f of fs.readdirSync(D).filter((f) => f.endsWith('.glb'))) {
  const b = fs.readFileSync(D + f), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)); let bin = b.subarray(20 + n + 8, 20 + n + 8 + b.readUInt32LE(20 + n)); if (!j.images?.length || /"(?:index|source)"/.test(JSON.stringify(j.materials ?? [])) || j.textures?.length) continue;
  for (const i of j.images) { const k = i.bufferView, v = j.bufferViews[k], da = v.byteOffset ?? 0; let a = da + v.byteLength; a += (4 - (a % 4)) % 4; a = Math.min(a, bin.length); const via = a - da; bin = Buffer.concat([bin.subarray(0, da), bin.subarray(a)]);
    for (const w of j.bufferViews) for (const q of [w, w.extensions?.EXT_meshopt_compression]) if (q && q.buffer === v.buffer && (q.byteOffset ?? 0) > da) q.byteOffset -= via; j.buffers[v.buffer].byteLength -= via; j.bufferViews.splice(k, 1); for (const q of j.accessors) if (q.bufferView > k) q.bufferView--; for (const q of j.images) if (q.bufferView > k) q.bufferView--; }
  delete j.images; let t = Buffer.from(JSON.stringify(j)); t = Buffer.concat([t, Buffer.alloc((4 - (t.length % 4)) % 4, 32)]); const p = Buffer.alloc((4 - (bin.length % 4)) % 4), h = Buffer.alloc(20), c = Buffer.alloc(8); h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(20 + t.length + 8 + bin.length + p.length, 8); h.writeUInt32LE(t.length, 12); h.writeUInt32LE(0x4e4f534a, 16); c.writeUInt32LE(bin.length + p.length, 0); c.writeUInt32LE(0x004e4942, 4);
  const o = Buffer.concat([h, t, c, bin, p]); fs.writeFileSync(D + f, o); console.log(f, b.length >> 10, '->', o.length >> 10, 'KB');
}
