import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { KeepProgress } from '@/account/Account';
import { MissionRoom } from '@/learn/MissionRoom';
import { missionOf, MISSIONS } from '@/missions';

type Props = { params: Promise<{ id: string }> };
export const generateStaticParams = () => MISSIONS.map(({ id }) => ({ id }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const m = missionOf((await params).id);
  return m ? { title: m.title, description: m.story[0] } : { title: 'Mission not found' };
}
async function Room({ params }: Props) {
  const { id } = await params;
  if (!missionOf(id)) notFound();
  return <MissionRoom key={id} id={id}><Suspense fallback={null}><KeepProgress /></Suspense></MissionRoom>;
}
export default function MissionPage({ params }: Props) {
  return <Suspense fallback={<main className="board"><p className="wait">Opening the mission…</p></main>}><Room params={params} /></Suspense>;
}
