"""Liquirizia: lei (capelli neri con punte rosa, basco), maschera, spugna, pompa, banana, sfera, misirizzi."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from comuni_modelli import *
PEL=V(.97,.80,.72); NER=V(.055,.05,.075); ROS=V(1,.24,.52); MEN=V(.42,.95,.80); BIA=V(.96,.95,.93); CRO=V(.76,.78,.84); GIA=V(1,.80,.16)
def volto():
    viso("np.minimum(smax(ell(P,(0,.42,-.16),(.90,.80,1.05)),-np.maximum(np.maximum(np.abs(X)-.62,Y-.36+.03*np.sin(X*40)),-(Z-.05)),.04),np.maximum(ell(A,(.74,-.35,-.08),(.22,1.05,.50)),-Y-1.25))+.018*np.sin(X*36+np.sin(Y*5))",PEL,NER*1.6,0,(.30,.06,.14),sop=.04,luce_cap=(.9,.35,.7))
def basco():
    h=.045; P=grid((-1.15,.45,-1.15),(1.2,1.5,1.0),h); X,Y,Z=P; x=X-.12; D=np.minimum(smax(ell(P,(.12,.95,-.12),(1.02,.34,.98)),-(Y-.70),.05),np.maximum(np.abs(np.hypot(X,(Z+.10)*.95)-.80)-.05,np.abs(Y-.70)-.09)); D=np.minimum(D,cap(P,(.15,1.22,-.12),(.20,1.40,-.12),.05,.04))+.012*noise(P,18,4); C=strati(P,ROS); C[np.abs(Y-.70)<.075]=ROS*.55; salva('basco',P,D,paint(C),h,np.zeros(X.shape),False)
def maglia():
    def col(P,b): X,Y,Z=P; C=strati(P,V(.10,.09,.14)); q=(np.abs(((X*1.9+.5)%1)-.5)+np.abs(((Y*1.9+.5)%1)-.5)); C[q<.20]=MEN; C[q<.11]=ROS; return C
    busto('maglia',col,PEL)
def bastone():
    h=.03; P=grid((-.13,-.13,-.1),(.13,.13,1.3),h); X,Y,Z=P; a=np.arctan2(Y,X); D=np.maximum(np.hypot(X,Y)-.075-.022*np.cos(3*a+Z*9),np.abs(Z-.6)-.62); C=strati(P,NER); C[np.cos(3*a+Z*9)>.6]=V(.20,.18,.26); salva('bastone',P,D,paint(C),h,np.full(X.shape,6.),False)
def maschera():
    h=.05; P=grid((-1.35,-1.5,-.55),(1.35,1.6,.75),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; R=np.sqrt((X/1.05)**2+((Y-.05)/1.35)**2); z0=.50-.75*R**2; D=np.maximum(np.abs(Z-z0)*.75-.07,(R-.98)*.9); oc=np.sqrt(((A[0]-.42)/.25)**2+((Y-.25+.12*(A[0]-.42)*4*.3)/.14)**2)-1; D=np.maximum(D,-oc*.14); bo=np.maximum(np.abs(Y+.62-.55*X*X)-.085,A[0]-.50); D=np.maximum(D,-bo); na=ell(P,(0,-.05,.55),(.13,.34,.17)); D=np.minimum(D,na); pi=np.minimum.reduce([cap(P,(s*.25*k,1.15,.05),(s*.42*k,1.5-.05*k,.0),.10,.04) for s in (1,-1) for k in (0,1,2)]); D=np.minimum(D,pi)
    C=strati(P,BIA); C[X>0]=NER*1.8; C[(oc<.38)]=GIA; C[(np.abs(Y+.62-.55*X*X)<.15)&(A[0]<.56)]=ROS; C[(np.hypot(A[0]-.62,Y+.22)<.15)]=MEN; C[pi<=D+1e-9]=ROS; C[R>.90]=GIA; salva('maschera',P,D,paint(C),h,np.full(X.shape,6.))
def spugna():
    h=.065; P=grid((-1.15,-.85,-.75),(1.15,.85,.75),h); X,Y,Z=P; D=box(P,(0,0,0),(1.0,.68,.58),.10); r=np.random.default_rng(8)
    for k in range(75):
        q=r.uniform(-1,1,3)*(1.05,.72,.62); a=r.integers(3); q[a]=np.sign(q[a])*(1.0,.68,.58)[a]; D=np.maximum(D,-(sph(P,q,r.uniform(.07,.17))))
    C=strati(P,V(1,.78,.22)); C[D>-.05]=V(1,.80,.26); C[(box(P,(0,0,0),(.94,.62,.52),.1)<0)]=V(.72,.48,.10); C[Y>.44]=V(.20,.62,.42); salva('spugna',P,D,paint(C),h,np.zeros(X.shape))
def pompa():
    h=.05; P=grid((-.55,-1.1,-.4),(.55,.75,.4),h); X,Y,Z=P; D=np.minimum.reduce([np.maximum(np.hypot(X,Z)-.20,np.abs(Y+.20)-.75),box(P,(0,-1.0,0),(.48,.06,.28),.03),np.maximum(np.hypot(X,Z)-.25,np.abs(Y-.55)-.07)]); C=strati(P,ROS); C[np.abs(Y+.2)<.08]=BIA; C[(Y>.46)|(Y<-.92)]=CRO; salva('pompa',P,D,paint(C),h,np.full(X.shape,6.))
    P=grid((-.55,-1.3,-.15),(.55,.2,.15),h); X,Y,Z=P; D=np.minimum(cap(P,(0,-1.25,0),(0,0,0),.055,.055),cap(P,(-.42,.05,0),(.42,.05,0),.10,.10)); C=strati(P,CRO); C[Y>-.06]=NER*2; salva('stantuffo',P,D,paint(C),h,np.full(X.shape,6.))
def banana():
    h=.045; P=grid((-.95,-.45,-.28),(.95,.65,.28),h); X,Y,Z=P; y0=.55*X*X-.18; k=.21*np.sqrt(np.clip(1-(X/.90)**4,0,1)); d=np.hypot((Y-y0)/(1+.5*np.abs(X)),Z); a=np.arctan2(Z,Y-y0); D=np.maximum((d-k*(1+.06*np.cos(5*a)))*.8,np.abs(X)-.88); C=strati(P,V(1,.84,.14)); C[(np.abs(X)>.76)]=V(.42,.30,.08); n=noise(P,11,7); C[(n>.52)]=V(.50,.32,.08); salva('banana',P,D,paint(C),h,np.full(X.shape,6.))
def sfera():
    h=.045; P=grid((-.42,-.42,-.42),(.42,.52,.42),h); X,Y,Z=P; D=np.minimum(sph(P,(0,0,0),.36),np.maximum(np.hypot(X,Z)-.07,np.abs(Y-.40)-.07)); C=strati(P,CRO); C[np.abs(Y)<.05]=ROS; salva('sfera',P,D,paint(C),h,np.full(X.shape,6.))
def misirizzi():
    h=.055; P=grid((-1.1,-1.05,-1.05),(1.1,1.75,1.1),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; co=sph(P,(0,0,0),.98); te=sph(P,(0,1.0,0),.58); D=smin(co,te,.14); na=sph(P,(0,.98,.60),.10); pa=sph(P,(0,1.62,0),.11); D=np.minimum.reduce([D,na,pa]); C=strati(P,ROS); C[Y<-.05]=MEN*.9; C[np.abs(Y+.05)<.07]=BIA; C[Y>.62]=V(.98,.82,.72); C[(Y>1.18+.25*Z)]=NER*2; f=Z>.2; C[f&(np.hypot(A[0]-.20,Y-1.08)<.075)]=NER; C[f&(np.hypot(A[0]-.33,Y-.88)<.08)]=V(1,.50,.50); C[f&(np.abs(np.hypot(X,Y-.95)-.25)<.04)&(Y<.86)]=V(.6,.08,.15); C[(na<=D+1e-9)|(pa<=D+1e-9)]=GIA
    for y in (.45,.15): C[f&(np.hypot(X,Y-y)<.10)]=GIA
    salva('misirizzi',P,D,paint(C),h,np.full(X.shape,6.))
if __name__=='__main__': avvia(__file__,dict(viso=volto,bocca=K_.bocca,basco=basco,maglia=maglia,bastone=bastone,maschera=maschera,spugna=spugna,pompa=pompa,banana=banana,sfera=sfera,misirizzi=misirizzi))
