"""Registra un nuovo episodio con la stessa voce della serie, partendo da voce-campione/ (Qwen3-TTS Base, Apache 2.0).
Uso, dalla cartella dell'episodio: python ../voce_serie.py cartella_modello_Base semi,separati cartella_uscita"""
import sys,re,os,torch,soundfile as sf
sys.path.insert(0,'.')
from qwen_tts import Qwen3TTSModel
from copione import SCENE
R=os.path.dirname(os.path.abspath(__file__))+'/voce-campione/base'
torch.set_num_threads(4);torch.set_grad_enabled(False)
m=Qwen3TTSModel.from_pretrained(sys.argv[1],device_map='cpu',dtype=torch.float32)
P=m.create_voice_clone_prompt(ref_audio=R+'.wav',ref_text=open(R+'.txt').read().strip())
t=' '.join(re.sub(r'\s+',' ',re.sub(r'[*/]','',s)).strip() for s in SCENE)
for k in sys.argv[2].split(','):
    torch.manual_seed(int(k))
    a,sr=m.generate_voice_clone(text=[t],language=['Italian'],voice_clone_prompt=P,max_new_tokens=720)
    sf.write(f'{sys.argv[3]}/serie_{k}.wav',a[0],sr);print(k,round(len(a[0])/sr,1),flush=True)
