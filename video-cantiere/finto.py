# tempi provvisori per provare le scene prima della voce
import json,re
from copione import SCENE
t=.15;W=[];SC=[]
for s,l in enumerate(SCENE):
    SC.append(0 if s==0 else round(t-.1,3));f=0
    for k in l.split():
        if k=='/':f+=1;continue
        d=.09+.055*len(k);W.append(dict(s=s,f=f,w=k.replace('*',''),hot='*' in k,a=round(t,3),b=round(t+d,3)));t+=d+(.25 if k.endswith('...') else .02)
    t+=.3 if s!=4 else 1.3
json.dump(dict(end=t+.5,scenes=SC,words=W,talk=[abs((i%5)-2)/2.5 for i in range(900)]),open('timeline.json','w'),ensure_ascii=False);print(t,SC)
