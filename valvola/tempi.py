"""Trova l'istante di ogni parola nelle registrazioni: episodi/X/tempi.json. Uso: python tempi.py X   (richiede faster-whisper)"""
import sys,re,os,json,glob,difflib,unicodedata,importlib.util
import numpy as np,soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
R=os.path.dirname(os.path.abspath(__file__)); H=f'{R}/episodi/{sys.argv[1]}'
sp=importlib.util.spec_from_file_location('copione',H+'/copione.py'); C=importlib.util.module_from_spec(sp); sp.loader.exec_module(C)
W=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=4)
n1=lambda s:re.sub(r'[^a-z0-9]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())
NUM={'trecento':'300','miliardi':'miliardi','tre':'3','due':'2','venti':'20','settemila':'7000','undici':'11','una':'1'}
out=[]
for i,s in enumerate(C.SCENE):
    a,sr=sf.read(f'{H}/voce/{i}.wav',dtype='float32'); x=resample_poly(a,2,3).astype('f') if sr==24000 else a
    # il suggerimento aiuta con le parole rare, ma a volte fa saltare un pezzo: vince l'ascolto piu' completo
    att=len(n1(re.sub(r'[*/ ]','',s))); L=[]
    for sug in (re.sub(r'[*/]','',s),None):
        q=[w for g in W.transcribe(x,language='it',beam_size=5,word_timestamps=True,initial_prompt=sug)[0] for w in g.words]
        if sum(len(n1(w.word)) for w in q)>sum(len(n1(w.word)) for w in L): L=q
        if sum(len(n1(w.word)) for w in L)>.85*att: break
    ch='';tt=[]
    for w in L:
        k=n1(w.word)
        for j,q in enumerate(k): ch+=q; tt.append((w.start+(w.end-w.start)*j/len(k),w.start+(w.end-w.start)*(j+1)/len(k)))
    P=[]; hot=False; f=0
    for tok in s.split():
        if tok=='/': f+=1; continue
        n=tok.count('*'); h=hot or n>0
        if n==1: hot=not hot
        P.append(dict(f=f,w=tok.replace('*',''),hot=h))
    mine='';own=[]
    for k,p in enumerate(P):
        for q in n1(p['w']): mine+=q; own.append(k)
    A={};B={}
    for m in difflib.SequenceMatcher(None,mine,ch,autojunk=False).get_matching_blocks():
        for j in range(m.size): k=own[m.a+j]; A.setdefault(k,tt[m.b+j][0]); B[k]=tt[m.b+j][1]
    ks=sorted(A); xs=[0]+[k+1 for k in ks]+[len(P)+1]; ya=[0]+[A[k] for k in ks]+[len(x)/16000]
    for k,p in enumerate(P):
        p['a']=round(float(A.get(k,np.interp(k+1,xs,ya))),3); p['b']=round(float(B.get(k,p['a']+.25)),3)
    # l'inizio vero della parola: whisper parte un po' presto dopo le pause
    e=np.abs(x); e=np.convolve(e,np.ones(320)/320,'same')
    for k,p in enumerate(P):
        j=int(p['a']*16000)
        while j<len(e)-1 and e[j]<.012 and j<p['b']*16000: j+=80
        p['a']=round(j/16000,3)
        if k: p['a']=max(p['a'],P[k-1]['a']+.04)
        p['b']=max(p['b'],p['a']+.08)
    # un tratto di voce fra due silenzi senza nessuna parola: appartiene alla prima parola che segue
    vz=np.where(e>.02)[0]; tg=np.where(np.diff(vz)>3200)[0]; isole=zip([vz[0],*vz[tg+1]],[*vz[tg],vz[-1]])
    for i0,i1 in isole:
        i0,i1=i0/16000,i1/16000
        if i1-i0>.12 and not any(i0-.12<=p['a']<=i1 for p in P):
            q=next((p for p in P if p['a']>i1),None)
            if q: print('   corretta',q['w'],q['a'],'->',round(i0,3)); q['a']=round(i0,3); q['b']=round(i1,3)
    man=[p['w'] for k,p in enumerate(P) if k not in A]
    print(i,'parole',len(P),'non trovate',man); out.append(P)
json.dump(out,open(H+'/tempi.json','w'),ensure_ascii=False)
