import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { SignInButtons } from '@/account/SignIn';
import { providers } from '@/server/auth';
import { user } from '@/server/session';
import { Page } from '@/site/Page';

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } };
async function Ways() {
  if (await user()) redirect('/me');
  const ways = providers();
  return ways.length ? <SignInButtons ways={ways} /> : <p>Accounts are not open yet. Everything else works without one.</p>;
}
export default function SignIn() {
  return (
    <Page title="Sign in" lead="Your bots, scores and missions follow you to every device.">
      <div className="signin">
        <Suspense fallback={<p className="wait">One moment…</p>}><Ways /></Suspense>
        <p>There is no password. Whatever you already made in this browser moves into your account.</p>
        <p className="hint">We keep your name and email address, and nothing else from Google or GitHub.
          {' '}<Link href="/privacy">What we store about you</Link></p>
      </div>
    </Page>
  );
}
