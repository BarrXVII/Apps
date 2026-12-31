"""Scolpisce i modelli a cubetti: ogni forma e' una distanza (SDF), poi si tengono solo i cubetti in superficie.
Per ogni cubetto: x y z  r g b  occlusione  ombra  tipo"""
import numpy as np, sys, json, os
from scipy.ndimage import gaussian_filter, map_coordinates
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'modelli')
rng=np.random.default_rng(7)
def V(*a): return np.array(a,float)
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def ell(P,c,r):
    q=[(P[i]-c[i])/r[i] for i in range(3)]
    k0=np.sqrt(sum(x*x for x in q))+1e-9; k1=np.sqrt(sum((x/r[i])**2 for i,x in enumerate(q)))+1e-9
    return k0*(k0-1)/k1
def sph(P,c,r): return np.sqrt(sum((P[i]-c[i])**2 for i in range(3)))-r
def cap(P,a,b,ra,rb=None):
    rb=ra if rb is None else rb; a=np.array(a,float); b=np.array(b,float); d=b-a; L=(d@d)+1e-9
    h=np.clip(sum((P[i]-a[i])*d[i] for i in range(3))/L,0,1)
    return np.sqrt(sum((P[i]-a[i]-h*d[i])**2 for i in range(3)))-(ra+(rb-ra)*h)
def box(P,c,s,r=0):
    q=[np.abs(P[i]-c[i])-s[i]+r for i in range(3)]
    return np.sqrt(sum(np.maximum(x,0)**2 for x in q))+np.minimum(np.maximum(np.maximum(q[0],q[1]),q[2]),0)-r
def cyl(P,c,r,h,ax=1):
    o=[i for i in range(3) if i!=ax]
    d=np.sqrt(sum((P[i]-c[i])**2 for i in o))-r; e=np.abs(P[ax]-c[ax])-h
    return np.minimum(np.maximum(d,e),0)+np.sqrt(np.maximum(d,0)**2+np.maximum(e,0)**2)
def noise(P,s,seed=0):
    r=np.random.default_rng(seed); g=r.random((32,32,32))
    return map_coordinates(g,[P[i]*s+50 for i in range(3)],order=1,mode='grid-wrap')*2-1
def grid(lo,hi,h):
    ax=[np.arange(lo[i],hi[i]+h/2,h) for i in range(3)]
    return np.meshgrid(*ax,indexing='ij')
LUCE=V(-.55,.75,.75); LUCE/=np.linalg.norm(LUCE)
def salva(nome,P,d,colore,h,tipo=None,ombra=True):
    """colore: funzione(p Nx3, idx)->Nx3 ; d: campo distanza"""
    occ=d<0; pad=np.pad(occ,1)
    n=(pad[:-2,1:-1,1:-1]&pad[2:,1:-1,1:-1]&pad[1:-1,:-2,1:-1]&pad[1:-1,2:,1:-1]&pad[1:-1,1:-1,:-2]&pad[1:-1,1:-1,2:])
    sup=occ&~n; I=np.argwhere(sup); p=np.stack([P[i][sup] for i in range(3)],1)
    f=np.pad(occ,12).astype(np.float32)
    ao=0
    for s,w in ((1.5,.4),(4,.35),(8,.25)): ao=ao+w*gaussian_filter(f,s)[12:-12,12:-12,12:-12][sup]
    ao=np.clip(1.55-1.6*ao,.12,1)
    sh=np.ones(len(p))
    if ombra:
        q=I.astype(float)+LUCE*2.2; m=np.zeros(len(p))
        for k in range(110):
            q=q+LUCE*1.0
            m=np.maximum(m,map_coordinates(occ.astype(np.float32),q.T,order=1,cval=0)*(1 if k<70 else .7))
        sh=1-m
    c=np.clip(colore(p,sup),0,1.5); c=c*(1+rng.normal(0,.045,(len(p),1)))
    t=np.zeros(len(p)) if tipo is None else tipo[sup]
    a=np.column_stack([p,c,ao,sh,t]).astype('<f4'); a.tofile(f'{OUT}/{nome}.bin')
    IDX[nome]={'n':len(a),'h':h}; print(nome,len(a))
IDX={}
def paint(base):
    """dipinge a strati: lista (maschera, colore)"""
    def f(p,sup): return base[sup]
    return f
def strati(P,sf): c=np.empty(P[0].shape+(3,)); c[:]=sf; return c

SKIN=V(.80,.47,.32); LIP=V(.66,.33,.26); HAIR=V(.085,.05,.045)
def uomo():
    h=.0195; P=grid((-1.75,-2.15,-1.1),(1.75,1.5,1.25),h); X,Y,Z=P; A=[np.abs(X),Y,Z]
    d=ell(P,(0,.38,-.08),(.70,.82,.86))
    d=smin(d,ell(P,(0,-.3,.12),(.56,.62,.60)),.22)
    d=smin(d,box(A,(.34,-.50,.14),(.20,.18,.28),.12),.16)        # mandibola
    d=smin(d,ell(P,(0,-.80,.50),(.21,.15,.19)),.15)              # mento
    d=smin(d,ell(A,(.42,-.05,.44),(.20,.12,.22)),.14)            # zigomi
    d=smin(d,cap(A,(.08,.225,.76),(.46,.24,.56),.085,.075),.09)  # arcata
    d=smax(d,-ell(A,(.27,.055,.86),(.19,.115,.20)),.08)          # orbite
    naso=smin(cap(P,(0,.19,.77),(0,-.16,.97),.065,.095),ell(A,(.085,-.185,.875),(.075,.062,.09)),.06)
    d=smin(d,naso,.07)
    d=smax(d,-ell(A,(.052,-.245,.90),(.03,.03,.05)),.02)
    lab=np.minimum(ell(A,(.08,-.435,.735),(.19,.036,.075)),ell(P,(0,-.505,.73),(.20,.048,.082)))
    d=smin(d,lab,.045)
    d=smax(d,-ell(P,(0,-.468,.83),(.24,.014,.09)),.02)
    ore=smax(ell(A,(.735,.02,-.08),(.075,.21,.14)),-ell(A,(.80,.03,-.03),(.05,.13,.08)),.03)
    d=smin(d,ore,.05)
    collo=cap(P,(0,-.6,-.12),(0,-1.75,-.25),.40,.46); d=smin(d,collo,.12)
    pelle=d
    occhi=sph(A,(.265,.045,.575),.163)
    palp=smax(sph(A,(.265,.045,.575),.190),-(Y-.052-.030*(1-((A[0]-.265)/.16)**2)),.01)
    palpb=smax(sph(A,(.265,.045,.575),.186),(Y+.018),.01)
    sopr=cap(A,(.10,.215,.87),(.30,.285,.80),.045,.046); sopr=np.minimum(sopr,cap(A,(.30,.285,.80),(.47,.235,.62),.046,.024))
    # capelli: ciuffo mosso all'indietro
    on=np.sin(X*9+Z*3+2.2*noise(P,2.0,3))*.045+np.sin(Y*13+X*5)*.02
    cap1=ell(P,(0,.52,-.14),(.80,.86,.92))+on
    cap1=smax(cap1,-(Y-.52-.10*np.cos(X*3.2)+.62*np.clip(.42-Z,0,1.2)),.05)
    ciuffo=ell(P,(.10,1.10,.40),(.60,.26,.46))+on*1.3
    basetta=box(A,(.66,.22,.14),(.055,.30,.10),.04)
    cap_=np.minimum(smin(cap1,ciuffo,.16),basetta)
    # busto: giacca aperta su maglietta
    busto=smin(cap(A,(.0,-1.95,-.22),(1.18,-1.86,-.28),.44,.40),ell(P,(0,-2.2,-.05),(1.05,.62,.56)),.2)
    magl=np.minimum(smin(cap(P,(0,-1.62,-.18),(0,-2.3,-.1),.50,.62),ell(P,(0,-2.2,-.02),(.85,.6,.58)),.1),9)
    apertura=np.abs(X)-(.16+.36*np.clip(Y+2.15,0,1))
    giacca=smax(busto-.055,-(np.maximum(apertura,-(Z-.0))),.04)
    bav=smax(cap(A,(.50,-1.30,-.12),(.20,-2.15,.46),.15,.12),-(cap(P,(0,-1.2,-.1),(0,-2.3,0),.47,.5)),.03)
    giacca=np.minimum(giacca,bav)
    cat=np.abs(np.sqrt((X/.50)**2+((Y+1.55-.55*np.clip(.35-Z,0,1))/.32)**2)-1)*.35
    D=np.minimum.reduce([pelle,occhi,palp,palpb,sopr,cap_,giacca,magl])
    C=strati(P,SKIN); K=np.zeros(X.shape)
    arr=np.exp(-(((A[0]-.42)/.2)**2+((Y+.12)/.17)**2))*(Z>.3)
    C+= (V(.92,.38,.27)-SKIN)*(arr*.40)[...,None]
    nn=np.exp(-((X/.13)**2+((Y+.15)/.12)**2))*(Z>.8); C+=(V(.92,.40,.29)-SKIN)*(nn*.45)[...,None]
    barba=np.clip((-.30-Y+.62*(A[0]-.22).clip(0))*6,0,1)*(Y>-.98)*(Z>-.12); baffi=np.clip(1.5-np.sqrt((A[0]/.27)**2+((Y+.35+.35*A[0]**2)/.085)**2)*1.1+.35*noise(P,16,8),0,1)*(Z>.6)*(Y<-.265)
    bb=np.clip(np.maximum(barba,baffi*.9),0,1)*(.58+.22*noise(P,14,5)); C=C*(1-bb[...,None])+V(.20,.115,.09)*bb[...,None]
    m=(lab<.012)&(Z>.70)&(np.abs(Y+.468)<.125); C[m]=LIP
    m=pelle>collo-.01; m&=(Y<-1.0); C[m]*=.86
    def su(mask,c,k=None):
        C[mask]=c
        if k is not None: K[mask]=k
    q=D
    e=(occhi<=q+1e-9); su(e,V(.80,.80,.78),3)
    r=np.sqrt((A[0]-.258)**2+(Y-.050)**2); fr=e&(Z>.62)
    su(fr&(r<.086),V(.10,.42,.55),1); su(fr&(r<.040),V(.015,.02,.03),2)
    rif=fr&(np.sqrt((X-np.sign(X)*.258+.032)**2+(Y-.085)**2)<.021); su(rif,V(1.4,1.4,1.4),4)
    e=(palp<=q+1e-9)|(palpb<=q+1e-9); su(e,SKIN*.80,5); e=(palp<=q+1e-9)&(Y<.165)&(Z>.6)&(Y<.105); C[e]=HAIR
    su(sopr<=q+1e-9,HAIR*1.1)
    e=cap_<=q+1e-9; su(e,HAIR); C[e]+= (np.clip(on[e]*7,0,.4)[:,None])*V(.42,.22,.12)
    e=magl<=q+1e-9; su(e,V(.72,.68,.62))
    e=giacca<=q+1e-9; su(e,V(.07,.20,.17)); e2=e&(bav<=giacca+1e-9); C[e2]=V(.10,.27,.22)
    e=e&(np.abs(bav)<.03)&(np.abs(giacca-bav)<.02)&False
    salva('uomo',P,D,paint(C),h,K)

def mano(P,polso,palmo,dita,poll,r=.092):
    d=cap(P,polso,palmo,.17,.19); d=smin(d,sph(P,palmo,.22),.1)
    for D in dita:
        f=9
        for a,b in zip(D[:-1],D[1:]): f=np.minimum(f,cap(P,a,b,r,r*.92))
        d=smin(d,f,.045)
    f=9
    for a,b in zip(poll[:-1],poll[1:]): f=np.minimum(f,cap(P,a,b,r*1.12,r*.98))
    return smin(d,f,.06)
def unghie(P,dita): return np.minimum.reduce([sph(P,x,.062) for x in dita])
def bicchiere():
    h=.0195; P=grid((-.75,-.75,-.65),(1.75,.70,.85),h); X,Y,Z=P
    R=np.sqrt(X**2+Z**2); est=cyl(P,(0,0,0),.40,.52)-.02; vet=smax(est,-cyl(P,(0,.14,0),.345,.50),.01)
    liq=cyl(P,(0,-.12,0),.335,.30); gh=np.minimum(box([X*.9+Z*.43,Y-.1*X,Z*.9-X*.43],(-.06,.20,.12),(.13,.12,.13),.03),box([X*.8-Z*.6,Y+.2*Z,Z*.8+X*.6],(.10,.12,-.10),(.13,.13,.13),.03))
    dita=[]
    for i,y in enumerate((.27,.09,-.09,-.26)):
        t=[(.62,y*.8,.18),(.42,y,.46),(.08,y+.01,.52),(-.20,y+.01,.46)]; dita.append(t)
    pol=[(.62,.10,-.10),(.46,.22,-.38),(.10,.26,-.50)]
    m=mano(P,(1.45,-.45,-.1),(.70,-.02,.03),dita,pol,.090)
    man=cap(P,(1.30,-.38,-.09),(1.8,-.62,-.12),.27,.30)
    D=np.minimum.reduce([vet,liq,gh,m,man]); C=strati(P,SKIN); K=np.zeros(X.shape)
    u=np.minimum.reduce([sph(P,(-.235,y+.01,.525),.055) for y in (.27,.09,-.09,-.26)]); C[(u<.0)&(m<=D+1e-9)]=V(.93,.66,.54)
    e=vet<=D+1e-9; C[e]=V(.45,.60,.72); K[e]=6
    e=e&(Y<.16)&(Y>-.42); C[e]=V(1.0,.50,.09); K[e]=7
    e=liq<=D+1e-9; C[e]=V(1.,.52,.10); K[e]=7
    e=gh<=D+1e-9; C[e]=V(.80,.93,1.); K[e]=6
    e=man<=D+1e-9; C[e]=V(.07,.20,.17)
    salva('bicchiere',P,D,paint(C),h,K)
def accendino():
    h=.0195; P=grid((-1.75,-1.2,-.5),(.55,.55,.7),h); X,Y,Z=P
    corpo=box(P,(0,-.12,0),(.135,.36,.085),.03); testa=box(P,(.0,.31,0),(.115,.07,.075),.02)
    rot=cyl(P,(-.07,.40,0),.055,.06,2)
    dita=[]
    for i,y in enumerate((.10,-.08,-.26,-.43)):
        dita.append([(-.36,y-.06,.10),(-.20,y,.26),(.08,y,.235),(.20,y-.01,.12)])
    pol=[(-.36,.0,-.06),(-.28,.22,.02),(-.12,.44,.03)]
    m=mano(P,(-1.15,-.72,-.05),(-.42,-.20,.03),dita,pol,.088)
    man=cap(P,(-1.0,-.62,-.05),(-1.8,-1.1,-.10),.27,.31)
    D=np.minimum.reduce([corpo,testa,rot,m,man]); C=strati(P,SKIN); K=np.zeros(X.shape)
    e=corpo<=D+1e-9; C[e]=V(.85,.12,.10); K[e]=6
    e=(testa<=D+1e-9)|(rot<=D+1e-9); C[e]=V(.75,.77,.80); K[e]=6
    u=sph(P,(-.10,.51,.05),.055); C[(u<0)&(m<=D+1e-9)]=V(.93,.66,.54)
    e=man<=D+1e-9; C[e]=V(.07,.20,.17)
    salva('accendino',P,D,paint(C),h,K)
def sigaretta():
    # asse x: filtro da 0 a .30, brace a 1
    h=.0135; P=grid((-.02,-.09,-.09),(1.06,.09,.09),h); X,Y,Z=P
    D=cyl(P,(.5,0,0),.062,.5,0); C=strati(P,V(.92,.89,.84)); K=np.zeros(X.shape)
    m=X<.30; C[m]=V(.80,.45,.16); s=m&(noise(P,22,2)>.25); C[s]=V(.95,.66,.30); C[(X>.29)&(X<.315)]=V(.85,.65,.25)
    m=X>.90+.03*noise(P,12,4); C[m]=V(1.,.30,.05); K[m]=8; m=(X>.87)&~m; C[m]=V(.10,.08,.08)
    salva('sigaretta',P,D,paint(C),h,K)
def sigarettona():
    h=.034; P=grid((-2.8,-.75,-.75),(1.35,.75,.75),h); X,Y,Z=P; R=np.sqrt(Y**2+Z**2)
    n=noise(P,3,1)*.5+noise(P,7,2)*.5
    D=np.maximum(R-.55,np.maximum(X-.55,-2.75-X)); br=ell(P,(.60,0,0),(.62,.60,.60))+n*.13
    D=np.minimum(D,br); C=strati(P,V(.93,.88,.80)); K=np.zeros(X.shape)
    C[(np.abs((X*8)%1-.5)<.06)]*=.93
    m=X<-1.65; C[m]=V(.80,.42,.13); C[m&(noise(P,9,5)>.2)]=V(.97,.66,.26); C[(X>-1.70)&(X<-1.60)]=V(.9,.68,.2)
    b=X>.18+.10*n; C[b]=V(1.,.24,.03); K[b]=8; g=b&(noise(P,6,9)>.32); C[g]=V(.20,.17,.17); K[g]=0
    o=(X>.05+.1*n)&~b; C[o]=V(.10,.06,.05)
    salva('sigarettona',P,D,paint(C),h,K)
def cuore():
    h=.036; P=grid((-1.7,-1.7,-1.2),(1.7,2.5,1.2),h); X,Y,Z=P; n=noise(P,2.5,1)
    v=smin(ell(P,(.12,-.35,.05),(.92,1.12,.80)),ell(P,(.42,-1.0,.10),(.55,.62,.5)),.35)
    at=np.minimum(ell(P,(-.68,.52,.0),(.52,.50,.50)),ell(P,(.68,.55,-.08),(.46,.42,.44)))
    mus=smin(v,at,.12)+n*.035
    ao=np.minimum(cap(P,(.05,.5,.05),(-.05,1.25,.0),.30),9)
    for a0,a1 in zip(np.linspace(0,np.pi,9)[:-1],np.linspace(0,np.pi,9)[1:]):
        ao=np.minimum(ao,cap(P,(.42-.47*np.cos(a0),1.25+.42*np.sin(a0),-.12*a0/3),(.42-.47*np.cos(a1),1.25+.42*np.sin(a1),-.12*a1/3),.27,.27))
    ao=np.minimum(ao,cap(P,(.89,1.25,-.15),(.95,.3,-.75),.26))
    for x in (.12,.42,.70): ao=np.minimum(ao,cap(P,(x,1.6,-.05),(x*1.25-.1,2.6,-.1),.115))
    ven=np.minimum(cap(P,(-.82,.7,.0),(-.80,2.6,-.05),.21),cap(P,(-.78,.2,-.2),(-.9,-1.7,-.5),.2))
    pol=smin(cap(P,(.30,.35,.42),(.12,1.02,.42),.235),cap(P,(.12,1.02,.42),(1.35,1.18,.12),.19),.08); pol=np.minimum(pol,cap(P,(.12,1.02,.40),(-1.3,1.02,.1),.19))
    D=np.minimum.reduce([mus,ao,ven,pol]); C=strati(P,V(.62,.10,.10)); K=np.full(X.shape,9.)
    C+=np.clip(n,0,1)[...,None]*V(.25,.05,.05)
    lin=np.abs(X-.18-.28*Y*.6+.12*np.sin(Y*5)); g=(lin<.05)&(Z>0); C[g]=V(1.,.72,.28)
    for s in (-1,1):
        g2=(np.abs((Y+.25)-s*.8*(X-.2)-.1*np.sin(X*8))<.045)&(Z>0)&(X*s>.2*s)&(Y<.3); C[g2]=V(.95,.25,.20)
    e=ao<=D+1e-9; C[e]=V(.85,.13,.12); K[e]=0
    e=ven<=D+1e-9; C[e]=V(.14,.22,.75); K[e]=0
    e=pol<=D+1e-9; C[e]=V(.20,.33,.88); K[e]=0
    salva('cuore',P,D,paint(C),h,K)
def polmoni():
    h=.055; P=grid((-2.9,-2.5,-1.3),(2.9,3.4,1.0),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; n=noise(P,2.2,1); n2=noise(P,6,2)
    pl=smin(ell(A,(1.55,-.6,-.2),(1.02,1.75,.85)),ell(A,(1.25,.7,-.2),(.75,1.15,.65)),.4)+n*.09+n2*.05
    pl=smax(pl,-ell(P,(.25,-.75,.6),(1.25,1.35,1.1)),.12)
    tr=np.minimum(cap(P,(0,3.5,-.2),(0,1.25,-.2),.27),cap(A,(0,1.25,-.2),(.95,.45,-.2),.21,.17))
    D=np.minimum(pl,tr); C=strati(P,V(.62,.25,.27)); C+=n[...,None]*V(.16,.05,.05)
    s=(n+n2*.8>.35); C[s]=V(.13,.12,.14)
    e=tr<=D+1e-9; C[e]=V(.90,.62,.52); C[e&(np.abs((Y*3.2)%1-.5)<.16)]=V(.62,.33,.30)
    salva('polmoni',P,D,paint(C),h,np.zeros(X.shape))
def testa():
    # profilo rivolto a destra (x+), tagliato: guscio azzurro + cervello
    h=.034; P=grid((-1.7,-2.3,-1.1),(1.75,1.75,1.1),h); X,Y,Z=P
    Q=[Z,Y,X]; A=[np.abs(Z),Y,X]
    d=smin(ell(P,(-.12,.45,0),(1.18,1.10,.85)),ell(P,(.35,-.35,0),(.75,.80,.60)),.2)
    d=smin(d,ell(P,(.78,-.92,0),(.26,.18,.25)),.2)
    d=smin(d,cap(P,(1.0,.10,0),(1.27,-.22,0),.08,.12),.1); d=smin(d,ell(P,(1.02,-.50,0),(.16,.07,.2)),.06); d=smin(d,ell(P,(1.0,-.66,0),(.14,.07,.2)),.06)
    d=smin(d,cap(P,(-.35,-.6,0),(-.55,-2.6,0),.50,.60),.2)
    gus=smax(d,-(d+.10),.01); gus=np.maximum(gus,Z-.05)     # meta' anteriore aperta
    ph=noise(P,1.6,11)*3+noise(P,3.2,12)*1.4
    gir=np.abs(np.sin(ph*2.2+X*2.5+Y*2))
    cer=ell(P,(-.12,.62,0),(.98,.76,.62))+.0; cer=smax(cer,-(Y-.10-.18*X*0),.1)-(.075*gir-.03)
    tal=ell(P,(-.05,.40,.0),(.36,.27,.50)); cbl=ell(P,(-.68,-.06,0),(.36,.27,.45))-.03*np.abs(np.sin(Y*26))
    tro=cap(P,(-.18,.20,.05),(-.48,-2.6,.05),.17,.17)
    D=np.minimum.reduce([gus,cer,cbl,tro]); C=strati(P,V(.05,.22,.62)); K=np.zeros(X.shape)
    e=(cer<=D+1e-9); C[e]=(V(.88,.40,.42)*(.40+.75*gir[...,None]))[e]
    e=(cbl<=D+1e-9); C[e]=V(.72,.26,.33)
    e=(tro<=D+1e-9); C[e]=V(.92,.55,.40)
    salva('testa',P,D,paint(C),h,K)
def globulo():
    h=.07; P=grid((-1.1,-.5,-1.1),(1.1,.5,1.1),h); X,Y,Z=P; R=np.sqrt(X**2+Z**2)
    D=np.maximum(R-1,np.abs(Y)-(.17+.20*np.exp(-((R-.68)/.24)**2)))
    D=np.maximum(D,np.sqrt(np.maximum(R-.68,0)**2+Y**2)-.33)
    C=strati(P,V(.80,.05,.06)); C*= (.62+.38*np.clip(R/.7,0,1))[...,None]; salva('globulo',P,D,paint(C),h,np.zeros(X.shape))
def esagono():
    h=.085; P=grid((-1,-.45,-1),(1,.45,1),h); X,Y,Z=P
    q=np.maximum(np.abs(X)*.866+np.abs(Z)*.5,np.abs(Z)); D=np.maximum(q-.82,np.abs(Y)-.3)
    C=strati(P,V(.06,.62,1.)); C[q<.42]=V(.45,.95,1.); C[q>.72]=V(.02,.36,.85)
    salva('esagono',P,D,paint(C),h,np.full(X.shape,10.),False)
def petalo():
    # uno dei 5 lobi del recettore: il centro del canale e' verso -x
    h=.042; P=grid((-1.0,-1.6,-1.05),(1.1,1.25,1.05),h); X,Y,Z=P; n=noise(P,3,3)
    D=smin(ell(P,(0,.45,0),(.72,.72,.80)),cap(P,(-.12,.2,0),(-.05,-1.5,0),.46,.40),.2)+n*.05
    C=strati(P,V(.72,.17,.24)); C+=n[...,None]*V(.14,.04,.07); C[np.abs(np.sin(Y*7+n*2))<.22]*=.6
    e=(X<-.35); C[e]=V(.95,.42,.45)
    salva('petalo',P,D,paint(C),h,np.zeros(X.shape))
def neurone():
    h=.05; P=grid((-4,-5,-1.6),(4,5,1.2),h); X,Y,Z=P; D=ell(P,(0,0,-.1),(.72,.72,.6)); r=np.random.default_rng(5)
    def ramo(p,ang,L,ra,liv):
        nonlocal D
        q=np.array(p,float); n=int(L/.4); a=ang; tz=r.uniform(-.09,.05)
        for i in range(n):
            a+=r.normal(0,.20); s=q+V(np.cos(a)*.4,np.sin(a)*.4,tz+r.normal(0,.05)); rb=ra*(1-.72*(i+1)/n)+.035
            lo=[max(0,int((min(q[k],s[k])-.6-P[k].flat[0])/h)) for k in range(3)]; hi=[int((max(q[k],s[k])+.6-P[k].flat[0])/h)+1 for k in range(3)]
            sl=tuple(slice(max(a_,0),max(b_,0)) for a_,b_ in zip(lo,hi))
            if D[sl].size: D[sl]=smin(D[sl],cap([X[sl],Y[sl],Z[sl]],q,s,ra*(1-.72*i/n)+.035,rb),.09)
            if liv<2 and i>1 and r.random()<.30: ramo(s,a+r.choice([-1,1])*r.uniform(.5,.95),L*(1-i/n)*.75,rb*.8,liv+1)
            q=s
    for k in range(11): ramo((np.cos(k*.571)*.5,np.sin(k*.571)*.5,-.1),k*.571+r.normal(0,.1),5.2,.26,0)
    R=np.sqrt(X**2+Y**2); C=strati(P,V(.80,.30,.07)); t=np.clip(R/4.5,0,1)[...,None]; C=C*(1-t)+V(.34,.07,.16)*t
    C[R<.9]=V(1.,.62,.14); salva('neurone',P,D,paint(C),h,np.zeros(X.shape))
def freno():
    h=.044; P=grid((-2.1,-2.1,-.35),(2.1,2.1,.45),h); X,Y,Z=P; R=np.sqrt(X**2+Y**2); T=np.arctan2(Y,X)
    D=np.maximum(np.maximum(R-1.95,.95-R),np.abs(Z)-.13)
    for k in range(20):
        for rr,o in ((1.25,0),(1.55,.10),(1.80,.2)):
            a=k*np.pi/10+o; D=np.maximum(D,.062-np.sqrt((X-rr*np.cos(a))**2+(Y-rr*np.sin(a))**2))
    moz=np.maximum(R-.98,np.abs(Z-.05)-.2)
    for k in range(5):
        a=k*2*np.pi/5; moz=np.maximum(moz,.13-np.sqrt((X-.62*np.cos(a))**2+(Y-.62*np.sin(a))**2))
    D=np.minimum(D,moz); D=np.minimum(D,cyl(P,(0,0,.22),.28,.16,2))
    C=strati(P,V(.90,.17,.22)); C[np.abs(((R*9)%1)-.5)<.13]*=.7; K=np.full(X.shape,11.)
    e=moz<=D+1e-9; C[e]=V(.55,.22,.45); K[e]=0; C[R<.3]=V(.95,.65,.75)
    salva('freno',P,D,paint(C),h,K)
def pinza():
    h=.044; P=grid((.7,-1.3,-.6),(2.6,1.3,.65),h); X,Y,Z=P; R=np.sqrt(X**2+Y**2); T=np.abs(np.arctan2(Y,X))
    D=np.maximum(np.maximum(np.maximum(R-2.3,1.12-R),T-.52),np.abs(Z)-.44)
    D=np.maximum(D,-np.maximum(R-2.05,np.abs(Z)-.20)); D=np.maximum(D,-box(P,(1.62,0,.4),(.22,.30,.2),.04))
    C=strati(P,V(.16,.40,.95)); C[(R>2.12)]=V(.10,.25,.7); salva('pinza',P,D,paint(C),h,np.zeros(X.shape))
def colata():
    # alcol denso che avvolge il disco: tipo = momento in cui arriva (0..1)
    h=.05; P=grid((-2.6,-2.7,-.75),(2.6,2.9,.95),h); X,Y,Z=P; T=np.arctan2(Y,X); n=noise(P,1.3,4)
    R=np.sqrt(X**2+Y**2); rr=1.62+.05*np.sin(T*4+1)
    D=np.sqrt((R-rr)**2*.42+(Z-.05)**2)-(.36+.05*np.sin(T*7)+.05*n)
    r=np.random.default_rng(12)
    for x in np.linspace(-1.95,1.95,15):
        x+=r.uniform(-.05,.05); l=r.uniform(.15,1.05); y0=-np.sqrt(max(0,1.95**2-x*x)); q=r.uniform(.055,.10)
        D=smin(D,cap(P,(x,y0+.2,.2),(x,y0-l,.2),q*1.2,q*.7),.12); D=smin(D,sph(P,(x,y0-l,.2),q*1.7),.05)
    for x in np.linspace(-1.05,1.05,8):
        x+=r.uniform(-.05,.05); l=r.uniform(.15,.75); y0=np.sqrt(max(0,1.25**2-x*x)); q=r.uniform(.05,.085)
        D=smin(D,cap(P,(x,y0+.1,.34),(x,y0-l,.33),q*1.2,q*.7),.10); D=smin(D,sph(P,(x,y0-l,.33),q*1.6),.05)
    a=((np.pi/2-T)%(2*np.pi))/(2*np.pi); arr=np.minimum(a,1-a)*2; arr=np.clip(arr*.82+.12*(n*.5+.5),0,1)
    C=strati(P,V(1.,.46,.02)); C+=np.clip(n,-1,1)[...,None]*V(.0,.14,.02); salva('colata',P,D,paint(C),h,20+arr)
def posacenere():
    h=.03; P=grid((-1.5,-.5,-1.5),(1.5,1.0,1.5),h); X,Y,Z=P; R=np.sqrt(X**2+Z**2)
    pi=np.maximum(cyl(P,(0,-.12,0),1.28,.26)-.03,-cyl(P,(0,.12,0),1.05,.30))
    C=strati(P,V(.30,.42,.55)); K=np.full(X.shape,6.); D=pi; r=np.random.default_rng(3)
    ce=ell(P,(0,-.12,0),(1.04,.28,1.04))+noise(P,5,1)*.05; e=ce<D; C[e]=V(.30,.29,.31); K[e]=0; D=np.minimum(D,ce)
    for i in range(17):
        a=r.uniform(0,6.28); q=r.uniform(.1,.72); b=V(np.cos(a)*q,.10+.05*(i%6),np.sin(a)*q); u=V(np.cos(a*2.3+i),r.uniform(.15,.75),np.sin(a*2.3+i)); u/=np.linalg.norm(u); L=r.uniform(.42,.62)
        s=cap(P,b,b+u*L,.092); t=(X-b[0])*u[0]+(Y-b[1])*u[1]+(Z-b[2])*u[2]; e=s<D
        C[e]=V(.86,.48,.17); C[e&(t<L*.42)]=V(.90,.87,.82); C[e&(t<.06)]=V(.10,.09,.09); K[e]=0; D=np.minimum(D,s)
    salva('posacenere',P,D,paint(C),h,K)
TUTTI=[uomo,bicchiere,accendino,sigaretta,sigarettona,cuore,polmoni,testa,globulo,esagono,petalo,neurone,freno,pinza,colata,posacenere]
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True); f=f'{OUT}/indice.json'
    if os.path.exists(f): IDX.update(json.load(open(f)))
    for g in TUTTI:
        if len(sys.argv)<2 or g.__name__ in sys.argv[1:]: g()
    json.dump(IDX,open(f,'w'))
