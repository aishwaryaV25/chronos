'use client';
import Link from 'next/link';
import { usePassed } from './progress';

export type Item = { id: string; title: string; skill: string; goal: string };
export function MissionList({ items }: { items: Item[] }) {
  const passed = usePassed();
  const next = items.find((m) => !passed[m.id]), done = items.filter((m) => passed[m.id]).length;
  return (
    <section className="path">
      <div className="start">
        <div>
          <h2>{!next ? 'You finished every mission' : done ? `${done} of ${items.length} missions done` : 'Start with the first one'}</h2>
          <p>{!next ? 'Now make a bot of your own and enter the league.'
            : 'You get a bot with a problem. Fix it, and the exchange tests it in 100 markets or more, so a lucky win does not count.'}</p>
        </div>
        <Link className="button go" href={next ? `/learn/${next.id}` : '/'}>{!next ? 'Open the arena' : done ? `Continue: ${next.title}` : 'Start mission 1'}</Link>
      </div>
      <ol>{items.map((m, i) => (
        <li key={m.id} className={passed[m.id] ? 'finished' : m === next ? 'next' : ''}>
          <Link href={`/learn/${m.id}`}>
            <i>{passed[m.id] ? '✓' : i + 1}</i>
            <span><b>{m.title}</b><small>{m.goal}</small></span>
            <em>{m.skill}</em>
            {passed[m.id] && <span className="hidden">(done)</span>}
          </Link>
        </li>))}
      </ol>
    </section>
  );
}
