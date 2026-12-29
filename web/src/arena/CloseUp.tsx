import type { TapeReader } from './tape';
import { useWidth } from './useWidth';
import { LEFT, RIGHT } from './RaceChart';

const SPAN = 30;
/** Sixty steps around the playhead: the fair price, your two prices, and every trade you made. */
export function CloseUp({ tape, at }: { tape: TapeReader; at: number }) {
  const [ref, W] = useWidth<HTMLDivElement>(700);
  const H = 170;
  const from = Math.min(Math.max(0, at - SPAN), tape.steps - 2 * SPAN), to = from + 2 * SPAN;
  const steps = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const trades = tape.trades.filter((t) => t.step >= from && t.step <= to);
  const all = [...steps.flatMap((s) => [tape.fair[s], tape.bid[s], tape.ask[s]]), ...trades.map((t) => t.price)]
    .filter((v): v is number => v !== null);
  const middle = (Math.min(...all) + Math.max(...all)) / 2;
  const reach = Math.max(7, (Math.max(...all) - Math.min(...all)) / 2 + 1.5);
  const x = (s: number) => LEFT + ((s - from) / (to - from)) * (W - LEFT - RIGHT);
  const y = (p: number) => 10 + ((middle + reach - p) / (2 * reach)) * (H - 34);
  // Your prices move in jumps, so draw them as stairs and leave gaps where you had no order.
  const stairs = (list: (number | null)[]) => {
    let d = '', open = false;
    for (const s of steps) {
      const p = list[s];
      if (p === null) { open = false; continue; }
      d += open ? `H${x(s).toFixed(1)}V${y(p).toFixed(1)}` : `M${x(s).toFixed(1)} ${y(p).toFixed(1)}`;
      open = true;
    }
    return d;
  };
  const gap = Math.max(1, Math.round((2 * reach) / 4));
  const ticks: number[] = [];
  for (let p = Math.ceil((middle - reach) / gap) * gap; p <= middle + reach; p += gap) ticks.push(p);
  return (
    <div ref={ref}>
      <svg className="closeup" width={W} height={H} role="img"
        aria-label={`Prices from step ${from} to ${to}, with ${trades.length} of your trades`}>
        {ticks.map((p) => (
          <g key={p}>
            <line x1={LEFT} x2={W - RIGHT} y1={y(p)} y2={y(p)} className="grid" />
            <text x={LEFT - 8} y={y(p) + 4} textAnchor="end">{p}</text>
          </g>
        ))}
        <line x1={x(at)} x2={x(at)} y1={4} y2={H - 22} className="playhead" />
        <path d={'M' + steps.map((s) => `${x(s).toFixed(1)} ${y(tape.fair[s]).toFixed(1)}`).join('L')} className="fair" />
        <path d={stairs(tape.ask)} className="quote sell" />
        <path d={stairs(tape.bid)} className="quote buy" />
        {trades.map((t, i) => {
          const px = x(t.step), py = y(t.price), up = t.bought;
          return (
            <path key={i} className={`fill ${up ? 'buy' : 'sell'}`}
              d={up ? `M${px} ${py - 6}l6 11h-12z` : `M${px} ${py + 6}l6 -11h-12z`}>
              <title>{`Step ${t.step}: you ${up ? 'bought' : 'sold'} ${t.size} at ${t.price}`}</title>
            </path>
          );
        })}
        {[from, from + SPAN, to].map((s, i) => (
          <text key={s} x={x(s)} y={H - 5} textAnchor={i === 2 ? 'end' : 'middle'}>{s}</text>
        ))}
      </svg>
    </div>
  );
}
