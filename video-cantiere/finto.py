# tempi provvisori per provare le scene prima della voce. Uso, dalla cartella dell'episodio: python ../finto.py
import json,sys;sys.path.insert(0,'.')
from copione import SCENE
t=.12;W=[];SC=[]
for s,l in enumerate(SCENE):
    SC.append(0 if s==0 else round(t-.16,3));f=0
    for k in l.split():
        if k=='/':f+=1;continue
        d=.07+.05*len(k);W.append(dict(s=s,f=f,w=k.replace('*',''),hot='*' in k,a=round(t,3),b=round(t+d,3)));t+=d+(.25 if k[-1] in '.?,' else .02)
    t+=.3
json.dump(dict(end=t+.5,scenes=SC,words=W,talk=[abs((i%5)-2)/2.5 for i in range(1200)]),open('timeline.json','w'),ensure_ascii=False);print(round(t,1),SC,[(w['w'],round(w['a'],1)) for w in W])
