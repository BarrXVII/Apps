"""Modelli del video sul caffe'. Il viso ha tipi speciali (30-33) che il motore anima: mandibola, occhi, sopracciglia, capelli."""
import sys,os,json,numpy as np
Q=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,os.path.dirname(Q))
import modelli as M
from modelli import *
M.OUT=os.path.join(Q,'modelli'); salva=M.salva
PELLE=V(.80,.48,.33); CAP=V(.17,.085,.055); FELPA=V(.20,.10,.16); FELPA2=V(.13,.06,.11)
def testa_viva(nome,h):
    P=grid((-1.05,-1.12,-1.1),(1.05,1.62,1.25),h); X,Y,Z=P; A=[np.abs(X),Y,Z]
    d=ell(P,(0,.38,-.08),(.70,.82,.86)); d=smin(d,ell(P,(0,-.3,.12),(.57,.62,.60)),.22)
    d=smin(d,box(A,(.32,-.50,.14),(.20,.18,.28),.12),.16); d=smin(d,ell(P,(0,-.80,.48),(.23,.16,.20)),.15)
    d=smin(d,ell(A,(.44,-.10,.42),(.20,.14,.22)),.14)
    d=smin(d,cap(A,(.08,.27,.74),(.46,.27,.55),.07,.06),.09)
    d=smax(d,-ell(A,(.275,.055,.90),(.205,.175,.24)),.06)
    naso=smin(cap(P,(0,.12,.80),(0,-.15,.98),.06,.115),ell(A,(.095,-.18,.87),(.08,.07,.09)),.06); d=smin(d,naso,.06)
    lab=np.minimum(ell(A,(.08,-.435,.745),(.17,.036,.075)),ell(P,(0,-.505,.74),(.18,.048,.082))); d=smin(d,lab,.04)
    d=smax(d,-ell(P,(0,-.468,.83),(.25,.013,.13)),.012)
    ore=smax(ell(A,(.745,.02,-.08),(.085,.22,.15)),-ell(A,(.82,.03,-.03),(.05,.13,.08)),.03); d=smin(d,ore,.05)
    d=smin(d,cap(P,(0,-.7,-.12),(0,-1.2,-.16),.38,.40),.1)
    occhi=sph(A,(.275,.055,.585),.212)
    on=np.sin(X*9+Z*3+2.2*noise(P,2.0,3))*.05+noise(P,5,8)*.05
    c1=ell(P,(0,.52,-.14),(.80,.86,.92))+on; c1=smax(c1,-(Y-.56-.10*np.cos(X*3.2)+.62*np.clip(.42-Z,0,1.2)),.05)
    ci=9
    for x,y,z,a,b,c in ((-.42,1.12,.45,.30,.20,.34),(-.05,1.22,.50,.34,.24,.36),(.38,1.12,.42,.30,.22,.34),(.05,1.32,.05,.5,.22,.5),(-.6,.95,.1,.24,.3,.4),(.62,.95,.05,.22,.3,.4)): ci=np.minimum(ci,ell(P,(x,y,z),(a,b,c))+on)
    pun=9
    for x,z,dx,l in ((-.5,.3,-.25,.32),(-.2,.45,-.05,.38),(.12,.40,.12,.42),(.45,.25,.28,.32),(0,-.1,-.1,.42),(.3,-.2,.2,.35),(-.4,-.2,-.25,.35)): pun=np.minimum(pun,cap(P,(x,1.12,z),(x+dx,1.12+l,z+.05),.13,.02))
    cap_=np.minimum(smin(smin(c1,ci,.14),pun,.10),box(A,(.68,.24,.12),(.05,.28,.10),.04))
    sop=np.minimum(cap(A,(.10,.33,.90),(.30,.385,.86),.055,.055),cap(A,(.30,.385,.86),(.49,.33,.68),.055,.03))
    D=np.minimum.reduce([d,occhi,cap_,sop]); C=strati(P,PELLE); K=np.full(X.shape,30.)
    arr=np.exp(-(((A[0]-.44)/.17)**2+((Y+.17)/.14)**2))*(Z>.3); C+=(V(1.,.36,.26)-PELLE)*(arr*.62)[...,None]
    nn=np.exp(-((X/.14)**2+((Y+.15)/.12)**2))*(Z>.84); C+=(V(1.,.40,.28)-PELLE)*(nn*.55)[...,None]
    bb=np.clip((-.34-Y+.62*(A[0]-.22).clip(0))*5,0,1)*(Z>-.12); bf=np.clip(1.5-np.sqrt((A[0]/.27)**2+((Y+.35+.35*A[0]**2)/.085)**2)*1.1,0,1)*(Z>.6)*(Y<-.27)
    bb=np.clip(np.maximum(bb,bf*.8),0,1)*(.36+.16*noise(P,14,5)); C=C*(1-bb[...,None])+V(.30,.16,.11)*bb[...,None]
    C[(lab<.012)&(Z>.70)&(np.abs(Y+.468)<.10)]=V(.78,.33,.28)
    e=occhi<=D+1e-9; C[e]=1.; K[e]=31
    e=sop<=D+1e-9; C[e]=CAP*.8; K[e]=32
    e=cap_<=D+1e-9; C[e]=CAP; C[e]+=(np.clip(on[e]*6,0,.4)[:,None])*V(.55,.28,.12); K[e]=33
    salva(nome,P,D,paint(C),h,K)
def bocca():
    h=.03; P=grid((-.4,-.95,-.1),(.4,-.2,.75),h); X,Y,Z=P
    D=ell(P,(0,-.55,.30),(.30,.30,.30)); C=strati(P,V(.20,.02,.03)); K=np.zeros(X.shape)
    li=ell(P,(0,-.76,.40),(.17,.09,.20)); e=li<D; C[e]=V(.90,.22,.22); K[e]=34; D=np.minimum(D,li)
    a=np.abs(np.sqrt((X/.24)**2+((Z-.33)/.25)**2)-1)*.22-.035
    ds=np.maximum(np.maximum(a,np.abs(Y+.415)-.05),  .40-Z); di=np.maximum(np.maximum(a,np.abs(Y+.565)-.04),  .40-Z)
    e=ds<D; C[e]=V(1,.97,.90); K[e]=0; D=np.minimum(D,ds); e=di<D; C[e]=V(1,.95,.86); K[e]=34; D=np.minimum(D,di)
    salva('bocca',P,D,paint(C),h,K)
def busto():
    h=.03; P=grid((-1.6,-2.9,-1.0),(1.6,-.85,.85),h); X,Y,Z=P; A=[np.abs(X),Y,Z]
    col=cap(P,(0,-.8,-.14),(0,-1.7,-.22),.39,.44)
    b=smin(cap(A,(0,-1.90,-.22),(1.0,-1.88,-.26),.46,.42),ell(P,(0,-2.4,-.05),(1.05,.85,.60)),.2)
    cp=np.sqrt((np.sqrt((X/1.05)**2+((Z+.18)/.9)**2)-.56)**2+((Y+1.42-.16*np.clip(-Z,-.5,1))*.9)**2)-.155
    la=np.minimum(cap(A,(.20,-1.55,.42),(.23,-2.15,.62),.032),cap(A,(.23,-2.15,.62),(.23,-2.25,.63),.05))
    ta=np.maximum(np.abs(Y+2.75)-.4,np.maximum(np.abs(X)-.55,b-.03))
    D=np.minimum.reduce([col,smin(b,cp,.08),la,ta]); C=strati(P,FELPA); C[(ta<=D+1e-9)]=FELPA2; C[(cp<b)&(cp<=D+.03)]=FELPA*.93
    C[col<=D+1e-9]=PELLE*.9; C[la<=D+1e-9]=V(1,.95,.85)
    salva('busto',P,D,paint(C),h,np.zeros(X.shape))
def tazza_mano():
    h=.0235; P=grid((-.72,-.72,-.65),(1.75,.75,.85),h); X,Y,Z=P; R=np.sqrt(X**2+Z**2)
    t=smax(cyl(P,(0,0,0),.40,.42)-.03,-cyl(P,(0,.12,0),.35,.46),.01); caf=cyl(P,(0,.10,0),.35,.10)
    man=np.sqrt((np.sqrt(((X-.52)/1)**2+(Y/1.15)**2)-.22)**2+Z**2)-.065
    dita=[[(.72,y*.8,.16),(.56,y,.42),(.22,y+.01,.50),(-.04,y+.01,.50)] for y in (.22,.04,-.14,-.31)]
    m=mano(P,(1.45,-.45,-.1),(.78,-.03,.02),dita,[(.66,.10,-.10),(.48,.20,-.38),(.12,.24,-.48)],.088)
    ma=cap(P,(1.26,-.37,-.08),(1.8,-.62,-.12),.29,.33); po=np.sqrt((np.sqrt((Y+.355+.45*(X-1.24))**2+(Z+.08)**2)-.26)**2+(X-1.22)**2)-.07
    D=np.minimum.reduce([t,caf,man,m,ma,po]); C=strati(P,PELLE); K=np.zeros(X.shape)
    e=(t<=D+1e-9)|(man<=D+1e-9); C[e]=V(.98,.36,.30); K[e]=6; e=(t<=D+1e-9)&(np.abs(Y-.05)<.10); C[e]=V(1.,.93,.80)
    e=caf<=D+1e-9; C[e]=V(.20,.09,.04); C[e&(np.abs(R-.30)<.05)]=V(.78,.48,.20); K[e]=6
    C[(ma<=D+1e-9)]=FELPA; C[po<=D+1e-9]=FELPA2
    salva('tazza_mano',P,D,paint(C),h,K)
def mano_aperta():
    # palmo verso -z, dita in su, polso in basso
    h=.0235; P=grid((-.6,-1.5,-.45),(.6,.85,.45),h); X,Y,Z=P
    dita=[[(x*.8,.10,0),(x*1.05,.34,-.03),(x*1.18,.34+l,-.10)] for x,l in ((-.27,.20),(-.09,.30),(.09,.28),(.26,.18))]
    m=mano(P,(0,-.60,.02),(0,-.05,0),dita,[(.16,-.18,-.02),(.38,-.02,-.10),(.50,.16,-.17)],.088); m=smin(m,box(P,(0,-.04,0),(.29,.22,.11),.10),.08)
    ma=cap(P,(0,-.62,.02),(0,-1.6,.03),.27,.31); po=np.sqrt((np.sqrt(X**2+Z**2)-.24)**2+(Y+.58)**2)-.07
    D=np.minimum.reduce([m,ma,po]); C=strati(P,PELLE); C[ma<=D+1e-9]=FELPA; C[po<=D+1e-9]=FELPA2
    salva('mano_aperta',P,D,paint(C),h,np.zeros(X.shape))
def moka():
    h=.032; P=grid((-1.0,-1.25,-.75),(1.0,1.45,.75),h); X,Y,Z=P
    a=np.arctan2(Z,X); R=np.sqrt(X**2+Z**2)*np.cos((a+np.pi/8)%(np.pi/4)-np.pi/8)
    D=np.maximum(R-(.40+.22*np.clip(-Y,0,1.2)),np.maximum(Y-0,-1.15-Y)); D=np.minimum(D,np.maximum(R-(.40+.16*np.clip(Y,0,1)),np.maximum(-Y,Y-.95)))
    D=np.minimum(D,cyl(P,(0,0,0),.50,.05)); cp=np.maximum(R-(.56-.35*np.clip(Y-.93,0,1)),np.maximum(.93-Y,Y-1.14)); D=np.minimum(D,cp); po=sph(P,(0,1.24,0),.10); D=np.minimum(D,po)
    D=np.minimum(D,np.maximum(cap(P,(-.45,.55,0),(-.80,.98,0),.15,.06),-9)); mn=np.minimum(cap(P,(.50,.78,0),(.86,.74,0),.09),cap(P,(.86,.74,0),(.78,-.05,0),.10,.08)); D=np.minimum(D,mn)
    C=strati(P,V(.74,.78,.82)); f=((a+np.pi/8)//(np.pi/4))%2; C*=(1-.12*f)[...,None]; K=np.full(X.shape,6.); e=(mn<=D+1e-9)|(po<=D+1e-9); C[e]=V(.10,.08,.09)
    salva('moka',P,D,paint(C),h,K)
def poli(X,Y,c,r,n,rot=0):
    a=np.arctan2(Y-c[1],X-c[0])+rot; R=np.hypot(X-c[0],Y-c[1]); s=2*np.pi/n; return R*np.cos((a%s)-s/2)-r*np.cos(np.pi/n)
def purina(X,Y): return np.minimum(poli(X,Y,(-.36,0),.62,6,np.pi/6),poli(X,Y,(.55,0),.56,5,np.pi+np.pi/5*0))
def molecole():
    h=.075; P=grid((-1.7,-1.35,-.35),(1.8,1.35,.35),h); X,Y,Z=P
    base=np.maximum(purina(X,Y),np.abs(Z)-.24); buco=np.minimum(poli(X,Y,(-.36,0),.30,6,np.pi/6),poli(X,Y,(.55,0),.25,5))
    ca=base
    for x,y in ((-.92,-.62),(-.36,.98),(.86,.82)): ca=np.minimum(ca,sph(P,(x,y,0),.27))
    C=strati(P,V(.10,.88,.56)); C[buco<0]=V(.75,1.,.85); C[(base>0)]=V(.02,.62,.42); K=np.full(X.shape,35.); salva('caffeina',P,ca,paint(C),h,K,False)
    ad=np.minimum(base,np.maximum(np.abs(X-1.05)-.35,np.maximum(np.abs(Y+.62)-.10,np.abs(Z)-.12))); ad=np.minimum(ad,np.maximum(poli(X,Y,(1.32,-.86),.42,5,.3),np.abs(Z)-.2)); ad=np.minimum(ad,sph(P,(-.36,.92,0),.2))
    C=strati(P,V(.52,.36,.98)); C[buco<0]=V(.86,.78,1.); C[base>0]=V(.36,.20,.80); salva('adenosina',P,ad,paint(C),h,K,False)
def chicco():
    # chicco di caffe' gigante, spaccato: dentro brucia (tipo 8 = brace)
    h=.036; P=grid((-1.25,-.95,-.85),(1.25,.95,.85),h); X,Y,Z=P; n=noise(P,4,1)*.5+noise(P,9,2)*.5
    D=ell(P,(0,0,0),(1.12,.80,.74))+n*.035; sol=np.abs(Y-.17*np.sin(X*2.6)-.03*n)-.085-.05*np.cos(X*1.3); inc=np.maximum(sol,-(Z-.20)); D=np.maximum(D,-inc)
    C=strati(P,V(.36,.17,.08)); C+=n[...,None]*V(.10,.05,.02); K=np.zeros(X.shape); e=(inc<.075); C[e]=V(1.,.62,.15); K[e]=8
    salva('chicco',P,D,paint(C),h,K)
def chicchino():
    h=.13; P=grid((-1.2,-.9,-.8),(1.2,.9,.8),h); X,Y,Z=P; D=ell(P,(0,0,0),(1.05,.74,.66)); C=strati(P,V(.42,.20,.09)); C[(np.abs(Y-.15*np.sin(X*2.6))<.12)&(Z>0)]=V(.12,.05,.03); salva('chicchino',P,D,paint(C),h,np.zeros(X.shape))
def verdi():
    # caffeina verde acido, adenosina viola
    vera=M.salva
    def s(nome,P,d,col,h,tipo=None,ombra=True):
        def c(p,q):
            x=col(p,q); return np.stack([x[...,0]*.5+x[...,1]*.42,x[...,1],x[...,2]*.18+x[...,0]*.4],-1).clip(0,1.3) if nome=='caffeina' else x
        return vera(nome,P,d,c,h,tipo,ombra)
    globals()['salva']=s; molecole(); globals()['salva']=vera
def poltrona():
    # vecchia poltrona di velluto, imbottita e con i bottoni
    h=.035; P=grid((-1.5,-.3,-1.2),(1.5,2.6,1.2),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; VE=V(.62,.16,.30)
    se=box(P,(0,.78,.18),(.80,.24,.78),.16); se=smin(se,ell(P,(0,1.0,.22),(.72,.16,.66)),.10); ba=box(P,(0,.38,.05),(1.12,.24,.92),.10)
    zs=Z+.62+.20*(Y-.8)*.5; bott=np.zeros(X.shape)
    for by in (1.30,1.72,2.10):
        for bx in ((-.5,0,.5) if by!=1.72 else (-.25,.25)): bott=np.maximum(bott,np.exp(-((X-bx)**2+(Y-by)**2)/.012))
    sc=smin(np.maximum(np.maximum(np.abs(zs)-.20,np.abs(X)-.98+.12*np.clip(Y-1.6,0,1)**2*3),np.maximum(Y-2.35+.28*X**2,.4-Y))-.02,9*np.ones(X.shape),.01); q=.05*np.abs(np.sin((X+Y)*6.2)*np.sin((X-Y)*6.2)); sc=sc-q*(zs>0)+.07*bott*(zs>0)
    br=smin(box(A,(1.06,.78,.10),(.16,.42,.80),.10),cap(A,(1.08,1.24,-.62),(1.08,1.24,.86),.235),.08); pi=cap(A,(.92,.12,.72),(.96,-.22,.80),.09,.05); pi=np.minimum(pi,cap(A,(.92,.12,-.7),(.96,-.22,-.8),.09,.05))
    D=np.minimum.reduce([se,ba,sc,br,pi]); n=noise(P,7,2); C=strati(P,VE); C+=n[...,None]*V(.10,.03,.05); C[(bott>.55)&(sc<=D+1e-9)]=V(.95,.72,.25); rr=np.hypot(A[0]-1.08,Y-1.24); C[(br<=D+1e-9)&(Z>.80)&(rr<.20)]=VE*.55; C[(br<=D+1e-9)&(Z>.80)&(rr<.07)]=V(.95,.72,.25); C[pi<=D+1e-9]=V(.30,.16,.08); C[(noise(P,3.3,8)>.52)]*=.72
    salva('poltrona',P,D,paint(C),h,np.zeros(X.shape))
if __name__=='__main__':
    f=M.OUT+'/indice.json'; q=sys.argv[1:]
    if os.path.exists(f): M.IDX.update(json.load(open(f)))
    for n,g in dict(viso=lambda:testa_viva('viso',.0200),bocca=bocca,busto=busto,tazza_mano=tazza_mano,mano_aperta=mano_aperta,moka=moka,molecole=verdi,chicco=chicco,chicchino=chicchino,poltrona=poltrona).items():
        if not q or n in q: g()
    json.dump(M.IDX,open(f,'w'))
