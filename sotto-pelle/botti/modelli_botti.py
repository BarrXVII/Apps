"""Modelli del video sui botti: lui con berretto e piumino, il petardo, l'orecchio, i tre ossicini."""
import sys,os,json,numpy as np
Q=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.dirname(Q)); sys.path.insert(0,os.path.join(os.path.dirname(Q),'caffe'))
import modelli as M, modelli_caffe as K_
from modelli import *
M.OUT=os.path.join(Q,'modelli'); salva=M.salva; PELLE=K_.PELLE
GIACCA=V(.10,.13,.30); LANA=V(.85,.10,.34); LANA2=V(.95,.88,.80)
def linea(P,pts,r0,r1=None,k=.05):
    r1=r0 if r1 is None else r1; n=len(pts)-1; d=9
    for i in range(n):
        a,b=r0+(r1-r0)*i/n,r0+(r1-r0)*(i+1)/n; d=smin(d,cap(P,pts[i],pts[i+1],a,b),k) if i else cap(P,pts[i],pts[i+1],a,b)
    return d
def berretto():
    h=.024; P=grid((-1.1,.35,-1.25),(1.1,2.25,1.1),h); X,Y,Z=P; a=np.arctan2(X,Z+.08)
    co=np.cos(a*22)*.018
    d=ell(P,(0,.62,-.09),(.93,1.02,1.03))+co*np.clip((1.7-Y),0,1); d=np.maximum(d,.50-Y)
    R=np.sqrt((X/.95)**2+((Z+.09)/1.05)**2); br=np.sqrt(((R-.94)*.95)**2*1.0+((Y-.66)*.62)**2)-.115+np.cos(a*30)*.014
    po=sph(P,(0,1.80,-.12),.30)+noise(P,9,3)*.07+noise(P,17,4)*.05
    D=np.minimum.reduce([d,br,po]); C=strati(P,LANA); f=(np.abs(Y-1.02)<.07)|(np.abs(Y-1.24)<.035); C[f]=LANA2; z=np.abs(((a*22/(2*np.pi)*2)%2)-1); C[(np.abs(Y-1.13-.05*(z-.5))<.03)]=V(.30,.75,.85)
    C[br<=D+1e-9]=LANA*.82; C[po<=D+1e-9]=LANA2
    salva('berretto',P,D,paint(C),h,np.zeros(X.shape))
def piumino():
    h=.03; P=grid((-1.7,-2.9,-1.0),(1.7,-.70,.95),h); X,Y,Z=P; A=[np.abs(X),Y,Z]
    col=cap(P,(0,-.8,-.14),(0,-1.7,-.22),.39,.44); q=np.abs(np.sin((Y+.05*np.abs(X))*8.2)); qq=.075*np.sqrt(q)
    b=smin(cap(A,(0,-1.95,-.22),(1.08,-1.92,-.26),.44,.42),ell(P,(0,-2.45,-.05),(1.08,.85,.60)),.2)-qq
    sc=np.sqrt((np.sqrt((X/1.0)**2+((Z+.16)/.95)**2)-.55)**2+((Y+1.22-.10*np.clip(-Z,-.5,1))*.72)**2)-.175+.018*np.cos(np.arctan2(X,Z)*26)
    pe=np.maximum(box(P,(.26,-1.80,.60),(.17,.42,.07),.04)+.012*np.cos(X*60),-9)
    zi=np.maximum(np.abs(X)-.035,np.abs(b)-.03); D=np.minimum.reduce([col,b,sc,pe]); C=strati(P,GIACCA); C[q<.16]=GIACCA*.45; C[(np.abs(X)<.05)&(b<=D+1e-9)&(Z>0)]=V(.80,.78,.75)
    C[col<=D+1e-9]=PELLE*.9; e=sc<=D+1e-9; C[e]=LANA2; an=np.floor(np.arctan2(X,Z)*5)%2; C[e&(an==0)]=LANA; e=pe<=D+1e-9; C[e]=LANA2; C[e&((np.floor(Y*7)%2)==0)]=LANA
    salva('piumino',P,D,paint(C),h,np.zeros(X.shape))
def petardo_mano():
    h=.0235; P=grid((-.72,-.80,-.65),(1.75,1.25,.85),h); X,Y,Z=P; R=np.sqrt(X**2+Z**2)
    t=cyl(P,(0,.05,0),.37,.74)-.02; mi=linea(P,[(0,.7,0),(.03,.92,.02),(-.05,1.06,.04),(.02,1.20,.02)],.045)
    dita=[[(.72,y*.8,.16),(.56,y,.42),(.22,y+.01,.48),(-.06,y+.01,.48)] for y in (.22,.04,-.14,-.31)]
    m=mano(P,(1.45,-.45,-.1),(.78,-.03,.02),dita,[(.66,.10,-.10),(.48,.20,-.38),(.12,.24,-.46)],.088)
    ma=cap(P,(1.26,-.37,-.08),(1.8,-.62,-.12),.31,.36)-.03*np.abs(np.sin(X*16)); po=np.sqrt((np.sqrt((Y+.355+.45*(X-1.24))**2+(Z+.08)**2)-.27)**2+(X-1.22)**2)-.08
    D=np.minimum.reduce([t,mi,m,ma,po]); C=strati(P,PELLE); e=t<=D+1e-9; C[e]=V(.80,.06,.07); an=np.arctan2(X,Z); C[e&((np.floor((Y*3+an*.955)%2)==0)&(np.abs(Y-.05)<.60))]=V(.98,.72,.16); C[e&(Y>.72)]=V(.25,.20,.18); C[e&(np.abs(Y-.62)<.05)]=V(.96,.93,.85)
    K=np.zeros(X.shape); K[e]=6; C[mi<=D+1e-9]=V(.55,.50,.42); C[ma<=D+1e-9]=GIACCA; C[po<=D+1e-9]=LANA
    salva('petardo_mano',P,D,paint(C),h,K)
def petardone():
    # tagliato a meta': cartone a strati, polvere, miccia
    h=.040; P=grid((-1.35,-2.3,-1.35),(1.35,2.7,1.0),h); X,Y,Z=P; R=np.sqrt(X**2+Z**2); n=noise(P,5,2)
    g=np.maximum(R-1.15,np.abs(Y)-2.05); g=np.maximum(g,-np.maximum(R-.80,np.abs(Y+.05)-1.75)); g=np.maximum(g,Z-.10)
    pol=np.maximum(np.maximum(R-.80,np.abs(Y+.15)-1.62),Z+.04+.10*noise(P,3.2,6)+.07*noise(P,8,7))
    ta=np.maximum(np.maximum(R-.80,np.abs(Y-1.62)-.16),Z-.10); D=np.minimum.reduce([g,pol,ta]); C=strati(P,V(.78,.07,.08)); st=(np.floor((R-.8)/.07)%2)==0; e=(g<=D+1e-9)&(Z>.02); C[e]=V(.74,.56,.38); C[e&st]=V(.52,.36,.22); an=np.arctan2(X,Z); e2=(g<=D+1e-9)&(Z<.02)&(np.floor((Y*1.4+an*.955)%2)==0); C[e2]=V(.98,.70,.15)
    e=pol<=D+1e-9; C[e]=V(.13,.13,.15)+(n[e]*.05)[:,None]; C[e&(noise(P,15,9)>.45)]=V(.62,.62,.66); C[ta<=D+1e-9]=V(.70,.62,.50)
    salva('petardone',P,D,paint(C),h,np.zeros(X.shape))
def orecchio():
    # padiglione: elica arrotolata, antelice a Y, conca profonda, trago, lobo
    h=.026; P=grid((-1.35,-1.75,-.80),(1.35,1.65,1.0),h); X,Y,Z=P
    fuori=[(-.40,-.02,.16),(-.60,.42,.24),(-.52,.92,.34),(-.12,1.22,.42),(.38,1.16,.48),(.76,.78,.52),(.90,.22,.50),(.80,-.34,.42),(.52,-.80,.32),(.18,-1.12,.24)]
    pol=np.array([(a,b) for a,b,_ in fuori]+[(-.10,-1.42),(-.42,-1.20),(-.46,-.70),(-.40,-.3)])
    ins=np.zeros(X.shape,bool); n=len(pol); dl=np.full(X.shape,9.)
    for k in range(n):
        (x1,y1),(x2,y2)=pol[k],pol[(k+1)%n]; ins^=((y1>Y)!=(y2>Y))&(X<(x2-x1)*(Y-y1)/(y2-y1+1e-9)+x1); dx,dy=x2-x1,y2-y1; t=np.clip(((X-x1)*dx+(Y-y1)*dy)/(dx*dx+dy*dy),0,1); dl=np.minimum(dl,np.hypot(X-x1-t*dx,Y-y1-t*dy))
    d2=np.where(ins,-dl,dl); fondo=.10+.18*np.clip(X+.3,0,1.2); lam=np.maximum(d2,np.abs(Z-fondo+.05)-.10); D=lam
    lo=ell(P,(-.10,-1.14,.14),(.34,.36,.15)); D=smin(D,lo,.16)
    eli=linea(P,fuori,.150,.115,.08); D=smin(D,eli,.05)
    rad=linea(P,[(-.40,-.02,.20),(-.12,.06,.16),(.14,.10,.10)],.10,.06); D=smin(D,rad,.05)
    ant=linea(P,[(-.02,.62,.30),(.24,.42,.36),(.40,.10,.40),(.38,-.28,.40),(.16,-.62,.36),(-.06,-.72,.34)],.10,.13,.06); D=smin(D,ant,.05); an2=linea(P,[(-.38,.60,.22),(-.05,.50,.28),(.24,.40,.34)],.075,.10); D=smin(D,an2,.05); an3=linea(P,[(-.10,.98,.24),(.10,.72,.28),(.26,.40,.34)],.075,.10); D=smin(D,an3,.05)
    D=smax(D,-ell(P,(-.02,-.22,.22),(.34,.40,.30)),.05); tr=ell(P,(-.42,-.26,.34),(.15,.20,.17)); D=smin(D,tr,.06)
    gu=np.maximum(box(P,(0,0,-.60),(1.6,2.2,.34),.05),np.sqrt((X/1.33)**2+(Y/1.70)**2)*1.3-1.3); D=smin(D,gu,.05); con=smin(cyl(P,(-.02,-.22,-.15),.36,.30,2),9*np.ones(X.shape),.01); D=np.minimum(D,np.maximum(np.maximum(np.sqrt((X+.02)**2+(Y+.22)**2)-.44,np.abs(Z+.12)-.24),-(np.sqrt((X+.02)**2+(Y+.22)**2)-.30-.35*np.clip(Z+.1,0,1)))); D=smax(D,-cyl(P,(-.10,-.22,0),.17,2,2),.04)
    C=strati(P,PELLE); al=np.exp(-np.minimum(eli,lo).clip(0)*22); C+=(V(1.05,.40,.30)-PELLE)*(al*.75)[...,None]; am=np.exp(-np.minimum(np.minimum(ant,an2),an3).clip(0)*22); C+=(V(1.0,.66,.50)-PELLE)*(am*.5)[...,None]
    sc=np.clip((fondo+.14-Z)*4,0,1)*(1-al)*(1-am); C*=(1-.62*sc)[...,None]; C[gu<=D+.002]=PELLE*V(.40,.34,.36); r=np.hypot(X+.10,Y+.22); C[(r<.21)&(Z<.1)]=V(.30,.04,.05)
    salva('orecchio',P,D,paint(C),h,np.zeros(X.shape))
def ossicini():
    OS=V(.93,.86,.72)
    def fatto(nome,D,P,h):
        X,Y,Z=P; C=strati(P,OS); C-=np.clip(noise(P,3,2),0,1)[...,None]*V(.10,.16,.22); C[noise(P,11,5)>.62]*=.72; salva(nome,P,D+noise(P,6,1)*.02,paint(C),h,np.full(X.shape,6.))
    h=.034; P=grid((-.8,-1.7,-.6),(.9,.9,.6),h)
    D=smin(ell(P,(0,.42,0),(.40,.38,.36)),cap(P,(0,.2,0),(-.05,-.15,0),.20,.17),.15); D=smin(D,cap(P,(-.05,-.15,0),(-.28,-1.55,.08),.17,.10),.12); D=smin(D,cap(P,(0,-.12,0),(.45,-.20,.25),.10,.05),.08); fatto('martello',D,P,h)
    P=grid((-.7,-1.3,-.6),(1.3,.8,.6),h); D=ell(P,(0,.25,0),(.44,.40,.36)); D=smin(D,cap(P,(.2,.3,0),(1.05,.42,-.05),.20,.09),.15); D=smin(D,cap(P,(.05,.05,0),(.18,-1.05,.05),.19,.09),.12); D=smin(D,sph(P,(.05,-1.12,.05),.12),.06); fatto('incudine',D,P,h)
    P=grid((-.9,-.9,-.5),(.9,.9,.5),h); D=ell(P,(-.62,0,0),(.17,.16,.14)); D=smin(D,linea(P,[(-.55,.05,0),(-.25,.42,0),(.25,.52,0),(.55,.46,0)],.085),.05); D=smin(D,linea(P,[(-.55,-.05,0),(-.25,-.42,0),(.25,-.52,0),(.55,-.46,0)],.085),.05); D=smin(D,ell(P,(.62,0,0),(.10,.62,.32)),.05); fatto('staffa',D,P,h)
if __name__=='__main__':
    f=M.OUT+'/indice.json'; q=sys.argv[1:]
    if os.path.exists(f): M.IDX.update(json.load(open(f)))
    K_.salva=M.salva
    for n,g in dict(viso=lambda:K_.testa_viva('viso',.0200),bocca=K_.bocca,berretto=berretto,piumino=piumino,petardo_mano=petardo_mano,petardone=petardone,orecchio=orecchio,ossicini=ossicini).items():
        if not q or n in q: g()
    # sotto il berretto niente capelli
    a=np.fromfile(M.OUT+'/viso.bin','<f4').reshape(-1,9); a=a[~((a[:,8]==33)&(a[:,1]>.60))]; a.tofile(M.OUT+'/viso.bin'); M.IDX['viso']['n']=len(a)
    json.dump(M.IDX,open(f,'w'))
