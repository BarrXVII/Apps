"""Registra le frasi con la voce fissa del Professor Lampo in episodi/X/voce/NN.wav.
Voce progettata da una descrizione con Qwen3-TTS VoiceDesign (Apache 2.0), poi riusata sempre uguale dal
campione voce-lampo/base.wav (satira.wav per il tono ironico) con il modello Base. Tiene il tentativo che un riconoscitore capisce meglio.
Uso: python voce_nuova.py cartella_modello_Base episodio [frasi]   (richiede qwen-tts, faster-whisper; circa 10 s di calcolo per 1 s di voce)"""
import sys,re,ast,os,difflib,unicodedata,time
import numpy as np,torch,soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
from qwen_tts import Qwen3TTSModel
TONO=os.environ.get('TONO','base')
R=os.path.dirname(os.path.abspath(__file__)); H=f'{R}/episodi/{sys.argv[2]}'; os.makedirs(H+'/voce',exist_ok=True)
LINES=ast.literal_eval(re.search(r'LINES=(\[.*?\n\])',open(H+'/audio.py').read(),re.S).group(1))
SOLO=[int(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else list(range(len(LINES)))
torch.set_num_threads(4)
m=Qwen3TTSModel.from_pretrained(sys.argv[1],device_map='cpu',dtype=torch.float32)
W=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=4)
P=m.create_voice_clone_prompt(ref_audio=f'{R}/voce-lampo/{TONO}.wav',ref_text=open(f'{R}/voce-lampo/{TONO}.txt').read().strip())
def altezza(a,sr):
    F=[]
    for i in range(0,len(a)-1500,480):
        x=a[i:i+1440]
        if np.sqrt((x**2).mean())<.04: continue
        x=x-x.mean(); c=np.correlate(x,x,'full')[1439:]; lo,hi=sr//400,sr//60; k=lo+c[lo:hi].argmax()
        if c[k]>.45*c[0]: F.append(sr/k)
    return float(np.median(F)) if F else 0
norm=lambda s:re.sub(r'[^a-z ]','',unicodedata.normalize('NFD',s.lower().replace("'",' ')).encode('ascii','ignore').decode()).split()
N=2 # frasi per volta: con 16 GB di RAM di piu' non ci sta
best={}; todo=SOLO; seed=int(time.time())%9999
torch.set_grad_enabled(False)
for giro in range(3):
    fatti=[]
    for b in range(0,len(todo),N):
        G=todo[b:b+N]; torch.manual_seed(seed+giro*100+b)
        A,sr=m.generate_voice_clone(text=[LINES[i][2] for i in G],language=['Italian']*len(G),voice_clone_prompt=P,max_new_tokens=130)
        for i,a in zip(G,A):
            p=np.concatenate([np.zeros(8000,'f'),resample_poly(a,2,3).astype('f'),np.zeros(8000,'f')])
            s,_=W.transcribe(p,language='it',beam_size=2); h=' '.join(x.text for x in s)
            q=difflib.SequenceMatcher(None,''.join(norm(LINES[i][2])),''.join(norm(h))).ratio(); d=len(a)/sr
            if d>1.2+len(LINES[i][2])*.11: q-=.2
            f=altezza(a/np.abs(a).max(),sr)
            if not 105<f<215: q-=.15 # timbro fuori dal solito
            q-=abs(f-170)/1000 # a parita di parole, quello piu vicino al timbro scelto
            if q>best.get(i,(-1,))[0]: best[i]=(q,); sf.write(f'{H}/voce/{i:02d}.wav',a/np.abs(a).max()*.95,sr,subtype='PCM_16')
            print(giro,i,round(q,3),round(d,1),round(f),h,flush=True)
            if best[i][0]<.92: fatti.append(i)
    todo=sorted(set(i for i in fatti if best[i][0]<.92))
    if not todo: break
print('FATTO',{i:round(v[0],2) for i,v in best.items() if v[0]<.92})
