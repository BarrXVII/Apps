"""Doccia gelata: lui (calvo, barba rossa), soffione, fisarmonica, grancassa, serranda, pinguino, razzo, dentiera, ghiaccio."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from comuni_modelli import *
PEL=V(.94,.68,.56); ROX=V(.72,.26,.08); CRO=V(.74,.78,.84); COR=V(1,.36,.26); GHI=V(.62,.88,1); BLU=V(.08,.22,.50); NER=V(.06,.07,.10)
def volto(): viso("np.maximum(c1,Y*0+9)*0+sph(P,(0,.93,-.35),.02)",PEL,ROX,1.5,(.76,.32,.30),sop=.07,luce_cap=(1,.50,.18))
def barba():
    # barba folta sotto il labbro, a ciocche: lascia libera la bocca
    h=.026; P=grid((-.85,-1.45,-.15),(.85,-.05,1.15),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; D=smin(smin(ell(P,(0,-.88,.52),(.50,.40,.42)),cap(P,(0,-.95,.62),(.02,-1.30,.66),.26,.07,),.12),cap(A,(.62,-.12,.20),(.46,-.72,.45),.10,.22),.14)
    D=D+.035*np.sin(X*24+np.sin(Y*9)*2.2)+.02*noise(P,15,4); D=np.maximum(D,-ell(P,(0,-.47,.95),(.335,.215,.40))); C=strati(P,ROX); n=.5+.5*np.sin(X*24+np.sin(Y*9)*2.2); C=C*(.62+.5*(1-n))[...,None]; C[n<.12]=V(.95,.45,.14); salva('barba',P,D,paint(C),h,np.zeros(X.shape))
def spalle():
    def col(P,b): return strati(P,PEL)
    busto('spalle',col,PEL,giro=False)
def soffione():
    h=.05; P=grid((-1.7,-.45,-1.7),(1.7,1.9,1.7),h); X,Y,Z=P; R=np.hypot(X,Z); D=np.minimum.reduce([smax(R-1.55+.25*np.clip(Y-.1,0,1),np.abs(Y-.05)-.22,.06),np.maximum(R-.55+.5*np.clip(Y-.3,0,.6),np.abs(Y-.50)-.32),np.maximum(R-.17,np.abs(Y-1.3)-.6)]); C=strati(P,CRO); g=(np.abs(((R*4.6)%1)-.5)<.27)&(np.abs(((np.arctan2(X,Z)/(2*np.pi)*np.maximum(1,np.round(np.floor(R*4.6)*5.5)))%1)-.5)<.27); C[(Y<-.08)&(R<1.42)]=V(.20,.24,.30); C[(Y<-.08)&(R<1.42)&g]=V(.02,.05,.09); C[np.abs(R-1.50)<.06]=COR; salva('soffione',P,D,paint(C),h,np.full(X.shape,6.))
def fisarmonica():
    h=.055; P=grid((-.55,-1.35,-.85),(.55,1.35,.85),h); X,Y,Z=P; D=box(P,(0,0,0),(.42,1.22,.72),.12); ta=9.
    C=strati(P,V(.78,.12,.18)); 
    for y in np.arange(-1.0,1.01,.20): ta=np.minimum(ta,box(P,(-.44,y,.30),(.06,.075,.36),.02))
    D0=D; D=np.minimum(D,ta); C[ta<=D+1e-9]=V(.95,.94,.90); C[(np.abs(Y)>1.08)|(np.abs(Z)>.62)]=V(.95,.75,.30); e=(Z>.66)&(np.abs(Y)<.95)&(np.abs(((Y*3)%1)-.5)<.25)&(np.abs(X)<.22); C[e]=V(.12,.05,.07); salva('fisa',P,D,paint(C),h,np.full(X.shape,6.))
def tamburo():
    h=.06; P=grid((-1.95,-1.95,-.85),(1.95,1.95,.85),h); X,Y,Z=P; R=np.hypot(X,Y); a=np.arctan2(Y,X); D=np.minimum.reduce([np.maximum(R-1.62,np.abs(Z)-.62),np.maximum(np.abs(R-1.70)-.12,np.abs(np.abs(Z)-.62)-.10)]); ti=np.maximum(np.maximum(np.abs(R-1.72)-.06,np.abs(Z)-.60),np.abs(((a/(2*np.pi)*10)%1)-.5)*1.1-.05); D=np.minimum(D,ti); C=strati(P,V(.10,.34,.62)); K=np.full(X.shape,6.); C[(R<1.6)&(Z>.5)]=V(.95,.94,.90); x,y=np.abs(X)/.95,(Y-.05)/.95; q=(x*x+(y*1.15-.78*np.sqrt(x+1e-6))**2-.62); e=(R<1.5)&(q<0)&(Z>.5); C[e]=COR; C[(R>1.58)&(np.abs(np.abs(Z)-.62)<.12)]=CRO; C[ti<=D+1e-9]=CRO; salva('tamburo',P,D,paint(C),h,K)
    P=grid((-.3,-1.6,-.3),(.3,.35,.3),.045); X,Y,Z=P; D=np.minimum(cap(P,(0,-1.5,0),(0,0,0),.06,.05),sph(P,(0,.06,0),.24)); C=strati(P,V(.75,.50,.26)); C[Y>-.17]=V(.95,.90,.82); salva('mazza',P,D,paint(C),.045,np.zeros(X.shape))
def negozio():
    h=.055; P=grid((-1.0,-1.35,-.45),(1.0,1.55,.75),h); X,Y,Z=P; b=box(P,(0,0,-.05),(.92,1.28,.35),.04); b=np.maximum(b,-box(P,(0,-.28,.3),(.70,.95,.5),.02)); te=np.maximum(np.maximum(np.abs(X)-.86,np.abs(Y-.86+.45*(Z-.3))-.06),np.abs(Z-.42)-.30); D=np.minimum(b,te); C=strati(P,V(.52,.26,.24)); K=np.full(X.shape,6.); C[(b<=D+.01)&((np.abs((Y*4)%1-.5)>.42))]=V(.34,.16,.16); e=(Z<-.1)&(np.abs(X)<.74)&(Y<.7); C[e]=V(1,.66,.30); K[e]=7; C[te<=D+1e-9]=V(.95,.94,.92); C[(te<=D+1e-9)&(((X*2.4)%1)<.5)]=COR; salva('negozio',P,D,paint(C),h,K)
    P=grid((-.75,-1.0,-.08),(.75,1.0,.08),.05); X,Y,Z=P; D=box(P,(0,0,0),(.69,.95,.04),.01)+.02*np.sin(Y*26); C=strati(P,CRO*.8); C[np.sin(Y*26)>.5]=CRO*.5; C[(np.abs(Y+.86)<.07)]=COR; salva('serranda',P,D,paint(C),.05,np.full(X.shape,6.))
def pinguino():
    h=.045; P=grid((-.85,-1.1,-.75),(.85,1.15,.85),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; b=smin(ell(P,(0,-.28,0),(.60,.78,.54)),ell(P,(0,.58,.02),(.40,.40,.38)),.18); al=ell([A[0]-.62-.10*(-Y),Y+.20,Z],(0,0,0),(.11,.48,.26)); be=cap(P,(0,.50,.34),(0,.44,.62),.11,.04); pi=ell(A,(.25,-1.0,.20),(.22,.08,.30)); D=np.minimum.reduce([b,al,be,pi]); C=strati(P,NER*1.6); C[(b<=D+.01)&(Z>.05)&(((X/.44)**2+((Y+.32)/.66)**2)<1)]=V(.96,.96,.94); C[(b<=D+.01)&(Z>.1)&((((np.abs(X)-.15)/.18)**2+((Y-.56)/.22)**2)<1)]=V(.96,.96,.94); C[(Z>.2)&(np.hypot(np.abs(X)-.15,Y-.62)<.065)]=V(.02,.02,.04); C[(Z>.2)&(np.hypot(np.abs(X)-.28,Y-.46)<.06)]=V(1,.55,.60); C[(be<=D+1e-9)|(pi<=D+1e-9)]=V(1,.56,.10); salva('pinguino',P,D,paint(C),h,np.zeros(X.shape))
def razzo():
    h=.052; P=grid((-1.3,-2.1,-1.3),(1.3,2.4,1.3),h); X,Y,Z=P; R=np.hypot(X,Z); k=np.where(Y<.6,.66-.06*(Y+.6)**2*.6,np.clip(.62*np.sqrt(np.clip(1-((Y-.6)/1.65)**2,0,1)),0,1)); D=np.maximum(R-k,-Y-1.5); al=9.
    for i in range(4): a=i*np.pi/2+np.pi/4; u=X*np.cos(a)+Z*np.sin(a); w=-X*np.sin(a)+Z*np.cos(a); al=np.minimum(al,np.maximum(np.maximum(np.abs(w)-.07,u-1.15+.62*np.clip(Y+1.5,-.4,2)),np.maximum(-u+.3,np.maximum(-Y-1.9,Y+.35))))
    ug=np.maximum(R-.42-.35*np.clip(-Y-1.5,0,1),np.abs(Y+1.68)-.18); D=np.minimum.reduce([D,al,ug]); C=strati(P,V(.94,.95,.97)); K=np.full(X.shape,6.); C[Y>1.35]=COR; C[al<=D+1e-9]=COR; C[ug<=D+1e-9]=V(.22,.24,.30); r=np.hypot(X,Y-.55); C[(Z>.2)&(r<.34)]=V(.25,.28,.34); e=(Z>.2)&(r<.25); C[e]=V(.25,.85,1); K[e]=7; C[np.abs(Y+.62)<.10]=BLU*1.6; salva('razzo',P,D,paint(C),h,K)
def dentiera():
    h=.05; G=V(.92,.30,.36)
    for nome,s in (('denti_su',1),('denti_giu',-1)):
        P=grid((-1.5,-.15,-1.1),(1.5,1.0,1.25),h); X,Y,Z=P; z0=1.05-.55*(X/1.2)**2*1.35; u=np.maximum(np.abs(np.hypot(X/1.25,(Z+.35)/1.40)-1)*1.15-.19,-Z-.55); ge=smax(u-.05,np.abs(Y-.66)-.24,.1); pa=smax(np.maximum(np.hypot(X/1.25,(Z+.35)/1.40)-1,-Z-.55),np.abs(Y-.78)-.12,.05); a=np.arctan2(X/1.25,(Z+.35)/1.40); de=np.minimum.reduce([box([(X-1.13*np.sin(q))*np.cos(q)-(Z+.35-1.27*np.cos(q))*np.sin(q),Y-.27,(X-1.13*np.sin(q))*np.sin(q)+(Z+.35-1.27*np.cos(q))*np.cos(q)],(0,0,0),(.165,.30,.15),.06) for q in np.arange(-4,5)*.34]); D=np.minimum.reduce([ge,pa,de]); C=strati(P,G); C[de<=D+1e-9]=V(.98,.97,.92); C[(ge<=D+1e-9)&(np.abs(((a/.34+.5)%1)-.5)>.42)]=G*.55
        if s<0: P=[X,-Y,Z]
        salva(nome,P,D,paint(C),h,np.full(X.shape,6.))
    P=grid((-.35,-.5,-.1),(.35,.5,.1),.045); X,Y,Z=P; D=np.maximum(np.minimum(np.abs(np.hypot(np.abs(X)*1.0,np.abs(Y)-.24)-.17)-.06,np.maximum(np.abs(X)-.06,np.abs(Y)-.1)),np.abs(Z)-.06); salva('chiave',P,D,paint(strati(P,V(.95,.75,.30))),.045,np.full(X.shape,6.))
def ghiaccio():
    h=.07; P=grid((-1.6,)*3,(1.6,)*3,h); X,Y,Z=P; b=box(P,(0,0,0),(1.42,)*3,.16)+.03*noise(P,3,2); r=np.random.default_rng(9); c=r.uniform(-1.3,1.3,(12,3)); d=np.stack([sum((P[i]-q[i])**2 for i in range(3)) for q in c]); w=d.argmin(0); s=np.sort(d,0); b=np.maximum(b,.05-(np.sqrt(s[1])-np.sqrt(s[0]))*.6); n=noise(P,6,5)
    for k in range(12): D=np.where(w==k,b,.5); C=strati(P,GHI*.85); C+=np.clip(n,0,1)[...,None]*V(.35,.15,.05); q=w==k; salva(f'gh{k}',P,D,paint(np.clip(C,0,1)),h,np.full(X.shape,6.),False)
    np.save(os.path.join(M.OUT,'centri.npy'),c); json.dump(c.round(3).tolist(),open(os.path.join(M.OUT,'centri.json'),'w'))
if __name__=='__main__': avvia(__file__,dict(viso=volto,bocca=K_.bocca,barba=barba,spalle=spalle,soffione=soffione,fisa=fisarmonica,tamburo=tamburo,negozio=negozio,pinguino=pinguino,razzo=razzo,dentiera=dentiera,ghiaccio=ghiaccio))
