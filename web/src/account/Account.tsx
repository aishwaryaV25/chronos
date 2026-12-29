import Link from 'next/link';
import { providers } from '@/server/auth';
import { passesOf } from '@/server/people';
import { user } from '@/server/session';
import { SignInLink, SyncMissions } from './parts';

/** The corner of the menu. */
export async function Account() {
  const me = await user();
  if (me) return <Link className="who" href="/me">{me.name}</Link>;
  return providers().length ? <Link className="who" href="/sign-in">Sign in</Link> : null;
}
/** Keeps finished missions in the account, or offers to. */
export async function KeepProgress() {
  const me = await user();
  if (me) return <SyncMissions user={me.id} have={await passesOf(me.id)} />;
  if (!providers().length) return null;
  return <p className="hint keep">Your progress is saved in this browser only. <SignInLink>Sign in</SignInLink> to keep it on every device.</p>;
}
