"""Peperoncino: 172 bpm, tromba da allarme nel motivo, silenzio al morso ed esplosione a 2.25."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import comuni_musica as m; m.prepara(172,61)
from comuni_musica import *
vuoto=lambda b:(1.5<=b<2.25) or (3.5<=b<4) or (5.75<=b<6) or (11<=b<11.25) or (12.75<=b<13.25) or (16.75<=b<17) or (18<=b<18.25) or b>=24.75
tamburi([43.65,43.65,51.91,48.99],vuoto,sposta=lambda b:2**(2/12) if 14<=b<21 else 1,spezzata=False)
campanella([(0,349.2),(.125,370),(.25,349.2),(.5,415.3),(.625,349.2),(.875,277.2),(1,349.2),(1.125,370),(1.25,440),(1.5,415.3),(1.75,370)],4,21,1.05,2.4)
tappeti([(0,1.5,87.3),(12.75,14,87.3),(19,21,103.8),(21,25,87.3)]); tagli([4,6,8,10,12,14,17,19,21])
tocchi([.5,4.5,6.5,8.5,8.875,10.75,14.5,15.7,15.95,16.2,17.1,18.3,20,21.625,23.125])
# morso, silenzio, fiammata
for b in (1.5,2.92): metti(f(rum(T(.09)),900,6000)*np.exp(-T(.09)/.02),b,.75); metti(vetro(700,.02),b,.4)
for k in range(4): metti(f(rum(T(.05)),700,4000)*np.exp(-T(.05)/.012),1.58+k*.06,.30,(-1)**k*.3)
t=T(.7*BAR); metti(np.sin(2*np.pi*2300*t)*np.linspace(0,1,len(t))**2*.5,1.58,.10); metti(cade(500,1500,.5),1.85,.10)
metti(botto(),2.25,1.1); metti(voce(1.7,250,190,(780,700),(1300,1150)),2.25,.42); t=T(1.7*BAR); metti(f(rum(t),250,4500)*np.minimum(t/.02,1)*(.6+.4*np.sin(2*np.pi*13*t))*(1-t/t[-1])**.4,2.25,.22); metti(soffio(.6*BAR),3.35,.5)
# sfrigolio sulla lingua
t=T(1.5*BAR); metti(f(rum(t),3000,12000)*(r.random(len(t))>.985)*1.0,6.5,1.3); metti(f(rum(t),2500,9000)*.5*np.minimum(t/.05,1),6.5,.12); metti(botto(),6.5,.6)
# campanello antincendio e sirena
t=T(1.72*BAR); g=(np.sin(2*np.pi*15.9*t)>0); y=sum(a*np.sin(2*np.pi*q*t) for q,a in ((1870,1),(2510,.7),(3990,.5),(5230,.3))); e=np.maximum.accumulate(np.where(np.diff(g.astype(int),prepend=0)>0,np.arange(len(t)),0)); metti(y*np.exp(-(np.arange(len(t))-e)/SR/.03)*np.minimum(1,(t[-1]-t)/.1),8.25,.10); metti(tonfo(),8.25,.8)
# termometro: sale e scoppia
t=T(1.2*BAR); metti(np.sin(2*np.pi*np.cumsum(260*4**(t/t[-1])*(1+.012*np.sin(2*np.pi*11*t)))/SR),10.05,.13); metti(botto(),11.25,1.1); cocci(11.25,110,.17,.6)
# fiamme spente: strappo, poi cartoni che cadono
t=T(.7*BAR); metti(f(rum(t),120,1800)*(.7+.3*np.sin(2*np.pi*9*t)),12.02,.35); metti(cade(900,120,.3),12.75,.3)
for k in range(5): b=12.75+.10+(k%5)*.10+.20; metti(tonfo(),b,.40); metti(f(rum(T(.1)),300,2500)*np.exp(-T(.1)/.02),b,.45,(-1)**k*.5)
# idrante
for k in range(5): metti(vetro(420+60*k,.05),14.05+k*.09,.3)
metti(botto(),14.5,1.0); metti(vetro(530,.3),14.5,.4); liquido(14.5,2.4,.34,250,7000); bolle(14.7,40,2,.12)
# acqua, poi latte
liquido(17.02,.40,.22,500,5000); bolle(17.1,26,.8,.2,250,700); metti(tonfo(),18.05,.7); liquido(18.0,.6,.24,180,1800); bolle(18.1,20,.7,.2,110,260); metti(vetro(1568,.5),18.3,.16,0,bus)
# pignatta
for q,b in enumerate((19.25,19.5,19.75)): metti(soffio(.10),b-.07,.3); metti(tonfo(),b,.9); metti(f(rum(T(.12)),500,3500)*np.exp(-T(.12)/.03),b,.5)
metti(botto(),20,1.2); cocci(20,90,.10,.9)
for k in range(28): metti(vetro([1047,1175,1319,1568,1760,2093][k%6],.16),20.02+k*.034,.11,(-1)**k*.6,bus)
metti(voce(.8,170,120,(500,420),(1100,900)),21.15,.30); metti(voce(.35,200,230,(480,420),(1700,1800)),22.75,.25)
chiudi(__file__,([0,1.5,2.24,2.25,21,21.05,24,25],[.70,.70,.9,0,0,.45,.45,.7]))
