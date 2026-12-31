"""Base musicale comune: cassa distorta, basso che pompa, campanella; ogni video da' bpm, note, vuoti, rumori."""
import os,re,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000
def prepara(bpm,seme,battute=25):
    global B,BAR,N,r,L,R,BL,BR,bus,tt
    B=60/bpm; BAR=4*B; N=int(battute*BAR*SR)+1; r=np.random.default_rng(seme); L,R,BL,BR=[np.zeros(N) for _ in range(4)]; bus=(BL,BR); tt=np.arange(N)/SR/BAR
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
def soffio(d,su=True,hi=9000):
    t=T(d); k=t/d; k=k if su else 1-k; x=r.normal(0,1,len(t)); y=np.zeros(len(t)); m=8
    for i in range(m):
        c=300*(hi/300)**((i+.5)/m); y+=f(x,c*.7,c*1.4)*np.exp(-((k-(i+.5)/m)/.13)**2)
    return y*(k**1.5+.03)
def botto(): t=T(1.3); return np.tanh(np.sin(2*np.pi*(34*t+70*.09*(1-np.exp(-t/.09))))*np.exp(-t/.42)*2.4)+f(r.normal(0,1,len(t)),200,5000)*np.exp(-t/.09)*.5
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

def tamburi(note,vuoto,piena_da=4,rottura=None,spezzata=False,sposta=lambda b:1,basso=(500,1100)):
    K=cassa(); S=rullo()
    for q in range(int(round(N/SR/BAR))*4):
        b=q/4
        if vuoto(b): continue
        piena=b>=piena_da
        if not(spezzata and piena and q%4==2): metti(K,b,.92 if piena else .78)
        if spezzata and piena and q%4 in (1,2): metti(K,b+.125,.70)
        if piena and q%4==3: metti(K,b+.125,.55)
        if b>=1 and q%2==1: metti(S,b,.42 if piena else .22)
        if spezzata and piena and q%8==7: metti(S,b+.1875,.26,.3)
        if b>=1:
            for h in (1,2,3): metti(piatto(.05 if h==2 else .018),b+h/16,.20 if h==2 else .10,(-1)**h*.35)
        n=note[int(b)%len(note)]*sposta(b)
        for h in (1,2,3):
            t=T(B/4*.92); fr=n*(2 if (q*4+h)%(5 if spezzata else 7)==0 else 1); x=np.tanh((saw(fr,t)+.7*saw(fr*2.003,t))*2.6); x=f(x,35,(basso[0] if not piena else basso[1])+900*np.sin(b*.9)**2+(1500 if h==3 else 0)); metti(x*np.minimum(1,(len(t)/SR-t)/.006)*np.minimum(1,t/.003),b+h/16,.34 if piena else .22)
def campanella(mel,a,z,g=1,tim=1.8):
    for s in range(a,z,2):
        for d,fr in mel: t=T(.7); x=f(np.tanh(saw(fr*2,t)*tim),300,900+2600*(.35+.65*(s-a)/max(1,z-a)))*env(t,.002,.11)*1.1; metti(x,s+d,.115*g,.25,bus); metti(x,s+d,.085*g,-.2)
def tappeti(l,terza=1.189):
    for a,b_,fr in l: t=T((b_-a)*BAR); x=f(saw(fr,t)+saw(fr*terza,t)+saw(fr*1.498,t),120,700); metti(x*np.minimum(1,t/.5)*np.minimum(1,(t[-1]-t)/.4),a,.055,0,bus)
def tagli(l):
    for c in l: metti(soffio(.42),c-.42/BAR,.42); metti(botto(),c,.50); metti(f(r.normal(0,1,SR),4000)*np.exp(-T(1.)/.28),c,.07,0,bus)
    metti(botto(),0,.5); metti(soffio(.5,False),0,.35)
def tocchi(l):
    for b in l: t=T(.16); metti(np.tanh(np.sin(2*np.pi*(90*t+260*.02*(1-np.exp(-t/.02))))*np.exp(-t/.05)*3)*.6+f(r.normal(0,1,len(t)),1500)*np.exp(-t/.012)*.4,b,.42)
def liquido(b,d,g=.13,lo=300,hi=3200): t=T(d*BAR); metti(f(rum(t),lo,hi)*(.7+.3*np.sin(2*np.pi*3.7*t))*np.minimum(t/.05,1)*np.minimum(1,(t[-1]-t)/.12),b,g)
def bolle(b,n,d,g=.16,lo=180,hi=520):
    for _ in range(n): ph=T(.05); metti(np.sin(2*np.pi*(r.uniform(lo,hi)*ph+1900*ph*ph))*np.exp(-ph/.018),b+r.random()*d,g,r.uniform(-.5,.5))
def chiudi(file,coperto=None,taglia=420,dopo=None):
    """coperto: ([battute],[quanto]) = musica che arriva da dietro un muro"""
    t=T(1.6)
    for X,Y,s in ((L,BL,1),(R,BR,2)): q=np.random.default_rng(s); ir=f(q.normal(0,1,len(t)),250,6500)*np.exp(-t/.38); ir/=np.sqrt((ir**2).sum()); X+=fftconvolve(Y,ir)[:N]*.9+Y*.5
    Q=np.stack([L,R],1)
    if coperto: O=np.stack([f(Q[:,c],None,taglia,4) for c in (0,1)],1)*1.25; w=np.interp(tt,*coperto)[:,None]; Q=Q*(1-w)+O*w
    if dopo: Q=dopo(Q)
    Q=np.tanh(Q*.95)*.93; k=np.linspace(0,1,N); Q*=np.clip((1-k)/.012,0,1)[:,None]; d=os.path.join(os.path.dirname(os.path.abspath(file)),'bozze'); os.makedirs(d,exist_ok=True)
    wavfile.write(d+'/musica.wav',SR,(Q*32000*.80).astype(np.int16)); print(round(N/SR,2),np.abs(Q).max(),np.sqrt((Q**2).mean()))
