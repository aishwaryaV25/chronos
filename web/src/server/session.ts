import { headers } from 'next/headers';
import { connection } from 'next/server';
import { cache } from 'react';
import { auth, providers } from './auth';

export type User = { id: string; name: string; email: string };
/** Who is signed in, checked against the database once for each request. */
export const user = cache(async (): Promise<User | null> => {
  const h = await headers();
  if (!h.get('cookie')?.includes('chronos.session_token') || !providers().length) return null;
  await connection(); // the check reads the clock, so it must wait for a real visit
  const s = await auth().api.getSession({ headers: h });
  return s && { id: s.user.id, name: s.user.name, email: s.user.email };
});
