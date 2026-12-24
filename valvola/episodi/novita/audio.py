"""Funzione nuova: la voce dell'IA che vede dalla fotocamera (ChatGPT, dicembre 2026; Gemini Live)."""
import os,sys; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H+'/../..')
LINES=[
(0,"Una volta, all'IA *si scriveva*.","Una volta, all'intelligenza artificiale si scriveva.",.4),
(0,"Adesso le fai *vedere* le cose!","Adesso, le fai vedere le cose!",.7),
(1,"Accendi la fotocamera, *inquadri*,","Accendi la fotocamera, inquadri,",.2),
(1,"e lei ti risponde *a voce*, in diretta.","e lei ti risponde a voce, in diretta.",.7),
(2,"Il rubinetto perde? *Faglielo vedere*.","Il rubinetto perde? Faglielo vedere.",.5),
(3,"Un menù in giapponese? *Te lo traduce*.","Un menù in giapponese? Te lo traduce.",.7),
(4,"Il video diventa *tante foto*, e ogni foto, *numeri*.","Il video diventa tante foto, e ogni foto, numeri.",.7),
(5,"Su ChatGPT è *per chi paga*.","Su ChatGPT è per chi paga.",.35),
(5,"Su Gemini, invece, c'è *anche gratis*.","Su Gemini, invece, c'è anche gratis.",.7),
(6,"Occhio, però: quello che inquadri, *lo vede*.","Occhio, però: quello che inquadri, lo vede.",.4),
(6,"Quindi: rubinetto, sì. Carta di credito... *no*!","Quindi: rubinetto, sì. Carta di credito, no!",.8),
]
if __name__=='__main__':
    from suono import *
    def ev(ls,sc): return dict(occhi=ls(0)[1]['a']+.75,flash=ls(1)[0]['b']-.45,parla=ls(1)[1]['a'],scoppia=ls(2)[0]['a']+.7,fix=ls(2)[0]['b']-.6,trad=ls(3)[0]['b']-.75,foto=ls(4)[0]['a']+.6,num=ls(4)[0]['b']-.75,paga=ls(5)[0]['b']-.55,gratis=ls(5)[1]['b']-.55,vede=ls(6)[0]['b']-.5,no=ls(6)[1]['a']+(ls(6)[1]['b']-ls(6)[1]['a'])*.47)
    def fx(p,ls,e,sc):
        for k in range(9): p(block(700+(k%3)*150),.8+k*.16,.35)
        p(boing(160,.6),e['occhi'],.5); [p(ding(76+5*k,.5),e['occhi']+k*.09,.45) for k in range(4)]
        p(pop(900),e['flash'],.9); p(clank(),e['flash']+.05,.5)
        for k in range(3): p(pop(500+120*k),e['parla']+.2+k*.3,.4)
        for k in range(4): p(gulp(),sc[2]+.25+k*.22,.5)
        p(fizz(max(.3,e['fix']-e['scoppia'])),e['scoppia'],.8); p(boing(80,.5),e['scoppia'],.5)
        p(clank(),e['fix'],1); p(ding(84,.7),e['fix']+.15,.5)
        p(whoosh(.4),e['trad']-.2,.9); p(ding(79,.7),e['trad'],.5)
        for k in range(6): p(pop(800),e['foto']+k*.24,.5); p(brush(.06),e['foto']+k*.24,.6)
        for k in range(6): p(pop(420+k*70),e['num']+k*.07,.6)
        p(clank(),e['paga'],.8); [p(ding(88,.25),e['paga']+k*.09,.4) for k in range(3)]
        p(cymb(.8),e['gratis'],.5); [p(ding(76+4*k,.5),e['gratis']+k*.07,.45) for k in range(5)]
        p(boing(100,.6),e['vede'],.5); p(boom(.6),e['no'],.8); p(whistle(500,1500,.4),e['no']+.1,.35)
    episodio(H,LINES,ev,fx,SWING_ACCORDI,SWING)
