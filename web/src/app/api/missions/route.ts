import { cleanBot } from '@/bot';
import { missionOf } from '@/missions';
import { pass } from '@/server/people';
import { allowed, Refusal, route, signedIn } from '@/server/visitor';

export const maxDuration = 60;
export const POST = route(async ({ mission, bot }) => {
  const me = await signedIn(), m = missionOf(mission), clean = cleanBot(bot);
  if (!m || !clean) throw new Refusal('That bot is not valid.');
  if (!(await allowed('mission', 100, 3600))) throw new Refusal('That is a lot of missions for one hour. Try again later.', 429);
  await pass(me, m, clean);
  return { ok: true };
});
