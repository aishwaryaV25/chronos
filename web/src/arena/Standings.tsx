import type { Result } from '../engine/chronos.js';
import { Badge } from './Badge';
import { signed } from './bots';
import type { Ghost } from './RaceChart';

const ROW = 38;
type Props = { result: Result; at: number; ghost: Ghost | null; focus: string | null; onFocus: (n: string | null) => void };
export function Standings({ result, at, ghost, focus, onFocus }: Props) {
  const now = result.names.map((name, i) => ({ name, points: result.curves[i][at] }));
  const place = new Map([...now].sort((a, b) => b.points - a.points).map((r, i) => [r.name, i]));
  return (
    <section className="standings">
      <h2>{at === result.curves[0].length - 1 ? 'Final standings' : `Standings at step ${at}`}</h2>
      <ol style={{ height: ROW * now.length }}>
        {now.map((r) => (
          <li key={r.name} value={place.get(r.name)! + 1}
            style={{ transform: `translateY(${place.get(r.name)! * ROW}px)` }}>
            <button className={`${r.name === 'You' ? 'you' : ''} ${focus === r.name ? 'on' : ''}`} aria-pressed={focus === r.name}
              title={`Highlight ${r.name} in the chart`} onClick={() => onFocus(focus === r.name ? null : r.name)}>
              <span className="nth">{place.get(r.name)! + 1}</span>
              <Badge name={r.name} /> <span>{r.name}</span> <b>{signed(r.points) || 0}</b>
            </button>
          </li>
        ))}
      </ol>
      {ghost && <p className="hint ghostkey"><i /> {ghost.label} <b>{signed(ghost.curve[at]) || 0}</b></p>}
    </section>
  );
}
