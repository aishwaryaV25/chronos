import { cleanBot } from '@/bot';
import { db } from '@/server/db';
import { saveBot } from '@/server/people';
import { cleanName, Refusal, route, signedIn } from '@/server/visitor';

export const POST = route(async ({ name, bot }) => {
  const me = await signedIn(), clean = cleanBot(bot);
  if (!clean) throw new Refusal('That bot is not valid.');
  return saveBot(me, cleanName(name), clean);
});
export const DELETE = route(async ({ id }) => {
  const me = await signedIn();
  if (typeof id !== 'string') throw new Refusal('That bot is not valid.');
  await db()`delete from saved_bots where id = ${id} and user_id = ${me.id}`;
  return { ok: true };
});
