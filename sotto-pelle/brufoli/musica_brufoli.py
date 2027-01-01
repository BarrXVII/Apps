"""Schiacciare un brufolo: 174 bpm, basso viscido; schizzi, vespe, meteora, tuono."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import comuni_musica as m; m.prepara(174,353)
from comuni_musica import *
vuoto=lambda b:b<.5 or (1.375<=b<1.75) or (3.5<=b<4) or (5.75<=b<6) or (7.75<=b<8) or (8.375<=b<8.5) or (9.75<=b<10) or (11.75<=b<12) or (12.375<=b<12.5) or (13.75<=b<14) or (15.25<=b<16) or (16.75<=b<17) or (17.5<=b<17.625) or (18.75<=b<19) or (20.75<=b<21) or (22.75<=b<23.25) or b>=24.75
tamburi([46.25,55,43.65,61.74],vuoto,piena_da=.5,spezzata=True,sposta=lambda b:2**(1/12) if 10<=b<14 else 1,basso=(480,2300))
# basso viscido
for s in range(0,23):
    for d,h in ((0,1),(.375,1.5),(.625,1.19),(.875,2)):
        if vuoto(s+d): continue
        t=T(.16); x=np.tanh(saw(92.5*h,t)*3); k=t/.16; metti((f(x,200,700)*(1-k)+f(x,700,2600)*k)*np.hanning(len(t)),s+d,.22,(-1)**s*.3)
campanella([(0,1480),(.25,1568),(.5,1174.7),(1,1480),(1.25,1864.7),(1.5,1568)],4,14,.8,1.3)
campanella([(0,740),(.5,932.3),(1,783.9),(1.5,698.5)],17,21,.7,1.8)
tappeti([(0,1.4,92.5),(1.75,3.5,92.5),(4,5.7,110),(6,7.7,87.3),(8,9.7,98),(10,11.7,82.4),(12,13.7,98),(14,15.8,69.3),(17,18.7,92.5),(19,20.7,123.5),(21,22.7,92.5),(23.25,25,46.25)]); tagli([4,6,8,10,12,14,17,19,21])
tocchi([.5,1.75,4.5,6.5,8.5,10.5,12.5,14.5,15.95,17.625,19.625,21.5,23.25])
def splat(g=1,d=.3): t=T(d); return (f(rum(t),250,2600)*np.exp(-t/.05)*1.2+np.sin(2*np.pi*np.cumsum(520*np.exp(-t/.04)+90)/48000)*np.exp(-t/.09))*g
t=T(.72*BAR); metti(f(np.tanh(np.sin(2*np.pi*np.cumsum(190+520*(t/t[-1])**2+30*np.sin(2*np.pi*17*t))/48000)*3),250,3500)*(t/t[-1])**1.5,1.0,.22)
metti(splat(),1.75,1.6); metti(botto(),1.75,.9)
for k in range(7): metti(splat(.3,.12),1.82+.3*r.random(),1,float(r.uniform(-.8,.8)))
# vulcano
t=T(1.9*BAR); metti(f(rum(t),30,220)*(.3+.9*t/t[-1]),4.03,.9); metti(f(rum(t),1500,7000)*(t/t[-1])**2,4.03,.22)
for k in range(8): metti(vetro(330,.03),4.1+k*.22,.3)
# lampada
bolle(6.05,44,1.7,.30,90,260); liquido(6.02,1.7,.12,80,500)
# pressa
t=T(.45*BAR); metti(f(np.tanh(saw(70,t)*3),80,1500)*np.minimum(t/.05,1),8.03,.3); metti(botto(),8.5,1.1); metti(splat(1,.6),8.5,1.6); liquido(8.55,1.1,.28,250,1900)
# talpa
t=T(1.65*BAR); metti(f(rum(t),150,1400)*(.5+.5*np.sign(np.sin(2*np.pi*13*t))),10.08,.55)
for k in range(12): metti(vetro(float(r.uniform(900,1600)),.03),10.15+k*.135,.25,(-1)**k*.4)
# vespe
t=T(1.5*BAR); w=sum(saw(h,t+.01*np.sin(2*np.pi*q*t)/h*9) for h,q in ((196,3.1),(208,4.3),(221,2.3),(247,5.1))); metti(f(w,300,5000)*(.45+.55*np.sin(2*np.pi*1.7*t)**2)*np.minimum(1,(t[-1]-t)/.1),12.45,.20,.3); metti(f(w[::-1],300,4000)*np.minimum(t/.1,1),12.5,.12,-.5); metti(tonfo(),12.5,1)
# meteora
t=T(1.0*BAR); metti(f(np.sin(2*np.pi*np.cumsum(1500-1150*t/t[-1])/48000)*.4+rum(t)*.5*(t/t[-1]),150,6000)*(t/t[-1]),14.87,.55); metti(botto(),15.875,1.6); metti(tonfo(),15.9,1.2); t=T(1.6); metti(f(rum(t),40,400)*np.exp(-t/.5),15.9,1.4)
for k in range(26): metti(vetro(float(r.uniform(300,900)),.03),16.0+.8*r.random(),.14,float(r.uniform(-.9,.9)))
# tuono e pioggia
for b in (17.625,18.25): t=T(1.5); metti(f(rum(t),60,2400)*np.exp(-t/.35)*(1+.6*np.sin(2*np.pi*11*t)),b,1.3); metti(f(rum(T(.1)),2000,12000)*np.exp(-T(.1)/.02),b,1)
t=T(1.7*BAR); metti(f(rum(t),2500,10000)*np.hanning(len(t)),17.05,.10)
# cerotto
metti(soffio(.3),19.4,.5); t=T(.12); metti(f(rum(t),300,3000)*np.exp(-t/.025),19.625,2)
for k,h in enumerate((740,932.3,1108.7,1480)): metti(vetro(h,.5),19.68+k*.07,.24,(-1)**k*.4,bus)
t=T(.3*BAR); metti(f(np.tanh(np.sin(2*np.pi*np.cumsum(120+500*(t/t[-1])**2)/48000)*3),100,2500)*np.hanning(len(t)),22.9,.5); metti(splat(),23.25,1.3); metti(botto(),23.25,1.1)
chiudi(__file__,([0,.45,.5,1.3,1.4,1.72,1.75,15.2,15.87,15.95,16.6,17,17.05,22.7,22.8,23.2,23.3,25],[.4,.4,0,0,.5,.6,0,0,.1,.5,.5,0,0,0,.7,.5,.1,.7]),340)
