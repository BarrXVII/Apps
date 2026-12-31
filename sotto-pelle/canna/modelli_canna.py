"""Modelli del video sulla marijuana: lui (ricci, cuffie al collo), chiave e serratura, clessidra, cassetta, panino, omino, auto."""
import sys,os,json,inspect,numpy as np
Q=os.path.dirname(os.path.abspath(__file__)); G=os.path.dirname(Q); sys.path[:0]=[G,G+'/caffe']
import modelli as M, modelli_caffe as K_
from modelli import *
M.OUT=Q+'/modelli'; K_.salva=salva=M.salva
K_.PELLE=PELLE=V(.66,.40,.27); K_.CAP=V(.20,.07,.045)
def viso():
    s=inspect.getsource(K_.testa_viva); a="smin(smin(c1,ci,.14),pun,.10)"; assert a in s
    r=np.random.default_rng(3); pts=[]
    for k in range(230):
        z=1-2*(k+.5)/230; an=k*2.39996; q=np.sqrt(1-z*z); x,y,w=q*np.cos(an)*.86,.60+z*.90,q*np.sin(an)*.95-.14
        if y>.50+.75*max(0,min(1,(w+.05)*1.6))*(1 if abs(x)<.66 else .55): pts.append((x,y,w,.15+.07*r.random()))
    K_.__dict__['RIC']=pts
    exec(s.replace(a,"smin(c1,np.minimum.reduce([sph(P,q[:3],q[3])+.03*np.sin(26*np.sqrt((X-q[0])**2+(Y-q[1])**2+(Z-q[2])**2)+9*np.arctan2(Y-q[1],X-q[0]))*.5 for q in RIC]),.03)"),K_.__dict__); K_.testa_viva('viso',.0205)
def cuffie():
    h=.027; P=grid((-1.35,-1.75,-.95),(1.35,-.55,1.05),h); X,Y,Z=P; A=[np.abs(X),Y,Z]
    t=np.arctan2(X,-(Z-.05)); r=np.sqrt((X/.80)**2+((Z-.0)/.78)**2); ar=np.maximum(np.sqrt(((r-1)*.8)**2+((Y+1.20+.12*Z)*.7)**2)-.085,Z-.42)
    q=[A[0]-.66,Y+1.34,Z-.52]; u=q[0]*.62+q[2]*.78; v=np.sqrt(np.maximum(q[0]**2+q[1]**2+q[2]**2-u*u,0)); co=np.maximum(v-.30,np.abs(u)-.12); cu=np.sqrt((v-.24)**2+(u+.13)**2)-.085; di=np.maximum(np.abs(v-.15)-.035,np.abs(u-.13)-.02)
    D=np.minimum.reduce([ar,co,cu,di]); C=strati(P,V(1.0,.42,.08)); K=np.full(X.shape,6.); C[cu<=D+1e-9]=V(.10,.09,.12); K[cu<=D+1e-9]=0; C[di<=D+1e-9]=V(.95,.92,.85); C[(ar<=D+1e-9)&(np.floor(t*9)%2==0)&(Z<.2)]=V(.12,.10,.13); salva('cuffie',P,D,paint(C),h,K)
def maglia():
    h=.03; P=grid((-1.6,-2.9,-1.0),(1.6,-.75,.95),h); X,Y,Z=P; A=[np.abs(X),Y,Z]
    col=cap(P,(0,-.8,-.14),(0,-1.7,-.22),.39,.44); b=smin(cap(A,(0,-1.95,-.22),(1.02,-1.93,-.26),.44,.41),ell(P,(0,-2.4,-.05),(1.05,.85,.60)),.2); co=np.sqrt((np.sqrt((X/.52)**2+((Z+.16)/.52)**2)-1)**2*.27+(Y+1.50+.10*Z)**2)-.075
    D=np.minimum.reduce([col,b,co]); a=np.arctan2(Y+2.25,X-.1); r=np.hypot(X-.1,Y+2.25); s=np.floor((a/(2*np.pi)*5+r*1.7+.06*np.sin(r*14))%1*4); C=strati(P,V(.10,.42,.40)); C[s==1]=V(.90,.42,.12); C[s==2]=V(.42,.16,.52); C[s==3]=V(.92,.70,.34); C[col<=D+1e-9]=PELLE*.9; C[co<=D+1e-9]=V(.10,.10,.13); salva('maglia',P,D,paint(C),h,np.zeros(X.shape))
def chiave():
    h=.036; P=grid((-1.1,-2.6,-.4),(1.1,2.1,.4),h); X,Y,Z=P; th=np.abs(Z)-.17
    an=np.minimum.reduce([np.abs(np.hypot(X-x,Y-y)-r)-.13 for x,y,r in ((0,1.45,.36),(-.55,.85,.36),(.55,.85,.36))]); g=cap(P,(0,.75,0),(0,-2.35,0),.19,.17); de=np.minimum.reduce([box(P,(.36,y,0),(.26,w,.12),.03) for y,w in ((-2.2,.12),(-1.88,.08),(-1.55,.13))]+[box(P,(.52,-2.2,0),(.16,.22,.12),.03)]); co=np.minimum(np.maximum(np.hypot(X,Z)-.28,np.abs(Y-.35)-.07),np.maximum(np.hypot(X,Z)-.26,np.abs(Y-.10)-.05))
    D=np.minimum.reduce([np.maximum(an,th),g,de,co]); C=strati(P,V(.10,.62,.34)); C+=noise(P,3,2)[...,None]*V(.05,.18,.08); K=np.full(X.shape,6.); v=np.abs(noise(P,2.4,8))<.05; C[v]=V(.55,1.0,.55); K[v]=7; salva('chiave',P,D,paint(C),h,K)
def serratura():
    h=.05; P=grid((-1.7,-2.4,-.45),(1.7,2.4,.35),h); X,Y,Z=P; pl=np.maximum(smax(np.abs(X)-1.35,np.abs(Y)-2.05,.5),np.abs(Z)-.18); bo=np.abs(smax(np.abs(X)-1.22,np.abs(Y)-1.92,.5))-.10; pl=np.minimum(pl,np.maximum(bo,np.abs(Z-.14)-.13))
    bu=np.minimum(np.hypot(X,Y-.25)-.36,np.maximum(np.abs(X)-.14-.10*np.clip(.1-Y,0,1),np.abs(Y+.45)-.70)); ri=np.maximum(np.abs(bu-.10)-.07,np.abs(Z-.18)-.13); D=np.minimum(pl,ri); D=smax(D,-np.maximum(bu,-Z-.9),.02); v=9
    for x in (-1,1):
        for y in (-1.6,1.6): v=np.minimum(v,sph(P,(x*.95,y,.18),.13))
    D=np.minimum(D,v); C=strati(P,V(.40,.26,.52)); C+=noise(P,3,5)[...,None]*V(.10,.05,.10); C[(ri<=D+1e-9)|(v<=D+1e-9)]=V(.95,.62,.20); C[(np.abs(bo)<.12)&(Z>.12)]=V(.85,.52,.18); salva('serratura',P,D,paint(C),h,np.full(X.shape,6.))
def clessidra():
    h=.045; P=grid((-1.5,-2.7,-1.5),(1.5,2.7,.02),h); X,Y,Z=P; R=np.hypot(X,Z)
    te=np.minimum(np.maximum(np.maximum(R-1.38,np.abs(np.abs(Y)-2.38)-.15),-9),np.maximum(R-1.22,np.abs(np.abs(Y)-2.15)-.09)); co=9
    for a in (np.pi*1.02,np.pi*1.98,np.pi*1.5): co=np.minimum(co,np.maximum(np.hypot(X-1.16*np.cos(a),Z-1.16*np.sin(a))-.10-.035*np.sin(Y*7)-.03*np.sin(Y*3.1),np.abs(Y)-2.2))
    pr=.13+.92*np.clip(np.abs(Y)/2.0,0,1)**.62*np.clip((2.35-np.abs(Y))*2.4,0,1)**.35; ve=np.maximum(np.maximum(np.abs(R-pr)-.045,np.abs(Y)-2.12),Z); D=np.minimum.reduce([te,co,ve]); C=strati(P,V(.46,.22,.12)); C+=np.sin(Y*22+4*noise(P,2,3))[...,None]*V(.06,.03,.02); C[te<=D+1e-9]=V(.55,.27,.13); C[ve<=D+1e-9]=V(.45,.75,.80); K=np.zeros(X.shape); K[ve<=D+1e-9]=6; salva('clessidra',P,D,paint(C),h,K)
def cassetta():
    h=.04; P=grid((-2.1,-1.4,-.35),(2.1,1.4,.35),h); X,Y,Z=P; b=np.maximum(smax(np.abs(X)-1.9,np.abs(Y)-1.22,.12),np.abs(Z)-.20); A=np.abs(X)
    fo=np.hypot(A-.78,Y-.10)-.30; b=smax(b,-fo,.02); tr=np.maximum(np.maximum(np.abs(X)-1.25+.25*(Y+1.22),np.abs(Y+1.02)-.22),np.abs(Z)-.27); et=np.maximum(np.maximum(np.abs(X)-1.62,np.abs(Y-.22)-.74),np.abs(Z)-.225); et=smax(et,-(np.maximum(np.abs(X)-1.18,np.abs(Y-.10)-.36)),.01); vi=9
    for x in (-1.72,1.72):
        for y in (-1.05,1.05): vi=np.minimum(vi,np.maximum(np.hypot(X-x,Y-y)-.09,np.abs(Z)-.235))
    b=smax(b,-np.maximum(np.maximum(np.abs(X)-.36,np.abs(Y-.10)-.22),-9),.01); D=np.minimum.reduce([b,tr,et,vi]); C=strati(P,V(.13,.12,.17)); e=et<=D+1e-9; C[e]=V(.94,.88,.74); C[e&(Y<-.12)]=V(.95,.40,.14); C[e&(np.abs(Y+.30)<.07)]=V(.12,.55,.48); C[e&(np.abs(Y-.72)<.025)&(np.abs(X)<1.4)]=V(.35,.30,.35); C[vi<=D+1e-9]=V(.7,.7,.72); C[tr<=D+1e-9]=V(.19,.17,.24); salva('cassetta',P,D,paint(C),h,np.full(X.shape,6.))
    P=grid((-.35,-.35,-.2),(.35,.35,.2),h*.9); X,Y,Z=P; R=np.hypot(X,Y); a=np.arctan2(Y,X); D=np.maximum(np.minimum(np.abs(R-.25)-.045,np.maximum(np.abs(((a/(2*np.pi)*6)%1)-.5)*R*1.05-.045,np.abs(R-.17)-.07)),np.abs(Z)-.17); C=strati(P,V(.96,.94,.90)); C[(R>.2)&(a>0)&(a<.6)]=V(.9,.2,.2); salva('rocchetto',P,D,paint(C),h*.9,np.zeros(X.shape))
def panino():
    h=.045
    def G_(y0,y1): return grid((-1.8,y0,-1.8),(1.8,y1,1.8),h)
    P=G_(-.4,.4); X,Y,Z=P; R=np.hypot(X,Z); D=np.maximum(R-1.42+.5*np.clip(-Y,0,1)**2,np.abs(Y)-.24)-.02; C=strati(P,V(.88,.52,.20)); C[Y>.17]=V(.98,.86,.60); salva('pane_sotto',P,D,paint(C),h)
    P=G_(-.3,1.3); X,Y,Z=P; R=np.hypot(X,Z); D=np.maximum(ell(P,(0,0,0),(1.50,1.02,1.50)),-Y); C=strati(P,V(.86,.44,.13)); C[Y<.09]=V(.98,.86,.60); C+=np.clip(Y-.5,0,1)[...,None]*V(-.10,-.08,-.02); r=np.random.default_rng(2); s=np.full(X.shape,9.)
    for k in range(64): a=k*2.39996; q=.95*np.sqrt((k+.5)/64); p=(1.50*q*np.cos(a),1.02*np.sqrt(1-q*q)+.01,1.50*q*np.sin(a)); s=np.minimum(s,ell(P,p,(.085,.055,.060) if k%2 else (.060,.055,.085)))
    D=np.minimum(D,s); C[s<=D+1e-9]=V(1.0,.93,.74); salva('pane_sopra',P,D,paint(C),h)
    P=G_(-.4,.4); X,Y,Z=P; R=np.hypot(X,Z); D=np.maximum(R-1.46-.05*noise(P,3,1),np.abs(Y)-.21)-.02+.05*noise(P,6,2); C=strati(P,V(.36,.17,.09)); C+=noise(P,5,4)[...,None]*V(.12,.06,.03); gr=np.abs(((X+Z)*1.6)%1-.5)<.10; C[gr&(Y>.12)]*=.45; salva('carne',P,D,paint(C),h)
    P=G_(-.6,.3); X,Y,Z=P; q=np.maximum(np.abs(X*.94+Z*.34),np.abs(Z*.94-X*.34)); yy=Y+.34*np.clip(q-1.15,0,1)**1.3*1.6; D=np.maximum(q-1.50,np.abs(yy)-.065); C=strati(P,V(1.0,.62,.06)); salva('formaggio',P,D,paint(C),h,np.full(X.shape,6.))
    P=G_(-.4,.4); X,Y,Z=P; R=np.hypot(X,Z); a=np.arctan2(Z,X); on=.13*np.sin(a*11)*np.clip(R-.7,0,1)+.05*np.sin(a*23+R*5); D=np.maximum(R-1.62-.07*np.sin(a*7),np.abs(Y-on)-.065); C=strati(P,V(.26,.68,.14)); C+=np.clip(R-1.2,0,1)[...,None]*V(.35,.35,.05); C[np.abs(np.sin(a*5.5))<.10]=V(.75,.92,.50); salva('insalata',P,D,paint(C),h)
    P=G_(-.3,.3); X,Y,Z=P; D=np.full(X.shape,9.); C=strati(P,V(.90,.12,.08))
    for x,z in ((-.62,.42),(.62,.42),(0,-.66)): R=np.hypot(X-x,Z-z); D=np.minimum(D,np.maximum(R-.74,np.abs(Y)-.10)); C[(R<.60)&(R>.24)&(np.abs(Y)>.03)]=V(1.0,.36,.22)
    salva('pomodoro',P,D,paint(C),h,np.full(X.shape,6.))
def omino():
    h=.04; P=grid((-.6,-.1,-.5),(.6,2.2,.5),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; t=sph(P,(0,1.72,0),.33); c=smin(cap(P,(0,.75,0),(0,1.12,0),.25,.30),cap(A,(.20,1.15,0),(.40,.72,.06),.12,.10),.08); g=cap(A,(.14,.70,0),(.17,.12,.02),.14,.13); D=np.minimum(smin(c,g,.06),t); C=strati(P,V(.88,.86,.82)); o=np.minimum.reduce([sph(A,(.12,1.76,.30),.055)]); D=np.minimum(D,o); C[o<=D+1e-9]=V(.05,.05,.07); salva('omino',P,D,paint(C),h,np.zeros(X.shape))
def auto():
    h=.055; P=grid((-1.15,-.1,-2.3),(1.15,1.65,2.3),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; c=box(P,(0,.55,0),(.95,.30,2.05),.18); ca=np.maximum(box(P,(0,1.05,.25),(.80,.42,1.15),.20),-(Z*.55+Y-.40)+.0*Y); ca=box(P,(0,1.02,.22),(.80-.0,.40,1.12),.22); vt=np.minimum(np.maximum(np.abs(box(P,(0,1.02,.22),(.80,.40,1.12),.22))-.05,np.maximum(np.abs(Y-1.06)-.20,-9)),9); ru=np.maximum(np.hypot(Y-.30,np.abs(Z+.0)-1.30)-.34,np.abs(A[0]-.88)-.14); mo=np.maximum(np.hypot(Y-.30,np.abs(Z)-1.30)-.16,np.abs(A[0]-.90)-.16); D=np.minimum.reduce([smin(c,ca,.05),ru,mo]); C=strati(P,V(.86,.30,.08)); K=np.full(X.shape,6.); e=(ca<=D+.03)&(np.abs(Y-1.08)<.19)&((A[0]<.62)|(np.abs(np.abs(Z-.22)-.52)<.42)); C[e]=V(.06,.09,.13); C[ru<=D+1e-9]=V(.04,.04,.05); C[mo<=D+1e-9]=V(.72,.72,.75); e=(Z<-1.93)&(np.abs(Y-.62)<.13)&(np.abs(A[0]-.66)<.20); C[e]=V(1,.95,.75); K[e]=10; e=(Z>1.93)&(np.abs(Y-.66)<.11)&(np.abs(A[0]-.66)<.22); C[e]=V(1,.05,.04); K[e]=10; C[(np.abs(Z)>1.95)&(np.abs(Y-.40)<.07)]=V(.15,.15,.17); C[(Z>1.95)&(A[0]<.26)&(np.abs(Y-.60)<.09)]=V(.92,.92,.88); salva('auto',P,D,paint(C),h,K)
if __name__=='__main__':
    f=M.OUT+'/indice.json'; q=sys.argv[1:]
    if os.path.exists(f): M.IDX.update(json.load(open(f)))
    for n,g in dict(viso=viso,bocca=K_.bocca,cuffie=cuffie,maglia=maglia,chiave=chiave,serratura=serratura,clessidra=clessidra,cassetta=cassetta,panino=panino,omino=omino,auto=auto).items():
        if not q or n in q: g()
    json.dump(M.IDX,open(f,'w'))
