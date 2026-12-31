"""Secondo video: base originale a 174 bpm, tutta sintetizzata: cassa distorta, basso a dente di sega che pompa, rumori sulle azioni."""
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000; B=60/174; BAR=4*B; N=int(25*BAR*SR)+1; r=np.random.default_rng(11)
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
note=[43.65,43.65,51.9,41.2]            # fa, fa, lab, mi
def vuoto(b): return (3.75<=b<4) or (5.75<=b<6) or (9.75<=b<10) or (15.75<=b<16) or (19.25<=b<19.5) or (22.75<=b<23) or b>=24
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
mel=[(0,349.2),(.1875,349.2),(.375,415.3),(.625,392),(.875,349.2),(1,311.1),(1.1875,311.1),(1.375,349.2),(1.625,523.3),(1.875,493.9)]
for s in range(4,24,2):
    for d,fr in mel:
        t=T(.7); x=f(np.tanh(saw(fr*2,t)*1.8),300,900+2600*np.exp(-t[0])*(.35+.65*(s-4)/18))*env(t,.002,.11)*1.1; metti(x,s+d,.115,.25,(BL,BR)); metti(x,s+d,.085,-.2)
for a,b_,fr in ((0,4,87.3),(10,12,130.8),(21,25,87.3)):   # tappeto
    t=T((b_-a)*BAR); x=f(saw(fr,t)+saw(fr*1.189,t)+saw(fr*1.498,t),120,700); metti(x*np.minimum(1,t/.5)*np.minimum(1,(t[-1]-t)/.4),a,.055,0,(BL,BR))
def soffio(d,su=True,hi=9000):
    t=T(d); k=t/d; k=k if su else 1-k; x=r.normal(0,1,len(t)); y=np.zeros(len(t)); m=8
    for i in range(m):
        c=300*(hi/300)**((i+.5)/m); y+=f(x,c*.7,c*1.4)*np.exp(-((k-(i+.5)/m)/.13)**2)
    return y*(k**1.5+.03)
def botto(): t=T(1.3); return np.tanh(np.sin(2*np.pi*(34*t+70*.09*(1-np.exp(-t/.09))))*np.exp(-t/.42)*2.4)+f(r.normal(0,1,len(t)),200,5000)*np.exp(-t/.09)*.5
bus=(BL,BR)
for c in (4,6,8,10,12,14,16,18,21): metti(soffio(.42),c-.42/BAR,.42); metti(botto(),c,.50); metti(f(r.normal(0,1,SR),4000)*np.exp(-T(1.)/.28),c,.07,0,bus)
metti(botto(),0,.5); metti(soffio(.5,False),0,.35)
for b in (.10,.375,4.10,5,21.25,23,23.25): t=T(.16); metti(np.tanh(np.sin(2*np.pi*(90*t+260*.02*(1-np.exp(-t/.02))))*np.exp(-t/.05)*3)*.6+f(r.normal(0,1,len(t)),1500)*np.exp(-t/.012)*.4,b,.42)
# azioni
def vetro(fr,d=.25): t=T(d*4); return sum(a*np.sin(2*np.pi*fr*m*t)*np.exp(-t/(d/m)) for m,a in ((1,1),(2.76,.6),(5.4,.35)))
def rum(t): return r.normal(0,1,len(t))
def cade(a,b_,d): t=T(d); return np.sin(2*np.pi*np.cumsum(a*(b_/a)**(t/d))/SR)*np.exp(-t/(d*.6))
def voce(d,a,b_,f1,f2):
    t=T(d); k=t/d; x=saw(a*(b_/a)**k,t); y=0
    for (u,v,w) in ((*f1,1),(*f2,.6)): y=y+sum(f(x,c*.8,c*1.2,1)*np.clip(1-np.abs(k*4-i),0,1) for i,c in enumerate(np.linspace(u,v,5)))*w
    return (y+f(rum(t),800,4000)*.06)*np.sin(np.pi*k)**.6
metti(voce(.85,150,88,(500,760),(900,1250)),0,.42); metti(voce(.85,150,88,(500,760),(900,1250)),0,.12,0,bus)          # sbadiglio
for b in (1.5,1.68,1.86,2.04): t=T(.20); metti(f(rum(t),900,5200)*np.sin(np.pi*t/.2)**2*(.6+.4*np.sin(2*np.pi*31*t)),b,.24)   # sorsi
t=T(.9); metti(np.sin(2*np.pi*(420*t+900*t*t))*env(t,.01,.3)*.5+vetro(1480,.3)[:len(t)]*.5,2.62,.19); metti(botto(),2.62,.6); metti(vetro(2220,.4),2.62,.10,0,bus)   # occhi
metti(voce(.55,110,230,(420,800),(900,1300)),3.4,.40); metti(soffio(.45),3.67,.40)
# cascata, pioggia sul cervello, poltrona, adesivi sulla spia
t=T(2*BAR); ac=f(rum(t),250,2600)*(.7+.3*np.sin(2*np.pi*3.1*t)); metti(ac*np.minimum(t/.05,1)*np.minimum(1,(t[-1]-t)/.15),6,.17)
for i in range(46): d=.05; ph=T(d); metti(np.sin(2*np.pi*(r.uniform(350,900)*ph+2600*ph*ph))*np.exp(-ph/.016),6.05+r.random()*1.85,.12,r.uniform(-.8,.8))
for i in range(14):
    b=8.15+i*.105; metti(cade(2400-60*i,300,.20),b-.10,.12,(-1)**i*.6); t=T(.3); metti(np.tanh(np.sin(2*np.pi*(60*t+120*.03*(1-np.exp(-t/.03))))*np.exp(-t/.08)*2.5),b,.32,(-1)**i*.3); metti(vetro((698,831,1047,1245)[i%4],.12),b,.09,(-1)**i*.5); metti(vetro((698,831,1047,1245)[i%4],.2),b,.05,0,bus)
def tonfo(): t=T(.5); return np.tanh(np.sin(2*np.pi*(48*t+90*.05*(1-np.exp(-t/.05))))*np.exp(-t/.14)*2)+f(rum(t),150,1500)*np.exp(-t/.05)*.5
def molla(): t=T(.7); return np.sin(2*np.pi*150*t+4*np.sin(2*np.pi*23*t)*np.exp(-t/.2))*np.exp(-t/.2)
metti(cade(1300,200,.6),10.06,.18); metti(tonfo(),10.5,.9); metti(molla(),10.51,.22); metti(voce(.8,120,74,(480,360),(900,700)),10.7,.34)
for q in range(3): metti(voce(.35,95-8*q,80-8*q,(330,380),(700,760)),11.2+q*.25,.22)
metti(soffio(.35),12.24,.4); metti(tonfo(),12.5,1.0); metti(botto(),12.5,.5); metti(molla(),12.51,.26); metti(vetro(1397,.4),12.5,.2); metti(cade(500,1900,.35)*1.0,12.53,.16,-.5)
for i in range(7): metti(molla()[:int(.25*SR)],12.95+i*.125,.16,(-1)**i*.6); metti(vetro(900+120*i,.05),12.95+i*.125,.16,(-1)**i*.6)
for k_,b in enumerate((14.5,14.625,14.75,14.875,15.0)): metti(f(rum(T(.08)),500,5000)*np.exp(-T(.08)/.012),b,.55); metti(tonfo(),b,.42); metti(vetro(1000+140*k_,.05),b,.14)
for q in range(4): t=T(.11); metti(np.sign(np.sin(2*np.pi*740*t))*.4*np.minimum(1,(t[-1]-t)/.02),14+q*.125,.12)
t=T(.95*BAR); metti(np.sin(2*np.pi*np.cumsum(110*2**(t/t[-1]*2))/SR)*(t/t[-1])**1.5,14.72,.20)
for i in range(12): metti(vetro(1900+(i%2)*500,.02),16.35+i*.0875,.10,.2)                              # ticchettio
for b in (16.75,17.0,17.25,17.375): metti(vetro(1100,.12),b,.20); metti(f(rum(T(.4)),1500,9000)*np.exp(-T(.4)/.08),b,.30); metti(cade(700,90,.3),b,.25)
t=T(1.5*BAR); metti(np.tanh((saw(np.linspace(55,110,len(t))*1.0,t)*0+np.sin(2*np.pi*np.cumsum(55*2**(t/t[-1]))/SR)*2+f(rum(t),60,400)*1.5))*(t/t[-1])**2,18,.30)      # il muro trema
metti(botto(),19.5,1.0); t=T(1.9); metti(f(rum(t),50,3000)*np.minimum(t/.02,1)*np.exp(-t/.55),19.5,.50); metti(cade(300,32,1.4),19.5,.5)
for i in range(22): metti(vetro(r.uniform(700,2400),.06),19.51+r.uniform(0,.5),.09,r.uniform(-.8,.8))
t=T(1.0); metti(np.sin(2*np.pi*np.cumsum(np.interp(t,[0,1],[900,60]))/SR)*np.exp(-t/.45),22.6,.24)     # si spegne
metti(voce(.9,80,58,(330,420),(700,820)),24.1,.42)                                                      # russa
for b in (.08,.2,.375,.5,6.1,6.5,6.875,8.1,8.5,10.1,11.1,11.25,12.1,14.1,14.375,15,15.25,16.08,16.3,16.68,17.125,18.1,18.375,19.75,20.125): metti(soffio(.12,True,6000),b-.03,.16,.2)     # parole che entrano
# riverbero
t=T(1.6); 
for X,Y,s in ((L,BL,1),(R,BR,2)):
    q=np.random.default_rng(s); ir=f(q.normal(0,1,len(t)),250,6500)*np.exp(-t/.38); ir/=np.sqrt((ir**2).sum()); X+=fftconvolve(Y,ir)[:N]*.9+Y*.5
M=np.stack([L,R],1); g=np.ones(N); 
M=np.tanh(M*.95)*.93; k=np.linspace(0,1,N); M*=np.clip((1-k)/.012,0,1)[:,None]
import os; wavfile.write(os.path.join(os.path.dirname(os.path.abspath(__file__)),'bozze/musica.wav'),SR,(M*32000*.80).astype(np.int16)); print(N/SR,np.abs(M).max(),np.sqrt((M**2).mean()))
