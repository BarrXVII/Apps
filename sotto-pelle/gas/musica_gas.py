"""Gas dei palloncini: 174 bpm, giostra allegra che si scorda; risate, scoppi, corto circuito."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import comuni_musica as m; m.prepara(174,251)
from comuni_musica import *
vuoto=lambda b:b<.5 or (3.5<=b<4) or (7.75<=b<8) or (9.15<=b<10) or (10.85<=b<11.25) or (13.4<=b<14) or (15.7<=b<15.875) or (16.75<=b<17) or (18.75<=b<19) or (20.75<=b<21) or (22.85<=b<23.25) or b>=24.75
tamburi([51.91,46.25,41.2,61.74],vuoto,piena_da=.5,spezzata=True,sposta=lambda b:2**(2/12) if 10<=b<14 else 1,basso=(520,1800))
campanella([(0,1661.2),(.25,2093),(.5,2489),(.75,2093),(1,1864.7),(1.25,2217.5),(1.5,1661.2),(1.75,1244.5)],4,14,1.0,1.5)
tappeti([(0,1.2,103.8),(4,6,77.8),(8,9.1,103.8),(12,13.4,92.5),(14,15.7,77.8),(19,21,92.5),(21,22.8,103.8)]); tagli([4,6,8,10,12,14,17,19,21])
tocchi([.5,4.5,6.5,8.5,11,12.5,14.625,16.125,17.625,19.5,21.25,23.25])
def ridi(b0,b1,f0=250,g=.24):
    b=b0;k=0
    while b<b1: h=f0*(1.25-.05*(k%6)); metti(voce(.085,h,h*.85,(750,680),(1250,1150)),b,g,(-1)**k*.15); b+=.085; k+=1
ridi(.5,3.3); ridi(21.1,22.8,235,.28)
metti(soffio(.5),0,.6); metti(f(rum(T(1.3)),1500,7000)*np.sin(np.pi*T(1.3)/1.3)**.5,1.3,.25); t=T(1.6); metti(np.sin(2*np.pi*np.cumsum(260+420*t/1.6+14*np.sin(2*np.pi*6*t))/48000)*np.minimum(1,(1.6-t)/.1),1.5,.10)
# gelo, boccia, torta
metti(f(rum(T(1.8*BAR)),3000,11000)*np.minimum(1,T(1.8*BAR)*3),4.02,.20); cocci(4.1,45,.05,1.6); metti(vetro(2637,1.0),4.5,.14,0,bus)
bolle(6.05,90,1.7,.16); liquido(6.05,1.6,.20,300,1800); t=T(.7*BAR); metti(np.sin(2*np.pi*np.cumsum(420-180*t/t[-1])/48000)*np.maximum(0,np.sin(2*np.pi*7*t)),7.0,.12)
for k,h in enumerate((1046.5,1046.5,1174.7,1046.5,1396.9,1318.5)): metti(vetro(h,.35),8+[0,.19,.25,.5,.75,1][k],.26,(-1)**k*.3,bus)
metti(soffio(.25,False),9.15,.8); metti(vetro(300,.05),9.16,.4)
# torre
for k in range(3): metti(vetro(420,.03),10.2+k*.18,.6)
for k in range(8): metti(vetro(180+20*(k%3),.02),10.35+k*.08,.3)
for k in range(34): metti(vetro(float(r.uniform(280,760)),.03),11.1+float(r.random())**1.4*.7,.5,float(r.uniform(-.7,.7)))
metti(botto(),11.28,1.1)
# pila: cinque tacche che si spengono
for k in range(5): metti(vetro([1046.5,880,784,659,523][k],.14),12.15+.25*(k+1),.45,0,bus)
metti(cade(.6,420,60),13.4,.3)
# filo
metti(f(saw(50,T(1.6*BAR)),40,1200)*np.minimum(1,T(1.6*BAR)*2),14.02,.10)
for k in range(70): metti(f(rum(T(.02)),1500,9000),14.35+float(r.random())**.8*1.4,.6,float(r.uniform(-.6,.6)))
for k in range(14): d=float(r.uniform(.04,.12)); metti(np.tanh(saw(100,T(d))*4)*(r.random(int(d*48000)+2)[:len(T(d))]>.3),14.95+k*.062,.13,float(r.uniform(-.5,.5)))
metti(botto(),15.875,1.6); metti(np.tanh(saw(50,T(.9))*6+rum(T(.9)))*np.exp(-T(.9)/.28),15.875,.26); cocci(15.9,50,.08,.8)
# formiche, pioggia
for k in range(190): metti(f(rum(T(.006)),2500,9000),17.02+float(r.random())*1.75,.40*(.3+.7*r.random()),float(r.uniform(-.9,.9)))
metti(f(rum(T(1.9*BAR)),1200,9000),19.02,.20); 
for k in range(60): metti(vetro(float(r.uniform(700,2200)),.012),19.05+float(r.random())*1.75,.16,float(r.uniform(-.7,.7)))
# palloncini che scoppiano
for k in range(9): b=21.5+k*.19; metti(botto(),b,.45,(-1)**k*.5); metti(f(rum(T(.05)),800,9000)*np.exp(-T(.05)/.012),b,1.2,(-1)**k*.5)
metti(botto(),23.25,1); metti(np.sin(2*np.pi*3100*T(1.3*BAR))*np.exp(-T(1.3*BAR)/.9),23.27,.025)
chiudi(__file__,([0,.45,.5,20.95,21.05,22.8,22.9,23.24,23.25,25],[.4,.4,0,0,.1,.1,.7,.7,0,0]),300)
