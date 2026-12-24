"""Libreria sonora dei reel: voce, musica da pianola, effetti, tempi e mix."""
import json, os, wave
import numpy as np
from scipy.signal import butter, sosfilt, resample_poly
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
# ragtime originale della serie
RAG_ACCORDI=[(48,'M'),(45,'7'),(50,'7'),(43,'7'),(48,'M'),(45,'7'),(50,'7'),(43,'7')]
RAG_ACCORDI+=[(52,'7'),(45,'7'),(50,'7'),(43,'7'),(41,'M'),(48,'M'),(43,'7'),(48,'M')]
# melodia originale: (nota, durata in ottavi) per battuta di 4/4
RAG=[[(76,1),(79,2),(76,1),(84,2),(79,2)],[(81,1),(79,1),(73,2),(76,1),(73,1),(69,2)],[(74,1),(78,2),(81,1),(84,2),(81,2)],[(83,1),(81,1),(79,2),(74,4)],
[(76,1),(79,2),(76,1),(84,2),(88,2)],[(85,1),(84,1),(81,2),(79,1),(76,1),(73,2)],[(74,1),(76,1),(78,1),(81,1),(80,2),(78,2)],[(79,2),(77,1),(74,1),(71,4)],
[(83,2),(80,1),(83,1),(88,4)],[(85,2),(81,1),(85,1),(88,2),(85,2)],[(86,1),(84,1),(81,2),(78,1),(81,1),(84,2)],[(83,1),(81,1),(79,1),(77,1),(74,4)],
[(81,1),(84,2),(81,1),(77,2),(80,2)],[(79,1),(84,2),(79,1),(76,4)],[(74,1),(77,1),(79,1),(83,1),(86,2),(83,2)],[(84,2),(79,1),(80,1),(84,4)]]
VOLUME=.62 # volume finale: .93 era troppo alto, ora circa 3,5 dB in meno
def episodio(cart,LINES,ev_fn,fx_fn,chords,mel,BPM=168,PITCH=1,campanelli=True):
    """chords: [(basso,tipo)] e mel: [[(nota,ottavi)]] per battuta; ev_fn(ls,scenes)->eventi; fx_fn(put,ls,ev,scenes)."""
    V=[]
    for i in range(len(LINES)):
        with wave.open(f'{cart}/voce/{i:02d}.wav') as w: sr=w.getframerate(); a=np.frombuffer(w.readframes(w.getnframes()),'<i2')/32768
        a=resample_poly(a,int(SR/PITCH/50)*50,sr); nz=np.where(np.abs(a)>.012)[0]; a=a[max(0,nz[0]-400):nz[-1]+1500]; V.append(a/np.abs(a).max())
    t=.7; L=[]
    for (s,cap,say,gap),v in zip(LINES,V):
        d=len(v)/SR
        if L and L[-1]['s']!=s: t+=.12
        L.append(dict(s=s,cap=cap,a=round(t,3),b=round(t+d,3))); t+=d+gap
    END=t+3.; ns=max(l['s'] for l in L)+1; ls=lambda s:[l for l in L if l['s']==s]
    scenes=[0 if s==0 else ls(s)[0]['a']-.12 for s in range(ns)]; ev=ev_fn(ls,scenes); ev['fine']=L[-1]['b']+.75
    N=int(END*SR)+SR; music=np.zeros(N); sfx=np.zeros(N); b=60/BPM; eighth=lambda i:(i//2)*b+(i%2)*b*.62
    for bar in range(int(ev['fine']/(4*b))):
        r,q=chords[bar%len(chords)]; t0=bar*4*b
        for bt in range(4):
            tt=t0+bt*b
            if bt%2==0: add(music,tuba((r if bt==0 else r-5)-12),tt,.7)
            else:
                for k in IV[q]: add(music,piano(r+12+k,.13),tt,.3)
            add(music,brush(.12 if bt%2 else .07),tt,.22); add(music,brush(.05),tt+b*.62,.15)
            if campanelli: add(music,bells(),tt,.75); add(music,bells(.08),tt+b*.62,.4)
        i=0; rep=bar//len(chords)
        for m,d in mel[bar%len(mel)]:
            du=(eighth(i+d)-eighth(i))*.92
            if (bar//8)%2==0: add(music,piano(m,du),t0+eighth(i),.75); add(music,piano(m+12,du*.8),t0+eighth(i),.3)
            else: add(music,clar(m,du),t0+eighth(i),.5); add(music,piano(m+12,.1),t0+eighth(i),.25)
            i+=d
    for k,m in enumerate([79,77,76,74]): add(music,piano(m,.12),ev['fine']+k*b*.5,.8)
    for m in (36,48,60,64,67,72,84): add(music,piano(m,1.6),ev['fine']+2.2*b,.7)
    if campanelli:
      for k in range(10): add(music,bells(.2),ev['fine']+2.2*b+k*.075,.9)
    for s in range(1,ns): add(sfx,whoosh(.45),scenes[s]-.2,.45)
    fx_fn(lambda x,t0,g=1.:add(sfx,x,t0,g),ls,ev,scenes)
    music/=np.abs(music).max(); music=bp(music,130,7500)*1.1; voice=np.zeros(N)
    for l,v in zip(L,V): add(voice,v,l['a'],.9)
    voice=bp(voice,70,7500,1); voice=voice+.55*bp(voice,90,260); voice=np.tanh(voice*1.9); voice*=.9/np.abs(voice).max()
    env=np.convolve(np.abs(voice),np.ones(6000)/6000,'same'); duck=1-.62*np.minimum(1,env/.06)
    crk=bp((rng.random(N)>.99985)*rng.normal(size=N),900,7000)*1.2+bp(rng.normal(size=N),400,6000)*.006
    mix=(music*.42*duck+sfx*.42*(.6+.4*duck)+voice*.95+crk*.35)[:int(END*SR)]
    mix[-int(.5*SR):]*=np.linspace(1,0,int(.5*SR)); mix=np.tanh(mix*1.15); mix*=VOLUME/np.abs(mix).max()
    with wave.open(cart+'/audio.wav','wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype('<i2').tobytes())
    talk=[round(float(min(1,np.abs(voice[int(n/30*SR):int(n/30*SR)+1470]).mean()/.22)),2) for n in range(int(END*30))]
    json.dump(dict(end=END,fps=30,bpm=BPM,lines=L,scenes=scenes,ev=ev,talk=talk),open(cart+'/timeline.json','w'),ensure_ascii=False)
    print('durata',round(END,1),{k:round(v,1) for k,v in ev.items()})
