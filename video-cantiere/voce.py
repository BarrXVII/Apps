"""Registra la voce: una persona inventata da una descrizione (Qwen3-TTS VoiceDesign, Apache 2.0), tutto il copione in una volta
perche' il timbro resti uguale. Uso: python voce.py cartella_modello semi,separati,da,virgole cartella_uscita"""
import sys,re,torch,soundfile as sf
from qwen_tts import Qwen3TTSModel
from copione import SCENE
torch.set_num_threads(4);torch.set_grad_enabled(False)
m=Qwen3TTSModel.from_pretrained(sys.argv[1],device_map='cpu',dtype=torch.float32)
D="Voce maschile italiana di circa trentacinque anni, madrelingua senza accento straniero, calda, ironica e complice. Parla a un amico davanti a un caffe': naturale, ritmo svelto, pause vere, intonazione espressiva. Mai da annunciatore o da pubblicita'."
t=' '.join(re.sub(r'\s+',' ',re.sub(r'[*/]','',s)).strip() for s in SCENE)
for k in sys.argv[2].split(','):
    torch.manual_seed(int(k))
    a,sr=m.generate_voice_design(text=[t],language=['Italian'],instruct=[D],max_new_tokens=500)
    sf.write(f'{sys.argv[3]}/tutto_{k}.wav',a[0],sr);print(k,round(len(a[0])/sr,1),flush=True)
