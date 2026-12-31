"""Immagine del profilo: il volto dei video con la calotta aperta e il cervello acceso."""
import numpy as np, json, os
Q=os.path.dirname(os.path.abspath(__file__)); C=Q+'/../caffe/modelli/'; O=Q+'/modelli/'
I=json.load(open(C+'indice.json')); idx={}
def salva(n,a,h): a.astype('<f4').tofile(O+n+'.bin'); idx[n]=dict(I.get(n,{}),n=len(a),h=h); print(n,len(a),a[:,:3].min(0),a[:,:3].max(0))
v=np.fromfile(C+'viso.bin','<f4').reshape(-1,9); r=np.random.default_rng(4)
taglio=.47+.035*np.sin(v[:,0]*9)+.03*np.sin(v[:,2]*11)
tieni=(v[:,1]<taglio)|(v[:,8]==32); via=v[~tieni]; v=v[tieni]
salva('viso',v,I['viso']['h'])
salva('bocca',np.fromfile(C+'bocca.bin','<f4').reshape(-1,9),I['bocca']['h'])
for n in ('busto',): salva(n,np.fromfile(C+n+'.bin','<f4').reshape(-1,9),I[n]['h'])
# cervello: due emisferi con le pieghe
h=.030; g=np.arange(-1,1,h); X,Y,Z=np.meshgrid(g,g,g,indexing='ij'); ex,ey,ez=.70,.72,.76
R=np.sqrt((X/ex)**2+(Y/ey)**2+(Z/ez)**2); A=np.abs(X)
u=A*6+Y*5+1.3*np.sin(Y*9+Z*3)+.8*np.sin(Z*6); w=Z*5+Y*4+1.4*np.sin(A*8)
f=np.sin(u*2.1+1.6*np.sin(w)); so=np.maximum((1-np.abs(f))**1.5,np.exp(-(X/.05)**2)*1.3)
D=R-(1-.20*so); S=D<0; P=np.pad(S,1); vis=S&~(P[2:,1:-1,1:-1]&P[:-2,1:-1,1:-1]&P[1:-1,2:,1:-1]&P[1:-1,:-2,1:-1]&P[1:-1,1:-1,2:]&P[1:-1,1:-1,:-2])
s=np.clip(so[vis],0,1)[:,None]; col=np.array([.92,.27,.42])*(1-s)+np.array([.30,.01,.16])*s
p=np.stack([X[vis],Y[vis]+.52,Z[vis]-.08],1); m=p[:,1]>.40; n=len(p)
a=np.concatenate([p,col*(1+.10*r.standard_normal((n,1))),1-.85*s,1-.7*s,np.zeros((n,1))],1)[m]; salva('cervello',a,h)
json.dump(idx,open(O+'indice.json','w'))
