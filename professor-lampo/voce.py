"""Registra ogni frase con la voce fissa della mascotte (Piper "Ugo") in voce/NN.wav.
Fa piu' tentativi e tiene quello che un riconoscitore vocale capisce meglio.
Uso: python voce.py ugo.onnx episodio [frasi]   (richiede piper-tts, faster-whisper)"""
import sys,re,ast,os,wave,difflib,unicodedata
import numpy as np
from piper import PiperVoice, SynthesisConfig
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
H=os.path.join(os.path.dirname(os.path.abspath(__file__)),'episodi',sys.argv[2]); os.makedirs(H+'/voce',exist_ok=True)
LINES=ast.literal_eval(re.search(r'LINES=(\[.*?\n\])',open(H+'/audio.py').read(),re.S).group(1))
W=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=4); v=PiperVoice.load(sys.argv[1]); sr=v.config.sample_rate
norm=lambda s:re.sub(r'[^a-z ]','',unicodedata.normalize('NFD',s.lower().replace("'",' ')).encode('ascii','ignore').decode()).split()
SOLO=[int(x) for x in sys.argv[3].split(',')] if len(sys.argv)>3 else None  # rifa' solo queste frasi, con piu' tentativi
for i,l in enumerate(LINES):
    if SOLO and i not in SOLO: continue
    best=(-1,)
    for k in range(18 if SOLO else 6):
        a=np.concatenate([c.audio_float_array for c in v.synthesize(l[2],SynthesisConfig(length_scale=[1.02,1.06,1.1][k%3],noise_scale=.55,noise_w_scale=.6))])
        p=np.concatenate([np.zeros(8000,'f'),resample_poly(a,16000,sr).astype('f'),np.zeros(8000,'f')])
        s,_=W.transcribe(p,language='it',beam_size=2); h=' '.join(x.text for x in s)
        q=difflib.SequenceMatcher(None,''.join(norm(l[2])),''.join(norm(h))).ratio()
        if q>best[0]: best=(q,h,a)
        if q>.985: break
    print(i,round(best[0],2),k+1,best[1],flush=True); a=best[2]/np.abs(best[2]).max()*.95
    with wave.open(f'{H}/voce/{i:02d}.wav','wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((a*32767).astype('<i2').tobytes())
print('FATTO')
