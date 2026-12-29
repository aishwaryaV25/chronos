import { START, type Bot } from './bot';
import type { Engine, Settings } from './engine/chronos.js';
import { playMatch, playPoints } from './runner';

/** What a bot did over all the markets of a mission. Everything is per match, except `won`. */
export type Numbers = {
  average: number; won: number; worst: number;
  crowd: number; racer: number; moves: number; // where the points came from
  held: number; // shares held or owed, on average over the match
  trap: number; // points in the mission's small market
};
export type Goal = { what: keyof Numbers; value: number };
export type Mission = {
  id: string; skill: string; title: string; story: string[]; goals: Goal[]; hint: string; lesson: string;
  start: Bot;
  /** The settings that can be changed. Missions about code have none. */
  free: (keyof Settings)[];
  first: number; count: number;
  trap?: number[];
};
const set = (s: Partial<Settings>): Bot => ({ kind: 'settings', settings: { ...START, ...s } });
const ALL: (keyof Settings)[] = ['distance', 'push', 'follow', 'size', 'hold_place'];
const USUAL = { first: 7001, count: 100 };

/* The goals come from playing all 2,520 bots that the settings can make. In each mission a few of the bots
   you can build pass, and the one you start with does not. The best of them averages 41.9 points in the
   markets of the last mission, so that one needs code. */
export const MISSIONS: Mission[] = [
  { id: 'gap', skill: 'The spread', title: 'Earn the gap', ...USUAL,
    story: [
      'Your bot offers to buy a little below the fair price and to sell a little above it. Each time ordinary traders take both offers, you keep the gap between them.',
      'This bot asks for a big gap, 5 ticks on each side. (A tick is the smallest step a price can move.) Hardly anyone trades with it, because other bots offer a better price.'],
    goals: [{ what: 'crowd', value: 45 }],
    hint: 'A smaller gap earns less on each trade, but you trade far more often.',
    lesson: 'A smaller gap earned more, because more people traded with you. Now look at the average: your bot still loses money. The next mission shows why.',
    start: set({ distance: 5 }), free: ['distance'] },
  { id: 'holding', skill: 'Inventory', title: 'Stop holding so much', ...USUAL,
    story: [
      'When more people sell than buy, you end up with a pile of shares. Then one fall in the price takes away everything you earned.',
      '“Push” moves both your prices down when you hold shares, so people want to buy them from you. It moves them up when you owe shares.'],
    goals: [{ what: 'held', value: 80 }, { what: 'crowd', value: 45 }],
    hint: 'Raise the push step by step. Too little leaves you with a pile, and too much sells it cheaply.',
    lesson: 'You kept earning the gap with less than half the risk. Traders call the shares you hold your inventory, and controlling it is half of this job.',
    start: set({}), free: ['distance', 'push'] },
  { id: 'luck', skill: 'Luck or skill', title: 'Win when it isn’t luck', ...USUAL,
    story: [
      'This bot makes money in 61 of these 100 markets. If you had only seen one good match, you would think it was great.',
      'One result proves very little. Judge a bot by how often it makes money, over many markets.'],
    goals: [{ what: 'won', value: 80 }],
    hint: 'What ruined the bad markets? Look at your worst one, and think back to the last mission.',
    lesson: 'Your bot now makes money in at least 8 of 10 markets. That is why the league plays 100 hidden markets and never just one.',
    start: set({ push: 1 }), free: ['distance', 'push'] },
  { id: 'size', skill: 'Order size', title: 'Give Racer less to take', ...USUAL,
    story: [
      'Racer is faster than you. When the price jumps, it trades at your old prices before you can move them.',
      'Big orders earn more from ordinary traders. They also leave more on the table for Racer.'],
    goals: [{ what: 'racer', value: -20 }, { what: 'average', value: 18 }],
    hint: 'Very small orders are safe but earn little. Look for the size in between, then set the push again.',
    lesson: 'Every order you leave out there is a free offer to anyone faster than you. Its size is how much you can lose before you react.',
    start: set({ push: 2, size: 60 }), free: ['size', 'push'] },
  { id: 'queue', skill: 'The queue', title: 'Be first in line', ...USUAL,
    story: [
      'At the same price, the order that came first trades first. This bot replaces its orders at every step, so it is always at the back of the line.',
      '“Hold your place” leaves an order alone unless its price is 2 or more ticks wrong.'],
    goals: [{ what: 'average', value: 30 }],
    hint: 'Being first helps most at a price where many people trade.',
    lesson: 'You earned more without a cleverer price, only by keeping your place in line. In real markets, firms spend a lot to be early in the queue.',
    start: set({ distance: 3, push: 4 }), free: ['distance', 'push', 'hold_place'] },
  { id: 'flow', skill: 'Signals', title: 'Read the crowd', ...USUAL,
    story: [
      'When most recent traders were buying, the price often rises next. “Follow” moves your prices the same way.',
      'Your bot already earns well. What still hurts is the price moving against the shares it holds.'],
    goals: [{ what: 'moves', value: -20 }, { what: 'average', value: 35 }],
    hint: 'Follow and push work together. Try a middle value of each, not the most of one.',
    lesson: 'You used what others were doing to guess the next move. The guess is weak, but it is right a little more often than wrong, and that adds up.',
    start: set({ push: 2, hold_place: true }), free: ['push', 'follow'] },
  { id: 'worst', skill: 'Risk', title: 'Survive your worst day', ...USUAL,
    story: [
      'This bot has one of the best averages the settings can reach. In its worst market, it still loses 108 points.',
      'A real trading firm that has one terrible day may not get a second one. From here on you can change every setting.'],
    goals: [{ what: 'worst', value: -60 }, { what: 'average', value: 28 }],
    hint: 'You have to give up a little of the average. More push limits how bad a single market can get.',
    lesson: 'The best average and the safest bot are two different bots. Choosing between them is a decision, and now you have made it.',
    start: set({ push: 2, follow: 2, size: 40, hold_place: true }), free: ALL },
  { id: 'trap', skill: 'Stress tests', title: 'Escape the trap', ...USUAL,
    story: [
      'This tiny market has only five events: two people buy, then the price jumps three times. It takes 45 points from the bot most people start with.',
      'Build a bot that gets through it and still does well in normal markets.'],
    goals: [{ what: 'trap', value: -10 }, { what: 'average', value: 30 }],
    hint: 'After the two buyers, you owe shares. Which settings help you buy them back before the last jump?',
    lesson: 'Testing one bad case on purpose is called a stress test. Fixing it must not break the normal days, so you checked both.',
    trap: [31, 1, 30, 46, 1, 30, 188, 0, 2491, 242, 0, 2575, 419, 0, 2180],
    start: set({ push: 2, hold_place: true }), free: ALL },
  { id: 'code', skill: 'First code', title: 'Write the push yourself', ...USUAL,
    story: [
      'Now you write the bot. Its function runs once in every step. It sees the market in m and answers with two prices.',
      'This one never looks at what it holds. Change the line marked with an arrow, so the centre moves down when m.position is high.'],
    goals: [{ what: 'average', value: 25 }],
    hint: 'Try m.fair - (4 * m.position) / 100. That is a push of 4 ticks for every 100 shares.',
    lesson: 'That one line is the same push you used before. You now know what the slider does inside, and in code you can go further than it can.',
    free: [], start: { kind: 'code', source: `// This runs once in every step.
// m.fair is the fair price.
// m.position is how many shares you hold.
// It is below zero when you owe shares.
function onStep(m) {
  const centre = m.fair; // <-- change this line
  return {
    bid: Math.floor(centre - 2),
    ask: Math.ceil(centre + 2),
    size: 30,
    keep: 1, // hold your place in the queue
  };
}
` } },
  { id: 'beyond', skill: 'Your own idea', title: 'Beat every slider bot', first: 20001, count: 200,
    story: [
      'The best bot we found with the sliders averages 41.9 points in these 200 markets. No setting gets you past the goal, so you need an idea of your own.',
      'Here is one. Prices in this game drift slowly, and buyers tend to come while the price drifts up. m.flow forgets each trade within a few steps. Your code can remember for longer.'],
    goals: [{ what: 'average', value: 43 }],
    hint: 'Replace 2 * m.flow with 0.2 * memory. Then try other numbers, or remember how the price moved as well.',
    lesson: 'You beat every bot the sliders can make, with an idea and a test that shows it works. Enter it in the league and see how it does in hidden markets.',
    free: [], start: { kind: 'code', source: `let memory = 0;
let lastFlow = 0;

function onStep(m) {
  // Was there a buyer or a seller just now?
  const trade = m.flow - 0.9 * lastFlow;
  lastFlow = m.flow;
  // Add +1 or -1, and forget 2% in every step.
  memory = 0.98 * memory;
  if (Math.abs(trade) > 0.02) memory += Math.sign(trade);

  const centre = m.fair
    - (3 * m.position) / 100
    + 2 * m.flow; // <-- memory is not used yet
  return {
    bid: Math.floor(centre - 2),
    ask: Math.ceil(centre + 2),
    size: 30,
    keep: 1,
  };
}
` } },
];
export const missionOf = (id: unknown) => MISSIONS.find((m) => m.id === id);

const points = (n: number) => `${Math.abs(n)} points`;
/** What to do, in words. */
export function goalText({ what, value }: Goal, count: number): string {
  switch (what) {
    case 'average': return `Average at least ${points(value)}`;
    case 'won': return `Make money in at least ${value} of ${count} markets`;
    case 'worst': return `Never lose more than ${points(value)} in one market`;
    case 'crowd': return `Earn at least ${points(value)} from ordinary traders`;
    case 'racer': return `Lose at most ${points(value)} to Racer`;
    case 'moves': return `Lose at most ${points(value)} when the price moves`;
    case 'held': return `Hold at most ${value} shares on average`;
    case 'trap': return `Lose at most ${points(value)} in the small market`;
  }
}
export const reached = ({ what, value }: Goal, n: Numbers) => (what === 'held' ? n.held <= value : n[what] >= value);

/** False if the bot changes something this mission keeps fixed. */
export function fits(mission: Mission, bot: Bot): boolean {
  if (bot.kind === 'code' || mission.start.kind === 'code') return bot.kind === mission.start.kind;
  const fixed = mission.start.settings, mine = bot.settings;
  return ALL.every((key) => mission.free.includes(key) || mine[key] === fixed[key]);
}

/** `points` has one number for each market played so far. `numbers` is there at the end. */
export type Marks = { points: number[]; numbers: Numbers | null; passed: boolean };

/** Plays a bot in every market of a mission. The page and the server both use this. */
export async function* mark(engine: Engine, mission: Mission, bot: Bot, stopAt = Infinity): AsyncGenerator<Marks> {
  const list: number[] = [], sum = { crowd: 0, racer: 0, moves: 0, held: 0 }, n = mission.count;
  const trap = mission.trap ? await playPoints(engine, 0, bot, { events: mission.trap, stopAt }) : 0;
  for (let i = 0; i < n; i++) {
    const r = await playMatch(engine, mission.first + i, bot, { tape: true, stopAt });
    list.push(r.points[0]);
    sum.crowd += r.edges[0];
    sum.racer += r.edges[6];
    sum.moves += r.holding;
    sum.held += heldOnAverage(r.tape!.fills);
    if (i < n - 1) yield { points: list, numbers: null, passed: false };
  }
  const numbers: Numbers = {
    average: list.reduce((a, b) => a + b, 0) / n, won: list.filter((p) => p > 0).length, worst: Math.min(...list),
    crowd: sum.crowd / n, racer: sum.racer / n, moves: sum.moves / n, held: sum.held / n, trap,
  };
  yield { points: list, numbers, passed: mission.goals.every((g) => reached(g, numbers)) };
}
function heldOnAverage(fills: Int32Array): number {
  let held = 0, total = 0, f = 0;
  for (let step = 0; step < 600; step++) {
    for (; f < fills.length && fills[f] === step; f += 5) held += fills[f + 1] * fills[f + 2];
    total += Math.abs(held);
  }
  return total / 600;
}
