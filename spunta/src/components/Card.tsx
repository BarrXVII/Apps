// Carta di un collezionabile.
import { RARITY_LABEL, SET_BY_ID, type Item } from '../lib/catalog';
import type { Rarity } from '../lib/types';

const DOTS: Record<Rarity, number> = { common: 1, uncommon: 2, rare: 3, epic: 4, legendary: 5 };

export function CollectibleCard({ item, owned = true, shiny = false, count, big, onClick }: { item: Item; owned?: boolean; shiny?: boolean; count?: number; big?: boolean; onClick?: () => void }) {
  const set = SET_BY_ID.get(item.set)!;
  const cls = `cc r-${item.rarity} ${owned ? '' : 'locked'} ${shiny ? 'shiny' : ''} ${big ? 'big' : ''}`;
  const body = (
    <div className="in" style={{ background: `linear-gradient(160deg, ${set.colors[0]}, ${set.colors[1]})` }}>
      <div className="rd" aria-hidden>{Array.from({ length: DOTS[item.rarity] }, (_, i) => <i key={i} />)}</div>
      {count !== undefined && count > 1 && <span className="cnt">×{count}</span>}
      <div className="em">{item.emoji}</div>
      <div className="nm">{owned ? item.name : '???'}</div>
    </div>
  );
  const label = owned ? `${item.name}, ${RARITY_LABEL[item.rarity]}${shiny ? ', brillante' : ''}` : `Pezzo ${RARITY_LABEL[item.rarity].toLowerCase()} non ancora trovato`;
  return onClick ? (
    <button className={cls} onClick={onClick} aria-label={label}>{body}</button>
  ) : (
    <div className={cls} aria-label={label}>{body}</div>
  );
}

export function RarityTag({ r }: { r: Rarity }) {
  return <span className={`rar r-${r}`}>{RARITY_LABEL[r]}</span>;
}
