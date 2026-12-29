import { seatOf } from './bots';
export function Badge({ name }: { name: string }) {
  const { badge, color } = seatOf(name);
  return <span className="badge" style={{ background: color }} aria-hidden="true">{badge}</span>;
}
