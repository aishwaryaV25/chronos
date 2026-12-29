import type { Result } from '../engine/chronos.js';

export type Waiting = { side: 'buy' | 'sell'; price: number; seat: number; size: number };
export type Trade = { step: number; bought: boolean; size: number; price: number; seat: number };

/** Turns the engine's flat lists into something the page can ask about any step. */
export function readTape(result: Result) {
  const { fair, fills, orders, starts } = result.tape!;
  const steps = fair.length - 1;
  const book = (step: number): Waiting[] => {
    if (step < 1) return [];
    const list: Waiting[] = [];
    for (let i = starts[step - 1], end = starts[step] ?? orders.length; i < end; i += 4)
      list.push({ side: orders[i] ? 'sell' : 'buy', price: orders[i + 1], seat: orders[i + 2], size: orders[i + 3] });
    return list;
  };
  const bid: (number | null)[] = [null], ask: (number | null)[] = [null];
  for (let s = 1; s <= steps; s++) {
    const mine = book(s).filter((o) => o.seat === 1);
    bid.push(mine.find((o) => o.side === 'buy')?.price ?? null);
    ask.push(mine.find((o) => o.side === 'sell')?.price ?? null);
  }
  const trades: Trade[] = [];
  for (let i = 0; i < fills.length; i += 5)
    trades.push({ step: fills[i], bought: fills[i + 1] > 0, size: fills[i + 2], price: fills[i + 3], seat: fills[i + 4] });
  const held = new Array<number>(steps + 1).fill(0);
  for (let s = 1, i = 0; s <= steps; s++) {
    held[s] = held[s - 1];
    for (; i < trades.length && trades[i].step < s; i++) held[s] += trades[i].bought ? trades[i].size : -trades[i].size;
  }
  return { steps, fair, bid, ask, held, trades, book };
}
export type TapeReader = ReturnType<typeof readTape>;
