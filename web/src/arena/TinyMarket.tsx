import { inWords, PRICE, STEPS, unflat, withPrices } from '../market';
import { useWidth } from './useWidth';

/** A market so small that every event has a number and a sentence. */
export function TinyMarket({ events, list: words = true }: { events: number[]; list?: boolean }) {
  const [ref, W] = useWidth<HTMLDivElement>(700);
  const list = unflat(events);
  const H = 130, x = (step: number) => 10 + (step / STEPS) * (W - 20);
  const stops = withPrices(list);
  const all = [0, ...stops.map((s) => s.after)], low = Math.min(...all), high = Math.max(...all);
  const y = (p: number) => 14 + ((high - p) / Math.max(1, high - low)) * (H - 28);
  const line = `M${x(0)} ${y(0)}` + stops.filter((s) => s.kind === PRICE)
    .map((s) => `H${x(s.step + 1).toFixed(1)}V${y(s.after).toFixed(1)}`).join('') + `H${x(STEPS)}`;
  // Numbers that would touch move down a row.
  const ends: number[] = [];
  const rows = stops.map((s) => {
    const at = x(s.step + 1);
    let row = ends.findIndex((end) => at - end > 22);
    if (row < 0) row = ends.length;
    ends[row] = at;
    return row;
  });
  const deep = H + 14 + ends.length * 24;
  return (
    <div className="tiny" ref={ref}>
      <svg width={W} height={deep} role="img" aria-label={`The fair price in a market where only ${list.length} things happen`}>
        {stops.map((s, i) => (
          <line key={i} x1={x(s.step + 1)} x2={x(s.step + 1)} y1={y(Math.max(s.before, s.after))} y2={H + rows[i] * 24} className="stem" />
        ))}
        <path d={line} className="price" />
        {stops.map((s, i) => (
          <g key={i} className={s.kind === PRICE ? 'move' : 'trader'}>
            <circle cx={x(s.step + 1)} cy={H + 10 + rows[i] * 24} r={10} />
            <text x={x(s.step + 1)} y={H + 14 + rows[i] * 24} textAnchor="middle">{i + 1}</text>
          </g>
        ))}
      </svg>
      {words && <ol>{list.map((e, i) => <li key={i}><small>Step {e.step + 1}</small> {inWords(e)}</li>)}</ol>}
    </div>
  );
}
