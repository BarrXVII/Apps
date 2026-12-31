"""Volti e busti comuni: si cambiano capelli, pelle, barba, labbra, maglia."""
import sys,os,json,inspect,numpy as np
G=os.path.dirname(os.path.abspath(__file__)); sys.path[:0]=[G,G+'/caffe']
import modelli as M, modelli_caffe as K_
from modelli import *
def salva(*a,**k): M.salva(*a,**k)
K_.salva=salva; SRC=inspect.getsource(K_.testa_viva)
def viso(capelli,pelle,colore,barba=1,labbra=(.78,.33,.28),h=.0205,sop=.055,luce_cap=(.55,.28,.12),nome='viso',extra=None):
    """capelli: espressione numpy della distanza (usa P,X,Y,Z,A,c1,ci,pun,on)"""
    K_.PELLE=pelle; K_.CAP=colore; s=SRC
    def r(a,b):
        nonlocal s
        assert a in s,a; s=s.replace(a,b)
    r("smin(smin(c1,ci,.14),pun,.10)",'('+capelli+')'); r("(.36+.16*noise(P,14,5))",f"({barba}*(.36+.16*noise(P,14,5)))"); r("V(.78,.33,.28)",f"V{tuple(labbra)}"); r("V(.55,.28,.12)",f"V{tuple(luce_cap)}"); r(".055,.055)",f"{sop},{sop})"); r(".055,.03)",f"{sop},.03)")
    if extra: r("    salva(nome",extra+"\n    salva(nome")
    exec(s,K_.__dict__); K_.testa_viva(nome,h)
def busto(nome,colore,pelle,scollo=None,h=.03,uTipo=0,giro=True):
    """colore(P,b)->campo di colore della maglia"""
    P=grid((-1.6,-2.9,-1.0),(1.6,-.75,.95),h); X,Y,Z=P; A=[np.abs(X),Y,Z]
    col=cap(P,(0,-.8,-.14),(0,-1.7,-.22),.39,.44); b=smin(cap(A,(0,-1.94,-.22),(1.02,-1.91,-.26),.44,.41),ell(P,(0,-2.4,-.05),(1.05,.85,.60)),.2); D=np.minimum(col,b); C=colore(P,b)
    if giro: co=np.sqrt((np.sqrt((X/.50)**2+((Z+.16)/.50)**2)-1)**2*.25+(Y+1.50+.10*Z)**2)-.06; D=np.minimum(D,co)
    C[(col<=D+1e-9)]=pelle*.92
    if scollo is not None: C[(b<=D+.004)&scollo(P)]=pelle*.92
    salva(nome,P,D,paint(C),h,np.full(X.shape,float(uTipo)))
def avvia(file,dove):
    M.OUT=os.path.join(os.path.dirname(os.path.abspath(file)),'modelli'); os.makedirs(M.OUT,exist_ok=True); f=M.OUT+'/indice.json'; q=sys.argv[1:]
    if os.path.exists(f): M.IDX.update(json.load(open(f)))
    for n,g in dove.items():
        if not q or n in q: g()
    json.dump(M.IDX,open(f,'w'))
