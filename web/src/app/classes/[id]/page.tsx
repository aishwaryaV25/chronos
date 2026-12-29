import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { Suspense } from 'react';
import { Invite, Sure } from '@/account/parts';
import { signed } from '@/arena/bots';
import { MISSIONS } from '@/missions';
import { classPage } from '@/server/classes';
import { user } from '@/server/session';
import { Page } from '@/site/Page';

export const metadata: Metadata = { title: 'Class', robots: { index: false } };
type Props = { params: Promise<{ id: string }> };
async function Class({ params }: Props) {
  const { id } = await params, me = await user();
  if (!me) redirect('/sign-in');
  const c = await classPage(me, id);
  if (!c) notFound();
  const score = (n: number | null) => (n === null ? <span className="none">none</span> : signed(n) || 0);
  return (
    <Page title={c.name} lead={c.mine ? 'You run this class.' : `Run by ${c.teacher}.`}>
      {c.mine && c.code && <Invite id={c.id} code={c.code} site={process.env.VERCEL_PROJECT_PRODUCTION_URL ?? 'localhost:3000'} />}
      <section>
        <h2>{c.members.length === 0 ? 'Nobody has joined yet' : `${c.members.length} ${c.members.length === 1 ? 'member' : 'members'}`}</h2>
        {c.members.length > 0 && <>
          <div className="scroll"><table className="class">
            <thead><tr><th>Place</th><th>Name</th>{MISSIONS.map((m, i) => <th key={m.id}><Link href={`/learn/${m.id}`} title={m.title}>{i + 1}</Link></th>)}
              <th>Missions</th><th>League today</th><th>Today’s market</th>{c.mine && <th><span className="hidden">Remove</span></th>}</tr></thead>
            <tbody>{c.members.map((p, i) => (
              <tr key={p.id} className={p.me ? 'mine' : ''}><td>{i + 1}</td><td>{p.name}{p.me && <small> you</small>}</td>
                {MISSIONS.map((m) => <td key={m.id} className="tick">{p.done.includes(m.id) ? <span className="yes">✓<span className="hidden">done</span></span> : <span className="none" aria-label="not yet">·</span>}</td>)}
                <td><b>{p.done.length}</b></td><td>{score(p.average)}</td><td>{score(p.today)}</td>
                {c.mine && <td><Sure label="remove" sure="remove them?" url="/api/classes/leave" body={{ id: c.id, member: p.id }} /></td>}</tr>))}</tbody>
            <tfoot><tr><td /><td>Finished by</td>{MISSIONS.map((m) => <td key={m.id} className="tick">{c.members.filter((p) => p.done.includes(m.id)).length}</td>)}
              <td colSpan={c.mine ? 4 : 3} /></tr></tfoot>
          </table></div>
          <p className="hint">The numbers are missions: {MISSIONS.map((m, i) => `${i + 1} ${m.title}`).join(', ')}. The server checks every mission itself.
            The two scores are from today and start again at midnight UTC.</p>
        </>}
      </section>
      <p>{c.mine ? <Sure label="Delete this class" sure="Delete it for good? Members keep their own progress." url="/api/classes" body={{ id: c.id }} after="/classes" />
        : <Sure label="Leave this class" sure="Leave? You need the code to come back." url="/api/classes/leave" body={{ id: c.id }} after="/classes" />}</p>
    </Page>
  );
}
export default function ClassRoom({ params }: Props) {
  return <Suspense fallback={<main className="board"><p className="wait">Opening the class…</p></main>}><Class params={params} /></Suspense>;
}
