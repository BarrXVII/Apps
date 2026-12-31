"""Peperoncino: lui (baffi e bandana), peperoncino intero, morso e in sezione, campana d'allarme, casa di cartone, idrante, bicchiere, pignatta."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from comuni_modelli import *
PEL=V(.74,.45,.30); ROSSO=V(.86,.07,.05)
def volto(): viso("smax(c1+.10,Y-.72,.05)",PEL,V(.07,.05,.05),.75,(.70,.30,.25),sop=.07)
def bandana():
    h=.024; P=grid((-1.15,-.1,-1.6),(1.15,1.6,1.0),h); X,Y,Z=P
    c=ell(P,(0,.50,-.14),(.83,.93,.94)); c=np.maximum(c,-(Y-.62-.10*np.cos(X*2)+.30*np.clip(.3-Z,0,1.3))); fa=np.maximum(np.abs(ell(P,(0,.50,-.14),(.85,.95,.96)))-.035,np.abs(Y-.70+.30*np.clip(.3-Z,0,1.3)-.10*(np.cos(X*2)-1)-.04)-.085)
    no=np.minimum.reduce([sph(P,(0,.32,-1.12),.13),cap(P,(0,.32,-1.15),(-.28,-.02,-1.38),.05,.10),cap(P,(0,.32,-1.15),(.26,.0,-1.40),.05,.10)]); D=np.minimum.reduce([c,fa,no]); C=strati(P,V(.70,.05,.06)); a=np.arctan2(X,Z); u=(a*3.2)%1-.5; v=(Y*3.4+np.floor(a*3.2)*.5)%1-.5; q=np.hypot(u,v)
    C[(q<.20)]=V(.96,.90,.80); C[q<.09]=V(.10,.05,.07); C[fa<=D+1e-9]=V(.55,.03,.05); C[(fa<=D+1e-9)&(np.abs((a*9)%1-.5)<.16)]=V(.96,.90,.80); salva('bandana',P,D,paint(C),h,np.zeros(X.shape))
def baffi():
    h=.02; P=grid((-.6,-.65,.45),(.6,-.15,1.1),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; w=.012*np.sin(X*70+Y*30)
    D=smin(cap(A,(.05,-.325,.88),(.27,-.375,.80),.062,.066),cap(A,(.27,-.375,.80),(.44,-.30,.62),.060,.022),.03)+w; C=strati(P,V(.085,.055,.05)); C+=(np.sin(X*60+Y*25)>.4)[...,None]*V(.10,.06,.04); salva('baffi',P,D,paint(C),h,np.full(X.shape,33.))
def maglia():
    def col(P,b): X,Y,Z=P; C=strati(P,V(.93,.88,.78)); C[np.floor((Y+.12*np.abs(X))*6.5)%2==0]=V(.10,.16,.30); return C
    busto('maglia',col,PEL)
def _pepe(P,taglio=None):
    X,Y,Z=P; t=np.clip((1.0-Y)/2.4,0,1); cx=.42*np.sin(t*2.2)*t; r=.36*np.sqrt(np.clip(1-t**2.4,0,1))*(.86+.14*np.cos(t*9))+.0; q=np.hypot(X-cx,Z); a=np.arctan2(Z,X-cx); r=r*(1+.06*np.cos(a*3+t*4)); d=np.maximum((q-r)*.8,np.maximum(Y-1.0,-1.4-Y)); d=smin(d,ell(P,(0,.95,0),(.34,.16,.34)),.08); return d,cx,r,q
def pepe():
    h=.03
    for n in ('pepe','pepe_morso'):
        P=grid((-.6,-1.5,-.5),(.85,1.75,.5),h); X,Y,Z=P; d,cx,r,q=_pepe(P); C=strati(P,ROSSO); C+=noise(P,3,2)[...,None]*V(.12,.03,.01)
        if n!='pepe': m=-(Y+.62+.09*np.sin(X*14)+.06*np.sin(Z*17)); C[(m>-.07)&(q<r*.80)]=V(1,.70,.35); d=smax(d,m,.01)
        g=np.minimum(cap(P,(0,1.0,0),(-.16,1.62,.02),.085,.065),np.maximum(ell(P,(0,1.02,0),(.33,.14,.33)),-.0)); D=np.minimum(d,g); C[g<=D+1e-9]=V(.16,.46,.10); salva(n,P,D,paint(C),h,np.full(X.shape,6.))
    h=.05; P=[p for p in grid((-1.2,-3.0,-1.0),(1.75,3.5,.02),h)]; X,Y,Z=P; S=[X/2,Y/2,Z/2]; d,cx,r,q=_pepe(S); d*=2; ca=np.maximum(d,-(d+.20)); pl=np.maximum(np.hypot((X/2-cx)*2,Z)-.17-.10*np.clip(Y/2+.2,0,1),np.abs(Y-.4)-1.7); se=np.full(X.shape,9.); g=np.random.default_rng(4)
    for k in range(34): y=1.55-k*.085; t=(1-y/2)/2.4; c=2*.42*np.sin(t*2.2)*t; s=1 if k%2 else -1; se=np.minimum(se,ell(P,(c+s*(.25+.06*g.random()),y,-.10-.12*g.random()),(.115,.085,.06)))
    gm=np.minimum(cap(P,(0,2.0,0),(-.32,3.25,.02),.17,.13),np.maximum(ell(P,(0,2.04,0),(.66,.28,.66)),-(ell(P,(0,1.9,0),(.5,.2,.5))))); D=np.maximum(np.minimum.reduce([ca,pl,se,gm]),Z); C=strati(P,ROSSO); K=np.full(X.shape,6.); C[(ca<=D+.01)&(Z>-.06)]=V(1,.34,.16); e=pl<=D+1e-9; C[e]=V(1,.62,.16); K[e]=8; e=se<=D+1e-9; C[e]=V(1,.90,.62); K[e]=0; e=gm<=D+1e-9; C[e]=V(.16,.46,.10); salva('sezione',P,D,paint(C),h,K)
def campana():
    h=.045; P=grid((-1.9,-2.0,-.6),(1.9,1.9,1.2),h); X,Y,Z=P; R=np.hypot(X,Y); D=np.maximum(ell(P,(0,0,0),(1.55,1.55,.85)),-Z); an=np.maximum(np.abs(R-1.56)-.10,np.abs(Z-.02)-.11); bu=np.maximum(R-.22,np.abs(Z-.88)-.13); b=np.maximum(np.maximum(np.abs(X)-1.8,np.abs(Y)-1.85),np.abs(Z+.30)-.16); D2=np.minimum.reduce([D,an,bu,b]); C=strati(P,V(.84,.05,.05)); C[(np.abs(R-1.05)<.06)]=V(.55,.02,.03); C[an<=D2+1e-9]=V(.95,.12,.08); C[bu<=D2+1e-9]=V(.92,.76,.35); C[b<=D2+1e-9]=V(.30,.30,.34); C[(b<=D2+1e-9)&(np.abs((X+Y)*2%1-.5)<.25)&(np.maximum(np.abs(X),np.abs(Y))>1.55)]=V(.95,.75,.12); salva('campana',P,D2,paint(C),h,np.full(X.shape,6.))
def casa():
    h=.05; P=grid((-1.7,-1.9,-1.1),(1.7,2.0,.35),h); X,Y,Z=P; c=box(P,(0,-.7,-.4),(1.35,1.1,.62),.02); t=np.maximum(np.abs(X)*.72+(Y-.35)*.72-1.10,-(Y-.30)); t=np.maximum(t,np.abs(Z+.4)-.80); ti=np.maximum(np.maximum(np.abs(X)*.72+(Y-.35)*.72-1.20,-(np.abs(X)*.72+(Y-.35)*.72-1.06)),np.maximum(np.abs(Z+.4)-.90,-(Y-.10))); ca=box(P,(.85,1.35,-.5),(.18,.50,.18)); bu=9
    for x in (-.72,.72): bu=np.minimum(bu,np.maximum(np.maximum(np.abs(X-x)-.27,np.abs(Y+.35)-.30),-Z+.02))
    po=np.maximum(np.maximum(np.abs(X)-.28,Y+.85),-Z+.02); D=np.minimum.reduce([c,t,ti,ca]); D=np.maximum(D,-np.minimum(bu,po)); C=strati(P,V(.70,.50,.30)); C+=(np.sin(X*44)>.3)[...,None]*V(-.07,-.05,-.03); C[ti<=D+1e-9]=V(.42,.20,.14); C[ca<=D+1e-9]=V(.52,.24,.18); C[(Z<.12)&(Z>-.1)&((bu<.06)|(po<.06))&(Y<.3)]=V(.93,.86,.72); salva('casa',P,D,paint(C),h,np.zeros(X.shape))
def idrante():
    h=.045; P=grid((-1.5,-2.2,-.95),(1.5,1.7,1.0),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; R=np.hypot(X,Z); c=np.maximum(R-.62-.03*np.sin(Y*20)*(np.abs(Y+.4)<.2),np.abs(Y+.55)-1.25); cu=np.maximum(ell(P,(0,.72,0),(.66,.62,.66)),-(Y-.70)); f=np.minimum(np.maximum(R-.80,np.abs(Y-.68)-.10),np.maximum(R-.86,np.abs(Y+1.85)-.14)); to=np.maximum(R-.16,np.abs(Y-1.38)-.16); bo=cyl(P,(0,.05,0),.27,1.02,0); bd=np.maximum(np.hypot(Y-.05,Z)-.36,np.abs(A[0]-.95)-.13); fr=np.minimum(cyl(P,(0,-.15,.5),.36,.36,2),np.maximum(np.hypot(X,Y+.15)-.44,np.abs(Z-.80)-.10)); D=np.minimum.reduce([c,cu,f,to,bo,bd,fr]); D=np.maximum(D,-cyl(P,(0,.05,0),.18,1.5,0)); C=strati(P,V(.86,.12,.07)); e=(f<=D+1e-9)|(to<=D+1e-9)|(bd<=D+1e-9); C[e]=V(.92,.72,.20); C[(np.hypot(X,Y+.15)<.16)&(Z>.8)]=V(.9,.7,.2); n=noise(P,3,2); C[(n>.55)]*=.7; salva('idrante',P,D,paint(C),h,np.full(X.shape,6.))
def bicchiere():
    h=.045; P=grid((-1.35,-1.8,-1.35),(1.35,1.8,.02),h); X,Y,Z=P; R=np.hypot(X,Z); q=.92+.12*(Y+1.7)/3.4; D=np.maximum(np.maximum(np.maximum(R-q-.10,np.abs(Y)-1.7),-np.maximum(R-q,-(Y+1.45))),Z); C=strati(P,V(.55,.78,.90)); C[Y>1.6]=V(.85,.95,1); salva('bicchiere',P,D,paint(C),h,np.full(X.shape,6.))
def pignatta():
    h=.05; P=grid((-2.2,-2.2,-1.0),(2.2,2.3,1.0),h); X,Y,Z=P; D=sph(P,(0,0,0),.85); K=np.zeros(X.shape); C=strati(P,V(.95,.25,.45)); T=[V(1,.72,.10),V(.10,.72,.85),V(.95,.20,.50),V(.45,.80,.20),V(1,.42,.10)]
    for i in range(5):
        a=np.pi/2+i*2*np.pi/5; u=X*np.cos(a)+Y*np.sin(a); w=np.sqrt(np.maximum(X**2+Y**2+Z**2-u*u,0)); q=np.maximum((w-.52*np.clip(1-(u-.5)/1.55,0,1))*.85,.4-u); e=q<D; s=np.floor(u*5.5).astype(int); 
        for k in range(5): C[e&((s+i)%5==k)]=T[k]
        D=np.minimum(D,q)
        fi=np.maximum(np.abs(u-2.02)-.12,w-.16-.05*np.sin(np.arctan2(Z,X)*9)); e=fi<D; C[e]=T[(i+2)%5]; D=np.minimum(D,fi)
    R=np.hypot(X,Y); s=np.floor(R*6).astype(int); e=(sph(P,(0,0,0),.87)<=D+.04)&(R<.8)
    for k in range(5): C[e&(s%5==k)]=T[k]
    D=D+.035*np.sin(R*36+np.arctan2(Y,X)*3); salva('pignatta',P,D,paint(C),h,K)
if __name__=='__main__': avvia(__file__,dict(viso=volto,bocca=K_.bocca,bandana=bandana,baffi=baffi,maglia=maglia,pepe=pepe,campana=campana,casa=casa,idrante=idrante,bicchiere=bicchiere,pignatta=pignatta))
