"""Doccia gelata: 174 bpm; prima acqua calda e ovattata, poi la manopola gira e parte l'allarme."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import comuni_musica as m; m.prepara(174,223)
from comuni_musica import *
vuoto=lambda b:b<1.25 or (3.5<=b<4) or (7.75<=b<8) or (11.75<=b<12) or (13.75<=b<14) or (14.6<=b<14.875) or (16.75<=b<17) or (19.75<=b<20) or (20.75<=b<21) or (22.65<=b<23.125) or b>=24.75
tamburi([43.65,41.2,38.89,49.0],vuoto,piena_da=1.25,spezzata=True,sposta=lambda b:2**(2/12) if 14.875<=b<17 else 1,basso=(480,1700))
campanella([(0,1046.5),(.125,1244.5),(.375,1568),(.5,1046.5),(.75,1864.7),(1,1568),(1.25,1244.5),(1.5,1396.9),(1.75,2093)],4,20,1.0,2.0)
tappeti([(0,1.2,87.3),(4,6,65.4),(10,12,65.4),(12,14,87.3),(20,21,87.3),(21,22.7,65.4)]); tagli([4,6,8,10,12,14,17,19,21])
tocchi([.375,.7,4.5,6.5,8.5,10.625,12.875,15.625,17.5,20,21.5,23.125])
# acqua calda, canticchia; manopola; gelo
liquido(.02,1.2,.20,300,2200)
for k,h in enumerate([220,261.6,246.9,196]): metti(voce(.26,h,h*.98,(420,420),(900,900)),.12+k*.27,.26)
for k in range(4): metti(vetro(2400,.01),1.08+k*.045,.4)
metti(botto(),1.25,1.1); liquido(1.25,2.5,.26,1500,9000); metti(vetro(2637,1.0),1.26,.14,0,bus); metti(voce(.55,250,480,(700,850),(1400,1700)),1.28,.36)
for k in range(5): metti(soffio(.16,k%2==0),1.75+k*.22,.45,(-1)**k*.2)
# soffione
liquido(4.02,1.9,.30,1800,10000); cocci(4.1,70,.06,1.8)
# respiro che parte da solo
metti(soffio(.42*BAR),6.02,.9)
for k in range(10): metti(soffio(.10,k%2==0),6.5+k*.125,.62,(-1)**k*.3)
t=T(1.9*BAR); metti(f(sum(saw(h,t) for h in (174.6,220,261.6)),200,2400)*(.5+.5*np.sin(2*np.pi*t/(BAR/4)))*np.minimum(1,(t[-1]-t)/.05),6.02,.06)
# cuore che accelera
for k in range(18):
    b=8+(k*.25 if k<3 else .75+(k-3)/9)
    if b<9.95: metti(tonfo(),b,1.0); metti(tonfo(),b+.06,.5)
# saracinesche
for k in range(9): b=10.25+k*.14; metti(f(rum(T(.16)),300,5000)*(T(.16)/.16),b-.11,.35,(k%3-1)*.5); metti(botto(),b,.35); metti(vetro(190+20*k,.08),b,.35,(k%3-1)*.5)
# fuoco e vento
metti(f(rum(T(1.9*BAR)),150,900)*(.5+.3*np.sin(T(1.9*BAR)*3)),12.02,.45)
for k in range(60): metti(vetro(float(r.uniform(900,3000)),.006),12.05+float(r.random())*1.8,.3,float(r.uniform(-.5,.5)))
# razzo
t=T(2.4*BAR); e=np.clip(t/(.5*BAR),0,1)**2*np.minimum(1,(t[-1]-t)/.3); metti((f(rum(t),40,1400)*1.2+np.tanh(rum(t)*2)*.15)*e,14.35,.8); metti(botto(),14.875,1.5); metti(np.sin(2*np.pi*np.cumsum(120+500*(T(1.6)/1.6))/48000)*(1-T(1.6)/1.6),14.88,.14)
# denti
for k in range(30): metti(vetro(1700 if k%2 else 2100,.008),17.02+k/16,.62,(-1)**k*.15)
# ghiaccio
for b in (19.25,19.5,19.75): metti(vetro(3300,.05),b,.3); cocci(b,18,.05,.3)
metti(botto(),20,1.3); cocci(20,120,.10,.9); metti(vetro(1318,1.2),20.01,.18,0,bus)
# trema, allarme
for k in range(14): metti(vetro(1900,.007),21.1+k*.05,.35)
metti(botto(),23.125,.9)
t=T(1.5*BAR); metti(f(saw(np.where((t/(BAR/4))%2<1,740,587),t),300,3500)*np.minimum(1,(t[-1]-t)/.1),23.125,.045)
chiudi(__file__,([0,1.24,1.25,20.95,21.1,22.6,23.12,23.125,25],[.8,.8,0,0,.2,.45,.5,0,0]),300)
