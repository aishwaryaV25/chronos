import { cleanEvents } from '@/market';
import { removeTrap, setTrap } from '@/server/traps';
import { allowed, cleanName, owner, Refusal, route } from '@/server/visitor';
import { TRAP_EVENTS } from '@/traps';

export const maxDuration = 60;
export const POST = route(async ({ name, events, target }) => {
  const list = cleanEvents(events, TRAP_EVENTS), text = cleanName(name);
  if (!list || typeof target !== 'string') throw new Refusal('That market is not valid.');
  if (!(await allowed('trap', 20, 3600))) throw new Refusal('You can try 20 traps an hour. Try again later.', 429);
  return setTrap(await owner(true), text, list, target);
});
export const DELETE = route(async ({ id }) => {
  const me = await owner();
  if (typeof id !== 'string') throw new Refusal('That trap is not valid.');
  if (me) await removeTrap(me, id);
  return { ok: true };
});
