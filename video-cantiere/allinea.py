"""Ascolta una registrazione intera, trova l'istante di ogni parola e la divide in scene: voce/N.wav + tempi.json.
Uso: python allinea.py modello_whisper registrazione.wav [--salva]"""
import sys,re,json,difflib,unicodedata,numpy as np,soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
sys.path.insert(0,'.');from copione import SCENE
n1=lambda s:re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())
W=WhisperModel(sys.argv[1],device='cpu',compute_type='int8',cpu_threads=4)
def prova(f,salva=False):
    a,sr=sf.read(f,dtype='float32');x=resample_poly(a,2,3).astype('f')
    L=[w for g in W.transcribe(x,language='it',beam_size=5,word_timestamps=True)[0] for w in g.words]
    print('\n'+f,round(len(a)/sr,1),'s:',''.join(w.word for w in L))
    ch='';tt=[]
    for w in L:
        k={'100':'cento','100000':'centomila','46000':'quarantaseimila','46':'quarantasei','5000':'cinquemila','10':'dieci'}.get(n1(w.word),n1(w.word))
        for j,q in enumerate(k):ch+=q;tt.append((w.start+(w.end-w.start)*j/len(k),w.start+(w.end-w.start)*(j+1)/len(k)))
    P=[];mine='';own=[]
    for s,l in enumerate(SCENE):
        fr=0
        for k in l.split():
            if k=='/':fr+=1;continue
            P.append(dict(s=s,f=fr,w=k.replace('*',''),hot='*' in k))
            for q in n1(k):mine+=q;own.append(len(P)-1)
    A={};B={};sm=difflib.SequenceMatcher(None,mine,ch,autojunk=False)
    for m in sm.get_matching_blocks():
        for j in range(m.size):k=own[m.a+j];A.setdefault(k,tt[m.b+j][0]);B[k]=tt[m.b+j][1]
    ks=sorted(A);F=[]
    for i in range(0,len(a)-1500,480):
        y=a[i:i+1440]
        if np.sqrt((y**2).mean())<.03:continue
        y=y-y.mean();c=np.correlate(y,y,'full')[1439:];lo,hi=sr//400,sr//60;k=lo+c[lo:hi].argmax()
        if c[k]>.45*c[0]:F.append(sr/k)
    print('  somiglianza',round(sm.ratio(),3),'altezza',round(np.median(F)),'varieta',round(float(np.std(np.log2(F))*12),1),'mancano',[p['w'] for i,p in enumerate(P) if i not in A])
    if not salva:return
    for i,p in enumerate(P):
        p['a']=float(A.get(i,np.interp(i,ks,[A[k] for k in ks])));p['b']=float(max(B.get(i,0),p['a']+.08))
    e=np.convolve(np.abs(x),np.ones(480)/480,'same');cut=[0]
    for i in range(1,len(P)):
        if P[i]['s']!=P[i-1]['s']:
            m0=int((P[i-1]['b']-.12)*16000);m1=int((P[i]['a']+.12)*16000);z=e[m0:m1];q=np.where(z<=z.min()+.002)[0];cut.append((m0+q[len(q)//2])/16000)
    cut.append(len(a)/sr);out=[]
    for s in range(len(SCENE)):
        y=a[int(cut[s]*sr):int(cut[s+1]*sr)];n=min(240,len(y));y=y.copy();y[:n]*=np.linspace(0,1,n);y[-n:]*=np.linspace(1,0,n);sf.write(f'voce/{s}.wav',y,sr,subtype='PCM_16')
        ws=[p for p in P if p['s']==s]
        for p in ws:
            j=int(p['a']*16000)
            while e[min(j,len(e)-1)]<.01 and j<(p['b']-.03)*16000:j+=80
            p['a']=round(max(0,j/16000-cut[s]),3);p['b']=round(p['b']-cut[s],3)
        out.append(ws);print('  ',s,round(len(y)/sr,2),[(p['w'],round(p['a'],2)) for p in ws])
    json.dump(out,open('tempi.json','w'),ensure_ascii=False)
fs=[f for f in sys.argv[2:] if f!='--salva']
for f in fs:prova(f,'--salva' in sys.argv)
