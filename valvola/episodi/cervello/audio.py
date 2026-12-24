"""Confronto: cervello contro IA, sul ring.
Conti: GPT-3 1.287 MWh di addestramento (Patterson 2021) / 20 W = circa 7.300 anni.
300 miliardi di token (articolo GPT-3), circa 225 miliardi di parole, a 250 parole al minuto senza pause = circa 1.700 anni."""
import os,sys; H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H+'/../..')
LINES=[
(0,"Stasera, sul ring: *cervello*... contro *IA*!","Stasera, sul ring: cervello, contro intelligenza artificiale!",.7),
(1,"Primo round: *la fame*.","Primo round: la fame.",.3),
(1,"Al cervello bastano *venti watt*: una lampadina.","Al cervello bastano venti watt: una lampadina.",.45),
(1,"Con l'energia servita per addestrare *GPT-3*,","Con l'energia servita per addestrare GPT tre,",.15),
(1,"andrebbe avanti *settemila anni*!","andrebbe avanti settemila anni!",.8),
(2,"Secondo round: *la lettura*.","Secondo round: la lettura.",.3),
(2,"Per leggere quello che ha letto lei,","Per leggere quello che ha letto lei,",.15),
(2,"tu ci metteresti *più di mille anni*!","tu ci metteresti più di mille anni!",.8),
(3,"Terzo round: *imparare*.","Terzo round: imparare.",.3),
(3,"A un bimbo basta *qualche gatto*. A lei, *montagne*!","A un bimbo basta qualche gatto. A lei, montagne!",.8),
(4,"Verdetto? *Pareggio*! Ma in squadra, *imbattibili*.","Verdetto? Pareggio! Ma in squadra, sono imbattibili.",.5),
(4,"E tu, *per chi tifi*?","E tu, per chi tifi?",.7),
]
if __name__=='__main__':
    from suono import *
    def gong(d=1.5):
        t=T(d); return sum(np.sin(2*np.pi*q*t)*np.exp(-t*(2.5+i)) for i,q in enumerate((523,1310,2090,2870)))*.4
    def ev(ls,sc): return dict(entra=ls(0)[0]['a']+1.0,entra2=ls(0)[0]['b']-1.2,watt=ls(1)[1]['a']+.9,mangia=ls(1)[2]['a']+.2,anni=ls(1)[3]['b']-.95,libri=ls(2)[1]['a'],vecchio=ls(2)[2]['b']-.9,gatto=ls(3)[1]['a']+.7,monte=ls(3)[1]['b']-.65,pari=ls(4)[0]['a']+.75,squadra=ls(4)[0]['b']-.9)
    def fx(p,ls,e,sc):
        for s in (1,2,3): p(gong(),sc[s]+.12,.7)
        p(gong(),.5,.7); p(cymb(.8),e['entra'],.5); p(boing(130,.5),e['entra'],.4); p(cymb(.8),e['entra2'],.5); p(clank(),e['entra2'],.7)
        p(ding(84,.8),e['watt'],.6)
        for k in range(7): p(gulp(),e['mangia']+k*.3,.6)
        p(boom(.7),e['anni'],.8); p(cymb(),e['anni'],.5)
        for k in range(9): p(whoosh(.16),e['libri']+k*.2,.5); p(brush(.05),e['libri']+k*.2,.6)
        p(whistle(1200,300,.7),e['vecchio']-.1,.35); p(boing(70,.7),e['vecchio']+.3,.5)
        p(pop(600),e['gatto'],.8); p(ding(84,.6),e['gatto']+.2,.5)
        p(boom(.9),e['monte'],.9); [p(pop(400+(k*97)%500),e['monte']+k*.06,.4) for k in range(10)]
        p(gong(),e['pari'],.6); p(cymb(),e['squadra'],.7); [p(ding(76+(k*5)%17,.5),e['squadra']+k*.07,.45) for k in range(9)]
        p(boing(170,.4),ls(4)[1]['a']+.3,.4)
    episodio(H,LINES,ev,fx,SWING_ACCORDI,SWING)
