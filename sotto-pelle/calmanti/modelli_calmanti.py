"""Calmante e alcol: lei (caschetto d'argento, occhiali a gatto, perle), pulsante, robot di latta, trottola, mulino, ambulanza, salvagente."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from comuni_modelli import *
PEL=V(.90,.70,.58); ARG=V(.78,.80,.86); PET=V(.05,.34,.34); AMB=V(1,.62,.14); CRE=V(.96,.90,.76); ROS=V(.90,.10,.12); NER=V(.06,.06,.08); BIA=V(.96,.95,.93); CRO=V(.74,.78,.80)
def volto(): viso("np.minimum(smax(ell(P,(0,.40,-.16),(.92,.80,1.06)),-np.maximum(np.maximum(np.abs(X)-.60,Y-.50+.28*X),-(Z-.05)),.06),np.maximum(ell(A,(.70,-.10,-.10),(.24,.72,.60)),-Y-.62))+.022*np.sin(X*30+Y*6)",PEL,ARG,0,(.78,.10,.16),sop=.05,luce_cap=(1,1,1.1))
def occhiali():
    h=.022; P=grid((-.86,-.24,.20),(.86,.42,1.06),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; x=A[0]-.30; y=Y-.055; z0=.93-.42*(A[0]-.05)**2; al=.20*np.clip(x+.05,0,1)
    f=np.sqrt((x/1.18)**2+((y-al*.45)/(.80+.25*np.clip(x,0,1)))**2)-.222; an=np.maximum(np.abs(f)-.030,np.abs(Z-z0)-.045); pu=np.maximum(np.abs(y-.17-.55*(x-.16))-.045,np.maximum(np.abs(x-.27)-.11,np.abs(Z-z0)-.045)); po=np.maximum(np.maximum(A[0]-.10,np.abs(Y-.10)-.032),np.abs(Z-.93)-.05); as_=box(A,(.76,.14,.48),(.030,.040,.32),.01); D=np.minimum.reduce([an,pu,po,as_]); C=strati(P,PET*1.4); C[(pu<=D+1e-9)]=AMB; salva('occhiali',P,D,paint(C),h,np.full(X.shape,6.),False)
def maglia():
    def col(P,b):
        X,Y,Z=P; C=strati(P,V(.10,.30,.27)); r=np.hypot(X,Y+1.02); k=np.arctan2(X,-(Y+1.02)); g=(np.abs(r-.50)<.075)&(Z>-.1)&(Y<-1.15); C[g&(np.sin(k*17)>-.5)]=BIA; C[(Z>0)&(np.abs(X)<.035)&(Y<-1.6)]=V(.05,.16,.15); return C
    busto('maglia',col,PEL)
def pulsante():
    h=.06; P=grid((-1.55,-.75,-1.55),(1.55,.15,1.55),h); X,Y,Z=P; R=np.hypot(X,Z); a=np.arctan2(X,Z); D=np.minimum(smax(R-1.42,np.abs(Y+.38)-.30,.06),np.maximum(np.abs(R-1.12)-.10,np.abs(Y+.02)-.10)); C=strati(P,AMB); C[(np.floor(a*12/np.pi+Y*2.5)%2==0)&(R>1.3)]=NER; C[(Y>-.12)]=CRO*.7; salva('base_pul',P,D,paint(C),h,np.full(X.shape,6.))
    P=grid((-1.05,-.45,-1.05),(1.05,.55,1.05),h); X,Y,Z=P; R=np.hypot(X,Z); D=smax(np.maximum(R-.98,-Y-.40),np.sqrt(X*X+Z*Z+((Y+1.15)*1.05)**2)-1.62,.05); C=strati(P,ROS); F=['###.###.###','#.#.#...#..','#.#.##..##.','#.#.#...#..','###.#...#..']
    for j,r in enumerate(F):
        for i,q in enumerate(r):
            if q=='#': C[(Y>.1)&(np.abs(X-(i-5)*.13)<.068)&(np.abs(Z-(j-2)*.16)<.082)]=BIA
    salva('tasto',P,D,paint(C),h,np.full(X.shape,6.))
def martello():
    for n,c in (('mart_a',CRE),('mart_b',AMB)):
        h=.055; P=grid((-.62,-.36,-.36),(.62,2.0,.36),h); X,Y,Z=P; te=smax(np.hypot(Y,Z)-.30,np.abs(X)-.52,.05); ma=cap(P,(0,.2,0),(0,1.85,0),.085,.10); D=np.minimum(te,ma); C=strati(P,c); C[np.abs(np.abs(X)-.40)<.05]=PET; C[ma<=D+1e-9]=V(.50,.30,.16); salva(n,P,D,paint(C),h,np.full(X.shape,6.))
def robot():
    h=.055; P=grid((-1.0,-1.0,-.65),(1.0,1.55,.75),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; co=box(P,(0,-.30,0),(.58,.58,.40),.08); te=box(P,(0,.72,.02),(.44,.34,.36),.08); nk=np.maximum(np.hypot(X,Z)-.20,np.abs(Y-.34)-.08); an=np.minimum(cap(P,(0,1.0,0),(0,1.32,0),.035,.035),sph(P,(0,1.38,0),.09)); ore=np.maximum(np.hypot(Y-.72,Z)-.15,np.abs(A[0]-.50)-.07); D=np.minimum.reduce([co,te,nk,an,ore]); C=strati(P,PET*2.1); C[te<=D+1e-9]=CRO; C[(nk<=D+1e-9)|(ore<=D+1e-9)|(an<=D+1e-9)]=AMB; f=Z>.3
    C[f&(np.hypot(A[0]-.19,Y-.79)<.125)]=NER; C[f&(np.abs(Y-.52)<.055)&(A[0]<.26)]=NER; C[f&(np.abs(Y-.52)<.055)&(A[0]<.26)&(np.sin(X*42)>0)]=BIA; q=np.hypot(X,Y+.22); C[f&(q<.27)]=CRE; C[f&(np.abs(q-.27)<.035)]=ROS; C[f&(np.abs(Y+.68)<.06)&(A[0]<.40)&(np.sin(X*26)>.1)]=ROS
    for s in (1,-1): C[(np.abs(A[0]-.50)<.035)&(np.abs(np.abs(Y+.30)-.50)<.035)&f]=AMB
    salva('robot',P,D,paint(C),h,np.full(X.shape,6.))
    P=grid((-.26,-.95,-.28),(.26,.20,.38),h); X,Y,Z=P; D=np.minimum(cap(P,(0,0,0),(0,-.58,0),.13,.12),np.maximum(np.minimum(np.abs(np.hypot(X,Y+.76)-.13)-.05,9),np.maximum(np.abs(Z)-.10,-.5*np.abs(X)+(-(Y+.76))-.12))); C=strati(P,CRO*.9); C[np.abs(np.sin(Y*16))<.3]=PET*1.6; C[Y<-.64]=ROS; salva('braccio',P,D,paint(C),h,np.full(X.shape,6.))
    P=grid((-.26,-.75,-.30),(.26,.15,.48),h); X,Y,Z=P; D=np.minimum(cap(P,(0,0,0),(0,-.45,0),.15,.15),box(P,(0,-.58,.08),(.21,.11,.33),.05)); C=strati(P,CRO*.9); C[Y<-.46]=ROS; salva('gamba',P,D,paint(C),h,np.full(X.shape,6.))
    P=grid((-.5,-.5,-.12),(.5,.5,.12),.045); X,Y,Z=P; D=np.maximum(np.minimum(np.minimum(np.abs(np.hypot(np.abs(X)-.27,Y)-.17)-.06,box(P,(0,0,0),(.12,.07,.05),.01)),9),np.abs(Z)-.055); salva('chiave',P,D,paint(strati(P,AMB)),.045,np.full(X.shape,6.))
def trottola():
    h=.05; P=grid((-1.25,-1.3,-1.25),(1.25,1.3,1.25),h); X,Y,Z=P; R=np.hypot(X,Z); a=np.arctan2(X,Z); k=np.where(Y<.1,1.15*np.clip((Y+1.15)/1.25,0,1)**.8,1.15*np.sqrt(np.clip(1-((Y-.1)/.42)**2,0,1))); D=np.minimum.reduce([np.maximum((R-k)*.75,np.abs(Y+.32)-.85),np.maximum(R-.10,np.abs(Y-.75)-.38),sph(P,(0,1.15,0),.15)]); C=strati(P,CRE); s=np.floor(a*4/np.pi+Y*.8)%2==0; C[s]=PET*1.8; C[np.abs(Y-.06)<.06]=AMB; C[(R<.2)&(Y>.45)]=ROS; C[Y<-.95]=CRO; salva('trottola',P,D,paint(C),h,np.full(X.shape,6.))
def mulino():
    h=.06; P=grid((-1.1,-1.6,-1.0),(1.1,1.65,1.1),h); X,Y,Z=P; R=np.hypot(X,Z); a=np.arctan2(X,Z); k=.86-.15*(Y+1.5); to=np.maximum(R-k,np.abs(Y+.35)-1.2); te=np.maximum(R-.66*np.clip((1.62-Y)/.75,0,1.0),np.abs(Y-1.22)-.40); ba=np.maximum(np.abs(R-.92)-.07,np.abs(Y+.42)-.09); mz=np.maximum(np.hypot(X,Y-.98)-.13,np.abs(Z-.72)-.24); D=np.minimum.reduce([to,te*.8,ba,mz]); C=strati(P,CRE); C[(np.floor((Y+2)*4.2)+np.floor(a*6/np.pi+.5*(np.floor((Y+2)*4.2)%2)))%3==0]=CRE*.86; C[Y>.84]=V(.50,.16,.10); C[(ba<=D+1e-9)]=V(.42,.26,.14); C[mz<=D+1e-9]=V(.35,.22,.12); C[(Z>.1)&(np.abs(X)<.20)&(Y<-.85)]=V(.28,.15,.08)
    K=np.full(X.shape,0.)
    for x,y in ((0,.35),(.0,-.15),(-.42,.1),(.42,.1)): e=(Z>.1)&(np.abs(X-x)<.12)&(np.abs(Y-y)<.15); C[e]=V(1,.72,.25); K[e]=7
    salva('mulino',P,D,paint(C),h,K)
    P=grid((-.42,0,-.08),(.42,1.95,.08),.05); X,Y,Z=P; l=np.minimum(box(P,(0,.95,0),(.045,.95,.045),0),9); g=np.maximum(np.abs(X-.16)-.20,np.abs(Y-1.12)-.74); q=np.maximum(g,np.minimum(np.abs(((X-.16)/.13+50.5)%1-.5)*.13-.0,np.abs(((Y)/.21+50.5)%1-.5)*.21)-.028); D=np.maximum(np.minimum(l,np.where(np.abs(Z)<.04,q,.1)),np.abs(Z)-.055); D=np.minimum(D,np.maximum(g,np.abs(Z+.045)-.022)); C=strati(P,V(.46,.28,.15)); C[(Z<-.01)&(np.abs(X)>.05)]=BIA; salva('pala',P,D,paint(C),.05,np.zeros(X.shape))
def ambulanza():
    h=.06; P=grid((-1.05,-1.05,-1.85),(1.05,1.15,1.85),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; bo=box(P,(0,.02,-.45),(.90,.78,1.30),.10); mu=box(P,(0,-.30,1.15),(.88,.46,.60),.12); ca=np.maximum(box(P,(0,.18,.95),(.86,.50,.55),.10),(Z-1.05)*.75+(Y-.15)*.66-.28); ba=box(P,(0,-.68,.02),(.93,.12,1.76),.04); ru=np.minimum(np.maximum(np.hypot(Y+.70,Z-1.10)-.32,np.abs(A[0]-.84)-.13),np.maximum(np.hypot(Y+.70,Z+1.05)-.32,np.abs(A[0]-.84)-.13)); si=box(P,(0,.88,.35),(.62,.10,.15),.03); D=np.minimum.reduce([bo,mu,ca,ba,ru,si]); C=strati(P,BIA); K=np.full(X.shape,6.); C[np.abs(Y+.22)<.11]=ROS; C[(np.abs(Y+.02)<.05)]=AMB; v=(Y>.12)&(Y<.58); C[v&(Z>1.0)&(np.abs(X)<.72)]=V(.07,.12,.17); C[v&(A[0]>.75)&(Z>.58)&(Z<1.15)]=V(.07,.12,.17); s=(A[0]>.8); C[s&(np.abs(Z+.55)<.11)&(np.abs(Y-.40)<.30)]=ROS; C[s&(np.abs(Z+.55)<.30)&(np.abs(Y-.40)<.11)]=ROS; C[ba<=D+1e-9]=NER*2; C[ru<=D+1e-9]=NER; C[(ru<=D+1e-9)&((np.hypot(Y+.70,Z-1.10)<.14)|(np.hypot(Y+.70,Z+1.05)<.14))]=CRO; fa=(Z>1.5)&(np.hypot(A[0]-.64,Y+.36)<.13); C[fa]=V(1,.95,.75); K[fa]=7; e=si<=D+1e-9; C[e]=V(.15,.40,1); C[(Z>1.6)&(np.abs(X)<.38)&(np.abs(Y+.40)<.10)]=NER*2
    salva('ambulanza',P,D,paint(C),h,K)
def salvagente():
    h=.055; P=grid((-1.65,-1.65,-.42),(1.65,1.65,.42),h); X,Y,Z=P; R=np.hypot(X,Y); a=np.arctan2(Y,X); D=np.sqrt((R-1.18)**2+(Z*1.05)**2)-.36; co=np.sqrt((R-1.58-.05*np.abs(np.sin(a*2)))**2+Z*Z)-.045; D=np.minimum(D,co); C=strati(P,BIA); C[np.abs(((a/(np.pi/2)+.5)%1)-.5)<.20]=V(1,.36,.06); C[co<=D+1e-9]=CRE*.85; salva('salvagente',P,D,paint(C),h,np.full(X.shape,0.))
if __name__=='__main__': avvia(__file__,dict(viso=volto,bocca=K_.bocca,occhiali=occhiali,maglia=maglia,pulsante=pulsante,martello=martello,robot=robot,trottola=trottola,mulino=mulino,ambulanza=ambulanza,salvagente=salvagente))
