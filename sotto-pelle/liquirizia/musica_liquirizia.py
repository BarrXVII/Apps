"""Liquirizia: 172 bpm, caramella elettronica che si incupisce; pompa, banane, pendolo che perde il tempo."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import comuni_musica as m; m.prepara(172,284)
from comuni_musica import *
vuoto=lambda b:b<.5 or (2<=b<2.25) or (3.5<=b<4) or (6.5<=b<6.75) or (7.75<=b<8) or (11.75<=b<12) or (13.7<=b<14) or (14.9<=b<17) or (18.4<=b<18.5) or (18.75<=b<19) or (20.75<=b<21) or (22.85<=b<23.25) or b>=24.75
tamburi([46.25,55,41.2,61.74],vuoto,piena_da=.5,spezzata=True,sposta=lambda b:2**(-2/12) if 10<=b<15 else 1,basso=(540,1850))
campanella([(0,1480),(.25,1760),(.375,1480),(.75,2217.5),(1,1975.5),(1.25,1480),(1.5,1318.5),(1.625,1480)],0,10,1.0,1.4)
campanella([(0,740),(.5,1108.7),(1,880),(1.5,659.3)],17,23,.7,2)
tappeti([(0,3.5,92.5),(4,6,82.4),(6,7.7,92.5),(8,10,110),(10,11.7,82.4),(12,13.7,73.4),(14,15.8,61.7),(19,20.7,110),(21,22.8,92.5),(23.25,25,46.25)]); tagli([4,6,8,10,12,14,17,19,21])
tocchi([.5,2.05,4.5,6.75,8.5,10.75,12.5,14.875,17.5,18.5,19.625,21.25,23.25])
for k in range(8): metti(f(rum(T(.07)),300,2200)*np.exp(-T(.07)/.022),.06+k*.25,.8,(-1)**k*.2)
metti(soffio(.5),0,.5); metti(botto(),2.05,1)
# rotella
t=T(1.2*BAR); metti(f(rum(t),200,1500)*(.5+.5*np.sin(2*np.pi*np.cumsum(8+14*t/t[-1])/48000)),4.35,.35)
# maschera: rullo di tamburi e piatto
for k in range(22): metti(rullo(),6.05+k*.03,.08+.012*k)
metti(botto(),6.75,.9); metti(f(rum(T(1.2)),4000,13000)*np.exp(-T(1.2)/.35),6.75,.35)
# spugna
liquido(8.03,1.75,.35,250,2600); bolle(8.1,110,1.6,.16)
# pompa: otto mandate, gomma che tira
for k in range(4): metti(soffio(.16),10+k*.5,.8,.3); metti(soffio(.18,False),10.25+k*.5,.7,.3)
t=T(1.7*BAR); metti(np.sin(2*np.pi*np.cumsum(180+520*(t/t[-1])**2+25*np.sin(2*np.pi*13*t))/48000)*(t/t[-1])**2,10.05,.16)
# botola e banane
metti(tonfo(),12.3,1)
for k in range(9): metti(cade(.5,900-40*k,130),12.42+k*.125,.20,(-1)**k*.5)
# pendolo: regolare, poi a caso, poi niente
for k in range(4): metti(vetro(1900,.05),14+k*.25,.9,(-1)**k*.5)
b=14.95
while b<15.85: metti(vetro(float(r.uniform(1500,2300)),.05),b,.8,float(r.uniform(-.6,.6))); b+=float(r.uniform(.03,.16))
metti(botto(),15.875,1.1)
for k,q in enumerate((16.05,16.42)): metti(tonfo(),q,.5-.2*k)
# calendario
for k in range(14): metti(f(rum(T(.09)),900,8000)*np.exp(-T(.09)/.03),17.12+k*.105,.7,(-1)**k*.5)
metti(botto(),18.5,1)
# misirizzi: carillon che dondola
for k,h in enumerate((1108.7,1318.5,1480,1760,1480,1760,2217.5)): metti(vetro(h,.5),19.1+k*.22,.20,sin(k*1.5)*.5 if 0 else float(np.sin(k*1.5))*.5,bus)
metti(botto(),23.25,1); metti(cade(1.2,160,35),23.27,.35)
chiudi(__file__,([0,.45,.5,10,13.6,14,15.86,15.95,17,17.05,20.9,21,22.9,23.2,23.3,25],[.4,.4,0,.1,.3,.1,.1,.85,.85,0,0,0,0,.5,.45,.7]),300)
