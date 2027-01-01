"""Calmante e alcol: 168 bpm, carillon elegante che perde la carica; respiro, silenzio, sirena."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import comuni_musica as m; m.prepara(168,273)
from comuni_musica import *
vuoto=lambda b:b<.875 or (3.5<=b<4) or (4.9<=b<5) or (5.1<=b<6) or (6.55<=b<7) or (9.4<=b<10) or (11.4<=b<12) or (13.35<=b<14) or (15.2<=b<17) or (18.75<=b<19) or (20.75<=b<21.5) or (22.25<=b<22.5) or b>=23.2
tamburi([43.65,51.91,38.89,46.25],vuoto,piena_da=.875,spezzata=True,sposta=lambda b:2**(-2/12) if 12<=b<15.5 else 1,basso=(480,1700))
campanella([(0,1396.9),(.375,1046.5),(.75,1244.5),(1,1108.7),(1.375,830.6),(1.75,1046.5)],0,8,.9,1.5)
campanella([(0,698.5),(.5,1046.5),(1,830.6),(1.5,622.3)],10,14,.7,2)
tappeti([(0,3.5,87.3),(4,5,69.3),(6,7.8,77.8),(8,9.4,87.3),(10,11.4,69.3),(12,13.3,77.8),(14,15.6,58.3),(19,21,87.3),(21.2,25,43.65)]); tagli([4,6,8,10,12,14,17,19,21])
tocchi([.5,.875,7,8.75,10.625,13.125,14.75,16.25,18,19.5,21.5,22.5])
metti(soffio(.6),0,.5); metti(vetro(2400,.012),1.25,.9); t=T(1.0*BAR); metti(np.sin(2*np.pi*np.cumsum(300-170*t/t[-1])/48000)*(1-t/t[-1]),1.27,.22)
# martelli
for q,g_ in ((4.5,1.1),(5,1.6)): metti(soffio(.22),q-.12,.5); metti(botto(),q,g_); metti(vetro(150,.05),q,.8)
t=T(.8*BAR); metti(np.tanh(np.sin(2*np.pi*np.cumsum(360*np.exp(-t*3)+24)/48000)*3)*np.exp(-t/.5),5.02,.26)
# tabellone
for k in range(4): metti(vetro(740,.05),6.02+k*.09,.5)
for k in range(14): metti(vetro([880,988,1175][k%3],.02),6.55+k*.032,.35)
t=T(.5); metti(np.tanh(np.sin(2*np.pi*116*t)*5)*np.minimum(1,(.5-t)*12),7,.16)
# robot: ingranaggi che rallentano
b=8.03; d=.045
while b<9.5: metti(vetro(1500,.006),b,.55,-.3); metti(vetro(900,.008),b+d*.5,.35,.3); b+=d; d*=1.085
t=T(1.4*BAR); metti(np.sin(2*np.pi*np.cumsum(620*np.maximum(.12,1-t/t[-1]))/48000)*(.5+.5*np.sin(2*np.pi*np.cumsum(18*np.maximum(.08,1-t/t[-1]))/48000)),8.05,.10)
metti(f(rum(T(.4)),1500,6000)*np.exp(-T(.4)/.12),9.4,.5)
# foto
for q in (.35,.6,.85,1.05,1.2,1.35): metti(f(rum(T(.05)),1200,8000)*np.exp(-T(.05)/.012),10+q,1.2); metti(f(rum(T(.05)),800,5000)*np.exp(-T(.05)/.012),10+q+.05,.9)
# trottola
t=T(1.35*BAR); metti(f(rum(t),300,1800)*(.5+.5*np.sin(2*np.pi*np.cumsum(13-7*t/t[-1])/48000)),12.02,.35)
for k in range(9): metti(vetro(260-10*k,.04),13.35+.055*k*(1+.06*k),.7*.85**k,-.2)
metti(tonfo(),13.36,1)
# mulino: cigolio e respiro sempre piu' lenti
b=14.05; d=.11
while b<15.8: t=T(min(.12,d*BAR*.6)); metti(np.sin(2*np.pi*np.cumsum(520+160*np.sin(np.pi*t/t[-1]))/48000)*np.sin(np.pi*t/t[-1]),b,.14,.3); b+=d; d*=1.22
for b0,d in ((14.05,.28),(14.5,.38),(15.1,.5)):
    t=T(d*BAR); metti(f(rum(t),350,1800)*np.sin(np.pi*t/t[-1])**2,b0,.9); t=T(d*BAR*.9); metti(f(rum(t),200,1100)*np.sin(np.pi*t/t[-1])**2,b0+d*.5,.7)
metti(vetro(2400,.012),15.875,.9); metti(botto(),15.875,.9); metti(f(rum(T(.9*BAR)),150,700),16.0,.06)
# sirena
t=T(1.9*BAR); q=np.where((t*2.2)%1<.5,440,587.3); metti(f(np.tanh(np.sin(2*np.pi*np.cumsum(q)/48000)*2.2),300,2600)*np.minimum(1,t*3)*np.minimum(1,(t[-1]-t)*6),17.02,.13)
metti(f(rum(T(1.7*BAR)),80,500),17.05,.20)
# salvagente
metti(soffio(.35),19.15,.6); metti(f(rum(T(.5)),300,5000)*np.exp(-T(.5)/.16),19.5,1.5); liquido(19.5,1.2,.25,120,1200); bolle(19.55,40,.8,.12)
# due scatti d'interruttore
for q,g_ in ((22.5,1),(23.25,1.5)): metti(vetro(2400,.012),q,1); metti(botto(),q,g_*.7)
metti(cade(1.0,220,35),23.27,.4)
chiudi(__file__,([0,1.25,1.4,3.5,4,9.2,9.5,11.5,12,15.2,15.5,17,17.1,21,22.5,22.6,23.25,23.35,25],[0,0,.35,.45,0,.35,.6,.6,.2,.6,.3,.3,0,.1,.1,.5,.5,.9,.95]),300)
