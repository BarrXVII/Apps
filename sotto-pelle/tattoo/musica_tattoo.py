"""Tatuaggio: 174 bpm con cassa spezzata; il ronzio della macchinetta e' accordato alla musica."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import comuni_musica as m; m.prepara(174,73)
from comuni_musica import *
vuoto=lambda b:(1<=b<1.25) or (3.5<=b<4) or (7.75<=b<8) or (12.75<=b<13) or (14.25<=b<14.5) or (16.75<=b<17) or (20.5<=b<21) or b>=24.75
tamburi([38.89,38.89,46.25,34.65],vuoto,spezzata=True,sposta=lambda b:2**(3/12) if 10<=b<12 or 17<=b<19 else 1,basso=(450,1250))
campanella([(0,311.1),(.1875,311.1),(.375,466.2),(.5625,415.3),(.75,370),(1,311.1),(1.1875,277.2),(1.375,311.1),(1.5,554.4),(1.75,466.2)],4,21,1.0,2.8)
tappeti([(0,4,77.8),(8,10,77.8),(12,14,69.3),(21,25,77.8)]); tagli([4,6,8,10,12,14,17,19,21])
tocchi([.5,4.5,4.75,6.75,7,8.75,10.5,12.375,14.95,16.125,17.75,19.5,21.5,23.125])
def ronzio(b,d,g,fr=77.8,pan=0): t=T(d*BAR); y=np.tanh(3*(saw(fr,t)*.7+np.sign(np.sin(2*np.pi*fr*2.005*t))*.4))*(1+.15*np.sin(2*np.pi*5*t)); metti(f(y,180,3800)*np.minimum(t/.03,1)*np.minimum(1,(t[-1]-t)/.05),b,g,pan)
ronzio(.55,.68,.10,72,.6); ronzio(1.25,2.7,.17,77.8,.3); ronzio(4.02,1.8,.17); metti(soffio(.6*BAR),3.35,.5); metti(tonfo(),1.25,.9); metti(voce(.7,330,250,(700,560),(1700,1400)),1.27,.28); metti(voce(.5,300,340,(620,700),(1600,1700)),2.4,.22)
# ago nella pelle: un colpo ogni sedicesimo, bagnato
for k in range(30): b=6.03+k*.0625; metti(f(rum(T(.04)),1200,6000)*np.exp(-T(.04)/.007),b,.30,(k%5-2)*.3); metti(np.sin(2*np.pi*(240+30*(k%5))*T(.07))*np.exp(-T(.07)/.018),b,.28,(k%5-2)*.3)
bolle(6.1,36,1.7,.12)
# assedio: grata, onde
t=T(.45*BAR); metti(f(rum(t),900,4000)*(np.sin(2*np.pi*21*t)>.3),8.05,.18); metti(tonfo(),8.5,1); metti(vetro(190,.4),8.5,.5); metti(vetro(263,.35),8.5,.35)
for b in (8.75,9,9.25,9.5): metti(botto(),b,.75); liquido(b,.22,.40,150,3500)
t=T(1.6*BAR); metti(np.tanh(2*saw(116.5,t))*np.minimum(t/.08,1)*np.exp(-t/.8),8.05,.09,0,bus)
# morsi: uno per quarto
def morso(b,p=0,g=1): metti(f(rum(T(.10)),500,5000)*np.exp(-T(.10)/.022),b,.62*g,p); metti(voce(.16,170,110,(700,300),(1200,800)),b-.03,.42*g,p); metti(tonfo(),b,.45*g,p)
for k in range(7): morso(10.25+k*.25,(-1)**k*.2)
bolle(10.1,40,1.8,.14)
# indigestione, tonfo, silenzio
metti(voce(1.0,95,70,(420,300),(900,700)),12.15,.5); bolle(12.1,34,.8,.22,80,260); metti(cade(700,90,.28),12.8,.3); metti(botto(),13,1.25); metti(tonfo(),13,1)
# staffetta
for b in (14.5,15.5): metti(botto(),b,.8); metti(vetro(300,.05),b,.5); bolle(b,18,.2,.2); metti(soffio(.35),b+.08,.4)
for b in (14.75,15,15.25,15.75,16,16.25,16.5): morso(b,.2,.8)
# metro
t=T(1.9*BAR); v=t/t[-1]; metti(f(rum(t),60,900)*(.6+.4*np.sin(2*np.pi*11*t))*v**.6,17.02,.55)
for k in range(12): b=17.1+k*.15; metti(vetro(820,.03),b,.22,(-1)**k*.4); metti(vetro(640,.03),b+.03,.22,(-1)**k*.4)
t=T(.5); metti(f(saw(311,t)+saw(392,t),300,2500)*np.minimum(t/.02,1)*np.exp(-t/.3),18.3,.22,0,bus)
# laser
for b in (19.5,19.75,20,20.25): metti(cade(3800,300,.16),b,.30); metti(f(rum(T(.12)),2500)*np.exp(-T(.12)/.02),b,.4); cocci(b,16,.12,.2)
metti(botto(),20.25,1.1); cocci(20.25,100,.16,.6)
metti(vetro(1244,.5),22.7,.16,.2,bus); metti(vetro(1864,.4),22.8,.10,-.2,bus)
chiudi(__file__,([0,1.2,1.25,20.9,21.05,22.8,23.12,25],[.70,.70,0,0,.65,.65,.1,.5]))
