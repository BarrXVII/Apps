"""Scarica i materiali CC0 da Poly Haven e li prepara per src/materia.ts: colore, normale+ruvidità, altezza+fessure.
Uso: python3 scripts/texture.py CARTELLA_DI_LAVORO   (scrive public/t e public/t2)"""
import os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
LAV = sys.argv[1]; QUI = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
STRATI = {'corteccia': 'pine_bark', 'roccia': 'rock_face_03', 'erba': 'forrest_ground_01', 'terra': 'forest_ground_04', 'bosco': 'stony_dirt_path', 'sabbia': 'sand_01', 'legno': 'rough_wood', 'metallo': 'rusty_metal_04', 'corda': 'poly_wool_herringbone', 'stoffa': 'caban', 'cuoio': 'leather_red_02'}
N = 1024
def prendi(n, m):
    f = f'{LAV}/{n}_{m}.jpg'
    for nome in ([f'{n}_{m}'] + ([f'{n}_coll1'] if m == 'diff' else [])):
        if not os.path.exists(f): subprocess.run(['curl', '-sfL', '-m', '60', '-o', f, f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{n}/{nome}_1k.jpg'])
    if not os.path.exists(f): return None
    return Image.open(f)
def grigio(im, base): return np.full((N, N), base, np.float32) if im is None else np.asarray(im.convert('L').resize((N, N), Image.LANCZOS), np.float32)
def fessure(h):
    """Quanto un punto sta più in basso di quello che ha attorno, girando oltre i bordi."""
    im = Image.fromarray(np.tile(h, (3, 3)).astype(np.uint8)); tot = np.zeros((N, N), np.float32)
    for r in (3, 9, 24): tot += np.asarray(im.filter(ImageFilter.GaussianBlur(r)), np.float32)[N:2 * N, N:2 * N] - h
    return np.clip(1 - tot / 3 / 64, 0.25, 1)
def stira(h): a, b = np.percentile(h, [1, 99]); return np.clip((h - a) / max(1, b - a), 0, 1) * 255
def normale(h, f):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * f; dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * f; l = np.sqrt(dx * dx + dy * dy + 1); return np.stack([-dx / l, dy / l * -1], -1) * 127.5 + 127.5
def taglio():
    """Testa di un tronco: anelli irregolari, spaccature dal centro, un bordo di corteccia."""
    r = np.random.default_rng(5); y, x = np.mgrid[0:N, 0:N] / N - 0.5; a = np.arctan2(y, x); d = np.hypot(x, y) / 0.46
    d2 = d * (1 + 0.035 * np.sin(a * 2 + 1) + 0.02 * np.sin(a * 5 + 2) + 0.008 * np.sin(a * 13)); g = d2 ** 0.92 * 23 + 0.35 * np.sin(d2 * 9); v = g % 1
    an = np.where(v < 0.72, v / 0.72 * 0.35, 1 - (1 - v) / 0.28 * 0.65); gr = np.asarray(Image.fromarray((r.random((N, N)) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.1)), np.float32) / 255 - 0.5
    sp = np.zeros((N, N), np.float32)
    for k in range(9):
        q = r.random() * 6.283; e = np.abs((a - q - 0.05 * np.sin(d * 9 + k) + np.pi) % (2 * np.pi) - np.pi) * d; sp = np.maximum(sp, np.clip(1 - e / (0.012 * (0.35 + r.random())), 0, 1) * (d < 0.45 + r.random() * 0.5) * (d > 0.03 + 0.2 * (k % 3 > 0)))
    co = np.clip((d - 0.93) / 0.03, 0, 1); cuore = np.clip(1 - d2 / 0.55, 0, 1) ** 0.5; tono = 1 - an * 0.34 + gr * 0.5 - cuore * 0.2
    c = np.stack([204 * tono, 158 * tono * (1 - cuore * 0.07), 100 * tono * (1 - cuore * 0.14)], -1); c = c * (1 - sp[..., None] * 0.82); c = c * (1 - co[..., None]) + np.array([74, 52, 38]) * (1 + gr[..., None]) * co[..., None]
    h = np.clip(150 - an * 45 + gr * 60 - sp * 140 + co * 50, 0, 255); return np.clip(c, 0, 255), h, np.clip(205 + an * 30, 0, 255)
def acciaio():
    """Acciaio usato: satinatura, graffi in ogni verso, macchie e qualche punto di ruggine."""
    r = np.random.default_rng(9); sf = lambda s, a=(N, N): np.asarray(Image.fromarray(np.tile((r.random(a) * 255).astype(np.uint8), (3, 3))).filter(ImageFilter.GaussianBlur(s)), np.float32)[N:2 * N, N:2 * N]
    n1 = lambda v: (v - v.mean()) / (v.std() + 1e-6)
    sat = n1(np.asarray(Image.fromarray((r.random((N, 24)) * 255).astype(np.uint8)).resize((N, N), Image.BICUBIC), np.float32)); mac = n1(sf(38)) * 0.6 + n1(sf(11)) * 0.4; from PIL import ImageDraw; g = Image.new('L', (N, N), 0); dr = ImageDraw.Draw(g)
    for _ in range(420):
        x, y, a, l = r.random() * N, r.random() * N, r.normal(0.3, 0.9), r.random() ** 2 * 420 + 20; dx, dy = np.cos(a) * l, np.sin(a) * l; v = int(60 + r.random() * 195)
        for ox in (-N, 0, N):
            for oy in (-N, 0, N): dr.line([x + ox, y + oy, x + dx + ox, y + dy + oy], fill=v, width=1 + int(r.random() < 0.12))
    gr = np.asarray(g, np.float32) / 255; ru = np.clip((mac - 1.25) * 1.6 + n1(sf(2.2)) * 0.28, 0, 1); t = 150 + sat * 7 + mac * 14 + gr * 58; c = np.stack([t * 0.98, t, t * 1.03], -1) * (1 - ru[..., None]) + np.stack([118 + mac * 9, 66 + mac * 6, 36 + mac * 3], -1) * ru[..., None]
    return np.clip(c, 0, 255), np.clip(140 - gr * 80 + sat * 4 + ru * 60, 0, 255), np.clip(92 + mac * 20 + gr * 40 + ru * 120, 40, 250)
def sfoca(a, s): return np.asarray(Image.fromarray(np.tile(np.clip(a, 0, 255).astype(np.uint8), (3, 3))).filter(ImageFilter.GaussianBlur(s)), np.float32)[N:2 * N, N:2 * N]
def nor(v): return (v - v.mean()) / (v.std() + 1e-6)
def rumore(r, s):
    f = np.fft.fftfreq(N); g = np.exp(-2 * (np.pi * s) ** 2 * (f[:, None] ** 2 + f[None] ** 2)); return nor(np.fft.ifft2(np.fft.fft2(r.standard_normal((N, N))) * g).real.astype(np.float32))
def segni(r, quanti, lungo, largo, verso, storto, foglia=False):
    """Tratti sovrapposti dal più profondo al più alto: aghi, foglie o peli. Torna tono e altezza, uguali oltre i bordi."""
    a = Image.new('L', (N, N), 60); h = Image.new('L', (N, N), 0); da, dh = ImageDraw.Draw(a), ImageDraw.Draw(h)
    for i in range(quanti):
        k = i / quanti; x, y = r.random(2) * N; g = verso + r.normal(0, storto); l = lungo * (0.6 + r.random() * 0.8); w = largo * (0.7 + r.random() * 0.6); c, s = np.cos(g), np.sin(g); col = int(np.clip(70 + k * 90 + r.normal(0, 22), 20, 245)); al = int(30 + k * 215)
        P = [(x, y), (x + c * l * 0.4 - s * w, y + s * l * 0.4 + c * w), (x + c * l, y + s * l), (x + c * l * 0.4 + s * w, y + s * l * 0.4 - c * w)]
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                Q = [(p[0] + ox, p[1] + oy) for p in P]
                if max(q[0] for q in Q) < 0 or min(q[0] for q in Q) > N or max(q[1] for q in Q) < 0 or min(q[1] for q in Q) > N: continue
                da.polygon(Q, fill=col); dh.polygon(Q, fill=al)
                if foglia: da.line([Q[0], Q[2]], fill=min(255, col + 34), width=2); da.line([Q[0], Q[3], Q[2]], fill=max(0, col - 26), width=1)
    return np.asarray(a, np.float32), np.asarray(h, np.float32)
def foglie():
    r = np.random.default_rng(21); a, h = segni(r, 5200, 62, 9, 1.57, 0.75, True); h = sfoca(h, 0.8); m = rumore(r, 40); u = (a / 150)[..., None]; c = np.array([112, 134, 66]) * u * (1 + m[..., None] * np.array([0.10, 0.02, -0.05])); return c, h, np.clip(170 - (a - 120) * 0.25, 90, 240)
def pelo():
    r = np.random.default_rng(22); a, h = segni(r, 15000, 95, 2.6, 1.57, 0.2); m = rumore(r, 26); h = np.clip(sfoca(h, 0.7) + m * 22, 0, 255); u = (a / 140)[..., None] * (1 + m[..., None] * 0.12); return np.array([142, 116, 88]) * u, h, np.full((N, N), 190.0)
def cellule(r, n):
    """Distanza dal bordo fra celle irregolari: le pieghe fini della pelle, le crepe dell'osso."""
    p = r.random((n, n, 2)) * 0.8 + 0.1; y, x = np.mgrid[0:N, 0:N] * n / N; ix, iy = x.astype(int), y.astype(int); d1 = np.full((N, N), 9.0); d2 = d1.copy()
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            q = p[(iy + dy) % n, (ix + dx) % n]; d = np.hypot(ix + dx + q[..., 0] - x, iy + dy + q[..., 1] - y); d2 = np.where(d < d1, d1, np.minimum(d2, d)); d1 = np.minimum(d1, d)
    return d2 - d1
def pelle():
    """Pelle vera: pori, pieghe, chiazze, vene sottili e qualche cicatrice."""
    r = np.random.default_rng(23); f = np.clip(cellule(r, 90) / 0.25, 0, 1); g = np.clip(cellule(r, 22) / 0.10, 0, 1); m = rumore(r, 46); m2 = rumore(r, 9); ve = np.exp(-(rumore(r, 22) / 0.10) ** 2) * np.clip(rumore(r, 60) * 0.8, 0, 1); ci = Image.new('L', (N, N), 0); dc = ImageDraw.Draw(ci)
    for _ in range(14):
        x, y, a, l = r.random() * N, r.random() * N, r.random() * 6.28, 90 + r.random() * 130
        for ox in (-N, 0, N):
            for oy in (-N, 0, N):
                P = [(x + ox + np.cos(a) * l * k + np.sin(k * 5) * 6, y + oy + np.sin(a) * l * k) for k in np.linspace(0, 1, 8)]; dc.line(P, fill=255, width=8)
                for k in (0.2, 0.4, 0.6, 0.8): q = (x + ox + np.cos(a) * l * k, y + oy + np.sin(a) * l * k); dc.line([(q[0] - np.sin(a) * 11, q[1] + np.cos(a) * 11), (q[0] + np.sin(a) * 11, q[1] - np.cos(a) * 11)], fill=190, width=2)
    ci = sfoca(np.asarray(ci, np.float32), 1.4) / 255; t = 1 + m2 * 0.035 - (1 - f) * 0.045 - (1 - g) * 0.05; c = np.stack([188 * t + m * 5, 150 * t - m * 4, 126 * t - m * 3], -1); c = c * (1 - ve[..., None] * np.array([0.42, 0.24, 0.08])) * (1 - ci[..., None] * np.array([0.12, 0.55, 0.55])); return c, np.clip(150 + f * 22 + g * 14 + ve * 30 + ci * 60 + m2 * 6, 0, 255), np.clip(150 + m2 * 10 - ci * 60, 60, 230)
def osso():
    r = np.random.default_rng(24); lu = nor(np.asarray(Image.fromarray((r.random((18, N)) * 255).astype(np.uint8)).resize((N, N), Image.BICUBIC), np.float32)); g = np.clip(cellule(r, 9) / 0.035, 0, 1); po = np.clip(rumore(r, 2.5) - 1.4, 0, 1); m = rumore(r, 40); s = np.clip(m * 0.16 + (1 - g) * 0.7 + po * 0.7 + np.clip(-lu - 0.8, 0, 1) * 0.5, 0, 1)[..., None]
    return np.array([222, 208, 172]) * (1 + lu[..., None] * 0.03) * (1 - s) + np.array([128, 98, 62]) * s, np.clip(190 + lu * 14 - (1 - g) * 110 - po * 90, 0, 255), np.clip(130 + s[..., 0] * 90, 0, 255)
def scrivi(nome, c, xy, ru, h, ao):
    for lato, dove in ((512, 't'), (1024, 't2')):
        D = f'{QUI}/{dove}'; os.makedirs(D, exist_ok=True); R = lambda a: Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).resize((lato, lato), Image.LANCZOS)
        R(c).save(f'{D}/{nome}_c.webp', quality=82, method=6); R(np.dstack([xy[..., 0], xy[..., 1], ru])).save(f'{D}/{nome}_n.jpg', quality=86, subsampling=0); R(np.dstack([h, ao * 255, h])).save(f'{D}/{nome}_h.jpg', quality=80, subsampling=0)
for nome, n in STRATI.items():
    if len(sys.argv) > 2 and nome not in sys.argv[2:]: continue
    d = prendi(n, 'diff'); no = prendi(n, 'nor_gl'); c = np.asarray(d.convert('RGB').resize((N, N), Image.LANCZOS), np.float32); h = stira(grigio(prendi(n, 'disp'), 128)); ru = grigio(prendi(n, 'rough'), 200); a = grigio(prendi(n, 'ao'), 255) / 255
    if nome == 'roccia': g = c.mean(-1, keepdims=True); c = c * 0.3 + g * 0.7 * np.array([1.0, 1.0, 1.01])  # pietra grigia, non rossa
    if nome == 'corteccia': g = c.mean(-1, keepdims=True); c = (c * 0.5 + g * 0.5 * np.array([1.1, 1.0, 0.88])) * 1.1
    if nome == 'legno': c = c * np.array([1.12, 1.0, 0.84])
    if nome == 'stoffa': g = c.mean(-1, keepdims=True); c = (g / g.mean() * 0.8 + 0.2) * np.array([150, 146, 140])
    if nome == 'cuoio': g = c.mean(-1, keepdims=True); c = g / g.mean() * np.array([118, 78, 48])
    if nome == 'bosco': c = c * 1.15
    xy = np.asarray(no.convert('RGB').resize((N, N), Image.LANCZOS), np.float32)[..., :2]; scrivi(nome, c, xy, ru, h, np.minimum(a, 1) * fessure(h)); print(nome, 'altezza', prendi(n, 'disp') is not None, 'ruvido', round(float(ru.mean())))
c, h, ru = taglio(); scrivi('taglio', c, normale(h, 0.02), ru, h, fessure(h)); print('taglio')
c, h, ru = acciaio(); scrivi('acciaio', c, normale(h, 0.012), ru, h, np.ones((N, N), np.float32)); print('acciaio')
for nome, fa, f in (('foglie', foglie, 0.03), ('pelo', pelo, 0.03), ('pelle', pelle, 0.02), ('osso', osso, 0.02)): c, h, ru = fa(); scrivi(nome, c, normale(h, f), ru, h, fessure(h)); print(nome)
