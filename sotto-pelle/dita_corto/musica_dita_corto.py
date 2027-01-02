"""Dita, versione corta: 176 bpm, parte subito a pieno ritmo; l'ultima battuta riporta alla prima."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import comuni_musica as m; m.prepara(176,347,13)
from comuni_musica import *
vuoto=lambda b:b<.25 or (1<=b<1.25) or (1.75<=b<2) or (2.625<=b<2.875) or (3.75<=b<4.5) or (5.75<=b<6) or (7.625<=b<7.875) or (8.75<=b<9) or (9.25<=b<9.5) or (10.75<=b<11) or (11.75<=b<12)
tamburi([51.91,61.74,46.25,69.3],vuoto,piena_da=.25,spezzata=True,basso=(560,1900))
def marimba(fr): t=T(.35); return (np.sin(2*np.pi*fr*t)*np.exp(-t/.11)+.5*np.sin(2*np.pi*fr*3.93*t)*np.exp(-t/.03)+f(rum(t),800,4000)*np.exp(-t/.004)*.3)
for s in range(0,13,2):
    for d,h in ((0,831),(.125,831),(.25,1245),(.5,988),(.625,1109),(.875,831),(1,740),(1.25,1109),(1.375,988),(1.5,831),(1.75,622)):
        if s+d<12.95 and not vuoto(s+d): metti(marimba(h),s+d,.30,(-1)**int(d*8)*.35)
tappeti([(0,1.7,103.8),(2,3.7,82.4),(4.5,5.7,123.5),(6,7.6,92.5),(7.9,8.7,138.6),(9,10.7,103.8),(11,13,103.8)]); tagli([2,4,6,9,11])
tocchi([.25,.75,1.25,2.875,4.5,6.625,7.875,9.5,11.25,12])
def suona(b,g=1):
    for k in range(6): t=T(.05); h=float(r.uniform(1200,3600)); metti(f(rum(t),h*.5,h*1.8)*np.exp(-t/.006)*3+np.sin(2*np.pi*h*t)*np.exp(-t/.008),b+k*.006+float(r.random())*.004,g*(1-.1*k),float(r.uniform(-.4,.4)))
for b,g in ((.25,1.3),(.75,1.3),(1.25,1.7)): suona(b,g); metti(tonfo(),b,.6)
t=T(.72*BAR); metti(f(rum(t),200,1600)*(t/t[-1])**2,2.1,.4); metti(np.sin(2*np.pi*np.cumsum(160+240*(t/t[-1])**2)/SR)*(t/t[-1])**2,2.1,.22)
t=T(.3); metti(np.sin(2*np.pi*np.cumsum(240+900*np.exp(-t/.03))/SR)*np.exp(-t/.07),2.875,1.1); metti(botto(),2.875,.9)
bolle(4.02,40,.4,.18); suona(4.5,1.6); metti(botto(),4.5,1.2); t=T(.35); metti(np.sin(2*np.pi*np.cumsum(160+500*t/.35)/SR)*np.hanning(len(t)),4.5,.4)
for k in range(50): t=T(.04); metti(f(rum(t),1800,7000)*np.hanning(len(t)),6.1+1.45*k/50,.55,(-1)**k*.5)
metti(soffio(.35),7.6,.7); metti(botto(),7.875,1.3)
for k,h in enumerate((622,831,1046,1245)): metti(f(saw(h,T(.5))+saw(h*1.003,T(.5)),200,5000)*np.exp(-T(.5)/.25),7.9+k*.06,.14,(-1)**k*.3,bus)
metti(voce(.75,620,380,(900,600),(2600,1500)),9.45,.5); t=T(.6); metti(f(rum(t),3000,11000)*np.hanning(len(t)),9.95,.28)
suona(12,1.8); metti(tonfo(),12,1); metti(botto(),12,1)
metti(soffio(.35),12.74,.5)
chiudi(__file__,None)
