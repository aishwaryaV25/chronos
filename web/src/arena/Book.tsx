import { SEATS } from './bots';
import type { TapeReader } from './tape';

const REACH = 6;
/** The queue at every price near the fair one. The block closest to the price trades first. */
export function Book({ tape, at }: { tape: TapeReader; at: number }) {
  const orders = tape.book(at), centre = Math.round(tape.fair[at]);
  const rows = Array.from({ length: 2 * REACH + 1 }, (_, i) => centre + REACH - i);
  const far = orders.filter((o) => Math.abs(o.price - centre) > REACH).length;
  const say = orders.map((o) => `${SEATS[o.seat].name} wants to ${o.side} ${o.size} at ${o.price}`).join('. ');
  return (
    <section className="book">
      <h2>Order book</h2>
      <div role="img" aria-label={say || 'The book is empty.'}>
        {rows.map((price) => {
          const here = orders.filter((o) => o.price === price);
          const side = here[0]?.side;
          return (
            <div key={price} className={`level ${side ?? ''} ${price === centre ? 'centre' : ''}`}>
              <span className="price">{price}</span>
              <span className="queue">
                {here.map((o, i) => (
                  <i key={i} style={{ flexBasis: `${Math.min(60, o.size) * 1.15}px`, background: SEATS[o.seat].color }}
                    title={`${SEATS[o.seat].name}: ${o.side} ${o.size}`} />
                ))}
              </span>
              <span className="side">{side === 'sell' ? 'sell' : side === 'buy' ? 'buy' : price === centre ? 'fair' : ''}</span>
            </div>
          );
        })}
      </div>
      <p className="hint">{far ? `${far} more ${far === 1 ? 'order' : 'orders'} further away.` : 'First block in a row trades first.'}</p>
    </section>
  );
}
