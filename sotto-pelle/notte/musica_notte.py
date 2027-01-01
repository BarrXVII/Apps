"""Una notte in bianco: 176 bpm, arpeggio da sala giochi; abbaio, tritacarta, bidone, semaforo, ninna nanna."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import comuni_musica as m; m.prepara(176,327)
from comuni_musica import *
vuoto=lambda b:b<.5 or (1.5<=b<1.9) or (3.5<=b<4) or (5.75<=b<6) or (7.75<=b<8) or (9.6<=b<10.25) or (11.75<=b<12) or (13.75<=b<14) or (15.625<=b<16) or (16.75<=b<17) or (17.6<=b<17.75) or (18.75<=b<21) or (22.9<=b<23.25) or b>=24.5
tamburi([55,65.41,49,58.27],vuoto,piena_da=.5,spezzata=True,sposta=lambda b:2**(2/12) if 4<=b<8 else 1,basso=(560,2000))
campanella([(0,880),(.125,1318.5),(.25,1760),(.5,1046.5),(.625,1568),(.75,2093),(1,784),(1.125,1174.7),(1.25,1568),(1.5,932.3),(1.75,1396.9)],0,14,.8,1.6)
campanella([(0,1760),(.5,1318.5),(1,1046.5),(1.25,1174.7),(1.5,1318.5)],14,18,.7,1.2)
tappeti([(0,1.5,110),(1.9,3.5,110),(4,5.7,130.8),(6,7.7,98),(8,9.6,116.5),(10,11.7,110),(12,13.7,87.3),(14,15.8,82.4),(17,18.7,98),(21,22.9,110),(23.25,25,55)]); tagli([4,6,8,10,12,14,17,19,21])
tocchi([.5,1.9,4.5,6.625,8.625,10.5,12.625,14.5,15.9,17.75,21.5,23.25])
# sbadiglio, scatto
metti(voce(.8,260,150,(500,800),(1300,900)),1.0,.35); metti(botto(),1.9,1); metti(voce(.25,420,700,(700,900),(1700,2200)),1.9,.35)
def bip(fr,d=.06): t=T(d); return np.sign(np.sin(2*np.pi*fr*t))*np.exp(-t/(d*.6))
# mattoncini
for k in range(24): metti(bip(330*2**((k%8)/12)),4.1+k*1.6/24,.13,(-1)**k*.4); metti(tonfo(),4.2+k*1.6/24,.18)
for k in range(4): metti(bip(880 if k%2 else 660,.1),5.55+k*.08,.22)
# monociclo
t=T(1.7*BAR); metti(f(np.sin(2*np.pi*np.cumsum(620+260*np.sin(2*np.pi*.75*t/BAR*1.33))/48000)*(.5+.5*np.sin(2*np.pi*11*t)),300,3000),6.05,.14)
for k in range(8): metti(vetro(2600,.03),6.05+k*.22,.25,(-1)**k*.6)
# finestre
for k in range(30): metti(f(rum(T(.03)),1500,8000)*np.exp(-T(.03)/.006),8.35+1.25*k/30,.7,float(r.uniform(-.8,.8)))
metti(cade(420,40,1.1),9.35,.5)
# cane
def bau(): return np.tanh((voce(.19,210,120,(650,420),(1500,1000))+f(rum(T(.19)),400,2500)*np.exp(-T(.19)/.06)*.25)*2.2)
for k in range(7): metti(bau(),10.22+k*.25,.50,(-1)**k*.15)
# tritacarta
t=T(1.5*BAR); metti(f(np.tanh(saw(118,t)*3)*(.6+.4*np.sin(2*np.pi*29*t)),120,3200)*np.minimum(1,(t[-1]-t)/.15),12.2,.20); metti(f(rum(t),2500,9000)*(.5+.5*np.sin(2*np.pi*29*t)),12.25,.16)
# bidone
for k in range(16): metti(vetro(float(r.uniform(260,520)),.07),14.3+1.5*(k/16)**.7,.16+.015*k,float(r.uniform(-.4,.4)))
metti(botto(),15.875,1.3); metti(vetro(310,.7),15.88,.6); cocci(15.95,26,.10,.8); metti(tonfo(),16.45,.8); metti(vetro(380,.25),16.6,.4,.5); metti(vetro(400,.2),16.72,.3,.5)
for k in range(5): t=T(.3); metti(f(saw(190+20*k,t),200,2200)*np.hanning(len(t)),14.2+k*.33,.10,(-1)**k*.8)
# semaforo e frenata
metti(bip(988,.12),17.05,.2); metti(bip(740,.12),17.35,.2); t=T(.42); metti(f(np.sin(2*np.pi*np.cumsum(1700-500*t/.42+120*np.sin(2*np.pi*40*t))/48000)+rum(t)*.3,700,4500)*np.hanning(len(t)),17.5,.22); metti(botto(),17.75,1)
# ninna nanna
for k,h in enumerate((1046.5,1046.5,1318.5,1046.5,1046.5,1318.5,1046.5,1318.5,1760,1661.2,1480,1480,1318.5)): metti(vetro(h*.75,.45),19.1+k*.135,.24,float(np.sin(k))*.4,bus)
for k in range(2): metti(voce(.7,95,80,(350,250),(900,700)),19.5+k*.7,.35)
metti(botto(),23.25,1.1); metti(voce(1.1,170,70,(450,300),(1100,700)),23.6,.30); metti(tonfo(),24.55,.9)
chiudi(__file__,([0,.45,.5,1.0,1.5,1.87,1.9,9.3,9.6,10.2,10.25,15.6,15.87,18.8,19,20.9,21,22.9,23.2,23.3,25],[.4,.4,0,0,.8,.85,0,0,.8,.8,0,0,0,0,0,0,0,.5,.5,.2,.85]),320)
