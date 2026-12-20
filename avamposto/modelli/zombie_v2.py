from PIL import Image
W,H=32,40
g=[['.']*W for _ in range(H)]
def span(y,a,b,c):
    for x in range(a,b+1):
        if 0<=x<W and 0<=y<H: g[y][x]=c
def px(x,y,c):
    if 0<=x<W and 0<=y<H: g[y][x]=c
PAL={'G':'#9cb870','g':'#6f8a4e','h':'#c2d894','d':'#4e6638',
     'Y':'#e8c23a','P':'#1a1418','R':'#c8321e','r':'#7a1a12','M':'#2a0a0a','T':'#e8e0c0',
     'J':'#4a4a46','j':'#323230','k':'#64645c','B':'#5a4630','b':'#433424',
     'S':'#8e93a6','s':'#6a6e80','L':'#5a6270','l':'#3e444e','p':'#747c8a','F':'#2a2420','f':'#4a3e34'}
# ---- gamba dietro (estesa all'indietro, pantalone strappato, piede nudo) ----
for y,(a,b) in zip(range(26,33),[(9,13),(8,12),(7,11),(6,10),(5,9),(4,8),(3,7)]): span(y,a,b,'l')
for y,(a,b) in zip(range(26,32),[(9,9),(8,8),(7,7),(6,6),(5,5),(4,4)]): span(y,a,b,'L')
for y,(a,b) in zip(range(33,36),[(2,6),(2,5),(1,4)]): span(y,a,b,'g')
px(2,33,'G'); px(2,34,'G'); px(1,35,'G')
span(36,0,4,'g'); span(37,0,4,'g'); span(38,1,3,'d'); px(0,36,'G'); px(1,36,'G'); px(0,37,'d'); px(5,37,'d')
span(32,3,7,'l'); px(4,32,'p'); px(6,32,'B')            # orlo sfilacciato
px(3,33,'r'); px(4,34,'R')                               # morso sul polpaccio
# ---- busto inclinato in avanti (giacca aperta) ----
rows={15:(11,20),16:(9,21),17:(8,21),18:(8,21),19:(8,20),20:(8,20),21:(8,19),22:(8,19),23:(9,19)}
for y,(a,b) in rows.items():
    span(y,a,b,'J'); px(a,y,'k'); px(a+1,y,'k'); px(b,y,'j'); px(b-1,y,'j')
for x,y in [(11,18),(12,19),(10,21),(13,22),(11,22),(14,20)]: px(x,y,'B')   # sporco
for x,y in [(12,18),(13,21),(10,20)]: px(x,y,'b')
for y,(a,b) in {16:(16,19),17:(16,19),18:(17,19),19:(17,18),20:(17,18)}.items(): span(y,a,b,'S')
px(16,16,'s'); px(16,17,'s'); px(18,18,'R'); px(17,19,'R'); px(18,20,'r'); px(17,20,'R')
for x,y in [(15,16),(15,17),(16,18),(16,19),(16,20)]: px(x,y,'j')   # bavero
span(24,9,19,'b'); px(14,24,'f'); px(15,24,'T')        # cintura
# ---- bacino + gamba davanti (ginocchio piegato in avanti) ----
span(25,9,19,'L'); span(26,10,19,'L')
for y,(a,b) in zip(range(26,32),[(14,19),(15,20),(17,21),(18,23),(19,24),(20,24)]):
    span(y,a,b,'L'); px(a,y,'p'); px(a+1,y,'p'); px(b,y,'l')
for y,(a,b) in zip(range(32,37),[(20,23),(20,23),(19,22),(19,22),(19,22)]):
    span(y,a,b,'L'); px(a,y,'p'); px(b,y,'l')
px(21,33,'l'); px(20,35,'B'); px(23,30,'B')
span(37,18,24,'F'); span(38,18,25,'F'); span(37,18,21,'f'); px(25,37,'F')   # scarpa
# ---- braccio dietro (più alto, più scuro, separato dal davanti) ----
for y in (14,15,16): span(y,18,23,'j')
span(14,19,22,'J')
span(14,24,26,'d'); span(15,24,26,'g'); span(16,24,26,'d'); px(24,15,'r')
span(13,27,29,'g'); span(14,27,30,'g'); span(15,27,30,'d'); span(16,27,28,'d')
px(30,13,'g'); px(31,14,'g'); px(31,15,'d'); px(29,16,'d')   # dita ad artiglio
# ---- testa ----
head={1:(13,19),2:(11,21),3:(10,22),4:(9,23),5:(9,23),6:(9,24),7:(9,24),8:(9,24),9:(9,24),10:(9,24),11:(10,24),12:(10,23),13:(12,22),14:(14,20)}
for y,(a,b) in head.items():
    span(y,a,b,'G')
    px(b,y,'g')
    if y>=11: span(y,a,b,'G'); px(a,y,'g'); px(b,y,'g')
for y,(a,b) in {2:(12,15),3:(11,15),4:(10,14),5:(10,12),6:(10,11)}.items(): span(y,a,b,'h')
for y in range(4,12): px(23 if y<6 else 23,y,'g')
span(12,10,13,'g'); span(13,12,15,'g'); span(14,14,16,'d'); px(22,12,'d'); px(22,13,'d')
for x,y in [(13,8),(14,10),(11,9),(16,12),(12,11)]: px(x,y,'g')      # pelle marcia
px(15,9,'d')
# ferita sul cranio
span(1,14,17,'r'); span(2,13,17,'R'); px(13,2,'r'); px(17,2,'r'); span(3,14,16,'R'); px(15,2,'T'); px(16,3,'r'); px(12,3,'r')
# orecchio
span(7,11,12,'g'); span(8,11,12,'g'); px(11,8,'d'); px(12,9,'g')
# sopracciglio
span(4,17,22,'g')
# occhio davanti: anello giallo con pupilla
for x,y in [(19,5),(20,5),(18,6),(21,6),(18,7),(21,7),(19,8),(20,8)]: px(x,y,'Y')
for x,y in [(19,6),(20,6),(19,7),(20,7)]: px(x,y,'P')
px(17,6,'g'); px(17,7,'g'); px(22,6,'g'); px(22,7,'g'); px(19,9,'g'); px(20,9,'g')
# occhio di scorcio sul bordo
for x,y in [(23,5),(24,5),(24,6),(24,7),(23,8),(24,8)]: px(x,y,'Y')
px(23,6,'P'); px(23,7,'P')
# naso
px(23,9,'d'); px(24,10,'g')
# bocca spalancata
span(10,18,22,'R')
px(17,11,'R'); px(18,11,'T'); span(11,19,21,'M'); px(22,11,'T'); px(23,11,'R')
px(17,12,'R'); span(12,18,22,'M'); px(23,12,'R')
px(18,13,'R'); px(19,13,'T'); span(13,20,21,'M'); px(22,13,'R')
span(14,19,20,'r')
# collo
span(15,14,16,'g')
# ---- braccio davanti (teso, manica strappata) ----
for y in (18,19,20): span(y,14,22,'J')
span(18,14,22,'k'); span(20,14,22,'j')
px(22,18,'B'); px(21,20,'b'); px(22,19,'b')
span(18,23,26,'G'); span(19,23,26,'G'); span(20,23,26,'g'); px(23,19,'R'); px(24,19,'r'); px(24,18,'R')
span(18,27,30,'G'); span(19,27,30,'G'); span(20,27,30,'g'); span(21,27,29,'d')
px(27,18,'h'); px(28,18,'h'); px(31,18,'G'); px(31,19,'g'); px(31,20,'d'); px(30,21,'d')
# ---- contorno ----
out=[[g[y][x] for x in range(W)] for y in range(H)]
for y in range(H):
    for x in range(W):
        if g[y][x]=='.':
            if any(0<=x+dx<W and 0<=y+dy<H and g[y+dy][x+dx]!='.' for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))): out[y][x]='O'
PAL['O']='#1a1418'
img=Image.new('RGBA',(W,H),(0,0,0,0))
for y in range(H):
    for x in range(W):
        c=out[y][x]
        if c!='.': img.putpixel((x,y),tuple(int(PAL[c][i:i+2],16) for i in (1,3,5))+(255,))
img.save('z2.png')
big=Image.new('RGBA',(W*12+48,H*12+48),(118,96,168,255))
big.paste(img.resize((W*12,H*12),Image.NEAREST),(24,24),img.resize((W*12,H*12),Image.NEAREST))
big.save('z2_big.png')
