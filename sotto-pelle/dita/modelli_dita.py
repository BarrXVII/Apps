"""Scrocchiarsi le dita: lui (barba nera piena, berretto di lana), pugni, osso, sottomarino, ventosa, pesce palla, parchimetro, coppa, trappola, gatto."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from comuni_modelli import *
PEL=V(.78,.54,.38); BAR_=V(.075,.05,.045); NER=V(.05,.05,.07); BIA=V(.95,.94,.90); OTT=V(1,.66,.16); TUR=V(.06,.66,.62); COR=V(1,.34,.26); CRO=V(.72,.78,.84); LEG=V(.66,.42,.20)
def volto(): viso("np.minimum(np.maximum(np.maximum(ell(P,(0,-.55,.10),(.70,.66,.74)),-(ell(P,(0,-.46,.86),(.30,.13,.34)))),np.maximum(Y+.24-.45*np.abs(X)-.0*Z,-(Y+1.18)))+.03*np.sin(Y*22+X*9),np.maximum(ell(A,(.66,-.12,.02),(.13,.42,.26)),-9))",PEL,BAR_*1.6,0,(.70,.32,.28),sop=.065,luce_cap=(.5,.30,.16))
def berretto():
    h=.045; P=grid((-1.0,.25,-1.15),(1.0,1.75,1.0),h); X,Y,Z=P; a=np.arctan2(X,Z+.1); D=smax(ell(P,(0,.55,-.12),(.90,.86,1.02)),-(Y-.55),.04)+.022*np.cos(a*26); ri=np.maximum(np.abs(np.sqrt((X/.90)**2+((Z+.12)/1.03)**2)-1)*.9-.08,np.abs(Y-.53)-.15)+.02*np.cos(a*26); po=sph(P,(0,1.50,-.12),.22)+.04*noise(P,16,3); D=np.minimum.reduce([D,ri,po]); C=strati(P,COR); C[np.abs(Y-.98)<.07]=BIA; C[np.abs(Y-1.16)<.04]=TUR; C[(ri<=D+1e-9)]=COR*.7; C[po<=D+1e-9]=BIA; salva('berretto',P,D,paint(C),h,np.zeros(X.shape))
def maglia():
    def col(P,b): X,Y,Z=P; C=strati(P,V(.08,.24,.30)); C[np.abs(((X*3.3)%1)-.5)<.12]=V(.05,.15,.20); w=np.abs(((X*3.3)%1)-.5)+np.abs(((Y*3.3)%1)-.5); C[np.abs(w-.45)<.07]=TUR*.8; return C
    busto('maglia',col,PEL)
def pugni():
    h=.042; P=grid((-1.15,-.95,-.45),(1.15,.55,.62),h); X,Y,Z=P; pu=9
    for s in (1,-1):
        p=smin(box(P,(s*.44,0,0),(.24,.27,.20),.12),cap(P,(s*.60,-.20,-.05),(s*1.05,-.85,-.25),.20,.22),.10)
        for k in range(4): y=.25-k*.165; p=smin(p,cap(P,(s*.52,y,.16),(s*.14,y-.02,.27),.088,.085),.02)
        p=smin(p,cap(P,(s*.40,.26,.06),(s*.12,.34,.20),.10,.085),.03); pu=np.minimum(pu,p)
    C=strati(P,PEL); gi=np.abs(((Y-.25)/.165)%1-.5); C[(Z>.20)&(gi<.14)&(np.abs(X)>.08)]=PEL*.60; C[(np.abs(X)<.05)]=PEL*.5; C[(Y<-.42)]=V(.08,.24,.30); C[np.abs(Y+.44)<.05]=TUR*.8; salva('pugni',P,pu,paint(C),h,np.zeros(X.shape),False)
def osso():
    h=.055; P=grid((-1.75,-.75,-.45),(1.75,.75,.45),h); X,Y,Z=P; A=[np.abs(X),np.abs(Y),Z]; D=smin(cap(P,(-1.1,0,0),(1.1,0,0),.24+.0*X if 0 else .24,.24),sph(A,(1.25,.28,0),.36),.14); C=strati(P,BIA); C[noise(P,6,3)>.5]=V(.82,.76,.62); salva('osso',P,D,paint(C),h,np.full(X.shape,6.))
def sottomarino():
    h=.06; P=grid((-1.9,-.95,-.8),(1.75,1.65,.8),h); X,Y,Z=P; co=ell(P,(0,0,0),(1.55,.68,.66)); to=np.maximum(np.sqrt(((X-.1)/.48)**2+(Z/.28)**2)-1,np.abs(Y-.78)-.26)*.4; to=np.maximum(np.sqrt(((X-.1)/.48)**2+(Z/.28)**2)*.3-.3,np.abs(Y-.78)-.26); pe=np.minimum(cap(P,(.15,1.0,0),(.15,1.50,0),.06,.06),cap(P,(.15,1.50,0),(.45,1.50,0),.075,.09)); ti=np.minimum(np.maximum(box(P,(-1.45,0,0),(.20,.62,.05),.02),-9),box(P,(-1.45,0,0),(.20,.05,.58),.02)); ob=np.minimum.reduce([np.maximum(np.abs(np.hypot(X-x,Y)-.21)-.05,np.abs(np.abs(Z)-.60)-.12) for x in (-.55,.15,.85)]); D=np.minimum.reduce([co,to,pe,ti,ob]); C=strati(P,OTT); C[Y<-.22]=COR; C[np.abs(Y+.22)<.05]=BIA; C[(pe<=D+1e-9)|(ti<=D+1e-9)]=CRO; C[ob<=D+1e-9]=CRO; f=np.zeros(X.shape)
    for x in (-.55,.15,.85): g=(np.hypot(X-x,Y)<.17)&(np.abs(Z)>.4); C[g]=V(1,.92,.55); f[g]=10
    salva('sottomarino',P,D,paint(C),h,np.where(f>0,f,6.))
    P=grid((-.15,-.62,-.62),(.15,.62,.62),.05); X,Y,Z=P; a=np.arctan2(Y,Z); R=np.hypot(Y,Z); D=np.minimum(np.maximum(R-.12,np.abs(X)-.12),np.maximum(np.maximum(R-.55,-np.cos(3*a)*.3+.05),np.abs(X)-.05)); salva('elica',P,D,paint(strati(P,CRO)),.05,np.full(X.shape,6.))
def ventosa():
    h=.055; P=grid((-.9,-.9,-.2),(.9,.9,2.3),h); X,Y,Z=P; R=np.hypot(X,Y); D=np.minimum(np.maximum(np.abs(R-.80+.55*np.clip(Z,0,1)**.8)-.07,np.abs(Z-.36)-.36),np.maximum(R-.085,np.abs(Z-1.45)-.80)); D=np.minimum(D,np.maximum(R-.26,np.abs(Z-.72)-.10)); C=strati(P,COR); C[Z>.82]=LEG; C[Z>2.05]=LEG*.6; C[np.abs(Z-.05)<.06]=COR*.6; salva('ventosa',P,D,paint(C),h,np.full(X.shape,6.))
def palla_():
    h=.055; P=grid((-1.5,-1.15,-1.15),(1.45,1.25,1.25),h); X,Y,Z=P; A=[X,Y,np.abs(Z)]; co=sph(P,(0,0,0),.95); cd=np.maximum(np.maximum(np.abs(Y)-.10-.45*(-X-.95),np.abs(Z)-.05),np.maximum(-X-1.45,X+.85)); bo=ell(P,(.93,-.05,0),(.18,.15,.20)); pi=ell(A,(-.15,-.05,.98),(.28,.18,.10)); oc=sph(A,(.60,.38,.58),.20); D=np.minimum.reduce([co,cd,bo,pi,oc]); C=strati(P,OTT); C[Y<-.15]=BIA; C[(noise(P,7,5)>.25)&(Y>.1)]=V(.62,.34,.08); C[(cd<=D+1e-9)|(pi<=D+1e-9)]=COR; C[bo<=D+1e-9]=V(1,.55,.45); C[oc<=D+1e-9]=BIA; C[(oc<=D+1e-9)&(np.sqrt((X-.72)**2+(Y-.40)**2+(A[2]-.74)**2)<.11)]=NER; C[np.hypot(X-1.10,Y+.05)<.06]=NER; salva('pescepalla',P,D,paint(C),h,np.full(X.shape,6.))
def parchimetro():
    h=.055; P=grid((-.85,-2.0,-.5),(.85,1.55,.5),h); X,Y,Z=P; te=np.maximum(np.minimum(box(P,(0,.35,0),(.70,.55,.30),.08),np.maximum(np.hypot(X,Y-.85)-.70,np.abs(Z)-.30)),-9); ve=np.maximum(np.maximum(np.hypot(X,Y-.85)-.52,-(Y-.62)),np.abs(Z-.32)-.03); pa=np.maximum(np.hypot(X,Z)-.11,np.abs(Y+1.05)-.95); ba=np.maximum(np.hypot(X,Z)-.35,np.abs(Y+1.9)-.08); D=np.minimum.reduce([np.maximum(te,-np.maximum(np.maximum(np.hypot(X,Y-.85)-.54,-(Y-.60)),-(Z-.20))),pa,ba]); C=strati(P,TUR*.8); f=Z>.2; C[f&(np.abs(np.hypot(X,Y-.85)-.60)<.05)&(Y>.55)]=CRO; C[f&(np.hypot(X,Y-.85)<.52)&(Y>.62)]=NER; C[f&(np.abs(X)<.05)&(np.abs(Y-.12)<.15)]=NER; C[f&(np.hypot(X,Y-.12)<.20)&(np.hypot(X,Y-.12)>.16)]=OTT; C[(Y<-.25)]=CRO*.7; salva('parchimetro',P,D,paint(C),h,np.full(X.shape,6.))
def coppa():
    h=.055; P=grid((-1.45,-1.55,-.95),(1.45,1.35,.95),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; R=np.hypot(X,Z); w=.36+.52*np.clip((Y+.35)/1.5,0,1)**.55; D=np.minimum.reduce([np.maximum(np.maximum(R-w,-(R-w+.13)+.0),np.abs(Y-.45)-.80),sph(P,(0,-.30,0),.34),np.maximum(R-.11,np.abs(Y+.72)-.35),np.maximum(R-.42+.2*(Y+1.0),np.abs(Y+1.02)-.07),box(P,(0,-1.30,0),(.52,.20,.52),.03),np.maximum(np.sqrt((np.hypot(A[0]-.84,(Y-.55)*.8)-.38)**2+Z*Z)-.075,-(A[0]-.75))]); C=strati(P,V(1,.76,.18)); C[np.abs(Y-1.16)<.06]=V(1,.92,.55); C[Y<-1.08]=V(.24,.12,.08); C[(Y<-1.18)&(Y>-1.42)&(Z>.45)&(np.abs(X)<.34)]=V(1,.84,.35); 
    M_=['.#.#.#.','.#.#.##','.######','#######','.######','..####.','..####.'] if 0 else ['#.#.#.#','#.#.#.#','#######','#######','.#####.','..###..','..###..']
    for j,r in enumerate(M_):
        for i,q in enumerate(r):
            if q=='#': C[(Z>.2)&(np.abs(X-(i-3)*.11)<.056)&(np.abs(Y-(.90-j*.11))<.056)]=V(.60,.34,.04)
    salva('coppa',P,D,paint(C),h,np.full(X.shape,6.))
def trappola():
    h=.055; P=grid((-1.6,-.15,-.95),(1.6,.45,.95),h); X,Y,Z=P; D=np.minimum.reduce([box(P,(0,0,0),(1.5,.09,.85),.02),cap(P,(0,.17,-.62),(0,.17,.62),.12,.12)+.03*np.cos(Z*40),box(P,(.95,.13,0),(.26,.03,.22),.01)]); C=strati(P,LEG); C[(Y<.1)&(np.sin(Z*16+np.sin(X*3))>.75)]=LEG*.72; C[(np.abs(X)<.17)&(Y>.1)]=CRO; C[(np.abs(X-.95)<.3)&(Y>.1)]=OTT; salva('trappola',P,D,paint(C),h,np.full(X.shape,6.))
    P=grid((-.1,-.1,-.75),(1.3,.1,.75),.05); X,Y,Z=P; A=[X,Y,np.abs(Z)]; D=np.minimum(cap(A,(0,0,.62),(1.15,0,.62),.055,.055),cap(P,(1.15,0,-.62),(1.15,0,.62),.065,.065)); salva('molla',P,D,paint(strati(P,CRO)),.05,np.full(X.shape,6.))
    P=grid((-.42,-.28,-.32),(.42,.32,.32),.05); X,Y,Z=P; D=np.maximum(np.maximum(np.abs(Y)-.20,np.abs(Z)-.10-.28*(X+.36)),np.abs(X)-.36)
    for q,w in (((.1,.2,.05),.11),((-.1,.05,-.12),.09),((.3,0,.2),.12),((.2,-.1,-.25),.09)): D=np.maximum(D,-sph(P,q,w))
    salva('formaggio',P,D,paint(strati(P,V(1,.80,.20))),.05,np.zeros(X.shape))
def gatto():
    h=.05; P=grid((-1.65,-1.5,-.75),(1.55,1.75,.85),h); X,Y,Z=P; A=[X,Y,np.abs(Z)]; n=.06*np.abs(np.sin(X*23+Y*7))*np.abs(np.sin(Y*19-X*5)); ar=np.minimum.reduce([cap(P,(-.85+1.5*q,-.15+.75*np.sin(q*np.pi),0),(-.85+1.5*(q+.2),-.15+.75*np.sin((q+.2)*np.pi),0),.40,.40) for q in (0,.2,.4,.6,.8)])-n; te=np.minimum(smin(ell(P,(1.0,.02,0),(.44,.38,.42)),cap(A,(.95,.30,.24),(.98,.62,.30),.14,.03),.04),9); za=np.minimum.reduce([cap(A,(x,-.3,.22),(x+d,-1.32,.24),.15,.10) for x,d in ((-.85,-.12),(.62,.12))]+[ell(A,(x+.08,-1.36,.24),(.17,.09,.12)) for x in (-.97,.74)]); co=np.minimum.reduce([cap(P,(-1.0-.35*np.sin(q*3),.05+1.5*q,0),(-1.0-.35*np.sin((q+.2)*3),.05+1.5*(q+.2),0),.17,.17) for q in (0,.2,.4,.6,.8)])-n*1.6; D=np.minimum.reduce([ar,te,za,co]); C=strati(P,V(.14,.13,.18)); C[np.sin(X*14+Y*3)>.62]=V(.34,.32,.40); f=X>1.05; oc=np.hypot(Y-.08,A[2]-.19); C[(X>1.1)&(oc<.095)]=V(.75,1,.20); C[(X>1.1)&(np.abs(A[2]-.19)<.025)&(np.abs(Y-.08)<.08)]=NER; C[(X>1.2)&(np.hypot(Y+.08,Z)<.05)]=V(1,.5,.55); C[(X>1.15)&(Y<-.13)&(Y>-.28)&(np.abs(Z)<.17)]=V(.75,.10,.16); C[(X>1.15)&(Y<-.12)&(Y>-.19)&(np.abs(np.abs(Z)-.11)<.03)]=BIA; C[Y<-1.28]=BIA; salva('gatto',P,D,paint(C),h,np.zeros(X.shape))
if __name__=='__main__': avvia(__file__,dict(viso=volto,bocca=K_.bocca,berretto=berretto,maglia=maglia,pugni=pugni,osso=osso,sottomarino=sottomarino,ventosa=ventosa,pescepalla=palla_,parchimetro=parchimetro,coppa=coppa,trappola=trappola,gatto=gatto))
