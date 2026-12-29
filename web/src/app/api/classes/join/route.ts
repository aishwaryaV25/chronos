import { cleanCode, join } from '@/server/classes';
import { allowed, cleanName, Refusal, route, signedIn } from '@/server/visitor';

export const POST = route(async ({ code, name }) => {
  const me = await signedIn(), text = cleanName(name);
  if (!(await allowed('join', 20, 3600))) throw new Refusal('Too many tries. Wait an hour, then check the code with your teacher.', 429);
  return join(me, cleanCode(code), text);
});
