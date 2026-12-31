"""Rimpicciolisce le texture CC0 di Poly Haven (cartella passata come argomento) in public/t: colore, e rilievo con la ruvidezza nel canale blu."""
import sys, os
from PIL import Image
da, qui = sys.argv[1], os.path.join(os.path.dirname(__file__), '..', 'public', 't')
for sorg, nome, lato in (('asphalt_02', 'asfalto', 1024), ('granite_tile_03', 'granito', 1024), ('plastered_wall_03', 'intonaco', 1024), ('concrete_wall_006', 'cemento', 512)):
    ap = lambda s: Image.open(f'{da}/{sorg}_{s}.jpg').convert('RGB').resize((lato, lato), Image.LANCZOS)
    ap('d').save(f'{qui}/{nome}.webp', quality=82, method=6)
    r, g, _ = ap('n').split(); Image.merge('RGB', (r, g, ap('r').split()[0])).save(f'{qui}/{nome}_n.webp', quality=88, method=6)
    print(nome, *(os.path.getsize(f'{qui}/{nome}{x}.webp') // 1024 for x in ('', '_n')), 'KB')
