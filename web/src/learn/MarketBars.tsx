import { signed } from '../arena/bots';
import { useWidth } from '../arena/useWidth';

type Props = { points: number[]; before: number[] | null; count: number; first: number; pick: number | null; onPick: (market: number | null) => void };
const H = 190, GAP = 14;

/** One bar for every market, from the worst to the best. The dotted line is the bot you marked before. */
export function MarketBars({ points, before, count, first, pick, onPick }: Props) {
  const [ref, W] = useWidth<HTMLDivElement>(700);
  const sorted = points.map((p, i) => ({ p, market: first + i })).sort((a, b) => a.p - b.p);
  const old = before && [...before].sort((a, b) => a - b);
  const all = [...points, ...(before ?? []), 0];
  const high = Math.max(20, ...all), low = Math.min(-20, ...all);
  const left = 40, step = (W - left) / count;
  const y = (p: number) => GAP + ((high - p) / (high - low)) * (H - 2 * GAP);
  const at = (clientX: number, box: DOMRect) => sorted[Math.floor((clientX - box.left - left) / step)]?.market ?? null;
  return (
    <div className="bars" ref={ref}>
      <svg width={W} height={H} role="img"
        aria-label={`Your points in ${points.length} markets, from ${signed(sorted[0]?.p ?? 0) || 0} to ${signed(sorted.at(-1)?.p ?? 0) || 0}`}
        onPointerMove={(e) => onPick(at(e.clientX, e.currentTarget.getBoundingClientRect()))}
        onPointerDown={(e) => onPick(at(e.clientX, e.currentTarget.getBoundingClientRect()))}>
        {[high, low].map((v) => <text key={v} x={left - 8} y={y(v) + 4} textAnchor="end">{signed(v)}</text>)}
        <text x={left - 8} y={y(0) + 4} textAnchor="end">0</text>
        {sorted.map(({ p, market }, i) => (
          <rect key={market} x={left + i * step} width={Math.max(1, step - (step > 4 ? 1.5 : 0.5))} y={Math.min(y(0), y(p))}
            height={Math.max(1, Math.abs(y(p) - y(0)))} className={`${p > 0 ? 'plus' : 'minus'} ${pick === market ? 'on' : ''}`} />
        ))}
        <line x1={left} x2={W} y1={y(0)} y2={y(0)} className="zero" />
        {old && <path className="old" d={old.map((p, i) => `${i ? 'L' : 'M'}${(left + (i + 0.5) * step).toFixed(1)} ${y(p).toFixed(1)}`).join('')} />}
      </svg>
    </div>
  );
}
