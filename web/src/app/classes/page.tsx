import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { JoinClass, MakeClass, SignInLink } from '@/account/parts';
import { providers } from '@/server/auth';
import { classesOf } from '@/server/classes';
import { user } from '@/server/session';
import { Page } from '@/site/Page';

export const metadata: Metadata = { title: 'Classes', description: 'Learn with your class or club: one code to join, and one page with everyone’s progress.' };
async function Classes() {
  const me = await user();
  if (!me) return providers().length ? <p>To join or start a class, <SignInLink>sign in</SignInLink> first.</p>
    : <p>Classes open together with accounts. The <Link href="/learn">missions</Link> already work without one.</p>;
  const mine = await classesOf(me.id);
  return <>
    {mine.length > 0 && <section><h2>Your classes</h2><ul className="list">{mine.map((c) => (
      <li key={c.id}><Link href={`/classes/${c.id}`}>{c.name}</Link><span>{c.members} {c.members === 1 ? 'member' : 'members'}{c.mine && ', run by you'}</span></li>))}</ul></section>}
    <div className="pair">
      <section><h2>Join a class</h2><JoinClass name={me.name} /></section>
      <section><h2>Start a class</h2><p>You get a code for your students, and a page that shows which missions each of them has finished.</p><MakeClass /></section>
    </div>
  </>;
}
export default function ClassesPage() {
  return (
    <Page title="Classes" lead="Learn together. One code to join, and one page with everyone’s progress.">
      <Suspense fallback={<p className="wait">Loading your classes…</p>}><Classes /></Suspense>
    </Page>
  );
}
