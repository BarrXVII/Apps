"""Gas dei palloncini: lui (cresta verde, lentiggini), ghiacciolo, boccia, torta, torre, pila, mano, ombrello."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from comuni_modelli import *
PEL=V(.95,.74,.62); VER=V(.16,.72,.34); CIE=V(.35,.78,1); COR=V(1,.36,.34); GIA=V(1,.82,.20); CRO=V(.76,.80,.86); BIA=V(.97,.95,.92)
def volto(): viso("np.minimum(smax(ell(P,(0,.46,-.14),(.795,.66,.85)),-np.maximum(np.abs(X)-.66,Y-.50+.3*X*X)*1.0,.05)+.02,smax(ell(P,(0,.86,-.10),(.17,.72+.0*Y,.92))+.05*np.sin(np.arctan2(Z+.1,Y-.3)*17)+.02*noise(P,15,3),-(Y-.55),.05))",PEL,VER,0,(.86,.42,.40),sop=.05,luce_cap=(.5,1,.45))
def lentiggini():
    h=.02; P=grid((-.55,-.28,.45),(.55,.12,1.0),h); X,Y,Z=P; D=np.full(X.shape,9.); r=np.random.default_rng(5); zc=.865-.42*(np.abs(X)-.05)**2-.12*np.clip(-Y-.1,0,1)
    for k in range(26):
        x=r.uniform(.14,.50)*(1 if k%2 else -1); y=r.uniform(-.24,-.10); D=np.minimum(D,np.maximum(np.hypot(X-x,Y-y)-.017,np.abs(Z-zc)-.03))
    salva('lentiggini',P,D,paint(strati(P,V(.70,.36,.24))),h,None,False)
def maglia():
    def col(P,b): X,Y,Z=P; C=strati(P,GIA*.95); C[np.floor(Y*5.5)%2==0]=V(.12,.14,.30); return C
    busto('maglia',col,PEL)
def palloncino():
    for n,c in (('pal_r',COR),('pal_c',CIE),('pal_g',GIA)):
        h=.06; P=grid((-.8,-1.15,-.8),(.8,.9,.8),h); X,Y,Z=P; k=.72*(1-.22*np.clip(-Y,0,1)); D=np.minimum(np.sqrt((X/k)**2+(Y/.86)**2+(Z/k)**2)*.72-.72,np.maximum(np.hypot(X,Z)-.05-.14*np.clip(-Y-.92,0,.2)*4,np.abs(Y+.95)-.08)); C=strati(P,c); e=np.hypot(X+.26,Y-.34)<.16; C[e&(Z>.3)]=V(1,1,1); salva(n,P,D,paint(C),h,np.full(X.shape,6.))
def ghiacciolo():
    h=.055; P=grid((-1.0,-2.3,-.5),(1.0,1.75,.5),h); X,Y,Z=P; c=smax(smax(np.where(Y>.7,np.hypot(X,Y-.7),np.abs(X))-.82,-Y-1.05,.08),np.abs(Z)-.32,.14); gr=9.
    for x in (-.4,0,.4): c=np.maximum(c,-cap(P,(x,-.7,.40),(x,.75,.40),.10,.10))
    st=box(P,(0,-1.6,0),(.17,.62,.07),.05); mo=sph(P,(.80,1.35,.1),.52)+.06*noise(P,11,3); c=np.maximum(c,-mo); D=np.minimum(c,st); C=strati(P,CIE); C[Y>.15]=COR; C[(Y>-.45)&(Y<.15)]=GIA; n=noise(P,9,6); C[(n>.25)&(c<=D+.01)]=V(.93,.98,1); C[st<=D+1e-9]=V(.80,.60,.36); salva('ghiacciolo',P,D,paint(C),h,np.full(X.shape,6.))
def pesce():
    h=.032; P=grid((-.75,-.45,-.28),(.62,.45,.28),h); X,Y,Z=P; A=[X,Y,np.abs(Z)]; c=ell(P,(.05,0,0),(.42,.28,.20)); co=np.maximum(np.maximum(np.abs(Y)+.55*(X+.35)-.06-.0*X,-X-.68),np.abs(Z)-.045); co=np.maximum(np.maximum(np.abs(Y)-.75*(-X-.30),-X-.70),np.abs(Z)-.045); pi=np.maximum(ell(P,(.0,.26,0),(.22,.14,.05)),-9); D=np.minimum.reduce([c,co,pi]); C=strati(P,V(1,.46,.08)); C[np.abs(X+.02)<.06]=BIA; C[(co<=D+1e-9)|(pi<=D+1e-9)]=V(1,.66,.18); o=sph(A,(.28,.07,.15),.085); D=np.minimum(D,o); C[o<=D+1e-9]=BIA; C[(o<=D+1e-9)&(np.hypot(X-.31,Y-.07)<.045)]=V(.02,.02,.03); C[(np.hypot(X-.45,Y+.06)<.05)]=V(.5,.10,.06); salva('pesce',P,D,paint(C),h,np.full(X.shape,6.))
def torta():
    h=.06; P=grid((-1.7,-1.15,-1.7),(1.7,.85,1.7),h); X,Y,Z=P; R=np.hypot(X,Z); a=np.arctan2(X,Z); b1=np.maximum(R-1.35,np.abs(Y+.55)-.42); b2=np.maximum(R-.90,np.abs(Y-.22)-.36); g1=np.maximum(R-1.42,np.maximum(Y+.10,-.22-.16*np.sin(a*9)-Y)); g2=np.maximum(R-.97,np.maximum(Y-.62,.34-.13*np.sin(a*7+1)-Y)); pi=np.maximum(R-1.62,np.abs(Y+1.03)-.06); D=np.minimum.reduce([b1,b2,g1,g2,pi]); C=strati(P,V(.95,.74,.50)); C[(np.abs(Y+.58)<.07)|(np.abs(Y-.12)<.06)]=COR; C[g1<=D+1e-9]=V(1,.58,.72); C[g2<=D+1e-9]=BIA; C[pi<=D+1e-9]=CRO
    for k in range(14):
        q=k/14*2*np.pi; s=sph(P,(1.16*np.sin(q),-.02,1.16*np.cos(q)),.12); D=np.minimum(D,s); C[s<=D+1e-9]=[COR,CIE,GIA][k%3]
    salva('torta',P,D,paint(C),h,np.full(X.shape,6.))
def legno():
    h=.05; P=grid((-.85,-.22,-.30),(.85,.22,.30),h); X,Y,Z=P; C=strati(P,V(.84,.62,.36)); C[np.abs(np.sin(Y*16+np.sin(X*3)*1.5+Z*9))<.25]=V(.66,.44,.24); salva('legno',P,box(P,(0,0,0),(.78,.155,.235),.03),paint(C),h,np.zeros(X.shape))
def pila():
    h=.055; P=grid((-1.0,-1.85,-1.0),(1.0,1.95,1.0),h); X,Y,Z=P; R=np.hypot(X,Z); D=np.minimum.reduce([smax(R-.82,np.abs(Y)-1.6,.08),np.maximum(R-.30,np.abs(Y-1.70)-.12)]); C=strati(P,V(.14,.15,.20)); K=np.full(X.shape,6.); C[Y>.95]=V(.92,.62,.16); C[Y>1.56]=CRO; C[Y<-1.5]=CRO
    F={'B':['###.','#..#','###.','#..#','###.'],'1':['.#.','##.','.#.','.#.','###'],'2':['##.','..#','.#.','#..','###']}; x0=-.62
    for ch in 'B12':
        for j,r in enumerate(F[ch]):
            for i,q in enumerate(r):
                if q=='#': C[(Z>.1)&(np.abs(X-(x0+i*.125))<.066)&(np.abs(Y-(.62-j*.13))<.068)&(Y<.95)]=BIA
        x0+=len(F[ch][0])*.125+.07
    e=(Z>.2)&(np.abs(X)<.30)&(Y<-.15)&(Y>-1.25); C[e]=V(.04,.05,.07); salva('pila',P,D,paint(C),h,K)
def mano():
    h=.055; P=grid((-1.5,-2.2,-.55),(1.45,1.9,.6),h); X,Y,Z=P; pa=smax(ell(P,(0,-.35,0),(.88,.95,.36)),-9*np.ones_like(X),.01); D=smin(pa,cap(P,(0,-1.0,0),(0,-2.3,0),.48,.46),.2)
    for x,y,l,r in ((-.58,.30,.85,.17),(-.20,.45,1.15,.185),(.20,.45,1.10,.185),(.58,.28,.80,.16)): D=smin(D,cap(P,(x*.95,.1,0),(x*1.25,y+l,0),r*1.12,r),.07)
    D=smin(D,cap(P,(-.60,-.75,.05),(-1.28,.05,.10),.23,.17),.10); C=strati(P,PEL*.95); 
    for x0,y0,x1,y1 in ((-.55,.05,.50,.12),(-.60,-.15,.35,-.35),(-.35,-.05,-.20,-1.0)): t=np.clip(((X-x0)*(x1-x0)+(Y-y0)*(y1-y0))/((x1-x0)**2+(y1-y0)**2),0,1); C[(Z>.1)&(np.hypot(X-x0-t*(x1-x0),Y-y0-t*(y1-y0))<.035)]=PEL*.62
    C[Y<-1.75]=V(.12,.14,.30); salva('mano',P,D,paint(C),h,np.zeros(X.shape))
def ombrello():
    h=.055; P=grid((-1.75,-1.9,-1.75),(1.75,1.15,1.75),h); X,Y,Z=P; R=np.hypot(X,Z); a=np.arctan2(X,Z); u=np.abs(np.sqrt(R*R+(Y*1.25-.0)**2+1e-6)-1.5)-.055; u=np.maximum(u,-(Y-.10-.16*np.abs(np.sin(a*4)))) ; r=np.random.default_rng(3)
    for k in range(9): q=r.uniform(-1.2,1.2); w=r.uniform(.25,1.15); u=np.maximum(u,-(np.sqrt((X-w*np.sin(q*1.4))**2+(Z-w*np.cos(q*1.4))**2)-r.uniform(.11,.19)))
    st=np.maximum(R-.05,np.abs(Y+.25)-1.45); ma=np.maximum(np.sqrt((np.hypot(X-.22,Y+1.62)-.22)**2+Z*Z)-.06,Y+1.62); pu=np.maximum(R-.06,np.abs(Y-1.25)-.12); D=np.minimum.reduce([u,st,ma,pu]); C=strati(P,COR); C[(np.floor(a*4/np.pi)%2==0)]=BIA; C[(st<=D+1e-9)|(pu<=D+1e-9)]=CRO*.8; C[ma<=D+1e-9]=V(.55,.30,.14); salva('ombrello',P,D,paint(C),h,np.full(X.shape,6.))
if __name__=='__main__': avvia(__file__,dict(viso=volto,bocca=K_.bocca,lentiggini=lentiggini,maglia=maglia,palloncino=palloncino,ghiacciolo=ghiacciolo,pesce=pesce,torta=torta,legno=legno,pila=pila,mano=mano,ombrello=ombrello))
