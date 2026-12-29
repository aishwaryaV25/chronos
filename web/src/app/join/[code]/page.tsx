import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { JoinClass, SignInLink } from '@/account/parts';
import { classBehind } from '@/server/classes';
import { user } from '@/server/session';
import { allowed } from '@/server/visitor';
import { Page } from '@/site/Page';

export const metadata: Metadata = { title: 'Join a class', robots: { index: false } };
type Props = { params: Promise<{ code: string }> };
async function Join({ params }: Props) {
  const { code } = await params, me = await user();
  if (!me) return <Page title="Join a class"><p>You need an account, so your progress shows up in the class. It takes one click with Google or GitHub.</p>
    <p><SignInLink>Sign in to join</SignInLink></p></Page>;
  if (!(await allowed('look', 60, 3600))) return <Page title="Join a class"><p>Too many tries. Wait an hour, then try again.</p></Page>;
  const c = await classBehind(code);
  if (!c) return <Page title="No class has this code"><p>Check it with your teacher, or <Link href="/classes">type it in again</Link>.</p></Page>;
  return <Page title={`Join ${c.name}`}><JoinClass code={code} name={me.name} /></Page>;
}
export default function JoinPage({ params }: Props) {
  return <Suspense fallback={<main className="board"><p className="wait">Looking for the class…</p></main>}><Join params={params} /></Suspense>;
}
