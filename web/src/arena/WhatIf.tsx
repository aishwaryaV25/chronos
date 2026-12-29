import type { WhatIfState } from '../client';
import type { Settings } from '../engine/chronos.js';
import { MARKETS } from '../reruns';
import { signed } from './bots';

function words(change: Partial<Settings>, now: Settings): string {
  if (change.distance !== undefined)
    return `Quote ${change.distance > now.distance ? 'further out' : 'closer in'}: ${change.distance}`;
  if (change.push !== undefined)
    return `Sell off what you hold ${change.push > now.push ? 'faster' : 'slower'}: ${change.push}`;
  if (change.follow !== undefined)
    return `Follow the flow ${change.follow > now.follow ? 'more' : 'less'}: ${change.follow}`;
  if (change.size !== undefined)
    return `${change.size > now.size ? 'Bigger' : 'Smaller'} orders: ${change.size} shares`;
  return change.hold_place ? 'Hold your place in the queue' : 'Stop holding your place';
}
type Props = { state: WhatIfState | null; settings: Settings; onTry: (s: Settings) => void };
export function WhatIf({ state, settings, onTry }: Props) {
  const done = state?.rows.length ?? 0;
  return (
    <section className="whatif">
      <h2>What if you changed one thing?</h2>
      <p>Each line replays this match with one change, then tries that change in {MARKETS} other markets.
        {state && ` A change must win ${state.needed} of them before it counts as more than luck.`}</p>
      <div className="rows">
        {state?.rows.map((row) => (
          <div className="row" key={JSON.stringify(row.change)}>
            <span>{words(row.change, settings)}</span>
            <strong className={row.gain <= -0.5 ? 'minus' : ''}><small>This match</small> {signed(row.gain) || 0}</strong>
            <span className="luck">
              <span className="track" aria-hidden="true">
                <i className={row.holds ? 'good' : ''} style={{ width: `${(row.wins / MARKETS) * 100}%` }} />
                <em style={{ left: `${(state.needed / MARKETS) * 100}%` }} />
              </span>
              <small>Better in {row.wins} of {MARKETS}</small>
            </span>
            <b className={row.holds ? 'good' : ''}>
              {row.holds ? '✓ Holds up' : row.gain > 0.5 ? 'Could be luck' : 'No real gain'}</b>
            <button onClick={() => onTry({ ...settings, ...row.change })}>Try it</button>
          </div>
        ))}
      </div>
      {(!state || done < state.total) && <p className="hint" role="status">
        Playing the other markets{state ? `: ${done} of ${state.total} changes tested` : ''}…</p>}
    </section>
  );
}
