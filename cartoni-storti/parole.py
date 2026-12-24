"""Trova quando viene detta ogni parola (episodi/X/voce/parole.json), per i sottotitoli a tempo. Uso: python parole.py episodio"""
import sys,re,ast,os,json,unicodedata
import soundfile as sf,numpy as np
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
H=f'{os.path.dirname(os.path.abspath(__file__))}/episodi/{sys.argv[1]}'
LINES=ast.literal_eval(re.search(r'LINES=(\[.*?\n\])',open(H+'/audio.py').read(),re.S).group(1))
W=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=4); out=[]
n=lambda s:re.sub('[^a-z]','',unicodedata.normalize('NFD',s.lower()).encode('ascii','ignore').decode())
for i,l in enumerate(LINES):
    a,sr=sf.read(f'{H}/voce/{i:02d}.wav',dtype='float32'); p=np.concatenate([np.zeros(8000,'f'),resample_poly(a,2,3).astype('f'),np.zeros(8000,'f')])
    s,_=W.transcribe(p,language='it',word_timestamps=True,beam_size=2,initial_prompt=l[2]); ws=[w for x in s for w in x.words]; T=l[2].split(); cap=l[1].split()
    assert len(T)==len(cap),(i,T,cap)
    # carattere -> tempo, poi inizio di ogni parola
    ch=[];
    for w in ws:
        k=n(w.word); ch+=[w.start-.5+(w.end-w.start)*j/max(1,len(k)) for j in range(len(k))]
    tot=sum(len(n(w)) for w in T); pos=0; r=[]
    for w in T: r.append(round(max(0,ch[min(len(ch)-1,round(pos*len(ch)/tot))]),3)); pos+=len(n(w))
    out.append(r); print(i,len(ch),tot,r)
json.dump(out,open(H+'/voce/parole.json','w'))
