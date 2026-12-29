import type { Bot } from './bot';
import type { Engine } from './engine/chronos.js';
import { STEPS } from './market';
import { playMatch, playPoints } from './runner';

/** What a moment, or a rival, really did to your result: the match is played again without it. */
export type Causes = {
  /** One number for every WIDTH steps: your result minus your result without your orders in those steps. */
  moments: number[];
  /** The stretch of up to 30 steps that cost you the most. `curve` is the race without your orders there. */
  worst: { from: number; to: number; cost: number; points: number; curve: number[]; ledToWorst: boolean } | null;
  /** Your result minus your result when this rival never shows up. */
  rivals: { name: string; effect: number }[];
  done: boolean;
};
export const WIDTH = 10;

export async function* causes(engine: Engine, seed: number, bot: Bot, events?: number[]): AsyncGenerator<Causes> {
  const quick = bot.kind === 'settings';
  const now = await playMatch(engine, seed, bot, { events });
  const mine = now.points[0];
  const state: Causes = { moments: [], worst: null, rivals: [], done: false };
  const effect = async (seat: number, from: number, to: number) =>
    mine - await playPoints(engine, seed, bot, { events, out: [seat, from, to] });

  for (let seat = 2; seat <= now.names.length; seat++)
    state.rivals.push({ name: now.names[seat - 1], effect: await effect(seat, 0, STEPS) });
  state.rivals.sort((a, b) => a.effect - b.effect);
  yield state;
  for (let from = 0; from < STEPS; from += WIDTH) {
    state.moments.push(await effect(1, from, from + WIDTH));
    yield state;
  }
  // Look more closely around the most expensive stretch.
  const about = state.moments.indexOf(Math.min(...state.moments)) * WIDTH;
  let best = { from: about, to: about + WIDTH, cost: -state.moments[about / WIDTH] };
  for (let from = Math.max(0, about - 20); from <= Math.min(STEPS - 1, about + WIDTH); from += quick ? 1 : 5)
    for (const length of quick ? [3, 5, 10, 15, 20, 30] : [10, 20, 30]) {
      const to = Math.min(STEPS, from + length), cost = -(await effect(1, from, to));
      if (cost > best.cost + 0.5 || (cost > best.cost - 0.5 && to - from < best.to - best.from)) best = { from, to, cost };
      yield state;
    }
  if (best.cost >= 5) {
    const other = await playMatch(engine, seed, bot, { events, out: [1, best.from, best.to] });
    const at = now.worst.step, change = (c: number[]) => (at ? c[at] - c[at - 1] : 0);
    state.worst = { ...best, points: other.points[0], curve: other.curves[0],
      // The worst step came later, and is at most half as bad without those orders.
      ledToWorst: at > best.to && now.worst.cost < -5 && change(other.curves[0]) > now.worst.cost / 2 };
  }
  state.done = true;
  yield state;
}
