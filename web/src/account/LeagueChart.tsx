'use client';
import { useState } from 'react';
import { signed } from '../arena/bots';
import { useWidth } from '../arena/useWidth';

type Day = { day: string; average: number; place: number; of: number };
const H = 150, date = (day: string) => new Date(`${day}T00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
/** The average of every day in the league, with its place. */
export function LeagueChart({ days }: { days: Day[] }) {
  const [ref, W] = useWidth<HTMLDivElement>(600);
  const [pick, setPick] = useState<number | null>(null);
  const shown = days[pick ?? days.length - 1];
  const high = Math.max(10, ...days.map((d) => d.average)), low = Math.min(0, ...days.map((d) => d.average));
  const x = (i: number) => 44 + (days.length < 2 ? 0.5 : i / (days.length - 1)) * (W - 54);
  const y = (v: number) => 12 + ((high - v) / (high - low)) * (H - 24);
  return (
    <div className="days" ref={ref}>
      <p><b>{signed(shown.average) || 0} points</b> on average on {date(shown.day)}: place {shown.place} of {shown.of}</p>
      {days.length > 1 && <svg width={W} height={H} role="img" aria-label={`League average over ${days.length} days, from ${date(days[0].day)} to ${date(days.at(-1)!.day)}`}
        onPointerMove={(e) => {
          const at = (e.clientX - e.currentTarget.getBoundingClientRect().left - 44) / (W - 54);
          setPick(Math.max(0, Math.min(days.length - 1, Math.round(at * (days.length - 1)))));
        }} onPointerLeave={() => setPick(null)}>
        {[...new Set([Math.round(high), 0, Math.round(low)])].map((v) => <g key={v}>
          <line x1={44} x2={W - 10} y1={y(v)} y2={y(v)} className="rule" /><text x={36} y={y(v) + 4} textAnchor="end">{signed(v) || 0}</text></g>)}
        <path d={days.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(d.average).toFixed(1)}`).join('')} />
        <circle cx={x(pick ?? days.length - 1)} cy={y(shown.average)} r={5} />
      </svg>}
    </div>
  );
}
