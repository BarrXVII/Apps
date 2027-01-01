"""Energy drink: 176 bpm, motore che sale di giri per tutto il video; sulla discesa cade tutto, alla fine si spegne."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import comuni_musica as m; m.prepara(176,137)
from comuni_musica import *
vuoto=lambda b:(1.25<=b<2.25) or (3.5<=b<4) or (8.5<=b<8.75) or (11.25<=b<11.5) or (13.75<=b<14) or (15.25<=b<15.75) or (16.75<=b<17) or (20.75<=b<21) or b>=22.5
tamburi([41.2,41.2,49,36.71],vuoto,piena_da=2.25,spezzata=False,sposta=lambda b:2**(2/12) if 8<=b<12 else 2**(3/12) if 14<=b<15.5 else 1,basso=(450,1600))
campanella([(0,659.3),(.125,659.3),(.25,784),(.5,987.8),(.75,784),(1,587.3),(1.125,587.3),(1.25,784),(1.5,880),(1.625,987.8),(1.75,1174.7)],4,20,1.05,3.2)
tappeti([(0,2.2,82.4),(10,12,92.5),(17,19,82.4),(21,22.4,82.4)]); tagli([4,6,8,10,12,14,17,19,21])
tocchi([.375,.7,4.5,8.75,10.5,12.5,13,14.75,15.875,17.875,19.375,19.9,21.5,23])
# lattina: linguetta, gas, sorsi, scossa
def gas(b,d,g): t=T(d); metti(f(rum(t),3500)*np.exp(-t/(d*.35))*np.minimum(t/.004,1),b,g,.3)
metti(vetro(2100,.02),.68,.6,.3); metti(vetro(900,.03),.70,.6,.3); gas(.71,.7,.42)
for k in range(5): b=1.3+k*.16; t=T(.13); metti(np.sin(2*np.pi*(170+260*t/.13)*t)*np.sin(np.pi*t/.13),b,.5); metti(tonfo(),b+.02,.25)
metti(botto(),2.25,1.1); metti(voce(.5,260,420,(700,900),(1500,1900)),2.27,.34); metti(soffio(.6*BAR),3.35,.5)
def scarica(b,d,g,pan=0): t=T(d*BAR); metti(f(np.tanh(3*saw(100,t))*(r.random(len(t)//400+1).repeat(400)[:len(t)]>.45)+.5*rum(t),900,7000)*np.minimum(1,(t[-1]-t)/.05),b,g,pan)
scarica(2.27,.9,.13,.3)
# lattina gigante
metti(botto(),4.5,1.2); metti(vetro(210,.5),4.5,.5); scarica(4.6,1.3,.15,-.3); bolle(4.6,34,1.2,.12)
# undici zollette: ogni tonfo una nota piu' su
for i in range(11): b=6.22+i*.122; metti(tonfo(),b,.45); metti(vetro(523.25*2**([0,2,4,7,9,12,14,16,19,21,24][i]/12),.10),b,.30,(-1)**i*.25,bus); cocci(b,5,.05,.05)
# spina
metti(cade(200,900,.35),8.4,.22); metti(botto(),8.75,1.3); metti(vetro(160,.4),8.75,.4); scarica(8.76,1.15,.26); t=T(1.15*BAR); metti(np.tanh(3*np.sin(2*np.pi*50*t)+np.sin(2*np.pi*100*t)),8.78,.12)
# pentola: fischio che sale
t=T(1.42*BAR); v=t/t[-1]; metti((np.sin(2*np.pi*np.cumsum(900+1500*v**1.5+30*np.sin(2*np.pi*9*t))/48000)*.5+f(rum(t),2500)*.6)*v**1.3,10.08,.26); 
for k in range(18): metti(vetro(480,.03),10.3+k*.065,.14+.012*k,(-1)**k*.3)
metti(botto(),11.5,1.3); gas(11.5,1.1,.6); metti(vetro(340,.6),11.95,.3,.4)
# metronomo: regolare, poi sballato
for k in range(5): metti(vetro(1250 if k%2 else 1600,.012),12+k*.25,.75); metti(tonfo(),12+k*.25,.2)
b=13.0
while b<13.95: metti(vetro(float(r.choice([900,1250,1600,2000])),.014),b,.7,float(r.uniform(-.5,.5))); metti(tonfo(),b,.4); b+=float(r.choice([.06,.09,.13,.19]))
# montagne russe: catena, cima, caduta
for k in range(22): metti(vetro(620+12*k,.014),14.02+k*.0575,.45,-.2); metti(f(rum(T(.03)),700,3000)*np.exp(-T(.03)/.008),14.02+k*.0575,.4)
metti(voce(1.5,620,300,(800,650),(1600,1200)),15.62,.34); metti(cade(1900,70,1.5),15.6,.20); t=T(1.35*BAR); v=t/t[-1]; metti(f(rum(t),150,2600)*v**.5*(.7+.3*np.sin(2*np.pi*14*t)),15.6,.5)
# scontrino: stampante e cassetto
for k in range(8):
    b=17+k*.25; t=T(.10*BAR); metti(f(saw(210,t)*(np.sin(2*np.pi*46*t)>0),500,5000)*np.minimum(1,(t[-1]-t)/.01),b,.34,.15)
metti(vetro(1568,.35),17.02,.28,0,bus); metti(vetro(2093,.35),17.08,.28,0,bus); cocci(17.05,26,.10,.5)
# altalena
metti(cade(1300,160,.45),19.42,.26); metti(botto(),19.75,1.3); metti(tonfo(),19.75,1); t=T(.45); metti(np.sin(2*np.pi*(260+900*t/.45)*t)*np.exp(-t/.25),19.78,.34,.4)
# si spegne: motore che cala, respiro, tonfo della lattina
scarica(21.05,1.2,.13,.3); t=T(1.0*BAR); metti(f(np.tanh(2.5*saw(1,np.cumsum(165*(.18)**(t/t[-1]))/48000)),60,1800)*(1-t/t[-1])**.4,22.1,.40); metti(tonfo(),23.55,.5); metti(vetro(700,.12),23.55,.3,.4); metti(vetro(820,.06),23.68,.18,.4)
metti(voce(1.0,105,72,(450,320),(950,750)),23.9,.40); metti(soffio(.8,False)*.6,23.9,.25)
chiudi(__file__,([0,1.2,1.3,2.2,2.25,15.2,15.3,15.7,15.75,22,22.4,24.6,25],[0,0,.70,.70,0,0,.65,.65,0,0,.55,.55,.9]))
