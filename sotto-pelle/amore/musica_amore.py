"""Innamorarsi: 172 bpm, accordi dolci e batteria feroce; pianoforte che cade, disco che salta, faro in tempesta."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import comuni_musica as m; m.prepara(172,239)
from comuni_musica import *
vuoto=lambda b:b<1.25 or (3.5<=b<4) or (7.75<=b<8) or (12.6<=b<12.875) or (13.75<=b<15.875) or (16.75<=b<17) or (18.75<=b<19) or (20.75<=b<21) or (22.9<=b<23.875) or b>=24.75
tamburi([46.25,55.0,41.2,48.99],vuoto,piena_da=1.25,spezzata=True,sposta=lambda b:2**(3/12) if 8<=b<12 else 1,basso=(460,1600))
campanella([(0,1108.7),(.1875,1318.5),(.375,1661.2),(.5,1480),(.75,1318.5),(1,1108.7),(1.1875,987.8),(1.375,1318.5),(1.5,1661.2),(1.75,1975.5)],4,14,1.0,1.8)
tappeti([(0,1.2,92.5),(1.7,3.4,110),(4,6,92.5),(8,10,110),(14,15.8,92.5),(17,19,82.4),(19.5,21,110),(21,22.8,92.5)]); tagli([4,6,8,10,12,14,17,19,21])
tocchi([.375,4.5,6.5,8.875,10.875,12.9,17.5,18,19.5,20,21.5])
# freccia
metti(soffio(.3*BAR),.95,.8,-.6); metti(botto(),1.25,1); metti(vetro(220,.12),1.25,.5); t=T(.5); metti(np.sin(2*np.pi*95*t+6*np.sin(2*np.pi*27*t))*np.exp(-t/.14),1.26,.35); metti(voce(.4,300,520,(700,850),(1500,1800)),1.27,.26)
for k,h in enumerate((1108.7,1318.5,1661.2,2217.5)): metti(vetro(h,.5),1.72+k*.06,.20,(-1)**k*.5,bus)
def msg(b,g=.30): metti(vetro(1244.5,.12),b,g,.2,bus); metti(vetro(1661.2,.16),b+.05,g,.2,bus)
msg(1.3); 
for b in (2.2,2.35,2.5,6.05,14.05,21.05): metti(vetro(700,.01),b,.25)
# scanner
for k in range(16): metti(f(saw(165 if k%8<4 else 220,T(.05)),100,2500)*.9,4+k/8,.16)
metti(f(rum(T(1.9*BAR)),100,700),4.02,.18)
# flipper
for k in range(16): b=6+k/8; metti(vetro([1480,1976,2349,1760][k%4],.16),b,.30,(-1)**k*.5,bus); metti(vetro(260,.02),b,.5)
for b in (7.0,7.97): metti(tonfo(),b,.5)
# calamita
t=T(1.9*BAR); metti(np.sin(2*np.pi*58*t+2.5*np.sin(2*np.pi*87*t))*(.5+.5*np.sin(2*np.pi*t/(BAR/8))),8.02,.16)
for k in range(40): metti(vetro(float(r.uniform(1500,3500)),.012),8.15+float(r.random())**.8*1.6,.22,float(r.uniform(-.6,.6)))
# farfalle
t=T(1.9*BAR); metti(f(rum(t),500,4000)*np.maximum(0,np.sin(2*np.pi*26*t))**2,10.02,.34)
for k in range(12): metti(vetro(2500+90*(k%3),.02),10.2+k*.055,.3,(-1)**k*.3)
metti(botto(),10.875,.9); metti(vetro(880,.3),10.875,.3,0,bus)
# bandiere, occhiali
metti(f(rum(T(.85*BAR)),200,1500)*np.maximum(.2,np.sin(2*np.pi*7*T(.85*BAR))),12.02,.45); metti(cade(.37,1800,500) if True else 0,12.5,.16); metti(botto(),12.875,1.1)
for k,h in enumerate((1108.7,1396.9,1661.2,2217.5,2793.8)): metti(vetro(h,.7),12.88+k*.03,.20,(-1)**k*.5,bus)
# pianoforte: corda che cede, caduta, schianto di tutte le corde
for k,h in enumerate((554.4,659.3,830.6,554.4,493.9,659.3)): metti(vetro(h,.7),14+k*.22,.28,(-1)**k*.3,bus)
metti(f(saw(np.linspace(60,95,int(.5*48000)),T(.5)),200,1500)*np.sin(np.pi*T(.5)/.5),15.0,.14); metti(vetro(2100,.03),15.45,.5); metti(cade(.58,1500,240),15.46,.24)
metti(botto(),15.875,1.6); metti(tonfo(),15.875,1.2); cocci(15.88,60,.09,.6)
for k in range(26): h=float(55*2**r.uniform(0,4)); t=T(2.0); metti(sum(np.sin(2*np.pi*h*q*t*(1+.0006*q*q))/q for q in range(1,6))*np.exp(-t/(.25+110/h)),15.875+float(r.random())*.03+(k>18)*(k-18)*.07,.085,float(r.uniform(-.7,.7)))
# disco che salta
def frase(): t=T(.235); return f(sum(np.sin(2*np.pi*h*t)*.5+saw(h,t)*.2 for h in (554.4,659.3,830.6)),400,3000)*np.minimum(1,(t[-1]-t)/.01)
for k in range(8): b=17+k*.25; metti(frase(),b,.16); metti(vetro(1100,.006),b,.7); metti(f(rum(T(.05)),1500)*.9,b,.25)
for k in range(50): metti(vetro(float(r.uniform(2000,5000)),.002),17+float(r.random())*1.9,.2,float(r.uniform(-.6,.6)))
# faro
metti(f(rum(T(1.95*BAR)),80,1200)*(.55+.45*np.sin(2*np.pi*.7*T(1.95*BAR))),19.0,.60); metti(vetro(150,.1),19.5,.7); metti(botto(),19.5,.7); t=T(.9); metti(f(saw(110,t)+saw(110.7,t),60,500)*np.sin(np.pi*t/.9)**.5,20,.20)
# visualizzato, tilt
metti(vetro(520,.2),23.35,.4,.2,bus); metti(vetro(392,.35),23.42,.4,.2,bus); metti(botto(),23.875,1)
for k in range(6): metti(f(saw(196-12*k,T(.07)),100,3000),23.875+k*.07,.22)
chiudi(__file__,([0,1.24,1.25,20.95,21.05,22.8,23.87,23.875,25],[.75,.75,0,0,.2,.4,.6,0,0]),300)
