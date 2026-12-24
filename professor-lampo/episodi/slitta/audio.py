"""La slitta di Babbo Natale. Musica: Up on the Housetop (B. Hanby, 1864, pubblico dominio), suonata da suono.py"""
import os,sys; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H+'/../..')
LINES=[
(0,"Come fa Babbo Natale a consegnare tutto *in una notte*?","Come fa Babbo Natale a consegnare tutto in una notte?",.7),
(1,"Primo trucco: i *fusi orari*.","Primo trucco: i fusi orari.",.35),
(1,"Volando verso ovest, la notte dura *31 ore*!","Volando verso ovest, la notte dura trentuno ore!",.7),
(2,"Mettiamo *200 milioni* di case.","Mettiamo duecento milioni di case.",.35),
(2,"Sono quasi *duemila al secondo*!","Sono quasi duemila al secondo!",.8),
(3,"A quella velocità, l'aria diventa *rovente*.","A quella velocità, l'aria diventa rovente.",.4),
(3,"Ecco perché la renna ha il *naso rosso*!","Ecco perché la renna ha il naso rosso!",.8),
(4,"E in ogni casa, *un biscotto*.","E in ogni casa, un biscotto.",.35),
(4,"Duecento milioni di biscotti: ecco spiegata *la pancia*.","Duecento milioni di biscotti: ecco spiegata la pancia.",.8),
(5,"La fisica dice: *impossibile*.","La fisica dice: impossibile.",.45),
(5,"Lui dice: *già fatto*!","Lui dice: già fatto!",.8),
(6,"*Buon Natale* dal Professor Lampo!","Buon Natale, dal professor Lampo!",.5),
]
if __name__=='__main__':
    from suono import *
    C,F,G=(48,'M'),(41,'M'),(43,'7')
    a=[[(67,2),(67,1),(69,1),(67,2),(64,2)],[(60,2),(64,2),(67,4)]]; b=[(69,2),(69,1),(69,1),(67,2),(64,2)]
    mel=a+[b,[(62,2),(65,2),(67,4)]]+a+[b,[(62,2),(67,2),(60,4)]]+[[(65,2),(65,2),(69,4)],[(67,2),(67,1),(67,1),(64,4)],[(62,2),(62,2),(65,4)],[(64,2),(64,1),(64,1),(60,4)]]+[a[0],[(65,2),(69,2),(72,4)],[(67,2),(67,1),(65,1),(64,2),(65,2)],[(62,2),(67,2),(60,4)]]
    mel=[[(m+5,d) for m,d in x] for x in mel]; up=lambda k:(k[0]+5,k[1])
    ch=[up(k) for k in [C,C,F,G,C,C,F,G,F,C,G,C,C,F,C,G]]
    def ev(ls,sc): return dict(ore=ls(1)[1]['b']-.75,sec=ls(2)[1]['b']-.95,naso=ls(3)[1]['b']-.65,pancia=ls(4)[1]['b']-.6,imp=ls(5)[0]['b']-.6,fatto=ls(5)[1]['b']-.6)
    def fx(p,ls,e,sc):
        p(whistle(500,1300,1.4),.8,.25); [p(bells(.15),.8+k*.12,1.2) for k in range(14)]; p(boing(120,.6),ls(0)[0]['b'],.35)
        [p(block(700 if k%2 else 900),ls(1)[0]['a']+.4+k*.2,.35) for k in range(6)]; p(ding(84,1),e['ore'],.6); p(cymb(.8),e['ore'],.4)
        [p(pop(350+30*k),ls(2)[0]['a']+.3+k*.11,.45) for k in range(12)]; p(boom(.6),e['sec'],.8); p(whoosh(.8),e['sec']-.2,.9); [p(block(800),e['sec']+k*.05,.35) for k in range(16)]
        p(fizz(2.),ls(3)[0]['a']+.4,.5); p(pop(700),e['naso'],1); p(ding(88,1),e['naso']+.03,.6); p(boing(170,.6),e['naso']+.1,.35)
        [p(block(400),ls(4)[0]['b']-.4+k*.12,.6) for k in range(3)]; [p(pop(300+20*k),ls(4)[1]['a']+.1+k*.13,.4) for k in range(10)]; p(boing(70,1),e['pancia'],.6); p(boom(.5),e['pancia'],.5)
        p(clank(),e['imp'],1); p(boom(.6),e['imp'],.7); p(cymb(),e['fatto'],.6); [p(ding(76+4*k,.7),e['fatto']+k*.07,.45) for k in range(5)]
        [p(bells(.2),ls(6)[0]['a']+k*.13,1.2) for k in range(12)]; p(cymb(.9),ls(6)[0]['a']+.1,.4)
    episodio(H,LINES,ev,fx,ch,mel)
