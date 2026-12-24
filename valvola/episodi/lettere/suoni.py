from suono import *
def silenzi(w,sc): return [(w(0,'ramarro')-.05,w(1,'due')+.35),(w(2,'mai')-.05,w(3,'Prima')),(w(4,'scontrino',1),w(5,'trucco')-.1)]
def fx(p,w,sc):
    p(whoosh(.35),.05,.4); a=w(0,'avvocato'); p(clank(),a+.03,.9); p(boom(.35),a+.03,.5); p(clank(),a+.3,.5)
    q=w(0,'chiedi'); p(whistle(1500,420,.42),q,.3); p(boom(.6),q+.42,.8); p(boing(90,.5),q+.45,.35)
    r=w(0,'ramarro'); [p(passo(),r-.1+i*.055,.7) for i in range(7)]
    p(boing(70,.8),w(1,'due'),.6); p(pop(400),w(1,'due'),.6)
    for i,x in enumerate((w(1,'una'),w(1,'due',1),w(1,'tre'))): p(whistle(500+150*i,900+200*i,.24),x-.26,.22); p(block(500+140*i),x,.8); p(ding(72+4*i,.8),x+.01,.55)
    p(clank(),w(1,'tre')+.5,.4)
    m=w(2,'mai'); p(ding(84,.5),w(2,'parola')+.2,.35); p(whoosh(.4),m-.2,1.1); p(boom(.5),m+.14,.7); [p(pop(500+90*i),w(2,'vista')+i*.12,.5) for i in range(3)]
    p(whoosh(.5),w(3,'frase')-.15,.5); f=w(3,'affettatrice'); z=[w(3,'Zac'),w(3,'Zac',1)]; p(fizz(z[1]+.5-f),f-.1,.45)
    for x in z: p(clank(),x,1.1); p(whoosh(.22),x-.12,1); p(brush(.2),x,.8)
    n=w(3,'numero'); [p(pop(500+150*i),n+.1*i,.7) or p(ding(76+5*i,.4),n+.1*i,.35) for i in range(3)]
    s=w(4,'scontrino'); p(ding(91,.6),s-.12,.6); p(clank(),s-.1,.6); p(carta(.55),s,.8); p(boing(140,.4),w(4,'prova'),.4); [p(pop(380+50*i),w(4,'uvette')+i*.05,.45) for i in range(8)]; p(boing(65,.9),w(4,'scontrino',1)+.1,.55)
    k=w(5,'trucco'); p(ding(84,.8),k,.6); p(ding(91,.8),k+.08,.5); g=w(5,'lettera'); st=max(.15,(w(5,'Adesso')-g-.1)/7)
    for i in range(7): p(passo(),g+i*st,1.1); p(brush(.05),g+i*st+.05,.4)
    p(boing(180,.5),w(5,'vede'),.45); c=w(5,'conta'); [p(ding(76+4*i,.7),c+.16*i,.6) for i in range(3)]
    p(ding(79,.6),w(6,'stasera'),.4); p(pop(500),w(6,'scrivimi'),.6); [p(goccia_s(700+120*i),w(6,'risponde')+.2+i*.16,.45) for i in range(3)]
