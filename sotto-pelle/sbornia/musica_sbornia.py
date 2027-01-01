"""Dopo sbornia: 170 bpm; all'inizio tutto arriva ovattato come dentro un cuscino, poi la testa martella."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import comuni_musica as m; m.prepara(170,211)
from comuni_musica import *
vuoto=lambda b:(.45<=b<1.25) or (3.5<=b<4) or (7.75<=b<8) or (12.45<=b<12.75) or (13.75<=b<14) or (15.6<=b<15.875) or (16.75<=b<17) or (18.75<=b<19) or (20.75<=b<21) or (22.9<=b<23.75) or b>=24.75
tamburi([38.89,41.2,36.71,34.65],vuoto,piena_da=1.25,spezzata=True,sposta=lambda b:2**(3/12) if 10<=b<12 else 1,basso=(420,1300))
campanella([(0,622.3),(.1875,739.99),(.375,622.3),(.5,466.2),(.75,554.4),(1,622.3),(1.1875,932.3),(1.5,830.6),(1.75,739.99)],4,20,1.0,2.6)
tappeti([(0,1.2,77.8),(8,10,73.4),(12,14,77.8),(17,19,92.5),(21,22.9,77.8)]); tagli([4,6,8,10,12,14,17,19,21])
tocchi([.375,4.5,6.5,8.875,10.5,12.75,16,17.625,19.375,19.95,21.3,23.75])
metti(voce(.8,170,120,(500,420),(1100,900)),.5,.34); metti(botto(),1.25,1); metti(voce(.5,360,300,(800,700),(1700,1500)),1.27,.28); metti(vetro(3136,.9),1.26,.10,0,bus); metti(soffio(.6*BAR),3.35,.5)
# martello pneumatico
t=T(1.72*BAR); imp=(np.sin(2*np.pi*23*t)>.55).astype(float); metti((f(rum(t),150,3200)*imp+np.sin(2*np.pi*70*t)*imp*1.2)*np.minimum(1,(t[-1]-t)/.05),4.25,.36); metti(botto(),4.25,1); cocci(4.3,60,.06,1.5)
# secchio: buchi che si aprono uno a uno
for k in range(6): metti(vetro(300+70*k,.05),6.1+k*.125,.45,(-1)**k*.4); metti(np.sin(2*np.pi*(220+60*k)*T(.05)*(1+6*T(.05)))*np.exp(-T(.05)/.02),6.1+k*.125,.3)
liquido(6.1,1.8,.34,500,5000); bolle(6.2,70,1.6,.10)
# fabbrica: pressa e sbuffi
for k in range(8):
    b=8+k*.25; metti(tonfo(),b,.45); metti(vetro(170,.09),b,.42); metti(f(rum(T(.18)),2500)*np.exp(-T(.18)/.05),b+.11,.28,(-1)**k*.5)
bolle(8.1,40,1.7,.14,90,300)
# lavatrice che accelera
t=T(1.9*BAR); v=t/t[-1]; ph=np.cumsum(4+12*v)/48000; metti(f(rum(t),80,900)*(.5+.5*np.sin(2*np.pi*ph))*(.4+.8*v),10.02,.9); metti(np.sin(2*np.pi*np.cumsum(140+420*v)/48000)*v*.5,10.02,.22); liquido(10.05,1.8,.22,300,2500)
b=10.1
while b<11.8: metti(tonfo(),b,.5,float(r.uniform(-.5,.5))); b+=.21-.07*(b-10)
# cuscino che si strappa
t=T(.5*BAR); metti(f(rum(t),1200,7000)*(r.random(len(t)//300+1).repeat(300)[:len(t)]>.5)*(t/t[-1]),12.35,.40); metti(botto(),12.75,1); metti(soffio(1.2,False),12.76,.55)
# ascensore: cavi, piani, caduta, schianto
t=T(1.875*BAR); v=t/t[-1]; metti(f(rum(t),120,2600)*v**1.5,14.0,.75); metti(np.sin(2*np.pi*np.cumsum(1100-700*v)/48000)*v**2,14.0,.14)
for k in range(5): metti(vetro([988,880,784,659,523][k],.28),14.0+k*.374,.36,0,bus)
metti(botto(),15.875,1.5); metti(tonfo(),15.875,1.2); metti(vetro(110,.9),15.875,.55); cocci(15.88,50,.12,.5)
for k in range(3): metti(vetro(420-60*k,.05),16.1+k*.14,.3-.07*k)
# lumaca: tic tac e strisciata
for k in range(8): metti(vetro(1500 if k%2 else 1900,.01),17+k*.25,.55,(-1)**k*.3)
liquido(17.05,1.7,.20,150,700); 
# bowling
t=T(.625*BAR); metti(f(rum(t),60,420)*(t/t[-1]+.2)*(.8+.2*np.sin(2*np.pi*9*t)),19.25,1.1); metti(botto(),19.875,1.2)
for k in range(26): metti(vetro(float(r.uniform(520,980)),.035),19.875+r.random()**1.7*.6,.5,float(r.uniform(-.7,.7)))
# mai piu', notifica, fino a sabato
metti(vetro(1397,.25),23.1,.34,.2,bus); metti(vetro(1865,.25),23.16,.30,.2,bus); metti(voce(.35,190,300,(600,800),(1300,1700)),23.3,.36); metti(botto(),23.75,.8)
chiudi(__file__,([0,.45,1.24,1.25,20.9,21.05,22.9,23.74,23.75,25],[.85,.85,.85,0,0,.35,.6,.6,0,0]),300)
