import { leave } from '@/server/classes';
import { route, signedIn } from '@/server/visitor';

export const POST = route(async ({ id, member }) => {
  const me = await signedIn();
  await leave(me, String(id), typeof member === 'string' ? member : me.id);
  return { ok: true };
});
