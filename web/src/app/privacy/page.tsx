import type { Metadata } from 'next';
import Link from 'next/link';
import { Page } from '@/site/Page';
export const metadata: Metadata = { title: 'What we store about you' };
export default function Privacy() {
  return (
    <Page title="What we store about you" lead="As little as we can. We show no ads, use no trackers and sell nothing.">
      <div className="prose">
        <h2>Without an account</h2>
        <p>Your finished missions stay in your own browser. The database keeps only what you publish: shared matches, league
          bots, traps, daily scores and the names you typed. A private cookie marks which of them are yours.</p>
        <h2>With an account</h2>
        <p>Google or GitHub tells us your name, your email address and your account number there. We keep those three, and we
          keep no photo and no key to your Google or GitHub account. We use your email address only to recognise you.</p>
        <p>We also keep what you make: finished missions with the bot that passed, saved bots, and the classes you run or
          join. A cookie keeps you signed in for up to 30 days after your last visit.</p>
        <h2>Who can see it</h2>
        <ul>
          <li>Your email address, saved bots and missions are visible only to you, except as described here.</li>
          <li>People in your class see the name you chose there, your finished missions and today’s scores.</li>
          <li>If you run a class, its members see your name.</li>
          <li>Your public page shows your name, missions and league results. It is off until you switch it on.</li>
          <li>Anyone can open a bot that you enter in the league.</li>
          <li>Whoever runs this website can read the database.</li>
        </ul>
        <h2>Limits on use</h2>
        <p>To stop abuse, we count how often each account or network address asks the server for something. Addresses are
          stored only as a scrambled code.</p>
        <h2>Delete it</h2>
        <p><Link href="/me">Your page</Link> has a button that deletes your account and everything above at once. Matches you shared by
          link are not tied to an account, so they stay.</p>
        <h2>Where it is</h2>
        <p>The website runs on Vercel and the database on Neon. Both process this data for us.</p>
      </div>
    </Page>
  );
}
