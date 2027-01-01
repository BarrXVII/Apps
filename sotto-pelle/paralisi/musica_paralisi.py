"""Paralisi nel sonno: 168 bpm, carillon stonato su cassa dura; respiro, porta, falene, fiammifero."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import comuni_musica as m; m.prepara(168,311)
from comuni_musica import *
vuoto=lambda b:b<1.25 or (2.25<=b<2.4) or (3.5<=b<4) or (4.75<=b<5) or (6.5<=b<6.75) or (7.75<=b<8) or (9.75<=b<10) or (11.75<=b<12) or (12.4<=b<12.625) or (13.75<=b<14.5) or (15.625<=b<17) or (18.6<=b<19.625) or (20.75<=b<21) or (22.9<=b<23.25) or b>=24.75
tamburi([49,58.27,46.25,51.91],vuoto,piena_da=1.25,spezzata=True,sposta=lambda b:2**(-1/12) if 12<=b<17 else 1,basso=(520,1700))
campanella([(0,1108.7),(.25,1318.5),(.5,1661.2),(.75,1568),(1,1318.5),(1.25,1174.7),(1.5,1108.7),(1.75,830.6)],2,14,1.0,1.1)
campanella([(0,830.6),(.5,1108.7),(1,1046.5),(1.5,830.6)],17,23,.6,1.8)
tappeti([(0,1.2,98),(1.25,3.5,92.5),(4,6,98),(6,7.7,116.5),(8,9.7,130.8),(10,11.7,92.5),(12,13.7,82.4),(14,15.8,69.3),(17,18.6,98),(19.625,20.7,130.8),(21,22.9,98),(23.25,25,49)],1.189); tagli([4,6,8,10,12,14,17,19,21])
tocchi([1.25,2.375,4.875,6.75,8.5,10.5,12.625,14.625,16.25,17.75,19.625,21.5,23.25])
for b,s in ((.05,True),(.55,False),(1.0,True)): metti(soffio(.6,s,1800),b,1.3)
metti(botto(),1.25,1.2); metti(voce(.5,300,900,(500,900),(1400,2400)),1.25,.25)
for k in range(8): metti(piatto(.02),1.5+k*.25,.5,(-1)**k*.7)
def legno(fr=900): t=T(.07); return f(rum(t),fr*.5,fr*2)*np.exp(-t/.014)+np.sin(2*np.pi*fr*t)*np.exp(-t/.02)*.6
# burattino
for k in range(6): metti(legno(700+120*(k%3)),4.06+k*.125,.5,(-1)**k*.5)
for k in range(5): metti(vetro(1500+300*k,.05),4.875+k*.008,.5)
for k in range(9): metti(legno(float(r.uniform(400,1100))),5.0+.35*(k/9)**.7,.7,float(r.uniform(-.6,.6)))
# ciak
metti(legno(1300),6.75,2.2); metti(botto(),6.75,.9); metti(cade(900,110,.9),6.78,.22)
# gallo
for b in (8.5,9.22):
    for k,(d,a,c) in enumerate(((.10,620,760),(.10,700,880),(.10,760,900),(.42,980,620))): metti(voce(d,a,c,(900,1500),(2200,3000)),b+(0,.085,.17,.255)[k],.42)
# tela
t=T(1.6*BAR); metti(f(rum(t),1800,6000)*(.5+.5*np.sin(2*np.pi*9*t))**3,10.08,.35)
for k in range(28): metti(legno(2400),10.1+k*.06,.10,(-1)**k*.6)
# incudine
metti(soffio(.35,True),12.42,.8); metti(botto(),12.625,1.3); metti(vetro(420,.5),12.625,.6); metti(tonfo(),12.63,1)
for k in range(8): metti(tonfo(),12.75+k*.125,.18)
# porta
t=T(1.0*BAR); metti(f(np.tanh(saw(1,t)*0+np.sin(2*np.pi*np.cumsum(170+90*np.sin(2*np.pi*1.1*t)+50*t)/48000)*5)*(np.sin(2*np.pi*np.cumsum(24+14*np.sin(3*t))/48000)>0),300,3000),14.15,.16)
for k in range(5): metti(tonfo(),14.9+k*.19,.6+.12*k)
t=T(.9*BAR); metti(f(saw(61,t)+saw(64.8,t)+saw(91.5,t),60,2600)*(t/t[-1])**2,14.97,.5)
metti(botto(),15.875,1.3); metti(voce(.5,900,300,(900,600),(2000,1400)),15.875,.3)
for k in range(60): metti(f(rum(T(.03)),1500,7000)*np.hanning(len(T(.03))),15.9+.9*r.random()**1.4,.5,float(r.uniform(-.9,.9)))
# fiammifero
t=T(.5); metti(f(rum(t),1500,9000)*np.minimum(t/.03,1)*np.exp(-t/.14),17.05,1)
for k in range(40): metti(f(rum(T(.02)),2000,9000)*np.exp(-T(.02)/.004),17.2+1.5*r.random(),.5,float(r.uniform(-.5,.5)))
metti(soffio(.3,False,5000),18.75,.8)
# lampada
metti(legno(2000),19.6,1.4)
for k,h in enumerate((554.4,698.5,830.6,1108.7)): metti(vetro(h,.5),19.64+k*.06,.22,(-1)**k*.4,bus)
metti(botto(),23.25,1.1); t=T(1.5*BAR); metti(f(saw(49,t)+saw(51.9,t),50,1500)*(t/t[-1]),23.3,.5)
chiudi(__file__,([0,1.2,1.25,13.8,14,15.86,15.95,17,17.05,18.7,18.8,19.6,19.63,22.85,23.2,23.3,25],[.85,.85,0,.1,.55,.1,.8,.75,.1,.1,.9,.9,0,0,.6,.4,.85]),320)
