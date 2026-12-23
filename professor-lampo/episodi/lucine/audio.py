"""Le lucine di Natale. Musica: Jingle Bells (Pierpont, 1857, pubblico dominio), suonata da suono.py"""
import os,sys; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H+'/../..')
LINES=[
(0,"Una sola *lucina rotta*","Una sola lucina rotta,",.1),
(0,"può spegnere *tutto l'albero*. Perché?","può spegnere tutto l'albero. Perché?",.6),
(1,"Nel filo corrono gli *elettroni*,","Nel filo corrono gli elettroni,",.15),
(1,"ma devono fare un *giro completo*.","ma devono fare un giro completo.",.35),
(1,"Solo così la lucina *si accende*!","Solo così, la lucina si accende!",.7),
(2,"Nelle vecchie luci c'è *una strada sola*,","Nelle vecchie luci c'è una strada sola,",.15),
(2,"che passa da *tutte* le lampadine.","che passa da tutte le lampadine.",.35),
(2,"Se una si brucia, la strada *si interrompe*...","Se una si brucia, la strada si interrompe,",.35),
(2,"e si spegne *tutto*!","e si spegne tutto!",.9),
(3,"Il trucco? Dare alla corrente *più strade*.","Il trucco? Dare alla corrente più strade.",.4),
(3,"Una si rompe? Le altre *restano accese*!","Una si rompe? Le altre restano accese!",.8),
(4,"Oggi poi ci sono i *LED*:","Oggi, poi, ci sono i led:",.15),
(4,"scaldano pochissimo","scaldano pochissimo,",.15),
(4,"e consumano fino al *90% in meno*!","e consumano fino al novanta per cento in meno!",.7),
(5,"Prima di dormire, però, *spegnile*!","Prima di dormire, però, spegnile!",.7),
(5,"*Buon Natale* dal Professor Lampo!","Buon Natale, dal professor Lampo!",.5),
]
if __name__=='__main__':
    from suono import *
    C,F,G,D,Dm=(48,'M'),(41,'M'),(43,'7'),(50,'7'),(50,'m')
    ch=[C,C,C,C,F,C,D,G, C,C,C,C,F,C,G,C, C,C,C,F,Dm,G,G,C, C,C,C,F,Dm,G,G,C]
    a=[[(76,2),(76,2),(76,4)],[(76,2),(76,2),(76,4)],[(76,2),(79,2),(72,3),(74,1)],[(76,8)],[(77,2),(77,2),(77,3),(77,1)],[(77,2),(76,2),(76,2),(76,1),(76,1)]]
    v=[(67,2),(76,2),(74,2),(72,2)]; w=[(69,2),(77,2),(76,2),(74,2)]
    mel=a+[[(76,2),(74,2),(74,2),(76,2)],[(74,4),(79,4)]]+a+[[(79,2),(79,2),(77,2),(74,2)],[(72,8)]]+[v,[(67,6),(67,1),(67,1)],v,[(69,8)],w,[(71,8)],[(79,2),(79,2),(77,2),(74,2)],[(76,8)],v,[(67,8)],v,[(69,6),(69,2)],w,[(79,2)]*4,[(81,2),(79,2),(77,2),(74,2)],[(72,4),(79,4)]]
    def ev(ls,sc): return dict(pop=ls(0)[0]['b']-.35,buio=ls(0)[1]['a']+.75,on=ls(1)[2]['b']-.45,rotta=ls(2)[2]['a']+.75,rotta2=ls(3)[1]['a']+.45,timbro=ls(4)[2]['b']-.75,off=ls(5)[0]['b']-.4,riacc=ls(5)[1]['a']+.1)
    def fx(p,ls,e,sc):
        p(boing(),.8,.35); p(pop(700),e['pop'],1); p(zap(.4),e['pop'],.7); p(whistle(1200,180,.9),e['buio'],.35); p(boom(.5),e['buio']+.6,.3)
        for k in range(8): p(block(700+40*k),ls(1)[0]['a']+.2+k*.17,.3)
        p(clank(),e['on'],.9); p(cymb(.9),e['on'],.4); [p(ding(76+4*k,.7),e['on']+.05+k*.07,.4) for k in range(4)]
        for k in range(6): p(ding(72+2*k,.3),ls(2)[1]['a']+.1+k*.2,.25)
        p(zap(.6),e['rotta'],1); p(boom(.7),e['rotta'],.6); p(whistle(900,120,1.),e['rotta']+.2,.35); p(boing(100,.8),ls(2)[3]['b'],.4)
        for k in range(4): p(pop(400+90*k),ls(3)[0]['a']+.6+k*.22,.5)
        p(zap(.4),e['rotta2'],.8); p(pop(300),e['rotta2'],.7); [p(ding(79+k*3,.5),ls(3)[1]['b']-.6+k*.1,.4) for k in range(4)]
        p(pop(500),ls(4)[0]['b']-.4,.7); p(ding(88,.8),ls(4)[0]['b']-.35,.4); p(fizz(.9),ls(4)[1]['a'],.3)
        p(clank(),e['timbro'],1); p(boom(.5),e['timbro'],.6)
        p(clank(),e['off'],.8); p(whistle(800,200,.6),e['off'],.25); p(clank(),e['riacc'],.6); p(cymb(),e['riacc'],.5)
        for k in range(10): p(ding(72+(k*4)%24,.6),e['riacc']+.1+k*.09,.35)
    episodio(H,LINES,ev,fx,ch,mel)
