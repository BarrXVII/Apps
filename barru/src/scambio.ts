// Scambi in due, lato gioco: collega il banco (game/scambi.ts) alla rete, al profilo e alla finestra.
// main.ts lo chiama con pochi agganci, come forgia.ts.
import { Banco, type Offer, type TradeMsg } from './game/scambi';
import type { Profile } from './game/save';
import { saveProfile } from './game/save';
import { offerWords, sospesoWords, tradeAsk, tradeDialog, type TradeUi } from './ui/scambi';
import { playBanco } from './audio';

export interface ScambioHost {
  profile: Profile;
  ui: HTMLElement;
  send(d: TradeMsg): boolean;
  /** collegati in due */
  linked(): boolean;
  host(): boolean;
  peer(): string;
  /** perché adesso non ci si può mettere a scambiare (null: si può) */
  cant(): string | null;
  setModal(on: boolean): void;
  freezeInput(): void;
  /** monete del mondo dentro il profilo */
  flush(): void;
  /** monete entrate (+) o uscite (−) con lo scambio: non vanno contate come raccolte nel mondo */
  coins(delta: number): void;
  toast(text: string, secs?: number, color?: string): void;
  /** scambio riuscito: una pagina di diario */
  done(peer: string, dato: string, ricevuto: string): void;
}

export class Scambio {
  readonly banco: Banco;
  private win: TradeUi | null = null;
  private ask: { kind: 'invito' | 'invitato'; close(): void } | null = null;

  constructor(private h: ScambioHost) {
    this.banco = new Banco({
      p: h.profile,
      save: () => saveProfile(h.profile),
      send: (m) => h.send(m),
      coord: () => h.host(),
      peerName: () => h.peer(),
      flush: () => h.flush(),
      free: () => !h.cant(),
      changed: () => this.sync(),
      done: (dai, prendi, nome) => this.done(dai, prendi, nome),
      say: (t, bad) => h.toast(t, 4, bad ? '#ff8a80' : undefined),
      now: () => performance.now(),
    });
  }

  /** Il tasto «Scambia con l'amico». */
  open() {
    if (!this.h.linked()) return this.h.toast('Si scambia solo giocando in due');
    const why = this.h.cant();
    if (why) return this.h.toast(why);
    this.banco.invite();
  }

  connected() {
    this.banco.connected();
  }
  lost() {
    this.banco.lost();
  }
  on(d: unknown) {
    this.banco.on(d);
  }
  tick() {
    this.banco.tick();
  }

  /** Pacchi che aspettano di sapere com'è andata (per la finestra «Gioca in 2»). */
  sospesi(): string[] {
    return this.banco.sospesi.map(sospesoWords);
  }

  private done(dai: Offer, prendi: Offer, nome: string) {
    this.h.coins(prendi.coins - dai.coins);
    const p = this.h.profile;
    p.stat.scambi = (p.stat.scambi ?? 0) + 1;
    this.h.done(nome, offerWords(dai), offerWords(prendi));
    saveProfile(p);
    if (this.win) this.win.celebrate(dai, prendi);
    else this.h.toast(`Scambio con ${nome || 'l’amico'} concluso${prendi.items.length || prendi.coins ? `: hai ricevuto ${offerWords(prendi)}` : ''}`, 5, '#ffd166');
  }

  /** Le finestre seguono lo stato del banco. */
  private sync() {
    const ph = this.banco.phase;
    const busy = () => {
      this.h.setModal(true);
      this.h.freezeInput();
    };
    if (this.ask && this.ask.kind !== ph) {
      this.ask.close();
      this.ask = null;
      if (ph === 'chiuso') this.h.setModal(false);
    }
    if (ph === 'invito' && !this.ask) {
      busy();
      playBanco('invito');
      this.ask = { kind: 'invito', close: tradeAsk(this.h.ui, { title: 'Scambio', text: `Aspetto la risposta di ${this.h.peer()}…`, no: 'Annulla', onNo: () => this.banco.close() }) };
    } else if (ph === 'invitato' && !this.ask) {
      busy();
      playBanco('invito');
      this.ask = {
        kind: 'invitato',
        close: tradeAsk(this.h.ui, { title: `${this.h.peer()} vuole scambiare`, text: 'Ognuno mette sul banco quello che vuole dare. Si chiude solo se confermate tutti e due.', yes: 'Vediamo', no: 'Non ora', onYes: () => this.banco.accept(), onNo: () => this.banco.refuse() }),
      };
    } else if (ph === 'aperto' && !this.win) {
      busy();
      this.win = tradeDialog(this.h.ui, {
        p: this.h.profile,
        banco: this.banco,
        peer: () => this.h.peer(),
        onClose: () => {
          this.win = null;
          // se nel frattempo è arrivato un altro invito la finestra nuova resta aperta
          if (this.banco.phase === 'chiuso') this.h.setModal(false);
        },
      });
    }
    if (!this.win) return;
    if (ph === 'aperto' || ph === 'chiusura') this.win.update();
    else if (ph === 'chiuso' && !this.party) this.win.close();
  }

  /** la finestra sta festeggiando: si chiude da sola */
  private get party() {
    return !!document.querySelector('.modal.trade.done');
  }
}
