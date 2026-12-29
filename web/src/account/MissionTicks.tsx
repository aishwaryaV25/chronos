import Link from 'next/link';
import { MISSIONS } from '../missions';
/** All ten missions on one line. */
export function MissionTicks({ done }: { done: string[] }) {
  return (
    <ol className="ticks">{MISSIONS.map((m, i) => {
      const ok = done.includes(m.id);
      return <li key={m.id} className={ok ? 'yes' : ''}><Link href={`/learn/${m.id}`} title={m.title}>
        <span aria-hidden="true">{ok ? '✓' : i + 1}</span><span className="hidden">{m.title}{ok ? ', done' : ''}</span></Link></li>;
    })}</ol>
  );
}
