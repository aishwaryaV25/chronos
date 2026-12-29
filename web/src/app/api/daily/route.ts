import { cleanBot } from '@/bot';
import { getDay, postDaily } from '@/server/league';
import { allowed, cleanName, owner, Refusal, route } from '@/server/visitor';

export const maxDuration = 60;
export const GET = route(async () => {
  const { day, seed } = await getDay();
  return { day, seed };
});
export const POST = route(async ({ name, bot }) => {
  const clean = cleanBot(bot), text = cleanName(name);
  if (!clean) throw new Refusal('That bot is not valid.');
  if (!(await allowed('daily', 60, 3600))) throw new Refusal('Too many tries. Take a break for an hour.', 429);
  return postDaily(await owner(true), text, clean);
});
