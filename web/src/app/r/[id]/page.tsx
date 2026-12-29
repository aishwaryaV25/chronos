import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Arena } from '@/arena/Arena';
import { NTH, signed } from '@/arena/bots';
import { providers } from '@/server/auth';
import { coachIsOn } from '@/server/coach';
import { getReplay } from '@/server/replays';

type Props = { params: Promise<{ id: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await getReplay((await params).id);
  if (!r) return { title: 'Match not found' };
  return {
    title: `${NTH[r.place]} of 6 with ${signed(r.points) || 0} points in ${r.events ? `a market of ${r.events.length / 3} events` : `market ${r.seed}`}`,
    description: 'Watch the replay, see why it ended this way, then try to do better.',
  };
}
async function Shared({ params }: Props) {
  const r = await getReplay((await params).id);
  if (!r) notFound();
  return <Arena key={r.id} coach={coachIsOn()} accounts={providers().length > 0} start={{ seed: r.seed, bot: r.bot, print: r.fingerprint, events: r.events ?? undefined }} />;
}
export default function Replay({ params }: Props) {
  return <Suspense fallback={<main className="board"><p className="wait">Opening the match…</p></main>}><Shared params={params} /></Suspense>;
}
