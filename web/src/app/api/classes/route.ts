import { deleteClass, makeClass } from '@/server/classes';
import { cleanName, route, signedIn } from '@/server/visitor';

export const POST = route(async ({ name }) => makeClass(await signedIn(), cleanName(name)));
export const DELETE = route(async ({ id }) => {
  await deleteClass(await signedIn(), String(id));
  return { ok: true };
});
