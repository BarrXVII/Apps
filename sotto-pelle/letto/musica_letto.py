"""Telefono a letto: 168 bpm; un 'ding' da notifica fa da campanella, tutto tace quando il telefono e' giu'."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import comuni_musica as m; m.prepara(168,91)
from comuni_musica import *
vuoto=lambda b:(1.3<=b<2) or (3.5<=b<4) or (7.75<=b<8) or (9.5<=b<9.75) or (12.75<=b<13) or (16.75<=b<17) or (18.75<=b<19) or (20.5<=b<21) or (21.9<=b<23.5) or b>=24.75
tamburi([43.65,43.65,34.65,51.91],vuoto,spezzata=False,sposta=lambda b:2**(3/12) if 6<=b<9 or 17<=b<19 else 1,basso=(380,1400))
campanella([(0,698.5),(.125,1046.5),(.375,830.6),(.5,698.5),(.75,622.3),(1,554.4),(1.125,830.6),(1.375,698.5),(1.625,1046.5),(1.75,932.3)],4,20,.95,3.1)
tappeti([(0,4,87.3),(9,11,69.3),(13,15,87.3),(17,19,77.8),(21,21.9,87.3)]); tagli([4,6,9,11,13,15,17,19,21])
tocchi([.375,4.5,6.75,8.25,9.75,11.875,14,15.95,17.95,20,21.9,23.75])
def ding(b,g=.2,p=0): metti(vetro(1318,.22),b,g,p,bus); metti(vetro(1976,.18),b+.03,g*.8,p,bus)
for b in (.05,.75,2.4,3.0): ding(b)
# scorrimento: un fruscio ogni quarto
for k in range(24): b=k*.25 if k<16 else 4+(k-16)*.25; metti(f(rum(T(.09)),1800,8000)*np.exp(-((T(.09)-.03)/.02)**2),b,.30,(-1)**k*.2)
metti(voce(.8,210,130,(650,350),(1200,800)),1.35,.45); metti(soffio(.6*BAR),3.35,.5)
# slot: leva, rulli, tre arresti, monete
metti(f(rum(T(.18)),400,3000)*(np.sin(2*np.pi*38*T(.18))>0),6.08,.4); metti(tonfo(),6.375,.7)
for k in range(44): b=6.4+k*.0365; metti(vetro(700+90*(k%4),.018),b,.13 if b<8 else 0,(k%3-1)*.4)
for b,q in ((7.25,523),(7.5,659),(8.0,784)): metti(tonfo(),b,.8); metti(vetro(q,.3),b,.4,0,bus)
metti(botto(),8,.9); r=np.random.default_rng(5)
for k in range(70): metti(vetro(float(r.uniform(2200,4600)),.05),8.02+float(r.uniform(0,.85)),.11,float(r.uniform(-.7,.7)))
for k in range(12): metti(vetro([1047,1319,1568,2093][k%4],.12),8+k*.0625,.18,(-1)**k*.4,bus)
# peso
metti(cade(1500,120,.42),9.5,.3); metti(botto(),9.75,1.3); metti(tonfo(),9.75,1); metti(vetro(130,.6),9.75,.4)
for b in (10.0,10.25,10.5,10.7): metti(f(rum(T(.05)),900,4000)*np.exp(-T(.05)/.008),b,.6)
# notte veloce: ticchettio che accelera, alba
b=11.05
while b<12.7: metti(vetro(1700,.012),b,.22,.3*(-1)**int(b*40)); b+=.13-.05*(b-11)
t=T(1.5*BAR); metti(f(saw(174.6,t)+saw(220,t)+saw(261.6,t),200,2600)*(t/t[-1])**1.5,11.3,.09,0,bus)
# pecore: cancello, belati
metti(botto(),13.5,.8); metti(vetro(150,.35),13.5,.5)
for b,h,p in ((13.05,430,-.2),(13.75,390,-.4),(14.1,470,.2),(14.5,360,-.1)): t=T(.42); y=voce(.42,h,h*.86,(600,640),(1700,1600)); metti(y,b,.34,p)
# sega
t=T(1.15*BAR); v=1+.10*np.sin(2*np.pi*9*t); metti((f(np.tanh(2*saw(520,t))*v,600,6000)*.5+f(rum(t),2500)*.4)*np.minimum(t/.05,1)*np.minimum(1,(t[-1]-t)/.03),15.35,.26); metti(botto(),16.5,.9); metti(f(rum(T(.2)),300,2500)*np.exp(-T(.2)/.04),16.5,.8)
# occhi che si aprono
for k in range(16): b=17.12+(0 if k==0 else .23+(k//2)*.09); metti(np.sin(2*np.pi*(300+40*k)*T(.09)*(1+4*T(.09)))*np.exp(-T(.09)/.03),b,.30,(-1)**k*.5)
# mare e abboccata
bolle(19.05,60,1.8,.16); liquido(19.0,1.0,.22,120,1200); morso=f(rum(T(.10)),400,4000)*np.exp(-T(.10)/.02); metti(morso,20,1); metti(botto(),20,.9); liquido(20,.6,.5,200,5000)
for k in range(26): metti(vetro(2400,.008),20.15+k*.03,.25,.2)
# telefono giu', respiro, poi torna
metti(tonfo(),22.2,.8); metti(soffio(.5*BAR)[::-1]*.5,22.3,.3); ding(23.12,.34); ding(23.3,.34); metti(soffio(.25*BAR),23.25,.4); ding(24.8,.22)
chiudi(__file__,([0,1.3,1.35,2,2.05,3.5,20.4,20.6,21,21.85,21.95,23.45,23.5,24.7,25],[0,0,.65,.65,0,0,0,.6,0,0,.80,.80,0,0,.6]))
