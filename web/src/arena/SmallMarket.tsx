import Link from 'next/link';
import type { SmallestState } from '../smallest';
import { TRAP_EVENTS } from '../traps';
import { TinyMarket } from './TinyMarket';

const abs = (n: number) => Math.abs(Math.round(n));

/** Everything that did not matter is gone. What is left still beats your bot. */
export function SmallMarket({ state, seed, onPlay }: { state: SmallestState | null; seed: number; onPlay: (events: number[], from: number) => void }) {
  const found = state?.found, n = found ? found.events.length / 3 : 0;
  return (
    <section className="duo small">
      <div>
        <h2>The smallest market that beats you</h2>
        {found ? <>
          <p className="big">{found.from === seed
            ? <>{found.total} things happened in this match. These <b>{n}</b> are enough to beat your bot.</>
            : <>We looked for a clearer example in other markets. In market {found.from}, your bot lost {abs(found.lost)} points
              over {found.total} events. These <b>{n}</b> are enough to beat it.</>}</p>
          <p>With only these, it still loses {abs(found.points)} points. Take any one away and it loses less than {abs(found.goal)}.</p>
          <div className="buttons">
            <button className="go" onClick={() => onPlay(found.events, found.from)}>Play this market</button>
            {n <= TRAP_EVENTS && <Link className="button" href={`/traps#t=${found.events}`}>Make it a trap</Link>}
          </div>
        </> : <p>{state?.done ? 'We could not find a market that costs this bot 20 points. That is hard to do.'
          : 'We take events out of the market, one group after another, and keep only what still beats your bot.'}</p>}
        {!state?.done && <p className="hint" role="status">{state?.tried ?? 0} smaller markets played…</p>}
      </div>
      <div>{found && <TinyMarket events={found.events} />}</div>
    </section>
  );
}

/** Shown instead while a small market is being played. */
export function InSmallMarket({ events, points, seed, onBack }: { events: number[]; points: number; seed: number; onBack: () => void }) {
  return (
    <section className="duo small">
      <div>
        <h2>Only {events.length / 3} things happen here</h2>
        <p className="big">{points > 0 ? <>Your bot made <b>{abs(points) || 'less than 1'}</b> here. Now see if it also does better in the whole market.</>
          : points > -1 ? 'Your bot came out even here.'
          : <>Your bot lost <b>{abs(points)}</b> points. Change it, press Run match, and see if it survives.</>}</p>
        <div className="buttons"><button onClick={onBack}>{seed ? `Back to the whole market ${seed}` : 'Play a whole market'}</button>
          {events.length / 3 <= TRAP_EVENTS && <Link className="button" href={`/traps#t=${events}`}>Make it a trap</Link>}</div>
      </div>
      <TinyMarket events={events} />
    </section>
  );
}
