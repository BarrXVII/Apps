"""Tatuaggio: lei (rasata ai lati, chignon, orecchini), macchinetta, castello, metropolitana, laser."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from comuni_modelli import *
PEL=V(.90,.62,.52); CAPE=V(.50,.07,.30)
def volto():
    # sopra: ciuffo tirato indietro con ciocche; ai lati rasato; chignon
    viso("np.minimum.reduce([smax(c1+.105,-(np.abs(X)-.45),.05),smax(ell(P,(0,.66,-.16),(.60,.92,.98))+.028*np.sin(X*34+np.sin(Z*4)*1.2),np.abs(X)-.60,.08),ell(P,(0,1.52,-.62),(.40,.34,.38))+.03*np.sin(np.arctan2(Y-1.5,X)*7+Z*9)])",PEL,CAPE,0,(.82,.12,.22),sop=.042,luce_cap=(.75,.20,.45))
def gioie():
    h=.018; P=grid((-1.0,-.55,-.3),(1.0,.1,1.15),h); X,Y,Z=P; A=[np.abs(X),Y,Z]
    an=np.sqrt((np.hypot(X-.0,Y+.275)-.055)**2+(Z-.985)**2)-.018; D=np.maximum(an,-(-Y-.262)*1.0-.0)
    o=np.sqrt((np.hypot(A[0]*0+Z+.06,Y+.33)-.15)**2+(A[0]-.80)**2)-.026; pi=sph(A,(.80,.02,.02),.038); D=np.minimum.reduce([an,o,pi]); C=strati(P,V(.96,.76,.26)); C[pi<=D+1e-9]=V(.3,.95,.95); salva('gioie',P,D,paint(C),h,np.full(X.shape,6.),False)
def canotta():
    def col(P,b): C=strati(P,V(.07,.07,.10)); X,Y,Z=P; C[(np.hypot(X,Y+2.62)<.22)]=V(.85,.80,.75); return C
    busto('canotta',col,PEL,scollo=lambda P:(np.abs(np.abs(P[0])-.56)>.15)&(P[1]>-2.18-.35*np.clip(np.abs(P[0])-.3,0,1)*(np.abs(P[0])<.5)),giro=False)
def macchinetta():
    h=.042; P=grid((-1.5,-2.4,-.7),(1.7,2.5,.7),h); X,Y,Z=P; rz=lambda x,z:np.hypot(X-x,Z-z)
    tu=np.maximum(rz(0,0)-.17-.10*np.clip((Y+1.9)*.35,0,.5),np.abs(Y+1.05)-1.05); im=np.maximum(rz(0,0)-.33-.025*np.sin(Y*26),np.abs(Y+.55)-.50); pu=np.maximum(rz(0,0)-.05-.14*np.clip(Y+2.35,0,1),np.abs(Y+2.12)-.22)
    te=np.minimum(box(P,(.55,.12,0),(.80,.09,.24),.04),box(P,(1.28,.95,0),(.09,.92,.24),.04)); te=np.minimum(te,box(P,(.72,1.80,0),(.62,.07,.20),.03)); bob=9
    for x in (.42,.95): bob=np.minimum(bob,np.maximum(rz(x,0)-.23-.02*np.sin(Y*50),np.abs(Y-.80)-.46))
    fl=np.minimum.reduce([np.maximum(rz(x,0)-.29,np.abs(Y-y)-.05) for x in (.42,.95) for y in (.30,1.30)]); vi=np.minimum(cap(P,(.42,1.80,0),(.42,2.35,0),.07),sph(P,(.42,2.35,0),.15)); mo=np.maximum(np.abs(np.hypot(X-0,Y-1.70)-.16)-.05,np.abs(Z)-.10); D=np.minimum.reduce([tu,im,pu,te,bob,fl,vi,mo]); C=strati(P,V(.62,.62,.68)); K=np.full(X.shape,6.); C[im<=D+1e-9]=V(.10,.09,.12); e=te<=D+1e-9; C[e]=V(.86,.62,.20); e=bob<=D+1e-9; C[e]=V(.80,.10,.32); C[e&(np.sin(Y*50)>.2)]=V(.55,.05,.20); C[fl<=D+1e-9]=V(.12,.12,.15); C[vi<=D+1e-9]=V(.95,.76,.30); C[pu<=D+1e-9]=V(.75,.78,.84); salva('macchinetta',P,D,paint(C),h,K)
def castello():
    h=.062; P=grid((-2.6,-2.3,-1.1),(2.6,2.7,.75),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; me=lambda u,y:np.where(((u*2.2)%1)<.55,y,y-.22)
    mu=np.maximum(np.maximum(A[0]-1.6,np.abs(Z+.35)-.45),np.maximum(Y-me(X,1.05),-2.2-Y)); r=np.hypot(A[0]-1.75,Z+.1); an=np.arctan2(Z+.1,A[0]-1.75); to=np.maximum(r-.62,np.maximum(Y-1.75,-2.2-Y)); co=np.maximum(np.abs(r-.62)-.12,np.maximum(Y-me(an*.9,2.25),-(Y-1.55))); D=np.minimum.reduce([mu,to,co]); ar=np.maximum(np.maximum(np.abs(X)-.72,-9),np.where(Y>-.75,np.hypot(X,Y+.75)-.72,np.abs(X)-.72)); D=np.maximum(D,-np.maximum(ar,-(Z+.45))); fe=np.maximum(np.maximum(np.abs(A[0]-1.75)-.09,np.abs(Y-.75)-.30),-(Z-.35)); D=np.maximum(D,-fe)
    C=strati(P,V(.62,.34,.36)); j=np.floor(Y*3.6); u=np.where(A[0]>1.2,an*1.6,X*1.7); C*=(1-.28*((np.abs(((u+j*.5)%1)-.5)>.43)|(np.abs((Y*3.6)%1-.5)>.42)))[...,None]; C*=(.85+.3*((np.floor(u+j*.5)*7+j*3)%5)/5)[...,None]; C[(ar<.13)&(ar>-.02)&(Z>.02)]=V(.90,.66,.60); C[(fe<.05)&(Z>.3)]=V(.12,.05,.08); salva('castello',P,D,paint(C),h,np.zeros(X.shape))
    P=grid((-.8,-1.55,-.12),(.8,.8,.12),h); X,Y,Z=P; s=np.where(Y>0,np.hypot(X,Y)-.70,np.abs(X)-.70); g=np.minimum(np.abs((X*3.2+.5)%1-.5)/3.2-.07,np.abs((Y*3.2)%1-.5)/3.2-.06); D=np.maximum.reduce([s,g,np.abs(Z)-.08,-1.5-Y]); C=strati(P,V(.42,.40,.48)); salva('grata',P,D,paint(C),h,np.full(X.shape,6.))
def metro():
    h=.055; P=grid((-1.25,-1.45,-3.2),(1.25,1.5,.3),h); X,Y,Z=P; D=box(P,(0,0,-1.6),(1.12,1.25,1.70),.22); fi=np.maximum(np.maximum(np.abs(X)-.86,np.abs(Y-.42)-.40),-Z-.06); D=np.maximum(D,-np.maximum(fi,-(Z-.03))); C=strati(P,V(.88,.86,.84)); K=np.full(X.shape,6.); C[Y<-.35]=V(.10,.62,.60); C[np.abs(Y+.35)<.07]=V(.95,.25,.50); C[(fi<.0)&(Z>-.12)]=V(.05,.07,.10)
    e=(np.hypot(np.abs(X)-.78,Y+.68)<.16)&(Z>0); C[e]=V(1,.95,.75); K[e]=10; e=(np.abs(Y-1.03)<.12)&(np.abs(X)<.66)&(Z>0); C[e]=V(1,.62,.15); K[e]=10; e=(np.abs(Y-.42)<.36)&(np.abs(((Z+.6)*1.1)%1-.5)<.33)&(Z<-.35)&(np.abs(X)>1.0); C[e]=V(1,.86,.55); K[e]=7; C[(np.abs(Y+1.0)<.12)&(Z>0)&(np.abs(X)<.4)]=V(.15,.15,.18); salva('metro',P,D,paint(C),h,K)
def laser():
    h=.045; P=grid((-.75,-1.3,-.6),(.75,1.7,.6),h); X,Y,Z=P; R=np.hypot(X,Z); D=np.minimum.reduce([np.maximum(R-.42,np.abs(Y-.65)-.80),np.maximum(R-.30+.10*np.clip(-Y-.2,0,1),np.abs(Y+.55)-.45),np.maximum(np.abs(R-.24)-.05,np.abs(Y+1.08)-.14),np.maximum(R-.50,np.abs(Y-.05)-.09),np.maximum(R-.50,np.abs(Y-1.25)-.09)]); C=strati(P,V(.90,.90,.94)); C[np.abs(Y-.65)<.10]=V(.95,.22,.50); C[(np.abs(Y-.05)<.1)|(np.abs(Y-1.25)<.1)]=V(.18,.18,.24); K=np.full(X.shape,6.); e=(np.abs(Y+1.08)<.15); C[e]=V(.15,1,.85); K[e]=7; salva('laser',P,D,paint(C),h,K)
if __name__=='__main__': avvia(__file__,dict(viso=volto,bocca=K_.bocca,gioie=gioie,canotta=canotta,macchinetta=macchinetta,castello=castello,metro=metro,laser=laser))
