"""Libreria sonora dei reel di Valvola: voce, musica, effetti, tempi e mix. Uso: python suono.py episodio...."""
import json, os, re, wave, unicodedata, importlib.util
import numpy as np
from scipy.signal import butter, sosfilt, resample_poly, fftconvolve
SR=44100; rng=np.random.default_rng(7)
def T(d): return np.arange(int(d*SR))/SR
def f(m): return 440*2**((m-69)/12)
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
def add(b,x,t0,g=1.):
    i=int(t0*SR)
    if i<0: x=x[-i:]; i=0
    n=min(len(x),len(b)-i)
    if n>0: b[i:i+n]+=x[:n]*g
def piano(m,d=.5,v=1):
    t=T(d+.25); y=0
    for det in (-.003,.004):
        for k in range(1,8):
            y=y+np.sin(2*np.pi*f(m)*(1+det)*k*np.sqrt(1+.0004*k*k)*t)*np.exp(-t*(3+k*1.3))/k**1.15
    return y*np.minimum(1,t/.003)*np.where(t>d,np.exp(-(t-d)*25),1)*v*.3
def tuba(m,d=.26):
    t=T(d); y=sum(np.sin(2*np.pi*f(m)*k*t)/k**1.4 for k in range(1,6))
    return y*np.minimum(1,t/.02)*np.minimum(1,(d-t)/.05)*.5
def clar(m,d):
    t=T(d); vib=1+.006*np.sin(2*np.pi*5.8*t)*np.minimum(1,t/.15); ph=2*np.pi*np.cumsum(f(m)*vib*(1-.03*np.exp(-t*40)))/SR
    y=sum(np.sin(k*ph)/k**(1.1 if k%2 else 2.) for k in range(1,10))
    return y*np.minimum(1,t/.02)*np.minimum(1,(d-t)/.04)*.3
def brush(d=.09,lo=3500,hi=12000):
    t=T(d); return bp(rng.normal(size=len(t)),lo,hi)*np.exp(-t*38)*.5
def block(fr=900):
    t=T(.09); return np.sin(2*np.pi*fr*t)*np.exp(-t*55)
def whistle(f0,f1,d):
    t=T(d); fr=f0*(f1/f0)**(t/d)*(1+.015*np.sin(2*np.pi*7*t)); return np.sin(2*np.pi*np.cumsum(fr)/SR)*np.minimum(1,t/.03)*np.minimum(1,(d-t)/.05)*.5
def boing(f0=150,d=.55):
    t=T(d); fr=f0*(1+.55*np.sin(2*np.pi*13*t)*np.exp(-t*4)+.8*t); ph=2*np.pi*np.cumsum(fr)/SR
    return (np.sin(ph)+.5*np.sin(2*ph)+.3*np.sin(3*ph))*np.exp(-t*5)*.6
def pop(fr=500):
    t=T(.09); return np.sin(2*np.pi*np.cumsum(fr*(1+t*14))/SR)*np.exp(-t*35)
def boom(d=1.6):
    t=T(d); n=rng.normal(size=len(t)); lowp=sosfilt(butter(2,420,fs=SR,output='sos'),n)*np.exp(-t*3.2)*3
    return np.tanh((lowp+np.sin(2*np.pi*np.cumsum(95*np.exp(-t*5)+32)/SR)*np.exp(-t*3)*1.6+n*np.exp(-t*22)*.8)*1.6)
def cymb(d=1.3):
    t=T(d); return bp(rng.normal(size=len(t)),3000,14000)*np.exp(-t*3.5)*.7
def ding(m,d=.7):
    t=T(d); return sum(np.sin(2*np.pi*f(m)*k*t)*np.exp(-t*(5+3*i))/(i+1) for i,k in enumerate((1,2.76,5.4)))*.5
def clank(): 
    t=T(.25); return (sum(np.sin(2*np.pi*q*t) for q in (410,733,1170,1890))*np.exp(-t*22)*.3+rng.normal(size=len(t))*np.exp(-t*90)*.6)
def whoosh(d=.5):
    t=T(d); return bp(rng.normal(size=len(t)),500,3500)*np.sin(np.pi*t/d)**2*1.2
def fizz(d):
    t=T(d); return bp(rng.normal(size=len(t)),2500,9000)*(.3+.7*(rng.random(len(t))>.997).astype(float).cumsum()%2)*np.minimum(1,t/.1)*.35

def bells(d=.12):
    t=T(d); return (bp(rng.normal(size=len(t)),5000,15000)*.5+sum(np.sin(2*np.pi*q*t) for q in (4210,5330,6780,8120))*.12)*np.exp(-t*32)
def gulp():
    t=T(.16); return np.sin(2*np.pi*np.cumsum(420*np.exp(-t*9)+110)/SR)*np.exp(-t*14)
def zap(d=.5):
    t=T(d); return np.sign(np.sin(2*np.pi*95*t))*np.abs(bp(rng.normal(size=len(t)),900,8000))*np.exp(-t*5)
IV={'M':(0,4,7,12),'7':(0,4,7,10),'m':(0,3,7,12)}
# tre umori, tutti originali: accordi (basso,tipo) e melodia [(nota,ottavi)] per battuta
UMORI={
'sornione':dict(acc=[(48,'M'),(45,'7'),(50,'m'),(43,'7'),(48,'M'),(48,'7'),(41,'M'),(43,'7')],
 mel=[[(None,2),(76,1),(74,1),(72,2),(67,2)],[(69,3),(70,1),(73,4)],[(None,1),(74,1),(77,1),(76,1),(74,2),(69,2)],[(71,3),(74,1),(77,4)],[(None,2),(76,1),(74,1),(72,1),(74,1),(76,2)],[(79,3),(76,1),(70,4)],[(None,1),(72,1),(77,2),(76,1),(72,3)],[(74,2),(71,2),(67,4)]],voce='clar'),
'notte':dict(acc=[(45,'m'),(43,'7'),(41,'M'),(40,'7'),(45,'m'),(50,'m'),(47,'7'),(40,'7')],
 mel=[[(76,4),(None,2),(72,2)],[(74,3),(71,1),(67,4)],[(None,2),(69,2),(72,2),(77,2)],[(76,3),(74,1),(68,4)],[(None,2),(81,2),(80,1),(81,1),(76,2)],[(77,3),(76,1),(74,4)],[(None,1),(75,1),(78,2),(81,2),(78,2)],[(76,2),(74,2),(71,4)]],voce='vibra'),
'sfida':dict(acc=[(45,'m'),(45,'m'),(50,'m'),(52,'7'),(45,'m'),(43,'7'),(41,'M'),(52,'7')],
 mel=[[(69,1),(69,1),(76,2),(75,1),(76,3)],[(None,1),(72,1),(71,1),(69,1),(64,4)],[(74,1),(74,1),(81,2),(80,1),(81,3)],[(None,2),(80,1),(76,1),(74,1),(71,3)],[(81,2),(76,1),(72,1),(69,4)],[(None,1),(79,1),(77,1),(74,1),(71,4)],[(72,1),(77,1),(81,2),(79,1),(77,3)],[(76,2),(74,1),(71,1),(68,4)]],voce='clar')}
VOLUME=.62
def contrabbasso(m,d=.5):
    t=T(d); y=sum(np.sin(2*np.pi*f(m)*k*t*(1+.0006*k))*np.exp(-t*(3.5+k*1.6))/k**1.1 for k in range(1,8))
    return (y+rng.normal(size=len(t))*np.exp(-t*160)*.25)*np.minimum(1,t/.004)*np.minimum(1,(d-t)/.04)*.6
def vibra(m,d):
    t=T(d+.7); return (np.sin(2*np.pi*f(m)*t)+.25*np.sin(2*np.pi*f(m)*4*t)*np.exp(-t*9))*np.exp(-t*2.2)*(1+.25*np.sin(2*np.pi*5.2*t))*np.minimum(1,t/.004)*.42
def stanza(x,lung=.45,scuro=3800):
    n=int(lung*SR); ir=np.random.default_rng(3).normal(size=n)*np.exp(-np.arange(n)/SR*(6.9/lung)); ir=bp(ir,250,scuro); ir/=np.sqrt((ir**2).sum())
    return fftconvolve(x,ir)[:len(x)]
def goccia_s(fr=900):
    t=T(.12); return np.sin(2*np.pi*np.cumsum(fr*(1+t*9))/SR)*np.exp(-t*38)*.8
def passo(): return bp(rng.normal(size=int(.07*SR)),200,1800)*np.exp(-T(.07)*60)*1.6
def carta(d=.25):
    t=T(d); return bp(rng.normal(size=len(t)),1800,9000)*(.4+.6*np.abs(np.sin(t*70)))*np.sin(np.pi*t/d)*.9
def gong(d=1.6):
    t=T(d); return sum(np.sin(2*np.pi*q*t)*np.exp(-t*(2.5+i)) for i,q in enumerate((523,1310,2090,2870)))*.4
def miao(d=.5,f0=620):
    t=T(d); u=t/d; fr=f0*(1+.55*np.sin(np.pi*u**.7)); ph=2*np.pi*np.cumsum(fr)/SR; y=sum(np.sin(k*ph)/k**(1+1.1*u) for k in range(1,9)); return bp(y,500,3800)*np.sin(np.pi*u)**.7*.45
def squillo(d=.8):
    t=T(d); return (np.sin(2*np.pi*425*t)+.4*np.sin(2*np.pi*850*t))*np.minimum(1,t/.01)*np.minimum(1,(d-t)/.02)*.35
def musica(umore,BPM,fine,N,silenzi):
    """Suonata 'a mano': tempi e forza un po' irregolari, si ferma sulle battute."""
    U=UMORI[umore]; r=np.random.default_rng(11); m=np.zeros(N); b=60/BPM; sw=lambda i:(i//2)*b+(i%2)*b*.64
    h=lambda s=.007:r.normal()*s
    for bar in range(int(fine/(4*b))+1):
        t0=bar*4*b+.12; ro,q=U['acc'][bar%8]; nx=U['acc'][(bar+1)%8][0]; I=IV[q]
        for bt,n in enumerate([ro,ro+I[1],ro+I[2],nx+(1 if nx<ro else -1)]):
            if t0+bt*b<fine-.05: add(m,contrabbasso(n-12,b*.95),t0+bt*b+h(),.85+h(.08))
        for bt in (1,3):
            if r.random()<.85:
                for k in I[1:]: add(m,piano(ro+12+k,.11 if umore!='notte' else .4),t0+bt*b+h()+(b*.64 if r.random()<.25 else 0),.17+h(.03))
        for bt in range(4): add(m,brush(.1 if bt%2 else .06),t0+bt*b+h(.004),.16+h(.03)); add(m,brush(.05),t0+bt*b+b*.64+h(.004),.07)
        if (bar//8)%3!=1 or bar%8>3:
            i=0
            for n,d in U['mel'][bar%8]:
                if n and t0+sw(i)<fine-.1:
                    du=(sw(i+d)-sw(i))*.9; g=.42+h(.05)
                    if U['voce']=='vibra': add(m,vibra(n,du),t0+sw(i)+h(.012),g)
                    else: add(m,clar(n,du),t0+sw(i)+h(.012),g*.8); add(m,piano(n,du*.7),t0+sw(i)+h(.01),g*.35)
                i+=d
    env=np.ones(N)
    for a,z in silenzi: i,j=int(a*SR),int(z*SR); env[i:j]=0
    m[int(fine*SR):]=0; m*=np.convolve(env,np.ones(1500)/1500,'same')
    for k,n in enumerate((67,64,60)): add(m,piano(n,.15),fine+k*b*.5,.5)
    for n in (36,48,60,64,67,72) if umore=='sornione' else (33,45,57,60,64,69): add(m,piano(n,1.6),fine+1.8*b,.5)
    add(m,contrabbasso(36 if umore=='sornione' else 33,1.4),fine+1.8*b,.9)
    m=bp(m,60,7000,1); return m/np.abs(m).max()
def episodio(nome):
    R=os.path.dirname(os.path.abspath(__file__)); H=f'{R}/episodi/{nome}'
    def mod(k): sp=importlib.util.spec_from_file_location(k,f'{H}/{k}.py'); M=importlib.util.module_from_spec(sp); sp.loader.exec_module(M); return M
    C,F=mod('copione'),mod('suoni'); TT=json.load(open(H+'/tempi.json')); t=.3; words=[]; V=[]; scenes=[]; fb=0
    for i,P in enumerate(TT):
        with wave.open(f'{H}/voce/{i}.wav') as w: sr=w.getframerate(); a=np.frombuffer(w.readframes(w.getnframes()),'<i2')/32768
        a=resample_poly(a,147,80); e=np.convolve(np.abs(a),np.ones(900)/900,'same'); vivo=e>.012; nz=np.where(vivo)[0]
        # accorcia le pause troppo lunghe: sono le "parti lente" della voce
        tieni=np.ones(len(a),bool); tieni[:max(0,nz[0]-500)]=False; tieni[nz[-1]+3000:]=False; k=nz[0]; mx=int(getattr(C,'PAUSA',.38)*SR)
        g=np.where(np.diff(nz)>mx)[0]
        for q in g: tieni[nz[q]+mx//2:nz[q+1]-mx//2]=False
        mappa=np.cumsum(tieni)/SR; a=a[tieni]; a=a/np.abs(a).max(); f2=lambda x:float(mappa[min(len(mappa)-1,int(x*SR))])
        scenes.append(0 if i==0 else round(t-.1,3)); V.append((t,a))
        for p in P: words.append(dict(s=i,f=fb+p['f'],w=p['w'],hot=p['hot'],a=round(t+f2(p['a']),3),b=round(t+f2(p['b']),3)))
        fb+=P[-1]['f']+1; t+=len(a)/SR+(C.STACCO.get(i,.16) if hasattr(C,'STACCO') else .16)
    fine=t+.45; END=fine+2.3; N=int(END*SR)+SR
    n1=lambda s:re.sub(r'[^a-z0-9 ]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())
    def w(s,p,n=0,fin=False): return [q for q in words if q['s']==s and n1(p) in n1(q['w'])][n]['b' if fin else 'a']
    mu=musica(C.MUSICA['umore'],C.MUSICA['BPM'],fine,N,F.silenzi(w,scenes)); sfx=np.zeros(N)
    F.fx(lambda x,t0,g=1.:add(sfx,x,t0,g),w,scenes)
    voce=np.zeros(N)
    for t0,a in V: add(voce,a,t0,.9)
    voce=bp(voce,75,9500,1); voce=voce+.3*bp(voce,100,240); voce=np.tanh(voce*1.25); voce/=np.abs(voce).max(); secca=voce; voce=voce+.10*stanza(voce,.35)
    env=np.convolve(np.abs(secca),np.ones(9000)/9000,'same'); duck=1-.55*np.minimum(1,env/.05)
    sfx=sfx+.18*stanza(sfx,.5); mu=mu+.16*stanza(mu,.7)
    fru=bp((rng.random(N)>.99992)*rng.normal(size=N),900,7000)*.9+bp(rng.normal(size=N),400,6000)*.004
    x=(mu*.34*duck+sfx*.4*(.65+.35*duck)+voce*.95+fru*.3)[:int(END*SR)]; x[-int(.4*SR):]*=np.linspace(1,0,int(.4*SR)); x=np.tanh(x*1.05); x*=VOLUME/np.abs(x).max()
    with wave.open(H+'/audio.wav','wb') as o: o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR); o.writeframes((x*32767).astype('<i2').tobytes())
    talk=[round(float(min(1,np.abs(secca[int(n/30*SR):int(n/30*SR)+1470]).mean()/.2)),2) for n in range(int(END*30))]
    json.dump(dict(end=END,fps=30,bpm=C.MUSICA['BPM'],words=words,scenes=scenes,ev=dict(fine=round(fine,3)),talk=talk,occhio=getattr(C,'OCCHIO',None)),open(H+'/timeline.json','w'),ensure_ascii=False)
    print(nome,'durata',round(END,1),'scene',scenes)
if __name__=='__main__':
    import sys
    for n in sys.argv[1:]: episodio(n)
