"""La pasticca della festa: 176 bpm, euforia da luna park; al blackout la musica si ferma e non torna piu' la stessa."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import comuni_musica as m; m.prepara(176,262)
from comuni_musica import *
vuoto=lambda b:b<1.25 or (3.5<=b<4) or (5.75<=b<6) or (6.5<=b<6.75) or (7.75<=b<8) or (8.625<=b<8.875) or (11.25<=b<12) or (13.75<=b<14) or (15.625<=b<17) or (17.6<=b<19.5) or (20.75<=b<21) or b>=22.9
tamburi([55,65.41,49,58.27],vuoto,piena_da=1.25,spezzata=True,sposta=lambda b:2**(3/12) if 12<=b<16 else 1,basso=(560,1900))
campanella([(0,1760),(.25,2093),(.375,2637),(.625,2093),(.75,2349.3),(1,2093),(1.25,1760),(1.5,1568),(1.75,1975.5)],2,16,1.0,1.5)
campanella([(0,880),(.5,1046.5),(1,783.99),(1.5,659.25)],19,23,.6,2)
tappeti([(0,3.5,110),(4,6,130.8),(6,8,110),(12,13.75,130.8),(14,15.6,146.8),(16.2,19,55),(21,25,55)]); tagli([4,6,8,10,12,14,17,19,21])
tocchi([.5,1.25,4.5,6.75,8.875,11.1,12.95,14.5,16.25,17.75,19.5,21.5])
t=T(1.25*BAR); metti(f(np.tanh(np.sin(2*np.pi*110*t)*4),60,900)*np.minimum(1,t/1.2),0,.10)
metti(soffio(.5),0,.5); metti(f(rum(T(1.25*BAR)),600,9000)*(T(1.25*BAR)/(1.25*BAR))**2,0,.22); metti(botto(),1.25,1)
# palline che schizzano
for k in range(95): metti(vetro(float(r.uniform(900,2600)),.03),4.45+1.2*k/95,.24,float(r.uniform(-.8,.8)))
metti(f(rum(T(1.2*BAR)),300,3000),4.45,.10)
# orsi: passi, abbraccio
for k in range(3): metti(tonfo(),6.0+.25*k,.5)
metti(f(rum(T(.25)),150,900)*np.exp(-T(.25)/.07),6.75,1.6); metti(cade(.25,300,110),6.75,.4)
for k,h in enumerate((1046.5,1318.5,1568,2093)): metti(vetro(h,.5),6.8+k*.06,.20,(-1)**k*.5,bus)
# tostapane
for k in range(14): metti(vetro(1800,.008),8.05+k*.058,.4)
metti(vetro(1396.9,.6),8.875,.6,0,bus); metti(f(rum(T(.05)),500,5000),8.87,1); t=T(1.0*BAR); metti(f(rum(t),150,2500)*np.minimum(1,t*3),8.9,.30)
# acqua e sale
liquido(10.02,1.9,.34,120,1400); bolle(10.1,120,1.7,.15); t=T(.8*BAR); metti(np.sin(2*np.pi*np.cumsum(500*np.exp(-t*1.1))/48000),11.05,.20)
# matrioske
for k,q in enumerate((.25,.55,.85)): metti(vetro(330*1.33**k,.05),12+q,.8); metti(f(rum(T(.06)),900,4000)*np.exp(-T(.06)/.02),12+q,.9); metti(vetro(660*1.33**k,.18),12+q+.04,.3,0,bus)
metti(botto(),12.95,.7)
# ruota e blackout
t=T(1.6*BAR); metti(np.tanh(np.sin(2*np.pi*np.cumsum(90+420*(t/t[-1])**2)/48000)*3)*(t/t[-1])**1.5,14.05,.13)
metti(botto(),15.875,1.6); t=T(1.0*BAR); metti(np.tanh(np.sin(2*np.pi*np.cumsum(480*np.exp(-t*3.2)+28)/48000)*4)*np.exp(-t/.7),15.875,.26); cocci(15.9,35,.06,.6)
# pupazzo
metti(f(rum(T(.7*BAR)),250,2600)*(1+.4*np.sin(2*np.pi*7*T(.7*BAR))),17.0,.26); t=T(.85*BAR); metti(np.sin(2*np.pi*np.cumsum(330-240*t/t[-1]+12*np.sin(2*np.pi*17*t))/48000)*(1-t/t[-1]),17.6,.26); metti(soffio(.7,False),17.65,.5); metti(tonfo(),18.3,.7)
# gocce
for k in range(4): b=19+.5*k+.5; t=T(.25); metti(np.sin(2*np.pi*np.cumsum(520+900*(t/.25)**.6)/48000)*np.exp(-t/.05),b-.02,.5,0,bus)
metti(cade(.6,160,45),22.9,.35); metti(botto(),23.25,.9)
chiudi(__file__,([0,1.2,1.25,10,10.3,11.9,12,15.87,15.95,17,17.1,19,19.4,21,21.2,25],[.75,.3,0,0,.45,.45,0,0,.9,.9,.5,.6,.5,.45,.55,.7]),300)
