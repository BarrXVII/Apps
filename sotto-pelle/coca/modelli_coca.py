"""Modelli del video sulla cocaina: lui (rasato, biondo) con occhiali e chiodo, cristallo, vasca in sezione, cuore-motore."""
import sys,os,json,inspect,numpy as np
Q=os.path.dirname(os.path.abspath(__file__)); G=os.path.dirname(Q); sys.path[:0]=[G,G+'/caffe']
import modelli as M, modelli_caffe as K_
from modelli import *
M.OUT=Q+'/modelli'; K_.salva=salva=M.salva
K_.PELLE=PELLE=V(.84,.56,.43); K_.CAP=V(.62,.50,.27)
def viso():
    s=inspect.getsource(K_.testa_viva); a="smin(smin(c1,ci,.14),pun,.10)"; assert a in s
    exec(s.replace(a,"c1+.035").replace("+noise(P,5,8)*.05","*.25+noise(P,16,8)*.03"),K_.__dict__); K_.testa_viva('viso',.0200)
def occhiali():
    h=.0215; P=grid((-1.0,-.35,-.35),(1.0,.45,1.15),h); X,Y,Z=P; A=[np.abs(X),Y,Z]
    # lenti a mascherina, montatura, stanghette
    zc=1.02-.42*A[0]**2-.10*A[0]; q=np.abs(Z-zc)-.030; f=np.sqrt(((A[0]-.31)/.285)**2+((Y-.02)/.20)**2*1.0)
    forma=np.maximum(np.abs(A[0]-.31)-.27,np.abs(Y-.02+.05*(A[0]-.3))-.165)-.0; le=np.maximum(forma-.0,q)
    mo=np.maximum(np.maximum(forma-.045,-(forma+.012)),np.abs(Z-zc)-.048); po=np.maximum(np.maximum(A[0]-.09,np.abs(Y-.10)-.035),np.abs(Z-zc)-.045)
    st=cap(A,(.60,.07,.80),(.80,.05,-.10),.036,.030)
    D=np.minimum.reduce([le,mo,po,st]); C=strati(P,V(.05,.05,.06)); e=le<=D+1e-9; C[e]=V(.10,.03,.05); C[e]+=(np.clip((Y[e]+.15)*2.2,0,1)[:,None])*V(.42,.05,.12); K=np.full(X.shape,6.); C[(mo<=D+1e-9)|(po<=D+1e-9)|(st<=D+1e-9)]=V(.80,.62,.22)
    salva('occhiali',P,D,paint(C),h,K,False)
def chiodo():
    h=.03; P=grid((-1.6,-2.9,-1.0),(1.6,-.75,.95),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; NE=V(.075,.070,.085)
    col=cap(P,(0,-.8,-.14),(0,-1.7,-.22),.39,.44); b=smin(cap(A,(0,-1.92,-.22),(1.04,-1.88,-.26),.45,.42),ell(P,(0,-2.4,-.05),(1.06,.85,.60)),.18)
    ma=smin(cap(P,(0,-1.62,-.18),(0,-2.5,-.06),.50,.64),ell(P,(0,-2.4,-.02),(.80,.7,.57)),.1); ap=A[0]-(.15+.30*np.clip(Y+2.35,0,1)); gi=smax(b-.05,-np.maximum(ap,-Z),.03)
    ri=smax(cap(A,(.52,-1.30,-.05),(.22,-2.25,.50),.17,.13),-cap(P,(0,-1.2,-.1),(0,-2.4,0),.47,.52),.03); ri=ri+.0
    r=np.sqrt((X/.40)**2+((Y+1.52)/.42)**2); an=np.arctan2(X,-(Y+1.3)); ca=np.sqrt(((np.sqrt(X**2+(Y+1.30)**2)-.50))**2+(Z-.42-.10*np.cos(an))**2)-.045-.018*np.cos(an*46); ca=np.maximum(ca,Y+1.32)
    bo=9
    for x,y in ((.62,-1.52),(.80,-1.60),(.46,-1.85),(.40,-2.02)): bo=np.minimum(bo,np.sqrt((A[0]-x)**2+(Y-y)**2+(np.maximum(Z,0)-Z)**2)-.045)
    bo=np.maximum(bo,np.abs(np.minimum(gi,ri))-.05); D=np.minimum.reduce([col,gi,ma,ri,ca,bo]); C=strati(P,NE); K=np.zeros(X.shape); K[(gi<=D+1e-9)|(ri<=D+1e-9)]=6
    C[ma<=D+1e-9]=V(.70,.68,.66); C[col<=D+1e-9]=PELLE*.9; C[ri<=D+1e-9]=NE*1.35; e=(ca<=D+1e-9)|(bo<=D+1e-9); C[e]=V(.95,.72,.22); K[e]=6; K[ma<=D+1e-9]=0
    salva('chiodo',P,D,paint(C),h,K)
def cristallo():
    h=.045; P=grid((-1.5,-2.3,-1.5),(1.5,2.4,1.5),h); X,Y,Z=P; r=np.random.default_rng(5); D=np.full(X.shape,9.); I=np.zeros(X.shape)
    for k,(c,d,l,w) in enumerate([((0,-.2,0),(.10,1,.05),2.1,.62),((-.55,-.9,.2),(-.55,1,.25),1.25,.40),((.6,-.9,.1),(.62,1,.15),1.35,.42),((.1,-1.0,.6),(.15,1,.75),1.05,.36),((-.2,-1.0,-.5),(-.2,1,-.8),1.1,.38),((.25,-1.3,.35),(.9,.5,.6),.8,.28),((-.4,-1.3,.4),(-1,.45,.5),.8,.27)]):
        d=np.array(d,float); d/=np.linalg.norm(d); u=np.cross(d,[.3,.2,1]); u/=np.linalg.norm(u); v=np.cross(d,u); q=[X-c[0],Y-c[1],Z-c[2]]; t=sum(q[i]*d[i] for i in range(3)); a=sum(q[i]*u[i] for i in range(3)); b=sum(q[i]*v[i] for i in range(3))
        e=np.full(X.shape,-9.)
        for m in range(6): g=m*np.pi/3+k; e=np.maximum(e,a*np.cos(g)+b*np.sin(g)-w); e=np.maximum(e,(a*np.cos(g)+b*np.sin(g))*.75+(t-l)*.62)
        e=np.maximum(e,-t-1.0); s=e<D; I[s]=k; D=np.minimum(D,e)
    C=strati(P,V(.80,.90,1.0)); n=noise(P,2.2,3); C*= (1-.22*((I%3)/2))[...,None]; C-=np.clip(n,0,1)[...,None]*V(.30,.16,.06); K=np.full(X.shape,6.); ve=np.abs(noise(P,2.6,9))<.035; K[ve]=8; C[ve]=V(.5,.1,.1)
    salva('cristallo',P,D,paint(C),h,K)
def vasca():
    h=.045; P=grid((-3.0,-4.6,-1.65),(3.0,1.0,.06),h); X,Y,Z=P; T_=.6
    def guscio(a,b,c): return ell(P,(0,T_,0),(a,b,c))
    fu=np.maximum(guscio(2.72,1.80,1.42),Y-T_); de=guscio(2.52,1.60,1.22); d=smax(fu,-de,.02)
    R=np.sqrt((X/2.70)**2+(Z/1.40)**2); bo=np.sqrt(((R-1)*1.9)**2+(Y-T_)**2)-.15; d=smin(d,bo,.05)
    pie=np.minimum(cap([np.abs(X),Y,Z],(1.55,-.75,-.55),(1.80,-1.45,-.72),.17,.12),sph([np.abs(X),Y,Z],(1.84,-1.50,-.72),.20)); d=smin(d,pie,.08)
    tu=np.maximum(cyl(P,(0,-2.7,0),.36,1.75),-cyl(P,(0,-2.7,0),.25,2.2)); an=np.minimum(np.abs(Y+1.35),np.minimum(np.abs(Y+2.4),np.abs(Y+3.5))); tu=np.minimum(tu,np.maximum(np.maximum(np.sqrt(X**2+Z**2)-.46,an-.11),-(np.sqrt(X**2+Z**2)-.25)))
    d=smax(d,-cyl(P,(0,-1.0,0),.25,.5),.02); fl=np.maximum(np.abs(np.sqrt(X**2+Z**2)-.31)-.07,np.abs(Y+1.0)-.05); D=np.minimum.reduce([d,tu,fl]); D=np.maximum(D,Z-0.0)
    C=strati(P,V(.86,.88,.92)); K=np.full(X.shape,6.); e=(tu<=D+.002)|(fl<=D+.002); C[e]=V(.78,.50,.22); e=pie<=d+.03; C[e]=V(.90,.68,.25); ta=(Z>-.05); C[ta&~((tu<=D+.05))]=V(.46,.50,.60); n=noise(P,3,4); C[(n>.55)&~ta]*=.78
    salva('vasca',P,D,paint(C),h,K)
def tappo():
    h=.034; P=grid((-.6,-.6,-.6),(.6,1.1,.6),h); X,Y,Z=P; R=np.sqrt(X**2+Z**2); t=np.maximum(R-(.24+.10*np.clip(Y+.3,0,.6)),np.abs(Y)-.22); t=np.minimum(t,np.maximum(R-.42,np.abs(Y-.22)-.08))
    a=np.sqrt((np.sqrt(X**2+(Y-.55)**2)-.20)**2+Z**2)-.05; D=np.minimum(t,a); C=strati(P,V(.93,.97,1.0)); C[a<=D+1e-9]=V(.95,.72,.25); C[noise(P,6,3)>.4]*=.8; salva('tappo',P,D,paint(C),h,np.full(X.shape,6.))
def motore():
    # cilindro di carne tagliato davanti, pistone, biella
    h=.036; P=grid((-.85,-1.5,-.95),(.85,2.0,.08),h); X,Y,Z=P; R=np.sqrt(X**2+Z**2); fi=.05*(np.sin(Y*15)>0)
    c=np.maximum(np.maximum(R-.66-fi,np.abs(Y-.1)-1.35),-(np.maximum(R-.50,np.abs(Y+.15)-1.30))); te=np.minimum(cap(P,(-.25,1.35,-.2),(-.40,1.95,-.3),.15,.13),cap(P,(.25,1.35,-.2),(.42,1.95,-.3),.15,.13)); D=np.maximum(smin(c,te,.08),Z); C=strati(P,V(.70,.09,.10)); n=noise(P,3,2); C+=n[...,None]*V(.14,.03,.03); C[(Z>-.045)&(R<.75)]=V(.95,.36,.32); C[te<c]=V(.20,.28,.75); C[(te<c)&(X>0)]=V(.80,.12,.12); C[(np.abs(noise(P,2.3,6))<.05)&(Z<-.06)]=V(.32,.03,.12); salva('cilindro',P,D,paint(C),h,np.zeros(X.shape))
    P=grid((-.55,-.5,-.55),(.55,.5,.55),h); X,Y,Z=P; R=np.sqrt(X**2+Z**2); D=np.maximum(R-.47+.03*(np.abs((Y-.1)%.16-.08)<.03)*(Y>0),np.abs(Y)-.38); D=np.maximum(D,-np.maximum(R-.34,Y+.10)); C=strati(P,V(.70,.72,.78)); C[Y>.30]=V(.45,.40,.42); salva('pistone',P,D,paint(C),h,np.full(X.shape,6.))
    P=grid((-.35,-1.75,-.2),(.35,.25,.2),h); X,Y,Z=P; D=smin(cap(P,(0,0,0),(0,-1.5,0),.085,.11),np.maximum(np.sqrt(X**2+(Y+1.5)**2)-.25,np.abs(Z)-.13),.08); D=np.minimum(D,np.maximum(np.sqrt(X**2+Y**2)-.16,np.abs(Z)-.13)); C=strati(P,V(.62,.56,.52)); C[np.sqrt(X**2+(Y+1.5)**2)<.10]=V(.1,.1,.1); salva('biella',P,D,paint(C),h,np.full(X.shape,6.))
if __name__=='__main__':
    f=M.OUT+'/indice.json'; q=sys.argv[1:]
    if os.path.exists(f): M.IDX.update(json.load(open(f)))
    for n,g in dict(viso=viso,bocca=K_.bocca,occhiali=occhiali,chiodo=chiodo,cristallo=cristallo,vasca=vasca,tappo=tappo,motore=motore).items():
        if not q or n in q: g()
    json.dump(M.IDX,open(f,'w'))
