"""Monta voce, musichetta originale (legnetti e corde pizzicate) ed effetti di carta: audio.wav + timeline.json. Serve scipy."""
import json,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,resample_poly
SR=48000;rng=np.random.default_rng(4);P=json.load(open('tempi.json'))
T=lambda d:np.arange(int(d*SR))/SR
bp=lambda x,lo,hi,o=2:sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
def add(b,x,t,g=1.):
    i=int(t*SR)
    if i<0:x=x[-i:];i=0
    n=min(len(x),len(b)-i)
    if n>0:b[i:i+n]+=x[:n]*g
hz=lambda m:440*2**((m-69)/12)
def pizz(m,d=.5):   # corda pizzicata (Karplus-Strong)
    p=int(SR/hz(m));x=rng.uniform(-1,1,p);n=int(d*SR);o=np.empty(n)
    for i in range(0,n,p):
        k=min(p,n-i);o[i:i+k]=x[:k];x=.5*(x+np.roll(x,1))*.985
    return bp(o,80,6000)*np.minimum(1,(d-T(d)[:n])/.05)
def legno(f=900,d=.1):t=T(d);return np.sin(6.283*f*t)*np.exp(-t*60)+.4*np.sin(6.283*f*2.7*t)*np.exp(-t*90)
def carta(d=.22,lo=1500,hi=9000):t=T(d);n=rng.normal(size=len(t));e=np.sin(np.pi*t/d)**1.5*(.55+.45*np.abs(bp(rng.normal(size=len(t)),15,70)*9).clip(0,1.4));return bp(n,lo,hi)*e
def tonfo(f=85,d=.35):t=T(d);return np.tanh(2*(np.sin(6.283*np.cumsum(f*(1+1.5*np.exp(-t*40)))/SR)*np.exp(-t*13)+.35*bp(rng.normal(size=len(t)),300,3000)*np.exp(-t*50)))
def plop(f=420):t=T(.11);return np.sin(6.283*np.cumsum(f*(1+t*12))/SR)*np.exp(-t*32)
def schiaffo():t=T(.12);return bp(rng.normal(size=len(t)),900,7000)*np.exp(-t*55)*1.6
def crepa():
    t=T(.7);y=bp(rng.normal(size=len(t)),150,2500)*np.exp(-t*7);
    for _ in range(14):add(y,tonfo(150+rng.random()*200,.1),rng.random()*.5,.35)
    return y
def din(m):t=T(.9);return sum(np.sin(6.283*hz(m)*k*t)*np.exp(-t*(5+3*i))/(i+1) for i,k in enumerate((1,2.76,5.4)))
# ogni scena: pausa prima, pausa dopo
DOPO=[.38,.42,.55,.35,1.35,0];t=.12;W=[];SC=[];V=[]
for s,ws in enumerate(P):
    a,sr=sf.read(f'voce/{s}.wav');a=resample_poly(a,SR,sr) if sr!=SR else a;nz=np.where(np.abs(a)>.015)[0];i0=max(0,nz[0]-int(.02*SR));i1=min(len(a),nz[-1]+int(.06*SR));a=a[i0:i1]
    SC.append(0 if s==0 else round(t-.16,3));V.append((t,a/np.sqrt((a[np.abs(a)>.03]**2).mean())*.13))
    for p in ws:W.append(dict(s=s,f=p['f'],w=p['w'],hot=p['hot'],a=round(t+max(0,p['a']-i0/SR),3),b=round(t+p['b']-i0/SR,3)))
    t+=len(a)/SR+DOPO[s]
END=round((t+.5)*15)/15;N=int(END*SR);voce=np.zeros(N);mus=np.zeros(N);fx=np.zeros(N)
for a,v in V:add(voce,v,a)
w=lambda s,p,n=0:([o['a'] for o in W if o['s']==s and p in o['w'].lower()]+[9e9]*3)[n]
fine=lambda s:max(o['b'] for o in W if o['s']==s)
# musica: il giro finisce esatto a fine video, cosi' il video si riaggancia
bat=round(END*118/60/4)*4;b=END/bat;print('bpm',round(60/b,1))
AC=[(48,(60,64,67)),(45,(60,64,69)),(41,(60,65,69)),(43,(59,62,67))];ME=[72,None,76,None,79,76,None,74,72,None,69,None,72,74,76,None,77,None,76,72,None,69,72,None,74,None,71,None,74,79,77,None]
m0,m1=w(1,'errore'),SC[2]; z0,z1=w(4,'niente',1),fine(4)+.2
muto=lambda q:m0-.05<q<m1 or z0-.05<q<z1   # silenzio sull'errore e sullo stop
for i in range(bat):
    q=i*b;r,c=AC[(i//4)%4]
    if muto(q):continue
    add(mus,pizz(r if i%2==0 else r+7,.45),q,.8)
    for k in c:add(mus,pizz(k,.22),q+b/2,.26)
    add(mus,legno(820 if i%2 else 1150),q,.16);add(mus,legno(1500,.05),q+b/2,.08)
    for h in(0,1):
        n=ME[(i*2+h)%32]
        if n and q>.1:add(mus,pizz(n,.4),q+h*b/2,.42)
E=lambda x,q,g=1.:q<END and add(fx,x,q,g)
for s in SC[1:]:E(carta(.34),s-.17,.9)
E(crepa(),w(0,'spostiamo')+.12,.5);E(tonfo(60,.5),w(0,'spostiamo')+.12,.7);E(carta(.15),w(0,'porta'),.5);E(din(84),w(0,'porta')+.12,.16)
E(plop(),SC[1]+.05,.5);E(plop(560),w(1,'fate'),.25);e=w(1,'errore');E(tonfo(70,.5),e+.03,1.3);E(schiaffo(),e+.03,1)
for i in range(3):E(schiaffo(),e+.24+i*.13,.6);E(din(88+i*2),e+.24+i*.13,.1)
c=w(2,'centomila');E(carta(.18),SC[2]+.14,.5)
for i in range(10):E(legno(330+i*38,.12),c+.06+i*.045,.5)
E(plop(),c+.15,.4);a=w(2,'altri')
for i in range(5):E(tonfo(120-i*12,.3),a+.17+i*.085,.85);E(legno(500-i*40,.1),a+.17+i*.085,.4)
E(tonfo(55,.6),w(2,'quarantaseimila')+.05,.9)
E(carta(.3),SC[3]+.05,.5);E(plop(700),SC[3]+.14,.5)
for i,k in enumerate(('cosa','quanto','quanti')):E(plop(420+i*110),w(3,k)-(.1 if i==0 else 0),.8);E(schiaffo(),w(3,k),.3)
E(din(91),fine(3)-.1,.14);E(carta(.2,2500,11000),fine(3)-.1,.5)
for i in range(3):E(plop(330),SC[4]+.17+i*.13,.25)
n=w(4,'niente',1);E(carta(.16),n,.7);E(schiaffo(),n+.12,.8);E(carta(.16),n+.1,.7);E(schiaffo(),n+.23,.8);E(tonfo(75,.45),w(4,'lavoro'),1.2)
f=fine(4)+.18;E(plop(620),f,.6);E(din(84),f+.3,.2);E(din(91),f+.4,.2);E(carta(.3),f+.55,.7);E(tonfo(80,.35),f+.72,.9)
E(tonfo(110,.25),SC[5]+.16,.6);E(carta(.2),END-.5,.5)
voce=bp(voce,75,13000,1);env=np.convolve(np.abs(voce),np.ones(4800)/4800,'same');duck=1-.5*np.minimum(1,env/.03)
sala=np.zeros(N)   # un filo di stanza, per togliere il secco
for d,g in((.011,.22),(.019,.16),(.031,.1),(.047,.07)):add(sala,bp(voce+.6*fx*.2,200,5000),d,g)
mus/=np.abs(mus).max();mix=voce+sala*.6+mus*.2*duck+fx*.17*(.55+.45*duck);mix=np.tanh(mix*3)/3
mix*=.8/np.abs(mix).max();sf.write('audio.wav',mix.astype('f'),SR,subtype='PCM_16')
lv=[float(np.abs(voce[int(i/30*SR):int(i/30*SR)+1600]).mean()) for i in range(int(END*30))];mx=np.percentile(lv,97)
json.dump(dict(end=END,scenes=SC,words=W,talk=[round(min(1,x/mx),2) for x in lv]),open('timeline.json','w'),ensure_ascii=False)
print('durata',round(END,2),SC)
