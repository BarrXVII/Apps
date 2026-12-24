from suono import *
def silenzi(w,sc): return [(w(3,'Aspetta')-.12,w(3,'Lei')),(w(5,'oggi')-.15,w(5,'acceso'))]
def fx(p,w,sc):
    v=w(0,'venti'); [p(fizz(.08),.2+i*.31,.4) for i in range(3)]; p(clank(),v-.04,.8); p(ding(79,.9),v,.5); p(boing(150,.4),v+.05,.35); p(ding(86,.6),w(0,'lampadina'),.4)
    g=w(1,'GPT'); p(boom(.4),g,.6); q=w(1,'corrente'); a=w(1,'paesino'); p(fizz(max(.4,a-q)),q,.5); p(whistle(1300,300,.5),q,.22); [p(pop(420+45*i),a+.1+i*.05,.4) for i in range(11)]
    r=w(1,'per',1); d=max(.5,w(1,'intero')-r+.4); [p(carta(.1),r-.1+i*d/12,.6) for i in range(12)]
    s=w(2,'settemila'); e=max(.6,w(2,'anni')-s+.5); [p(passo(),s-.3+i*e/16,.5) for i in range(16)]; p(ding(84,.8),s-.3+e,.5); p(gong(1.2),w(2,'piramidi'),.45)
    o=w(2,'oggi'); p(whoosh(.35),o-.15,.8); [p(pop(380+80*i),o+i*.06,.5) for i in range(4)]; [p(ding(76+4*i,.4),w(2,'avanza')+i*.08,.35) for i in range(3)]
    a=w(3,'Aspetta'); p(boom(.4),a,.7); p(whoosh(.35),a-.2,1); l=w(3,'letto'); g=w(3,'giorno'); [p(carta(.13),l+i*.17,.5) for i in range(int((g-l)/.17))]; p(clank(),w(3,'trecento'),.5)
    d=w(3,'dovevi'); [p(carta(.14),g+i*.22,.45) for i in range(int((d-g)/.22))]; x=w(3,'Romani'); [p(ding(n,.35),x-.05+i*.11,.45) for i,n in enumerate((67,67,72))]; p(pop(520),x,.6)
    g=w(4,'gatti'); p(miao(.45,680),g+.12,.55); p(miao(.4,540),g+.42,.4); c=w(4,'capito'); [p(ding(76+4*i,.5),c+i*.09,.5) for i in range(3)]
    m=w(4,'montagne'); p(whoosh(.6),m-.3,.6); [p(pop(300+40*(i%7)),m+.1+i*.045,.22) for i in range(20)]; p(boom(.6),m+.68,.8); p(miao(.5,740),m+.72,.45); p(miao(.5,500),m+.95,.35)
    v=w(5,'vince'); p(pop(500),v-.1,.6); p(pop(620),v+.02,.6); p(whoosh(.7),w(5,'fa')-.8,.7); [p(whistle(2100,2100,.09),w(5,'fa')+i*.15,.2) for i in range(2)]; i=w(5,'insieme'); [p(ding(q,.8),i+k*.05,.45) for k,q in enumerate((72,76,79))]
    p(whoosh(.4),w(5,'tuo')-.3,.7); a=w(5,'acceso'); p(clank(),a-.1,.9); [p(ding(q,1.),a+k*.05,.4) for k,q in enumerate((79,84,88))]
