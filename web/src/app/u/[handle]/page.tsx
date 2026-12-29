import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { LeagueChart } from '@/account/LeagueChart';
import { openBot } from '@/share';
import { MissionTicks } from '@/account/MissionTicks';
import { MISSIONS } from '@/missions';
import { leagueOf, openProfile, passesOf } from '@/server/people';
import { Page } from '@/site/Page';

type Props = { params: Promise<{ handle: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const who = await openProfile((await params).handle);
  return who ? { title: who.name, description: `${who.name} builds and tests trading bots on CHRONOS.` } : { title: 'Page not found', robots: { index: false } };
}
async function Profile({ params }: Props) {
  const who = await openProfile((await params).handle);
  if (!who) notFound();
  const [passes, league] = await Promise.all([passesOf(who.id), leagueOf(who.id)]);
  const done = MISSIONS.filter((m) => passes[m.id]);
  const best = league?.days.reduce((a, b) => (b.place < a.place || (b.place === a.place && b.of > a.of) ? b : a), league.days[0]);
  return (
    <Page title={who.name} lead="Builds and tests trading bots on CHRONOS.">
      <div className="league">
        <section>
          <h2>{done.length === MISSIONS.length ? 'Finished every mission' : `${done.length} of ${MISSIONS.length} missions done`}</h2>
          <MissionTicks done={done.map((m) => m.id)} />
          {done.length > 0 && <p>Skills tested: {done.map((m) => m.skill.toLowerCase()).join(', ')}.</p>}
          <p className="hint">The server tested each bot in 100 markets or more before it counted a mission.</p>
        </section>
        <section>
          <h2>In the league</h2>
          {league && league.days.length ? <>
            <p><Link href={openBot(league.bot)}>{league.name}</Link>{best && <> has finished as high as place {best.place} of {best.of}</>}, in markets nobody had seen.</p>
            <LeagueChart days={league.days} />
          </> : <p>No bot in the league at the moment.</p>}
        </section>
      </div>
    </Page>
  );
}
export default function Public({ params }: Props) {
  return <Suspense fallback={<main className="board"><p className="wait">Opening the page…</p></main>}><Profile params={params} /></Suspense>;
}
