"""Energy drink: lui (biondo a punte, giacca da pilota), lattina, zolletta, bilancia, spina, presa, pentola, metronomo, carrello, cassa, zaino."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from comuni_modelli import *
PEL=V(.93,.69,.56); BIO=V(.93,.80,.34); LIM=V(.72,1.0,.10); NER=V(.05,.06,.07); CRO=V(.72,.75,.80)
def volto(): viso("np.minimum(smax(c1,-(Y-.42),.05),np.minimum.reduce([cap(P,(x,.80,z),(x*1.55+dx,hh,z*1.5+.05),.20,.03) for x,z,dx,hh in ((-.46,.30,-.06,1.20),(-.16,.44,-.05,1.38),(.16,.44,.07,1.34),(.46,.30,.06,1.22),(-.34,-.05,-.1,1.50),(0,.05,.03,1.66),(.34,-.05,.1,1.48),(-.50,-.40,-.12,1.25),(0,-.45,0,1.50),(.50,-.40,.12,1.25))]))",PEL,BIO,.12,(.80,.40,.36),sop=.05,luce_cap=(.55,.50,.15))
def giacca():
    def col(P,b):
        X,Y,Z=P; C=strati(P,V(.10,.11,.13)); C[(np.abs(np.abs(X)-.62)<.11)]=LIM*.85; C[(np.abs(np.abs(X)-.40)<.035)]=V(.85,.87,.9); C[(np.abs(X)<.03)&(Z>0)]=V(.8,.8,.85); C[(np.abs(Y+2.25)<.16)&(np.abs(X-.95)<.16)&(Z>0)]=V(1,.35,.10); return C
    busto('giacca',col,PEL)
BOLT=['....##','...##.','..##..','.#####','...##.','..##..','.##...','.#....']
def lattina():
    h=.031; P=grid((-.72,-1.25,-.72),(.72,1.25,.72),h); X,Y,Z=P; r=np.hypot(X,Z); k=.62-.14*np.clip((Y-.92)/.18,0,1)-.10*np.clip((-Y-1.0)/.14,0,1); D=smax(r-k,np.abs(Y)-1.14,.03)
    D=np.maximum(D,-np.maximum(r-.41,-(Y-1.06))); D=np.maximum(D,-np.maximum(np.hypot(X*.85,Z-.20)-.155,-(Y-.80))); an=np.maximum(np.abs(np.hypot(X,(Z+.10)*.8)-.13)-.045,np.abs(Y-1.10)-.03); D=np.minimum(D,an)
    C=strati(P,NER); a=np.arctan2(X,Z); K=np.full(X.shape,6.); cor=np.abs(Y)<.90; C[~cor]=CRO; C[cor&(np.abs(np.sin(a*2+Y*1.1))<.13)]=LIM*.9; C[cor&(np.abs(np.abs(Y)-.82)<.045)]=LIM
    for s in (0,np.pi):
        aa=(a-s+np.pi)%(2*np.pi)-np.pi
        C[cor&(np.abs(aa)<.66)&(np.abs(Y)<.70)]=NER
        for j,l in enumerate(BOLT):
            for i,c in enumerate(l):
                if c=='#': e=(r>.5)&(np.abs(aa-(i-2.7)*.19)<.097)&(np.abs(Y-(3.5-j)*.155)<.079); C[e]=LIM; K[e]=7
    C[(np.hypot(X*.85,Z-.20)<.17)&(Y<1.05)&(Y>.7)]=V(.45,.65,.05); C[an<=D+1e-9]=V(1,.45,.10); salva('lattina',P,D,paint(C),h,K)
def zolletta():
    h=.036; P=grid((-.34,)*3,(.34,)*3,h); D=box(P,(0,0,0),(.262,)*3,.035)+.012*noise(P,16,4); C=strati(P,V(.97,.96,.94)); n=noise(P,20,7); C-=np.clip(n,0,1)[...,None]*.16; salva('zolletta',P,D,paint(C),h,np.full(P[0].shape,0.))
def bilancia():
    h=.05; P=grid((-1.75,-1.35,-1.1),(1.75,.75,1.1),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; k=1.25-.30*np.clip((Y+1.2)/1.4,0,1); b=smax(smax(np.abs(X)-k,np.abs(Z)-k*.66,.15),np.abs(Y+.52)-.68,.08); co=np.maximum(np.hypot(X,Z)-.22,np.abs(Y-.28)-.16); pi=np.maximum(np.hypot(X,Z*1.5)-1.55,np.abs(Y-.50)-.075); bo=np.maximum(np.abs(np.hypot(X,Z*1.5)-1.52)-.07,np.abs(Y-.58)-.10); q=np.maximum(np.hypot(X,Y+.52)-.56,-(Z-.45)); D=np.minimum.reduce([b,co,pi,bo]); D=np.maximum(D,-np.maximum(np.hypot(X,Y+.52)-.54,-(Z-.62))); C=strati(P,V(.95,.42,.10)); K=np.full(X.shape,6.); C[(pi<=D+1e-9)|(bo<=D+1e-9)|(co<=D+1e-9)]=CRO; r=np.hypot(X,Y+.52); a=np.arctan2(X,Y+.52); e=(r<.56)&(Z>.45); C[e]=V(.95,.94,.88); C[e&(r>.40)&(r<.52)&(np.abs(((a/(2*np.pi)*12)%1)-.5)>.38)]=V(.08,.08,.10); C[e&(a>.8)&(a<2.9)&(r>.40)&(r<.46)]=V(1,.10,.08); salva('bilancia',P,D,paint(C),h,K)
def spina():
    h=.045; P=grid((-1.5,-.75,-.75),(1.25,.75,.75),h); X,Y,Z=P; R=np.hypot(Y,Z); k=.56-.30*np.clip(-X/1.2,0,1); b=smax(R-k-.03*np.sin(X*18)*(X<-.3),np.abs(X+.45)-.85,.08); pr=np.minimum(np.maximum(np.hypot(Y-.25,Z)-.085,np.abs(X-.75)-.42),np.maximum(np.hypot(Y+.25,Z)-.085,np.abs(X-.75)-.42)); D=np.minimum(b,pr); C=strati(P,V(.11,.12,.14)); C[(np.abs(X-.18)<.10)]=LIM; C[pr<=D+1e-9]=V(.95,.78,.32); salva('spina',P,D,paint(C),h,np.full(X.shape,6.))
    P=grid((-.45,-1.5,-1.25),(.45,1.5,1.25),h); X,Y,Z=P; b=box(P,(.1,0,0),(.24,1.32,1.05),.16); R=np.hypot(Y,Z); b=np.maximum(b,-np.maximum(R-.66,X+.02)); D=b
    for y in (.25,-.25): D=np.maximum(D,-np.maximum(np.hypot(Y-y,Z)-.13,X-.3))
    C=strati(P,V(.90,.90,.92)); C[(R<.68)&(X>-.05)]=V(.72,.73,.78); C[np.abs(R-.74)<.05]=V(1,.45,.10)
    for y in (.25,-.25): C[np.hypot(Y-y,Z)<.16]=NER
    salva('presa',P,D,paint(C),h,np.full(X.shape,6.))
def pentola():
    h=.055; P=grid((-2.3,-1.5,-1.5),(2.3,1.0,1.5),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; R=np.hypot(X,Z); b=np.maximum(smax(R-1.38,np.abs(Y+.35)-1.0,.14),-np.maximum(R-1.26,-(Y+.9))); bo=np.maximum(np.abs(R-1.38)-.09,np.abs(Y-.62)-.08); ma=np.minimum(cap(A,(1.35,.15,0),(1.95,.15,0),.10,.10),box(A,(1.98,.15,0),(.14,.16,.34),.08)); D=np.minimum.reduce([b,bo,ma]); C=strati(P,CRO); C[(np.abs(Y+1.1)<.10)]=V(.45,.47,.52); C[ma<=D+1e-9]=NER*1.6; C[(Y<.4)&(R<1.3)]=V(.3,.45,.05); C[(np.abs(Y+.40)<.30)&(Z>1.0)&(np.abs(X)<.75)&(np.abs(((X+Y)*2.2)%1-.5)<.25)]=LIM; salva('pentola',P,D,paint(C),h,np.full(X.shape,6.))
    P=grid((-1.6,-.25,-1.6),(1.6,1.25,1.6),h); X,Y,Z=P; R=np.hypot(X,Z); D=np.maximum(np.abs(np.hypot(R,(Y+2.1)*1.0)-2.55)-.09,-Y-.02); D=np.maximum(D,R-1.48); bo=np.maximum(np.abs(R-1.42)-.09,np.abs(Y-.02)-.09); v=np.minimum(np.maximum(R-.16,np.abs(Y-.65)-.25),np.maximum(R-.28,np.abs(Y-.90)-.13)); pr=np.minimum(box([np.abs(X),Y,Z],(.80,.50,0),(.12,.22,.16),.05),9); D=np.minimum.reduce([D,bo,v,pr]); C=strati(P,CRO*1.05); C[v<=D+1e-9]=V(1,.16,.10); C[pr<=D+1e-9]=NER*1.6; C[bo<=D+1e-9]=V(.5,.52,.58); salva('coperchio',P,D,paint(C),h,np.full(X.shape,6.))
def metronomo():
    h=.055; P=grid((-1.5,-2.2,-1.0),(1.5,2.3,1.0),h); X,Y,Z=P; k=1.25-.19*(Y+2.0); b=smax(smax(np.abs(X)-k,np.abs(Z)-k*.66,.06),np.abs(Y)-2.0,.05); fi=np.maximum(np.maximum(np.abs(X)-k+.24,np.abs(Y-.35)-1.35),-(Z-k*.66+.30)); D=np.maximum(b,-fi); ba=box(P,(0,-2.02,0),(1.38,.12,.95),.05); D=np.minimum(D,ba); C=strati(P,V(.46,.22,.10)); C[ba<=D+1e-9]=V(.30,.13,.07); e=(fi<.07)&(Z>-.3); C[e]=V(.95,.90,.72); C[e&(np.abs(X)<.16)&(np.abs((Y*4.2)%1-.5)<.16)]=V(.10,.08,.06); C[e&(np.abs(np.abs(X)-.24)<.03)]=V(.8,.2,.1); salva('metronomo',P,D,paint(C),h,np.full(X.shape,6.))
    P=grid((-.45,-.3,-.25),(.45,3.5,.25),h*.8); X,Y,Z=P; a=np.maximum(np.hypot(X,Z)-.065,np.abs(Y-1.6)-1.7); pe=np.maximum(np.maximum(np.abs(X)-.36+.10*(Y-2.3),np.abs(Y-2.3)-.28),np.abs(Z)-.17); D=np.minimum(a,pe); C=strati(P,CRO); K=np.full(X.shape,6.); C[pe<=D+1e-9]=V(1,.30,.08); salva('pendolo',P,D,paint(C),h*.8,K)
def carrello():
    h=.045; P=grid((-1.0,-.65,-1.0),(1.0,.85,1.0),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; b=box(P,(0,.05,0),(.72,.42,.82),.16); b=np.maximum(b,-box(P,(0,.45,0),(.58,.50,.66),.08)); mu=np.minimum(ell(P,(0,.0,-.80),(.66,.34,.22)),9); ru=np.minimum(cyl(A,(.66,-.42,.5),.20,.09,0),cyl(A,(.66,-.42,-.5),.20,.09,0)); D=np.minimum.reduce([b,mu,ru]); C=strati(P,V(.95,.16,.08)); C[np.abs(Y-.05)<.09]=LIM; C[(Z>.7)&(np.hypot(np.abs(X)-.48,Y-.05)<.13)]=V(1,.85,.2); C[ru<=D+1e-9]=NER*2; C[(np.abs(X)<.58)&(np.abs(Z)<.66)&(Y>-.05)]=V(.12,.12,.15); salva('carrello',P,D,paint(C),h,np.full(X.shape,6.))
def cassa_():
    h=.055; P=grid((-1.8,-1.5,-1.4),(1.8,1.4,1.5),h); X,Y,Z=P; b=box(P,(0,-.95,-.05),(1.62,.42,1.15),.10); in_=Z*.62+Y-.30; t=smax(box(P,(0,-.05,-.25),(1.40,.75,.90),.12),in_,.06); sc=box(P,(0,.72,-.70),(1.12,.34,.22),.08); D=np.minimum.reduce([b,t,sc]); ta=np.full(X.shape,9.); 
    C=strati(P,V(.16,.19,.24)); K=np.full(X.shape,6.)
    for i in range(5):
        for j in range(3):
            z=.52-j*.34; y=.30-.62*z+.03; q=box(P,((i-2)*.46,y,z),(.16,.07,.11),.03); ta=np.minimum(ta,q); e=(q<=.01); C[e]=V(1,.30,.10) if i==4 else LIM*.9 if (i+j)%3==0 else V(.9,.9,.92)
    D=np.minimum(D,ta); C[(b<=D+1e-9)&(np.abs(Y+.52)<.06)]=CRO; C[(b<=D+1e-9)&(Z>1)&(np.abs(X)<.35)&(np.abs(Y+.90)<.06)]=CRO; C[(sc<=D+1e-9)]=NER*1.5
    G={'-':['...','...','###','...','...'],'Z':['###','..#','.#.','#..','###']}
    for k,l in enumerate('-ZZZ'):
        for j,row in enumerate(G[l]):
            for i,c in enumerate(row):
                if c=='#': e=(Z>-.56)&(Y>.35)&(np.abs(X-((k-1.5)*.50+(i-1)*.115))<.06)&(np.abs(Y-(.74+(2-j)*.10))<.052)&(sc<=D+.02); C[e]=V(1,.22,.10); K[e]=7
    salva('cassa',P,D,paint(C),h,K)
def zaino():
    h=.05; P=grid((-1.1,-1.25,-.85),(1.1,1.45,.95),h); X,Y,Z=P; A=[np.abs(X),Y,Z]; b=box(P,(0,0,0),(.78,1.0,.42),.34); ta=box(P,(0,-.42,.45),(.56,.42,.22),.15); m=np.sqrt((np.hypot(X,Y-1.02)-.20)**2+(Z+.1)**2)-.06; la=box(A,(.84,-.45,0),(.12,.38,.25),.08); D=np.minimum.reduce([smin(b,ta,.04),m,la]); C=strati(P,V(.10,.55,.78)); C[ta<=D+.03]=V(.98,.50,.12); C[(np.abs(Y-.42)<.045)&(Z>0)]=V(.9,.9,.5); C[(np.abs(Y+.16)<.035)&(Z>.4)]=V(.9,.9,.5); C[m<=D+1e-9]=NER*2; C[(np.hypot(X+.36,Y-.72)<.13)&(Z>0)]=LIM; salva('zaino',P,D,paint(C),h,np.zeros(X.shape))
if __name__=='__main__': avvia(__file__,dict(viso=volto,bocca=K_.bocca,giacca=giacca,lattina=lattina,zolletta=zolletta,bilancia=bilancia,spina=spina,pentola=pentola,metronomo=metronomo,carrello=carrello,cassa=cassa_,zaino=zaino))
