import { WIDTH, type Causes } from '../causes';
import type { Result } from '../engine/chronos.js';
import { STEPS } from '../market';
import { Badge } from './Badge';
import { signed } from './bots';
import type { TapeReader } from './tape';
import { useWidth } from './useWidth';

const abs = (n: number) => Math.abs(Math.round(n));
const LEFT = 40;

function Moments({ causes, onPick }: { causes: Causes; onPick: (step: number) => void }) {
  const [ref, W] = useWidth<HTMLDivElement>(700);
  const H = 150, { moments, worst } = causes;
  const top = Math.max(5, ...moments), low = Math.min(-5, ...moments);
  const x = (step: number) => LEFT + (step / STEPS) * (W - LEFT);
  const y = (p: number) => 10 + ((top - p) / (top - low)) * (H - 40);
  return (
    <div className="moments" ref={ref}>
      <svg width={W} height={H} role="img" aria-label="What your orders did to your result, for every ten steps of the match">
        {worst && <rect x={x(worst.from)} y={0} width={Math.max(4, x(worst.to) - x(worst.from))} height={H - 22} className="mark" />}
        <line x1={LEFT} x2={W} y1={y(0)} y2={y(0)} className="axis" />
        {[...new Set([Math.round(top), 0, Math.round(low)])].map((v) => (
          <text key={v} x={LEFT - 8} y={y(v) + 4} textAnchor="end">{signed(v) || 0}</text>))}
        {moments.map((m, i) => {
          const from = i * WIDTH;
          return (
            <g key={i} onClick={() => onPick(from + WIDTH)}>
              <rect x={x(from)} y={0} width={x(WIDTH) - LEFT} height={H - 22} className="hit" />
              <rect x={x(from) + 1} width={Math.max(1, x(WIDTH) - LEFT - 2)} y={y(Math.max(0, m))}
                height={Math.max(1, Math.abs(y(m) - y(0)))} className={m < 0 ? 'minus' : 'plus'} />
              <title>{`Steps ${from} to ${from + WIDTH}: your orders ${m < 0 ? 'cost' : 'made'} ${abs(m)} points`}</title>
            </g>
          );
        })}
        {[0, 100, 200, 300, 400, 500, 600].filter((t) => W > 520 || t % 200 === 0).map((t) => (
          <text key={t} x={x(t)} y={H - 5} textAnchor={t === STEPS ? 'end' : 'middle'}>{t}</text>))}
      </svg>
    </div>
  );
}

type Props = { causes: Causes | null; result: Result; tape: TapeReader; onPick: (step: number) => void; onCompare: () => void };
/** Adding up trades says where points went. Playing the match again without something says what caused it. */
export function RealCost({ causes, result, tape, onPick, onCompare }: Props) {
  const worst = causes?.worst, mine = result.points[0];
  const net = worst ? tape.trades.filter((t) => t.step > worst.from && t.step <= worst.to) // an order starts to count one step later
    .reduce((n, t) => n + (t.bought ? t.size : -t.size), 0) : 0;
  const rival = causes?.rivals[0];
  const direct = rival ? result.edges[result.names.indexOf(rival.name) + 1] : 0;
  const biggest = Math.max(1, ...(causes?.rivals.map((r) => Math.abs(r.effect)) ?? []));
  return (
    <section className="duo cause">
      <div>
        <h2>What really cost you</h2>
        {worst ? <>
          <p className="big">Steps {worst.from} to {worst.to}. With no orders there, you would have finished
            with <b>{signed(worst.points) || 0}</b> instead of <b>{signed(mine) || 0}</b>.</p>
          <p>{net !== 0 && <>You {net > 0 ? 'bought' : 'sold'} {Math.abs(net)} more shares than you {net > 0 ? 'sold' : 'bought'} there. </>}
            {worst.ledToWorst && <>Your worst step came later, at {result.worst.step}, but it started here. </>}
            This is true for this match only. It is a cause, not advice.</p>
          <div className="buttons"><button onClick={onCompare}>Show both in the race</button></div>
        </> : <p>{causes?.done ? 'No single moment cost you much. Leaving out any ten steps would have gained you less than 5 points.'
          : 'We play the match again and again, each time without your orders in one short stretch.'}</p>}
        {!causes?.done && <p className="hint" role="status">Looking for the cause…</p>}
      </div>
      <div>
        <h3>What your orders did, every {WIDTH} steps</h3>
        {causes && <Moments causes={causes} onPick={onPick} />}
        <h3>What each rival did to you</h3>
        {rival && rival.effect < -10 && direct < 0 && Math.abs(rival.effect) > Math.abs(direct) * 2 &&
          <p>{rival.name} took {abs(direct)} points in trades with you, but without {rival.name} you would have
            finished {abs(rival.effect)} higher.</p>}
        {causes?.rivals.map((r) => (
          <div className="part" key={r.name}>
            <span><Badge name={r.name} /> {r.name}</span>
            <i aria-hidden="true"><u className={r.effect < 0 ? 'minus' : ''}
              style={{ width: `${(Math.abs(r.effect) / biggest) * 50}%`, [r.effect < 0 ? 'right' : 'left']: '50%' }} /></i>
            <b>{signed(r.effect) || 0}</b>
          </div>
        ))}
        <p className="hint">Each number comes from playing the whole match again without one thing. They overlap, so they do not add up.</p>
      </div>
    </section>
  );
}
