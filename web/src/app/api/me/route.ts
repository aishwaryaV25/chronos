import { forget, saveProfile } from '@/server/people';
import { cleanName, Refusal, route, signedIn } from '@/server/visitor';

export const POST = route(async ({ name, handle, open }) => {
  const me = await signedIn(), address = typeof handle === 'string' ? handle.trim().toLowerCase() : '';
  if (address && !/^[a-z0-9](?:[a-z0-9]|-(?=[a-z0-9])){2,23}$/.test(address))
    throw new Refusal('Use 3 to 24 small letters, numbers or single dashes for the address.');
  await saveProfile(me, cleanName(name), address || null, open === true);
  return { ok: true };
});
export const DELETE = route(async () => {
  await forget(await signedIn());
  return { ok: true };
});
