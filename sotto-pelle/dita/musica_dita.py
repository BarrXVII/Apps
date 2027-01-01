"""Scrocchiarsi le dita: 170 bpm, marimba e sonar; i crac fanno da rullante."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import comuni_musica as m; m.prepara(170,341)
from comuni_musica import *
vuoto=lambda b:b<.5 or (1<=b<1.25) or (2.5<=b<2.75) or (3.5<=b<4) or (5.75<=b<6) or (7.75<=b<8) or (8.625<=b<8.875) or (9.75<=b<10.5) or (11.75<=b<12) or (13.75<=b<14) or (15.625<=b<15.875) or (16.75<=b<17) or (17.375<=b<17.625) or (18.75<=b<19) or (20.75<=b<21) or (22.5<=b<23.25) or b>=24.75
tamburi([51.91,61.74,46.25,69.3],vuoto,piena_da=.5,spezzata=True,sposta=lambda b:2**(-2/12) if 6<=b<10 else 1,basso=(560,1900))
def marimba(fr): t=T(.35); return (np.sin(2*np.pi*fr*t)*np.exp(-t/.11)+.5*np.sin(2*np.pi*fr*3.93*t)*np.exp(-t/.03)+f(rum(t),800,4000)*np.exp(-t/.004)*.3)
for s in range(0,23,2):
    if s==22: continue
    for d,h in ((0,831),(.125,831),(.25,1245),(.5,988),(.625,1109),(.875,831),(1,740),(1.25,1109),(1.375,988),(1.5,831),(1.75,622)):
        if not vuoto(s+d): metti(marimba(h*(.5 if s>=14 else 1)),s+d,.30,(-1)**int(d*8)*.35)
tappeti([(0,3.5,103.8),(4,5.7,123.5),(6,7.7,92.5),(8,9.7,82.4),(10.5,11.7,123.5),(12,13.7,103.8),(14,15.6,92.5),(15.9,16.7,138.6),(17,18.7,92.5),(19,20.7,103.8),(21,22.5,123.5),(23.25,25,51.9)]); tagli([4,6,8,10,12,14,17,19,21])
tocchi([.5,4.625,6.5,8.875,10.5,12.5,14.75,15.9,17.625,19.5,21.5,23.25])
def crac(g=1):
    return [(k*.006+float(r.random())*.004,g*(1-.1*k),float(r.uniform(1200,3600))) for k in range(6)]
def suona(b,g=1):
    for d,a,h in crac(g): t=T(.05); metti(f(rum(t),h*.5,h*1.8)*np.exp(-t/.006)*3+np.sin(2*np.pi*h*t)*np.exp(-t/.008),b+d,a,float(r.uniform(-.4,.4)))
for b in (1.25,1.75,2.25): suona(b,1.1); metti(tonfo(),b,.6)
# ping del sonar
for b in (4,6,7,8,10,12,13,14,15,17,19): t=T(.9); metti(np.sin(2*np.pi*1568*t)*np.exp(-t/.22),b+.02,.13,.3,bus)
metti(soffio(.3),4.45,.6); metti(botto(),4.625,1)
bolle(6.05,90,1.7,.16); liquido(6.02,1.7,.16,120,900)
t=T(.72*BAR); metti(f(rum(t),200,1600)*(t/t[-1])**2,8.1,.4); metti(np.sin(2*np.pi*np.cumsum(160+240*(t/t[-1])**2)/48000)*(t/t[-1])**2,8.1,.22)
t=T(.3); metti(np.sin(2*np.pi*np.cumsum(240+900*np.exp(-t/.03))/48000)*np.exp(-t/.07),8.875,1.1); metti(botto(),8.875,.9)
bolle(10.02,40,.4,.18); suona(10.5,1.6); metti(botto(),10.5,1.2); t=T(.35); metti(np.sin(2*np.pi*np.cumsum(160+500*t/.35)/48000)*np.hanning(len(t)),10.5,.4)
# gettone e ticchettio
metti(vetro(2400,.12),12.42,.5); metti(vetro(3100,.08),12.46,.4)
for k in range(20): metti(vetro(1800,.02),12.52+k*.064,.35,(-1)**k*.4)
metti(vetro(1245,.5),13.8,.35,0,bus)
# stanghette
for k in range(50): t=T(.04); metti(f(rum(t),1800,7000)*np.hanning(len(t)),14.1+1.45*k/50,.55,(-1)**k*.5)
metti(soffio(.35),15.6,.7); metti(botto(),15.875,1.3)
for k,h in enumerate((622,831,1046,1245)): metti(f(saw(h,T(.5))+saw(h*1.003,T(.5)),200,5000)*np.exp(-T(.5)/.25),15.9+k*.06,.14,(-1)**k*.3,bus)
t=T(1.1); metti(f(rum(t),900,5000)*np.hanning(len(t))*(.6+.4*(r.random(len(t))>.4)),15.95,.18)
# trappola
metti(vetro(700,.06),17.6,.4); t=T(.07); metti(f(rum(t),500,5000)*np.exp(-t/.012),17.625,3); metti(tonfo(),17.63,1); t=T(.5); metti(np.sin(2*np.pi*220*t+6*np.sin(2*np.pi*27*t))*np.exp(-t/.14),17.64,.3)
# gatto
metti(voce(.75,620,380,(900,600),(2600,1500)),19.45,.5); t=T(.6); metti(f(rum(t),3000,11000)*np.hanning(len(t)),19.95,.28)
for k in range(5): suona(22.72+k*.055,.9)
suona(23,1.8); metti(tonfo(),23,1); metti(botto(),23.25,1)
chiudi(__file__,([0,.45,.5,5.95,6.1,10.4,10.5,15.6,15.87,22.4,22.55,22.9,23.2,23.3,25],[.4,.4,0,0,.3,.35,0,0,0,0,.7,.7,.5,.05,.65]),400)
