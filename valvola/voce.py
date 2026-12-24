"""Registra la voce di Valvola, una registrazione per scena: episodi/X/voce/N.wav.
Fa piu' prese e tiene quella capita meglio e piu' espressiva.
Uso: python voce.py cartella_modello_Base episodio [scene] [prese]   (richiede qwen-tts, faster-whisper)"""
import sys,re,os,difflib,unicodedata,time,importlib.util
import numpy as np,torch,soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
from qwen_tts import Qwen3TTSModel
R=os.path.dirname(os.path.abspath(__file__)); H=f'{R}/episodi/{sys.argv[2]}'; os.makedirs(H+'/voce',exist_ok=True)
sp=importlib.util.spec_from_file_location('copione',H+'/copione.py'); C=importlib.util.module_from_spec(sp); sp.loader.exec_module(C)
T=[re.sub(r'\s+',' ',s.replace('*','').replace('/',' ')) for s in C.SCENE]
SOLO=[int(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 and sys.argv[3]!='-' else list(range(len(T)))
PRESE=int(sys.argv[4]) if len(sys.argv)>4 else 2
torch.set_num_threads(4); torch.set_grad_enabled(False)
m=Qwen3TTSModel.from_pretrained(sys.argv[1],device_map='cpu',dtype=torch.float32)
W=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=4)
P=m.create_voice_clone_prompt(ref_audio=f'{R}/voce-valvola/base.wav',ref_text=open(f'{R}/voce-valvola/base.txt').read().strip())
def altezza(a,sr):
    F=[]
    for i in range(0,len(a)-1500,480):
        x=a[i:i+1440]
        if np.sqrt((x**2).mean())<.04: continue
        x=x-x.mean(); c=np.correlate(x,x,'full')[1439:]; lo,hi=sr//400,sr//60; k=lo+c[lo:hi].argmax()
        if c[k]>.45*c[0]: F.append(sr/k)
    return (float(np.median(F)),float(np.std(np.log2(F)))) if F else (0,0)
norm=lambda s:re.sub(r'[^a-z0-9 ]','',unicodedata.normalize('NFD',s.lower().replace("'",' ')).encode('ascii','ignore').decode()).split()
best={}; seed=int(time.time())%9999
for giro in range(PRESE+2):
    for i in SOLO:
        if giro>=PRESE and best[i]>=.9: continue
        torch.manual_seed(seed+giro*100+i)
        A,sr=m.generate_voice_clone(text=[T[i]],language=['Italian'],voice_clone_prompt=P,max_new_tokens=210); a=A[0]; a=a/np.abs(a).max()
        p=np.concatenate([np.zeros(8000,'f'),resample_poly(a,2,3).astype('f'),np.zeros(8000,'f')])
        h=' '.join(x.text for x in W.transcribe(p,language='it',beam_size=2)[0]); f,v=altezza(a,sr); d=len(a)/sr
        q=difflib.SequenceMatcher(None,''.join(norm(T[i])),''.join(norm(h))).ratio()-abs(f-100)/800+min(.05,v*.12)
        if not 75<f<140: q-=.15
        if d>2.5+len(T[i])*.1: q-=.2
        print(giro,i,round(q,3),round(d,1),round(f),round(v,2),h,flush=True)
        if q>best.get(i,-1): best[i]=q; sf.write(f'{H}/voce/{i}.wav',a*.95,sr,subtype='PCM_16')
print('FATTO',{i:round(v,2) for i,v in best.items()})
