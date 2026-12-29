import { START, type Bot } from './bot';
import type { Engine, Match, Result } from './engine/chronos.js';
import { loadBot } from './sandbox';

type Options = {
  tape?: boolean; stopAt?: number;
  /** Play a market made of these events only, instead of the one that belongs to the seed. */
  events?: ArrayLike<number>;
  /** Keep one seat out of the market for a while: seat, first step, step it comes back. */
  out?: readonly [seat: number, from: number, to: number];
};

// Plays one whole match. The website, the server and the tests all use this function.
async function play<T>(engine: Engine, seed: number, bot: Bot, read: (m: Match) => T,
  { tape, stopAt = Infinity, events, out }: Options = {}): Promise<T> {
  const code = bot.kind === 'code' ? await loadBot(bot.source) : null;
  const match = new engine.Match(seed, bot.kind === 'settings' ? bot.settings : START);
  try {
    if (code) match.take_over();
    if (events) match.use_events(events);
    if (out) match.sit_out(...out);
    if (tape) match.keep_tape();
    if (!code) match.finish();
    while (!match.done()) {
      match.advance();
      if (match.done()) break;
      if (Date.now() > stopAt) throw new Error('Your bot is too slow for the league.');
      const view = match.view();
      const r = code!.ask(view);
      const bid = whole(r?.bid), ask = whole(r?.ask), size = whole(r?.size) ?? 30, keep = whole(r?.keep) ?? -1;
      if (bid !== null && ask !== null && bid >= ask)
        throw new Error(`At step ${view.step} the buy price was not below the sell price.`);
      match.reply(bid !== null, bid ?? 0, ask !== null, ask ?? 0, Math.min(60, Math.max(1, size)),
        Math.min(20, Math.max(-1, keep)));
    }
    return read(match);
  } finally {
    match.delete(); // C++ objects must be deleted by hand
    code?.close();
  }
}
function whole(x: unknown): number | null {
  return typeof x === 'number' && Number.isFinite(x) && Math.abs(x) < 1e9 ? Math.round(x) : null;
}

export const playMatch = (engine: Engine, seed: number, bot: Bot, options?: Options): Promise<Result> =>
  play(engine, seed, bot, (m) => m.result(), options);

/** Only your final points. Much quicker than a whole result. */
export const playPoints = (engine: Engine, seed: number, bot: Bot, options?: Options): Promise<number> =>
  play(engine, seed, bot, (m) => m.points(), options);

/** Final points in `count` markets in a row, starting at `first`. */
export async function playMany(engine: Engine, first: number, count: number, bot: Bot, stopAt?: number) {
  const points: number[] = [];
  for (let i = 0; i < count; i++)
    points.push(await playPoints(engine, first + i, bot, { stopAt }));
  return points;
}
