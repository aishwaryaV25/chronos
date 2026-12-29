import { cleanBot, validSeed } from '@/bot';
import { saveReplay } from '@/server/replays';
import { allowed, Refusal, route } from '@/server/visitor';

export const maxDuration = 30;
export const POST = route(async ({ seed, bot }) => {
  const clean = cleanBot(bot);
  if (!clean || !validSeed(seed)) throw new Refusal('That match is not valid.');
  if (!(await allowed('replay', 60, 3600))) throw new Refusal('That is a lot of links. Try again in an hour.', 429);
  return { id: await saveReplay(seed, clean) };
});
