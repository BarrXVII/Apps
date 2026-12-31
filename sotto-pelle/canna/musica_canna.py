"""Secondo video: base originale a 170 bpm, tutta sintetizzata: cassa distorta, basso a dente di sega che pompa, rumori sulle azioni."""
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000; B=60/170; BAR=4*B; N=int(25*BAR*SR)+1; r=np.random.default_rng(51)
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
note=[46.25,46.25,36.71,41.2]            # fa#, fa#, re, mi
def vuoto(b): return (3.5<=b<4) or (5.75<=b<6) or (13.5<=b<14) or (15.5<=b<15.6) or (16.5<=b<17) or (20<=b<21)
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
mel=[(0,370.0),(.25,440),(.375,493.9),(.75,440),(1,370.0),(1.25,329.6),(1.375,370.0),(1.625,277.2),(1.75,329.6)]
for s in range(4,20,2):
    for d,fr in mel:
        t=T(.7); x=f(np.tanh(saw(fr*2,t)*1.8),300,900+2600*np.exp(-t[0])*(.35+.65*(s-4)/18))*env(t,.002,.11)*1.1; metti(x,s+d,.115,.25,(BL,BR)); metti(x,s+d,.085,-.2)
for a,b_,fr in ((0,4,92.5),(8,10,92.5),(21,25,92.5)):   # tappeto
    t=T((b_-a)*BAR); x=f(saw(fr,t)+saw(fr*1.189,t)+saw(fr*1.498,t),120,700); metti(x*np.minimum(1,t/.5)*np.minimum(1,(t[-1]-t)/.4),a,.055,0,(BL,BR))
def soffio(d,su=True,hi=9000):
    t=T(d); k=t/d; k=k if su else 1-k; x=r.normal(0,1,len(t)); y=np.zeros(len(t)); m=8
    for i in range(m):
        c=300*(hi/300)**((i+.5)/m); y+=f(x,c*.7,c*1.4)*np.exp(-((k-(i+.5)/m)/.13)**2)
    return y*(k**1.5+.03)
def botto(): t=T(1.3); return np.tanh(np.sin(2*np.pi*(34*t+70*.09*(1-np.exp(-t/.09))))*np.exp(-t/.42)*2.4)+f(r.normal(0,1,len(t)),200,5000)*np.exp(-t/.09)*.5
bus=(BL,BR)
for c in (4,6,8,10,12,14,17,19): metti(soffio(.42),c-.42/BAR,.42); metti(botto(),c,.50); metti(f(r.normal(0,1,SR),4000)*np.exp(-T(1.)/.28),c,.07,0,bus)
metti(botto(),0,.5); metti(soffio(.5,False),0,.35)
for b in (.375,.5,4.125,6.5,7.0,8.75,10.15,10.75,13.06,14.25,14.875,15.95,17.5,17.875,19.2,21.5): t=T(.16); metti(np.tanh(np.sin(2*np.pi*(90*t+260*.02*(1-np.exp(-t/.02))))*np.exp(-t/.05)*3)*.6+f(r.normal(0,1,len(t)),1500)*np.exp(-t/.012)*.4,b,.42)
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
# soffio di fumo, risata muta, tuffo nella nuvola
t=T(1.0*BAR); metti(f(rum(t),500,2600)*np.sin(np.pi*np.minimum(t/t[-1]*1.1,1))**.6,.02,.42); metti(soffio(.8*BAR),3.2,.55)
for i in range(26): ph=T(.06); metti(np.sin(2*np.pi*(r.uniform(140,300)*ph+900*ph*ph))*np.exp(-ph/.02),.3+r.random()*3,.10,r.uniform(-.6,.6))
metti(vetro(880,.5),4.1,.22,0,bus); metti(botto(),5,.75); metti(vetro(622,.5),5,.22,0,bus); cocci(5,24,.08,.4)
# chiave nella serratura: entra, due scatti, il portone
t=T(.40*BAR); metti(f(rum(t),1500,5500)*(np.sin(2*np.pi*19*t)>.2)*t/t[-1],6.08,.14)
for b,g in ((6.5,1),(6.75,.8),(7.0,1.1)): metti(tonfo(),b,.8*g); metti(vetro(1450,.06),b,.35*g); metti(vetro(2350,.04),b+.02,.25*g)
t=T(.75*BAR); metti(np.tanh(3*np.sin(2*np.pi*np.cumsum(95+70*(t/t[-1])+18*np.sin(2*np.pi*5*t))/SR))*f(rum(t),None,60)*np.sin(np.pi*t/t[-1]),7.2,.45); metti(f(saw(110,T(.8*BAR)),200,3000)*np.linspace(0,1,len(T(.8*BAR))),7.15,.10,0,bus)
# sabbia che scorre e si ferma
t=T(.9*BAR); metti(f(rum(t),3500,11000)*(1-t/t[-1])**.7,8.02,.22)
for q,b in enumerate((8.12,8.37,8.66,9.02,9.5)): metti(vetro(1900-160*q,.03),b,.32,(-1)**q*.4)
# cassetta: play, nastro mangiato
for b in (10.03,10.06): metti(tonfo(),b,.35); metti(vetro(1300,.02),b,.3)
metti(tonfo(),10.5,.9); t=T(1.3*BAR); w=np.cumsum(420+260*np.sin(2*np.pi*6.5*t)*np.exp(-t)+200*np.sin(2*np.pi*2.1*t))/SR; metti(np.tanh(2*np.sin(2*np.pi*w))*(.4+.6*(np.sin(2*np.pi*23*t)>0))*np.exp(-t/1.0),10.5,.10,.2,bus)
for i in range(46): metti(f(rum(T(.03)),2500,9000)*np.exp(-T(.03)/.008),10.5+r.random()*1.3,.22,r.uniform(-.8,.8))
# panino: strati che cadono, uno per ottavo, poi il morso
for q in range(9): metti(tonfo(),12.05+q*.125,.45+.05*q); metti(f(rum(T(.12)),700,4500)*np.exp(-T(.12)/.03),12.05+q*.125,.22,(-1)**q*.4); metti(vetro(440*2**([0,2,4,5,7,9,11,12,16][q]/12),.12),12.05+q*.125,.13)
for i in range(60): metti(f(rum(T(.025)),1800,8000)*np.exp(-T(.025)/.006),13.62+r.random()**1.3*.32,.45,r.uniform(-.5,.5))
# cantiere: mattoni posati, poi crolla
for i in range(48): metti(vetro(r.uniform(700,1500),.018),14+i*1.5/48,.16,r.uniform(-.7,.7))
for b in (14.25,14.75,15.25): metti(vetro(310,.10),b,.35,.3); metti(vetro(497,.08),b,.25,.3)
metti(botto(),15.6,1.1); t=T(1.2); metti(f(rum(t),50,700)*np.exp(-t/.4),15.6,.9)
for i in range(110): metti(np.tanh(2*vetro(r.uniform(260,900),.02)),15.62+r.random()**1.4*1.1,.20*r.uniform(.3,1),r.uniform(-.9,.9))
# tre omini che affondano
for q,b in enumerate((17.5,17.75,18.0)):
    metti(tonfo(),b,.7); t=T(.5); metti(np.sin(2*np.pi*np.cumsum(np.interp(t,[0,.5],[420-60*q,70])*(1+.10*np.sin(2*np.pi*9*t)))/SR)*np.exp(-t/.25),b,.35,(-.4,.4,0)[q])
    for i in range(9): ph=T(.06); metti(np.sin(2*np.pi*(r.uniform(160,380)*ph+1700*ph*ph))*np.exp(-ph/.02),b+.15+r.random()*.6,.20,(-.4,.4,0)[q])
# auto: motore, freni, schianto, poi silenzio
t=T(1.35*BAR); v=np.interp(t/BAR,[0,1.1,1.35],[1,1.35,.8]); metti((np.tanh(3*np.sin(2*np.pi*np.cumsum(72*v)/SR))*.6+f(saw(144,t),100,1200)*.5+f(rum(t),200,1800)*.35)*np.minimum(t/.06,1),19,.32)
t=T(.25*BAR); metti(np.tanh(2*(np.sin(2*np.pi*(1180*t+30*np.sin(2*np.pi*31*t)*.05))+np.sin(2*np.pi*1420*t)))*np.minimum(t/.02,1)*(.7+.3*r.random(len(t))),20.1,.17)
metti(botto(),20.35,1.25); metti(tonfo(),20.35,1); cocci(20.35,130,.17,.6); t=T(.8); metti(f(rum(t),150,4000)*np.exp(-t/.12),20.35,.8); metti(f(rum(t),2000,9000)*np.exp(-t/.4),20.45,.10,0,bus)
metti(voce(1.1,130,85,(460,340),(900,750)),21.6,.30)
for b in (23.0,23.25): metti(tonfo(),b,.7); metti(vetro(900,.03),b,.3)
# riverbero
t=T(1.6); 
for X,Y,s in ((L,BL,1),(R,BR,2)):
    q=np.random.default_rng(s); ir=f(q.normal(0,1,len(t)),250,6500)*np.exp(-t/.38); ir/=np.sqrt((ir**2).sum()); X+=fftconvolve(Y,ir)[:N]*.9+Y*.5
M=np.stack([L,R],1); g=np.ones(N); 
tt=np.arange(N)/SR/BAR
# il nastro rallenta: a 8.6 battute la musica scende di velocita' e riparte a 10; alla fine rallenta fino a fermarsi
def nastro(M,b0,b1,curva):
    a=int(b0*BAR*SR); z=min(len(M),int(b1*BAR*SR)); n=z-a; v=np.interp(np.arange(n)/n,*curva); q=a+np.cumsum(v); q=np.minimum(q,len(M)-2)
    for c in (0,1): M[a:z,c]=np.interp(q,np.arange(len(M)),M[:,c].copy())*np.minimum(1,v*5)
    return M
M=nastro(M,8.6,10,([0,.35,.85,1],[1,.42,.36,.9])); M=nastro(M,21.4,25,([0,.40,.46,1],[1,.10,0,0]))
O=np.stack([f(M[:,c],None,520,4) for c in (0,1)],1)*1.2; w=np.interp(tt,[0,3.2,4,21,21.05,25],[.65,.55,0,0,.55,.8])[:,None]; M=M*(1-w)+O*w
# clic del tasto pausa e, molto piano, il fruscio del nastro fermo
for b in (23.02,23.27):
    a=int(b*BAR*SR); y=(vetro(700,.02)*.4+.0); M[a:a+len(y)]+=y[:,None]
a=int(23*BAR*SR); M[a:]+=(f(rum(np.arange(len(M)-a)/SR),1500,7000)*.012)[:,None]
M=np.tanh(M*.95)*.93; k=np.linspace(0,1,N); M*=np.clip((1-k)/.012,0,1)[:,None]
import os; wavfile.write(os.path.join(os.path.dirname(os.path.abspath(__file__)),'bozze/musica.wav'),SR,(M*32000*.80).astype(np.int16)); print(N/SR,np.abs(M).max(),np.sqrt((M**2).mean()))
