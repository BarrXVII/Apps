from PIL import Image
W,H=32,40
g=[['.']*W for _ in range(H)]
OFF=[0,0]
def px(x,y,c):
    x+=OFF[0]; y+=OFF[1]
    if 0<=x<W and 0<=y<H: g[y][x]=c
def span(y,a,b,c):
    for x in range(a,b+1): px(x,y,c)
def part(rows,base,light=None,dark=None,ld=1,dd=1):
    """righe {y:(a,b)}: base, luce sul bordo sinistro, ombra sul bordo destro"""
    for y,(a,b) in rows.items():
        span(y,a,b,base)
        if light:
            for i in range(ld): px(a+i,y,light)
        if dark:
            for i in range(dd): px(b-i,y,dark)
P={'O':'#16121a','G':'#a4c07a','g':'#748f52','d':'#4f673a','h':'#c9df9e',
   'Y':'#f0c83a','R':'#d0341f','r':'#801c12','M':'#260a0a','T':'#f0e4b0',
   'J':'#4c4c48','j':'#30302e','k':'#6a6a62','S':'#9aa0b4','s':'#70768a',
   'B':'#6a4e30','b':'#4a3622','L':'#62666e','l':'#42464e','p':'#80848c','F':'#2c2420','f':'#4e4036'}
# ---------- gamba dietro: stinco magro nudo, piede nudo ----------
for y,(a_,b_) in {32:(6,8),33:(5,7),34:(5,7),35:(4,6),36:(3,5)}.items(): span(y,a_,b_,'G'); px(b_,y,'g')
span(37,1,5,'g'); px(1,37,'G'); px(2,37,'G'); px(5,37,'d'); span(38,1,4,'d')
px(5,34,'R'); px(6,34,'r')                         # morso sul polpaccio
# pantaloncino dietro: largo, svasato, orlo sfrangiato che svolazza
for y,(a_,b_) in {27:(9,15),28:(8,15),29:(7,14),30:(6,13),31:(5,12),32:(4,11)}.items():
    span(y,a_,b_,'L'); px(a_,y,'p'); px(b_,y,'l'); px(b_-1,y,'l')
for x in (4,6,8,10): px(x,33,'L')                  # frange
px(5,33,'l'); px(9,33,'l'); px(4,33,'p')
px(9,29,'l'); px(8,30,'l'); px(7,31,'l'); px(10,28,'l')   # piega
px(11,30,'p'); px(10,31,'p')
# ---------- gamba davanti: stinco magro, scarpa ----------
for y in range(33,37): span(y,20,22,'G'); px(22,y,'g'); px(20,y,'h' if y==33 else 'G')
px(21,35,'g')
span(37,19,24,'F'); span(38,19,25,'F'); span(37,19,21,'f'); px(25,37,'F')
# pantaloncino davanti: largo, svolazza in avanti
for y,(a_,b_) in {27:(13,20),28:(14,22),29:(15,23),30:(16,24),31:(17,25),32:(17,26)}.items():
    span(y,a_,b_,'L'); px(a_,y,'p'); px(a_+1,y,'p'); px(b_,y,'l')
for x in (17,19,21,23,25,26): px(x,33,'L')
px(18,33,'l'); px(22,33,'l'); px(26,33,'l')
px(19,29,'l'); px(20,30,'l'); px(21,31,'l'); px(22,32,'l')   # piega lungo la coscia
px(24,30,'l'); px(25,31,'l')
px(23,29,'B'); px(24,29,'b')                        # macchia
# ---------- busto curvo con spalle marcate ----------
torso={17:(13,21),18:(12,22),19:(11,22),20:(11,21),21:(10,21),22:(10,20),23:(9,20),24:(9,19)}
part(torso,'J','k','j',1,2)
for y,(a_,b_) in {15:(11,15),16:(10,16),17:(10,13)}.items(): span(y,a_,b_,'J')   # schiena curva e spalla dietro alzata
span(15,11,13,'k'); px(10,16,'k'); px(10,17,'k'); px(11,16,'k'); px(15,15,'j'); px(16,16,'j')
for y,(a_,b_) in {16:(18,22),17:(17,23),18:(17,24),19:(18,24),20:(19,23)}.items():   # spalla davanti, tonda
    span(y,a_,b_,'J')
span(16,18,20,'k'); span(17,17,19,'k'); px(17,18,'k')
span(20,20,23,'j'); px(24,19,'j'); px(24,18,'j')
# camicia nell'apertura, con colletto e sangue
for y,(a_,b_) in {19:(16,17),20:(15,17),21:(15,16),22:(14,15)}.items(): span(y,a_,b_,'S')
px(17,19,'s'); px(16,18,'S'); px(15,18,'s'); px(16,20,'R'); px(15,21,'r'); px(14,22,'R')
for y,x in {19:15,20:14,21:14,22:13}.items(): px(x,y,'j')
# ombra della testa sulle spalle
span(17,14,16,'j'); span(18,13,15,'j')
# pieghe della giacca e tasca
px(12,20,'j'); px(13,21,'j'); px(12,22,'j'); px(11,23,'j')
span(22,17,19,'j'); px(17,23,'j')
span(23,11,13,'B'); px(11,23,'b')
# orlo della giacca strappato
for x in (10,12,14,16,18): px(x,25,'J')
px(11,25,'j'); px(15,25,'j')
# cintura e vita, ombra sotto la giacca
span(26,9,19,'b'); px(17,26,'Y')
span(27,12,16,'l')
# ---------- braccio dietro (all'altezza delle spalle, più scuro) ----------
part({17:(21,25),18:(21,25)},'j')
span(17,22,25,'J')
part({17:(26,27),18:(26,27)},'d','g')
span(15,28,30,'g'); span(16,28,31,'g'); span(17,28,31,'g'); span(18,28,30,'d')
px(31,15,'g'); px(29,16,'d'); px(31,18,'d')
OFF[0]=2
# ---------- testa: tondeggiante, grande ----------
head={1:(14,21),2:(12,23),3:(11,24),4:(11,25),5:(10,25),6:(10,25),7:(10,25),8:(10,25),9:(10,25),10:(10,25),11:(10,25),12:(10,25),13:(11,25),14:(12,24),15:(13,23),16:(15,21)}
part(head,'G',None,'g')
for y,(a,b) in {2:(13,17),3:(12,16),4:(11,14),5:(10,12),6:(10,11),7:(10,11),8:(10,10)}.items(): span(y,a,b,'h')
for y,(a,b) in {13:(11,13),14:(12,15),15:(13,17),16:(15,18)}.items(): span(y,a,b,'g')
span(15,21,23,'d'); span(16,19,21,'d'); px(24,14,'d')
# ferita sul cranio con un pezzo d'osso
span(1,16,19,'r'); span(2,15,19,'R'); span(3,16,18,'r'); px(17,2,'T'); px(16,2,'R')
# orecchio
span(8,12,13,'g'); span(9,12,13,'g'); px(12,10,'g'); px(13,9,'d')
# occhio davanti: anello giallo, pupilla nera, contorno nero
for x,y in [(20,4),(21,4),(19,5),(22,5),(18,6),(23,6),(18,7),(23,7),(19,8),(22,8),(20,9),(21,9)]: px(x,y,'O')
for x,y in [(20,5),(21,5),(19,6),(22,6),(19,7),(22,7),(20,8),(21,8)]: px(x,y,'Y')
for x,y in [(20,6),(21,6),(20,7),(21,7)]: px(x,y,'O')
# occhio di scorcio sul bordo destro
for x,y in [(25,4),(24,5),(24,8),(25,9)]: px(x,y,'O')
for x,y in [(25,5),(24,6),(24,7),(25,8)]: px(x,y,'Y')
px(25,6,'O'); px(25,7,'O')
# bocca spalancata
for x,y in [(19,10),(24,10),(18,11),(18,12),(19,13),(20,14),(24,14),(25,13)]: px(x,y,'O')
span(10,20,23,'R'); px(19,11,'R'); px(19,12,'R'); px(20,13,'R'); span(14,21,23,'R'); px(25,11,'R'); px(25,12,'R'); px(24,13,'R')
span(11,20,24,'M'); span(12,20,24,'M'); span(13,21,23,'M')
px(21,11,'T'); px(23,11,'T'); px(22,13,'T')
OFF[0]=0
# ---------- braccio davanti: più in basso, teso, manica strappata ----------
span(24,15,20,'j')
part({21:(15,22),22:(15,22),23:(15,22)},'J')
span(21,15,22,'k'); span(23,15,22,'j')
px(23,21,'R'); px(23,22,'r'); px(23,23,'R')
part({21:(24,26),22:(24,26),23:(24,26)},'G','h','g'); span(23,24,26,'g')
span(20,27,29,'G'); span(21,27,30,'G'); span(22,27,31,'G'); span(23,27,30,'g'); span(24,28,29,'d')
px(27,20,'h'); px(28,21,'h'); px(31,21,'g'); px(30,23,'d'); px(31,23,'d'); px(29,22,'g')
# ---------- contorno automatico ----------
out=[r[:] for r in g]
for y in range(H):
    for x in range(W):
        if g[y][x]=='.' and any(0<=x+a<W and 0<=y+b<H and g[y+b][x+a]!='.' for a,b in ((1,0),(-1,0),(0,1),(0,-1))): out[y][x]='O'
img=Image.new('RGBA',(W,H),(0,0,0,0))
for y in range(H):
    for x in range(W):
        c=out[y][x]
        if c!='.': img.putpixel((x,y),tuple(int(P[c][i:i+2],16) for i in (1,3,5))+(255,))
img.save('z6.png')
S=12
big=Image.new('RGBA',(W*S+48,H*S+48),(118,96,168,255)); r=img.resize((W*S,H*S),Image.NEAREST); big.paste(r,(24,24),r); big.save('z6_big.png')
