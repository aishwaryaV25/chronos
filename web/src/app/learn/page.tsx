import type { Metadata } from 'next';
import { cacheLife } from 'next/cache';
import Link from 'next/link';
import { Suspense } from 'react';
import { KeepProgress } from '@/account/Account';
import { Badge } from '@/arena/Badge';
import { signed } from '@/arena/bots';
import { START, type Bot } from '@/bot';
import { LESSONS } from '@/lessons';
import { MissionList } from '@/learn/MissionList';
import { goalText, MISSIONS } from '@/missions';
import { playMany } from '@/runner';
import { engine } from '@/server/engine';
import { toHash } from '@/share';
import { Page } from '@/site/Page';

export const metadata: Metadata = {
  title: 'Learn by fixing bots',
  description: 'Ten short missions, from your first spread to a bot of your own in code.',
};

/** Played once, when the site is built. */
async function measured() {
  'use cache';
  cacheLife('max');
  const e = await engine();
  return Promise.all(LESSONS.map(async (l) => {
    const bot: Bot = { kind: 'settings', settings: { ...START, ...l.settings } };
    const points = await playMany(e, 1001, 200, bot);
    return { ...l, average: points.reduce((a, b) => a + b, 0) / points.length,
      won: points.filter((p) => p > 0).length, href: `/${toHash({ seed: 17, bot, print: '' })}` };
  }));
}
export default async function Learn() {
  return (
    <Page title="Learn by fixing bots" lead="Ten short missions, from your first spread to a bot of your own in code. You need no experience.">
      <MissionList items={MISSIONS.map((m) => ({ id: m.id, title: m.title, skill: m.skill, goal: goalText(m.goals[0], m.count) }))} />
      <Suspense fallback={null}><KeepProgress /></Suspense>
      <p>Learning with others? <Link href="/classes">Join or start a class</Link></p>
      <h2 className="rivals">The five bots you race against</h2>
      <p>Each one is good at something, and each one has a weakness you can use.</p>
      {(await measured()).map((l) => (
        <section className="lesson" key={l.bot}>
          <h3><Badge name={l.bot} /> {l.bot}</h3>
          <div>
            <p>{l.idea}</p>
            <p><b>The catch:</b> {l.catch}</p>
          </div>
          <div className="proof">
            <b>{signed(l.average) || 0}</b> points on average for a bot like this in your seat. It made money in {l.won} of 200 markets.
            <p><Link href={l.href}>Try a bot like this</Link></p>
          </div>
        </section>
      ))}
    </Page>
  );
}
