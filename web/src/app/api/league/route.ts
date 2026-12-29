import { cleanBot } from '@/bot';
import { db } from '@/server/db';
import { enter } from '@/server/league';
import { allowed, cleanName, owner, Refusal, route } from '@/server/visitor';

export const maxDuration = 60;
export const POST = route(async ({ name, bot }) => {
  const clean = cleanBot(bot), text = cleanName(name);
  if (!clean) throw new Refusal('That bot is not valid.');
  if (!(await allowed('league', 10, 3600))) throw new Refusal('You can enter 10 times an hour. Try again later.', 429);
  return enter(await owner(true), text, clean);
});
export const DELETE = route(async () => {
  const me = await owner();
  if (me) await db()`delete from bots where owner = ${me}`;
  return { ok: true };
});
