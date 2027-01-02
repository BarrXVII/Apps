"""Strumenti ed effetti di carta, montaggio di voce e musica. Ogni episodio ha il suo suoni.py, che si lancia dalla cartella dell'episodio. Serve scipy."""
import json,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,resample_poly
SR=48000;rng=np.random.default_rng(4);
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
AC=[(48,(60,64,67)),(45,(60,64,69)),(41,(60,65,69)),(43,(59,62,67))];ME=[72,None,76,None,79,76,None,74,72,None,69,None,72,74,76,None,77,None,76,72,None,69,72,None,74,None,71,None,74,79,77,None]
def monta(DOPO,effetti,muti=lambda w,fine,SC:[],bpm=118,AC=AC,ME=ME):
    P=json.load(open('tempi.json'))
    t=.12;W=[];SC=[];V=[]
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
    bat=round(END*bpm/60/4)*4;b=END/bat;print('battiti',round(60/b,1))
    Z=muti(w,fine,SC);muto=lambda q:any(a-.05<q<b for a,b in Z)   # silenzi prima dei colpi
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
    effetti(E,w,fine,SC,END)
    voce=bp(voce,75,13000,1);env=np.convolve(np.abs(voce),np.ones(4800)/4800,'same');duck=1-.5*np.minimum(1,env/.03)
    sala=np.zeros(N)   # un filo di stanza, per togliere il secco
    for d,g in((.011,.22),(.019,.16),(.031,.1),(.047,.07)):add(sala,bp(voce+.6*fx*.2,200,5000),d,g)
    mus/=np.abs(mus).max();mix=voce+sala*.6+mus*.2*duck+fx*.17*(.55+.45*duck);mix=np.tanh(mix*3)/3
    mix*=.62/np.abs(mix).max();sf.write('audio.wav',mix.astype('f'),SR,subtype='PCM_16')
    lv=[float(np.abs(voce[int(i/30*SR):int(i/30*SR)+1600]).mean()) for i in range(int(END*30))];mx=np.percentile(lv,97)
    json.dump(dict(end=END,scenes=SC,words=W,talk=[round(min(1,x/mx),2) for x in lv]),open('timeline.json','w'),ensure_ascii=False)
    print('durata',round(END,2),SC)
