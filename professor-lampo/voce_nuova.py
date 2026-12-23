"""IN PROVA, non usata nei video pubblicati (quelli usano voce.py). Serve un campione approvato in voce-lampo/.
Registra le frasi con la voce fissa del Professor Lampo in episodi/X/voce/NN.wav.
Voce progettata da una descrizione con Qwen3-TTS VoiceDesign (Apache 2.0), poi riusata sempre uguale dal
campione voce-lampo/lampo.wav con il modello Base. Tiene il tentativo che un riconoscitore capisce meglio.
Uso: python voce_nuova.py cartella_modello_Base episodio [frasi]   (richiede qwen-tts, faster-whisper; circa 10 s di calcolo per 1 s di voce)"""
import sys,re,ast,os,difflib,unicodedata,time
import numpy as np,torch,soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
from qwen_tts import Qwen3TTSModel
R=os.path.dirname(os.path.abspath(__file__)); H=f'{R}/episodi/{sys.argv[2]}'; os.makedirs(H+'/voce',exist_ok=True)
LINES=ast.literal_eval(re.search(r'LINES=(\[.*?\n\])',open(H+'/audio.py').read(),re.S).group(1))
SOLO=[int(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else list(range(len(LINES)))
torch.set_num_threads(4)
m=Qwen3TTSModel.from_pretrained(sys.argv[1],device_map='cpu',dtype=torch.float32)
W=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=4)
P=m.create_voice_clone_prompt(ref_audio=f'{R}/voce-lampo/lampo.wav',ref_text=open(f'{R}/voce-lampo/lampo.txt').read().strip())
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
            if q>best.get(i,(-1,))[0]: best[i]=(q,); sf.write(f'{H}/voce/{i:02d}.wav',a/np.abs(a).max()*.95,sr,subtype='PCM_16')
            print(giro,i,round(q,2),round(d,1),h,flush=True)
            if best[i][0]<.94: fatti.append(i)
    todo=sorted(set(i for i in fatti if best[i][0]<.94))
    if not todo: break
print('FATTO',{i:round(v[0],2) for i,v in best.items() if v[0]<.94})
