"""Riduce i render in pixel art: downsample a blocchi, alpha netta, palette ridotta, contorno nero chiuso."""
import sys, json, glob, os
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]; ncol = int(sys.argv[3]) if len(sys.argv) > 3 else 20
meta = json.load(open(os.path.join(src, 'meta.json'))); W, H = meta['size']; ss = meta['ss']
OUT = (23, 18, 27, 255)
files = sorted(glob.glob(os.path.join(src, '*.png')))
def down(im):
    im = im.convert('RGBA'); px = im.load(); o = Image.new('RGBA', (W, H)); op = o.load()
    for y in range(H):
        for x in range(W):
            cs = [px[x*ss+i, y*ss+j] for j in range(ss) for i in range(ss)]
            vis = [c for c in cs if c[3] > 128]
            if len(vis) * 2 >= len(cs):  # copertura >= 50%
                vis.sort(key=lambda c: sum(c[:3])); m = vis[len(vis)//2]   # colore mediano, niente sfumature
                op[x, y] = (m[0], m[1], m[2], 255)
    return o
frames = [(f, down(Image.open(f))) for f in files]
# palette comune a tutti i fotogrammi
strip = Image.new('RGB', (W * len(frames), H), (0, 0, 0))
for i, (_, im) in enumerate(frames): strip.paste(im.convert('RGB'), (i * W, 0), im)
pal = strip.quantize(ncol, method=Image.Quantize.MEDIANCUT)
os.makedirs(dst, exist_ok=True); outs = []
for f, im in frames:
    q = im.convert('RGB').quantize(palette=pal, dither=Image.Dither.NONE).convert('RGBA'); a = im.load(); qp = q.load()
    for y in range(H):
        for x in range(W):
            if a[x, y][3] == 0: qp[x, y] = (0, 0, 0, 0)
    # pulizia: via i pixel isolati, più stilizzato
    for _ in range(2):
        cp = q.copy(); cpp = cp.load()
        for y in range(H):
            for x in range(W):
                c = cpp[x, y]
                if c[3] == 0: continue
                nb = [cpp[x+dx, y+dy] for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)) if 0 <= x+dx < W and 0 <= y+dy < H and cpp[x+dx, y+dy][3]]
                if len(nb) >= 3 and c not in nb:
                    best = max(set(nb), key=nb.count)
                    if nb.count(best) >= 2: qp[x, y] = best
    o = q.copy(); op = o.load()
    for y in range(H):
        for x in range(W):
            if qp[x, y][3] == 0 and any(0 <= x+dx < W and 0 <= y+dy < H and qp[x+dx, y+dy][3] for dx, dy in ((1,0),(-1,0),(0,1),(0,-1))): op[x, y] = OUT
    o.save(os.path.join(dst, os.path.basename(f))); outs.append(o)
S = 6; sheet = Image.new('RGBA', (len(outs) * W * S + 8, H * S + 8), (178, 176, 196, 255))
for i, o in enumerate(outs): sheet.paste(o.resize((W*S, H*S), Image.NEAREST), (4 + i*W*S, 4), o.resize((W*S, H*S), Image.NEAREST))
sheet.save(os.path.join(dst, 'sheet.png')); print('ok', len(outs), 'fotogrammi', W, 'x', H)
