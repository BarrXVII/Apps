from suono import *
def silenzi(w,sc): return [(w(0,'risponde')-.05,w(1,'Allora')+.1),(w(1,'Scusa')-.15,w(2,'novita')-.1),(w(6,'carta')+.35,w(6,'no'))]
def fx(p,w,sc):
    u=w(0,'Undici'); [p(whistle(a,a*.98,.2),u+i*.24,.28) for i,a in enumerate((880,700))]; [p(goccia_s(850+80*(i%2)),.3+i*.55,.45) for i in range(4)]
    x=w(0,'perde'); p(whoosh(.5),x-.08,1.2); p(fizz(min(3.,sc[1]-x)),x,.75); p(squillo(.8),w(0,'idraulico')+.15,.35); p(squillo(.55),w(0,'risponde')+.1,.55)
    p(fizz(1.4),sc[1],.35); p(whoosh(.3),w(1,'telefono')-.15,.6); p(pop(560),w(1,'vedere')-.05,.7); p(ding(88,.5),w(1,'vedere')+.1,.4); c=w(1,'chiudi'); p(ding(80,.3),c,.4); p(clank(),w(1,'valvola'),.7); p(boing(80,.7),w(1,'Scusa')-.05,.6)
    p(ding(84,1.2),w(2,'novita')-.1,.4); p(boom(.4),w(2,'dicembre'),.6); p(carta(.3),w(2,'dicembre')-.1,.7); p(whoosh(.4),w(2,'tu',0)-.1,.6); p(gong(1.4),w(2,'guarda'),.5); p(whoosh(.5),w(2,'guarda')-.1,.8); [p(whistle(1000,1000,.08),w(2,'diretta')+i*.16,.4) for i in range(2)]
    g=w(3,'giapponese'); p(gong(1.),g-.05,.6); [p(carta(.12),g+i*.09,.6) for i in range(3)]; a=w(3,'pianta'); p(whoosh(.4),a-.32,1); m=w(3,'morendo'); p(whistle(900,300,.6),a+.1,.22); p(whistle(400,1100,.4),m+.35,.25); p(fizz(.8),m+.3,.4)
    b=w(3,'mobile'); p(whoosh(.4),b-.32,1); v=w(3,'viti'); [p(clank(),v+.25+i*.12,.45) for i in range(3)]; p(boing(110,.5),w(3,'avanzate'),.5)
    v=w(4,'video'); f=w(4,'foto'); [p(passo(),v+i*.065,.55) for i in range(int((f-v)/.065))]; [p(clank(),f+i*.09,.4) or p(pop(420+70*i),f+i*.09,.5) for i in range(4)]; n=w(4,'numeri'); [p(block(500+120*i),n+i*.08,.6) or p(ding(76+3*i,.4),n+i*.08,.35) for i in range(4)]
    a=w(5,'paghi'); [p(ding(90+i%2*3,.3),a+.02+i*.1,.55) for i in range(4)]; p(clank(),a,.6); p(whoosh(.4),w(5,'Gemini')-.3,.8); g=w(5,'gratis'); [p(ding(q,.8),g+i*.06,.45) for i,q in enumerate((72,76,79,84))]; p(boom(.4),g,.6)
    p(whoosh(.35),w(6,'inquadri')-.15,.5); p(gong(.9),w(6,'vede'),.45); p(ding(84,.6),w(6,'si'),.6); p(ding(88,.6),w(6,'si')+.08,.5); p(pop(400),w(6,'carta')-.1,.6); n=w(6,'no'); p(boom(.6),n,1.1); p(whoosh(.2),n-.12,1.1); p(boing(70,.8),n+.05,.5)
