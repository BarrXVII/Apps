"""La burocrazia. Musica: Nell'antro del re della montagna (Grieg, 1875, pubblico dominio), suonata da suono.py"""
import os,sys; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H+'/../..')
LINES=[
(0,"Come funziona la *burocrazia*?","Come funziona la burocrazia?",.3),
(0,"È una macchina *perfetta*.","È una macchina perfetta.",.7),
(1,"Tu chiedi un *certificato*.","Tu chiedi un certificato.",.35),
(1,"Per averlo, serve il *modulo A*.","Per averlo, serve il modulo A.",.6),
(2,"Per il modulo A serve il *modulo B*.","Per il modulo A, serve il modulo B.",.35),
(2,"E per il modulo B...","E per il modulo B,",.45),
(2,"serve il *certificato*!","serve il certificato!",1.2),
(3,"Intanto la marca da bollo *scade*,","Intanto la marca da bollo scade,",.35),
(3,"l'ufficio *chiude* a mezzogiorno,","l'ufficio chiude a mezzogiorno,",.35),
(3,"e lo sportello giusto è *l'altro*.","e lo sportello giusto è l'altro.",.7),
(4,"Per la fisica, il moto perpetuo *non esiste*.","Per la fisica, il moto perpetuo non esiste.",.45),
(4,"Ma la fisica non è mai stata allo *sportello 4*!","Ma la fisica non è mai stata allo sportello quattro!",.8),
(5,"Dopo tre ore, finalmente tocca *a te*!","Dopo tre ore, finalmente, tocca a te!",.45),
(5,"Manca una *fotocopia*. Torni domani.","Manca una fotocopia. Torni domani.",.9),
]
if __name__=='__main__':
    from suono import *
    a=[[(69,1),(71,1),(72,1),(74,1),(76,1),(72,1),(76,2)],[(75,1),(71,1),(75,2),(74,1),(70,1),(74,2)],[(69,1),(71,1),(72,1),(74,1),(76,1),(72,1),(76,1),(81,1)],[(79,1),(76,1),(72,1),(76,1),(79,4)]]
    tr=lambda k:[[(m+k,d) for m,d in b] for b in a]
    A,D,C,F,E=(45,'m'),(50,'m'),(48,'M'),(41,'M'),(40,'7')
    ch=[A,E,A,C,A,E,A,C,D,A,D,F,A,E,A,C]; mel=a+a+tr(5)+a
    def ev(ls,sc): return dict(tum=ls(0)[1]['b']+.05,modA=ls(1)[1]['b']-.55,modB=ls(2)[0]['b']-.5,cert=ls(2)[2]['b']-.6,scade=ls(3)[0]['b']-.4,chiude=ls(3)[1]['a']+.45,cartelli=ls(3)[2]['a']-.12,ruota=ls(4)[1]['a']+.2,quattro=ls(4)[1]['b']-.6,turno=ls(5)[0]['b']-.45,manca=ls(5)[1]['a']+1.05)
    def fx(p,ls,e,sc):
        for k in range(5): p(block(300),.75+k*60/168*2,.7)
        p(boom(.7),e['tum'],.8); p(clank(),e['tum'],.7); p(ding(88,.8),e['tum']+.12,.4)
        [p(ding(76+4*k,.6),ls(1)[0]['a']+.5+k*.08,.35) for k in range(4)]; p(boom(.6),e['modA'],.7); p(boing(110,.6),e['modA'],.4)
        p(boom(.6),e['modB'],.7); p(boing(130,.6),e['modB'],.4); p(boom(.8),e['cert'],.8); p(cymb(),e['cert'],.4); p(whistle(300,1500,1.2),e['cert']+.1,.3)
        p(whistle(900,150,.8),e['scade']-.5,.3); p(boom(.5),e['scade'],.7); p(clank(),e['chiude'],1.1); p(boom(.6),e['chiude'],.7); [p(ding(60,.9),e['chiude']+.15+k*.28,.4) for k in range(3)]
        p(boing(160,.8),e['cartelli']+.3,.4); p(whistle(500,1200,.4),e['cartelli']+.7,.25)
        p(boom(.4),ls(4)[0]['b']-.3,.6)
        for k in range(12): p(block(500 if k%2 else 700),e['ruota']+k*.17,.35)
        p(clank(),e['quattro'],.9); p(cymb(.9),e['quattro'],.4)
        p(ding(84,.6),e['turno'],.6); p(ding(88,.8),e['turno']+.15,.6); p(cymb(.6),e['turno'],.3)
        p(boom(.9),e['manca'],1); p(whistle(1000,120,1.1),e['manca']+.25,.35); p(boing(80,.9),e['manca']+1.1,.4)
    episodio(H,LINES,ev,fx,ch,mel,BPM=150,campanelli=False)
