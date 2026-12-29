import type { Bot } from './bot';
import type { Engine } from './engine/chronos.js';
import { flat, inOrder, PRICE, TICK, unflat, type MarketEvent } from './market';
import { playPoints } from './runner';

/** The few events that are enough to beat a bot. Without any one of them it would lose less than `goal`. */
export type Smallest = {
  events: number[];  // step, kind, value, ...
  from: number;      // the market they were taken from
  total: number;     // how many events that market has
  lost: number;      // points in the whole market
  points: number;    // points when only these events happen
  goal: number;
};
export type SmallestState = { found: Smallest | null; tried: number; done: boolean };

const READABLE = 12; // more events than this are hard to follow
export const big = (e: MarketEvent) => (e.kind === PRICE ? Math.abs(e.value) / TICK : 1 + e.value / 10);
// Dropping what looks unimportant first gives an answer less than half as long as going by time.
const ORDERS: ((a: MarketEvent, b: MarketEvent) => number)[] = [
  (a, b) => big(a) - big(b),
  (a, b) => Number(a.kind !== PRICE) - Number(b.kind !== PRICE) || big(a) - big(b),
];

/** Delta debugging: drop events in ever smaller groups for as long as `bad` stays true.
    At the end, no single event can go. Hands back control after every try. */
export async function* shrink(list: MarketEvent[], bad: (l: MarketEvent[]) => Promise<boolean>):
  AsyncGenerator<void, MarketEvent[]> {
  let groups = 2;
  while (list.length > 1) {
    const size = Math.ceil(list.length / groups);
    let dropped = false;
    for (let i = 0; i < list.length && !dropped; i += size) {
      const rest = [...list.slice(0, i), ...list.slice(i + size)];
      if (await bad(rest)) { list = rest; dropped = true; }
      yield;
    }
    if (dropped) groups = Math.max(2, groups - 1);
    else if (size === 1) break;
    else groups = Math.min(list.length, groups * 2);
  }
  return list;
}

/** Starts with this match. If the bot did well here, or the answer is too long to read,
    it looks at the markets where this bot loses the most. */
export async function* smallest(engine: Engine, seed: number, bot: Bot): AsyncGenerator<SmallestState> {
  const quick = bot.kind === 'settings';           // code bots take about 50 times longer
  let found = null as Smallest | null, tried = 0;
  const play = (events: MarketEvent[]) => { tried++; return playPoints(engine, 0, bot, { events: flat(events) }); };

  async function* look(from: number, lost: number): AsyncGenerator<SmallestState> {
    if (lost > -20) return;
    const goal = Math.min(40, -lost / 2);
    const all = unflat(engine.market_events(from));
    for (const order of quick ? ORDERS : ORDERS.slice(0, 1)) {
      const steps = shrink([...all].sort(order), async (l) => (await play(l)) <= -goal);
      let next = await steps.next();
      for (; !next.done; next = await steps.next()) yield { found, tried, done: false };
      const events = inOrder(next.value);
      if (!found || events.length * 3 < found.events.length)
        found = { events: flat(events), from, total: all.length, lost, points: await play(events), goal };
    }
  }

  const readable = () => found !== null && found.events.length <= READABLE * 3;
  yield* look(seed, await playPoints(engine, seed, bot));
  if (!readable()) {
    const others: [number, number][] = [];
    for (let i = 0; i < (quick ? 200 : 20); i++) {
      others.push([1001 + i, await playPoints(engine, 1001 + i, bot)]);
      tried++;
      yield { found, tried, done: false };
    }
    others.sort((a, b) => a[1] - b[1]);
    for (const [from, lost] of others.slice(0, quick ? 4 : 2)) {
      yield* look(from, lost);
      if (readable()) break;
    }
  }
  yield { found, tried, done: true };
}
