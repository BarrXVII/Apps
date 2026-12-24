"""Mix dell'episodio: voce, ragtime originale con rallentamenti da giradischi, rumori."""
import subprocess
from suono import *
# melodia originale, un po' storta: (nota, ottavi)
ACC=[(45,'m'),(45,'m'),(50,'m'),(52,'7'),(45,'m'),(41,'M'),(52,'7'),(45,'m'),(48,'M'),(43,'7'),(45,'m'),(52,'7'),(50,'m'),(45,'m'),(52,'7'),(45,'m')]
MEL=[[(69,1),(72,1),(76,1),(75,1),(76,2),(72,2)],[(69,1),(72,1),(76,1),(81,2),(80,1),(76,2)],[(77,2),(74,1),(77,1),(81,2),(77,2)],[(76,1),(75,1),(76,1),(80,1),(83,4)],
[(84,2),(83,1),(81,1),(76,2),(72,2)],[(77,1),(81,1),(84,2),(81,1),(77,1),(72,2)],[(71,1),(74,1),(76,1),(80,1),(83,1),(80,1),(76,1),(74,1)],[(72,2),(71,1),(70,1),(69,4)],
[(76,1),(79,2),(76,1),(84,2),(79,2)],[(77,1),(74,1),(71,2),(74,1),(77,1),(79,2)],[(76,1),(72,1),(69,2),(72,1),(76,1),(81,2)],[(80,1),(79,1),(80,1),(83,1),(80,4)],
[(81,1),(77,1),(74,2),(77,1),(81,1),(86,2)],[(84,1),(81,1),(76,2),(72,1),(76,1),(81,2)],[(80,2),(83,1),(80,1),(76,1),(74,1),(71,2)],[(69,1),(76,1),(81,2),(69,4)]]
def verso(a,p,at):  # cambia altezza senza cambiare troppo la durata
    x=(a*30000).astype('<i2').tobytes()
    y=subprocess.run(['ffmpeg','-v','error','-f','s16le','-ar',str(SR),'-ac','1','-i','-','-af',f'asetrate={int(SR*p)},aresample={SR},atempo={at}','-f','s16le','-ac','1','-'],input=x,stdout=subprocess.PIPE,check=True).stdout
    return np.frombuffer(y,'<i2')/32768
VOCI={'':(1,1.13),'bimbo':(1.5,.74),'mamma':(1.36,.8)}
def skrt(d=.9):
    t=T(d); fr=1050+240*np.sin(2*np.pi*9*t)*np.exp(-t*2)-260*t; ph=2*np.pi*np.cumsum(fr+60*rng.normal(size=len(t)))/SR
    return (np.sin(ph)+.6*np.sin(2.02*ph))*np.minimum(1,t/.03)*np.minimum(1,(d-t)/.2)*.35
def bleah(d=1.5):
    t=T(d); n=bp(rng.normal(size=len(t)),180,1500); g=.5+.5*np.sin(2*np.pi*(11+4*np.sin(5*t))*t); v=np.sin(2*np.pi*np.cumsum(120-28*t+10*np.sin(40*t))/SR)
    return (n*g*2.2+np.tanh(3*v)*g*.4)*np.minimum(1,t/.05)*np.minimum(1,(d-t)/.35)
def scratch():
    return np.concatenate([bp(rng.normal(size=int(.09*SR)),700+500*k,4000)*np.hanning(int(.09*SR))*2.2 for k in(0,2,1,3)])
def bau(): 
    t=T(.16); return np.tanh(3*np.sin(2*np.pi*np.cumsum(520*np.exp(-t*6)+130)/SR))*np.sin(np.pi*t/.16)*.5
def gallo():
    y=[]; 
    for f0,f1,d in((620,820,.14),(820,760,.12),(700,1150,.2),(1150,560,.55)):
        t=T(d); fr=f0*(f1/f0)**(t/d)*(1+.03*np.sin(2*np.pi*16*t)); ph=2*np.pi*np.cumsum(fr)/SR; y.append((np.sin(ph)+.5*np.sin(2*ph)+.4*np.sin(3*ph))*np.sin(np.pi*np.minimum(1,t/d*.92+.05))**.5*.4)
    return np.concatenate(y)
def fruscio(k=5):
    y=np.zeros(int(k*.11*SR)+4000)
    for i in range(k): add(y,brush(.1,500,3500),i*.11,1.6)
    return y
def ronzio(d,f0,f1):
    t=T(d); return np.sin(2*np.pi*np.cumsum(f0*(f1/f0)**(t/d)*(1+.05*np.sin(2*np.pi*7*t)))/SR)*bp(rng.normal(size=len(t)),200,2500)*np.sin(np.pi*t/d)*2
def vai(H,LINES):
    PAR=json.load(open(H+'/voce/parole.json')); V=[]; O=[]
    for i,l in enumerate(LINES):
        with wave.open(f'{H}/voce/{i:02d}.wav') as w: sr=w.getframerate(); a=np.frombuffer(w.readframes(w.getnframes()),'<i2')/32768
        a=resample_poly(a,SR//300,sr//300) if sr%300==0 else resample_poly(a,SR,sr); nz=np.where(np.abs(a)>.02)[0]; s0=max(0,nz[0]-400); a=a[s0:nz[-1]+1500]; p,at=VOCI[l[5]]; k=p*at
        off=[max(0,x-s0/SR)/k for x in PAR[i]]
        if p!=1 or at!=1: a=verso(a,p,at)
        V.append(a/np.abs(a).max()); O.append(off)
    t=.75; L=[]
    for l,v,off in zip(LINES,V,O):
        if L and L[-1]['s']!=l[0]: t+=.1
        d=len(v)/SR; hot=0; ws=[]
        for w,o in zip(l[1].split(),off):
            n=w.count('*'); h=hot or n>0
            if n==1: hot=not hot
            ws.append([w.replace('*','').strip('.,:').replace('...','').upper(),int(h),round(t+o,3)])
        ws[0][2]=round(t,3); L.append(dict(s=l[0],a=round(t,3),b=round(t+d,3),w=ws,h=l[4])); t+=d+l[3]*.75
    fineV=L[-1]['b']; ev=dict(cta=fineV+.3,fine=fineV+3.2); END=ev['fine']+2.4; ns=L[-1]['s']+1
    ls=lambda s:[x for x in L if x['s']==s]; sc=[0 if s==0 else ls(s)[0]['a']-.12 for s in range(ns)]
    W=lambda s,i,q:next(w[2] for w in ls(s)[i]['w'] if q in w[0])
    ev.update(hic=ls(0)[0]['b']-.05,pof=W(1,0,'LETTO')+.12,gira=W(1,1,'COMINCIA'),toc=W(3,0,'TERRA')+.1,chiudi=W(5,0,'CHIUDI')+.35,quattrok=W(6,0,'ALTA'),vola=W(8,2,'LEGGERO')+.2,idea=W(10,0,'GRANDE'),casa=W(11,1,'CASA'),presa=W(16,0,'CODA')-.1,bleah=W(17,0,'VOMITA')+.1,stessa=W(18,0,'STESSA'),cassa=W(26,0,'EURO')+.1,no=W(27,0,'NON'),taxi=W(27,0,'BEVI')+.1)
    N=int(END*SR)+SR; mus=np.zeros(N+SR*6); sfx=np.zeros(N); BPM=164; b=60/BPM; e8=lambda i:(i//2)*b+(i%2)*b*.63
    for bar in range(int((END+4)/(4*b))):
        r,q=ACC[bar%16]; t0=bar*4*b
        for bt in range(4):
            tt=t0+bt*b
            if bt%2==0: add(mus,tuba((r if bt==0 else r-5)-12),tt,.75)
            else:
                for k in IV[q]: add(mus,piano(r+12+k,.12),tt,.28)
            add(mus,brush(.12 if bt%2 else .07),tt,.25); add(mus,brush(.05),tt+b*.63,.15)
        i=0
        for m,d in MEL[bar%16]:
            du=(e8(i+d)-e8(i))*.92; g=(bar//16)%2
            if g==0 and bar%16<8: add(mus,clar(m,du),t0+e8(i),.55); add(mus,piano(m+12,.1),t0+e8(i),.2)
            else: add(mus,piano(m,du),t0+e8(i),.75); add(mus,piano(m+12,du*.8),t0+e8(i),.3)
            i+=d
    # il giradischi: la musica rallenta, accelera e si ferma insieme alla storia
    sp=np.ones(N); tt=np.arange(N)/SR
    def tratto(a,z,fn): m=(tt>=a)&(tt<z); sp[m]=fn((tt[m]-a)/(z-a))
    tratto(ev['gira'],sc[2],lambda u:1+.05*np.sin(u*14)); tratto(sc[4],sc[5],lambda u:np.interp(u,[0,.12,.3,.85,1],[.35,.7,.8,.8,1])+.05*np.sin(u*30))
    tratto(sc[8],sc[9],lambda u:.86+.03*np.sin(u*20)); tratto(sc[11],sc[18],lambda u:1+.16*u); tratto(sc[18],sc[19]-.45,lambda u:1.16+0*u); tratto(sc[19]-.45,sc[19]+.1,lambda u:np.maximum(.02,1.16*(1-u)))
    tratto(sc[19]+.1,sc[20],lambda u:0*u+.02); tratto(sc[27],sc[28],lambda u:.88+0*u)
    mus=np.interp(np.cumsum(sp)/1.0,np.arange(len(mus)),mus)
    g=np.ones(N); g[(tt>sc[19]-.02)&(tt<sc[20]+.05)]=0; g[(tt>ls(21)[1]['a']-.1)&(tt<sc[22])]=0; m=(tt>=sc[20])&(tt<sc[21]+9); g[tt>ev['fine']]=0; g=np.convolve(g,np.ones(900)/900,'same'); mus*=g
    for k,m in enumerate([81,80,76,72]): add(mus,piano(m,.12),ev['fine']+k*b*.5,.9)
    for m in(33,45,57,60,64,69,81): add(mus,piano(m,1.6),ev['fine']+2.2*b,.8)
    p=lambda x,t0,g=1.:add(sfx,x,t0,g); E=ev
    for s in range(1,ns): p(whoosh(.4),sc[s]-.2,.4)
    p(boing(90,.9),.25,.35); p(gulp(),1.2,.5); p(pop(300),E['hic'],1); p(whistle(500,900,.12),E['hic'],.6)
    p(whistle(1500,300,.45),E['pof']-.45,.4); p(boom(.5),E['pof'],.7); p(boing(120,.6),E['pof']+.05,.5); p(ronzio(1.3,90,260),E['gira'],.6)
    [p(clank(),sc[2]+.2+k*.13,.2) for k in range(9)]; B=ls(2)[1]['a']; p(ronzio(1.7,80,340),B,.8)
    p(whistle(900,350,E['toc']-sc[3]-.4),sc[3]+.4,.25); p(block(420),E['toc'],1.4); p(boom(.4),E['toc'],.6)
    p(scratch(),sc[4]+.05,1.1); p(scratch(),ls(4)[1]['a']-.3,.6); p(pop(700),E['chiudi'],.6); p(block(500),E['chiudi'],.6)
    p(cymb(1.6),sc[6],.8); [p(ding(72+(k*7)%24,.4),sc[6]+k*.1,.35) for k in range(16)]; [p(ding(q,1),E['quattrok'],.4) for q in(72,76,79,84)]
    p(ding(88,1.1),sc[7]+.08,.8); [p(brush(.06,2000,7000),sc[7]+.25+k*.11,.8) for k in range(7)]
    [p(gulp(),sc[8]+.3+k*.62,.35) for k in range(8)]; p(ding(76,.8),ls(8)[0]['a']+.9,.4); p(whistle(500,800,.7),ls(8)[1]['a']+.2,.25)
    [p(gulp(),ls(8)[2]['a']+.5+k*.16,.7) for k in range(9)]; p(whistle(250,1100,1.0),E['vola'],.35); p(pop(300),E['vola']+.12,1)
    [p(ding(76+[0,4,7,12,7,4][k%6],.3),sc[9]+k*.14,.35) for k in range(17)]; p(whistle(700,1500,.8),sc[9]+.35,.3)
    p(ding(91,1.2),E['idea'],.9); p(ding(96,1.2),E['idea']+.08,.6); p(ronzio(1.8,70,420),E['casa'],.9); p(clank(),E['casa'],.6)
    p(ronzio(1.8,90,460),sc[12]+.3,.6); p(ronzio(1.5,110,620),sc[13],.8); p(skrt(1.),sc[14]+.12,.9); p(skrt(.6),sc[14]+.85,.5)
    p(fruscio(8),sc[15]+.1,.7); p(fruscio(8),sc[15]+.85,.6); [p(bau(),sc[16]+.35+k*.42,.45) for k in range(4)]; p(boom(.35),E['presa'],.8); p(cymb(),E['presa'],.6); [p(ding(q,.8),E['presa']+k*.06,.5) for k,q in enumerate((76,79,84,88))]
    p(boing(70,.6),sc[17]+.5,.3); p(bleah(1.6),E['bleah'],1.1); [p(gulp(),E['bleah']+.5+k*.13,.5) for k in range(7)]
    p(ronzio(2.4,200,520),sc[18],.6); [p(ding(q,.8),E['stessa'],.35) for q in(76,81,84)]; p(whistle(1100,120,.55),sc[19]-.45,.35)
    p(gallo(),ls(20)[0]['a']+.25,.7); [p(whistle(2400+300*(k%3),2900,.09),sc[20]+.1+k*.23,.12) for k in range(20)]
    p(scratch(),ls(21)[1]['a']-.12,1.2); p(boing(200,.5),ls(21)[1]['a']+.35,.5); [p(whistle(520,610,.28),sc[22]+.2+k*.75,.16) for k in range(6)]; [p(whoosh(.35),sc[23]+.1+k*.75,.7) for k in range(3)]; [p(block(1100),sc[23]+.4+k*.12,.25) for k in range(14)]
    p(boing(65,.7),ls(24)[0]['b']-.25,.6); [p(boom(.3),sc[25]+.12+k*.21,.6) for k in range(5)]; p(cymb(1),ls(25)[1]['a'],.6); p(boom(.7),ls(25)[1]['a'],.7)
    [p(brush(.05,1500,6000),E['cassa']-.55+k*.05,.6) for k in range(10)]; p(clank(),E['cassa'],1); p(ding(88,1.2),E['cassa']+.06,1); [p(ding(90+k%4*2,.2),E['cassa']+.3+k*.08,.3) for k in range(9)]
    p(clank(),E['no'],1); p(boom(.4),E['no'],.6); [p(tuba(q,.16),E['taxi']+k*.2,.9) for k,q in enumerate((64,64))]; p(skrt(.35),E['taxi']+.25,.35)
    p(ronzio(2,120,220),sc[28],.4); p(pop(350),E['cta']+.1,.7); p(block(1500),E['cta']+.95,1); p(ding(84,.9),E['cta']+1,.7); p(pop(600),E['cta']+1.55,1); [p(ding(76+4*k,.7),E['cta']+1.6+k*.08,.45) for k in range(4)]
    mus/=np.abs(mus).max(); mus=bp(mus,130,7500)*1.1; vo=np.zeros(N)
    for l,v in zip(L,V): add(vo,v,l['a'],.9)
    vo=bp(vo,70,8500,1); vo=vo+.45*bp(vo,90,260); vo=np.tanh(vo*1.9); vo*=.9/np.abs(vo).max(); env=np.convolve(np.abs(vo),np.ones(6000)/6000,'same'); duck=1-.62*np.minimum(1,env/.06)
    crk=bp((rng.random(N)>.99985)*rng.normal(size=N),900,7000)*1.2+bp(rng.normal(size=N),400,6000)*.006
    mix=(mus*.40*duck+np.tanh(sfx)*.36*(.55+.45*duck)+vo*.97+crk*.3)[:int(END*SR)]; mix[-int(.5*SR):]*=np.linspace(1,0,int(.5*SR)); mix=np.tanh(mix*1.15); mix*=VOLUME/np.abs(mix).max()
    with wave.open(H+'/audio.wav','wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix*32767).astype('<i2').tobytes())
    talk=[round(float(min(1,np.abs(vo[int(n/30*SR):int(n/30*SR)+1470]).mean()/.22)),2) for n in range(int(END*30))]
    json.dump(dict(end=END,fps=30,bpm=BPM,lines=L,scenes=sc,ev=ev,talk=talk),open(H+'/timeline.json','w'),ensure_ascii=False); print('durata',round(END,1),{k:round(float(v),1) for k,v in ev.items()}); print([round(x,1) for x in sc])
