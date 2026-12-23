"""Testo -> tempi (timeline.json) + colonna sonora (audio.wav).
Uso: python build_audio.py it_IT-paola-medium.onnx   (richiede numpy, scipy, piper-tts)"""
import json, sys, os, wave
import numpy as np
from scipy.signal import butter, sosfilt, resample_poly
SR=44100; rng=np.random.default_rng(7); HERE=os.path.dirname(os.path.abspath(__file__))
# (scena, didascalia con *parola chiave*, testo letto, pausa dopo)
LINES=[
(0,"Cosa succede dentro una *pistola*","Cosa succede dentro una pistola",.02),
(0,"quando premi il *grilletto*?","quando premi il grilletto?",.45),
(1,"Questa è una *cartuccia*!","Questa è una cartuccia!",.2),
(1,"Dietro c'è l'*innesco*,","Dietro c'è l'innesco,",.15),
(1,"dentro c'è la *polvere*","dentro c'è la polvere,",.15),
(1,"e in punta il *proiettile*!","e in punta, il proiettile!",.5),
(2,"Nel caricatore, una *molla* spinge le cartucce verso l'alto.","Nel caricatore, una molla spinge le cartucce verso l'alto.",.2),
(2,"La prima è già *in canna*!","La prima è già in canna!",.45),
(3,"Premi il *grilletto*...","Premi il grilletto:",.3),
(3,"e il *percussore* colpisce l'innesco!","e il percussore colpisce l'innesco!",.35),
(4,"La polvere *brucia* in un lampo","La polvere brucia in un lampo,",.15),
(4,"e diventa *gas* caldissimo","e diventa gas caldissimo,",.15),
(4,"che *spinge via* il proiettile!","che spinge via il proiettile!",.8),
(5,"Le *rigature* della canna lo fanno ruotare:","Le rigature della canna lo fanno ruotare:",.2),
(5,"così vola *dritto*, come una trottola!","così vola dritto, come una trottola!",.9),
(6,"Intanto il *rinculo* spinge indietro il carrello","Intanto il rinculo spinge indietro il carrello,",.15),
(6,"e il *bossolo* vuoto salta fuori!","e il bossolo vuoto salta fuori!",.6),
(7,"Poi una molla lo riporta *avanti*","Poi una molla lo riporta avanti,",.15),
(7,"e una *nuova cartuccia* entra in canna.","e una nuova cartuccia entra in canna.",.6),
(8,"Tutto in meno di un *decimo di secondo*!","Tutto in meno di un decimo di secondo!",.4),
(8,"Ma ricorda: un'arma vera *non è mai un gioco*.","Ma ricorda: un'arma vera, non è mai un gioco.",.5),
]
def voices():
    """Voce italiana Piper "paola" (CC0), resa un filo piu' acuta e svelta: timbro da cartone."""
    from piper import PiperVoice, SynthesisConfig
    v=PiperVoice.load(sys.argv[1]); out=[]; PITCH=1.09
    for l in LINES:
        a=np.concatenate([c.audio_float_array for c in v.synthesize(l[2],SynthesisConfig(length_scale=1.1,noise_scale=.6))])
        a=resample_poly(a,int(SR/PITCH),v.config.sample_rate)
        nz=np.where(np.abs(a)>.012)[0]; a=a[max(0,nz[0]-400):nz[-1]+1500]
        out.append(a/np.abs(a).max())
    return out
V=voices(); t=.7; L=[]
for (s,cap,say,gap),v in zip(LINES,V):
    d=len(v)/SR if v is not None else .35+len(say)*.058
    if L and L[-1]['s']!=s: t+=.12
    L.append(dict(s=s,cap=cap,a=round(t,3),b=round(t+d,3))); t+=d+gap
END=t+2.6
scenes=[]
for s in range(9):
    a=0 if s==0 else min(l['a'] for l in L if l['s']==s)-.12
    scenes.append(a)
ls=lambda s:[l for l in L if l['s']==s]
ev=dict(
 pull=ls(3)[0]['a']+.45, strike=ls(3)[1]['b']-.55,
 ignite=ls(4)[0]['a']+.55, push=ls(4)[2]['a']+.45,
 exit=ls(5)[1]['a']-.1, hit=ls(5)[1]['b']+.1,
 recoil=ls(6)[0]['a']+.35, open=ls(6)[0]['b']-.1, eject=ls(6)[1]['a']+.35,
 ret=ls(7)[0]['a']+.5, close=ls(7)[1]['b']-.35,
 fine=ls(8)[1]['b']+.45)
N=int(END*SR)+SR
# --- sintesi -----------------------------------------------------------
def T(d): return np.arange(int(d*SR))/SR
def f(m): return 440*2**((m-69)/12)
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
music=np.zeros(N); sfx=np.zeros(N)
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
BPM=168; b=60/BPM
prog=[(48,'M'),(45,'7'),(50,'7'),(43,'7'),(48,'M'),(45,'7'),(50,'7'),(43,'7')]
prog+=[(52,'7'),(45,'7'),(50,'7'),(43,'7'),(41,'M'),(48,'M'),(43,'7'),(48,'M')]
iv={'M':(0,4,7,12),'7':(0,4,7,10)}
# melodia originale: (nota, durata in ottavi) per battuta di 4/4
mel=[[(76,1),(79,2),(76,1),(84,2),(79,2)],[(81,1),(79,1),(73,2),(76,1),(73,1),(69,2)],[(74,1),(78,2),(81,1),(84,2),(81,2)],[(83,1),(81,1),(79,2),(74,4)],
[(76,1),(79,2),(76,1),(84,2),(88,2)],[(85,1),(84,1),(81,2),(79,1),(76,1),(73,2)],[(74,1),(76,1),(78,1),(81,1),(80,2),(78,2)],[(79,2),(77,1),(74,1),(71,4)],
[(83,2),(80,1),(83,1),(88,4)],[(85,2),(81,1),(85,1),(88,2),(85,2)],[(86,1),(84,1),(81,2),(78,1),(81,1),(84,2)],[(83,1),(81,1),(79,1),(77,1),(74,4)],
[(81,1),(84,2),(81,1),(77,2),(80,2)],[(79,1),(84,2),(79,1),(76,4)],[(74,1),(77,1),(79,1),(83,1),(86,2),(83,2)],[(84,2),(79,1),(80,1),(84,4)]]
def eighth(i): return (i//2)*b+(i%2)*b*.62   # swing
bars=int((ev['fine'])/(4*b))
for bar in range(bars):
    r,q=prog[bar%16]; t0=bar*4*b
    # nelle scene 3-4 la melodia tace: tensione
    quiet=scenes[3]-.1<t0<ev['ignite']
    for bt in range(4):
        tt=t0+bt*b
        if bt%2==0: add(music,tuba((r if bt==0 else r-5)-12),tt,.75)
        elif not quiet:
            for k in iv[q]: add(music,piano(r+12+k,.13),tt,.32)
        add(music,brush(.12 if bt%2 else .07),tt,.3); add(music,brush(.05),tt+b*.62,.15)
    if quiet: 
        for bt in range(8): add(music,piano(60+bt%2,.1),t0+bt*b/2,.35)
        continue
    i=0
    for m,d in mel[bar%16]:
        dur=(eighth(i+d)-eighth(i))*.92
        if (bar//16)%2==0 or bar%8<4: add(music,piano(m,dur),t0+eighth(i),.75); add(music,piano(m+12,dur*.8),t0+eighth(i),.25)
        else: add(music,clar(m,dur),t0+eighth(i),.5)
        i+=d
tf=ev['fine']
for k,m in enumerate([79,77,76,74]): add(music,piano(m,.12),tf+k*b*.5,.8)
for m in (36,48,60,64,67,72,84): add(music,piano(m,1.4),tf+2.2*b,.7)
# --- effetti -----------------------------------------------------------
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
add(sfx,whistle(500,1500,.5),.12,.4); add(sfx,boing(),.75,.45)
for s in range(1,9): add(sfx,whoosh(.45),scenes[s]-.2,.5)
for i,l in enumerate(ls(1)): add(sfx,pop(420+90*i),l['a']+.12,.7); add(sfx,ding(76+3*i,.5),l['a']+.15,.25)
for k in range(3): add(sfx,boing(130+30*k,.35),ls(2)[0]['a']+.5+k*.55,.35)
add(sfx,ding(88),ls(2)[1]['a']+.4,.4)
for k in range(4): add(sfx,block(600+60*k),ev['pull']+k*.13,.5)
add(sfx,whistle(300,1600,ev['strike']-ls(3)[1]['a']),ls(3)[1]['a'],.25)
add(sfx,clank(),ev['strike'],1.1); add(sfx,boing(210,.5),ev['strike']+.03,.5); add(sfx,cymb(.6),ev['strike'],.3)
add(sfx,fizz(ev['push']-ev['ignite']),ev['ignite'],.8); add(sfx,boom(.7),ev['ignite'],.35)
add(sfx,whistle(200,900,1.),ev['push']-1.,.3)
add(sfx,boom(),ev['push'],1.25); add(sfx,cymb(),ev['push'],.7)
t=T(max(.5,ls(5)[0]['b']-scenes[5])); add(sfx,np.sin(2*np.pi*np.cumsum(260+140*np.sin(2*np.pi*3*t)+120*t)/SR)*np.minimum(1,(t[-1]-t)/.1)*.4,scenes[5]+.1,.4)
add(sfx,pop(260),ev['exit'],.8); add(sfx,whistle(1700,700,ev['hit']-ev['exit']),ev['exit'],.3)
add(sfx,clank(),ev['hit'],.8); add(sfx,boing(170,.7),ev['hit'],.6); add(sfx,ding(84,1),ev['hit']+.08,.6); add(sfx,cymb(.8),ev['hit'],.4)
add(sfx,boom(.8),ev['recoil'],.5); add(sfx,whistle(900,300,ev['open']-ev['recoil']),ev['recoil'],.25); add(sfx,clank(),ev['open'],.8)
add(sfx,pop(350),ev['eject'],1); add(sfx,whistle(600,1900,.5),ev['eject'],.3)
for k,q in enumerate((0,.17,.29,.37)): add(sfx,ding(91+k,.3),ev['eject']+.95+q,.35)
add(sfx,boing(120,.7),ev['ret'],.5); add(sfx,clank(),ev['close'],1.1); add(sfx,ding(84,.8),ev['close']+.1,.4)
for k in range(3): add(sfx,ding(84+4*k,.4),ls(8)[0]['a']+.1+.1*k,.35)
add(sfx,block(500),ls(8)[1]['a']+.1,.7); add(sfx,block(420),ls(8)[1]['a']+.25,.7)
add(sfx,whistle(1400,350,.7),ev['fine']-.1,.3)
# --- mix ---------------------------------------------------------------
music/=np.abs(music).max(); music=bp(music,130,6000)*1.1       # timbro da grammofono
voice=np.zeros(N)
for l,v in zip(L,V):
    if v is not None: add(voice,v,l['a'],.9)
if V[0] is not None:
    voice=bp(voice,120,8500,1); voice=np.tanh(voice*1.7)*.85
    env=np.convolve(np.abs(voice),np.ones(6000)/6000,'same'); duck=1-.62*np.minimum(1,env/.06)
else: duck=np.full(N,1.); env=None
crk=(rng.random(N)>.99985)*rng.normal(size=N); crk=bp(crk,900,7000)*1.2+bp(rng.normal(size=N),400,6000)*.006
mix=music*.42*duck+sfx*.42*(0.6+.4*duck)+voice*.95+crk*.35
nE=int(END*SR); mix=mix[:nE]; mix[-int(.5*SR):]*=np.linspace(1,0,int(.5*SR)); mix=np.tanh(mix*1.15); mix*=.93/np.abs(mix).max()
with wave.open(HERE+'/audio.wav','wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype('<i2').tobytes())
FPS=30; talk=[]
for n in range(int(END*FPS)):
    tt=n/FPS
    if env is not None: talk.append(round(float(min(1,np.abs(voice[int(tt*SR):int(tt*SR)+1470]).mean()/.22)),2))
    else: talk.append(round(abs(np.sin(tt*15))*.9,2) if any(l['a']<tt<l['b'] for l in L) else 0)
json.dump(dict(end=END,fps=FPS,bpm=BPM,lines=L,scenes=scenes,ev=ev,talk=talk),open(HERE+'/timeline.json','w'),ensure_ascii=False)
print('durata',round(END,1)); print(ev)
