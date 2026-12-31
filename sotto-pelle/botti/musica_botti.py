"""Secondo video: base originale a 176 bpm, tutta sintetizzata: cassa distorta, basso a dente di sega che pompa, rumori sulle azioni."""
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000; B=60/176; BAR=4*B; N=int(25*BAR*SR)+1; r=np.random.default_rng(23)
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
note=[36.71*1.0,36.71,43.65,34.65]            # re, re, fa, do#
def vuoto(b): return (3.5<=b<4) or (5.5<=b<6) or (6<=b<6.75) or (9.75<=b<10) or (15.25<=b<16) or b>=24.75
for q in range(25*4):
    b=q/4
    if vuoto(b): continue
    piena=b>=6
    metti(K,b,.92 if piena else .78)
    if piena and q%4==3: metti(K,b+.125,.55)
    if b>=1 and q%2==1: metti(S,b,.42 if piena else .22)
    if b>=1:
        for h in (1,2,3): metti(piatto(.05 if h==2 else .018),b+h/16,.20 if h==2 else .10,(-1)**h*.35)
    n=note[int(b)%4]*(1 if b<14 or b>=21 else 2**(3/12))
    for h in (1,2,3):                 # basso in levare: respira con la cassa
        t=T(B/4*.92); fr=n*(2 if (q*4+h)%7==0 else 1); x=np.tanh((saw(fr,t)+.7*saw(fr*2.003,t))*2.6); x=f(x,35,(500 if b<4 else 1100)+900*np.sin(b*.9)**2+(1500 if h==3 else 0)); metti(x*np.minimum(1,(len(t)/SR-t)/.006)*np.minimum(1,t/.003),b+h/16,.34 if piena else .22)
# campanella scura, il motivo
mel=[(0,293.7),(.25,293.7),(.375,349.2),(.5,440),(.75,415.3),(1,293.7),(1.25,293.7),(1.375,277.2),(1.5,349.2),(1.75,329.6)]
for s in range(8,24,2):
    for d,fr in mel:
        t=T(.7); x=f(np.tanh(saw(fr*2,t)*1.8),300,900+2600*np.exp(-t[0])*(.35+.65*(s-4)/18))*env(t,.002,.11)*1.1; metti(x,s+d,.115,.25,(BL,BR)); metti(x,s+d,.085,-.2)
for a,b_,fr in ((0,4,73.4),(17,19,110),(21,25,73.4)):   # tappeto
    t=T((b_-a)*BAR); x=f(saw(fr,t)+saw(fr*1.189,t)+saw(fr*1.498,t),120,700); metti(x*np.minimum(1,t/.5)*np.minimum(1,(t[-1]-t)/.4),a,.055,0,(BL,BR))
def soffio(d,su=True,hi=9000):
    t=T(d); k=t/d; k=k if su else 1-k; x=r.normal(0,1,len(t)); y=np.zeros(len(t)); m=8
    for i in range(m):
        c=300*(hi/300)**((i+.5)/m); y+=f(x,c*.7,c*1.4)*np.exp(-((k-(i+.5)/m)/.13)**2)
    return y*(k**1.5+.03)
def botto(): t=T(1.3); return np.tanh(np.sin(2*np.pi*(34*t+70*.09*(1-np.exp(-t/.09))))*np.exp(-t/.42)*2.4)+f(r.normal(0,1,len(t)),200,5000)*np.exp(-t/.09)*.5
bus=(BL,BR)
for c in (4,8,10,12,14,17,19): metti(soffio(.42),c-.42/BAR,.42); metti(botto(),c,.50); metti(f(r.normal(0,1,SR),4000)*np.exp(-T(1.)/.28),c,.07,0,bus)
metti(botto(),0,.5); metti(soffio(.5,False),0,.35)
for b in (.25,.625,4.25,5.25,7,8.625,10.5,12.25,13.25,14.5,17.375,21.5,21.875,23,23.5): t=T(.16); metti(np.tanh(np.sin(2*np.pi*(90*t+260*.02*(1-np.exp(-t/.02))))*np.exp(-t/.05)*3)*.6+f(r.normal(0,1,len(t)),1500)*np.exp(-t/.012)*.4,b,.42)
# azioni
def vetro(fr,d=.25): t=T(d*4); return sum(a*np.sin(2*np.pi*fr*m*t)*np.exp(-t/(d/m)) for m,a in ((1,1),(2.76,.6),(5.4,.35)))
def rum(t): return r.normal(0,1,len(t))
def cade(a,b_,d): t=T(d); return np.sin(2*np.pi*np.cumsum(a*(b_/a)**(t/d))/SR)*np.exp(-t/(d*.6))
def voce(d,a,b_,f1,f2):
    t=T(d); k=t/d; x=saw(a*(b_/a)**k,t); y=0
    for (u,v,w) in ((*f1,1),(*f2,.6)): y=y+sum(f(x,c*.8,c*1.2,1)*np.clip(1-np.abs(k*4-i),0,1) for i,c in enumerate(np.linspace(u,v,5)))*w
    return (y+f(rum(t),800,4000)*.06)*np.sin(np.pi*k)**.6
def scoppio(g=1,pan=0,b=0,cr=True):
    t=T(1.6); metti(np.tanh(np.sin(2*np.pi*(30*t+150*.07*(1-np.exp(-t/.07))))*np.exp(-t/.30)*3)+f(rum(t),120,6000)*np.exp(-t/.10)*.8,b,g,pan); metti(f(rum(t),300,3000)*np.exp(-t/.5),b,.12*g,pan,(BL,BR))
    if cr:
        for i in range(26): metti(f(rum(T(.02)),2500)*np.exp(-T(.02)/.003),b+.12+r.random()**1.4*.75,.20*g*r.uniform(.4,1),np.clip(pan+r.uniform(-.6,.6),-1,1))
t=T(4.05*BAR); mi=f(rum(t),3500)*(.45+.55*r.random(len(t)))*(.5+.5*t/t[-1]); metti(mi*np.minimum(1,(t[-1]-t)/.1),0,.10,.3)                         # miccia
for i in range(150): b=r.uniform(0,5.8); metti(f(rum(T(.015)),3000)*np.exp(-T(.015)/.002),b,.18*r.uniform(.3,1),r.uniform(0,.6))
for b,p_ in ((.15,-.5),(1.35,.5),(2.35,-.2),(2.9,.6)): scoppio(.16,p_,b)
for k,b in enumerate((2.5,3,3.5)): metti(vetro(880*(1 if k<2 else 1.5),.18),b,.26); metti(botto(),b,.45); metti(voce(.2,200+60*k,170+60*k,(500,650),(1100,1400)),b,.25)
metti(soffio(.75*BAR),3.25,.5); t=T(1.85*BAR); metti(np.sin(2*np.pi*np.cumsum(120*2**(t/t[-1]*3.2))/SR)*(t/t[-1])**2,4.05,.20); metti(f(rum(t),400,7000)*(t/t[-1])**3,4.05,.30)      # la miccia corre
scoppio(1.25,0,6,True); scoppio(.55,-.4,6.25); scoppio(.55,.4,6.5); metti(botto(),7,.5); metti(botto(),7.125,.3)
for q in range(8): t=T(.30); metti(f(rum(t),200,1200+3500*q/8)*np.sin(np.pi*t/.3)**2,8+q/4-.05,.26,(-1)**q*.4)
for q in (0,.25,.5,.75,1,1.125,1.25,1.375,1.5,1.625,1.75,1.875): t=T(.35); metti(np.tanh(np.sin(2*np.pi*(95*t+160*.03*(1-np.exp(-t/.03))))*np.exp(-t/.10)*2.5),10+q,.50); metti(np.sin(2*np.pi*190*t)*np.exp(-t/.14),10+q,.18,0,(BL,BR))     # pelle di tamburo
for q in range(8): g=1 if q<6 else .4; metti(vetro(1500,.03),12+q/4,.24*g,-.4); metti(vetro(1900,.03),12+q/4+.03,.20*g,0); metti(vetro(980,.06),12+q/4+.06,.22*g,.4)
t=T(.6); metti(saw(np.full(len(t),70.),t)*0+f(rum(t),150,700)*np.minimum(t/.05,1)*np.exp(-t/.2)+np.sin(2*np.pi*np.cumsum(70+90*np.minimum(t/.12,1))/SR)*np.exp(-t/.2),13.25,.45)     # muscolo
for q in range(12): metti(vetro((1318,1568,1975,2349)[q%4],.15),14+q/8,.06,(-1)**q*.6); metti(vetro((1318,1568,1975,2349)[q%4],.2),14+q/8,.05,0,(BL,BR))
metti(botto(),15.5,.9); 
for i in range(60): metti(vetro(r.uniform(900,4200),.03),15.5+r.random()**.7*.65,.10*r.uniform(.4,1),r.uniform(-.9,.9)); 
for i in range(40): metti(f(rum(T(.03)),1200,6000)*np.exp(-T(.03)/.005),15.5+r.random()*.6,.28*r.uniform(.4,1),r.uniform(-.8,.8))
for i in range(16): t=T(.12); fr=1900*2**(-i/8); metti(np.sin(2*np.pi*fr*t)*np.exp(-t/.04),17.28+i*.087,.20); metti(f(rum(T(.02)),1500)*np.exp(-T(.02)/.003),17.28+i*.087,.20)
for i in range(len(T_:=[0,.5,.875,1.5,2.0,2.5,3.0,3.25])): scoppio(.8,(-1)**i*.5,21+T_[i])
metti(voce(.7,190,120,(500,420),(1100,900)),22.1,.4); metti(voce(1.1,140,85,(420,350),(900,760)),23.6,.4)
# riverbero
t=T(1.6); 
for X,Y,s in ((L,BL,1),(R,BR,2)):
    q=np.random.default_rng(s); ir=f(q.normal(0,1,len(t)),250,6500)*np.exp(-t/.38); ir/=np.sqrt((ir**2).sum()); X+=fftconvolve(Y,ir)[:N]*.9+Y*.5
M=np.stack([L,R],1); g=np.ones(N); 
tt=np.arange(N)/SR/BAR
# l'orecchio ferito: da 19.35 il mondo si chiude, resta un fischio (tenuto piano: non deve dare fastidio)
O=np.stack([f(M[:,c],None,330,4) for c in (0,1)],1)*1.5; w=np.clip((tt-19.35)/.35,0,1)[:,None]; gu=np.interp(tt,[19.7,19.8,20.96,21],[1,.06,.06,.75])[:,None]; M=M*(1-w)+O*w*gu
fi=np.sin(2*np.pi*4150*np.arange(N)/SR)+.4*np.sin(2*np.pi*4163*np.arange(N)/SR); ev=np.interp(tt,[19.4,19.9,20.9,21.4,24.4,24.95],[0,.050,.050,.024,.030,0]); M=M+(fi*ev)[:,None]
M=np.tanh(M*.95)*.93; k=np.linspace(0,1,N); M*=np.clip((1-k)/.012,0,1)[:,None]
import os; wavfile.write(os.path.join(os.path.dirname(os.path.abspath(__file__)),'bozze/musica.wav'),SR,(M*32000*.80).astype(np.int16)); print(N/SR,np.abs(M).max(),np.sqrt((M**2).mean()))
