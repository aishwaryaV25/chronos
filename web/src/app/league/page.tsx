import type { Metadata } from 'next';
import Link from 'next/link';
import { after, connection } from 'next/server';
import { Suspense } from 'react';
import { signed } from '@/arena/bots';
import { dailyTable, getDay, lastRound, LEAGUE_MARKETS, playRound, table } from '@/server/league';
import { owner } from '@/server/visitor';
import { toHash } from '@/share';
import { KeepFresh, Leave, Verify } from '@/site/LeagueParts';
import { Page } from '@/site/Page';

export const metadata: Metadata = { title: 'League' };
export const maxDuration = 60;

async function Tables() {
  await connection();
  const [me, day] = await Promise.all([owner(), getDay()]);
  const [{ entries, waiting }, daily, last] = await Promise.all([table(day, me), dailyTable(day, me), lastRound()]);
  if (waiting) after(() => playRound());
  return (
    <div className="league">
      <section>
        <h2>Today’s league</h2>
        <p>Every bot plays the same {LEAGUE_MARKETS} hidden markets. A new set is drawn at midnight UTC and all bots play again,
          so a lucky day does not last.</p>
        {waiting > 0 && <KeepFresh waiting={waiting} />}
        <div className="scroll"><table>
          <thead><tr><th>Place</th><th>Bot</th><th>Average</th><th>Worst</th><th>Best</th><th>Ahead of the next</th></tr></thead>
          <tbody>{entries.map((r, i) => (
            <tr key={r.id} className={r.mine ? 'mine' : ''}>
              <td>{i + 1}</td>
              <td><Link href={`/${toHash({ seed: 17, bot: r.bot, print: '' })}`} title="Open this bot in the arena">{r.name}</Link>
                {r.house && <small> house bot</small>}{r.mine && <small> yours <Leave /></small>}</td>
              <td><b>{r.average.toFixed(1).replace('-', '−')}</b></td><td>{signed(r.low) || 0}</td><td>{signed(r.high) || 0}</td>
              <td>{r.wins === null ? '' : r.same ? 'Plays the same' : <>{r.clear ? '✓ Clear' : 'Could be luck'} <small>{r.wins} of {LEAGUE_MARKETS}</small></>}</td>
            </tr>))}
          </tbody>
        </table></div>
        <p><Link className="button go" href="/">Build a bot and enter it</Link></p>
      </section>
      <section>
        <h2>Today’s market</h2>
        <p>One market, the same for everyone, for one day. Try as often as you like. Your best score counts.</p>
        {daily.length ? <table className="small">
          <thead><tr><th>Place</th><th>Name</th><th>Points</th></tr></thead>
          <tbody>{daily.map((r, i) => (
            <tr key={i} className={r.mine ? 'mine' : ''}><td>{i + 1}</td><td>{r.name}</td><td><b>{signed(r.points) || 0}</b></td></tr>))}
          </tbody>
        </table> : <p className="hint">Nobody has posted a score today. Press “Today’s market” in the arena to be first.</p>}
        <h2>Check that it is fair</h2>
        <p>Today’s hidden markets are already sealed. This code was made from them, and tomorrow we show what is inside.</p>
        <p className="seal">{day.commitment}</p>
        {last ? <Verify last={{ day: last.day, first: last.first, salt: last.salt, commitment: last.commitment,
          name: last.name, bot: last.bot, average: last.average }} />
          : <p className="hint">The first seal opens tomorrow.</p>}
      </section>
    </div>
  );
}
export default function League() {
  return (
    <Page title="League" lead="Bots play markets that nobody has seen. The server plays every match itself, so no score can be faked.">
      <Suspense fallback={<p className="wait">Loading the table…</p>}><Tables /></Suspense>
    </Page>
  );
}
