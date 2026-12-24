"""Riguarda il video e segna le parti lente: ogni mezzo secondo misura quanto cambia l'immagine (pellicola e grana escluse).
Uso: python controllo.py video.mp4 cartella   -> stampa i tratti LENTI e impagina i fotogrammi"""
import sys,subprocess,os,json,numpy as np
v,d=sys.argv[1:3]; os.makedirs(d,exist_ok=True); w,h=90,160
raw=subprocess.run(['ffmpeg','-v','error','-i',v,'-vf',f'fps=10,scale={w}:{h}:flags=area,format=gray','-f','rawvideo','-'],capture_output=True).stdout
F=np.frombuffer(raw,np.uint8).reshape(-1,h,w).astype(float)[:,:120]; K=np.ones(5)/5
for ax in (1,2): F=np.apply_along_axis(lambda r:np.convolve(r,K,'same'),ax,F)
m=np.abs(F[5:]-F[:-5]).mean((1,2)); q=[m[i:i+5].mean() for i in range(0,len(m)-4,5)]
S=float(sys.argv[3]) if len(sys.argv)>3 else 5
print('movimento medio',round(np.mean(q),1),'| ogni mezzo secondo:',*[round(x) for x in q]); print('LENTI:',' '.join(f'{i/2:.1f}s({x:.1f})' for i,x in enumerate(q[:-4]) if x<S) or 'nessuno')
n=(len(F)+9)//10; subprocess.run(['ffmpeg','-v','error','-y','-i',v,'-vf','fps=2,scale=236:-1,tile=8x5:padding=4',f'{d}/{os.path.basename(v)[:-4]}_%d.jpg'])
