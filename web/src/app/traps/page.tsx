import type { Metadata } from 'next';
import Link from 'next/link';
import { after, connection } from 'next/server';
import { Suspense } from 'react';
import { START } from '@/bot';
import { playTraps, standings, trapTables } from '@/server/traps';
import { owner } from '@/server/visitor';
import { toHash } from '@/share';
import { KeepFresh } from '@/site/LeagueParts';
import { Page } from '@/site/Page';
import { RemoveTrap, Workshop } from '@/site/Workshop';
import { TRAP_COST, TRAP_EVENTS } from '@/traps';

export const metadata: Metadata = { title: 'Traps' };
export const maxDuration = 60;

async function Traps() {
  await connection();
  const me = await owner();
  const [league, { traps, survivors, waiting }] = await Promise.all([standings(me), trapTables(me)]);
  if (waiting) after(() => playTraps());
  return (
    <div className="league">
      <Workshop league={league.slice(0, 10).map(({ id, name, bot }) => ({ id, name, bot }))} />
      <section>
        <h2>Best traps</h2>
        <p>Sorted by how many bots they catch. If two catch the same number, the one with fewer events is ahead.</p>
        {waiting > 0 && <KeepFresh waiting={waiting} what="match" />}
        {traps.length ? <div className="scroll"><table className="small-table">
          <thead><tr><th>Place</th><th>Trap</th><th>Events</th><th>Catches</th></tr></thead>
          <tbody>{traps.map((t, i) => (
            <tr key={t.id} className={t.mine ? 'mine' : ''}>
              <td>{i + 1}</td>
              <td><Link href={`/${toHash({ seed: 17, bot: { kind: 'settings', settings: START }, print: '', events: t.events })}`}
                title="Play this trap in the arena">{t.name}</Link>
                <small> set for {t.target}{t.mine && <> · yours <RemoveTrap id={t.id} /></>}</small></td>
              <td>{t.events.length / 3}</td><td><b>{t.caught}</b> of {t.played}</td>
            </tr>))}
          </tbody>
        </table></div> : <p className="hint">Nobody has set a trap yet. Yours could be the first.</p>}
        <h2>Best survivors</h2>
        <p>Every bot in the <Link href="/league">league</Link> walks into every trap. The winner makes money in the most of them.</p>
        {survivors.length > 0 && <div className="scroll"><table className="small-table">
          <thead><tr><th>Place</th><th>Bot</th><th>Made money</th><th>Caught</th></tr></thead>
          <tbody>{survivors.map((b, i) => (
            <tr key={i} className={b.mine ? 'mine' : ''}>
              <td>{i + 1}</td>
              <td><Link href={`/${toHash({ seed: 17, bot: b.bot, print: '' })}`} title="Open this bot in the arena">{b.name}</Link>
                <small>{b.house && ' house bot'}{b.mine && ' yours'}</small></td>
              <td><b>{b.made}</b> of {b.played}</td><td>{b.caught}</td>
            </tr>))}
          </tbody>
        </table></div>}
      </section>
    </div>
  );
}
export default function TrapPage() {
  return (
    <Page title="Traps" lead={`Build a market of at most ${TRAP_EVENTS} events that costs the leader of the league ${TRAP_COST} points. Then see who else walks in.`}>
      <Suspense fallback={<p className="wait">Loading the traps…</p>}><Traps /></Suspense>
    </Page>
  );
}
