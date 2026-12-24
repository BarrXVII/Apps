"""Curiosita': perche' l'IA inciampa quando conta le lettere."""
import os,sys; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H+'/../..')
LINES=[
(0,"Quante *erre* ci sono in *ramarro*?","Quante erre ci sono in ramarro?",.5),
(0,"Tre! Eppure certe IA rispondono: *due*.","Tre! Eppure, certe intelligenze artificiali rispondono: due.",.7),
(1,"Scrive poesie... e *inciampa* sull'alfabeto?","Scrive poesie, e inciampa sull'alfabeto?",.6),
(2,"Il sospettato numero uno? *L'affettatrice*!","Il sospettato numero uno? L'affettatrice!",.5),
(2,"L'IA non legge le lettere: *affetta* le parole,","L'intelligenza artificiale non legge le lettere: affetta le parole,",.2),
(2,"e ogni fetta diventa *un numero*.","e ogni fetta diventa un numero.",.7),
(3,"Contare le erre, per lei,","Contare le erre, per lei,",.1),
(3,"è come contare le uvette *dallo scontrino*!","è come contare le uvette, dallo scontrino!",.8),
(4,"Il trucco? Falle scrivere *una lettera per volta*.","Il trucco? Falle scrivere una lettera per volta.",.5),
(4,"E i conti *tornano*!","E i conti tornano!",.8),
(5,"I modelli nuovi sbagliano *meno*.","I modelli nuovi sbagliano meno.",.35),
(5,"Ma io, *un controllino*, lo farei.","Ma io, un controllino, lo farei.",.7),
]
if __name__=='__main__':
    from suono import *
    def ev(ls,sc): return dict(tre=ls(0)[1]['a'],due=ls(0)[1]['b']-.4,cade=ls(1)[0]['a']+1.3,mostra=ls(2)[0]['b']-.85,affetta=ls(2)[1]['a']+.4,num=ls(2)[2]['a']+.5,scontrino=ls(3)[1]['b']-1.0,una=ls(4)[0]['a']+.9,torna=ls(4)[1]['a']+.35,lente=ls(5)[1]['a']+.3)
    def fx(p,ls,e,sc):
        for k in range(3): p(ding(76+4*k,.5),e['tre']+k*.13,.5)
        p(boing(90,.7),e['due'],.7)
        p(whistle(1500,300,.5),e['cade'],.35); p(boom(.6),e['cade']+.5,.7); p(cymb(.6),e['cade']+.5,.4)
        p(clank(),e['mostra'],1); p(cymb(.8),e['mostra'],.4)
        for k in range(3): p(whoosh(.25),e['affetta']+k*.75,.9); p(clank(),e['affetta']+.2+k*.75,.8)
        for k in range(3): p(pop(500+k*150),e['num']+k*.18,.8); p(ding(72+5*k,.4),e['num']+k*.18,.35)
        for k in range(7): p(brush(.12),e['scontrino']+k*.09,.7)
        p(boing(120,.6),e['scontrino']+.65,.4)
        for k in range(7): p(pop(420+k*60),e['una']+k*.26,.7)
        p(cymb(),e['torna'],.6); [p(ding(76+(k*5)%17,.5),e['torna']+k*.07,.45) for k in range(9)]
        p(boing(170,.4),ls(5)[0]['a']+.2,.3); p(pop(600),e['lente'],.8)
    episodio(H,LINES,ev,fx,SWING_ACCORDI,SWING)
