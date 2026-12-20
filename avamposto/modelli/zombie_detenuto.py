from PIL import Image
import sys
W,H=30,46
main=[['.']*W for _ in range(H)]
def layer(rows):
    """rows: lista di (y, x0, stringa). Ogni strato viene contornato di nero: tutti i bordi chiusi."""
    cur=[['.']*W for _ in range(H)]
    for y,x0,s in rows:
        for i,c in enumerate(s):
            if c!='.' and 0<=x0+i<W: cur[y][x0+i]=c
    out=[r[:] for r in cur]
    for y in range(H):
        for x in range(W):
            if cur[y][x]=='.' and any(0<=x+a<W and 0<=y+b<H and cur[y+b][x+a]!='.' for a,b in ((1,0),(-1,0),(0,1),(0,-1))):
                out[y][x]='O'
    for y in range(H):
        for x in range(W):
            if out[y][x]!='.': main[y][x]=out[y][x]
P={'O':'#17121b','G':'#9fbb6f','g':'#76924f','d':'#536b3b','h':'#c2d995',
   'Y':'#ecc63c','R':'#c8331f','r':'#7c1a10','M':'#2a0b0b','T':'#efe3b6',
   'A':'#e27b2d','a':'#ab5520','q':'#703314','u':'#f6a65a','W':'#ebe5d6','w':'#b5ae9f',
   'B':'#36302b','b':'#544a42','S':'#3b3536','s':'#605758','K':'#8a1f14'}
def rows(y0,x0,lines): return [(y0+i,x0,l) for i,l in enumerate(lines)]

# braccio dietro (più scuro, più alto)
layer(rows(19,13,[
 "aaaaaqgggggg.",
 "aaaaaqgggggdd",
 "qqqqqqddddddd",
]))
# gamba dietro, spinta indietro
layer(rows(30,4,[
 "...aaaa",
 "...aaaa",
 "..aaaaq",
 "..aaaaq",
 ".aaaaq.",
 ".aaaaq.",
 ".aaaaq.",
 ".aaaqq.",
 "aqaqaq.",
 ".dd....",
]))
layer(rows(40,1,["..bSSS","sSSSSS","SSSSSS"]))
# busto
layer(rows(17,5,[
 "...uAAAa..",
 ".uuAAWWWAa",
 "uuAAAAWAAa",
 "uAAAAAAAAa",
 "uAWWWAAAAa",
 "uAWqWAAAAa",
 "uAAAAAAAaa",
 "uAAAAAAAaa",
 "uAAAAAAAaa",
 ".AWWWWAaaa",
 ".qqqqqqqqq",
 ".AAAAAAAAa",
 ".AAAAAAAAa",
 ".AAKAqAAAa",
]))
# gamba davanti, in avanti
layer(rows(30,10,[
 "uAAAa..",
 "uAAAa..",
 ".uAAAa.",
 ".uAAAa.",
 "..uAAAa",
 "..uAAAa",
 "..uAKAa",
 "..uAAaa",
 "..aAqAq",
 "...gd..",
]))
layer(rows(40,13,["sSSSS.","sSSSSS","SSSSSS"]))
# testa grande e tonda
layer([
 (1,7,"BBBBBBBB"),
 (2,5,"BBBBbBBBBBBB"),
 (3,4,"BBBbBBBBBBBBBB"),
 (4,3,"BBBBBBBBbBBBBBBB"),
 (5,3,"BhhBBGBBGGBGGGGGG"),
 (6,2,"hhhGGGGGGGGGGGGGGG"),
 (7,2,"hGGGGGGOOOOOOGOOOOOO"),
 (8,2,"GGGGGGGOYYYYOGOYYYYO"),
 (9,2,"GGGOOGGOYOOYOGOYOOYO"),
 (10,2,"gGOggOGOYOOYOGOYOOYO"),
 (11,2,"gGOgOGGOYYYYOGOYYYYO"),
 (12,2,"gGGOOGGGOOOOOGGOOOOO"),
 (13,2,"ggGGGGGGGGGGOOOOOOG"),
 (14,3,"ggGGGGGGGGORTTRTRO"),
 (15,3,"dggGGGGGGGORMMMMRO"),
 (16,4,"ddgggGGGGORRrRRO"),
 (17,6,"ddggggggOKRKO"),
])
# braccio davanti con spalla tonda
layer(rows(19,7,[
 "uuAAa.............",
 "uAAAAa............",
 "uAAAAAa...........",
 "uAAAKAAAAAuGGGGh..",
 ".AAAAAAKKAaGRGGGGG",
 ".aaaaaaaaaaggggggg",
 "..........dddd.d.d",
]))
img=Image.new('RGBA',(W,H),(0,0,0,0))
for y in range(H):
    for x in range(W):
        c=main[y][x]
        if c!='.': img.putpixel((x,y),tuple(int(P[c][i:i+2],16) for i in (1,3,5))+(255,))
name=sys.argv[1]
img.save(name+'.png')
S=12
bg=(178,176,196,255)
big=Image.new('RGBA',(W*S+48+W*3+40,H*S+48),bg)
r=img.resize((W*S,H*S),Image.NEAREST); big.paste(r,(24,24),r)
r3=img.resize((W*3,H*3),Image.NEAREST); big.paste(r3,(W*S+48,H*S+48-H*3-24),r3)
big.save(name+'_big.png')
