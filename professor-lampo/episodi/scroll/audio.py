"""Ancora un video e dormo. Musica: ragtime originale della serie."""
import os,sys; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H+'/../..')
LINES=[
(0,"Sono le undici: *un video* e dormo.","Sono le undici: un video, e dormo.",.6),
(0,"Sono le tre: *ancora un video*.","Sono le tre: ancora un video.",.6),
(1,"Perché non riesci a *smettere*?","Perché non riesci a smettere?",.3),
(1,"Perché il telefono è una *slot machine*!","Perché il telefono è una slot mascìn!",.7),
(2,"Un video noioso... un altro *noioso*...","Un video noioso. Un altro noioso.",.35),
(2,"e poi uno *bellissimo*!","e poi, uno bellissimo!",.9),
(3,"Non sai mai *quando* arriva il premio.","Non sai mai quando arriva il premio.",.35),
(3,"Così il cervello, a caccia di *dopamina*,","Così il cervello, a caccia di dopamina,",.15),
(3,"continua a *tirare la leva*!","continua a tirare la leva!",.7),
(4,"Il rimedio? Telefono in *un'altra stanza*.","Il rimedio? Telefono in un'altra stanza.",.9),
(5,"Certo... *dopo* questo video.","Certo, dopo questo video.",.5),
(5,"Anzi, *salvalo*: lo riguardi stanotte!","Anzi, salvalo: lo riguardi stanotte!",.7),
]
if __name__=='__main__':
    from suono import *
    def ev(ls,sc): return dict(salto=ls(0)[0]['b']+.05,slot=ls(1)[1]['b']-.75,v2=ls(2)[0]['a']+(ls(2)[0]['b']-ls(2)[0]['a'])*.5,jack=ls(2)[1]['b']-.6,calcio=ls(4)[0]['b']-.75,porta=ls(4)[0]['b']-.1,salva=ls(5)[1]['a']+.45)
    def fx(p,ls,e,sc):
        for k in range(4): p(block(900 if k%2 else 700),.8+k*.3,.35)
        p(whistle(1500,400,.6),e['salto'],.3); [p(block(900 if k%2 else 700),e['salto']+k*.07,.4) for k in range(9)]; p(ding(60,1.2),e['salto']+.65,.6)
        p(boing(100,.7),ls(1)[0]['a']+.2,.35); p(clank(),e['slot'],1); p(cymb(.8),e['slot'],.4); [p(ding(72+(k*5)%24,.3),e['slot']+.1+k*.08,.4) for k in range(9)]
        p(whoosh(.3),ls(2)[0]['a'],.8); p(boing(70,.6),ls(2)[0]['a']+.4,.35); p(whoosh(.3),e['v2'],.8); p(boing(65,.6),e['v2']+.4,.35); p(whoosh(.3),ls(2)[1]['a'],.8)
        p(cymb(),e['jack'],.7); [p(ding(76+(k*7)%20,.4),e['jack']+k*.07,.5) for k in range(16)]
        for k in range(3): p(clank(),sc[3]+.5+k*.75,.5); p(boing(170,.3),sc[3]+.55+k*.75,.3)
        for k in range(6): p(clank(),ls(3)[2]['a']+k*.28,.6); p(ding(80+k*2,.3),ls(3)[2]['a']+.1+k*.28,.35)
        p(boom(.5),e['calcio'],.9); p(whistle(400,1600,.5),e['calcio'],.4); p(clank(),e['porta'],1.1); p(boom(.6),e['porta'],.7)
        for k in range(2): p(ding(90,.2),e['porta']+.4+k*.12,.35)
        p(pop(400),ls(5)[0]['a']+.2,.6); p(pop(600),e['salva'],1); [p(ding(76+4*k,.6),e['salva']+.05+k*.07,.4) for k in range(4)]
    episodio(H,LINES,ev,fx,RAG_ACCORDI,RAG,campanelli=False)
