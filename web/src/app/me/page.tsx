import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { KeepProgress } from '@/account/Account';
import { LeagueChart } from '@/account/LeagueChart';
import { MissionTicks } from '@/account/MissionTicks';
import { openBot } from '@/share';
import { DeleteAccount, GoOn, ProfileForm, SignOut, Sure } from '@/account/parts';
import { MISSIONS } from '@/missions';
import { classesOf } from '@/server/classes';
import { leagueOf, passesOf, profileOf, savedBots } from '@/server/people';
import { user } from '@/server/session';
import { Page } from '@/site/Page';

export const metadata: Metadata = { title: 'Your page', robots: { index: false } };
const WAYS = { google: 'Google', github: 'GitHub' };

async function Mine() {
  const me = await user();
  if (!me) redirect('/sign-in');
  const [passes, bots, league, classes, profile] = await Promise.all([passesOf(me.id), savedBots(me.id), leagueOf(me.id), classesOf(me.id), profileOf(me.id)]);
  const done = Object.keys(passes), next = MISSIONS.find((m) => !passes[m.id]);
  return (
    <div className="league">
      <div>
        <section>
          <h2>{done.length === MISSIONS.length ? 'You finished every mission' : `${done.length} of ${MISSIONS.length} missions done`}</h2>
          <MissionTicks done={done} />
          <KeepProgress />
          {next && <Link className="button go" href={`/learn/${next.id}`}>{done.length ? 'Continue' : 'Start'}: {next.title}</Link>}
        </section>
        <section>
          <h2>Your bot in the league</h2>
          {league ? <>
            <p><Link href={openBot(league.bot)}>{league.name}</Link> plays 100 hidden markets every day.</p>
            {league.days.length ? <LeagueChart days={league.days} /> : <p className="hint">It has not played yet. <Link href="/league">Open the league</Link></p>}
          </> : <p>You have no bot in the league. Build one in the <Link href="/">arena</Link>, then press “Enter the league”.</p>}
        </section>
        <section>
          <h2>Saved bots</h2>
          {bots.length ? <ul className="list">{bots.map((b) => (
            <li key={b.id}><Link href={openBot(b.bot)}>{b.name}</Link>
              <span>{b.bot.kind === 'code' ? 'Code' : `Distance ${b.bot.settings.distance}, push ${b.bot.settings.push}, follow ${b.bot.settings.follow}, ${b.bot.settings.size} shares`}</span>
              <span><Sure label="delete" sure="delete it for good?" url="/api/bots" body={{ id: b.id }} /></span></li>))}
          </ul> : <p>Press “Save bot” in the <Link href="/">arena</Link> to keep a bot here.</p>}
        </section>
      </div>
      <div>
        <section>
          <h2>Classes</h2>
          {classes.length > 0 && <ul className="list">{classes.map((c) => (
            <li key={c.id}><Link href={`/classes/${c.id}`}>{c.name}</Link><span>{c.members} {c.members === 1 ? 'member' : 'members'}{c.mine && ', run by you'}</span></li>))}</ul>}
          <p><Link href="/classes">Join or start a class</Link></p>
        </section>
        <section>
          <h2>Your profile</h2>
          <ProfileForm name={me.name} handle={profile.handle} open={profile.open} />
          <p className="hint">A public page shows your name, your missions and your league results. Nobody sees it until you switch it on.</p>
        </section>
        <section>
          <h2>Your account</h2>
          <p>You sign in with {profile.signsInWith.map((w) => WAYS[w]).join(' or ')} as {me.email}. Only you can see this address.</p>
          <div className="buttons"><SignOut /><DeleteAccount /></div>
        </section>
      </div>
    </div>
  );
}
export default function Me() {
  return (
    <Page title="Your page">
      <GoOn />
      <Suspense fallback={<p className="wait">Loading your page…</p>}><Mine /></Suspense>
    </Page>
  );
}
