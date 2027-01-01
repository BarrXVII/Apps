"""La pasticca della festa: lei (chignon turchesi, stelline), distributore, orsi, tostapane, saliera, matrioska, ruota, pupazzo ad aria, rubinetto."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from comuni_modelli import *
PEL=V(.80,.52,.38); TUR=V(.08,.66,.66); ORO=V(1,.72,.14); LIM=V(.66,1,.12); VIO=V(.48,.20,.90); ARA=V(1,.44,.10); CRO=V(.76,.76,.84); BIA=V(.96,.95,.93); FUC=V(1,.22,.60)
def volto(): viso("np.minimum.reduce([smax(ell(P,(0,.50,-.14),(.86,.72,1.02))+.02*np.sin(X*34),-np.maximum(np.maximum(np.abs(X)-.56+.35*np.abs(Y-.3),Y-.66+.9*np.abs(X)),-(Z-.05)),.06),sph(A,(.52,1.18,-.12),.32)+.035*np.sin(np.arctan2(Y-1.18,A[0]-.52)*3+np.hypot(Y-1.18,A[0]-.52)*26),cap(A,(.66,.42,.42),(.74,-.62,.30),.075,.05)+.02*np.sin(Y*30)])",PEL,TUR,0,(.92,.20,.45),sop=.045,luce_cap=(.30,.95,.95))
def stelline():
    h=.018; P=grid((-.62,-.34,.40),(.62,.12,1.02),h); X,Y,Z=P; zc=.868-.42*(np.abs(X)-.05)**2-.12*np.clip(-Y-.1,0,1); D=np.full(X.shape,9.); C=strati(P,ORO); K=np.full(X.shape,7.)
    for k,(x,y,r) in enumerate(((.24,-.17,.055),(.36,-.11,.065),(.46,-.02,.05),(.33,-.23,.035),(.15,-.20,.03))):
        for s in (1,-1):
            a=np.arctan2(X-s*x,Y-y); d=np.maximum(np.hypot(X-s*x,Y-y)-r*(.68+.32*np.cos(5*a)),np.abs(Z-zc)-.032); D=np.minimum(D,d); C[d<=0]=[ORO,FUC,LIM,V(.3,.9,1),ORO][k]
    salva('stelline',P,D,paint(C*.9),h,K,False)
def maglia():
    def col(P,b): X,Y,Z=P; C=strati(P,V(.14,.09,.24)); a=(np.arctan2(X,Y+2.6)/np.pi*9+np.hypot(X,Y+2.6)*1.5); q=(np.hypot(X,Y+2.6)*3.2)%1; C[q<.5]=VIO*.9; C[q<.16]=LIM; return C
    busto('maglia',col,PEL,scollo=lambda P:P[1]>-1.66,giro=False)
def distributore():
    h=.06; P=grid((-1.25,-1.75,-1.2),(1.25,1.9,1.3),h); X,Y,Z=P; R=np.hypot(X,Z); b=np.maximum(R-.78+.22*(Y+1.6)*.5,np.abs(Y+.95)-.68); a1=np.maximum(R-.86,np.abs(Y+.24)-.09); a2=np.maximum(R-.95,np.abs(Y+1.62)-.10); te=np.maximum(R-.62+.5*np.clip(Y-1.45,0,1),np.abs(Y-1.52)-.16); po=sph(P,(0,1.74,0),.13); sp=box(P,(0,-1.10,.72),(.26,.22,.12),.04); ma=np.minimum(cyl(P,(0,-.58,.80),.20,.08,2),box(P,(0,-.58,.92),(.05,.17,.06),.02)); D=np.minimum.reduce([b,a1,a2,te,po,sp,ma]); C=strati(P,FUC*.85); C[(a1<=D+1e-9)|(a2<=D+1e-9)|(po<=D+1e-9)]=ORO; C[sp<=D+1e-9]=V(.06,.05,.10); C[ma<=D+1e-9]=CRO; salva('distributore',P,D,paint(C),h,np.full(X.shape,6.))
def orso():
    for n,c,f in (('orso_a',V(.70,.42,.20),LIM),('orso_b',V(.92,.80,.64),FUC)):
        h=.05; P=grid((-1.0,-1.45,-.75),(1.0,1.25,.85),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; co=ell(P,(0,-.55,0),(.58,.68,.50)); te=sph(P,(0,.45,.05),.54); D=smin(co,te,.12); D=np.minimum.reduce([D,sph(A,(.42,.90,.02),.20),cap(A,(.34,-1.05,.12),(.50,-1.22,.45),.22,.20)]); mu=ell(P,(0,.33,.52),(.22,.17,.16)); br=cap(A,(.48,-.20,.15),(.50,-.22,.72),.19,.18); D=np.minimum.reduce([D,mu,br])+.02*noise(P,15,2); C=strati(P,c); C[mu<=D+.03]=c*.4+.6*BIA; C[(ell(P,(0,-.60,.25),(.36,.44,.32))<0)&(br>D+.03)]=c*.5+.5*BIA; C[(Z>.4)&(np.hypot(np.abs(X)-.20,Y-.56)<.065)]=V(.03,.02,.03); C[(Z>.55)&(ell(P,(0,.40,.66),(.09,.06,.10))<.02)]=V(.05,.02,.03); fi=np.minimum(box(A,(.17,-.06,.50),(.15,.10,.05),.03),sph(P,(0,-.06,.52),.08)); D=np.minimum(D,fi); C[fi<=D+1e-9]=f; salva(n,P,D,paint(C),h,np.zeros(X.shape))
def tostapane():
    h=.055; P=grid((-1.6,-1.05,-.85),(1.75,.85,.9),h); X,Y,Z=P; D=box(P,(0,-.12,0),(1.25,.72,.62),.20)
    for z in (-.26,.26): D=np.maximum(D,-box(P,(0,.55,z),(1.0,.45,.13),.02))
    le=np.minimum(box(P,(1.40,-.05,0),(.20,.07,.14),.03),9); ma=cyl(P,(.55,-.40,.64),.17,.09,2); pi=box([np.abs(X),Y,np.abs(Z)],(.9,-.90,.42),(.14,.10,.12),.03); D=np.minimum.reduce([D,le,ma,pi]); C=strati(P,V(.16,.70,.66)); C[np.abs(Y+.66)<.06]=CRO; C[(Y>.50)]=CRO; C[(Y>.1)&(np.abs(X)<1.02)&(np.abs(np.abs(Z)-.26)<.15)&(Y<.5)]=V(1,.30,.05); C[le<=D+1e-9]=ARA; C[ma<=D+1e-9]=ORO; salva('tostapane',P,D,paint(C),h,np.full(X.shape,6.))
    P=grid((-.95,-.95,-.14),(.95,1.0,.14),.05); X,Y,Z=P; D=np.maximum(np.minimum(box(P,(0,-.15,0),(.68,.68,.09),.06),np.maximum(np.minimum(np.hypot(np.abs(X)-.34,Y-.45)-.42,9),np.abs(Z)-.09)),np.abs(Z)-.09); C=strati(P,V(.86,.58,.26)); n=noise(P,5,4); C=C*(1-.55*np.clip(n+.25,0,1))[...,None]; C[D>-.07]=V(.34,.16,.06); salva('toast',P,D,paint(C),.05,np.zeros(X.shape))
def saliera():
    h=.05; P=grid((-.85,-1.3,-.85),(.85,1.35,.85),h); X,Y,Z=P; R=np.hypot(X,Z); a=np.arctan2(X,Z); k=.62-.10*(Y+1.1)/1.7+.03*np.cos(a*8); D=np.minimum(np.maximum(R-k,np.abs(Y+.25)-.90),np.maximum(R-.56*np.sqrt(np.clip(1-((Y-.62)/.52)**2,0,1)),.62-Y)); C=strati(P,V(.82,.90,.96)); C[Y<.25]=BIA; C[Y>.64]=CRO; t=(Y>.85)
    for k in range(7): q=k*2*np.pi/6; r=0 if k==6 else .24; C[t&(np.hypot(X-r*np.sin(q),Z-r*np.cos(q))<.055)]=V(.05,.05,.08)
    for (x0,y0) in ((0,0),): 
        S=['.###','#...','.##.','...#','###.']
        for j,rw in enumerate(S):
            for i,ch in enumerate(rw):
                if ch=='#': C[(Z>.2)&(np.abs(X-(i-1.5)*.125)<.066)&(np.abs(Y-(.02-j*.125))<.066)]=V(.20,.24,.60)
    salva('saliera',P,D,paint(C),h,np.full(X.shape,6.))
def matrioska():
    h=.05; P=grid((-1.0,-1.5,-1.0),(1.0,1.5,1.0),h); X,Y,Z=P; co=ell(P,(0,-.45,0),(.86,.98,.86)); te=ell(P,(0,.72,0),(.60,.66,.60)); D=np.maximum(smin(co,te,.28),-Y-1.32)
    cav=np.maximum(smin(ell(P,(0,-.45,0),(.72,.84,.72)),ell(P,(0,.72,0),(.47,.53,.47)),.25),-9); C=strati(P,V(.88,.14,.24)); C[Y>-.02]=ORO; C[np.abs(Y+.05)<.05]=V(.15,.35,.25); f=np.hypot(X,(Y-.74)*1.0); C[(Z>.2)&(f<.38)]=V(.98,.80,.66); C[(Z>.2)&(f<.40)&(Y>.92-.5*np.abs(X))]=V(.22,.10,.06); C[(Z>.2)&(np.hypot(np.abs(X)-.14,Y-.76)<.05)]=V(.04,.03,.05); C[(Z>.2)&(np.hypot(np.abs(X)-.24,Y-.62)<.07)]=V(1,.45,.45); C[(Z>.2)&(np.hypot(X,(Y-.58)*1.6)<.06)]=V(.85,.08,.15)
    a=np.arctan2(X,Y+.62); r=np.hypot(X,Y+.62); C[(Z>.2)&(r<.34*(.70+.30*np.cos(5*a)))]=ORO; C[(Z>.2)&(r<.11)]=V(.88,.14,.24); D=np.maximum(D,-cav)
    salva('matr_giu',P,np.maximum(D,Y+.02),paint(C),h,np.full(X.shape,6.)); salva('matr_su',P,np.maximum(D,-.02-Y),paint(C),h,np.full(X.shape,6.))
def ruota():
    h=.05; P=grid((-.42,-.50,-.35),(.42,.42,.35),h); X,Y,Z=P
    for n,c in (('cab_l',LIM),('cab_f',FUC),('cab_a',ARA)):
        b=box(P,(0,-.22,0),(.32,.20,.26),.07); te=box(P,(0,.28,0),(.36,.05,.30),.02); pa=box([np.abs(X),Y,np.abs(Z)],(.28,.05,.22),(.03,.26,.03),0); D=np.minimum.reduce([b,te,pa]); C=strati(P,c); C[te<=D+1e-9]=BIA; C[pa<=D+1e-9]=CRO; salva(n,P,D,paint(C),h,np.full(X.shape,6.))
def rubinetto():
    h=.055; P=grid((-1.2,-1.0,-.55),(1.3,1.5,.55),h); X,Y,Z=P; tb=cap(P,(-1.1,.1,0),(.55,.1,0),.22,.22); cu=np.maximum(np.sqrt((np.hypot(X-.55,Y+.30)-.40)**2+Z*Z)-.20,np.maximum(-(X-.55),-(Y+.30))); gi=np.maximum(np.hypot(X-.95,Z)-.20,np.abs(Y+.48)-.20); bo=np.maximum(np.hypot(X-.95,Z)-.25,np.abs(Y+.66)-.07); st=np.maximum(np.hypot(X+.1,Z)-.11,np.abs(Y-.55)-.38); ma=np.minimum(cap(P,(-.55,1.0,0),(.35,1.0,0),.11,.11),np.minimum(sph(P,(-.55,1.0,0),.17),sph(P,(.35,1.0,0),.17))); D=np.minimum.reduce([tb,cu,gi,bo,st,ma]); C=strati(P,ORO*.92); C[ma<=D+1e-9]=FUC; C[(bo<=D+1e-9)|(np.abs(X+.95)<.10)]=CRO; salva('rubinetto',P,D,paint(C),h,np.full(X.shape,6.))
if __name__=='__main__': avvia(__file__,dict(viso=volto,bocca=K_.bocca,stelline=stelline,maglia=maglia,distributore=distributore,orso=orso,tostapane=tostapane,saliera=saliera,matrioska=matrioska,ruota=ruota,rubinetto=rubinetto))
