"""Secondo video: base originale a 178 bpm, tutta sintetizzata: cassa distorta, basso a dente di sega che pompa, rumori sulle azioni."""
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000; B=60/178; BAR=4*B; N=int(25*BAR*SR)+1; r=np.random.default_rng(37)
L=np.zeros(N); R=np.zeros(N); BL=np.zeros(N); BR=np.zeros(N)
def f(x,lo=None,hi=None,o=2):
    if lo: x=sosfilt(butter(o,lo,'high',fs=SR,output='sos'),x)
    if hi: x=sosfilt(butter(o,min(hi,SR/2.1),'low',fs=SR,output='sos'),x)
    return x
def T(d): return np.arange(int(d*SR))/SR
def metti(x,b,g=1,pan=0,bus=None):
    i=int(b*BAR*SR); 
    if i<0: x=x[-i:]; i=0
    n=min(len(x),N-i)
    if n<=0: return
    a,c=(L,R) if bus is None else bus
    a[i:i+n]+=x[:n]*g*np.sqrt((1-pan)/2)*1.414; c[i:i+n]+=x[:n]*g*np.sqrt((1+pan)/2)*1.414
def env(t,a,d): return np.minimum(t/a,1)*np.exp(-t/d)
def cassa():
    t=T(.34); ph=2*np.pi*(46*t+ (190-46)*.028*(1-np.exp(-t/.028))); x=np.sin(ph)*np.exp(-t/.16); return np.tanh(x*4.2)*np.exp(-t/.22)+f(r.normal(0,1,len(t)),3000)*np.exp(-t/.004)*.35
def rullo(): t=T(.18); return np.tanh((f(r.normal(0,1,len(t)),900)*np.exp(-t/.055)+np.sin(2*np.pi*190*t)*np.exp(-t/.04))*1.6)*.6
def piatto(d=.03): t=T(max(.06,d*4)); return f(r.normal(0,1,len(t)),8000)*np.exp(-t/d)
def saw(fr,t): 
    y=0
    for d in (-.11,0,.12): p=fr*2**(d/12)*t+r.random(); y=y+2*(p%1)-1
    return y/3
K=cassa(); S=rullo()
note=[41.2,41.2,38.89,43.65]            # mi, mi, mib, fa
def vuoto(b): return (3.5<=b<4) or (5.75<=b<6) or (8.25<=b<8.5) or (11.75<=b<12) or (16.5<=b<17) or (18<=b)
for q in range(25*4):
    b=q/4
    if vuoto(b): continue
    piena=b>=4
    metti(K,b,.92 if piena else .78)
    if piena and q%4==3: metti(K,b+.125,.55)
    if b>=1 and q%2==1: metti(S,b,.42 if piena else .22)
    if b>=1:
        for h in (1,2,3): metti(piatto(.05 if h==2 else .018),b+h/16,.20 if h==2 else .10,(-1)**h*.35)
    n=note[int(b)%4]*(1 if b<14 or b>=21 else 2**(3/12))
    for h in (1,2,3):                 # basso in levare: respira con la cassa
        t=T(B/4*.92); fr=n*(2 if (q*4+h)%7==0 else 1); x=np.tanh((saw(fr,t)+.7*saw(fr*2.003,t))*2.6); x=f(x,35,(500 if b<4 else 1100)+900*np.sin(b*.9)**2+(1500 if h==3 else 0)); metti(x*np.minimum(1,(len(t)/SR-t)/.006)*np.minimum(1,t/.003),b+h/16,.34 if piena else .22)
# campanella scura, il motivo
mel=[(0,329.6),(.125,329.6),(.375,349.2),(.5,329.6),(.75,493.9),(.875,466.2),(1,329.6),(1.125,329.6),(1.375,311.1),(1.5,392),(1.75,349.2)]
for s in range(4,18,2):
    for d,fr in mel:
        t=T(.7); x=f(np.tanh(saw(fr*2,t)*1.8),300,900+2600*np.exp(-t[0])*(.35+.65*(s-4)/18))*env(t,.002,.11)*1.1; metti(x,s+d,.115,.25,(BL,BR)); metti(x,s+d,.085,-.2)
for a,b_,fr in ((0,4,82.4),(12,14,82.4),(19,21,77.8),(21,25,82.4)):   # tappeto
    t=T((b_-a)*BAR); x=f(saw(fr,t)+saw(fr*1.189,t)+saw(fr*1.498,t),120,700); metti(x*np.minimum(1,t/.5)*np.minimum(1,(t[-1]-t)/.4),a,.055,0,(BL,BR))
def soffio(d,su=True,hi=9000):
    t=T(d); k=t/d; k=k if su else 1-k; x=r.normal(0,1,len(t)); y=np.zeros(len(t)); m=8
    for i in range(m):
        c=300*(hi/300)**((i+.5)/m); y+=f(x,c*.7,c*1.4)*np.exp(-((k-(i+.5)/m)/.13)**2)
    return y*(k**1.5+.03)
def botto(): t=T(1.3); return np.tanh(np.sin(2*np.pi*(34*t+70*.09*(1-np.exp(-t/.09))))*np.exp(-t/.42)*2.4)+f(r.normal(0,1,len(t)),200,5000)*np.exp(-t/.09)*.5
bus=(BL,BR)
for c in (4,6,8,10,12,14,17): metti(soffio(.42),c-.42/BAR,.42); metti(botto(),c,.50); metti(f(r.normal(0,1,SR),4000)*np.exp(-T(1.)/.28),c,.07,0,bus)
metti(botto(),0,.5); metti(soffio(.5,False),0,.35)
for b in (.375,.5,6.2,6.625,7.125,8.75,10.5,12.75,14.25,14.5,15.75,16.05,17.25,21.5,23.25): t=T(.16); metti(np.tanh(np.sin(2*np.pi*(90*t+260*.02*(1-np.exp(-t/.02))))*np.exp(-t/.05)*3)*.6+f(r.normal(0,1,len(t)),1500)*np.exp(-t/.012)*.4,b,.42)
# azioni
def vetro(fr,d=.25): t=T(d*4); return sum(a*np.sin(2*np.pi*fr*m*t)*np.exp(-t/(d/m)) for m,a in ((1,1),(2.76,.6),(5.4,.35)))
def rum(t): return r.normal(0,1,len(t))
def cade(a,b_,d): t=T(d); return np.sin(2*np.pi*np.cumsum(a*(b_/a)**(t/d))/SR)*np.exp(-t/(d*.6))
def voce(d,a,b_,f1,f2):
    t=T(d); k=t/d; x=saw(a*(b_/a)**k,t); y=0
    for (u,v,w) in ((*f1,1),(*f2,.6)): y=y+sum(f(x,c*.8,c*1.2,1)*np.clip(1-np.abs(k*4-i),0,1) for i,c in enumerate(np.linspace(u,v,5)))*w
    return (y+f(rum(t),800,4000)*.06)*np.sin(np.pi*k)**.6
def tonfo(): t=T(.5); return np.tanh(np.sin(2*np.pi*(48*t+90*.05*(1-np.exp(-t/.05))))*np.exp(-t/.14)*2)+f(rum(t),150,1500)*np.exp(-t/.05)*.5
def cocci(b,n,g,d=.7):
    for i in range(n): metti(vetro(r.uniform(1100,5200),.035),b+r.random()**1.6*d,g*r.uniform(.3,1),r.uniform(-.9,.9))
# occhiali che scivolano, denti, tuffo nella pupilla
metti(cade(1500,500,.16),1.48,.16); metti(vetro(1900,.05),1.62,.18,.3); metti(tonfo(),1.62,.5)
for b in np.arange(.05,1.5,.125): metti(f(rum(T(.02)),900,3500)*np.exp(-T(.02)/.005),b,.16,-.3)
for b in (1.8,2.12,2.42): metti(soffio(.09,True,6000),b-.02,.25,.5 if b>2 else -.5)
for i in range(22): metti(f(rum(T(.018)),1200,4200)*np.exp(-T(.018)/.004),2.45+i*.045,.15,r.uniform(-.4,.4))
metti(soffio(.75*BAR),3.25,.55); cocci(4.05,26,.09,.8); metti(botto(),5,.8); cocci(5,40,.12,.5)
# acqua nella vasca, gorgoglio dello scarico, tappo, piena
t=T(6*BAR); ac=f(rum(t),300,3200)*(.7+.3*np.sin(2*np.pi*3.7*t)); metti(ac*np.minimum(t/.05,1)*np.minimum(1,(t[-1]-t)/.12)*(.6+.8*t/t[-1]),6,.13)
for i in range(60): ph=T(.05); metti(np.sin(2*np.pi*(r.uniform(180,520)*ph+1900*ph*ph))*np.exp(-ph/.018),6.05+r.random()*2.35,.16,r.uniform(-.5,.5))
metti(cade(2600,300,.40),8.06,.16); metti(tonfo(),8.5,1.05); metti(botto(),8.5,.7); metti(vetro(620,.35),8.5,.30); cocci(8.5,22,.10,.35)
for b in (10.5,11,11.5): metti(botto(),b,.5); metti(f(rum(T(.7)),200,2500)*np.exp(-T(.7)/.2),b,.20,0,bus)
# strette all'arteria: gomma che stride e colpo
for q,b in enumerate((12.25,12.5,12.75,13.0)):
    t=T(.22); metti(np.tanh(2*np.sin(2*np.pi*np.cumsum(240*2**(q/5)+260*(t/t[-1])+14*np.sin(2*np.pi*47*t))/SR))*np.sin(np.pi*t/t[-1])**.7,b-.04,.13,.3); metti(tonfo(),b,.75); cocci(b,8,.10,.12)
# motore: i colpi accelerano, poi si grippa
t=T(2.62*BAR); bb=t/BAR; fase=2*bb+1.35*bb*bb; pol=(fase*3)%1; sc=np.exp(-pol*5); y=np.tanh((np.sin(2*np.pi*(38+26*bb)*t)*1.2+f(rum(t),80,900)*.9)*sc*2.2)+.35*f(saw(60+45*bb*bb,t),90,1800)*(.3+.7*sc); metti(y*np.minimum(t/.05,1)*(.45+.55*t/t[-1]),14,.40)
metti(botto(),16.62,1.1); metti(tonfo(),16.62,.8); cocci(16.62,24,.16,.3)
for fr in (210,337,523,811): metti(vetro(fr,.45),16.62,.16,r.uniform(-.5,.5),bus)
t=T(.55); metti(f(rum(t),1800,7000)*np.exp(-t/.25),16.66,.16,0,bus)
# la palla cade
metti(cade(1700,240,.33),18.0,.18); metti(botto(),18.25,1.0); cocci(18.25,120,.17,.75); metti(f(rum(T(.9)),2500)*np.exp(-T(.9)/.16),18.25,.35,0,bus)
# insegne: scossa e silenzio, sempre piu' basso
for q,b in enumerate((19.5,19.625,19.75,19.875,20.0,20.25)):
    t=T(.16); metti(np.sign(np.sin(2*np.pi*100*t))*f(rum(t),800,6000)*np.exp(-t/.05),b-.05,.42,(-1)**q*.5); metti(tonfo(),b,.55); metti(cade(900-110*q,70,.5),b,.13,(-1)**q*.5)
t=T(2.05*BAR); metti(np.tanh(3*np.sin(2*np.pi*100*t))*f(np.ones(len(t)),None,50)*np.interp(t/BAR,[0,.4,1.25,1.3],[1,1,.2,0]),19,.05)
# cuore stanco alla fine, respiro
for b in (21,21.5,22.05,22.65,23.3,24.0):
    for d,g in ((0,.85),(.10,.55)): t=T(.3); metti(np.sin(2*np.pi*(44*t+40*.03*(1-np.exp(-t/.03))))*np.exp(-t/.08),b+d,g)
metti(voce(.9,150,95,(480,360),(1000,800)),21.7,.30); metti(voce(1.2,120,78,(420,330),(850,700)),23.4,.32)
# riverbero
t=T(1.6); 
for X,Y,s in ((L,BL,1),(R,BR,2)):
    q=np.random.default_rng(s); ir=f(q.normal(0,1,len(t)),250,6500)*np.exp(-t/.38); ir/=np.sqrt((ir**2).sum()); X+=fftconvolve(Y,ir)[:N]*.9+Y*.5
M=np.stack([L,R],1); g=np.ones(N); 
tt=np.arange(N)/SR/BAR
# dal bagno la musica del locale si sente attraverso il muro; si apre quando cala gli occhiali. Alla fine torna lontana
O=np.stack([f(M[:,c],None,420,4) for c in (0,1)],1)*1.25; w=np.interp(tt,[0,1.45,1.6,19,20.2,25],[.80,.80,0,0,.75,.85])[:,None]; M=M*(1-w)+O*w
M=np.tanh(M*.95)*.93; k=np.linspace(0,1,N); M*=np.clip((1-k)/.012,0,1)[:,None]
import os; wavfile.write(os.path.join(os.path.dirname(os.path.abspath(__file__)),'bozze/musica.wav'),SR,(M*32000*.80).astype(np.int16)); print(N/SR,np.abs(M).max(),np.sqrt((M**2).mean()))
