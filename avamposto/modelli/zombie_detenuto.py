from PIL import Image
import sys
W,H=32,40
g=[['.']*W for _ in range(H)]
def px(x,y,c):
    if 0<=x<W and 0<=y<H: g[y][x]=c
def span(y,a,b,c):
    for x in range(a,b+1): px(x,y,c)
def part(rows,base,light=None,dark=None,ld=1,dd=1):
    for y,(a,b) in rows.items():
        span(y,a,b,base)
        if light:
            for i in range(ld): px(a+i,y,light)
        if dark:
            for i in range(dd): px(b-i,y,dark)
P={'O':'#16121a',
   'G':'#a4c07a','g':'#748f52','d':'#4f673a','h':'#c9df9e',            # pelle
   'A':'#e27a2c','a':'#ad5420','q':'#743414','u':'#f5a457',             # tuta arancione
   'W':'#ece6d8','w':'#b8b2a4',                                         # toppa / maglietta
   'Y':'#f0c83a','R':'#d0341f','r':'#801c12','M':'#260a0a','T':'#f0e4b0',
   'm':'#8d939b','n':'#4a4e56','N':'#c8ccd0',                           # ferro
   'Z':'#d8d4c8','z':'#8a867c'}                                         # scarpa di tela
# ===== gamba dietro: stinco magro, ferro alla caviglia, catena spezzata, piede nudo =====
for y,(a,b) in {33:(6,8),34:(5,7),35:(5,7),36:(4,6)}.items(): span(y,a,b,'G'); px(b,y,'g')
span(37,1,5,'g'); px(1,37,'G'); px(2,37,'G'); px(5,37,'d'); span(38,1,4,'d')
span(35,4,7,'m'); px(4,35,'N'); px(7,35,'n'); span(36,4,6,'n')            # ferro
px(3,36,'m'); px(2,37,'n'); px(2,38,'m'); px(0,38,'m'); px(1,39,'n')       # anelli della catena
# gamba della tuta, larga e svasata, orlo strappato
for y,(a,b) in {27:(9,15),28:(8,15),29:(7,14),30:(6,13),31:(5,12),32:(4,11)}.items():
    span(y,a,b,'A'); px(a,y,'u'); px(b,y,'a'); px(b-1,y,'a')
for x in (4,6,8,10): px(x,33,'A')
px(5,33,'a'); px(9,33,'q'); px(7,33,'a')
for x,y in [(10,28),(9,29),(8,30),(7,31)]: px(x,y,'a')                     # piega
for x,y in [(12,29),(11,30)]: px(x,y,'u')
# ===== gamba davanti: ginocchio avanti, stinco magro, scarpa di tela =====
for y in range(33,37): span(y,20,22,'G'); px(22,y,'g')
px(20,33,'h'); px(21,35,'g')
span(37,19,24,'Z'); px(19,37,'W'); px(24,37,'z'); span(38,19,25,'z'); px(25,38,'O')
px(21,37,'z')                                                             # lacci
for y,(a,b) in {27:(14,21),28:(15,22),29:(16,24),30:(17,25),31:(17,26),32:(17,26)}.items():
    span(y,a,b,'A'); px(a,y,'u'); px(a+1,y,'u'); px(b,y,'a')
for x in (17,19,21,23,25,26): px(x,33,'A')
px(18,33,'a'); px(22,33,'q'); px(26,33,'a')
for x,y in [(19,29),(20,30),(21,31),(22,32),(24,30),(25,31)]: px(x,y,'a')
# bacino
part({25:(10,21),26:(10,21)},'A','u','a',1,2)
span(26,14,17,'a'); px(15,25,'a')                                         # cavallo
# ===== busto: schiena curva, spalle tonde =====
torso={16:(9,25),17:(9,25),18:(9,25),19:(9,24),20:(10,24),21:(10,23),22:(10,23),23:(10,22),24:(10,22)}
part(torso,'A','u','a',1,2)
for y,(a,b) in {14:(10,13),15:(9,15)}.items(): span(y,a,b,'A')            # spalla dietro alzata
span(14,10,12,'u'); px(9,15,'u'); px(10,15,'u'); px(9,16,'u'); px(9,17,'u')
for y,(a,b) in {15:(21,24),16:(20,25),17:(20,26),18:(21,26),19:(22,25)}.items(): span(y,a,b,'A')   # spalla davanti
span(15,21,23,'u'); span(16,20,21,'u'); px(26,18,'a'); px(26,17,'a'); span(19,23,25,'a')
span(16,13,20,'a'); span(17,14,18,'a')
for x,y in [(21,16),(20,17),(20,18)]: px(x,y,'q')                                    # ombra della testa
# scollo a V con maglietta bianca sotto
for y,(a,b) in {16:(16,19),17:(17,19),18:(17,18)}.items(): span(y,a,b,'W')
px(16,16,'w'); px(17,18,'w'); px(16,17,'a'); px(16,18,'a'); px(19,18,'a'); px(18,19,'a')
# toppa col numero
span(19,10,15,'W'); span(20,10,15,'W'); span(21,10,15,'w')
for x in (11,12,14): px(x,20,'n')                                          # numero di matricola
px(11,19,'w'); px(15,19,'w')
# pieghe, cucitura, sporco e sangue
for x,y in [(12,22),(13,23),(11,23)]: px(x,y,'a')
for y in range(19,25): px(19,y,'a')
px(20,21,'R'); px(21,22,'r'); px(20,23,'R'); px(16,22,'q')
span(24,11,21,'q'); px(16,24,'O'); span(23,11,20,'a')                                         # piega in vita
# ===== braccio dietro (spalle, più scuro) =====
part({16:(25,27),17:(25,27),18:(25,27)},'a',None,'q')
span(16,26,27,'A')
span(16,28,28,'g'); span(17,28,28,'d'); span(18,28,28,'d')
span(15,29,31,'g'); span(16,29,31,'g'); span(17,29,31,'d'); span(18,29,30,'d')
px(31,15,'G'); px(30,18,'O')
# ===== testa: tonda, rasata, cicatrice ricucita =====
head={1:(15,22),2:(13,24),3:(12,25),4:(12,25),5:(12,25),6:(12,25),7:(12,25),8:(12,25),9:(12,25),10:(12,25),11:(12,25),12:(12,25),13:(13,24),14:(14,22)}
part(head,'G',None,'g')
span(2,14,19,'h'); span(3,13,17,'h'); px(13,4,'h'); px(12,5,'h'); px(12,6,'h')
for y in range(7,12): px(12,y,'g')
span(12,13,15,'g'); span(13,13,16,'g'); span(14,14,17,'d'); px(12,12,'d')
for x,y in [(15,5),(17,6),(14,7),(19,3),(21,2),(16,8)]: px(x,y,'g')       # capelli rasati
# cicatrice con i punti
for x,y in [(14,4),(15,3),(16,3),(17,2),(18,2),(19,2)]: px(x,y,'r')
for x,y in [(15,2),(15,4),(17,1),(17,3),(19,1),(19,3)]: px(x,y,'O')
# orecchio
span(7,13,14,'g'); span(8,13,14,'g'); px(13,9,'d'); px(14,7,'h')
# occhio davanti: anello giallo con pupilla nera e contorno nero sottile
for x in range(16,20): px(x,3,'O'); px(x,8,'O')
for y in range(4,8): px(15,y,'O'); px(20,y,'O')
for x in range(16,20): px(x,4,'Y'); px(x,7,'Y')
for y in (5,6): px(16,y,'Y'); px(19,y,'Y')
for x,y in [(17,5),(18,5),(17,6),(18,6)]: px(x,y,'O')
px(16,4,'T'); px(15,8,'d'); px(20,8,'d')
# occhio di scorcio sul bordo, staccato da un ponte di pelle
px(23,3,'O'); px(24,3,'O'); px(25,3,'O'); px(22,4,'O'); px(22,5,'O'); px(22,6,'O'); px(22,7,'O'); px(23,8,'O'); px(24,8,'O'); px(25,8,'O')
for x,y in [(23,4),(24,4),(25,4),(23,5),(23,6),(23,7),(24,7),(25,7)]: px(x,y,'Y')
px(24,5,'O'); px(24,6,'O'); px(25,5,'O'); px(25,6,'O')
px(21,5,'g'); px(21,6,'h')
px(22,9,'d'); px(23,9,'g')                                                 # naso
# bocca spalancata, mascella che pende oltre il contorno
for y,(a,b) in {10:(18,24),11:(17,25),12:(17,25),13:(18,25),14:(18,24),15:(19,23)}.items(): span(y,a,b,'R')
for y,(a,b) in {11:(18,24),12:(18,24),13:(19,24),14:(19,23)}.items(): span(y,a,b,'M')
px(18,10,'r'); px(24,10,'r')
px(19,11,'T'); px(22,11,'T'); px(24,12,'T'); px(20,14,'T'); px(23,13,'T')
px(21,13,'r'); px(22,13,'r'); px(21,12,'r')
span(16,19,22,'g'); px(19,16,'d'); px(22,16,'d'); px(25,13,'r')
# ===== braccio davanti: manica arrotolata, avambraccio, mano ad artiglio =====
span(22,15,21,'a')                                                        # ombra del braccio sul busto
span(18,18,23,'O'); span(22,17,23,'O'); px(17,19,'O'); px(17,20,'O'); px(17,21,'O')                                  # bordo del braccio contro il busto
part({19:(18,23),20:(18,23),21:(18,23)},'A')
span(19,18,23,'u'); span(21,18,23,'a')
part({19:(24,25),20:(24,25),21:(24,25)},'u',None,'a')                     # risvolto
span(19,26,27,'G'); span(20,26,27,'G'); span(21,26,27,'g'); px(26,19,'h')
px(27,20,'R'); px(27,21,'r')                                              # morso sul polso
span(18,28,30,'G'); span(19,28,31,'G'); span(20,28,31,'G'); span(21,28,30,'g'); span(22,29,30,'d')
px(28,18,'h'); px(31,19,'g'); px(30,21,'d'); px(31,21,'d'); px(30,20,'g'); px(29,22,'O')
# ===== contorno =====
out=[r[:] for r in g]
for y in range(H):
    for x in range(W):
        if g[y][x]=='.' and any(0<=x+a<W and 0<=y+b<H and g[y+b][x+a]!='.' for a,b in ((1,0),(-1,0),(0,1),(0,-1))): out[y][x]='O'
img=Image.new('RGBA',(W,H),(0,0,0,0))
for y in range(H):
    for x in range(W):
        c=out[y][x]
        if c!='.': img.putpixel((x,y),tuple(int(P[c][i:i+2],16) for i in (1,3,5))+(255,))
name=sys.argv[1] if len(sys.argv)>1 else 'det'
img.save(name+'.png')
S=12
big=Image.new('RGBA',(W*S+48,H*S+48),(92,98,112,255)); r=img.resize((W*S,H*S),Image.NEAREST); big.paste(r,(24,24),r); big.save(name+'_big.png')
