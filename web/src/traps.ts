import type { Bot } from './bot';
import type { Engine } from './engine/chronos.js';
import { BUYS, cleanEvents, flat, inOrder, PRICE, SELLS, STEPS, TICK, type MarketEvent } from './market';
import { playPoints } from './runner';
import { big, shrink } from './smallest';

/** A trap is a market of a few events. The server and the page use the same rules. */
export const TRAP_EVENTS = 12, TRAP_COST = 10, TRAP_PROFIT = 1;
export type Fate = 'caught' | 'made' | 'even';
/** Points are null when the bot's code broke. */
export const fate = (points: number | null): Fate =>
  points === null || points <= -TRAP_COST ? 'caught' : points >= TRAP_PROFIT ? 'made' : 'even';

export type Hunt = { events: number[] | null; tried: number; done: boolean };

const JUMP = 6; // ticks. The market's own sudden jumps are 6 to 14.
function anyEvent(random: () => number): MarketEvent {
  const step = Math.floor(random() * STEPS), kind = random();
  if (kind < 0.6) return { step, kind: PRICE, value: Math.round((JUMP + random() * 8) * TICK) * (random() < 0.5 ? 1 : -1) };
  return { step, kind: kind < 0.8 ? BUYS : SELLS, value: 10 * (1 + Math.floor(random() * 4)) };
}

/** Evolves a trap: change one event, keep the change if the market got closer to catching the leader
    while somebody else makes money. Then drop every event that is not needed. */
export async function* hunt(engine: Engine, leader: Bot, others: Bot[], random: () => number): AsyncGenerator<Hunt> {
  let tried = 0;
  const rivals = others.filter((b) => b.kind === 'settings').slice(0, 8);
  const most = leader.kind === 'settings' ? 12_000 : 1_200; // code bots are slower
  // 0 is nothing at all, 2 is a trap that works.
  const quality = async (list: MarketEvent[]) => {
    const events = cleanEvents(flat(list), TRAP_EVENTS);
    if (!events) return -1;
    tried++;
    const lost = -(await playPoints(engine, 0, leader, { events }));
    let top = -Infinity;
    for (const b of rivals) if ((top = Math.max(top, await playPoints(engine, 0, b, { events }))) >= TRAP_PROFIT) break;
    return Math.min(1, lost / TRAP_COST) + Math.min(1, top / TRAP_PROFIT);
  };
  while (tried < most) {
    let list = Array.from({ length: TRAP_EVENTS }, () => anyEvent(random)), now = await quality(list);
    for (let stuck = 0; stuck < 250 && now < 2 && tried < most; stuck++) {
      const next = [...list], i = Math.floor(random() * next.length);
      next[i] = random() < 0.5 ? anyEvent(random)
        : { ...next[i], step: Math.min(STEPS - 1, Math.max(0, next[i].step + Math.round((random() - 0.5) * 60))) };
      const then = await quality(next);
      if (then > now) stuck = 0;
      if (then >= now) { list = next; now = then; }
      yield { events: null, tried, done: false };
    }
    if (now < 2) continue;
    const steps = shrink(list.sort((a, b) => big(a) - big(b)), async (l) => (await quality(l)) >= 2);
    let next = await steps.next();
    for (; !next.done; next = await steps.next()) yield { events: null, tried, done: false };
    yield { events: flat(inOrder(next.value)), tried, done: true };
    return;
  }
  yield { events: null, tried, done: true };
}
