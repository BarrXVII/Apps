"""Il panettone. Musica: Deck the Halls (tradizionale gallese, pubblico dominio), suonata da suono.py"""
import os,sys; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H+'/../..')
LINES=[
(0,"Perché il *panettone* si raffredda","Perché il panettone si raffredda",.02),
(0,"*a testa in giù*?","a testa in giù?",.7),
(1,"Tutto comincia dal *lievito madre*:","Tutto comincia dal lievito madre:",.2),
(1,"milioni di lieviti *affamati*!","milioni di lieviti affamati!",.6),
(2,"Mangiano gli *zuccheri* dell'impasto","Mangiano gli zuccheri dell'impasto,",.15),
(2,"e soffiano *bolle di gas*.","e soffiano bolle di gas.",.6),
(3,"Poi c'è il *glutine*, una rete elastica:","Poi c'è il glutine, una rete elastica:",.2),
(3,"cattura le bolle, e l'impasto *cresce*!","cattura le bolle, e l'impasto cresce!",.6),
(4,"In forno le bolle *si gonfiano* ancora,","In forno le bolle si gonfiano ancora,",.15),
(4,"e la cupola *sale, sale, sale*!","e la cupola sale, sale, sale!",.7),
(5,"Ma appena sfornato è molle, e *può crollare*.","Ma appena sfornato è molle, e può crollare.",.35),
(5,"Così lo appendono *a testa in giù*","Così, lo appendono a testa in giù,",.2),
(5,"per tante ore, finché *si rassoda*.","per tante ore, finché si rassoda.",.8),
(6,"Ed ecco la fetta *alta e soffice*!","Ed ecco la fetta, alta e soffice!",.4),
(6,"*Buon Natale* dal Professor Lampo!","Buon Natale, dal professor Lampo!",.5),
]
if __name__=='__main__':
    from suono import *
    C,F,G=(48,'M'),(41,'M'),(43,'7')
    a=[[(79,3),(77,1),(76,2),(74,2)],[(72,2),(74,2),(76,2),(72,2)],[(74,1),(76,1),(77,1),(74,1),(76,3),(74,1)],[(72,2),(71,2),(72,4)]]
    mel=a+a+[[(74,3),(76,1),(77,2),(74,2)],[(76,3),(77,1),(79,2),(74,2)],[(76,1),(78,1),(79,2),(81,1),(83,1),(84,2)],[(83,2),(81,2),(79,4)]]+a[:2]+[[(81,1)]*4+[(79,3),(77,1)],[(76,2),(74,2),(72,4)]]
    ch=[C,C,G,C]*2+[G,C,C,G]+[C,C,F,C]
    def ev(ls,sc): return dict(zoom=ls(1)[1]['a']-.1,soffia=ls(2)[1]['a']+.2,cresce=ls(3)[1]['b']-1.3,sale=ls(4)[1]['a']+.4,molle=ls(5)[0]['b']-1.0,gira=ls(5)[1]['a']+.45,duro=ls(5)[2]['b']-.5,fetta=ls(6)[0]['a']+.45)
    def fx(p,ls,e,sc):
        p(boing(),.8,.35); p(boing(90,.9),ls(0)[1]['a']+.1,.45); p(whistle(500,900,.35),ls(0)[1]['b'],.3)
        p(pop(300),ls(1)[0]['a']+.3,.7); p(whistle(300,1300,.5),e['zoom'],.3)
        for k in range(7): p(gulp(),e['zoom']+.45+k*.17,.6)
        for k in range(8): p(gulp(),ls(2)[0]['a']+.3+k*.23,.8)
        for k in range(9): p(pop(300+60*(k%5)),e['soffia']+k*.15,.7)
        for k in range(3): p(boing(150+40*k,.4),ls(3)[0]['a']+.5+k*.4,.35)
        p(whistle(250,1400,1.3),e['cresce'],.35); p(ding(84,.8),e['cresce']+1.25,.4)
        p(fizz(1.6),sc[4]+.2,.5)
        for k in range(3): p(whistle(400*(1+.4*k),700*(1+.4*k),.35),e['sale']+k*.42,.35); p(boing(130+40*k,.3),e['sale']+k*.42,.3)
        p(ding(91,1),ls(4)[1]['b']+.1,.6)
        p(whistle(900,160,.9),e['molle'],.4); p(boing(80,.8),e['molle']+.5,.4)
        p(clank(),e['gira'],.6); p(whoosh(.6),e['gira']+.1,1); p(boing(140,.7),e['gira']+.6,.5)
        for k in range(8): p(block(900 if k%2 else 700),ls(5)[2]['a']+k*.18,.4)
        p(clank(),e['duro'],.5); p(ding(88,.8),e['duro'],.5)
        p(pop(350),e['fetta'],1); p(cymb(.9),e['fetta'],.4); [p(ding(76+3*k,.6),e['fetta']+.05+k*.08,.4) for k in range(5)]
        for k in range(8): p(ding(72+(k*4)%24,.6),ls(6)[1]['a']+.1+k*.1,.3)
    episodio(H,LINES,ev,fx,ch,mel)
