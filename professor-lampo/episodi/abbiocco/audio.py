"""L'abbiocco di Natale. Musica: Good King Wenceslas (melodia del 1582, pubblico dominio), suonata da suono.py"""
import os,sys; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H+'/../..')
LINES=[
(0,"Pranzo di Natale: antipasti, lasagne, *arrosto*.","Pranzo di Natale: antipasti, lasagne, arrosto.",.4),
(0,"E la nonna dice: *hai mangiato poco*!","E la nonna dice: hai mangiato poco!",.8),
(1,"Nella pancia arriva una *montagna di cibo*.","Nella pancia arriva una montagna di cibo.",.35),
(1,"E il corpo passa in modalità *digestione*.","E il corpo passa in modalità digestione.",.7),
(2,"Gli zuccheri nel sangue *salgono*,","Gli zuccheri nel sangue salgono,",.2),
(2,"e possono frenare le cellule che ci tengono *svegli*.","e possono frenare le cellule che ci tengono svegli.",.8),
(3,"Aggiungi *il vino*,","Aggiungi il vino,",.3),
(3,"e il calo naturale del *primo pomeriggio*.","e il calo naturale del primo pomeriggio.",.7),
(4,"Risultato? L'*abbiocco*!","Risultato? L'abbiocco!",1.),
(5,"Il rimedio? Una bella *passeggiata*.","Il rimedio? Una bella passeggiata.",.5),
(5,"Dopo il *panettone*, però.","Dopo il panettone, però.",.8),
(6,"*Buon Natale* dal Professor Lampo!","Buon Natale, dal professor Lampo!",.5),
]
if __name__=='__main__':
    from suono import *
    G,D,C=(43,'M'),(50,'7'),(48,'M'); q=lambda *m:[(x,2) for x in m]
    mel=[q(67,67,67,69),q(67,67)+[(62,4)],q(64,62,64,66),[(67,4),(67,4)]]*2+[q(74,72,71,69),q(71,69)+[(67,4)],q(64,62,64,66),[(67,4),(67,4)],q(62,62,64,66),q(67,67)+[(69,4)],q(74,72,71,69),[(67,8)]]
    ch=[G,G,C,G]*2+[G,G,C,G,D,D,D,G]
    def ev(ls,sc): return dict(nonna=ls(0)[1]['a']+.9,leva=ls(1)[1]['b']-.6,sonno=ls(2)[1]['b']-.7,calo=ls(3)[1]['a']+.5,bum=ls(4)[0]['b']-.6,torna=ls(5)[1]['a']-.1)
    def fx(p,ls,e,sc):
        for k in range(3): p(clank(),ls(0)[0]['a']+1.0+k*.75,.5); p(pop(400+90*k),ls(0)[0]['a']+1.0+k*.75,.5)
        p(boom(.5),e['nonna'],.6); p(boing(140,.6),e['nonna'],.4)
        [p(gulp(),ls(1)[0]['a']+.4+k*.4,.7) for k in range(5)]; p(clank(),e['leva'],1); p(ding(64,1),e['leva']+.05,.6)
        p(whistle(300,1300,1.3),ls(2)[0]['a']+.4,.3); [p(whistle(700-60*k,200,.5),e['sonno']-.9+k*.35,.25) for k in range(4)]
        [p(gulp(),ls(3)[0]['a']+.3+k*.25,.6) for k in range(3)]; p(whistle(1100,150,1.6),e['calo'],.35)
        p(boom(.9),e['bum'],1); p(cymb(),e['bum'],.5); [p(whistle(160,320,.7),e['bum']+.5+k*1.0,.35) for k in range(2)]
        [p(block(500 if k%2 else 650),ls(5)[0]['a']+.7+k*.25,.4) for k in range(7)]; p(whoosh(.4),e['torna'],.8); p(boing(170,.6),e['torna']+.2,.4)
        [p(ding(72+(k*4)%24,.6),ls(6)[0]['a']+.1+k*.09,.35) for k in range(10)]; p(cymb(.9),ls(6)[0]['a']+.1,.4)
    episodio(H,LINES,ev,fx,ch,mel,BPM=152)
