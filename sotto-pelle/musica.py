"""Base originale a 168 bpm, tutta sintetizzata: cassa distorta, basso a dente di sega che pompa, rumori sulle azioni."""
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000; B=60/168; BAR=4*B; N=int(23*BAR*SR)+1; r=np.random.default_rng(4)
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
note=[41.2,41.2,49.0,38.9]            # mi, mi, sol, re#
def vuoto(b): return (3.75<=b<4) or (5.75<=b<6) or (15.75<=b<16) or (20.75<=b<21) or b>=22.25
for q in range(23*4):
    b=q/4
    if vuoto(b): continue
    piena=b>=4
    metti(K,b,.92 if piena else .78)
    if piena and q%4==3: metti(K,b+.125,.55)
    if b>=2 and q%2==1: metti(S,b,.42 if piena else .22)
    if b>=1:
        for h in (1,2,3): metti(piatto(.05 if h==2 else .018),b+h/16,.20 if h==2 else .10,(-1)**h*.35)
    n=note[int(b)%4]*(1 if b<14 else 2**(2/12))
    for h in (1,2,3):                 # basso in levare: respira con la cassa
        t=T(B/4*.92); fr=n*(2 if (q*4+h)%7==0 else 1); x=np.tanh((saw(fr,t)+.7*saw(fr*2.003,t))*2.6); x=f(x,35,(500 if b<4 else 1100)+900*np.sin(b*.9)**2+(1500 if h==3 else 0)); metti(x*np.minimum(1,(len(t)/SR-t)/.006)*np.minimum(1,t/.003),b+h/16,.34 if piena else .22)
# campanella scura, il motivo
mel=[(0,329.6),(.375,392),(.75,311.1),(1,329.6),(1.375,493.9),(1.75,466.2)]
for s in range(4,22,2):
    if s==20: continue
    for d,fr in mel:
        t=T(.7); x=(np.sin(2*np.pi*fr*2*t+2.2*np.sin(2*np.pi*fr*5.62*t)*np.exp(-t/.07))+.5*np.sin(2*np.pi*fr*t))*env(t,.002,.16); metti(x,s+d,.115,.25,(BL,BR)); metti(x,s+d,.085,-.2)
for a,b_,fr in ((0,4,82.4),(10,12,123.5),(19,23,82.4)):   # tappeto
    t=T((b_-a)*BAR); x=f(saw(fr,t)+saw(fr*1.189,t)+saw(fr*1.498,t),120,700); metti(x*np.minimum(1,t/.5)*np.minimum(1,(t[-1]-t)/.4),a,.055,0,(BL,BR))
def soffio(d,su=True,hi=9000):
    t=T(d); k=t/d; k=k if su else 1-k; x=r.normal(0,1,len(t)); y=np.zeros(len(t)); m=8
    for i in range(m):
        c=300*(hi/300)**((i+.5)/m); y+=f(x,c*.7,c*1.4)*np.exp(-((k-(i+.5)/m)/.13)**2)
    return y*(k**1.5+.03)
def botto(): t=T(1.3); return np.tanh(np.sin(2*np.pi*(34*t+70*.09*(1-np.exp(-t/.09))))*np.exp(-t/.42)*2.4)+f(r.normal(0,1,len(t)),200,5000)*np.exp(-t/.09)*.5
bus=(BL,BR)
for c in (4,6,6.8,8,9,10,12,14,16,19): metti(soffio(.42),c-.42/BAR,.42); metti(botto(),c,.50); metti(f(r.normal(0,1,SR),4000)*np.exp(-T(1.)/.28),c,.07,0,bus)
metti(botto(),0,.5); metti(soffio(.5,False),0,.35)
for b in (.12,.37,.62,4.12,5,19.25,21,21.25): t=T(.16); metti(np.tanh(np.sin(2*np.pi*(90*t+260*.02*(1-np.exp(-t/.02))))*np.exp(-t/.05)*3)*.6+f(r.normal(0,1,len(t)),1500)*np.exp(-t/.012)*.4,b,.42)
# azioni: ghiaccio, bicchiere, accendino, occhi
def vetro(fr,d=.25): t=T(d*4); return sum(a*np.sin(2*np.pi*fr*m*t)*np.exp(-t/(d/m)) for m,a in ((1,1),(2.76,.6),(5.4,.35)))
for i,b in enumerate((.72,.80,.95,1.40,1.58)): metti(vetro(2100+350*(i%3),.09),b,.10,.3); metti(vetro(2900+200*i,.06),b,.05,.3,bus)
for b in (2.86,2.90): t=T(.05); metti(f(r.normal(0,1,len(t)),2500)*np.exp(-t/.007),b,.55,-.3)
t=T(.75); metti(f(r.normal(0,1,len(t)),250,2600)*np.minimum(t/.03,1)*np.exp(-t/.28),2.9,.28,-.3)
t=T(.9); metti(np.sin(2*np.pi*(500*t+900*t*t))*env(t,.01,.3)*.5+vetro(1760,.3)[:len(t)]*.5,3.43,.17); metti(vetro(2640,.4),3.43,.09,0,bus)
for b in np.arange(6.8,8,.5): 
    for d,g in ((0,.8),(.15,.55)): t=T(.2); metti(np.sin(2*np.pi*(50*t+40*.03*(1-np.exp(-t/.03))))*np.exp(-t/.07),b+d,g*.7)
metti(vetro(880,.5),9.66,.12,0,bus); metti(botto(),10.75,.6); metti(vetro(1320,.4),10.75,.20); metti(soffio(.8,False,7000),11,.35)
for q in range(16,21): t=T(.22); metti(f(saw(1240+40*q,t)*.5+r.normal(0,1,len(t))*.5,1800,7000)*np.exp(-t/.07),q/4+12,.17,.4)
metti(botto(),17.8,.6); metti(f(r.normal(0,1,int(.6*SR)),1500,9000)*np.exp(-T(.6)/.12),17.8,.22,.35)   # la pinza va in pezzi
metti(np.sin(2*np.pi*np.cumsum(np.interp(T(1.6),[0,1.6],[520,60]))/SR)*np.exp(-T(1.6)/.9),17.05,.10,0,bus)   # il freno molla
t=T(1.0); metti(saw(220*1,t)*0+np.sin(2*np.pi*np.cumsum(np.interp(t,[0,1],[900,70]))/SR)*np.exp(-t/.45),20.75,.22)     # si spegne
# tasti della macchina da scrivere: stessi tempi delle didascalie
for a,n in ((6.1,45),(8.05,44),(10.1,36),(12.1,40),(14.1,34),(16.1,43),(17.8,22)):
    for i in range(0,n,2): t=T(.022); metti(f(r.normal(0,1,len(t)),1800+r.uniform(0,1500))*np.exp(-t/.0035),a+.09+i/44/BAR,.17*r.uniform(.6,1),.15)
# riverbero
t=T(1.6); 
for X,Y,s in ((L,BL,1),(R,BR,2)):
    q=np.random.default_rng(s); ir=f(q.normal(0,1,len(t)),250,6500)*np.exp(-t/.38); ir/=np.sqrt((ir**2).sum()); X+=fftconvolve(Y,ir)[:N]*.9+Y*.5
M=np.stack([L,R],1); g=np.ones(N); 
M=np.tanh(M*.95)*.93; k=np.linspace(0,1,N); M*=np.clip((1-k)/.012,0,1)[:,None]
wavfile.write('bozze/musica.wav',SR,(M*32000*.80).astype(np.int16)); print(N/SR,np.abs(M).max(),np.sqrt((M**2).mean()))
