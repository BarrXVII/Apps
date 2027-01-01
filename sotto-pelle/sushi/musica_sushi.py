"""Pesce crudo: 176 bpm, pizzicato scuro; il passeggero squittisce, il gelo ferma tutto."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import comuni_musica as m; m.prepara(176,295)
from comuni_musica import *
vuoto=lambda b:b<.5 or (2.4<=b<2.65) or (3.5<=b<4) or (4.625<=b<4.875) or (7.75<=b<8) or (9.5<=b<10) or (11.75<=b<12) or (13.75<=b<14) or (15.5<=b<17) or (18.75<=b<19) or (19.4<=b<19.625) or (20.75<=b<21) or (22.5<=b<23.25) or b>=24.75
tamburi([55,58.27,43.65,51.91],vuoto,piena_da=.5,spezzata=True,sposta=lambda b:2**(1/12) if 8<=b<12 else 1,basso=(540,1900))
campanella([(0,880),(.25,932.3),(.5,1174.7),(.875,1318.5),(1,1396.9),(1.25,1318.5),(1.5,932.3),(1.75,880)],0,14,1.0,1.1)
campanella([(0,1760),(.5,1318.5),(1,1174.7),(1.5,1318.5)],17,23,.6,1.8)
tappeti([(0,3.5,110),(4,6,87.3),(6,7.7,110),(8,9.5,116.5),(10,11.7,103.8),(12,13.7,87.3),(14,15.8,73.4),(17,18.7,110),(19,20.7,130.8),(21,22.5,110),(23.25,25,55)]); tagli([4,6,8,10,12,14,17,19,21])
tocchi([.5,4.875,6.75,8.5,10.5,13,14.75,16,17.875,19.625,21.5,23.25])
def squit(b,g=.2,a=900,pan=0): t=T(.14); metti(np.sin(2*np.pi*np.cumsum(a+700*np.sin(np.pi*t/.14)+90*np.sin(2*np.pi*38*t))/48000)*np.sin(np.pi*t/.14),b,g,pan)
metti(soffio(.5),0,.5); metti(f(rum(T(.08)),300,2600)*np.exp(-T(.08)/.02),1.47,1.4)
for k in range(4): metti(f(rum(T(.07)),250,1800)*np.exp(-T(.07)/.022),1.6+k*.2,.8)
squit(2.42,.3); metti(botto(),2.45,.7)
# passeggero, lente
for k in range(5): metti(tonfo(),4.5+k*.07,.25)
metti(soffio(.25),4.8,.6); metti(botto(),4.875,1); squit(5.0,.28); squit(5.25,.24,1100,.3)
for k in range(6): squit(6.3+k*.25,.13,800+90*(k%3),(-1)**k*.4)
# cavatappi
t=T(1.35*BAR); metti(f(np.tanh(np.sin(2*np.pi*np.cumsum(70+60*t/t[-1])/48000)*4)*(.5+.5*np.sin(2*np.pi*9*t)),90,1800),8.15,.22); metti(f(rum(t),500,3500)*(.5+.5*np.sin(2*np.pi*9*t)),8.15,.16); liquido(8.3,1.1,.15,200,1500)
# nodo: quattro strette
for k in range(4): t=T(.28); metti(f(np.tanh(np.sin(2*np.pi*np.cumsum(90+140*t/.28)/48000)*5),100,2200)*np.sin(np.pi*t/.28),10+k*.5,.22+.04*k); metti(botto(),10+k*.5+.1,.5+.15*k)
# limone
liquido(12.05,1.7,.30,500,6000); metti(f(rum(T(.2)),200,1400)*np.exp(-T(.2)/.07),12.1,1)
for k in range(6): squit(12.3+k*.25,.12,1000+120*(k%2),(-1)**k*.4)
# neve e gelo
t=T(1.8*BAR); metti(f(rum(t),500,2600)*(.4+.6*t/t[-1])*(1+.5*np.sin(2*np.pi*.9*t)),14.02,.30)
for k in range(26): metti(vetro(float(r.uniform(2200,4200)),.04),14.5+1.35*k/26,.05+.006*k,float(r.uniform(-.7,.7)))
metti(botto(),15.875,1.3); cocci(15.88,40,.08,.7); metti(vetro(2637,1.2),16,.25,0,bus)
# padella
t=T(1.75*BAR); metti(f(rum(t),3000,12000)*(.6+.4*(r.random(len(t))>.5)),17.03,.16); metti(soffio(.35),17.1,.5); metti(tonfo(),17.87,.8); metti(vetro(300,.1),17.87,.5)
# campana
metti(vetro(1046.5,.9),19.625,.5,0,bus); metti(soffio(.3),19.55,.5)
for k,h in enumerate((1318.5,1568,2093)): metti(vetro(h,.5),19.7+k*.07,.22,(-1)**k*.4,bus)
squit(22.75,.3,850); squit(23.0,.3,1100); metti(botto(),23.25,1.1); squit(24.2,.16,700)
chiudi(__file__,([0,.45,.5,2.38,2.4,2.64,2.66,10,13.9,14,15.86,15.95,17,17.05,22.4,22.6,23.2,23.3,25],[.4,.4,0,0,.8,.8,0,0,.1,.2,.5,.9,.85,0,0,.7,.7,.3,.6]),300)
