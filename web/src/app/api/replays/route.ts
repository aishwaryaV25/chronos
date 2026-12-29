import { cleanBot, validSeed } from '@/bot';
import { cleanEvents } from '@/market';
import { saveReplay } from '@/server/replays';
import { allowed, Refusal, route } from '@/server/visitor';

export const maxDuration = 30;
export const POST = route(async ({ seed, bot, events }) => {
  const clean = cleanBot(bot), list = events == null ? null : cleanEvents(events);
  if (!clean || !validSeed(seed) || (events != null && !list)) throw new Refusal('That match is not valid.');
  if (!(await allowed('replay', 60, 3600))) throw new Refusal('That is a lot of links. Try again in an hour.', 429);
  return { id: await saveReplay(seed, clean, list) };
});
