"""Pesce crudo: lui (codino castano, barba corta, occhiali tondi), nigiri, riso, cavatappi, limone, boccia di neve, padella, sgombro, campana."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from comuni_modelli import *
PEL=V(.84,.60,.44); CAS=V(.34,.18,.09); SAL=V(1,.42,.20); WAS=V(.50,.86,.22); BLU=V(.06,.14,.36); BIA=V(.96,.95,.92); CRO=V(.76,.80,.86); NER=V(.05,.05,.07); ROS=V(.90,.12,.14); GIA=V(1,.80,.14)
def volto(): viso("np.minimum(smax(ell(P,(0,.46,-.16),(.84,.72,.90)),-np.maximum(np.maximum(np.abs(X)-.66,Y-.62+.3*X*X),-(Z-.05)),.06)+.014*np.sin(X*44),np.minimum(sph(P,(0,1.20,-.30),.30)+.025*np.sin(np.hypot(X,Y-1.2)*30),np.maximum(np.hypot(X,Z+.28)-.17,np.abs(Y-.98)-.06)))",PEL,CAS,1,(.76,.36,.30),sop=.055,luce_cap=(.9,.55,.3))
def occhiali():
    h=.022; P=grid((-.84,-.24,.20),(.84,.36,1.06),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; z0=.94-.42*(A[0]-.05)**2; an=np.maximum(np.abs(np.hypot(A[0]-.30,Y-.055)-.235)-.026,np.abs(Z-z0)-.04); po=np.maximum(np.maximum(A[0]-.09,np.abs(Y-.11)-.028),np.abs(Z-.94)-.045); as_=box(A,(.74,.10,.48),(.024,.030,.34),.01); D=np.minimum.reduce([an,po,as_]); salva('occhiali',P,D,paint(strati(P,GIA)),h,np.full(X.shape,6.),False)
def maglia():
    def col(P,b):
        X,Y,Z=P; C=strati(P,BLU*1.3); q=(np.hypot(((X*1.6+.5*(np.floor(Y*3.2)%2))%1)-.5,(((Y*3.2)%1))*.55)*4)%1; C[(q<.30)]=V(.70,.84,.92); return C
    busto('maglia',col,PEL)
def nigiri():
    h=.05; P=grid((-1.35,-.62,-.72),(1.35,.50,.72),h); X,Y,Z=P; n=noise(P,16,3); D=box(P,(0,-.08,0),(1.05,.36,.48),.26)+.05*np.abs(n); C=strati(P,BIA); C[n>.3]=V(.86,.86,.82); salva('riso',P,D,paint(C),h,np.full(X.shape,6.))
    P=grid((-1.55,-.60,-.75),(1.55,.45,.75),h); X,Y,Z=P; y0=.08-.17*X*X-.16*Z*Z; D=np.maximum(np.abs(Y-y0)*.8-.13,np.maximum(np.abs(X)-1.38,np.abs(Z)-.60+.10*np.abs(X))*.9); C=strati(P,SAL); C[np.abs((((X*1.0+.55*Z+.25*np.sin(Z*4))*2.7)%1)-.5)<.11]=V(1,.80,.66); salva('salmone',P,D,paint(C),h,np.full(X.shape,6.))
    P=grid((-.28,-.62,-.72),(.28,.50,.80),h); X,Y,Z=P; e=box(P,(0,-.02,0),(.17,.47,.62),.24); D=np.maximum(np.abs(e)-.035,np.abs(X)-.17); salva('alga',P,D,paint(strati(P,V(.05,.13,.08))),h,np.zeros(X.shape))
def bacchetta():
    h=.035; P=grid((-.10,-.10,-.05),(.10,.10,2.6),h); X,Y,Z=P; D=np.maximum(np.maximum(np.abs(X),np.abs(Y))-.035-.018*Z,np.abs(Z-1.3)-1.25); C=strati(P,ROS*.8); C[(np.abs(Z-1.6)<.05)|(np.abs(Z-1.8)<.03)]=GIA; C[Z<.5]=V(.50,.30,.16); salva('bacchetta',P,D,paint(C),h,np.full(X.shape,6.),False)
def cavatappi():
    h=.05; P=grid((-1.0,-.4,-.3),(1.0,.62,.3),h); X,Y,Z=P; D=np.minimum(cap(P,(-.72,.12,0),(.72,.12,0),.21,.21)+.02*np.cos(X*14),np.maximum(np.hypot(X,Z)-.09,np.abs(Y+.16)-.22)); C=strati(P,V(.55,.30,.14)); C[np.abs(np.abs(X)-.55)<.05]=GIA; C[Y<-.11]=CRO; salva('manico',P,D,paint(C),h,np.full(X.shape,6.))
def limone():
    h=.05; P=grid((-1.15,-.95,-1.0),(1.15,.75,1.0),h); X,Y,Z=P; R=np.hypot(X,Z); D=np.maximum(np.minimum(ell(P,(0,.0,0),(.95,.82,.95)),9),Y-.06); D=np.minimum(D,np.maximum(np.hypot(X,Z)-.20+.3*np.clip(-Y-.75,0,1),np.abs(Y+.80)-.13))+.015*noise(P,20,5); a=np.arctan2(X,Z); C=strati(P,V(1,.84,.08)); t=Y>-.03; C[t]=V(1,.93,.55); C[t&(R<.80)]=V(1,.80,.10); C[t&(R<.80)&(np.abs(((a*9/(2*np.pi))%1)-.5)>.43)]=V(1,.95,.70); C[t&(R<.12)]=V(1,.95,.70); salva('limone',P,D,paint(C),h,np.full(X.shape,6.))
def basetta():
    h=.055; P=grid((-1.25,-.55,-1.25),(1.25,.40,1.25),h); X,Y,Z=P; R=np.hypot(X,Z); D=np.maximum(R-1.12+.22*(Y+.2),np.abs(Y)-.33); C=strati(P,ROS*.85); C[np.abs(np.abs(Y)-.26)<.05]=GIA; f=(Z>.3)
    F={'-':['...','...','###','...','...'],'2':['##.','..#','.#.','#..','###'],'0':['###','#.#','#.#','#.#','###']}; x0=-.60
    for ch in '-20':
        for j,r in enumerate(F[ch]):
            for i,q in enumerate(r):
                if q=='#': C[f&(np.abs(X-(x0+i*.13))<.067)&(np.abs(Y-(.17-j*.085))<.045)]=BIA
        x0+=.47
    salva('basetta',P,D,paint(C),h,np.full(X.shape,6.))
def padella():
    h=.06; P=grid((-1.55,-.35,-1.55),(3.1,.40,1.55),h); X,Y,Z=P; R=np.hypot(X,Z); D=np.maximum(np.minimum(np.abs(R-1.38)-.07,np.maximum(R-1.38,np.abs(Y+.18)-.07)),np.abs(Y)-.25); ma=np.minimum(box(P,(2.15,.14,0),(.80,.08,.13),.04),9); D=np.minimum(D,ma); C=strati(P,V(.13,.14,.18)); C[ma<=D+1e-9]=V(.55,.20,.10); C[(R>1.25)&(Y>.18)]=CRO*.8; salva('padella',P,D,paint(C),h,np.full(X.shape,6.))
    P=grid((-1.25,-.50,-.24),(1.15,.50,.24),.045); X,Y,Z=P; co=ell(P,(.10,0,0),(.90,.30,.19)); cd=np.maximum(np.maximum(np.abs(np.abs(Y)-.85*(-X-.78)*.75)-.10,-X-1.15),np.maximum(X+.72,np.abs(Z)-.045)); pi=np.maximum(ell(P,(.05,.30,0),(.30,.14,.04)),-9); D=np.minimum.reduce([co,cd,pi]); C=strati(P,V(.70,.78,.84)); C[Y>.02]=V(.10,.32,.44); C[(Y>.03)&(np.sin(X*17+np.sin(Y*16)*1.3)>.35)]=V(.03,.09,.14); C[(cd<=D+1e-9)|(pi<=D+1e-9)]=V(.12,.30,.40); o=np.hypot(X-.74,Y-.06); C[o<.085]=BIA; C[o<.045]=NER; C[np.abs(np.hypot(X-.95,Y)-.42)<.022]=V(.03,.10,.16); salva('sgombro',P,D,paint(C),.045,np.full(X.shape,6.))
def campana():
    h=.055; P=grid((-1.5,-.15,-1.5),(1.5,1.65,1.5),h); X,Y,Z=P; R=np.sqrt(X*X+Y*Y+Z*Z); D=np.minimum(np.maximum(np.abs(R-1.28)-.05,-Y),np.minimum(np.maximum(np.abs(np.hypot(X,Z)-1.33)-.07,np.abs(Y-.03)-.05),np.minimum(sph(P,(0,1.50,0),.11),np.maximum(np.hypot(X,Z)-.05,np.abs(Y-1.36)-.08)))); C=strati(P,CRO); C[(Y>1.38)|(Y<.09)]=GIA; C[(np.abs(np.arctan2(X,Z)+.7)<.10)&(Y>.3)&(Y<1.0)]=BIA; salva('campana',P,D,paint(C),h,np.full(X.shape,6.))
    P=grid((-1.75,-.16,-1.75),(1.75,.12,1.75),.06); X,Y,Z=P; R=np.hypot(X,Z); D=np.maximum(R-1.65,np.abs(Y-.06*np.clip(R-1.3,0,1))-.06); C=strati(P,BLU*1.6); C[np.abs(R-1.5)<.06]=BIA; C[R<1.25]=V(.88,.90,.92); salva('piatto',P,D,paint(C),.06,np.full(X.shape,6.))
if __name__=='__main__': avvia(__file__,dict(viso=volto,bocca=K_.bocca,occhiali=occhiali,maglia=maglia,nigiri=nigiri,bacchetta=bacchetta,cavatappi=cavatappi,limone=limone,basetta=basetta,padella=padella,campana=campana))
